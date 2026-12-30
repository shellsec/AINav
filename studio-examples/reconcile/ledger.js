"use strict";
const Ledger = (() => {
  const headers = { orders: ["order_id", "gross", "refund", "fee"], payouts: ["order_id", "paid"] };
  const labels = { orders: "订单表", payouts: "到账表" };
  const cases = {
    matched: ["匹配", "留存原始行号"],
    refunded: ["退款后匹配", "留存退款凭证"],
    missing: ["未到账", "未找到到账行，核对结算期和导出范围"],
    gap: ["金额差异", "逐笔核对退款、费用与打款凭证"],
    orphan: ["孤立入账", "从订单导出记录中查找对应单号"]
  };
  const orders = "order_id,gross,refund,fee\r\nA-0901,109.00,0,3.00\r\nA-0902,59.90,10.00,1.90\r\nA-0903,72.00,0,2.00\r\nA-0904,169.00,0,4.00\r\n";
  const payouts = "order_id,paid\r\nA-0901,106.00\r\nA-0902,48.00\r\nA-0904,155.00\r\nA-0905,35.00\r\n";
  const samples = {
    before: { orders, payouts },
    after: {
      orders: orders.replace("169.00,0,", "169.00,10.00,") + "A-0905,36.00,0,1.00\r\n",
      payouts: payouts + "A-0903,70.00\r\n"
    }
  };
  const MAX_ROWS = 5000;
  const MAX_BYTES = 1024 * 1024;

  // The accepted schema contains only identifiers and fixed-point numbers, so
  // quotes around a whole field are fine but embedded commas/newlines are not.
  function cells(line, where) {
    return line.split(",").map(field => {
      if (!field.includes('"')) return field;
      if (!/^"[^"]*"$/.test(field)) throw new Error(where + " 引号异常。只允许英文逗号分隔和整格双引号。");
      return field.slice(1, -1);
    });
  }
  function cents(text, where) {
    if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(text))
      throw new Error(where + " 请填非负元金额，整数不超过 9 位，小数不超过 2 位。空值请核实，不能默认补零。");
    const [integer, fraction = ""] = text.split(".");
    // Per-side total is below 5e14 cents even at both input limits.
    return Number(integer) * 100 + Number(fraction.padEnd(2, "0"));
  }
  function amount(value) {
    if (value == null) return "";
    const n = Math.abs(value);
    return (value < 0 ? "-" : "") + Math.floor(n / 100) + "." + String(n % 100).padStart(2, "0");
  }
  function read(text, type) {
    const title = labels[type], fields = headers[type];
    if (new TextEncoder().encode(text).length > MAX_BYTES) throw new Error(title + " 超出 1 MiB 限制。");
    const lines = text.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/);
    if (lines.at(-1) === "") lines.pop();
    const keys = cells(lines.shift() || "", title + "表头");
    if (keys.length !== fields.length || fields.some(field => !keys.includes(field)))
      throw new Error(title + " 表头不符。请仅保留 " + fields.join(",") + "。");
    if (!lines.length || lines.length > MAX_ROWS) throw new Error(title + " 需要 1 到 5000 行数据。");
    const entries = new Map();
    lines.forEach((line, i) => {
      const where = title + " 第 " + (i + 2) + " 行";
      const row = cells(line, where);
      if (row.length !== keys.length) throw new Error(where + " 列数不符，请移除空行并检查分隔符。");
      const id = row[keys.indexOf("order_id")];
      if (!/^[a-zA-Z0-9\u4e00-\u9fff][a-zA-Z0-9\u4e00-\u9fff_.-]{0,63}$/.test(id))
        throw new Error(where + " 订单号无效。请用汉字、英文字母或数字开头，最多 64 位，内部可用 - _ . 。");
      if (entries.has(id)) throw new Error(where + " 与第 " + entries.get(id).line + " 行订单号重复，请先回源核对。");
      const obj = { line: i + 2 };
      for (const field of fields.slice(1)) obj[field] = cents(row[keys.indexOf(field)], where + " " + field);
      if (type === "orders" && obj.gross < obj.refund + obj.fee)
        throw new Error(where + " 的退款与费用合计超过订单额，负结算另行核对。");
      entries.set(id, obj);
    });
    return entries;
  }

  function run(orderCsv, payoutCsv) {
    const orders = read(orderCsv, "orders"), payouts = read(payoutCsv, "payouts");
    const rows = [], summary = { orders: orders.size, payouts: payouts.size, expected: 0, paid: 0, balance: 0, absolute: 0, exceptions: 0 };
    for (const key of Object.keys(cases)) summary[key] = 0;
    for (const id of new Set([...orders.keys(), ...payouts.keys()])) {
      const order = orders.get(id), payout = payouts.get(id);
      const expected = order ? order.gross - order.refund - order.fee : null;
      const paid = payout ? payout.paid : null;
      const delta = (paid ?? 0) - (expected ?? 0);
      const state = !order ? "orphan" : !payout ? "missing" : delta ? "gap" : order.refund ? "refunded" : "matched";
      const issue = state !== "matched" && state !== "refunded";
      summary[state]++;
      summary.expected += expected ?? 0;
      summary.paid += paid ?? 0;
      summary.balance += delta;
      summary.absolute += Math.abs(delta);
      if (issue) summary.exceptions++;
      rows.push({ id, order, payout, expected, paid, delta, state, issue });
    }
    return { rows, summary };
  }

  function csv(records) {
    return records.map(row => row.map(value => {
      let field = String(value ?? "");
      // Negative amounts are generated from checked integers. All other
      // formula-looking fields are forced to text even if a column is added later.
      if (/^\s*[=+@-]/.test(field) && !/^-\d+\.\d{2}$/.test(field)) field = "'" + field;
      return '"' + field.replaceAll('"', '""') + '"';
    }).join(",")).join("\r\n") + "\r\n";
  }
  function exportTable(report, type, mode) {
    const desc = { before: "演示初查", after: "演示复查", local: "本机导入" }[mode];
    const s = report.summary;
    if (type === "summary") return csv([
      ["来源", "项目", "结果"],
      [desc, "订单笔数", s.orders], [desc, "到账笔数", s.payouts],
      [desc, "去重单号数", report.rows.length], [desc, "异常笔数", s.exceptions],
      ...Object.keys(cases).map(key => [desc, cases[key][0], s[key]]),
      [desc, "应收合计（元）", amount(s.expected)], [desc, "实收合计（元）", amount(s.paid)],
      [desc, "实收减应收（元）", amount(s.balance)], [desc, "逐笔差额绝对值之和（元）", amount(s.absolute)],
      [desc, "口径", "同币种同结算期，缺行按零计入差额，需查证原始记录"]
    ]);
    const rows = type === "exceptions" ? report.rows.filter(r => r.issue) : report.rows;
    return csv([
      ["来源", "订单号", "订单行", "到账行", "订单额", "退款", "费用", "应收", "实收", "实收减应收", "状态", "复查动作"],
      ...rows.map(r => [desc, r.id, r.order?.line, r.payout?.line,
        ...[r.order?.gross, r.order?.refund, r.order?.fee, r.expected, r.paid, r.delta].map(amount),
        ...cases[r.state]])
    ]);
  }
  return { samples, cases, run, amount, exportTable, MAX_BYTES };
})();
if (typeof module !== "undefined") module.exports = Ledger;
