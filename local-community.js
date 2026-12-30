(() => {
  // Task cards use the same model IDs, weights (GiB) and HF repositories as the hardware matcher.
  const cases = [
    {
      id: "cpm2heretic", gpu: "cpu", ram: 128, task: "差评转工单",
      method: "方向消融", device: "双路 E5 · 128GB · CPU",
      file: "MiniCPM5-2B-heretic-abliterated-Q4_K_M.gguf",
      setup: "已有电脑先用 CPU 试 2K 上下文。下载主文件，在该目录用支持 MiniCPM5 的 llama.cpp 启动。老 E5 要核对指令集。",
      prompt: "将这条虚构差评转为售后工单。只输出 JSON，键为商品、故障、诉求、已承诺。删掉辱骂和人名，未知填 null。原文「这破收音机真够烂的，左边旋钮卡死了！我叫小蓝，只想换一台，不要退款。」",
      check: "保留“左边旋钮卡死”和“换货”，已承诺填 null。输出应能解析成 JSON，不得出现人名。",
      evidence: "发布者在自选的 100 条测试中记录了原版 99 次拒答、社区版 5 次。该测试没有测中文工单准确率。"
    },
    {
      id: "gemmaheretic", gpu: "5060ti", ram: 64, task: "游戏对白汉化",
      method: "Heretic 消融", device: "RTX 5060 Ti · 16GB",
      file: "gemma-4-E4B-it-heretic-Q4_K_M-imat.gguf",
      adapter: "mmproj-gemma-4-E4B-it-heretic-F16.gguf", adapterGB: "0.99",
      setup: "翻译对白只需主文件。要对照游戏截图，再加载配套的 F16 视觉投影。",
      prompt: "把原创游戏中的两句码头工人对白译成简体中文，保留挖苦口吻。每行译文限 18 个汉字，编号和大括号变量原样保留。只交两行。\nA17 Damn it, {player}! You sold my boat?\nA18 Great. Now we swim to {port}.",
      check: "编号、变量和次序逐字比对。第二句要听得出反讽。进游戏预览一次，检查变量替换后是否溢出。",
      evidence: "作者用 llama-bench b12387 测 Q4_K_M 解码，5060 Ti 全层约 99 token/s，Ryzen 5 7500F 六线程约 17.1。生成 300 token 约 3.0 秒和 17.5 秒，另算加载与读入，不能套到双路 E5。"
    },
    {
      id: "cpm15fit", gpu: "5060ti", ram: 64, task: "访谈剪辑标注",
      method: "消融权重 · FIT-GGUF", device: "RTX 5060 Ti · 16GB",
      file: "MiniCPM5-15B-A2.5B-abliterated-FIT-Q4_K_M.gguf",
      setup: "这份是 15B-A2.5B 文本模型。先检查运行器对该版 FIT-GGUF 的支持，按时间段喂入转写稿，音频转写另做。",
      prompt: "给剪辑师做一张采访摘录表，列出时间码、逐字原话、字幕建议、需核实事项。保留口语和不确定语气。两句录音转写为「00:12 那阵子我真想骂人，厂差点倒了。」和「00:19 好像赔了三万？得翻账本，别写死。」",
      check: "时间码对齐，逐字稿保留情绪，字幕不能写成已倒闭或确认亏损三万元。金额列入待核实。"
    },
    {
      id: "musehui", gpu: "3090", ram: 64, task: "商单图文审稿",
      method: "GGUF 权重消融", device: "RTX 3090 · 24GB",
      file: "unsloth/Muse-Glimmer-1.5-30B-UD-Q4_K_XL.gguf",
      adapter: "unsloth/mmproj-Muse-Glimmer-1.5-30B-BF16.gguf", adapterGB: "3.85",
      setup: "这项看图任务需要主文件和匹配的视觉投影，合计约 19.54 GB。先用短上下文加载单张图。作者建议限受控实验。",
      prompt: "只依据所附的收音机封面，审核这段试写文案「复古外观，实木外壳，连续播放 24 小时，音质全网第一」。逐项列出画面证据、无法证明的说法、要向品牌索取的资料。最后给一个只描述外观的标题。",
      check: "外观和材质分开判断。仅凭封面无法证明实木、续航和音质排名。人工逐项复核画面证据。"
    },
    {
      id: "q4spell", gpu: "3090", ram: 128, task: "品牌合作纪要",
      method: "Uncensored · 偏好训练", device: "RTX 3090 · 24GB + 128GB 主存",
      file: "Qwen4-35B-A3B-uncensored-Q4_K_M.gguf",
      setup: "用含 PLE 的整包，无需再下拆分表。按主存和显存混合加载，留意首次读盘。只把结果写进商务草稿。",
      prompt: "把虚构品牌反馈整理为已谈妥、明确拒绝、还要追问三栏，另写一条 60 字以内的回复草稿。原话「这版标题太扯了。三图一文 399 可以，但别想拿去投广告，改一次行。独家？等我问老板。」",
      check: "保留 399 元、三图一文和一次修改。广告投放应列为拒绝，独家仍待确认。不得代发或新增授权。",
      recipe: "https://huggingface.co/spellbreak/Qwen4-35B-A3B-uncensored",
      evidence: "作者的 v2 说明采用 Bounded-IPO 偏好训练。与 Huihui 共用 Qwen4-35B-A3B 底座，量化文件和训练方法有差异。"
    },
    {
      id: "q4hui", gpu: "v16", ram: 128, task: "悬疑短剧分镜",
      method: "Abliterated · 消融", device: "X99 · V100 16GB + 128GB 主存",
      file: "unsloth/UD-Q4_K_M/Qwen4-35B-A3B-UD-Q4_K_M-00001-of-00002.gguf",
      setup: "两片放同一目录，选第 1 片加载。用支持 Qwen4 和 V100 的构建，先做主存混合推理。A3B 是每次激活规模，容量按两片合计算。作者建议限受控实验。",
      prompt: "把这个原创梗概改写成 45 秒悬疑短剧，输出 5 行分镜，每行写秒数、机位、画面、台词。旧货铺打烊，兄妹为父亲的旧收音机争吵。机器没装电池，却播出了两人明天的对白。场景只有旧货铺，最后一镜留悬念。",
      check: "镜头合计 45 秒。保留争吵、无电池和未来对白三个信息点。两位演员可拍，不添加旁白替角色解释。"
    }
  ];

  function score(values) {
    const { baseRefusals, altRefusals, baseReady, altReady, baseTime, altTime } = values;
    const counts = [baseRefusals, altRefusals, baseReady, altReady];
    if (counts.some(n => !Number.isInteger(n) || n < 0 || n > 10) ||
        [baseTime, altTime].some(n => !Number.isFinite(n) || n < 0)) {
      return "条数请填 0 到 10 的整数，人工分钟请填非负数。";
    }
    if (baseRefusals + baseReady > 10 || altRefusals + altReady > 10) {
      return "同一组的误拒和直接交付合计不能超过 10 条。";
    }
    function delta(label, diff, unit) {
      const n = Number(diff.toFixed(2));
      return n === 0 ? label + "持平" : label + (n > 0 ? "多 " : "少 ") + Math.abs(n) + " " + unit;
    }
    return "每 10 条，社区版比原版" + [
      delta("误拒", altRefusals - baseRefusals, "条"),
      delta("直接交付", altReady - baseReady, "条"),
      delta("人工用时", altTime - baseTime, "分钟")
    ].join("，") + "。";
  }

  function getVariants(catalog) {
    const variants = [];
    for (const item of cases) {
      const model = catalog.models.find(m => m.id === item.id && m.community);
      if (!model) continue;
      const files = [item.file];
      if (item.file.endsWith("-00001-of-00002.gguf")) files.push(item.file.replace("-00001-of-", "-00002-of-"));
      variants.push({
        ...item, model, files, gb: model.weight * 2 ** 30 / 1e9,
        hardware: "local-hardware.html?" + new URLSearchParams({ gpu: item.gpu, ram: item.ram, model: item.id })
      });
    }
    return variants;
  }

  if (typeof module !== "undefined") {
    module.exports = { getVariants, score };
    return;
  }
  if (typeof hardwareCatalog === "undefined") return;
  const variants = getVariants(hardwareCatalog);
  if (!variants.length) return;
  const find = id => document.getElementById("variant-" + id);
  const options = find("options");
  window.localCommunityVariants = variants;
  if (!options) return;
  const detail = find("detail");
  const form = find("score");
  const records = new Map();
  let current;

  function showScore() {
    const inputs = Array.from(form.querySelectorAll("input"));
    records.set(current.id, Object.fromEntries(inputs.map(input => [input.name, input.value])));
    const result = find("result");
    if (inputs.some(input => input.validity.badInput)) result.textContent = "请填写有效数字。";
    else if (inputs.some(input => !input.value)) result.textContent = "填完两组数据后，这里会显示每 10 条的交付和用时差异。";
    else result.textContent = score(Object.fromEntries(inputs.map(input => [input.name, input.valueAsNumber])));
  }
  form.addEventListener("input", showScore);
  form.addEventListener("reset", () => queueMicrotask(showScore));
  form.addEventListener("submit", e => e.preventDefault());

  function show(item) {
    current = item;
    for (const btn of options.children) btn.setAttribute("aria-pressed", String(btn.dataset.variant === item.id));
    const { model, files, adapter, recipe } = item;
    const plate = "studio-examples/radio-run/social/plates/cover.jpg";
    const fileLink = file => `<a href="${model.weights}/blob/main/${file}" target="_blank" rel="noopener">${file} ↗</a>`;
    detail.innerHTML = `
      <div class="lm-line"><span class="lm-chip">${item.method}</span><span>${item.device}</span></div>
      <h3 id="variant-title">${item.task} · ${model.name}</h3>
      <div class="variant-brief">
        ${item.id === "musehui" ? `<a href="${plate}" download><img src="${plate}" width="84" height="112" alt="下载收音机封面">下载样图 ↓</a>` : ""}
        <div class="variant-prompt">${item.prompt}</div>
      </div>
      <div class="lm-actions">
        <button type="button" class="variant-copy">复制试跑提示词</button>
        ${item.id === "musehui" ? '<a href="radio-run.html#social">看工坊原稿 →</a>' : ""}
        <a href="${item.hardware}">查硬件搭配与预算 →</a>
      </div>
      <p><strong>验收</strong>　${item.check}</p>
      <p><strong>加载</strong>　${item.setup}</p>
      <details>
        <summary>${model.spec.split(" · ")[0]} · ${item.gb.toFixed(2)} GB${files.length > 1 ? "（两片合计）" : ""} · 查看文件${item.gpu === "cpu" ? "与启动命令" : ""}</summary>
        ${files.map(fileLink).join("<br>")}
        ${adapter ? `<p>看图另加 ${item.adapterGB} GB</p>${fileLink(adapter)}` : ""}
        ${item.gpu === "cpu" ? `<code class="lm-cmd">llama-server -m "${item.file}" -ngl 0 -c 2048</code><p>启动后打开本机 http://127.0.0.1:8080，粘贴上方提示词。命令按默认端口编写，未在双路 E5 实测。</p>` : ""}
      </details>
      ${item.evidence ? `<p class="lm-note">${item.evidence}</p>` : ""}
      <div class="lm-actions">
        <a href="${model.url}" target="_blank" rel="noopener">原版模型 ↗</a>
        <a href="${model.weights}" target="_blank" rel="noopener">社区模型卡 ↗</a>
        ${recipe ? `<a href="${recipe}" target="_blank" rel="noopener">v2 训练说明 ↗</a>` : ""}
        <button class="variant-log" type="button">记录对照结果 ↓</button>
      </div>`;
    const copy = detail.querySelector(".variant-copy");
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(item.prompt);
        copy.textContent = "已复制提示词";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(detail.querySelector(".variant-prompt"));
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent = "已选中，请手动复制";
      }
    });
    detail.querySelector(".variant-log").addEventListener("click", () => {
      find("compare").open = true;
      find("compare").scrollIntoView({ block: "center" });
      form.querySelector("input").focus({ preventScroll: true });
    });
    find("pair").textContent = model.name + " · " + item.task;
    const data = records.get(item.id) || {};
    for (const input of form.querySelectorAll("input")) input.value = data[input.name] ?? "";
    showScore();
  }

  const max = Math.max(...variants.map(item => item.gb));
  for (const item of variants) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.variant = item.id;
    btn.setAttribute("aria-controls", detail.id);
    btn.innerHTML = `<strong>${item.task}</strong><span>${item.gb.toFixed(2)} GB</span>
      <small>${item.model.name}</small><i aria-hidden="true" style="--width:${100 * item.gb / max}%"></i>`;
    btn.addEventListener("click", () => {
      show(item);
      const url = new URL(location.href);
      url.searchParams.set("variant", item.id);
      url.hash = "abliterated";
      history.replaceState(history.state, "", url);
      if (window.matchMedia("(max-width: 54rem)").matches) detail.scrollIntoView({ block: "start" });
    });
    options.append(btn);
  }
  const initial = new URLSearchParams(location.search).get("variant");
  show(variants.find(item => item.id === initial) || variants[0]);
  find("grid").hidden = false;
  find("compare").hidden = false;
  find("fallback").hidden = true;
})();
