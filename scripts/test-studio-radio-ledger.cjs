const {test}=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs");
const {initial,calculate,stages}=require("../radio-ledger.js");
require("../studio-examples/radio-run/report.js");
const data=globalThis.radioEvidence;
const {run}=data;
const read=p=>fs.readFileSync(path.join(__dirname,"../studio-examples/radio-run",p),"utf8");
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8, x+" != "+y);

test("static page data matches production receipts and text",()=>{
  for(const [key,file] of Object.entries({run:"run",draft:"draft",facts:"facts",geometry:"model/geometry",still:"model/render",plates:"social/plates/timings",review:"review",kit:"kit/proof",post:"social/proof"}))
    assert.deepEqual(data[key],JSON.parse(read(file+".json")));
  for(const [key,file] of [["copy","social/copy.txt"],["invitation","kit/invitation.txt"]])
    assert.equal(data[key],read(file).replace(/\r\n/g,"\n"));
});
test("steps form one disjoint partition, local power and margin use unrounded amounts",()=>{
  const {rows,total}=calculate(run);
  assert.deepEqual(rows.flatMap(r=>r.steps),run.steps);
  near(total.seconds,run.activeSeconds);
  assert.ok(total.seconds<=run.wallSeconds);
  near(total.revenue,1757);
  near(total.labor,720);
  near(total.platform,175.7);
  near(total.other,105);
  near(total.electric,run.activeSeconds*300/3600000*0.6);
  near(total.profit,756.30-total.electric);
  for(const row of rows)near(row.cost+row.profit,row.revenue);
});
test("self-promotion retains production costs and excludes the pitch sale and its fee",()=>{
  const cfg=initial();
  cfg.self=true;
  const {rows,total}=calculate(run,cfg);
  near(rows[3].revenue,0);
  near(rows[3].platform,0);
  near(rows[3].profit,-195-rows[3].electric);
  near(total.revenue,1398);
  near(total.profit,433.2-total.electric);
  assert.equal(cfg.items[3].price,359);
});
test("editing assumptions can produce a loss without changing the run or original quote",()=>{
  const cfg=initial();
  cfg.items[0].price=0;cfg.items[3].price=0;
  cfg.rate=120;cfg.watts=0;cfg.fee=100;
  const {total}=calculate(run,cfg);
  near(total.profit,-1545);
  near(total.electric,0);
  assert.equal(stages[0].price,599);
  assert.throws(()=>calculate(run,{...cfg,fee:101}),RangeError);
  assert.throws(()=>calculate(run,{...cfg,power:NaN}),RangeError);
  assert.throws(()=>calculate({...run,steps:run.steps.slice(1)}),/工序记录/);
});
