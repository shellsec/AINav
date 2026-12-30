(() => {
  const {el,link}=window.studioUI, $=id=>document.getElementById(id);
  const cases={
    product:{
      title:"商品上新",label:"商品上新",price:399,minutes:35,other:35.005,
      lead:"在猪八戒搜「电商主图 竖屏短视频」，或在本地生活平台找刚发新品、手里只有白底图的店主。先展示一张原图与成片的对照，再问上架时间。",
      market:[["雇主需求 · 收纳品上新 ¥500","https://m.zbj.com/xq/FzVy3uF3VmruA4RM.html"],["卖家挂牌 · ¥399/套","https://www.zbj.com/fw/2416270.html"]],
      note:"收纳品需求还含详情页。另一套挂牌为 3 张主图、2 张场景图和 15 秒视频，本单按 6 张图加配音试算。不能据此承诺成交。",
      message:"您好，能发一张可用于制作的正面实拍、准确品名和上架平台吗？我先出一张带水印的场景图确认颜色。单款 6 张方图、文案和 15 秒普通话竖片共 399 元，含一轮微调，资料和样稿确认后 3 个工作日交付。",
      accept:"在平台确认范围与托管金额。先审一图，再出全套。核对颜色、边缘、商标、口播和字幕，留存确认后交无水印 ZIP，按约定归档和删除原图。",
      again:"若要展示背面或开箱动作，先补拍。换季上新可按款复购，活动拉新再单列互动游戏。"},
    drama:{
      title:"雾桥，停三十秒",label:"微短剧",price:599,minutes:240,other:45,
      kind:"竖屏悬疑 · 原创动画短剧",intro:"雨夜的末班车，在一座已废弃三年的车站停下。站台上只有一把红伞，司机却坚持开门。",
      client:"“想先做一集 30 秒悬疑样片，两个声音，结尾有反转，让观众想看下一集。”",
      scope:"720 × 1280 竖片、8 段双音色对白、雨声和列车声、内嵌字幕、SRT、分镜、台本及制作代码。可直接播放，程序绘制画面，Kokoro 本机配音。",
      offer:"试报 ¥599，按原创剧本、定制场景和一轮集中修改预留 4 小时人工。延长剧情、版权买断、真人音色与系列角色设定另议。",
      path:"drama.mp4",download:"drama.zip",files:[["看八格分镜","storyboard.jpg"],["读台本","script.txt"],["下载字幕","dialogue.srt"],["实测记录","timings.json"]],
      stages:["确认原创或改编授权，锁定一句悬念和结尾反转。","按秒拆成 8 段，先确认站台、列车、红伞的视觉设定。","本机合成两个角色的对白，加入程序生成的雨声与车门声，再逐帧绘制。","核对角色、字幕、声音和首尾节奏。用手机看完一遍，确认后交付。"],
      delivery:"本机正式程序累计耗时 97.70 秒，其中对白和声效 46.71 秒、场景准备 1.12 秒、画面编码 46.97 秒、解码验收 2.90 秒。编剧、绘制程序、修改与等待另计。",
      lead:"猪八戒搜索「AI 短剧 样片」「漫剧 分镜」。优先找已有剧本、想试一集的制作方。询问人物数量、场景复用率和素材授权，拒绝无限改稿。",
      market:[["雇主需求 · 长篇 AI 短剧","https://m.zbj.com/xq/V8WEQNrVDnJUdhY5.html"],["卖家挂牌 · ¥200–500/分钟","https://www.zbj.com/fw/2422902.html"]],
      note:"雇主正文为 60–80 分钟一部、¥2,500、三天完成、自担算力。和定制短样片差距很大。先问能否付费试 1 镜，再决定是否承接整季。",
      message:"您好，可以提供已获授权的故事大纲和两张风格参考吗？我建议先做 30 秒竖屏试播集，含两种合成音色、字幕和一次微调，试报价 599 元。先确认分镜再渲染，整季按确认的人物和场景另估。",
      accept:"分镜通过后再制作主体。用带水印的预览逐镜确认角色与读音，按平台约定收款并交付成片、台本和约定的源文件。",
      again:"复购前明确角色延续、改编范围和剧本归属。按前三集实际返工工时核算整季，避免按样片秒数直接乘。"},
    game:{
      title:"橘子当班",label:"H5 游戏",price:1299,minutes:600,other:80,
      kind:"品牌互动 · 30 秒接果挑战",intro:"巷口果铺想在店庆期间吸引顾客停留。左右拖动篮子接橘子，躲开青果，连续接中四个有加分。",
      client:"“扫码就能玩，不用登录，半分钟一局。把我们的橘子做成主角，到分数线就显示过关。”",
      scope:"可直接打开的原创 H5 游戏。支持手机拖动、鼠标和方向键，含计分、暂停、重开与本机最高分。无真实优惠券、排行服务器或奖品发放。",
      offer:"试报 ¥1,299，按 10 小时人工、一个关卡、一次品牌配色和一轮微调。真实奖品需要服务端签发、核销和防重复领取，另算开发与活动保障。",
      path:"index.html",download:"game.zip",files:[["玩法与交付说明","README.md"],["游戏逻辑","orchard.js"]],
      stages:["先定目标是停留、到店还是领券，把是否登录和奖品机制写进范围。","画出四种状态，锁定时间、碰撞判定、连击和得分规则。","用 Canvas 绘制果园与果篮，用 JavaScript 管理输入、落体运动、倒计时与重开。","验收移动端触控、切后台暂停、结束与重开。交静态包，正式域名和监测另配。"],
      delivery:"店庆追加高手档后，初次来 12 分、高手 25 分，最高分独立保存。两个 Orca 工作区分头改逻辑与页面，合并后在两种宽度各跑两局。30 秒指每局时长，人工按项目假设填写。",
      lead:"搜索「H5 品牌互动」「门店活动 小游戏」或找商场活动策划公司。先问活动日期、预期人数、二维码入口和奖品链路，发链接让客户现场玩一局。",
      market:[["海外历史需求 · 品牌 H5","https://www.freelancer.com/projects/javascript/game-developer-for-brand-marketing"],["卖家挂牌 · 基础版 ¥2,000","https://www.zbj.com/fw/2418051.html"]],
      note:"品牌游戏历史项目预算 ₹1,500–12,500，已关闭，币种为印度卢比。国内挂牌的模板和功能另有分档，均非本样作的成交价。",
      message:"您好，我有一款手机浏览器直接玩的接果小游戏。您希望用户玩完后留在页面，还是领券到店？无登录、单关卡、品牌换色和一次修改试报 1,299 元。如需真实领券，我先核对现有会员和核销接口。",
      accept:"先验收可玩的原型，再做品牌美术。约定预览、双端验收和付尾款的节点。交静态包、配置说明和已测机型，真实奖品必须由服务端核销。",
      again:"后续按节日更新角色和奖品规则。部署、活动监控和现场保障作为可选服务单独核价。"},
    blender:{
      title:"DUNE / 01",label:"Blender 建模",price:899,minutes:360,other:65,
      kind:"Blender · 桌面收音机外观建模",intro:"橘色外壳、象牙白面板、调谐旋钮。切到结构图看孔位，或拖动真实的 GLB 模型检查背面与底脚。",
      client:"“要一款宽 180、深 90、高 100 毫米的桌面收音机。要能放到官网上转着看，也要源文件，以后能换配色。”",
      scope:"一款原创外观，交可编辑的 .blend、网页用 GLB、产品渲染与结构图、复现脚本。仅供展示，不含内部电路、开模公差、加工图或打印保证。",
      offer:"试报 ¥899。按 6 小时人工、一版外观、一次集中微调和 ¥65 其他成本估算。源文件与网页模型计入范围。演示附 6 秒转台，客户定制动画和页面集成另议。",
      download:"blender.zip",files:[["6 秒转台","turntable.mp4"],["产品图","hero.jpg"],["结构图","wire.jpg"],["源场景","scene.blend"],["网页模型","model.glb"],["构建脚本","build.py"],["实测记录","metrics.json"],["复现步骤","README.md"]],
      stages:["收齐正侧背参考、三向尺寸、颜色和授权。只有单张照片时，背面和接口需补图或书面确认。","Blender 里先确定单位和外轮廓，拆分壳体、旋钮与网罩。发灰模核对比例和孔位后锁定结构。","确定材质和灯光，输出展示图。将产品单独导出为 GLB，避开相机、灯具和摄影棚。","重新打开源文件，检查缩放、缺件和外部依赖。浏览器复测三维模型的尺寸、方向和旋转，再交接源文件。"],
      delivery:"Blender 4.5.18 LTS · Cycles CPU 实跑。脚本重建、两张静帧与验证合计 29.139 秒，含建模 0.620 秒。6 秒环绕视频逐帧渲染和编码用时 298.889 秒。两项并行，不能直接相加。开发、设计和人审另计。GLB 共 90 个网格、100,532 个三角面，实测 180 × 90 × 100 mm。此脚本只生成本例。",
      lead:"在猪八戒搜「产品外观建模」「小家电渲染」「GLB 网页展示」，也可联系上新前没有整机样品的品牌设计团队。先看产品复杂度、参考图与使用场景。",
      market:[["挂牌 · 简单外观 ¥199","https://www.zbj.com/fw/2396217.html"],["挂牌 · 多档渲染 ¥99–399","https://www.zbj.com/fw/2392335.html"]],
      note:"两条均为服务商挂牌。简单静帧常不含可编辑场景与网页模型。¥899 是本站对本例五项工作的试报价，并非平台均价。",
      message:"您好，请先发正侧背参考图、宽深高、材质和官网模型格式。单款展示外观、渲染与结构图、可编辑 Blender 源文件及 GLB 试报 899 元，含一次集中微调。先看灰模定比例，再定材质。是否涉及开模、动画或额外配色？",
      accept:"先确认范围及托管，再验灰模和带水印的小图。成品复核网孔、旋钮、边缘和尺寸。按约收尾款，交场景、GLB、图片和使用说明。",
      again:"复购可沿用同款模型做节日配色、细节放大图和官网展台。结构改动另开版本，核准后再渲染。"},
    shop:{
      title:"巷口果铺",label:"自提小程序",price:1999,minutes:960,other:100,
      kind:"微信小程序 · 单店自提原型",intro:"选一袋蜜橘和一盒梨，打开购物袋，取一张提货单。试试刷新恢复、确认取货，再下一单。",
      client:"“水果店想让顾客先选好商品，到店凭号取货。能先做一版给店员试试吗？”",
      scope:"微信小程序项目源码和等价网页预览。支持加减购、合计、取号、核销演示和本机存储。使用模拟数据，无实际扣款、门店通知或库存锁定。",
      offer:"试报 ¥1,999，按单店原型、16 小时人工和一轮微调。微信支付、门店后端、多设备同步、退款和上架另行评估。",
      path:"index.html",download:"shop.zip",files:[["导入和测试说明","README.md"],["共享业务逻辑","miniprogram/store.js"]],
      stages:["跟店员走一遍真实取货流程，确认规格、营业时间与核销权限。","先做三种商品和一个自提点，金额按分计算，检查加减、清空和商品上限。","网页与微信项目共用业务逻辑，保存最后一张取货单，防止同一设备重复取号。","检查取号、刷新、取消和二次下单。正式上线另做跨端同步、身份校验、库存与退款测试。"],
      delivery:"从开始制作到原生页面逻辑测试约 9 分 44 秒，含并行工作。Chrome 已在三种尺寸跑完流程，原生逻辑用模拟微信接口测试，尚未用微信开发者工具或真机编译。",
      lead:"在猪八戒搜「到店自提 小程序」「点单 原型」。找仍在群里接龙的社区门店，先让店员试取两张单。问清是否已有小程序主体、库存系统和支付商户号。",
      market:[["雇主预算 · 自提界面 ¥1,000","https://m.zbj.com/xq/LlKyv1TwhlCgLXcz.html"],["完整自提与配送 · 待报价","https://m.zbj.com/xq/nh6CnwKC7IUvgE3W.html"]],
      note:"前一个项目已有原型，仅做 UI 美化切图。后一个涉及配送、支付和外部平台同步，工作量完全不同。不要拿设计费承诺交付完整商城。",
      message:"您好，我先做一版能选品、算价、取号并演示核销的单店原型，试报价 1,999 元，含网页演示、微信项目源码与一轮修改。店员试用通过后，再根据库存、支付和多端同步需求拆正式上线报价。",
      accept:"把原型验收和上线验收分开。先核对价格、取号和核销的操作录像，再按合同交源码。正式接单前需店员端、服务端鉴权、库存和账务核对。",
      again:"复购从接入门店后端开始。逐项估支付、退款、库存与消息提醒，写明运维周期和故障响应。"}
  };
  Object.assign(cases,workshopCases);
  const keys=Object.keys(cases);
  let active="";
  function downloadText(id,name,text){
    const a=$(id);
    if(a.href.startsWith("blob:"))URL.revokeObjectURL(a.href);
    a.removeAttribute("href");a.hidden=!text;
    if(!text)return;
    a.href=URL.createObjectURL(new Blob([text],{type:"text/markdown;charset=utf-8"}));
    a.download=name+".md";
  }
  const fields=[];
  for(const [id,c] of Object.entries(cases)){
    const row=el("div");
    const label=el("label"),check=el("input"); check.type="checkbox";label.append(check,c.label);
    row.append(label);
    const item={id,check,c};
    for(const [key,text] of [["price","报价 ¥"],["minutes","人工 分钟"],["other","其他成本 ¥"]]) {
      const wrap=el("label",text),input=el("input");
      Object.assign(input,{type:"number",min:0,max:1e7,step:key==="price"?"0.01":"any",required:true,value:c[key]});
      wrap.append(input);row.append(wrap);item[key]=input;
    }
    fields.push(item);$("basket").append(row);
  }
  const reply=f=>f.c.message.replace(/[\d,]+(?:\.\d+)? 元/,f.price.value+" 元");
  function compute(){
    const current=fields.find(f=>f.id===active);
    $("copy-reply").disabled=!current.price.checkValidity();
    $("copy-reply").textContent="复制回复";
    $("message").textContent=$("copy-reply").disabled?"请先核对本项目试报价。":reply(current);
    downloadText("brief-file");downloadText("quote-file");
    let price=0,cost=0,mins=0,count=0;
    for(const f of fields){
      if(!f.check.checked)continue;
      count++;
      for(const k of ["price","minutes","other"])if(!f[k].checkValidity()){
        $("bundle-profit").textContent="请核对选中项目的报价、工时和其他成本。";return;
      }
      price+=f.price.valueAsNumber;mins+=f.minutes.valueAsNumber;cost+=f.other.valueAsNumber;
    }
    if(!count||["overtime","rate","fee"].some(id=>!$(id).checkValidity()||!$(id).value)){
      $("bundle-profit").textContent="请至少选择一项服务，核对额外工时、时薪和渠道费。";return;
    }
    const hours=mins/60+$("overtime").valueAsNumber;
    const rate=$("rate").valueAsNumber,fee=$("fee").valueAsNumber;
    const total=cost+price*fee/100+hours*rate;
    const extra=price<=total?"当前报价没有结余，建议调整范围或单价。":rate?"再投入 "+((price-total)/rate).toFixed(1)+" 小时即用完结余。":"人工按零成本计。";
    $("bundle-profit").textContent=`${count} 项服务　报价 ¥${price.toFixed(2)}　人工 ${hours.toFixed(2)} 小时　总成本 ¥${total.toFixed(2)}　预计税前结余 ¥${(price-total).toFixed(2)}　${extra}`;
    const lines=fields.filter(x=>x.check.checked).flatMap(f=>[
      "## "+f.c.label+"　¥"+f.price.value,"",f.c.lead,...f.c.market.map(([title,url])=>"- ["+title+"]("+url+")"),...(workshopRoles[f.id]||[]),
      "",reply(f),"",f.c.accept,f.c.again,""]);
    const file=["# 工作室内部洽谈清单","",...lines,"## 试算",$("bundle-profit").textContent,
      "时薪 "+rate+" 元，渠道费 "+fee+"%。参考项目不代表当前在招。","","## 确认项","- [ ] 授权与使用渠道","- [ ] 范围、报价、首款与托管","- [ ] 样稿、修改轮次和交期","- [ ] 终审、尾款、交付回执和资料删除日期"].join("\n");
    downloadText("brief-file","工作室内部洽谈清单",file);
    const scope={
      product:"单款商品。交 6 张 1024 方图、一份文案、15 秒 1080 × 1920 竖片、普通话配音及字幕。客户提供清晰实拍及准确参数。以原图视角为准，不含补拍。",
      drama:"一集 30 秒原创竖屏动画样片，720 × 1280。含两种合成音色、内嵌字幕、SRT、台本与分镜。先确认剧本和画面风格，改编及买断另议。",
      game:"手机浏览器单场景接果游戏，含品牌配色、触控、计分、暂停和重玩。交静态源码包。无登录、线上排行榜或奖品核销，域名和托管另议。",
      blender:"单款产品展示外观建模。交一套可编辑 Blender 场景、GLB 模型、渲染图、结构图和构建脚本。先验灰模再定材质，不含制造图、内部结构、量产或网站开发。",
      shop:"单店微信自提小程序原型及网页演示。验收加购、计价、取号与本机模拟核销，交源码。未含正式支付、后台、跨设备同步或发布。"
    };
    const quote=fields.flatMap(f=>f.check.checked?["## "+f.c.label+"　¥"+f.price.valueAsNumber.toFixed(2),"",f.c.quote||scope[f.id],""]:[]);
    downloadText("quote-file","项目报价草案",["# 项目报价草案","",...quote,"**合计 ¥"+price.toFixed(2)+"**","",
      "未单独注明时每项含一版和一次集中微调。确认样稿后按上述范围制作。新增规格、重新定方向及持续维护另行报价。","",
      "双方待确认事项","- 素材授权、使用渠道与生成内容标识","- 排期、验收及修改截止日","- 税费、平台托管、尾款和最终文件交接方式","- 交付后的源文件保留期限"].join("\n"));
  }
  function preset(items=[active]){
    fields.forEach(f=>f.check.checked=items.includes(f.id));
    compute();
  }
  $("set-bundle").onclick=()=>preset(["product","game","shop"]);
  $("set-brand").onclick=()=>preset(["blender","media-radio"]);
  $("set-shop").onclick=()=>preset(["shop","course"]);
  $("set-support").onclick=()=>preset(["ops-knowledge","qa"]);
  $("one-case").onclick=()=>preset();
  $("basket").oninput=compute;for(const id of ["overtime","rate","fee"])$(id).oninput=compute;
  $("copy-reply").onclick=async()=>{
    try{await navigator.clipboard.writeText($("message").textContent);$("copy-reply").textContent="已复制，请按真实情况修改";}
    catch {
      const range=document.createRange();range.selectNodeContents($("message"));
      const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
      $("copy-reply").textContent="已选中，按 Ctrl + C 复制";
    }
  };
  function select(){
    const hash=location.hash.slice(1);
    const id=keys.includes(hash)?hash:(active||"product");
    if(id===active)return;
    active=id;
    const c=cases[id],isProduct=id==="product",extra=Object.hasOwn(workshopCases,id);
    $("connection").hidden=!isProduct;
    $("case-mode").hidden=isProduct;
    $("product-panel").hidden=!isProduct;$("example-panel").hidden=isProduct;
    document.querySelectorAll("[data-tab]").forEach(a=>a.dataset.tab===id?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
    $("playground").replaceChildren();
    $("playground").classList.toggle("model-stage",id==="blender"||extra);
    $("playground").classList.toggle("service-stage",extra);
    $("movie").pause();$("voice").pause();
    if(!isProduct){
      for(const key of ["kind","intro","scope","offer","client","delivery"])$(key).textContent=c[key];
      $("case-title").textContent=c.title;
      $("division").replaceChildren(...workshopRoles[id].map((text,i)=>{
        const item=el("div");
        item.append(el("strong",["样例实际做了什么","可以交给 AI 的部分","人工签字前核对"][i]),el("p",text));
        return item;
      }));
      const base="studio-examples/"+(c.dir||id)+"/";
      const widget=el(id==="drama"?"video":"iframe");
      widget.title=c.title;
      if(id==="drama"){widget.poster=base+"poster.jpg";widget.controls=true;widget.playsInline=true;widget.preload="metadata";}
      widget.src=id==="blender"?"blender-room.html":base+c.path;
      $("playground").append(widget);
      $("case-download").href=base+c.download;
      $("case-download").textContent=c.bundle?c.bundle:id==="drama"?"成片和剧本 ZIP ↓":id==="blender"?"模型与源文件 ZIP ↓":"下载源码 ZIP ↓";
      $("fullscreen").href=widget.src;
      $("sample-price").textContent="查找同类需求与报价依据 ↓";$("sample-price").href="#business";$("sample-price").removeAttribute("target");
      $("job-guide").replaceChildren(...c.stages.map(s=>el("li",s)));
      $("extra").replaceChildren();
      for(const [name,path] of c.files)link($("extra"),name,base+path,/\.(blend|glb|py|csv|zip)$/.test(path));
      if(extra){
        link($("extra"),c.nextLabel,"#"+c.next,false);
        link($("extra"),"制作与整改","studio-projects.html?panel=make#"+id,false);
      }else link($("extra"),"分配 Agent 任务","harness-lab.html#"+id,false);
      if(id==="blender"){
        link($("extra"),"建模要买 128GB Mac 吗？","blender-hardware.html",false);
        link($("extra"),"下载尺寸检查器","workflows/harness/check-model.py");
        link($("extra"),"判单记录","workflows/harness/blender-decision.json",false);
      }
      if(id==="game")link($("extra"),"两路并行改版实录","harness-lab.html#orca-run",false);
    }
    $("sales-title").textContent=c.label+"怎么接第一单";
    $("team-link").href=extra?"traffic.html?project="+id+"#week":"agent-teams.html#"+id;
    $("team-link").textContent=extra?"获客计划 ↗":"按项目组队 ↗";
    $("to-roadmap").href="studio-roadmap.html?project="+id;
    $("track-order").href="studio-projects.html?panel=track#"+id;
    $("split").hidden=extra;
    if(!extra)$("split").href="harness-lab.html#"+id;else $("split").removeAttribute("href");
    $("split").textContent=studioTransfer.local&&isProduct?"带原话分配 Agent 任务 ↗":"分配 Agent 任务 ↗";
    studioTransfer.bind($("split"),"harness",()=>isProduct?{brief:$("brief").value,route:id}:null);
    for(const key of ["lead","message","accept","again"])$(key).textContent=c[key];
    $("market").replaceChildren();
    for(const [label,url] of c.market) {
      const a=link($("market"),label,url,false);a.target="_blank";a.rel="noopener";
    }
    $("market-note").textContent=c.note+" 公开样本可能已经结束，预算和挂牌均非成交价。";
    $("copy-reply").textContent="复制回复";
    preset();
    if(keys.includes(hash))window.scrollTo(0,0);
  }
  window.addEventListener("hashchange",select);
  select();
})();
