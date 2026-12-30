'use strict';
// This launcher manages only the local AINav instance. No global installs or edits to ~/.n8n.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const net = require('node:net');
const { spawn, spawnSync } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');

const version = '2.50.21';
const home = path.join(os.tmpdir(), 'ainav-product', 'n8n');
const workflow = path.join(__dirname, 'product.json');
const cli = path.join(home, 'node_modules', 'n8n', 'bin', 'n8n');
const marker = path.join(home, 'published.sha256');
const pidFile = path.join(home, 'server.pid');
const logFile = path.join(home, 'service.log');
const base = 'http://127.0.0.1:8792';
const mode = process.argv[2] || 'start';
const env = {};
for (const [name,value] of Object.entries(process.env)) {
  // Don't pass the front-end server's provider keys or any external database settings.
  if (/^(PATH|PATHEXT|TEMP|TMP|TMPDIR|SYSTEMDRIVE|SYSTEMROOT|WINDIR|USERPROFILE|HOME|APPDATA|LOCALAPPDATA|PROGRAMFILES.*|COMSPEC|LANG|LC_ALL|PROCESSOR_ARCHITECTURE|NUMBER_OF_PROCESSORS|COMPUTERNAME|USERNAME|SHELL)$/i.test(name))
    env[name] = value;
}
Object.assign(env,{
  N8N_USER_FOLDER: path.join(home, 'profile'),
  N8N_LISTEN_ADDRESS: '127.0.0.1', N8N_HOST:'127.0.0.1', N8N_PORT:'8792',
  N8N_PROTOCOL: 'http', N8N_WEBHOOK_URL: base+'/', N8N_RUNNERS_BROKER_PORT:'8793',
  N8N_RUNNERS_BROKER_LISTEN_ADDRESS:'127.0.0.1', NO_PROXY:'127.0.0.1,localhost',
  N8N_DIAGNOSTICS_ENABLED:'false', N8N_VERSION_NOTIFICATIONS_ENABLED:'false',
  N8N_VERSION_NOTIFICATIONS_WHATS_NEW_ENABLED:'false', N8N_DYNAMIC_BANNERS_ENABLED:'false',
  N8N_LICENSE_AUTO_RENEW_ENABLED:'false', N8N_HIRING_BANNER_ENABLED:'false',
  N8N_PERSONALIZATION_ENABLED:'false', N8N_TEMPLATES_ENABLED:'false',
  N8N_DISABLE_UI:'true', N8N_PUBLIC_API_DISABLED:'true',
  N8N_COMMUNITY_PACKAGES_ENABLED:'false', N8N_UNVERIFIED_PACKAGES_ENABLED:'false',
  N8N_BLOCK_ENV_ACCESS_IN_NODE:'true', SCARF_ANALYTICS:'false',
  NODES_INCLUDE: JSON.stringify(['webhook','filter','httpRequest','respondToWebhook'].map(n=>'n8n-nodes-base.'+n)),
  N8N_SSRF_PROTECTION_ENABLED:'true', N8N_SSRF_ALLOWED_IP_RANGES:'127.0.0.1/32',
  EXECUTIONS_DATA_SAVE_ON_ERROR:'none', EXECUTIONS_DATA_SAVE_ON_SUCCESS:'none',
  EXECUTIONS_DATA_SAVE_ON_PROGRESS:'false', EXECUTIONS_DATA_SAVE_MANUAL_EXECUTIONS:'false',
  N8N_LOG_LEVEL:'warn', GENERIC_TIMEZONE:'Asia/Shanghai',
  NPM_CONFIG_USERCONFIG:path.join(home,'npmrc'), NPM_CONFIG_GLOBALCONFIG:path.join(home,'global-npmrc')
});
function read(file) { return fs.existsSync(file) ? fs.readFileSync(file,'utf8').trim() : ''; }
function command(args, name) {
  const p = spawnSync(process.execPath,args,{cwd:home,env,windowsHide:true,stdio:'inherit'});
  if (p.error || p.status !== 0) throw new Error(name+' failed (exit '+p.status+').');
}
function install() {
  if (parseInt(process.versions.node,10)<24) throw new Error('Use Node.js 24 or later.');
  const file = path.join(home,'package.json');
  if (!fs.existsSync(file)) fs.writeFileSync(file,JSON.stringify({name:'ainav-studio-n8n',private:true}));
  const owner = JSON.parse(read(file));
  if (owner.name !== 'ainav-studio-n8n' || !owner.private) throw new Error('Unknown npm project in '+home);
  if (fs.existsSync(cli) && JSON.parse(read(path.join(home,'node_modules/n8n/package.json'))).version === version
      && fs.existsSync(path.join(home,'package-lock.json'))) return;
  const npm = path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js');
  if (!fs.existsSync(npm)) throw new Error('Install n8n@'+version+' in '+home+' with npm --prefix.');
  command([npm,'install','--prefix',home,'--save-exact','--no-audit','--no-fund','--legacy-peer-deps','n8n@'+version],'isolated install');
}
async function ready() {
  try {
    const r = await fetch(base+'/healthz/readiness',{signal:AbortSignal.timeout(1600),redirect:'error'});
    if(!r.ok || (await r.json()).status!=='ok') return false;
    return registered(env.N8N_USER_FOLDER);
  } catch { return false; }
}
function registered(profile) {
  const dbFile=path.join(profile,'.n8n','database.sqlite');
  if(!fs.existsSync(dbFile)) return false;
  const {DatabaseSync}=require('node:sqlite');
  const db=new DatabaseSync(dbFile,{readOnly:true});
  try {
    return !!db.prepare("SELECT 1 FROM webhook_entity WHERE webhookPath=? AND method=? AND workflowId=?")
      .get('ainav-product','POST','AINavProduct0001');
  } finally { db.close(); }
}
function ourPid() {
  const pid = Number(read(pidFile));
  if (!Number.isSafeInteger(pid) || pid<=1) return null;
  try { process.kill(pid,0); } catch { return null; }
  // Defend against stale PID files before attempting stop.
  const win=process.platform==='win32';
  const p=spawnSync(win?'powershell.exe':'ps',win?
    ['-NoProfile','-NonInteractive','-Command','(Get-CimInstance Win32_Process -Filter "ProcessId='+pid+'").CommandLine']:
    ['-p',String(pid),'-o','args='],{encoding:'utf8',windowsHide:true});
  if (!p.stdout?.includes(cli) || !p.stdout.includes('start')) throw new Error('PID belongs to another process. No action taken.');
  return pid;
}
function assertFree(port) {
  return new Promise((resolve,reject)=>{
    const srv=net.createServer();
    srv.once('error',() => reject(new Error('Port '+port+' in use. No existing instance will be changed.')));
    srv.listen(port,'127.0.0.1',()=>srv.close(resolve));
  });
}
async function main() {
  if (!['start','status','stop','restart','install'].includes(mode)) throw new Error('Usage: node start.cjs [start|status|stop|restart|install]');
  const pid=ourPid();
  if (mode==='status') {
    const ok=!!pid && await ready();
    console.log(ok?'ready '+base+'/webhook/ainav-product':'offline');
    process.exitCode=ok?0:1;
    return;
  }
  if (mode==='stop' || mode==='restart') {
    if (pid) {
      process.kill(pid,'SIGTERM');
      for(let i=0;i<50;i++) {
        try { process.kill(pid,0); } catch { break; }
        await delay(200);
      }
      if (ourPid()) throw new Error('n8n still running.');
      fs.unlinkSync(pidFile);
    }
    if (mode==='stop') return;
  } else if(pid) {
    if (!await ready()) throw new Error('Waiting for n8n, check '+logFile);
    console.log('ready '+base+'/webhook/ainav-product');
    return;
  }
  fs.mkdirSync(env.N8N_USER_FOLDER,{recursive:true});
  install();
  if (mode==='install') return;
  await assertFree(8792);
  await assertFree(8793);
  const hash=crypto.createHash('sha256').update(fs.readFileSync(workflow)).update(version).digest('hex');
  if (read(marker)!==hash || !fs.existsSync(path.join(env.N8N_USER_FOLDER,'.n8n','database.sqlite'))) {
    command([cli,'import:workflow','--input='+workflow],'import');
    command([cli,'publish:workflow','--id='+JSON.parse(read(workflow)).id],'publish');
    fs.writeFileSync(marker,hash);
  }
  const log=fs.openSync(logFile,'a');
  const child=spawn(process.execPath,[cli,'start'],{cwd:home,env,detached:true,windowsHide:true,stdio:['ignore',log,log]});
  fs.closeSync(log);
  fs.writeFileSync(pidFile,String(child.pid));
  child.unref();
  for(let i=0;i<150;i++) {
    if (child.exitCode!==null) break;
    if(await ready()) {
      console.log('ready '+base+'/webhook/ainav-product');
      return;
    }
    await delay(700);
  }
  throw new Error('Could not start n8n. Check '+logFile);
}
if (require.main===module) main().catch(err=>{console.error(err.message);process.exitCode=1;});
else module.exports={env,home,cli,workflow,install,assertFree,registered};
