"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {run,amount,samples,exportTable,MAX_BYTES} = require("../studio-examples/reconcile/ledger.js");
const orders = "order_id,gross,refund,fee\n", payouts = "order_id,paid\n";
const one = (id="A") => orders + id + ",1.00,0,0\n";
const paid = (id="A") => payouts + id + ",1.00\n";
const load = sample => run(sample.orders,sample.payouts);

test("Reconciliation shows all five states and never nets away exceptions", () => {
  const {rows,summary} = load(samples.before);
  assert.deepEqual(rows.map(row=>row.state),["matched","refunded","missing","gap","orphan"]);
  assert.deepEqual([summary.expected,summary.paid,summary.balance,summary.absolute,summary.exceptions],[38900,34400,-4500,11500,3]);
  const flat = run(one(),paid("B"));
  assert.equal(flat.summary.balance,0);
  assert.equal(flat.summary.absolute,200);
  assert.equal(flat.summary.exceptions,2);
  assert.deepEqual(flat.rows.map(r=>[r.order?.line,r.payout?.line]),[[2,undefined],[undefined,2]]);
});
test("Rechecking corrected copies reconciles every order with two refunds", () => {
  const {rows,summary} = load(samples.after);
  assert.deepEqual([summary.expected,summary.paid,summary.exceptions,summary.refunded],[41400,41400,0,2]);
  assert.ok(rows.every(r=>!r.issue && r.delta===0));
  assert.equal(rows.find(r=>r.id==="A-0903").payout.line,6);
});
test("Order ids stay exact through header reordering, quoted CSV, BOM and decimal cents", () => {
  const result = run('\uFEFF"fee",order_id,"refund",gross\r\n"0.1","001","0.20",0.30\r\n0,1,0,1.01\r\n',paid("1") + "001,0\n");
  assert.deepEqual(result.rows.map(r=>[r.id,r.state,r.delta]),[["001","refunded",0],["1","gap",-1]]);
  assert.equal(amount(-1),"-0.01");
  assert.equal(amount(null),"");
  assert.equal(amount(0),"0.00");
  assert.equal(run(one(),payouts+"A,0").rows[0].state,"gap");
});
test("Reconciliation refuses duplicates, broken headers, empty lines and malformed CSV", () => {
  assert.throws(()=>run(one()+"A,2,0,1",paid()),/订单表.*第 3 行.*重复/);
  assert.throws(()=>run(one(),paid()+"A,1"),/到账表.*重复/);
  for (const v of ["",orders,one().replace("gross","fee"),one().replace("order_id","ID"),one()+"\n",one()+"A,2",one('"A'),one('a"b')])
    assert.throws(()=>run(v,paid()));
  assert.throws(()=>run(one(),payouts),/需要/);
  assert.throws(()=>run(one(),paid().replace("paid","paid,extra")),/表头/);
});
test("Reconciliation rejects ambiguous amounts, negative settlements and unsafe identifiers", () => {
  for (const v of ["","-1","+1","1.001","1e2","1 2"," 1","1.","NaN","0x10","1234567890","=1+1"]) {
    assert.throws(()=>run(orders+"A,"+v+",0,0",paid()),/gross/);
    assert.throws(()=>run(one(),payouts+"A,"+v),/paid/);
  }
  assert.throws(()=>run(orders+"A,1,.9,0.2",paid()),/refund/);
  assert.throws(()=>run(orders+"A,1,0.9,0.2",paid()),/负结算/);
  for (const id of ["","=1+1","+2","-2","@SUM","＝1+1","\t=1"," 123","A".repeat(65),"<i>"]) {
    assert.throws(()=>run(one(id),paid()),/订单号无效/);
    assert.throws(()=>run(one(),paid(id)),/订单号无效/);
  }
});
test("File limits bound computations while preserving exact maximum cents", () => {
  const batch = orders + Array.from({length:5000},(_,i)=>i+",999999999.99,0,0\n").join("");
  assert.equal(amount(run(batch,paid("11")).summary.expected),"4999999999950.00");
  assert.throws(()=>run(batch+"5000,1,0,0",paid()),/5000/);
  assert.throws(()=>run("号".repeat(Math.ceil(MAX_BYTES/3)),paid()),/MiB/);
});
test("Downloads keep order and payout line references, blank gaps and source labels", () => {
  const data = load(samples.before);
  const report = exportTable(data,"details","before");
  assert.equal(report.trim().split("\r\n").length,6);
  assert.match(report,/"演示初查","A-0903","4",""/);
  assert.match(report,/"70.00","","-70.00","未到账"/);
  const exceptions = exportTable(data,"exceptions","before");
  assert.equal(exceptions.trim().split("\r\n").length,4);
  assert.doesNotMatch(exceptions,/A-090[12]/);
  assert.equal(exportTable(load(samples.after),"exceptions","after").trim().split("\r\n").length,1);
  assert.match(exportTable(data,"summary","local"),/"本机导入","实收减应收（元）","-45.00"/);
});
