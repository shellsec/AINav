(() => {
  "use strict";

  const radio = "studio-examples/radio-run/";
  const pic = radio + "social/plates/";
  // Artwork illustrates inputs and deliverables. Only benchmark keys carry machine timings.
  const tasks = [
    {
      id: "reason", label: "逻辑推理", short: "Qwen4", title: "两条片共用一张卡，先渲哪条？",
      model: "qwen4", gpu: "v16", ram: 128, work: "X99 · V100 16GB + 128GB 主存",
      rate: "v16/qwen4", batch: "tokens",
      plan: "千问 4 原版支持 off、low、high、xhigh 四档思考强度，先核对本地后端支持。对照 Huihui 时固定模型精度和题目，单独记录答对率。",
      sample: "只有一张显卡和一位审片员。A 渲染 8 分钟再审 6 分钟，B 渲染 5 分钟再审 10 分钟。同一资源串行，不同资源可以并行，各步骤不可中断。22 分钟内怎样交付？列出起止时间。",
      check: "B 先渲 0–5 分钟、审 5–15 分钟。A 渲 5–13 分钟、审 15–21 分钟。共 21 分钟，反过来要 24 分钟。下面的测速只代表短对话解码。",
      extra: ["?variant=q4hui#abliterated","同底座消融版"]
    },
    {
      id: "writing", label: "文案与工单", short: "MiniCPM5", title: "把客户的一句话变成制作单",
      name: "MiniCPM5-2B · 原版", work: "现有 E5 · CPU 起步",
      url: "https://huggingface.co/openbmb/MiniCPM5-2B-GGUF/blob/main/MiniCPM5-2B-Q4_K_M.gguf",
      image: pic + "cover.jpg", caption: "工坊素材 · DUNE / 01",
      plan: "Q4_K_M 文件约 1.56 GB。用支持 MiniCPM5 的 llama.cpp 本地整理订单，原版漏掉情绪激烈的诉求时，再用 Heretic 对照。双路 E5 耗时待测。",
      sample: "客户说「周五前想上架这台收音机。预算 399，三张图一篇文案，别给我瞎编参数。」请输出报价草案，分开写已知需求、缺失信息、验收条件。",
      check: "保留金额、数量和相对期限。具体日期、修改次数、投放授权均需确认。只生成草稿。",
      extra: ["?variant=cpm2heretic#abliterated","Heretic 对照"]
    },
    {
      id: "code", label: "代码与自动化", short: "Qwen4", title: "交付前自动检查文件清单",
      model: "qwen4xl", gpu: "5060ti", ram: 32, mode: "code", work: "5060 Ti 16GB + 32GB 主存",
      image: "studio-examples/qa/cover.png", caption: "站内案例 · 软件验收", rate: "5060ti/qwen4xl", batch: "tokens",
      plan: "让模型写纯函数和测试，交给本机测试器验证。先在只读样例上跑，交付文件保持原样。解码速度和测试通过率分开记录。",
      sample: "写一个只接收文件名数组的 JavaScript 函数。检查 01.jpg、02.jpg、03.jpg、copy.txt 是否齐全，返回缺项及重复文件。附完整、缺项、重复三组测试。不要访问文件系统。",
      check: "把第二张图换成第一张图的副本，结果要同时报告少了 02.jpg、多了 01.jpg。三组测试须实际执行。",
      extra: ["studio-examples/qa/report.html","看验收报告"]
    },
    {
      id: "vision", label: "看图与核验", short: "Qwen4 VL", title: "拿着商品图检查卖点依据",
      model: "qwen4vl", gpu: "5060ti", ram: 64, work: "5060 Ti 16GB + 64GB 主存",
      image: pic + "cover.jpg", caption: "输入图 · 点击查看原图", asset: true,
      plan: "图像输入、文字输出。IQ4_XS 两片配套加载 mmproj 视觉投影。先测单张图的读入与答题时间，文本解码数字无法代表看图耗时。",
      sample: "给这台桌面收音机列一张核验表。逐条判断橘色外壳、象牙白面板、实木材质和 24 小时续航是否有画面证据，指出还缺哪些资料。",
      check: "只允许按画面描述颜色和外观。材质和续航需品牌提供资料。可用站内 Muse 社区版做同图对照。",
      extra: ["?variant=musehui#abliterated","Muse 看图对照"]
    },
    {
      id: "image", label: "文生图", short: "FLUX.2", title: "先生成一张能放商品的背景",
      model: "klein", gpu: "5060ti", ram: 32, work: "5060 Ti 16GB + 32GB 主存",
      image: "art/image.jpg", caption: "生图场景示意", rate: "5060ti/klein", batch: "image",
      plan: "ComfyUI 选 FLUX.2 klein 4B，先做一组无产品的方图背景。保留商品原图另行合成，价格和卖点最后排版。多参考图编辑要单独测速。",
      sample: "正方形家居摄影背景，清晨窗光从左侧照进来，浅色橡木桌面，浅青灰墙面。画面中间留空用于放置一台橘色收音机。不要物品、人物、文字或商标。",
      check: "先出四张，比较光向、落影和标题留白。原片数与最终选用数分开记。",
      extra: ["local-hardware.html?gpu=3090&ram=64&model=klein3","另看 FLUX 3 Klein"]
    },
    {
      id: "edit", label: "参考图编辑", short: "Qwen Image", title: "只换背景，收音机别变样",
      model: "qedit2511", gpu: "5060ti", ram: 64, work: "5060 Ti 16GB · 建议 64GB 主存",
      image: pic + "cover.jpg", caption: "编辑前 · 点击查看原图", asset: true, rate: "5060ti/qedit2511", batch: "image",
      plan: "Qwen-Image-Edit-2511 配 Lightning 4 步。16GB 显卡先单张跑，实测峰值接近满显存。社区有 Abliterated 版文字编码器，改的是语言部分，下面的测速用常规流程。",
      sample: "只把背景换成窗边浅木桌，光线从左侧射入。保持收音机的外形、面板、网孔、旋钮数量、刻度和商标不变，不加文字。",
      check: "把原图和结果叠放核对边缘、旋钮和标识。商品被改形时，改用原图抠图合成。",
      extra: ["https://huggingface.co/ethanfel/Qwen2.5-VL-7B-Huihui-Abliterated-ComfyUI-ConvRot-INT8","社区文字编码器"]
    },
    {
      id: "video", label: "文生视频", short: "FastH3 V2", title: "从一句话到 5 秒竖屏空镜",
      model: "fasth3", gpu: "5060ti", ram: 64, work: "5060 Ti 16GB + 64GB 主存",
      image: "art/frame.jpg", caption: "短片场景示意", rate: "5060ti/fasth3", batch: "clip",
      plan: "FastH3 V2 做文生或首尾帧，参考图工作流另选 OmniRef。需要锁定商品可切到图生视频。社区的 Heretic 版本针对 H3 文字编码器，不能据此推断画质或速度。",
      sample: "5 秒竖屏，清晨工作台的静物空镜。镜头缓慢向前移动，窗帘轻轻摆动，光斑从桌面左侧移向中间。保持单个连续镜头，无文字、无人声。",
      check: "逐秒查闪烁、穿帮、非预期切镜。首尾帧模式和多图参考不套用这条文生计时。商用前核对 H3 的许可与适用地区。",
      extra: ["https://huggingface.co/sakamakismile/Qwen3-VL-32B-Heretic-MiniMax-H3-NVFP4","社区 H3 文字编码器"]
    },
    {
      id: "i2v", label: "图生视频", short: "LTX-2.5", title: "让商品图动起来，生成同步环境声",
      model: "ltx25", gpu: "5060ti", ram: 128, work: "5060 Ti 16GB + 128GB 主存",
      image: radio + "model/hero.jpg", caption: "首帧素材 · Blender 渲染", asset: true, rate: "5060ti/ltx25", batch: "clip",
      plan: "LTX-2.5 用单张图约束商品，ComfyUI 两段生成并放大。先试 5 秒横片。8 秒竖片的同机实测为 128–152 秒。只有 8GB 显存时可评估 Wan2.2 5B 的卸载流程，声音另配。",
      sample: "用附图作为首帧。5 秒内镜头向左平移一小段，收音机静止，外壳、网格、刻度和旋钮一直保持一致。只有轻微室内环境声，无人声和音乐。",
      check: "对照第一、中间、最后一帧的结构，检查声音和动作是否匹配。音频、视频、商用许可分别验收。",
      extra: ["local-hardware.html?gpu=4060&ram=32&model=wan22","8GB 方案"]
    },
    {
      id: "mesh", label: "图片转 3D", short: "TRELLIS.2", title: "把正面图变成可检查的模型草稿",
      name: "TRELLIS.2-4B", work: "Linux · 至少 24GB NVIDIA 显存",
      url: "https://huggingface.co/microsoft/TRELLIS.2-4B",
      image: radio + "model/wire.jpg", caption: "人工建模验收参照 · Blender 线框",
      plan: "微软项目要求 Linux 和至少 24GB NVIDIA 显存，验证设备为 A100 与 H100。可以评估 3090 24GB，先查环境兼容性。现有双路 E5 更适合在 Blender 修网格、定尺寸。",
      sample: "准备一张背景干净、主体完整的正面图。先用 512³ 档生成草模，导出 GLB，在 Blender 中检查背面和旋钮网格，对照补拍视图校形。",
      check: "检查孔洞、法线、纹理接缝和底部穿插。单图无法确认背面构造或绝对尺寸。官方 H100 耗时不换算成 3090 的承诺。",
      extra: ["radio-run.html#visual","对照收音机工程"]
    },
    {
      id: "tts", label: "中文配音", short: "CosyVoice3", title: "把审过的广告稿变成一段旁白",
      name: "Fun-CosyVoice3 · 0.5B", work: "5060 Ti 16GB · 先测短句",
      url: "https://huggingface.co/FunAudioLLM/Fun-CosyVoice3-0.5B-2512",
      image: "art/voice.jpg", caption: "配音场景示意", rate: "5060ti/voice3", batch: "audio",
      plan: "使用获授权的音色，先按句合成一条 WAV，再按镜头剪辑。试听品牌名、数字、停顿和情绪。不同音色与长段落要分别计时。",
      sample: "一抹暖橘，一圈象牙白。把这台小小的桌面收音机，放在你最喜欢的窗边。",
      check: "在剪辑软件里量成品秒数，逐字听复读和吞音。口播没有添加未经证实的音质或续航承诺，再交付。",
      extra: ["local-studio.html?plan=pool","估算工作室产能"]
    },
    {
      id: "asr", label: "语音转字幕", short: "Whisper", title: "给采访录音做时间轴",
      model: "small", gpu: "cpu", ram: 128, work: "现有 E5 · CPU 可试",
      image: "art/voice.jpg", caption: "录音场景示意", rate: "cpu/small",
      plan: "用多语言版 whisper.cpp small 将录音转成带时间码的 SRT。下方仅有一段短英文的测试，建议拿 60 秒自己的中文素材计时，先测准再估长片。",
      sample: "录制一句「十二月三十日，三张主图，一篇文案，合计三百九十九元」。转为 16 kHz 单声道 PCM WAV，用 whisper-cli 指定中文并用 -osrt 导出字幕。",
      check: "日期、数量、价格逐个对照，确认字幕不重叠、首尾同步。报表按每分钟音频的转写时间记账。",
      extra: ["local-studio.html?plan=subtitles","会议字幕预算"]
    },
    {
      id: "search", label: "知识库检索", short: "Qwen3 Embed", title: "从旧订单里找回授权条件",
      model: "emb0.6B", gpu: "cpu", ram: 128, work: "CPU · 小批量本地索引",
      image: "studio-examples/knowledge/cover.png", caption: "站内案例 · 知识库验收",
      plan: "先用 Qwen3-Embedding 把本地段落和问题转为向量，取最相关的三条原文。需要自然语言答案时再接本地对话模型，保留引用。低拒答权重不能替代检索。",
      sample: "准备十段已脱敏的模拟合同，分别保留文件名和页码。其中一段写「同意自然发布，不含付费推广」。用“这单允许投流吗”检索，记录前三条命中结果。",
      check: "用十个已知答案的问题统计前三条命中数。上例要定位到对应条款，不能把自然发布解读成允许投流。缺少条款时交人工复核。",
      extra: ["studio-examples/knowledge/index.html","试用站内案例"]
    }
  ];

  // The benchmark unit is a generated token, one still, one five-second clip or one output second.
  const batches = {
    tokens: [[100, 500, 1000], n => n + " token"],
    image: [[1, 4, 12], n => n + " 张"],
    clip: [[1, 3, 12], n => n + " 段 / " + n * 5 + " 秒素材"],
    audio: [[15, 60, 300], n => n + " 秒配音"]
  };
  function timeFor(task, record, count) {
    if (!batches[task.batch]?.[0].includes(count)) return null;
    const seconds = task.batch === "tokens" ? count / record?.tps : count * record?.seconds;
    if (!Number.isFinite(seconds) || seconds <= 0) return null;
    if (seconds < 60) return Number(seconds.toFixed(2)) + " 秒";
    const whole = Math.round(seconds);
    return Math.floor(whole / 60) + " 分" + (whole % 60 ? " " + whole % 60 + " 秒" : "");
  }
  function schedule(first) {
    const order = first === "A" ? ["A", "B"] : ["B", "A"];
    const jobs = { A: [8, 6], B: [5, 10] };
    let gpu = 0, review = 0;
    const bars = order.map(id => {
      const [render, check] = jobs[id];
      const start = gpu;
      gpu += render;
      const ready = Math.max(gpu, review);
      review = ready + check;
      return { id, render: [start, gpu], review: [ready, review] };
    });
    return { bars, minutes: review };
  }
  if (typeof module !== "undefined") {
    module.exports = { tasks, timeFor, schedule };
    return;
  }
  if (typeof hardwareCatalog === "undefined" || typeof localCapacity === "undefined") return;
  const root = document.getElementById("use-cases");
  const list = root.querySelector(".use-choices");
  const panel = root.querySelector(".use-card");
  const { benchmark } = localCapacity;
  const link = (url, title) => url.startsWith("https://")
    ? `<a href="${url}" target="_blank" rel="noopener">${title} ↗</a>`
    : `<a href="${url}">${title} →</a>`;

  function drawSchedule(first) {
    const chart = panel.querySelector(".use-schedule");
    const { bars, minutes } = schedule(first);
    const row = (name, key) => `<div class="slot-row"><span>${name}</span><div class="slot-track">${bars.map(item => {
      const [start, end] = item[key];
      return `<b class="slot-${item.id}" style="grid-column:${start + 1}/${end + 1}" aria-label="${item.id} 第 ${start} 至 ${end} 分钟" title="${start}–${end} 分钟">${item.id}</b>`;
    }).join("")}</div></div>`;
    chart.querySelector(".slot-drawing").innerHTML = `
      ${row("渲染", "render")}${row("审片", "review")}
      <div class="slot-axis"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>
      <strong>${minutes} 分钟 · ${minutes > 22 ? "超时" : "提前"} ${Math.abs(minutes - 22)} 分钟</strong>`;
    for (const b of chart.querySelectorAll("[data-first]")) {
      b.setAttribute("aria-pressed", String(b.dataset.first === first));
      b.onclick = () => drawSchedule(b.dataset.first);
    }
  }

  function select(task) {
    for (const b of list.children) b.setAttribute("aria-pressed", String(b.dataset.use === task.id));
    const model = hardwareCatalog.models.find(m => m.id === task.model);
    const record = benchmark[task.rate];
    const batch = batches[task.batch];
    const params = new URLSearchParams({ gpu: task.gpu, ram: task.ram, model: task.model });
    if (task.mode) params.set("task", task.mode);
    const preview = task.id === "reason" ? `
      <div class="use-schedule">
        <div class="slot-title"><strong>排程模拟 · 限时 22 分钟</strong>
          <div class="slot-buttons"><button data-first="A" type="button">A 先</button><button data-first="B" type="button">B 先</button></div>
        </div>
        <div class="slot-drawing" aria-live="polite"></div>
      </div>` : `<img src="${task.image}" alt="${task.caption}"><span>${task.caption}</span>`;
    panel.innerHTML = `
      <div class="use-visual">${task.asset ? `<a href="${task.image}" target="_blank" rel="noopener">${preview}</a>` : preview}</div>
      <div class="use-body">
        <div class="lm-line"><strong class="lm-chip">${task.name || model.name}</strong><span>${task.work}</span></div>
        <h3>${task.title}</h3>
        <p>${task.plan}</p>
        ${record && batch ? `<div class="use-calc">
          <div class="lm-switch" role="group" aria-label="估算生成量">${batch[0].map(n => `<button type="button" data-amount="${n}">${batch[1](n)}</button>`).join("")}</div>
          <output aria-live="polite"></output>
        </div>` : ""}
        ${record ? `<p class="use-note">${record.text} ${link(record.url,"第三方记录")}</p>` : ""}
        <div class="lm-actions">
          ${model ? link("local-hardware.html?" + params,"硬件与预算") : ""}
          ${link(task.url || model.url,"模型说明")}
          ${link(...task.extra)}
          ${["video","i2v"].includes(task.id) ? '<a href="#h3-25s">4070 Ti SUPER · 25 秒选片预算 ↓</a><a href="#h3-tela">5090 · 换造型保原衣 ↓</a>' : ""}
          ${["reason","image","edit","video","i2v"].includes(task.id) ? `<a href="?compare=${task.id}#community-matrix" data-compare="${task.id}">对照${task.label}社区版 ↓</a>` : ""}
        </div>
      </div>
      <details class="use-sample">
        <summary>试一遍 · 任务与验收标准</summary>
        <p><strong>试跑</strong>　<span class="sample-text">${task.sample}</span></p>
        <p><strong>验收</strong>　${task.check}</p>
        <div class="lm-switch"><button type="button" class="sample-copy">复制试跑内容</button></div>
      </details>`;
    if (task.id === "reason") drawSchedule("B");
    const copy = panel.querySelector(".sample-copy");
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(task.sample);
        copy.textContent = "已复制试跑内容";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(panel.querySelector(".sample-text"));
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);
        copy.textContent = "已选中，请手动复制";
      }
    };
    const buttons = panel.querySelectorAll("[data-amount]");
    function update(target) {
      for (const button of buttons) button.setAttribute("aria-pressed", String(button === target));
      const estimate = timeFor(task, record, Number(target.dataset.amount));
      const kind = task.batch === "tokens" ? "仅解码" : "串行估算";
      panel.querySelector("output").textContent = estimate ? kind + "约 " + estimate : "需实测";
    }
    for (const b of buttons) b.onclick = () => update(b);
    if (buttons.length) update(buttons[0]);
  }

  for (const task of tasks) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.use = task.id;
    button.setAttribute("aria-controls", "use-card");
    button.innerHTML = `<strong>${task.label}</strong><small>${task.short}</small>`;
    button.onclick = () => {
      select(task);
      const url = new URL(location.href);
      url.searchParams.set("use", task.id);
      url.hash = "use-cases";
      history.replaceState(history.state, "", url);
    };
    list.append(button);
  }
  const query = new URLSearchParams(location.search);
  const key = query.get("use") || query.get("compare");
  select(tasks.find(t => t.id === key) || tasks.find(t => t.id === "i2v"));
  root.hidden = false;
})();
