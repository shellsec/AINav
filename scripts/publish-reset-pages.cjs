"use strict";
// Only the two authorized HTML pages receive a short-lived view of AI HOT.
// The raw responses, full post texts and the cache are not committed.
const fs=require("node:fs");
const path=require("node:path");
const {createFeed,when,summary}=require("../reset-feed.js");
const marker='<script type="application/json" id="reset-snapshot">';
const prefix="ainav:reset-feed:1:";
const hour=3600000;
const origin="https://aiv123.com";
const client="AINav-reset/1.0 (+https://aiv123.com/resets.html)";
const stamp=()=>Date.now();

function brief(row,now){
  const news=summary(row.events,now);
  const ordered=row.events.slice().sort((a,b)=>when(b)-when(a));
  const picked=new Set([news.last,news.next,...ordered.slice(0,6)].filter(Boolean));
  return {...row,events:ordered.filter(e=>picked.has(e))};
}
function embed(html,data,home){
  const view=home?{at:data.at,entries:{codex:data.entries.codex},failed:data.failed.filter(k=>k==="codex")}:data;
  const text=JSON.stringify(view).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026");
  const anchor='  <script defer src="reset-feed.js';
  if(!html.includes(anchor)||html.includes(marker))throw Error("Missing or duplicate insertion point");
  return html.replace(anchor,()=> "  "+marker+text+"</script>\n"+anchor);
}
function parse(html){
  const raw=html.split(marker)[1]?.split("</script>")[0];
  if(!raw)return null;
  const item=JSON.parse(raw);
  if(!Number.isFinite(item.at)||!item.entries||!Array.isArray(item.failed))throw Error("Bad published reset view");
  return item;
}
async function refresh(old,request=fetch,now=stamp){
  const store=new Map(), entries={}, gates={}, errors={}, failed=[];
  const api=createFeed({
    location:new URL(origin+"/resets.html"),
    localStorage:{
      getItem:k=>store.get(k)??null,removeItem:k=>store.delete(k),
      setItem:(k,v)=>store.set(k,v)
    },
    fetch:(url,options)=>request(url,{...options,headers:{...options.headers,"User-Agent":client}})
  },now);
  const read=k=>JSON.parse(store.get(prefix+k)||"null");
  const set=(k,v)=>{if(v)store.set(prefix+k,JSON.stringify(v));};
  set("blocked",old?.blocked);
  for(const {id} of api.services){
    set(id,old?.entries?.[id]);
    set("next:"+id,old?.gates?.[id]);
    set("errors:"+id,old?.errors?.[id]);
    if(Math.max(read("blocked"),read("next:"+id))<=now()){
      try {await api.load(id);}
      catch(err){failed.push(id); console.warn(id,err.message);}
    }else if(old?.failed?.includes(id)||read("blocked")>now())failed.push(id);
    // peek discards expired entries. Never restore a withdrawn revision.
    if(api.peek(id))entries[id]=brief(read(id),now());
    if(read("next:"+id))gates[id]=read("next:"+id);
    if(read("errors:"+id))errors[id]=read("errors:"+id);
  }
  return {at:now(),entries,gates,errors,failed,blocked:read("blocked")||0};
}
function changed(prior,next) {
  if(!prior||next.at-prior.at>=6*hour||next.blocked!==prior.blocked)return true;
  if(JSON.stringify(prior.failed)!==JSON.stringify(next.failed))return true;
  if(next.failed.length)return true;
  return Object.keys({...prior.entries,...next.entries}).some(k=>{
    const before=prior.entries[k],after=next.entries[k];
    return before?.revision!==after?.revision || (after && before.fetchedAt+20*hour<next.at);
  });
}
async function main(){
  const output=process.env.GITHUB_OUTPUT;
  const bootstrap=process.env.RESET_BOOTSTRAP;
  let view,previous;
  if(bootstrap){
    view=JSON.parse(bootstrap);
    if(!view.entries?.codex || Math.abs(stamp()-view.at)>24*hour)throw Error("Invalid initial snapshot");
  }else{
    const response=await fetch(origin+"/resets.html",{redirect:"error",signal:AbortSignal.timeout(30000),headers:{"Cache-Control":"no-cache"}});
    if(!response.ok)throw Error("Cannot verify existing page: "+response.status);
    previous=parse(await response.text());
    if(!previous && process.env.GITHUB_EVENT_NAME==="push"){console.log("Awaiting first dispatch.");return;}
    if(!previous)throw Error("Missing published view. Initialize via workflow_dispatch.");
    if(previous.blocked>stamp() && process.env.GITHUB_EVENT_NAME==="schedule"){
      console.log("Upstream cooldown in effect.");
      return;
    }
    view=await refresh(previous);
    if(process.env.GITHUB_EVENT_NAME==="schedule" && !changed(previous,view)){
      console.log("No revision change.");
      return;
    }
  }
  for(const file of ["index.html","resets.html"]){
    const published=embed(fs.readFileSync(file,"utf8"),view,file==="index.html");
    if(!parse(published))throw Error("Missing reset view");
    fs.writeFileSync(path.join(process.env.PAGES_DIR||"_site",file),published);
  }
  console.log("Prepared",Object.keys(view.entries).length,"platforms. Delayed:",view.failed.join(",")||"none");
  if(output)fs.appendFileSync(output,"ready=true\n");
}
module.exports={refresh,embed,parse,changed};
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
