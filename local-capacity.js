// Shared between the hardware comparison and the OPC planner. RMB per whole host.
// RAM below is the profile's stock configuration, independent of the fit simulator.
const localCapacity = (() => {
  const catalog = typeof module !== "undefined" ? require("./local-hardware-data.js") : hardwareCatalog;
  const profile = id => catalog.profiles.find(g => g.id === id);
  const platform = [
    [["v16","v32"], "X99 · E5 + ECC", 2100,4400],
    [["3060","4060","5060"], "DDR4 入门平台", 3900,5300],
    [["4060ti","5060ti"], "DDR4 创作平台", 5100,6600],
    [["3090","4090"], "高功率独显平台", 6100,8200],
    [["5090"], "DDR5 工作站", 18100,23300]
  ];
  const costRefs = [
    ["X99 实例","https://post.smzdm.com/p/a822edz6/"],
    ["E5 与 ECC 散件","https://post.smzdm.com/p/a70gw97l/"],
    ["SXM2 配套","https://post.smzdm.com/p/a95kw5o5/"],
    ["国内装机分项","https://microaione.com/builds/local-llm-pc-build-configs/"],
    ["DDR4 清单","https://www.lotpc.com/dnpz/intel/9956.html"],
    ["128GB DDR5","https://dir.jd.com/guide/jd-geo-guide-ddr5-nei-cun-tiao-128gb-v1"]
  ];
  const priceNote = "以 2026-12-29 的 VRAMGlass 闲鱼显卡挂牌样本，加上按装机案例估的 CPU、主板、预设内存、SSD、电源、机箱和散热预算，合计取整到百元。不同板型、成色和渠道差价很大，非实时整机报价。CPU 和 Mac 按已有整机复用。";
  const exclusions = "X99 需核对内存代际、槽位和显卡形态。SXM2 裸卡的转接与散热另按实际补差，PCIe 被动卡要有风道。5090 低端预算按两套 64GB 估，先核对四条兼容性。显示器、外设、运费及软件授权另计。";
  const gpuLink = g => "https://vramglass.com/zh/gpu/" + g.source;
  const number = (n,digits=0) => n.toLocaleString("zh-CN",{maximumFractionDigits:digits});
  const yuan = (n,digits=0) => "¥" + number(n,digits);
  const range = ([lo,hi],digits=0) => yuan(lo,digits) + (lo === hi ? "" : "–" + number(hi,digits));
  function host(id) {
    const g = profile(id);
    if (!g.price) return [0,0];
    const [, ,lo,hi] = platform.find(([ids]) => ids.includes(id));
    return [lo,hi].map(n => Math.round((g.price + n) / 100) * 100);
  }
  const llmSource = "https://huggingface.co/datasets/LocalLLMAdvisor/local-llm-advisor-benchmarks";
  const attribution = "Qwen3.5 历史对照数据来自 Local LLM Advisor (localllmadvisor.com) · CC BY 4.0，仅节选部分 GPU 的 TG128 成绩。Qwen4 使用独立的分卡测试。";
  const qwenSheet = "https://weightsandwonders.com/static/files/gpu-tier-list-qwen-4-35b-test-sheet.pdf";
  const imageSheet = "https://insiderllm.com/guides/flux-locally-complete-guide/";
  const benchmark = {
    "5060ti/gemmaheretic": {
      name: "Gemma 4 E4B · Heretic", short: "99 tok/s", tps: 99, textOnly: true,
      url: "https://huggingface.co/spale04/gemma-4-E4B-it-heretic-GGUF",
      text: "作者用 llama-bench b12387 测 Gemma 4 E4B Heretic Q4_K_M，RTX 5060 Ti 16GB 全层加载，解码约 99 token/s。未计加载、提示处理或人工审校。"
    },
    "cpu/gemmaheretic": {
      name: "Gemma 4 E4B · 7500F 六线程", short: "17.1 tok/s", tps: 17.1, textOnly: true,
      url: "https://huggingface.co/spale04/gemma-4-E4B-it-heretic-GGUF",
      text: "社区作者在 Ryzen 5 7500F 上用六线程跑 Heretic Q4_K_M，纯 CPU 解码约 17.1 token/s。双路 E5 等其他处理器需各自测速。"
    },
    "cpu/gemma4": {
      name: "Gemma 4 · 文本", short: "3.39 tok/s", tps: 3.39, textOnly: true,
      url: "https://www.reddit.com/r/LocalLLM/comments/1wbpq19/cpu_inference_ddr3ddr4/",
      text: "社区 i5-4570S、7.7 GiB 可用内存，四线程纯 CPU。Gemma 4 E4B IT Q4_K_M 在 llama-bench TG128 解码约 3.39 tok/s，三次测试。仅为文本速度，未测图片编码。"
    },
    "cpu/qwen9": {
      name: "4300U · Qwen 9B", short: "2.7 tok/s", tps: 2.7,
      url: "https://www.aipcs.store/benchmarks/",
      text: "Ryzen 3 4300U，16GB 单通道内存，llama.cpp 纯 CPU 跑 Qwen3.5-9B Q4_K_M，解码 2.70 tok/s。"
    },
    "mac/qwen9": {
      name: "M4 · Qwen 9B", short: "17.42 tok/s", tps: 17.42,
      url: "https://llamaperf.com/?gpu=61&reports=all&sort=oldest",
      text: "Mac mini M4、24GB 统一内存，Ollama 跑 Qwen3.5-9B Q4_K_M，4K 窗口，三次中位 17.42 tok/s。"
    },
    "5060ti/fasth3": {
      name: "FastH3 V2", short: "145 秒 / 5 秒竖片", seconds: 145,
      url: "https://make-profit.net/h3-benchmark/",
      text: "单卡 5060 Ti 16GB、i9-10900K、64GB 主存。FastH3 V2 INT8 配 NVFP4 文本编码器，8 步文生视频。5 秒方片 640 × 640 用时 1 分 35 秒，5 秒竖片 608 × 1056 用时 2 分 25 秒。成本示例取竖片。",
      ram: 64, minutes: 2.417
    },
    "v16/qwen4": {
      name: "Qwen4 · Q4 K_M", short: "77.8 tok/s", tps: 77.8,
      url: "https://github.com/Niko1221/Strata/blob/v0.2.45/docs/bench-results/2026-12-03-qwen4-35b-a3b-1x-v100/README.md",
      text: "单卡 V100 PCIe 16GB、E5-2690 v4、94.3 GiB 主存，Linux。Strata 跑 Qwen4-35B-A3B UD-Q4_K_M，短对话生成 100 个词元，6 次解码中位数为 77.8 tok/s，首字约 0.33 秒。未测回答质量。"
    },
    "v32/qwen4xl": {
      name: "Qwen4 · Q4 XL", short: "75 tok/s", tps: 75, ram: 32,
      url: "https://www.reddit.com/r/LocalLLaMA/comments/1ycnndz/qwen435ba3b_4bit_needs_only_34_gb_of_vram_34_toks/",
      text: "社区 V100 32GB、Xeon W-2155、32GB 主存，llama.cpp 跑 UD-Q4_K_XL。专家全部放在显存时约 75 tok/s，专家放主存且未开专家缓存约 34 tok/s。原机不是 X99 平台。"
    },
    "3060/qwen4iq": {
      name: "Qwen4 · IQ4 XS", short: "36.4 tok/s", tps: 36.4, ram: 32,
      url: "https://www.reddit.com/r/LocalLLM/comments/1yhu332/3640_toks_on_qwen435ba3b_128k_ctx_with_a_3060/",
      text: "3060 12GB 外接 OCuLink、8845HS、32GB 单通道主存，llama.cpp b13001 跑 UD-IQ4_XS。128K 窗口、Q8 KV、MTP 1，约 8K 输入命中缓存时解码 36.4 tok/s。冷提示首字约需 60 秒，排产未计这段等待。"
    },
    "3090/qwen4iq": {
      name: "Qwen4 · IQ4 XS", short: "142 tok/s", tps: 142,
      url: "https://github.com/ianbruton/qwen4-35b-local-setup",
      text: "3090 24GB、7800X3D、30 GiB 可用主存，llama.cpp b13024 + CUDA 12.8。UD-IQ4_XS、128K 窗口、Q8 KV、MTP 2，专家驻留显存，解码约 142 tok/s。"
    },
    "4090/qwen4xl": {
      name: "Qwen4 · Q4 XL", short: "149.6 tok/s", tps: 149.6,
      url: "https://llamaperf.com/report/5e26a1ef-0321-4e6a-b057-3aef937a5cdf",
      text: "租用的 4090 24GB，llama.cpp b12973，UD-Q4_K_XL、32K 窗口，MTP 1 解码 149.6 tok/s，未开 MTP 为 127.6 tok/s。报告为单次记录。"
    },
    "5090/qwen4xl": {
      name: "Qwen4 · Q4 XL", short: "205.3 tok/s", tps: 205.3,
      url: "https://unsloth.ai/docs/models/qwen4",
      text: "Unsloth 在 RTX 5090 32GB 上使用 llama.cpp 的 UD-Q4_K_XL、贪心采样、关闭思考。MTP 1 文案解码 205.3 tok/s，关闭 MTP 为 168.6 tok/s。"
    },
    "mac/qwen4iq": {
      name: "M5 Pro · Qwen4", short: "51 tok/s", tps: 51, ram: 24,
      url: "https://halfpennymac.com/qwen4-35b-a3b-24gb-mac-mini-benchmark",
      text: "M5 Pro Mac mini、24GB 统一内存，llama.cpp b13005，UD-IQ4_XS，查找表按需读 SSD。32K 窗口、未开 MTP，文案热机约 51 tok/s。不同 Apple 芯片差异较大。"
    },
    "4060ti/basalt": {
      name: "Qwen4 · Basalt", short: "65.7 tok/s", tps: 65.7, ram: 32,
      url: "https://github.com/lifeidle/qwen4-35b-a3b-benchmarks/blob/main/assets/community/rtx4060ti-16gb-basalt/README.md",
      text: "4060 Ti 16GB、7800X3D、32GB DDR5，Basalt 0.5.7 社区 Ada 版，UD-Q4_K_XL v3、8K 窗口、INT8 KV，解码 65.7 tok/s。仅供比较，非 llama.cpp 实测。"
    },
    "5060ti/qwen4xl": {
      name: "Qwen4 · Q4 XL", short: "82.2 tok/s", tps: 82.2, ram: 32,
      url: qwenSheet+"#page=16",
      text: "5060 Ti 16GB、i7-13700K、32GB 主存，llama.cpp b13098。UD-Q4_K_XL（3260a77d）、128K 窗口、8 位 KV、MTP 2、9 GiB 专家缓存，两次启动后解码中位数 82.2 tok/s。该版本文件约 36.24 GB。"
    },
    "5060ti/qedit2511": {
      name: "Qwen-Image-Edit-2511", short: "27.19 秒 / 张", seconds: 27.19, reference: 27.19/60,
      url: "https://vramready.com/models/qwen-image-edit/",
      text: "5060 Ti 16GB，Q4_K_M GGUF + Lightning BF16 4 步 LoRA，1024 × 1024 参考图编辑，CFG 1、Euler / simple，实测 27.19 秒/张，显存峰值 15.9 GB。公开记录未列主存容量，批量与多图编辑需重测。"
    },
    "5060ti/ltx25": {
      name: "LTX-2.5 22B Distilled", short: "85 秒 / 5 秒横片", seconds: 85, reference: 85/60, ram: 128,
      url: "https://sobolewski.pro/blog/local-ai-video-generation-dgx-spark",
      text: "5060 Ti 16GB + 128GB 主存，Ubuntu 26.04、ComfyUI 0.45、CUDA 13。LTX-2.5 22B 蒸馏版和 Gemma 4 12B 均为 INT8。官方两阶段图生视频模板，24 fps 含同步音频。热机单任务从入队到输出 MP4，1280 × 704 的 5 秒横片用时 85 秒，704 × 1280 的 8 秒竖片用时 128–152 秒。下方按横片估算。"
    },
    "5060ti/klein": {
      name: "FLUX.2 klein 4B", short: "2.85 秒 / 张", seconds: 2.85, reference: 2.85/60, ram: 32,
      url: "https://vramready.com/benchmarks/",
      text: "5060 Ti 16GB、32GB 主存，ComfyUI 0.25.0，FLUX.2 klein 4B FP8 配 Qwen3 4B FP8 文本编码器。1024 × 1024、4 步文生图，热机三次计时约 2.85 秒/张，预热首张 6.66 秒。编辑和合成需要另测。"
    },
    "3060/qimage21": {
      name: "Qwen-Image 2.1", short: "87.1 秒 / 张", reference: 87.1/60,
      url: imageSheet,
      text: "3060 12GB，ComfyUI 的 Qwen-Image-2.1-Turbo 配 9B 提示词增强器，1024 × 1024、8 步，中位数 87.1 秒。仅供非商业研究评估。"
    },
    "v32/flash": {
      name: "Qwen3.8 Flash", short: "15.8 tok/s", tps: 15.8,
      url: "https://github.com/Niko1221/Strata/issues/617",
      text: "V100 PCIe 32GB、双路 E5-2696 v3、128GB 主存，Windows。Strata 0.1.38、IQ3_XXS、KV 卸载到主存，长文生成 1,492 个词元时约 15.8 tok/s。不同模型和长度不能直接横比。"
    },
    "5060ti/voice3": {
      name: "CosyVoice3", short: "250 秒合成 133 秒", seconds: 250/133,
      url: "https://www.tonyisstark.com/4660.html",
      text: "5060 Ti 16GB，CosyVoice3 0.5B 社区整合包预热后 250 秒合成 133 秒语音。按比例折算每小时约 31.9 分钟配音，长段分句和换音色会改变速度。"
    },
    "5060ti/wan22": {
      name: "Wan2.2 5B", short: "约 515 秒 / 5 秒", reference: 515.1/60,
      url: "https://vramready.com/benchmarks/",
      text: "5060 Ti 16GB，Wan2.2 TI2V 5B，1280 × 704、121 帧、24 fps，20 步。热机生成约 5 秒画面用时 515.1 秒。"
    },
    "5060ti/zimage": {
      name: "Z-Image-Turbo", short: "11 秒 / 张", reference: 11/60,
      url: "https://vramready.com/benchmarks/",
      text: "5060 Ti 16GB，Z-Image-Turbo BF16，1024 × 1024，8 步，热机约 11 秒一张。"
    },
    "3090/pi": {
      name: "H3 · pi-H3", short: "18 秒 / 5.17 秒",
      url: "https://github.com/yanbangqing-beep/h3-3090-bench",
      text: "3090 24GB，pi-H3 1.5 两步蒸馏与 Spark 稀疏注意力，544 × 960，5.17 秒片段热机 18 秒、冷机 36 秒。这是独立加速方案，与基础版和 FastH3 的步骤、画质不同。"
    },
    "4090/wan22": {
      name: "Wan2.2 5B", short: "约 161 秒 / 5 秒", reference: 2.68,
      url: "https://ki-blog.de/lokale-ki/praxistest-video-lokal",
      text: "4090 24GB，Wan2.2 TI2V 5B，1280 × 704、121 帧、24 fps，20 步。热机生成约 5 秒画面中位耗时 2.68 分钟。"
    },
    "cpu/small": {
      name: "Whisper small", short: "约 7 秒转 11 秒",
      url: "https://github.com/ggml-org/whisper.cpp/issues/3304",
      text: "社区 i5-8250U 笔记本，whisper.cpp 转写 11 秒英文 JFK 样本约需 7 秒。短样本包含启动，不代表中文长录音。"
    },
    "5060/qwen9": {
      name: "Qwen3.5 9B", short: "70.8 tok/s", tps: 70.8,
      url: "https://ryugyosoft-max.github.io/llama.cpp/a770.html",
      text: "桌面版 5060，Windows 11，PrismML 的 llama.cpp 分支，Q4_K_M，TG128 三次平均解码 70.8 tok/s。与其他显卡的测试环境不同。"
    }
  };
  for (const [id,tps,ram] of [["v16",46.8,32],["3060",66.7,123],["4060",40.7,32],["5060",46,32]]) {
    benchmark[id+"/qwen4xl"] = {
      name: "Qwen4 · Q4 XL", short: tps+" tok/s", tps, ram, url:qwenSheet,
      text: `Weights & Wonders 使用 ${id==="v16"?"V100 16GB":profile(id).name}、${ram}GB 主存，llama.cpp b12973，UD-Q4_K_XL（742bc191）、32K 窗口、16 位 KV。调优后解码 ${tps} tok/s。原测试文件约 36.24 GB，与 5060 Ti 的文件版本和窗口不同。`
    };
  }
  for (const [id,seconds,other] of [["3060",6.7,10.4],["3090",2.5,4]]) {
    benchmark[id+"/klein"] = {
      name: "FLUX.2 klein 4B", short: seconds+" 秒 / 张", seconds, reference:seconds/60, url:imageSheet,
      text: `${profile(id).name}，ComfyUI 0.46.0，FLUX.2 klein 4B BF16。1024 × 1024、4 步，提示已编码，预热后三次中位数 ${seconds} 秒/张。新提示和多参考图编辑另测。`
    };
    benchmark[id+"/klein3"] = {
      name: "FLUX 3 Klein", short: other+" 秒 / 张", url:imageSheet,
      text: `${profile(id).name}，FLUX 3 Image Klein INT8，1024 × 1024，热机约 ${other} 秒/张。该测试为 15 步，未加载提示词增强器，不能直接套用到完整的 16 步模板。`
    };
  }
  for (const [id,tps] of Object.entries({"3060":55.28,"4060":45.62,"4060ti":48.3,"5060ti":70.02,"3090":122.08,"4090":141.55,"5090":220.46})) {
    benchmark[id+"/qwen9"] = {
      name: "Qwen3.5 9B", short: tps+" tok/s", tps, url: "https://quantized.uk/benchmarks/",
      text: `Qwen3.5-9B Q4_K_M，llama.cpp CUDA，空上下文 TG128，解码 ${tps} tok/s，不含提示处理。${attribution}`
    };
  }
  for (const [id,seconds] of Object.entries({"3060":20.75,"5060ti":11.34,"3090":8.28,"5090":4.84})) {
    benchmark[id+"/xl"] = {
      name: "SDXL 30 步", short: seconds + " 秒 / 张", seconds,
      url: "https://computingforgeeks.com/best-gpu-for-stable-diffusion-comfyui/",
      text: `ComfyUI · SDXL，1024 × 1024、30 步，加载后三张均值 ${seconds} 秒/张。未注明是否 Base 1.0。${id === "5090" ? "该卡限功耗 450W。" : ""}`
    };
  }
  for (const [model,time] of [["small",10.77],["turbo",9.09]]) {
    benchmark["4090/"+model] = {
      name: model === "small" ? "Whisper small" : "Whisper turbo", short: time+" 秒转 10 分钟",
      url:"https://computingforgeeks.com/whisper-cpp-linux-cuda/",
      text: `4090 24GB，whisper.cpp CUDA、8 线程，${model==="small"?"small 多语":"large-v3-turbo Q8_0"} 转写 10 分钟英文有声书用时 ${time} 秒，不含校对。`
    };
  }
  // Comparisons label alternate workloads explicitly. Never substitute these for cost inputs.
  function example(id,model,task) {
    const alternatives = {video:["fasth3","pi","wan22"],image:["klein","zimage","xl"],voice:["small","voice3"]};
    for (const key of [model,...(alternatives[task] || []),"qwen4","qwen4iq","qwen4xl","basalt","gemma4","flash","qwen9","small"]) {
      const entry = benchmark[id+"/"+key];
      if (entry) return { ...entry, alternate: key !== model || (task==="vision" && !!entry.textOnly) };
    }
    return null;
  }
  return {host, profile, platform, priceNote, exclusions, costRefs, gpuLink, llmSource, attribution, benchmark, example, number, yuan, range};
})();
if (typeof module !== "undefined") module.exports = localCapacity;
