/**
 * Minimal page title/subtitle i18n for plan pages without full EN dict.
 * Load after plan-nav.js
 */
(function () {
  var META = {
    "model-plan.html": {
      zh: { h1: "AI 模型选型横评", sub: "本机试跑千问 4，云端对照 Qwen4-Max、MiniMax M4 和 GLM-5.4。旧榜单按原测试日期保留。" },
      en: { h1: "AI Model Selection Guide", sub: "Compare local Qwen4 with Qwen4-Max, MiniMax M4 and GLM-5.4 in the cloud. Earlier rankings retain their original dates." },
    },
    "local-model-plan.html": {
      zh: { h1: "本地模型横评", sub: "按任务与内存选模型，比较 Qwen4 等原版和 Abliterated / Uncensored 社区版，查看文件大小、实测速率与整机预算。" },
      en: { h1: "Local Model Guide", sub: "Compare original and Abliterated / Uncensored models by task and memory, then check file sizes, measured speeds and build costs." },
    },
    "edge-model-plan.html": {
      zh: { h1: "端侧模型", sub: "手机 / 边缘设备上跑 LLM：OlliteRT、Gemma 4 E2B、MiniCPM5 等；电脑本地请看本地模型页。" },
      en: { h1: "On-device Models", sub: "Phone / edge LLMs: OlliteRT, Gemma 4 E2B, MiniCPM5. Desktop GGUF lives on the Local Models page." },
    },
    "decision-model-plan.html": {
      zh: { h1: "决策模型", sub: "MOBIUS-1 Flash、Jev 与 Laya，试跑业务分类和文案核验。" },
      en: { h1: "Decision Models", sub: "Test order routing and copy review with MOBIUS-1 Flash, and compare Jev and Laya." },
    },
    "low-filter-api-plan.html": {
      zh: { h1: "低过滤云 API", sub: "Abliterated 推理 API + Strix 审计模型档位：Flash 快扫 ≠ 深扫最强。" },
      en: { h1: "Low-filter Cloud APIs", sub: "Abliterated APIs + Strix model tiers — Flash is cheap scan, not deep-scan best." },
    },
    "hardware-plan.html": {
      zh: { h1: "🕶️ AI Hardware Plan 硬件横评", sub: "AI硬件产品一站式对比：价格、功能、特性、场景推荐，帮你选出最值得入手的AI硬件。" },
      en: { h1: "🕶️ AI Hardware Comparison", sub: "Compare AI glasses, phones, PCs, and earbuds — price, features, and use-case picks." },
    },
    "ai-factory-plan.html": {
      zh: { h1: "🏭 AI 造物计划", sub: "10x / 100x / 1000x 三档造物路径：设计→打样→上架，工具与成本实测。" },
      en: { h1: "🏭 AI Factory Plan", sub: "10x / 100x / 1000x paths from design to listing — tools and costs verified." },
    },
    "skill-plan.html": {
      zh: { h1: "⚡ AI Skill 最佳实践", sub: "先用起来 > 再选好 > 最后才写 — 一条命令装完三大必装合集，立刻享受生产级 AI 编程" },
      en: { h1: "⚡ AI Skill Best Practices", sub: "Use first, curate second, author last — one-command installs for production AI coding." },
    },
  };

  var page = location.pathname.split("/").pop() || "";
  var pack = META[page];
  if (!pack) return;

  function apply(lang) {
    var d = pack[lang === "en" ? "en" : "zh"] || pack.zh;
    var h1 = document.querySelector(".cp-wrap > h1");
    var sub = document.querySelector(".cp-wrap > .cp-subtitle, .cp-wrap > p.cp-subtitle");
    if (h1 && d.h1) h1.textContent = d.h1;
    if (sub && d.sub) sub.textContent = d.sub;
  }

  function getLang() {
    try {
      return localStorage.getItem("ainav-lang") === "en" ? "en" : "zh";
    } catch (e) {
      return "zh";
    }
  }

  apply(getLang());
  document.addEventListener("ainav-lang-change", function (e) {
    apply((e.detail && e.detail.lang) || getLang());
  });
})();
