(()=>{
  "use strict";
  const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)];
  const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;};
  const groupNames=["认知与创意","找单与定位","本地算力","模型与组队","内容获客","流量复盘","定价与成交","生产可靠性","交付与验收","回款与扩展"];
  const items=window.STUDIO_QUESTIONS.map(([id,group,origin,q,short,action,pass,fix,href,level])=>({id,group,origin,q,short,action,pass,fix,href,level}))
    .sort((a,b)=>groupNames.indexOf(a.group)-groupNames.indexOf(b.group));
  const byId=new Map(items.map(t=>[t.id,t]));
  const routes=[
    ["全部问题","按环节逐题查看，或直接搜你遇到的情况。",""],
    ["不知道做什么","先找具体的人和问题，再决定要不要动手。","i01 m01 i03 m04 i04 m05 i06 r06"],
    ["先跑本机","看现有设备能做什么，先跑通一单。","t01 t05 t07 t08 t11 t13 t14 t15 t16 t06 r02"],
    ["有作品没人看","从真实需求、一个演示到第一条有效咨询。","m02 m03 m07 m08 m09 m10 m11 m12 m13 m14 m15 m16 m17 m18"],
    ["有人问价","先把一句需求变成可确认的范围。","b02 d01 b03 b01 b04 b05 b06"],
    ["准备交付","先确认验收范围，核对成品、版本和款项。","d02 d03 d04 d05 t16 d06 r01 r05"],
    ["想持续做","算清投入和复购，识别最先出现的瓶颈。","m06 r04 r03 r02 t09 t10 t12 t17 i02 i05 r06"]
  ];
  const refs={
    t02:["Strata 测试记录","https://raw.githubusercontent.com/Niko1221/Strata/v0.2.45/docs/bench-results/2026-12-03-qwen4-35b-a3b-1x-v100/README.md"],
    t03:["NVIDIA 官方规格","https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5060-family/"],
    t04:["社区测试","https://make-profit.net/h3-benchmark/"],
    t05:["建模购机对比","blender-hardware.html"],t09:["MCP 架构","https://modelcontextprotocol.io/docs/learn/architecture"],
    t10:["T3 委派文档","https://t3.codes/docs/subagents"],t17:["n8n 队列","https://docs.n8n.io/hosting/scaling/queue-mode/"],
    m09:["30 秒示范","studio-examples/traffic/demo.mp4"],d03:["校稿记录","studio-examples/radio-media/audit.md"],
    d06:["三次核对结果","studio-examples/imagination/results.json"]
  };
  const state=new Map(),prefix="ainav.guide.v1.";
  const get=t=>state.get(t.id);
  for(const name of groupNames)$("category").add(new Option(name,name));
  let readOnly=false,route=0,visible=[],selected;
  for(const t of items){
    let saved;
    try{saved=JSON.parse(localStorage.getItem(prefix+t.id)||"null");}catch{readOnly=true;}
    if(!saved||typeof saved.memo!=="string"||!["已验证","卡住","待做"].includes(saved.stage))saved={memo:"",stage:"待做"};
    state.set(t.id,saved);
  }
  const allStatus=()=>items.filter(t=>get(t).stage==="已验证").length;
  function counts(){
    const n=allStatus();
    $("meterLabel").textContent="我的进度　"+n+" / "+items.length+" 已验证，"+items.filter(t=>get(t).stage==="卡住").length+" 处卡住";
    $("meter").value=n;
  }
  function save(){
    if(!readOnly)try{localStorage.setItem(prefix+selected.id,JSON.stringify(get(selected)));}catch{readOnly=true;}
    $("message").textContent=readOnly?"本页未写入存储，请在关闭前下载记录。":"已保存在当前浏览器。";
  }
  function draw(){
    $("empty").hidden=!!selected;$("detail").hidden=!selected;$("export").disabled=!visible.length;
    if(!selected)return;
    for(const key of ["q","short","action","pass","fix"])$(key).textContent=selected[key];
    const {id,group,level,origin,href}=selected;
    $("tags").replaceChildren(...[group,level,origin==="已问"?"已提方向":"延伸问题"].map(s=>el("span",s)));
    $("go").href=href;
    $("go").textContent=href.startsWith("traffic")?"去做获客练习":href.startsWith("imagination")?"打开实验室":href.startsWith("studio-projects")?"查看对应项目":"查看实操与依据";
    $("source").hidden=!refs[id];
    if(refs[id]){$("source").href=refs[id][1];$("source").textContent=refs[id][0]+" ↗";}
    $("memo").value=get(selected).memo;
    $("message").textContent=readOnly?"浏览器无法保存进度，请及时导出。":"写下实际结果后再标为已验证。可在之后改回卡住。";
    all("#progression button:not(#next)").forEach(b=>b.setAttribute("aria-pressed",String(b.textContent===get(selected).stage)));
    $("next").disabled=visible.length<2;
    history.replaceState(null,"","#"+id);
  }
  function choose(item,jump=true){
    selected=item;draw();
    for(const b of all("#queue button"))b.setAttribute("aria-current",String(b.value===item.id));
    if(matchMedia("(max-width:760px)").matches&&jump)$("question").scrollIntoView();
    else if(jump)$("queue").querySelector("[aria-current=true]")?.scrollIntoView({block:"nearest"});
  }
  const keywords={m03:"零粉丝 无粉丝 0粉丝 自媒体",m07:"新媒体 短视频 账号 独立站 渠道",m09:"笔记 标题 封面",m16:"获客成本 转化率 漏斗",m12:"私信 沟通",t01:"CPU 工作站 工作室 本地部署",t02:"stratr 本地部署 显卡",t03:"显卡 16G",t04:"minmaxh3 视频生成",t05:"Mac 苹果 M5 Max M5128 128GB 128G MacBook Pro Studio 建模 购机 独显 RTX",t07:"Qwen 千问 拆单",t08:"决策模型 置信度",t10:"harness 统一管理",t18:"AIHOT 重置 额度",i01:"突破认知",i02:"持续想象力",b01:"利润 毛利",b06:"转化 成交",r01:"利润 对账",r02:"回本 性价比",r03:"工业流水线 产能",d05:"建模 源文件"};
  function list(id){
    const [name,description,ids]=routes[route];
    const pool=ids?ids.split(" ").map(n=>byId.get(n)):items;
    const query=$("keyword").value.trim().toLowerCase().split(/\s+/);
    visible=pool.filter(t=>["category","origin","status"].every(key=>!$(key).value||$(key).value===({category:t.group,origin:t.origin,status:get(t).stage})[key])
      &&query.every(q=>[t.id,keywords[t.id]||"",t.group,t.q,t.short,t.pass,t.action,t.fix,t.level,get(t).memo].join(" ").toLowerCase().includes(q)));
    all("#paths button").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===route)));
    $("listTitle").textContent=name+" · "+visible.length+" 题";
    $("scope").textContent=description;
    selected=visible.find(t=>t.id===id)||visible[0];
    $("queue").replaceChildren(...visible.map(t=>{
      const b=el("button");b.value=t.id;b.setAttribute("aria-current",String(selected===t));
      b.append(el("small",String(items.indexOf(t)+1).padStart(2,"0")+"　"+t.group+" · "+get(t).stage),t.q);
      b.onclick=()=>choose(t);return b;
    }));
    counts();draw();
    if(selected){
      const active=$("queue").querySelector("[aria-current=true]");
      const offset=active.getBoundingClientRect().top-$("queue").getBoundingClientRect().top;
      if(offset<0||offset+active.offsetHeight>$("queue").clientHeight)$("queue").scrollTop+=offset;
    }
  }
  function reset(which,id){
    route=which;for(const key of ["keyword","category","origin","status"])$(key).value="";
    $("queue").scrollTop=0;list(id);
  }
  routes.forEach(([name],i)=>{const b=el("button",name);b.onclick=()=>reset(i);$("paths").insertBefore(b,$("paths").lastElementChild);});
  $("reset").onclick=$("again").onclick=()=>reset(0);
  for(const k of ["keyword","category","origin","status"])$(k).oninput=()=>{
    route=0;$("queue").scrollTop=0;list();
  };
  $("memo").oninput=()=>{
    const record=get(selected);record.memo=$("memo").value;
    if(!record.memo.trim()&&record.stage==="已验证"){
      record.stage="待做";save();counts();
      all("#progression button:not(#next)").forEach(b=>b.setAttribute("aria-pressed",String(b.textContent===record.stage)));
      $("queue").querySelector("[aria-current=true] small").textContent=String(items.indexOf(selected)+1).padStart(2,"0")+"　"+selected.group+" · 待做";
    }else save();
  };
  all("#progression button:not(#next)").forEach(b=>b.onclick=()=>{
    if(b.textContent==="已验证"&&!$("memo").value.trim()){
      $("message").textContent="先留一条实际操作的结果，之后才能回查。";$("memo").focus();return;
    }
    get(selected).stage=b.textContent;save();list(selected.id);
    $("message").textContent=readOnly?"存储不可用，请及时下载记录。":"进度已记录。";
  });
  $("next").onclick=()=>choose(visible[(visible.indexOf(selected)+1)%visible.length]);
  function file(rows){
    const body=rows.map(t=>["《"+t.group+"》　"+t.level,t.q,t.short,"现在做　"+t.action,"过关　"+t.pass,"没通过　"+t.fix,
      "实操　"+new URL(t.href,location.href).href,refs[t.id]?new URL(refs[t.id][1],location.href).href:"",
      "我的进度　"+get(t).stage,"记录　"+get(t).memo].filter(Boolean).join("\n")).join("\n\n");
    const a=el("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+body],{type:"text/plain;charset=utf-8"}));a.download="工作室清单-"+rows.length+"题.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  $("export").onclick=()=>file(visible);$("one").onclick=()=>file([selected]);
  window.addEventListener("hashchange",()=>reset(0,location.hash.slice(1)));
  list(location.hash.slice(1));
})();
