"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {activity,summary,windowText,checked}=require("../reset-ledger.js");
const {snapshot}=require("./refresh-reset-scan.cjs");

test("every reviewed entry links to original notices only",()=>{
  assert.equal(Object.keys(activity).length,5);
  for(const e of Object.values(activity).flat()) {
    const url=new URL(e.url);
    assert.ok(["www.anthropic.com","support.claude.com","x.com"].includes(url.host));
    assert.equal(url.protocol,"https:");
    assert.match(e.day,/^\d{4}-\d{2}-\d{2}$/);
    if(e.kind==="preview") assert.ok(Date.parse(e.start)<Date.parse(e.end));
  }
});
test("Only an active team window is a preview, expiry never becomes a confirmed reset",()=>{
  const preview={kind:"preview",day:"2026-12-29",start:"2026-12-29T16:00:00+08:00",end:"2026-12-30T16:00:00+08:00"};
  const rows=[{day:"2026-12-28",kind:"reset"},{day:"2026-12-29",kind:"report"},
    {day:"2026-12-30",kind:"credit"},{day:"2026-12-30",kind:"pending"},preview];
  const end=Date.parse(preview.end);
  assert.equal(windowText(preview),"12/29 16:00 – 12/30 16:00");
  assert.equal(summary("codex",end-1,false,rows).next,preview);
  const after=summary("codex",end,false,rows);
  assert.ok(!after.next);
  assert.match(after.past,/12\/29 · 用户反馈/);
  assert.equal(summary("codex",Date.parse(checked)+86400001).stale,true);
  assert.equal(summary("codex",end,true,[preview]).past,"No record");
});
test("Monitor snapshots include incomplete sources and candidates but no reviewed state",()=>{
  const report=snapshot({checkedAt:checked,sources:[{id:"codex",url:"https://developers.openai.com",error:"HTTP 429"}],
    candidates:[{service:"claude",url:"https://support.claude.com",reason:"活动相关",kind:"reset",state:"confirmed"}]});
  assert.equal(report.sources[0].scanned,null);
  assert.equal(report.sources[0].warning,"HTTP 429");
  assert.equal(report.candidates[0].kind,undefined);
  assert.equal(report.candidates[0].state,undefined);
});
