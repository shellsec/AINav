"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync,readdirSync}=require("node:fs");
const {join}=require("node:path");
const {createHash}=require("node:crypto");
const {inflateRawSync}=require("node:zlib");
const read=file=>readFileSync(join(__dirname,"../case399",file));
const trace=id=>JSON.parse(read("trace/"+id+".json").toString().replace(/^\uFEFF/,""));
const sha=data=>createHash("sha256").update(data).digest("hex");
const report=JSON.parse(read("report.js").toString().replace(/^const cupRun = /,"").replace(/;\s*$/,""));
const elapsed=(start,end)=>(Date.parse(end)-Date.parse(start))/1000;

// UTC timestamps have millisecond precision; the render timer uses a separate monotonic clock.
function timing(step,seconds=step.seconds??step.ms/1000) {
  const wall=elapsed(step.start,step.end);
  assert.ok(Number.isFinite(seconds)&&seconds>0&&wall>=0&&Math.abs(seconds-wall)<0.01,
    JSON.stringify([step.name||step.id||step.label,step.start,step.end,seconds]));
}

test("First production run reports the original stage measurements, with concurrent photos counted once",()=>{
  const intake=trace("intake"),model=trace("llm"),dispatch=trace("dispatch");
  assert.equal(report.first,intake.began);
  assert.equal(report.last,report.zip.end);
  assert.equal(report.elapsed,elapsed(report.first,report.last));
  assert.equal(report.aiSeconds,elapsed(model.start,model.end));
  assert.equal(report.dispatchSeconds,dispatch.ms/1000);
  assert.equal(report.conversionSeconds,trace("conversion").ms/1000);
  assert.deepEqual(report.intake,intake.steps);
  assert.deepEqual(report.inference,model.steps);
  assert.deepEqual(report.inference.map(s=>s.id),["engineImport","llamaInit","modelLoad","extract","verify","copy"]);
  assert.deepEqual(report.copy.original,model.copy);
  for(const [key,id] of Object.entries({photos:"images",film:"film",voice:"tts-neural",music:"score",post:"post",qa:"quality",zip:"package"}))
    assert.deepEqual(report[key],trace(id),key);
  for(const step of [...report.intake,...report.inference,report.film,...report.film.steps,...report.post.steps,report.qa,report.zip])
    timing(step);
  timing(report.voice,report.voice.elapsedS);
  const begin=Math.min(...report.photos.map(p=>Date.parse(p.start)));
  const end=Math.max(...report.photos.map(p=>Date.parse(p.end)));
  assert.equal(report.photoSeconds,(end-begin)/1000);
  assert.ok(report.photos.every(p=>elapsed(p.start,p.end)>0));
  assert.ok(report.photoSeconds<report.photos.reduce((n,p)=>n+elapsed(p.start,p.end),0));
});

test("Local replay reuses approved assets and finishes both parallel branches before post-production",()=>{
  const replay=trace("replay");
  timing(replay);
  if(report.replay)assert.deepEqual(report.replay,replay);
  const named=Object.fromEntries(replay.steps.map(s=>[s.name,s]));
  assert.deepEqual(replay.steps.map(s=>s.name).sort(),["isolate","agent","quote","approved_assets","voice","3d","post","qa_pack"].sort());
  for(const step of replay.steps){
    timing(step);
    assert.ok(elapsed(replay.start,step.start)>=0&&elapsed(step.end,replay.end)>=0);
  }
  for(const branch of ["voice","3d"]){
    const path=["isolate","agent","quote","approved_assets",branch,"post","qa_pack"];
    for(let i=1;i<path.length;i++)assert.ok(elapsed(named[path[i-1]].end,named[path[i]].start)>=0,path[i]);
  }
  assert.ok(elapsed(named.voice.start,named["3d"].end)>0&&elapsed(named["3d"].start,named.voice.end)>0);
  assert.ok(replay.seconds<replay.steps.reduce((sum,s)=>sum+s.seconds,0));
});

test("Dispatch, creative assets, captions and final media match the accepted 399 RMB scope",()=>{
  const d=trace("dispatch"),q=report.qa;
  assert.equal(report.brief,read("brief.txt").toString().trim());
  assert.equal(report.brief,d.brief);
  assert.deepEqual(report.quote,d.quote);
  assert.deepEqual([report.quote.price,report.quote.days,report.quote.inputs.rounds],[399,3,1]);
  assert.deepEqual(d.scan.tasks,{image:6,video:3,voice:15});
  assert.deepEqual(report.tasks,d.tasks);
  assert.equal(d.tasks.length,9);
  const done=new Set();
  for(const task of d.tasks){
    assert.ok(!done.has(task.id)&&task.dependsOn.every(dep=>done.has(dep)),task.id);
    done.add(task.id);
  }
  assert.equal(d.tasks.filter(t=>t.stage==="竖屏镜头").length,3);
  assert.equal(report.photos.length,6);
  assert.equal(readdirSync(join(__dirname,"../case399/photos")).filter(f=>f.endsWith(".jpg")).length,6);
  assert.equal(report.voice.sampleCount/report.voice.sampleRateHz,15);
  assert.equal(q.decode,"PASS");
  const [video,audio]=q.streams;
  assert.deepEqual([video.width,video.height,video.codec_name,+video.duration,+video.nb_frames],[1080,1920,"h264",15,360]);
  assert.equal(audio.codec_name,"aac");
  assert.ok(Math.abs(+audio.duration-15)<0.1);
  const srt=read("captions.srt").toString();
  assert.equal(srt.split("-->").length-1,3);
  assert.equal(report.copy.final.captions.length,3);
  for(const caption of report.copy.final.captions)assert.ok(srt.includes(caption));
});

test("Client ZIP matches the recorded hash and contains the exact published files plus delivery instructions",()=>{
  const zip=read("morning-blue.zip"),pkg=trace("package");
  assert.equal(zip.length,pkg.zipBytes);
  assert.equal(sha(zip),pkg.sha256);
  const paths=["quote.txt","copy.txt","morning-blue.mp4","voice.wav","captions.srt","score.mp3",
    ...report.photos.map(p=>"photos/"+String(p.id).padStart(2,"0")+".jpg")];
  const hashes=new Set(paths.map(p=>sha(read(p))));
  assert.equal(hashes.size,12);
  assert.equal(pkg.files.length,12);
  assert.deepEqual(trace("replay-package").files,pkg.files);
  assert.deepEqual(new Set(pkg.files.map(f=>f.sha256)),hashes);
  // Python ZipFile writes known-size local headers to the seekable archive used in this case.
  const members=new Map();
  let i=0;
  while(zip.readUInt32LE(i)===0x04034b50){
    const length=zip.readUInt32LE(i+18),nameLength=zip.readUInt16LE(i+26);
    const name=zip.toString("utf8",i+30,i+30+nameLength);
    assert.equal(zip.readUInt16LE(i+8),8);
    assert.ok(!members.has(name));
    const offset=i+30+nameLength+zip.readUInt16LE(i+28);
    members.set(name,inflateRawSync(zip.subarray(offset,offset+length),{maxOutputLength:32*1024*1024}));
    i=offset+length;
  }
  assert.equal(zip.readUInt32LE(i),0x02014b50);
  for(const file of pkg.files){
    const data=members.get(file.name);
    assert.equal(data?.length,file.bytes,file.name);
    assert.equal(sha(data),file.sha256,file.name);
    members.delete(file.name);
  }
  assert.deepEqual([...members.keys()],["晨蓝陶杯-样片/交付说明.txt"]);
});
