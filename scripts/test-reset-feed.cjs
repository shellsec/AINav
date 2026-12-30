const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createFeed, summary, receiptText } = require("../reset-feed.js");

const minute = 60_000;
const stamp = "2026-05-15T15:12:00+08:00";
const makeEvent = fields => ({
  id: "test", type: "direct_reset", displayLabel: "额度重置", status: "announced",
  updatedAt: stamp, presentation: { phase: "in_progress", scopeLabel: "试用套餐" },
  schedule: { label: "原帖窗口" }, estimate: { label: "估计窗口" },
  posts: [{ url: "https://x.com/example/status/123?s=1", text: "不保存的正文" }],
  url: "https://aihot.news/codex-reset", ...fields
});
const json = (data, headers = {}) => new Response(JSON.stringify({ schemaVersion: 1, ...data }), { headers });
const status = (revision, product = "codex") => json({ product, revision }, { ETag: '"s-' + revision + '"' });
const recent = (revision, events = [makeEvent()]) => json({
  checkedAt: stamp, timezone: "Asia/Shanghai", events, revision
}, { ETag: '"recent-' + revision + '"' });

function fixture(...responses) {
  let time = Date.parse(stamp);
  const calls = [], cache = new Map();
  const env = {
    location: new URL("file:///private/example.html"),
    localStorage: {
      getItem: key => cache.get(key) ?? null,
      setItem: (key, value) => cache.set(key, value),
      removeItem: key => cache.delete(key)
    },
    async fetch(url, options) {
      calls.push({ url, options });
      const next = responses.shift();
      if (next instanceof Error) throw next;
      return next;
    }
  };
  const create = () => createFeed(env, () => time);
  return { env, create, feed: create(), cache, calls, advance: ms => { time += ms; }, now: () => time };
}

test("only the authorized public pages and local origins can use the feed", async () => {
  const f = fixture();
  for (const href of ["https://aiv123.com/elsewhere", "http://aiv123.com/", "https://aiv123.com.evil.test/", "https://localhost.test/", "https://127.0.0.1.example/", "https://example.com/?sync=1"]) {
    f.env.location = new URL(href);
    const feed = f.create();
    assert.equal(feed.enabled, false);
    assert.equal(feed.peek("codex"), null);
    await assert.rejects(feed.load("codex"), /未启用/);
  }
  for (const href of ["https://aiv123.com/", "https://aiv123.com/index.html", "https://aiv123.com/resets.html?service=claude", "file:///demo.html", "http://localhost:8000/", "http://127.0.0.1/", "http://[::1]/"]) {
    f.env.location = new URL(href);
    assert.equal(f.create().enabled, true);
  }
  await assert.rejects(f.feed.load("../../unknown"), /未知/);
  assert.equal(f.calls.length, 0);
});

test("first load fetches only status and recent, coalesces concurrent calls, strips full text", async () => {
  const f = fixture(status("one"), recent("one"));
  const [a, b] = await Promise.all([f.feed.load("codex"), f.feed.load("codex")]);
  assert.deepEqual(a, b);
  assert.deepEqual(a.events[0], {
    id: "test", type: "direct_reset", title: "额度重置", phase: "in_progress", scope: "试用套餐",
    time: stamp, schedule: "原帖窗口", url: "https://aihot.news/codex-reset",
    originalUrl: "https://x.com/example/status/123"
  });
  assert.equal(a.checkedAt, stamp);
  assert.equal(a.fetchedAt, f.now());
  assert.equal(a.nextAt, f.now() + 10 * minute);
  assert.doesNotMatch([...f.cache.values()].join(""), /不保存的正文|估计窗口/);
  assert.deepEqual(await f.create().load("codex"), a);
  assert.deepEqual(f.calls.map(c => c.url), ["status", "recent"].map(op => "https://aihot.news/api/v1/codex-resets/" + op));
  assert.ok(f.calls.every(c => c.options.credentials === "omit" && c.options.referrerPolicy === "no-referrer"));
});

test("304 and unchanged revisions reuse details; a new empty snapshot withdraws previous entries", async () => {
  const f = fixture(status("v1"), recent("v1"), new Response(null, { status: 304 }), status("v1"), status("v2"), recent("v2", []));
  await f.feed.load("codex");
  for (const size of [1, 1, 0]) {
    f.advance(10 * minute);
    const data = await f.feed.load("codex");
    assert.equal(data.events.length, size);
    assert.equal(data.fetchedAt, f.now());
  }
  assert.equal(f.calls.length, 6);
  assert.equal(f.calls[2].options.headers["If-None-Match"], '"s-v1"');
  assert.equal(f.calls[5].options.headers["If-None-Match"], undefined);
  assert.deepEqual(f.feed.peek("codex").events, []);
});

test("never publishes mismatched status and details; retry does not send mismatched ETag", async () => {
  const f = fixture(status("one"), recent("one"), status("two"), recent("one"), status("two"), recent("two", []));
  await f.feed.load("codex");
  f.advance(10 * minute);
  await assert.rejects(f.feed.load("codex"), /版本/);
  assert.equal(f.feed.peek("codex"), null);
  await assert.rejects(f.feed.load("codex"), e => e.nextAt === f.now() + 10 * minute);
  f.advance(10 * minute);
  assert.deepEqual((await f.feed.load("codex")).events, []);
  assert.deepEqual(f.calls[4].options.headers, {});
});

test("only accepted hosts and event shapes survive, no unsupported claim of completion or scope", async () => {
  const f = fixture(status("v1", "grok-bot"), recent("v1", [
    null, makeEvent({ id: "" }), makeEvent({ type: "other" }),
    makeEvent({
      presentation: { phase: "new_phase" }, displayLabel: null, label: "全员重置", type: "reset_credit",
      scope: "<试用>\n", updatedAt: "invalid", url: "javascript:alert(1)", posts: [{ url: "https://x.com.fake.test/user/status/123" }]
    })
  ]));
  const { events } = await f.feed.load("grok-bot");
  assert.equal(events.length, 1);
  assert.equal(events[0].url, "https://aihot.news/grok-bot-reset");
  assert.equal(events[0].originalUrl, "");
  assert.equal(events[0].scope, "试用");
  assert.equal(events[0].title, "发放重置卡");
  assert.equal(events[0].phase, "unverified");
  assert.equal(events[0].time, null);
  assert.equal(f.feed.services.length, 5);
});

test("clear removes queued and cached data, never resets access gates", async () => {
  const f = fixture(status("one"), recent("one"));
  const loading = f.feed.load("codex");
  f.feed.clear();
  await assert.rejects(loading, /已取消/);
  assert.equal(f.feed.peek("codex"), null);
  await assert.rejects(f.create().load("codex"), /下次/);
  assert.equal(f.calls.length, 1);
  const g = fixture(status("one"), recent("one"));
  await g.feed.load("codex");
  g.feed.clear();
  assert.equal(g.create().peek("codex"), null);
  await assert.rejects(g.feed.load("codex"), /下次/);
});

test("429, edge denial and an opaque browser error pause all platforms across page loads", async () => {
  for (const [error, minutes] of [
    [new Response(null, { status: 429, headers: { "Retry-After": "7200" } }), 120],
    [new Response(null, { status: 566 }), 60], [new Response(null, { status: 567 }), 60],
    [new TypeError("Failed to fetch"), 60]
  ]) {
    const f = fixture(error);
    await assert.rejects(f.feed.load("codex"), e => e.nextAt === f.now() + minutes * minute);
    f.feed.clear();
    f.advance(11 * minute);
    await assert.rejects(f.create().load("claude"), /下次/);
    assert.equal(f.calls.length, 1);
  }
});

test("last known details survive a temporary error but expire offline; 5xx backs off", async () => {
  const f = fixture(status("v1"), recent("v1"), new Response(null, { status: 503 }), new Response(null, { status: 500 }));
  await f.feed.load("codex");
  f.advance(10 * minute);
  await assert.rejects(f.feed.load("codex"), /503/);
  assert.equal(f.feed.peek("codex").events.length, 1);
  f.advance(10 * minute);
  await assert.rejects(f.feed.load("codex"), e => e.nextAt === f.now() + 20 * minute);
  f.advance(24 * 60 * minute);
  assert.equal(f.feed.peek("codex"), null);
});

test("works without storage, rejects unexpected payloads and respects long cache headers", async () => {
  const f = fixture(status("one"), recent("one"));
  Object.defineProperty(f.env, "localStorage", { get() { throw new Error("disabled"); } });
  const feed = f.create();
  await feed.load("codex");
  assert.equal(feed.peek("codex").events.length, 1);
  assert.equal((await feed.load("codex")).events.length, 1);
  assert.equal(f.calls.length, 2);
  const bad = fixture(json({ product: "codex" }, { "Cache-Control": "public, max-age=900" }));
  await assert.rejects(bad.feed.load("codex"), e => e.nextAt === bad.now() + 15 * minute && /格式/.test(e.message));
  assert.equal(bad.feed.peek("codex"), null);
});

test("summary uses receipt days, not modification times, cards or past deadlines",async()=>{
  const from="2026-05-15T11:20:00+08:00", through="2026-05-15T11:22:00+08:00";
  const f=fixture(status("one"),recent("one",[
    makeEvent({id:"older",occurredOn:"2026-05-12",presentation:{phase:"completed"}}),
    makeEvent({id:"some",presentation:{phase:"in_progress",expired:true,receipt:{day:"2026-05-15",observed:{from,through}}}}),
    makeEvent({id:"card",type:"reset_credit",occurredOn:"2026-05-15",presentation:{phase:"completed"}}),
    makeEvent({id:"guess",presentation:{phase:"announced"},schedule:{from,through}}),
    makeEvent({id:"unknown",occurredOn:"2026-05-15",presentation:{phase:"completed",formUnclear:true}})
  ]));
  const data=await f.feed.load("codex");
  const news=summary(data.events,f.now());
  assert.equal(news.last.id,"some");
  assert.equal(news.past,"05/15 · 部分到账");
  assert.equal(receiptText(news.last),"2026/05/15 11:20–11:22");
  assert.equal(news.next,undefined);
  assert.equal(summary(data.events.slice(2),f.now()).last,undefined);
  assert.deepEqual(f.create().peek("codex"),data);
});

test("only a future announced window becomes the next reset and expires without a completion",async()=>{
  const end="2026-05-16T10:00:00+08:00";
  const future={presentation:{phase:"announced"},schedule:{precision:"deadline",from:end,through:end}};
  const f=fixture(status("one"),recent("one",[
    makeEvent({...future,id:"expired",presentation:{phase:"announced",expired:true}}),
    makeEvent({...future,id:"card",type:"reset_credit"}),
    makeEvent({...future,id:"real"})
  ]));
  const {events}=await f.feed.load("codex");
  const news=summary(events,f.now());
  assert.equal(news.next.id,"real");
  assert.equal(news.upcoming,"05/16 10:00 前");
  const expired=summary(events,Date.parse(end));
  assert.equal(expired.next,undefined);
  assert.equal(expired.last,undefined);
});

test("visible home and monitor share a cache but check after 60 and 30 minutes respectively",async()=>{
  for(const [page,minutes] of [["home",60],["monitor",30]]){
    const f=fixture(status("v"),recent("v"),new Response(null,{status:304}));
    const env=f.env, doc=new EventTarget(), win=new EventTarget();
    let delay, callback;
    Object.assign(env,{document:doc,addEventListener:win.addEventListener.bind(win),
      removeEventListener:win.removeEventListener.bind(win),setTimeout(cb,ms){delay=ms;callback=cb;},clearTimeout(){}});
    await f.feed.load("codex");
    const updates=[];
    const stop=f.create().watch("codex",e=>updates.push(e),page);
    assert.equal(updates.at(-1).nextAt,f.now()+minutes*minute);
    assert.equal(delay,minutes*minute+50);
    f.advance(minutes*minute);doc.hidden=true;
    await callback();
    assert.equal(f.calls.length,2);
    doc.hidden=false;
    doc.dispatchEvent(new Event("visibilitychange"));
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(f.calls.length,3);
    assert.equal(updates.at(-1).data.fetchedAt,f.now());
    stop();
    f.advance(minutes*minute);
    await callback();
    assert.equal(f.calls.length,3);
  }
});
