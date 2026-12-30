(function (catalog) {
  "use strict";
  const { profiles, models, tasks } = catalog;
  const byModel = id => models.find(m => m.id === id);
  const byGpu = id => profiles.find(g => g.id === id);
  const capacity = typeof module !== "undefined" ? require("./local-capacity.js") : localCapacity;
  const { benchmark, host, range, gpuLink: priceUrl, example } = capacity;
  function measured(gpu,model,task) {
    const entry = benchmark[gpu.id + "/" + model.id];
    return task === "vision" && entry?.textOnly ? undefined : entry;
  }

  function match(gpu, ram, model) {
    const g = gpu, m = model;
    const blocked = (label, reason) => ({ ok: false, label, reason });
    const ok = (label, reason) => ({ ok: true, label, reason });
    if (m.route === "audio") return ram >= m.ram
      ? ok("可用 CPU", "先复用现有电脑做字幕，不必为这项任务单独买卡。")
      : blocked("主存偏低", "建议给转写程序和系统预留至少 " + m.ram + "GB 主存。");
    if (m.route === "mapped" && g.type === "mac") {
      const minimum = m.id === "qwen4iq" ? 24 : 32;
      return ram < minimum
        ? blocked("统一内存偏低", "此量化按至少 " + minimum + "GB 统一内存、SSD 按需读取查找表初筛。可先尝试 Gemma 4 E4B。")
        : ok("统一内存 + SSD", "选支持 Qwen4 的 llama.cpp Metal 版本。把查找表留在 SSD，关闭占用大量内存的应用，从短上下文试起。");
    }
    if (m.route) {
      if (g.type === "volta" && (m.route === "rtx" || m.id === "qwen4vl"))
        return blocked("兼容性待核实", "未验证这套工作流在 Volta 上的算子和精度支持。不要仅凭显存大小购卡。可换下表中的 RTX，或改试本地文案和字幕。");
      if (!g.vram) return blocked("需另选后端", "此方案按独显路径整理。当前平台没有对应的验证记录，建议先试写作、看图或字幕。");
      if (g.vram < m.gpu)
        return blocked("显存偏低", "本方案按至少 " + m.gpu + "GB 独显初筛。可换轻量模型，主存不能当作等速显存。");
      if (ram < m.ram)
        return blocked("主存偏低", "此处按 " + m.ram + "GB 主存起试，为系统、卸载和缓存留空间。可先换轻量方案，低于该值不代表绝对无法运行。");
      if (m.route === "hybrid") return ok("混合推理", "按显存和主存分别筛选。先用 Strata 预览，检查实际专家分配、缓存和 SSD 空间。");
      if (m.route === "mapped") return ok("混合推理", "用支持 Qwen4 的 llama.cpp 分配专家缓存，查找表按需读 SSD。" +
        (g.type === "volta" ? "旧卡要核对 CUDA 12 和 sm_70 支持。" : "先从短上下文、单路生成开始。"));
      if (g.type === "volta") return ok("需适配旧卡", "先核对支持 sm_70 的 PyTorch 构建，选 FP16，保留默认注意力后端。");
      return ok(m.id === "sdxl" && g.vram >= 12 ? "单图起步" : "建议分段加载",
        "按单批次试跑。模型、编码器和解码器分阶段占用资源，需实测峰值与主存交换。");
    }
    // An initial weight budget, not a VRAM or KV-cache predictor.
    const reserve = Math.max(2, g.vram * 0.15);
    const gpuBudget = Math.max(0, g.vram - reserve);
    const ramBudget = Math.max(0, ram - Math.max(6, ram * 0.2));
    if (g.vram && ram < 12) return blocked("主存偏低", "独显方案建议至少 12GB 主存，给系统与加载过程留空间。");
    if (m.weight <= gpuBudget)
      return ok("权重可放显存", `扣除预留后，显存权重预算约 ${gpuBudget.toFixed(1)} GiB，余量约 ${(gpuBudget - m.weight).toFixed(1)} GiB。长上下文需重新实测。`);
    if (m.weight <= ramBudget) {
      const mode = g.vram ? "需混合加载" : g.type === "mac" ? "统一内存" : "纯 CPU";
      return ok(mode, `${g.type === "mac" ? "统一内存" : "主存"}权重预算约 ${ramBudget.toFixed(1)} GiB，余量约 ${(ramBudget - m.weight).toFixed(1)} GiB。${g.vram ? "减少 GPU 层数，速度受内存带宽影响。" : "先测短上下文生成或检索速度。"}`);
    }
    return blocked("预留不足", `权重约 ${m.weight.toFixed(2)} GiB，主存预算约 ${ramBudget.toFixed(1)} GiB。先换更小模型或更低量化精度。`);
  }

  function suggest(gpu, ram, task) {
    const first = gpu.id === "v16" ? "qwen4" : ["3060","3090","mac"].includes(gpu.id) ? "qwen4iq" : "qwen4xl";
    const generation = [first,"qwen4xl","qwen4iq","gemma4"];
    const preferred = {
      video: ["fasth3", "wan22", "wan21"],
      image: ["klein", "klein3", "zimage", "sdxl"],
      text: generation, code: generation,
      vision: ["qwen4vl","gemma4","vl4B"], voice: gpu.type === "rtx" ? ["turbo","small"] : ["small"], search: ["emb0.6B"]
    };
    const candidates = preferred[task].map(byModel);
    return candidates.find(m => match(gpu, ram, m).ok) || candidates[0];
  }

  if (typeof module !== "undefined") {
    module.exports = { match, suggest, benchmark };
    return;
  }

  const $ = id => document.getElementById(id);
  const updateCost = window.setupLocalCost($("cost"));
  const money = n => n ? "¥" + n.toLocaleString("zh-CN") : "已有设备";
  const ext = (url, text) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`;
  const toolById = new Map(localCatalog.tools.map(t => [t.id, t]));
  $("price-notes").innerHTML = `<p>${capacity.priceNote}</p>
    <p>${capacity.platform.map(([ids,name,lo,hi]) => name + " " + byGpu(ids[0]).ram + "GB 加 " + range([lo,hi])).join("，")}。</p>
    <p>${capacity.exclusions}</p><p>${capacity.costRefs.map(([label,url]) => ext(url,label)).join(" · ")}</p>
    <p>${capacity.attribution} ${ext(capacity.llmSource,"原始数据")} ${ext("https://creativecommons.org/licenses/by/4.0/","许可")}</p>`;
  let gpu, ram, task, model;
  for (const g of profiles) $("gpu").add(new Option(g.name, g.id));
  const sizes = [8,16,24,32,48,64,96,128,192,256];
  for (const n of sizes) $("ram").add(new Option(n + " GB", n));
  $("tasks").innerHTML = Object.entries(tasks).map(([id,t]) =>
    `<button data-task="${id}"><svg aria-hidden="true"><use href="#i-${t.icon}"/></svg>${t.name}</button>`).join("");
  $("theme").value = document.documentElement.dataset.theme;
  $("theme").onchange = () => {
    document.documentElement.dataset.theme = $("theme").value;
    try { localStorage.setItem("ainav-theme", $("theme").value); } catch {}
  };

  const communityLink = m => "local-model-plan.html?variant=" + m.id + "#abliterated";

  function trialInfo() {
    if (model.trial) return {
      ...tasks[task], ...model.trial, art: ["local-studio-cup.png","下载陶杯输入图 · AI 示意图"]
    };
    const item = window.localCommunityVariants?.find(v => v.id === model.id);
    if (!item) return tasks[task];
    return {
      output: item.task, prompt: item.prompt, check: item.check, unit: "份成品",
      art: item.id === "musehui" ? ["studio-examples/radio-run/social/plates/cover.jpg", "收音机封面 · 下载审稿样图"] : null
    };
  }

  function restore() {
    const params = new URLSearchParams(location.hash.slice(1) || location.search);
    gpu = byGpu(params.get("gpu")) || byGpu("5060ti");
    const desired = Number(params.get("ram"));
    ram = sizes.includes(desired) ? desired : gpu.ram;
    model = byModel(params.get("model"));
    task = Object.hasOwn(tasks, params.get("task")) ? params.get("task") : model?.tasks[0] || "video";
    if (!model?.tasks.includes(task)) model = suggest(gpu, ram, task);
    render(false);
  }

  function render(update = true) {
    const taskInfo = trialInfo(), fit = match(gpu, ram, model);
    const bench = measured(gpu,model,task);
    const tool = toolById.get(model.tool);
    const budget = host(gpu.id);
    const compareType = ({qwen4:"reason",qwen4xl:"reason",qwen4iq:"reason",q4spell:"reason",gemmaheretic:"reason",gemma4:"reason",klein:"image",klein3:"image",qimage21:"image",qedit2511:"edit",h3:"video",fasth3:"video",ltx25:"i2v",wan22:"i2v"})[model.id];
    const plan = task === "voice" ? "subtitles" : task === "image" ? "photo" : task === "video" ? "solo" : "copy";
    $("bundle-link").href = "local-studio.html?plan=" + plan;
    const ready = fit.ok && bench && (!bench.ram || bench.ram === ram);
    $("gpu").value = gpu.id;
    $("ram").value = ram;
    $("ram-name").textContent = gpu.type === "mac" ? "统一内存" : "主机内存";
    for (const btn of $("tasks").children) btn.setAttribute("aria-pressed", btn.dataset.task === task);
    $("model").replaceChildren(...models.filter(m => m.tasks.includes(task)).map(m => new Option(m.community ? m.name + "（社区版）" : m.name, m.id)));
    $("model").value = model.id;
    $("selected").innerHTML = `<div class="match-title"><span class="fit ${fit.ok ? "" : "warn"}">${fit.label}</span>
      <span>${taskInfo.output}</span></div>
      <h2>${model.name}</h2><p class="variant">${model.spec}</p>
      <p>${model.size || "权重文件约 " + model.weight.toFixed(2) + " GiB，未计入运行时和缓存。"}</p>
      <p class="advice">${fit.reason}</p>
      <p class="budget">${gpu.price ? gpu.ram + "GB 预设整机约 " + range(budget) + (ram > gpu.ram ? "，升级至 " + ram + "GB 的差价另计" : "") : "复用整机 · 新增 ¥0"}</p>
      <div class="sources">${ext(model.url,model.community ? "原版模型" : "模型与工作流")}${model.weights ? ext(model.weights,model.community ? "社区权重" : "模型权重") : ""}
      ${(model.refs || []).map(([label,url]) => ext(url,label)).join("")}
      ${compareType ? `<a href="local-model-plan.html?compare=${compareType}#community-matrix">同类社区版与实测对照</a>` : ""}
      ${model.community ? `<a href="${communityLink(model)}">用途与原版对照测试</a>` : ""}<a href="local-ai.html?tool=${model.tool}">${tool.title} 部署清单</a>
      ${fit.ok ? '<a href="#cost" id="jump-cost">估算成品成本 ↓</a>' : '<button id="alternative" class="link">查看其他方案</button>'}</div>`;
    if (fit.ok) $("jump-cost").onclick = e => { e.preventDefault(); $("cost").scrollIntoView(); };
    else $("alternative").onclick = () => {
      const best = suggest(gpu,ram,task);
      if (best.id !== model.id && match(gpu,ram,best).ok) { model = best; render(); }
      else $("compare").scrollIntoView();
    };
    $("device").innerHTML = `<h3>${gpu.name} · ${ram}GB ${gpu.type === "mac" ? "统一内存" : "主存"}</h3><p>${gpu.note}</p>` +
      (gpu.type === "volta" ? `<p>X99 仅表示主板平台。使用 Strata 预编译版前，确认 CPU 支持 AVX2、FMA、F16C。V100 是 sm_70，按 v0.2.45 的实验性 CUDA 12 引擎配置，驱动门槛 575.51，避开仅支持 CUDA 13 的构建。</p>
        <div class="sources">${ext("https://github.com/Niko1221/Strata/blob/v0.2.45/docs/INSTALL.md","CPU 要求")}
        ${ext("https://github.com/Niko1221/Strata/blob/v0.2.45/docs/OLDER_GPUS.md","旧卡支持表")}
        ${ext("https://pytorch.org/blog/pytorch-2-12-release-blog/","PyTorch 兼容说明")}</div>` : "") +
      (gpu.id.startsWith("5060") ? `<div class="sources">${ext("https://www.nvidia.cn/geforce/graphics-cards/50-series/rtx-5060-family/","核对 5060 系列显存")}</div>` : "");
    $("evidence").innerHTML = bench
      ? `<strong>社区实测参考</strong>　${bench.text} ${ext(bench.url,"查看原始记录")}<br>记录来自其他机器，不能保证复现同一速度。${bench.ram && bench.ram !== ram ? "原机内存 " + bench.ram + "GB，与当前选择不同。" : ""}`
      : "本组合按公开资料和容量估算，暂无本站核对过的同卡同模型测速。请记录首次加载、第二次生成和成品可用率。";
    $("trial").hidden = $("cost").hidden = !fit.ok;
    const art = taskInfo.art || (!model.community && {
      text: ["local-studio-cup.png","陶杯商品图 · 试写详情页"],
      video: ["local-studio-cup.png","陶杯分镜参考 · 静态示意"],
      image: ["local-studio-cup.png","从主图到特写，再到使用场景"],
      voice: ["art/voice.jpg","语音转写 · 录音环境示意"]
    }[task]);
    $("reference-art").hidden = !art;
    if (fit.ok && art) {
      $("reference-art").href = $("trial-art").src = art[0];
      $("reference-art").toggleAttribute("download", !!taskInfo.art);
      $("trial-art").alt = art[1];
      $("trial-art").style.objectFit = taskInfo.art ? "contain" : "";
      $("trial-caption").textContent = art[1] + (taskInfo.art ? " ↗" : " · AI 示意图 ↗");
    }
    $("how").textContent = model.how;
    $("sample").textContent = taskInfo.prompt;
    $("check").textContent = taskInfo.check;
    $("copy").textContent = "复制试跑内容";
    $("compare-title").textContent = "对比设备 · " + model.name;
    $("rows").innerHTML = profiles.map(g => {
      const result = match(g, ram, model);
      const speed = model.community || model.trial ? measured(g,model,task) : example(g.id,model.id,task);
      return `<tr class="${g.id === gpu.id ? "chosen" : ""}">
        <td><button data-id="${g.id}" aria-pressed="${g.id === gpu.id}">${g.name}</button></td>
        <td data-label="单卡样本">${g.source ? ext(priceUrl(g), money(g.price)) : "复用"}</td>
        <td data-label="整机估算"><strong>${range(host(g.id))}</strong><small>${g.ram}GB ${g.price ? "主存" : "已有整机"}</small></td>
        <td data-label="速度与产出">${speed ? ext(speed.url, speed.short) + "<small>" + (speed.alternate ? "另测 · " : "") + speed.name + "</small>" + (speed.ram && speed.ram !== ram ? "<small>原机 " + speed.ram + "GB 内存</small>" : "") : "待测"}</td>
        <td data-label="适配初筛" class="${result.ok ? "positive" : ""}">${result.label}</td></tr>`;
    }).join("");
    $("same-ram").textContent = ram + "GB";
    updateCost({ key: [gpu.id,ram,task,model.id].join("/"), price: (budget[0]+budget[1])/2, card: gpu.price, ram: gpu.ram,
      minutes: ready ? bench.minutes : null, unit: taskInfo.unit });
    if (fit.ok && bench?.reference) {
      const apply = document.createElement("button");
      apply.className = "link";
      apply.textContent = "采用这条参考耗时估算成本 ↓";
      apply.onclick = () => {
        const input = $("cost").querySelector('[name="minutes"]');
        input.value = Number(bench.reference.toFixed(4));
        input.dispatchEvent(new Event("input"));
        $("cost").scrollIntoView();
      };
      $("evidence").append(apply);
    }
    if (update) {
      const params = new URLSearchParams({ gpu: gpu.id, ram, task, model: model.id });
      try { history.replaceState(null, "", "#" + params); } catch {}
    }
  }

  $("tasks").onclick = e => {
    const button = e.target.closest("button");
    if (!button) return;
    task = button.dataset.task;
    model = suggest(gpu,ram,task);
    render();
  };
  $("gpu").onchange = e => {
    gpu = byGpu(e.target.value);
    ram = gpu.ram;
    model = suggest(gpu,ram,task);
    render();
  };
  $("ram").onchange = e => { ram = Number(e.target.value); render(); };
  $("model").onchange = e => { model = byModel(e.target.value); render(); };
  $("rows").onclick = e => {
    const button = e.target.closest("button");
    if (!button) return;
    gpu = byGpu(button.dataset.id);
    render();
    $("settings").scrollIntoView({ block: "start" });
    $("gpu").focus({ preventScroll: true });
  };
  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("sample").textContent);
      $("copy").textContent = "已复制";
    } catch {
      const range = document.createRange();
      range.selectNodeContents($("sample"));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      $("copy").textContent = "已选中，请手动复制";
    }
  };
  $("export").onclick = () => {
    const t = trialInfo(), tool = toolById.get(model.tool);
    const fit = match(gpu,ram,model), bench = measured(gpu,model,task);
    const lines = [
      "# " + t.output + " · " + model.name, "",
      gpu.name + " · " + ram + "GB " + (gpu.type === "mac" ? "统一内存" : "主存"),
      "", gpu.note, "", model.spec, "", fit.label + "。 " + fit.reason, "",
      ...(model.community ? ["[原版模型](" + model.url + ")", "[社区权重](" + model.weights + ")",
        "[用途与原版对照测试](" + new URL(communityLink(model), location.href) + ")"] : ["[模型说明](" + model.url + ")"]), "",
      ...(model.trial ? ["[模型权重](" + model.weights + ")", ...(model.refs || []).map(([label,url]) => "[" + label + "](" + url + ")"), ""] : []),
      "## " + tool.title + " 部署", "", "[项目文档](" + (tool.guide || "https://github.com/" + tool.repo) + ")",
      "", tool.requires, "", ...tool.steps.map(step => "- [ ] " + step), "", tool.privacy,
      "", "## 试跑与验收", "", model.how, "",
      ...(t.art ? ["[输入样图](" + new URL(t.art[0], location.href) + ")", ""] : []),
      t.prompt, "", t.check, "",
      "- [ ] 记录第二次生成所需时间、显存峰值和实际可用率。", ""
    ];
    if (bench) lines.push(bench.text, "", "[其他机器的实测记录](" + bench.url + ")", "");
    if (gpu.source) lines.push("[" + catalog.checked + " 单卡价格样本 " + money(gpu.price) + "](" + priceUrl(gpu) + ")", "");
    lines.push(gpu.ram + "GB 预设整机约 " + range(host(gpu.id)), "", capacity.priceNote, "", capacity.exclusions, "",
      ...capacity.costRefs.map(([name,url]) => "- [" + name + "](" + url + ")"), "", "## 成本与产能估算", "");
    for (const el of $("cost").querySelectorAll("input")) lines.push("- " + el.parentNode.textContent + "　" + (el.value || "待填"));
    lines.push("", ...Array.from($("cost").querySelectorAll(".cost-results div"), el => "- " + el.innerText.replace(/\s+/g," ")),
      "", $("cost").querySelector(".cost-note:last-child").textContent, "");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], {type:"text/markdown;charset=utf-8"}));
    a.download = "AINav-" + gpu.id + "-" + model.id + ".md";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
  window.addEventListener("hashchange", restore);
  restore();
})(typeof module !== "undefined" ? require("./local-hardware-data.js") : hardwareCatalog);
