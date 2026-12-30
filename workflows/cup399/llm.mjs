// Local CPU run. Set CUP_LLM_HOME to a folder containing model.gguf and node_modules.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {pathToFileURL,fileURLToPath} from "node:url";
import {createRequire} from "node:module";
const start=new Date().toISOString();
const here=path.dirname(fileURLToPath(import.meta.url));
const home=process.env.CUP_LLM_HOME||path.join(os.tmpdir(),"ainav-cup399","llm");
const load=createRequire(path.join(home,"package.json"));
const output=process.argv[2]||path.resolve(here,"../../case399/trace/llm.json");
const original=fs.readFileSync(path.join(here,"brief.txt"),"utf8").trim();
const brief=original.replace("一款","1款");
const cfg={contextSize:2048,threads:10,batchSize:256};
const data={start,model:"Qwen3-0.6B-GGUF Q8_0",engine:"node-llama-cpp "+load("./node_modules/node-llama-cpp/package.json").version,node:process.version,cpu:os.cpus()[0].model,gpu:false,cfg,original,brief,
  normalization:"原文一款改写为1款，使数量可通过订单节点的阿拉伯数字校验。",steps:[]};
const now=()=>new Date().toISOString();
function save(){
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,JSON.stringify(data,null,2)+"\n");
}
async function timed(id,fn){
  const step={id,start:now()},a=performance.now();
  data.steps.push(step);
  try{return await fn(step);}
  catch(e){step.error=String(e.message);throw e;}
  finally{step.ms=Number((performance.now()-a).toFixed(2));step.end=now();save();console.log(id,step.ms,step.raw||step.error||"");}
}
const {getLlama,LlamaCompletion}=await timed("engineImport",()=>import(pathToFileURL(load.resolve("node-llama-cpp"))));
const llama=await timed("llamaInit",()=>getLlama({gpu:false,build:"never"}));
try{
const model=await timed("modelLoad",()=>llama.loadModel({modelPath:path.join(home,"model.gguf"),gpuLayers:0}));
async function infer(id,system,instruction,fields,temperature,seed){
  return timed(id,async step=>{
    const context=await model.createContext(cfg);
    try{
      const grammar=await llama.createGrammarForJsonSchema({type:"object",properties:Object.fromEntries(fields.map(f=>[f,{type:"string"}])),required:fields,additionalProperties:false});
      const seq=context.getSequence();
      const comp=new LlamaCompletion({contextSequence:seq});
      const prompt=["<|im_start|>system",system+"<|im_end|>","<|im_start|>user",instruction+" /no_think<|im_end|>","<|im_start|>assistant","<think>","","</think>","",""].join("\n");
      Object.assign(step,{system,instruction,fields,temperature,seed});
      const a=performance.now();
      step.raw=await comp.generateCompletion(model.tokenize(prompt,true),{grammar,maxTokens:340,temperature,seed,topP:0.85,customStopTriggers:["<|im_end|>"]});
      const seconds=(performance.now()-a)/1000;
      step.generateMs=Number((seconds*1000).toFixed(2));
      step.inputTokens=seq.tokenMeter.usedInputTokens;
      step.outputTokens=seq.tokenMeter.usedOutputTokens;
      step.tokensPerSecondIncludingPrompt=Number((step.outputTokens/seconds).toFixed(2));
      return JSON.parse(step.raw);
    } finally {await context.dispose();}
  });
}
const keys=["product","variants","images","duration","orientation","voice","budget","revisions","deadline"];
const instructions="只抄原文里的连续短语，不要改字。数字必须带单位。依次提取 product 商品名，variants 几款，images 几张，duration 几秒，orientation 横屏或竖屏，voice 语言加配音，budget 几元，revisions 几次修改，deadline 交期。只返回 JSON。";
data.extracted=await infer("extract","你是中文订单信息提取员。",instructions+"\n订单原文："+brief,keys,0,1);
const flow=load(path.resolve(here,"../studio-intake.json"));
const verify=flow.nodes.find(n=>n.name==="核对原文与缺项").parameters.jsCode;
const review=(record)=>new Function("$","$input",verify)(()=>({first:()=>({json:{brief,orderId:"CUP399",mode:"local"}})}),{first:()=>({json:{message:{content:JSON.stringify(record)}}})})[0].json;
data.order=await timed("verify",step=>{
  step.modelOnly=review(data.extracted);
  const repaired={...data.extracted};
  step.repairs={};
  if(step.modelOnly.questions.length){
    const patterns={product:/上新\d+款([^，。]+)/,variants:/\d+款/,images:/\d+张/,duration:/\d+秒/,orientation:/竖屏|横屏/,voice:/[\u4e00-\u9fff]+配音/,budget:/\d+元/,revisions:/\d+次修改/,deadline:/\d+个工作日交付/};
    for(const [k,re] of Object.entries(patterns)){
      const m=brief.match(re); const found=m?.[1]||m?.[0];
      if(found&&repaired[k]!==found)step.repairs[k]=repaired[k]=found;
    }
  }
  return review(repaired);
});
const writer="你给小咖啡店写上新文案，简洁，具体，自然，克制。";
const copyPrompt="根据商品资料为『晨蓝』写一个商品标题和一段正文。资料："+data.order.order.product+"，深蓝釉面，圆环杯把。画面有橘子、清晨的阳光、咖啡。正文只写能看到的细节和使用情境，不写价格、重量、容量、工艺、产地、功效。20至60字。JSON 字段 title、body。";
data.copy=await infer("copy",writer,copyPrompt,["title","body"],0.7,399);
data.end=now();save();
}finally{await llama.dispose();}
