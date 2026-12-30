"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const {refresh,changed,embed,parse}=require("./publish-reset-pages.cjs");
const hr=3600000, now=Date.parse("2026-12-30T10:00:00Z");
const json=obj=>new Response(JSON.stringify({schemaVersion:1,...obj}),{headers:{ETag:'"r1"'}});
function source(revision,events,requests){
  return async url=>{
    const [,product,part]=url.match(/\/([\w-]+)-resets\/(status|recent)$/);
    requests.push(product+"/"+part);
    return json(part==="status"?{product,revision}:{revision,timezone:"Asia/Shanghai",events});
  };
}
const row={id:"1",type:"direct_reset",occurredOn:"2026-12-28",presentation:{phase:"completed"},
  title:"Example",posts:[{text:"never retain post content"}]};

test("page snapshots store limited fields, share Codex and recheck only versions",async()=>{
  const requests=[],a=await refresh(null,source("1",[row],requests),()=>now);
  assert.equal(requests.length,10);
  assert.equal(Object.keys(a.entries).length,5);
  const html='  <script defer src="reset-feed.js?v=3"></script>';
  const home=embed(html,a,true),monitor=embed(html,a,false);
  assert.deepEqual(Object.keys(parse(home).entries),["codex"]);
  assert.deepEqual(parse(monitor),a);
  assert.doesNotMatch(home+monitor,/never retain/);
  const b=await refresh(a,source("1",[],requests),()=>now+hr);
  assert.equal(requests.length,15);
  assert.equal(changed(a,b),false);
  const c=await refresh(b,source("2",[],requests),()=>now+2*hr);
  assert.equal(changed(b,c),true);
  assert.equal(c.entries.codex.events.length,0);
});
test("one upstream denial pauses all services, cached views expire",async()=>{
  const a=await refresh(null,source("1",[row],[]),()=>now);
  let calls=0;
  const deny=async()=>{calls++;return new Response(null,{status:567});};
  const b=await refresh(a,deny,()=>now+hr);
  assert.equal(calls,1);
  assert.ok(b.blocked>=now+2*hr);
  assert.equal(b.entries.codex.events[0].id,"1");
  await refresh(b,deny,()=>now+hr+1000);
  assert.equal(calls,1);
  const expired=await refresh(b,deny,()=>now+26*hr);
  assert.deepEqual(expired.entries,{});
});
test("embedded fields cannot end an inline script",()=>{
  const html='  <script defer src="reset-feed.js?v=3"></script>';
  const sample={at:now,entries:{codex:{title:"</script><script>p</script>"}},failed:[]};
  const out=embed(html,sample,false);
  assert.doesNotMatch(out,/<script>p/);
  assert.deepEqual(parse(out),sample);
});
