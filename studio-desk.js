(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const {offers,template,market,pack,unpack,analyze,quote,bounds,defaults,schedule}=studioOrders;
  const {range,yuan,number}=localCapacity;
  const el=(tag,text,cls)=>{
    const node=document.createElement(tag);
    node.textContent=text;
    if(cls) node.className=cls;
    return node;
  };
  const labels={price:"每单报价（元）",work:"沟通与制作增量（分）",rounds:"含修改（轮）",redo:"每轮修改（分）",other:"每单杂费（元）",days:"承诺交期（天）",fee:"渠道费（%）",margin:"目标结余率（%）",control:"另购调度机（元）"};
  const settings={review:"基本剪辑复核（分）",wage:"人工时薪（元）",goal:"设备摊销（单）"};
  const gates=["已确认用途、AI 使用、素材和音色授权，约定交期和付款节点","客户已确认样稿方向和交付范围","已检查内容、格式、数量、可打开性，修改已核销","客户已验收终稿，已按协议核对款项和交付渠道"];
  const gateBoxes=gates.map(text=>{
    const label=el("label",""), input=el("input","");
    input.type="checkbox";
    input.onchange=progress;
    label.append(input,text);
    $("gates").append(label);
    return input;
  });
  const orderId=()=>("OPC-"+new Date().toISOString().slice(0,10).replaceAll("-","")+"-"+crypto.getRandomValues(new Uint32Array(1))[0].toString(16).toUpperCase());
  let s,v,r,id,parsed,dirty=false,order,changed=false;
  const scope=state=>studioOrders.scope(state,parsed?.video);
  const cut=()=>studioOrders.cutSeconds(s,parsed?.video);
  $("theme").value=document.documentElement.dataset.theme;
  $("theme").onchange=()=>{
    document.documentElement.dataset.theme=$("theme").value;
    try {localStorage.setItem("ainav-theme",$("theme").value);} catch {}
  };
  function field(label,path,value,min,max,step="any") {
    const item=el("label",label),input=el("input","");
    Object.assign(input,{type:"number",name:path,value,min,max,step,required:true});
    item.append(input);
    return item;
  }
  function sample(key) {
    $("brief").value=template(key).brief;
    select(studioPlanner.initial(key),analyze($("brief").value));
  }
  for(const [key,o] of Object.entries(offers)){
    const b=el("button",o.label);
    b.dataset.job=key;
    b.append(el("small","试报 "+yuan(o.price)));
    b.onclick=()=>sample(key);
    $("menu").append(b);
  }
  function select(state,scan,notice="") {
    id=state.plan.id;s=state;parsed=scan;dirty=false;changed=false;order=orderId();
    const t=template(id), m=market(id);
    v=defaults(id);
    for(const b of $("menu").children) b.setAttribute("aria-pressed",String(b.dataset.job===(id==="pool"?"solo":id)));
    if(scan?.rounds!==null && scan?.rounds!==undefined) v.rounds=scan.rounds;
    if(scan?.days!==null && scan?.days!==undefined) v.days=scan.days;
    $("cover").src=t.cover;
    $("case").textContent=t.label+" · "+(id==="pool"?"三机":"每单")+"试报价";
    $("buyer").textContent=m.buyer;
    $("pitch").textContent=m.pitch;
    $("examples").replaceChildren(...m.samples.map(x=>{
      const a=el("a","");
      a.href=x.url;a.target="_blank";a.rel="noopener noreferrer";
      a.append(el("small",x.tag),el("b",x.label+" ↗"),el("p",x.scope));
      return a;
    }));
    $("goods").replaceChildren(...Object.entries(s.steps).map(([k,p])=>{
      const job=studioPlanner.jobs[k];
      return field(job.name+"（"+job.unit+"）","amount."+k,p.amount,0,job.max,1);
    }));
    $("fields").replaceChildren(
      ...Object.keys(labels).map(k=>field(labels[k],"v."+k,v[k],...bounds[k],["rounds","days"].includes(k)?1:"any")),
      ...Object.keys(settings).map(k=>field(settings[k],"s."+k,s.settings[k],...studioPlanner.limits[k],k==="goal"?1:"any")));
    const found=scan?[scan.id&&template(scan.id).label,scan.budget!==null&&"预算 "+yuan(scan.budget),
      scan.days!==null&&scan.days+" 天",scan.rounds!==null&&scan.rounds+" 轮修改",
      ...Object.entries(scan.tasks).map(([k,n])=>n===0?"不含"+studioPlanner.jobs[k].name:
        k==="video"?scan.video+" 秒成片":k==="voice"&&!scan.questions.some(q=>q.includes("等长"))?n+" 秒配音":
        k==="voice"?"配音待定":k==="image"?n+" 张图":n+" 分钟转写")].filter(Boolean):[];
    $("readout").textContent=notice || (found.length?"识别到　"+found.join(" · "):"没有明确识别结果。请选服务，再逐项填写。");
    $("ask").replaceChildren();
    if(scan?.questions.length){
      $("ask").append(el("b","需要追问"),...scan.questions.map(q=>el("p",q)));
    }
    $("ask").append(el("small","未识别的数量沿用套餐预设。按一单试算，请核对下方交付范围、人工与报价。"));
    render();
  }
  $("brief").oninput=()=>{
    dirty=true;
    $("readout").textContent="原文已改，点击「拆解需求」重新核对。";
    $("ask").replaceChildren();
    render();
  };
  $("analyze").onclick=()=>{
    const input=$("brief").value.trim();
    if(!input){$("readout").textContent="请输入客户的需求。";return;}
    const scan=analyze(input);
    const key=scan.id==="solo" && id==="pool"?"pool":scan.id||id;
    const next=key===id&&r?unpack(id,pack(s)):studioPlanner.initial(key);
    if (key===id && parsed) {
      for(const [k,p] of Object.entries(next.steps)) p.amount=next.plan.order[k]||0;
    }
    for(const [k,n] of Object.entries(scan.tasks)){
      if(!next.steps[k]) {if(n)scan.questions.push("模板未含"+studioPlanner.jobs[k].name+"，请改选组合服务。");continue;}
      next.steps[k].amount=n;
    }
    if(scan.video%5) scan.questions.push("素材按 5 秒向上取整，剪为 "+scan.video+" 秒成片，请确认。");
    select(next,scan);
  };
  $("sample").onclick=()=>sample(id);
  $("cost").oninput=e=>{
    const input=e.target;
    if(!input.matches("input")) return;
    const [group,k]=input.name.split(".");
    if(group==="amount"){s.steps[k].amount=input.valueAsNumber;changed=true;}
    else (group==="s"?s.settings:v)[k]=input.valueAsNumber;
    render();
  };
  function progress(){
    const n=gateBoxes.filter(b=>b.checked).length;
    $("stage").textContent=n+" / "+gates.length+" 项已确认 · "+(dirty||!r?"请先核对订单":n===gates.length?"可导出确认单":"确认后可导出交付单");
    $("handoff").disabled=n!==gates.length||!r||dirty;
  }
  function render() {
    r=$("cost").querySelector("input:invalid")?null:quote(s,v);
    $("sensitivity").hidden=!r;
    $("resolution").hidden=!r||!s.steps.video?.amount;
    gateBoxes.forEach(b=>b.checked=false);
    progress();
    $("client").disabled=$("dispatch").disabled=$("print-client").disabled=!r||dirty;
    $("client-sheet").style.visibility=r&&!dirty?"visible":"hidden";
    $("planner").href="local-studio.html?plan="+id+(r?"#rig="+pack(s):"");
    $("warning").textContent="";
    if(!r) {
      $("warning").textContent="请检查数量、交期和金额。至少有一道工序，渠道费与目标结余率之和须小于 100%。";
      for(const k of ["ask-price","quote-note","floor","net","max-day","scope","capital","costs","target","recovery","breakdown","capacity","rig","gpu","control-note","trial","reply"]) $(k).textContent="—";
      $("tasks").replaceChildren();$("checker").hidden=true;
      return;
    }
    const {q}=r, t=template(id);
    const names=q.fleet.map(n=>n.name+(n.count>1?" × "+n.count:"")).join(" + ");
    const budget=parsed?.budget;
    const over=budget!=null && v.price>budget;
    const warning=[dirty&&"待重新拆解，当前数字来自上一版。",over&&"报价超出客户预算 "+yuan(v.price-budget,2)+"。可缩减交付范围再谈。",
      v.price<r.floor?"低于保本价，先改范围或提价。":v.price<r.target?"尚未达到目标结余率。":"",
      r.tight&&"单笔工时可能超出承诺交期，请重新排期。",
      (changed||Object.entries(s.steps).some(([k,p])=>p.amount!==(s.plan.order[k]||0)))&&"交付量与预设不同，请重新核对报价、修改和人工。",
      s.steps.video?.amount && s.steps.voice?.amount && s.steps.voice.amount!==cut()&&"配音与成片长度不同，请确认独立交付或剪辑选段。"].filter(Boolean);
    $("warning").textContent=warning.join(" ");
    $("ask-price").textContent=yuan(v.price,2);
    $("quote-note").textContent=warning[0]||("含 "+v.rounds+" 轮修改 · "+v.days+" 天交付 · 人工 "+number(r.minutes,1)+" 分钟");
    $("floor").textContent=yuan(r.floor);
    $("net").textContent=range(r.net,2);
    $("max-day").textContent=r.daily+" 单";
    $("rig").textContent=s.plan.name+" · "+names+" · 开机 "+s.settings.hours+" 小时/天，素材可用率 "+s.settings.yield+"%。";
    $("scope").textContent="交付草案　"+scope(s).join(" · ");
    $("paper-id").textContent=order;
    $("paper-title").textContent=t.label+"制作服务";
    $("paper-price").textContent=yuan(v.price,2);
    $("paper-days").textContent=v.days+" 天";
    $("paper-rounds").textContent=v.rounds+" 轮";
    $("paper-list").replaceChildren(...scope(s).map(x=>el("li",x)));
    $("paper-trial").textContent=t.trial;
    $("paper-accept").textContent=t.accept;
    $("paper-ask").replaceChildren(...(parsed?.questions||[]).map(x=>el("li",x)));
    $("capital").textContent=range(r.capital);
    $("costs").textContent=range(r.costs,2);
    $("target").textContent=yuan(r.target);
    $("recovery").textContent=r.recover===null?"当前单价无法覆盖":r.recover?r.recover+" 单":"无新增投资";
    $("volumes").replaceChildren(...[30,100,300,500].map(n=>{
      const balance=r.contribution-r.capital[1]/n;
      const b=el("button",n+" 单");
      b.setAttribute("aria-pressed",String(n===s.settings.goal));
      b.append(el("strong",(balance<0?"亏 ":"余 ")+yuan(Math.abs(balance),2),balance<0?"loss":""));
      b.onclick=()=>{
        const input=$("fields").querySelector('[name="s.goal"]');
        input.value=n;
        input.dispatchEvent(new Event("input",{bubbles:true}));
        $("volumes").querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      };
      return b;
    }));
    $("breakdown").textContent=`每单设备摊销 ${range(r.capital.map(n=>n/s.settings.goal),2)}，电费 ${yuan(q.electric,3)}，人工 ${yuan(r.labor,2)}，杂费 ${yuan(v.other,2)}。另扣渠道费 ${yuan(r.fee,2)}，税前结余 ${range(r.net,2)}。`;
    $("capacity").textContent=`只算生成和基本复核约 ${q.daily} 单/天。计入沟通、制作和返修后，每单人工 ${number(r.minutes,1)} 分钟，单笔各工序串行约需 ${number(r.time*60,1)} 分钟机时。按每天投入 ${s.settings.operator} 小时人工，约能交 ${r.daily} 单/天。`;
    $("gpu").textContent=names;
    $("control-note").textContent=v.control?`单独购机 ${yuan(v.control)}，按 ${s.settings.goal} 单摊入 ${yuan(v.control/s.settings.goal,2)}/单。未给生成速度加成。`:"本单复用已有设备调度，额外购机 ¥0。";
    $("reply").textContent=`您好，我理解这次要交付的是${scope(s).join("、")}。我会说明哪些部分用 AI 辅助，并按实物或原稿人工校对。${t.trial} 样稿方向确定后批量做，含 ${v.rounds} 轮集中修改。${(parsed?.questions||[]).join("")}`;
    $("trial").textContent=t.trial+" 确认后再批量生成。以下按先后顺序列出本单工序。";
    $("tasks").replaceChildren(...schedule(s).map((step,i)=>{
      const row=el("div","");
      row.append(el("span",String(i+1).padStart(2,"0")),el("b",step.title),el("small",step.actor),el("p",step.check));
      return row;
    }));
    $("checker").hidden=!s.steps.video?.amount||!s.steps.voice?.amount;
    $("command").textContent='node check-delivery.cjs "成片.mp4" --seconds '+cut();
  }
  function download(suffix,data) {
    const a=el("a","");
    a.href=URL.createObjectURL(new Blob([data],{type:suffix.endsWith("json")?"application/json":"text/markdown;charset=utf-8"}));
    a.download=order+"-"+suffix;
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  $("print-client").onclick=()=>window.print();
  $("client").onclick=()=>{
    const t=template(id);
    download("quote.md",["# "+t.label+" · 报价草案",order,"","- 试报价 "+yuan(v.price,2)+"，税费和结算节点另行书面确认。",
      "- 素材、授权和样稿确认后 "+v.days+" 天内交付。客户等待与新增范围另议。",
      "- 含 "+v.rounds+" 轮集中微调。变更方向、数量、时长、另交工程文件均需重新确认价格。",
      "- 按约定使用 AI 辅助制作并由人工校对。","", "## 交付内容",...scope(s).map(x=>"- "+x),"",
      "## 试样与验收",t.trial,t.accept,"","## 开工前核对",...(parsed?.questions||[]).map(q=>"- "+q),
      "- 确认用途、风格、交付格式、授权范围、是否需源文件和资料保留期限。","- 本单以双方最终确认的交付清单为准。"].join("\n"));
  };
  $("dispatch").onclick=()=>download("work.json",JSON.stringify({
    order,service:id,version:1,mode:"planning_only",deliverables:scope(s),questions:parsed?.questions||[],
    trial:template(id).trial,quote:v,settings:s.settings,rig:JSON.parse(decodeURIComponent(pack(s))),
    costs:r.costs,net:r.net,alerts:$("warning").textContent,tasks:schedule(s),approvals:gates.map((g,i)=>({item:g,checked:gateBoxes[i].checked}))
  },null,2));
  $("handoff").onclick=()=>download("delivery.md",["# "+template(id).label+" · 交付确认单",order,
    "","交付日期 ______　验收人 ______　版本 ______","",...scope(s).map(x=>"- [ ] "+x),"",template(id).accept,
    "",...gates.map(g=>"- [x] "+g),"","客户下载确认 ______　保存截止 ______　归档或删除记录 ______"].join("\n"));
  const plan=new URLSearchParams(location.search).get("plan");
  const active=studioPlanner.packages.some(x=>x.id===plan)?plan:"solo";
  if(location.hash.startsWith("#rig=")) {
    try { select(unpack(active,location.hash.slice(5)),null,"已带入算力池的配置。补充客户需求，或直接在下方核价。"); }
    catch {sample(active);$("readout").textContent="传入的配置无效，已改用示例。";}
  } else sample(active);
})();
