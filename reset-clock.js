// Personal deadlines come only from times the visitor enters on their device.
const resetClock = (() => {
  const key = "ainav-reset-times-v1";
  const format = n => String(n).padStart(2,"0");
  const names = {codex:"Codex",claude:"Claude",antigravity:"Antigravity","grok-bot":"Grok Bot",minimax:"MiniMax"};
  function read() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    const result = {};
    for(const id of Object.keys(names)) {
      const entry=saved?.[id];
      if(Number.isFinite(entry?.start) && entry.start>0 && Number.isFinite(entry?.end) &&
         entry.end>entry.start && entry.end<8640000000000000) result[id]=entry;
    }
    return result;
  }
  function set(id,end,now=Date.now()) {
    if(!Object.hasOwn(names,id) || (end!==null && (!Number.isFinite(end) || end<=now))) throw Error("请选择将来的时间。");
    const saved=read();
    if(end===null) delete saved[id];
    else saved[id]={start:now,end};
    try {localStorage.setItem(key,JSON.stringify(saved));}
    catch {throw Error("此浏览器无法保存提醒。请允许本站使用本地存储后重试。");}
  }
  const localInput = ms => {
    const d = new Date(ms);
    return `${d.getFullYear()}-${format(d.getMonth()+1)}-${format(d.getDate())}T${format(d.getHours())}:${format(d.getMinutes())}`;
  };
  function left(end,now=Date.now(),en=false) {
    const seconds=Math.ceil((end-now)/1000);
    if(seconds<=0) return en ? "Check account" : "到点待核对";
    const days=Math.floor(seconds/86400);
    return (days ? days+(en?"d ":" 天 ") : "") + [Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(format).join(":");
  }
  function next(saved,now=Date.now()) {
    const entries=Object.entries(saved).sort((a,b)=>a[1].end-b[1].end);
    return entries.find(([,v])=>v.end>now) || entries.at(-1);
  }
  function calendar(id,end,now=Date.now()) {
    if(!Object.hasOwn(names,id) || !(end>now)) throw Error("请先设置未来的提醒时间。");
    const utc = ms => new Date(ms).toISOString().replace(/[-:]/g,"").replace(/\.\d+Z$/,"Z");
    return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//AINav//Personal reminder//ZH","BEGIN:VEVENT",
      "UID:"+id+"-"+end+"@aiv123.com","DTSTAMP:"+utc(now),"DTSTART:"+utc(end),"DTEND:"+utc(end+600000),
      "SUMMARY:核对 "+names[id]+" 账户额度","BEGIN:VALARM","ACTION:DISPLAY","TRIGGER:PT0S",
      "DESCRIPTION:请打开账户查看额度","END:VALARM","END:VEVENT","END:VCALENDAR",""].join("\r\n");
  }
  return {names,key,read,set,localInput,left,next,calendar};
})();
if (typeof module !== "undefined") module.exports=resetClock;
else {
  const badge=document.getElementById("reset-preview");
  if (badge) {
    let saved=resetClock.read(), feed={loading:true};
    function update() {
      const now=Date.now(), entry=resetClock.next(saved,now);
      const en=document.documentElement.lang==="en";
      const news=feed.data && resetFeed.summary(feed.data.events,now,en);
      const empty=feed.loading?(en?"Syncing…":"同步中…"):(en?"View source":"查看原站");
      const cached=feed.data && (feed.error || now>feed.nextAt+60000);
      const origin="AI HOT · "+(en?"UTC+8":"北京时间");
      const warning=cached?(en?" · cached":" · 缓存"):feed.data?.delayed?(en?" · delayed":" · 延迟"):"";
      const write=(id,value)=>{
        const el=document.getElementById(id);
        if (el.textContent!==value) el.textContent=value;
      };
      write("reset-zone",origin+warning);
      write("reset-last",(en?"Last　":"最近重置　")+(news?.past||empty));
      write("reset-next",(en?"Next　":"下次预告　")+(news?.upcoming||empty));
      badge.hidden=!entry;
      if (entry) write("reset-preview",(en?"Mine · ":"我的提醒 · ")+resetClock.names[entry[0]]+" "+resetClock.left(entry[1].end,now,en));
    }
    function refresh(){ saved=resetClock.read(); update(); }
    badge.addEventListener("click",e=>{
      const entry=resetClock.next(saved);
      if(!entry)return;
      e.preventDefault();
      location.href="resets.html?service="+entry[0];
    });
    resetFeed.watch("codex",snapshot=>{feed=snapshot;update();},"home");
    addEventListener("storage",refresh);
    addEventListener("pageshow",refresh);
    addEventListener("focus",refresh);
    new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
    setInterval(()=>{if(!document.hidden)update();},1000);
  }
}
