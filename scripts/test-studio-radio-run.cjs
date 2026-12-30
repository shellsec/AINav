const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {createHash}=require("node:crypto");
const base=path.join(__dirname,"..","studio-examples","radio-run");
const bytes=file=>fs.readFileSync(path.join(base,file));
const text=file=>bytes(file).toString("utf8");
const json=file=>JSON.parse(text(file));
const sha=data=>createHash("sha256").update(data).digest("hex");
const run=json("run.json");
const seconds=id=>run.steps.find(step=>step.id===id).seconds;
const total=times=>Object.values(times).reduce((a,b)=>a+b,0);

test("收音机实跑的八段执行时间可复算，子任务时间包含在相应步骤内",()=>{
  assert.deepEqual(run.steps.map(step=>step.id),["model","still","plates","draft","review","post","kit","pack"]);
  let previous=Date.parse(run.started);
  for(const step of run.steps){
    assert.ok(Date.parse(step.started)>=previous&&step.seconds>0,step.id);
    previous=Date.parse(step.ended);
    assert.ok(previous>=Date.parse(step.started),step.id);
  }
  assert.ok(Date.parse(run.ended)>=previous);
  assert.ok(Math.abs(run.activeSeconds-total(run.steps.map(step=>step.seconds)))<0.0001);
  assert.ok(run.wallSeconds>=run.activeSeconds);
  assert.ok(total(json("model/geometry.json").seconds)<=seconds("model"));
  assert.ok(total(json("model/render.json").seconds)<=seconds("still"));
  assert.ok(total(json("social/plates/timings.json"))<=seconds("plates"));
  assert.ok(json("draft.json").seconds<=seconds("draft"));
  assert.ok(json("review.json").requestSeconds<=seconds("review"));
});

test("发布前移除目录信息，保留原始计时、调用和网格",()=>{
  const original=json("run-original.json");
  assert.deepEqual(run.steps,original.steps);
  for(const key of ["started","ended","wallSeconds","activeSeconds","modelSha256"])
    assert.equal(run[key],original[key]);
  for(const name of ["model/model.glb","draft.json","review.json","social/copy.txt","social/01.jpg","kit/invitation.txt"])
    assert.deepEqual(run.files[name],original.files[name]);
  for(const name of Object.keys(run.files).filter(n=>/\.(jpg|pdf)$/.test(n)))
    assert.doesNotMatch(bytes(name).toString("latin1"),/Blender:File:[A-Za-z]:/i,name);
});

test("公开清单按文件字节复核每份产物和 14 件交付包",()=>{
  for(const [file,entry] of Object.entries(run.files)){
    const data=bytes(file);
    assert.equal(data.length,entry.bytes,file);
    assert.equal(sha(data),entry.sha256,file);
  }
  const zip=bytes("delivery.zip");
  assert.equal(sha(zip),run.files["delivery.zip"].sha256);
  // Python zipfile emits a standard end-of-central-directory record with no comment.
  assert.equal(zip.readUInt32LE(zip.length-22),0x06054b50);
  assert.equal(zip.readUInt16LE(zip.length-12),14);
});

test("Blender 场景重开并回读 GLB，尺寸、拓扑和镜头清单传入文案步骤",()=>{
  const geometry=json("model/geometry.json"),render=json("model/render.json"),facts=json("facts.json");
  assert.ok(render.blendReopened&&render.glbReimported);
  assert.deepEqual(render.externalFiles,[]);
  assert.equal(geometry.meshes,render.glbMeshes);
  assert.equal(geometry.triangles,render.glbTriangles);
  assert.deepEqual(geometry.dimensions,[180,90,100]);
  assert.deepEqual(render.glbDimensionsMm,render.dimensionsMm);
  assert.deepEqual(facts.dimensionsMm,render.dimensionsMm);
  assert.equal(facts.grilleHoles,geometry.perforations);
  assert.equal(facts.grilleHoles,517);
  assert.deepEqual(facts.views,["cover","dial","grille","back"]);
  assert.deepEqual(Object.keys(json("social/plates/timings.json")),facts.views);
  assert.ok(json("draft.json").calls[0].prompt.includes(JSON.stringify(facts)));
});

test("千问输出交接到图文与邀约，MOBIUS 审核的两份文本与交付版一致",()=>{
  const draft=json("draft.json"),review=json("review.json"),proof=json("social/proof.json");
  const copy=text("social/copy.txt"),invitation=text("kit/invitation.txt"),layout=text("social/layout.html");
  assert.equal(draft.model,"Qwen3-0.6B Q8_0");
  assert.equal(draft.calls.length,2);
  for(const call of draft.calls)assert.ok(call.inputTokens>0&&call.outputTokens>0&&call.generateS>0);
  const [post,pitch]=draft.calls.map(call=>call.result);
  assert.ok(proof.titles[0].startsWith(post.title)&&copy.includes(proof.titles[0]));
  assert.ok(copy.includes(post.question)&&layout.includes(post.front));
  assert.ok(invitation.includes(pitch.invite));
  assert.deepEqual(proof.overflow,[]);
  assert.equal(proof.titles.length,3);
  for(const title of proof.titles)assert.ok(layout.includes(title));
  for(const view of json("facts.json").views)assert.ok(layout.includes(`plates/${view}.jpg`));
  assert.match(review.model,/mobius-1-flash-INT4/i);
  assert.equal(review.copySha256,sha(bytes("social/copy.txt")));
  assert.equal(review.invitationSha256,sha(bytes("kit/invitation.txt")));
  assert.deepEqual(Object.keys(review.signals),["claims","deal","concept"]);
  for(const score of Object.values(review.signals))assert.ok(score>=0&&score<=1);
  const flags=Object.keys(review.signals).filter(k=>(review.signals[k]>=.5)!==(k==="concept"));
  assert.deepEqual(review.manualFlags,flags);
  assert.deepEqual(proof.review,flags);
});

test("招商提案沿用商单标题和同一张渲染封面，账号指标标明模拟且邀约未发送",()=>{
  const kit=json("kit/pitch.json"),proof=json("kit/proof.json");
  assert.ok(kit.demo&&proof.demo&&kit.appendix);
  assert.match(kit.values.evidence,/虚构/);
  assert.match(text("kit/invitation.txt"),/未发送/);
  const csv=text("kit/metrics.csv").trim().split(/\r?\n/);
  assert.equal(csv.length,proof.csvRows);
  assert.ok(csv.slice(1).every(row=>row.includes("模拟")));
  assert.equal(kit.values.feature,proof.sourcePost);
  assert.ok(proof.sourcePost.includes(json("social/proof.json").titles[0]));
  assert.equal(kit.values.position,json("draft.json").calls[1].result.intro);
  assert.equal(sha(bytes("social/plates/cover.jpg")),proof.coverSha256);
  assert.equal(sha(Buffer.from(kit.photo.split(",")[1],"base64")),proof.coverSha256);
  assert.equal(proof.pages,2);
  assert.equal(proof.previewBytes,bytes("kit/pitch.pdf").length);
});
