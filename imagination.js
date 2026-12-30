(()=>{
  "use strict";
  const L=Imagination,P=PriceExperiment;
  const $=id=>document.getElementById(id);
  const all=s=>[...document.querySelectorAll(s)];
  function el(tag,text,cls){
    const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;
  }
  function button(name,action,cls="link"){
    const b=el("button",name,cls);b.type="button";b.onclick=action;return b;
  }
  function press(b,v){b.setAttribute("aria-pressed",String(v));}
  const money=c=>c==null?"待核":"¥"+(c/100).toFixed(c%100?2:0);
  let guess="";
  function receipt(node,items,caption,sum,flags){
    const mapped=node.id==="master";
    node.replaceChildren(el("h3","柑屿果饮社"),el("small",caption,"caption"));
    for(const item of items){
      const line=el("div",null,"item"),name=el("span");
      name.append(el("em",item.sku.slice(-2)),item.name);
      line.append(name,el("i",money(item.cents)));
      if(flags.has(item.sku)){
        line.classList.add("flag");line.setAttribute("title",flags.get(item.sku));
        name.append(" *");
      }
      node.append(line);
    }
    const total=el("div",null,"item sum");
    total.append(el("span","合计"),el("b",money(sum)));node.append(total);
    node.setAttribute("aria-label",mapped?"店长主表":"手机稿");
  }
  function run(board){
    const result=P.compare(P.catalog,P.boards[board]);
    const flags=new Map(guess?result.rows.map(r=>[r.sku,r.reason]):[]);
    receipt($("master"),P.catalog,"店长主表 · 编号顺序",result.expectedTotal,flags);
    receipt($("mobile"),P.boards[board],board==="blocked"?"手机稿 · 混入促销":"手机稿 · 推荐顺序",result.actualTotal,flags);
    $("guess").hidden=!!guess;$("switches").hidden=$("reveal").hidden=!guess;
    all("[data-board]").forEach(b=>press(b,b.dataset.board===board));
    if(!guess)return;
    $("hint").textContent=(guess==="yes"?"你初判可以发布。":"你选择先核对。")+"切换三份模拟稿，观察高亮行与下方结论。";
    const explanation={
      mismatch:["有两杯价格互换，合计仍然正确","一杯多标 2 元，另一杯少标 2 元，正好抵消。若只卖出其中一杯，差异就会出现。试试修订稿。"],
      match:["这次逐项相符，行序无需相同","按编号比对，8 项价格和时段都一致。再换到促销稿，试试这套方法的边界。"],
      blocked:["先停一下，三处需要人来核实","有一项跨了促销时段，一项缺行，另一项重复。先确认适用时段、缺少的商品和重复编号，不自动把价格改成一致。"]
    };
    const [title,copy]=explanation[result.status];
    $("diagnosis").textContent=title;$("explain").textContent=copy;
    $("lines").replaceChildren(...result.rows.map(r=>{
      const row=el("div",null,"diff");
      row.append(el("span",r.sku+" "+r.name+"　"+money(r.expected)+" → "+money(r.actual)),el("b",r.reason));return row;
    }));
  }
  const intro=$("hint").cloneNode(true);
  all("#guess button").forEach(b=>b.onclick=()=>{
    guess=b.value;run("before");$("switches").querySelector("button").focus({preventScroll:true});
    if($("reveal").getBoundingClientRect().top>innerHeight-100)$("switches").scrollIntoView({block:"start"});
  });
  all("[data-board]").forEach(b=>b.onclick=()=>run(b.dataset.board));
  $("retry").onclick=()=>{guess="";$("hint").replaceWith(intro.cloneNode(true));run("before");$("guess").querySelector("button").focus({preventScroll:true});};
  run("before");

  const storeKey="ainav.imagination.v1",today=()=>L.stamp(new Date());
  const empty=()=>({drafts:{},studies:[],notes:[],last:"menu"});
  let db=empty(),stored="",problem="",d,step="observe";
  try{
    stored=localStorage.getItem(storeKey)||"";
    if(stored){
      const saved=JSON.parse(stored);
      if(!saved.drafts||typeof saved.drafts!=="object"||!Array.isArray(saved.studies)||!Array.isArray(saved.notes)
        ||saved.studies.some(r=>!r?.plan||L.validate(r.plan)||!Object.hasOwn(L.lenses,r.plan.lens)))throw Error();
      db=saved;
    }
  }catch{problem="当前无法读取本机记录。新内容仅在本页保留，请及时导出。";}
  function save(){
    if(!problem){
      try{
        if((localStorage.getItem(storeKey)||"")!==stored)problem="其他标签页已更新。请先导出本页内容再刷新。";
        else{const next=JSON.stringify(db);localStorage.setItem(storeKey,next);stored=next;}
      }catch{problem="浏览器不能保存这些记录，请在关闭页面前导出。";}
    }
    $("storage").textContent=problem||"已保存在此浏览器";
  }
  function download(name,content){
    const a=el("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+content],{type:"text/plain;charset=utf-8"}));
    a.download=name+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  function addGroup(name,items){
    const group=el("optgroup");group.label=name;
    for(const [v,title] of items)group.append(new Option(title,v));
    $("topicPicker").append(group);
  }
  const projects=new Map(window.PROJECTS.map(p=>[p.id,p]));
  const project=id=>projects.get(id.replace(/^job-/,""));
  addGroup("动手练习",[["own","我的问题"],...Object.entries(L.cases).map(([id,c])=>[id,c.label])]);
  for(const group of new Set(window.PROJECTS.map(p=>p.group)))addGroup(group,window.PROJECTS.filter(p=>p.group===group).map(p=>["job-"+p.id,p.title]));
  const allowed=new Set([...$("topicPicker").options].map(o=>o.value));
  const firstDraft=id=>({...L.fresh(id,project(id)),world:0,query:null});
  function show(id){
    if(!allowed.has(id))id="menu";
    const initial=firstDraft(id);
    d=db.drafts[id]||initial;
    if(!Object.hasOwn(L.lenses,d.lens)||!L.worlds[d.world]||d.id!==id||L.fields.some(k=>typeof d[k]!=="string"))d=initial;
    $("topicPicker").value=id;
    const p=project(id);
    $("context").textContent=id==="own"?"从自己的经历开始，不用看范例。只写匿名信息。":
      id.startsWith("job-")?"已带入项目库的服务与线索。请补一个你自己观察到的场景，区分公开需求与个人判断。":"以下是可改写的练习稿。示例情境和建议门槛不能当作你的实地调查。";
    $("project").hidden=!p;
    if(p){$("project").href="studio-projects.html#"+p.id;$("project").textContent="回看项目 · "+p.title+" ↗";}
    for(const f of L.fields)$(f).value=d[f];
    $("query").value=d.query??d.topic;
    $("ai").open=false;$("copied").textContent="";$("lockNote").setAttribute("role","status");
    stepTo("observe");render();
  }
  function remember(){
    db.last=d.id;db.drafts[d.id]=d;save();
  }
  function switchTo(id){
    show(id);remember();
    const url=new URL(location.href);url.searchParams.delete("project");url.hash="work";
    history.replaceState(null,"",url.href);
  }
  $("own").onclick=()=>switchTo("own");
  $("topicPicker").onchange=e=>switchTo(e.target.value);
  $("clear").onclick=()=>{
    if(!confirm("当前草稿将恢复初始内容。已保存的实验和练习不受影响。继续吗？"))return;
    delete db.drafts[d.id];switchTo(d.id);
  };
  function stepTo(next,scroll=false){
    step=next;
    all("[data-tab]").forEach(b=>{const on=b.dataset.tab===step;press(b,on);$(b.dataset.tab).hidden=!on;});
    if(scroll)$("work").scrollIntoView({block:"start"});
  }
  all("[data-tab]").forEach(b=>b.onclick=()=>stepTo(b.dataset.tab));
  all("[data-next]").forEach(b=>b.onclick=()=>stepTo(b.dataset.next,true));
  function ref(id,src){
    const node=$(id);node.hidden=true;node.removeAttribute("href");
    if(!/^https:\/\//i.test(src)&&!/^studio-examples\/radio-media\/(audit\.md|copy\.txt)$/.test(src))return;
    try{
      const u=new URL(src,location.href);
      if(/^https:/i.test(src)&&(u.protocol!=="https:"||u.username||u.password))return;
      node.href=u.href;node.hidden=false;
    }catch{}
  }
  function search(){
    const entries=L.queries($("query").value);
    $("channels").replaceChildren(...entries.map(r=>{
      const a=el("a");a.href=r.url;a.target="_blank";a.rel="noopener noreferrer";
      a.append(el("b",r.label+" ↗"),el("span",r.q),el("small",r.tip));
      return a;
    }));
    if(!entries.length)$("channels").textContent="先写一个公开关键词，例如“门店改价”。";
  }
  function lens(){
    const l=L.lenses[d.lens];
    all("#lenses button").forEach(b=>press(b,b.value===d.lens));
    $("lensTitle").textContent=l.title;$("lensSource").textContent=l.source;
    $("origin").textContent=l.where+" ↗";$("origin").href=l.url;$("risk").textContent=l.risk;
    $("rule").textContent=l.rule;$("suggestion").textContent=L.suggestion(d,d.lens);
  }
  for(const [id,l] of Object.entries(L.lenses)){
    const b=button(l.label,()=>{d.lens=id;lens();remember();summary();},"");b.value=id;$("lenses").append(b);
  }
  $("adopt").onclick=()=>{
    const value=$("suggestion").textContent;
    if(d.idea&&d.idea!==value&&!Object.values(L.lenses).some(l=>l.rule===d.idea)
      &&!Object.values(L.cases[d.id]?.pitches||{}).includes(d.idea)&&!confirm("替换现有新办法？请先保留需要的原稿。"))return;
    d.idea=value.slice(0,750);$("idea").value=d.idea;
    const original=L.cases[d.id];
    if(original&&d.idea!==original.pitches[original.lens]&&d.experiment===original.experiment){
      d.experiment=d.measure=d.fail="";for(const key of ["experiment","measure","fail"])$(key).value="";
    }
    remember();summary();$("idea").focus();
  };
  function world(){
    all("#worlds button").forEach((b,i)=>press(b,i===d.world));
    const [,q,action,proof]=L.worlds[d.world];
    $("future").textContent="假设练习　"+q+action+proof;
  }
  L.worlds.forEach(([name],i)=>$("worlds").append(button(name,()=>{d.world=i;world();remember();summary();},"")));
  function threshold(plan){return "前 "+plan.n+" 次中，至少 "+plan.k+" 次符合标准。"+plan.days+" 天后复盘。";}
  function summary(){
    const node=$("summary");node.replaceChildren();
    const rows=[["我原本相信",d.belief],["另一种可能",d.idea],["怎么验证",d.measure],
      ["本轮标准",L.validate(d)?"待填写试验动作与门槛":threshold(d)]];
    for(const [k,v] of rows)node.append(el("h4",k),el("p",v||"待补充",v?"":"missing"));
    const missing=[d.support&&d.supportSource?"":"支持材料和来源",d.counter&&d.counterSource?"":"反例和来源"].filter(Boolean);
    $("lockNote").textContent=(missing.length?"还缺"+missing.join("、")+"，可以先保存为待查试验。":"请自行核对已有材料。")+"锁定后不能倒改门槛。修改草稿不会改动已保存的实验。";
    $("prompt").value=L.prompt(d);$("copied").textContent="";
  }
  function render(){
    ref("refA",d.supportSource);ref("refB",d.counterSource);search();lens();world();summary();
  }
  for(const f of L.fields)$(f).oninput=()=>{
    d[f]=$(f).value;
    if(f==="topic"&&d.query===null){$("query").value=d.topic;search();}
    if(f==="topic"||f==="person")lens();
    if(f==="supportSource")ref("refA",d[f]);
    if(f==="counterSource")ref("refB",d[f]);
    remember();summary();
  };
  $("query").oninput=()=>{d.query=$("query").value;remember();search();};
  $("copy").onclick=async()=>{
    try{await navigator.clipboard.writeText($("prompt").value);$("copied").textContent=" 已复制，请先脱敏。";}
    catch{$("prompt").select();$("copied").textContent=" 已选中，请手动复制。";}
  };
  function describe(v){
    const l=L.lenses[v.lens];
    const rows=[["对象",v.person],["问题",v.topic],["观察",v.observation],["原判断",v.belief],
      ["最初的解法",v.first],["另一种解法",v.second],["支持或线索",v.support],["出处",v.supportSource],
      ["反例",v.counter],["反例出处",v.counterSource],["借来的办法",l.rule+" "+l.url],["想试的新做法",v.idea],
      ["未来假设",L.worlds[v.world][0]],["今天可以做",v.question],["试验",v.experiment],["成功行为",v.measure],
      ["门槛",L.validate(v)?"草稿未完整":threshold(v)],["暂停或调整",v.fail]];
    return rows.map(([k,t])=>k+"　"+(t||"待查")).join("\n");
  }
  $("download").onclick=()=>download("想象力实验草稿-"+today(),describe(d)+"\n\n反方审稿提示词\n"+L.prompt(d));

  const steps={person:"observe",topic:"observe",observation:"observe",belief:"observe",idea:"mix"};
  $("lock").onclick=()=>{
    const issue=L.validate(d);
    if(issue){
      const [key,message]=issue;
      stepTo(steps[key]||"test");$(key).focus();$(key).setCustomValidity(message);
      $(key).reportValidity();$(key).addEventListener("input",()=>$(key).setCustomValidity(""),{once:true});
      $("lockNote").textContent=message;return;
    }
    if(db.studies.some(r=>!r.result&&JSON.stringify(r.plan)===JSON.stringify(d))){
      $("lockNote").textContent="这一版已保存。请到下方实验记录中填写结果。";return;
    }
    const when=today();
    db.studies.unshift({plan:{...d},when,due:L.plus(when,d.days),result:null,writing:{}});
    remember();journal(db.studies[0]);$("archive").scrollIntoView();
  };
  function resultText(r){
    if(!r.result)return "待复盘";
    const a=r.result;
    return [a.status+"　"+a.day,"实测 "+a.total+" 次，成功 "+a.passed+" 次","看到的事实　"+a.fact,"下次改动　"+a.change].join("\n");
  }
  function nextRound(r){
    if(db.drafts[r.plan.id]&&!confirm("将用本轮记录替换同题草稿。已保存的实验会保留，继续吗？"))return;
    const a=r.result;
    db.drafts[r.plan.id]={...r.plan,observation:a.fact,belief:"",first:r.plan.idea,second:"",idea:a.change,experiment:"",measure:"",fail:""};
    switchTo(r.plan.id);$("work").scrollIntoView();
  }
  function review(r){
    const form=el("form"),grid=el("div",null,"grid"),fields=Object.create(null);
    form.append(el("p","只统计预定的前 "+r.plan.n+" 次。样本不够时可以如实结束，或先保留填写进度。"),grid);
    for(const [name,label,isNumber] of [["total","实际样本数",true],["passed","其中成功几次",true],["fact","你看到了什么？用实际记录解释差异。"],["change","下次会保留、调整或停止什么？"]]){
      const row=el("label",label),field=el(isNumber?"input":"textarea");
      if(isNumber)Object.assign(field,{type:"number",min:"0",max:r.plan.n,step:"1"});
      else Object.assign(field,{maxLength:700,rows:2});
      field.name=name;field.required=true;field.value=r.writing?.[name]||"";
      field.oninput=()=>{r.writing[name]=field.value;save();preview();};
      row.append(field);(isNumber?grid:form).append(row);fields[name]=field;
    }
    const status=el("p",null,"status");status.setAttribute("role","status");
    const done=el("button","结束本轮并保存复盘","go");done.type="submit";
    const preview=()=>{
      try{
        const state=L.verdict(r.plan,fields.total.value,fields.passed.value);
        const messages={"样本不足":"暂时无法判断，缺的样本不能记作失败。","达到本轮门槛":"只支持继续小试，不能推断长期有效。","未达到门槛":"按当初的条件先停或改，不追改目标。"};
        status.textContent=state+"。"+messages[state];done.disabled=false;return state;
      }catch(e){status.textContent=e.message;done.disabled=true;return null;}
    };
    preview();
    form.onsubmit=e=>{
      e.preventDefault();
      const state=preview();
      if(!state)return;
      if(!fields.fact.value.trim()||!fields.change.value.trim()){status.textContent="请补全事实和改动。";return;}
      r.result={...r.writing,status:state,day:today()};r.writing={};save();journal(r);
    };
    form.append(status,done);return form;
  }
  function journal(focus){
    const area=$("journal");area.replaceChildren();
    const pending=db.studies.filter(r=>!r.result);
    const due=pending.filter(r=>r.due<=today()).length;
    $("count").textContent="我的实验 "+db.studies.length+(due?"　到期 "+due:"");
    if(!db.studies.length){
      const title=el("h3","还没有保存的实验");
      const go=button("去设定一次试验",()=>{stepTo("test",true);});
      area.append(title,el("p","例如，先请 5 人独立核价，约定至少 4 人找全两处差异。若只试了 2 人，即使都成功也先记为样本不足。","empty"),go);
      return;
    }
    area.append(el("p","待复盘 "+pending.length+" 轮，其中 "+due+" 轮已到期。按本机日期显示，无后台提醒。记录由你填写，页面不核实外部结果。","muted"));
    for(const r of db.studies){
      const box=el("details"),plan=r.plan;
      const state=r.result?r.result.status:(r.due<=today()?"已到期":"待复盘");
      box.open=r===focus;
      box.append(el("summary",state+"　"+plan.topic+"　·　"+r.due+" 复盘"));
      box.append(el("p",plan.experiment),el("p","成功行为　"+plan.measure),el("p",threshold(plan),"status"));
      const original=el("details");original.append(el("summary","查看 "+r.when+" 锁定的实验单"),el("pre",describe(plan)));
      box.append(original);
      if(r.result)box.append(el("pre",resultText(r)));else box.append(review(r));
      const actions=el("div",null,"row");
      if(r.result)actions.append(button("带着发现再做一轮",()=>nextRound(r),"go"));
      actions.append(button("导出这轮记录",()=>download("复盘-"+r.when,"保存于 "+r.when+"　复盘日 "+r.due+"\n"+describe(plan)+"\n\n"+resultText(r)+(r.result?"":"\n尚未提交的记录\n"+Object.values(r.writing).join("\n")))),
        button("删除本轮",()=>{if(confirm("仅删除这一轮实验与复盘，无法撤销。继续吗？")){db.studies.splice(db.studies.indexOf(r),1);save();journal();}},"danger"));
      box.append(actions);area.append(box);
    }
  }
  const drafts=new Map();
  let day=(new Date().getDay()+6)%7;
  const days="一二三四五六日";
  function practice(){
    const [what,how]=L.week[day];
    $("dayLabel").textContent=today()+"　·　周"+days[day]+"练习";
    $("lesson").textContent=what;$("practiceTip").textContent=how;
    $("note").value=drafts.get(day)||"";$("savedNote").textContent="";
    all("#daysList button").forEach((b,i)=>press(b,i===day));
    const list=$("past");list.replaceChildren();
    if(db.notes.length){
      const wrap=el("details");wrap.append(el("summary","查看 "+db.notes.length+" 条练习记录"));
      for(const r of db.notes){
        const div=el("div",null,"pastnote"),top=el("div",null,"between");
        top.append(el("b",r.date+"　"+L.week[r.index][0]),
          button("删除",()=>{if(confirm("删除这条练习记录？")){db.notes.splice(db.notes.indexOf(r),1);save();practice();}}));
        div.append(top,el("p",r.text));wrap.append(div);
      }
      list.append(wrap);
    }
    $("notesFile").disabled=!db.notes.length;
  }
  L.week.forEach(([name],i)=>{
    const b=button("",()=>{day=i;practice();},"");
    b.append(el("span","周"+days[i]),name);$("daysList").append(b);
  });
  $("note").oninput=()=>{drafts.set(day,$("note").value);$("savedNote").textContent="还未保存";};
  $("notesFile").onclick=()=>download("想象力练习-"+today(),db.notes.map(n=>n.date+"　"+L.week[n.index][0]+"\n"+n.text).join("\n\n"));
  function saveNote(){
    const text=$("note").value.trim();
    if(!text){$("savedNote").textContent="先写下这次发现。";$("note").focus();return;}
    if(!db.notes.some(n=>n.date===today()&&n.index===day&&n.text===text)){
      db.notes.unshift({date:today(),index:day,text});save();
    }
    drafts.set(day,text);practice();$("savedNote").textContent=problem||"已记录，可以明天再看。";return text;
  }
  $("saveNote").onclick=saveNote;
  $("useNote").onclick=()=>{
    const text=saveNote();if(!text)return;
    if(db.drafts.own?.observation&&!confirm("将替换自己题目中的观察文字，其他内容保留。继续吗？"))return;
    switchTo("own");d.observation=text;$("observation").value=text;remember();summary();$("work").scrollIntoView();
  };
  const incoming=new URLSearchParams(location.search).get("project");
  const requested=projects.has(incoming)?(Object.hasOwn(L.cases,incoming)?incoming:"job-"+incoming):db.last;
  show(requested);journal();practice();
  $("storage").textContent=problem||"修改自动保存在此浏览器";
  if(["#work","#archive","#practice","#sources"].includes(location.hash))$(location.hash.slice(1)).scrollIntoView();
})();
