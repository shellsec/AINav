// One illustrated task per guide. Artwork is illustrative, never a sample from a benchmark.
(() => {
  "use strict";
  const slot = document.querySelector("[data-example]");
  if (!slot) return;
  const samples = {
    image: {
      art:"image", alt:"琥珀色香水瓶、橙皮和青色玻璃台",
      title:["同一瓶香水，做三版主图","Three product shots, one perfume bottle"],
      text:["先锁定瓶形和机位，只改背景材质。用 FLUX 3 Image Klein 试参考图编辑，或用 FLUX.2 klein 4B 快速打样。对照实拍检查瓶盖、商标和倒影。","Keep the bottle and camera fixed. Test reference edits in FLUX 3 Image Klein or draft with FLUX.2 klein 4B. Check the cap, label and reflection."],
      links:[["local-hardware.html?gpu=5060ti&model=klein3","FLUX 3 工作流","FLUX 3 workflow"],["local-hardware.html?gpu=3060&model=klein","3060 出图速度","3060 speeds"]],
      prompt:"以参考图中的琥珀色香水瓶为中心，方形厚玻璃瓶身、深青色圆瓶盖。保持瓶身比例与机位，右侧一道窗光，橙皮从瓶后绕过，玻璃边缘透亮。背景依次尝试青色冰晶、雾面玻璃和浅色石材。每次只生成一张，无新增文字。",
      copy:["复制生图提示词","Copy image prompt"]
    },
    video: {
      art:"frame", alt:"清晨的海湾，一艘橙色渔船在雾中留下白色航迹",
      title:["用一个五秒镜头试运镜","Test motion in a five-second shot"],
      text:["让渔船沿弧线驶出海湾，再看船身有没有变形、尾浪是否连贯。MiniMax H3 的 FastH3 模板可先试 8 步，再决定是否增加镜头。","Follow the boat out of the cove. Check the hull and wake for continuity. Start with an eight-step FastH3 workflow before generating more clips."],
      links:[["local-hardware.html?gpu=5060ti&model=fasth3","查看 FastH3 耗时","FastH3 timing"],["local-studio.html?plan=film","估算 30 秒短片","Plan a 30s clip"]],
      prompt:"5 秒航拍长镜头。清晨薄雾笼罩深青色海湾，橘红色小渔船从画面中心向右前方匀速转弯，白色尾浪持续向后延伸。镜头从高处缓缓跟随，保留两侧礁石。保持船身形状、颜色和航向，不切镜，不出现第二艘船。",
      copy:["复制镜头提示词","Copy shot prompt"]
    },
    voice: {
      art:"voice",alt:"录音台上的动圈麦克风与监听耳机",
      title:["先听一句，再做整条配音","Test a line before recording the full script"],
      text:["用一段含时间、品牌名和数字的试读稿听停顿。旁白可从 CosyVoice3 起步，实时语音与画面问答可试 MiniCPM-o 5.5。","Check pauses, numbers and names in a test line. Try CosyVoice3 for narration or MiniCPM-o 5.5 for live voice and video."],
      links:[["local-studio.html?plan=voice","算配音时长与成本","Plan narration"],["https://huggingface.co/openbmb/MiniCPM-o-5_5-gguf","实时语音模型","Live voice model"]],
      prompt:"欢迎来到海湾陶艺馆。今天是十二月三十日，上午九点十五分。请看展柜右侧的三号展品。这只钴蓝陶杯的容量是三百二十毫升。轻轻向左移一步，看看光线如何沿着杯沿移动。",
      copy:["复制试读稿","Copy test script"]
    },
    opc: {
      art:"studio",alt:"微缩的一人工作室，包含摄影台、录音区和剪辑台",
      title:["一间工作室，三种交付","One studio, three deliverables"],
      text:["一份新品资料可以做成店铺图文、竖屏短片和门店讲解。按交付数量组合文案、生图、镜头和配音，看看先卡在机器还是人工。","Turn one product brief into a listing, vertical video and narration. Adjust the order and compare rendering time with review time."],
      links:[["local-studio.html","单机上新","Single PC"],["local-studio.html?plan=interview","双机访谈","Two-PC interview"],["local-studio.html?plan=pool","三机协作","Three-PC pool"]]
    },
    hardware: {
      art:"compute",alt:"工作台上的紧凑型显卡主机",
      title:["已有电脑，还是整机重配？","Upgrade a GPU or build a PC?"],
      text:["先选任务再对比整机。X99 和 V100 可以试千问 4 分层推理，5060 Ti 16GB 还可以做图和视频。主存、显存和模型格式都要一起看。","Try Qwen4 on X99 with a V100 or compare image and video workflows on a 16GB 5060 Ti. Check RAM, VRAM and model format together."],
      links:[["local-hardware.html?gpu=v16&model=qwen4","X99 与 V100","X99 and V100"],["local-hardware.html?gpu=5060ti&model=fasth3","5060 Ti 跑 H3","H3 on 5060 Ti"],["local-studio.html","整套预算","Budget"]]
    },
    product: {
      art:"image",alt:"青色玻璃台上的橙色香水广告概念图",
      title:["从一张概念图到一组上架素材","From concept to listing"],
      text:["用商品实拍锁定主体，先试背景、光线和配色。确定方向后，再做主图、细节和使用场景三组素材，交付前逐张对照实物。","Use a product photo to preserve the subject. Test backgrounds, light and colour, then verify every image against the real product."],
      links:[["image-plan.html","试商品提示词","Product prompt"],["local-studio.html?plan=photo","算一套图的成本","Cost per set"]]
    },
    prompt: {
      art:"frame",alt:"小渔船、海湾和弯曲的航迹",
      title:["把「拍得有电影感」写成具体画面","Make a cinematic brief concrete"],
      text:["把镜头放在哪里？船往哪走？尾浪应该是什么形状？先写清楚能在画面里核对的三个条件，再加气氛。","Choose a camera position, a direction of travel and a shape for the wake. Specify visible details before adding mood."],
      links:[["video-plan.html","接着做成镜头","Plan the video"],["image-plan.html","试商品构图","Product photography"]],
      prompt:"高空俯拍，橙色小渔船位于画面右侧三分之一处。船头朝向右上方，白色尾浪在深青色海面画出一道弧线。礁石只占画面边缘，晨雾被侧逆光照亮。宽银幕构图，不加文字。",
      copy:["复制构图提示词","Copy composition prompt"]
    }
  };
  const sample=samples[slot.dataset.example];
  if(!sample) return;
  function display() {
    const lang = document.documentElement.lang==="en" ? 1 : 0;
    const links = sample.links.map(([href,zh,en])=>`<a href="${href}"${href.startsWith("https")?' target="_blank" rel="noopener noreferrer"':""}>${lang?en:zh} ↗</a>`).join("");
    slot.innerHTML=`<a class="guide-photo" href="art/${sample.art}.jpg" target="_blank" rel="noopener">
      <img src="art/${sample.art}.jpg" alt="${sample.alt}" width="1672" height="941">
      <span>${lang?"AI illustration · View full image":"AI 创意示意图 · 查看原图"} ↗</span></a>
      <div class="guide-copy"><h2>${sample.title[lang]}</h2><p>${sample.text[lang]}</p>
      <div class="guide-actions">${sample.prompt?'<button type="button">'+sample.copy[lang]+'</button>':""}${links}</div></div>`;
    if(sample.prompt) {
      const button=slot.querySelector("button");
      button.onclick=async()=>{
        try {
          await navigator.clipboard.writeText(sample.prompt);
          button.textContent=lang?"Copied":"已复制";
          setTimeout(()=>button.textContent=sample.copy[lang],2000);
        } catch {
          let field=slot.querySelector("textarea");
          if(!field){
            field=document.createElement("textarea");
            field.setAttribute("aria-label",sample.copy[lang]);
            field.readOnly=true;
            field.value=sample.prompt;
            slot.querySelector(".guide-copy").append(field);
          }
          field.select();
          button.textContent=lang?"Copy selected text":"已选中，请手动复制";
        }
      };
    }
  }
  display();
  new MutationObserver(display).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
})();

// Small worked examples. Values belong to these exercises, not provider benchmarks.
(() => {
  "use strict";
  const slot = document.querySelector("[data-visual]");
  if (!slot) return;

  const ink = "#092533", light = "#f2fafe", dim = "#afd0de", grid = "#32576b";
  const mint = "#74eacb", blue = "#80c9ff", gold = "#ffca79", coral = "#ff9488";
  const box = (x,y,w,h,c,r=5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const dot = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const path = (d,c=grid,w=1,fill="none") =>
    `<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const label = (x,y,s,c=light,z=16,align="middle") =>
    `<text x="${x}" y="${y}" font-size="${z}" text-anchor="${align}" fill="${c}">${s}</text>`;
  const repeat = (n, fn) => Array.from({length:n},(_,i)=>fn(i)).join("");
  const ok = (x,y) => dot(x,y,10,mint) + path(`M${x-5} ${y}l3 3 7-7`,ink,2.6);
  // Fixed, editorial data only. Each drawing uses a 390 × 184 coordinate system.
  const cards = {
    agents: {
      title:["两位助手能省下几分钟？","How much time can two agents save?"],
      body:["这笔样单按顺序做要 40 分钟。先用 5 分钟确认需求，再并行写文案、做版式，最后留 5 分钟验收。两项互不依赖时，最快 30 分钟完成。","The tasks total 40 minutes. Agree on the brief, write copy and lay out the page in parallel, then review. If neither task depends on the other, the job takes 30 minutes."],
      links:[["harness-lab.html","试分工","Split a job"],["studio-line.html","看验收流程","Review workflow"]],
      alt:["任务甘特图。文案和版式同时开始，版式耗时 20 分钟，决定何时验收。","Copy and layout start together. The 20-minute layout task determines when review starts."],
      draw(t) {
        const names=t(["审需求","写文案","做版式","验收"],["Brief","Copy","Layout","Review"]);
        return repeat(7,i=>path(`M${90+45*i} 36V167`)+label(90+45*i,24,i*5,dim,15))
          + label(42,24,t("分钟","min"),dim,15)
          + [[0,5,blue],[5,10,mint],[5,20,gold],[25,5,blue]].map(([start,n,color],i)=>{
            const x=90+9*start, y=43+i*33;
            return label(74,y+17,names[i],light,16,"end")+box(x,y,n*9,23,color)
              +label(x+n*4.5,y+17,n,ink);
          }).join("");
      }
    },
    code: {
      title:["用一笔刚好满额的订单测编程助手","Test a coding assistant at the exact threshold"],
      body:["给出「满 200 减 20」的规则，请助手修正判断并补测试。199、200、201 元都要核对，尤其看刚好 200 元能否正确减免。","Ask the assistant to apply a ¥20 discount on orders of at least ¥200. Request the fix and tests for ¥199, ¥200 and ¥201. Check the exact threshold first."],
      links:[["#compatibility","查看工具兼容性","Check compatibility"],["harness-lab.html","实战演练","Try the lab"]],
      alt:["将大于改为大于等于。三个边界样例应付 199、180、181 元。","Changing greater than to greater than or equal gives totals of ¥199, ¥180 and ¥181."],
      draw(t) {
        return box(16,9,358,96,"#071923",10)
          + [coral,gold,mint].map((c,i)=>dot(35+16*i,26,4.5,c)).join("")
          + label(350,31,"discount.js",dim,15,"end")
          + label(32,59,"−   if (total > 200)",coral,19,"start")
          + label(32,88,"+   if (total >= 200)",mint,19,"start")
          + ["199","200","201"].map((n,i)=>{
            const x=17+121*i;
            return box(x,113,114,62,i===1?"#245453":"#15394a",8)
              +label(x+57,135,"¥"+n,dim)+ok(x+25,156)+label(x+69,163,"¥"+[199,180,181][i],light,19);
          }).join("");
      }
    },
    search: {
      title:["六条搜索结果，有几个独立来源？","How many independent sources did you find?"],
      body:["示例中，6 篇报道只引用了 3 份材料，其中 2 份能回到原始数据。让搜索工具标出原文、日期和对应段落，再判断哪些数字能写进调研报告。","Six articles cite three documents, two with accessible primary data. Request original links, dates and supporting passages before using a number in a research report."],
      links:[["market-lab.html","试做市场调研","Research a product"],["specialist-models.html","看专用模型","Specialist models"]],
      alt:["六篇文章按来源合并，只有两份原始数据可核查。","Six articles collapse to three sources. Two can be checked against primary data."],
      draw(t) {
        const colors=[blue,mint,gold];
        const file=(x,y,c)=>path(`M${x} ${y}h15l7 7v20h-22Z`,c,1.6,ink)
          +path(`M${x+5} ${y+12}h12m-12 6h8`,c,1.9);
        return repeat(6,i=>{
          const y=22+23*i, x=i%2?52:26, j=Math.floor(i/2);
          return path(`M${x+22} ${y}C126 ${y} 121 ${35+j*47} 175 ${35+j*47}`,colors[j],2)
            +file(x,y-13,colors[j]);
        })+repeat(3,i=>{
          const y=35+i*47;
          return path(`M199 ${y}H300`,colors[i],2)+file(177,y-13,colors[i])
            +(i===2?dot(312,y,12,gold)+label(312,y+6,"?",ink,18):ok(312,y));
        })+label(55,174,t("6 篇报道","6 articles"))+label(188,174,t("3 份材料","3 sources"))+label(314,174,t("2 份原始数据","2 originals"),mint);
      }
    },
    music: {
      title:["15 秒短片，给旁白留出 9 秒","Leave nine seconds for speech in a 15s cut"],
      body:["开头 3 秒用配乐引入，3 到 12 秒压低伴奏，最后 3 秒收尾。对比工具时，试试能否分别导出人声与伴奏，再用手机外放检查品牌名是否听得清。","Start with three seconds of music. Lower it under the voice from 3 to 12 seconds, then bring it back. Check for separate stems and listen for the brand name on a phone speaker."],
      links:[["voice-plan.html","选配音工具","Voice tools"],["video-plan.html","设计镜头","Plan a shot"]],
      alt:["分轨编排示意，旁白出现时伴奏音量降低。无音频。","Illustrative track layout. Music dips under speech. No audio."],
      draw(t) {
        // Illustrative levels, not recorded or playable audio.
        const levels=(x,y,n,c,h)=>repeat(n,i=>{
          const a=(.35+Math.abs(Math.sin(i*4.15)*Math.cos(i*.31))*.65)*h(i);
          return box(x+i*4.5,y-a,2.9,a*2,c,1.4);
        });
        return box(138,35,174,125,"#123d4d",0)
          +[0,3,12,15].map(n=>label(80+n*19.3,23,n+"s",dim,15)+path(`M${80+n*19.3} 35V161`)).join("")
          +label(65,71,t("旁白","Voice"),mint,16,"end")+levels(140,66,38,mint,()=>27)
          +label(65,137,t("伴奏","Music"),gold,16,"end")+levels(81,131,64,gold,i=>i>12&&i<51?10:29)
          +path("M79 96H127L144 116H306L322 96H370",gold,1.8);
      }
    },
    learn: {
      title:["一周后，还能独立答对几道？","How much can you recall a week later?"],
      body:["用同一知识点出 4 组难度接近的新题，每组 10 道。当天、次日、第 3 天、第 7 天闭卷重测，记录错因。用自己的成绩替换示例分数，再比较不同工具。","Ask for four comparable sets of ten new questions. Test without hints on days 0, 1, 3 and 7, recording why each mistake happened. Replace these example scores with yours."],
      links:[["thinking-framework.html","练习提问","Questioning framework"],["imagination.html","七天练习","Seven-day practice"]],
      alt:["闭卷自测示例。四次各答对 6、7、8、9 道。","Illustrative unaided test results of 6, 7, 8 and 9 out of 10."],
      draw(t) {
        const pts=[[43,118],[88,90],[178,62],[358,34]];
        return [34,62,90,118,145].map(y=>path(`M29 ${y}H375`)).join("")
          +path("M43 118L88 90 178 62 358 34V145H43Z","none",0,"#12434f")
          +path("M43 118L88 90 178 62 358 34",mint,3)
          +pts.map(([x,y],i)=>dot(x,y,8,mint)+dot(x,y,4,ink)+label(x,y-14,(6+i)+"/10",light,15)
            +label(x,172,t(["当天","次日","第3天","第7天"],["D0","D1","D3","D7"])[i],dim,15)).join("");
      }
    },
    skill: {
      title:["把报价整理做成可重复的技能","Turn quoting into a repeatable skill"],
      body:["输入货号、件数和单价，输出小计和缺项。先试两行数据，第一行应算出 297 元，第二行缺价要单独列出。给新版本重复同样的验收。","Supply SKU, quantity and unit price. Check that one row totals ¥297 while a missing price is flagged for review. Reuse both rows to check each revision."],
      links:[["skill/index.html","浏览技能库","Skill library"],["studio-lab.html","试拆商品订单","Try an order brief"]],
      alt:["两条报价行。完整行通过，缺单价行转人工核价。","The complete row passes. A missing unit price triggers a review."],
      draw(t) {
        return box(10,18,235,149,"#15394a",10)+path("M16 59H239M16 108H239M93 28V157M159 28V157")
          +["SKU",t("数量","Qty"),t("单价","Price")].map((s,i)=>label([51,126,201][i],46,s,dim)).join("")
          +[["A01",3,"¥99"],["A02",1,"—"]].map((row,i)=>{
            const y=84+i*48,c=i?gold:mint;
            return row.map((s,j)=>label([51,126,201][j],y+6,s,j===2?c:light,18)).join("")
              +path(`M246 ${y}h29m-7-7 7 7-7 7`,c,2)
              +box(284,y-18,97,36,c,8)+label(332,y+6,i?t("待核价","Review"):"¥297",ink,18);
          }).join("");
      }
    },
    edge: {
      title:["8 GB 手机能留多少内存给模型？","How much memory is left on an 8 GB phone?"],
      body:["假设系统和后台占 3 GB，载入模型再用 3 GB，还剩 2 GB 给上下文、工作区和其他应用。先离线问一句，再试长文，记录是否卡顿或重载。","Suppose the system uses 3 GB and loaded weights take another 3 GB. That leaves 2 GB for context, workspace and other apps. Try a short offline query, then a long document. Check for stalls or reloads."],
      links:[["#android","Android 选型","Android options"],["#ios","iOS 选型","iOS options"]],
      alt:["手机内存示例。八格中系统和模型各占三格，仅剩两格。","In this 8 GB example, the system and weights each use 3 GB, leaving 2 GB."],
      draw(t) {
        return box(31,9,96,166,blue,16)+box(34,12,90,160,ink,13)+box(61,19,36,6,grid,3)
          +box(48,54,62,62,"#17414e",13)
          +repeat(4,i=>{
            const d=62+i*11;
            return path(`M${d} 48v8m0 58v8M42 ${d+6}h8m58 0h8`,mint,2);
          })
          +label(79,94,"AI",mint,27)+label(79,148,"8 GB",light,18)
          +repeat(8,i=>box(158+i*27,25,23,31,i<3?blue:i<6?mint:gold,4))
          +[t("系统及后台","System"),t("已载入权重","Weights"),t("剩余内存","Remaining")].map((s,i)=>{
            const y=84+i*32;
            return dot(166,y-6,6,[blue,mint,gold][i])+label(181,y,s,light,16,"start")
              +label(369,y,[3,3,2][i]+" GB",[blue,mint,gold][i],17,"end");
          }).join("");
      }
    },
    finder: {
      title:["三款模型，先划一条预算线","Set a budget before picking a model"],
      body:["假设同一批 10 个任务总预算 5 元。C 全答对却超支，A 最便宜，B 在预算内答对 9 项。先用下方选型器缩小范围，再用自己的样题比较。","For ten tasks with a ¥5 total cap, C is perfect but over budget. A costs least. B gets nine right within budget. Shortlist models below, then repeat with your own examples."],
      links:[["#mf-steps","开始选型","Start selecting"],["specialist-models.html","看专用模型","Specialist models"]],
      alt:["假设数据。A 花 3 元答对 8 项，B 花 5 元答对 9 项，C 花 6 元答对 10 项。","Example only. A costs ¥3 and gets 8 right, B costs ¥5 and gets 9, C costs ¥6 and gets 10."],
      draw(t) {
        return box(24,48,247,107,"#163e4b",0)
          +label(23,25,t("答对数 / 10","Correct / 10"),dim,16,"start")
          +label(258,25,t("预算 ¥5","Cap ¥5"),mint,16,"end")
          +path("M270 34V155",mint,2)
          +[8,9,10].map((score,i)=>{
            const y=133-i*37, x=[150,270,330][i], c=[blue,mint,coral][i];
            return path(`M55 ${y}H363`)+label(38,y+5,score,dim)
              +dot(x,y,10,c)+label(x-20,y-8,"ABC"[i],c,17,"end")+label(x,176,"¥"+[3,5,6][i]);
          }).join("");
      }
    },
    tokens: {
      title:["删掉重复日志，给错误现场留位置","Drop duplicate logs and keep the evidence"],
      body:["示例输入从 12,000 缩到 4,000 token，减少约 67%。保留任务约束、首个错误和复现步骤，把重复日志归并成出现次数。用同一条测试验证结果。","This example trims input from 12,000 to 4,000 tokens, about 67%. Preserve the requirements, first error and reproduction steps. Count repeated lines once and rerun the same test."],
      links:[["#headroom-baseline","量一次基线","Measure a baseline"],["#headroom-redlines","哪些内容要保留","What to preserve"]],
      alt:["原始输入有十二块，八块重复内容被合并，保留四块有效输入。","Eight duplicate blocks are removed, leaving four of twelve input blocks."],
      draw(t) {
        return label(22,29,t("原始输入","Raw input"),light,17,"start")
          +label(368,29,"12,000",light,19,"end")
          +repeat(12,i=>box(22+i*29,40,25,27,i<4?blue:gold,4))
          +path("M151 77v6h201v-6",gold,1.8)
          +label(252,105,t("重复 8,000","8,000 repeated"),gold)
          +label(22,117,t("去重后","Filtered"),light,17,"start")
          +repeat(4,i=>box(22+i*29,129,25,27,mint,4))
          +label(149,150,"4,000",mint,20,"start")+label(365,152,"−67%",mint,28,"end");
      }
    },
    api: {
      title:["发往云端的内容，能再少一点吗？","Which fields really need to reach the cloud?"],
      body:["做商品标题只需品类和材质。示例在本机先移除联系人、电话和地址，只提交「陶瓷、茶杯」。接入前核对服务商的数据留存规则，并确认有权发送。","For a listing title, keep contact details, phone and address on the device. Send only the approved category and material, such as ceramic and cup. Check the provider’s retention policy and permission to share."],
      links:[["security-models.html","数据保护与安全模型","Data protection"],["local-model-plan.html","本机替代方案","Local options"]],
      alt:["本地五项订单信息经过筛选后，仅材质和品类两项进入云端。","Only material and category leave the device. Three personal fields stay local."],
      draw(t) {
        return box(12,11,134,162,"#14384b",10)
          +[t("材质","Material"),t("品类","Category"),t("联系人","Contact"),t("电话","Phone"),t("地址","Address")].map((s,i)=>{
            const y=32+30*i, c=i<2?mint:gold;
            return dot(31,y,5,c)+label(44,y+6,s,light,16,"start")
              +(i<2?path(`M147 ${y}C196 ${y} 189 84 243 84`,c,2)
                :path(`M147 ${y}H174m-5 -5 10 10m0-10-10 10`,c,2));
          }).join("")
          +path("M258 114C220 114 219 64 249 58C263 13 322 16 334 57C379 52 396 114 347 114Z",blue,2,"#173d51")
          +label(303,70,t("陶瓷","Ceramic"),mint,17)+label(303,94,t("茶杯","Cup"),mint,17)
          +label(303,151,t("仅发送 2 项","Send 2 fields"),light);
      }
    },
    global: {
      title:["卖出 50 美元，手上还剩多少？","What remains from a $50 sale?"],
      body:["假设货品 15 美元、物流 12 美元、支付与平台费用 5 美元，还剩 18 美元。报价前还要扣掉广告、退货、税费和人工。请用实际账单替换示例数字。","Subtract $15 for goods, $12 for shipping and $5 for platform and payment fees. The $18 balance still has to cover ads, returns, taxes and labor. Replace the example figures with your invoices."],
      links:[["#cost","查看成本表","Cost sheet"],["#pitfalls","交付前检查","Delivery checklist"]],
      alt:["瀑布图，从 50 美元售价逐项扣减至 18 美元，尚未扣除广告等其他成本。","Waterfall from a $50 price to an $18 balance before ads and other expenses."],
      draw(t) {
        const names=t(["收入","货品","物流","费用","余额"],["Sale","Goods","Ship","Fees","Left"]);
        return path("M14 143H376")
          +[[0,50],[35,50],[23,35],[18,23],[0,18]].map(([bottom,top],i)=>{
            const x=22+74*i,y=143-top*2.15,c=i===0?blue:i===4?mint:gold;
            return box(x,y,50,(top-bottom)*2.15,c,3)
              +label(x+25,y-9,(i>0&&i<4?"−":"")+"$"+(top-bottom),c,17)
              +label(x+25,169,names[i],light,16)
              +(i===4?"":path(`M${x+50} ${i===0?y:143-bottom*2.15}h24`,dim));
          }).join("");
      }
    },
    resources: {
      title:["从五次访谈里找到首位付费客户","Find one paid pilot in five interviews"],
      body:["先在社区观察反复出现的难题，约 5 位潜在客户交流。示例中有 3 人遇到同一问题，1 人愿意付费。优先为这位客户做最小样品，约定验收条件。","Pick a recurring community problem. Talk to five potential clients. In this example three share the problem and one will pay. Make a small sample and agree on acceptance criteria."],
      links:[["#community","查看社区","Explore communities"],["market-lab.html","验证需求","Validate demand"]],
      alt:["五次访谈中有三人遇到相同问题，其中一人愿意付费试用。","Three people share the same problem and one agrees to pay."],
      draw(t) {
        return repeat(5,i=>{
          const x=42+i*77,c=i<3?mint:dim;
          return (i<3?path(`M${x} 62V79Q${x} 95 ${x+16} 95H231`,mint,2):"")
            +dot(x,34,25,"#173d51")+dot(x,27,8,c)
            +path(`M${x-13} 48q13-22 26 0Z`,c,2,c);
        })+label(118,125,t("3 人有相同需求","3 share a need"),mint)
          +path("M230 95h34m-8-8 8 8-8 8",mint,2)
          +box(276,75,68,47,gold,6)+box(276,86,68,7,ink,0)+box(286,101,17,8,ink,2)
          +label(310,151,t("1 个试单","1 paid pilot"),gold);
      }
    }
  };

  const card = cards[slot.dataset.visual];
  if (!card) return;
  function display(lang) {
    const i = lang === "en" ? 1 : 0;
    const t = (zh,en) => i ? en : zh;
    slot.lang = t("zh-CN","en");
    slot.setAttribute("aria-label",card.title[i]);
    slot.innerHTML = `<div class="guide-graphic">
      <svg viewBox="0 0 390 184" role="img" aria-label="${card.alt[i]}">${card.draw(t)}</svg>
      </div><div class="guide-copy">
      <span class="guide-meta">${t("实战图解 · 示例数据","Worked example · illustrative data")}</span>
      <h2>${card.title[i]}</h2><p>${card.body[i]}</p>
      <div class="guide-actions">${card.links.map(([href,zh,en])=>`<a href="${href}">${t(zh,en)} →</a>`).join("")}</div></div>`;
  }
  let lang = document.documentElement.lang;
  try { lang = localStorage.getItem("ainav-lang") || lang; } catch {}
  display(lang);
  document.addEventListener("ainav-lang-change", event => display(event.detail?.lang));
  new MutationObserver(() => display(document.documentElement.lang)).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
})();
