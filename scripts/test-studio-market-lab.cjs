const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { evidence, steps, initial, press, estimate, pilot, prompt } = require("../market-lab-core.js");

const budget = {priceA:"199",priceB:"219",cost:"110",add:"6",fixed:"1800",qtyA:"100",qtyB:"100"};
const sales = {offered:"20",paid:"5",returned:"1",spend:"60"};
test("radio task requires confirmation on A and a direct preset on B", () => {
  const start = initial("A");
  assert.equal(press(start,1).slot,1);
  assert.equal(press(press(start,0),1).done,false);
  assert.equal([0,2,1].reduce(press,start).done,false);
  const a = [0,1,2].reduce(press,start);
  assert.equal(a.done,true);
  assert.equal(a.clicks,3);
  assert.equal(a.slot,2);
  assert.equal(press(a,0),a);
  assert.equal(start.clicks,0);
  assert.equal(press(start,-1),start);
  const b = press(initial("B"),1);
  assert.equal(b.done,true);
  assert.equal(b.clicks,1);
  assert.equal([2,0,1].reduce(press,initial("B")).clicks,3);
});
test("compare equal volumes and a fixed alternative separately", () => {
  assert.deepEqual(estimate(budget),{
    unitA:89,unitB:103,increment:14,totalA:8900,totalB:8500,delta:-400,equalUnits:129,matchA:104
  });
  assert.equal(estimate({...budget,qtyB:"104"}).delta,12);
  assert.equal(estimate({...budget,qtyB:"103"}).delta,-91);
  assert.equal(estimate({...budget,priceB:"110"}).matchA,null);
  assert.equal(estimate({...budget,priceB:"205"}).equalUnits,null);
  assert.equal(estimate({...budget,priceB:"205.01",fixed:"0.07"}).equalUnits,7);
});
test("budgets reject blank, negative, partial orders, unsupported precision and oversized entries", () => {
  for (const bad of [{qtyA:""},{qtyB:2.5},{cost:Infinity},{add:-2},{priceA:1.001},{fixed:1000001}]) {
    assert.equal(estimate({...budget,...bad}),null);
  }
});
test("a pilot has no default sales and derives reach from net orders only", () => {
  assert.equal(pilot({},104).status,"empty");
  assert.deepEqual(pilot(sales,104),{
    status:"ok",offered:20,paid:5,returned:1,spend:60,net:4,rate:.2,acquisition:15,quotes:520
  });
  assert.equal(pilot({...sales,returned:2},104).quotes,694);
  assert.equal(pilot(sales,null).quotes,null);
  const allReturned = pilot({...sales,returned:5},104);
  assert.equal(allReturned.net,0);
  assert.equal(allReturned.acquisition,null);
  assert.equal(allReturned.quotes,null);
  assert.equal(pilot({...sales,paid:0,returned:0},104).rate,0);
});
test("pilot requires consistent counts and valid channel spend", () => {
  for (const bad of [{paid:21},{paid:0},{offered:0},{paid:3.5},{returned:-1},{offered:1000001},{spend:""},{spend:-3},{spend:"1.031"}]) {
    assert.equal(pilot({...sales,...bad},104).status,"invalid");
  }
});
test("traceable market evidence and six grounded prompts, including blank project handling", () => {
  assert.deepEqual(evidence.map(v=>v.id),["R1","R2","R3","R4","R5","R6"]);
  assert.equal(new Set(evidence.map(v=>new URL(v.url).href)).size,6);
  assert.ok(evidence.some(v=>v.group==="反例"));
  assert.equal(steps.length,6);
  for (const step of steps) {
    assert.ok(step.human && step.ai && step.action && step.output);
    assert.match(prompt(step,"新项目",""),/空白表格/);
    const p = prompt(step,"新项目","样本 R7");
    for (const term of [step.output,step.ask,"新项目","样本 R7","不得编造"]) assert.ok(p.includes(term));
  }
});
test("lab is discoverable and browser scripts load in order", () => {
  const page = name=>fs.readFileSync(path.resolve(__dirname,"..",name),"utf8");
  assert.match(page("market-lab.html"),/market-lab-core\.js[\s\S]+market-lab\.js/);
  for (const name of ["index.html","radio-run.html","studio-projects.html","sitemap.xml"]) {
    assert.ok(page(name).includes("market-lab.html"),name);
  }
});
