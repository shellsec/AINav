(() => {
  "use strict";
  const listings = "https://www.upwork.com/services/product/";
  const offers = {
    mail: {
      name:"英文邮件分拣", model:"DistilRoBERTa · INT8", price:69, minutes:35, other:5,
      order:"给跨境店铺整理 20 条英文工单，按复核优先级排队。",
      source:"Upwork 邮件处理", jobs:"email-handling", keywords:"Inbox triage、客服工单整理",
      buyer:"联系跨境店铺或客服外包团队。只接店主授权导出的纯文本，先让对方圈出最担心漏掉的来信。",
      pitch:"给我 3 条匿名样本和升级标准，我先返一张分拣表。确认后做 20 条，逐条说明排前面的原因。",
      handoff:"交分拣 CSV、规则说明和一次改标。按编号核对 20 条无缺失，抽查低优先级，账务争议由店主确认。不登录邮箱、不删信。",
      budget:"沟通 10 分钟、逐条核对 20 分钟、交接 5 分钟。",
      market:listings+"admin-customer-support-your-inbox-managed-daily-sorted-important-mail-flagged-and-spam-filtered-2130938658738290223",
      comparison:"Upwork 挂牌 $20，含 2 小时邮箱整理和规则设置，按服务包收费。",
      more:["猪八戒 · 表格匹配需求","HDzBxvNGignvRqIy","可延伸到按编号对表，原需求涉及资料收集。"],
      read:"20 条虚构英文工单里，8 条是客户转述的风险。模型按邮件内容打分，人工标签按是否应优先跟进，两种任务有差异。",
      limit:"提醒词和样本一起设计，只用于演示。两队都要复核，这组数字不能代表真实钓鱼邮件检出率。",
    },
    pii: {
      name:"评估报告脱敏", model:"OpenAI Privacy Filter · Q4", price:159, minutes:85, other:10,
      order:"给授权评估团队整理 10 条整改记录，交一份去掉个人信息的对外台账。",
      source:"Upwork 数据清理", jobs:"data-cleansing", keywords:"PII redaction、审计资料整理",
      buyer:"找信息化服务商、合规外包团队。先确认已授权的材料、允许保留的列、接收人和删除日期，报价阶段只收虚构样表。",
      pitch:"我按编号整理责任组、回执和待补件。先看两行模拟样表，确认字段后再在约定环境内处理。",
      handoff:"只交字段白名单内的台账，复核所有行和附件名。内部标注与原文分开保管。按约定销毁临时件并留交接记录，不签技术复测结论。",
      budget:"确认范围 20 分钟、脱敏复核 45 分钟、交接及清理 20 分钟。",
      market:listings+"admin-customer-support-clean-structured-data-and-strict-pii-redaction-from-raw-transcripts-2114332701098626257",
      comparison:"Upwork 挂牌 $35，最多 2,000 英文词或 500 行的转写稿清理与脱敏，范围不含安全评估。",
      more:["猪八戒 · 联系方式脱敏","sEvn3sgz09tBU9L6","原需求是整套供需平台，脱敏只是一个子项。"],
      read:"先把 10 条虚构中英交接备注交给模型，检查能否遮住姓名、电话和邮箱。再单独导出约定字段，整列备注不外发。",
      limit:"R08 漏掉一个邮箱，R05 把「尚未补交材料」也遮住了。只有整段被遮住才算覆盖。核对时还要检查是否误删整改状态。",
    },
    demand: {
      name:"门店销量回测", model:"Chronos-3 Tiny · FP32", price:299, minutes:135, other:15,
      order:"为一家水果店复盘 3 款商品的 12 周销量，判断预测能否帮店主备货。",
      source:"Upwork 预测分析", jobs:"forecasting", keywords:"销量预测、销售数据分析",
      buyer:"找生鲜店主、连锁店运营或代运营商。请对方先发匿名表头，确认销量单位、缺货记录和促销日期。",
      pitch:"我用前几周的销量预测后面四周，和直接照抄上周比。先看一款商品，误差大的日期也会标出来。",
      handoff:"交日销量、逐日预测区间和分周误差表。复核三款商品共 84 行，单列促销日，解读一次。备货还要扣库存与在途量，不承诺节省金额。",
      budget:"沟通与清洗 45 分钟、核数 60 分钟、解读和一次修订 30 分钟。",
      market:listings+"development-it-a-sales-or-demand-forecasting-model-for-your-business-data-2120054544808479684",
      comparison:"Upwork 挂牌 $50，含两种模型、两个情景和五张图，范围大于这份回测。",
      more:["猪八戒 · 外贸订单分析","XyPoWwqJkKFTMOrm","原需求还含业务员效率分析。"],
      read:"用 252 条模拟日销量，每次只看当时已有的记录。每周向前预测 7 天，连续验 4 周。总绝对误差除以总销量得到 WAPE，越小越好。",
      limit:"绝对误差少了 68 件，其中 49 件来自第 12 周。第 11 周周日蜜橘促销，实际 70 袋，中位预测 41 袋，连预测的 90 分位也只有 51 袋。这天要单独看活动计划。",
    },
    asr: {
      name:"商品字幕校对", model:"中文 Paraformer · INT8", price:29, minutes:15, other:2,
      order:"给两条 15 秒商品短片校对字幕，沿用客户时间码，核对品名和标点。",
      source:"Upwork 转写", jobs:"transcription", keywords:"中文字幕、SRT proofreading",
      buyer:"找短视频剪辑师、口播博主或电商代运营。要带时间码的字幕、干净音轨、品牌词表和素材授权。",
      pitch:"先发一段 15 秒口播和品牌写法，我返一份标出错字的字幕。两条短片按起步价算，含一次修订。",
      handoff:"实单需逐句复听，回放检查六处起止点和品名，再交 UTF-8 SRT 与改字表。本站包内分开保存机器稿与既有参考稿，未做自动打轴。",
      budget:"沟通 5 分钟、复听校对 7 分钟、导出和返修预留 3 分钟。",
      market:"https://fanyi-video.baidu.com/doc",
      comparison:"百度视频翻译服务列出中文转写 ¥5/分钟。这里按两条短片收起步价，含品名校对，不按录音秒数折算。",
      more:["猪八戒 · 字幕添加","Qv20Y6CJ1Qlm5D5x","原需求还包含视频制作，不能当纯字幕报价。"],
      read:"两段站内 Kokoro 合成配音合计 30 秒，沿用 6 个时间段，合计 18.871 秒。每段前后各多取 0.2 秒。推理时不提供参考文字。",
      limit:"按句比较，去标点和空格后计算字符增删改。样本很短，不能据此预估多人会议或整小时音频的表现。",
    },
    faq: {
      name:"客服知识库验收", model:"Qwen3-Embedding 0.6B · INT8", price:199, minutes:90, other:10,
      order:"帮售后团队验收两本说明书的检索效果，查出客服最容易引用错的条款。",
      source:"Upwork 技术文档", jobs:"technical-documentation", keywords:"FAQ audit、知识库验收",
      buyer:"找小家电售后、公众号客服承包商或知识库实施方。先拿脱敏问法、已确认的型号和当前版手册，冻结 20 道有标准答案的验收题。",
      pitch:"我先用一个保修问题做样表，把前三条依据和页码排出来。正式交 20 题的错例表和修订建议，方便你上线前验收。",
      handoff:"交 30 条候选、20 道题和逐题排名表。分开标注部件与整机、报修入口与材料、申请与进度查询。人工核对错例的型号、页码和版本，改完用同一组题复查。",
      budget:"确认口径 20 分钟、逐题对照 50 分钟、整理建议和交接 20 分钟。",
      market:listings+"development-it-an-llm-evaluation-report-with-test-cases-and-prioritized-fixes-2127640809969221794",
      comparison:"Upwork 挂牌 $120，包含 20 组输入输出评审、打分表与 5 项修改建议，含生成回答评审。",
      more:["猪八戒 · 公众号客服知识库","KX8SpfbZw6vsgKum","原需求含公众号对接，验收只是其中一环。"],
      read:"两款虚构打印机各 15 条候选。已知型号后只在同款内排序，正确原文、版次与页码都一致才算命中。",
      limit:"只测了 20 道有依据的问题。另 10 道边界题未计分，未验证拒答、自动辨认型号或回答生成。相似度不能当正确率。",
    }
  };

  function estimate({price, minutes, other, hourly, cut, power, tariff}, seconds) {
    const electric = power * seconds / 3600000 * tariff;
    const labor = minutes * hourly / 60;
    const fee = price * cut / 100;
    const cost = electric + labor + other + fee;
    return {electric, labor, fee, cost, profit:price-cost, floor:(electric + labor + other)/(1-cut/100)};
  }

  const terms = {
    mail:["已授权导出的英文主题、正文和复核优先级标准","20 条带编号的分拣表、规则说明、一次改标","行数与原件一致，模型与规则依据分列，异常由店主复核。服务不涉及登录、删信及自动回复。"],
    pii:["书面授权、受控环境内的 10 条评估后交接记录、字段白名单和保留期限","一份只含约定字段的整改跟踪表，分列待复核与待补件","逐行核对编号、材料及回执，去掉备注和个人信息。仅整理资料，技术复测及结论由授权评估方负责。"],
    demand:["3 款商品连续 12 周的日销量，标注单位、促销和缺货日期","历史销量清单、后 4 周逐日预测与区间、分组误差表、一次解读和一次修订","共核对 84 条回测结果，与上周同日基线对照，标记活动日期。本单不代下采购单，不承诺销量。"],
    asr:["两段各 15 秒的授权中文录音、已有字幕时间码、品牌词表","两份 UTF-8 SRT 校订稿、改字表、一次修订","按原有时间码逐句回放，核对品名、字幕与音频。新增打轴、翻译与视频剪辑另计。"],
    faq:["两款产品的现行说明书、30 条候选、20 道标好型号且有依据的验收题及标准出处","候选表、验收题、逐题前三条引用和排名表、错例修订建议","逐题核对条款原文、型号、版次和页码。本次仅验收检索，未含生成、拒答或系统对接。"]
  };
  function offerDraft(id, price) {
    const [input,output,check]=terms[id];
    return [
      "# "+offers[id].name+" · 报价草案", "", "客户 __________　项目 __________", "",
      "## 服务报价", "", "人民币 "+Number(price).toFixed(2)+" 元，限以下范围。新增工作需双方另行确认。", "",
      "## 客户提供", "", input+"。", "", "## 交付清单", "", output+"。", "",
      "## 验收方式", "", check, "", "## 双方确认", "",
      "- 交付日 __________　验收期 __________　付款约定 __________",
      "- 资料授权范围 __________　收件人 __________　删除日期 __________",
      "- 双方确认 __________　日期 __________", ""
    ].join("\n");
  }

  if (typeof module !== "undefined") {
    module.exports = {offers, estimate, offerDraft};
    return;
  }
  const data = window.e5Results;
  if (!data) return;
  const ids = document.body.dataset.guide === "security" ? ["mail","pii"] : ["demand","asr","faq"];
  const tabs = document.getElementById("e5-tabs");
  const detail = document.getElementById("e5-detail");
  const external = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
  const safe = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const currency = n => (n<0?"−":"")+"¥"+Math.abs(n).toFixed(2);
  const values = Object.fromEntries(ids.map(id => {
    const {price,minutes,other} = offers[id];
    return [id,{price,minutes,other,hourly:60,cut:10,power:300,tariff:.6}];
  }));

  function metrics(id, r) {
    const s = r.stats;
    switch (id) {
      case "mail": return [[s.tp+"/"+(s.tp+s.fn),"模型挑出"],[s.added+" 条","规则补回"],[s.combinedFalse+" 条","合并后误提"]];
      case "pii": return [[s.covered+"/"+s.total,"模型完整遮盖"],[s.extraChars+" 字","多遮非空字符"],[s.pending+" 份","材料待补"]];
      case "demand": return [[s.wapePct.toFixed(2)+"%","模型误差"],[s.baselineWapePct.toFixed(2)+"%","照抄上周"],[s.deltaPp.toFixed(2),"降低百分点"]];
      case "asr": return [[s.matched+"/"+s.segments,"逐句相符"],[s.edits+"/"+s.characters,"编辑数 / 字数"],[(100*s.cer).toFixed(3)+"%","字错率"]];
      case "faq": return [[s.top1+"/"+s.total,"首条命中"],[s.top3+"/"+s.total,"前三条命中"],[s.total-s.top1+" 题","首条出错"]];
    }
  }

  function sample(id, r) {
    if (id === "demand") {
      return `<div class="e5-sample">
        <div class="e5-legend">逐周误差　<strong>● 模型</strong>　<span>● 上周同日</span></div>
        ${r.chart.map(([week,base,actual])=>`<div class="e5-bar"><b>${week}</b>
          <i><u style="width:${actual*3.6}%"></u><u style="width:${base*3.6}%"></u></i>
          <strong>${actual.toFixed(1)}%</strong><span>${base.toFixed(1)}%</span></div>`).join("")}
        <p>按袋或盒各计一件，共 ${r.stats.actual} 件。模型在 84 条里胜 44 条、平 13 条、负 27 条。绝对误差从 ${r.stats.baselineAbs} 件降到 ${r.stats.modelAbs} 件。</p>
      </div>`;
    }
    if (id === "mail") {
      const marks = {hit:"模型命中",fix:"规则补回",flag:"误提",other:"常规"};
      return `<div class="e5-sample">
        <div class="e5-tiles">${r.chart.map((kind,i)=>`<b class="${kind}" title="${marks[kind]}" aria-label="工单 ${i+1} ${marks[kind]}">${String(i+1).padStart(2,"0")}</b>`).join("")}</div>
        <div class="e5-key">${Object.entries(marks).map(([k,label])=>`<span><i class="${k}"></i>${label}</span>`).join("")}</div>
        <p>M02 提到有人冒名，提醒词补回。M14 只是预防欺诈的培训通知，也被排进优先队列。</p>
      </div>`;
    }
    if (id === "pii") {
      return `<div class="e5-sample">
        <div class="e5-legend">每条备注 · 完整遮盖 / 人工标注</div>
        <div class="e5-pii">${r.chart.map(([no,hit,total])=>`<div class="${!total?"other":hit===total?"clean":"flag"}">${no}<b>${total?hit+" / "+total:"无标注"}</b></div>`).join("")}</div>
        <p>台账只保留编号、事项、责任组、材料、回执号和状态。R02 缺审批流水，标为待补件。R01 有回执，仍待复核。</p>
      </div>`;
    }
    if (id === "asr") {
      return `<div class="e5-sample"><div class="e5-legend">听合成配音，核对商品名</div>
        ${[["晨蓝陶杯","case399",2],["蜜橘","case-citrus",4]].map(([name,folder,i])=>`
          <p><span>机器稿</span>　${safe(r.chart[i][1])}<br><strong>参考稿　${safe(r.chart[i][2])}</strong></p>
          <audio aria-label="${name}录音" controls preload="none" src="${folder}/voice.wav"></audio>`).join("")}
      </div>`;
    }
    return `<div class="e5-sample"><div class="e5-legend">首条未命中的 ${r.chart.length} 道题</div>
      ${r.chart.map(([sku,q,wrong,right,page,rank],i)=>`<details ${i===0?"open":""}>
        <summary>${safe(sku)} · ${safe(q)}　正确条款排第 ${rank}</summary>
        <p><span>排第一　${safe(wrong)}</span><br><strong>应引用　${safe(right)}</strong><br>${safe(page)}</p>
      </details>`).join("")}</div>`;
  }

  const stages = {imports:"加载依赖",load:"载入模型",input:"生成样本",prepare:"准备输入",infer:"模型推理",
    forecast:"预测与基线",score_export:"评分与导出",export:"核数与导出",other:"进程及其余开销"};
  function timing(id,r) {
    const modelSite=id==="asr"?"https://modelscope.cn/models/":"https://huggingface.co/";
    const base="studio-examples/e5/"+id;
    return `<div class="e5-record">
      <div class="lab-top"><h3>${r.wall.toFixed(2)} 秒 <small>单次实测</small></h3>${external(modelSite+r.model, offers[id].model)}</div>
      <p class="fine">${offers[id].read}</p>
      <div class="e5-metrics">${metrics(id,r).map(([n,title])=>`<div><b>${n}</b>${title}</div>`).join("")}</div>
      ${sample(id,r)}
      <p class="e5-warning">${offers[id].limit}</p>
      <div class="e5-downloads">
        <a class="primary" href="${base}.zip" download>下载样件 ZIP ↓</a>
        <a href="${base}/run.json">运行记录</a>
        <a href="${base}/energy.json">能耗记录</a>
        ${id==="pii"?`<a href="${base}/synthetic-audit.csv" download>虚构备注对照</a>`:""}
      </div>
      <details class="e5-time">
        <summary>展开分步耗时与能耗口径</summary>
        <p>${r.start.slice(0,10)} ${r.start.slice(11,19)} 开始（北京时间），从启动 Python 子进程到退出，含读盘和校验。总耗时取 energy.json 的 wallSeconds，run.json 记录进程内各阶段，差额含启动、校验与退出。模型已在本机，不含安装、下载、样件打包、人工与获客。</p>
        ${Object.entries(r.stages).map(([stage,t])=>`<div><span>${stages[stage]}</span><i><b style="width:${100*t/r.wall}%"></b></i><span>${t.toFixed(3)} 秒</span></div>`).join("")}
        <p>两颗 CPU 封装合计 ${r.packageMWh.toFixed(2)} mWh，区间均功率 ${r.watts.toFixed(1)} W。${external("https://learn.microsoft.com/en-us/windows-hardware/drivers/powermeter/energy-meter-interface","Windows 能耗计数器")}按运行前后差值计算，含后台负载。整机另按假设功率估算，不重复计费。</p>
        <p><a href="https://github.com/shellsec/AINav/tree/main/scripts/e5">复现脚本与环境说明 ↗</a></p>
      </details>
    </div>`;
  }

  function quote(id) {
    const p=values[id];
    const input=(key,label,max=100000)=>`<label>${label}<input type="number" inputmode="decimal" step="any" min="0" max="${max}" name="${key}" value="${p[key]}"></label>`;
    return `<div class="e5-quote">
      <div class="lab-top"><h3>这一单能剩多少？</h3><small>试报价 · 未成交</small></div>
      <div class="e5-fields">${input("price","报价（元）")}${input("minutes","人工（分钟）")}</div>
      <div id="e5-profit" aria-live="polite"></div>
      <details>
        <summary>调整时薪、抽成和用电假设</summary>
        <div class="e5-fields">
          ${input("hourly","时薪（元）")}${input("cut","渠道费率（%）",99)}
          ${input("power","整机功率（W）")}${input("tariff","电价（元/度）",100)}
          ${input("other","折旧等杂费（元）")}
        </div>
        <p>整机电费按假设瓦数 × 实测秒数 ÷ 3,600,000 × 电价计算。只计算运行时间，待机、安装与重复试跑可计入杂费。</p>
        <p>税前利润按报价扣除人工、渠道费、整机电费和杂费计算。保本价按渠道费率反推，向上取整到分。输入非负数，费率最高 99%。</p>
      </details>
      <p class="fine">默认工时含${offers[id].budget}以上均为试算假设，按你的实际工时和费率修改。</p>
      <button id="e5-export" type="button">导出报价草案 .md ↓</button><span class="fine">仅含对客信息</span>
    </div>`;
  }

  function update(id) {
    const out=detail.querySelector("#e5-profit");
    const inputs=[...detail.querySelectorAll(".e5-fields input")];
    const invalid=inputs.find(x=>x.value==="" || !x.validity.valid);
    detail.querySelector("#e5-export").disabled=!!invalid;
    if (invalid) {
      out.textContent="请检查"+invalid.parentElement.textContent+"，填写 0 至 "+invalid.max+" 之间的数值。";
      return;
    }
    const p=Object.fromEntries(inputs.map(x=>[x.name,x.valueAsNumber]));
    values[id]=p;
    const c=estimate(p,data[id].wall);
    out.innerHTML=`<div class="e5-balance ${c.profit<0?"e5-loss":""}"><div>
        <span>预计税前${c.profit<0?"亏损":"利润"}</span><b>${currency(Math.abs(c.profit))}</b>
      </div><div><span>预计总成本</span><b>${currency(c.cost)}</b></div></div>
      <div class="e5-cost"><span>人工 · ¥${p.hourly}/小时</span><b>${currency(c.labor)}</b>
      <span>渠道 · ${p.cut}%</span><b>${currency(c.fee)}</b>
      <span>整机电费估算 · ${p.power} W × ¥${p.tariff}/度</span><b>¥${c.electric.toFixed(5)}</b>
      <span>折旧等杂费</span><b>${currency(p.other)}</b>
      <span>实测 API 费用</span><b>¥0</b>
      <strong>保本报价</strong><strong>${currency(Math.ceil(c.floor*100)/100)}</strong></div>
      <p class="fine">CPU 封装实测 ${data[id].packageMWh.toFixed(2)} mWh，未接整机插座电表。尚无真实订单利润。</p>`;
  }

  function delivery(o) {
    return `<div class="e5-delivery"><article>
        <b>01　去哪找单</b><p>${o.buyer}</p>
        <p>搜「${o.keywords}」</p>
        ${external("https://www.upwork.com/freelance-jobs/"+o.jobs+"/", o.source)}
      </article><article>
        <b>02　第一句怎么谈</b><p>“${o.pitch}”</p>
        ${external("https://m.zbj.com/xq/"+o.more[1]+".html",o.more[0])}
        <p class="fine">${o.more[2]}</p>
      </article><article>
        <b>03　怎么交付验收</b><p>${o.handoff}</p>
        <p>双方确认清单后按平台约定结算、留回执。新增范围另报。</p>
      </article></div>
      <p class="fine">${external(o.market,"公开价格参考")}　${o.comparison} 挂牌和历史需求用于了解范围，不能当成交价或在招承诺。</p>`;
  }

  tabs.innerHTML=ids.map(id=>`<button type="button" data-run="${id}" aria-controls="e5-detail">
    <span>${offers[id].name}</span><small>${data[id].wall.toFixed(2)} 秒</small></button>`).join("");
  function show(id) {
    for (const button of tabs.children) button.setAttribute("aria-pressed",String(button.dataset.run===id));
    detail.innerHTML=`<p class="e5-order" aria-live="polite">${offers[id].order}</p>
      <div class="e5-layout">${timing(id,data[id])}${quote(id)}</div>${delivery(offers[id])}`;
    detail.oninput=()=>update(id);
    detail.querySelector("#e5-export").onclick=()=>{
      const file=new Blob([offerDraft(id,values[id].price)],{type:"text/markdown;charset=utf-8"});
      const link=document.createElement("a");
      link.href=URL.createObjectURL(file);
      link.download=offers[id].name+"-报价草案.md";
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    };
    update(id);
  }
  function fromHash() {
    const id=ids.find(k=>location.hash==="#cpu-"+k);
    if (!id) return false;
    show(id);
    document.getElementById("cpu-runs").scrollIntoView();
    return true;
  }
  tabs.onclick=e=>{
    const button=e.target.closest("[data-run]");
    if (!button) return;
    const id=button.dataset.run;
    show(id);
    history.replaceState(null,"","#cpu-"+id);
  };
  window.addEventListener("hashchange",fromHash);
  if (!fromHash()) show(ids[0]);
})();
