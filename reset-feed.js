// https://aihot.news/agent?tab=api · https://aihot.news/openapi-v1.json
// Local, private use by default. Only enable public use with the appropriate
// written permission under https://aihot.news/terms. No data is bundled.
(function () {
  "use strict";
  const PUBLIC_SYNC_AUTHORIZED = false;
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
  function normalize(event, source, cached = false) {
    if (!event || !safeText(event.id) || !["direct_reset", "reset_credit"].includes(event.type)) return null;
    const p = event.presentation;
    // A passed deadline is never proof of a completed reset. Ignore "estimate".
    const phase = cached ? event.phase : (p?.phase ?? event.status);
    const title = safeText(cached ? event.title : event.displayLabel, 64);
    return {
      id: safeText(event.id), type: event.type,
      title: title || (event.type === "reset_credit" ? "发放重置卡" : "额度重置"),
      phase: phases.has(phase) ? phase : "unverified",
      scope: safeText(p?.scopeLabel) || safeText(event.scope),
      time: iso(cached ? event.time : event.updatedAt),
      schedule: safeText(cached ? event.schedule : event.schedule?.label),
      url: safeLink(event.url, source.url),
      originalUrl: safeLink(cached ? event.originalUrl : event.posts?.[0]?.url)
    };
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
    const { protocol, hostname } = env.location;
    const enabled = protocol === "file:" || (["http:", "https:"].includes(protocol)
      && (PUBLIC_SYNC_AUTHORIZED || ["localhost", "127.0.0.1", "[::1]"].includes(hostname)));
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
      if (!Array.isArray(raw.events) || !Number.isFinite(raw.fetchedAt) || raw.fetchedAt + TTL <= now()
          || typeof raw.revision !== "string" || !raw.revision) {
        write(s.id, null);
        return null;
      }
      return {
        revision: raw.revision, etag: safeText(raw.etag, 512),
        checkedAt: iso(raw.checkedAt), fetchedAt: raw.fetchedAt,
        events: raw.events.map(e => normalize(e, s, true)).filter(Boolean)
      };
    }
    function peek(id) {
      const data = enabled && service(id) && snapshot(service(id));
      if (!data) return null;
      return { checkedAt: data.checkedAt, fetchedAt: data.fetchedAt, nextAt: next(id), events: data.events };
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
        if (recent.revision !== status.data.revision || recent.timezone !== "Asia/Shanghai" || !Array.isArray(recent.events)) {
          throw failure("近期记录与版本信息暂未同步，请稍后重试。", next(id));
        }
        data = {
          revision: recent.revision, checkedAt: iso(recent.checkedAt),
          events: recent.events.map(e => normalize(e, s)).filter(Boolean)
        };
      }
      write("errors:" + id, null);
      write(id, { ...data, etag: status ? status.etag : old.etag, fetchedAt: now() });
      return peek(id);
    }
    async function load(id) {
      if (!enabled) throw new Error("当前站点未启用 AIHOT 同步，请查看原站。");
      const s = service(id);
      if (!s) throw new Error("未知的重置监控平台。");
      if (!pending.has(id)) pending.set(id, poll(s, generation).finally(() => pending.delete(id)));
      return pending.get(id);
    }
    return Object.freeze({ enabled, services, load, peek, clear });
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { createFeed };
  else window.resetFeed = createFeed(window);
})();
