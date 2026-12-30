"use strict";
const TrafficCore = (() => {
  const keys = ["id", "channel", "period", "base", "reach", "views", "leads", "orders", "revenue", "cost"];
  const channels = ["red", "douyin", "wechat", "bili", "google", "other"];
  const sample = [
    {id: "模拟A｜产品美图", channel: "red", period: "7d", base: "impression",
      reach: 12000, views: 1200, leads: 4, orders: 0, revenue: 0, cost: 180},
    {id: "模拟B｜改价实测", channel: "red", period: "7d", base: "impression",
      reach: 3000, views: 450, leads: 18, orders: 3, revenue: 807, cost: 570}
  ];

  // Store money as integer cents up to the point it is returned to the UI.
  // Leave headroom for a round-trip through a JS number denominated in yuan.
  const maxCents = 2 ** 52 - 1;
  function readNumber(v, label, money = false) {
    const text = typeof v === "number" || typeof v === "string" ? String(v).trim() : "";
    if (!text) throw Error(label + "不能为空。确实没有时请填 0。");
    if (!(money ? /^\d+(?:\.\d{1,2})?$/ : /^\d+$/).test(text)) {
      throw Error(label + (money ? "须为非负金额，最多两位小数。" : "须为非负整数。"));
    }
    const [units, decimal = ""] = text.split(".");
    const value = money ? Number(units) * 100 + Number(decimal.padEnd(2, "0")) : Number(units);
    if (!Number.isSafeInteger(value) || (money && value > maxCents)) throw Error(label + "过大，无法精确计算。");
    return value;
  }

  // Rows must already be mutually exclusive. ID checks can catch a duplicate
  // entry, not the same person attributed to two different content IDs.
  function prepare(input) {
    const rows = Array.isArray(input) ? input : [input];
    if (!rows.length) throw Error("请至少填写一条内容记录。");
    const clean = [], ids = new Set();
    const totals = {reach:0, views:0, leads:0, orders:0, revenue:0, cost:0};
    for (const [i, row] of rows.entries()) {
      const where = "第 " + (i + 1) + " 条记录的";
      if (!row || typeof row !== "object" || Array.isArray(row)) throw Error(where + "格式不对。");
      const {id, channel, period, base} = row;
      // CSV quoting alone does not disable spreadsheet formula evaluation.
      if (typeof id !== "string" || !id.trim() || id.length > 64 ||
          /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(id) || /^[=+\-@]/.test(id.normalize("NFKC").trim())) {
        throw Error(where + "名称需填 1 至 64 字，避免换行、控制字符和公式开头。");
      }
      const tag = id.trim().normalize("NFKC");
      if (ids.has(tag)) throw Error(where + "名称重复。请检查是否重复归因。");
      ids.add(tag);
      if (!channels.includes(channel)) throw Error(where + "渠道无效，请使用 red、douyin、wechat、bili、google 或 other。");
      if (!["7d","24h","48h"].includes(period)) throw Error(where + "归因窗口须为 24h、48h 或 7d。");
      if (!["impression","play"].includes(base)) throw Error(where + "分母须为 impression 或 play。");
      if (i && channel !== clean[0].channel) throw Error("不同平台的记录不能合并。请按渠道分别计算。");
      if (i && period !== clean[0].period) throw Error("不同归因窗口不能合并。请按观察时长分别计算。");
      if (i && base !== clean[0].base) throw Error("曝光与播放口径不同，不能合并。");

      const first = base === "impression" ? "曝光" : "播放";
      const second = base === "impression" ? "打开" : "有效观看";
      const item = {
        id:id.trim(), channel, period, base,
        reach:readNumber(row.reach,where + first + "数"),
        views:readNumber(row.views,where + second + "数"),
        leads:readNumber(row.leads,where + "有效咨询数"),
        orders:readNumber(row.orders,where + "付费单数"),
        revenue:readNumber(row.revenue,where + "归因回款",true),
        cost:readNumber(row.cost,where + "总成本",true)
      };
      if (item.views > item.reach || item.leads > item.views || item.orders > item.leads) {
        throw Error(where + "去重人数不符。应满足 " + first + " ≥ " + second + " ≥ 有效咨询 ≥ 付费单数。");
      }
      if (item.orders === 0 && item.revenue !== 0) throw Error(where + "付费单数为 0，请核对回款归属和时间窗。");
      for (const key of Object.keys(totals)) {
        totals[key] += item[key];
        const limit = ["revenue","cost"].includes(key) ? maxCents : Number.MAX_SAFE_INTEGER;
        if (totals[key] > limit) throw Error("合计过大，无法精确计算。");
      }
      clean.push(item);
    }
    return {clean, totals};
  }

  function suggest(t, base) {
    const open = base === "impression";
    if (!t.reach) return (open ? "曝光" : "播放") + "为零。先核实是否已发布、可见范围和数据更新时间。";
    if (!t.views) return open ? "有曝光但没人打开。先核对埋点，下次只换封面或标题中的一项。"
      : "有播放但无有效观看。先确认有效观看的时长口径，再测试片头。";
    if (!t.leads) return "还没有有效咨询。核对咨询记录，再试一次写清适用人群和交付物的版本。";
    if (!t.orders) return "有咨询但未成交。逐条复盘预算、需求和报价反馈，下一轮只改一项。";
    if (!t.revenue) return "有付费单但归因回款为零。请先核对退款、到账时间及归属。";
    if (t.net < 0) return "回款低于总成本。先拆开投放、人工和返修支出，重算保本价后再试。";
    if (t.net === 0) return "这组数据刚好保本。核对漏记的人工和返修，再考虑追加投入。";
    return "本轮有结余。保留原版本作对照，在相同窗口再测一轮，单次结果无法证明原因。";
  }

  function analyze(rows) {
    const {clean, totals} = prepare(rows);
    const {reach, views, leads, orders, revenue, cost} = totals;
    const ratio = (n, d) => d === 0 ? null : n / d;
    const rates = {view:ratio(views, reach), lead:ratio(leads, views), order:ratio(orders, leads), overall:ratio(orders, reach)};
    totals.net = (revenue - cost) / 100;
    totals.revenue = revenue / 100;
    totals.cost = cost / 100;
    return {totals, rates, hint:suggest(totals, clean[0].base)};
  }

  function publicRow(item) {
    return {...item, revenue:item.revenue/100, cost:item.cost/100};
  }

  function exportCSV(rows) {
    const {clean} = prepare(rows);
    const lines = [keys.join(",")];
    for (const item of clean) {
      const out = publicRow(item);
      lines.push(keys.map(k => '"' + String(out[k]).replaceAll('"','""') + '"').join(","));
    }
    return "\uFEFF" + lines.join("\r\n") + "\r\n";
  }

  // Fields may contain commas and escaped quotes, but never embedded newlines.
  function fields(line, n) {
    const cells = [];
    let value = "", state = "start";
    for (let i=0; i<line.length; i++) {
      const c = line[i];
      if (state === "quoted") {
        if (c !== '"') value += c;
        else if (line[i+1] === '"') {value += '"'; i++;}
        else state = "closed";
      } else if (c === ",") {
        cells.push(value); value = ""; state = "start";
      } else if (state === "start" && c === '"') state = "quoted";
      else if (c === '"' || state === "closed") throw Error("CSV 第 " + n + " 行引号位置不正确。");
      else {state = "text"; value += c;}
    }
    if (state === "quoted") throw Error("CSV 第 " + n + " 行引号未闭合，不支持单元格内换行。");
    cells.push(value);
    if (cells.length !== keys.length) throw Error("CSV 第 " + n + " 行应为十列，请检查空行和分隔符。");
    return cells;
  }

  function parseCSV(text) {
    if (typeof text !== "string" || !text.trim()) throw Error("请提供含表头的 UTF-8 CSV。");
    const lines = text.replace(/^\uFEFF/,"").split(/\r\n|\r|\n/);
    if (lines.at(-1) === "") lines.pop();
    const header = fields(lines.shift(),1);
    if (!keys.every(key => header.includes(key))) throw Error("CSV 表头不符，请使用 " + keys.join("、") + "。");
    const rows = lines.map((line, i) => {
      const cells = fields(line,i+2);
      return Object.fromEntries(header.map((k,j) => [k,cells[j]]));
    });
    return prepare(rows).clean.map(publicRow);
  }
  return {analyze, exportCSV, parseCSV, sample};
})();
if (typeof module !== "undefined") module.exports = TrafficCore;
