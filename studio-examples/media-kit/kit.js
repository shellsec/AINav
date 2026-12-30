(() => {
"use strict";
const $ = id => document.getElementById(id);
const fields = [...$("sheet").querySelectorAll("input:not([type=file]),select,textarea")];
const sample = {
  name:"桌边观察室", platform:"小红书 · 桌面好物与设计", position:"把设计细节拍给喜欢收拾书桌的人看。从一处配色、一枚旋钮，聊到它在桌上占多少位置。",
  feature:"DUNE / 01 桌面收音机",scope:"原创样稿",start:"2026-10-01",end:"2026-10-31",
  count:"12",views:"52680",events:"2715",unit:"阅读量",eventKind:"点赞、评论、收藏",
  evidence:"虚构汇总值，仅供排版，无真实账号报表",traffic:"自然流量",
  segment:"25 至 34 岁", audience:"画像有效样本数",part:"3128",people:"6800",
  service1:"设计图文 · 3 张竖图与 1 篇笔记", time1:"5 个工作日",rate1:"860",
  service2:"桌面短片 · 30 秒竖屏与字幕", time2:"8 个工作日",rate2:"1680",
  rights:"含一轮集中微调。素材授权、付费投放与独家合作另议。",contact:"演示账号 · 不接洽业务"
};
const missing="未提供";
const exPhoto="../radio-media/plates/cover.jpg";
let demo=true, photo="", pending=0, ticket=0, table=[], error="", timer=0;
const num = n => n==null ? missing : n.toLocaleString("zh-CN",{maximumFractionDigits:2});
const money = n => n==null ? "未提供" : "¥"+num(n);
const entry = () => Object.fromEntries(fields.map(f=>[f.id,f.value]));
const cell = (tag,text) => {const el=document.createElement(tag); el.textContent=text; return el;};
function note(text){
  clearTimeout(timer); $("toast").textContent=text;
  timer=setTimeout(()=>$("toast").textContent="",4400);
}
function replace(message,run){
  const dlg=$("confirm");
  $("ask").textContent=message;
  dlg.returnValue="no";
  dlg.onclose=()=>{if(dlg.returnValue==="yes")run();};
  dlg.showModal();
}
function fit(){
  for(const wrap of document.querySelectorAll(".fit")){
    if(wrap.hidden)continue;
    const child=wrap.firstElementChild;
    const scale=Math.min(1, wrap.clientWidth / child.offsetWidth);
    child.style.transform="scale("+scale+")";
    wrap.style.height=Math.ceil(child.offsetHeight * scale)+"px";
  }
}
function resize(){
  for(const s of [$("front"),$("back")]){
    if(s.parentElement.hidden)continue;
    s.classList.remove("compact");
    if(s.scrollHeight>s.clientHeight-1 && s.querySelector("footer").offsetTop -
       (s.querySelector("footer").previousElementSibling.offsetTop+s.querySelector("footer").previousElementSibling.offsetHeight)<16)
       s.classList.add("compact");
    if(s.scrollHeight>s.clientHeight+2||s.scrollWidth>s.clientWidth+2)return false;
  }
  return true;
}
function validURL(s){
  if(!s)return true;
  try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password&&!!u.hostname;}
  catch{return false;}
}
function render(){
  let d=entry();
  for(const key in d)d[key]=d[key].trim();
  let {start,end,unit,eventKind,traffic,segment,audience}=d;
  const number=id=>d[id]===""?null:Number(d[id]);
  const [count,views,events,people,part]=["count","views","events","people","part"].map(number);
  const percent=(x,y,ok)=>ok && x!=null && y>0 ? (100*x/y).toFixed(2)+"%" : "—";
  const dates=start && end && start<=end;
  const datesLabel=dates?start+" 至 "+end:"统计区间未填全";
  const known=dates&&count>0&&unit&&traffic;
  const avg=known&&views!=null ?num(views/count):"—";
  const pct=percent(events,views,known&&eventKind);
  const share=percent(part,people,dates&&audience&&segment&&part<=people);
  const invalid=fields.find(f=>!f.validity.valid || (f.type==="url"&&!validURL(f.value)));
  error=pending?"正在读取图片或草稿，请稍候。":
    invalid?"请核对「"+invalid.closest("label").firstChild.textContent+"」的格式和数值范围。":
    start&&end&&start>end?"开始日期不能晚于结束日期。":
    people!=null&&part!=null&&part>people?"组内人数不能大于总人数。":
    count===0&&(views>0||events>0)?"篇数为零时不能有该批内容的汇总量。":
    (!d.service1&&(d.rate1||d.time1))||(!d.service2&&(d.rate2||d.time2))?"报价或交期需对应一项合作内容。":"";
  $("state").textContent=demo?"演示稿 · 全部数字为模拟值":"我的草稿 · 自填资料";
  $("hint").textContent=demo?"修改演示稿仍保留演示标记。请先清空，再填真实资料。":"没有的数据请留空。请核对授权、口径与联系人后再发送。";
  $("reset").textContent=demo?"清空示例，填我的资料":"清空全部资料";
  $("demo").hidden=demo;
  $("imgState").textContent=photo===exPhoto?"本站原创渲染":photo?"已选择本地图片":"未提供";
  $("remove").disabled=!photo;
  $("extra").hidden=!$("appendix").checked;
  $("more").textContent=$("extra").hidden?"查看数据口径":"收起数据口径";
  $("pages").textContent=$("extra").hidden?"预览 · 1 页":"预览 · 2 页";
  for(const f of document.querySelectorAll(".marker"))f.textContent=demo?"演示样稿 · 数据及报价均模拟":"创作者自报 · 未独立核验";
  for(const k of ["name","platform","position","rights","contact","scope"])$("p-"+k).textContent=d[k]||missing;
  $("p-scope").hidden=!photo;
  const work=$("works");
  work.replaceChildren(cell("b","代表作品"));
  for (const [title,url] of [[d.feature,d.link],[d.example2,d.link2],[d.example3,d.link3]]){
    if(!title&&!url)continue;
    const safe=url&&validURL(url);
    const link=cell(safe?"a":"span",(title||"查看作品")+(safe?" ↗":""));
    if(safe){link.href=url;link.target="_blank";link.rel="noopener noreferrer";}
    work.append(link);
  }
  if(work.children.length===1)work.append(cell("span",missing));
  $("period").textContent=datesLabel+"　·　"+(traffic||"来源未提供");
  const ns=$("numbers");ns.replaceChildren();
  for(const [label,value] of [["统计篇数",num(count)],["篇均"+(unit||"数据"),avg],["互动率",pct]]){
    const div=document.createElement("div");
    const b=cell("strong",value);b.className=value.length>13?"longer":value.length>9?"long":"";
    div.append(b,cell("span",label));ns.append(div);
  }
  $("basis").textContent="互动率 = "+(eventKind||"互动口径未填")+"（"+num(events)+"） ÷ "+
    (unit||"分母未填")+"（"+num(views)+"）"+"。"+(pct==="—"?"口径不全或分母为零，暂不计算。":"按次数累计。");
  $("population").textContent=(segment||"分组未提供")+" · "+(audience||"受众口径未提供");
  $("share").textContent=num(part)+" / "+num(people)+"　 "+share;
  $("fill").style.width=share==="—"?"0%":share;
  $("offer").textContent=demo?"示例报价 · 人民币":"参考报价 · 人民币";
  const choices=$("choices");choices.replaceChildren();
  for(const i of [1,2]){
    if(!d["service"+i]&&!d["rate"+i]&&!d["time"+i])continue;
    const row=document.createElement("div");row.className="choice";
    row.append(cell("span",d["service"+i]||missing),cell("span",d["time"+i]||"交期未提供"),cell("b",money(number("rate"+i))));
    choices.append(row);
  }
  if(!choices.children.length)choices.append(cell("p","合作内容与报价未提供"));
  table=[
    ["统计区间",datesLabel,traffic||"流量来源未提供"],
    ["统计篇数",num(count),"同一周期内纳入统计的内容篇数"],
    [unit||"总量",num(views),unit?"该批全部内容的累计"+unit:"统计指标未提供"],
    ["篇均值",avg,num(views)+" ÷ "+num(count)+" 篇"],
    ["互动次数",num(events),eventKind||"互动构成未提供"],
    ["互动率",pct,num(events)+" ÷ "+num(views)+"，按次数统计"],
    ["受众分组",segment||missing,"与上方统计区间使用同一截止日"],
    ["组内人数",num(part),"该分组内去重人数"],
    ["受众基数",num(people),audience||"基数口径未提供"],
    ["受众占比",share,num(part)+" ÷ "+num(people)]
  ];
  $("backname").textContent=d.name||missing;
  $("backinfo").textContent=d.platform||missing;
  $("backcontact").textContent=d.contact||missing;
  $("source").textContent="数据凭据　"+(d.evidence||missing);
  $("measures").replaceChildren(...table.map(row=>{
    const line=document.createElement("tr");line.append(...row.map(v=>cell("td",v)));return line;
  }));
  if(!resize()&&!error)error="内容超出版面，请缩短文案或链接名称后再试。";
  $("problem").textContent=error;
  document.body.classList.toggle("fail",!!error);
  $("print").disabled=$("csv").disabled=$("save").disabled=!!error;
  fit();
}
function showPhoto(src){
  photo=src;
  const img=$("image");
  $("placeholder").hidden=!!src;
  img.hidden=!src;
  if(!src)img.removeAttribute("src");
  else img.src=src;
}
function load(values,example,src,appendix=false){
  ticket++;pending=0;
  for(const f of fields)f.value=values[f.id]||"";
  $("photo").value="";
  $("appendix").checked=appendix;
  demo=example;
  showPhoto(src);
  render();
}
function download(blob,ext){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download="媒体卡-"+(demo?"演示稿":"自填稿")+"."+ext;
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
async function validatePhoto(src){
  if(!src)return;
  if(typeof src!=="string"||!/^data:image\/(?:jpeg|png);base64,[a-z0-9+/=]+$/i.test(src)||src.length>2800000)throw Error();
  const image=new Image();image.src=src;await image.decode();
  if(image.naturalWidth*image.naturalHeight>18000000)throw Error();
}
$("photo").onchange=async e=>{
  const file=e.target.files[0]; if(!file)return;
  e.target.value="";
  const id=++ticket;pending=1;render();
  try{
    if(!["image/jpeg","image/png"].includes(file.type)||file.size>2_097_152)throw Error();
    const src=await new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);
    });
    await validatePhoto(src);
    if(id===ticket)showPhoto(src);
  }catch{if(id===ticket)note("图片未更换。请选择 2 MB、1800 万像素以内的 JPG 或 PNG。");}
  finally{if(id===ticket){pending=0;render();}}
};
$("remove").onclick=()=>{ticket++;pending=0;showPhoto("");render();};
$("reset").onclick=()=>replace("清空所有字段和配图？",()=>load({},false,""));
$("demo").onclick=()=>replace("换回演示数据？",()=>load(sample,true,exPhoto));
$("appendix").onchange=render;
$("more").onclick=()=>{
  $("appendix").checked=!$("appendix").checked; render();
  if($("appendix").checked)$("extra").scrollIntoView({block:"start"});
};
$("save").onclick=()=>{
  if(!error)download(new Blob([JSON.stringify({type:"AINav-media-1",demo,photo,values:entry(),appendix:$("appendix").checked},null,2)],{type:"application/json"}),"json");
};
$("open").onclick=()=>$("draft").click();
$("draft").onchange=async e=>{
  const file=e.target.files[0]; if(!file)return;
  e.target.value="";
  const id=++ticket;pending=1;render();
  try{
    if(file.size>3000000)throw Error();
    const data=JSON.parse(await file.text());
    if(data?.type!=="AINav-media-1"||typeof data.demo!=="boolean"||typeof data.appendix!=="boolean"||
        typeof data.photo!=="string"||Object.keys(data.values).length!==fields.length)throw Error();
    for(const f of fields){
      const test=f.cloneNode(true),v=data.values[f.id];
      if(typeof v!=="string"||v.length>512||(test.maxLength>0&&v.length>test.maxLength))throw Error();
      test.value=v;
      if(test.value!==v||!test.validity.valid||test.type==="url"&&!validURL(v))throw Error();
    }
    if(data.photo!==exPhoto)await validatePhoto(data.photo);
    if(id===ticket)replace("载入草稿？",()=>load(data.values,data.demo||data.photo===exPhoto||data.values.evidence===sample.evidence||data.values.name===sample.name,data.photo,data.appendix));
  }catch{if(id===ticket)note("文件未载入。请选用本工具保存的完整 JSON 草稿。");}
  finally{if(id===ticket){pending=0;render();}}
};
$("csv").onclick=()=>{
  const quote=value=>'"'+(/^[\s]*[=+\-@]/.test(value)?"'":"")+value.replaceAll('"','""')+'"';
  const rows=[["账号","类型","指标","数据","口径"],...table.concat([["数据凭据",$("evidence").value||missing,""]]).map(row=>[$("name").value||missing,demo?"演示模拟":"创作者自报",...row])];
  if(!error)download(new Blob(["\ufeff"+rows.map(row=>row.map(quote).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}),"csv");
};
$("print").onclick=async()=>{
  if(error)return;
  await document.fonts.ready;
  if(photo)try{await $("image").decode();}catch{note("当前图片未加载，请重新选择或移除。");return;}
  render();
  if(!error)window.print();
};
$("sheet").addEventListener("input",render);
new ResizeObserver(fit).observe(document.querySelector(".preview"));
window.addEventListener("afterprint",fit);
window.addEventListener("pageshow",render);
load(sample,true,exPhoto);
document.fonts.ready.then(render);
})();
