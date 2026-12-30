(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const key = "ainav.fruit-menu.v1";
  const initial = {
    name:"柑屿果饮社",date:"2026-12-30",
    rows:[
      ["金橘浪花","金橘 · 青柠 · 气泡水",16],
      ["山野青提","青提 · 茉莉绿茶",18],
      ["红柚日落","西柚 · 红茶 · 蜂蜜",19],
      ["桂花雪梨","雪梨 · 桂花乌龙",17],
      ["海盐鲜橙","鲜橙 · 海盐 · 冰沙",20],
      ["芭乐轻风","红心芭乐 · 青柠",22],
      ["白桃云朵","白桃 · 椰乳",21],
      ["菠萝小岛","菠萝 · 百香果",18]
    ].map(([name,note,price],i)=>({id:i+1,name,note,price}))
  };
  const clone = data => JSON.parse(JSON.stringify(data));
  const priceOK = value => /^(0|[1-9]\d{0,3})(\.\d{1,2})?$/.test(value) && Number(value)>0;
  const textOK = (s,max,optional=false) => typeof s==="string" && (optional||s.trim()) && s.length<=max
    && !/[\p{Cc}\p{Cf}]/u.test(s) && !/^[=+@-]/.test(s.normalize("NFKC").trim());
  const dateOK = s => typeof s==="string" && /^\d{4}-\d\d-\d\d$/.test(s) && s>="1900-01-01"
    && !isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
  function valid(data){
    return data && textOK(data.name,14) && dateOK(data.date) && Array.isArray(data.rows)
      && data.rows.length>=1 && data.rows.length<=12
      && new Set(data.rows.map(r=>r.id)).size===data.rows.length
      && data.rows.every(r=>Number.isSafeInteger(r.id)&&r.id>0&&textOK(r.name,12)&&textOK(r.note,18,true)
        && typeof r.price==="number" && priceOK(String(r.price)));
  }
  let current=initial, previous=null, revision=1, local=true, a4=false, ids=[], next=1;
  try {
    const cached=JSON.parse(localStorage.getItem(key));
    if(cached && valid(cached.current) && Number.isSafeInteger(cached.revision) && cached.revision>0){
      current=cached.current;revision=cached.revision;
      previous=cached.previous && valid(cached.previous)?cached.previous:null;
    }
  } catch {local=false;}

  function element(tag,text,className) {
    const node=document.createElement(tag);
    if(text!=null) node.textContent=text;
    if(className) node.className=className;
    return node;
  }
  function input(label,value,max) {
    const field=element("input");
    field.value=value;field.placeholder=label;field.maxLength=max;
    field.autocomplete="off";return field;
  }
  function addRow(row) {
    ids.push(row.id);
    const line=element("div",null,"fields");
    const name=input("品名",row.name,12),note=input("口味或规格（可选）",row.note,18);
    const price=input("售价",row.price,32);
    price.inputMode="decimal";price.required=name.required=true;
    const remove=element("button","×");
    remove.onclick=()=>{
      ids.splice(ids.indexOf(row.id),1);line.remove();refreshRows();update();
    };
    line.append(name,note,price,remove);$("items").append(line);
  }
  function refreshRows(){
    [...$("items").children].forEach((line,i)=>{
      [...line.children].forEach((field,n)=>{
        field.setAttribute("aria-label","第"+(i+1)+"行"+["品名","规格","售价","删除"][n]);
      });
      line.lastElementChild.disabled=ids.length===1;
    });
    $("add").disabled=ids.length>=12;
    $("count").textContent=ids.length+" / 12";
  }
  function load(data) {
    ids=[];next=Math.max(0,...data.rows.map(r=>r.id),...current.rows.map(r=>r.id))+1;
    $("items").replaceChildren();
    $("store").value=data.name;$("date").value=data.date;
    data.rows.forEach(addRow);refreshRows();update();
  }
  let draft, dirty, okay, lastValid=current;
  function read(){
    let message="";
    function check(node,pass,explanation) {
      node.setAttribute("aria-invalid",String(!pass));
      if(!pass && !message) message=explanation;
    }
    const name=$("store").value.trim(),date=$("date").value;
    check($("store"),textOK(name,14),"请填写 1–14 字店名，避免公式符号开头。");
    check($("date"),dateOK(date),"请选择有效生效日期。");
    const pairs=new Set();
    const rows=[...$("items").children].map((line,i)=>{
      const [title,note,price]=line.children, lead="第 "+(i+1)+" 行";
      const n=title.value.trim(), s=note.value.trim(), amount=price.value.trim();
      const pair=JSON.stringify([n,s]);
      check(title,textOK(n,12)&&!pairs.has(pair),pairs.has(pair)?lead+"品名与规格重复，请标明区别。":lead+"需填写 1–12 字品名，避免公式符号开头。");
      check(note,textOK(s,18,true),lead+"规格最多 18 字，避免公式符号开头。");
      check(price,priceOK(amount),lead+"请输入 0.01 至 9999.99 的售价，最多两位小数。");
      pairs.add(pair);
      const old=current.rows.find(r=>r.id===ids[i]);
      price.classList.toggle("changed",priceOK(amount)&&(!old||Number(amount)!==old.price));
      return {id:ids[i],name:n,note:s,price:Number(amount)};
    });
    $("status").textContent=message;
    okay=!message;
    return {name,date,rows};
  }
  function compare(before, after, editing) {
    const list=$("changes");list.replaceChildren();
    if(!before) return;
    function diff(s,action) {
      const line=element("div");line.append(element("span",s));
      if(action && editing){
        const button=element("button","撤回","undo");
        button.setAttribute("aria-label","撤回此项修改 "+s);
        button.onclick=()=>{action();update();};
        line.append(button);
      }
      list.append(line);
    }
    if(before.name!==after.name) diff("店名　"+before.name+" → "+after.name,()=>{$("store").value=before.name;});
    if(before.date!==after.date) diff("生效　"+before.date+" → "+after.date,()=>{$("date").value=before.date;});
    before.rows.forEach(row=>{
      if(!after.rows.some(r=>r.id===row.id)) diff("下架　"+row.name+" · ¥"+row.price);
    });
    after.rows.forEach(({id,name,note,price},i)=>{
      const old=before.rows.find(r=>r.id===id);
      const set=(n,v)=>{$("items").children[i].children[n].value=v;};
      if(!old){diff("新增　"+name+" · "+note+" · ¥"+price);return;}
      if(old.name!==name) diff("改名　"+old.name+" → "+name,()=>set(0,old.name));
      if(old.note!==note) diff(name+"　"+(old.note||"无规格")+" → "+(note||"无规格"),()=>set(1,old.note));
      if(old.price!==price) diff(name+"　¥"+old.price+" → ¥"+price,()=>set(2,old.price));
    });
  }
  function draw() {
    const data=lastValid;
    window.paintMenu($("poster"),data,a4,dirty?revision+1:revision);
    $("poster").setAttribute("aria-label",data.name+"，"+data.date+" 起，"+data.rows.map(r=>r.name+" "+r.note+" "+r.price+" 元").join("，"));
    $("phone").setAttribute("aria-pressed",String(!a4));$("paper").setAttribute("aria-pressed",String(a4));
    $("format").textContent=a4?"210 × 297 mm":"1080 × "+$("poster").height+" px";
  }
  function update(){
    draft=read();
    dirty=!okay || JSON.stringify(current)!==JSON.stringify(draft);
    if(okay) lastValid=draft;
    draw();
    document.body.classList.toggle("ready",!dirty);
    $("warning").hidden=!dirty;
    $("warning").textContent=okay?"待复核":"旧预览";
    $("approve").disabled=!okay||!dirty;
    $("revert").disabled=!dirty;
    $("review-link").hidden=!dirty;
    $("notice").textContent="";
    for(const id of ["png","csv","print"]) $(id).disabled=dirty;
    $("hint").textContent=!okay?$("status").textContent:dirty?"这是草稿，请先核对修改。":"已定稿 · V"+revision+" · "+current.rows.length+" 款饮品";
    $("revision").textContent=dirty?"V"+revision+" → 草稿":previous?"V"+(revision-1)+" → V"+revision:"示例 V1";
    $("summary").textContent=!okay?"请先改正标红的字段。":dirty?"逐条核对旧版与草稿，发现错价可撤回。":previous?"上次定稿的变动已保留，可再次改价补发。":"试着把第一杯从 ¥16 改为 ¥18，这里会列出新旧价格。";
    compare(okay?(dirty?current:previous):null,dirty?draft:current,dirty);
    $("storage").textContent=local?"草稿刷新后丢弃。定稿只保存在当前浏览器，清理缓存前请先下载。":"浏览器未能保存定稿，离开前请下载文件。";
  }
  $("items").oninput=$("store").oninput=$("date").oninput=update;
  $("revert").onclick=()=>load(current);
  $("sample").onclick=()=>{
    if(!dirty || confirm("用示例替换当前草稿？已定稿版本仍可撤回。")) load(initial);
  };
  $("add").onclick=()=>{
    if(ids.length>=12) return;
    addRow({id:next++,name:"",note:"",price:""});
    refreshRows();update();$("items").lastElementChild.firstElementChild.focus();
  };
  $("approve").onclick=()=>{
    update();if(!okay||!dirty) return;
    previous=current;current=clone(draft);revision++;
    try{localStorage.setItem(key,JSON.stringify({current,previous,revision}));local=true;}
    catch {local=false;}
    load(current);$("view").scrollIntoView({block:"start"});
  };
  $("paper").onclick=()=>{a4=true;draw();};
  $("phone").onclick=()=>{a4=false;draw();};
  const fileName=()=>current.name.replace(/[\\/:*?"<>|]/g,"_")+"-"+current.date+"-v"+revision;
  function save(blob,name){
    if(!blob){$("notice").textContent="生成失败，请重试。";return;}
    const link=element("a");link.href=URL.createObjectURL(blob);link.download=name;
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    $("notice").textContent="已生成 "+name;
  }
  $("png").onclick=()=>{
    update();if(dirty) return;
    const out=element("canvas"),name=fileName()+".png";
    window.paintMenu(out,current,false,revision);
    out.toBlob(blob=>save(blob,name),"image/png");
  };
  function cell(v){
    let s=String(v);
    if(/^[=+@-]/.test(s.normalize("NFKC").trim())||/[\p{Cc}\p{Cf}]/u.test(s)) s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  }
  $("csv").onclick=()=>{
    update();if(dirty) return;
    const table=[["店名","生效日期","版本","品名","口味或规格","每杯售价（元）"],
      ...current.rows.map(r=>[current.name,current.date,"V"+revision,r.name,r.note,r.price.toFixed(2)])];
    const csv=table.map(row=>row.map(cell).join(",")).join("\r\n");
    save(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}),fileName()+".csv");
  };
  window.addEventListener("beforeprint",()=>{
    update();if(!dirty) window.paintMenu($("print-sheet"),current,true,revision);
  });
  $("print").onclick=()=>{
    update();if(dirty) return;
    window.paintMenu($("print-sheet"),current,true,revision);
    window.print();
  };
  load(current);
})();
