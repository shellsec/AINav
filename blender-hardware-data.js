// Snapshot, 2026-12-30. Benchmark rows are grouped by device_name, NOT memory size.
// The same chip score is intentionally reused for each of its purchasable configurations.
const BlenderHardware = (() => {
  const raw = "https://opendata.blender.org/benchmarks/query/?blender_version=5.2.0&group_by=device_name";
  const scores = {
    xeon: ["2X Intel Xeon CPU E5-2699 v3 @ 2.30GHz",448.81,2],
    pro: ["Apple M5 Pro (GPU - 20 cores)",4204.76,39],
    base: ["Apple M5 Max (GPU - 32 cores)",6497.47,16],
    max: ["Apple M5 Max (GPU - 40 cores)",8141.48,105],
    ultra: ["Apple M5 Ultra (GPU - 64 cores)",13513.86,12],
    ti: ["NVIDIA GeForce RTX 5060 Ti",4147.46,237],
    big: ["NVIDIA GeForce RTX 3090",5077.60,114],
    fast: ["NVIDIA GeForce RTX 5070 Ti",7752.53,281]
  };
  const shop = "https://www.apple.com.cn/shop/buy-mac/";
  function mac(id,name,chip,ram,ssd,price,path) {
    return {id,name,chip,ram:ram+"GB 统一内存",detail:ssd.toUpperCase()+" SSD",lo:price,hi:price,
      link:shop+path+"-"+ram+"gb-memory-"+ssd+"-storage",label:"国行配置"};
  }
  const studio = (ram,price,ssd="512gb") => mac("s"+ram+(ssd==="2tb"?"d":""),"Mac Studio · M5 Max","max",ram,ssd,price,
    "mac-studio/m5-max-chip-18-core-cpu-40-core-gpu");
  const book = (ram,price) => mac("b"+ram,"16 英寸 MacBook Pro · M5 Max","max",ram,"2tb",price,
    "macbook-pro/16-inch-space-black-standard-display-apple-m5-max-chip-18-core-cpu-40-core-gpu");
  // Card asking price + the site's DDR4 creator / high power platform allowance.
  function pc(id,name,ram,card,slug,base) {
    const [lo,hi]=base.map(p=>Math.round((p+card)/100)*100);
    return {id,chip:id,name,ram:"64GB 主存",detail:ram+"GB 显存",lo,hi,card,base,
      link:"https://vramglass.com/zh/gpu/"+slug,label:"单卡挂牌"};
  }
  const systems = [
    {id:"old",chip:"xeon",name:"现有双路 E5-2699 v3",ram:"128GB 主存",detail:"仅 CPU 渲染",lo:0,hi:0,link:"studio-examples/blender/upgrade-test/sample/results.json",label:"本机记录"},
    pc("ti","RTX 5060 Ti 主机",16,5000,"rtx-5060-ti-16gb",[5100,6600]),
    pc("big","RTX 3090 主机",24,9050,"rtx-3090",[6100,8200]),
    pc("fast","RTX 5070 Ti 主机",16,9860,"rtx-5070-ti",[6100,8200]),
    mac("mini","Mac mini · M5 Pro","pro",48,"512gb",18999,"mac-mini/m5-pro-chip-18-core-cpu-20-core-gpu"),
    mac("s36","Mac Studio · M5 Max","base",36,"512gb",19999,"mac-studio/m5-max-chip-18-core-cpu-32-core-gpu"),
    studio(48,24499),studio(64,27499),studio(128,39499),studio(128,45499,"2tb"),
    book(64,43999),book(128,55999),
    mac("ultra","Mac Studio · M5 Ultra","ultra",256,"1tb",76999,"mac-studio/m5-ultra-chip-30-core-cpu-64-core-gpu")
  ];
  const find = id => systems.find(s=>s.id===id);
  const pairs = [
    ["s64","s128","只升内存 · Studio 64 → 128GB"],
    ["s48","s64","只升内存 · Studio 48 → 64GB"],
    ["b64","b128","只升内存 · 笔电 64 → 128GB"],
    ["s128d","b128","同盘换笔电 · 128GB / 2TB"],
    ["old","ti","旧机 → 5060 Ti 整机"],
    ["old","fast","旧机 → 5070 Ti 整机"],
    ["old","s128","旧机 → Studio 128GB"],
    ["fast","s128","5070 Ti 整机 → Studio 128GB"]
  ];
  function delta(i) {
    const [from,to]=pairs[i];
    const a=find(from),b=find(to);
    return [b.lo-a.hi,b.hi-a.lo];
  }
  function payback(amount,orders,months,saving) {
    const valid=(v,max,whole=false)=> (whole?/^\d+$/:/^\d+(?:\.\d{1,2})?$/).test(String(v)) && Number(v)<=max;
    if(!valid(amount,1e7)||!valid(orders,1e5,true)||!valid(months,120,true)||!valid(saving,1e6)||
      Number(orders)<1||Number(months)<1) return null;
    const fen=Math.round(amount*100),extra=Math.round(saving*100)*orders;
    return {
      required:Math.ceil(fen/(orders*months))/100,monthly:Math.ceil(fen/months)/100,
      months:!fen?0:extra?Math.ceil(fen/extra):null,net:(extra*months-fen)/100
    };
  }
  return {raw,scores,systems,pairs,delta,payback};
})();
if(typeof module!=="undefined")module.exports=BlenderHardware;
