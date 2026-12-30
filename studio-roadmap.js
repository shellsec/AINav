(() => {
  "use strict";
  const R=StudioRoadmap,$=id=>document.getElementById(id);
  const money=n=>(n<0?"−":"")+"¥"+Math.abs(n).toLocaleString("zh-CN",{maximumFractionDigits:2});
  const add=(parent,tag,text)=>{
    const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;
  };
  const tabs=[...document.querySelectorAll(".track button")];
  const examples=new Set(["blender","product","menu","media-radio","media-kit","ops-reconcile","ops-knowledge","course","qa","drama","shop","game"]);
  const catalog=new Map(window.PROJECTS.map(p=>[p.id,p]));
  const params=new URLSearchParams(location.search);
  let project=catalog.get(params.get("project"))||catalog.get("blender");
  let step=Math.max(0,tabs.findIndex(b=>b.dataset.step===params.get("step")));
  let demo=false,option=R.options[0],model,blocked=false,simulation;
  const key=()=> "ainav.invest.v1."+project.id;
  for(const p of catalog.values())$("project").add(new Option(p.title,p.id));
  const stages=()=>[
    {
      when:"首月练习　/　先拿到一笔有结余的回款",title:project.title,
      purpose:"已有机器先做一份能让买家评判的样品。新增硬件预算为零，仍要记沟通、制作、返修、用电和渠道成本。",
      flow:["双路 E5","拆单与制作","人工验收","记录回款"],
      moves:[
        ["第 1–3 天 · 做出最小样稿",project.deliver+" 本机可试商品上新、Blender 和浏览器工具。只选择有权使用的样品。"],
        ["第 4–7 天 · 找三个合适买家",project.channel+" 摘录三条真实需求，记录谁愿意提供资料或讨论报价。"],
        ["第 2 周 · 先试一单",project.lead+" 写清交付清单、改稿轮次、验收人和付款节点。"],
        ["第 3–4 周 · 交付并复盘",project.check+" 实收减去支出和全部人工后，核对是否还有结余。"+project.repeat]
      ],
      checks:["已有一份能打开和复核的成品","客户确认范围、价格和付款条件","已验收并核对实际到账","扣除工时、返修和费用仍有结余"],
      hold:"暂时没有客户就改展示方式和找单渠道。若卡在资料、授权或返修，先修流程，继续用旧机。",
      links:[["做一份样品",sample()],["找单与话术","studio-projects.html#"+project.id],["看接单报价","studio-projects.html?panel=quote#"+project.id]]
    },{
      when:"有稳定的同类付费需求后　/　按单比较",title:"先租一次，确认新卡能省什么",
      purpose:"把老机、租机、候选卡放在同一个交付标准下比较。菜单、对账和问答规则演示靠现有设备就能做，可长期留在第一阶段。",
      flow:["E5 拆单","单卡排队","人工挑片","同单复测"],
      moves:[
        ["留三份有代表性的工作","挑简单、常规和最难的订单各一份，锁定模型、素材、输出规格与验收线。无授权的素材不上云。"],
        ["算一份合格成品的成本","租机费用包含开机、模型加载、失败重跑、存储和传输。除以合格件数，和本地电费、维护及操作工时对照。"],
        ["先比 16GB 和 24GB","16GB 能完成就先测 5060 Ti。若显存不足、频繁卸载，再测 3090。记录峰值显存、总用时、废片数，不能只看单次最快结果。"],
        ["确认旧机能不能加卡","核对主板插槽和空间、电源接口与余量、机箱散热、驱动和插件。不能复用时切换到整机比较，别把挂牌卡价当成最终支出。"]
      ],
      checks:["近期有多笔同类订单且扣人工后仍有结余","同一批素材试跑后，确定瓶颈在 GPU","记录了每份合格交付的租金与新成本","确认旧机兼容、供电和总预算"],
      hold:"只偶尔赶一次交期，先按需租用。等待缩短但没有少花钱或多接单时，也可以继续观望。",
      links:[["试 5060 Ti","local-hardware.html?gpu=5060ti&ram=64&model=fasth3"],["试 3090","local-hardware.html?gpu=3090&ram=64&model=fasth3"],["拿样例试机","blender-hardware.html#trial"]]
    },{
      when:"单机排队已影响约定交期　/　先验证并行",title:"拆出生产节点，让旧机继续派工",
      purpose:"建议拓扑。当前站点只跑通商品上新的本机 n8n 流程。下面是多机试产方案，尚未部署自动分发、故障接管或远程队列。",
      flow:["E5 收件与编号","任务队列","独显机生产","E5 复核归档"],
      moves:[
        ["先记一周排队","分别记进队、开工、渲染结束、人工复核和客户确认时间。若大部分时间在等人，先做验收模板和批量校稿。"],
        ["用两笔测试单做演练","E5 上的 n8n 接收工单号与版本，独显机按任务取素材，成品回传到独立目录。先用手动文件交接验证分工，保留原单机退路。"],
        ["验证中断和重试","同一工单号与版本只能对应一个终稿。模拟断线、重复派发和退回改版，复查输出摘要、日志和版本，人工确认后才能出库。"],
        ["按最慢的一环估增量","例如每天能渲 8 单，但只能复核 3 单，最多交 3 单。若已经能做 3 单，新节点能多接的单填 0。正式扩展可评估 n8n 主进程、Redis 队列和工作进程。"]
      ],
      checks:["排队记录证明瓶颈在设备","新增订单有客户依据，或可替代外包","两单交接及断线重试未串单","人工、存储和备份足够承接增量"],
      hold:"不要重复计算第一块显卡已经省下的费用。旧机继续处理文案和工单，独立节点只接能验证的增量。",
      links:[["估算多机产量","local-studio.html?plan=pool#pool"],["生产缺口","studio-line.html#ready"],["核验交付","studio-line.html#review"],["n8n 队列文档","https://docs.n8n.io/hosting/scaling/queue-mode/"]]
    },{
      when:"可选分支　/　无需先买前两套设备",title:"容量或移动办公能带来真实收入吗？",
      purpose:"从旧机添购 Mac 要算整台。只有在已经决定买同规格 64GB Studio 时，才按改选 128GB 的差额计算。移动办公另看笔电。",
      flow:["脱敏重型项目","64GB 对照","128GB 复测","兼容与收益"],
      moves:[
        ["准备真实的最重项目","同版本、插件、模型和采样。先测 Blender 单开，再同开本地模型和剪辑软件。各预热一次、测三次取中位数。"],
        ["看内存压力与交付结果","比较旋转、编辑、渲染、交换量和内存压力。只有 64GB 持续出现压力与卡顿，128GB 明显改善时，才能归因到容量。"],
        ["验工作流能否完整迁移","核对 Metal 支持、插件、字体、模型推理、导出文件和客户环境。CUDA 专用任务仍交给独显机；需保留的机器不计回收款。"],
        ["分清容量和便携的价值","只计能避免的租赁成本，或能签下的额外工作。若只是外出演示，先试轻便设备远程连接已有工作站，核对授权与网络。"]
      ],
      checks:["有必须解决的容量或移动工作需求","同一工程做过两档设备对照","关键插件和客户文件已复测","净投入计入必要外设、存储与迁移"],
      hold:"若现有机器加按需租用能满足交期，可以跳过这一阶段。更大的内存不会自动提高同一块 GPU 的吞吐。",
      links:[["对比 13 套配置","blender-hardware.html#compare"],["下载试机包","studio-examples/blender/upgrade-test/trial.zip"],["看内存压力","https://support.apple.com/zh-hans/guide/activity-monitor/actmntr34865/mac"]]
    }
  ];
  function sample(){return examples.has(project.id)?"studio-lab.html#"+project.id:"studio-projects.html?panel=make#"+project.id;}
  function read(){
    model={checks:[0,0,0,0],notes:["","","",""],values:{}};
    try{
      const stored=JSON.parse(localStorage.getItem(key())||"null");
      if(stored&&[0,1,2,3].every(i=>Number.isInteger(stored.checks[i])&&stored.checks[i]>=0&&stored.checks[i]<=15&&typeof stored.notes[i]==="string")&&stored.values&&typeof stored.values==="object")model=stored;
    }catch{blocked=true;}
  }
  function save(){
    if(!blocked)try{localStorage.setItem(key(),JSON.stringify(model));}catch{blocked=true;}
    $("storage").textContent=blocked?"本地记录不可用，请及时下载。":"按当前项目自动保存在本浏览器。模拟账不保存。";
  }
  function progress(){
    $("progress").textContent=Array.from($("checks").querySelectorAll("input:checked")).length+" / 4";
    update();
  }
  function ledger(){
    const estimate=ProjectBook.estimate(ProjectBook.initial(project));
    $("history").replaceChildren();
    $("combo").hidden=!["blender","media-radio"].includes(project.id);
    const addStat=(a,b,c)=>{const cell=add($("history"),"div","");add(cell,"small",a);add(cell,"b",b);add(cell,"span",c);};
    addStat("项目库试报价",money(project.price),"按 "+Number(project.hours.toFixed(2))+" 小时估，税前余 "+money(estimate.net));
    try{
      const periods=R.receipts(JSON.parse(localStorage.getItem("ainav.project.v1."+project.id)||"[]"));
      periods.forEach((p,i)=>addStat(i?"此前 30 天":"近 30 天",p.count?p.count+" 单":"暂无登记",p.count?"合计税前余 "+money(p.net):"无可核实的回款数据"));
      $("history-note").textContent=periods.every(p=>p.count&&p.net>0)?"两期都有正结余。请逐单核对真正需要扩机的份数，别把所有回款都算成设备收益。":"先核对一笔实际到账。试报价按时薪 ¥60、渠道费 10% 与项目杂费估算。实单按手填实收减总支出和人工计算。";
    }catch{$("history-note").textContent="无法读取项目库记录。你仍可用自己的账本核对。";}
    $("quote").href="studio-projects.html?panel=quote#"+project.id;
    $("track").href="studio-projects.html?panel=track#"+project.id;
    $("traffic").href="traffic.html?project="+project.id+"#week";
    $("practice").href=sample();
    $("practice").textContent=examples.has(project.id)?"打开对应样品 →":"查看制作和整改 →";
  }
  const labels={
    cost:"本次净投入（元）",months:"目标月数",count:"每月受益老单（单）",avoid:"每单省去的租金等（元）",run:"老单新增成本（元/单）",fixed:"每月新增固定费（元）",
    more:"每月新增需求（单）",capacity:"每月可多交（单）",margin:"新单净贡献（元/单）"
  };
  const fields=Object.keys(labels);
  function fill(){
    const v=demo?simulation:model.values[option.id]||R.blank(option);
    for(const k of fields)$(k).value=v[k]??"";
    $("extra").open=fields.slice(6).some(k=>Number(v[k]));
    $("own").setAttribute("aria-pressed",String(!demo));
    $("demo").setAttribute("aria-pressed",String(demo));
    $("mode").textContent=demo?"模拟账 · 假设数据，不记入实单":"我的试算 · 按表内填写值计算";
    $("price-note").textContent="参考 "+money(option.low||option.price)+(option.low?"–"+money(option.price):"")+"。"+option.detail;
    $("source").href=option.link;
    update();
  }
  function select(o){
    option=o;simulation=R.example(o);$("option").value=o.id;fill();
  }
  function choose(i,jump=false){
    step=i;
    const s=stages()[step];
    $("project").value=project.id;
    tabs.forEach((b,k)=>b.setAttribute("aria-pressed",String(step===k)));
    const url="?project="+project.id+"&step="+tabs[i].dataset.step;
    try{history.replaceState(null,"",url);}catch{}
    $("timing").textContent=s.when;
    $("headline").textContent=s.title;
    $("purpose").textContent=s.purpose;
    for(const id of ["pipeline","moves","resources","checks"])$(id).replaceChildren();
    for(const t of s.flow)add($("pipeline"),"span",t);
    for(const [h,p] of s.moves){const item=add($("moves"),"div","");add(item,"b",h);add(item,"p",p);}
    for(const [name,href] of s.links)add($("resources"),"a",name+" ↗").href=href;
    s.checks.forEach((t,k)=>{
      const wrap=add($("checks"),"label","");
      const box=add(wrap,"input","");box.type="checkbox";box.checked=!!(model.checks[step]&(1<<k));
      wrap.append(t);
      box.onchange=()=>{model.checks[step]^=1<<k;save();progress();};
    });
    $("note").value=model.notes[step];
    $("hold").textContent=s.hold;
    $("next").textContent=step?"按这一步算投入 ↓":"评估是否要加卡 →";
    if(step!==option.step&&step)select(R.options.find(v=>v.step===step));
    else fill();
    progress();ledger();
    if(jump)$("task").scrollIntoView();
  }
  function update(){
    const data=Object.fromEntries(fields.map(k=>[k,$(k).value]));
    const result=R.calculate(data);
    const [title,tip]=R.advise(result,model.checks[option.step]===15,demo);
    $("verdict").textContent=title;$("reason").textContent=tip;
    $("outputs").replaceChildren();$("calc-note").textContent="";
    if(!result)return;
    for(const [name,v] of [
      ["每月净增益",money(result.net)],["可承接的新单",result.extra+" 单/月"],
      ["预计回收期",result.wait===null?"无正增益":!result.wait?"无净投入":result.wait+" 个月"],
      ["目标期末净增益（扣投入）",money(result.balance)],
      ["单量降至六成后",money(result.stress)+"/月"]
    ]){
      add($("outputs"),"dt",name);add($("outputs"),"dd",v);
    }
    $("calc-note").textContent=result.required===null?"这组老单没有单笔节省，新增需求请单独核实。":
      "保持新单贡献不变，按期收回投入至少需要 "+result.required+" 笔受益老单/月。";
  }
  for(const [i,k] of fields.entries()){
    const label=add($(i<6?"fields":"more-fields"),"label",labels[k]);
    const input=add(label,"input","");input.type="number";input.id=k;input.min=k==="months"?1:0;
    input.step=["count","more","capacity","months"].includes(k)?1:"0.01";
    input.oninput=()=>{
      const data=Object.fromEntries(fields.map(k=>[k,$(k).value]));
      if(demo)simulation=data;
      else{model.values[option.id]=data;save();}
      update();
    };
  }
  for(const o of R.options)$("option").add(new Option("0"+(o.step+1)+"　"+o.label,o.id));
  $("option").onchange=()=>{
    const o=R.options.find(v=>v.id===$("option").value);
    select(o);if(step!==o.step)choose(o.step);
  };
  $("demo").onclick=()=>{demo=true;simulation=R.example(option);fill();};
  $("own").onclick=()=>{demo=false;fill();};
  $("note").oninput=()=>{model.notes[step]=$("note").value;save();};
  $("project").onchange=()=>{project=catalog.get($("project").value);demo=false;read();choose(step);};
  tabs.forEach((b,i)=>b.onclick=()=>choose(i));
  $("next").onclick=()=>step?$("math").scrollIntoView():choose(1,true);
  window.addEventListener("pageshow",ledger);
  window.addEventListener("storage",e=>{if(e.key==="ainav.project.v1."+project.id)ledger();});
  $("save").onclick=()=>{
    const lines=["AI 工作室投入路线图",project.title,new Date().toLocaleDateString("zh-CN"),"本地计划，非成交或付款凭证。"];
    stages().forEach((s,i)=>{
      lines.push("","0"+(i+1)+"　"+s.title,s.when,s.purpose,s.flow.join(" → "));
      for(const [title,body] of s.moves)lines.push(title,body);
      s.checks.forEach((x,k)=>lines.push((model.checks[i]&(1<<k)?"[x] ":"[ ] ")+x));
      lines.push(s.hold,"我的记录　"+model.notes[i]);
      for(const [name,link] of s.links)lines.push(name+"　"+new URL(link,location.href).href);
    });
    lines.push("",$("mode").textContent,option.label,...fields.map(k=>labels[k]+"　"+$(k).value),$("verdict").textContent,$("reason").textContent);
    for(const dt of $("outputs").querySelectorAll("dt"))lines.push(dt.textContent+"　"+dt.nextElementSibling.textContent);
    lines.push($("calc-note").textContent);
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+lines.join("\r\n")],{type:"text/plain;charset=utf-8"}));a.download=project.id+"-工作室投入计划.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000);
  };
  read();choose(step);
  $("storage").textContent=blocked?"本地记录不可用，请及时下载。":"按当前项目自动保存在本浏览器。模拟账不保存。";
})();
