const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync,existsSync} = require("node:fs");
const path = require("node:path");
const clock = require("../reset-clock.js");
const read = name => readFileSync(path.join(__dirname,"..",name),"utf8");
const now = Date.parse("2026-12-30T08:00:00Z");

test("nearest upcoming service beats elapsed and deleted reminders", () => {
  const store=new Map();
  const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:storage});
  try {
    clock.set("codex",now+60000,now);
    clock.set("claude",now+90000,now);
    assert.equal(clock.next(clock.read(),now)[0],"codex");
    assert.equal(clock.next(clock.read(),now+61000)[0],"claude");
    assert.throws(()=>clock.set("minimax",now,now));
    assert.throws(()=>clock.set("__proto__",now+5000,now));
    clock.set("claude",null,now);
    assert.equal(clock.next(clock.read(),now+91000)[0],"codex");
    store.set(clock.key,"broken");
    assert.deepEqual(clock.read(),{});
  } finally {
    if(descriptor)Object.defineProperty(globalThis,"localStorage",descriptor);
    else delete globalThis.localStorage;
  }
});

test("countdown expiry makes no claim of a platform reset", () => {
  assert.equal(clock.left(now+86401234,now),"1 天 00:00:02");
  assert.equal(clock.left(now,now),"到点待核对");
  assert.equal(clock.left(now-10000,now,true),"Check account");
  assert.equal(Date.parse(clock.localInput(now)),now);
});

test("calendar export contains an absolute UTC reminder only for a future deadline", () => {
  const entry=clock.calendar("grok-bot",now+300000,now);
  assert.match(entry,/DTSTART:20261230T080500Z\r\n/);
  assert.match(entry,/DTEND:20261230T081500Z/);
  assert.match(entry,/BEGIN:VALARM/);
  assert.match(entry,/Grok Bot/);
  assert.throws(()=>clock.calendar("codex",now-1,now));
});

test("published entry points share the feed while keeping personal reminders", () => {
  for(const name of ["index.html","free-tier.html","plan-nav.js","sitemap.xml"]) assert.match(read(name),/resets\.html/);
  assert.match(read("index.html"),/reset-clock\.js/);
  for(const name of ["index.html","resets.html","build-html-data.js"]){
    const html=read(name);
    assert.match(html,/reset-feed\.js/);
    assert.doesNotMatch(html,/reset-ledger\.js|reset-scan\.js|resetNews/);
    assert.ok(html.indexOf("reset-feed.js")<html.indexOf("reset-clock.js"));
  }
  for(const name of ["image","frame","voice","studio","compute"]) assert.ok(existsSync(path.join(__dirname,"..","art",name+".jpg")));
});
