"use strict";
const fs=require("node:fs"), path=require("node:path");
const root=path.resolve(__dirname,"../../case399");
fs.mkdirSync(path.join(root,"trace"),{recursive:true});
const began=new Date().toISOString(), t0=performance.now();
const planner=require("../../local-plans.js");
const desk=require("../../studio-orders.js");
const flow=require("../studio-intake.json");
const brief=fs.readFileSync(path.join(__dirname,"brief.txt"),"utf8").trim();
const steps=[];
function stage(label,fn) {
 const start=new Date().toISOString(),ts=performance.now();
 const data=fn();
 steps.push({label,start,end:new Date().toISOString(),ms:+(performance.now()-ts).toFixed(3)});
 return data;
}
const read=json=>({first:()=>({json})});
function run(name,input,previous={}) {
 const node=flow.nodes.find(n=>n.name===name);
 const exec=new Function("$input","$","$execution",node.parameters.jsCode);
 return exec(read(input),k=>read(previous[k]),{id:"399-CUP"})[0].json;
}
const analysis=stage("客户需求拆解",()=>{
 const normalized=brief.replace("一款","1款");
 const scan=desk.analyze(normalized);
 const extract=re=>normalized.match(re)?.[0]||"";
 const fields={product:extract(/钴蓝釉陶杯/),variants:extract(/\d+款/),images:extract(/\d+张/),duration:extract(/\d+秒/),orientation:extract(/竖屏/),
   voice:extract(/含?普通话配音/),budget:extract(/\d+元/),revisions:extract(/\d+次修改/),deadline:extract(/\d+个工作日交付/)};
 const input=run("校验输入",{mode:"local",model:"rules",customerBrief:normalized});
 const result=run("核对原文与缺项",{message:{content:JSON.stringify(fields)}},{"校验输入":input});
 if(result.questions.length || scan.id!=="solo")throw Error(JSON.stringify(result));
 return {scan,fields,result};
});
const {result}=analysis;
const useLLM=process.argv.includes("--from-llm");
if(useLLM)stage("核对本地模型与规则提取结果",()=>{
 const generated=JSON.parse(fs.readFileSync(path.join(root,"trace/llm.json"),"utf8"));
 if(generated.original!==brief || generated.order.status!=="待人审")throw Error("模型结果与原文不符或仍有缺项");
 for(const k of Object.keys(result.order)){
   if(generated.order.order[k]!==result.order[k])throw Error("规则与模型提取不同，需复核 "+k);
 }
 result.order=generated.order.order;
});
const quote=stage("核算报价",()=>{
 const s=planner.initial(analysis.scan.id),v=desk.defaults(s.plan.id);
 const o=result.order;
 s.steps.image.amount=o.images;
 s.steps.video.amount=Math.ceil(o.duration/5);
 s.steps.voice.amount=o.duration;
 v.rounds=o.revisions;v.days=analysis.scan.days;
 const q=desk.quote(s,v);
 if(!q||q.floor>v.price||v.price>o.budget||q.tight)throw Error("需另行协商价格或排期");
 return {inputs:v,assumptions:s.settings,capital:q.capital,minutes:q.minutes,electric:q.q.electric,labor:q.labor,
   platform:q.fee,cost:q.costs,floor:q.floor,target:q.target,price:v.price,net:q.net,days:v.days};
});
if(!process.argv.includes("--sample"))throw Error("仅用 --sample 执行样片演练，正式订单另需书面确认。");
const tasks=stage("样片派工",()=>{
 const r=run("派工清单",{"审核决定":"已核对原文与授权，生成清单"},{"核对原文与缺项":result});
 if(!r.tasks.length)throw Error("派工失败");
 return r.tasks.map(task=>({...task,tool:task.id.includes("shot-")?"本机三维渲染":task.id.endsWith("-photo")?"ImageGen":task.tool}));
});
const data={began,brief,mode:(useLLM?"本地 Qwen + ":"")+"本地规则 + 直接执行 n8n 模板中的代码节点，模拟审核，仅限样片，无外发",...analysis,quote,tasks,steps};
fs.writeFileSync(path.join(root,"brief.txt"),brief+"\n");
fs.writeFileSync(path.join(root,"quote.txt"),["晨蓝陶杯 · 商品上新制作报价单","订单 "+result.orderId+"　｜　模拟项目","",
 "项目总价　¥"+quote.price+"（人民币）","制作周期　样稿与资料确认后 "+quote.days+" 个工作日","含 "+quote.inputs.rounds+" 轮集中微调。方向更改或新增规格另议。","",
 "01　商品文案 1 份，含标题、正文及短视频分镜",
 "02　方形场景图 "+result.order.images+" 张，1024 × 1024，JPG",
 "03　竖屏短片 1 条，"+result.order.duration+" 秒，1080 × 1920，MP4",
 "04　普通话配音 1 条，15 秒，WAV；附字幕 SRT",
 "","本次为 AI 辅助创意样片，以示意图为依据。公开商用前需对照实拍核对釉色和器形，并确认素材与音色使用范围。","未收款，未对外发货。"].join("\n"));
data.ended=new Date().toISOString();data.ms=+(performance.now()-t0).toFixed(3);
fs.writeFileSync(path.join(root,useLLM?"trace/dispatch.json":"trace/intake.json"),JSON.stringify(data,null,2));
console.log(data.began,data.steps,quote,tasks.length);
