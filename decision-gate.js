(() => {
  "use strict";
  const node = key => document.getElementById("dg-" + key);
  const local = location.origin === "http://127.0.0.1:8791";
  const samples = {
    product: ["水果店上新一款蜜橘，需要 6 张方图和 15 秒竖屏视频，普通话配音，预算 399 元。", "蜜橘上新，来看看今天的果篮。"],
    review: ["上新一款木质台灯，6 张方图，15 秒竖屏短片，普通话配音，预算 399 元。", "德国进口台灯，百分之百护眼，终身保修。"],
    drama: ["做一部 30 秒竖屏悬疑短剧，场景是末班车，最后一句对白要有反转。", ""],
    game: ["品牌活动要做一款 H5 营销小游戏，手机接水果，限时 30 秒，结算页展示积分。", ""],
    blender:["按三视图给桌面收音机做 Blender 外观建模，宽 180、深 90、高 100 毫米，交可编辑源文件和 GLB。",""],
    shop: ["水果店需要微信小程序。顾客选门店、下单，凭取货码到店自提，店员核销。", ""]
  };
  const labels = {product:"商品上新", drama:"微短剧", game:"H5 游戏", shop:"门店小程序", blender:"三维建模",other:"其他需求"};
  const actions = {produce:"可安排制作",review:"先补充或复核",route:"转交对应业务"};
  const links = {product:"studio-lab.html",drama:"studio-lab.html#drama",game:"studio-lab.html#game",shop:"studio-lab.html#shop",blender:"studio-lab.html#blender",other:"studio-desk.html"};
  const buttons = [...document.querySelectorAll("#dg-form [data-sample]")];
  const engines = {demo:"浏览器规则预览", qwen:"本机千问", mobius:"本机 MOBIUS-1 Flash"};
  function preview(brief,copy) {
    const route = /blender|glb|三维模型|建模|\.blend/i.test(brief) ? "blender" :
      /小程序|到店自提|门店核销/.test(brief) ? "shop" :
      /小游戏|H5|游戏/i.test(brief) ? "game" :
      /短剧|剧情|对白|剧本/.test(brief) ? "drama" :
      /商品|上新|主图|方图|产品/.test(brief) ? "product" : "other";
    const reasons = [];
    if(route === "other") reasons.push("没有识别到明确业务，建议补充商品名或交付内容。");
    else reasons.push("根据需求中的关键词归入「"+labels[route]+"」。");
    const claims = (copy.match(/进口|百分之百|护眼|终身保修|全网第一|有机认证|零添加|包治|专利|全国销量第一/g)||[]).filter(x=>!brief.includes(x));
    const budget = brief.match(/预算\s*[￥¥]?\s*(\d+)/)?.[1];
    const count = brief.match(/(\d+)\s*张/)?.[1], duration=brief.match(/(\d+)\s*秒/)?.[1];
    const mismatch = route==="product" && (!!budget && +budget<399 || !!count && +count!==6 || !!duration && +duration!==15 || /横屏|横版|静音/.test(brief));
    if(mismatch) reasons.push("数量、画幅、时长或预算与 399 元标准套餐冲突，请先对齐范围。");
    if(claims.length) reasons.push("客户没有提供这些说法的依据，请核对或删改「"+[...new Set(claims)].join("、")+"」。");
    const mixed=route==="blender"&&/上新|小游戏|小程序|短剧/.test(brief);
    if(mixed)reasons.push("建模与其他服务分开核价，先拆分交付物。");
    const action = mixed || claims.length || mismatch || route==="other" ? "review" : route==="product" ? "produce" : "route";
    if(action==="produce") reasons.push("未命中示例冲突规则，仍要核对实拍与授权。");
    if(action==="route") reasons.push("请另行确认这类业务的验收范围、交期和报价。");
    return {engine:"浏览器关键词规则",route,action,reasons,score:null,seconds:null,checks:{budget:budget||null,count:count||null,duration:duration||null,claims}};
  }
  function clear(title, status, state="") {
    node("run-label").textContent=status;
    node("action").textContent=title;
    node("action").dataset.state=state;
    for(const name of ["route","score","seconds"]) node(name).textContent="—";
    node("reasons").replaceChildren();
    node("raw").hidden=true;
    node("raw").open=false;
    node("json").textContent="";
    node("next").hidden=true;
    node("split").hidden=true;
  }
  function reason(value) {
    const item=document.createElement("li");
    item.textContent=value;
    node("reasons").append(item);
  }
  function show(data, engine) {
    if(!Object.hasOwn(labels,data.route) || !Object.hasOwn(actions,data.action) ||
       !Array.isArray(data.reasons) || !data.engine) throw Error("返回格式异常，请检查工作室服务。");
    if(engine==="mobius" && !/mobius/i.test(data.engine)) throw Error("返回的引擎与选择不同，已停止展示。");
    clear(actions[data.action],engine==="demo"?"浏览器规则预览 · 未调用模型":"实际返回 · "+data.engine,data.action);
    node("route").textContent=labels[data.route];
    node("score").textContent=Number.isFinite(data.score)?(data.score*100).toFixed(1)+"%":"未提供";
    node("seconds").textContent=Number.isFinite(data.seconds)?Number(data.seconds.toFixed(3))+" 秒":"未计时";
    data.reasons.forEach(reason);
    if (!data.reasons.length) reason(data.action==="produce" ? "未触发当前复核条件，接单前仍需核实授权。" : "请按这类业务单独核对范围与报价。");
    const checks=data.checks||{};
    if (engine==="qwen" && checks.modelRoute!==data.route && Object.hasOwn(labels,checks.modelRoute)) {
      reason("千问初判为「"+labels[checks.modelRoute]+"」，后端按原话中的业务词修正了去向。");
    }
    if (engine==="mobius") {
      if(Number.isFinite(checks.extra)) reason("超出套餐范围的概率 "+(100*checks.extra).toFixed(1)+"%");
      if(Number.isFinite(checks.unsupported)) reason("文案缺少依据的概率 "+(100*checks.unsupported).toFixed(1)+"%");
    }
    node("json").textContent=JSON.stringify(data,null,2);
    node("raw").hidden=false;
    node("next").href=links[data.route];
    node("next").textContent=data.route==="other"?"到接单台核对范围 ↗":data.route==="product"?"到工作室上传实拍 ↗":"看"+labels[data.route]+"案例 ↗";
    node("next").hidden=false;
    if(local && data.route!=="other") {
      const payload=()=>({brief:node("brief").value,route:data.route,engine,action:data.action});
      if(data.route==="product"){
        node("next").textContent="带原话去工作室，重新选图 ↗";
        studioTransfer.bind(node("next"),"order",payload);
      } else node("next").onclick=null;
      node("split").hidden=false;
      node("split").href="harness-lab.html#"+data.route;
      node("split").textContent="带原话分配 Agent 任务 ↗";
      studioTransfer.bind(node("split"),"harness",payload);
    } else node("next").onclick=null;
  }

  const fields=["brief","copy","engine","send"].map(node);
  function mode() {
    const engine=node("engine").value;
    node("mode").replaceChildren();
    const hint = engine==="demo" ? "只在浏览器做关键词匹配，不产生模型置信度。":
      !local ? "请先启动本地工作室，再打开本机页面。此处不会提交原话。":
      engine==="mobius" ? "需先启动本机 8899 决策服务。未连接会报错，不会自动切换模型。":
      "提交给本机千问。首次运行需加载权重，仅展示模型实际返回的判断。";
    node("mode").append(hint);
    if(!local) {
      const link=document.createElement("a");
      link.href="http://127.0.0.1:8791/decision-model-plan.html#mobius";
      link.rel="noreferrer";
      link.textContent=" 打开本机版 ↗";
      node("mode").append(link);
    }
    node("send").disabled=engine!=="demo" && !local;
    node("send").textContent=engine==="demo"?"检查工单":"运行本机判断";
    clear("等待检查",engines[engine]);
  }
  function loadSample(key) {
    [node("brief").value,node("copy").value]=samples[key];
    buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.sample===key)));
    mode();
    if(node("engine").value==="demo") show(preview(...samples[key]),"demo");
  }
  buttons.forEach(b=>b.onclick=()=>loadSample(b.dataset.sample));
  for(const el of [node("brief"),node("copy")]) el.oninput=()=>{
    buttons.forEach(b=>b.setAttribute("aria-pressed","false"));
    clear("输入已更新，请重新检查",engines[node("engine").value]);
  };
  node("engine").onchange=mode;
  node("form").onsubmit=async e=>{
    e.preventDefault();
    const engine=node("engine").value, brief=node("brief").value.trim(), copy=node("copy").value.trim();
    if(brief.length<3) {clear("请至少输入三个字",engines[engine],"review"); return;}
    if(engine==="demo") {show(preview(brief,copy),engine);return;}
    if(!local || !["qwen","mobius"].includes(engine))return;
    clear("正在等待本机响应…",engines[engine]);
    [...buttons,...fields].forEach(b=>b.disabled=true);
    const ac=new AbortController();
    const timeout=setTimeout(()=>ac.abort(),100000);
    try {
      const response=await fetch("/api/decide",{method:"POST",headers:{"Content-Type":"application/json","X-AINav":"studio"},
        body:JSON.stringify({brief,copy,engine}),signal:ac.signal,cache:"no-store",redirect:"error"});
      const data=await response.json().catch(()=>({}));
      if(!response.ok) throw Error(data.error || "接口返回 "+response.status+"，请检查本地工作室。");
      show(data,engine);
    } catch(err) {
      clear("未得到模型结果",engines[engine],"review");
      reason(err.name==="AbortError"?"等待已超时，请检查本机负载。":err.message);
      if(engine==="mobius")reason("请核对本机 8899 服务与模型标识。没有改用千问或浏览器规则。");
    } finally {
      clearTimeout(timeout);
      [...buttons,...fields].forEach(b=>b.disabled=false);
    }
  };
  const incoming=studioTransfer.receive("gate");
  if(incoming){
    node("brief").value=incoming.brief;
    node("copy").value="";
    node("engine").value=incoming.engine==="mobius"?"mobius":"qwen";
    buttons.forEach(b=>b.setAttribute("aria-pressed","false"));
    mode();
    clear("已带入原话，等待检查",engines[node("engine").value]);
  } else loadSample("product");
})();
