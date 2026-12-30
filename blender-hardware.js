(() => {
  "use strict";
  const {systems,scores,pairs,delta,payback} = BlenderHardware;
  const $ = id => document.getElementById(id);
  function add(parent,tag,txt) {
    const el = document.createElement(tag);
    if(txt!==undefined) el.textContent = txt;
    parent.append(el);
    return el;
  }
  const fmt=n=>n.toLocaleString("zh-CN",{maximumFractionDigits:2});
  const yuan=n=>"¥"+fmt(n);
  function choose(selector,run) {
    const buttons = [...document.querySelectorAll(selector+" button")];
    function select(i){
      buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
      run(i);
    }
    buttons.forEach((b,i)=>b.onclick=()=>select(i));
    select(0);
  }
  const demo="studio-examples/blender/upgrade-test/sample/";
  const shots=[
    [demo+"product.jpg","1440 × 1080　·　19.245 秒　·　峰值 1.47 GiB","收音机产品图"],
    [demo+"preview.jpg","720 × 540　·　2.395 秒　·　峰值 588 MiB","收音机预览图"],
    ["studio-examples/blender/wire.jpg","结构图　·　90 个网格　·　100,532 个三角面","同一款收音机结构图"]
  ];
  choose("#switch",i=>{
    const [src,text,alt]=shots[i];
    $("full").href=src;
    $("shot").src=src;
    $("shot").alt=alt;
    $("caption").textContent=text;
  });
  const notes=[
    ["先用现有机器接一单","外观模型、几张主图和网页 GLB 都能先做。这个样例的建模脚本、材质和灯光已经准备好，给新产品设计造型、核尺寸和改稿要另外计时。",
      "先交灰模确认造型，改好材质后再出正式图。只在赶工时超时，可以先问一次外包或租算力的成本。"],
    ["把视口卡顿和出图慢分开测","编辑网格、修改器求值常受 CPU 影响。材质预览、复杂着色也可能受 GPU 或显存限制。加内存未必改变这些操作。",
      "同一镜头切到实体模式并关掉细分预览，再逐项打开。只在材质模式卡就测显卡和贴图，改单个顶点也卡就对比 CPU 和修改器耗时。"],
    ["测最慢的几帧，再决定是否加独显","一条 10 秒、每秒 25 帧的动画需要 250 帧。假设平均每帧 30 秒，纯渲染约 125 分钟。这里用的是算例，未套用收音机静帧。",
      "抽开头、中间、结尾和复杂镜头实测。显存够用时先比较 RTX 和 Metal 的每帧耗时、降噪与交付质量，偶发大单可比价租机。"],
    ["64GB 反复遇到容量瓶颈，再试 128GB","多套 8K 贴图、重度雕刻、粒子、流体缓存或整楼场景都有可能吃满内存。先排除插件故障、显存不足和磁盘空间不足。",
      "拿最重的工程连同其他常用软件，在 64GB 与 128GB 同芯片机型上对比。只有当压力、交换和卡顿一起出现，换大容量明显改善，才把差价列进预算。"],
    ["先核对工具支持，再试同开和错峰","Mac 的统一内存可供支持 Metal 的模型和 Blender 共享。若关键节点只支持 CUDA 或 OptiX，先保留 NVIDIA 路线，不能用 Mac 的容量替代兼容性。",
      "拿真实工程同时跑一轮推理和渲染，再依次运行。核对插件、用时与失败率。可让旧机负责派工和文件检查，独显机按队列出图，不必额外买一台 Agent 主机。"]
  ];
  choose("#diagnosis .choices",i=> {
    ["tip","why","try"].forEach((id,j)=>$(id).textContent=notes[i][j]);
  });
  const explain=[
    "同为 40 核 GPU 的 M5 Max，64GB 与 128GB 共用跑分。相比桌面 RTX 5070 Ti，中位分约高 5%。",
    "看清 GPU 核数和硬盘。选 128GB / 2TB 的同款 M5 Max，16 英寸笔电比 Studio 贵 ¥10,500，笔电已含屏幕、电池和键盘。",
    "全部配置含高容量 M5 Ultra，柱长统一按本表最高分计。点击价格下的来源核对当前报价。"
  ];
  const common=new Set(["old","ti","big","fast","mini","s64","s128","b128"]);
  const maxScore=Math.max(...Object.values(scores).map(s=>s[1]));
  choose("#view",i=>{
    $("context").textContent=explain[i];
    $("rows").replaceChildren();
    for(const s of systems) {
      if(i===0&&!common.has(s.id)||i===1&&(s.card||s.id==="old"))continue;
      const [device,score,count]=scores[s.chip];
      const tr=add($("rows"),"tr");
      if(["s64","s128"].includes(s.id))tr.className="same";
      const name=add(tr,"th",s.name);
      name.scope="row";
      add(name,"small",s.id==="old"?"CPU 公开参考 · 样本少":s.card?"桌面 GPU":"GPU "+device.match(/(\d+) cores/)[1]+" 核");
      const mem=add(tr,"td",s.ram);
      add(mem,"small",s.detail);
      const price=add(tr,"td");
      add(price,"b",s.card?"约 "+yuan(s.lo)+"–"+fmt(s.hi):s.id==="old"?"新增 ¥0":yuan(s.lo));
      const link=add(price,"a",s.label+" ↗");
      link.href=s.link;
      link.setAttribute("aria-label",s.name+" "+s.ram+" "+s.detail+" "+s.label);
      const cell=add(tr,"td");
      add(cell,"b",fmt(score));
      add(cell,"span"," / "+count+" 次");
      const bar=add(cell,"div");
      bar.className="bar";
      add(bar,"div").style.width=(100*score/maxScore)+"%";
    }
  });
  for(const s of systems.filter(s=>s.card)) {
    add($("parts"),"li",s.name+"　单卡 "+yuan(s.card)+" + 平台 "+yuan(s.base[0])+"–"+fmt(s.base[1]));
  }
  function update(){
    const v=payback(...["amount","orders","months","saving"].map(k=>$(k).value));
    if(!v) {
      $("goal").textContent="检查输入";
      $("needed").textContent="—";
      $("month").textContent="单量填 1 到 100,000，月份填 1 到 120，都用整数。";
      $("result").textContent="金额需为非负数，最多两位小数。差价不超过一千万元，单笔收益不超过一百万元。";
      return;
    }
    $("goal").textContent="每单至少要多留";
    $("needed").textContent=yuan(v.required);
    $("month").textContent="每月合计至少 "+yuan(v.monthly)+"，目标 "+$("months").value+" 个月。";
    $("result").textContent=v.months===null?"目前填入的新增收益为零，现有订单无法收回差价。":v.months===0?"无额外购机投入。":
      "按填写的收益，约 "+fmt(v.months)+" 个月收回。到目标月，"+(v.net<0?"还差 "+yuan(-v.net):"扣除差价后剩 "+yuan(v.net))+"。";
  }
  pairs.forEach((p,i)=>$("pair").add(new Option(p[2],String(i))));
  $("pair").onchange=()=>{
    const [lo,hi]=delta($("pair").selectedIndex);
    $("amount").value=hi;
    $("range").textContent=lo===hi?"官网配置差价 "+yuan(lo)+"。":"预计差价 "+yuan(lo)+"–"+fmt(hi)+"，先按高值计算。";
    update();
  };
  for(const input of document.querySelectorAll("#cost input"))input.oninput=update;
  $("pair").onchange();
})();
