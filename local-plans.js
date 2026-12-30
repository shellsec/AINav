// One order is the editable basket of deliverables. Each stage has one owner.
// Concurrent nodes work on different orders. No VRAM aggregation or parallelism
// credit for two stages on one GPU.
const studioPlanner = (() => {
  const {host,profile,benchmark,number} = typeof module !== "undefined" ? require("./local-capacity.js") : localCapacity;
  const jobs = {
    copy: {name:"文案", unit:"输出 token", max:50000, check:"复核容量、材质、价格，删除无来源的卖点。"},
    image: {name:"商品图", unit:"张", max:500, check:"对照实拍核对杯沿、把手、颜色与商标，保留同一件商品。"},
    video: {name:"竖屏镜头", unit:"段 × 5 秒", max:100, check:"逐段检查首尾帧与变形，剪掉异常帧再拼接。"},
    voice: {name:"配音", unit:"秒", max:3600, check:"仅用自有或已授权音色，复听读音、停顿与音量。"},
    asr: {name:"录音转写", unit:"分钟原音", max:600, check:"对照原音校正术语、数字和 SRT 时间轴，按约定清除原音。"}
  };
  const lineup = {
    cpu: {watts:65, roles:{asr:"small"}},
    v16: {watts:350, roles:{copy:"qwen4",asr:"small"}},
    "3060": {watts:260, roles:{copy:"qwen4iq",image:"klein"}},
    "5060ti": {watts:320, roles:{copy:"qwen4xl",image:"klein",video:"fasth3",voice:"voice3"}}
  };
  const packages = [
    {id:"subtitles",name:"会议字幕",unit:"场", input:"获授权的会议录音", goods:"30 分钟会议的 SRT 字幕和逐字稿", review:35,
      order:{asr:30}, nodes:["cpu"], demo:"把一场内部培训变成能按时间码检索的字幕和文稿，方便剪出问答片段。"},
    {id:"copy",name:"商品文案",unit:"份", input:"商品参数与品牌用词表",goods:"1 份详情文案和 3 个备选标题", review:8,
      order:{copy:500},nodes:["v16"], demo:"为同款陶杯写礼赠、早餐、办公三个角度的标题，再整理容量与材质说明。"},
    {id:"photo",name:"电商图册",unit:"套", input:"白底商品照和风格参考", goods:"6 张商品场景图和 1 份文案", review:18,
      order:{copy:500,image:6},nodes:["3060"], demo:"保留商品实拍主体，生成背景并合成晨光、桌面和礼赠三种场景，每种各做远近两张。"},
    {id:"voice",name:"展馆导览",unit:"段", input:"定稿与授权音色", goods:"3 分钟展品讲解配音", review:10,
      order:{voice:180},nodes:["5060ti"],demo:"将地方陶艺馆的讲解词按展品拆段，逐句复听，导出适合扫码收听的旁白。"},
    {id:"film",name:"竖屏短片",unit:"条",input:"分镜脚本和旁白稿", goods:"6 段 5 秒镜头和 30 秒配音", review:20,
      order:{video:6,voice:30},nodes:["5060ti"],demo:"把一天的咖啡仪式拆成六个镜头，叠加旁白，剪成一条约半分钟的店铺预告。"},
    {id:"solo",name:"单机上新",unit:"套",input:"实拍、商品参数和授权音色", goods:"1 份文案、6 张图、3 段 5 秒镜头和 15 秒配音", review:15,
      order:{copy:500,image:6,video:3,voice:15},nodes:["5060ti"],demo:"给一家咖啡店做新品首发。用杯身全景、釉面特写和早餐场景串成 15 秒故事，同步交付店铺图文。"},
    {id:"interview",name:"访谈再创作",unit:"期",input:"30 分钟访谈与授权资料",goods:"30 分钟字幕、图文稿、6 张图、3 分钟配音和 15 秒预告素材", review:60,
      order:{asr:30,copy:1500,image:6,video:3,voice:180},nodes:["v16","5060ti"],extra:600,
      demo:"把陶艺师访谈变成一期节目。X99 先用 CPU 转写，再用 V100 整理故事和解说词。5060 Ti 生成场景图、预告镜头和三分钟配音。双机预留 600 元用于存储和连接。"},
    {id:"pool",name:"三机协作",unit:"套",input:"多款商品的分批素材", goods:"1 份文案、6 张图、3 段 5 秒镜头和 15 秒配音", review:15,
      order:{copy:500,image:6,video:3,voice:15},nodes:["v16","3060","5060ti"],extra:1200,
      demo:"让 X99 写下一款商品的分镜，3060 处理场景图，5060 Ti 做上一款的镜头与配音。可把会议转写也交给已有电脑。"}
  ];
  const assignment = {
    pool: {copy:"v16",image:"3060",video:"5060ti",voice:"5060ti",asr:"cpu"},
    interview: {asr:"v16",copy:"v16",image:"5060ti",video:"5060ti",voice:"5060ti"}
  };
  const defaults = {hours:8,load:75,yield:50,operator:6,tariff:0.6,wage:60,goal:300};
  const limits = {hours:[0.1,24],load:[1,100],yield:[1,100],operator:[0.1,24],review:[1,1440],tariff:[0,100],wage:[0,100000],goal:[1,1000000],extra:[0,10000000]};
  function initial(id) {
    const plan = packages.find(p => p.id === id) || packages.find(p => p.id === "solo");
    const full = ["solo","pool"].includes(plan.id);
    const nodes = {}, steps = {};
    const editable = full ? Object.keys(jobs) : Object.keys(plan.order);
    for (const key of editable) {
      const gpu = assignment[plan.id]?.[key] || (key === "asr" ? "cpu" : plan.nodes[0]);
      nodes[gpu] ??= {count:1,owned:gpu==="cpu"?1:0,price:null,watts:lineup[gpu].watts};
      const ref = benchmark[(key === "asr" ? "cpu" : gpu)+"/"+lineup[gpu].roles[key]];
      // CPU model is intentionally a user-editable planning rate, not a short audio benchmark.
      const rate = {copy:ref.tps,image:ref.seconds,video:ref.seconds,voice:1.88,asr:60}[key];
      steps[key] = {gpu,ref,amount:plan.order[key] || 0,rate,base:rate};
    }
    return {plan,nodes,steps,settings:{...defaults,review:plan.review,extra:plan.extra || 0}};
  }

  const duration = seconds => seconds<60 ? seconds+" 秒" :
    number(Math.floor(seconds/60))+" 分钟"+(seconds%60?" "+seconds%60+" 秒":"");
  function describe(key,amount) {
    return {copy:number(amount)+" token 文案",image:number(amount)+" 张图",
      video:number(amount)+" 段镜头（共 "+duration(amount*5)+"）",voice:duration(amount)+"配音",asr:number(amount)+" 分钟录音转写"}[key];
  }
  const rateUnit = {copy:"token/秒",image:"秒/张",video:"秒/5 秒镜头",voice:"秒/秒配音",asr:"秒/分钟原音"};
  function estimate({settings:s,nodes,steps}) {
    const within = (n,min,max) => Number.isFinite(n) && n >= min && n <= max;
    if (Object.entries(limits).some(([k,[min,max]]) => !within(s[k],min,max)) || !Number.isInteger(s.goal)) return null;
    const active = new Map(), outputs = [];
    for (const [key,step] of Object.entries(steps)) {
      const {gpu,amount,rate} = step;
      if (!Number.isInteger(amount) || !within(amount,0,jobs[key].max)) return null;
      if (!amount) continue;
      if (!within(rate,0.01,100000)) return null;
      if (!active.has(gpu)) {
        const {count,owned,price,watts} = nodes[gpu];
        if (![count,owned].every(Number.isInteger) || !within(count,1,16) || !within(owned,0,count) ||
            !within(watts,1,10000) || (count!==owned && price !== null && !within(price,0,10000000))) return null;
        const budget = price === null || count===owned ? host(gpu) : [price,price];
        const purchase = budget.map(p => p * (count-owned));
        active.set(gpu,{gpu,name:profile(gpu).name,count,owned,purchase,watts,tasks:[],seconds:0});
      }
      const node = active.get(gpu);
      const seconds = (key === "copy" ? amount/rate : amount*rate) * 100/s.yield;
      node.seconds += seconds;
      node.tasks.push({key,seconds});
      outputs.push({key,amount});
    }
    if (!active.size) return null;
    const fleet = Array.from(active.values());
    const total = [s.extra,s.extra];
    let energy = 0;
    for (const node of fleet) {
      node.daily = Math.floor(s.hours*3600*s.load/100*node.count/node.seconds);
      energy += node.seconds/3600*node.watts/1000;
      node.purchase.forEach((n,i) => total[i]+=n);
    }
    const machine = Math.min(...fleet.map(n=>n.daily));
    const human = Math.floor(s.operator*60/s.review);
    const daily = Math.min(machine,human);
    const bottleneck = [...fleet.filter(n=>n.daily===daily).map(n=>n.name),...(human===daily?["人工剪辑与复核"]:[])].join("、");
    const electric = energy*s.tariff, labor = s.review/60*s.wage;
    const cost = total.map(n => n/s.goal+electric+labor);
    const basket = count => outputs.map(({key,amount}) => describe(key,amount*count)).join(" · ");
    return {total,fleet,machine,human,daily,bottleneck,electric,labor,cost,
      quantity:fleet.reduce((sum,n) => sum+n.count,0), perOrder:basket(1), perDay:basket(daily)};
  }
  return {jobs,packages,lineup,initial,estimate,limits,rateUnit};
})();
if (typeof module !== "undefined") module.exports = studioPlanner;
