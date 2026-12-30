(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const jobs={
    game:{title:"橘子当班",label:"H5 游戏改版",img:"workflows/harness/game-select.png",
      goal:"增加 25 分挑战，保留 12 分模式。暂停不允许换档，两档独立记分。",
      fit:"tree",note:"逻辑和界面能按文件拆开，最后要在一个版本里验收。",
      owner:"约定 level 与 level-wrap 两个控件，以及 30 秒一局的规则。",
      tasks:[["玩法开发","只改 orchard.js，交计分补丁和两档存储测试。"],["界面开发","只改 index.html，交选择框和两种小屏截图。"]],
      end:"合并后两档各跑一局，检查暂停与最高分，交静态包、改动清单和四局记录。"},
    blender:{title:"DUNE / 01",label:"三维外观建模",img:"studio-examples/blender/hero.jpg",
      goal:"桌面收音机宽 180、深 90、高 100 毫米。网页可旋转，客户还要可编辑场景。",
      fit:"private",note:"只让一个人写源场景。网页验收方案可并行，最终尺寸复测依赖模型导出。",
      owner:"确认正侧背参考、单位和灰模。锁定壳体比例后再上材质。",
      tasks:[["建模助手","用 Blender 脚本生成场景、GLB 与效果图。独占 .blend 写入。"],["网页验收助手","写独立检查清单，等导出后核对方向、尺寸、孔位与旋转。"]],
      end:"重开场景，逐项复核三维预览和尺寸报告，交可编辑源件、GLB 及渲染稿。"},
    product:{title:"一款蜜橘上新",label:"¥399 商品订单",img:"case-citrus/photos/05.jpg",
      goal:"一张实拍图，六张商品方图，一条 15 秒配音竖片。预算固定，减少返工比多开会话更重要。",
      fit:"repeat",note:"尺寸、配音和打包有固定程序，没必要逐步安排会话。",
      owner:"核实照片授权和品名，确认一轮微调、价格及验收标准。",
      tasks:[["接单助手","千问写稿，规则或 MOBIUS 核稿。无依据的承诺退回客户确认。"],["制作流程","n8n 依序调图像、配音、合成与打包，返回报告和 ZIP。"]],
      end:"看六张图、听配音、核对字幕和色差，记录版本与复核结论，确认收款后交付。"},
    drama:{title:"雾桥，停三十秒",label:"微短剧样片",img:"studio-examples/drama/poster.jpg",
      goal:"两位角色、八句对白的悬疑样片。先确认台词和反转，再安排声音与场景。",
      fit:"single",note:"台本定稿是前提。画面和配音可以并行准备，共享一张时间码表。",
      owner:"确认剧本及音色授权，锁定每个镜头起止时间，确定可以返修的范围。",
      tasks:[["声音制作","交两种音色、声效、对白时码。不能擅自延长对白。"],["画面制作","按同一时码交站台、列车、红伞三个视觉元素和分镜预览。"]],
      end:"对齐字幕和声音，核对结尾反转及静音可读性，交竖片、分镜和台本。"},
    shop:{title:"巷口果铺",label:"单店自提原型",img:"studio-examples/shop/miniprogram/art/pear.png",
      goal:"门店先试加购、取号与核销。一个人做金额和状态，另一个人独立测试边界。",
      fit:"mix",note:"主线程保留订单契约，下发脱敏字段。不同供应商互审时先确认数据许可。",
      owner:"统一金额按分、订单状态与取货号规则，明确本次不接支付。",
      tasks:[["订单开发","负责 store.js，核对商品合计、刷新恢复与重复核销。"],["界面与测试","按约定字段做购物袋和取号页，交空篮、取消、复购、重复提交的测试。"]],
      end:"合并复测 A001 核销后取 A002，交源码和网页预览。正式上架前另做真机验证。"}
  };
  const choices={
    tree:["Orca + 独立工作树","同一基线划分可写文件。B、C 各交差异，负责人合并后重新测试。"],
    mix:["T3 Code + 委派子线程","主线程保留验收标准，选择供应商与隔离目录。子线程只拿授权范围内的资料。"],
    private:["本机脚本 + 人工复核","关闭云润色，先核对模型地址和日志。无获准的离线助手时用人工执行，客户资料不交给在线模型。"],
    single:["一个助手按顺序执行","让同一会话先做 B 再做 C。每步保存中间产物，最后独立复测。"],
    repeat:["本地接单助手 + n8n","固定步骤交给工作流。模型只处理需要理解或判断的部分，外发与收款由人确认。"]
  };
  let active="",url="";
  function update(){
    const id=location.hash.slice(1);
    const next=Object.hasOwn(jobs,id)?id:active||"game";
    if(next!==active)$("need-mode").value="fit";
    active=next;
    const data=jobs[active],mode=$("need-mode").value==="fit"?data.fit:$("need-mode").value;
    const [tool,advice]=choices[mode];
    const serial=["single","private","repeat"].includes(mode)||active==="product";
    document.querySelectorAll(".jobs a").forEach(a=>a.id===active?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
    $("team-title").textContent=data.title;$("job-tag").textContent=data.label;
    $("team-cover").src=data.img;$("team-cover").alt=data.label+"样品";
    $("sample-link").href="studio-lab.html#"+active;
    $("goal").textContent=data.goal;
    $("pick-name").textContent=tool;
    $("reason").textContent=advice+(mode!==data.fit&&active==="product"?" 这批标准物料仍按 n8n 串行，额外助手只做流程改造。":"");
    $("team-count").textContent=mode==="private"?"1 位负责人 + 本机工具":serial?"1 位负责人 + 1 个助手":"1 位负责人 + 2 个助手";
    $("sequence").textContent=data.note;
    const sections=[["A","负责人定范围",data.owner],...data.tasks.map(([title,text],i)=>[i?"C":"B",title,text]),["D","负责人验收",data.end]];
    $("org-map").classList.toggle("sequential",serial);
    $("org-map").replaceChildren(...sections.map(([letter,title,text],i)=>{
      const section=document.createElement("div");
      const icon=document.createElement("b"),h=document.createElement("h3"),p=document.createElement("p");
      icon.textContent=letter;h.textContent=title;p.textContent=text;
      section.append(icon,h,p);
      if(i===2)section.dataset.wait=serial?"等 B":"与 B 并行";
      return section;
    }));
    const params=new URLSearchParams({order:serial?"1":"2",desk:mode});
    $("assign").href="harness-lab.html?"+params+"#"+active;
    const content=["# "+data.title+" · 组队方案",data.goal,tool,advice,data.note,serial?"A → B → C → D":"A → B 与 C 并行 → D",...sections.map(s=>"## "+s[0]+"　"+s[1]+"\n\n"+s[2]),"实际开工前核对授权、费用上限和可写目录。不要外发、合并或发布未通过复核的文件。"].join("\n\n");
    if(url)URL.revokeObjectURL(url);
    url=URL.createObjectURL(new Blob([content],{type:"text/markdown;charset=utf-8"}));
    $("team-file").href=url;$("team-file").download=data.title.replace("/","-")+"-组队方案.md";
  }
  window.addEventListener("hashchange",update);
  $("need-mode").onchange=update;
  update();
})();
