const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const R=require("../studio-roadmap-core.js");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const scope={window:{PROJECTS:[]}};
for(const key of ["creator","ops","studio"])vm.runInNewContext(read("projects-"+key+".js"),scope);
const extras=vm.runInNewContext(read("studio-workshops.js")+"\n;workshopCases",scope);
const option=id=>R.options.find(o=>o.id===id);

test("升级只按实际改变的成本计算，零增益无回收期",()=>{
  const a=R.blank(option("ti"));
  assert.equal(R.calculate(a).wait,null);
  const example=R.calculate(R.example(option("ti")));
  assert.equal(example.net,320);
  assert.equal(example.wait,16);
  assert.equal(example.stress,184);
  assert.equal(example.safe,false);
  assert.equal(example.required,7);
  assert.equal(R.calculate({...a,count:12,avoid:4,run:6}).net,-24);
  assert.equal(R.calculate({...a,count:10,avoid:10,cost:0}).wait,0);
  assert.equal(R.calculate({...a,count:3,avoid:.14,run:.12,fixed:.02}).net,.04);
});
test("订单增量受产能限制，避免重复把需求计为收益",()=>{
  const v=R.example(option("tiPC"));
  assert.equal(R.calculate(v).extra,2);
  assert.equal(R.calculate(v).net,580);
  assert.equal(R.calculate({...v,capacity:0}).net,220);
  assert.equal(R.calculate({...v,more:0}).net,220);
  assert.equal(R.calculate({...v,more:2}).stress,280);
  const ok=R.calculate({...v,cost:500});
  assert.ok(ok.safe&&ok.pass);
  assert.match(R.advise(ok,false,false)[0],/补试机/);
  assert.match(R.advise(ok,true,true)[0],/模拟/);
});
test("整台 Mac 和内存差价对应不同决策",()=>{
  const existing=R.calculate(R.example(option("memory")));
  const newMac=R.calculate(R.example(option("studio")));
  assert.equal(existing.wait,24);
  assert.equal(existing.balance,0);
  assert.equal(newMac.wait,79);
  assert.equal(newMac.pass,false);
  for(const [k,v] of [["count",1.2],["cost",""],["run","0.002"],["months",0],["months",121],["more",-1],["capacity",Infinity],["fixed","123e3"]])
    assert.equal(R.calculate({...R.blank(option("memory")),[k]:v}),null);
});
test("回款只计过去两期核销记录，按付款与人工重新核算",()=>{
  const now=Date.now();
  const e=days=>({from:"settle",to:"follow",at:new Date(now-days*86400000).toISOString(),actual:{paid:100,worked:1.5,wage:40,spent:10,net:999}});
  const actual=R.receipts([e(0),e(29),e(30),e(60),e(-2),null,{...e(3),from:"review"},{...e(4),actual:{}}],now);
  assert.deepEqual(actual,[{count:2,net:60},{count:1,net:30}]);
  assert.throws(()=>R.receipts({}));
});
test("12 个工坊标签均有对应项目，扩充的七项共用项目价格、工时与来源",()=>{
  const ids=[...read("studio-lab.html").matchAll(/data-tab="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,12);
  assert.equal(new Set(ids).size,12);
  assert.equal(Object.keys(extras).length,7);
  for(const id of ids){
    const record=scope.window.PROJECTS.find(p=>p.id===id);
    assert.ok(record,id);
    const c=extras[id];
    if(!c)continue;
    assert.equal(c.price,record.price);
    assert.equal(c.minutes,record.hours*60);
    assert.equal(c.market[0][1],record.source);
    assert.equal(c.stages.length,4);
    assert.ok(c.quote&&c.delivery&&ids.includes(c.next));
    for(const f of [c.path,c.download,...c.files.map(row=>row[1])]) {
      const file=path.resolve(__dirname,"../studio-examples",c.dir,f);
      assert.ok(fs.statSync(file).size>0,file);
    }
  }
});
