const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const path = require("node:path");
const {profiles} = require("../local-hardware-data.js");
const {benchmark,host,example} = require("../local-capacity.js");
const {initial,estimate,packages,lineup} = require("../local-plans.js");

test("all comparison rows have a price policy and a named source for their speed", () => {
  for(const g of profiles) {
    const [lo,hi] = host(g.id);
    if(g.price) assert.ok(hi>lo && lo>g.price);
    else assert.equal(lo+hi,0);
    const ref = example(g.id,"fasth3","video");
    assert.ok(ref.name && ref.short && ref.text && new URL(ref.url).protocol==="https:");
    assert.equal(ref.alternate, !benchmark[g.id+"/fasth3"]);
  }
  assert.equal(example("3090","fasth3","video").name,"H3 · pi-H3");
  assert.equal(example("5060ti","fasth3","video").alternate,false);
  assert.equal(example("3060","sdxl","image").alternate,true);
  assert.equal(example("cpu","gemma4","vision").alternate,true);
  assert.equal(example("cpu","gemma4","text").alternate,false);
});

test("service presets have runnable order estimates and active hardware", () => {
  for(const p of packages) {
    const s=initial(p.id), q=estimate(s);
    assert.equal(s.plan.id,p.id);
    assert.deepEqual(new Set(q.fleet.map(n=>n.gpu)),new Set(p.nodes));
    assert.ok(q.daily>0 && q.daily<=q.human && q.daily<=q.machine);
    assert.ok(q.cost[0]>0 && q.cost[1]>=q.cost[0]);
    for (const t of Object.values(s.steps)) assert.ok(t.ref.url && t.rate>0);
  }
  const q=estimate(initial("subtitles"));
  assert.deepEqual(q.total,[0,0]);
  assert.equal(q.perDay,"180 分钟录音转写");
  assert.match(estimate(initial("voice")).perDay,/93 分钟配音/);
});

test("one GPU executes the whole order sequentially, hardware is bought only once", () => {
  const s=initial("solo"), q=estimate(s);
  assert.deepEqual(q.total,[10100,11600]);
  const seconds=(500/82.2+6*2.85+3*145+15*1.88)*2;
  assert.ok(Math.abs(q.fleet[0].seconds-seconds)<1e-6);
  assert.equal(q.daily,22);
  assert.match(q.perDay,/132 张图.*共 5 分钟 30 秒.*5 分钟 30 秒配音/);
  assert.ok(Math.abs(q.electric-seconds/3600*0.32*0.6)<1e-10);
  assert.equal(q.labor,15);
  assert.equal(q.cost[0],10100/300+q.electric+15);
  s.nodes["5060ti"].count=2;
  const more=estimate(s);
  assert.equal(more.daily,24);
  assert.equal(more.electric,q.electric);
  assert.equal(more.bottleneck,"人工剪辑与复核");
});

test("OPC selects per-device Qwen4 quants and four-step FLUX.2 with dedicated timings", () => {
  for(const [device,quant,speed] of [["v16","qwen4",77.8],["3060","qwen4iq",36.4],["5060ti","qwen4xl",82.2]]) {
    assert.equal(lineup[device].roles.copy,quant);
    assert.equal(benchmark[device+"/"+quant].tps,speed);
  }
  const photo = initial("photo"), solo = initial("solo");
  assert.equal(photo.steps.copy.ref,benchmark["3060/qwen4iq"]);
  assert.equal(solo.steps.copy.ref,benchmark["5060ti/qwen4xl"]);
  assert.equal(photo.steps.image.ref,benchmark["3060/klein"]);
  assert.equal(solo.steps.image.ref,benchmark["5060ti/klein"]);
  assert.equal(photo.steps.image.rate,6.7);
  assert.equal(solo.steps.image.rate,2.85);
  assert.match(photo.steps.image.ref.text,/BF16/);
  assert.match(solo.steps.image.ref.text,/FP8/);
});

test("pooled machines use the slowest queue and separate shared purchases", () => {
  const s=initial("pool"), q=estimate(s);
  assert.deepEqual(q.total,[21100,26300]);
  assert.equal(q.daily,23);
  s.nodes.v16.owned=1;
  s.nodes["5060ti"].price=4950;
  s.settings.extra=0;
  assert.deepEqual(estimate(s).total,[10950,12350]);
  s.steps.image.amount=0;
  assert.deepEqual(estimate(s).total,[4950,4950]);
  s.steps.asr.amount=30;
  assert.equal(estimate(s).daily,6);
  for(const n of Object.values(s.nodes)) n.owned=n.count;
  assert.deepEqual(estimate(s).total,[0,0]);
  assert.ok(estimate(s).electric>0);
});

test("the podcast bundle includes five tasks on two hosts with a CPU speed assumption", () => {
  const s=initial("interview"), q=estimate(s);
  assert.deepEqual(q.total,[14500,18300]);
  assert.equal(q.quantity,2);
  assert.equal(q.fleet.flatMap(n=>n.tasks).length,5);
  assert.equal(s.steps.asr.rate,60);
  assert.equal(q.daily,5);
  s.steps.asr.rate=120;
  assert.equal(estimate(s).daily,2);
});

test("blank, impossible or fractional fields do not silently produce a quotation", () => {
  for (const [key,value] of [["yield",0],["hours",25],["review",NaN],["goal",1.5],["wage",-1]]) {
    const s=initial("solo");
    s.settings[key]=value;
    assert.equal(estimate(s),null);
  }
  const s=initial("solo");
  s.nodes["5060ti"].owned=2;
  assert.equal(estimate(s),null);
  s.nodes["5060ti"].owned=1;
  s.steps.video.amount=100;
  assert.equal(estimate(s).daily,0);
  for(const t of Object.values(s.steps)) t.amount=0;
  assert.equal(estimate(s),null);
});

test("generated entry points expose the planner", () => {
  for (const f of ["index.html","sitemap.xml","plan-nav.js","local-ai.html","local-hardware.html","opc.html"]) {
    assert.match(readFileSync(path.join(__dirname,"..",f),"utf8"),/local-studio\.html/,f);
  }
});
