"use strict";
// Compare only the cash flows that change with this purchase. Unit amounts in fen.
const StudioRoadmap=(()=>{
  const hardware=typeof module==="object"?require("./blender-hardware-data.js"):BlenderHardware;
  const system=id=>hardware.systems.find(s=>s.id===id);
  const ti=system("ti"),big=system("big"),mac=system("s128");
  const options=[
    {step:1,id:"ti",label:"加卡 · 5060 Ti 16GB",price:ti.card,link:ti.link,detail:"只算卡。适合先试一张 16GB 卡能跑完的图像、短片和渲染任务。"},
    {step:1,id:"big",label:"加卡 · 3090 24GB",price:big.card,link:big.link,detail:"只算卡。16GB 反复装不下时再试 24GB，核对二手卡成色、持续负载和售后。"},
    {step:2,id:"tiPC",label:"独立 5060 Ti 生产主机",price:ti.hi,low:ti.lo,link:"blender-hardware.html#compare",detail:"用整机区间上限。若旧卡迁入工作机，只算尚缺的部件，并重测旧机剩余产能。"},
    {step:2,id:"bigPC",label:"独立 3090 生产主机",price:big.hi,low:big.lo,link:"blender-hardware.html#compare",detail:"用整机区间上限。适合单个任务需要 24GB 显存的场景，两台机器的显存不能直接相加。"},
    {step:3,id:"studio",label:"新增 Mac Studio 128GB",price:mac.hi,link:mac.link,detail:"M5 Max 40 核 GPU、512GB 存储。原本没有购入 Mac 的计划，按整机算。"},
    {step:3,id:"memory",label:"原定买 Studio 64GB，改选 128GB",price:mac.hi-system("s64").hi,link:mac.link,detail:"仅适用于原本确定新购同芯片、同盘 64GB 的人。选配差价不适用于已有 Mac 改装。"},
    {step:3,id:"book",label:"新增 16 英寸 MacBook Pro 128GB",price:system("b128").hi,link:system("b128").link,detail:"M5 Max 40 核 GPU、2TB 存储、标准屏。先单独核实移动办公能带来多少付费工作。"}
  ];
  const blank=o=>({cost:o.price,months:24,count:0,avoid:0,run:0,fixed:0,more:0,capacity:0,margin:0});
  const example=o=>({...blank(o),...[
    null,{count:10,avoid:40,run:6,fixed:20},
    {count:5,avoid:70,run:10,fixed:80,more:5,capacity:2,margin:180},
    {count:10,avoid:50,run:0}
  ][o.step]});
  function calculate(data){
    const n={};
    for(const k of ["cost","months","count","avoid","run","fixed","more","capacity","margin"]){
      const whole=["count","more","capacity","months"].includes(k);
      if(!(whole?/^\d+$/:/^\d+(\.\d{1,2})?$/).test(String(data[k])))return null;
      const value=Number(data[k]);
      if(value>(k==="months"?120:whole?10000:10000000)||k==="months"&&!value)return null;
      n[k]=whole?value:Math.round(value*100);
    }
    const {cost,months,count,avoid,run,fixed,more,capacity,margin}=n;
    const per=avoid-run,extra=Math.min(capacity,more);
    const net=count*per+extra*margin-fixed;
    const stress=Math.floor(count*0.6)*per+Math.min(capacity,Math.floor(more*0.6))*margin-fixed;
    const missing=cost+months*(fixed-extra*margin);
    return {net:net/100,stress:stress/100,per:per/100,extra,
      required:per>0?Math.max(0,Math.ceil(missing/(months*per))):null,
      wait:net>0?Math.ceil(cost/net):null,
      balance:(net*months-cost)/100,
      pass:net>0&&net*months>=cost,safe:stress>0&&stress*months>=cost};
  }
  function advise(result,checked,example){
    if(!result)return ["先检查输入","金额填非负数，最多两位小数。订单数填 0 至 10,000 的整数，期限填 1 至 120 个月。"];
    const tag=example?"模拟 · ":"";
    if(result.net<=0)return [tag+"暂不扩机","增加设备没有带来正的月净增益。先找单、减少返修，临时超量先比较按次租用。"];
    if(!result.pass)return [tag+"先用旧机或按次租","按填入的订单和成本，目标期内还收不回投入。先复核实际支出，避免用预期播放量抵设备款。"];
    if(!example&&!checked)return ["账面可行，先补试机记录","完成本阶段清单，核实复购、整机兼容和实际节省，再作决定。"];
    if(!result.safe)return [tag+"对单量变化敏感","订单需求降到六成时，目标期限内无法覆盖差价。优先短租或确认保底单量。"];
    return [tag+"可进入比价试机","两档单量都能覆盖预算。再核对交期、备份方案、现金余量与最终报价。"];
  }
  function receipts(events,now=Date.now()){
    const periods=[{count:0,net:0},{count:0,net:0}];
    if(!Array.isArray(events))throw Error("跟进记录格式有误");
    for(const e of events){
      if(e?.from!=="settle"||e.to!=="follow")continue;
      const a=e.actual;
      if(!a||![a.paid,a.spent,a.worked,a.wage].every(n=>Number.isFinite(n)&&n>=0&&n<=1e7)||!a.worked||a.paid===0)continue;
      const days=(now-Date.parse(e.at))/86400000;
      if(!Number.isFinite(days)||days<0||days>=60)continue;
      const p=periods[days<30?0:1];
      p.count++;
      p.net+=Math.round((a.paid-a.spent-a.worked*a.wage)*100)/100;
    }
    return periods;
  }
  return {options,blank,example,calculate,advise,receipts};
})();
if(typeof module==="object")module.exports=StudioRoadmap;
