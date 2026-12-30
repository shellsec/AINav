"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const {readFileSync} = require("node:fs");
const {analyze, exportCSV, parseCSV, sample} = require("../traffic-core.js");
const row = (options={}) => ({...sample[1],id:"实验一", ...options});
const zero = row({reach:0,views:0,leads:0,orders:0,revenue:0,cost:0});
const header = "id,channel,period,base,reach,views,leads,orders,revenue,cost";

test("Simulated reach can be high with fewer leads, rates use pooled denominators", () => {
  const a = analyze(sample[0]), b = analyze([sample[1]]);
  assert.ok(a.totals.reach>b.totals.reach && a.totals.orders<b.totals.orders);
  assert.equal(a.totals.net,-180);
  assert.equal(b.totals.net,237);
  const {totals,rates,hint} = analyze(sample);
  assert.deepEqual(totals,{reach:15000,views:1650,leads:22,orders:3,revenue:807,cost:750,net:57});
  assert.deepEqual(rates,{view:1650/15000,lead:22/1650,order:3/22,overall:3/15000});
  assert.notEqual(rates.view,(a.rates.view+b.rates.view)/2);
  assert.match(hint,/无法证明/);
  assert.deepEqual(analyze([...sample].reverse()),analyze(sample));
});

test("True zeros and missing denominators have distinct results and hints", () => {
  assert.deepEqual(analyze(zero).rates,{view:null,lead:null,order:null,overall:null});
  assert.match(analyze(zero).hint,/曝光/);
  assert.match(analyze({...zero,base:"play"}).hint,/播放/);
  const noViews = {...zero,reach:1};
  assert.deepEqual(analyze(noViews).rates,{view:0,lead:null,order:null,overall:0});
  assert.match(analyze(noViews).hint,/没人打开/);
  assert.match(analyze({...noViews,base:"play"}).hint,/有效观看/);
  const noLeads = {...noViews,views:1};
  assert.deepEqual(analyze(noLeads).rates,{view:1,lead:0,order:null,overall:0});
  assert.match(analyze(noLeads).hint,/有效咨询/);
  assert.match(analyze({...noLeads,leads:1}).hint,/未成交/);
  assert.match(analyze(row({revenue:0})).hint,/回款为零/);
  assert.match(analyze(row({revenue:1})).hint,/低于总成本/);
  assert.match(analyze(row({cost:807})).hint,/保本/);
});

test("Totals use integer cents and reject unsafe aggregates", () => {
  const a = row({id:"A",revenue:"0.1",cost:0.29}), b = row({id:"B",revenue:"0.20",cost:"0.02"});
  const result = analyze([Object.freeze(a), Object.freeze(b)]).totals;
  assert.equal(result.revenue,0.3);
  assert.equal(result.cost,0.31);
  assert.equal(result.net,-0.01);
  assert.equal(analyze(row({revenue:"001.01",cost:1})).totals.net,0.01);
  assert.throws(()=>analyze([row({reach:Number.MAX_SAFE_INTEGER}),row({id:"B"})]),/过大/);
  assert.throws(()=>analyze([row({cost:3e13}),row({id:"B",cost:3e13})]),/过大/);
});

test("Missing, malformed and increasing counts cannot masquerade as a valid funnel", () => {
  for (const key of ["reach","views","leads","orders","revenue","cost"]) {
    for (const value of ["", "   ", null, undefined, true, [], -1, NaN, Infinity, "+4", "1e3", "1,000","0x10","2.123",Number.MAX_SAFE_INTEGER+1]) {
      assert.throws(()=>analyze(row({[key]:value})),/记录/);
    }
  }
  for (const item of [{reach:449},{leads:460},{orders:19}]) {
    assert.throws(()=>analyze(row(item)),/去重/);
  }
  assert.throws(()=>analyze(row({views:10.1})),/整数/);
  assert.throws(()=>analyze(row({orders:0})),/回款/);
  for(const bad of [[],null,undefined,"",{},[row(),null],Array(2)])assert.throws(()=>analyze(bad));
});

test("Only compatible records with distinct IDs can be compared or exported", () => {
  for(const [k,v,why] of [["period","48h",/窗口/],["base","play",/口径/],["channel","bili",/平台/]]) {
    const mixed=[row(),row({id:"B",[k]:v})];
    assert.throws(()=>analyze(mixed),why);
    assert.throws(()=>exportCSV(mixed),why);
  }
  for(const channel of ["red","douyin","wechat","bili","google","other"]) {
    for(const period of ["24h","48h","7d"]) assert.doesNotThrow(()=>analyze(row({channel,period})));
  }
  for(const opts of [{channel:"n/a"},{period:"1d"},{base:"click"},{id:""},{id:"A".repeat(65)}]){
    assert.throws(()=>analyze(row(opts)));
  }
  assert.throws(()=>analyze([row({id:"Ａ"}),row({id:" A "})]),/重复/);
});

test("CSV handles BOM, reordered headers, embedded commas and escaped quotes", () => {
  assert.deepEqual(parseCSV(exportCSV(sample)),sample);
  const escaped = row({id:'笔记, "春日" A'});
  assert.deepEqual(parseCSV(exportCSV(escaped)),[escaped]);
  const input = '\uFEFF"channel",id,base,period,leads,reach,orders,views,revenue,cost\nred,"a,b",play,24h,4,100,2,80,3.10,1.01\n';
  assert.deepEqual(parseCSV(input),[{channel:"red",id:"a,b",base:"play",period:"24h",leads:4,reach:100,orders:2,views:80,revenue:3.1,cost:1.01}]);
  const formulaRow = ",red,7d,impression,50,12,3,1,45,35";
  for (const id of ["=1+2", " +SUM(A1)", "-1", "@hello", "＝3", "\t=7", "A\nB", "\u200b=2"]) {
    assert.throws(()=>exportCSV(row({id})),/名称/);
    assert.throws(()=>parseCSV(header+'\n"'+id+'"'+formulaRow));
  }
  assert.throws(()=>parseCSV(header+"\nA"+formulaRow+"\nB"+formulaRow.replace("7d","24h")),/窗口/);
});

test("CSV rejects ragged rows, missing fields, duplicate headers and formula-like amounts", () => {
  const valid = "\nA,red,7d,impression,50,12,3,1,45,35";
  for(const text of [
    "",header,header.replace("cost","id")+valid, header+valid+"\r\n\r\n", header+valid.slice(0,-2),
    header+valid+",",header+valid+valid,header+valid.replace("A",'"no close'),
    header+valid.replace("A",'"ok"extra'),header+valid.replace("A",'a"b'),
    header+valid.replace("45","=1+2"),header+valid.replace("45"," "),header+valid.replace("45","-5")
  ]) assert.throws(()=>parseCSV(text));
});

test("A classic browser script can use the same TrafficCore object without CommonJS", () => {
  const ctx=vm.createContext({});
  vm.runInContext(readFileSync(require.resolve("../traffic-core.js"),"utf8"),ctx);
  assert.equal(vm.runInContext("TrafficCore.analyze(TrafficCore.parseCSV(TrafficCore.exportCSV(TrafficCore.sample))).totals.net",ctx),57);
});
