(() => {
  "use strict";
  const d = cupRun, r = cupReplay;
  const $ = id => document.getElementById(id);
  const offline = location.protocol === "file:";
  if (offline) {
    // Chrome may navigate to a local media file even with a download attribute.
    for (const a of document.querySelectorAll("a[download]")) {
      if (a.id === "csv" || a.pathname.endsWith(".zip")) continue;
      a.removeAttribute("download");
      a.target="_blank";
      a.rel="noopener";
      a.textContent=a.textContent.replace("下载","查看").replace("↓","↗");
    }
    $("save-hint").hidden=false;
  }
  function make(tag, text, cls) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  const two = n => String(n).padStart(2,"0");
  const split = s => Math.floor(Math.round(s)/60)+" 分 "+Math.round(s)%60+" 秒";
  const span = x => (Date.parse(x.end)-Date.parse(x.start))/1000;
  const duration = s => s < 1 ? +(s*1000).toFixed(3)+" 毫秒" : +s.toFixed(3)+" 秒";
  const clock = iso => new Date(Date.parse(iso)+8*3600000).toISOString().slice(11,19);
  $("elapsed").textContent = split(d.elapsed);
  $("repeat").textContent = split(r.seconds);
  $("brief").textContent = d.brief;
  const q = d.quote;
  $("estimate").textContent = `按接单台预留 ${q.minutes} 分钟人工（每小时 ¥${q.assumptions.wage}）、平台费 ${q.inputs.fee}% 及设备等费用，保本价约 ¥${q.floor}，预计税前结余 ¥${q.net.map(n=>n.toFixed(2)).join("–")}。未单列在线生图和配乐费用，实际接单需补入。`;
  $("zip").textContent = `下载 ${d.zip.files.length+1} 份文件 · ${(d.zip.zipBytes/1e6).toFixed(1)} MB`;
  const inference = id => d.inference.find(x=>x.id===id);
  const raw = JSON.parse(inference("extract").raw);
  const repairs = inference("verify").repairs;
  const labels = {product:"商品",variants:"款数",images:"场景图",duration:"视频",orientation:"画幅",voice:"配音",budget:"预算",revisions:"修改",deadline:"交期"};
  for (const [key,name] of Object.entries(labels)) {
    const line = make("div");
    line.append(make("span",name),make("span",raw[key]),make(repairs[key]?"b":"span",repairs[key]||"通过"));
    $("compare").append(line);
  }
  for (const t of d.tasks) {
    const item = make("li");
    item.append(make("b",t.stage+" · "+t.tool),make("div",t.deliverable+"。"+t.check));
    $("tasks").append(item);
  }

  const viewer = $("viewer");
  viewer.addEventListener("click", e=>{ if(e.target===viewer) viewer.close(); });
  for (const shot of d.photos) {
    const path = "case399/photos/"+two(shot.id)+".jpg";
    const card = make("button"), photo = make("img"), text = make("span");
    photo.src = path;
    photo.width = photo.height = 1024;
    photo.alt = "晨蓝陶杯 · "+shot.title;
    photo.loading = "lazy";
    text.append(make("b",two(shot.id)+"　"+shot.title),make("small",duration(span(shot))));
    card.append(photo,text);
    card.onclick = () => {
      $("full").src = path;
      $("full").alt = photo.alt;
      $("download").href = path;
      $("download").textContent = offline ? "打开「"+shot.title+"」原图另存 ↗" : "下载「"+shot.title+"」原图 ↓";
      viewer.showModal();
    };
    $("shots").append(card);
  }
  const copy = d.copy.final, movie=$("film");
  $("draft").textContent = d.copy.original.title+" · "+d.copy.original.body;
  $("headline").textContent = copy.headline;
  $("story").textContent = copy.story+copy.cta;
  copy.shots.forEach((shot,i)=>{
    const btn=make("button"), pic=make("span","","still"), info=make("span");
    pic.style.backgroundPositionX=i*50+"%";
    const timing = duration(d.film.steps[i+1].seconds);
    info.append(make("b",`▶　${two(5*i)}–${two(5*i+5)} 秒`),make("small","渲染 "+timing),
                make("span",shot),make("em",copy.captions[i]));
    btn.append(pic,info);
    btn.onclick=()=>{
      movie.currentTime=i*5;
      movie.scrollIntoView({block:"center"});
      movie.play().catch(()=>movie.focus({preventScroll:true}));
    };
    $("scenes").append(btn);
  });
  const media=document.querySelectorAll("video,audio");
  media.forEach(item=>item.addEventListener("play",()=>media.forEach(a=>{if(a!==item)a.pause();})));

  // Absolute start times keep parallel branches aligned on a common time axis.
  const first = [];
  function stage(title,output,source,start,seconds,online=false){
    first.push({title,output,source,start,seconds,online});
  }
  d.intake.forEach((step,i) => stage(step.label,["服务、数量、预算与待确认项","整单 ¥399，含一轮微调","9 项任务和验收条件"][i],"intake",step.start,step.ms/1000));
  stage("ImageGen 生图","三路并行，共 6 张方图","images",d.photos[0].start,d.photoSeconds,true);
  stage("千问权重下载","切换来源后成功，约 639 MB","llm-setup",d.weights.start,d.weights.ms/1000,true);
  stage("Sound 配乐","15 秒原创器乐，计生成等待","score",d.music.start,span(d.music),true);
  stage("试音","Windows 系统音色，未采用","tts",d.sapi.start,d.sapi.elapsedS);
  stage("三维渲染","含编译、三镜头及底片编码","film",d.film.start,d.film.seconds);
  stage("语音模型下载","Kokoro 和中文音色，含校验","tts-setup",d.voiceSetup.start,d.voiceSetup.elapsedS,true);
  stage("图片处理","统一成 1024 × 1024 JPG","conversion",d.conversionStart,d.conversionSeconds);
  const init = d.inference.slice(0,3);
  stage("本地模型启动","引擎初始化及权重加载","llm",init[0].start,init.reduce((sum,t)=>sum+t.ms,0)/1000);
  for (const [id,label,out] of [
    ["extract","千问提取需求","9 个字段，102 个输出 token"],
    ["verify","核对原话","回填配音、修改、交期"],
    ["copy","千问起草文案","标题和正文，定稿另行编辑"]]) {
    const s=inference(id);
    stage(label,out,"llm",s.start,s.ms/1000);
  }
  stage("第一次神经配音","句首多出音节，退回","tts-take1",d.takeStart,d.take);
  stage("复核报价和派工","核对模型与规则，保留 9 项","dispatch",d.dispatchStart,d.dispatchSeconds);
  stage("配音返修","重标读音，定稿 15 秒","tts-neural",d.voice.start,d.voice.elapsedS);
  d.post.steps.forEach((s,i)=>stage(["写出文案","生成字幕","混音与合成","导出预览"][i],
    ["仅计写文件，含分镜与口播","3 条字幕，ASS 和 SRT","竖片 MP4，H.264 和 AAC","封面、分镜及六图总览"][i],"post",s.start,s.seconds));
  stage("技术验收","核对图文、音轨并完整解码","quality",d.qa.start,d.qa.seconds);
  stage("打包与回读","13 个文件，核验交付内容","package",d.zip.start,d.zip.seconds);
  const repeatLabels={
    isolate:["创建工作目录","复制流程，保留原交付件"],
    agent:["千问本地推理","加载、提取、校验、起草"],
    quote:["报价和派工","检查订单与原案相符"],
    approved_assets:["读取确认素材","核验 6 张图并载入配乐"],
    voice:["重新配音","合成 15 秒普通话干声"],
    "3d":["重新渲染","三镜头，与配音同时开始"],
    post:["合成与导出","成片、文案、字幕和预览"],
    qa_pack:["验收和打包","输出另一份 ZIP，回读校验"]
  };
  const second = r.steps.map(x=>{
    const [title,output]=repeatLabels[x.name];
    return {...x,title,output,source:"replay"};
  });
  const csv=[["批次","环节","执行位置","开始时间（北京时间）","耗时（秒）","产出或说明","原始日志"]];
  for (const [batch,rows,t0,total] of [["首次制作",first,d.first,d.elapsed],["复用素材",second,r.start,r.seconds]]) {
    const timestamp=start=>new Date(Date.parse(start)+8*3600000).toISOString().replace("T"," ").slice(0,23);
    csv.push([batch,"合计","",timestamp(t0),total,"按起止时间计算，包含并行步骤，请勿累加",""]);
    for(const x of rows) {
      csv.push([batch,x.title,x.online?"在线":"本机",timestamp(x.start),+x.seconds.toFixed(6),x.output,"trace/"+x.source+".json"]);
    }
  }
  const csvText=csv.map(line=>line.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(",")).join("\r\n");
  $("csv").href=URL.createObjectURL(new Blob(["\uFEFF",csvText],{type:"text/csv;charset=utf-8"}));
  function showTimes(replay) {
    $("first").setAttribute("aria-pressed",!replay);
    $("second").setAttribute("aria-pressed",replay);
    const a=replay?r.start:d.first, b=replay?r.end:d.last, total=replay?r.seconds:d.elapsed;
    const table=$("timeline-list");
    table.replaceChildren();
    const note=replay
      ? "复用已确认的六张图、文案定稿、音标、配乐、三维场景和模型权重。计时含各进程启动。配音和渲染同时进行，两份 ZIP 内的 12 个主要文件逐一比对，内容一致。"
      : "从首次成功拆单到 ZIP 回读，包含这段时间内的脚本编写、等待和返修。为赶在模型下载时试制，按初版工单并行出图和制作底片，随后再用千问复核。编辑、选图、试听未单独计时。";
    $("timing-note").textContent = `北京时间 ${clock(a)}–${clock(b)}，共 ${duration(total)}。${note} 条形位置对应开始时间，工序有重叠，耗时不能相加。`;
    const rows = replay ? second : first;
    for(const data of rows) {
      const line=make("a"), rail=make("span","","rail"), bar=make("span");
      line.href="case399/trace/"+data.source+".json";
      line.target="_blank";
      line.rel="noopener";
      if(data.online) line.className="online";
      line.title="查看原始计时记录";
      bar.style.left="min(calc(100% - 3px), "+(Date.parse(data.start)-Date.parse(a))/(total*10)+"%)";
      bar.style.width=data.seconds/total*100+"%";
      rail.append(bar);
      line.append(make("time",clock(data.start)),make("strong",data.title),
        make("span",data.output,"result"),rail,make("b",duration(data.seconds)));
      table.append(line);
    }
  }
  $("first").onclick=()=>showTimes(false);
  $("second").onclick=()=>showTimes(true);
  showTimes(false);
})();
