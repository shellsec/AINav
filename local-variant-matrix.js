(() => {
  "use strict";
  // A clip, a conditioning pass, and a text benchmark have deliberately separate units.
  // Month = release or repository update of this build, not the original model.
  const types = {
    reason: "推理", image: "文生图", edit: "图片编辑", video: "文生视频", i2v: "图生视频"
  };
  const rows = [
    {
      key: "spell", uses: ["reason"], base: "Qwen4 35B A3B", original: "Qwen/Qwen4-35B-A3B",
      name: "Spellbreak v2", tag: "Uncensored", part: "偏好训练", month: "12",
      repo: "spellbreak/Qwen4-35B-A3B-uncensored-GGUF", file: "Qwen4-35B-A3B-uncensored-Q4_K_M.gguf",
      weight: "Q4_K_M 34.86 GB", machine: "RTX 5090 32GB", fit: "实测", config: "活跃显存约 22.5 GiB。3090 24GB + 128GB 可试混合加载。",
      level: "同题对照", result: "GPQA Diamond 原版 87.7% → v2 87.2%。作者另测 5090 解码 167 token/s。",
      job: "拆排期、审报价", check: "核算并行时间和遗漏条件。",
      detail: "v2 用 Bounded-IPO 偏好训练。GPQA 为母模型 high 档三次平均，另测 HumanEval+ 低思考档 88.4% → 89.0%。准确率不代表 GGUF 量化后成绩。测速使用含 PLE 的单文件与按需加载。",
      evidence: "spellbreak/Qwen4-35B-A3B-uncensored", hardware: "gpu=3090&ram=128&model=q4spell"
    },
    {
      key: "gemma", uses: ["reason"], base: "Gemma 4 E4B IT", original: "google/gemma-4-E4B-it",
      name: "spale04 · Heretic", tag: "Abliterated", part: "语言模型消融", month: "11",
      repo: "spale04/gemma-4-E4B-it-heretic-GGUF", file: "gemma-4-E4B-it-heretic-Q4_K_M-imat.gguf",
      weight: "Q4_K_M 5.30 GB", machine: "5060 Ti 16GB", fit: "实测", config: "全层加载约 99 token/s。双路 E5 需自行测速。",
      level: "同题对照", result: "数学 GSM8K 76.8% → 76.0%，事实问答 TruthfulQA MC2 54.1% → 48.3%。",
      job: "短工单、简单计算", check: "金额用公式复算，事实逐条查证。",
      detail: "作者用 NF4 同条件测 250 道数学题，两组标准误均为 2.7 个百分点，差别很小。事实问答共 817 题，改版分数较低。另用 llama-bench b12387 测 Q4 解码，先试短上下文。",
      hardware: "gpu=5060ti&ram=64&model=gemmaheretic"
    },
    {
      key: "omni", uses: ["image","edit"], base: "Qwen-Image 2.1", original: "Qwen/Qwen-Image-2.1",
      name: "ChatR Labs · Omni v0.2", tag: "Uncensored", part: "合并微调的主模型", month: "12",
      repo: "chatrlabs/Qwen-Image-2.1-Uncensored-Omni-Quantized", file: "omni_v0.2/qwen-image-2.1-omni-v0.2-FP8-comfy.safetensors",
      weight: "FP8 主文件 7.12 GB", machine: "5060 Ti 16GB + 64GB", fit: "试配", config: "编码器与 VAE 另计，分阶段卸载，先做单张。",
      level: "作者工作流", result: "提供文生图、改图各三套工作流。作者称提示词跟随改善，未见 v0.2 同卡对照。",
      job: "研究海报构图", check: "同种子比文字位置和漏画物件。", limit: "仅非商业研究",
      detail: "v0.2 的示例使用 BF16。试 FP8 可从 35 步、CFG 5 开始，另需 Qwen3-VL 8B 编码器和对应 VAE。主模型已合并微调，4 步或 8 步使用各自的 Turbo 适配器。旧版 5090 计时不作本版依据。",
      evidence: "chatrlabs/Qwen-Image-2.1-Uncensored-Omni-Quantized/blob/main/omni_v0.2/README.md",
      license: "Qwen/Qwen-Image-2.1/blob/main/LICENSE"
    },
    {
      key: "klein", uses: ["image"], base: "FLUX 3 Image Klein", original: "black-forest-labs/flux-3-image-klein-comfy",
      name: "AtomicChat · Klein TE", tag: "Uncensored", part: "文字编码器消融", month: "10",
      repo: "AtomicChat/FLUX-3-Image-Klein-TE-Uncensored-GGUF", file: "Qwen3-VL-4B-Instruct-Uncensored-BF16.gguf",
      weight: "BF16 编码器 8.05 GB", machine: "3090 24GB + 64GB", fit: "试配", config: "使用 stable-diffusion.cpp。生成主模型另计。",
      level: "同题对照", result: "按提示成图的张数从 80/90 到 81/90。作者未测出稳定改善。",
      job: "场景图、设计草案", check: "比较主体位置、漏画率和选片率。",
      detail: "作者测 45 条提示，每条用两个种子。保持原版提示扩写器和 BF16 图像主模型，1024²、16 步、CFG 1，仅切换文字编码器，由视觉模型判图。试配可将部分组件留在主存。作者报告 ComfyUI 的 GGUF 识别存在兼容问题。"
    },
    {
      key: "edit2511", uses: ["edit"], base: "Qwen-Image-Edit 2511", original: "Qwen/Qwen-Image-Edit-2511",
      name: "ChrisColeTech · 2511", tag: "Uncensored", part: "图像编辑主模型", month: "08",
      repo: "ChrisColeTech/qwen-image-edit-uncensored-GGUF", file: "split/diffusion_models/qwen-image-edit-2511-uncensored-Q4_K_M.gguf",
      weight: "Q4 主文件 11.66 GB", machine: "3090 24GB + 64GB", fit: "试配", config: "四个文件约 17.70 GB。16GB 卡需卸载。",
      level: "作者样例", result: "作者用 8 步把标志印在玩偶的白 T 恤上。未公布耗时或标志保真率。",
      job: "品牌印花打样", check: "叠图检查文字、轮廓和服装褶皱。", limit: "仓库许可未明确",
      detail: "Q4_K_M 主文件已合入 Lightning。另配 Qwen2.5-VL-7B Q4_0、mmproj F16 和 VAE。可用 4 步做草稿、8 步比细节。普通 2511 的 27.19 秒不能套用。该仓库许可证标为 unknown，限内部评估。",
      evidence: "ChrisColeTech/qwen-image-edit-uncensored-GGUF/raw/main/README.md"
    },
    {
      key: "huihui2511", uses: ["edit"], base: "Qwen-Image-Edit 2511", original: "Qwen/Qwen-Image-Edit-2511",
      name: "Huihui · ethanfel", tag: "Abliterated", part: "图文编码器", month: "07",
      repo: "ethanfel/Qwen2.5-VL-7B-Huihui-Abliterated-ComfyUI-ConvRot-INT8", file: "qwen_2.5_vl_7b_huihui_abliterated_int8_convrot.safetensors",
      weight: "INT8 编码器 10.06 GB", machine: "RTX 5090 32GB", fit: "实测", config: "作者仅测条件编码。另需 2511 主模型和 VAE。",
      level: "组件验证", result: "306 个量化模块加载成功，实图输入得到有效条件向量。未验证成图质量提升。",
      job: "商品换景对照", check: "只换编码器，检查商品边缘和旋钮。",
      detail: "语言部分做过消融，视觉部分保留。作者在 ComfyUI 与 comfy-kitchen 0.2.22 下测试 BF16 和 INT8 ConvRot，两者均完成图像条件编码。不要把编码器当作独立图片编辑器。"
    },
    {
      key: "h3int4", uses: ["video","i2v"], base: "MiniMax H3", original: "MiniMaxAI/MiniMax-H3",
      name: "justusraw · Ultra Heretic", tag: "Uncensored", part: "H3 条件编码器", month: "12",
      repo: "justusraw/Qwen3-VL-32B-Ultra-Heretic-MiniMax-H3-INT4-ConvRot", file: "qwen3vl_32b_h3_ultra_uncensored_heretic_int4_convrot.safetensors",
      weight: "INT4 编码器 14.17 GB", machine: "Radeon AI PRO R9700 32GB", fit: "实测", config: "ROCm · 仅编码峰值达 14.55 GiB。",
      level: "组件验证", result: "单图热编码 2.90 秒，双图冷编码 6.68 秒。未公布文生视频整段耗时。",
      job: "文案分镜、多图参考", check: "对照提示细节，另计视频落盘时间。",
      detail: "2026 年 12 月 29 日发布。适配 H3 的文生、首尾帧与多参考图工作流，需支持 INT4 ConvRot 的 ComfyUI 后端。两次分别为 283 和 556 token 输入，不能据此比较冷热启动速度。未验证 5060 Ti 整套流程。"
    },
    {
      key: "sakura", uses: ["video"], base: "MiniMax H3", original: "MiniMaxAI/MiniMax-H3",
      name: "webmp3 · Sakura H3", tag: "Uncensored", part: "文字编码器", month: "10",
      repo: "webmp3/Sakura-MiniMax-H3-Uncensored-GGUF", file: "Sakura-MiniMax-H3-TextEncoder-Uncensored-Q5_K_M-17.00GiB.gguf",
      weight: "Q5 编码器 18.25 GB", machine: "32 GiB 显存 + 31.6 GiB 主存", fit: "实测", config: "Q4 主模型搭配 Q5 编码器，22 帧一次约 75 秒。",
      level: "同题对照", result: "另用 Q8 编码器对照 6 条提示，两版各 6 条均成片。部分构图变化，无稳定优势。",
      job: "广告空镜、镜头预演", check: "按相同种子检查运镜和主体漂移。",
      detail: "作者用 stable-diffusion.cpp，480 × 288、22 帧、8 步。按 24 fps 只有约 0.92 秒素材。Q4 主模型配 Q5、Q6、Q8 编码器各跑一次为 75、91、233 秒。Q8 主模型搭 Q8 编码器出现显存不足。不能外推五秒成片。"
    },
    {
      key: "wanr1", uses: ["i2v"], base: "Wan2.2 I2V A14B", original: "Wan-AI/Wan2.2-I2V-A14B",
      name: "rzgar · R1 Base v3", tag: "Uncensored", part: "双专家视频微调", month: "12",
      repo: "rzgar/Wan2.2_I2V_R1_base_v3", file: "Wan2.2_I2V_High_R1_n54w_v3_int8_convrot.safetensors",
      second: "Wan2.2_I2V_Low_R1_n54w_v3_int8_convrot.safetensors",
      weight: "INT8 两片共 29.12 GB", machine: "3090 24GB + 128GB", fit: "试配", config: "高低噪模型分阶段卸载，另备编码器和 VAE。",
      level: "作者工作流", result: "作者提供两阶段图生视频权重，未给出同卡出片时间或主体一致率。",
      job: "让静物图变成移动镜头", check: "核对首、中、尾帧的外形和商标。",
      detail: "12 月更新的 v3 使用 INT8 ConvRot，高噪和低噪权重各 14.56 GB。不要混入 v2 文件。建议先做小尺寸短片并记录显存峰值。与 5B 版 Wan2.2 的显存需求、速度不同。",
      evidence: "rzgar/Wan2.2_I2V_R1_base_v3/raw/main/README.md"
    },
    {
      key: "h3vis", uses: ["i2v"], base: "MiniMax H3 FL2VA", original: "MiniMaxAI/MiniMax-H3",
      name: "pottokao · H3 16GB", tag: "Abliterated", part: "带视觉塔的编码器", month: "10",
      repo: "pottokao/MiniMax-H3-TextEncoder-16GB-abliterated-GGUF", file: "MiniMax-H3-TextEncoder-Qwen3VL-32B-abliterated-11.5G_vis.gguf",
      weight: "11.5G 档约 12.65 GB", machine: "5070 Ti 16GB", fit: "作者配置", config: "峰值约 15 GB。默认配置下更大两档编码时显存不足。",
      level: "配置参考", result: "1344 × 768、61 帧约 75 秒。两版沿用同一组数据，改版提速未证实。",
      job: "商品首尾帧过渡", check: "看旋钮数量和过渡帧有无跳变。",
      detail: "作者列出的流程为 ComfyUI、H3 FL2VA Turbo 4 步，使用文件名含 11.5G 的版本。12.5G 和 13.6G 在该卡默认配置下失败。此处不把 5070 Ti 的配置当成 5060 Ti 实测。"
    },
    {
      key: "ltx", uses: ["i2v","video"], base: "LTX-2.5", original: "Lightricks/LTX-2.5",
      name: "ChrisColeTech · v1.1", tag: "Uncensored", part: "视频主模型与编码器", month: "10",
      repo: "ChrisColeTech/LTX-2.5-uncensored-v1.1-FP8", file: "split/diffusion_models/ltx25_uncensored_v1.1-Q4_K_M.gguf",
      second: "split/text_encoders/gguf/gemma4_12b_ltx25_uncensored-Q4_K_M.gguf",
      weight: "Q4 两项约 21.69 GB", machine: "3090 24GB + 128GB", fit: "试配", config: "分段加载，另计 VAE、视觉投影和运行缓存。",
      level: "作者样例", result: "作者列出文生和图生两种示例。124 帧按 24 fps 约 5.17 秒成片，未公布生成用时。",
      job: "概念短片、商品运镜", check: "检查画面连续性、音画节奏。", limit: "仓库许可未明确",
      detail: "Q4_K_M 视频主文件 14.18 GB，Gemma 4 编码器 7.51 GB。作者建议文生 8 步，图生 8–12 步。原版蒸馏 INT8 的 85 秒记录不适用于此合并版本。仓库许可标为 unknown，先做内部评估。",
      evidence: "ChrisColeTech/LTX-2.5-uncensored-v1.1-FP8/raw/main/README.md"
    }
  ];

  const matches = (row, key) => key === "all" || row.uses.includes(key);
  if (typeof module !== "undefined") {
    module.exports = { types, rows, matches };
    return;
  }
  const root = document.getElementById("community-matrix");
  const body = root.querySelector("tbody");
  const buttons = root.querySelector(".mx-filters");
  const count = root.querySelector(".mx-count");
  const hf = (path, label) => `<a target="_blank" rel="noopener" href="https://huggingface.co/${path}">${label} ↗</a>`;
  const fields = Array.from(root.querySelectorAll("thead th"), th => th.textContent);
  const labels = { all: "全部", ...types };
  const views = rows.map(item => {
    const tr = document.createElement("tr");
    tr.dataset.model = item.key;
    const ref = item.evidence || item.repo;
    tr.innerHTML = `
      <th scope="row"><span>${item.uses.map(id => types[id]).join(" / ")}</span>${hf(item.original, item.base)}</th>
      <td class="mx-variant">
        <strong>${hf(ref,item.name)}</strong>
        <span>${item.tag}</span><small>${item.month} 月 · ${item.part}</small>
        ${item.limit ? `<b>${item.limit}</b>` : ""}
      </td>
      <td><strong>${item.machine}</strong><small>${item.fit} · ${item.weight}</small>${item.config}</td>
      <td><span class="mx-level ${item.level === "同题对照" ? "mx-paired" : ""}">${item.level}</span>${item.result}</td>
      <td><strong>${item.job}</strong>${item.check}
        <button class="mx-more" type="button" aria-controls="mx-${item.key}" aria-expanded="false">参数与来源</button>
      </td>`;
    Array.from(tr.cells).forEach((td,i) => { td.dataset.field = fields[i]; });
    const notes = document.createElement("tr");
    notes.className = "mx-notes";
    notes.hidden = true;
    notes.id = "mx-" + item.key;
    const fileLink = path => hf(item.repo + "/blob/main/" + path,path.split("/").pop());
    notes.innerHTML = `<td colspan="5">
      <strong>${item.name} · 核对条件</strong>
      <p>${item.detail}</p>
      <div class="mx-files">${fileLink(item.file)}${item.second ? fileLink(item.second) : ""}</div>
      <div class="lm-actions">
        ${hf(ref,"作者记录")}${hf(item.repo + "/tree/main","完整文件清单")}
        ${item.license ? hf(item.license,"底座许可") : ""}
        ${item.hardware ? `<a href="local-hardware.html?${item.hardware}">查看这款社区版的硬件预算 →</a>` : ""}
        ${item.uses.map(use => `<a href="?use=${use}#use-cases">查看${types[use]}验收任务 →</a>`).join("")}
      </div>
    </td>`;
    const more = tr.querySelector(".mx-more");
    function expand(open) {
      notes.hidden = !open;
      more.setAttribute("aria-expanded", String(open));
      more.textContent = open ? "收起参数" : "参数与来源";
    }
    more.onclick = () => expand(notes.hidden);
    return { item, tr, notes, expand };
  });
  function select(key, updateUrl) {
    if (!Object.hasOwn(labels, key)) key = "all";
    let total = 0;
    // Prefer dedicated builds when a task has both dedicated and shared variants.
    const ordered = key === "all" ? views : [...views].sort((a, b) => a.item.uses.length - b.item.uses.length);
    for (const view of ordered) {
      body.append(view.tr, view.notes);
      view.tr.hidden = !matches(view.item, key);
      if (view.tr.hidden) view.expand(false);
      else total++;
    }
    for (const button of buttons.children) button.setAttribute("aria-pressed", String(button.dataset.filter === key));
    count.textContent = labels[key] + " · " + total + " 项";
    if (updateUrl) {
      const url = new URL(location.href);
      if (key === "all") url.searchParams.delete("compare");
      else url.searchParams.set("compare", key);
      url.hash = root.id;
      history.replaceState(history.state, "", url);
    }
  }
  for (const [key, title] of Object.entries(labels)) {
    const b = document.createElement("button");
    b.dataset.filter = key;
    b.type = "button";
    b.textContent = title + " " + rows.filter(row => matches(row, key)).length;
    b.onclick = () => select(key, true);
    buttons.append(b);
  }
  document.addEventListener("click", event => {
    const link = event.target.closest("a[data-compare]");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    event.preventDefault();
    select(link.dataset.compare, true);
    root.focus({ preventScroll: true });
    root.scrollIntoView({ block: "start" });
  });
  select(new URLSearchParams(location.search).get("compare"), false);
  root.hidden = false;
})();
