(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const {host,profile,number,yuan,range,priceNote,exclusions,costRefs,gpuLink,llmSource,attribution} = localCapacity;
  const {jobs,packages,initial,estimate,limits,rateUnit,lineup} = studioPlanner;
  const states = new Map(packages.map(p=>[p.id,initial(p.id)]));
  const link = (url,label) => `<a href="${url}" rel="noopener noreferrer" target="_blank">${label} ↗</a>`;
  const labels = {hours:"每日开机（小时）",load:"有效开机率（%）",yield:"素材可用率（%）",operator:"每日人工（小时）",review:"每单人工（分钟）",wage:"人工时薪（元）",tariff:"电价（元/度）",goal:"摊销总单数",extra:"共享存储、网络与其他一次性投入（元）"};
  const refUrls = {voice:"https://github.com/FunAudioLLM/CosyVoice",asr:"local-ai.html?tool=whisper-cpp"};
  function workflow(k,step) {
    return refUrls[k] || "local-hardware.html?gpu="+step.gpu+"&model="+lineup[step.gpu].roles[k];
  }
  function publicGuide(k,step) {
    if (k==="voice") return refUrls.voice;
    if (k==="asr") return "https://github.com/ggml-org/whisper.cpp";
    if (k==="image") return "https://docs.comfy.org/tutorials/flux/flux-2-klein";
    return hardwareCatalog.models.find(m=>m.id===lineup[step.gpu].roles[k]).url;
  }
  function field(label,path,value,min,max,step="any",placeholder="") {
    return `<label>${label}<input type="number" name="${path}" value="${value ?? ""}" min="${min}" max="${max}" step="${step}" inputmode="${step===1?"numeric":"decimal"}" ${placeholder ? 'placeholder="' + placeholder + '"' : "required"}></label>`;
  }
  const names = {v16:"X99 + V100 16G", "3060":"3060 12G", "5060ti":"5060 Ti 16G", cpu:"已有 CPU 主机"};
  const active = (state,id) => Object.values(state.steps).some(t=>t.gpu===id && t.amount>0);
  const countDay = (s,q) => number(q.daily) + " " + s.plan.unit;
  const fleetName = (s) => Object.entries(s.nodes).filter(([id])=>active(s,id)).map(([id,n])=>names[id]+(n.count>1?" × "+n.count:"")).join(" / ");
  const orderChanged = s => Object.entries(s.steps).some(([k,v])=>v.amount !== (s.plan.order[k] || 0));
  const service = (s,q) => orderChanged(s) ? q.perOrder : s.plan.goods;
  const settingsField = k => field(labels[k],"settings."+k,current.settings[k],...limits[k],k==="goal"?1:"any");
  const planFromURL = new URLSearchParams(location.search).get("plan");
  let current = states.get(planFromURL) || states.get("solo");
  if (location.hash.startsWith("#rig=")) {
    try {
      current=studioOrders.unpack(current.plan.id,location.hash.slice(5));
      states.set(current.plan.id,current);
    } catch { $("scenario").dataset.error="配置无法读取，已恢复设备预设。"; }
  }

  $("theme").value = document.documentElement.dataset.theme;
  $("theme").onchange = () => {
    document.documentElement.dataset.theme = $("theme").value;
    try {localStorage.setItem("ainav-theme",$("theme").value);} catch {}
  };
  $("references").innerHTML = `<p>${priceNote} ${exclusions}</p><p>${costRefs.map(([name,url])=>link(url,name)).join(" · ")}</p>
    <p>${attribution} ${link(llmSource,"原始数据")} · ${link("https://creativecommons.org/licenses/by/4.0/","许可")}</p>`;
  $("offers").innerHTML = packages.map(p=>`<tr data-plan="${p.id}">
    <th scope="row"><button type="button">${p.name}</button></th>
    <td data-label="设备组合"></td><td data-label="整套新增投入"></td>
    <td data-label="每单交付"></td><td data-label="预计每天"></td></tr>`).join("");

  function setup() {
    const {plan,nodes,steps} = current;
    $("title").textContent = plan.name+" · 整套清单";
    $("buy").hidden=plan.id==="subtitles";
    $("scenario").textContent = ($("scenario").dataset.error||"")+plan.demo;
    $("source").textContent = plan.input;
    $("tag").textContent = plan.name+" · 新增投入";
    $("steps").innerHTML = Object.entries(steps).map(([k,t])=>`<div class="line" id="row-${k}">
      <div><b>${jobs[k].name}</b> · ${t.ref.name}<small>${names[t.gpu]} · ${k==="asr"?"排产假设，需实测":link(t.ref.url,t.ref.short)}</small>
      ${t.ref.ram && t.ref.ram!==profile(t.gpu).ram ? "<small>原测主存 "+t.ref.ram+"GB，与预设不同，速度供参考</small>":""}</div>
      ${field("数量（"+jobs[k].unit+"）","steps."+k+".amount",t.amount,0,jobs[k].max,1)}
      ${field("速度（"+rateUnit[k]+"）","steps."+k+".rate",t.rate,0.01,100000)}
      <div class="time" id="time-${k}"></div></div>`).join("");
    $("nodes").innerHTML = Object.entries(nodes).map(([id,n])=>{
      const g = profile(id);
      return `<div class="line node" id="host-${id}">
        <div><b>${g.name}</b><small>${g.ram}GB 主存 · ${range(host(id))}</small>
          ${g.source?link(gpuLink(g),"卡价样本 "+yuan(g.price)):"已有电脑，按复用计算"}</div>
        ${g.price ? field("共几台","nodes."+id+".count",n.count,1,16,1)+field("已有几台","nodes."+id+".owned",n.owned,0,n.count,1)
         +field("每台采购价（元）","nodes."+id+".price",n.price,0,10000000,1,"用估算区间") : "<div class='cpu'>1 台 · 新增 ¥0</div>"}
        ${field("每台功率（W）","nodes."+id+".watts",n.watts,1,10000)}
        <div class="time" id="sum-${id}"></div></div>`;
    }).join("");
    $("extras").innerHTML = settingsField("extra")+"<p>填已有设备之外的支出。三机方案预留 1,200 元供备份硬盘和局域网配件使用，可改为实际报价。</p>";
    $("settings").innerHTML = Object.keys(labels).filter(k=>k!=="extra").map(settingsField).join("");
    render();
  }

  function compare() {
    for (const tr of $("offers").rows) {
      const s = states.get(tr.dataset.plan), q = estimate(s);
      tr.classList.toggle("chosen",s===current);
      tr.querySelector("button").setAttribute("aria-pressed",String(s===current));
      const texts = q ? [fleetName(s),range(q.total),service(s,q),countDay(s,q)] : ["—","待校正","请检查数量和价格","—"];
      texts.forEach((v,i)=>tr.cells[i+1].textContent=v);
    }
    const a = estimate(states.get("solo")), b = estimate(states.get("pool"));
    $("compare-note").textContent = "预设每天开机 8 小时，有效开机率 75%，素材可用率 50%，人工 6 小时。各行独立保留修改。"+
      (a && b && a.perOrder===b.perOrder ? `同样一套上新内容，当前单机约 ${a.daily} 套/天，多机约 ${b.daily} 套/天。` : "");
  }
  function render() {
    const {plan,nodes,steps,settings:s} = current;
    for (const [gpu,n] of Object.entries(nodes)) {
      const div = $("host-"+gpu);
      div.hidden = !active(current,gpu);
      const owned = div.querySelector('[name$=".owned"]');
      if (owned) owned.max = n.count;
      for (const input of div.querySelectorAll("input")) input.disabled = div.hidden || (input.name.endsWith(".price") && n.owned===n.count);
      $("sum-"+gpu).textContent="";
    }
    for (const [k,t] of Object.entries(steps)) {
      $("time-"+k).textContent=t.amount===0?"未加入":"";
      $("row-"+k).querySelector('[name$=".rate"]').disabled=t.amount===0;
    }
    const invalid = $("builder").querySelector("input:invalid");
    const q = !invalid && estimate(current);
    $("business").hidden=!q;
    $("print").disabled = $("save").disabled = $("pool").hidden = !q;
    $("print-summary").textContent = "";
    compare();
    if (!q) {
      for (const key of ["machine","price","daily","unit","bill","assumptions"]) $(key).textContent = "—";
      $("deliver").textContent = $("totals").textContent = invalid ? "请检查「"+invalid.parentElement.textContent+"」"+invalid.validationMessage : "请至少保留一项任务，并检查已有台数与采购单价。";
      return;
    }
    const unit = range(q.cost,2);
    const trial=studioOrders.defaults(plan.id);
    const full=studioOrders.quote(current,trial);
    $("order-link").href="studio-desk.html?plan="+plan.id+"#rig="+studioOrders.pack(current);
    $("business-title").textContent=orderChanged(current)?"交付量已改，去接单台重新核价":studioOrders.template(plan.id).label+" · 试报 "+yuan(trial.price)+" / 单";
    $("business-note").textContent="加上沟通、制作和一轮修改，每单人工约 "+number(full.minutes,1)+" 分钟，预计每天最多 "+full.daily+" 单。查看实际挂牌、获客渠道与 n8n 编排。";
    $("price").textContent = range(q.total);
    $("machine").textContent = q.quantity+" 台 · "+fleetName(current);
    $("bill").textContent = "整机新增 "+range(q.total.map(v=>v-s.extra))+" ＋ 公用配套 "+yuan(s.extra);
    $("deliver").innerHTML = "每单交付　"+q.perOrder.split(" · ").map(part=>"<span>"+part+"</span>").join(" · ");
    $("daily").textContent = countDay(current,q);
    $("unit").textContent = unit;
    $("assumptions").textContent = `模拟值 · 开机 ${s.hours} 小时/天 · 素材可用率 ${s.yield}% · 按 ${number(s.goal)} 单摊销`;
    $("totals").innerHTML = `<b>${plan.name}</b><span>投入 <b>${range(q.total)}</b></span><span>预计 <b>${countDay(current,q)}/天</b></span><span>成本 <b>${unit}/单</b></span><button class="primary">下载清单</button>`;
    for (const node of q.fleet) {
      $("sum-"+node.gpu).innerHTML = `<small>新增</small>${range(node.purchase)}`;
      for (const {key,seconds} of node.tasks) {
        $("time-"+key).innerHTML = `<small>含重做 / 单</small>${number(seconds/60,2)} 分钟`;
      }
    }
    $("dispatcher").textContent = q.quantity>1 ? "n8n 编排 · 共享目录" : "本地目录 · 依次执行";
    $("review").textContent = `每单 ${s.review} 分钟，每天至多 ${number(q.human)} 单`;
    $("lanes").innerHTML=q.fleet.map(n=>`<div class="lane">
      <div class="bar"><b>${n.name} × ${n.count}</b><span>${number(n.daily)} 单/天</span></div>
      <small>${n.tasks.map(t=>jobs[t.key].name).join(" ＋ ")} · 每单占机 ${number(n.seconds/60,2)} 分钟</small>
      <div class="meter" title="预计日负载 ${number(q.daily*n.seconds/(n.count*s.hours*36*s.load/100),1)}%"><i style="width:${100*q.daily*n.seconds/(n.count*s.hours*36*s.load)}%"></i></div>
      </div>`).join("");
    const slowest = q.fleet.find(n=>n.daily===q.machine);
    const slowJob = slowest.tasks.reduce((a,b)=>a.seconds>b.seconds?a:b);
    const hint = q.human<=q.machine ? "先缩短选片、剪辑或校对时间，单加机器无法提高当前交付上限。" :
      `${jobs[slowJob.key].name}占这组设备每单用时的 ${number(100*slowJob.seconds/slowest.seconds)}%。先实测这一步，再考虑扩机。`;
    $("insight").textContent=`当前瓶颈为${q.bottleneck}。机器约 ${number(q.machine)} 单/天，人工约 ${number(q.human)} 单/天。${hint}`;
    $("amount").textContent=q.daily?q.perDay:"当前时段不足以完成一整单。可减少数量，或增加开机和人工时长。";
    $("expenses").textContent=`设备和公用配套按 ${number(s.goal)} 单分摊，每单 ${range(q.total.map(p=>p/s.goal),2)}，加电费约 ${yuan(q.electric,3)}、人工 ${yuan(q.labor,2)}，合计约 ${unit}。`;
    $("print-summary").textContent = `开机 ${s.hours} 小时/天，有效开机率 ${s.load}%，素材可用率 ${s.yield}%，人工 ${s.operator} 小时/天，每单 ${s.review} 分钟，时薪 ${yuan(s.wage,2)}，电价 ${yuan(s.tariff,3)}/度。`+$("expenses").textContent;
    $("evidence").innerHTML = Object.entries(steps).filter(([,t])=>t.amount).map(([k,t])=>
      `<p><b>${jobs[k].name}　</b>${jobs[k].check} ${link(workflow(k,t),"部署说明")}</p>
       <p>${t.ref.text} ${link(t.ref.url,"原始测试")} ${k==="asr"?"转写排产预设按一倍实时估算，请用自己的长录音复测。":""}</p>`).join("");
  }

  $("offers").onclick = e => {
    const row = e.target.closest("tr");
    if (!row) return;
    current = states.get(row.dataset.plan);
    try {history.replaceState(null,"","?plan="+current.plan.id);} catch {}
    setup();
    $("showcase").scrollIntoView({block:"start"});
  };
  $("builder").oninput = e => {
    const el = e.target;
    if (!el.matches("input")) return;
    const parts=el.name.split("."), key=parts.pop();
    const target=parts.reduce((obj,k)=>obj[k],current);
    target[key]=key==="price" && !el.value && !el.validity.badInput ? null : el.valueAsNumber;
    render();
  };
  $("buy").onclick=e=>{
    const mode=e.target.closest("button")?.dataset.mode;
    if(!mode) return;
    for(const [id,n] of Object.entries(current.nodes)) {
      if(!profile(id).price) continue;
      n.owned=mode==="owned"?n.count:0;
      n.price=mode==="cards"?profile(id).price:null;
    }
    setup();
  };
  $("reset").onclick=()=>{
    current=initial(current.plan.id);
    states.set(current.plan.id,current);
    setup();
  };
  $("totals").onclick=e=>{if(e.target.closest("button")) $("save").click();};
  $("print").onclick=()=>window.print();

  $("save").onclick=()=>{
    const {plan,settings:s,steps,nodes} = current, q=estimate(current);
    if (!q) return;
    const md=["# OPC 工作室 · "+plan.name,"","整套新增投入约 "+range(q.total)+"，预计 "+countDay(current,q)+"/天。","",
      "每单交付 "+service(current,q),"",...(orderChanged(current)?[]:[q.perOrder,""]),"每天约 "+q.perDay,"",$("expenses").textContent,"","## 整机与分工","",
      "收件 → "+$("dispatcher").textContent+" → 按工序分派 → 剪辑复核 → 按订单号交付",""];
    for(const n of q.fleet) {
      const g=profile(n.gpu);
      const pricing=n.count===n.owned?"复用整机":"单价 "+(nodes[n.gpu].price===null?range(host(n.gpu)):yuan(nodes[n.gpu].price));
      md.push(`- ${g.name} · ${g.ram}GB 主存 × ${n.count} 台，已有 ${n.owned} 台，${pricing}，新增 ${range(n.purchase)}。每台约 ${n.watts} W，每单占机 ${number(n.seconds/60,2)} 分钟，约 ${number(n.daily)} 单/天。`);
      if(g.source) md.push("  - [显卡挂牌样本]("+gpuLink(g)+")");
      for(const {key:k} of n.tasks) {
        const t=steps[k], url=publicGuide(k,t);
        md.push(`  - [ ] ${jobs[k].name} · ${t.ref.name}，按 ${t.rate} ${rateUnit[k]} 核算。${jobs[k].check}`,
          `    [模型与工具](${url}) · [速度参考](${t.ref.url})　${t.ref.text}`);
      }
    }
    md.push("",$("insight").textContent,"","## 所有服务预算对照","","各项为独立方案，共用机器时请勿直接相加。","",
      "| 服务 | 设备 | 新增投入 | 每单交付 | 预计每天 |","| --- | --- | --- | --- | --- |",
      ...Array.from($("offers").rows,tr=>"| "+Array.from(tr.cells,c=>c.textContent).join(" | ")+" |"),
      "","## 核算假设","",...Object.keys(labels).map(k=>"- "+labels[k]+"　"+s[k]),"",
      $("formula").textContent,"",$("formula").nextElementSibling.textContent,"",priceNote,"",exclusions,"",
      ...costRefs.map(([name,url])=>"- ["+name+"]("+url+")"),"",attribution,"",llmSource,"","本表仅供规划，商用前核对素材与模型许可。");
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([md.join("\n")],{type:"text/markdown;charset=utf-8"}));
    a.download="AINav-OPC-"+plan.id+".md";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  setup();
})();
