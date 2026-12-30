// https://aihot.news/agent?tab=api · https://aihot.news/openapi-v1.json
// Public display is scoped to the two authorized pages on aiv123.com.
(function () {
  "use strict";
  const pages = new Set(["/", "/index.html", "/resets.html"]);
  const ORIGIN = "https://aihot.news";
  const INTERVAL = 10 * 60 * 1000;
  const HOUR = 60 * 60 * 1000;
  const TTL = 24 * HOUR;
  const PREFIX = "ainav:reset-feed:1:";
  const services = Object.freeze([
    ["codex", "Codex"], ["antigravity", "Antigravity"], ["claude", "Claude"],
    ["grok-bot", "Grok Bot"], ["minimax", "MiniMax"]
  ].map(([id, name]) => Object.freeze({ id, name, url: ORIGIN + "/" + id + "-reset" })));
  const service = id => services.find(s => s.id === id);
  const phases = new Set(["announced", "in_progress", "mostly", "received", "completed", "unverified", "confirmed"]);

  function safeText(value, limit = 180) {
    return typeof value === "string" ? value.replace(/[<>\u0000-\u001f\u007f\u202a-\u202e]/g, "").trim().slice(0, limit) : "";
  }
  function iso(value) {
    return typeof value === "string" && /^\d{4}-\d\d-\d\dT.+(?:Z|[+-]\d\d:\d\d)$/.test(value)
      && Number.isFinite(Date.parse(value)) ? value : null;
  }
  function safeLink(value, fallback = "") {
    try {
      const link = new URL(value);
      if (link.username || link.password || link.protocol !== "https:") return fallback;
      if (fallback) return link.origin === ORIGIN ? link.href : fallback;
      if (["x.com", "twitter.com", "www.x.com", "www.twitter.com"].includes(link.host)
          && /^\/[\w]+\/status\/\d+\/?$/.test(link.pathname)) return link.origin + link.pathname;
    } catch { /* No valid source link. */ }
    return fallback;
  }
  function day(value) {
    return typeof value==="string" && /^\d{4}-\d\d-\d\d$/.test(value) &&
      Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value ? value : null;
  }
  const bj = ms=>new Date(ms+28800000).toISOString().slice(0,16).replace("T"," ").replaceAll("-","/");
  function normalize(event, source, cached = false) {
    if (!event || !safeText(event.id) || !["direct_reset", "reset_credit"].includes(event.type)) return null;
    const p = event.presentation;
    // A passed deadline is never proof of a completed reset. Ignore "estimate".
    const phase = cached ? event.phase : (p?.phase ?? event.status);
    const title = safeText(cached ? event.title : event.displayLabel, 64);
    const receipt = p?.receipt;
    const timing = cached ? event : {
      day: event.occurredOn, received: receipt?.day,
      from: receipt?.observed?.from, through: receipt?.observed?.through,
      confirmed: event.confirmedAt, started: p?.startedAt, reported: p?.reportedAt || event.createdAt,
      start: event.schedule?.from, end: event.schedule?.through, precision: event.schedule?.precision,
      expired: p?.expired, unclear: p?.formUnclear, inferred: p?.timeInferred,
      headline: event.title
    };
    const detail = {};
    for (const k of ["day","received"]) if (day(timing[k])) detail[k]=timing[k];
    for (const k of ["from","through","confirmed","started","reported","start","end"]) {
      if (iso(timing[k])) detail[k]=timing[k];
    }
    for (const k of ["expired","unclear","inferred"]) if (timing[k]===true) detail[k]=true;
    if (safeText(timing.headline)) detail.headline=safeText(timing.headline,120);
    if (safeText(timing.precision)) detail.precision=safeText(timing.precision,30);
    return {
      ...detail, id: safeText(event.id), type: event.type,
      title: title || (event.type === "reset_credit" ? "发放重置卡" : "额度重置"),
      phase: phases.has(phase) ? phase : "unverified",
      scope: safeText(p?.scopeLabel) || safeText(event.scope) || safeText(p?.audienceZh),
      time: iso(cached ? event.time : event.updatedAt),
      schedule: safeText(cached ? event.schedule : event.schedule?.label),
      url: safeLink(event.url, source.url),
      originalUrl: safeLink(cached ? event.originalUrl : event.posts?.[0]?.url)
    };
  }
  const plus8 = "+08:00";
  const timestamp = value => Date.parse(value) || 0;
  function when(e) {
    const d=e.received || e.day;
    return timestamp(e.through) || (d ? timestamp(d+"T00:00:00"+plus8) : 0)
      || timestamp(e.confirmed) || timestamp(e.started) || timestamp(e.reported);
  }
  function receiptText(e) {
    if (!e.through || !e.from || timestamp(e.from)>timestamp(e.through)) return "";
    const start=bj(timestamp(e.from)), end=bj(timestamp(e.through));
    if(start===end) return start;
    return start+"–"+end.slice(start.slice(0,10)===end.slice(0,10)?11:0);
  }
  function summary(events, now=Date.now(), en=false) {
    const direct=events.filter(e=>e.type==="direct_reset"&&!e.unclear);
    const proven=direct.filter(e=>e.phase!=="unverified" && e.phase!=="announced" &&
      (e.received || e.day || e.through ||
        (["completed","received","mostly","confirmed"].includes(e.phase)&&e.confirmed))
      && when(e)>0 && when(e)<=now);
    const last=proven.sort((a,b)=>when(b)-when(a))[0];
    let past=en?"No confirmed reset on file":"暂无已核实记录";
    if(last){
      const date=bj(when(last)).slice(0,10);
      const label=last.phase==="completed"?(en?"completed":"已完成"):
        last.phase==="mostly"?(en?"mostly received":"多数到账"):
        last.received || last.through || last.phase==="received" ? (en?"some received":"部分到账"):
        (en?"confirmed":"已确认");
      past=date.slice(date.slice(0,4)===bj(now).slice(0,4)?5:0)+" · "+label;
    }
    // Use the announcement window, never a model estimate or a card's expiry.
    const next=direct.filter(e=>!e.expired && !e.received && !e.day && !e.through &&
      (e.phase==="announced" || e.phase==="in_progress") &&
      timestamp(e.end || e.start)>now && (!e.end || timestamp(e.start)<=timestamp(e.end)))
      .sort((a,b)=>timestamp(a.start||a.end)-timestamp(b.start||b.end))[0];
    let upcoming=en?"No upcoming notice":"暂无有效预告";
    if(next){
      const start=timestamp(next.start), end=timestamp(next.end);
      const startText=start?bj(start).slice(5):"";
      const endText=end?bj(end).slice(5):"";
      upcoming=next.precision==="deadline" && end ?
        (en?"By "+endText:endText+" 前") :
        start && end && start<end ? startText+"–"+endText.slice(startText.slice(0,5)===endText.slice(0,5)?6:0) :
        startText||endText;
      if(next.inferred || next.precision==="approximate")upcoming=(en?"~ ":"约 ")+upcoming;
    }
    return {last,next,past,upcoming};
  }

  function failure(message, nextAt) {
    return Object.assign(new Error(message), { nextAt });
  }
  function retryDelay(header, now) {
    if (!header) return 0;
    if (/^\d+$/.test(header)) return Number(header) * 1000;
    return Math.max(0, (Date.parse(header) || 0) - now);
  }

  function createFeed(env, now = Date.now) {
    const { protocol, hostname, origin, pathname } = env.location;
    const authorized = origin === "https://aiv123.com" && pages.has(pathname);
    const enabled = protocol === "file:" || (["http:", "https:"].includes(protocol)
      && (authorized || ["localhost", "127.0.0.1", "[::1]"].includes(hostname)));
    const pending = new Map(), memory = new Map();
    let generation = 0;
    // file: storage can be unavailable. Keep the same cooldown in this tab.
    let storage;
    try { storage = env.localStorage; } catch {}
    function read(key) {
      if (storage) {
        try { return JSON.parse(storage.getItem(PREFIX + key)); }
        catch { /* Corrupt or inaccessible local entry. */ }
      }
      return memory.get(key);
    }
    function write(key, value) {
      if (value === null) memory.delete(key);
      else memory.set(key, value);
      try {
        if (value === null) storage?.removeItem(PREFIX + key);
        else storage?.setItem(PREFIX + key, JSON.stringify(value));
      } catch { storage = null; }
    }
    function clear() {
      generation++;
      // Quota gates are intentionally separate from the replaceable snapshots.
      for (const s of services) write(s.id, null);
    }
    const next = id => Math.max(Number(read("blocked")) || 0, Number(read("next:" + id)) || 0);
    function snapshot(s) {
      const raw = read(s.id);
      if (!raw) return null;
      if (raw.format!==2 || !Array.isArray(raw.events) || !Number.isFinite(raw.fetchedAt) || raw.fetchedAt + TTL <= now()
          || typeof raw.revision !== "string" || !raw.revision) {
        write(s.id, null);
        return null;
      }
      return {
        revision: raw.revision, delayed: raw.delayed===true, etag: safeText(raw.etag, 512),
        checkedAt: iso(raw.checkedAt), fetchedAt: raw.fetchedAt,
        events: raw.events.map(e => normalize(e, s, true)).filter(Boolean)
      };
    }
    function peek(id) {
      const data = enabled && service(id) && snapshot(service(id));
      if (!data) return null;
      return { checkedAt: data.checkedAt, delayed:data.delayed, fetchedAt: data.fetchedAt, nextAt: next(id), events: data.events };
    }
    async function poll(s, token) {
      const { id } = s;
      const old = snapshot(s);
      if (next(id) > now()) {
        if (old && now() - old.fetchedAt < INTERVAL) return peek(id);
        throw failure("请等到下次可同步时间，或直接查看原站。", next(id));
      }
      const gate = "next:" + id;
      write(gate, now() + INTERVAL);
      function ensureActive() {
        if (generation !== token) throw failure("缓存已清除，本次同步已取消。", next(id));
      }
      async function request(part, etag) {
        let response;
        try {
          // Browser supplies Accept-Encoding. No cookies, identifiers or referrer.
          response = await env.fetch(ORIGIN + "/api/v1/" + id + "-resets/" + part, {
            headers: etag ? { "If-None-Match": etag } : {},
            credentials: "omit", referrerPolicy: "no-referrer", redirect: "error",
            cache: "no-store", signal: AbortSignal.timeout(15000)
          });
        } catch {
          // Some edge denials hide the HTTP status from cross-origin clients.
          write("blocked", Math.max(next(id), now() + HOUR));
          throw failure("暂时无法连接 AIHOT，请稍后重试或查看原站。", next(id));
        }
        const code = response.status;
        const age = Number(response.headers.get("Cache-Control")?.match(/\bmax-age=(\d+)/i)?.[1]) || 0;
        const delay = retryDelay(response.headers.get("Retry-After"), now());
        write(gate, Math.max(next(id), now() + Math.max(INTERVAL, age * 1000, delay)));
        if (code === 429 || code === 566 || code === 567) {
          write("blocked", Math.max(next(id), now() + (code === 429 ? INTERVAL : HOUR)));
          throw failure("AIHOT 暂停了本次访问，请稍后再试。", next(id));
        }
        if (code === 304 && etag) return null;
        if (!response.ok) {
          if (code >= 500) {
            const count = Math.min(5, (Number(read("errors:" + id)) || 0) + 1);
            write("errors:" + id, count);
            write(gate, Math.max(next(id), now() + INTERVAL * 2 ** (count - 1)));
          }
          throw failure("AIHOT 请求未成功（" + code + "），请稍后重试。", next(id));
        }
        let data;
        try { data = await response.json(); } catch {}
        if (!data || String(data.schemaVersion) !== "1" || typeof data.revision !== "string" || !data.revision) {
          throw failure("AIHOT 数据格式异常，请查看原站。", next(id));
        }
        return { data, etag: response.headers.get("ETag") };
      }
      const status = await request("status", old?.etag);
      ensureActive();
      if (status && status.data.product !== id) throw failure("平台信息不匹配，请查看原站。", next(id));
      let data = old;
      if (status && status.data.revision !== old?.revision) {
        // A revision change can mean a correction or withdrawal, even an empty list.
        write(id, null);
        const { data: recent } = await request("recent");
        ensureActive();
        if ((recent.product && recent.product!==id) || recent.revision !== status.data.revision || recent.timezone !== "Asia/Shanghai" || !Array.isArray(recent.events)) {
          throw failure("近期记录与版本信息暂未同步，请稍后重试。", next(id));
        }
        data = {
          revision: recent.revision, checkedAt: iso(recent.checkedAt),
          delayed: Boolean(recent.outage || (recent.monitor?.status && recent.monitor.status!=="healthy")),
          events: recent.events.map(e => normalize(e, s)).filter(Boolean)
        };
      }
      write("errors:" + id, null);
      write(id, { ...data, format:2, etag: status ? status.etag : old.etag, fetchedAt: now() });
      return peek(id);
    }
    async function load(id) {
      if (!enabled) throw new Error("当前站点未启用 AIHOT 同步，请查看原站。");
      const s = service(id);
      if (!s) throw new Error("未知的重置监控平台。");
      if (!pending.has(id)) pending.set(id, poll(s, generation).finally(() => pending.delete(id)));
      return pending.get(id);
    }
    // Production Pages bundles only selected notice fields, never post bodies.
    // Revalidate the first-party page while visible without contacting AI HOT.
    const marker='<script type="application/json" id="reset-snapshot">';
    let published=env.document?.getElementById?.("reset-snapshot")?.textContent;
    let publication, refreshing, lastRead=now();
    try { if(published) publication=JSON.parse(published); } catch {}
    function watchPublished(id,render,page) {
      const delay=page==="home"?HOUR:HOUR/2,doc=env.document;
      let stop=false,timer,error="";
      function show() {
        if(stop)return;
        const row=publication?.entries?.[id], t=now();
        const valid=row && Number.isFinite(row.fetchedAt) && row.fetchedAt<=t+600000 &&
          row.fetchedAt+TTL>t && Array.isArray(row.events);
        const data=valid?{fetchedAt:row.fetchedAt,checkedAt:iso(row.checkedAt),
          delayed:!!row.delayed||publication.failed?.includes(id)||t-row.fetchedAt>7*HOUR,
          events:row.events.map(e=>normalize(e,service(id),true)).filter(Boolean)}:null;
        const nextAt=lastRead+delay;
        render({id,data,enabled:false,published:true,nextAt,error:error||(!data?"暂时没有可用的站点同步记录，请查看原站。":"")});
        env.clearTimeout(timer);
        if(!doc.hidden)timer=env.setTimeout(check,Math.max(1000,Math.min(nextAt,valid?row.fetchedAt+TTL:Infinity)-t+80));
      }
      async function check() {
        if(stop||doc.hidden)return;
        if(now()-lastRead>=delay){
          if(!refreshing)refreshing=(async()=>{
            try {
              const response=await env.fetch("/resets.html",{cache:"no-cache",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(15000)});
              if(!response.ok)throw Error();
              const raw=(await response.text()).split(marker)[1]?.split("</script>")[0];
              const fresh=JSON.parse(raw);
              if(!fresh.entries||!Number.isFinite(fresh.at))throw Error();
              if(!publication||fresh.at>=publication.at)publication=fresh;
              return "";
            }catch{return "暂时无法更新站点记录。";}
            finally{lastRead=now();refreshing=null;}
          })();
          error=await refreshing;
        }
        show();
      }
      doc.addEventListener("visibilitychange",check);
      env.addEventListener("pageshow",check);
      check();
      return ()=>{stop=true;env.clearTimeout(timer);doc.removeEventListener("visibilitychange",check);env.removeEventListener("pageshow",check);};
    }
    // Only the selected platform is active. Two tabs share cache and cooldown.
    function watch(id, render, page="monitor") {
      if(authorized && env.document) return watchPublished(id,render,page);
      const period=page==="home" ? HOUR : HOUR/2;
      const due=data=>Math.max(next(id), data ? data.fetchedAt+period : 0, retryAt);
      let retryAt=0;
      const doc=env.document;
      let stopped=false, loading=false, error="", timer;
      function publish(){
        if(stopped)return;
        const data=peek(id);
        const nextAt=due(data);
        render({id,data,loading,error,nextAt,enabled});
        env.clearTimeout(timer);
        if(!enabled || doc.hidden || loading || stopped)return;
        const expiry=data ? data.fetchedAt+TTL : Infinity;
        timer=env.setTimeout(check, Math.max(1000,Math.min(nextAt,expiry)-now()+50));
      }
      async function check(){
        if(stopped)return;
        if(!enabled || loading || doc.hidden || due(peek(id))>now()){publish();return;}
        loading=true;
        error="";
        publish();
        try {
          const task=()=>!stopped && !doc.hidden && due(peek(id))<=now() ? load(id) : null;
          if(env.navigator?.locks?.request) await env.navigator.locks.request(PREFIX+id,task);
          else await task();
        }catch(e){error=e.message;retryAt=now()+period;}
        finally{loading=false;publish();}
      }
      function changed(evt){
        if(!evt.key || evt.key===PREFIX+id){error="";retryAt=0;check();}
        else if(evt.key===PREFIX+"blocked" || evt.key===PREFIX+"next:"+id)publish();
      }
      env.addEventListener("storage",changed);
      doc.addEventListener("visibilitychange",check);
      env.addEventListener("pageshow",check);
      check();
      return ()=>{
        stopped=true;
        env.clearTimeout(timer);
        env.removeEventListener("storage",changed);
        doc.removeEventListener("visibilitychange",check);
        env.removeEventListener("pageshow",check);
      };
    }
    return Object.freeze({ enabled, services, load, peek, clear, watch, summary, bj, when, receiptText });
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { createFeed, summary, when, receiptText };
  else window.resetFeed = createFeed(window);
})();
