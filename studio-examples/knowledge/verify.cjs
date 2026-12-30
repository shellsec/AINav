"use strict";
const assert=require("node:assert/strict");
const P=require("./policy.js"),E=require("./exam.js");
const r=E.run();
assert.equal(P.records.length,30);
for(const rec of P.records){
  const result=P.ask(rec.model,rec.q);
  assert.equal(result.state,"有依据",rec.q);
  assert.equal(result.note,rec.text);
  assert.equal(result.hits[0],rec);
}
assert.equal(P.ask("T1","主机保修多久").ignored,1);
assert.equal(P.ask("T2","寄修运费谁出").hits.length,2);
assert.equal(P.ask("T1","上门安装").state,"转人工");
assert.equal(P.ask("T2","主机保修多久，能送我一台吗").state,"转人工");
assert.equal(P.ask("","Ｔ２主机保修多久").state,"有依据");
assert.equal(P.ask("T1","T2主机保修多久").state,"需追问");
assert.equal(P.ask("T2","绩效奖金").state,"转人工");
assert.equal(r.rows.length,30);
console.log("FAQ 30/30, in-scope "+r.good+"/20, boundary "+r.safe+"/10");
assert.ok(r.passed);
