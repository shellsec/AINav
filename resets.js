(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const {services, watch, summary, bj, when, receiptText} = window.resetFeed;
  const requested = new URLSearchParams(location.search).get("service");
  let selected = services.find(s=>s.id===requested) || services[0];
  let times=resetClock.read(), limit=5, stop, state={};
  const label = {announced:"已预告",in_progress:"分批进行中",mostly:"大部分已完成",received:"已观测到账",completed:"已完成",confirmed:"已有确认消息",unverified:"待核实"};
  const beijing = new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  const format = stamp=>beijing.format(new Date(stamp));
  const element = (tag,text,style) => {
    const el=document.createElement(tag);
    el.textContent=text;
    if(style) el.className=style;
    return el;
  };
  function link(text,url) {
    const a=element("a",text+" ↗");
    a.href=url;
    a.target="_blank";
    a.rel="noopener noreferrer";
    return a;
  }

  $("theme").value=document.documentElement.dataset.theme;
  $("theme").onchange=()=>{
    document.documentElement.dataset.theme=$("theme").value;
    try {localStorage.setItem("ainav-theme",$("theme").value);} catch {}
  };
  for(const s of services) {
    const btn=element("button",s.name);
    btn.dataset.service=s.id;
    btn.append(element("small",""));
    btn.onclick=()=>{
      selected=s;
      try {history.replaceState(null,"","?service="+s.id);} catch {}
      selectService();
    };
    $("services").append(btn);
  }

  function showTimer() {
    const {id,name}=selected;
    const now=Date.now(), entry=times[id];
    $("now").textContent="北京时间 "+format(now);
    for (const b of $("services").children) {
      const data=times[b.dataset.service];
      b.querySelector("small").textContent=data?resetClock.left(data.end,now):"设置个人提醒";
    }
    $("personal").textContent=name+" · 我的提醒";
    $("remaining").textContent=entry ? resetClock.left(entry.end,now) : "尚未设置";
    $("deadline").textContent=entry ? new Date(entry.end).toLocaleString("zh-CN",{dateStyle:"medium",timeStyle:"short"}) : "按设备时区计时";
    $("arc").setAttribute("stroke-dashoffset",entry ? Math.min(100,Math.max(0,(now-entry.start)*100/(entry.end-entry.start))) : 100);
    $("set").textContent=entry?"更新提醒":"设置提醒";
    $("ics").hidden=!entry || entry.end<=now;
    $("remove").hidden=!entry;
  }
  function restoreTimer() {
    times=resetClock.read();
    const saved=times[selected.id];
    $("time").value=saved ? resetClock.localInput(saved.end) : "";
    $("hint").textContent="";
    showTimer();
  }
  function save(end) {
    try {
      resetClock.set(selected.id,end);
      restoreTimer();
      $("hint").textContent=end?"已保存。导出并导入日历，可在到点时收到提醒。":"此平台的提醒已清除。";
    } catch(e) { $("hint").textContent=e.message; }
  }
  $("timer-form").onsubmit=e=>{e.preventDefault();save(new Date($("time").value).getTime());};
  $("remove").onclick=()=>save(null);
  $("ics").onclick=()=>{
    const {id}=selected;
    try {
      const data=resetClock.calendar(id,times[id]?.end);
      const a=document.createElement("a");
      a.href=URL.createObjectURL(new Blob([data],{type:"text/calendar;charset=utf-8"}));
      a.download="AINav-"+id+"-reminder.ics";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    } catch(e) { $("hint").textContent=e.message; }
  };
  addEventListener("storage",e=>{if(e.key===resetClock.key)restoreTimer();});

  function eventView(event) {
    const item=element("article","");
    const kind=event.unclear?"形式待确认":event.type==="reset_credit"?"重置卡":"额度重置";
    const top=element("div","","event-top");
    const elapsed=event.expired || (event.end && Date.parse(event.end)<=Date.now());
    const phase=event.phase==="announced" && elapsed?"预告已过 · 待核实":label[event.phase]||"待核实";
    top.append(element("b",phase,["received","completed","mostly"].includes(event.phase)?"done":""),element("span",kind));
    const day=event.received||event.day;
    if(day)top.append(element("span",day.replaceAll("-","/")));
    else if(event.confirmed)top.append(element("span",bj(Date.parse(event.confirmed))+" 确认消息"));
    else if(event.started||event.reported)top.append(element("span",bj(Date.parse(event.started||event.reported))+" 消息"));
    item.append(top,element("h3",event.headline||event.title));
    const observed=receiptText(event);
    if(observed)item.append(element("p","到账观测　"+observed,"observed"));
    if(event.scope && event.scope!==event.headline)item.append(element("p",event.scope));
    if(event.schedule)item.append(element("p",(elapsed?"原预告　":"预告　")+event.schedule));
    const links=element("div","","actions");
    links.append(link("AI HOT 记录",event.url));
    if(event.originalUrl)links.append(link("原始消息",event.originalUrl));
    if(event.time)links.append(element("span",bj(Date.parse(event.time))+" 更新","info"));
    item.append(links);
    return item;
  }
  function highlights() {
    const {data,loading}=state;
    const news=data && summary(data.events);
    const missing=loading?"同步中…":"暂无同步数据";
    $("last-public").textContent=news?.past || missing;
    $("next-public").textContent=news?.upcoming || missing;
  }
  function display() {
    const {data,loading,error,nextAt,enabled,published}=state;
    $("title").textContent=selected.name+" 重置公告";
    $("origin").href=selected.url;
    $("clear").hidden=!enabled;
    highlights();
    const status=$("status");
    status.replaceChildren();
    if(!enabled && !published)status.append(element("p","请到 AI HOT 原站查看此平台的最新公告。"));
    else if(loading)status.append(element("p","正在同步 AI HOT…"));
    else if(error || !data)status.append(element("p",(error || "暂时没有缓存。")+(data?" 下方为上次同步的缓存。":" 可直接查看原站。"),"warning"));
    if(data){
      const stamp=data.checkedAt?" · 来源核对 "+format(data.checkedAt):"";
      status.append(element("p","AI HOT · "+format(data.fetchedAt)+" 同步"+stamp));
      if(data.delayed)status.append(element("p","来源监控可能有延迟，请核对原始消息。","warning"));
    }
    if((enabled || published) && !loading && nextAt>Date.now())status.append(element("p",(published?"本页下次检查 ":"下次检查 ")+format(nextAt)+"（北京时间）"));
    const events=(data?.events || []).slice().sort((a,b)=>{
      const key=e=>e.phase==="announced" && !e.expired && Date.parse(e.end||e.start)>Date.now()?Infinity:when(e);
      return key(b)-key(a) || (Date.parse(b.time)||0)-(Date.parse(a.time)||0);
    });
    $("events").replaceChildren(...events.slice(0,limit).map(eventView));
    if(data && !events.length)$("events").append(element("p","该平台暂无近期公告。","info"));
    $("more").hidden=events.length<=limit;
    $("more").textContent="查看更多（剩余 "+Math.max(0,events.length-limit)+" 条）";
  }
  function selectService() {
    stop?.();
    limit=5;
    for(const b of $("services").children)b.setAttribute("aria-pressed",String(b.dataset.service===selected.id));
    restoreTimer();
    stop=watch(selected.id, snapshot=>{state=snapshot; display();});
  }
  $("more").onclick=()=>{limit+=10;display();};
  $("clear").onclick=()=>{
    stop?.();
    resetFeed.clear();
    selectService();
    $("status").prepend(element("p","公告缓存已清除，个人提醒保留。"));
  };
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)showTimer();});
  setInterval(()=>{if(!document.hidden){showTimer();highlights();}},1000);
  setInterval(()=>{if(!document.hidden)display();},60000);
  selected=services.find(s=>s.id===location.hash.slice(1))||selected;
  selectService();
})();
