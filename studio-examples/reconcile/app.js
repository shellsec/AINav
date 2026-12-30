(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const modes = { before: "模拟数据 · 初查", after: "模拟数据 · 整改后", local: "本机导入" };
  const headers = Array.from(document.querySelectorAll("th"), el => el.textContent);
  const pageSize = 25;
  let report, mode, page, generation = 0;

  function clearReport() {
    generation++;
    report = null;
    page = 0;
    $("rows").replaceChildren();
    $("issues").checked = false;
    $("results").hidden = true;
    for (const id of ["expected","paid","balance","absolute","headline","meaning","notice","count"]) $(id).textContent = "";
    $("run").disabled = !($("orders").files.length && $("payouts").files.length);
  }
  function select(value) {
    mode = value;
    $("orders").value = $("payouts").value = "";
    clearReport();
    document.querySelectorAll("[data-mode]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.mode === mode)));
    $("upload").hidden = mode !== "local";
    $("rules").open = mode === "local";
    if (mode !== "local") {
      const sample = Ledger.samples[mode];
      display(Ledger.run(sample.orders, sample.payouts));
    }
  }
  async function read(file, name) {
    if (file.size > Ledger.MAX_BYTES) throw new Error(name + " 超出 1 MiB 限制。");
    try {
      return new TextDecoder("utf-8", {fatal:true}).decode(await file.arrayBuffer());
    } catch {
      throw new Error(name + " 读取失败，请重新选择 UTF-8 编码的 CSV。");
    }
  }
  $("run").onclick = async () => {
    clearReport();
    const request = generation;
    $("run").disabled = true;
    try {
      const data = await Promise.all([read($("orders").files[0],"订单表"),read($("payouts").files[0],"到账表")]);
      if (generation === request) display(Ledger.run(...data));
    } catch (error) {
      if (generation === request) $("notice").textContent = error.message;
    } finally {
      if (generation === request) $("run").disabled = false;
    }
  };
  function display(data) {
    report = data;
    const s = data.summary, before = mode === "before";
    $("origin").textContent = modes[mode];
    $("results").hidden = false;
    $("headline").textContent = data.rows.length + " 个订单号，" + (s.exceptions ? s.exceptions + " 项待核实" : "两表逐笔匹配");
    for (const id of ["expected","paid","balance","absolute"]) $(id).textContent = "¥" + Ledger.amount(s[id]);
    $("meaning").textContent = "未到账 " + s.missing + " 笔，金额差异 " + s.gap + " 笔，孤立入账 " + s.orphan +
      " 笔。"+ (s.exceptions ? "正负差额可能互相抵消，逐笔复查才能定位原因。" : "两表相符仍需人工核验凭证和导出范围。");
    $("walk").hidden = mode === "local";
    if (mode !== "local") {
      $("phase").textContent = before ? "三处异常，先找哪张凭证？" : "复查时，哪三处记录变了？";
      $("switch").textContent = before ? "看整改结果 →" : "← 对照初查";
      const steps = before ? [
        ["A-0903 · 缺到账行", "应收 70 元。检查是否漏导一笔平台结算。"],
        ["A-0904 · 少 10 元", "核对打款明细和退款单，查找应收多算的原因。"],
        ["A-0905 · 多出 35 元", "有到账、无订单，检查商品筛选是否漏掉一行。"]
      ] : [
        ["A-0903 · 补到账行", "结算凭证显示漏导 70 元，补入到账表后匹配。"],
        ["A-0904 · 补退款", "退款凭证确认已退 10 元，应收从 165 调为 155 元。"],
        ["A-0905 · 补订单行", "补回被筛掉的 36 元订单，扣 1 元费用后与 35 元入账匹配。"]
      ];
      $("changes").replaceChildren(...steps.map(([title,desc]) => {
        const li = document.createElement("li"), b = document.createElement("b");
        b.textContent = title;
        li.append(b,desc);
        return li;
      }));
    }
    renderRows();
  }
  function renderRows() {
    if (!report) return;
    const shown = $("issues").checked ? report.rows.filter(r => r.issue) : report.rows;
    const pages = Math.ceil(shown.length / pageSize);
    const fragment = document.createDocumentFragment();
    for (const row of shown.slice(page*pageSize,(page+1)*pageSize)) {
      const tr = document.createElement("tr");
      tr.className = row.issue ? "issue" : "ok";
      const values = [row.id, (row.order?.line ?? "—") + " / " + (row.payout?.line ?? "—"),
        Ledger.amount(row.expected) || "—", Ledger.amount(row.paid) || "—", Ledger.amount(row.delta), ...Ledger.cases[row.state]];
      values.forEach((value,i) => {
        const cell = document.createElement("td");
        cell.dataset.label = headers[i];
        cell.textContent = value;
        tr.append(cell);
      });
      fragment.append(tr);
    }
    $("rows").replaceChildren(fragment);
    $("empty").hidden = shown.length > 0;
    $("pages").hidden = pages < 2;
    $("prev").disabled = page <= 0;
    $("next").disabled = page >= pages - 1;
    $("count").textContent = "第 " + (page + 1) + " / " + pages + " 页";
  }
  function download(name, content) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF", content], {type:"text/csv;charset=utf-8"}));
    a.download = name + ".csv";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  document.querySelectorAll("[data-mode]").forEach(button => button.onclick = () => select(button.dataset.mode));
  document.querySelectorAll("[data-sample]").forEach(button => button.onclick = () => {
    const [phase,type] = button.dataset.sample.split("-");
    download(button.dataset.sample,Ledger.samples[phase][type]);
  });
  document.querySelectorAll("[data-report]").forEach(button => button.onclick = () => {
    const type = button.dataset.report;
    if (report) download(mode + "-" + type,Ledger.exportTable(report,type,mode));
  });
  $("switch").onclick = () => select(mode === "before" ? "after" : "before");
  $("clear").onclick = () => select("local");
  $("orders").onchange = $("payouts").onchange = clearReport;
  $("issues").onchange = () => { page = 0; renderRows(); };
  $("prev").onclick = () => { page--; renderRows(); };
  $("next").onclick = () => { page++; renderRows(); };
  select("before");
})();
