(()=>{
  "use strict";
  const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)];
  function el(tag,text,cls){
    const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;
  }
  function btn(txt,action,cls="link"){const b=el("button",txt,cls);b.type="button";b.onclick=action;return b;}
  function a(label,url){
    const node=el("a",label+" ↗");node.href=url;node.target="_blank";node.rel="noopener noreferrer";return node;
  }
  function download(name,body,csv=false){
    const href=URL.createObjectURL(new Blob([csv?body:"\ufeff"+body],{type:csv?"text/csv;charset=utf-8":"text/plain;charset=utf-8"}));
    const a=el("a");a.download=name;a.href=href;a.click();setTimeout(()=>URL.revokeObjectURL(href),30000);
  }
  const cards=all(".thumbs button");
  cards.forEach((b,i)=>b.onclick=()=>{
    cards.forEach(t=>t.setAttribute("aria-pressed",String(t===b)));
    $("picture").hidden=b.id==="film";$("movie").hidden=b.id!=="film";
    if(b.id==="film"){
      $("movie").play().catch(()=>{});return;
    }
    $("movie").pause();
    $("cover").src=$("picture").href="studio-examples/traffic/0"+(i+1)+".jpg";
    $("cover").alt="模拟菜单查错 · "+b.textContent;
  });
  $("watch").onclick=()=>{$("film").click();$("movie").scrollIntoView({block:"nearest"});};
  const profiles={
    menu:["独立果饮店店长","两张菜单合计都是 151 元，为什么还会卖错价？","8 行模拟数据。把金橘浪花与山野青提对齐，能看见两处标价对调。再用同一份价表生成手机图和纸单。","平时改价，手机图、纸菜单和灯箱，哪一个最容易漏？"],
    "ops-reconcile":["自己核对平台打款的店主","净差 45 元，为什么还要查 115 元？","演示 5 笔模拟单号，把未到账、错额和孤立入账单列。补凭证后复核。","你每月最费时间的是核退款还是找漏单？"],
    blender:["准备给官网上新品的硬件团队","只有正面照片，模型背面的接口怎么确认？","把桌面收音机从前转到背面，对照灰模和实测外廓，说明哪些细节需要补图。","你更需要网页能转的模型，还是两张可上架的图？"],
    "media-radio":["想展示概念产品的桌搭品牌","手里没有实机，怎么写一篇不夸大体验的新品稿？","让读者在旋钮特写里找出刻度指针。删掉看不清的细纹与未实测的声音描述。","哪句介绍最难找到对应的画面？"],
    "media-kit":["准备谈第一次合作的博主","没有历史商单，招商资料第一页能写什么？","用标明模拟的两页资料演示如何区分作品、受众口径与实际合作。","你被问得最多的是受众构成还是交付范围？"],
    product:["只有一张干净实拍的水果店","一张水果照片，怎么同时准备主图和配音竖片？","并排放蜜橘实拍、抠图结果和 15 秒样片，放大看商品边缘和色差。","上新时最缺图、字幕还是配音？"],
    shop:["想减少排队的自提门店","同一单连点两次核销会怎样？","用模拟订单连点核销、再下一单，展示原型的状态和编号。","你家取货时哪一步最容易重复？"],
    game:["准备做现场互动的活动团队","活动排队时，30 秒能玩完一局吗？","用两档试玩同一场景，演示暂停后无法切换难度。","现场需要快速过关还是挑战排名？"],
    drama:["先试一个反转的短剧团队","短剧的反转提前两句，观众还想看完吗？","拿原创《雾桥，停三十秒》逐句对照分镜和字幕。标明哪个镜头给了线索。","你最早在哪个镜头发现线索？"],
    qa:["发布前担心手机错位的网页团队","电脑看起来没问题，320 像素宽还能下单吗？","把同一操作放到四个视口里，展示测试报告，并说明浏览器模拟与真机的边界。","哪一步最值得在手机上单独复测？"]
  };
  const structure={
    red:["封面只写一个具体问题","第二张给出对照，第三张留下可复用步骤","结尾问一个读者能回答的场景问题"],
    douyin:["开场先放冲突结果","录制关键操作，最后再放一次修正前后","口播只留一个问题"],
    wechat:["先还原日常交接现场","视频号演示动作，公众号附复核清单","给同事一项今天能独立试的动作"],
    bili:["先演示失败的版本","按准备、操作、复测划章节，列出练习材料","请观众说明在哪一步没跟上"],
    google:["标题对准一个搜索问题","开头给结论，再放例子、复现步骤和限制","附同站样例和可操作的下一步"]
  };
  const jobs=new Map(window.PROJECTS.map(p=>[p.id,p])),channels=new Map(TrafficChannels.map(c=>[c.id,c]));
  const titles=new Map([...TrafficChannels.map(c=>[c.id,c.title]),["other","其他同一来源"]]);
  const params=new URLSearchParams(location.search);
  let project=jobs.get(params.get("project"))||jobs.get("menu"),channel=TrafficChannels[0];
  let script=[],steps=[],replyIndex=0;
  const fields=["who","pain","proof","ask"],workspace=new Map(),checks=new Map();
  const draftKey=()=>project.id;
  const key=()=>"ainav.week.v1."+project.id+"."+channel.id;
  for(const g of new Set([...jobs.values()].map(p=>p.group))){
    const opt=el("optgroup");opt.label=g;
    for(const p of jobs.values())if(p.group===g)opt.append(new Option(p.title,p.id));
    $("offer").append(opt);
  }
  let ledgerReady=false,entryDirty=false;
  function selectChannel(c){
    channel=c;$("channel").value=c.id;
    if(ledgerReady&&!my.length&&!entryDirty)editing(-1);
    all("#platforms button").forEach(b=>b.setAttribute("aria-pressed",String(b.value===c.id)));
    for(const [id,t] of Object.entries({head:c.intent,audience:c.audience,seek:c.search,format:c.form,action:c.action,metric:c.metric,boundary:c.boundary,rule:c.rule}))$(id).textContent=t;
    $("format").textContent="开场可以这样说。"+c.open+" "+c.form;
    $("refs").replaceChildren(a(c.sourceTitle,c.source));if(c.extra)$("refs").append(a(c.extraTitle,c.extra));
    compose();
  }
  for(const c of TrafficChannels){
    const b=btn(c.title,()=>selectChannel(c),"");b.value=c.id;$("platforms").append(b);
    $("channel").add(new Option(c.title,c.id));
  }
  function fill(){
    const p=project;
    $("offer").value=p.id;
    const data=workspace.get(draftKey())||profiles[p.id]||[p.buyer,"找人做"+p.title+"，怎么验收？","先用授权样本演示这一项。"+p.check,"上次遇到类似问题时，你是哪一步开始返工的？"];
    fields.forEach((f,i)=>$(f).value=data[i]);
    $("job").href=$("track").href="studio-projects.html#"+p.id;
    $("buyer").href=p.source;$("buyer").textContent=p.kind+" · "+p.sourceTitle+" ↗";
    compose();
  }
  function getChecked(){
    if(checks.has(key()))return checks.get(key());
    try{
      const fromDB=JSON.parse(localStorage.getItem(key())||"[]");
      if(Array.isArray(fromDB))return fromDB;
    }catch{}
    return [];
  }
  function progress(){
    const completed=all("#tasks input:checked").map(i=>i.value);
    checks.set(key(),completed);$("progress").textContent="完成 "+completed.length+" / 7";
    try{localStorage.setItem(key(),JSON.stringify(completed));}
    catch{$("persist").textContent="浏览器拒绝存储，请下载行动单。";}
  }
  function compose(){
    const [who,pain,proof,ask]=fields.map(f=>$(f).value.trim());
    const c=channel,p=project;
    const route=structure[c.id];
    $("titleA").textContent="A　"+pain;
    const alternate=({
      menu:"八杯饮料总价对了，找出这两杯的错价",blender:"把收音机转到背面，看看一张照片缺什么",
      "ops-reconcile":"为什么只核总额会漏掉三笔异常？"
    })[p.id]||p.title+"，先看一个能自己核对的细节";
    $("titleB").textContent="B　"+(workspace.has(p.id)?p.title+"，先核对最容易忽略的一步":alternate);
    script=[route[0]+"。"+pain,route[1]+"。"+proof,route[2]+"。"+ask];
    $("script").replaceChildren(...script.map(v=>el("p",v)));
    $("first").textContent=p.kind==="雇主需求"?"从一条同类需求里摘下买家的原话。确认仍在招、你能交付、规则允许后，再对题回复一份相关样品。历史页面只用作检索起点。":"先请一位愿意试用的目标用户复述样品解决了什么。没有相关权限时只做获准的内容制作或练习，不冒充平台合作方。";
    const people=who||"目标读者";
    steps=[
      ["选一个场景","只找一类人。"+people+"。记录最近一次问题发生在什么时候，原先怎么处理。"],
      ["找三句原话","在"+c.title+"里用行业词和动作词搜索，记下三个不同人的具体追问与原链接。另核实买方线索。"+p.channel],
      ["做最小演示",proof+" 先找一位愿意看的人试用。没获授权就用明确标记的模拟数据。"],
      ["写第一版","对照脚本做一版。核对事实、画面、素材授权和平台要求，确认后由你发布。记下时间和内容代号。"],
      ["接住追问","在允许的站内交流里回答具体问题。"+ask+" 区分只想学做法的人和确有项目的人。"],
      ["改一个地方","保留第一版，另写一个开头。先让两位目标读者盲看，再决定是否制作下一条内容。"],
      ["回看整条路","先对齐发布后的观察窗口。没到第七天的数据不算七天表现。记录最早丢失有效咨询的环节，下一次只检验一个猜想。"]
    ];
    const complete=getChecked();
    $("tasks").replaceChildren(...steps.map(([t,v],i)=>{
      const label=el("label"),box=el("input");box.type="checkbox";box.value=String(i);box.checked=complete.includes(box.value);box.onchange=progress;
      label.append(box,el("b","第 "+(i+1)+" 天 · "+t),el("span",v));return label;
    }));
    $("progress").textContent="完成 "+all("#tasks input:checked").length+" / 7";
    $("plan").disabled=![who,pain,proof,ask].every(Boolean);
    talk(replyIndex);
  }
  $("offer").onchange=()=>{
    project=jobs.get($("offer").value);fill();
    history.replaceState(null,"","?project="+project.id+"#week");
  };
  $("channel").onchange=()=>selectChannel(channels.get($("channel").value));
  for(const field of fields)$(field).oninput=()=>{workspace.set(draftKey(),fields.map(k=>$(k).value));compose();};
  $("restore").onclick=()=>{workspace.delete(draftKey());fill();};
  const scripts=()=>[
    ["这是我会做的演示。"+$("proof").value+" 你现在是用什么方法处理这一步的？","先讲方法，听对方说明使用场景。没有实际需求，就停在答疑。"],
    ["按一个小项目暂估 ¥"+project.price+"，范围是"+project.deliver+" 请先确认数量、使用渠道、现有材料和交期。我会在确认后给出书面报价。","按实际范围调整价格。"+project.limit],
    ["我可以先展示已获授权的样品。定制部分先约定一项付费小样、修改次数和验收方式，通过后再做完整版本。","不要把完整的未付款作品当成免费试稿。"],
    ["明白，我先把需要准备的材料写清楚。"+project.inputs+" 等你准备好了，我们再按实际范围核价。","没有明确的后续联系许可就不要反复追问。"],
    ["这版最省时间的是哪一步？还有哪一步必须靠你们自己补？我按实际使用反馈再整理下一步建议。",project.repeat]
  ];
  function talk(i){
    replyIndex=i;all("#situations button").forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
    const [text,note]=scripts()[i];$("reply").textContent=text;$("reason").textContent=note;$("copied").textContent="";
  }
  all("#situations button").forEach((b,i)=>b.onclick=()=>talk(i));
  $("copy").onclick=async()=>{
    try{await navigator.clipboard.writeText($("reply").textContent);$("copied").textContent="已复制，请核实范围再发。";}
    catch{const sel=getSelection();sel.selectAllChildren($("reply"));$("copied").textContent="已选中，请手动复制。";}
  };
  $("plan").onclick=()=>download(project.id+"-"+channel.id+"-计划.txt",[
    "第一周行动单 · "+project.title+" / "+channel.title,"内部草稿，未发布。样例不可作为成交记录。",project.sourceTitle+" "+project.source,
    "目标人群　"+$("who").value,$("titleA").textContent,$("titleB").textContent,...script,
    channel.rule,channel.source,"",...steps.map(([t,v],i)=>(getChecked().includes(String(i))?"[x] ":"[ ] ")+t+"　"+v),
    "","沟通草稿",...scripts().flat(),"","复盘　统一归因周期、去重、计入人工和投放成本。不要将浏览直接算成咨询。"
  ].join("\r\n"));
  fill();selectChannel(channel);

  const C=TrafficCore,form=$("entry"),ctrl=form.elements;
  let my=[],demo=true,edit=-1;
  const labels={reach:"曝光人数",views:"打开人数",leads:"有效咨询人数",orders:"首次付费人数",revenue:"归因回款 ¥",cost:"总成本 ¥"};
  for(const [v,t] of titles)ctrl.channel.add(new Option(t,v));
  for(const [key,title] of Object.entries(labels)){
    const l=el("label"),span=el("span",title),i=el("input");
    span.id=key+"Label";Object.assign(i,{name:key,required:true,min:"0",type:"number",step:["revenue","cost"].includes(key)?"0.01":"1"});
    l.append(span,i);$("metricsForm").append(l);
  }
  function base(){
    const play=ctrl.base.value==="play";
    $("reachLabel").textContent=play?"播放人数":"曝光人数";
    $("viewsLabel").textContent=play?"有效观看人数":"打开人数";
  }
  ctrl.base.onchange=base;
  function editing(index){
    edit=index;form.reset();entryDirty=false;$("warn").textContent="";
    if(edit!==-1)for(const [k,v] of Object.entries(my[edit]))ctrl.namedItem(k).value=v;
    else{
      ctrl.channel.value=my[0]?.channel||channel.id;ctrl.period.value=my[0]?.period||"7d";
      ctrl.base.value=my[0]?.base||(["douyin","bili"].includes(ctrl.channel.value)?"play":"impression");
    }
    $("editTitle").textContent=edit<0?"新增一条记录":"修改第 "+(edit+1)+" 条记录";
    $("add").textContent=edit<0?"加入对比":"保存修改";$("cancel").hidden=edit<0;base();
  }
  function percent(n){return n===null?"无分母":(n*100).toFixed(2)+"%";}
  const cash=n=>(n<0?"−¥":"¥")+Math.abs(n).toFixed(2);
  function ledger(){
    const rows=demo?C.sample:my;
    $("editor").hidden=$("wipe").hidden=demo;$("demo").hidden=demo;$("mine").hidden=!demo;
    $("mode").textContent=demo?"模拟数据 · 不代表平台实绩":rows.some(r=>r.id.includes("模拟"))?"含模拟行 · 不能当作实际业绩":"我的记录 · 手动录入或导入";
    $("book").replaceChildren();$("meters").replaceChildren();
    $("export").disabled=$("wipe").disabled=!rows.length;
    if(!rows.length){$("verdict").textContent="填入一条已知数据，或导入同口径 CSV。";return;}
    const {totals:t,rates:r,hint}=C.analyze(rows),first=rows[0],play=first.base==="play";
    for(const [name,count,stat] of [
      [play?"播放":"曝光",t.reach,"起始人数"],[play?"有效观看":"打开",t.views,"占上一步 "+percent(r.view)],
      ["有效咨询",t.leads,"占上一步 "+percent(r.lead)],["首次付费",t.orders,"占上一步 "+percent(r.order)]
    ]){
      const block=el("div",name);block.append(el("strong",count.toLocaleString("zh-CN")),el("small",stat));$("meters").append(block);
    }
    const title=[titles.get(first.channel),({"7d":"7 天","24h":"24 小时","48h":"48 小时"})[first.period],
      "整体付费率 "+percent(r.overall),"回款 "+cash(t.revenue),"总成本 "+cash(t.cost),"税前结余 "+cash(t.net)].join("　");
    $("verdict").textContent=title+"。"+hint;
    rows.forEach((row,i)=>{
      const block=el("section"),left=el("div"),right=el("div"),v=C.analyze(row);
      left.append(el("h4",row.id),el("small",[row.reach,row.views,row.leads,row.orders].join(" → ")));
      right.append(el("b","回款 "+cash(row.revenue)+"　成本 "+cash(row.cost)+"　结余 "+cash(v.totals.net)),
        el("small","各步转化　"+[v.rates.view,v.rates.lead,v.rates.order].map(percent).join(" / ")),el("p",v.hint));
      if(!demo){
        const ops=el("div",null,"row");
        ops.append(btn("修改",()=>{editing(i);ctrl.namedItem("id").focus();}),btn("移除",()=>{
          if(!confirm("从本次统计移除这条记录？"))return;
          my.splice(i,1);ledger();editing(-1);
        }));
        left.append(ops);
      }
      block.append(left,right);$("book").append(block);
    });
  }
  form.onsubmit=e=>{
    e.preventDefault();const next=[...my];
    next[edit<0?next.length:edit]=Object.fromEntries(new FormData(form));
    try{my=C.parseCSV(C.exportCSV(next));ledger();editing(-1);$("warn").textContent="已更新，请在关闭前导出。";}
    catch(err){$("warn").textContent=err.message;}
  };
  $("cancel").onclick=()=>editing(-1);
  $("mine").onclick=()=>{demo=false;ledger();$("editor").scrollIntoView({block:"nearest"});};
  $("demo").onclick=()=>{demo=true;ledger();};
  $("wipe").onclick=()=>{if(confirm("清空本页手填数据？操作后无法恢复。")){my=[];ledger();editing(-1);}};
  $("import").onclick=()=>$("file").click();
  $("file").onchange=async()=>{
    const f=$("file").files[0];if(!f)return;
    try{
      if(f.size>1048576)throw Error("请将文件拆成 1 MiB 以内。");
      const rows=C.parseCSV(new TextDecoder("utf-8",{fatal:true}).decode(await f.arrayBuffer()));
      if(rows.length>1000)throw Error("一次请导入最多 1,000 条记录。");
      if(my.length&&!confirm("用导入文件替换本页个人数据？请先导出原表。"))return;
      my=rows;demo=false;ledger();editing(-1);
      $("ledgerHint").textContent="导入 "+my.length+" 条，仍在当前页面。请自行核实数据来源和去重。";
    }catch(err){$("ledgerHint").textContent="导入失败，原表保留。"+err.message;}
    finally{$("file").value="";}
  };
  $("export").onclick=()=>download((demo?"流量模拟":"流量记录")+".csv",C.exportCSV(demo?C.sample:my),true);
  form.addEventListener("input",()=>{entryDirty=true;});
  editing(-1);ledger();ledgerReady=true;
})();
