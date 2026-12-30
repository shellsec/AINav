(() => {
  const $ = id=>document.getElementById(id);
  const tabs=[...document.querySelectorAll("[data-view]")];
  const radio=new URLSearchParams(location.search).get("run")==="radio";
  const base=radio?"studio-examples/radio-run/model/":"studio-examples/blender/";
  if(radio){
    $("file").href=base+"model.glb";
    $("render").src=base+"hero.jpg";
    // The historical turntable is not part of this run.
    tabs.find(b=>b.dataset.view==="video").hidden=true;
    $("rotate").removeAttribute("src");
    $("rotate").removeAttribute("poster");
  }
  let view="hero", viewer, loading;
  function load(){
    if(viewer)return Promise.resolve(viewer);
    if(location.protocol==="file:")return Promise.reject(new Error("本地文件模式请下载 GLB，或在本机工作室打开 3D 预览。"));
    if(!loading)loading=new Promise((resolve,reject)=>{
      const code=document.createElement("script");
      code.src="blender-webgl.js";
      code.onerror=()=>reject(new Error("查看器未载入。可下载 GLB 或查看成品图。"));
      code.onload=()=>window.createStudioModel($("scene"),base+"model.glb").then(result=>{viewer=result;resolve(result);}).catch(()=>reject(new Error("无法显示 3D，请检查 WebGL 和模型文件，或下载 GLB。")));
      document.head.append(code);
    });
    return loading;
  }
  async function select(next){
    view=next;
    tabs.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.view===view)));
    $("rotate").pause();
    $("rotate").hidden=next!=="video";
    if(next==="video"){
      $("render").hidden=$("scene").hidden=$("tools").hidden=true;
      $("status").textContent="6 秒 · 144 帧 · 真实三维渲染";
      try{await $("rotate").play();}catch{}
      return;
    }
    if(next!=="scene"){
      $("tools").hidden=$("scene").hidden=true;
      $("render").hidden=false;
      $("render").src=base+next+".jpg";
      $("render").alt=next==="wire"?"收音机结构视图":"收音机产品渲染图";
      $("status").textContent=next==="wire"?"核对轮廓、旋钮与孔位":"Blender 渲染 · 原创外观样品";
      return;
    }
    $("render").hidden=false;
    $("status").textContent="加载本地 GLB 模型…";
    try{
      const api=await load();
      if(view!=="scene")return;
      $("render").hidden=true;
      $("tools").hidden=$("scene").hidden=false;
      api.orient("home");
      $("status").textContent="宽 × 深 × 高 "+api.mm.join(" × ")+" mm · 拖动旋转";
    }catch(error){
      if(view==="scene"){select("hero");$("status").textContent=error.message;}
      loading=null;
    }
  }
  for(const b of tabs)b.onclick=()=>select(b.dataset.view);
  if(radio)select("scene");
  for(const b of document.querySelectorAll("[data-angle]"))b.onclick=()=>viewer?.orient(b.dataset.angle);
})();
