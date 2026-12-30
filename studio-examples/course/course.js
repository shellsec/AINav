"use strict";
(() => {
  const questions = [
    {
      topic:"认单", stage:"顾客到店",
      rule:"请顾客出示当前取货页，用完整单号查后台，核对门店及待取状态。口述尾号和旧截图只能帮助查找。",
      scene:"顾客说“我是 61 号”，给你看了一张旧截图。今天也有一单尾号 61，先做哪一步？",
      evidence:["截图　昨天 A061","当班　今天 A061"],
      ask:"能用尾号认单吗？",
      choices:[
        ["用当班列表里的 61 号，今天只此一单。","今天的尾号也许碰巧相同。顾客未提供当前凭证。"],
        ["请顾客打开当前取货页，查完整单号、门店和状态。","当前凭证与本店待取记录一致，才能开始找袋。"],
        ["按截图查昨天的单，找到同号袋就取。","跨日可能重新编号。昨天的截图无法确认今天的领取资格。"]
      ], correct:1, action:"收到当前凭证后，查到本店今天的待取单 A016。"
    },
    {
      topic:"对袋",stage:"备货架旁",
      rule:"先核对袋签与后台完整单号，再逐种核对商品和数量。遇到相似单号，把两袋分开复核。",
      scene:"后台 A016 的清单是蜜橘两袋、雪梨一盒。货架上两袋外观一样，袋签如下。",
      evidence:["左袋 A061\n橘 2　梨 1","右袋 A016\n橘 1　梨 1"],
      ask:"哪一袋可以直接交？",
      choices:[
        ["左袋，里面的商品和数量都对。","A061 是另一张单。数量相同也不能交换订单标签。"],
        ["右袋，袋签与顾客的单号一致。","右袋少了一袋蜜橘，按标签交出去会少货。"],
        ["两袋都先留下，单独复核 A016 缺的蜜橘。","A061 单号不符，A016 数量不足。两项都要核对。"]
      ], correct:2, action:"把 A061 放回原位，A016 暂停交付。"
    },
    {
      topic:"缺货",stage:"顾客在等",
      rule:"遇到缺件，隔离该袋并交当班负责人核查。补齐后重核，无法补齐时按店内售后流程处理，不自行替换。",
      scene:"备货架上找不到第二袋蜜橘。顾客着急，旁边还有一个同价的礼盒。",
      evidence:["应有　蜜橘 2 袋","实有　蜜橘 1 袋"],
      ask:"顾客赶时间，怎么处理？",
      choices:[
        ["说明缺件，请负责人核查库存，补齐后再复核。","先把缺件处理清楚。若不能补齐，需要进入本店售后流程。"],
        ["先核销，再给顾客一张下次补领的纸条。","订单会显示已经取走，未解决的缺件失去了待处理状态。"],
        ["把同价礼盒装进去，省得顾客来回跑。","价格相同不代表顾客同意替换，库存和订单也对不上。"]
      ],correct:0,action:"负责人找回了第二袋蜜橘。你重核 A016，商品和数量全部一致。"
    },
    {
      topic:"核销",stage:"柜台操作",
      rule:"核对无误后核销一次，后台明确显示成功再交袋。若超时，先查原单和操作记录，无法确认就转负责人。",
      scene:"你刚点过一次核销，屏幕显示“请求超时”。顾客说手机里已经收到了提醒。",
      evidence:["后台　结果未知","实物　仍在柜台"],
      ask:"超时后先按哪个步骤？",
      choices:[
        ["重新点核销，直到系统有提示。","上次请求可能已经生效。连续提交会让异常更难追查。"],
        ["先看原单状态和记录，确认成功再交袋。","超时只说明没有收到结果。以该单的最新后台记录为准。"],
        ["顾客收到了提醒，可以直接交袋。","提醒可能来自其他事件，不能替代对这次核销记录的核对。"]
      ],correct:1,action:"查到本次核销成功。你将 A016 交给顾客，登记交接时间。"
    },
    {
      topic:"重复领取",stage:"晚班交接",
      rule:"已核销且有交接记录的订单不重复交付。遇到争议，留存单号、时间和操作记录，转负责人复核，不公开顾客资料。",
      scene:"另一位顾客来代取同一个 A016，坚称家人没领到，并出示了单号截图。",
      evidence:["核销　已成功","交接　已登记"],
      ask:"你会怎么回复？",
      choices:[
        ["“我把上一位顾客的信息给你，你们联系。”","不应将其他顾客的联系方式提供给现场人员。"],
        ["“你先拿走一份，我去问上一班。”","补交一份将导致重复发货，先核查已经完成的交接。"],
        ["“这单有交接记录，我请负责人帮你核查，暂不重复发货。”","既接住争议，也避免重复出库。只保留复核所需的内部记录。"]
      ],correct:2,action:"将 A016 的核销与交接记录交给负责人，等待复核。"
    }
  ];
  const $ = id => document.getElementById(id);
  const key = "ainav.course.pickup.v1";
  const total = questions.length;
  const mark = (i,chosen) => questions[i].correct===chosen;
  const grade = a => a.reduce((n,c,i)=>n+(mark(i,c)?20:0),0);
  const passing = a => grade(a)>=80;
  const stamp = i => "第 "+(i+1)+" 页 · "+questions[i].topic;
  const fresh = () => ({v:1,at:"start",a:[]});
  function validated(s) {
    if(!s || s.v!==1 || !Array.isArray(s.a) || s.a.length>total ||
       !s.a.every(c=>Number.isInteger(c)&&c>=0&&c<3)) return false;
    return s.at==="start"&&s.a.length===0 || s.at==="ask"&&s.a.length<total ||
      s.at==="review"&&s.a.length>0 || s.at==="done"&&s.a.length===total;
  }
  function findLMS(){
    let frame=window;
    for(let n=0;n<8;n++){
      try{
        if(frame.API && typeof frame.API.LMSInitialize==="function") return frame.API;
        if(frame===frame.parent) break;
        frame=frame.parent;
      }catch { break; }
    }
    return null;
  }
  const lms=findLMS();
  let linked=false;
  const ok = result => String(result)==="true";
  function status(message,warn=false){
    $("status").textContent=message;
    $("status").classList.toggle("warn",warn);
  }
  function resume(){
    try{
      if(lms) {
        linked=ok(lms.LMSInitialize(""));
        if(!linked) throw Error();
      }
      const text=linked?lms.LMSGetValue("cmi.suspend_data"):localStorage.getItem(key);
      const state=text ? JSON.parse(text) : fresh();
      if(!validated(state)) throw Error();
      status(linked?"已连接学习平台":"离线练习 · 进度保存在本浏览器");
      return state;
    } catch {
      status(lms?"平台读档失败，请检查学习记录。":"未读取进度，可在本页练习。",true);
      return fresh();
    }
  }
  let s=resume();
  function save(){
    const data=JSON.stringify(s);
    if(!lms){
      try{ localStorage.setItem(key,data);status("进度已存本浏览器"); }
      catch {status("当前窗口无法保存，请在结束后导出。",true);}
      return;
    }
    try{
      if(!linked) throw Error();
      // Final response commits the grade even if the learner exits from its explanation.
      const done=s.a.length===total;
      const values={
        "cmi.suspend_data":data,
        "cmi.core.lesson_location":s.at+"-"+s.a.length,
        "cmi.core.score.min":"0","cmi.core.score.max":"100","cmi.core.score.raw":String(grade(s.a)),
        "cmi.core.lesson_status":done ? passing(s.a)?"passed":"failed":"incomplete",
        "cmi.core.exit":s.at==="done"?"":"suspend"
      };
      for(const [k,v] of Object.entries(values)) if(!ok(lms.LMSSetValue(k,v))) throw Error();
      if(!ok(lms.LMSCommit(""))) throw Error();
      status("学习平台已确认本次保存");
    } catch {status("平台未确认保存，请联系管理员并导出结果。",true);}
  }
  window.addEventListener("pagehide",ev=>{
    if(linked&&!ev.persisted){
      try{lms.LMSFinish("");}finally{linked=false;}
    }
  });
  const screen=$("screen");
  function add(root,tag,text,cls){
    const e=document.createElement(tag);
    if(text!==undefined)e.textContent=text;
    if(cls)e.className=cls;
    root.append(e);
    return e;
  }
  function button(root,label,fn,cls){
    const el=add(root,"button",label,cls);
    el.onclick=fn;return el;
  }
  function heading(title,cls="question"){
    const e=add(screen,"h1",title,cls);e.tabIndex=-1;
  }
  function go(to){
    s.at=to;save();draw();
  }
  function reset(){
    s=fresh();go("ask");
  }
  function next(){
    go(s.a.length===total?"done":"ask");
  }
  function cover(){
    const img=add(screen,"img",undefined,"poster");
    img.src="bags.svg";img.alt="取货柜台放着两袋相似的水果，分别贴有 A016 和 A061 的袋签。";
    heading("两袋水果，哪袋能交？","cover");
    add(screen,"p","午高峰到了。你接手自提柜台，要帮一位赶时间的顾客取货。货架上两个单号只差数字顺序。");
    add(screen,"p","预计 3–5 分钟，5 题各 20 分，满 80 分通过。选项一经点击即记分，每题可查手册。","intro");
    const actions=add(screen,"div",undefined,"actions");
    button(actions,"开始值班",()=>go("ask"),"primary");
  }
  function ask(){
    const i=s.a.length,q=questions[i];
    const panel=add(screen,"div",undefined,"scene");
    const top=add(panel,"div",undefined,"between");
    add(top,"strong",q.stage);add(top,"span","第 "+(i+1)+" / "+total+" 题");
    add(panel,"p",q.scene,"clue");
    const row=add(panel,"div",undefined,"ticket");
    q.evidence.forEach(v=>add(row,"span",v));
    heading(q.ask);
    const area=add(screen,"div",undefined,"choices");
    q.choices.forEach(([v],n)=>{
      const el=button(area,"",()=>{
        if(s.at!=="ask"||i!==s.a.length)return;
        s.a.push(n);go("review");
      },"option");
      add(el,"b","ABC"[n]);add(el,"span",v);
    });
  }
  function review(){
    const i=s.a.length-1,q=questions[i],c=s.a[i],good=mark(i,c);
    heading(good?"判断正确，得到 20 分":"这一步有风险，本题 0 分");
    add(screen,"p","你的选择　"+q.choices[c][0]);
    const box=add(screen,"div",undefined,"feedback"+(good?"":" bad"));
    add(box,"h2",q.topic+" · "+(good?"为什么可行":"应怎样处理"));
    add(box,"p",q.choices[c][1]);
    if(!good)add(box,"p","推荐操作　"+q.choices[q.correct][0]);
    add(box,"small","手册"+stamp(i)+"。"+q.rule);
    add(screen,"p","现场后续　"+q.action);
    const actions=add(screen,"div",undefined,"actions");
    button(actions,i===total-1?"查看成绩与复盘":"下一步",next,"primary");
  }
  function download(){
    const lines=["巷口果铺 · 自提岗训练记录","模拟练习，仅供复盘。","导出时间　"+new Date().toLocaleString("zh-CN"),
      "总分　"+grade(s.a)+" / 100　"+(passing(s.a)?"通过":"未通过")+"（满 80 分通过）"];
    questions.forEach((q,i)=>{
      const c=s.a[i];
      lines.push("",stamp(i)+"　"+(mark(i,c)?20:0)+" 分",q.scene,q.evidence.join("　"),q.ask,
          "选择　"+q.choices[c][0],"解析　"+q.choices[c][1],"推荐　"+q.choices[q.correct][0],"依据　"+q.rule);
    });
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob(["\ufeff"+lines.join("\r\n")],{type:"text/plain;charset=utf-8"}));
    a.download="巷口果铺-自提岗复盘-"+grade(s.a)+"分.txt";
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  }
  function report(){
    const missed=questions.filter((q,i)=>!mark(i,s.a[i]));
    const pass=passing(s.a);
    heading(pass?"本轮通过":"本轮未通过，再练一次");
    const score=add(screen,"div",undefined,"score"+(pass?"":" fail"));
    add(score,"strong",grade(s.a)+" 分");add(score,"span","答对 "+(total-missed.length)+" / 5　满 80 分通过");
    add(screen,"p",missed.length?"建议复习　"+missed.map(q=>q.topic).join("、"):"全答对了。试着向新同事解释，为什么单号和数量都要核对。","intro");
    const actions=add(screen,"div",undefined,"actions");
    button(actions,"导出复盘记录",download,"primary").id="download";
    button(actions,"重做整节",()=> {
      if(confirm("重做会覆盖本次进度和成绩。已导出需要的记录吗？"))reset();
    },"secondary");
    add(screen,"p","展开查看每题依据。模拟成绩只用于这次练习。","intro");
    questions.forEach((q,i)=>{
      const c=s.a[i],good=mark(i,c);
      const d=add(screen,"details");
      add(d,"summary",(i+1)+"　"+q.topic+"　"+(good?"正确":"需复习"),good?"":"wrong");
      add(d,"p",q.scene+" "+q.evidence.join("　"));
      add(d,"p","你选了　"+q.choices[c][0]);
      add(d,"p",q.choices[c][1]);
      if(!good)add(d,"p","推荐操作　"+q.choices[q.correct][0]);
      add(d,"small","手册"+stamp(i)+"。"+q.rule);
    });
  }
  function draw(first=false){
    screen.replaceChildren();
    if(s.at!=="start"){
      const meter=add(screen,"progress");
      meter.max=total;meter.value=s.a.length;meter.setAttribute("aria-label","已答题数");
    }
    ({start:cover,ask,review,done:report})[s.at]();
    $("step").textContent=s.at==="start"?"模拟门店":"已答 "+s.a.length+" / 5　"+grade(s.a)+" 分";
    if(!first) {
      window.scrollTo(0,0);
      screen.querySelector("h1").focus({preventScroll:true});
    }
  }
  $("rules").className="rules";
  questions.forEach((q,i)=>{
    const item=add($("rules"),"p");add(item,"b",stamp(i));item.append(q.rule);
  });
  $("manual").onclick=()=>$("pages").showModal();
  draw(true);
})();
