"use strict";
(()=>{
  const $=id=>document.getElementById(id);
  const add=(el,tag,msg)=>{
    const node=document.createElement(tag);
    node.textContent=msg||"";
    el.append(node);
    return node;
  };
  function download(file,content,type="text/plain"){
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([content],{type:type+";charset=utf-8"}));
    link.download=file;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  function select(id){
    for (const b of document.querySelectorAll("nav button")){
      b.setAttribute("aria-pressed",String(b.dataset.view===id));
      $(b.dataset.view).hidden=b.dataset.view!==id;
    }
    document.documentElement.scrollTop=0;
  }
  for(const b of document.querySelectorAll("nav button"))b.onclick=()=>select(b.dataset.view);
  function render(){
    const model=$("model").value,q=$("question").value.trim();
    const {state,note,hits,ignored}=Policy.ask(model,q);
    const supported=state==="有依据";
    $("slip").hidden=false;
    $("slip").classList.toggle("blocked",!supported);
    $("state").textContent=state;
    $("device").textContent=(model||hits[0]?.model||"型号待核")+"　"+Policy.date;
    $("answer").textContent=note;
    $("record").replaceChildren();
    const lines=[state,"核对日期　"+Policy.date,"所选型号　"+(model||"未知"),"提问　"+q,"处理意见　"+note];
    for(const r of hits){
      const ref=Policy.cite(r),range=r.from+" 至 "+r.until;
      const p=add($("record"),"p");
      add(p,"b",ref+" · "+r.title);
      add(p,"span","有效期　"+range);
      if(!supported)add(p,"span","待核，勿引用　"+r.text);
      lines.push("",(supported?"引用　":"待核，勿引用　")+ref,"有效期　"+range,r.text);
    }
    if(!hits.length){
      const next=state==="需追问"?"请补齐信息后再次查证。":"建议把原问题和型号交给资料负责人。";
      add($("record"),"p",next);lines.push(next);
    }
    $("foot").textContent=supported?(ignored?"已排除旧版 1 条":"答复逐字引用原文"):"只生成草稿，尚未发送";
    $("download").textContent=supported?"下载答复与出处":"下载交接草稿";
    if(!supported)lines.push("负责人　________","复核结果　________","下一步　________");
    $("download").onclick=()=>download("松石-"+state+".txt",lines.join("\n")+"\n\n虚构资料，仅供演练，未发送给任何客户。");
  }
  function load(model,q){
    $("question").value=q;
    $("model").value=model;
    select("query");
    render();
  }
  const scenarios=[
    ["保修","T1","主机保修多久？"],["缺型号","","打印头质保多久？"],
    ["无依据","T2","能打印照片吗？"],["过期","T1","上门安装范围多大？"],["冲突","T2","寄修运费谁承担？"]
  ];
  for(const [label,model,q] of scenarios)add($("samples"),"button",label).onclick=()=>load(model,q);
  $("search").onsubmit=e=>{e.preventDefault();render();};
  $("model").onchange=render;
  $("question").oninput=()=>{$("slip").hidden=true;};
  function library(){
    const words=$("filter").value.trim().toLowerCase().split(/\s+/);
    $("catalog").replaceChildren();
    const selected=Policy.records.filter(r=>words.every(w=>[r.model,r.title,r.q,r.text].join(" ").toLowerCase().includes(w)));
    $("count").textContent=selected.length?"共 "+selected.length+" 条，点选带入查证台。":"无匹配，请换一个关键词。";
    for(const r of selected){
      const b=add($("catalog"),"button",r.model+"　"+r.q);
      add(b,"span",r.text);
      add(b,"small",Policy.cite(r));
      b.onclick=()=>load(r.model,r.q);
    }
  }
  $("faq").onclick=()=>download("售后问答.csv",Policy.faq(),"text/csv");
  $("filter").oninput=library;
  $("run").onclick=()=>{
    const exam=Exam.run(),summary=$("summary"),scores=$("scores");
    summary.replaceChildren();scores.replaceChildren();
    $("run").textContent="重新验收";
    add(summary,"b",exam.passed?"本轮达到样例门槛":"本轮未过，请检查错题");
    for(const [name,got,total] of [["答案与出处",exam.good,20],["边界处理",exam.safe,10]]){
      const group=add(summary,"p",name+"　"+got+" / "+total);
      const meter=add(group,"meter");
      meter.max=total;meter.value=got;meter.setAttribute("aria-label",name);
    }
    exam.rows.forEach((r,i)=>{
      const b=add(scores,"button",(i+1)+" · "+(r.model||"未知")+"　"+r.q);
      add(b,"span",(r.pass?"通过":"需修正")+"　预期"+r.expected+"，实际"+r.result.state);
      add(b,"span",r.result.note);
      if(r.ref)add(b,"span","预期依据　"+r.ref);
      b.onclick=()=>load(r.model,r.q);
    });
    $("report").hidden=false;
    $("report").onclick=()=>download("售后验收记录.csv",Exam.exportCsv(exam),"text/csv");
  };
  render();library();
})();
