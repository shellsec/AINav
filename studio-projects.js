(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const all=s=>[...document.querySelectorAll(s)];
  const element=(tag,text,cls)=>{
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  const link=(label,url,cls)=>{
    const a=element('a',label,cls);
    a.href=url;
    if(/\.(zip|csv|json)$/.test(url))a.download="";
    return a;
  };
  const samples={
    "ops-knowledge":{
      images:[["售后查证台","studio-examples/knowledge/cover.png"]],
      actions:[["试问售后问题","studio-lab.html#ops-knowledge"],["下载问答包","studio-examples/knowledge/sample.zip"]],
      proof:"两种型号、30 条模拟问答。用本地规则演练依据核对、版本冲突和转人工。固定测试不能推算客户现场的准确率。"
    },
    course:{
      images:[["互动课","studio-examples/course/cover.png"],["情境题","studio-examples/course/practice.png"],["模拟回传","studio-examples/course/passed.png"]],
      actions:[["试学课程","studio-lab.html#course"],["下载样课","studio-examples/course/sample.zip"]],
      proof:"5 页自提岗讲义改成 5 道情境题，80 分通过。已在本地模拟环境验证续学和成绩回传，实际客户平台另验。"
    },
    "media-radio":{
      images:[["封面","studio-examples/radio-media/01.jpg"],["细节","studio-examples/radio-media/02.jpg"],["背面","studio-examples/radio-media/03.jpg"]],
      actions:[["下载商单样稿","studio-examples/radio-media/sample.zip"],["读完整文案","studio-examples/radio-media/copy.txt"]],
      proof:"用已有模型渲染四个视角、排版和打包实测 57.27 秒。校稿删掉图中看不清的细纹描述，并修复网罩裁切。未含建模、撰稿、开发和人审。",
      more:[["本轮商单与实测账单","radio-run.html#social"],["看整改记录","studio-examples/radio-media/audit.md"],["用它做招商卡","#media-kit"],["原始模型","#blender"]]
    },
    "media-kit":{
      images:[["演示招商卡","studio-examples/media-kit/cover.png"]],
      actions:[["制作我的招商卡","studio-examples/media-kit/index.html"],["两页示例 PDF","studio-examples/media-kit/sample.pdf"]],
      proof:"用真实后台数据替换演示值，先核对受众和统计周期，再交可编辑资料及打印稿。没有商业案例时可用清楚标记的原创样稿。",
      more:[["收音机招商实录","radio-run.html#kit"],["下载演示资料包","studio-examples/media-kit/sample.zip"],["查看图文样稿","#media-radio"]]
    },
    "ops-reconcile":{
      images:[["初查样例","studio-examples/reconcile/cover.png"]],
      actions:[["试用对账工具","studio-examples/reconcile/index.html"]],
      proof:"5 个模拟单号初查有 3 项异常，净差 −¥45，逐笔差额绝对值合计 ¥115。补模拟凭证后两边各 ¥414。网页在本机按分核算，未连接店铺和银行。"
    },
    menu:{
      images:[["果饮菜单","studio-examples/menu/cover.png"]],
      actions:[["改一份我的菜单","studio-examples/menu/index.html"]],
      proof:"样品是虚构门店的 8 款果饮。改价、对照、复核，最后从同一份表出手机图、纸单和价表。"
    },
    blender:{
      images:[["渲染稿","studio-examples/blender/hero.jpg"],["灰模","studio-examples/blender/wire.jpg"]],
      actions:[["旋转看 3D","blender-room.html"],["下载源文件","studio-examples/blender/blender.zip"]],
      proof:"双路 E5-2699 v3 实测 Blender 4.5.18 LTS。16 线程 CPU 预览渲染 3.97 秒，含启动 7.12 秒。另一次正式重建和两张静帧校验合计 29.14 秒。",
      more:[["建模到招商实录","radio-run.html"],["建模要买 128GB Mac 吗？","blender-hardware.html"],["制作记录","studio-lab.html#blender"],["延伸成图文合作","#media-radio"]]
    },
    product:{
      images:[["主图","case-citrus/photos/05.jpg"],["棚拍","case-citrus/photos/02.jpg"],["实拍输入","case-citrus/original.jpg"]],
      actions:[["制作新商品","studio-lab.html#product"],["下载样品包","case-citrus/mobius-delivery.zip"]],
      proof:"蜜橘样单从拆单到打包 113.42 秒。机器质检后还得看六张图、听配音、核授权和文案依据。",
      more:[["复核这份样单","studio-line.html#review"]]
    },
    drama:{
      images:[["海报","studio-examples/drama/poster.jpg"],["分镜","studio-examples/drama/storyboard.jpg"]],
      actions:[["播放原创短剧","studio-examples/drama/drama.mp4"],["下载样片和台本","studio-examples/drama/drama.zip"]],
      proof:"《雾桥，停三十秒》用一个场景、两位角色做结尾反转的样片。可以直接对照分镜、台本和字幕。"
    },
    game:{
      images:[["试玩","workflows/harness/game-playing.png"],["选难度","workflows/harness/game-select.png"],["过关","workflows/harness/game-win.png"]],
      actions:[["开始试玩","studio-examples/game/index.html"],["看改版记录","harness-lab.html#orca-run"]],
      proof:"原包和两档难度的改版记录分别留存。先试玩，再看两份补丁如何独立测试、合并与复测。"
    },
    shop:{
      images:[["原创果铺插图","studio-examples/shop/art/hero.svg"]],
      actions:[["体验自提原型","studio-examples/shop/index.html"],["下载原型","studio-examples/shop/shop.zip"]],
      proof:"模拟下单后试着重复核销，再下第二单检查编号。原型只使用测试数据。"
    },
    qa:{
      images:[["浏览器复测","studio-examples/qa/cover.png"]],
      actions:[["看实测报告","studio-examples/qa/report.html"]],
      proof:"在本机 Chrome 模拟窄屏和平板宽度，检查三个样例的交互和页面溢出。可下载复测脚本，记录仅覆盖报告列出的用例。"
    }
  };
  const projects=window.PROJECTS, index=new Map(projects.map(p=>[p.id,p]));
  const B=ProjectBook, prefix="ainav.project.v1.";
  const order=Object.keys(samples);
  const quotes=new Map(), logs=new Map(), drafts=new Map();
  const keys=["price","minutes","extra","rate","fee","cost"];
  const activeLog=p=>logs.get(p.id);
  const money=v=>"¥"+v.toFixed(2);
  const duration=m=>m%60?m<60?m+" 分钟":Math.floor(m/60)+"时"+m%60+"分":m/60+" 小时";
  const requestedPanel=new URLSearchParams(location.search).get("panel");
  let selected,filter="all",section=["make","quote","track"].includes(requestedPanel)?requestedPanel:"find",showing=[],storageIssue=false;
  for(const p of projects){
    quotes.set(p.id,B.initial(p));
    let journal=[];
    try{
      const saved=JSON.parse(localStorage.getItem(prefix+p.id)||"[]");
      if(!Array.isArray(saved)||!saved.every(e=>e&&Object.hasOwn(B.stages,e.to)&&typeof e.note==="string"))throw Error();
      journal=saved;
    }catch{storageIssue=true;}
    logs.set(p.id,journal);
    if(![...$("groups").options].some(o=>o.value===p.group))$("groups").add(new Option(p.group,p.group));
  }
  const byName=(p,q)=>[p.group,p.title,p.buyer,p.channel,p.sourceTitle,p.inputs,...p.steps,p.deliver].join(" ").toLowerCase().includes(q);
  const preset={
    all:()=>true,work:p=>Object.hasOwn(samples,p.id),owner:p=>p.group==="自媒体商单",other:p=>p.group==="内容代做",
    fast:p=>p.hours<=4,demand:p=>p.kind==="雇主需求",mine:p=>B.active(activeLog(p))
  };
  function getList(){
    const q=$("search").value.trim().toLowerCase(),g=$("groups").value;
    const priority=p=>order.includes(p.id)?order.indexOf(p.id):100;
    const net=p=>B.estimate(B.initial(p)).net;
    return projects.filter(p=>preset[filter](p)&&(!g||g===p.group)&&(!q||byName(p,q))).sort({
      fit:(a,b)=>priority(a)-priority(b),time:(a,b)=>a.hours-b.hours,
      price:(a,b)=>a.price-b.price,margin:(a,b)=>net(b)-net(a)
    }[$("sort").value]);
  }
  function drawer(open){
    $("shelf").classList.toggle("open",open);
    $("browse").setAttribute("aria-expanded",String(open));
    $("browse").textContent=open?"收起":"选项目 "+showing.length;
  }
  function drawList(reveal){
    $("list").replaceChildren();
    $("num").textContent=showing.length+" 个项目 · "+new Set(showing.map(p=>p.group)).size+" 类";
    drawer($("shelf").classList.contains("open"));
    all("#shortcuts button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.filter===filter)));
    for(const p of showing){
      const b=element("button"),title=element("div",null,"between"),active=B.active(activeLog(p));
      b.dataset.job=p.id;
      b.setAttribute("aria-pressed",String(p===selected));
      title.append(element("b",p.title),element("span","¥"+p.price));
      const status=active?B.stages[B.current(activeLog(p))][0]:samples[p.id]?"有样品":p.kind;
      b.append(title,element("small",p.group+" · "+duration(Math.round(p.hours*60))+" · "+status));
      $("list").append(b);
    }
    if(reveal&&selected){
      const b=$("list").querySelector('[aria-pressed=true]');
      if(b)$("list").scrollTop+=b.getBoundingClientRect().top-$("list").getBoundingClientRect().top;
    }
  }
  function sample(p){
    const view=$("showroom"),actions=$("actions"),proof=$("proof"),s=samples[p.id];
    view.replaceChildren();actions.replaceChildren();proof.replaceChildren();
    view.classList.toggle("plain",!s);
    $("type").replaceChildren(element("b",s?"可看样品":"执行方案"),element("span",p.group));
    if(!s){
      const details=element("div",null,"source-card"),a=link(p.sourceTitle+" ↗",p.source);
      a.target="_blank";a.rel="noopener";
      details.append(element("b",p.kind+" · 参考范围"),element("h3",p.sourceTitle),element("p",p.evidence),a);
      view.append(details);
      const go=element("button","下载执行清单","solid");
      go.onclick=()=>exportBrief(false);actions.append(go);
    }else{
      const frame=element("a",null,"frame"),image=element("img"),nav=element("div",null,"gallery");
      frame.target="_blank";frame.rel="noopener";frame.append(image);
      const open=link("看原图 ↗",s.images[0][1]);
      open.target="_blank";open.rel="noopener";
      function show(i){
        const [lbl,url]=s.images[i];
        image.src=frame.href=open.href=url;image.alt=p.title+" · "+lbl;
        [...nav.querySelectorAll("button")].forEach((b,n)=>b.setAttribute("aria-pressed",String(n===i)));
      }
      s.images.forEach(([label],i)=>{
        if(s.images.length===1)return;
        const b=element("button",label);b.onclick=()=>show(i);nav.append(b);
      });
      nav.append(open);show(0);
      view.append(frame,nav);
      s.actions.forEach(([text,url],i)=>actions.append(link(text,url,i===0?"solid":"")));
      proof.append(element("p",s.proof));
      if(!["course","ops-knowledge"].includes(p.id))proof.append(link("进入实战工坊","studio-lab.html#"+p.id));
      for(const [text,url] of s.more||[])proof.append(link(text,url));
    }
    const calculate=element("button","改报价","text");
    calculate.onclick=()=>setPanel("quote",true);actions.append(calculate);
  }
  function setPanel(name,jump=false){
    section=name;
    all("#tabs button").forEach(b=>{
      const on=b.dataset.panel===name;
      b.setAttribute("aria-pressed",String(on));$(b.dataset.panel).hidden=!on;
    });
    if(jump)$("console").scrollIntoView({block:"start"});
  }
  function draw(){
    const p=selected;
    if(!p)return;
    for(const key of ["title","buyer","deliver","channel","kind","evidence","limit","inputs","check","fix","repeat"])$(key).textContent=p[key];
    $("steps").replaceChildren(...p.steps.map(v=>element("li",v)));
    $("lead").value=drafts.get(p.id)??p.lead;$("copy-state").textContent="";
    $("source").textContent=p.sourceTitle+" ↗";$("source").href=p.source;
    sample(p);setBudget(quotes.get(p.id));drawLog();
    $("plan-invest").href="studio-roadmap.html?project="+encodeURIComponent(p.id);
    $("promote").href="traffic.html?project="+encodeURIComponent(p.id)+"#week";
    $("rethink").href="imagination.html?project="+encodeURIComponent(p.id)+"#work";
    $("handoff").querySelectorAll(".crew").forEach(a=>a.remove());
    if(["game","product","shop","drama","blender"].includes(p.id))$("handoff").append(link("按这个项目组队","agent-teams.html#"+p.id,"crew"));
    setPanel(filter==="mine"?"track":section);
    document.title=p.title+" · AI 接单项目库 — AINav";
  }
  function refresh(id,historyMode="replace",reveal=false){
    showing=getList();
    selected=showing.find(p=>p.id===id)||showing[0];
    $("empty").hidden=!!selected;$("content").hidden=!selected;
    drawList(reveal);
    if(!selected)return;
    if(location.hash!=="#"+selected.id)history[historyMode+"State"](null,"","#"+selected.id);
    draw();
  }
  function reset(f){
    $("groups").value="";$("sort").value="fit";$("search").value="";filter=f;
  }
  function choose(id,mode="push"){
    if(!getList().some(p=>p.id===id))reset("all");
    drawer(false);refresh(id,mode,true);window.scrollTo(0,0);
  }
  all("[data-filter]").forEach(b=>b.onclick=()=>{
    reset(b.dataset.filter);refresh(null);$("list").scrollTop=0;
    if(matchMedia("(max-width:920px)").matches)drawer(showing.length>1);
  });
  $("browse").onclick=()=>drawer(!$("shelf").classList.contains("open"));
  $("reset").onclick=()=>{reset("all");refresh(null);$("list").scrollTop=0;};
  $("list").onclick=e=>{const b=e.target.closest("[data-job]");if(b)choose(b.dataset.job);};
  $("search").oninput=$("groups").onchange=$("sort").onchange=()=>{
    refresh(null);$("list").scrollTop=0;
  };
  window.addEventListener("hashchange",()=>choose(location.hash.slice(1),"replace"));
  all("#tabs button").forEach(b=>b.onclick=()=>setPanel(b.dataset.panel));
  all("[data-go]").forEach(b=>b.onclick=()=>setPanel(b.dataset.go,true));
  $("lead").oninput=()=>drafts.set(selected.id,$("lead").value);
  $("copy").onclick=async()=>{
    try{await navigator.clipboard.writeText($("lead").value);$("copy-state").textContent="已复制。发送前请核实能承诺的范围。";}
    catch{$("lead").focus();$("lead").select();$("copy-state").textContent="已选中，请手动复制。";}
  };

  const bundles=[
    ["先做三维，再卖图文","先确认建模费和商用授权。后续复用同一个模型，按图文内容与发布权限另计。没有合适账号时只谈素材代做，另行改价。", "blender","media-radio"],
    ["从招商到复盘","先用脱敏数据整理博主资料，再根据真实发布记录策划下一轮内容。","media-kit","media-audit"],
    ["一场直播留下什么","把已获授权的回放用在下一个渠道，先定剪辑范围，讲义整理成文由客户另行提供。","media-live","media-podcast","media-wechat"],
    ["把演示片用到海外","先拍授权的安装或功能演示，拿到二次使用许可再制作字幕。双语版的投放权另行谈。","media-douyin","media-bili","ops-subtitles"],
    ["同一门店的第二单","先让店主签定一份价表，再用这份数据演示自提和核销，避免把原型当成上线版本。","menu","shop"],
    ["上新与跨境","先核卖点，再从同一份资料做英文版和包装文字核对。","product","ops-localize","ops-ocr"],
    ["每月店铺维护","复用单店导出规范，对账和缺货分析仍需各自的数据与复核。","ops-reconcile","ops-stock"],
    ["从客诉到客服改进","把差评整理为可复查的原因，核准后改答复，再检查邮件有没有被派错。","ops-reviews","ops-knowledge","ops-triage"],
    ["从网页到验收","有交互的活动或报价器可单独加一轮独立复测，已含的测试不重复收钱。","game","estimate","qa"],
    ["海外应用试用","按同一批页面核文字和版式。真机资源、商店发布另外协商。","ops-ui","qa"],
    ["同一处景点的两次交付","先拿到点位和实景授权，再谈导览与文创两套使用权。","travel","map","merch"],
    ["同一处房源的两种展示","已签授权的全景和固定视角分别制作。任何虚拟布置都需明确标示。","panorama","staging"],
    ["从线下活动到线上素材","先做展位提案，开展后由摄影团队提供原片，另做精选。","booth","photo"],
    ["内部培训的配套材料","分别交付线上课程和可读的讲义。试用前先确认学习平台与辅助阅读工具。","course","pdf"]
  ];
  function bundle(){
    const node=$("bundle");node.replaceChildren();
    const set=bundles.find(row=>row.slice(2).includes(selected.id));
    if(!set)return;
    const [title,reason,...ids]=set,others=ids.filter(k=>k!==selected.id);
    const total=element("strong"),links=element("div",null,"row");
    node.append(element("h3",title),element("p",reason));
    function recalc(){
      const plans=[selected.id,...[...node.querySelectorAll("input:checked")].map(c=>c.value)].map(k=>quotes.get(k));
      const sum=plans.reduce((acc,v)=>{
        acc.price+=v.price;acc.minutes+=v.minutes+v.extra;acc.net+=B.estimate(v).net;return acc;
      },{price:0,minutes:0,net:0});
      total.textContent=plans.length+" 项合计 "+money(sum.price)+"，"+duration(sum.minutes)+"，预计税前结余 "+money(sum.net);
    }
    for(const [i,key] of others.entries()){
      const p=index.get(key),c=element("input"),label=element("label");
      c.type="checkbox";c.value=key;c.checked=i===0;c.onchange=recalc;
      label.append(c,"加上"+p.title+"　"+money(quotes.get(key).price));node.append(label);
      links.append(link("查看"+p.title,"#"+key));
    }
    node.append(total,element("small","组合只做内部试算。沿用各项目在本页的最后有效估值，未抵扣重复工时。下载单项报价时不含增项。"),links);
    recalc();
  }
  function setBudget(v){
    for(const k of keys)$(k).value=v[k];
    calculate();
  }
  function calculate(){
    const v=Object.fromEntries(keys.map(k=>[k,$(k).valueAsNumber]));
    const result=$("budget").checkValidity()?B.estimate(v):null;
    $("client").disabled=$("brief").disabled=!result;
    if(!result){
      $("bundle").replaceChildren();
      $("basis").textContent="估算值有误，请核对报价。";
      $("offer").textContent=$("effort").textContent=$("margin").textContent="—";
      $("costs").textContent="请核对金额、正整数工时分钟和 0 至 99.99% 的费率。";return;
    }
    quotes.set(selected.id,v);bundle();
    $("basis").textContent="时薪 ¥"+v.rate+"　渠道费 "+v.fee+"%　其他成本 ¥"+v.cost;
    $("offer").textContent="¥"+v.price;
    $("effort").textContent=duration(v.minutes+v.extra);
    $("margin").textContent=money(result.net);$("margin").classList.toggle("loss",result.net<0);
    const room=result.net<0?"已低于保本价，先缩减范围或调价。":v.rate?"再增加约 "+result.buffer+" 分钟人工就会用完结余。":"人工按零成本计，建议补上真实工时单价。";
    $("costs").textContent="人工 "+money(result.labor)+"，渠道 "+money(result.charge)+"，其他 "+money(v.cost)+"。总成本 "+money(result.total)+"，保本价 "+money(result.floor)+"，预计税前结余 "+money(result.net)+"。"+room;
  }
  $("budget").oninput=calculate;$("budget").onsubmit=e=>e.preventDefault();
  $("defaults").onclick=()=>setBudget(B.initial(selected));
  function save(lines,type){
    const url=URL.createObjectURL(new Blob(["\ufeff"+lines.join("\r\n")],{type:"text/plain;charset=utf-8"}));
    const a=link(type,url);a.download=selected.id+"-"+type+".txt";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function exportBrief(client){
    if(!$("budget").checkValidity()){setPanel("quote",true);$("budget").reportValidity();return;}
    const p=selected,v=quotes.get(p.id);
    const lines=[p.title+" · 合作范围草案","", "本次试报价 "+money(v.price),"所需资料",p.inputs,"交付内容",p.deliver,
      "验收方式",p.check,"修改建议",p.fix,"范围说明",p.limit,"","双方另行书面确认交期、修改轮次、授权渠道与期限、源文件范围、税费及付款节点。"];
    if(!client)lines.push("","内部使用 · 不直接发送给客户",p.buyer,p.channel,p.source,p.evidence,"","接洽草稿",$("lead").value,
      "","制作流程",...p.steps.map((s,i)=>(i+1)+". "+s),"复购计划",p.repeat,
      "预计 "+v.minutes+" 分钟，额外返修 "+v.extra+" 分钟，时薪 ¥"+v.rate+"，费率 "+v.fee+"%。",$("costs").textContent);
    save(lines,client?"报价草案":"执行清单");
  }
  $("brief").onclick=()=>exportBrief(false);$("client").onclick=()=>exportBrief(true);
  const actualFields=["paid","worked","spent","wage"];
  function summary(e){
    const a=e.actual;
    const detail=a?"  实收 "+money(a.paid)+"，总支出 "+money(a.spent)+"，人工 "+a.worked+" 小时 × "+money(a.wage)+"，税前结余 "+money(a.net):"";
    return new Date(e.at).toLocaleString("zh-CN")+"　"+e.label+"　"+e.note+detail;
  }
  function drawLog(){
    const log=activeLog(selected),state=B.current(log);
    const [title,next,label]=B.stages[state];
    $("stage").textContent=title;$("task").textContent=next;
    $("tracking").reset();
    $("advance").textContent=label;
    $("return").hidden=!(state==="review"||state==="settle");
    $("lost").hidden=state!=="contact";
    $("actuals").hidden=state!=="settle";
    for(const k of actualFields){$(k).disabled=state!=="settle";$(k).required=state==="settle";}
    $("journal").disabled=!log.length;
    $("events").replaceChildren(...log.map(e=>element("li",summary(e))));
    $("storage").textContent=storageIssue?"浏览器存储不可用或记录格式不符。此次变更仅保留在当前页面，请及时导出。":"";
  }
  $("journal").onclick=()=>save([selected.title,"手填记录，未核实到账，不作签收凭证。",...activeLog(selected).map(summary)],"跟进记录");
  $("tracking").onsubmit=e=>{
    e.preventDefault();
    const action=e.submitter?.id||"advance",log=activeLog(selected);
    const values=Object.fromEntries(actualFields.map(k=>[k,$(k).valueAsNumber]));
    let updated;
    try{updated=B.step(log,action,$("memo").value,values);}
    catch(err){$("storage").textContent=err.message;return;}
    if(!storageIssue){
      try{
        const key=prefix+selected.id;
        if((localStorage.getItem(key)||"[]")!==JSON.stringify(log)){
          $("storage").textContent="其他标签页中的记录有更新，请先复制备注并刷新本页。";return;
        }
        localStorage.setItem(key,JSON.stringify(updated));
      }catch{storageIssue=true;}
    }
    logs.set(selected.id,updated);drawLog();
    if(filter==="mine"&&!B.active(updated))reset("all");
    showing=getList();drawList(false);
    if(!storageIssue)$("storage").textContent="已记入当前浏览器。";
    if(matchMedia("(max-width:920px)").matches)$("stage").scrollIntoView();
  };
  refresh(index.has(location.hash.slice(1))?location.hash.slice(1):"media-radio","replace",true);
  if(section!=="find")requestAnimationFrame(()=>$("console").scrollIntoView({block:"start"}));
})();
