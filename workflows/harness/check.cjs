'use strict';
// Validate the exported handoff without running user-provided instructions.
const fs=require('node:fs');
const assert=require('node:assert/strict');
if(!process.argv[2]){console.error('Usage: node check.cjs studio-product.json');process.exit(2);}
const plan=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
assert.ok(['product','drama','shop','game','blender'].includes(plan.template),'Unknown template');
assert.equal(typeof plan.brief,'string');
assert.ok(plan.brief.trim().length>=3&&plan.brief.length<=600);
assert.equal(plan.tasks.length,4);
const serial=plan.tasks[2].dependsOn.includes('B');
const deps=[[],['A'],serial?['B']:['A'],['B','C']];
const finished=new Set(),next=[];
plan.tasks.forEach((row,i)=>{
  assert.equal(row.id,'ABCD'[i]);
  assert.equal(typeof row.accepted,'boolean');
  assert.deepEqual(row.dependsOn,deps[i]);
  assert.equal(row.workspace,'studio-'+plan.template+'-'+row.id.toLowerCase());
  for(const k of ['scope','instruction','acceptance'])assert.ok(typeof row[k]==='string'&&row[k].trim());
  const ready=row.dependsOn.every(id=>finished.has(id));
  if(row.accepted){assert.ok(ready,'Missing prerequisite for '+row.id);finished.add(row.id);}
  else if(ready)next.push(row.id);
});
console.log('已验收 '+finished.size+'/4，下一步 '+(next.join('、')||'人工确认交付范围'));
