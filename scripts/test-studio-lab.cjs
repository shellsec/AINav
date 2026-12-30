"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {createHash}=require("node:crypto");
const {inflateRawSync}=require("node:zlib");
const read=name=>fs.readFileSync(path.resolve(__dirname,"..",name));
const sha=buf=>createHash("sha256").update(buf).digest("hex");
const report=name=>JSON.parse(read("case-citrus/"+name+".json").toString().replace(/^\uFEFF/,""));
function archive(name){
  const data=read(name);
  const out=new Map();
  for(let idx=0;data.readUInt32LE(idx)===0x04034b50;){
    const method=data.readUInt16LE(idx+8),length=data.readUInt32LE(idx+18),n=data.readUInt16LE(idx+26);
    const field=data.subarray(idx+30,idx+30+n).toString();
    assert(!out.has(field)&&!field.includes("..")&&!path.isAbsolute(field));
    idx+=30+n+data.readUInt16LE(idx+28);
    const body=data.subarray(idx,idx+length);
    assert([0,8].includes(method));
    out.set(field,method===8?inflateRawSync(body):body);
    idx+=length;
  }
  assert.ok(out.size>0);
  return out;
}
test("Citrus example, production footage and ZIP have matching bytes",()=>{
  const r=report("report"), root="case-citrus/";
  assert.deepEqual(JSON.parse(read(root+"run.js").toString().replace(/^window\.citrusRun = /,"").replace(/;\s*$/,"")),r);
  const contents=archive(root+"delivery.zip");
  assert.equal(contents.size,11);
  assert.equal(sha(read(root+"delivery.zip")),r.pack.sha256);
  assert.equal(sha(read(root+"input.jpg")),r.inputSha256);
  for(const [file,digest] of Object.entries(r.pack.files)){
    assert.equal(sha(contents.get(file)),digest);
    assert.equal(sha(read(root+file)),digest);
  }
});
test("All published runs use identical input, five stages and accountable costs",()=>{
  for(const name of ["report","classified","mobius-actual"]){
    const r=report(name);
    assert.equal(r.brief,report("report").brief);
    assert.equal(r.inputSha256,report("report").inputSha256);
    assert.equal(r.status,"done");
    assert.equal(r.mode,"local");
    assert.equal(r.route,"n8n");
    assert.deepEqual(r.steps.map(x=>x.name),["plan","visual","voice","video","pack"]);
    const wall=(Date.parse(r.end)-Date.parse(r.start))/1e3;
    assert.ok(Math.abs(wall-r.seconds)<0.12);
    assert.ok(r.steps.reduce((t,s)=>t+s.seconds,0)<=r.seconds);
    assert.ok(Math.abs(r.cost.inputs.price-r.cost.net-r.cost.total)<.001);
    assert.equal(r.cost.breakdown.api,0);
    if(r.plan.decision)assert.ok(r.plan.decision.seconds<=r.steps[0].seconds);
    assert.doesNotMatch(JSON.stringify(r),/Users[\\/]|DEEPSEEK_API_KEY|"token"|"job"/);
  }
  assert.match(report("mobius-actual").plan.decision.engine,/mobius-1-flash-INT4/);
  const latest=report("mobius-actual");
  assert.deepEqual(JSON.parse(read("case-citrus/mobius-run.js").toString().replace(/^window\.citrusMobius = /,"").replace(/;\s*$/,"")),latest);
  assert.deepEqual(latest.pack.files,report("report").pack.files);
  assert.equal(sha(read("case-citrus/mobius-delivery.zip")),latest.pack.sha256);
  for(const [name,buf] of archive("case-citrus/mobius-delivery.zip"))assert.equal(sha(buf),latest.pack.files[name]);
});
test("Real decisions cover production, review and the three alternate routes",()=>{
  const {health,cases}=report("decisions");
  assert.equal(health.device,"cpu");
  assert.equal(health.loaded,true);
  assert.equal(cases.length,6);
  const actions=new Set();
  for(const {result:r} of cases){
    assert.equal(r.engine,health.model);
    assert.ok(r.score>=0&&r.score<=1&&r.seconds>0);
    actions.add(r.route+"/"+r.action);
  }
  assert.deepEqual(actions,new Set(["product/produce","product/review","game/route","drama/route","shop/route"]));
});
test("Playable and editable sample ZIPs match published sources",()=>{
  for(const id of ["game","drama","shop"]){
    const root="studio-examples/"+id+"/";
    const entries=new Map([...archive(root+id+".zip")].map(([k,v])=>[id==="drama"?k.split("/").at(-1):k,v]));
    assert.ok(entries.has(id==="drama"?"drama.mp4":"index.html")||entries.has("miniprogram/app.json"));
    for(const [file,buf] of entries){
      if(file.endsWith("/"))continue;
      const src=id==="drama"&&file==="voice.py"?"workflows/product/voice.py":root+file;
      assert.equal(sha(read(src)),sha(buf),file);
    }
  }
});
test("Orca base game, task patches and two complete rounds at each mobile width",()=>{
  const root="workflows/harness/";
  const files=archive(root+"original-game.zip");
  for(const [branch,file] of [["b","orchard.js"],["c","index.html"]]){
    const patch=read(root+"game-"+branch+".patch").toString();
    assert.deepEqual(patch.match(/^diff --git .+$/gm),["diff --git a/"+file+" b/"+file]);
    assert.notEqual(sha(files.get(file)),sha(read("studio-examples/game/"+file)));
  }
  const samples=JSON.parse(read(root+"game-results.json"));
  assert.deepEqual(samples.map(x=>x.width),[320,390]);
  for(const {rounds} of samples){
    assert.deepEqual(rounds.map(x=>x.target).sort(),[12,25]);
    assert.ok(rounds.every(x=>x.pauseLocksLevel));
    assert.ok(rounds[1].localBest.every(x=>x!==null));
  }
});

test("Blender scene, preview and 144-frame turntable match the downloadable model",()=>{
  const root="studio-examples/blender/";
  const metric=JSON.parse(read(root+"metrics.json"));
  const items=archive(root+"blender.zip");
  assert.equal(items.size,8);
  for(const [name,buf] of items)assert.equal(sha(buf),sha(read(root+name)),name);
  for(const [name,file] of Object.entries(metric.files))assert.equal(sha(items.get(name)),file.sha256);
  assert.equal(metric.blendReopened,true);
  assert.equal(metric.glbReimported,true);
  assert.deepEqual(metric.glbDimensionsMm,{width:180,depth:90,height:100});
  assert.equal(metric.video.frames,144);
  assert.equal(metric.video.frames,metric.video.decodedFrames);
  assert.equal(metric.video.seconds*metric.video.fps,metric.video.frames);
  const decisions=JSON.parse(read("workflows/harness/blender-decision.json"));
  assert.deepEqual(decisions.runs.map(r=>r.engine),["qwen","mobius"]);
  assert.ok(decisions.runs.every(r=>r.result.action==="route"&&r.result.route==="blender"));
});

test("Five services have a project tab and matching handoff template",()=>{
  for(const name of ["game","shop","product","drama","blender"]){
    for(const page of ["studio-lab","agent-teams","harness-lab"]){
      assert.ok(read(page+".html").toString().includes('id="'+name+'"'),page+"/"+name);
    }
    assert.ok(read("decision-gate.js").toString().includes(name+":"));
  }
  for(const page of ["agent-teams","studio-line","studio-lab","harness-lab"]){
    assert.ok(read("index.html").toString().includes('href="'+page+'.html"'));
    assert.ok(read("sitemap.xml").toString().includes("/"+page+".html"));
  }
});
