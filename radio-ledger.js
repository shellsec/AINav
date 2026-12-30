/* Measures come from the run. These independent, editable planning inputs are estimates. */
(function (root) {
  const stages=[
    {id:"model",name:"外观建模",tool:"Blender · Python 脚本",tasks:["model"],price:599,hours:4,other:45},
    {id:"render",name:"六张渲染",tool:"Cycles · CPU",tasks:["still","plates"],price:300,hours:2,other:20},
    {id:"social",name:"图文商单",tool:"千问 · MOBIUS · Chrome",tasks:["draft","review","post"],price:499,hours:3,other:25},
    {id:"kit",name:"品牌招商",tool:"提案模板 · Chrome · Python",tasks:["kit","pack"],price:359,hours:3,other:15}
  ];
  const initial=()=>({rate:60,fee:10,watts:300,power:0.6,self:false,
    items:stages.map(({price,hours,other})=>({price,hours,other}))});
  const sum=(rows,key)=>rows.reduce((n,r)=>n+r[key],0);
  function calculate(run,settings=initial()){
    const {rate,fee,watts,power,self,items}=settings;
    const valid=[rate,fee,watts,power,...items.flatMap(it=>[it.price,it.hours,it.other])];
    if (valid.some(v=>!Number.isFinite(v)||v<0)||fee>100||items.length!==stages.length)
      throw new RangeError("请检查估算参数");
    if (stages.flatMap(s=>s.tasks).join()!==run.steps.map(s=>s.id).join() ||
      run.steps.some(s=>!Number.isFinite(s.seconds)||s.seconds<0))throw new Error("工序记录不完整");
    const rows=stages.map((s,i)=>{
      const {price,hours,other}=items[i], revenue=self&&s.id==="kit"?0:price;
      const steps=run.steps.filter(k=>s.tasks.includes(k.id));
      const seconds=sum(steps,"seconds"),labor=hours*rate,platform=revenue*fee/100;
      const energy=seconds*watts/3600000, electric=energy*power;
      const cost=labor+platform+electric+other;
      return {...s,steps,seconds,hours,revenue,other,labor,platform,energy,electric,cost,profit:revenue-cost};
    });
    const total=Object.fromEntries(["seconds","hours","revenue","other","labor","platform","energy","electric","cost","profit"].map(k=>[k,sum(rows,k)]));
    return {rows,total};
  }
  const money=(n,places=2)=>(n<0?"−":"")+"¥"+Math.abs(n).toLocaleString("zh-CN",{minimumFractionDigits:places,maximumFractionDigits:places});
  const api={stages,initial,calculate,money};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else root.radioLedger=api;
})(globalThis);
