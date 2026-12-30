"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {resolve} = require("node:path");
const vm = require("node:vm");
const {catalog, boards, compare} = require("../studio-examples/imagination/compare.js");
const read = file => readFileSync(resolve(__dirname, "../studio-examples/imagination", file), "utf8");

test("Same count and same total conceal two opposite mistakes", () => {
  assert.equal(catalog.length, 8);
  assert.equal(boards.before.length, 8);
  const {status, rows, expectedTotal, actualTotal} = compare(catalog, boards.before);
  assert.deepEqual([status, expectedTotal, actualTotal], ["mismatch", 15100, 15100]);
  assert.deepEqual(rows.map(r => [r.sku, r.name, r.actual - r.expected]), [
    ["GY-01", "金橘浪花", 200], ["GY-02", "山野青提", -200]
  ]);
  assert.equal(rows.reduce((sum, r) => sum + Math.abs(r.actual - r.expected), 0), 400);
});

test("Correcting just the reported prices works even after a complete reorder", () => {
  const fixes = new Map(compare(catalog, boards.before).rows.map(r => [r.sku,r.expected]));
  const repaired = boards.before.map(item => ({...item, cents: fixes.get(item.sku) ?? item.cents}));
  assert.deepEqual(repaired, boards.after);
  assert.notDeepEqual(repaired, catalog);
  assert.deepEqual(compare(catalog, repaired.reverse()), {
    status:"match", rows:[], expectedTotal:15100, actualTotal:15100
  });
});

test("Another equal total is inconclusive with promotions, duplicates and omissions", () => {
  const result = compare(catalog, boards.blocked);
  assert.deepEqual([result.status,result.actualTotal,result.expectedTotal], ["blocked",15100,15100]);
  assert.deepEqual(result.rows.map(r => [r.sku,r.expected,r.actual]), [
    ["GY-01",1600,1400], ["GY-02",1800,null], ["GY-05",2000,null]
  ]);
  assert.match(result.rows[0].reason, /时段/);
  assert.match(result.rows[1].reason, /缺行/);
  assert.match(result.rows[2].reason, /重复/);
  assert.deepEqual(compare(boards.blocked,catalog).rows.map(r => r.expected).sort(), [1400,null,null]);
});

test("Incomplete or ambiguous data never passes, and zero stays distinct from missing", () => {
  const entry = catalog[0], other = catalog[1];
  const unknown = compare([entry],[{...entry,cents:0},other]);
  assert.equal(unknown.status, "blocked");
  assert.equal(unknown.rows[0].actual,0);
  assert.equal(unknown.rows[1].expected,null);
  assert.equal(compare([entry],[]).rows[0].actual,null);
  assert.equal(compare([entry],[{...entry,name:"新口味"}]).status,"blocked");
  assert.equal(compare([entry,entry],[entry,entry]).status,"blocked");
  assert.throws(()=>compare([],[]),/主价表/);
  for (const cents of [null,undefined,"1600",0.1,-5,NaN,Infinity]) {
    assert.throws(()=>compare([entry],[{...entry,cents}]),/整数分/);
  }
  assert.throws(()=>compare([entry],[{...entry,period:" "}]), /时段/);
  assert.throws(()=>compare([entry],[{...entry,sku:""}]), /编号/);
  assert.throws(()=>compare([entry],[entry,{...other,cents:Number.MAX_SAFE_INTEGER}]), RangeError);
});

test("Standalone browser script, CSV examples and saved report agree", () => {
  const ctx = {};
  vm.runInNewContext(read("compare.js"),ctx);
  const browser=ctx.PriceExperiment;
  const saved=JSON.parse(read("results.json"));
  for (const [key,entries] of Object.entries({catalog,...boards})) {
    const [header,...lines]=read(key+".csv").trim().split(/\r?\n/);
    assert.equal(header,"sku,name,cents,period");
    assert.deepEqual(lines.map(line=>{
      const [sku,name,cents,period]=line.split(",");
      return {sku,name,cents:Number(cents),period};
    }),entries);
    if (key==="catalog") continue;
    const result=compare(catalog,entries);
    assert.deepEqual(saved[key],result);
    assert.deepEqual(JSON.parse(JSON.stringify(browser.compare(browser.catalog,browser.boards[key]))),result);
  }
});
