(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  function el(tag,txt){const e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e;}
  const stages=[
    ["找单与筛选","人工","负责人","对照渠道和历史挂牌，记录客户目标、预算、截止日和决策人。","留下需求摘要和下一次沟通时间。","无样本授权、交期做不到，先补资料或拒接。","看项目与找单渠道","studio-projects.html"],
    ["识别与拆单","本机可跑","千问 / MOBIUS + 负责人","把原话拆成业务、数量、规格、交期和不确定项。","保留模型初判、规则修正和分流原因。","跨业务、低置信度和无依据承诺交人工。","试判一句话","decision-model-plan.html#mobius"],
    ["报价与签约","辅助","负责人","单独核价工时、折旧、渠道和返修。明确源文件、授权范围、定金和尾款。","交付报价及按阶段付款约定，内部保留利润试算。","没有书面范围或托管确认前不排正式生产。","组合报价与利润","studio-lab.html#business"],
    ["收件与授权","辅助","本机服务 + 负责人","清洗照片元数据，核实素材来源，明确是否允许把品名交给云端。","生成工单和输入摘要。选用混合路线时记录授权时间和范围。","格式或权限不符时停下。只有一张图却要重建背面时需补参考。","查看输入约束","studio-lab.html#setup"],
    ["派工与签样","人工","项目负责人","划定可写文件，先出一张低清预览、灰模或交互原型。","记录签样版本、反馈、可修改范围和工时上限。","客户改方向时重估工时。当前商品流程没有强制签样停点，须在正式提交前另行确认。","按结果搭队伍","agent-teams.html"],
    ["制作与编排","本机可跑","n8n + 本机工具","商品按拆单、六张图、配音、视频和打包顺序运行。单机一次只处理一单。","保留每个节点起止时间、产物和错误。","算力繁忙时错峰处理。中断先查日志和外部账单，再决定是否重新生产。","看实测时间线","studio-lab.html#proof"],
    ["机器质检","本机可跑","校验脚本","核对订单状态、六张方图、字幕和 WAV，检查整包摘要和 11 个文件。","保存报告和确切 ZIP 的 SHA-256。GLB 另用模型脚本验证三轴尺寸。","包与报告不匹配立即阻止登记，不把解码通过当成内容合格。","查看校验步骤","#review"],
    ["人工复核","辅助","内部复核人","逐项核对实物、文案依据、读音、授权和交付范围。","留下复核人、时间、意见、结论和 ZIP 版本。","不通过时退回修改。修改后新包必须重新检查。","打开复核表","#review"],
    ["签收与结算","人工","负责人 + 客户","将带水印预览交客户确认，按约定核对托管款、尾款及平台状态。","保存客户签收、版本凭据、平台账单和回款日期。","缺签收、未按约付款或版本不一致时暂停正式交付。","看接单与交付","studio-lab.html#business"],
    ["归档与复盘","人工","运营负责人","按约归档和删除客户材料。计入失败、等待、返修、人工实耗和实际扣费。","订单净回款、有效时薪、失败原因、下次可复用范围。","未获授权不得把客户成果转作公开案例，超出留存期限按约处理。","估算下一批容量","#capacity"]
  ];
  function detail(i){
    const [name,state,owner,work,out,stop,label,href]=stages[i];
    [...$("stations").children].forEach((b,n)=>b.setAttribute("aria-pressed",String(i===n)));
    const block=$("station-detail"),head=el("div"),a=el("a",label+" ↗");
    head.className="line";a.href=href;
    head.append(el("h3",name+"　·　"+owner),a);
    block.replaceChildren(head);
    for(const [key,v] of [["怎么做",work],["留下什么",out],["何时停",stop]]){
      const row=el("p");row.append(el("b",key),el("span",v));block.append(row);
    }
  }
  stages.forEach(([name,status],i)=>{
    const b=el("button"),n=el("small",String(i+1).padStart(2,"0"));
    b.append(n,el("b",name),el("span",status));
    b.onclick=()=>detail(i);$("stations").append(b);
  });
  detail(5);
  const params=[
    ["qty","目标单数",10,1,100000],["hours","可用小时",8,.1,24],["load","利用率 %",80,1,100],
    ["machine","每单机器秒数",113.422,.01,1e6],["labor","人工分钟",35,1,10000],
    ["retry","返修概率 %",20,0,100],["extra","返修人工分钟",15,0,10000]
  ];
  for(const [id,label,value,min,max] of params){
    const l=el("label",label),n=el("input");
    Object.assign(n,{type:"number",id,value,min,max,step:id==="qty"?"1":"any",required:true});
    l.append(n);$("settings").append(l);
  }
  const reset=el("button","恢复样单假设");reset.className="text";
  reset.onclick=()=>{for(const [id,,v] of params)$(id).value=v;capacity();};
  $("settings").append(reset);
  function capacity(){
    const box=$("limits");
    if(params.some(([id])=>!$(id).checkValidity())){box.textContent="请填写有效的数量、时间和百分比。";return;}
    const [qty,h,u,t,human,r,more]=params.map(([id])=>$(id).valueAsNumber);
    const budget=h*60*u/100,perMachine=t/60*(1+r/100),perHuman=human+more*r/100;
    const workers=Math.floor(budget/perHuman),machines=Math.floor(budget/perMachine),cap=Math.min(workers,machines);
    const need=qty*Math.max(perHuman,perMachine);
    box.replaceChildren(el("h3","每日上限约 "+cap+" 单 · "+(perHuman>perMachine?"先卡在人工":perHuman===perMachine?"两端相当":"先卡在机器")));
    for(const [key,v] of [["机器",perMachine],["人工",perHuman]]){
      const line=el("div"),meter=el("span"),bar=el("i");
      bar.style.width=Math.min(100,v*qty/budget*100)+"%";
      meter.append(bar);
      line.append(el("b",key),meter,el("strong",(v*qty).toFixed(1)+" 分"));box.append(line);
    }
    box.append(el("p","目标 "+qty+" 单，每端可用 "+budget.toFixed(1)+" 分钟。"+(need>budget?"瓶颈还差 "+(need-budget).toFixed(1)+" 分钟，需加人、加机或延长排期。":"最忙一端仅余 "+(budget-need).toFixed(1)+" 分钟，建议留出缓冲。")));
    box.append(el("small","每单机器约 "+perMachine.toFixed(2)+" 分钟，人工约 "+perHuman.toFixed(1)+" 分钟。可用分钟 ÷ 各自耗时，分别向下取整并取较小值。"));
  }
  $("settings").oninput=capacity;capacity();

  const local=location.origin==="http://127.0.0.1:8791";
  let key="",broken=false;
  if(local&&location.hash==="#review"){
    try{
      const handoff=JSON.parse(sessionStorage.getItem("studio-check"));
      sessionStorage.removeItem("studio-check");
      if(handoff?.until>Date.now()&&/^[a-f0-9]{32}$/.test(handoff.key)){
        key=handoff.key;history.replaceState({studioOrder:key},"",location.href);
      }else if(/^[a-f0-9]{32}$/.test(history.state?.studioOrder))key=history.state.studioOrder;
    }catch{broken=true;}
  }
  const base=key?"/api/jobs/"+key+"/":"case-citrus/";
  const zip=base+(key?"delivery.zip":"mobius-delivery.zip");
  const source=base+(key?"report.json":"mobius-actual.json");
  let events={history:[],revision:0},report,passed=false,busy=false,fileURL="";
  for(const text of ["已对照原图核对主体、色差和边缘","已核对文案、参数、素材授权与费用范围","已完整播放，检查口播、字幕和画面","已核对约定交付件与当前版本"]){
    const l=el("label"),check=el("input");check.type="checkbox";l.append(check,text);$("checks").append(l);
  }
  const checkboxes=[...$("checks").querySelectorAll("input")];
  function refresh(){
    $("approve").disabled=busy||!passed||checkboxes.some(n=>!n.checked);
    $("change").disabled=busy||!passed;
    $("verify").disabled=busy||!report;
    $("reload").disabled=busy;
    $("who").disabled=$("notes").disabled=busy;
    checkboxes.forEach(n=>n.disabled=busy);
  }
  $("checks").onchange=refresh;
  async function json(url,opts={}){
    const res=await fetch(url,{...opts,cache:"no-store",redirect:"error"});
    const obj=await res.json().catch(()=>null);
    if(!res.ok||!obj)throw Error(obj?.error||"无法读取工单，请检查本机服务。");
    return obj;
  }
  function log(){
    $("history").replaceChildren();
    for(const event of events.history.slice().reverse()){
      const line=el("li");
      line.append(el("b",(event.verdict==="approved"?"内部通过":"退回修改")+" · "+event.reviewer),el("small",new Date(event.at).toLocaleString("zh-CN")),el("p",event.note));
      $("history").append(line);
    }
    if(fileURL)URL.revokeObjectURL(fileURL);
    $("receipt").hidden=!events.revision||!passed;
    if(!$("receipt").hidden){
      const data={mode:key?"local":"sample",sha256:report.pack.sha256,...events};
      fileURL=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
      $("receipt").href=fileURL;$("receipt").download=(key?"本机工单":"演练样单")+"-复核记录-"+events.revision+".json";
    }
  }
  async function checkBlob(file){
    if(!file||file.size!==report.pack.bytes||file.size>128*1024*1024)throw Error("文件大小不匹配或超过 128 MiB。请重新选择本单 ZIP。");
    if(!window.crypto?.subtle)throw Error("当前浏览器不支持本地摘要核对，请用本机工作室。");
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await file.arrayBuffer())),b=>b.toString(16).padStart(2,"0")).join("");
    if(hash!==report.pack.sha256)throw Error("文件摘要不匹配，禁止登记。请核对下载的版本。");
  }
  async function verify(file=null){
    passed=false;busy=true;refresh();
    $("integrity").textContent="正在核对本版 ZIP…";
    $("receipt").hidden=true;
    $("msg").textContent="";
    checkboxes.forEach(c=>c.checked=false);
    try{
      if(broken)throw Error("无法接入本机工单，请检查浏览器存储权限。");
      if(!file){
        report=key?await json(source):window.citrusMobius;
        if(report?.status!=="done"||!report.pack||!report.plan||report.plan.warnings?.length||Object.keys(report.pack.files).length!==11)throw Error("工单尚不具备验收条件。");
        $("file-title").textContent=report.plan.product+" · 商品上新";
        $("file-spec").textContent="11 项文件 · "+(report.pack.bytes/1e6).toFixed(2)+" MB · "+report.seconds+" 秒";
        $("cover").src=base+"photos/05.jpg";
        $("get-zip").href=zip;$("film").href=base+"video.mp4";$("text-file").href=base+"copy.txt";$("details-file").href=source;
        $("digest").textContent=report.pack.sha256;
      }
      if(key)events=await json(base+"approval");
      if(!file){
        if(location.protocol==="file:")throw Error("本地文件模式请在下方选择样单 ZIP，或打开本机工作室。");
        const r=await fetch(zip,{cache:"no-store",redirect:"error"});
        if(!r.ok)throw Error("无法读取 ZIP，请从本机选择已下载文件。");
        file=await r.blob();
      }
      await checkBlob(file);
      passed=true;
      $("integrity").textContent=key?"服务端 11 项文件校验与页面整包摘要均通过。":"样单整包摘要核对通过。可换一份 ZIP 验证拦截。";
      log();
    }catch(e){$("integrity").textContent=e.message;}
    finally{$("integrity").classList.toggle("bad",!passed);busy=false;refresh();}
  }
  $("review-type").textContent=key?"本机订单 · 将写入复核记录":"公开样单 · 仅本页演练";
  $("review-note").textContent=key?"本次意见只写入本机工单目录。复核人使用本机别名，尚未接入身份认证。":"使用蜜橘公开样单练习。勾完四项才能记录通过，发现问题可直接退回。刷新后清空，不修改真实订单。";
  $("verify").onchange=e=>{const f=e.target.files[0];e.target.value="";if(f)verify(f);};
  $("reload").onclick=()=>verify();
  $("review-form").onsubmit=async e=>{
    e.preventDefault();
    const verdict=e.submitter?.value;
    if(!passed||busy||!["approved","changes"].includes(verdict)||e.submitter.disabled)return;
    const reviewer=$("who").value.trim(),note=$("notes").value.trim();
    if(!reviewer||!note){$("msg").textContent="请填写复核人和意见。";return;}
    const entry={reviewer,verdict,note,sha256:report.pack.sha256};
    busy=true;refresh();
    try{
      if(key)events=await json(base+"approval",{method:"POST",headers:{"Content-Type":"application/json","X-AINav":"studio"},body:JSON.stringify({...entry,revision:events.revision})});
      else {events.history.push({...entry,at:new Date().toISOString()});events.revision++;}
      log();$("notes").value="";checkboxes.forEach(c=>c.checked=false);
      $("msg").textContent=(key?"已保存":"演练记录")+" · 第 "+events.revision+" 条。"+(verdict==="approved"?"还需按约确认收款和客户签收。":"需重新制作或澄清，未自动重跑。");
    }catch(err){passed=false;$("msg").textContent=err.message+" 请重新核验。";$("receipt").hidden=true;}
    finally{busy=false;refresh();}
  };
  verify();
})();
