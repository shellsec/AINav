(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const sample=window.citrusMobius,local=location.origin==="http://127.0.0.1:8791";
  function el(tag,text) {
    const e=document.createElement(tag);
    if(text!==undefined) e.textContent=text;
    return e;
  }
  function link(node,text,url,download=true) {
    const a=el("a",text);
    a.href=url;
    if(download)a.download="";
    node.append(a);
    return a;
  }
  const duration=s=>s<60?Number(s.toFixed(2))+" 秒":Math.floor(s/60)+" 分 "+(s%60).toFixed(1)+" 秒";
  const money=n=>"¥"+n.toFixed(2);
  const fmt=n=>Number(n.toFixed(4))+" 秒";
  const stages={plan:"拆单与报价",visual:"六张商品图",voice:"配音与字幕",video:"竖片合成",pack:"验收打包"};
  const inputs={
    price:["接单价（元）",0,1e6],minutes:["人工（分钟）",0,1e5],hourly:["时薪（元）",0,1e4],fee:["渠道费率（%）",0,99],
    watts:["平均功耗（瓦）",0,1e5],tariff:["电价（元/度）",0,100],capital:["整机（元）",0,1e7],orders:["分摊单数",1,1e6],other:["杂费（元）",0,1e5]
  };
  for(const [id,[name,min,max]] of Object.entries(inputs)){
    const label=el("label",name),i=el("input");
    Object.assign(i,{id:"c-"+id,type:"number",min,max,required:true,step:id==="orders"?"1":"any"});
    label.append(i);$("fields").append(label);
  }
  let current=null,root="",chosen=null,photoUrl="",busy=false,apiAvailable=false;
  function calculate(reset=false) {
    const c=current?.cost;
    $("numbers").replaceChildren(); $("costs").replaceChildren(); $("power").textContent="";
    if(!c){ $("numbers").textContent="交付包校验通过后核算整单成本。";return; }
    const v={};
    for(const [k,value] of Object.entries(c.inputs)) {
      const i=$("c-"+k);
      if(reset) i.value=value;
      if(!i.checkValidity()){ $("numbers").textContent="请核对下面的数字和分摊单数。";return; }
      v[k]=i.valueAsNumber;
    }
    const power=v.watts/1000*current.seconds/3600;
    const rows=[["沟通、终审与返修",v.minutes*v.hourly/60],["渠道费",v.price*v.fee/100],
      ["整机分摊",v.capital/v.orders],["其他开销",v.other],["用电估算",power*v.tariff],["官方 API 估算",c.breakdown.api]];
    const total=rows.reduce((a,x)=>a+x[1],0);
    for(const [name,value] of [["报价",v.price],["含人工成本",total],["税前结余",v.price-total]]) {
      const div=el("div",name);
      div.append(el("b",money(value)));
      $("numbers").append(div);
    }
    for(const [name,n] of rows) {
      const div=el("div",name);
      div.append(el("strong",n>0&&n<.01?"¥"+n.toFixed(6):money(n)));
      $("costs").append(div);
    }
    $("power").textContent=`按 ${v.watts} W × ${current.seconds.toFixed(2)} 秒，约 ${power.toFixed(5)} 度电。未接电表。修改仅用于试算。`;
  }
  $("fields").oninput=()=>calculate(); $("restore").onclick=()=>calculate(true);
  function preview(path,title){
    $("full").src=path;$("full").alt=title;$("original").href=path;
    $("zoom").showModal();
  }
  $("zoom").onclick=e=>{if(e.target===$("zoom"))$("zoom").close();};
  const imgPath=i=>"photos/"+String(i).padStart(2,"0")+".jpg";
  function show(data,base,isExample=false) {
    const previous=root===base?current:null;
    current=data;root=base;
    const done=data.status==="done",p=data.plan;
    $("handover").hidden=!done;
    $("handover").textContent=isExample?"用样单演练复核 →":"核对这份交付包并复核 →";
    $("handover").onclick=e=>{
      const key=base.match(/^\/api\/jobs\/([a-f0-9]{32})\/$/)?.[1];
      try{
        sessionStorage.removeItem("studio-check");
        if(local && !isExample && key)sessionStorage.setItem("studio-check",JSON.stringify({key,until:Date.now()+45000}));
      }catch{
        if(!isExample){e.preventDefault();$("notice").textContent="本机标签页存储不可用，请开启后再复核。";}
      }
    };
    $("machine").textContent=p ? p.model+"　/　"+p.engine+"　/　"+p.device+" × "+p.threads+" 线程" : "等候本地提取";
    $("inference").replaceChildren();
    for(const s of p?.steps||[]) {
      $("inference").append(el("span",s.name+"　"+fmt(s.elapsedS)+(s.outputTokens?"　·　"+s.outputTokens+" token":"")));
    }
    const completed=new Map(data.steps.map(s=>[s.name,s]));
    $("source").textContent=isExample?"实跑样单":({done:"待人审",failed:"已停止",review:"需确认",running:"正在制作",queued:"等待调度"})[data.status];
    $("result-title").textContent=(p?.product||"新订单")+(p?"上新":"");
    $("zip").hidden=!done;
    $("zip").href=base+(isExample?"mobius-delivery.zip":"delivery.zip");
    $("spec").textContent=done?`6 张方图　/　15 秒　/　${(data.pack.bytes/1e6).toFixed(1)} MB`:"通过质检后提供下载";
    $("report").href=base+(isExample?"mobius-actual.json":"report.json");
    $("source-note").hidden=!isExample;
    const decision=p?.revisedDecision||p?.decision;
    const rerouted=decision && ["drama","game","shop","blender"].includes(decision.route);
    if(data.status==="review") {
      $("result-title").textContent="待核对需求";
      $("spec").textContent="暂缓报价，未启动媒体制作";
    }
    $("verdict").textContent=decision?decision.engine+"　·　"+({produce:"可制作，交付前人审",review:"待复核",route:"建议改派"})[decision.action]+"　·　"+duration(decision.seconds)+(decision.score===null?"":"　·　分类置信度 "+(decision.score*100).toFixed(1)+"%"):isExample?"首轮样单使用千问提取与规格规则。新版额外运行一轮业务分类和草稿核查。":"";
    $("media").hidden=!data.visual;
    $("empty").hidden=!!data.visual;
    $("empty").replaceChildren();
    if(!data.visual) {
      const img=el("img");
      img.src=base+"input.jpg";img.alt="本次实拍";
      $("empty").append(img,el("span",p?.warnings?.join(" ")||data.error||"已收到商品实拍，正在制作。"));
      if(rerouted)link($("empty"),"查看对应案例 →","#"+decision.route,false);
    }
    if(!previous) {
      $("gallery").replaceChildren();
      for(const id of ["movie","voice"]) {
        const media=$(id);
        media.pause();media.removeAttribute("src");media.removeAttribute("poster");media.load();
      }
      $("portrait").removeAttribute("style");
    }
    if(data.visual&&!previous?.visual) {
      $("portrait").style.backgroundImage=`url("${base}input.jpg")`;
      for(let i=1;i<=6;i++) {
        const b=el("button"),img=el("img"),name=data.visual.shots?.[i-1]?.title||"场景图 "+i;
        img.src=base+imgPath(i);img.alt=name;
        b.append(img);
        b.onclick=()=>preview(img.src,name);
        $("gallery").append(b);
      }
    }
    $("movie").hidden=!data.video;
    if(data.video&&!previous?.video) {
      $("movie").poster=base+"poster.jpg";$("movie").src=base+"video.mp4";
    }
    $("voice").hidden=!data.voice;
    if(data.voice&&!previous?.voice)$("voice").src=base+"voice.wav";
    $("stages").replaceChildren();
    for(const [id,name] of Object.entries(stages)){
      const li=el("li",name),entry=completed.get(id);
      li.className=entry?"done":data.active===id?"active":"";
      li.append(el("b",entry?duration(entry.seconds):data.active===id?(data.status==="failed"?"出错":"制作中"):"—"));
      $("stages").append(li);
    }
    const ongoing=["queued","running"].includes(data.status);
    $("total").textContent=ongoing?"已用 "+duration(Math.max(0,(Date.now()-Date.parse(data.start))/1000)):duration(data.seconds||0);
    $("flow-title").textContent=(data.route==="n8n"?"n8n":"本机脚本")+(data.mode==="hybrid"?" 混合":" 本地")+"流程";
    $("boundary").textContent=done?"收到提交至 ZIP 校验完毕，含加载、推理与调度。安装、下载权重与人审另计。":data.error||p?.warnings?.join(" ")||"按节点依次运行，工单可随时查看。";
    $("headline").textContent=p?.headline||"";
    $("bodycopy").textContent=p?.copy||"等待本地模型提取品名和需求。";
    $("lines").replaceChildren();$("analysis").replaceChildren();$("metrics").replaceChildren();$("parts").replaceChildren();
    if(p){
      p.captions.forEach((line,i)=>{
        const entry=el("div");entry.append(el("b",`${5*i}–${5*i+5} 秒`),el("span",line));$("lines").append(entry);
      });
      if(!p.warnings?.length)link($("parts"),"报价草案",base+"quote.txt");
      if(!rerouted)link($("parts"),"商品文案",base+"copy.txt");
      if(rerouted){
        $("headline").textContent="该需求需另行拆单";
        $("bodycopy").textContent="请切换到对应案例确认规格与预算。";
        $("lines").replaceChildren();
      }
      $("analysis").append(el("p","客户原话　"+data.brief),el("p",p.model+" · "+p.tokensPerSecond+" token/s（含输入处理）"),
        el("p","提取品名　"+p.product+"　预算　"+(p.budget==null?"未注明":money(p.budget))));
      if(p.patched?.length)$("analysis").append(el("p","规则补写字段　"+p.patched.join("、")));
      if(p.api.model)$("analysis").append(el("p",`官方正文　${p.api.model}，缓存命中 ${p.api.hit}，未命中 ${p.api.miss}，输出 ${p.api.output} token。`));
      for(const m of [p.tasks,p.checks,p.warnings]){
        if(!m?.length)continue;
        const ol=el("ol");for(const item of m) ol.append(el("li",item));$("analysis").append(ol);
      }
    }
    if(data.voice) {
      link($("parts"),"配音 WAV",base+"voice.wav");link($("parts"),"字幕",base+"captions.srt");
    }
    if(data.video)link($("parts"),"成片 MP4",base+"video.mp4");
    const detail=(a,b)=>{if(Number.isFinite(b))$("metrics").append(el("div",a+"　"+fmt(b)));};
    detail("接收与清洗照片",data.inputSeconds);
    p?.steps?.forEach(t=>detail(t.name,t.elapsedS));
    for(const info of [data.visual,data.voice,data.video]) {
      if(!info)continue;
      $("metrics").append(el("p",[info.model,info.method].filter(Boolean).join(" · ")));
      info.steps?.forEach(x=>detail(x.name,x.seconds));
      if(info.plate?.model) {
        $("metrics").append(el("p",info.plate.model+" · "+info.plate.device+"（已计入生成场景底图）"));
        detail("加载及编译",info.plate.compileSeconds);
        detail("背景推理",info.plate.inferenceSeconds);
      }
      info.parts?.forEach(x=>detail(x.text,x.elapsedS));
    }
    detail("文件与解码验证",data.pack?.qualitySeconds);detail("打包和回读",data.pack?.zipSeconds);
    $("visual-base").textContent="";
    link($("visual-base"),"U²-NetP","https://github.com/xuebinqin/U-2-Net",false);
    $("visual-base").append(" 分割商品。"+(data.visual?.method||"按实拍重建背景")+"。"+(data.video?.method||"用深度估计辅助运镜，FFmpeg 编码。")+" ");
    if(data.visual?.plate?.model) {
      link($("visual-base"),data.visual.plate.model,"https://huggingface.co/OpenVINO/LCM_Dreamshaper_v7-int8-ov",false);
      $("visual-base").append(" · ");
    }
    link($("visual-base"),"Depth Anything V2","https://github.com/DepthAnything/Depth-Anything-V2",false);
    calculate(true);
  }
  $("movie").onplay=()=>$("voice").pause(); $("voice").onplay=()=>$("movie").pause();
  function revealProof(){
    if(location.hash==="#proof")$("proof").open=true;
  }
  window.addEventListener("hashchange",revealProof);
  revealProof();
  const sampleSelected=()=>!!sample && $("brief").value.trim()===sample.brief;
  function displayPhoto(){
    $("input").hidden=!chosen&&!sampleSelected();
    $("input").src=photoUrl||"case-citrus/original.jpg";
    $("file-name").textContent=chosen?chosen.name:sampleSelected()?"蜜橘实拍 · 点击换图":"请上传对应商品的实拍图";
  }
  function setPicture(f) {
    if(photoUrl) URL.revokeObjectURL(photoUrl);
    chosen=f;photoUrl=f?URL.createObjectURL(f):"";
    displayPhoto();
    $("consent").checked=false;
    availability();
  }
  function example(){
    if(busy)return;
    $("brief").value=sample?.brief||"水果店上新一款蜜橘，请写一份清新的商品文案，做6张方形场景图和15秒竖屏短片，含普通话配音，预算399元，含1轮修改，3个工作日交付。";
    $("file").value="";setPicture(null);
    if(sample)show(sample,"case-citrus/",true);
  }
  $("example").onclick=example;
  $("brief").oninput=()=>{displayPhoto();$("consent").checked=false;availability();};
  if(local){
    $("try-gate").textContent="带原话试判";
    studioTransfer.bind($("try-gate"),"gate",()=>busy?null:{brief:$("brief").value,engine:$("decision").value});
  }
  $("file").onchange=e=>{if(e.target.files.length)setPicture(e.target.files[0]);};
  $("drop").ondragover=e=>e.preventDefault();
  $("drop").ondrop=e=>{e.preventDefault();if(!busy&&e.dataTransfer.files.length)setPicture(e.dataTransfer.files[0]);};
  function availability(){
    const hybrid=$("mode").value==="hybrid";
    $("consent-wrap").hidden=!hybrid;
    $("consent").required=hybrid;
    const missing=!chosen&&!sampleSelected();
    $("go").disabled=busy||!local||(hybrid&&!apiAvailable)||missing;
    $("go").hidden=!local;
    $("go").textContent=busy?"本机正在制作…":"开始制作";
    $("notice").textContent=!local?"当前为静态预览，请在本机制作台选择照片并运行。":hybrid&&!apiAvailable?"尚未配置官方 API 密钥。可使用全部留在本机。":missing?"需求已更改，请选图。下方结果仍为上次工单或样单。":"仅在本机处理，不自动发货。换图后请核对品名。";
  }
  $("mode").onchange=()=>{$("consent").checked=false;availability();};
  const delay=ms=>new Promise(res=>setTimeout(res,ms));
  function lock(on){
    busy=on;
    for(const node of $("order").elements)node.disabled=on;
    availability();
  }
  async function json(url,options) {
    const res=await fetch(url,options);
    if(!res.ok)throw Error((await res.json().catch(()=>({}))).error||"无法读取工单，请检查本机服务。");
    return res.json();
  }
  async function follow(key,recover=false){
    const base="/api/jobs/"+key+"/";
    try {
      try{sessionStorage.setItem("studio-running",key);}catch{}
      for(;;){
        const state=await json(base+"report.json",{cache:"no-store"});
        if(recover){
          $("brief").value=state.brief;
          $("route").value=state.route;$("mode").value=state.mode;
          $("decision").value=state.decisionEngine||"qwen";
          displayPhoto();
          $("input").hidden=false;$("input").src=base+"input.jpg";
          $("file-name").textContent="已恢复工单，重做请重新选图";
          recover=false;
        }
        show(state,base);
        if(!["queued","running"].includes(state.status)){
          try{sessionStorage.removeItem("studio-running");sessionStorage.removeItem("studio-submit");}catch{}
          lock(false);
          $("notice").textContent=state.error||state.plan.warnings.join(" ")||"制作完成，下载前请核对实物、文案和读音。";
          $("consent").checked=false;
          return;
        }
        await delay(1250);
      }
    }catch(e) {lock(false);$("notice").textContent=e.message+" 刷新后可恢复工单。";}
  }
  // Reuse a token on an ambiguous transport failure, never on an intentional new order.
  let pending=null;
  async function orderKey(fd,image){
    const hex=xs=>Array.from(new Uint8Array(xs),n=>n.toString(16).padStart(2,"0")).join("");
    const photo=hex(await crypto.subtle.digest("SHA-256",await image.arrayBuffer()));
    const bytes=new TextEncoder().encode(JSON.stringify([...fd.entries(),photo]));
    const signature=hex(await crypto.subtle.digest("SHA-256",bytes));
    try{pending=pending||JSON.parse(sessionStorage.getItem("studio-submit"));}catch{}
    if(pending?.signature!==signature||!/^[a-f0-9]{32}$/.test(pending?.key)){
      pending={signature,key:hex(crypto.getRandomValues(new Uint8Array(16)))};
    }
    try{sessionStorage.setItem("studio-submit",JSON.stringify(pending));}catch{}
    return pending.key;
  }
  $("order").onsubmit=async e=>{
    e.preventDefault();
    if(busy||!local||(!chosen&&!sampleSelected()))return;
    if(chosen&&chosen.size>12*1024*1024){$("notice").textContent="请选择 12 MB 以内的图片。";return;}
    const fd=new FormData();
    for(const k of ["brief","mode","route","decision"])fd.append(k,$(k).value.trim());
    if($("consent").checked)fd.append("consent","yes");
    lock(true);
    $("notice").textContent="正在本机接收图片…";
    try {
      const photo=chosen||await (await fetch("case-citrus/original.jpg")).blob();
      const key=await orderKey(fd,photo);
      fd.append("image",photo,"input.jpg");
      const result=await json("/api/jobs",{method:"POST",headers:{"X-AINav":"studio","X-Order-Key":key},body:fd});
      pending=null;
      await follow(result.job);
    }catch(e){lock(false);$("notice").textContent=e.message+" 若连接中断，保持同一份输入重试可找回原单。";}
  };
  async function probe(){
    $("probe").disabled=true;
    const box=$("diagnostics");
    box.hidden=false;box.textContent="正在核对本机文件与服务…";
    try{
      const info=await json("/api/engines",{cache:"no-store"});
      box.replaceChildren();
      for(const [id,title] of Object.entries({n8n:"n8n",mobius:"MOBIUS 8899",qwen:"千问",vision:"分割与深度",diffusion:"扩散背景",voice:"中文配音",video:"FFmpeg"})){
        const service=["n8n","mobius"].includes(id);
        const badge=el("span",title+" · "+(info[id]?(service?"已连接":"已找到"):(service?"未连接":"未找到")));
        badge.classList.toggle("absent",!info[id]);box.append(badge);
      }
      box.append(el("small","检测服务响应和主要文件是否存在。实际推理、素材质量与输出规格以工单记录为准。MOBIUS 和扩散底图为可选项。"));
    }catch{box.textContent="无法连接到本机制作服务。";}
    finally{$("probe").disabled=false;}
  }
  async function init(){
    example();availability();
    $("open-local").hidden=local;
    if(!local){
      $("connection").textContent="静态预览 · 启动说明";
      return;
    }
    $("probe").hidden=false;$("probe").onclick=probe;probe();
    const incoming=studioTransfer.receive("order");
    try{
      const st=await json("/api/status");
      apiAvailable=st.hybrid;
      $("connection").textContent=st.n8n?"本机与 n8n 已连接":"本机已连接 · n8n 离线";
      $("route").value=st.n8n?"n8n":"direct";
      availability();
      let key;
      try{key=sessionStorage.getItem("studio-running");}catch{}
      if(/^[a-f0-9]{32}$/.test(key||"")){lock(true);await follow(key,true);}
      else if(incoming){
        $("brief").value=incoming.brief;
        $("decision").value=incoming.engine==="mobius"?"mobius":"qwen";
        setPicture(null);
        $("notice").textContent=(incoming.action==="review"?"请先复核需求。":"已带入原话。")+"请重新选择照片，制作前将再次判单。";
      }
    } catch { $("connection").textContent="服务离线";$("go").disabled=true; }
  }
  init();
  window.studioUI={el,link};
})();
