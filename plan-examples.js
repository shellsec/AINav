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
