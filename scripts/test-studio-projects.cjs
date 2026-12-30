const test=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs");
const vm=require("node:vm");
const {createHash}=require("node:crypto");
const B=require("../project-book.js");
const read=name=>fs.readFileSync(path.join(__dirname,"..",name));
const data={window:{PROJECTS:[]}};
for(const source of ["creator","ops","studio"])vm.runInNewContext(read("projects-"+source+".js").toString(),data);
const jobs=data.window.PROJECTS;
test("Project references, scopes, fixes, and follow-up are complete",()=>{
  assert.equal(jobs.length,36);
  assert.equal(new Set(jobs.map(p=>p.id)).size,jobs.length);
  assert.equal(new Set(jobs.map(p=>p.group)).size,10);
  for(const p of jobs){
    assert.match(p.id,/^[a-z-]+$/);
    assert.equal(new URL(p.source).protocol,"https:");
    assert.ok(["雇主需求","服务挂牌","官方渠道","公开案例"].includes(p.kind),p.id);
    for(const field of ["title","buyer","channel","inputs","evidence","sourceTitle","deliver","check","fix","repeat","lead","limit"])
      assert.ok(p[field].trim().length>1,p.id+" "+field);
    assert.equal(p.steps.length,3);
    assert.ok(p.steps.every(s=>s.length>=6));
    assert.ok(Number.isFinite(B.estimate(B.initial(p))?.net));
  }
  for(const page of ["index.html","studio-lab.html","studio-desk.html","agent-teams.html","studio-line.html","local-studio.html","sitemap.xml"])
    assert.ok(read(page).includes("studio-projects.html"),page);
});
test("Samples and linked assets are present",()=>{
  const code=read("studio-projects.js").toString();
  for(const [,file] of code.matchAll(/"((?:studio-examples|case-citrus|workflows)\/[^"]+\.[a-z0-9]+)"/g))
    assert.ok(read(file).length>0,file);
  const dir="studio-examples/radio-media/";
  const m=JSON.parse(read(dir+"metrics.json"));
  assert.deepEqual(m.jpegSize,[1080,1440]);
  assert.equal(m.items.length,6);
  assert.equal(createHash("sha256").update(read(dir+"sample.zip")).digest("hex"),m.sha256);
  for(const file of m.items)assert.ok(read(dir+file).length>0);
  assert.ok(read("studio-examples/qa/report.html").includes("12 / 12 通过"));
});
test("Reusable design quote and actual cash flow stay distinct",()=>{
  const r=B.initial(jobs.find(p=>p.id==="media-radio")),model=B.initial(jobs.find(p=>p.id==="blender"));
  assert.equal(B.estimate(r).net.toFixed(2),"244.10");
  assert.equal((B.estimate(r).net+B.estimate(model).net).toFixed(2),"628.20");
  assert.equal(B.estimate({...r,price:350,extra:120}).net,-10);
  assert.equal(B.estimate({...r,rate:0}).buffer,null);
  assert.equal(B.estimate({...r,fee:100}),null);
  assert.equal(B.estimate({...r,fee:0,cost:0}).floor,180);
  assert.equal(B.estimate({...r,minutes:NaN}),null);
});
test("Review again after changes, including changes after acceptance",()=>{
  let log=[];
  const advance=(what="advance",fields={})=>{log=B.step(log,what,"试记录",fields);};
  assert.throws(()=>advance("return"));
  assert.throws(()=>B.step([],"advance"," "));
  advance();advance();advance();
  assert.equal(B.current(log),"review");
  advance("return");assert.equal(B.current(log),"change");
  assert.throws(()=>advance("lost"));
  advance();advance();
  assert.equal(B.current(log),"settle");
  advance("return");advance();advance();
  assert.throws(()=>advance());
  advance("advance",{paid:450,wage:60,worked:3.5,spent:50});
  assert.equal(log.at(-1).actual.net,190);
  assert.ok(B.active(log));advance();
  assert.equal(B.current(log),"done");assert.equal(B.active(log),false);
  advance();advance("lost");assert.equal(B.active(log),false);
  assert.equal(log.filter(e=>e.to==="change").length,2);
});
