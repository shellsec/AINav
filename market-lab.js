(() => {
  "use strict";
  const { evidence, steps, initial, press, estimate, pilot, prompt } = window.MarketLab;
  const $ = id => document.getElementById(id);
  const yuan = amount => (amount < 0 ? "−¥" : "¥") + Math.abs(amount).toLocaleString("zh-CN",{maximumFractionDigits:2});
  const keys = Array.from($("radioKeys").children);
  const freq = ["88.6","97.2","104.8"];
  let order, state, started, history = [], active = false;
  const roundSummary = r => r.kind + " 版　" + (r.done ? "完成" : "放弃") + " · " + r.clicks + " 次操作 · " +
    r.seconds.toFixed(2) + " 秒" + (r.done ? " · 比最短路径多 " + (r.clicks - (r.kind === "A" ? 3 : 1)) + " 次" : "");
  function display() {
    $("frequency").textContent = freq[state.slot-1];
    $("station").textContent = "台 " + state.slot;
    $("band").textContent = state.menu ? "选台" : "FM";
    $("trialBadge").textContent = "第 " + (history.length+1) + " / 2 轮 · " + state.kind + " 版";
    const names = state.kind === "A" ? ["收藏","下一台","确认"] : ["1","2","3"];
    keys.forEach((key,i) => {
      key.textContent = names[i];
      key.setAttribute("aria-label",state.kind === "A" ? names[i] : "收藏台 " + names[i]);
      key.disabled = !active;
    });
    $("task").textContent = "切到收藏台 2　·　已按 " + state.clicks + " 次";
    $("instruction").textContent = state.menu ? "正在选台，当前候选为台 " + state.slot + "。" :
      state.clicks && state.kind === "A" ? "还没切到目标台，先打开收藏列表。" :
      "从台 " + state.slot + " 切到台 2。按面板上的浅色按钮，计时已开始。";
  }
  function begin() {
    if (history.length !== 1 || active) {
      order = Math.random() < .5 ? ["A","B"] : ["B","A"];
      history = [];
      $("results").hidden = true;
    }
    active = true;
    state = initial(order[history.length]);
    display();
    $("start").textContent = "重新开始";
    $("abandon").hidden = false;
    $("bench").scrollIntoView({block:"nearest"});
    keys[0].focus({preventScroll:true});
    started = performance.now();
  }
  function finish(done) {
    active = false;
    history.push({kind:state.kind,done,clicks:state.clicks,seconds:(performance.now()-started)/1000});
    $("abandon").hidden = true;
    keys.forEach(key => key.disabled = true);
    const last = roundSummary(history.at(-1));
    $("task").textContent = last;
    if (history.length === 1) {
      $("start").textContent = "试另一版 →";
      $("instruction").textContent = "下一轮从收藏台 1 重新开始。";
      $("next").hidden = false;
      $("next").focus({preventScroll:true});
      return;
    }
    $("start").textContent = "重新测试 ↻";
    $("trialBadge").textContent = "对照完成";
    $("instruction").textContent = "结果已记录在下面，也会写入收音机验证包。";
    $("results").hidden = false;
    $("results").innerHTML = `<h3>你的试用记录</h3>${history.map(r=>`<p>${roundSummary(r)}</p>`).join("")}
      <small>A 版最短为「收藏 → 下一台 → 确认」，B 版只需按「2」。时间从每轮开始算起，包含看说明和找按钮。一个人的两次操作会受顺序和熟悉程度影响，无法验证真实按键触感、市场需求或溢价。</small>`;
    $("results").scrollIntoView({block:"nearest"});
  }
  const next = document.createElement("button");
  next.id = "next";
  next.textContent = "试另一版 →";
  next.hidden = true;
  $("abandon").after(next);
  next.onclick = $("start").onclick = () => { next.hidden = true; begin(); };
  $("abandon").onclick = () => { if (active) finish(false); };
  keys.forEach((key,index) => {
    key.disabled = true;
    key.onclick = () => {
      if (!active) return;
      state = press(state,index);
      display();
      if (state.done) finish(true);
    };
  });

  function showRecords(group) {
    for (const b of $("filters").children) b.setAttribute("aria-pressed",String(group === b.value));
    $("records").innerHTML = evidence.filter(e => group === "全部" || e.group === group).map(e => `
      <div class="record"><span>${e.id}</span><div>
        <div><b>${e.model}</b><i>${e.group}</i><a href="${e.url}" target="_blank" rel="noopener">${e.source} ↗</a></div>
        <p>${e.note}</p><details><summary>怎么验证</summary>${e.action}</details>
      </div></div>`).join("");
  }
  for (const group of ["全部",...new Set(evidence.map(e=>e.group))]) {
    const b = document.createElement("button");
    b.value = group;
    b.textContent = group + " " + evidence.filter(e => group === "全部" || e.group === group).length;
    b.onclick = () => showRecords(group);
    $("filters").append(b);
  }
  showRecords("全部");

  const fields = () => Object.fromEntries(new FormData($("money")));
  function finance() {
    const f = fields();
    const n = estimate(f);
    if (!n) return ["请补全数值。净留单量用整数，金额最多两位小数，均在 0–1,000,000 之间。"];
    const a = "A 每台贡献 " + yuan(n.unitA) + "，" + f.qtyA + " 台合计 " + yuan(n.totalA);
    const b = "B 每台贡献 " + yuan(n.unitB) + "，" + f.qtyB + " 台扣除新增投入后 " + yuan(n.totalB);
    const gap = n.delta === 0 ? "两版持平" : "改版后" + (n.delta > 0 ? "多" : "少") + " " + yuan(Math.abs(n.delta));
    const same = n.increment > 0
      ? "两版卖得一样多时，B 每台比 A 多贡献 " + yuan(n.increment) + "。至少要各卖 " + n.equalUnits + " 台，增量才能覆盖投入。"
      : "同销量下，B 的单台贡献没有提高，无法靠等量销售收回新增投入。";
    const match = n.matchA === null ? "B 每台贡献不为正，先查价格和成本，再考虑放量。" :
      "若 A 能卖 " + f.qtyA + " 台，B 至少要卖 " + n.matchA + " 台，才能追平或超过 A。";
    return [gap,a,b,same,match];
  }
  const sales = () => pilot(Object.fromEntries(new FormData($("sales"))),estimate(fields())?.matchA);
  function describePilot(p) {
    if (p.status === "empty") return "尚未录入试卖数据。填完后可算出净留单率、每单获客费和追平 A 所需的有效报价人数。";
    if (p.status === "invalid") return "请填全四项。报价至少 1 人，人数用整数，退款人数 ≤ 付款人数 ≤ 报价人数。花费非负、最多两位小数，各项上限 100 万。";
    const rate = p.rate.toLocaleString("zh-CN",{style:"percent",maximumFractionDigits:4});
    const result = "净留 " + p.net + " 单 · 净留单率 " + rate;
    if (!p.net) return result + "。暂时无法推算每单获客费或所需报价人数，先查未付款和退款原因。";
    const target = p.quotes === null ? "上方暂时没有正的追平目标。" :
      "按这个比例，追平上方 A 方案累计约需向 " + p.quotes.toLocaleString("zh-CN") + " 人有效报价。";
    return result + " · 每单获客 " + yuan(p.acquisition) + "\n" + target;
  }
  function drawPilot() {
    const p = sales();
    $("outcome").textContent = describePilot(p);
    $("useNet").hidden = p.status !== "ok";
  }
  $("sales").onsubmit = e => e.preventDefault();
  $("sales").oninput = drawPilot;
  $("clearSales").onclick = () => { $("sales").reset(); drawPilot(); };
  $("useNet").onclick = () => {
    const p = sales();
    if (p.status !== "ok") return;
    $("money").elements.qtyB.value = p.net;
    drawLedger();
    $("ledger").scrollIntoView({block:"nearest"});
  };
  function drawLedger() {
    drawPilot();
    const parts = finance(), n = estimate(fields());
    if (!n) { $("ledger").textContent = parts[0]; return; }
    $("ledger").innerHTML = `<div>同周期贡献差额 · 假设测算</div><h3 class="${n.delta>0?"up":""}">${parts[0]}</h3>
      <div class="amt">${parts[1]}</div><div class="amt">${parts[2]}</div>
      <p>${parts[3]}</p><p><b style="color:inherit">${parts[4]}</b></p>
      <details><summary>展开公式</summary><small>A =（A 售价 − A 变动成本）× A 净留单量。B =（B 售价 − A 变动成本 − B 新增单台成本）× B 净留单量 − B 一次投入。差额 = B − A。临界销量向上取整。</small></details>
      <small>这里算方案差额，未验证需求或真实利润。${n.unitA<=0 || n.totalB<0 ? "存在非正单台贡献或负的改版结余，先检查成本。" : "先用真实报价和退款后的订单回填。"}</small>`;
  }
  $("money").onsubmit = e => e.preventDefault();
  $("money").oninput = drawLedger;
  $("defaults").onclick = () => { $("money").reset(); drawLedger(); };
  drawLedger();

  const presets = {
    radio:{
      project:"DUNE / 02 床头收音机 · 睡前想快速切换常听台的用户",
      notes:evidence.map(e => e.id + " " + e.model + "（" + e.source + "）" + e.note + "\n" + e.url).join("\n"),
      offer:"正在做一款床头收音机的按键样件。想请最近一周用过收音机的人试两版换台方式，约十分钟。现阶段只招募试用，不接受预付款。"
    },
    mini:{
      project:"门店改价校验小程序 · 经常更新外卖菜单的店主",
      notes:"待证假设：店主需要在发布前识别漏改规格和错价。\n待采集：两份已获授权的历史价表、上次改价的操作路径、错价造成的实际返工时间。",
      offer:"想找一家刚改过菜单的门店，用两张脱敏价表试一次自动查差。你核对错价结果，我记录漏报。测试阶段不连接门店后台。"
    },
    service:{
      project:"买家评论归因服务 · 刚上新又频繁收到相似售后问题的品牌",
      notes:"待证假设：商家愿意为可复核的退货原因和改进建议付费。\n待采集：经授权且脱敏的评论、退货代码、过去一次改版的实际投入。",
      offer:"我在测试一页买家问题清单。先用三条公开评论做演示，想请你指出有没有归错原因。涉及内部工单只在授权后处理。"
    },
    own:{project:"",notes:"",offer:"我们正在验证【目标人群】在【具体场景】遇到的【问题】，想邀请最近有过类似经历的人试一下【原型】，预计【时长】，不收款。"}
  };
  const drafts = new Map();
  let current = "radio", selected = 0;
  function updatePrompt() {
    const project = $("project").value, notes = $("notes").value;
    drafts.set(current,{project,notes});
    $("prompt").value = prompt(steps[selected],project || "项目待补充",notes);
    $("notice").textContent = "";
  }
  function changeTemplate() {
    current = $("template").value;
    const data = drafts.get(current) || presets[current];
    $("project").value = data.project;
    $("notes").value = data.notes;
    updatePrompt();
  }
  function showStep(i) {
    selected = i;
    const step = steps[i];
    for (const b of $("stages").children) b.setAttribute("aria-pressed",String(Number(b.value) === i));
    $("stageChoice").value = String(i);
    $("stepBody").innerHTML = `<h3>${step.title}</h3>
      <div class="stepcols"><div><b>交给 AI</b><p>${step.ai}</p></div>
      <div><b>需要你确认</b><p>${step.human}</p></div>
      <div><b>收音机怎么做</b><p>${step.action}</p></div></div>
      <div class="row"><strong>产出　${step.output}</strong><a href="#kit">拿这一步的提示词 ↓</a></div>`;
    updatePrompt();
  }
  steps.forEach((step,i) => {
    const b = document.createElement("button");
    b.value = i;
    b.innerHTML = `<small>${step.day}</small>${step.name}`;
    b.onclick = () => showStep(i);
    $("stages").append(b);
    $("stageChoice").add(new Option(step.name + " · " + step.output,i));
  });
  $("stageChoice").onchange = () => showStep(Number($("stageChoice").value));
  $("project").oninput = $("notes").oninput = updatePrompt;
  $("template").onchange = changeTemplate;
  changeTemplate();
  showStep(0);

  function validate() {
    if ($("project").value.trim()) return true;
    $("notice").textContent = "先填产品和目标人群。";
    $("project").focus();
    return false;
  }
  $("copy").onclick = async () => {
    if (!validate()) return;
    try {
      await navigator.clipboard.writeText($("prompt").value);
      $("notice").textContent = "已复制。请粘贴到选好的模型。";
    } catch {
      $("prompt").focus();
      $("prompt").select();
      $("notice").textContent = "已选中，请手动复制。";
    }
  };
  function file(name,type,body,status = "notice") {
    const a = document.createElement("a");
    const href = URL.createObjectURL(new Blob([body],{type:type+";charset=utf-8"}));
    a.href = href;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href),10000);
    $(status).textContent = "已生成 " + name;
  }
  const tables = {
    trends:"记录编号,平台,原始链接,关键词,地区,统计周期,对照周期,指标与单位,本期数值,同期数值,未收录或异常原因,待核实问题",
    rivals:"记录编号,采集日,平台,原始链接,型号或替代品,使用人群,标价元,到手价元,会员及折扣条件,运费与售后,核心功能,完成目标所需步骤,好评出处,差评出处,待验证差异",
    quotes:"记录编号,报价日,有效期,供应商代号,图纸版本,样品费元,一次性工装费元,工装归属,起订量,100台含税到仓单价元,500台含税到仓单价元,交期,首件验收,预计良率,返工及退换条款,书面报价出处"
  };
  for (const button of document.querySelectorAll("[data-table]")) {
    const id = button.dataset.table;
    button.onclick = () => file(id + ".csv","text/csv","\uFEFF" + tables[id] + "\r\n","tableNote");
  }
  $("sheet").onclick = () => {
    const header = "匿名编号,渠道,使用者或购买者,最近一次发生时间,实际行为,替代方法,支出或耗时,证据出处,反例,先试版本,第几次,版本,完成或放弃,用时秒,操作次数,误触次数,是否求助,真实报价元,付款元,退款元,后续动作";
    file("interviews.csv","text/csv","\uFEFF" + header + "\r\n");
  };
  $("download").onclick = () => {
    if (!validate()) return;
    if (current === "radio" && !estimate(fields())) {
      $("notice").textContent = "请先补全成本和销量。";
      $("money").reportValidity();
      return;
    }
    const {project,notes} = drafts.get(current);
    const lines = [
      "# " + project, "AINav · 新品验证包　" + new Date().toLocaleDateString("zh-CN"),
      "## 调研底稿", notes || "待采集。请使用脱敏编号和可复核的原始出处。",
      "## 首轮访问", "从最近真的做过这件事的人开始。先征得同意，未经许可不录音。分别问使用者和付款人。每次留一条能推翻假设的记录。",
      "1. 最近一次是什么时候？请按当时的样子演示一下。\n2. 哪一步最麻烦？你最后怎么解决？\n3. 上次实际花了多少钱或多少时间？谁付钱？\n4. 有哪一次它完全没造成麻烦？\n5. 下次愿意带自己的材料或设备再试一遍吗？",
      "## 最小验证", "事先写下一个目标动作和停止条件。只改一个变量，分成 AB 和 BA 两组轮换。记录完成、放弃、时间、失误和求助。小样本用于发现问题，不推算市场份额。",
      "## 试用招募草稿",presets[current].offer,
      "## 首单报价模板", "本次交付【范围、数量和文件】。验收按【标准】。含【次数】次修改。【日期】前交付。含税与运费口径【填写】。报价【金额】元。确认交付能力、退款条件和授权后再收款。",
      "## 同周期复盘", "| 渠道 | 有效触达 | 完成试用 | 已报价 | 已付款 | 已退款 | 净留单 | 渠道成本 | 改进动作 |\n|---|---:|---:|---:|---:|---:|---:|---:|---|\n| 待填 | | | | | | | | |"
    ];
    if (current === "radio") {
      const f = fields();
      lines.push("## 本机换台实验",history.length ? history.map(roundSummary).join("\n") : "未记录完成的轮次。","单次网页自测，不能代表真实客群。","## 方案测算（输入假设，非成交）",
        `A 每台 ${f.priceA} 元，B 每台 ${f.priceB} 元。原单位变动成本 ${f.cost} 元，改版另增 ${f.add} 元。改版一次投入 ${f.fixed} 元。净留单量 A 为 ${f.qtyA} 台，B 为 ${f.qtyB} 台。`,
        ...finance());
      const p = sales();
      lines.push("## B 版试卖（自行填写，未核验）");
      if (p.status === "ok") {
        lines.push("有效报价 " + p.offered + " 人，付款 " + p.paid + " 人，取消或退款 " + p.returned + " 人，渠道花费 " + yuan(p.spend) + "。",describePilot(p),"仅按本轮比例反推，渠道费需在变动成本中核对一次。");
      } else {
        lines.push(p.status === "empty" ? "尚未录入试卖数据。" : "记录不全或有误，本次未纳入试卖数据。");
      }
    }
    lines.push("## 六步提示词","以下各步与上方调研底稿一起交给模型。涉及成交与数量的结论须另附真实记录。");
    steps.forEach((s,i) => lines.push("### " + (i+1) + ". " + s.name + " · " + s.output, prompt(s,project,notes ? "本次资料见前文「调研底稿」。" : "")));
    lines.push("原页 https://aiv123.com/market-lab.html");
    file("product-validation-"+current+".md","text/markdown",lines.join("\n\n"));
  };
})();
