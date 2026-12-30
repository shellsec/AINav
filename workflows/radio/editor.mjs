// One local text agent with an editorial brief and a bounded output contract.
// No model output is interpreted as JS, a file path, HTML, or a command.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
const start=performance.now(),root=path.resolve(process.argv[2]);
const home=process.env.PRODUCT_LLM_HOME||process.env.CUP_LLM_HOME||path.join(os.tmpdir(),"ainav-cup399","llm");
const requireLocal=createRequire(path.join(home,"package.json"));
const evidence=JSON.parse(fs.readFileSync(path.join(root,"facts.json"),"utf8"));
const {getLlama,LlamaCompletion}=await import(pathToFileURL(requireLocal.resolve("node-llama-cpp")));
const runtime=await getLlama({gpu:false,build:"never"});
const model=await runtime.loadModel({modelPath:path.join(home,"model.gguf"),gpuLayers:0});
const elapsed=t=>+((performance.now()-t)/1000).toFixed(4);
const log={engine:"node-llama-cpp "+requireLocal("./node_modules/node-llama-cpp/package.json").version,
  model:"Qwen3-0.6B Q8_0",threads:10,device:"CPU",initS:elapsed(start),calls:[]};
async function ask(task,prompt,properties){
  const t=performance.now();
  const ctx=await model.createContext({contextSize:3072,threads:10,batchSize:256});
  try {
    const grammar=await runtime.createGrammarForJsonSchema({type:"object",properties,required:Object.keys(properties),additionalProperties:false});
    const seq=ctx.getSequence(),completion=new LlamaCompletion({contextSequence:seq});
    const text=["<|im_start|>system","你是中文设计编辑。根据提供的外观资料写作，不编造功能、真实客户或体验。只输出要求的 JSON。<|im_end|>","<|im_start|>user",prompt+" /no_think<|im_end|>","<|im_start|>assistant","<think>","","</think>","",""].join("\n");
    const tokens=model.tokenize(text,true),since=performance.now();
    const response=await completion.generateCompletion(tokens,{grammar,maxTokens:340,temperature:.2,topP:.85,seed:42,customStopTriggers:["<|im_end|>"]});
    const dt=elapsed(since);
    const result=JSON.parse(response);
    log.calls.push({task,prompt,result,inputTokens:seq.tokenMeter.usedInputTokens,outputTokens:seq.tokenMeter.usedOutputTokens,
      generateS:dt,seconds:elapsed(t),tokensPerSecond:+(seq.tokenMeter.usedOutputTokens/dt).toFixed(2)});
    return result;
  } finally {await ctx.dispose();}
}
try{
  const title=["给桌面一抹橘","转过来才见橘","橘色躲在哪","一圈橘色窄边"];
  const lead=await ask("商单构思",JSON.stringify(evidence)+"。为桌面收音机外观设计配三页图文。title 从候选标题中选一个，front 写一句关于象牙白正面与橘色外壳的观察，question 写一句关于大家喜欢什么配色的问句。每句最多26个汉字。",{title:{enum:title},front:{type:"string"},question:{type:"string"}});
  await ask("提案定位","桌面设计工作室以收音机为提案样稿，标题是「"+lead.title+"」。写一句与品牌沟通的定位介绍 intro，说明如何用一组图展示产品的颜色和细节，不超过42个汉字。为合作邀请写一句询问品牌能否提供三视图与尺寸的问句 invite，最多36个字。不写营销承诺或实际数据。",{intro:{type:"string"},invite:{type:"string"}});
  log.seconds=elapsed(start);
  fs.writeFileSync(path.join(root,"draft.json"),JSON.stringify(log,null,2)+"\n");
} finally {await model.dispose();await runtime.dispose();}
