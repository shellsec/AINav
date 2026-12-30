(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const {services, enabled, load, peek} = window.resetFeed;
  const requested = new URLSearchParams(location.search).get("service");
  let selected = services.find(s=>s.id===requested) || services[0];
  let times = resetClock.read(), limit=5, version=0;
  const busy = new Set(), errors = new Map();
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
  if (typeof resetScan!=="undefined") {
    $("scan-time").textContent=resetLedger.bj(Date.parse(resetScan.checkedAt))+" · 北京时间";
    const known=new Set(Object.values(resetLedger.activity).flat().map(e=>e.url));
    const leads=resetScan.candidates.filter(c=>!known.has(c.url));
    const names={codex:"Codex 更新",antigravity:"Antigravity 博客",claude:"Claude 帮助中心",x:"X 团队公开帖"};
    for (const source of resetScan.sources) {
      const a=link(names[source.id]+" · "+(source.scanned===null?"读取失败":source.scanned+" 条"),source.url);
      $("scan-links").append(a);
      if(source.warning) $("scan-links").append(element("span",source.warning,"warning"));
    }
    const status=resetScan.sources.some(s=>s.id==="x")?"本次包含 X 搜索。":"本次自动巡检未搜索 X，团队帖另行核对。";
    $("leads").append(element("p",status+"本次匹配 "+resetScan.candidates.length+" 条，尚待核对 "+leads.length+" 条。","info"));
    for(const e of leads) {
      const row=element("p","","info");
      row.append("待核对 · "+resetClock.names[e.service]+"　",link(e.title||e.reason,e.url),"　未计入重置");
      $("leads").append(row);
    }
  }

  $("theme").value=document.documentElement.dataset.theme;
  $("theme").onchange=()=>{
    document.documentElement.dataset.theme=$("theme").value;
    try {localStorage.setItem("ainav-theme",$("theme").value);} catch {}
  };
  $("controls").hidden=$("clear").hidden=!enabled;
  $("policy").textContent=enabled ?
    "点击同步时直接向 AI HOT 读取所选平台近 7 天的更新和仍在跟踪的预告。自动检查仅在当前标签页可见时运行，每个平台至少间隔 10 分钟，遇到限流会延后。公告在此浏览器暂存最多 24 小时。":
    "下方链接可前往 AI HOT 交叉查看。公开版不从该站同步数据。";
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
    $("links").append(link(s.name,s.url));
  }

  function showTimer() {
    const {id,name}=selected;
    const now=Date.now(), entry=times[id];
    showPublic(id,now);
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
  let rendered="";
  function showPublic(id,now) {
    const news=resetLedger.summary(id,now);
    const key=[id,news.past,news.upcoming,news.stale].join("/");
    if (rendered===key) return;
    rendered=key;
    $("ledger-title").textContent=selected.name+" · 本站记录";
    $("checked").textContent=resetLedger.bj(Date.parse(resetLedger.checked))+" 核对"+(news.stale?" · 历史快照":"");
    $("last-public").textContent=news.past;
    $("next-public").textContent=news.upcoming;
    const tags={credit:"手动重置卡",reset:"团队公告",report:"有用户反馈到账",pending:"发放待核实"};
    $("history").replaceChildren(...resetLedger.activity[id].map(e=>{
      const isPreview=e.kind==="preview";
      const tag=isPreview?(Date.parse(e.end)>now?"预告 · 日期推算":"预告已过 · 待核实"):tags[e.kind];
      const row=element("article","");
      const head=element("div","","event-top");
      head.append(element("b",tag,e.kind==="reset"?"done":""),element("span",isPreview?resetLedger.windowText(e):e.day));
      const links=element("div","","actions");
      links.append(link(e.author+" 原文",e.url));
      if(e.corroboration) links.append(link("交叉核对",e.corroboration));
      row.append(head,element("p",e.note),links);
      return row;
    }));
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
    const title=element("h3",event.title);
    const kind=event.type==="reset_credit"?"重置卡":"自动重置";
    const top=element("div","","event-top");
    top.append(element("b",label[event.phase]||"待核实",event.phase==="completed"?"done":""),element("span",kind));
    if(event.time) top.append(element("span",format(event.time)+" 更新"));
    item.append(top,title);
    if(event.scope) item.append(element("p",event.scope));
    if(event.schedule) item.append(element("p",event.schedule));
    const links=element("div","","actions");
    links.append(link("AI HOT 记录",event.url));
    if(event.originalUrl) links.append(link("原始消息",event.originalUrl));
    item.append(links);
    return item;
  }
  function display() {
    const {id,name,url}=selected;
    const data=peek(id), failed=errors.get(id), status=$("status");
    const checking=busy.has(id);
    $("title").textContent=name+" 重置公告";
    $("origin").href=url;
    $("events").replaceChildren();
    $("more").hidden=true;
    status.replaceChildren();
    if(checking) status.append(element("p","正在核对近期更新…"));
    else if(failed) status.append(element("p",failed.message+(data?" 下方为上次同步的缓存。":""),"warning"));
    if(data) {
      const events=[...data.events].sort((a,b)=>(Date.parse(b.time)||0)-(Date.parse(a.time)||0));
      status.append(element("p","本机同步 "+format(data.fetchedAt)+(data.checkedAt?" · 来源核对 "+format(data.checkedAt):"")+" · 北京时间"));
      if(!events.length) status.append(element("p","所选平台近期没有公开记录。"));
      $("events").replaceChildren(...events.slice(0,limit).map(eventView));
      $("more").hidden=events.length<=limit;
    } else if (!checking) {
      const blank=element("div","","guide");
      blank.append(element("h3",enabled?"查看最近七天的变化":"去原站查看最新进展"),
        element("p",enabled?"同步后可在这里查看适用套餐、预告时段和分批进度。只同步当前选中的平台。":"查看预告时先确认适用套餐和发放范围。若公告涉及重置卡，进入账户检查是否需要手动使用。"),
        link("查看 "+name+" 公告",url));
      $("events").append(blank);
    }
    updateControls();
  }
  function updateControls() {
    if(!enabled) return;
    const id=selected.id;
    const nextAt=errors.get(id)?.nextAt || peek(id)?.nextAt || 0;
    const waiting=nextAt>Date.now();
    $("sync").disabled=busy.has(id)||waiting;
    $("gate").textContent=waiting ? "下次可同步 "+format(nextAt)+"（北京时间）" : "仅请求所选平台，至少间隔 10 分钟。";
    if(!waiting && !busy.has(id) && $("poll").checked && !document.hidden && $("controls").closest("details").open) sync();
  }
  async function sync() {
    const id=selected.id, task=version;
    if(!enabled || busy.has(id)) return;
    busy.add(id);
    display();
    try {
      await load(id);
      if(task===version) errors.delete(id);
    } catch(e) {
      if(task===version) errors.set(id,{message:e.message,nextAt:e.nextAt || Date.now()+600000});
    } finally {
      busy.delete(id);
      if(id===selected.id) display();
    }
  }
  function selectService() {
    limit=5;
    for(const b of $("services").children)b.setAttribute("aria-pressed",String(b.dataset.service===selected.id));
    restoreTimer();
    display();
  }
  $("more").onclick=()=>{limit+=10;display();};
  $("poll").onchange=updateControls;
  $("sync").onclick=sync;
  $("clear").onclick=()=>{
    ++version;
    $("poll").checked=false;
    resetFeed.clear();
    errors.clear();
    limit=5;
    display();
    $("status").textContent="公告缓存已清除。个人提醒保留，接口访问间隔仍适用。";
  };
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){showTimer();display();}});
  setInterval(()=>{if(!document.hidden)showTimer();},1000);
  setInterval(()=>{if(!document.hidden)updateControls();},10000);
  selected=services.find(s=>s.id===location.hash.slice(1))||selected;
  selectService();
})();
