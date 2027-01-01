(() => {
  "use strict";

  // RAGraph model card, ensemble at its validation-chosen threshold. DEDALE benign windows are weighted over two weeks.
  const sets = [
    { name:"实验室 w6", tp:25, fp:10, fn:3, tn:396 },
    { name:"DEDALE 第 3–4 周", tp:23, fp:42, fn:1, tn:41829 }
  ];
  // Illustrative store data only. Each week shares the same naive reference.
  const weeks = [
    { name:"平常周", actual:[21,23,24,28,33,39,36], guess:[22,21,25,28,31,37,35], prior:[18,19,24,24,27,35,39] },
    { name:"促销周", actual:[21,24,22,28,54,68,58], guess:[24,27,28,31,28,34,31], prior:[18,19,24,24,27,35,39] }
  ];
  const sum = xs => xs.reduce((a,b) => a + b, 0);
  const percent = x => (x * 100).toFixed(1) + "%";
  function scores({tp, fp, fn, tn}) {
    return { total:tp+fp+fn+tn, queue:tp+fp, precision:tp/(tp+fp), recall:tp/(tp+fn), f1:2*tp/(2*tp+fp+fn) };
  }
  function error({actual, guess, prior}) {
    const diff = xs => sum(xs.map((x, i) => Math.abs(x - actual[i])));
    return { total:sum(actual), miss:diff(guess), baseline:diff(prior) };
  }
  function match(models, group, device, query) {
    const words = query.trim().toLowerCase().split(/\s+/);
    return models.filter(m => {
      if (group !== -1 && m.group !== group) return false;
      if (device !== "" && m.tier > Number(device)) return false;
      const line = [m.title, m.repo, m.task, m.spec, m.use, m.license].join(" ").toLowerCase();
      return words.every(word => line.includes(word));
    });
  }
  const source = m => "https://huggingface.co/" + m.repo;
  const tier = m => m.tier ? m.tier + " GB 显存" : "CPU 可试";
  function checklist(page, selection) {
    const lines = ["# " + page + " · 试配与验收", "", "设备档位为试配建议。运行前核对模型、底座和素材许可，先测脱敏样本。", ""];
    for (const m of selection) {
      lines.push("## " + m.title + " · " + m.task, "",
        tier(m) + "　" + m.spec + "　" + m.license, "",
        m.use, "", "- [ ] " + m.test, "- [ ] 记录误差、异常和人工复核结论。", "",
        m.limit, "", "[模型卡](" + source(m) + ")" + (m.evidence ? " · [" + m.proof + "](" + m.evidence + ")" : ""), "");
    }
    lines.push("## 实测记录", "", "| 版本与量化 | 硬件 | 样本量 | 通过数 | 总耗时 | 峰值内存与显存 | 复核分钟 |", "|---|---|---|---|---|---|---|", "| | | | | | | |", "");
    return lines.join("\n");
  }
  if (typeof module !== "undefined") {
    module.exports = { sets, weeks, scores, error, match, checklist };
    return;
  }

  const $ = id => document.getElementById(id);
  const security = document.body.dataset.guide === "security";
  const { categories, models } = security ? securityCatalog : specialistCatalog;
  const number = n => n.toLocaleString("zh-CN");
  $("theme").value = document.documentElement.dataset.theme || "system";
  $("theme").onchange = () => {
    document.documentElement.dataset.theme = $("theme").value;
    try { localStorage.setItem("ainav-theme", $("theme").value); } catch {}
  };
  const stat = (n,label) => `<div><strong>${n}</strong><span>${label}</span></div>`;
  function renderAlerts(i) {
    const set = sets[i];
    const {total,queue,precision,recall,f1} = scores(set);
    $("volume").textContent = number(total) + (i ? " 个窗口（加权）" : " 个告警窗口");
    for (const id of ["tp","fp","fn","tn"]) $(id).textContent = number(set[id]);
    $("outcome").innerHTML = `优先复核 <b>${queue}</b> 个窗口，其中 <b>${set.fp}</b> 个误报，另有 <b>${set.fn}</b> 个漏报。`;
    $("stats").innerHTML = stat(percent(precision),"精确率") + stat(percent(recall),"召回率") + stat(f1.toFixed(2),"F1 分数");
    $("interpret").textContent = i
      ? "DEDALE 的正常窗口按完整两周加权。优先队列中近三分之二是误报，即使召回率很高也要预留人工复核时间。"
      : "在实验室的 28 个真实风险窗口里，模型标出 25 个。切换数据集，看看换个环境后人工工作量怎么变。";
  }

  function drawSeries(w) {
    const y = n => 172 - 2.12*n;
    const x = i => 40 + 66*i;
    const line = (xs, kind) => `<g class="${kind}"><polyline points="${xs.map((v,i) => x(i)+","+y(v)).join(" ")}"/>${xs.map((v,i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3.5"><title>周${"一二三四五六日"[i]} · ${v} 件</title></circle>`).join("")}</g>`;
    const days = Array.from("一二三四五六日");
    $("plot").innerHTML = `<svg role="img" aria-label="${w.name}的实际、预测和上周销量折线图。完整数字见下方逐日数据。" viewBox="0 0 460 210">
      ${[0,20,40,60].map(v=>`<path d="M32 ${y(v)}H446"/><text x="23" text-anchor="end" y="${y(v)+5}">${v}</text>`).join("")}
      ${days.map((d,i)=>`<text x="${x(i)}" y="197" text-anchor="middle">周${d}</text>`).join("")}
      ${line(w.prior,"prior")+line(w.guess,"guess")+line(w.actual,"actual")}</svg>`;
    const row = (label,xs) => `<tr><th scope="row">${label}</th>${xs.map(x => `<td>${x}</td>`).join("")}</tr>`;
    $("days").innerHTML = `<table aria-label="每日销量，单位为件"><thead><tr><th scope="col">周</th>${days.map(d=>`<th scope="col">${d}</th>`).join("")}</tr></thead>
      <tbody>${row("实际",w.actual)+row("预测",w.guess)+row("上周",w.prior)}</tbody></table>`;
  }
  function renderDemand(i) {
    const w = weeks[i];
    const {total,miss,baseline} = error(w);
    drawSeries(w);
    $("outcome").innerHTML = `这一周共卖出 <b>${total}</b> 件。逐日绝对误差比沿用上周<b>${miss<baseline?"少":"多"} ${Math.abs(miss-baseline)}</b> 件。`;
    $("stats").innerHTML = stat(percent(miss/total),"预测误差") + stat(percent(baseline/total),"上周基线误差") + stat(miss+" 件","预测绝对误差");
    $("interpret").textContent = i
      ? "周五开始销量突增，演示预测低估了活动影响。应单独评估促销日，先让店长复核，再做采购决定。"
      : "平常周的误差更小。切到促销周再看，同样的方法能否应对需求突增。";
  }
  function changeSet(i) {
    document.querySelectorAll("[data-set]").forEach(btn => btn.setAttribute("aria-pressed", String(+btn.dataset.set===i)));
    if (security) renderAlerts(i); else renderDemand(i);
  }
  document.querySelectorAll("[data-set]").forEach(btn => btn.onclick = () => changeSet(+btn.dataset.set));
  changeSet(0);

  let group = -1, rows = [];
  const filters = $("filters");
  const device = $("device"), query = $("query");
  filters.innerHTML = ["全部任务", ...categories].map((c,i)=>`<button type="button" data-task="${i-1}">${c}</button>`).join("");
  const link = (url,label) => `<a href="${url}" rel="noopener noreferrer" target="_blank">${label} ↗</a>`;
  const guideLinks = security ? {
    mail:["mail","E5 实测 · 20 条工单分拣"],
    privacy:["pii","E5 实测 · 评估报告台账"],
    secgpt:["pentest-report","延伸阅读 · 渗透测试研究"]
  } : {
    emb:["faq","E5 实测 · INT8 检索验收"],
    asr:["asr","同类 CPU 案例 · Paraformer 字幕"],
    chronos:["demand","同系列 CPU 案例 · Tiny 版回测"]
  };
  function example(model) {
    const guide=guideLinks[model.id];
    if (!guide) return "";
    const [key,label]=guide;
    return `<a class="e5-revisit" href="#${key==="pentest-report"?key:"cpu-"+key}">${label} ↑</a>`;
  }
  function render() {
    for (const b of filters.children) b.setAttribute("aria-pressed",String(+b.dataset.task===group));
    rows = match(models, group, device.value, query.value);
    $("count").textContent = rows.length + " / " + models.length + " 款";
    $("save").disabled = !rows.length;
    const research=security && /渗透|pentest|pen[- ]?strategist/i.test(query.value);
    const extra=research ? '<p class="empty">模型目录只列防护工具。<a href="#pentest-report">查看渗透测试专项模型、Agent 与评测导读 ↑</a></p>'
      : !security && /paraformer|字幕|tiny|销量/i.test(query.value)
        ? '<p class="empty"><a href="#cpu-runs">查看独立 CPU 案例 · Chronos-3 Tiny、Paraformer 与 Qwen3-Embedding ↑</a></p>' : "";
    $("cards").innerHTML = extra + rows.map(m=>`
      <article class="model" id="model-${m.id}">
        <div class="task"><span>${m.task}</span><b>${tier(m)}</b></div>
        <h3>${m.title}</h3><p class="spec">${m.spec}</p>
        <p>${m.use}</p>
        <details><summary>怎么验收 · 数据与限制</summary><p>${m.test}</p><p>${m.limit}</p></details>
        ${example(m)}
        <div class="sources">${link(source(m),"模型卡")}${m.evidence?link(m.evidence,m.proof):""}<small>${m.license}</small></div>
      </article>`).join("") || '<p class="empty">当前组合没有推荐项。换个任务、提高试配档位或清除搜索词。</p>';
  }
  function reset(task = -1) {
    group = task;
    device.value = query.value = "";
    render();
  }
  filters.onclick = e => {
    const btn = e.target.closest("[data-task]");
    if (btn) { group = +btn.dataset.task; render(); }
  };
  document.querySelectorAll("a[data-task]").forEach(a => a.onclick = () => reset(+a.dataset.task));
  $("clear").onclick = () => reset();
  query.oninput = device.onchange = render;
  $("save").onclick = () => {
    const doc = checklist(document.querySelector("h1").textContent, rows);
    const url = URL.createObjectURL(new Blob([doc], {type:"text/markdown;charset=utf-8"}));
    const a = document.createElement("a");
    a.href = url;
    a.download = "AINav-" + document.body.dataset.guide + "-models.md";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  render();
})();
