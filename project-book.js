"use strict";
// Pure helpers shared by the browser and the regression checks. Values are in CNY.
const ProjectBook=(()=>{
  const initial=p=>({price:p.price,minutes:Math.round(p.hours*60),extra:0,rate:60,fee:10,cost:p.cost});
  function estimate({price,minutes,extra,rate,fee,cost}){
    if(![price,minutes,extra,rate,fee,cost].every(n=>Number.isFinite(n)&&n>=0)||minutes<1||fee>=100)return null;
    const labor=(minutes+extra)*rate/60;
    const charge=price*fee/100,total=labor+charge+cost;
    const floor=Math.ceil((labor+cost)*100/(1-fee/100)-1e-8)/100;
    const net=price-total;
    return {labor,charge,total,floor,net,buffer:rate?Math.floor(Math.max(0,net)*60/rate+1e-8):null};
  }
  const stages={
    start:["待找单","记下线索来源、目标和下一次联系时间。","记录线索","contact"],
    contact:["待确认范围","核对客户身份、交付范围、约定金额、授权和收款条件。","已确认范围","draft"],
    draft:["待送样","登记送审版本、渠道和检查结果。未获授权的素材先停用。","样稿已送审","review"],
    review:["待验收","记录通过的版本与确认依据，或写明问题并退回。修改后需再次送审。","已确认验收","settle"],
    change:["待整改","保留原版本，说明修了什么、怎么复测、这次送审的版本。","已复测并重送","review"],
    settle:["待核销","按实际到账核算，避免重复扣费。未收齐先不要完结。","记录回款","follow"],
    follow:["待复盘","记下净收益偏差、复购日期和素材清理约定。","完成复盘","done"],
    done:["本单已复盘","已保留上一单记录，可继续登记新线索。","记录新线索","contact"],
    lost:["本次未成交","保留原因，下次选择更合适的线索。","记录新线索","contact"]
  };
  function current(log){return log.length?log.at(-1).to:"start";}
  function step(log,action,note,actual){
    const state=current(log);
    let [,,label,to]=stages[state];
    if(action==="return"&&["review","settle"].includes(state)){
      label="退回修改";to="change";
    }else if(action==="lost"&&state==="contact"){
      label="未成交";to="lost";
    }else if(action!=="advance")throw Error("请按当前工序登记。");
    if(!note.trim()||note.trim().length>260)throw Error("请先填写本次记录，最多 260 字。");
    const event={from:state,to,label,note:note.trim(),at:new Date().toISOString()};
    if(to==="follow"){
      const {paid,worked,spent,wage}=actual;
      if(![paid,worked,spent,wage].every(n=>Number.isFinite(n)&&n>=0&&n<=1e7)||worked===0)throw Error("请填完整回款和工时数据。");
      event.actual={paid,worked,spent,wage,net:paid-spent-worked*wage};
    }
    return [...log,event];
  }
  function active(log){return !["start","done","lost"].includes(current(log));}
  return {initial,estimate,current,step,stages,active};
})();
if(typeof module!=="undefined")module.exports=ProjectBook;
