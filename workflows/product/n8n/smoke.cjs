'use strict';
// End-to-end test in an independent database. No requests touch port 8791 or the production webhook.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const http = require('node:http');
const { spawn, spawnSync } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const assert = require('node:assert/strict');
const { env, home, cli, workflow, install, assertFree, registered } = require('./start.cjs');

async function smoke() {
  fs.mkdirSync(home,{recursive:true});
  install();
  await assertFree(8795);
  await assertFree(8796);
  const directory=fs.mkdtempSync(path.join(home,'check-'));
  const base='http://127.0.0.1:8795';
  const file=path.join(directory,'check.json');
  const data=JSON.parse(fs.readFileSync(workflow,'utf8'));
  const request={job:crypto.randomBytes(16).toString('hex'),token:crypto.randomBytes(32).toString('hex')};
  const stages=[], invalid=[];
  let gotAck=false,child;
  const mock = http.createServer(async(req,res)=>{
    const chunks=[];
    for await (const c of req) chunks.push(c);
    const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    const ok=body.job===request.job&&body.token===request.token&&req.method==='POST'&&req.url==='/internal/step';
    if(!ok) invalid.push('invalid request');
    else stages.push(body.stage);
    if(body.stage==='plan' && ok) {
      for(let i=0;i<40&&!gotAck;i++) await delay(100);
      if(!gotAck) invalid.push('late acknowledgement');
    }
    res.writeHead(ok?200:403,{'Content-Type':'application/json'});
    res.end(JSON.stringify(ok?request:{}));
  });
  await new Promise(resolve=>mock.listen(0,'127.0.0.1',resolve));
  try {
    for(const n of data.nodes.filter(n=>n.type.endsWith('.httpRequest'))) {
      assert.equal(n.parameters.url,'http://127.0.0.1:8791/internal/step');
      n.parameters.url='http://127.0.0.1:'+mock.address().port+'/internal/step';
    }
    fs.writeFileSync(file,JSON.stringify(data));
    const options={env:{...env,N8N_USER_FOLDER:directory,N8N_PORT:'8795',N8N_RUNNERS_BROKER_PORT:'8796',N8N_WEBHOOK_URL:base+'/'},
      cwd:home,windowsHide:true,stdio:'inherit'};
    for(const args of [['import:workflow','--input='+file],['publish:workflow','--id='+data.id]]) {
      const p=spawnSync(process.execPath,[cli,...args],options);
      assert.equal(p.status,0,'n8n '+args[0]+' failed');
    }
    child=spawn(process.execPath,[cli,'start'],options);
    let ready=false;
    for(let i=0;i<120;i++) {
      if(child.exitCode!==null) throw new Error('Failed to start test server.');
      await delay(800);
      try {
        const r=await fetch(base+'/healthz/readiness',{signal:AbortSignal.timeout(1200)});
        if(r.ok&&(await r.json()).status==='ok' && registered(directory)) { ready=true; break; }
      } catch {}
    }
    assert.ok(ready,'Startup timed out');
    const post=(payload)=>fetch(base+'/webhook/ainav-product',{method:'POST',
      headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(10000)});
    const bad=await post({...request,job:'not-an-order'});
    assert.ok(bad.ok,'Test webhook not registered');
    await delay(500);
    const ack=await post(request);
    gotAck=ack.ok;
    assert.ok(gotAck,'Webhook failed');
    for(let i=0;i<100&&stages.length<5;i++) await delay(100);
    await delay(500);
    assert.deepEqual(invalid,[]);
    assert.deepEqual(stages,['plan','visual','voice','video','pack']);
    console.log(JSON.stringify({response:ack.status,stages,malformedDropped:true,productionCalls:0}));
  } finally {
    if(child && child.exitCode===null) child.kill();
    mock.close();
  }
}
smoke().catch(err=>{console.error(err.message);process.exitCode=1;});
