(() => {
  "use strict";
  const {run,geometry:g,still,plates,draft,review,post,kit,copy,invitation}=radioEvidence;
  const {initial,calculate,stages,money}=radioLedger;
  const base="studio-examples/radio-run/";
  const $=id=>document.getElementById(id);
  function make(tag,content,cls){
    const el=document.createElement(tag);
    if(content!==undefined)el.textContent=content;
    if(cls)el.className=cls;
    return el;
  }
  const secs=(s,places=2)=>s.toFixed(places)+" 秒";
  const tasks={
    model:["建模与导出","Blender Python · 32 线程","model/geometry.json"],
    still:["主图、灰模与回读","Cycles CPU · 32 线程","model/render.json"],
    plates:["商单四机位","Cycles CPU · 12 线程","social/plates/timings.json"],
    draft:["商单与招商拟稿",draft.model+" · "+draft.threads+" 线程","draft.json"],
    review:["三项文字审查","MOBIUS-1 Flash INT4 · CPU","review.json"],
    post:["商单排版","Playwright · Chrome "+post.chrome.split(".")[0],"social/proof.json"],
    kit:["导出招商资料","Playwright · PyMuPDF","kit/proof.json"],
    pack:["检查与压缩","Pillow · PyMuPDF · zipfile","run.json"]
  };
  const wall=run.wallSeconds;
  $("spent").textContent=secs(wall);
  $("active").textContent=secs(run.activeSeconds);
  $("delta").textContent=`总耗时 ${secs(wall,4)}，包含工序间的 ${secs(wall-run.activeSeconds,4)}。各项按原值汇总，显示时四舍五入。`;
  $("timestamp").textContent=`${run.started.slice(0,10)}　${run.started.slice(11,23)} 至 ${run.ended.slice(11,23)}（UTC${run.started.slice(23)}） · ${run.os} · 双路 Xeon E5-2699 v3 · ${run.logicalThreads} 个逻辑处理器`;
  $("fingerprint").textContent=`交付 ZIP　${(run.files["delivery.zip"].bytes/1048576).toFixed(2)} MiB　SHA-256　${run.files["delivery.zip"].sha256}`;
  const views=[
    ["正面","social/plates/cover.jpg"],["灰模","model/wire.jpg"],["背面","social/plates/back.jpg"],
    ["商单","social/01.jpg"],["提案","kit/page1.png"]
  ];
  views.forEach(([name,path],i)=>{
    const btn=make("button",name);
    btn.setAttribute("aria-pressed",String(i===0));
    btn.onclick=()=>{
      for(const other of $("angles").children)other.setAttribute("aria-pressed",String(other===btn));
      $("visual").href=$("featured").src=base+path;
      $("featured").alt="DUNE / 01 · "+name;
      $("featured").classList.toggle("portrait",i>2);
    };
    $("angles").append(btn);
  });
  function image(target,path,title){
    const link=make("a"),img=make("img");
    link.href=img.src=base+path;
    link.target="_blank";link.rel="noopener";
    img.alt=title;img.loading="lazy";
    link.append(img,make("span",title+" ↗"));
    $(target).append(link);
  }
  image("geometry","model/wire.jpg","灰模验收图 · 第二步输出");
  const clay=$("geometry").firstElementChild;
  $("load-3d").onclick=()=>{
    const button=$("load-3d"),viewer=$("geometry").querySelector("iframe");
    if(viewer){
      $("geometry").replaceChildren(clay);
      button.textContent="拖动查看本轮 3D 模型";
    }else{
      const frame=make("iframe");
      frame.title="本次导出的 DUNE / 01 模型";
      frame.src="blender-room.html?run=radio";
      $("geometry").replaceChildren(frame);
      button.textContent="返回灰模验收图";
    }
  };
  image("plates","model/hero.jpg","主图 · "+secs(still.seconds.hero));
  image("plates","model/wire.jpg","灰模 · "+secs(still.seconds.wire));
  for(const [key,label] of Object.entries({cover:"封面",dial:"旋钮",grille:"网罩",back:"背面"}))
    image("plates","social/plates/"+key+".jpg",label+" · "+secs(plates[key]));
  post.titles.forEach((title,i)=>image("posters",`social/0${i+1}.jpg`,`0${i+1}　${title}`));
  image("pitch","kit/page1.png","01　合作提案");
  image("pitch","kit/page2.png","02　数据口径");
  $("shape").textContent=`Blender ${g.version} 从空场景重建桌面收音机。外廓 ${g.dimensions.join(" × ")} 毫米，${g.meshes} 个网格、${g.triangles.toLocaleString("zh-CN")} 个三角面，网罩有 ${g.perforations} 个孔。由脚本计算几何，未调用生成模型。`;
  $("build-line").textContent=`进程内计时　几何 ${secs(g.seconds.modeling,3)} · 布光 ${secs(g.seconds.lighting,3)} · 存盘 ${secs(g.seconds.saveBlend,3)} · 导出 GLB ${secs(g.seconds.exportGlb,3)}。这些用时已包含在上面的工序内。`;
  $("render-line").textContent=`用 ${still.device} 出图，三盏灯，主图焦距 ${still.cameraMm} mm。重新导入 GLB 后比对尺寸、${still.glbMaterials} 种材质和网格数量。这里的图像全部来自三维渲染。单张用时包含在以下两段内。`;
  $("copy").textContent=copy.trim();
  $("invitation").textContent=invitation.trim();
  $("editing").textContent=`${draft.engine} 在 CPU 上加载 ${draft.model}。第一次从备选中选标题，写封面副标题和结尾问句。第二次写招商定位和索要资料的句子。两次调用都计在这里。正文按已有模板和尺寸记录拼合。`;
  for(const call of draft.calls){
    const box=make("div",undefined,"prompt");
    box.append(make("h4",call.task),make("p",call.prompt),
      make("p",Object.entries(call.result).map(([k,v])=>k+"　"+v).join("\n"),"reply"),
      make("small",`输入 ${call.inputTokens} · 输出 ${call.outputTokens} token　生成 ${secs(call.generateS,4)}，${call.tokensPerSecond} token/s。单次调用含准备 ${secs(call.seconds,4)}。`));
    $("prompts").append(box);
  }
  $("prompts").append(make("small",`共用模型初始化 ${secs(draft.initS,4)}，其余耗时包括校验权重、启动和清理。`));
  for(const [key,label] of Object.entries({claims:"声称实测性能",deal:"宣称已成交或发布",concept:"明确说明概念样稿"})){
    const p=review.signals[key];
    const line=make("div",undefined,"gauge"),bar=make("span");
    bar.style.setProperty("--p",p*100+"%");
    line.append(make("span",label),bar,make("b",(p*100).toFixed(2)+"%"));
    $("signals").append(line);
  }
  const note=review.manualFlags.length?"需复核 "+review.manualFlags.join("、"):"未触发预设警报";
  $("review-line").textContent=`MOBIUS-1 Flash INT4 在 CPU 上用 24 线程，模型已加载，推理 ${secs(review.seconds,4)}。百分比表示回答“是”的概率，阈值 50%，期望依次为否、否、是。本次${note}。只查文案，画面、产品事实和授权仍需人审。`;
  const nodes=[];
  for(const [i,r] of calculate(run).rows.entries()){
    const row=make("a",undefined,"ledger-line entry");
    row.href="#"+r.id;
    const name=make("b","0"+(i+1)+"　"+r.name+" ↘");
    const meter=make("span",undefined,"timebar");
    meter.style.setProperty("--p",r.seconds*100/run.activeSeconds+"%");
    name.append(meter);
    const cells=["试报价","估算成本","预计利润"].map(label=>{
      const cell=make("span");
      cell.dataset.label=label;
      return cell;
    });
    row.append(name,make("span",r.tool),make("strong",secs(r.seconds)),...cells);
    $("stage-rows").append(row);
    const section=$(r.id);
    const steps=section.querySelector(".steps");
    for(const step of r.steps){
      const [title,who,file]=tasks[step.id];
      const receipt=make("a",undefined,"step");
      receipt.href=base+file;
      receipt.append(make("b",title),make("small",who),make("strong",secs(step.seconds)));
      steps.append(receipt);
      const ev=make("a",undefined,"event");
      ev.href=base+file;
      ev.append(make("span",step.started.slice(11,23)),make("b",title),make("span",who),make("span",secs(step.seconds,4)),make("span","","step-power"));
      $("events").append(ev);
    }
    nodes.push({cells,stats:section.querySelector(".stats")});
  }

  let settings=initial();
  function field(name,obj,key,unit,max=100000,step=0.01){
    const label=make("label"),input=make("input");
    input.type="number";input.min="0";input.max=max;input.step=step;input.value=obj[key];
    input.setAttribute("aria-label",name+"（"+unit+"）");
    input.oninput=()=>{
      obj[key]=Math.max(0,Math.min(max,input.valueAsNumber||0));
      if(input.value!==""&&obj[key]!==input.valueAsNumber)input.value=obj[key];
      update();
    };
    input.onblur=()=>input.value=obj[key];
    if(obj===settings)label.append(make("span",name+"（"+unit+"）"));
    label.append(input);
    return label;
  }
  function inputs(){
    const headers=make("div",undefined,"input-row");
    for(const name of ["阶段","报价 / 元","人工 / 时","其他 / 元"])headers.append(make("small",name));
    $("inputs").replaceChildren(headers);
    stages.forEach(({id,name},i)=>{
      const line=make("div",undefined,"input-row");
      line.id="edit-"+id;
      line.append(make("b",name),field(name+"报价",settings.items[i],"price","元"),
        field(name+"工时",settings.items[i],"hours","小时",1000,0.5),
        field(name+"其他费用",settings.items[i],"other","元"));
      $("inputs").append(line);
    });
    $("rates").replaceChildren(field("人工时薪",settings,"rate","元",10000),
      field("渠道费率",settings,"fee","%",100),field("整机平均功耗",settings,"watts","W",10000,1),
      field("每度电价",settings,"power","元",100));
  }
  function update(){
    const {rows,total:t}=calculate(run,settings);
    const self=settings.self;
    $("paid").setAttribute("aria-pressed",String(!self));
    $("self").setAttribute("aria-pressed",String(self));
    $("mode-label").textContent=self?"工作室自用获客":"客户付费做提案";
    const kitPrice=$("edit-kit").querySelector("input");
    kitPrice.disabled=self;
    if(document.activeElement!==kitPrice)kitPrice.value=self?0:settings.items[3].price;
    $("mode-note").textContent=self?
      "工作室自己用提案找品牌。第四段收入和渠道费归零，制作成本仍然计入，未来可能接到的订单暂不计入。":
      "假设客户购买全部四段服务，第四段只收制作费。每段报价、人工和费用都是估算，可在下方调整。";
    $("count-hours").textContent=`预留人工 ${+t.hours.toFixed(2)} 小时`;
    for(const label of document.querySelectorAll("[data-total]"))
      label.textContent=money(t[label.dataset.total]);
    document.querySelectorAll(".step-power").forEach((el,i)=>{
      el.textContent=money(run.steps[i].seconds*settings.watts*settings.power/3600000,5)+" ↗";
    });
    $("breakdown").replaceChildren();
    rows.forEach((r,i)=>{
      const {cells,stats}=nodes[i];
      [r.revenue,r.cost,r.profit].forEach((v,k)=>cells[k].textContent=money(v));
      stats.textContent=`实测 ${secs(r.seconds)}　估算成本 ${money(r.cost)}　预计利润 ${money(r.profit)}`;
      $("breakdown").append(make("p",`${r.name}　人工 ${money(r.labor)} · 渠道 ${money(r.platform)} · 其他 ${money(r.other)} · 电费 ${money(r.electric,5)}`));
    });
    const costs=$("costs");
    costs.replaceChildren();
    for(const [label,n,d] of [["整套试报价",t.revenue],["预留人工",t.labor],["渠道费用",t.platform],["其他费用",t.other],["本机电费估算",t.electric,5],["第三方模型 API",0],["预计总成本",t.cost]]){
      const row=make("div",undefined,"between");
      row.append(make("span",label),make("b",money(n,d)));
      costs.append(row);
    }
    const margin=t.revenue?"预计利润率 "+(t.profit*100/t.revenue).toFixed(1)+"%":"暂无报价";
    const minimum=settings.fee<100?"按当前工时，打平需报价 "+money(Math.ceil((t.labor+t.other+t.electric)*100/(1-settings.fee/100))/100):"渠道费率已达 100%";
    $("break-even").textContent=margin+" · "+minimum;
    $("assumptions").textContent=`电量按四段实测运行时间 × 假设平均功耗估算，共 ${t.energy.toFixed(5)} 度，未用电表。其他费用是素材、存储等预算。预计利润扣除人工、渠道、其他和电费，未计税、折旧、开发和获客维护。实际回款 ¥0，真实利润尚无法核算。`;
  }
  $("paid").onclick=()=>{settings.self=false;update()};
  $("self").onclick=()=>{settings.self=true;update()};
  $("reset").onclick=()=>{settings=initial();inputs();update()};
  $("save-estimate").onclick=()=>{
    const {rows,total:t}=calculate(run,settings);
    const lines=["DUNE / 01　收音机制作试算　"+$("mode-label").textContent,
      $("timestamp").textContent,`总计时 ${secs(wall,4)}　工序合计 ${secs(t.seconds,4)}`,
      `时薪 ${settings.rate} 元，渠道费 ${settings.fee}%，功耗 ${settings.watts} W，电价 ${settings.power} 元/度`,
      $("assumptions").textContent,""];
    for(const r of rows){
      lines.push(`${r.name}　${secs(r.seconds,4)}　报价 ${money(r.revenue)}　成本 ${money(r.cost)}　预计利润 ${money(r.profit)}`,
        `预留 ${r.hours} 小时　人工 ${money(r.labor)}　渠道 ${money(r.platform)}　其他 ${money(r.other)}　电费 ${money(r.electric,5)}`,
        ...r.steps.map(step=>tasks[step.id].slice(0,2).join("　")+"　"+secs(step.seconds,4)),"");
    }
    lines.push(`试报价 ${money(t.revenue)}　预计总成本 ${money(t.cost)}　预计税前利润 ${money(t.profit)}`,$("fingerprint").textContent);
    const url=URL.createObjectURL(new Blob(["\ufeff"+lines.join("\r\n")],{type:"text/plain;charset=utf-8"}));
    const a=make("a");a.href=url;a.download="DUNE-01-项目试算.txt";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),5000);
  };
  inputs();
  update();
})();
