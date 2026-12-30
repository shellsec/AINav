const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {systems,scores,delta,pairs,payback} = require('../blender-hardware-data.js');
const get = id => systems.find(r=>r.id===id);
test('价格指向明确配置，统一内存不能改变同芯片的公开成绩',()=>{
  assert.equal(systems.length,13);
  assert.equal(new Set(systems.map(s=>s.id)).size,systems.length);
  for(const s of systems) {
    const [device,score,n]=scores[s.chip];
    assert.ok(device && score>0 && Number.isInteger(n) && n>0);
    assert.ok(s.lo>=0 && s.hi>=s.lo);
    if(s.link.startsWith('https://www.apple.com.cn/')) {
      const sku = s.ram.split(' ')[0]+'-memory-'+s.detail.split(' ')[0]+'-storage';
      assert.ok(s.link.endsWith(sku.toLowerCase()),s.id);
      assert.equal(s.lo,s.hi);
    }
  }
  assert.equal(get('s64').chip,get('s128').chip);
  assert.equal(get('s128d').chip,get('b128').chip);
  assert.equal(get('s128d').detail,get('b128').detail);
  assert.equal(Math.round((scores.max[1]/scores.fast[1]-1)*100),5);
  assert.equal(pairs.length,8);
  assert.deepEqual(delta(0),[12000,12000]);
  assert.deepEqual(delta(3),[10500,10500]);
  assert.deepEqual(delta(7),[21399,23499]);
});
test('净差价按受益订单计算，零收益、无差价、分进位、无效输入',()=>{
  assert.deepEqual(payback('12000','10','24','0'),{required:50,monthly:500,months:null,net:-12000});
  assert.equal(payback(12000,10,24,50).months,24);
  assert.equal(payback(12000,10,24,50).net,0);
  assert.equal(payback(12000,10,24,49.99).months,25);
  assert.equal(payback(12000,10,24,49.99).net,-2.4);
  assert.equal(payback(1,3,1,0).required,.34);
  assert.equal(payback(0,1,1,0).months,0);
  for(const args of [['',1,1,0],[1,0,1,0],[1,2.2,3,0],[1,1,121,0],[1,1,2,-1],[2,4,3,'0.999']]){
    assert.equal(payback(...args),null);
  }
});
test('收音机实测脚本、图片与试机记录一致',()=>{
  const read=f=>fs.readFileSync(path.resolve(__dirname,'../studio-examples/blender',f));
  const digest=f=>createHash('sha256').update(read(f)).digest('hex');
  const report=JSON.parse(read('upgrade-test/sample/results.json'));
  assert.equal(report.buildSha256,digest('build.py'));
  assert.deepEqual([report.device,report.threads,report.triangles,report.meshObjects],['CPU',16,100532,90]);
  assert.deepEqual(report.renders.map(r=>[r.maxSamples,r.seconds,r.cumulativePeakMiB]),[[8,2.395,587.54],[28,19.245,1508.2]]);
  for(const r of report.renders) assert.equal(digest('upgrade-test/sample/'+r.filename),r.sha256);
  assert.equal(read('upgrade-test/trial.zip').subarray(0,2).toString(),'PK');
});
