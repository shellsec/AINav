"use strict";
const Imagination=(()=>{
  const cases={
    menu:{
      label:"菜单改价",person:"需要同时更新纸单和手机菜单的店长",topic:"菜单改价",
      observation:"两张样表都有 8 行，合计都是 151 元，但手机端把新品排到了前面。",
      belief:"只要项目数和合计一致，店员就能放心发布。",first:"在海报底部加一行合计，方便人眼核对。",
      lens:"match",support:"一份餐厅需求同时要纸菜单和两块灯箱，说明同一套内容确实可能出现在多个地方。它没说店主会付费查错。",
      supportSource:"https://m.zbj.com/xq/Sl9wsZxwzznU8b5U.html",
      counter:"Square 支持按门店单独设价。同款价格不同可能合乎规则，要先固定门店、规格和生效期。",
      counterSource:"https://squareup.com/help/us/en/article/8242-create-item-price-overrides-for-multiple-locations-in-square-dashboard",
      experiment:"拿两版已脱敏的 8 款菜单，植入两处互抵的误价。请 5 位有改价经验的人独立操作，每人只试一次。",
      measure:"在两分钟内找全两处误价，且没有把其他商品报错的人数",n:5,k:4,
      fail:"若主要卡在找不到同一款，先改商品编号。若工具太慢，试纸质勾选表。技术有效后再另测付费。",
      pitches:{
        match:"用商品编号和有效期把主表与各渠道对齐，给店长一张只列异常的发布前检查单。",
        handoff:"让改价的人只改主表，下一班只核改动项。两人签过同一个版本号才换墙上的菜单。",
        fold:"一张 A4 沿中线折成桌牌。正面给客人选饮料，背面给店员核版本号和价格生效日。",
        lend:"开店前借店长一份免安装的菜单模板试一周，记录他独立完成了几次改价。"
      }
    },
    "media-radio":{
      label:"自媒体选题",topic:"产品图文审稿",person:"没有实机、只有品牌渲染图的桌搭作者",
      observation:"收音机模型有细纹，但第二张特写看不清。校稿时删掉了这句话。",
      belief:"只要模型里存在，就可以当成读者能看到的卖点。",first:"再请 AI 写十个更吸引人的标题。",
      lens:"handoff",support:"本地校稿记录显示，文案中的细纹描述被换成可核对的指针位置。这是一个内部案例。",
      supportSource:"studio-examples/radio-media/audit.md",counter:"模型截图只能支持外观描述。即便全部对图，也不能推断音质、续航和真实体验。",
      counterSource:"studio-examples/radio-media/copy.txt",
      experiment:"从一页样稿删去图文对应标记。请 3 位没参加撰稿的人按新版交接单，独立指认每条说法的依据。",
      measure:"3 分钟内指出全部无依据体验句，且没有错删外观事实的人数",n:3,k:2,
      fail:"若仍有人以为是实测，把概念渲染声明移到封面，再换一组人看。",
      pitches:{
        match:"把每句卖点当一笔账，逐句标注对应画面或证据。无法定位的句子留给品牌确认。",
        handoff:"让写稿人交付画面编号、能证明的事实、不能说的体验三栏清单，审稿人独立签样。",
        fold:"把特写做成带刻度的细节图，既是配图，也让读者能当场核对一句文案。",
        lend:"做一次可试用的审稿门诊。博主只带最难的一篇来改，结束后拿走可反复使用的自检表。"
      }
    },
    learn:{
      label:"个人学习",topic:"读书 学完不会用",person:"收藏了很多教程却很少做作品的自学者",
      observation:"示例情境：昨晚能照着教程完成，第二天换一份材料就卡住。请替换为自己的记录。",
      belief:"多看一遍完整教程就能独立完成。",first:"继续搜一套更全面的课程。",lens:"fold",
      experiment:"选 3 个难度相近、未做过的例子。每次学完隔一天，只看自己写的练习卡，限时 10 分钟独立重做。",
      measure:"不重开教程且能解释关键步骤的新例子数",n:3,k:2,
      fail:"若只能复现原例，找出变动的那一步，换一份完全不同的材料再测。",
      pitches:{
        match:"列出每个知识点和对应的实际动作。没有作品片段能证明的那一行，就是下一题。",
        handoff:"今天的自己给明天的自己交班。只交目标、输入、验收，第二天脱离视频重做。",
        fold:"每张笔记正面写一个悬而未决的问题，背面放自创例子。一份笔记同时是一份测验。",
        lend:"和同伴各出一张练习卡，互借一天，归还时附上没看懂的那一步。"
      }
    },
    map:{
      label:"民宿导览",topic:"民宿 夜间入住 找路",person:"深夜第一次到店的住客",lens:"handoff",
      observation:"示例情境：地图显示已到达，住客仍在同一条街来回走。先用实地记录替换这个猜想。",
      belief:"多标几个周围景点就能解决迷路。",first:"把地图做得更精细。",
      experiment:"把现场核实的最后一段入店指引交给 4 位不熟悉该入口的试用者，白天在可控环境里走一次。",
      measure:"无需再问路就找到正确入口的人数",n:4,k:3,fail:"在第一个走错的岔路补一张正向视角图，再找新人复测。",
      pitches:{
        match:"把文字路线和实地地标逐点对齐，找出过期店招与方向颠倒的照片。",
        handoff:"从司机落客到前台接待只交三个动作，每个岔路只告诉住客一个下一步。",
        fold:"把房卡套做成一张折页，正面认门，背面写步行返回路线。",
        lend:"借给同行者一张能离线打开的临时到店卡，无须装新应用。"
      }
    },
    blender:{
      label:"三维展示",topic:"产品建模 交付验收",person:"打算把新品放到网页上的小品牌",lens:"lend",
      observation:"同一款收音机的外观模型，已导出网页 GLB、渲染图和三张图文样稿。",
      belief:"多交几张图就是增加价值。",first:"把已有角度再渲染五种颜色。",
      experiment:"向 4 位有商品网页的设计师演示可旋转样件。记录愿意提供一个获准的试装页面、并约好验收时间的人数。",
      measure:"实际提供试装环境且约定复测的人数",n:4,k:2,fail:"若只要封面图就缩成交图服务。若页面卡顿先测文件体积。",
      pitches:{
        match:"把三视图的外廓和 GLB 实测三轴对账，随模型交一页尺寸差异报告。",
        handoff:"建模师交源文件与限制，网页开发者只测嵌入与方向，再由客户在手机上签样。",
        fold:"让同一份 GLB 既用于产品页旋转，也能一键定位到说明书里的控件特写。",
        lend:"先交一个能本地打开的试装展示台，让客户在自己的浏览器里转动、测加载，再决定是否做整套。"
      }
    }
  };
  const lenses={
    match:{label:"对账",title:"把两种说法对到同一件事上",where:"电商结算",url:"studio-examples/reconcile/index.html",
      source:"本地对账演练中，五个模拟单号的净差是 45 元，逐笔差额绝对值合计却有 115 元。相反方向的差异会互相抵消。",
      rule:"先定唯一编号和比较条件，再逐项查差异。",risk:"同名、不同版本或不同时间点不能硬配。",ask:"请找两份描述同一件事的材料，按同一编号对齐，只交一张待核实的差异表。"},
    handoff:{label:"换班",title:"把交接拆成可以独立核验的几步",where:"赛车维修与跨团队交接",url:"https://pubmed.ncbi.nlm.nih.gov/17474955/",
      source:"Catchpole 等参考 F1 进站和航空协作，重排团队交接。50 次交接的前后观察中，信息遗漏减少。整套流程一起改变，无法把效果归给某一步。",
      rule:"把物品、关键信息和下一步分开，明确谁来接。",risk:"交接过细也会拖慢进度，记下追问和总耗时。",ask:"把材料、限制、下一步各写一行，让从未参与的人接手。记录他第一次停下来问了什么。"},
    fold:{label:"折纸",title:"让一个部件做两件事",where:"NASA JPL 的 PUFFER 原型",url:"https://www.jpl.nasa.gov/news/origami-inspired-robot-can-hitch-a-ride-with-a-rover/",
      source:"PUFFER 从折纸借来可折叠结构，电路板也充当机身。这里说的是在地球上测试过的原型。",
      rule:"保留核心功能，再把现有材料变成操作工具。",risk:"两个用途可能互相遮挡，或让内部信息外露。",ask:"用一份现成材料同时做成品和自检工具，找人分别完成两个动作，看看是否互相干扰。"},
    lend:{label:"借用",title:"把一次购买换成一次可撤回的试用",where:"伯克利公共图书馆",url:"https://www.berkeleypubliclibrary.org/locations/tool-lending-library/tool-lending-library-brief-history",
      source:"伯克利从 1979 年开始让居民借用工具。它用公共资助起步，这段历史不能证明按次出租就能盈利。",
      rule:"让人先完成一次任务，再决定是否长期采用。",risk:"免费试用只证明有人试，维护成本和付费意愿要另测。",ask:"借给对方一套限时可用的小样，不替他操作。记录是否独立完成、求助多久、愿不愿再约。"}
  };
  const week=[
    ["找反常","回想最近一次返工。谁停了下来？他当时在找什么？只写看见的动作。"],
    ["换角色","从使用者、交接人和最终付款人出发，各写一件最怕发生的事。三者冲突在哪？"],
    ["借远处的办法","找两个不同行业如何避免同一类错误。删掉行业名，用一句动词开头的话描述共同做法。"],
    ["做一次减法","拿走最依赖的工具、预算或渠道。保留同一个结果，还能怎么做到？"],
    ["设想相反的未来","假设生成近乎免费，再假设每次生成都很贵。哪件事在两个未来里仍值得做？"],
    ["主动找错","请一个没看过流程的人只拿结果做一次任务。先不要提示，记下他最早卡住的位置。"],
    ["改一条判断","把本周最确信的一句话和实际证据放在一起。写下要保留、改写或放弃的部分。"]
  ];
  const worlds=[
    ["生成几乎免费","当同样的作品谁都能做，用户还缺什么？","试着交一份能核对来源、版本和授权的样稿。","问三位使用者最近一次为何拒绝一份看起来不错的作品。"],
    ["生成十分昂贵","如果只能再生成一次，最先确认哪件事？","先拿草图和验收清单签样，再做最后一次制作。","回看上次改稿，标出哪些返工在制作前就能发现。"],
    ["明天平台消失","如果最大平台明天停止分发，谁还会主动来找你？","把一次性内容做成能离线复用的模板或工作簿。","观察获准试用的人是否在一周后主动再次打开。"],
    ["资料不能上云","如果原件不能离开客户电脑，仍能交什么？","把示例和操作步骤带到现场，让客户自己跑出结果。","用虚构数据关网演练一次，记录任何仍需要联网的步骤。"]
  ];
  const fields=["person","topic","observation","belief","first","second","support","supportSource","counter","counterSource","question","idea","experiment","measure","fail","n","k","days"];
  const blank=()=>Object.fromEntries(fields.map(k=>[k,""]));
  function fresh(id,project){
    const c=cases[id]||{};
    const task={...blank(),id,lens:c.lens||"match",days:"7",n:"5",k:"3"};
    if(project){
      task.person=project.buyer;task.topic=project.title;
      task.support=project.evidence;task.supportSource=project.source;
      task.first=project.deliver;
    }
    for(const k of fields)if(c[k]!=null)task[k]=String(c[k]);
    task.idea=c.pitches?.[task.lens]||"";
    return task;
  }
  function suggestion(d,lens){
    const p=cases[d.id]?.pitches?.[lens];
    return p||[d.person&&"让"+d.person+"试一次。",d.topic&&"围绕「"+d.topic+"」，"+lenses[lens].ask].filter(Boolean).join("")||lenses[lens].ask;
  }
  function queries(topic){
    const t=topic.trim().slice(0,70);
    if(!t)return [];
    return [
      ["找麻烦","找最近一次怎么出错，别只摘一句抱怨。",t+' "每次" OR "返工" OR "出错"',"https://www.bing.com/search?q="],
      ["找替代","找到现有操作，确认新方案多解决了什么。",t+' 教程 模板 免费',"https://www.bing.com/search?q="],
      ["找预算","核对谁提出、交什么、什么时候的预算。",t+' site:m.zbj.com/xq/ 预算金额',"https://www.bing.com/search?q="],
      ["找反例","找无需这项服务也能成功的人，或失败案例。",t+' 不需要 OR 弃用 OR 失败',"https://www.bing.com/search?q="],
      ["找研究","用动作或问题的名称检索，先看实验对象和限制。",t,"https://scholar.google.com/scholar?q="],
      ["看变化","观察相对搜索兴趣，不能据此计算订单量。",t,"https://trends.google.com/trends/explore?date=today%205-y&q="]
    ].map(([label,tip,q,url])=>({label,tip,q,url:url+encodeURIComponent(q)}));
  }
  const int=v=>/^\d{1,5}$/.test(String(v))?Number(v):NaN;
  function validate(d){
    for(const [key,name] of Object.entries({person:"对象",topic:"问题关键词",observation:"观察",belief:"原来的判断",idea:"新办法",experiment:"试验动作",measure:"成功行为",fail:"停止或调整条件"})){
      if(!d[key]?.trim())return [key,"请填写"+name+"。"];
    }
    const n=int(d.n),k=int(d.k),days=int(d.days);
    if(!(n>=1&&n<=10000))return ["n","计划样本量请填 1 至 10000 的整数。"];
    if(!(k>=1&&k<=n))return ["k","成功门槛需在 1 与计划样本量之间。"];
    if(!(days>=1&&days<=365))return ["days","复盘间隔请填 1 至 365 天。"];
    return null;
  }
  function verdict(d,a,b){
    if(validate(d))throw Error("请先把试验设定补全。");
    const n=int(a),k=int(b);
    if(!(n>=0&&n<=Number(d.n)&&k>=0&&k<=n))throw Error("请填写实际样本和成功数，取前面约定的样本量为上限。成功数不能多于实测数。");
    if(n<Number(d.n))return "样本不足";
    return k>=Number(d.k)?"达到本轮门槛":"未达到门槛";
  }
  const stamp=date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
  function plus(date,days){const d=new Date(date+"T12:00:00");d.setDate(d.getDate()+Number(days));return stamp(d);}
  function prompt(d){
    return ["请做我的反方审稿人。先指出哪些只是猜想。若能搜索，给出能打开的一手来源、日期、原话位置和适用限制。无法核实时写待查，不能编造用户、引文或数据。",
      "对象与问题",d.person+" / "+d.topic,"我的观察",d.observation,"原有判断",d.belief,"我先想到的两种办法",d.first,d.second,
      "已有依据及出处",d.support,d.supportSource,"冲突证据及出处",d.counter,d.counterSource,"我借用的做法",lenses[d.lens].rule,d.idea,
      "请分开回答以下四点。","1. 对同一现象给出两种竞争解释，各自会预测什么不同的行为？",
      "2. 找一个距离很远但约束相同的行业。列出能迁移的做法和不能抄的条件。",
      "3. 列出最可能让我改主意的一条证据及可复制的检索词。",
      "4. 用现有材料设计一次对照试验。写出动作、观察单位、可能失败的原因和应当停手的条件。不要用点赞代替真实使用。"
    ].filter(Boolean).join("\n");
  }
  return {cases,lenses,week,worlds,fields,fresh,suggestion,queries,validate,verdict,stamp,plus,prompt};
})();
if(typeof module!=="undefined")module.exports=Imagination;
