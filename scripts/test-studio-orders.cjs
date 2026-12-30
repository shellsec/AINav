"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const orders=require("../studio-orders.js");
const planner=require("../local-plans.js");

test("Cup order recognizes working days, including 个工作日, without defaulting the deadline",()=>{
  const text=require("node:fs").readFileSync(require("node:path").join(__dirname,"../case399/brief.txt"),"utf8");
  assert.match(text,/3个工作日/);
  const scan=orders.analyze(text);
  assert.deepEqual([scan.id,scan.budget,scan.days,scan.rounds],["solo",399,3,1]);
  assert.deepEqual(scan.tasks,{image:6,video:3,voice:15});
  assert.ok(!scan.questions.some(q=>q.includes("何时交付")));
  for(const unit of ["个工作日","工作日","个工作天","天"])
    assert.equal(orders.analyze("7"+unit+"交付").days,7,unit);
  assert.equal(orders.analyze("交付日期未定").days,null);
});

test("Seven editable offers map to a rig with comparable price sources and ordered tasks",()=>{
  const urls=new Set();
  for(const [id,t] of Object.entries(orders.offers)){
    const scan=orders.analyze(t.brief);
    assert.equal(scan.id,id);
    assert.equal(scan.days,t.days);
    assert.equal(scan.rounds,1);
    const s=planner.initial(id);
    for(const [key,n] of Object.entries(scan.tasks)) assert.equal(n,s.steps[key].amount);
    const result=orders.quote(s,orders.defaults(id));
    assert.ok(result.costs[0]>=result.q.cost[0]);
    const seen=new Set();
    for(const task of orders.schedule(s)){
      assert.ok(task.after.every(i=>seen.has(i)));
      assert.ok(!seen.has(task.id));
      seen.add(task.id);
    }
    assert.ok(seen.has("accept")&&seen.has("close"));
    for(const entry of orders.market(id).samples){
      assert.match(entry.tag,/^(商家挂牌|雇主预算)$/);
      assert.equal(new URL(entry.url).protocol,"https:");
      urls.add(entry.url);
    }
  }
  assert.equal(urls.size,17);
});

test("Finished duration is separate from gross five-second footage",()=>{
  const job=orders.analyze("拍一个12秒的短视频，无配音。预算200元，3个工作天交付，2次修改");
  assert.equal(job.id,"film");
  assert.deepEqual(job.tasks,{video:3,voice:0});
  const s=planner.initial("film");
  for(const [key,amount] of Object.entries(job.tasks)) s.steps[key].amount=amount;
  assert.match(orders.scope(s,job.video).join(""),/12 秒竖片.*静音/);
  assert.match(planner.estimate(s).perOrder,/共 15 秒/);
  assert.equal(orders.analyze("视频30秒 配音15秒").tasks.voice,15);
  assert.equal(orders.analyze("会议录音2小时").tasks.asr,120);
  assert.equal(orders.analyze("商品图8张，不要文案").tasks.copy,0);
  assert.equal(orders.analyze("预算50美元").budget,null);
  assert.equal(orders.analyze("").id,null);
});
test("Quoted fee, human ceiling and investment recovery do not double count depreciation",()=>{
  const s=planner.initial("solo"),v=orders.defaults("solo");
  const q=orders.quote(s,v);
  assert.deepEqual(q.capital,[10100,11600]);
  assert.equal(q.minutes,130);
  assert.equal(q.daily,2);
  assert.equal(q.floor,205);
  assert.equal(q.target,283);
  assert.equal(q.recover,55);
  assert.deepEqual(q.net.map(x=>x.toFixed(2)),["175.38","180.38"]);
  assert.ok(q.floor-q.floor*v.fee/100>=q.costs[1]);
  assert.ok((q.floor-1)*(1-v.fee/100)<q.costs[1]);
  v.control=1200;
  const higher=orders.quote(s,v);
  assert.equal(higher.daily,q.daily);
  assert.equal(higher.net[0],q.net[0]-4);
  v.price=20;
  assert.equal(orders.quote(s,v).recover,null);
  v.control=0;
  s.nodes["5060ti"].owned=1;
  assert.equal(orders.quote(s,v).recover,0);
  for(const bad of [{fee:75},{rounds:-1},{days:0},{other:NaN},{control:-2}])assert.equal(orders.quote(s,{...v,...bad}),null);
});
test("Rig transfer uses only known numeric fields and survives all eight packages",()=>{
  for(const p of planner.packages) {
    const state=planner.initial(p.id);
    state.settings.wage=88;
    const str=orders.pack(state);
    assert.deepEqual(orders.unpack(p.id,str),state);
    assert.throws(()=>orders.unpack(p.id,encodeURIComponent('{"settings":{"hours":"wrong"}}')));
    assert.throws(()=>orders.unpack(p.id,str.replace('88','-88')));
  }
  assert.equal(orders.market("pool"),orders.market("solo"));
});
