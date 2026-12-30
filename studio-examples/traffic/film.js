(() => {
  const $=s=>document.querySelector(s);
  const all=s=>[...document.querySelectorAll(s)];
  const stage=document.createElement("section");
  stage.id="scene";
  stage.innerHTML='<div id="caption"></div><div id="detail"></div><div id="timeline"></div><div id="fine">虚构门店 · AI 辅助图文与合成配音</div>';
  document.body.append(stage);
  const cursor=Array.from({length:30},()=>$("#timeline").appendChild(document.createElement("i")));
  $("#one footer span").textContent="每款各点 1 杯，先试着找两处错价。";
  $("#two footer span").textContent="同规格、同一天，无促销。";
  $("#three footer span").textContent="虚构门店演练 · 未使用真实订单";
  function hi(node){node.classList.add("hi");}
  function highlight(sku){
    for(const n of all(".row"))if(n.firstChild.textContent===sku)hi(n);
  }
  window.scene=(f,caption)=>{
    const current=f<250?"one":f<500?"two":"three";
    all("article").forEach(a=>a.hidden=a.id!==current);
    all(".hi").forEach(a=>a.classList.remove("hi"));
    let detail="";
    if(f<100){
      hi(all(".sum")[0]);
      if(f>=25)hi(all(".sum")[1]);
      detail="店长定价和手机菜单，合计相同";
    }else if(f<225){
      detail=f<165?"左边定价 · 右边手机菜单":"先找相同编号，再看价格";
      if(f<145)highlight("GY-06");
    }else if(f<250){
      highlight("GY-01");
      detail="看 GY-01，手机上标成了 18 元";
    }else if(f<375){
      $(".second-line").style.visibility="hidden";
      if(f<275)hi(all(".item")[0]);
      else if(f<325)hi(all(".item")[1]);
      detail=f<275?"GY-01　18 元改回 16 元":f<325?"GY-02　16 元改回 18 元":"高 2 元，低 2 元，净差为零";
    }else if(f<500){
      $(".second-line").style.visibility="visible";
      hi($(".second-line"));
      $(".metric").style.visibility=$(".calc").style.visibility=f<438?"hidden":"visible";
      if(f>=438)hi($(".metric"));
      detail=f<438?"两杯销量不同，还能抵消吗？":"模拟订单 · 应收 66 元，错价收 70 元";
    }else{
      const n=Math.floor((f-500)/50);
      all(".step").forEach((s,i)=>{
        const tick=i<n||f>=640;
        s.classList.toggle("passed",tick);
        s.firstElementChild.textContent=tick?"✓":String(i+1);
        if(i===n&&f<640)hi(s);
      });
      $("#three .confirm").classList.toggle("pending",f<640);
      $("#three").classList.toggle("cta",f>=650);
      detail=f<550?"确认门店、规格、渠道和时段":f<600?"缺行、重号、名称不符先问清楚":f<650?"整表再核一遍，保留新版，撤下旧图":"纸单、灯箱，还是手机菜单？";
    }
    $("#caption").textContent=caption;
    $("#detail").textContent=detail;
    cursor.forEach((v,i)=>v.classList.toggle("done",f>=i*25));
    const a=$('#'+current);
    if(a.querySelector("footer").getBoundingClientRect().top-a.querySelector("footer").previousElementSibling.getBoundingClientRect().bottom<9)
      throw Error("页面越界 "+current);
    if(["#caption","#detail"].some(id=>$(id).scrollWidth>$(id).clientWidth+1))throw Error("字幕行过长 "+f);
  };
})();
