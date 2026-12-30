(() => {
  const {run,post}=radioEvidence,{money,calculate}=radioLedger;
  const box=document.getElementById("radio-strip");
  const {rows,total}=calculate(run);
  const stages={blender:["model","render"],"media-radio":["social"],"media-kit":["kit"]};
  const link=(text,href)=>{
    const a=document.createElement("a");
    a.textContent=text;a.href=href;
    return a;
  };
  function show(){
    const tab=document.querySelector("[data-tab][aria-current]")?.dataset.tab;
    box.hidden=!Object.hasOwn(stages,tab);
    if(box.hidden)return;
    const head=document.createElement("div"),grid=document.createElement("div"),note=document.createElement("small");
    head.className="rr-head";grid.className="rr-grid";
    const title=document.createElement("strong");
    title.textContent="收音机实跑 · "+post.titles[0]+"　"+run.wallSeconds.toFixed(2)+" 秒";
    head.append(title,link("看本轮成品与完整账单 ↗","radio-run.html"));
    for(const [index,row] of rows.entries()){
      const a=link("","radio-run.html#"+row.id);
      const name=document.createElement("b"),tool=document.createElement("span"),details=document.createElement("span");
      name.textContent="0"+(index+1)+"　"+row.name+"　"+row.seconds.toFixed(2)+" 秒";
      tool.textContent=row.tool;
      details.textContent="成本 "+money(row.cost)+" · 利润 "+money(row.profit);
      if(stages[tab].includes(row.id))a.className="rr-here";
      a.append(name,tool,details);grid.append(a);
    }
    note.append("本机 CPU 计时 · 按全套试报 "+money(total.revenue,0)+" 估算，含人工，预计利润 "+money(total.profit)+"。未接单、未发布。下方是原版独立样例。　",
      link("改报价与工时 →","radio-run.html#budget"));
    box.replaceChildren(head,grid,note);
  }
  show();
  window.addEventListener("hashchange",show);
})();
