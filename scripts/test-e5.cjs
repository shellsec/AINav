const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {offers, estimate, offerDraft} = require("../e5-cases.js");
const file = f => path.resolve(__dirname, "..", f);
const read = f => fs.readFileSync(file(f), "utf8");
const window = {};
vm.runInNewContext(read("e5-results.js"), {window});
const results = window.e5Results;
const base = "studio-examples/e5/";
const close = (left,right) => assert.ok(Math.abs(left-right)<1e-5, left+" vs "+right);

test("CPU case data matches raw timers, 2 package counters and delivered files", () => {
  assert.deepEqual(Object.keys(offers).sort(),["asr","demand","faq","mail","pii"]);
  assert.deepEqual(Object.keys(results).sort(),Object.keys(offers).sort());
  for (const [id,d] of Object.entries(results)) {
    const dir = base+id+"/";
    const run = JSON.parse(read(dir+"run.json"));
    const meter = JSON.parse(read(dir+"energy.json"));
    assert.equal(run.model,d.model);
    assert.ok(run.provider==="CPUExecutionProvider" || run.device==="cpu");
    assert.equal(run.threads,8);
    assert.ok(d.wall>0 && d.packageMWh>0);
    close(d.wall,meter.wallSeconds);
    close(Object.values(d.stages).reduce((a,b)=>a+b),d.wall);
    assert.ok(Object.values(d.stages).every(n=>n>=0));
    assert.equal(meter.beforePWhMs.length,2);
    const energy=meter.afterPWhMs.reduce((n,[value,at],i)=>{
      assert.ok(Math.abs((at-meter.beforePWhMs[i][1])/1000-d.wall)<.4);
      return n+(value-meter.beforePWhMs[i][0])/1e9;
    },0);
    close(d.packageMWh,energy);
    for (const [key,v] of Object.entries(d.stats)) assert.equal(v,(run.overall||run)[key]);
    const archive = fs.readFileSync(file(base+id+".zip"));
    for (const f of ["README.md","energy.json","run.json"]) assert.ok(archive.includes(f));
    if (id==="pii") {
      assert.ok(archive.includes("ledger.csv"));
      assert.ok(!archive.includes("synthetic-audit.csv"));
      assert.doesNotMatch(read(dir+"ledger.csv"),/example\.|202-555|备注|电话|邮箱/);
    }
    assert.doesNotMatch(read(dir+"run.json"),/Users[\\/]|Administrator|api[_-]?key/i);
  }
});

test("public illustrations preserve denominators and cases that failed", () => {
  const {demand,mail,asr,faq,pii} = results;
  assert.equal(demand.chart.length,4);
  close(demand.stats.modelAbs/demand.stats.actual*100,demand.stats.wapePct);
  const pairs=read(base+"demand/predictions.csv").trim().split(/\r?\n/).slice(1).map(s=>s.split(",").slice(-2).map(Number));
  assert.deepEqual([-1,0,1].map(sign=>pairs.filter(([a,b])=>Math.sign(a-b)===sign).length),[44,13,27]);
  assert.equal(mail.chart.length,20);
  assert.equal(mail.chart.filter(v=>v==="fix").length,mail.stats.fn);
  assert.equal(mail.chart.filter(v=>v==="flag").length,mail.stats.combinedFalse);
  assert.equal(asr.chart.reduce((n,r)=>n+r[3],0),asr.stats.edits);
  close(asr.stats.edits/asr.stats.characters,asr.stats.cer);
  assert.equal(faq.stats.total,20);
  assert.equal(faq.chart.length,20-faq.stats.top1);
  assert.ok(faq.chart.every(row=>row[5]>1 && row[5]<=3));
  assert.equal(pii.chart.reduce((n,r)=>n+r[1],0),pii.stats.covered);
  assert.equal(pii.chart.reduce((n,r)=>n+r[2],0),pii.stats.total);
  assert.equal(pii.stats.pending,4);
});

test("orders pay for time, channel fees and wall electricity once, negative margins visible", () => {
  const p={price:100,minutes:30,hourly:60,cut:10,tariff:.6,power:300,other:5};
  const c=estimate(p,3600);
  close(c.electric,.18);
  close(c.cost,45.18);
  close(c.profit,54.82);
  close(estimate({...p,price:c.floor},3600).profit,0);
  assert.ok(estimate({...p,price:1},3600).profit<0);
  for (const id of Object.keys(offers)) {
    const draft=offerDraft(id,395.37);
    assert.match(draft,/395\.37 元/);
    assert.match(draft,/交付清单[\s\S]*验收方式/);
    assert.doesNotMatch(draft,/利润|渠道费|成本|时薪|e5Results/);
    const o=offers[id];
    assert.ok(o.pitch && o.handoff && o.buyer && o.market.startsWith("https://"));
  }
});

test("both illustrated guides expose shareable anchors and downloadable samples", () => {
  for(const [page,ids] of [["security",["mail","pii"]],["specialist",["demand","asr","faq"]]]) {
    const html=read(page+"-models.html");
    assert.ok(html.includes('id="cpu-runs"') && html.includes("e5-cases.js") && html.includes("e5-results.js"));
    assert.ok(!html.includes("本站未做硬件复测"));
    if(page==="security") assert.match(html,/Pen-Strategist[\s\S]*PentestGPT[\s\S]*PentestEval/);
    for (const id of ids) {
      assert.ok(html.includes('id="cpu-'+id+'"'));
      assert.ok(html.includes(base+id+".zip"));
    }
  }
});
