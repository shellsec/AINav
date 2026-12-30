// Local intake and costing. All quote arithmetic reuses the chosen OPC rig.
const studioOrders = (() => {
  const planner=typeof module!=="undefined"?require("./local-plans.js"):studioPlanner;
  const catalog=typeof module!=="undefined"?require("./studio-market.js"):studioMarket;
  const offers={
    solo:{label:"商品上新",price:399,work:90,redo:25,other:15,days:3,cover:"local-studio-cup.png",
      brief:"咖啡店上新一款陶杯。做 6 张场景图、一份文案和 15 秒竖屏短片，带配音。预算 399 元，3 天交付，修改 1 次。可提供实拍和参数。",
      trial:"先审一张带水印的样图和一个 5 秒镜头，确认商品颜色、轮廓与细节。",
      accept:"按实拍逐张核对外观、标识与比例。核对字幕、音画同步和片尾留白。"},
    photo:{label:"电商图册",price:239,work:55,redo:15,other:5,days:2,cover:"art/image.jpg",
      brief:"香水店有白底实拍和参数，要 6 张商品场景图及上新文案，1:1，2 天内交付，改 1 次，预算 260 元。",
      trial:"先交一张低清样图，锁定材质反光、背景和留白位置。",
      accept:"主体来自实拍，逐张比对商品轮廓、标签、材质及光影。禁用虚构功效。"},
    film:{label:"竖屏短片",price:499,work:135,redo:30,other:25,days:4,cover:"art/frame.jpg",
      brief:"文旅项目需要一条 30 秒竖屏宣传片，含配音，已有脚本，预算 500 元，4 天交付，可改 1 次。",
      trial:"先确认分镜顺序和首个 5 秒样片，留足尾帧用于剪辑。",
      accept:"核对转场、声音、字幕和封面安全区。若镜头不足，用获批素材补足或增补报价。"},
    interview:{label:"访谈再创作",price:899,work:220,redo:55,other:30,days:5,cover:"art/voice.jpg",
      brief:"把 30 分钟访谈录音做成字幕、图文稿、6 张插图、3 分钟配音和 15 秒竖屏预告，预算 900 元，5 天交付，改 1 次。",
      trial:"先交带原始时间码的金句和一段样剪，请受访人核对语境。",
      accept:"按原音逐条核对引语、数字和人名，配音解说与原话分轨，预告不得改变原意。"},
    subtitles:{label:"会议字幕",price:129,work:20,redo:12,other:0,days:2,cover:"art/voice.jpg",
      brief:"30 分钟培训会议录音，提供术语表，需要逐字稿和 SRT 字幕，预算 150 元，2 天内交付，修改 1 次。",
      trial:"截两分钟双人对话试排，确认说话人、时间码与专名。",
      accept:"逐句对齐音轨，标明听不清处，专名数字复听。交付后按约定清除原音。"},
    voice:{label:"导览配音",price:159,work:28,redo:10,other:10,days:2,cover:"art/voice.jpg",
      brief:"陶艺展有讲解定稿，制作 3 分钟配音，分展品输出，预算 180 元，2 天交付，改 1 次。",
      trial:"先交 20 秒快慢两版，书面确定音色授权和专名读法。",
      accept:"逐段检查读音、漏读、削波和段间响度。按展品编号命名，手机试听。"},
    copy:{label:"商品文案",price:69,work:15,redo:8,other:0,days:1,cover:"art/image.jpg",
      brief:"一款陶杯需要商品文案和 3 个标题。参数表已备好，预算 80 元，1 天内交付，改 1 次。",
      trial:"先给三条标题方向，确认核心卖点和品牌禁词。",
      accept:"逐项对照参数表，所有功效和数据可追溯，删除无法证实的承诺。"}
  };
  const template=id=>offers[id==="pool"?"solo":id];
  const market=id=>catalog[id==="pool"?"solo":id];
  function pack(s) {
    return encodeURIComponent(JSON.stringify({settings:s.settings,nodes:s.nodes,
      steps:Object.fromEntries(Object.entries(s.steps).map(([k,t])=>[k,{rate:t.rate,amount:t.amount}]))}));
  }
  function unpack(id,hash) {
    const s=planner.initial(id);
    if(!hash) return s;
    if(hash.length>5000) throw Error("预算参数过长");
    const data=JSON.parse(decodeURIComponent(hash));
    function merge(target,input) {
      for(const key of Object.keys(target)) {
        if(!Object.hasOwn(input,key)) throw Error("缺少预算参数");
        if(typeof target[key]==="object" && target[key]!==null) merge(target[key],input[key]);
        else if(Number.isFinite(input[key]) || (key==="price" && input[key]===null)) target[key]=input[key];
        else throw Error("预算格式错误");
      }
    }
    merge(s.settings,data.settings);
    merge(s.nodes,data.nodes);
    for(const [k,step] of Object.entries(s.steps)) {
      const values={amount:0,rate:0};
      merge(values,data.steps[k]);
      Object.assign(step,values);
    }
    if(!planner.estimate(s)) throw Error("预算参数超出范围");
    return s;
  }
  function analyze(raw) {
    const original=raw.normalize("NFKC").replace(/\s+/g,"");
    const excluded=new Set();
    const text=original.replace(/(?:不要|不做|不用|不带|不含|无需|免去|不需要|去掉|无)(文案|配音|旁白|视频|短片|场景图|商品图|主图)/g,(_,what)=>{
      excluded.add(/配音|旁白/.test(what)?"voice":/视频|短片/.test(what)?"video":what==="文案"?"copy":"image");
      return "，";
    });
    const number=re=>{const m=text.match(re);return m?Number(m[1]):null;};
    const image=number(/(\d+)张/);
    const hasImage=image!==null||/场景图|主图|商品图|海报|图册/.test(text);
    const hasVideo=/视频|竖屏|横屏|预告|短片|剪辑|宣传片|切片/.test(text);
    const hasVoice=/配音|音频导览|旁白|解说音/.test(text);
    const transcribe=/录音|转写|逐字稿|访谈|播客|会议/.test(text)||(!hasVideo&&/字幕|SRT/i.test(text));
    const id=transcribe?(hasVideo||hasImage||hasVoice||/图文稿/.test(text)?"interview":"subtitles"):
      hasVideo?(hasImage||/文案/.test(text)?"solo":"film"):hasImage?"photo":hasVoice?"voice":/文案|标题|详情页/.test(text)?"copy":null;
    const seconds=type=>{
      const m=text.match(new RegExp("(?:"+type+")(?:时长|约|共|为|长|:)?(\\d+(?:\\.\\d+)?)(小时|分钟|秒)"))||
        text.match(new RegExp("(\\d+(?:\\.\\d+)?)(小时|分钟|秒)(?:的)?(?:一条)?(?:高清)?(?:"+type+")"));
      return m?Math.ceil(Number(m[1])*({"小时":3600,"分钟":60,"秒":1})[m[2]]):null;
    };
    const video=hasVideo?seconds("竖屏|横屏|短视频|视频|短片|预告|宣传片|成片"):null;
    const voice=hasVoice?seconds("配音|旁白|解说音"):null;
    const speech=transcribe?seconds("访谈|会议|培训|音频|录音|播客|转写|字幕|逐字稿"):null;
    const budget=number(/预算(?:为|约|是|上限|不超过|[:￥¥]){0,2}(\d+(?:\.\d+)?)(?![\d.万千美元])/)
      ??number(/[¥￥](\d+(?:\.\d+)?)/)??number(/(\d+(?:\.\d+)?)元/);
    const days=number(/(\d+)(?:个?工作[日天]|天)/);
    const rounds=number(/(?:可?改|修改|返修|含)(\d+)(?:次|轮)/)??number(/(\d+)(?:次|轮)(?:修改|返修)/);
    const tasks={}, questions=[];
    if(image!==null) tasks.image=image;
    if(video!==null) tasks.video=Math.ceil(video/5);
    if(voice!==null) tasks.voice=voice;
    else if(video!==null && hasVoice) tasks.voice=video;
    if(speech!==null) tasks.asr=Math.ceil(speech/60);
    for(const key of excluded)tasks[key]=0;
    if(!id) questions.push("请先选择最接近的服务，确认要交什么成品。");
    if(budget===null) questions.push("可接受的总价上限是多少？");
    if(!days) questions.push("何时交付，素材和审稿人能否按时到位？");
    if(rounds===null) questions.push("包含几轮集中修改？");
    if(hasImage && !image) questions.push("需要几张图，平台尺寸和安全区是什么？");
    if(hasVideo && !video) questions.push("确认成片时长和比例。");
    if(transcribe && !speech) questions.push("请提供原音时长和术语表。");
    if(hasVoice && !voice) questions.push("旁白需要多长？请确认是否与成片等长。");
    if(hasVoice && !/授权音色|音色授权/.test(text)) questions.push("请提供有使用许可的音色或确认可选音色。");
    if(!/已授权|授权书/.test(text)) questions.push("请确认素材权属、AI 使用范围和保留期限。");
    const special=/横屏|16:9|4[Kk]|源文件|多语|切片|不要|不含|无需|不用|[2-9]\d*(?:款|条|组|套)|\d{2,}(?:款|条|组|套)/.test(original);
    if(special)
      questions.push("发现特殊规格、排除项或批量需求。当前按一单模板，请拆开核价并手动核对。");
    return {id,tasks,video,budget,rounds,days,questions,special};
  }
  const defaults=id=>{const t=template(id);return {price:t.price,work:t.work,redo:t.redo,rounds:1,other:t.other,days:t.days,fee:10,margin:25,control:0};};
  const bounds={price:[0,1e7],work:[0,1440],redo:[0,1440],rounds:[0,30],other:[0,1e6],days:[1,365],fee:[0,99],margin:[0,99],control:[0,1e6]};
  function quote(state,v) {
    const q=planner.estimate(state);
    if(!q || Object.entries(bounds).some(([k,[min,max]])=>!Number.isFinite(v[k]) || v[k]<min || v[k]>max) ||
        !Number.isInteger(v.days) || !Number.isInteger(v.rounds) || v.margin+v.fee>=100) return null;
    const s=state.settings;
    const minutes=s.review+v.work+v.redo*v.rounds;
    const labor=minutes*s.wage/60;
    const fee=v.price*v.fee/100;
    const capital=q.total.map(n=>n+v.control);
    const costs=capital.map(n=>n/s.goal+q.electric+labor+v.other);
    const net=costs.map(n=>v.price-fee-n).reverse();
    const target=Math.ceil(costs[1]*100/(100-v.margin-v.fee));
    const floor=Math.ceil(costs[1]*100/(100-v.fee));
    const human=Math.floor(s.operator*60/minutes);
    const daily=Math.min(q.machine,human);
    const time=q.fleet.reduce((n,m)=>n+m.seconds,0)/3600*100/s.load;
    const contribution=v.price-fee-labor-q.electric-v.other;
    const recover=capital[1]===0?0:contribution>0?Math.ceil(capital[1]/contribution):null;
    return {q,minutes,labor,fee,capital,costs,net,target,floor,daily,time,recover,contribution,
      tight:time>s.hours*v.days || minutes>s.operator*60*v.days};
  }
  const stepNames={asr:"校对转写",copy:"文案与脚本",image:"场景图",video:"镜头",voice:"配音"};
  function cutSeconds(state,requested) {
    const shots=state.steps.video?.amount||0;
    return requested && Math.ceil(requested/5)===shots?requested:shots*5;
  }
  function scope(state,requested) {
    const amount=k=>state.steps[k]?.amount||0;
    const v=amount("video"), i=amount("image"), c=amount("copy"), a=amount("asr"), t=amount("voice");
    return [a&&`${a} 分钟原音 → 逐字稿 TXT + 字幕 SRT`,
      c&&(state.plan.id==="copy"?"详情文案 1 份 + 3 个标题（TXT）":"图文稿 1 份（TXT）"),
      i&&`${i} 张 1024 × 1024 场景图（JPG）`,v&&`${cutSeconds(state,requested)} 秒竖片 1 条（素材经缩放合成，导出 1080 × 1920 MP4，${t?"配音另交":"静音"}）`,
      t&&`${t} 秒配音（WAV）`].filter(Boolean);
  }
  function schedule(state) {
    const out=[];
    const add=(id,actor,title,check,after=[])=>out.push({id,actor,title,check,after});
    add("intake","编排 + 人","核对订单","核对用途、素材授权、预算、交期、轮次与收款节点。书面确认才排产。");
    let last="intake";
    for(const key of ["asr","copy","image","video","voice"]) {
      const p=state.steps[key];
      if(!p?.amount) continue;
      const device={v16:"X99 / V100",cpu:"已有 CPU","3060":"RTX 3060","5060ti":"RTX 5060 Ti"}[p.gpu];
      const check=key==="image"?"比对实拍与参考稿，核对形状、色差、标识和文字。":planner.jobs[key].check;
      add(key,"模型 · "+device,stepNames[key]+" · "+p.amount+" "+planner.jobs[key].unit,p.ref.name+"　"+check,[last]);
      last=key;
    }
    add("assemble","程序 + 人","合成与封装","按确认的样稿剪辑或排版，生成预览与文件清单，检查格式和数量。",[last]);
    add("accept","人工","逐项验收",template(state.plan.id).accept,["assemble"]);
    add("close","人工","确认收款与归档","发带版本号的预览，汇总修改清单。按约验收及结算，交付终版，核对下载并按约清理原件。",["accept"]);
    return out;
  }
  return {offers,template,market,pack,unpack,analyze,quote,bounds,defaults,cutSeconds,scope,schedule};
})();
if(typeof module!=="undefined") module.exports=studioOrders;
