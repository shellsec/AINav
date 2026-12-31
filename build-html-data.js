/**
 * 从 site-data.json 读取分类与工具数据，生成 index.html 与 ai-encyclopedia-2026.html（源自 Full_AI_Encyclopedia_Final_Verified_2026.md）。
 * 数据源 site-data.json 可由社区协作维护，不再依赖上游 bundle。
 * 可选 category-order.json：顶层与子分组分类顺序。
 * 可选 daily-tools.json：替换「热门工具」为日常自用清单。
 * 可选 nav-extensions.json：合并扩展大类（API 聚合、MCP、RAG 等）。
 * 可选 append-leaf-tools.json：向某分组下的叶子分类追加条目。
 * 图标本地化: node download-icons.mjs 后再运行本脚本。
 */
const fs = require("fs");
const path = require("path");
const { loadEncyclopediaFullTable, ENCYCLOPEDIA_MD_PRIMARY } = require("./full-ai-encyclopedia.js");
const {
  buildSubpageNav,
  buildHomeTopPlansHtml,
  buildSitemapXml,
  buildLegalFooterLinks,
  syncPlanNavJs,
} = require("./subpage-nav-html.js");
const { buildToolPages } = require("./scripts/build-tool-pages.js");
const localCatalog = require("./local-ai-data.js");
const hardware = require("./local-hardware-data.js");
const ROOT = __dirname;
syncPlanNavJs();
const siteDataPath = path.join(ROOT, "site-data.json");
if (!fs.existsSync(siteDataPath)) {
  console.error("缺少 site-data.json，请先准备工具数据文件");
  process.exit(1);
}
const siteDataRaw = JSON.parse(fs.readFileSync(siteDataPath, "utf8"));

let tools = siteDataRaw.tools || {};
let tree = siteDataRaw.menus || [];

function slugify(str) {
  return str
    .replace(/\s+/g, "-")
    .replace(/[（）()]/g, "")
    .replace(/[^\w\u4e00-\u9fff-]/g, "")
    .slice(0, 48) || "sec";
}

// Build titleToTool lookup from tools
const titleToTool = {};
for (const [key, t] of Object.entries(tools)) {
  titleToTool[t.title] = { key, ...t };
  titleToTool[key] = { key, ...t };
}

/** 可选 daily-tools.json：将「热门工具」等分类替换为自用日常清单（删文件即恢复包内默认） */
const dailyPath = path.join(ROOT, "daily-tools.json");
if (fs.existsSync(dailyPath)) {
  try {
    const daily = JSON.parse(fs.readFileSync(dailyPath, "utf8"));
    const mode = daily.mode && String(daily.mode);
    const matchName =
      (daily.matchName && String(daily.matchName).trim()) || "热门工具";
    if (mode === "replace-hot" && Array.isArray(daily.items) && daily.items.length) {
      const normalized = daily.items
        .filter((t) => t && t.title && t.link)
        .map((t, i) => ({
          key: `daily-${i}`,
          title: String(t.title).trim(),
          subtitle: t.subtitle != null ? String(t.subtitle) : "",
          avatar: t.avatar != null ? String(t.avatar) : "",
          link: String(t.link).trim(),
          path: t.path != null ? String(t.path) : "",
          added: t.added != null ? String(t.added) : "",
        }));
      const hot = tree.find((n) => n.type === "leaf" && n.name === matchName);
      if (hot) {
        hot.tools = normalized;
        console.log(`daily-tools.json: 已替换「${matchName}」`, normalized.length, "条");
      } else {
        console.warn(`daily-tools.json: 未找到「${matchName}」分类，跳过替换`);
      }
    }
  } catch (e) {
    console.error("daily-tools.json:", e.message);
  }
}

const extFile = path.join(ROOT, "nav-extensions.json");
if (fs.existsSync(extFile)) {
  try {
    const ext = JSON.parse(fs.readFileSync(extFile, "utf8"));
    let added = 0;
    let merged = 0;
    for (const cat of ext.categories || []) {
      const name = cat.name && String(cat.name).trim();
      if (!name) continue;
      const list = (cat.tools || []).filter((t) => t && t.title && t.link);
      if (!list.length) continue;
      const toolsNorm = list.map((t, i) => ({
        key: `ext-${slugify(name)}-${i}`,
        title: String(t.title).trim(),
        subtitle: t.subtitle != null ? String(t.subtitle) : "",
        avatar: t.avatar != null ? String(t.avatar) : "",
        link: String(t.link).trim(),
        path: t.path != null ? String(t.path) : "",
        added: t.added != null ? String(t.added) : "",
      }));
      const idRaw = cat.id && String(cat.id).trim();
      const catId = idRaw ? slugify(idRaw) : slugify(name + "-扩展");
      const existing = tree.find(
        (n) => n.type === "leaf" && (n.id === catId || n.name === name)
      );
      if (existing && Array.isArray(existing.tools)) {
        const byLink = new Map(
          existing.tools.filter((t) => t && t.link).map((t) => [String(t.link).trim(), t])
        );
        const byTitle = new Map(
          existing.tools.filter((t) => t && t.title).map((t) => [String(t.title).trim(), t])
        );
        for (const t of toolsNorm) {
          const prev = byTitle.get(t.title) || byLink.get(t.link);
          if (prev) {
            if (prev.link !== t.link) {
              byLink.delete(String(prev.link).trim());
              prev.link = t.link;
              byLink.set(t.link, prev);
            }
            prev.title = t.title;
            prev.subtitle = t.subtitle;
            if (t.avatar) prev.avatar = t.avatar;
            if (t.path) prev.path = t.path;
            if (t.added) prev.added = t.added;
            byTitle.set(t.title, prev);
          } else {
            existing.tools.push(t);
            byLink.set(t.link, t);
            byTitle.set(t.title, t);
          }
        }
        merged++;
      } else {
        tree.push({
          type: "leaf",
          name,
          id: catId,
          tools: toolsNorm,
        });
        added++;
      }
    }
    if (added || merged) {
      console.log(
        "nav-extensions.json:",
        added,
        "个扩展分类,",
        merged,
        "个已合并到现有分类"
      );
    }
  } catch (e) {
    console.error("nav-extensions.json 解析失败:", e.message);
  }
}

/** 可选 category-order.json：调整顶层分类顺序；可选 childrenOrder 调整分组内子类顺序 */
function reorderTopLevel(nodes, seq) {
  if (!Array.isArray(seq) || !seq.length) return nodes;
  const list = seq.map((x) => String(x).trim()).filter(Boolean);
  const used = new Set();
  const byKey = new Map();
  for (const n of nodes) {
    if (n.id) byKey.set(n.id, n);
    if (n.name) byKey.set(n.name, n);
  }
  const next = [];
  for (const key of list) {
    const n = byKey.get(key);
    if (n && !used.has(n)) {
      next.push(n);
      used.add(n);
    }
  }
  for (const n of nodes) {
    if (!used.has(n)) next.push(n);
  }
  return next;
}

/** 向 bundle 里已有「分组 → 叶子分类」追加工具（用于上游无独立子类时并入如「常用工具」） */
function appendToolsToLeaf(tree, groupName, leafName, extraTools) {
  const g = tree.find((n) => n.type === "group" && n.name === groupName);
  if (!g || !Array.isArray(g.children)) return false;
  const leaf = g.children.find((c) => c.type === "leaf" && c.name === leafName);
  if (!leaf || !Array.isArray(leaf.tools)) return false;
  const seen = new Set(leaf.tools.map((t) => t && t.link).filter(Boolean));
  let n = 0;
  for (const t of extraTools) {
    if (!t || !t.title || !t.link) continue;
    const link = String(t.link).trim();
    if (seen.has(link)) continue;
    seen.add(link);
    leaf.tools.push({
      key: `extra-${slugify(String(t.title).trim())}-${leaf.tools.length}`,
      title: String(t.title).trim(),
      subtitle: t.subtitle != null ? String(t.subtitle) : "",
      avatar: t.avatar != null ? String(t.avatar) : "",
      link,
      path: t.path != null ? String(t.path) : "",
      added: t.added != null ? String(t.added) : "",
    });
    n++;
  }
  return n > 0;
}

function reorderChildren(parent, seq) {
  if (!parent || parent.type !== "group" || !Array.isArray(parent.children)) return;
  if (!Array.isArray(seq) || !seq.length) return;
  const list = seq.map((x) => String(x).trim()).filter(Boolean);
  const used = new Set();
  const byKey = new Map();
  for (const c of parent.children) {
    if (c.id) byKey.set(c.id, c);
    if (c.name) byKey.set(c.name, c);
  }
  const next = [];
  for (const key of list) {
    const c = byKey.get(key);
    if (c && !used.has(c)) {
      next.push(c);
      used.add(c);
    }
  }
  for (const c of parent.children) {
    if (!used.has(c)) next.push(c);
  }
  parent.children = next;
}

const orderPath = path.join(ROOT, "category-order.json");
if (fs.existsSync(orderPath)) {
  try {
    const ord = JSON.parse(fs.readFileSync(orderPath, "utf8"));
    const seq = ord.topLevel || ord.order;
    if (Array.isArray(seq) && seq.length) {
      tree = reorderTopLevel(tree, seq);
      console.log("category-order.json: 已重排顶层分类");
    }
    const nested = ord.childrenOrder || ord.nested;
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      let n = 0;
      for (const [parentName, childSeq] of Object.entries(nested)) {
        const p = tree.find(
          (node) => node.type === "group" && node.name === parentName
        );
        if (p && Array.isArray(childSeq)) {
          reorderChildren(p, childSeq);
          n++;
        }
      }
      if (n) console.log("category-order.json: 已调整", n, "个分组内顺序");
    }
  } catch (e) {
    console.error("category-order.json:", e.message);
  }
}

const appendLeafPath = path.join(ROOT, "append-leaf-tools.json");
if (fs.existsSync(appendLeafPath)) {
  try {
    const raw = JSON.parse(fs.readFileSync(appendLeafPath, "utf8"));
    const blocks = Array.isArray(raw.blocks) ? raw.blocks : [];
    for (const b of blocks) {
      const groupName = b.group && String(b.group).trim();
      const leafName = b.leaf && String(b.leaf).trim();
      const list = Array.isArray(b.tools) ? b.tools : [];
      if (!groupName || !leafName || !list.length) continue;
      const g = tree.find((n) => n.type === "group" && n.name === groupName);
      if (!g || !Array.isArray(g.children)) {
        console.warn(`append-leaf-tools.json: 未找到分组「${groupName}」，跳过`);
        continue;
      }
      const leaf = g.children.find((c) => c.type === "leaf" && c.name === leafName);
      if (!leaf || !Array.isArray(leaf.tools)) {
        console.warn(`append-leaf-tools.json: 未找到「${groupName}」/「${leafName}」，跳过`);
        continue;
      }
      if (appendToolsToLeaf(tree, groupName, leafName, list)) {
        console.log(`append-leaf-tools.json: 已向「${groupName}/${leafName}」追加条目`);
      }
    }
  } catch (e) {
    console.error("append-leaf-tools.json:", e.message);
  }
}

// The menus are written back to site-data.json. Replace only our generated rows
// so edits, moves and removals in the guide survive repeated offline builds.
const menuLeaves = tree.flatMap(n => n.children || [n]);
const localSections = {
  inference: "ext-local-infer", server: "ext-local-infer", agent: "ext-agent-workflow",
  knowledge: "ext-ai-knowledge", docs: "文档工具-1", voice: "ext-voice-realtime", media: "常用工具-1",
  video: "AI-视频工具-0", text: "AI-开源模型-0", code: "AI-开源模型-0", image: "常用工具-1",
  vision: "AI-开源模型-0", search: "ext-rag-vector",
};
const presets = {
  ltx25: ["5060ti", "LTX 2.5 LTX2.5 Lightricks 图生视频 图生有声视频 I2V 同步音频 5060 Ti 16G 128G", 128],
  qedit2511: ["5060ti", "Qwen Image Edit 2511 千问改图 图片编辑 参考图编辑 商品换背景 换景 Lightning GGUF 5060 Ti 16G", 64],
  cpm2heretic: ["cpu", "MiniCPM5 2B Heretic abliterated Abiray CPU 128G 差评转工单 客诉整理", 128],
  gemmaheretic: ["5060ti", "Gemma4 E4B Heretic abliterated spale04 5060 Ti 16G 游戏对白汉化 台词翻译"],
  cpm15fit: ["5060ti", "MiniCPM5 15B A2.5B FIT abliterated SC117 5060 Ti 16G 访谈剪辑标注 字幕"],
  musehui: ["3090", "Muse Glimmer 1.5 30B Huihui abliterated 3090 24G 商单图文审稿 核查清单"],
  q4hui: ["v16", "千问4 Qwen 4 35B A3B Huihui abliterated X99 V100 16GB 128G 离线研究 悬疑短剧分镜", 128],
  q4spell: ["3090", "千问4 Qwen 4 35B A3B Spellbreak uncensored 偏好训练 3090 24G 128G 品牌合作纪要 授权", 128],
  qwen4xl: ["5060ti", "千问4 千问 4 Qwen 4 5060 Ti 16GB llama.cpp"],
  qwen4iq: ["3060", "千问4 千问 4 Qwen 4 3060 12G GGUF"],
  qwen4vl: ["5060ti", "千问4 千问 4 Qwen 4 多模态 视觉 图片理解"],
  gemma4: ["cpu", "Gemma 4 E4B 轻量 多模态"],
  klein: ["3060", "FLUX.2 klein 3060 12G 本地生图"],
  klein3: ["5060ti", "FLUX 3 图片编辑"],
  qimage21: ["3060", "Qwen Image 千问 生图 研究"],
  qwen4: ["v16", "X99 V100 16GB 128G Strata"],
  flash: ["v32", "X99 V100 32GB 128G Strata"],
  h3: ["5060ti", "MiniMaxH3 minmaxh3 海螺 5060 16G 5060ti"],
  fasth3: ["5060ti", "MiniMaxH3 minmaxh3 海螺 5060 16G 5060ti"],
  wan22: ["3060", "3060 12G 低显存"], wan21: ["3060", "3060 12G 低显存"],
  gpt120: ["v32", "128G"], small: ["cpu", "无独显"],
};
const modelCards = hardware.models.map(m => {
  const [gpu, aliases, ram] = presets[m.id] || ["5060ti", ""];
  const category = m.tasks[0];
  const runtime = localCatalog.tools.find(t => t.id === m.tool).title;
  return {
    id: "model-" + m.id, category, title: m.name, link: m.weights || m.url, added: m.community || m.trial ? "2026-12-30" : "2026-12-29",
    subtitle: [hardware.tasks[category].name, m.spec, runtime].join(" · "),
    en: "Local " + ({ video: "video generation", text: "writing", code: "coding", image: "image generation",
      vision: "image understanding", voice: "transcription", search: "embeddings" })[category] + " with " + runtime,
    keywords: aliases + (m.community ? " 低拒答 减少误拒 社区版 GGUF" : "") + " 硬件搭配 " + m.tasks.map(k => hardware.tasks[k].name).join(" "),
    href: "local-hardware.html?gpu=" + gpu + (ram ? "&ram=" + ram : "") + "&model=" + m.id
  };
});
const menuLinks = new Set();
for (const leaf of menuLeaves) {
  leaf.tools = leaf.tools.filter(t => !t.key?.startsWith("local-ai-"));
  for (const t of leaf.tools) menuLinks.add(normalizeHintLink(t.link));
}
const localByUrl = new Map();
for (const t of [...localCatalog.tools, ...modelCards]) {
  const link = t.link || "https://github.com/" + t.repo;
  const url = normalizeHintLink(link);
  if (localByUrl.has(url)) throw new Error("本地部署入口重复 " + url);
  localByUrl.set(url, t);
  if (menuLinks.has(url)) continue;
  const leaf = menuLeaves.find(n => n.id === localSections[t.category]);
  if (!leaf) throw new Error("缺少本地部署工具分类 " + t.category);
  leaf.tools.push({ key: "local-ai-" + t.id, title: t.title, subtitle: t.subtitle, link, added: t.added });
  menuLinks.add(url);
}

const generatedAt = new Date().toISOString();
const generatedAtLabel = new Date(generatedAt).toLocaleString("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});
const toolCount = menuLinks.size;
console.log("menus top", tree.length, "unique links", toolCount);
const toolCountLabel = `${Math.floor(toolCount / 10) * 10}+`;

const manifestPath = path.join(ROOT, "icons", "manifest.json");
let iconManifest = {};
if (fs.existsSync(manifestPath)) {
  try {
    iconManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch {
    iconManifest = {};
  }
}

function iconSrc(avatar) {
  if (!avatar) return "";
  const src = iconManifest[avatar] || avatar;
  if (/^https?:\/\//.test(src)) return src;
  const local = src.replace(/^\//, "");
  return fs.existsSync(path.join(ROOT, local)) ? local : "";
}

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalizeHintLink(link) {
  try {
    const u = new URL(link);
    if (u.hostname === "kimi.moonshot.cn" && u.pathname === "/") return "https://www.kimi.com";
    return u.origin + u.pathname.replace(/\/+$/, "");
  } catch {
    return String(link || "").replace(/\/+$/, "");
  }
}

/** link → free-tier-hints entry（构建期给卡片打免费档标签） */
const pricingHintMap = {};
try {
  const hintsRaw = JSON.parse(fs.readFileSync(path.join(ROOT, "free-tier-hints.json"), "utf8"));
  for (const [rawLink, data] of Object.entries(hintsRaw)) {
    if (rawLink === "_readme" || !data) continue;
    pricingHintMap[normalizeHintLink(rawLink)] = data;
  }
} catch (e) {
  /* optional */
}

/** Map Chinese category name → i18n key for data-i18n attribute */
const catI18nMap = {
  "热门工具": "catHotTools",
  "AI 聊天对话": "catAIChat",
  "AI 搜索工具": "catAISearch",
  "AI 办公工具": "catAIOffice",
  "AI 求职招聘": "catAIJobHunting",
  "简历工具": "catResumeTools",
  "面试助手": "catInterviewAI",
  "效率提升": "catEfficiency",
  "文档工具": "catDocTools",
  "办公会议": "catOfficeMeeting",
  "Excel表格": "catExcel",
  "幻灯片(PPT)": "catPPT",
  "思维导图": "catMindMap",
  "AI 写作工具": "catAIWriting",
  "AI 编程工具": "catAICoding",
  "AI 图像工具": "catAIImage",
  "常用工具": "catCommonTools",
  "背景移除": "catBgRemove",
  "人物抹除": "catPersonRemove",
  "AI 视频工具": "catAIVideo",
  "AI 音频工具": "catAIAudio",
  "AI 音乐 · 唱歌与配乐": "catAIMusic",
  "AI 设计工具": "catAIDesign",
  "前端 UI · AI 3D 与视觉设计": "catUI3D",
  "AI 翻译工具": "catAITranslation",
  "AI 指令提示": "catAIPrompts",
  "AI 内容检测": "catAIDetection",
  "AI 法律助手": "catAILaw",
  "AI 经典书籍": "catAIBooks",
  "AI 开源模型": "catAIModels",
  "AI 学习网站": "catAILearning",
  "AI 开发框架": "catAIFramework",
  "AI 模型 API · 路由聚合 · 推理云": "catAPIRouter",
  "AI 智能体 · 工作流与自动化": "catAgentWorkflow",
  "AI 场景 · 用例与最佳实践": "catAIUsecases",
  "LLM 网关 · 代理 · SDK 与可观测": "catLLMGateway",
  "MCP · 模型上下文协议与工具生态": "catMCP",
  "RAG · 向量库与检索基建": "catRAG",
  "AI 知识库 · 笔记与企业检索": "catAIKnowledge",
  "本地与私有化 · 推理引擎": "catLocalInfer",
  "浏览器自动化 · 电脑操控": "catBrowserAuto",
  "语音 · TTS/ASR 与实时多模态": "catVoiceRealtime",
  "AI 会议与语音纪要": "catAIMeeting",
  "数据 · 微调 · 合成与评测": "catDataTrain",
  "论文 · 资讯 · 榜单与评测": "catPaperRanking",
  "终端与 CLI 上的 AI": "catCLI",
  "Token 优化 · Cursor / Claude Code / Codex": "catTokenOpt",
  "Agent 记忆 · 长期上下文与状态管理": "catAgentMemory",
  "AI 视频生成 · 动效与数字人": "catAIVideo",
  "AI 科研 · 学术搜索与自动化": "catAIResearch",
  "AI 浏览器与新形态": "catAIBrowser",
  "硬件 · 边缘推理与跑分": "catEdgeHardware",
  "AI 合规与标准": "catCompliance",
  "网络工具 · 隐私与安全": "catNetPrivacy",
  "GEO / AEO · AI 搜索优化": "catGEO",
  "临时邮箱 · 匿名收件": "catTempEmail",
  "接码 · 短信验证与虚拟号": "catSMSVerify",
  "AI 经典书籍与教材": "catAIBooksExt",
  "AI 榜单 · 产品与工具排行": "catAIRankings",
  "AI Skill · 提示技能与工具市场": "catAISkillHub",
};

function catI18nAttr(name) {
  const key = catI18nMap[name];
  return key ? ` data-i18n="${key}"` : "";
}

function siteDetailUrl(detailPath) {
  if (!detailPath) return "";
  // 本地化后不再提供上游站内详情页链接
  return "";
}

function isHttpUrlForEncyclopedia(s) {
  const t = String(s || "").trim();
  return (t.startsWith("http://") || t.startsWith("https://")) && t.length > 10;
}

function isTemplateRow(cells) {
  const joined = cells.join(" ");
  return joined.includes("中规中矩的 AI 工具") || joined.includes("调研效率翻倍，无广告搜索首选") || joined.includes("信息待核实，请以官网实际为准") || joined.includes("具体能力待核实");
}
function hasBadLink(url) {
  if (!url) return false;
  const t = url.trim();
  if (!t.startsWith("http://") && !t.startsWith("https://")) return false;
  // extract host portion between :// and first /
  const hostMatch = t.match(/^https?:\/\/([^/]+)/);
  if (!hostMatch) return false;
  const host = hostMatch[1];
  // check for non-ASCII characters (IDN domain names like 通义千问.com are invalid as clickable links)
  if (/[^\x00-\x7F]/.test(host)) return true;
  // check for invalid characters like · (middle dot) in host
  if (/[·\s]/.test(host)) return true;
  return false;
}
function buildAiEncyclopediaPage() {
  const tab = loadEncyclopediaFullTable(ROOT);
  const PRODUCT_I = 1;
  if (tab.missing || !tab.rows.length) {
    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <link rel="stylesheet" href="site-mobile.css">
  <title>百科 — 缺少源文件</title>
</head>
<body style="font-family:system-ui,sans-serif;padding:1.5rem">
  <p>未找到 <code>${esc(ENCYCLOPEDIA_MD_PRIMARY)}</code>，无法生成本页。</p>
  <p><a href="index.html">返回首页</a></p>
</body>
</html>`;
  }
  const OFFICIAL_I = tab.headers.indexOf("官方链接");
  const UPDATE_I = tab.headers.indexOf("更新");
  const hideOfficial = OFFICIAL_I >= 0;
  const hideUpdate = UPDATE_I >= 0;
  const thead = tab.headers
    .filter((_, i) => !(hideOfficial && i === OFFICIAL_I) && !(hideUpdate && i === UPDATE_I))
    .map((h) => `<th>${esc(h)}</th>`)
    .join("\n");

  // filter out rows with bad links
  const validRows = tab.rows.filter((cells) => {
    const official = hideOfficial ? cells[OFFICIAL_I] || "" : "";
    return !hasBadLink(official.trim());
  });

  // collect categories, stats
  const catSet = new Set();
  let templateCount = 0, totalCount = validRows.length;
  validRows.forEach((cells) => { if (cells[0]) catSet.add(cells[0]); });
  const categories = [...catSet];

  const catAnchors = ["", ...categories].map((c) => {
    return `<button class="ec-cat-chip" data-category="${esc(c)}" type="button" aria-pressed="${!c}">${esc(c || "全部分类")}</button>`;
  }).join("");

  // interleave rows with category headings
  const catRowMap = {};
  categories.forEach(c => { catRowMap[c] = []; });
  validRows.forEach((cells) => {
    const cat = cells[0] || "";
    const official = hideOfficial ? cells[OFFICIAL_I] || "" : "";
    const product = cells[PRODUCT_I] || "";
    const isTpl = isTemplateRow(cells);
    const rowClasses = [];
    if (isTpl) {
      templateCount++;
      rowClasses.push("ec-template");
    }
    const searchText = cells
      .filter((_, idx) => !(hideOfficial && idx === OFFICIAL_I) && !(hideUpdate && idx === UPDATE_I))
      .join(" ")
      .toLowerCase();
    const tds = cells
      .map((cell, idx) => {
        if (hideOfficial && idx === OFFICIAL_I) return null;
        if (hideUpdate && idx === UPDATE_I) return null;
        if (idx === PRODUCT_I && isHttpUrlForEncyclopedia(official)) {
          return `<td class="ec-name"><a href="${esc(official.trim())}" target="_blank" rel="noopener noreferrer">${esc(product)}</a></td>`;
        }
        return `<td>${esc(cell)}</td>`;
      })
      .filter(Boolean)
      .join("");
    if (catRowMap[cat]) {
      const freeAttr = (cells[2] || "").includes("完全免费") ? " data-free" : "";
      catRowMap[cat].push(`<tr data-cat="${esc(cat)}" data-title="${esc(product)}" data-search="${esc(searchText)}"${freeAttr} class="${rowClasses.join(" ")}">${tds}</tr>`);
    }
  });
  const groupedRows = categories.map((c) => {
    const id = "cat-" + c.replace(/[^a-zA-Z0-9\u4e00-\u9fff]/g, "-").replace(/-+/g, "-");
    const count = (catRowMap[c] || []).length;
    return `<tr class="ec-cat-heading" id="${esc(id)}"><td colspan="${tab.nCol - Number(hideOfficial) - Number(hideUpdate)}"><span>${esc(c)} (${count})</span></td></tr>\n${(catRowMap[c] || []).join("\n")}`;
  }).join("\n");

  const freeCount = validRows.filter(r => (r[2] || "").includes("完全免费")).length;
  const dynamicTitle = tab.title.replace(/\d+\s*条/, totalCount + " 条");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <link rel="stylesheet" href="site-mobile.css">
  <title>${esc(dynamicTitle)} — 网页版</title>
  <meta name="description" content="AINav 百科收录 ${totalCount} 条 AI 工具资料，含免费额度、产品分类与官网链接，支持搜索与筛选。">
  <link rel="canonical" href="https://aiv123.com/ai-encyclopedia-2026.html">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(dynamicTitle)}">
  <meta property="og:description" content="${totalCount} 条 AI 工具百科资料，含免费额度、产品分类与官网链接。">
  <meta property="og:url" content="https://aiv123.com/ai-encyclopedia-2026.html">
  <meta property="og:site_name" content="AINav">
  <meta name="twitter:card" content="summary">
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect rx='18' width='100' height='100' fill='%230969da'/><text x='50' y='72' font-size='60' text-anchor='middle' fill='white' font-family='system-ui' font-weight='700'>AI</text></svg>">
  <!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-2B8FBWRX4N"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-2B8FBWRX4N');
</script>
<!-- Google AdSense -->
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6321431447511882" crossorigin="anonymous"></script>
<!-- End Google AdSense -->
  <style>
    :root, html[data-theme="dark"] {
      --bg: #0f1419; --panel: #151b23; --card: #1c2430; --border: #2d3848;
      --text: #e6edf3; --muted: #8b9cb3; --accent: #58a6ff; --accent2: #3fb950;
      --warn: #d29922; --danger: #f85149;
    }
    html[data-theme="light"] {
      --bg: #f6f8fa; --panel: #fff; --card: #fff; --border: #d0d7de;
      --text: #1f2328; --muted: #59636e; --accent: #0969da; --accent2: #1a7f37;
      --warn: #9a6700; --danger: #cf222e;
    }
    @media (prefers-color-scheme: light) {
      html[data-theme="system"] {
        --bg: #f6f8fa; --panel: #fff; --card: #fff; --border: #d0d7de;
        --text: #1f2328; --muted: #59636e; --accent: #0969da; --accent2: #1a7f37;
        --warn: #9a6700; --danger: #cf222e;
      }
    }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: "Segoe UI", system-ui, "PingFang SC", "Microsoft YaHei", sans-serif;
      background: var(--bg); color: var(--text); line-height: 1.5; }
    a { color: var(--accent); }
    .ec-top { padding: 0.75rem 1rem; border-bottom: 1px solid var(--border); background: var(--panel); }
    .ec-top-inner { max-width: 96rem; margin: 0 auto; display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; justify-content: space-between; }
    .ec-nav a { font-weight: 600; margin-right: 1rem; }
    .ec-nav .subnav-sep { color: var(--muted); margin: 0 0.15rem; user-select: none; }
    .ec-toolbar { display: flex; flex-wrap: wrap; gap: 0.35rem; align-items: center; }
    .theme-btn { font-size: 0.72rem; padding: 0.2rem 0.5rem; border-radius: 5px; border: 1px solid var(--border);
      background: var(--card); color: var(--muted); cursor: pointer; font-family: inherit; }
    .theme-btn.is-active { color: var(--accent); border-color: var(--accent); font-weight: 600; }
    .ec-wrap { max-width: 96rem; margin: 0 auto; padding: 1rem; }
    .ec-wrap h1 { font-size: 1.2rem; margin: 0 0 0.5rem; }
    .ec-stats { font-size: 0.78rem; color: var(--muted); margin-bottom: 0.65rem; }
    .ec-stats span { margin-right: 0.8rem; }
    .ec-stats .ec-warn { color: var(--warn); }
    .ec-ranking { margin: 0 0 .75rem; padding: .55rem .95rem; background: var(--panel); border: 1px solid var(--border); border-radius: .65rem; }
    .ec-rank-head { display: flex; justify-content: space-between; flex-wrap: wrap; gap: .2rem .75rem; align-items: baseline; margin-bottom: .15rem; }
    .ec-rank-head strong { font-size: .86rem; }
    .ec-rank-head span { color: var(--muted); font-size: .75rem; font-weight: 400; }
    .ec-rank-list { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); grid-template-rows: repeat(3,auto); grid-auto-flow: column; column-gap: clamp(1rem,4vw,4rem); }
    .ec-rank-item { display: grid; grid-template-columns: minmax(0, min(46%,10rem)) 1fr 2.5em; align-items: center; gap: .65rem; min-height: 2rem; text-align: left; background: none; border: 0; border-radius: .25rem; padding: 0; color: var(--text); font: inherit; font-size: .8rem; cursor: pointer; }
    .ec-rank-item span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ec-rank-item b { text-align: right; font-variant-numeric: tabular-nums; }
    .ec-rank-item i { height: .55rem; background: var(--border); border-radius: 3px; }
    .ec-rank-item i::after { content: ""; display: block; width: var(--share); height: 100%; background: var(--accent); border-radius: inherit; }
    .ec-rank-item:hover, .ec-rank-item[aria-pressed=true] { color: var(--accent); }
    .ec-rank-item[aria-pressed=true] span { font-weight: bold; text-decoration: underline; text-underline-offset: .2em; }
    .ec-rank-item[aria-pressed=true] i::after { background: var(--accent2); }
    .ec-rank-item:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    @media(max-width: 740px) {
      .ec-ranking { padding: .5rem .7rem; }
      .ec-rank-list { grid-template-columns: minmax(0,1fr); grid-auto-flow: row; }
      .ec-rank-item { gap: .5rem; min-height: 2.1rem; }
    }
    .ec-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem 0.85rem; margin-bottom: 0.65rem; font-size: 0.82rem; }
    .ec-controls label { display: inline-flex; gap: 0.3rem; align-items: center; cursor: pointer; }
    .ec-controls input[type=checkbox] { margin: 0; accent-color: var(--accent); }
    .ec-filter-wrap { flex: 1 1 22rem; min-width: 0; max-width: 28rem; position: relative; }
    .ec-filter { width: 100%; padding: 0.45rem 0.65rem 0.45rem 2rem; border-radius: 6px; border: 1px solid var(--border);
      background: var(--panel); color: var(--text); font-size: 0.9rem; outline: none; transition: border-color 0.15s; }
    .ec-filter:focus { border-color: var(--accent); }
    .ec-filter-icon { position: absolute; left: 0.6rem; top: 50%; transform: translateY(-50%); color: var(--muted); font-size: 0.9rem; pointer-events: none; }
    .ec-filter-count { color: var(--muted); font-size: 0.8rem; }
    .ec-reset { background: var(--panel); color: var(--accent); border: 1px solid var(--border); border-radius: 5px; padding: 0.4rem 0.65rem; font: inherit; cursor: pointer; }
    .ec-reset:disabled { color: var(--muted); cursor: default; }
    .ec-empty { text-align: center; border: 1px dashed var(--border); padding: 1rem; border-radius: 8px; color: var(--muted); font-size: 0.9rem; }
    .ec-cats { display: flex; flex-wrap: wrap; gap: 0.3rem; margin-bottom: 0.75rem; }
    .ec-cat-chip { font-size: 0.68rem; padding: 0.15rem 0.45rem; border-radius: 4px; border: 1px solid var(--border);
      background: var(--card); color: var(--muted); text-decoration: none; white-space: nowrap; }
    .ec-cat-chip { cursor: pointer; font-family: inherit; line-height: 1.6; }
    .ec-cat-chip:hover, .ec-cat-chip[aria-pressed=true] { color: var(--accent); border-color: var(--accent); }
    .ec-cat-chip[aria-pressed=true] { font-weight: bold; background: var(--panel); }
    .ec-table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: 8px; background: var(--card); max-height: 85vh; }
    table.ec-table { width: 100%; border-collapse: collapse; font-size: 0.72rem; }
    .ec-table th, .ec-table td { padding: 0.4rem 0.45rem; text-align: left; border-bottom: 1px solid var(--border); vertical-align: top; }
    .ec-table th { background: var(--panel); color: var(--muted); font-weight: 600; white-space: nowrap; position: sticky; top: 0; z-index: 1; }
    .ec-table tr:hover td { background: rgba(88,166,255,0.06); background: color-mix(in srgb, var(--accent) 6%, transparent); }
    .ec-table tr[hidden] { display: none; }
    .ec-name { white-space: nowrap; }
    .ec-cat-heading td { background: var(--panel); font-weight: 700; font-size: 0.8rem; color: var(--accent); padding: 0.5rem 0.65rem; position: sticky; top: 2.2em; z-index: 1; border-bottom: 2px solid var(--accent); }
    tr.ec-template td { opacity: 0.55; }
    tr.ec-template:hover td { opacity: 0.85; }
    .ad-slot { max-width: 80rem; margin: 0 auto; text-align: center; padding: 0 1rem; }
    .ad-slot::before { content: "广告"; display: block; font-size: 0.6rem; color: var(--muted); opacity: 0.5; margin-bottom: 0.25rem; }
    .ad-bottom { margin-top: 0.5rem; margin-bottom: 0.5rem; }
    .back-to-top {
      position: fixed;
      right: 1.25rem;
      bottom: 1.25rem;
      z-index: 100;
      width: 44px;
      height: 44px;
      padding: 0;
      border-radius: 50%;
      border: 1px solid var(--border);
      background: var(--card);
      color: var(--accent);
      font-size: 1.15rem;
      line-height: 1;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.2s, visibility 0.2s, background 0.15s, transform 0.15s;
    }
    .back-to-top:hover {
      background: var(--panel);
      color: var(--text);
      transform: translateY(-2px);
    }
    .back-to-top:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
    .back-to-top.is-visible {
      opacity: 1;
      visibility: visible;
    }
    .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); border: 0; }
    @media (max-width: 768px) {
      .ec-top-inner { flex-wrap: nowrap; align-items: stretch; }
      .ec-nav { min-width: 0; max-width: 100%; }
      .ec-filter-wrap { flex-basis: 100%; max-width: none; }
      .ec-controls { gap: 0.25rem 0.65rem; }
      .ec-controls label, .ec-filter, .ec-reset { min-height: 44px; }
      .ec-cats { flex-wrap: nowrap; overflow-x: auto; }
      .ec-stats { margin-bottom: 0.45rem; }
      .ec-cat-chip { font-size: 0.8rem; }
      .ec-table-wrap { max-height: 70vh; }
      table.ec-table { min-width: 76rem; }
      .ec-table th:first-child, .ec-table tr[data-cat] td:first-child { display: none; }
      .ec-table th:nth-child(2), .ec-table tr[data-cat] td:nth-child(2) { position: sticky; left: 0; background: var(--panel); width: 6rem; white-space: normal; overflow-wrap: anywhere; }
      .ec-table th:nth-child(2) { z-index: 2; }
      .ec-cat-heading span { position: sticky; left: 0.65rem; }
      .ec-table tr[data-cat] td:nth-child(3) { width: 5rem; }
    }
  </style>
</head>
<body>
  <script>
  (function () {
    try {
      var t = localStorage.getItem("ainav-theme");
      if (t === "light" || t === "dark" || t === "system") document.documentElement.setAttribute("data-theme", t);
      else document.documentElement.setAttribute("data-theme", "system");
    } catch (e) { document.documentElement.setAttribute("data-theme", "system"); }
  })();
  </script>
  <header class="ec-top">
    <div class="ec-top-inner">
      <div class="ec-nav">
        ${buildSubpageNav("ai-encyclopedia-2026.html", "zh")}
      </div>
      <div class="ec-toolbar" role="group" aria-label="外观">
        <button type="button" class="theme-btn" data-theme-set="system">跟随系统</button>
        <button type="button" class="theme-btn" data-theme-set="light">浅色</button>
        <button type="button" class="theme-btn" data-theme-set="dark">深色</button>
      </div>
    </div>
  </header>
  <div class="ec-wrap">
    <h1>${esc(dynamicTitle)}</h1>
    <div class="ec-stats">
      <span>共 ${totalCount} 条</span><span>完全免费 ${freeCount}</span>${templateCount ? `<span class="ec-warn">模板占位 ${templateCount}</span>` : ""}
    </div>
    <section class="ec-ranking" id="ecRanking" aria-labelledby="ecRankTitle" hidden>
      <div class="ec-rank-head">
        <strong id="ecRankTitle">按条目数选分类　<span lang="en">Top categories</span></strong>
        <span>前 6 类 · 随搜索和免费条件更新</span>
      </div>
      <div class="ec-rank-list" id="ecRankList"></div>
    </section>
    <div class="ec-controls" role="search" aria-label="筛选百科">
      <div class="ec-filter-wrap">
        <span class="ec-filter-icon" aria-hidden="true">🔍</span>
        <input type="search" id="ecFilter" class="ec-filter" aria-label="搜索百科，多个关键词用空格分隔" placeholder="搜产品、额度、备注，空格分词" autocomplete="off" spellcheck="false">
      </div>
      <label><input id="ecNameOnly" type="checkbox">只搜产品名</label>
      <label><input id="ecFreeOnly" type="checkbox">完全免费</label>
      <button id="ecReset" class="ec-reset" type="button" disabled>重置</button>
      <span class="ec-filter-count" id="ecFilterCount" role="status"></span>
    </div>
    <div class="ec-cats" id="ecCats" role="group" aria-label="产品分类">${catAnchors}</div>
    <div class="ec-empty" id="ecEmpty" hidden>
      <p>没有符合条件的产品，试试减少关键词或放宽筛选条件。</p>
      <button class="ec-reset" id="ecShowAll" type="button">查看全部产品</button>
    </div>
    <div class="ec-table-wrap" role="region" tabindex="0" aria-label="百科结果表，可横向滚动">
      <table class="ec-table">
        <thead><tr>${thead}</tr></thead>
        <tbody id="ecTbody">
${groupedRows}
        </tbody>
      </table>
    </div>
    <div class="ad-slot ad-bottom" id="ad-encyclopedia-bottom">
      <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-6321431447511882" data-ad-slot="XXXXXXX" data-ad-format="auto" data-full-width-responsive="true"></ins>
    </div>
    <footer style="margin-top:1.5rem;padding:1rem 0;border-top:1px solid var(--border);font-size:0.76rem;color:var(--muted);text-align:center;">
      <p><a href="index.html">返回 AINav 首页</a> · <a href="free-tier.html">🆓 免费额度</a> · <a href="token-optimization.html">Token优化</a> · ${buildLegalFooterLinks()}</p>
    </footer>
  </div>
  <button type="button" class="back-to-top" id="ecBackToTop" aria-label="回到顶部" title="回到顶部">↑</button>
  <script>
(function () {
  var THEME_KEY = "ainav-theme";
  function setTheme(mode) {
    if (mode !== "light" && mode !== "dark" && mode !== "system") mode = "system";
    document.documentElement.setAttribute("data-theme", mode);
    try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
    document.querySelectorAll(".theme-btn[data-theme-set]").forEach(function (b) {
      var m = b.getAttribute("data-theme-set");
      b.classList.toggle("is-active", m === mode);
      b.setAttribute("aria-pressed", m === mode ? "true" : "false");
    });
  }
  var cur = "system";
  try {
    var s = localStorage.getItem(THEME_KEY);
    if (s === "light" || s === "dark" || s === "system") cur = s;
  } catch (e) {}
  setTheme(cur);
  document.querySelectorAll(".theme-btn[data-theme-set]").forEach(function (b) {
    b.addEventListener("click", function () { setTheme(b.getAttribute("data-theme-set")); });
  });

  var inp = document.getElementById("ecFilter");
  var tbody = document.getElementById("ecTbody");
  var countEl = document.getElementById("ecFilterCount");
  var catChips = document.querySelectorAll(".ec-cat-chip");
  var allDataRows = tbody.querySelectorAll("tr[data-cat]");
  var catHeadings = tbody.querySelectorAll("tr.ec-cat-heading");
  var nameOnly = document.getElementById("ecNameOnly");
  var freeOnly = document.getElementById("ecFreeOnly");
  var reset = document.getElementById("ecReset");
  var empty = document.getElementById("ecEmpty");
  var tableWrap = tbody.closest(".ec-table-wrap");
  var category = "";
  var filterTimer;
  var ranking = document.getElementById("ecRanking");
  var bars = document.getElementById("ecRankList");
  // Keep the six leading categories, including the two tied in fifth in the initial archive.
  function renderEcRanking(totals) {
    var top = Array.from(totals).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);
    ranking.hidden = top.length === 0;
    while (bars.children.length > top.length) bars.lastElementChild.remove();
    top.forEach(function (pair, i) {
      var bar = bars.children[i];
      if (!bar) {
        bar = document.createElement("button");
        bar.type = "button";
        bar.className = "ec-rank-item";
        bar.setAttribute("aria-controls", "ecTbody");
        bar.innerHTML = '<span></span><i aria-hidden="true"></i><b></b>';
        bars.appendChild(bar);
      }
      bar.dataset.category = pair[0];
      bar.title = pair[0] + " (" + pair[1] + ")";
      bar.setAttribute("aria-pressed", String(category === pair[0]));
      bar.style.setProperty("--share", (pair[1] / top[0][1] * 100) + "%");
      bar.firstElementChild.textContent = pair[0];
      bar.lastElementChild.textContent = pair[1];
    });
  }
  bars.addEventListener("click", function (event) {
    var bar = event.target.closest("button");
    if (!bar) return;
    var target = bar.dataset.category === category ? "" : bar.dataset.category;
    catChips.forEach(function (chip) {
      if (chip.dataset.category !== target) return;
      chip.click();
      chip.parentElement.scrollLeft = chip.offsetLeft - chip.parentElement.offsetLeft;
    });
  });
  function runEcFilter(updateUrl) {
    clearTimeout(filterTimer);
    var q = inp.value.trim();
    var terms = q ? q.toLowerCase().split(/\\s+/) : [];
    var counts = new Map();
    var totals = new Map();
    var visible = 0;
    allDataRows.forEach(function (row) {
      var cat = row.dataset.cat;
      var text = nameOnly.checked ? row.dataset.title.toLowerCase() : row.dataset.search;
      var matches = (!freeOnly.checked || row.hasAttribute("data-free"))
        && terms.every(function (term) { return text.includes(term); });
      if (matches) totals.set(cat, (totals.get(cat) || 0) + 1);
      var show = matches && (!category || cat === category);
      row.hidden = !show;
      if (show) {
        visible++;
        counts.set(cat, (counts.get(cat) || 0) + 1);
      }
    });
    renderEcRanking(totals);
    catHeadings.forEach(function (heading) {
      var cat = heading.nextElementSibling.dataset.cat;
      var count = counts.get(cat);
      heading.hidden = !count;
      if (count) heading.querySelector("span").textContent = cat + " (" + count + ")";
    });
    catChips.forEach(function (chip) {
      chip.setAttribute("aria-pressed", String(chip.dataset.category === category));
    });
    countEl.textContent = (category ? category + " · " : "") + visible + " / " + allDataRows.length + " 项";
    reset.disabled = !(q || category || nameOnly.checked || freeOnly.checked);
    empty.hidden = visible > 0;
    tableWrap.hidden = !visible;
    if (!updateUrl) return;
    tableWrap.scrollTop = tableWrap.scrollLeft = 0;
    var url = new URL(location.href);
    var params = { q: q, cat: category, scope: nameOnly.checked ? "title" : "", free: freeOnly.checked ? "1" : "" };
    Object.keys(params).forEach(function (key) {
      if (params[key]) url.searchParams.set(key, params[key]);
      else url.searchParams.delete(key);
    });
    if (url.hash.startsWith("#cat-")) url.hash = "";
    try { history.replaceState(history.state, "", url); } catch (e) {}
  }
  function restoreEcFilter() {
    var params = new URLSearchParams(location.search);
    inp.value = params.get("q") || "";
    freeOnly.checked = params.get("free") === "1";
    nameOnly.checked = params.get("scope") === "title";
    category = "";
    catChips.forEach(function (chip) {
      if (chip.dataset.category === params.get("cat")) {
        category = chip.dataset.category;
        chip.parentElement.scrollLeft = chip.offsetLeft - chip.parentElement.offsetLeft;
      }
    });
    runEcFilter(false);
  }
  function resetEcFilter() {
    inp.value = category = "";
    freeOnly.checked = nameOnly.checked = false;
    document.getElementById("ecCats").scrollLeft = 0;
    runEcFilter(true);
    inp.focus();
  }
  inp.addEventListener("input", function () {
    clearTimeout(filterTimer);
    filterTimer = setTimeout(function () { runEcFilter(true); }, 100);
  });
  inp.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !e.isComposing) {
      e.preventDefault();
      inp.value = "";
      runEcFilter(true);
    }
  });
  [freeOnly, nameOnly].forEach(function (option) {
    option.addEventListener("change", function () { runEcFilter(true); });
  });
  catChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      category = category === chip.dataset.category ? "" : chip.dataset.category;
      runEcFilter(true);
    });
  });
  reset.addEventListener("click", resetEcFilter);
  document.getElementById("ecShowAll").addEventListener("click", resetEcFilter);
  window.addEventListener("popstate", restoreEcFilter);
  restoreEcFilter();

  // back to top button
  var btt = document.getElementById("ecBackToTop");
  if (btt) {
    function syncBtt() {
      btt.classList.toggle("is-visible", window.scrollY > 380);
    }
    window.addEventListener("scroll", syncBtt, { passive: true });
    syncBtt();
    btt.addEventListener("click", function () {
      var reduce = false;
      try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e3) {}
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      var hdr = document.querySelector(".ec-top");
      if (hdr) { try { hdr.focus({ preventScroll: true }); } catch (e2) {} }
    });
  }
})();
  </script>
<script src="thinking-framework.js"></script>
<script src="back-to-top.js"></script>
</body>
</html>`;
}

function collectNavEntries(nodes, depth = 0, acc = []) {
  for (const n of nodes) {
    if (n.type === "leaf" && n.tools.length) {
      acc.push({ depth, name: n.name, id: n.id });
    } else if (n.type === "group") {
      acc.push({ depth, name: n.name, id: n.id, isGroup: true });
      collectNavEntries(n.children, depth + 1, acc);
    }
  }
  return acc;
}

/** Load i18n-en.json (tool title/subtitle translations) if present */
const i18nEnPath = path.join(ROOT, "i18n-en.json");
let i18nEn = {};
if (fs.existsSync(i18nEnPath)) {
  try {
    i18nEn = JSON.parse(fs.readFileSync(i18nEnPath, "utf8"));
    console.log("i18n-en.json: loaded", Object.keys(i18nEn).length, "entries");
  } catch (e) {
    console.error("i18n-en.json:", e.message);
  }
}

/** Generate _toolTitles / _toolDescs injection for i18nDict.en */
function buildToolI18nInjection() {
  if (!Object.keys(i18nEn).length) return "";
  const titleEntries = Object.entries(i18nEn)
    .map(([title, tr]) => `${JSON.stringify(title)}:${JSON.stringify(tr.title || title)}`)
    .join(",");
  const descEntries = Object.entries(i18nEn)
    .filter(([, tr]) => tr.desc)
    .map(([title, tr]) => `${JSON.stringify(title)}:${JSON.stringify(tr.desc)}`)
    .join(",");
  let result = `,\n        _toolTitles: {${titleEntries}}`;
  if (descEntries) result += `,\n        _toolDescs: {${descEntries}}`;
  return result;
}
for (const t of localByUrl.values()) i18nEn[t.title] = { desc: t.en };
const toolI18nInjection = buildToolI18nInjection();

/** 国内产品判定：域名白名单 + 厂商关键词；默认国际 */
const CN_HOST_SUFFIXES = [
  ".cn",
  ".com.cn",
  "aliyun.com",
  "alibaba.com",
  "alibabacloud.com",
  "aliyundrive.com",
  "baidu.com",
  "tencent.com",
  "qq.com",
  "weixin.qq.com",
  "doubao.com",
  "bytedance.com",
  "feishu.cn",
  "dingtalk.com",
  "jianying.com",
  "deepseek.com",
  "moonshot.cn",
  "kimi.com",
  "zhipuai.cn",
  "chatglm.cn",
  "bigmodel.cn",
  "z.ai",
  "xfyun.cn",
  "iflytek.com",
  "xunfei.cn",
  "huaweicloud.com",
  "huawei.com",
  "sensetime.com",
  "minimaxi.com",
  "minimax.io",
  "hailuoai.com",
  "zhihu.com",
  "360.com",
  "meitu.com",
  "volcengine.com",
  "volces.com",
  "modelscope.cn",
  "tiangong.cn",
  "metaso.cn",
  "coze.cn",
  "coze.site",
  "stepfun.com",
  "baichuan-ai.com",
  "xverse.cn",
  "klingai.com",
  "trae.ai",
  "marscode.cn",
  "codegeex.cn",
  "youdao.com",
  "163.com",
  "jd.com",
  "gaoding.com",
  "yuque.com",
  "manus.im",
  "qimi.com",
  "wanzhi.com",
  "higress.ai",
  "liblib.art",
  "runninghub.cn",
  "siliconflow.cn",
  "ima.qq.com",
  "aidaxue.com",
  "luca.cn",
  "miraclevision.com",
  "haimian.com",
  "piccopilot.com",
  "xiezuocat.com",
  "writingo.net",
  "whee.com",
  "kaipai.com",
  "littlefrog.ai",
  "qoder.com",
  "d.design",
  "x-design.com",
  "designkit.com",
  "cosmoplat.cn",
  "ia.ac.cn",
];

const CN_BRAND_RE =
  /腾讯|阿里|百度|字节|智谱|月之暗面|科大讯飞|华为|商汤|美图|快手|哔哩|钉钉|飞书|通义|文心|豆包|元宝|清言|秘塔|昆仑|天工|阶跃|百川|面壁|火山|混元|扣子|即梦|剪映|美团|京东|网易|小米|有道|语雀|稿定|海螺|紫东太初|文心一言|通义千问|通义灵码|讯飞星火|DeepSeek|ChatGLM|CodeGeeX|Kimi|MiniMax|ZCode|Trae|MarsCode|Coze|Manus|元宝|混元|可灵|天工|秘塔|智谱清言|Z\.AI|智谱\s*GLM/i;

function hostnameOf(link) {
  try {
    return new URL(String(link || "")).hostname.replace(/^www\./i, "").toLowerCase();
  } catch (e) {
    return "";
  }
}

function hostMatchesCn(host) {
  if (!host) return false;
  for (const suf of CN_HOST_SUFFIXES) {
    const s = suf.toLowerCase();
    if (s.startsWith(".")) {
      if (host.endsWith(s) || host === s.slice(1)) return true;
    } else if (host === s || host.endsWith("." + s)) {
      return true;
    }
  }
  return false;
}

function isChinaOriginTool(tool) {
  const title = String((tool && tool.title) || "");
  const subtitle = String((tool && tool.subtitle) || "");
  const link = String((tool && tool.link) || "");
  const host = hostnameOf(link);
  if (hostMatchesCn(host)) return true;
  if (CN_BRAND_RE.test(`${title} ${subtitle}`)) return true;
  return false;
}

function inferCardTags(catName, tool) {
  const tags = new Set();
  const cat = String(catName || "");
  const blob = `${cat} ${tool.title || ""} ${tool.subtitle || ""} ${tool.link || ""}`;
  if (/热门/.test(cat)) tags.add("hot");
  if (/聊天|对话|助手|Chat|LLM|模型/.test(blob) || /chat\.|claude\.ai|chatgpt|gemini\.google|grok\.com|doubao|yuanbao|kimi|deepseek|chatglm/i.test(blob)) {
    tags.add("chat");
  }
  if (/编程|代码|Coding|开发|IDE|Cursor|Copilot|Claude Code|ZCode|通义灵码|CodeGeeX|MarsCode|Trae/.test(blob)) {
    tags.add("coding");
  }
  if (/图像|绘画|图片|Image|Midjourney|Stable Diffusion|绘图/.test(blob)) tags.add("image");
  if (/视频|Video|可灵|Runway|Luma|即梦/.test(blob)) tags.add("video");
  if (/语音|TTS|ASR|Voice|配音/.test(blob)) tags.add("voice");
  if (/搜索|Search|Perplexity|秘塔/.test(blob)) tags.add("search");
  if (/MCP|RAG|本地|推理|Ollama|知识库|Agent|智能体/.test(blob)) tags.add("build");
  tags.add(isChinaOriginTool(tool) ? "cn" : "intl");
  return [...tags];
}

// The quota dashboard keeps only the first card per URL, even for renamed tools.
const quotaTitles = new Map();
function renderTools(tools, catName) {
  const now = Date.now();
  const NEW_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
  return tools
    .map((t) => {
      const detail = t.path ? siteDetailUrl(t.path) : "";
      const img = iconSrc(t.avatar);
      const addedDate = t.added ? String(t.added) : "";
      const isNew = addedDate && (now - new Date(addedDate).getTime()) < NEW_MS;
      const newBadge = isNew ? `<span class="card-new-badge">🆕</span>` : "";
      const local = localByUrl.get(normalizeHintLink(t.link));
      const tags = inferCardTags(catName, t);
      if (local) tags.push("local");
      const localTerms = local && (local.keywords || [local.aliases, localCatalog.categories[local.category],
        local.method, ...local.platforms.map(p => localCatalog.platforms[p])].join(" "));
      const searchExtras = local ? ` data-keywords="本地部署 私有化 自托管 local AI ${esc(localTerms)}"` : "";
      const localLink = local?.href
        ? `<a class="card-meta local-guide" href="${esc(local.href)}" data-i18n="localHardware">硬件搭配</a>`
        : local ? `<a class="card-meta local-guide" href="local-ai.html?tool=${esc(local.id)}" data-i18n="localChecklist">部署清单</a>` : "";
      const tagsAttr = tags.length ? ` data-tags="${esc(tags.join(" "))}"` : "";
      const quotaKey = normalizeHintLink(t.link);
      if (!quotaTitles.has(quotaKey)) quotaTitles.set(quotaKey, t.title);
      const hint = pricingHintMap[quotaKey];
      const freeLevel = hint && hint.freeLevel ? String(hint.freeLevel) : "";
      const freeAttr = freeLevel ? ` data-free="${esc(freeLevel)}"` : "";
      const priceBadge = freeLevel
        ? `<span class="card-price-badge" title="来自免费额度已核实数据">${esc(freeLevel)}</span>`
        : "";
      const regionLabel = tags.includes("cn") ? "国内" : tags.includes("intl") ? "国际" : "";
      const regionBadge = regionLabel
        ? `<span class="card-region-badge">${esc(regionLabel)}</span>`
        : "";
      const ftLink = freeLevel
        ? `<a class="card-meta" href="free-tier.html?q=${esc(encodeURIComponent(quotaTitles.get(quotaKey)))}&amp;exact=1" data-i18n="cardFreeTier">免费额度</a>`
        : "";
      return `<article class="card${isNew ? " is-new" : ""}" data-link="${esc(t.link)}" data-title="${esc(t.title)}" data-subtitle="${esc(t.subtitle || "")}" data-avatar="${esc(t.avatar || "")}"${addedDate ? ` data-added="${esc(addedDate)}"` : ""}${tagsAttr}${freeAttr}${searchExtras}>
<button type="button" class="card-star" aria-label="加入常用收藏" title="常用收藏" data-i18n-title="favTitle">☆</button>
<button type="button" class="card-compare" aria-label="加入对比" title="加入对比" data-i18n-aria="compareAddAria" data-i18n-title="compareAdd">⇄</button>
<a class="card-main" href="${esc(t.link)}" target="_blank" rel="noopener noreferrer">
${img ? `<img class="card-icon" src="${esc(img)}" alt="" width="40" height="40" loading="lazy" decoding="async" onerror="fallbackIcon(this)">` : `<span class="card-icon-ph"></span>`}
<div class="card-body">
<h3 class="card-title">${esc(t.title)}${newBadge}</h3>
${priceBadge || regionBadge ? `<div class="card-badges">${priceBadge}${regionBadge}</div>` : ""}
<p class="card-desc">${esc(t.subtitle || "")}</p>
</div>
</a>
${ftLink}${localLink}
${detail ? `<a class="card-meta" href="${esc(detail)}" target="_blank" rel="noopener noreferrer">站内详情</a>` : ""}
</article>`;
    })
    .join("\n");
}

function renderSections(nodes) {
  const parts = [];
  for (const n of nodes) {
    if (n.type === "leaf") {
      const guideLink =
        n.id === "ext-local-infer"
          ? `<p class="block-guide"><a href="local-ai.html" data-i18n="localSetupTitle">按任务和平台选本地 AI 工具，生成私有化部署清单</a> · <a href="local-hardware.html" data-i18n="localHardware">硬件搭配</a> · <a href="local-studio.html" data-i18n="localStudio">OPC 算力池</a></p>`
        : n.id === "ext-token-optimize"
          ? `<p class="block-guide"><a href="token-optimization.html">安装配置与最佳实践 →</a> · <a href="token-optimization.html#consumer-schedule">消费端定时（免接 Token）→</a></p>`
          : "";
      parts.push(`<section class="block" id="${esc(n.id)}">
<h2 class="block-title"${catI18nAttr(n.name)}>${esc(n.name)}</h2>
${guideLink}
<div class="grid">${renderTools(n.tools, n.name)}</div>
</section>`);
    } else if (n.type === "group") {
      parts.push(`<section class="block group" id="${esc(n.id)}">
<h2 class="block-title"${catI18nAttr(n.name)}>${esc(n.name)}</h2>
${renderSections(n.children)}
</section>`);
    }
  }
  return parts.join("\n");
}

const navEntries = collectNavEntries(tree);
const navHtml =
  `<a class="nav-i nav-fav" href="#fav-block" data-i18n="catFav">★ 常用收藏</a>\n` +
  navEntries
    .map((e) => {
      const cls = e.isGroup ? "nav-g" : "nav-i";
      const pad = e.depth ? ` style="--d:${e.depth}"` : "";
      const i18n = catI18nAttr(e.name);
      return `<a class="${cls}" href="#${esc(e.id)}"${pad}${i18n}>${esc(e.name)}</a>`;
    })
    .join("\n");

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <link rel="stylesheet" href="site-mobile.css">
  <title>AINav — AI 工具导航 | ${toolCountLabel} AI工具一网打尽</title>
  <link rel="stylesheet" href="home-focus.css">
  <script>
function fallbackIcon(el){el._fb=el._fb||0;var d='';try{d=new URL(el.closest('article.card').getAttribute('data-link')).hostname}catch(e){}var srcs=['https://icons.duckduckgo.com/ip3/'+d+'.ico','https://www.google.com/s2/favicons?domain='+encodeURIComponent(d)+'&sz=64'];if(d&&el._fb<srcs.length){el.src=srcs[el._fb++]}else{var t=el.closest('article.card');var ch=(t?t.getAttribute('data-title'):'').trim().charAt(0).toUpperCase()||'?';var pl=['#0969da','#1a7f37','#bf3989','#8250df','#cf222e','#953800','#0550ae','#116329'];var sp=document.createElement('span');sp.className='card-icon-ph';sp.style.cssText='display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:#fff;border-radius:8px;background:'+pl[ch.charCodeAt(0)%pl.length];sp.textContent=ch;el.replaceWith(sp)}}
  </script>
  <script defer src="reset-feed.js?v=3"></script>
  <script defer src="reset-clock.js?v=2"></script>
  <meta name="description" content="AINav 是最全的 AI 工具导航站，收录 ${toolCountLabel} AI 工具，涵盖 ChatGPT、Midjourney、智能体、RAG、MCP、本地推理等分类，支持收藏、搜索、深浅主题切换。">
  <meta name="keywords" content="AI工具导航,AI导航,AI工具大全,ChatGPT,Midjourney,AI工具推荐,人工智能工具,AINav">
  <link rel="canonical" href="https://aiv123.com/">
  <meta property="og:type" content="website">
  <meta property="og:title" content="AINav — AI 工具导航 | ${toolCountLabel} AI工具一网打尽">
  <meta property="og:description" content="${toolCountLabel} AI 工具分类导航；含 API 聚合、MCP、RAG、本地推理、智能体等扩展分类，支持收藏、搜索、深浅主题。">
  <meta property="og:url" content="https://aiv123.com/">
  <meta property="og:site_name" content="AINav">
  <meta name="twitter:card" content="summary">
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect rx='18' width='100' height='100' fill='%230969da'/><text x='50' y='72' font-size='60' text-anchor='middle' fill='white' font-family='system-ui' font-weight='700'>AI</text></svg>">
  <!-- Google Analytics (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-2B8FBWRX4N"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-2B8FBWRX4N');
</script>
<!-- End Google Analytics -->
<!-- Google AdSense -->
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6321431447511882" crossorigin="anonymous"></script>
<!-- End Google AdSense -->
<!-- Cloudflare Web Analytics --><script defer src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "2d49f38b39c743ac80b6d6b9ff99494d"}'></script><!-- End Cloudflare Web Analytics -->
  <style>
    :root,
    html[data-theme="dark"] {
      --bg: #0f1419;
      --panel: #151b23;
      --card: #1c2430;
      --border: #2d3848;
      --text: #e6edf3;
      --muted: #8b9cb3;
      --accent: #58a6ff;
      --accent2: #3fb950;
      --star-on: #e3b341;
      --promo-cta-bg: rgba(63, 185, 80, 0.1);
      --promo-cta-hover: rgba(63, 185, 80, 0.18);
    }
    html[data-theme="light"] {
      --bg: #f6f8fa;
      --panel: #ffffff;
      --card: #ffffff;
      --border: #d0d7de;
      --text: #1f2328;
      --muted: #59636e;
      --accent: #0969da;
      --accent2: #1a7f37;
      --star-on: #9a6700;
      --promo-cta-bg: rgba(26, 127, 55, 0.12);
      --promo-cta-hover: rgba(26, 127, 55, 0.2);
    }
    @media (prefers-color-scheme: light) {
      html[data-theme="system"] {
        --bg: #f6f8fa;
        --panel: #ffffff;
        --card: #ffffff;
        --border: #d0d7de;
        --text: #1f2328;
        --muted: #59636e;
        --accent: #0969da;
        --accent2: #1a7f37;
        --star-on: #9a6700;
        --promo-cta-bg: rgba(26, 127, 55, 0.12);
        --promo-cta-hover: rgba(26, 127, 55, 0.2);
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Segoe UI", system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
    }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .top {
      padding: 0.5rem 1rem 0.55rem;
      border-bottom: 1px solid var(--border);
      background: var(--panel);
      text-align: center;
      max-width: 1400px;
      margin: 0 auto;
    }
    .top-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }
    .top h1 { margin: 0 0 0.35rem; font-size: 1.35rem; font-weight: 600; }
    .top p { margin: 0; color: var(--muted); font-size: 0.9rem; }
    .top a.origin { color: var(--accent2); }
    .top-promo {
      margin-top: 0.35rem;
      margin-left: auto;
      margin-right: auto;
      padding: 0.35rem 0.65rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--card);
      max-width: 68rem;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 0.35rem 1rem;
    }
    .top-promo-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 0.25rem 0.45rem;
    }
    .top-promo-badge {
      font-size: 0.65rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      color: var(--accent2);
      border: 1px solid rgba(63, 185, 80, 0.45);
      padding: 0.12rem 0.4rem;
      border-radius: 4px;
    }
    .top-promo-title {
      font-size: 0.76rem;
      color: var(--muted);
      line-height: 1.35;
    }
    .top-promo-ref {
      font-size: 0.76rem;
      color: var(--muted);
      line-height: 1.35;
    }
    .top-promo-ref .top-promo-code {
      cursor: pointer;
      transition: background 0.2s;
    }
    .top-promo-ref .top-promo-code:hover {
      background: color-mix(in srgb, var(--accent) 22%, transparent);
    }
    .top-promo-title-row {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 0.35rem 0.5rem;
      max-width: 100%;
    }
    .top-promo-models {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.22rem 0.3rem;
      margin-bottom: 0;
    }
    .top-promo-models span {
      font-size: 0.68rem;
      color: var(--text);
      background: var(--panel);
      border: 1px solid var(--border);
      padding: 0.12rem 0.32rem;
      border-radius: 4px;
      line-height: 1.25;
    }
    header.top a.top-promo-cta {
      display: inline-flex;
      align-items: center;
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--accent2);
      text-decoration: none;
      padding: 0.28rem 0.65rem;
      border-radius: 6px;
      border: 1px solid color-mix(in srgb, var(--accent2) 50%, transparent);
      background: var(--promo-cta-bg);
    }
    header.top a.top-promo-cta:hover {
      background: var(--promo-cta-hover);
      text-decoration: none;
      filter: brightness(1.05);
    }
    .top-promo-ref {
      margin: 0.3rem auto 0;
      padding: 0 0.5rem;
      max-width: 52rem;
      font-size: 0.68rem;
      line-height: 1.45;
      color: var(--muted);
      text-align: center;
    }
    .top-promo-ref a {
      color: var(--accent);
      word-break: break-all;
    }
    a.top-promo-link {
      display: inline-flex;
      align-items: center;
      font-size: 0.72rem;
      font-weight: 500;
      color: var(--accent);
      margin-left: 0.35rem;
      text-decoration: none;
      white-space: nowrap;
    }
    a.top-promo-link:hover {
      text-decoration: underline;
    }
    .top-promo-code {
      font-family: ui-monospace, "Cascadia Code", Consolas, monospace;
      font-size: 0.85em;
      padding: 0.08rem 0.28rem;
      border-radius: 4px;
      background: color-mix(in srgb, var(--accent) 12%, transparent);
      color: var(--text);
      border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
    }
    .top-promo-features {
      list-style: none;
      margin: 0.3rem 0 0.25rem;
      padding: 0 0.4rem;
      max-width: 48rem;
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.22rem 0.32rem;
    }
    .top-promo-features li {
      margin: 0;
      font-size: 0.64rem;
      line-height: 1.3;
      color: var(--text);
      background: var(--panel);
      border: 1px solid var(--border);
      padding: 0.14rem 0.38rem;
      border-radius: 5px;
      text-align: left;
    }
    .top-promo-trust {
      margin: 0.15rem 0 0;
      padding: 0 0.6rem;
      max-width: 48rem;
      font-size: 0.64rem;
      line-height: 1.4;
      color: var(--muted);
      text-align: center;
    }
    .top-promo-privacy {
      margin: 0.35rem 0 0.15rem;
      padding: 0.35rem 0.55rem;
      max-width: 46rem;
      font-size: 0.62rem;
      line-height: 1.45;
      color: var(--muted);
      text-align: left;
      border-left: 3px solid color-mix(in srgb, var(--accent) 45%, transparent);
      background: color-mix(in srgb, var(--accent) 6%, transparent);
      border-radius: 0 6px 6px 0;
    }
    .top-promo-privacy strong {
      color: var(--text);
      font-weight: 600;
    }
    .top-plans {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 0.1rem 0.18rem;
      margin: 0.3rem auto 0;
      padding: 0.22rem 0.5rem;
      max-width: min(72rem, 96%);
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--card);
      line-height: 1.3;
    }
    .top-plans a {
      font-size: 0.74rem;
      font-weight: 500;
      color: var(--muted);
      text-decoration: none;
      padding: 0.1rem 0.38rem;
      border-radius: 5px;
      border: 1px solid transparent;
      transition: color 0.15s, background 0.15s, border-color 0.15s;
      white-space: nowrap;
    }
    .top-plans a:hover {
      color: var(--accent2);
      background: var(--promo-cta-bg);
      border-color: color-mix(in srgb, var(--accent2) 18%, var(--border));
      text-decoration: none;
    }
    .top-plans-sep {
      flex: 0 0 auto;
      width: 1px;
      height: 0.8em;
      margin: 0 0.2rem;
      background: var(--border);
      opacity: 0.75;
      align-self: center;
    }
    .top-plans-label,
    .top-plans-row,
    .top-plans-break {
      display: none;
    }
    @media (max-width: 640px) {
      .top-plans {
        justify-content: flex-start;
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        max-width: none;
        margin-left: 0.35rem;
        margin-right: 0.35rem;
        padding: 0.28rem 0.45rem;
      }
      .top-plans::-webkit-scrollbar { display: none; }
      .top-plans a { flex: 0 0 auto; }
    }
    .top-encyclopedia-line {
      margin: 0 0 0.45rem;
      padding: 0 0.5rem;
      font-size: 0.84rem;
      text-align: center;
      line-height: 1.4;
    }
    .top-encyclopedia-line a {
      font-weight: 600;
      color: var(--accent2);
      text-decoration: none;
    }
    .top-encyclopedia-line a:hover {
      text-decoration: underline;
    }
    .top-encyclopedia-hint {
      display: inline-block;
      margin-left: 0.4rem;
      color: var(--muted);
      font-size: 0.76rem;
      font-weight: 400;
    }
    .top-toolbar {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      align-items: center;
      gap: 0.3rem 0.4rem;
      min-width: 0;
      max-width: 100%;
    }
    .top-shortcuts { display: contents; }
    .global-search-wrap {
      flex: 1;
      min-width: 12rem;
      max-width: 32rem;
      position: relative;
    }
    .global-search {
      width: 100%;
      padding: 0.5rem 0.65rem 0.5rem 2rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--card);
      color: var(--text);
      font-size: 0.9rem;
      font-family: inherit;
      outline: none;
      transition: border-color 0.15s;
    }
    .global-search:focus { border-color: var(--accent); }
    .global-search-icon {
      position: absolute;
      left: 0.6rem;
      top: 50%;
      transform: translateY(-50%);
      color: var(--muted);
      font-size: 0.9rem;
      pointer-events: none;
    }
    .global-search-count {
      color: var(--muted);
      font-size: 0.72rem;
    }
    .block.is-search-hidden { display: none; }
    .card.is-search-hidden { display: none; }
    .tag-filters {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      margin: 0.55rem 0 0.15rem;
      align-items: center;
    }
    .tag-filters-label {
      font-size: 0.72rem;
      color: var(--muted);
      margin-right: 0.15rem;
    }
    .tag-chip {
      font-size: 0.72rem;
      padding: 0.18rem 0.55rem;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--card);
      color: var(--muted);
      cursor: pointer;
      font-family: inherit;
    }
    .tag-chip:hover { color: var(--text); border-color: var(--accent); }
    .tag-chip.is-active {
      color: var(--accent);
      border-color: var(--accent);
      font-weight: 600;
      background: rgba(88, 166, 255, 0.08);
    }
    .theme-btn {
      font-size: 0.72rem;
      padding: 0.2rem 0.5rem;
      border-radius: 5px;
      border: 1px solid var(--border);
      background: var(--card);
      color: var(--muted);
      cursor: pointer;
      font-family: inherit;
    }
    .theme-btn:hover {
      color: var(--text);
      border-color: var(--accent);
    }
    .theme-btn.is-active {
      color: var(--accent);
      border-color: var(--accent);
      font-weight: 600;
    }
    .lang-btn { margin-left: 0.35rem; }
    .github-link {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.4rem;
      height: 1.4rem;
      margin-left: 0.4rem;
      color: var(--muted);
      transition: color 0.2s;
      vertical-align: middle;
    }
    .github-link:hover { color: var(--text); }
    .github-link svg { width: 100%; height: 100%; fill: currentColor; }
    .layout {
      display: grid;
      grid-template-columns: minmax(200px, 260px) minmax(0, 1fr);
      max-width: 1400px;
      margin: 0 auto;
      min-height: calc(100vh - 100px);
    }
    aside {
      position: sticky;
      top: 0;
      align-self: start;
      max-height: 100vh;
      overflow-y: auto;
      padding: 1rem 0.75rem 2rem 1rem;
      border-right: 1px solid var(--border);
      background: var(--panel);
      font-size: 0.85rem;
    }
    aside a {
      display: block;
      padding: 0.35rem 0.5rem;
      border-radius: 6px;
      color: var(--muted);
      text-decoration: none;
    }
    aside a:hover { background: var(--card); color: var(--text); }
    aside .nav-g { color: var(--text); font-weight: 600; margin-top: 0.65rem; }
    aside .nav-i { padding-left: calc(0.5rem + (var(--d, 0) * 10px)); }
    aside a.nav-fav { color: var(--star-on); font-weight: 600; }
    main { padding: 1.25rem 1.5rem 3rem; }
    .block { margin-bottom: 2.5rem; scroll-margin-top: 1rem; content-visibility: auto; contain-intrinsic-size: auto 500px; }
    .block.group .block { margin-left: 0; }
    .block-title {
      font-size: 1.1rem;
      margin: 0 0 1rem;
      padding-bottom: 0.5rem;
      border-bottom: 1px solid var(--border);
      color: var(--text);
    }
    .group > .block-title { font-size: 1.2rem; }
    .block-guide { margin: -0.35rem 0 0.85rem; font-size: 0.82rem; }
    .block-guide a { font-weight: 600; color: var(--accent); }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
      gap: 0.75rem;
    }
    #热门工具-0 .grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .card {
      position: relative;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .card-star {
      position: absolute;
      top: 6px;
      right: 6px;
      z-index: 3;
      width: 30px;
      height: 30px;
      padding: 0;
      border: none;
      border-radius: 6px;
      background: color-mix(in srgb, var(--panel) 92%, transparent);
      color: var(--muted);
      cursor: pointer;
      font-size: 1rem;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
    }
    .card-star:hover {
      color: var(--accent);
    }
    .card-star.is-on {
      color: var(--star-on);
    }
    .card-compare {
      position: absolute;
      top: 6px;
      right: 38px;
      z-index: 3;
      width: 30px;
      height: 30px;
      padding: 0;
      border: none;
      border-radius: 6px;
      background: color-mix(in srgb, var(--panel) 92%, transparent);
      color: var(--muted);
      cursor: pointer;
      font-size: 0.85rem;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
    }
    .card-compare:hover { color: var(--accent); }
    .card-compare.is-on {
      color: var(--accent);
      font-weight: 700;
      border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent);
    }
    .card-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem;
      margin-top: 0.28rem;
    }
    .card-price-badge,
    .card-region-badge {
      font-size: 0.65rem;
      line-height: 1.2;
      padding: 0.12rem 0.35rem;
      border-radius: 4px;
      border: 1px solid var(--border);
      color: var(--muted);
      background: var(--panel);
    }
    .card-price-badge {
      color: var(--accent2);
      border-color: color-mix(in srgb, var(--accent2) 35%, var(--border));
      background: color-mix(in srgb, var(--accent2) 10%, transparent);
    }
    .compare-dock {
      position: fixed;
      left: 50%;
      bottom: 1.1rem;
      transform: translateX(-50%);
      z-index: 120;
      max-width: min(92vw, 42rem);
      width: max-content;
    }
    .compare-dock[hidden] { display: none !important; }
    .compare-dock-inner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.4rem 0.55rem;
      padding: 0.55rem 0.75rem;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: color-mix(in srgb, var(--card) 92%, transparent);
      box-shadow: 0 8px 28px rgba(0,0,0,0.28);
      backdrop-filter: blur(8px);
    }
    .compare-dock-label { font-size: 0.78rem; font-weight: 700; color: var(--accent); }
    .compare-chips { display: flex; flex-wrap: wrap; gap: 0.3rem; }
    .compare-chip {
      font-size: 0.72rem;
      padding: 0.15rem 0.45rem;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--panel);
      color: var(--text);
      cursor: pointer;
    }
    .compare-chip:hover { border-color: var(--accent); color: var(--accent); }
    .compare-dock-actions { display: flex; gap: 0.35rem; margin-left: auto; }
    .compare-dock-btn {
      font-size: 0.72rem;
      padding: 0.25rem 0.6rem;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--panel);
      color: var(--text);
      cursor: pointer;
      font-family: inherit;
    }
    .compare-dock-btn.primary {
      background: color-mix(in srgb, var(--accent) 18%, var(--panel));
      border-color: var(--accent);
      color: var(--accent);
      font-weight: 600;
    }
    .compare-panel {
      position: fixed;
      inset: 0;
      z-index: 130;
      background: rgba(0,0,0,0.45);
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding: 1rem;
    }
    .compare-panel[hidden] { display: none !important; }
    .compare-panel-box {
      width: min(96vw, 52rem);
      max-height: min(82vh, 36rem);
      overflow: auto;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 1rem 1.1rem 1.15rem;
      box-shadow: 0 16px 40px rgba(0,0,0,0.35);
    }
    .compare-panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
    }
    .compare-panel-head h3 { margin: 0; font-size: 1rem; }
    .compare-table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }
    .compare-table th, .compare-table td {
      border-bottom: 1px solid var(--border);
      padding: 0.45rem 0.4rem;
      text-align: left;
      vertical-align: top;
    }
    .compare-table th { color: var(--muted); font-weight: 600; width: 5.5rem; }
    .compare-table a { color: var(--accent); }
    .card-main {
      display: flex;
      gap: 0.75rem;
      padding: 0.85rem;
      color: inherit;
      text-decoration: none;
      flex: 1;
      align-items: flex-start;
    }
    .card-main:hover { background: color-mix(in srgb, var(--accent) 8%, transparent); }
    .card-icon {
      width: 40px;
      height: 40px;
      border-radius: 8px;
      object-fit: cover;
      flex-shrink: 0;
      background: var(--panel);
    }
    .card-icon-ph {
      width: 40px;
      height: 40px;
      border-radius: 8px;
      background: var(--panel);
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .card-body { min-width: 0; }
    .card-title { margin: 0; padding-right: 3.6rem; font-size: 0.95rem; font-weight: 600; overflow-wrap: anywhere; }
    .fav-card .card-title { padding-right: 1.6rem; }
    .card-desc {
      margin: 0.25rem 0 0;
      font-size: 0.78rem;
      color: var(--muted);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .card-new-badge {
      font-size: 0.72em;
      margin-left: 0.2rem;
      vertical-align: super;
      line-height: 1;
    }
    .card-meta {
      font-size: 0.72rem;
      padding: 0 0.85rem 0.65rem;
      color: var(--muted);
    }
    .card-meta.local-guide { color: var(--accent); font-weight: 600; }
    @media (max-width: 860px) {
      .layout { grid-template-columns: minmax(0, 1fr); min-height: 0; }
      main { padding: .5rem .85rem 2rem; min-width: 0; overflow-wrap: anywhere; }
      #热门工具-0 .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .top-header { flex-wrap: wrap; }
      .top-toolbar { width: 100%; justify-content: center; font-size: .8rem; gap: .25rem .35rem; }
      .top-shortcuts { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; width: 100%; gap: .15rem .65rem; }
      .top-toolbar a { display: inline-flex; align-items: center; min-height: 2rem; }
      .top-header .global-search-wrap { min-width: 0; flex: 1 1 100%; max-width: none; order: 2; }
      .tag-filters .tag-chip { min-height: 2rem; font-size: .8rem; }
      body .lang-float { display: none; }
      .layout aside { padding: .45rem .85rem; min-width: 0; }
      .layout .sidebar-toggle { margin: 0; vertical-align: middle; }
      .mobile-links { display: inline-flex; flex-wrap: wrap; gap: .85rem; margin-left: .85rem; vertical-align: middle; }
      .mobile-links a { padding: .6rem 0; color: var(--accent); }
      aside {
        position: relative;
        max-height: none;
        border-right: none;
        border-bottom: 1px solid var(--border);
      }
      aside.is-collapsed .nav-g,
      aside.is-collapsed .nav-i,
      aside.is-collapsed .nav-fav { display: none; }
      .sidebar-toggle {
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
        padding: 0.35rem 0.6rem;
        border: 1px solid var(--border);
        border-radius: 6px;
        background: var(--card);
        color: var(--muted);
        cursor: pointer;
        font-size: 0.82rem;
        font-family: inherit;
        margin-bottom: 0.5rem;
      }
      .sidebar-toggle:hover { color: var(--text); border-color: var(--accent); }
    }
    @media (max-width: 600px) {
      #热门工具-0 .grid { grid-template-columns: minmax(0, 1fr); }
      .top { padding-inline: .6rem; }
      .top-toolbar .theme-btn { min-width: 2rem; padding-inline: .35rem; font-size: .76rem; }
      .top-toolbar .lang-btn, .top-toolbar .github-link { margin-left: 0; }
      .top-shortcuts { font-size: .72rem; column-gap: .38rem; }
      .top-promo-head + .top-promo-head { border-top: 1px solid var(--border); padding-top: .35rem; }
    }
    @media (min-width: 861px) {
      .sidebar-toggle, .mobile-links { display: none; }
    }
    .back-to-top {
      position: fixed;
      right: 1.25rem;
      bottom: 1.25rem;
      z-index: 100;
      width: 44px;
      height: 44px;
      padding: 0;
      border-radius: 50%;
      border: 1px solid var(--border);
      background: var(--card);
      color: var(--accent);
      font-size: 1.15rem;
      line-height: 1;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.2s, visibility 0.2s, background 0.15s, transform 0.15s;
    }
    .back-to-top:hover {
      background: var(--panel);
      color: var(--text);
      transform: translateY(-2px);
    }
    .back-to-top:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
    .back-to-top.is-visible {
      opacity: 1;
      visibility: visible;
    }
    .lang-float {
      position: fixed;
      right: 1.25rem;
      bottom: 4.75rem;
      z-index: 100;
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
    }
    .lang-float button {
      width: 40px;
      height: 32px;
      padding: 0;
      border-radius: 16px;
      border: 1px solid var(--border);
      background: var(--card);
      color: var(--accent);
      font-size: 0.75rem;
      font-weight: 600;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.25);
      transition: background 0.15s, color 0.15s, border-color 0.15s;
    }
    .lang-float button:hover {
      background: var(--panel);
      color: var(--text);
    }
    .lang-float button.is-active {
      background: var(--accent);
      color: #fff;
      border-color: var(--accent);
    }
    .lang-float .site-link {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: auto;
      min-width: 36px;
      padding: 0 0.4rem;
      height: 32px;
      border-radius: 16px;
      border: 1px solid var(--border);
      background: var(--card);
      color: var(--muted);
      cursor: pointer;
      font-family: inherit;
      font-weight: 500;
      transition: background 0.15s, color 0.15s;
    }
    .lang-float .site-link:hover {
      background: var(--panel);
      color: var(--text);
    }
    .site-footer {
      margin-top: 0;
      padding: 1.25rem 1.5rem 2.25rem;
      border-top: 1px solid var(--border);
      background: var(--panel);
      font-size: 0.75rem;
      color: var(--muted);
      line-height: 1.65;
      max-width: 1400px;
      margin-left: auto;
      margin-right: auto;
    }
    .site-footer p {
      margin: 0 0 0.5rem;
      max-width: 52rem;
    }
    .site-footer p:last-child {
      margin-bottom: 0;
    }
    .site-footer .site-tagline {
      color: var(--text);
      font-weight: 500;
    }
    .site-built {
      font-size: 0.7rem;
      opacity: 0.85;
    }
    .ad-slot { max-width: 80rem; margin: 0 auto; text-align: center; padding: 0 1rem; }
    .ad-slot::before { content: "广告"; display: block; font-size: 0.6rem; color: var(--muted); opacity: 0.5; margin-bottom: 0.25rem; }
    .ad-bottom { margin-top: 1rem; margin-bottom: 0; }
    .fav-hint {
      font-size: 0.75rem;
      font-weight: 400;
      color: var(--muted);
    }
    .fav-actions {
      display: inline-flex;
      gap: 0.35rem;
      margin-left: 0.5rem;
    }
    .fav-action-btn {
      font-size: 0.7rem;
      padding: 0.15rem 0.45rem;
      border-radius: 4px;
      border: 1px solid var(--border);
      background: var(--card);
      color: var(--muted);
      cursor: pointer;
      font-family: inherit;
    }
    .fav-action-btn:hover { color: var(--text); border-color: var(--accent); }
    .fav-empty {
      margin: 0;
      font-size: 0.85rem;
      color: var(--muted);
    }
    .fav-block.is-empty .fav-grid {
      display: none;
    }
    .fav-block:not(.is-empty) .fav-empty {
      display: none;
    }
    @media print {
      aside,
      .back-to-top,
      .lang-float,
      .compare-bar,
      .card-star,
      .card-compare,
      .compare-dock,
      .compare-panel,
      .top-toolbar,
      .top-promo-badge,
      .top-promo-features,
      .top-promo-trust,
      .top-promo-privacy {
        display: none !important;
      }
      .layout {
        grid-template-columns: 1fr !important;
        max-width: none !important;
      }
      body {
        background: #fff !important;
        color: #000 !important;
      }
      .card,
      .site-footer,
      header.top {
        background: #fff !important;
        border-color: #ccc !important;
      }
      a {
        color: #000 !important;
        text-decoration: underline;
      }
    }
  </style>
</head>
<body>
  <script>
  (function () {
    try {
      var t = localStorage.getItem("ainav-theme");
      if (t === "light" || t === "dark" || t === "system")
        document.documentElement.setAttribute("data-theme", t);
      else document.documentElement.setAttribute("data-theme", "system");
    } catch (e) {
      document.documentElement.setAttribute("data-theme", "system");
    }
  })();
  </script>
  <header class="top" id="page-top" tabindex="-1">
    <div class="top-header">
      <div class="global-search-wrap">
        <span class="global-search-icon">🔍</span>
        <input type="search" id="globalSearch" class="global-search" aria-label="搜索工具" data-i18n-aria="searchLabel" aria-keyshortcuts="/ Control+k Meta+k" placeholder="搜索工具名称或描述… ( / 或 Ctrl+K )" data-i18n-placeholder="searchPlaceholder" autocomplete="off" spellcheck="false">
      </div>
      <div class="top-toolbar" role="group" aria-label="外观" data-i18n-aria="toolbarLabel">
        <div class="top-shortcuts">
        <a href="free-tier.html" title="AI工具免费额度一览" data-i18n="freeTier" data-i18n-title="freeTierTitle">🆓 免费额度</a>
        <a href="ai-encyclopedia-2026.html" title="AI工具百科全书免费额度与产品说明" data-i18n="encyclopedia" data-i18n-title="encyclopediaTitle">AI工具百科</a>
        <a href="https://monkeycode-ai.com/?ic=019dd772-4515-776b-a158-a20e0ecbc25c" target="_blank" rel="noopener noreferrer sponsored" title="MonkeyCode 在线 AI 编程：免安装、云端环境、多模型" data-i18n="monkeyCode" data-i18n-title="monkeyCodeTitle">MonkeyCode</a>
        <a href="chrome/" title="Chrome 插件" data-i18n="chromeExt" data-i18n-title="chromeExtTitle">Chrome插件</a>
        </div>
        <button type="button" class="theme-btn" data-theme-set="system" data-i18n="themeSystem">跟随系统</button>
        <button type="button" class="theme-btn" data-theme-set="light" data-i18n="themeLight">浅色</button>
        <button type="button" class="theme-btn" data-theme-set="dark" data-i18n="themeDark">深色</button>
        <button type="button" class="theme-btn lang-btn" data-lang-set="zh">中</button>
        <button type="button" class="theme-btn lang-btn" data-lang-set="en">EN</button>
        <a class="github-link" href="https://github.com/shellsec/AINav" target="_blank" rel="noopener noreferrer" title="GitHub"><svg viewBox="0 0 16 16"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg></a>
        <a class="github-link" href="mailto:info@aiv123.com" title="联系邮箱" data-i18n-title="mailToTitle"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg></a>
      </div>
    </div>
    <div class="top-plans">
      ${buildHomeTopPlansHtml(esc)}
    </div>
    <div class="top-promo" role="group" aria-label="AI 代充与 API 服务" data-i18n-aria="promoAria">
      <div class="top-promo-head">
        <span class="top-promo-badge" data-i18n="promoOwnBadge">自营</span>
        <strong class="top-promo-title" data-i18n="promoTopUpTitle">Token2ROI · AI 代充</strong>
        <a class="top-promo-cta" href="https://token2roi.com/" target="_blank" rel="noopener noreferrer" data-i18n="promoTopUpCta">查看代充</a>
      </div>
      <div class="top-promo-head">
        <span class="top-promo-badge" data-i18n="promoBadge">合作推广</span>
        <strong class="top-promo-title" data-i18n="promoApiTitle">OfoxAI · 多模型 API</strong>
        <span class="top-promo-models" data-i18n-html="promoModels">
          <span>GPT / Claude / Gemini</span><span>100+ 模型</span><span>文本 / 图像 / 视频</span><span>支持缓存</span><span>不留存对话</span>
        </span>
        <span class="top-promo-title" data-i18n-html="promoTitle"><strong style="color:var(--accent2)">首充赠 $3</strong></span>
        <a class="top-promo-cta" href="https://ofox.io/x/aiv123" target="_blank" rel="noopener noreferrer sponsored" data-i18n="promoCta">立即注册</a>
      </div>
    </div>
  </header>
  <div class="layout">
    <aside>
      <button type="button" class="sidebar-toggle" id="sidebarToggle" aria-expanded="false" aria-label="展开/收起导航" data-i18n-aria="sidebarToggleAria" data-i18n="sidebarToggle">☰ 导航</button>
      <div class="mobile-links"><a href="ainews/index.html" data-i18n="newsLink">资讯</a><a href="skill/index.html" data-i18n="skillsLink">技能</a><a href="tools/index.html" data-i18n="toolsLink">工具详情</a></div>
      ${navHtml}
    </aside>
    <main>
      <div id="home-focus">
        <a href="local-model-plan.html" class="focus-shot">
          <img src="art/compute.jpg" width="1672" height="941" alt="">
          <span><b data-i18n="focusLocal">千问 4 本地部署</b><small data-i18n="focusLocalText">选模型、比速度、配显卡</small></span>
        </a>
        <a href="studio-lab.html" class="focus-shot">
          <img src="case-citrus/photos/05.jpg" width="1024" height="1024" alt="">
          <span><b data-i18n="focusStudio">工作室实战工坊</b><small data-i18n="focusStudioText">商品、短剧、游戏、小程序和 3D</small></span>
        </a>
        <a href="resets.html" class="focus-reset">
          <svg viewBox="0 0 64 64" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="3"><circle cx="32" cy="32" r="29" stroke-dasharray="1.5 4.57"/><path d="M16 18a21 21 0 1 1-4 20M16 9v11h11M32 18v14l10 6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span>
            <b>Codex <span data-i18n="resetTracker">重置监控</span> <em id="reset-zone">AI HOT · 北京时间</em></b>
            <small id="reset-last">最近重置　同步中…</small>
            <small id="reset-next">下次预告　同步中…</small>
            <small id="reset-preview" hidden></small>
          </span>
        </a>
      </div>
      <div class="tag-filters" id="tagFilters" role="group" aria-label="场景筛选" data-i18n-aria="tagFiltersAria">
        <span class="tag-filters-label" data-i18n="tagFiltersLabel">筛选</span>
        <button type="button" class="tag-chip is-active" data-tag="" data-i18n="tagAll">全部</button>
        <button type="button" class="tag-chip" data-tag="chat" data-i18n="tagChat">对话</button>
        <button type="button" class="tag-chip" data-tag="coding" data-i18n="tagCoding">编程</button>
        <button type="button" class="tag-chip" data-tag="search" data-i18n="tagSearch">搜索</button>
        <button type="button" class="tag-chip" data-tag="image" data-i18n="tagImage">图像</button>
        <button type="button" class="tag-chip" data-tag="video" data-i18n="tagVideo">视频</button>
        <button type="button" class="tag-chip" data-tag="cn" data-i18n="tagCn">国内</button>
        <button type="button" class="tag-chip" data-tag="intl" data-i18n="tagIntl">国际</button>
        <button type="button" class="tag-chip" data-tag="build" data-i18n="tagBuild">Agent/RAG</button>
        <button type="button" class="tag-chip" data-tag="local" data-i18n="localSetup">本地部署</button>
        <span class="global-search-count" id="searchCount" role="status"></span>
        <button type="button" class="tag-chip" id="clearSearch" data-i18n="clearSearch" hidden>清空搜索与筛选</button>
      </div>
      <section class="block fav-block is-empty" id="fav-block">
        <h2 class="block-title" data-i18n="catFav">常用收藏 <span class="fav-hint" data-i18n="favHint">点击各卡片右上角星标固定到此处</span><span class="fav-actions"><button type="button" class="fav-action-btn" id="favExport" data-i18n="favExport">导出</button><button type="button" class="fav-action-btn" id="favImport" data-i18n="favImport">导入</button></span></h2>
        <p class="fav-empty" id="favEmpty">暂无收藏；在下方分类中点亮 ☆ 即可出现在这里（数据保存在本机浏览器）。</p>
        <div class="grid fav-grid" id="favGrid" aria-live="polite"></div>
      </section>
      ${renderSections(tree)}
    </main>
  </div>
  <div class="ad-slot ad-bottom" id="ad-home-bottom">
    <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-6321431447511882" data-ad-slot="XXXXXXX" data-ad-format="auto" data-full-width-responsive="true"></ins>
  </div>
  <footer class="site-footer" role="contentinfo">
    <p class="site-tagline">本站强项：数据在本地、分类与扩展可定制、结构一目了然、覆盖面广（含 API 聚合、智能体与本地推理等）。</p>
    <p>本站为工具导航索引，所收录链接由各服务商自行运营；推广位为合作展示，不代表对其背书。</p>
    <p>使用任意外链服务时，请遵守所在地法律法规，并以各产品官网的条款、隐私政策与计费说明为准。</p>
    <p>本站不保证第三方网站的内容准确性、服务持续性、可用性及收费，亦不承担因访问或使用外链而产生的任何责任。</p>
    <p class="site-built">页面数据生成时间（构建）：${esc(generatedAtLabel)}（UTC 记录：${esc(generatedAt)}）</p>
    <p>${buildLegalFooterLinks()}</p>
  </footer>
  <div class="lang-float">
    <a class="lang-btn site-link" href="ainews/index.html" title="AI资讯公开快照" style="text-decoration:none;font-size:0.72rem;">资讯</a>
    <a class="lang-btn site-link" href="skill/index.html" title="AI技能与生态动态" style="text-decoration:none;font-size:0.72rem;">技能</a>
    <a class="lang-btn site-link" href="chrome/" target="_blank" title="Chrome插件" style="text-decoration:none;font-size:0.72rem;">插件</a>
    <button type="button" class="lang-btn" data-lang-set="en">EN</button>
    <button type="button" class="lang-btn" data-lang-set="zh">中</button>
  </div>
  <button type="button" class="back-to-top" id="backToTop" aria-label="返回顶部" title="返回顶部" data-i18n-aria="backTopAria" data-i18n="backTop">↑ Top</button>
  <div class="compare-dock" id="compareDock" hidden>
    <div class="compare-dock-inner">
      <span class="compare-dock-label" data-i18n="compareLabel">对比</span>
      <div class="compare-chips" id="compareChips"></div>
      <div class="compare-dock-actions">
        <button type="button" class="compare-dock-btn primary" id="compareOpen" data-i18n="compareOpen">查看对比</button>
        <button type="button" class="compare-dock-btn" id="compareClear" data-i18n="compareClear">清空</button>
      </div>
    </div>
  </div>
  <div class="compare-panel" id="comparePanel" hidden>
    <div class="compare-panel-box" role="dialog" aria-modal="true" aria-labelledby="comparePanelTitle">
      <div class="compare-panel-head">
        <h3 id="comparePanelTitle" data-i18n="comparePanelTitle">工具对比</h3>
        <button type="button" class="compare-dock-btn" id="compareClose" data-i18n="compareClose">关闭</button>
      </div>
      <div id="comparePanelBody"></div>
    </div>
  </div>
  <script>
(function () {
  var FAV_KEY = "ainav-favorites-v1";
  var THEME_KEY = "ainav-theme";
  var mainCardByLink = new Map();
  document.querySelectorAll("main article.card").forEach(function (c) {
    if (c.closest("#favGrid")) return;
    var lk = c.getAttribute("data-link");
    if (lk) mainCardByLink.set(lk, c);
  });

  function loadFavs() {
    try {
      var raw = localStorage.getItem(FAV_KEY);
      if (!raw) return [];
      var a = JSON.parse(raw);
      return Array.isArray(a) ? a : [];
    } catch (e) {
      return [];
    }
  }
  function saveFavs(list) {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(list));
    } catch (e) {}
  }
  function favIndex(list, link) {
    for (var i = 0; i < list.length; i++) if (list[i].link === link) return i;
    return -1;
  }
  function setStarBtn(btn, on) {
    var lang = (function(){ try { return localStorage.getItem("ainav-lang")||"zh"; }catch(e){return"zh";} })();
    btn.classList.toggle("is-on", on);
    btn.textContent = on ? "★" : "☆";
    btn.setAttribute("aria-label", on ? (lang==="en"?"Remove from favorites":"取消常用收藏") : (lang==="en"?"Add to favorites":"加入常用收藏"));
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }
  function readCardItem(article) {
    var img = article.querySelector(".card-icon");
    return {
      link: article.getAttribute("data-link") || "",
      title: article.getAttribute("data-title") || "",
      subtitle: article.getAttribute("data-subtitle") || "",
      iconSrc: img ? img.src : "",
    };
  }
  function syncCardStars(favs) {
    var links = {};
    for (var i = 0; i < favs.length; i++) links[favs[i].link] = true;
    document.querySelectorAll("article.card .card-star").forEach(function (btn) {
      var art = btn.closest("article.card");
      if (!art || art.closest("#favGrid")) return;
      var link = art.getAttribute("data-link");
      setStarBtn(btn, !!links[link]);
    });
  }
  function renderFavGrid(favs) {
    var grid = document.getElementById("favGrid");
    var block = document.getElementById("fav-block");
    if (!grid || !block) return;
    grid.innerHTML = "";
    var curLang = (function(){ try { return localStorage.getItem("ainav-lang") || "zh"; } catch(e){ return "zh"; } })();
    var frag = document.createDocumentFragment();
    for (var i = 0; i < favs.length; i++) {
      (function (item) {
        var art = document.createElement("article");
        art.className = "card fav-card";
        art.setAttribute("data-link", item.link);
        art.setAttribute("data-title", item.title);
        art.setAttribute("data-subtitle", item.subtitle || "");
        var star = document.createElement("button");
        star.type = "button";
        star.className = "card-star is-on";
        star.textContent = "★";
        star.setAttribute("aria-label", curLang === "en" ? "Remove from favorites" : "取消常用收藏");
        star.setAttribute("aria-pressed", "true");
        star.setAttribute("title", curLang === "en" ? "Favorites" : "常用收藏");
        var main = document.createElement("a");
        main.className = "card-main";
        main.href = item.link;
        main.target = "_blank";
        main.rel = "noopener noreferrer";
        if (item.iconSrc) {
          var im = document.createElement("img");
          im.className = "card-icon";
          im.src = item.iconSrc;
          im.alt = "";
          im.width = 40;
          im.height = 40;
          im.loading = "lazy";
          im.decoding = "async";
          main.appendChild(im);
        } else {
          var ph = document.createElement("span");
          ph.className = "card-icon-ph";
          main.appendChild(ph);
        }
        var body = document.createElement("div");
        body.className = "card-body";
        var h3 = document.createElement("h3");
        h3.className = "card-title";
        h3.textContent = item.title || item.link;
        var p = document.createElement("p");
        p.className = "card-desc";
        p.textContent = item.subtitle || "";
        body.appendChild(h3);
        body.appendChild(p);
        main.appendChild(body);
        art.appendChild(star);
        art.appendChild(main);
        frag.appendChild(art);
      })(favs[i]);
    }
    grid.appendChild(frag);
    block.classList.toggle("is-empty", favs.length === 0);
  }
  function applyFavs(favs) {
    syncCardStars(favs);
    renderFavGrid(favs);
  }
  function toggleByLink(link) {
    if (!link) return;
    var favs = loadFavs();
    var idx = favIndex(favs, link);
    if (idx >= 0) {
      favs.splice(idx, 1);
    } else {
      var art = mainCardByLink.get(link);
      if (!art) return;
      var item = readCardItem(art);
      if (!item.link) return;
      favs.push(item);
    }
    saveFavs(favs);
    applyFavs(favs);
  }

  document.addEventListener(
    "click",
    function (e) {
      var star = e.target.closest(".card-star");
      if (!star) return;
      var art = star.closest("article.card");
      if (!art) return;
      e.preventDefault();
      e.stopPropagation();
      var link = art.getAttribute("data-link");
      if (art.closest("#favGrid")) {
        var favs = loadFavs();
        var idx = favIndex(favs, link);
        if (idx >= 0) {
          favs.splice(idx, 1);
          saveFavs(favs);
          applyFavs(favs);
        }
        return;
      }
      toggleByLink(link);
    },
    true
  );

  applyFavs(loadFavs());

  /* ---- Compare basket (max 4) ---- */
  var COMPARE_KEY = "ainav-compare-v1";
  var COMPARE_MAX = 4;
  function loadCompare() {
    try {
      var raw = localStorage.getItem(COMPARE_KEY);
      if (!raw) return [];
      var a = JSON.parse(raw);
      return Array.isArray(a) ? a.slice(0, COMPARE_MAX) : [];
    } catch (e) { return []; }
  }
  function saveCompare(list) {
    try { localStorage.setItem(COMPARE_KEY, JSON.stringify(list.slice(0, COMPARE_MAX))); } catch (e) {}
  }
  function syncCompareBtns(list) {
    var map = {};
    for (var i = 0; i < list.length; i++) map[list[i].link] = true;
    document.querySelectorAll("article.card .card-compare").forEach(function (btn) {
      var art = btn.closest("article.card");
      if (!art || art.closest("#favGrid")) return;
      var on = !!map[art.getAttribute("data-link")];
      btn.classList.toggle("is-on", on);
      var lang = (function(){ try { return localStorage.getItem("ainav-lang")||"zh"; }catch(e){return"zh";} })();
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.title = on ? (lang==="en"?"Remove from compare":"移出对比") : (lang==="en"?"Add to compare":"加入对比");
    });
  }
  function renderCompareDock(list) {
    var dock = document.getElementById("compareDock");
    var chips = document.getElementById("compareChips");
    if (!dock || !chips) return;
    dock.hidden = list.length === 0;
    chips.innerHTML = "";
    list.forEach(function (item, idx) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "compare-chip";
      b.textContent = item.title || item.link;
      b.title = "移除";
      b.addEventListener("click", function () {
        var next = loadCompare();
        next.splice(idx, 1);
        saveCompare(next);
        applyCompare(next);
      });
      chips.appendChild(b);
    });
  }
  function applyCompare(list) {
    syncCompareBtns(list);
    renderCompareDock(list);
  }
  function toggleCompare(art) {
    if (!art) return;
    var item = {
      link: art.getAttribute("data-link") || "",
      title: art.getAttribute("data-title") || "",
      subtitle: art.getAttribute("data-subtitle") || "",
      free: art.getAttribute("data-free") || "",
      tags: art.getAttribute("data-tags") || "",
    };
    if (!item.link) return;
    var list = loadCompare();
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].link === item.link) { idx = i; break; }
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      if (list.length >= COMPARE_MAX) {
        var lang = (function(){ try { return localStorage.getItem("ainav-lang")||"zh"; }catch(e){return"zh";} })();
        alert(lang === "en" ? "Compare up to " + COMPARE_MAX + " tools" : "最多对比 " + COMPARE_MAX + " 个工具");
        return;
      }
      list.push(item);
    }
    saveCompare(list);
    applyCompare(list);
  }
  function openComparePanel() {
    var list = loadCompare();
    var panel = document.getElementById("comparePanel");
    var body = document.getElementById("comparePanelBody");
    if (!panel || !body || !list.length) return;
    var lang = (function(){ try { return localStorage.getItem("ainav-lang")||"zh"; }catch(e){return"zh";} })();
    var rows = [
      { k: lang==="en"?"Name":"名称", v: list.map(function(i){ return '<a href="'+i.link+'" target="_blank" rel="noopener noreferrer">'+escHtml(i.title||i.link)+'</a>'; }) },
      { k: lang==="en"?"Summary":"简介", v: list.map(function(i){ return escHtml(i.subtitle||"—"); }) },
      { k: lang==="en"?"Free tier":"免费档", v: list.map(function(i){ return escHtml(i.free|| (lang==="en"?"Unverified":"未核实")); }) },
      { k: lang==="en"?"Tags":"标签", v: list.map(function(i){ return escHtml((i.tags||"").replace(/\s+/g,", ")||"—"); }) },
      { k: lang==="en"?"Links":"链接", v: list.map(function(i){
        return '<a href="'+i.link+'" target="_blank" rel="noopener noreferrer">'+(lang==="en"?"Open":"打开")+'</a>' +
          ' · <a href="free-tier.html">'+(lang==="en"?"Free tier":"免费额度")+'</a>';
      }) },
    ];
    var html = '<table class="compare-table"><tbody>';
    rows.forEach(function(r){
      html += '<tr><th>'+r.k+'</th>' + r.v.map(function(c){ return '<td>'+c+'</td>'; }).join('') + '</tr>';
    });
    html += '</tbody></table>';
    if (list.length >= 2) {
      html += '<p style="margin:0.75rem 0 0;font-size:0.78rem;color:var(--muted)">' +
        (lang==="en"
          ? 'Tip: for coding/agent plans see Coding / Agent comparison pages.'
          : '提示：编程/Agent 深度横评见「编程套餐」「Agent」页。') +
        ' <a href="coding-plan.html">coding-plan</a> · <a href="agent-plan.html">agent-plan</a> · <a href="model-plan.html">model-plan</a></p>';
    }
    body.innerHTML = html;
    panel.hidden = false;
  }
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  document.addEventListener("click", function (e) {
    var cmp = e.target.closest(".card-compare");
    if (cmp) {
      var art = cmp.closest("article.card");
      if (!art || art.closest("#favGrid")) return;
      e.preventDefault();
      e.stopPropagation();
      toggleCompare(art);
      return;
    }
    if (e.target.id === "compareOpen") { openComparePanel(); return; }
    if (e.target.id === "compareClear") { saveCompare([]); applyCompare([]); return; }
    if (e.target.id === "compareClose" || e.target.id === "comparePanel") {
      var panel = document.getElementById("comparePanel");
      if (panel) panel.hidden = true;
    }
  }, true);
  applyCompare(loadCompare());

  function setTheme(mode) {
    if (mode !== "light" && mode !== "dark" && mode !== "system") mode = "system";
    document.documentElement.setAttribute("data-theme", mode);
    try {
      localStorage.setItem(THEME_KEY, mode);
    } catch (e) {}
    document.querySelectorAll(".theme-btn[data-theme-set]").forEach(function (b) {
      var m = b.getAttribute("data-theme-set");
      b.classList.toggle("is-active", m === mode);
      b.setAttribute("aria-pressed", m === mode ? "true" : "false");
    });
  }
  var cur = "system";
  try {
    var s = localStorage.getItem(THEME_KEY);
    if (s === "light" || s === "dark" || s === "system") cur = s;
  } catch (e) {}
  setTheme(cur);
  document.querySelectorAll(".theme-btn[data-theme-set]").forEach(function (b) {
    b.addEventListener("click", function () {
      setTheme(b.getAttribute("data-theme-set"));
    });
  });

  /* ---- Promo code click-to-copy ---- */
  document.addEventListener("click", function (e) {
    var codeEl = e.target.closest(".top-promo-code");
    if (!codeEl) return;
    e.preventDefault();
    e.stopPropagation();
    var code = codeEl.getAttribute("data-code") || codeEl.textContent.trim();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(function () { showCopyTip(codeEl, code); });
    } else {
      var ta = document.createElement("textarea");
      ta.value = code;
      ta.style.cssText = "position:fixed;left:-9999px";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); showCopyTip(codeEl, code); } catch (ex) {}
      document.body.removeChild(ta);
    }
  });
  function showCopyTip(el, code) {
    var lang = "zh";
    try { lang = localStorage.getItem("ainav-lang") || "zh"; } catch (e2) {}
    var tip = lang === "en" ? "Copied!" : "已复制!";
    el.textContent = code + " " + tip;
    setTimeout(function () {
      el.textContent = code;
    }, 1500);
  }

  var btn = document.getElementById("backToTop");
  if (btn) {
    function syncScroll() {
      btn.classList.toggle("is-visible", window.scrollY > 380);
    }
    window.addEventListener("scroll", syncScroll, { passive: true });
    syncScroll();
    btn.addEventListener("click", function () {
      var reduce = false;
      try {
        reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      } catch (e3) {}
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      var top = document.getElementById("page-top");
      if (top) {
        try {
          top.focus({ preventScroll: true });
        } catch (e2) {}
      }
    });
  }

  /* ---- Global Search + Tag Filters ---- */
  var searchInput = document.getElementById("globalSearch");
  var searchCountEl = document.getElementById("searchCount");
  var clearSearch = document.getElementById("clearSearch");
  var tagChips = document.querySelectorAll("#tagFilters [data-tag]");
  var allBlocks = document.querySelectorAll("main > .block, main .block.group > .block");
  var allCards = document.querySelectorAll("main article.card:not(.fav-card)");
  var activeTag = "";
  var englishTitles = {};
  var englishDescs = {};
  var searchTimer;
  if (searchInput) {
    searchInput.addEventListener("input", function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(runGlobalSearch, 120);
    });
    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !e.isComposing) {
        e.preventDefault();
        searchInput.value = "";
        runGlobalSearch();
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.defaultPrevented || e.isComposing || e.altKey || e.shiftKey) return;
      var shortcut = e.ctrlKey || e.metaKey ? e.key.toLowerCase() === "k" : e.key === "/";
      if (!shortcut || e.target.isContentEditable || e.target.closest("input, textarea, select")) return;
      if (document.querySelector("#comparePanel:not([hidden])")) return;
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    });
  }
  clearSearch.addEventListener("click", function () {
    searchInput.value = "";
    activeTag = "";
    runGlobalSearch();
    searchInput.focus();
  });
  document.addEventListener("ainav:language", function (event) {
    englishTitles = event.detail._toolTitles || {};
    englishDescs = event.detail._toolDescs || {};
    runGlobalSearch();
  });
  tagChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      activeTag = chip.getAttribute("data-tag") || "";
      runGlobalSearch();
    });
  });
  function runGlobalSearch() {
    clearTimeout(searchTimer);
    var q = (searchInput && searchInput.value || "").trim().toLowerCase();
    var filtering = Boolean(q || activeTag);
    document.getElementById("home-focus").hidden = filtering && activeTag !== "local" && !/重置|reset|额度|倒计时|ai ?hot/.test(q);
    clearSearch.hidden = !filtering;
    tagChips.forEach(function (chip) {
      var active = chip.getAttribute("data-tag") === activeTag;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    });
    var terms = q.split(/\\s+/);
    var seenLocal = new Set();
    var visible = 0;
    allCards.forEach(function (c) {
      if (c.closest("#favGrid")) return;
      var title = c.getAttribute("data-title") || "";
      var haystack = q && [title, c.getAttribute("data-subtitle"), c.getAttribute("data-keywords"), englishTitles[title], englishDescs[title]].join(" ").toLowerCase();
      var matchQ = !q || terms.every(function (word) { return haystack.includes(word); });
      var matchTag = !activeTag || (c.getAttribute("data-tags") || "").split(" ").includes(activeTag);
      var show = matchQ && matchTag;
      if (show && activeTag === "local") {
        var link = c.getAttribute("data-link");
        show = !seenLocal.has(link);
        seenLocal.add(link);
      }
      c.classList.toggle("is-search-hidden", !show);
      if (show) visible++;
    });
    allBlocks.forEach(function (b) {
      b.classList.toggle("is-search-hidden", filtering && !b.querySelector("article.card:not(.fav-card):not(.is-search-hidden)"));
    });
    if (!filtering) {
      searchCountEl.textContent = "";
    } else if (document.documentElement.lang === "en") {
      searchCountEl.textContent = visible ? visible + (visible === 1 ? " result" : " results") : "No results";
    } else {
      searchCountEl.textContent = visible ? visible + " 项" : "无结果";
    }
  }

  /* ---- Sidebar Toggle (mobile) ---- */
  var sidebarToggle = document.getElementById("sidebarToggle");
  var asideEl = document.querySelector("aside");
  if (sidebarToggle && asideEl) {
    sidebarToggle.addEventListener("click", function () {
      asideEl.classList.toggle("is-collapsed");
      this.setAttribute("aria-expanded", String(!asideEl.classList.contains("is-collapsed")));
      var lang = (function(){ try { return localStorage.getItem("ainav-lang")||"zh"; }catch(e){return"zh";} })();
      this.textContent = asideEl.classList.contains("is-collapsed")
        ? (lang === "en" ? "☰ Menu" : "☰ 导航")
        : (lang === "en" ? "✕ Close" : "✕ 收起");
    });
    asideEl.classList.add("is-collapsed");
  }

  /* ---- Fav Import / Export ---- */
  var favExportBtn = document.getElementById("favExport");
  var favImportBtn = document.getElementById("favImport");
  if (favExportBtn) {
    favExportBtn.addEventListener("click", function () {
      var favs = loadFavs();
      if (!favs.length) { var _l = (function(){ try { return localStorage.getItem("ainav-lang")||"zh"; }catch(e){return"zh";} })(); alert(_l==="en"?"No favorites to export":"暂无收藏可导出"); return; }
      var blob = new Blob([JSON.stringify(favs, null, 2)], { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "ai-nav-favorites.json";
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }
  if (favImportBtn) {
    favImportBtn.addEventListener("click", function () {
      var input = document.createElement("input");
      input.type = "file";
      input.accept = ".json";
      input.addEventListener("change", function () {
        var file = input.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
          try {
            var imported = JSON.parse(ev.target.result);
            if (!Array.isArray(imported)) throw new Error("格式错误");
            var favs = loadFavs();
            var seen = {};
            for (var i = 0; i < favs.length; i++) seen[favs[i].link] = true;
            var added = 0;
            for (var j = 0; j < imported.length; j++) {
              var it = imported[j];
              if (it && it.link && it.title && !seen[it.link]) {
                favs.push({ link: it.link, title: it.title, subtitle: it.subtitle || "", iconSrc: it.iconSrc || "" });
                seen[it.link] = true;
                added++;
              }
            }
            saveFavs(favs);
            applyFavs(favs);
            var _l2 = (function(){ try { return localStorage.getItem("ainav-lang")||"zh"; }catch(e){return"zh";} })();
            if (_l2==="en") { alert("Import done, " + added + " added"); } else { alert("导入完成，新增 " + added + " 条收藏"); }
          } catch (e) { var _l3 = (function(){ try { return localStorage.getItem("ainav-lang")||"zh"; }catch(e2){return"zh";} })(); alert(_l3==="en"?"Import failed: "+e.message:"导入失败："+e.message); }
        };
        reader.readAsText(file);
      });
      input.click();
    });
  }
})();

  /* ---- i18n Language Switching ---- */
  (function () {
    var LANG_KEY = "ainav-lang";
    var i18nDict = {
      en: {
        /* -- top bar -- */
        searchPlaceholder: "Search tools… ( / or Ctrl+K )",
        searchLabel: "Search tools",
        clearSearch: "Clear search and filters",
        tagFiltersAria: "Scenario filters",
        tagFiltersLabel: "Filter",
        tagAll: "All",
        tagChat: "Chat",
        tagCoding: "Coding",
        localSetup: "Local AI setup",
        localHardware: "Local AI hardware",
        localStudio: "Local AI studio",
        studioDesk: "Studio orders",
        focusLocal: "Run Qwen4 locally",
        focusLocalText: "Models, speed and GPUs",
        radioRun: "Radio studio run",
        studioRoadmap: "Studio roadmap",
        blenderHardware: "Blender hardware",
        studioPlaybook: "Studio field guide",
        marketLab: "AI product lab",
        marketLabTitle: "Research demand, compare alternatives and test a new product before launch",
        trafficLab: "Audience growth",
        imaginationLab: "Imagination lab",
        studioProjects: "Freelance projects",
        studioLab: "Studio projects",
        agentTeams: "Agent teams",
        studioLine: "Production QA",
        harnessLab: "Agent workspaces",
        focusStudio: "Studio projects",
        focusStudioText: "Ads, film, games, apps and 3D",
        resetTracker: "Reset tracker",
        localHardwareTitle: "Compare GPU and model pairings, benchmarks and cost per usable output",
        localSetupTitle: "Find local AI tools by task and platform and export a deployment checklist",
        localChecklist: "Setup checklist",
        tagSearch: "Search",
        tagImage: "Image",
        tagVideo: "Video",
        tagCn: "China",
        tagIntl: "Intl",
        tagBuild: "Agent/RAG",
        compareLabel: "Compare",
        compareOpen: "Open",
        compareClear: "Clear",
        compareClose: "Close",
        comparePanelTitle: "Tool compare",
        compareAdd: "Add to compare",
        compareAddAria: "Add to compare",
        cardFreeTier: "Free tier",
        toolbarLabel: "Appearance",
        encyclopedia: "AI Encyclopedia",
        encyclopediaTitle: "AI Tool Encyclopedia – Free Tiers & Descriptions",
        freeTier: "🆓 Free Tier",
        freeTierTitle: "AI Tool Free Tier Dashboard",
        tokenOptimize: "Token Opt",
        tokenOptimizeTitle: "Token optimization for Cursor / Claude Code / Codex",
        codingPlan: "Coding Plans",
        codingPlanTitle: "AI Coding Plan Comparison & Buying Guide",
        aiRoi: "AI Skills Rollout Audit",
        aiRoiTitle: "180+ scenarios & skills · checklist to rollout · ROI · offline",
        thinkingFramework: "AI Thinking",
        thinkingFrameworkTitle: "Ideate · Ask · Plan · Debug · Agent · Prompt guide",
        chromeExt: "Chrome Extension",
        chromeExtTitle: "Chrome Extension",
        monkeyCode: "MonkeyCode",
        monkeyCodeTitle: "MonkeyCode — online AI coding, cloud IDE, multi-model",
        themeSystem: "System",
        themeLight: "Light",
        themeDark: "Dark",
        promoBadge: "Sponsored",
        promoAria: "AI top-up and API services",
        promoOwnBadge: "Our service",
        promoTopUpTitle: "Token2ROI · AI top-up service",
        promoTopUpCta: "View top-up options",
        promoApiTitle: "OfoxAI · Multi-model API",
        promoModels: '<span>GPT / Claude / Gemini</span><span>100+ models</span><span>Text / image / video</span><span>Caching</span><span>No conversation retention</span>',
        promoTitle: '<strong style="color:var(--accent2)">Extra $3 on first top-up</strong>',
        promoCta: "Sign up",
        promoRef: '',
        mailToTitle: "Contact Email",
        /* -- sidebar & fav -- */
        sidebarToggle: "☰ Menu",
        newsLink: "News", skillsLink: "Skills", toolsLink: "Tools",
        sidebarToggleAria: "Toggle navigation",
        catFav: "★ Favorites",
        favHint: "Star a card to pin it here",
        favExport: "Export",
        favImport: "Import",
        backTop: "↑ Top",
        backTopAria: "Back to top",
        /* -- categories -- */
        catHotTools: "Hot Tools",
        catAIChat: "AI Chat",
        catAISearch: "AI Search",
        catAIOffice: "AI Office",
        catAIJobHunting: "AI Job Hunting",
        catResumeTools: "Resume Tools",
        catInterviewAI: "Interview AI",
        catEfficiency: "Efficiency",
        catDocTools: "Document Tools",
        catOfficeMeeting: "Meetings",
        catExcel: "Excel / Spreadsheets",
        catPPT: "Slides (PPT)",
        catMindMap: "Mind Maps",
        catAIWriting: "AI Writing",
        catAICoding: "AI Coding",
        catAIImage: "AI Image",
        catCommonTools: "Common Tools",
        catBgRemove: "Background Removal",
        catPersonRemove: "Person Removal",
        catAIVideo: "AI Video",
        catAIAudio: "AI Audio",
        catAIMusic: "AI Music & Singing",
        catAIDesign: "AI Design",
        catUI3D: "UI · AI 3D & Visual Design",
        catAITranslation: "AI Translation",
        catAIPrompts: "AI Prompts",
        catAIDetection: "AI Content Detection",
        catAILaw: "AI Legal",
        catAIBooks: "AI Books",
        catAIModels: "Open-Source Models",
        catAILearning: "AI Learning Sites",
        catAIFramework: "AI Dev Frameworks",
        catAPIRouter: "AI API · Routing · Inference Cloud",
        catAgentWorkflow: "AI Agents · Workflow & Automation",
        catAIUsecases: "AI Use Cases · Scenarios & Best Practices",
        catLLMGateway: "LLM Gateway · Proxy · SDK & Observability",
        catMCP: "MCP · Model Context Protocol",
        catRAG: "RAG · Vector DB & Retrieval",
        catAIKnowledge: "AI Knowledge Base & Notes",
        catLocalInfer: "Local & Private · Inference Engine",
        catBrowserAuto: "Browser Automation",
        catVoiceRealtime: "Voice · TTS/ASR & Realtime",
        catAIMeeting: "AI Meeting & Transcripts",
        catDataTrain: "Data · Fine-tuning & Evaluation",
        catPaperRanking: "Papers · News & Rankings",
        catCLI: "CLI & Terminal AI",
        catTokenOpt: "Token Optimization · Cursor / Claude Code / Codex",
        catAgentMemory: "Agent Memory · Long-term Context & State",
        catAIVideo: "AI Video Generation · Motion & Digital Human",
        catAIResearch: "AI Research · Academic Search & Automation",
        catAIBrowser: "AI Browser & New Paradigms",
        catEdgeHardware: "Hardware · Edge Inference",
        catCompliance: "AI Compliance & Standards",
        catNetPrivacy: "Network · Privacy & Security",
        catGEO: "GEO / AEO · AI Search Optimization",
        catTempEmail: "Temp Email · Anonymous Inbox",
        catSMSVerify: "SMS Verify · Virtual Numbers",
        catAIBooksExt: "AI Classic Books & Textbooks",
        catAIRankings: "AI Rankings · Product & Tool Charts",
        catAISkillHub: "AI Skill · Prompt Skills & Tool Market"${toolI18nInjection}
      },
      zh: {
        /* -- top bar -- */
        searchPlaceholder: "搜索工具名称或描述… ( / 或 Ctrl+K )",
        searchLabel: "搜索工具",
        clearSearch: "清空搜索与筛选",
        tagFiltersAria: "场景筛选",
        tagFiltersLabel: "筛选",
        tagAll: "全部",
        tagChat: "对话",
        tagCoding: "编程",
        localSetup: "本地部署",
        localHardware: "硬件搭配",
        localStudio: "OPC 算力池",
        studioDesk: "工作室接单台",
        focusLocal: "千问 4 本地部署",
        focusLocalText: "选模型、比速度、配显卡",
        radioRun: "收音机交付实录",
        studioRoadmap: "工作室投入路线图",
        blenderHardware: "建模购机指南",
        studioPlaybook: "工作室 60 问",
        marketLab: "AI 新品实战",
        marketLabTitle: "做市场调研、比较竞品，从需求验证走到新品打样",
        trafficLab: "流量实战",
        imaginationLab: "想象力实验室",
        studioProjects: "接单项目库",
        studioLab: "实战工坊",
        agentTeams: "AI 组队选型",
        studioLine: "生产与验收",
        harnessLab: "多 Agent 工作台",
        focusStudio: "工作室实战工坊",
        focusStudioText: "商品、短剧、游戏、小程序和 3D",
        resetTracker: "重置监控",
        localHardwareTitle: "按成品选模型和显卡，比较 X99、V100、5060 Ti 与 MiniMax H3 的搭配",
        localSetupTitle: "按任务和平台选本地 AI 工具，生成私有化部署清单",
        localChecklist: "部署清单",
        tagSearch: "搜索",
        tagImage: "图像",
        tagVideo: "视频",
        tagCn: "国内",
        tagIntl: "国际",
        tagBuild: "Agent/RAG",
        compareLabel: "对比",
        compareOpen: "查看对比",
        compareClear: "清空",
        compareClose: "关闭",
        comparePanelTitle: "工具对比",
        compareAdd: "加入对比",
        compareAddAria: "加入对比",
        cardFreeTier: "免费额度",
        toolbarLabel: "外观",
        encyclopedia: "AI工具百科",
        encyclopediaTitle: "AI工具百科全书免费额度与产品说明",
        freeTier: "🆓 免费额度",
        freeTierTitle: "AI工具免费额度一览",
        tokenOptimize: "Token优化",
        tokenOptimizeTitle: "Cursor / Claude Code / Codex Token 优化安装配置与最佳实践",
        codingPlan: "编程套餐横评",
        codingPlanTitle: "国内外AI编程套餐价格对比与选购推荐",
        aiRoi: "AI 技能落地自查",
        aiRoiTitle: "180+ 场景与技能 · 清单到落地 · ROI · 离线可用",
        thinkingFramework: "AI第一思考",
        thinkingFrameworkTitle: "Ideate · Ask · Plan · Debug · Agent · 提示词指南",
        chromeExt: "Chrome插件",
        chromeExtTitle: "Chrome 插件",
        monkeyCode: "MonkeyCode",
        monkeyCodeTitle: "MonkeyCode 在线 AI 编程：免安装、云端环境、多模型",
        themeSystem: "跟随系统",
        themeLight: "浅色",
        themeDark: "深色",
        promoBadge: "合作推广",
        promoAria: "AI 代充与 API 服务",
        promoOwnBadge: "自营",
        promoTopUpTitle: "Token2ROI · AI 代充",
        promoTopUpCta: "查看代充",
        promoApiTitle: "OfoxAI · 多模型 API",
        promoModels: '<span>GPT / Claude / Gemini</span><span>100+ 模型</span><span>文本 / 图像 / 视频</span><span>支持缓存</span><span>不留存对话</span>',
        promoTitle: '<strong style="color:var(--accent2)">首充赠 $3</strong>',
        promoCta: "立即注册",
        promoRef: '',
        mailToTitle: "联系邮箱",
        /* -- sidebar & fav -- */
        sidebarToggle: "☰ 导航",
        newsLink: "资讯", skillsLink: "技能", toolsLink: "工具详情",
        sidebarToggleAria: "展开/收起导航",
        catFav: "★ 常用收藏",
        favHint: "点击各卡片右上角星标固定到此处",
        favExport: "导出",
        favImport: "导入",
        backTop: "↑ Top",
        backTopAria: "返回顶部",
        /* -- categories -- */
        catHotTools: "热门工具",
        catAIChat: "AI 聊天对话",
        catAISearch: "AI 搜索工具",
        catAIOffice: "AI 办公工具",
        catAIJobHunting: "AI 求职招聘",
        catResumeTools: "简历工具",
        catInterviewAI: "面试助手",
        catEfficiency: "效率提升",
        catDocTools: "文档工具",
        catOfficeMeeting: "办公会议",
        catExcel: "Excel表格",
        catPPT: "幻灯片(PPT)",
        catMindMap: "思维导图",
        catAIWriting: "AI 写作工具",
        catAICoding: "AI 编程工具",
        catAIImage: "AI 图像工具",
        catCommonTools: "常用工具",
        catBgRemove: "背景移除",
        catPersonRemove: "人物抹除",
        catAIVideo: "AI 视频工具",
        catAIAudio: "AI 音频工具",
        catAIMusic: "AI 音乐 · 唱歌与配乐",
        catAIDesign: "AI 设计工具",
        catUI3D: "前端 UI · AI 3D 与视觉设计",
        catAITranslation: "AI 翻译工具",
        catAIPrompts: "AI 指令提示",
        catAIDetection: "AI 内容检测",
        catAILaw: "AI 法律助手",
        catAIBooks: "AI 经典书籍",
        catAIModels: "AI 开源模型",
        catAILearning: "AI 学习网站",
        catAIFramework: "AI 开发框架",
        catAPIRouter: "AI 模型 API · 路由聚合 · 推理云",
        catAgentWorkflow: "AI 智能体 · 工作流与自动化",
        catAIUsecases: "AI 场景 · 用例与最佳实践",
        catLLMGateway: "LLM 网关 · 代理 · SDK 与可观测",
        catMCP: "MCP · 模型上下文协议与工具生态",
        catRAG: "RAG · 向量库与检索基建",
        catAIKnowledge: "AI 知识库 · 笔记与企业检索",
        catLocalInfer: "本地与私有化 · 推理引擎",
        catBrowserAuto: "浏览器自动化 · 电脑操控",
        catVoiceRealtime: "语音 · TTS/ASR 与实时多模态",
        catAIMeeting: "AI 会议与语音纪要",
        catDataTrain: "数据 · 微调 · 合成与评测",
        catPaperRanking: "论文 · 资讯 · 榜单与评测",
        catCLI: "终端与 CLI 上的 AI",
        catTokenOpt: "Token 优化 · Cursor / Claude Code / Codex",
        catAgentMemory: "Agent 记忆 · 长期上下文与状态管理",
        catAIVideo: "AI 视频生成 · 动效与数字人",
        catAIResearch: "AI 科研 · 学术搜索与自动化",
        catAIBrowser: "AI 浏览器与新形态",
        catEdgeHardware: "硬件 · 边缘推理与跑分",
        catCompliance: "AI 合规与标准",
        catNetPrivacy: "网络工具 · 隐私与安全",
        catGEO: "GEO / AEO · AI 搜索优化",
        catTempEmail: "临时邮箱 · 匿名收件",
        catSMSVerify: "接码 · 短信验证与虚拟号",
        catAIBooksExt: "AI 经典书籍与教材",
        catAIRankings: "AI 榜单 · 产品与工具排行",
        catAISkillHub: "AI Skill · 提示技能与工具市场"
      }
    };

    function applyLang(lang) {
      if (lang !== "zh" && lang !== "en") lang = "zh";
      var dict = i18nDict[lang] || i18nDict.zh;
      document.documentElement.setAttribute("lang", lang === "en" ? "en" : "zh-CN");
      try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}

      /* data-i18n: set textContent */
      document.querySelectorAll("[data-i18n]").forEach(function (el) {
        var key = el.getAttribute("data-i18n");
        if (dict[key] !== undefined) el.textContent = dict[key];
      });
      /* data-i18n-placeholder */
      document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
        var key = el.getAttribute("data-i18n-placeholder");
        if (dict[key] !== undefined) el.setAttribute("placeholder", dict[key]);
      });
      /* data-i18n-html: set innerHTML for elements containing child tags */
      document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
        var key = el.getAttribute("data-i18n-html");
        if (dict[key] !== undefined) el.innerHTML = dict[key];
      });
      /* data-i18n-title */
      document.querySelectorAll("[data-i18n-title]").forEach(function (el) {
        var key = el.getAttribute("data-i18n-title");
        if (dict[key] !== undefined) el.setAttribute("title", dict[key]);
      });
      /* Translate all card titles and descriptions (including fav cards) */
      var titleMap = dict._toolTitles || {};
      var descMap = dict._toolDescs || {};
      document.querySelectorAll("article.card").forEach(function (card) {
        var origTitle = card.getAttribute("data-title") || "";
        var origDesc = card.getAttribute("data-subtitle") || "";
        var h3 = card.querySelector(".card-title");
        var p = card.querySelector(".card-desc");
        if (lang === "en") {
          if (h3 && titleMap[origTitle]) h3.textContent = titleMap[origTitle];
          if (p && descMap[origTitle]) p.textContent = descMap[origTitle];
        } else {
          /* restore Chinese from data attributes */
          if (h3) h3.textContent = origTitle;
          if (p) p.textContent = origDesc;
        }
      });
      /* data-i18n-aria */
      document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
        var key = el.getAttribute("data-i18n-aria");
        if (dict[key] !== undefined) el.setAttribute("aria-label", dict[key]);
      });

      document.dispatchEvent(new CustomEvent("ainav:language", { detail: i18nDict.en }));

      /* Highlight active lang button */
      document.querySelectorAll(".lang-btn[data-lang-set]").forEach(function (b) {
        var active = b.getAttribute("data-lang-set") === lang;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }

    /* Bind lang buttons */
    document.querySelectorAll(".lang-btn[data-lang-set]").forEach(function (b) {
      b.addEventListener("click", function () {
        applyLang(b.getAttribute("data-lang-set"));
      });
    });

    /* Init */
    var initLang = "zh";
    try {
      var s = localStorage.getItem(LANG_KEY);
      if (s === "en" || s === "zh") initLang = s;
    } catch (e) {}
    applyLang(initLang);
  })();

  /* ---- Auto-favicon for placeholder icons ---- */
  (function () {
    var PH = ".card-icon-ph";
    var FAVICON_SOURCES = [
      function (d) { return "https://icons.duckduckgo.com/ip3/" + d + ".ico"; },
      function (d) { return "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(d) + "&sz=64"; },
      function (d) { return "https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=http://" + d + "&size=64"; }
    ];
    var palette = ["#0969da","#1a7f37","#bf3989","#8250df","#cf222e","#953800","#0550ae","#116329","#8b5cf6","#db2777","#0284c7","#15803d"];
    var els = document.querySelectorAll(PH);
    if (!els.length) return;

    function charColor(c) {
      var code = c ? c.charCodeAt(0) : 0;
      return palette[code % palette.length];
    }

    function getDomain(link) {
      try { return new URL(link).hostname; } catch (e) { return ""; }
    }

    function makeFallback(title) {
      var initial = (title || "").trim().charAt(0).toUpperCase() || "?";
      var fb = document.createElement("span");
      fb.className = "card-icon-ph";
      fb.style.cssText = "display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:#fff;border-radius:8px;background:" + charColor(initial) + ";";
      fb.textContent = initial;
      return fb;
    }

    function tryLoad(span, domain, title, sourceIdx) {
      if (sourceIdx >= FAVICON_SOURCES.length) {
        span.replaceWith(makeFallback(title));
        return;
      }
      var img = new Image();
      img.width = 40;
      img.height = 40;
      img.decoding = "async";
      img.style.cssText = "width:40px;height:40px;border-radius:8px;object-fit:cover;flex-shrink:0;background:var(--panel);";
      img.alt = "";
      img.onload = function () { span.replaceWith(img); };
      img.onerror = function () { tryLoad(span, domain, title, sourceIdx + 1); };
      img.src = FAVICON_SOURCES[sourceIdx](domain);
    }

    var schedule = window.requestIdleCallback || function (cb) { setTimeout(cb, 1); };

    schedule(function () {
      for (var i = 0; i < els.length; i++) {
        (function (span) {
          var card = span.closest("article.card");
          if (!card) return;
          var link = card.getAttribute("data-link");
          if (!link) return;
          var domain = getDomain(link);
          if (!domain) { span.replaceWith(makeFallback(card.getAttribute("data-title"))); return; }
          var title = card.getAttribute("data-title") || "";
          tryLoad(span, domain, title, 0);
        })(els[i]);
      }
    });
  })();
  </script>
<script src="thinking-framework.js"></script>
<script src="back-to-top.js"></script>
</body>
</html>`;

fs.writeFileSync(path.join(ROOT, "index.html"), html, "utf8");
console.log("wrote index.html");

try {
  fs.writeFileSync(path.join(ROOT, "ai-encyclopedia-2026.html"), buildAiEncyclopediaPage(), "utf8");
  console.log("wrote ai-encyclopedia-2026.html");
} catch (e) {
  console.error("ai-encyclopedia-2026.html:", e.message);
}

// ─── Free Tier Dashboard ───
function buildFreeTierDashboard() {
  const hintsPath = path.join(ROOT, "free-tier-hints.json");
  let hints = {};
  try { hints = JSON.parse(fs.readFileSync(hintsPath, "utf8")); } catch (e) { console.error("free-tier-hints.json:", e.message); }

  // Load inferPricingHint from free-tier-infer.js
  const { inferPricingHint, mergePricingHint } = require(path.join(ROOT, "free-tier-infer.js"));

  // Collect all tools with their categories
  const toolEntries = [];
  const seenLinks = new Set();

  function collectFromNodes(nodes, parentCat) {
    for (const n of nodes) {
      const cat = n.name || parentCat;
      if (n.type === "leaf" && n.tools) {
        for (const t of n.tools) {
          const nl = normalizeHintLink(t.link);
          if (!t.link || seenLinks.has(nl)) continue;
          seenLinks.add(nl);
          const explicitHint = pricingHintMap[nl] || null;
          // Use inferPricingHint for tools without explicit hints, then merge if any
          const inferred = localByUrl.has(nl) ? {
            freeLevel: "因站而异",
            quota: "可在本机运行或自托管。工具和模型的许可需分别确认，硬件、电费及可选云端服务另计。",
            updated: localCatalog.checked + "（规则推断）",
          } : inferPricingHint(t.link, t.title, cat);
          const hint = explicitHint ? mergePricingHint(inferred, explicitHint) : inferred;
          const source = explicitHint ? "manual" : "inferred";
          toolEntries.push({ ...t, category: cat, hint, source });
        }
      } else if (n.type === "group" && n.children) {
        collectFromNodes(n.children, cat);
      }
    }
  }
  collectFromNodes(tree, "");

  // Also include hint-only entries (tools not in nav but in hints)
  for (const [rawLink, data] of Object.entries(hints)) {
    if (rawLink === "_readme") continue;
    const nl = normalizeHintLink(rawLink);
    if (!seenLinks.has(nl)) {
      seenLinks.add(nl);
      let title = "";
      try { const u = new URL(rawLink); title = u.hostname.replace(/^www\./, ""); } catch { title = rawLink; }
      toolEntries.push({ key: "hint-" + slugify(nl), title, subtitle: "", avatar: "", link: rawLink, path: "", category: "", hint: data, source: "manual" });
    }
  }

  // freeLevel categories for sorting & filtering
  const LEVEL_ORDER = { "完全免费": 0, "软件免费": 1, "开源免费（自托管）": 2, "部分免费": 3, "免费访问": 4, "浏览免费": 5, "文档免费": 6, "按次计费": 7, "因站而异": 8 };
  function levelSort(lv) { return LEVEL_ORDER[lv] != null ? LEVEL_ORDER[lv] : 9; }

  // Sort: verified first, then level, then title
  toolEntries.sort((a, b) => {
    const am = a.source === "manual" ? 0 : 1;
    const bm = b.source === "manual" ? 0 : 1;
    if (am !== bm) return am - bm;
    return levelSort(a.hint.freeLevel) - levelSort(b.hint.freeLevel) || a.title.localeCompare(b.title, "zh");
  });

  // Stats
  const levelCounts = {};
  let manualCount = 0;
  let inferredCount = 0;
  for (const t of toolEntries) {
    const lv = t.hint.freeLevel || "未标注";
    levelCounts[lv] = (levelCounts[lv] || 0) + 1;
    if (t.source === "manual") manualCount++;
    else inferredCount++;
  }

  let priorityCoverage = "";
  try {
    const priPath = path.join(ROOT, "free-tier-priority.json");
    if (fs.existsSync(priPath)) {
      const pri = JSON.parse(fs.readFileSync(priPath, "utf8"));
      const priLinks = (pri.links || []).map(normalizeHintLink);
      const ok = priLinks.filter((l) => pricingHintMap[l]).length;
      priorityCoverage = `优先清单已核实 <strong>${ok}/${priLinks.length}</strong>`;
    }
  } catch (e) {}

  // Render cards
  function levelBadgeClass(lv) {
    if (lv === "完全免费") return "ft-badge-free";
    if (lv === "部分免费") return "ft-badge-partial";
    if (lv === "浏览免费" || lv === "免费访问" || lv === "文档免费") return "ft-badge-browse";
    if (lv === "开源免费（自托管）" || lv === "软件免费") return "ft-badge-oss";
    return "ft-badge-other";
  }

  function renderFtCard(t) {
    const img = iconSrc(t.avatar);
    const h = t.hint;
    const lv = h ? h.freeLevel : "未标注";
    const badgeCls = levelBadgeClass(lv);
    const sourceTag = t.source === "manual" ? `<span class="ft-source ft-source-manual">已核实</span>` : `<span class="ft-source ft-source-inferred">推断</span>`;
    return `<article class="ft-card" data-link="${esc(t.link)}" data-title="${esc(t.title)}" data-level="${esc(lv)}" data-category="${esc(t.category)}" data-source="${esc(t.source)}" data-search="${esc((t.title + " " + (t.subtitle||"") + " " + lv + " " + (h?h.quota:"") + " " + t.category).toLowerCase())}">
<a class="ft-card-main" href="${esc(t.link)}" target="_blank" rel="noopener noreferrer">
${img ? `<img class="ft-card-icon" src="${esc(img)}" alt="" width="36" height="36" loading="lazy" decoding="async" onerror="fallbackIcon(this)">` : `<span class="ft-card-icon-ph">${esc(t.title.charAt(0).toUpperCase())}</span>`}
<div class="ft-card-body">
<div class="ft-card-head"><h3 class="ft-card-title">${esc(t.title)}</h3><span class="ft-badge ${badgeCls}">${esc(lv)}</span>${sourceTag}</div>
${t.category ? `<span class="ft-card-cat">${esc(t.category)}</span>` : ""}
${h && h.quota ? `<p class="ft-card-quota">${esc(h.quota)}</p>` : ""}
${h && h.dailyCycle && h.dailyCycle !== "—" ? `<p class="ft-card-cycle"><span class="ft-card-label">刷新周期</span>${esc(h.dailyCycle)}</p>` : ""}
${h && h.firstBonus && h.firstBonus !== "—" ? `<p class="ft-card-bonus"><span class="ft-card-label">新用户礼</span>${esc(h.firstBonus)}</p>` : ""}
${h && h.note ? `<p class="ft-card-note">${esc(h.note)}</p>` : ""}
${t.source === "manual" && h.updated ? `<p class="ft-card-updated">核实时间 ${esc(h.updated)}</p>` : ""}
</div>
</a>
</article>`;
  }

  const cardsHtml = toolEntries.map(renderFtCard).join("\n");

  // Use native selects for the long lists so narrow screens can reach every option.
  const levelChipEntries = Object.entries(levelCounts).sort((a,b) => levelSort(a[0]) - levelSort(b[0]));
  const levelOptions = levelChipEntries.map(([lv, cnt]) =>
    `<option value="${esc(lv)}">${esc(lv)} (${cnt})</option>`
  ).join("");

  // Category filter
  const catSet = new Set(toolEntries.map(t => t.category).filter(Boolean));
  const catOptions = [...catSet].sort((a,b) => a.localeCompare(b, "zh")).map(c =>
    `<option value="${esc(c)}">${esc(c)}</option>`
  ).join("");

  const totalCount = toolEntries.length;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <link rel="stylesheet" href="site-mobile.css">
  <title>AI工具免费额度一览 — AINav 免费额度仪表盘</title>
  <meta name="description" content="AI工具免费额度汇总：DeepSeek、ChatGPT、Claude、Gemini、Kimi、豆包、通义千问等${toolCountLabel}工具的免费额度、刷新周期、新用户礼一览，支持筛选与搜索。">
  <meta name="keywords" content="AI工具免费额度,哪个AI免费,DeepSeek免费额度,ChatGPT免费,Claude免费,AI免费工具,免费AI对话,AI白嫖指南">
  <link rel="canonical" href="https://aiv123.com/free-tier.html">
  <meta property="og:type" content="website">
  <meta property="og:title" content="AI工具免费额度一览 — AINav">
  <meta property="og:description" content="${toolCountLabel} AI 工具免费额度、刷新周期、新用户礼一览表，支持筛选与搜索。">
  <meta property="og:url" content="https://aiv123.com/free-tier.html">
  <script>
function fallbackIcon(el){el._fb=el._fb||0;var d='';try{d=new URL(el.closest('article.ft-card').getAttribute('data-link')).hostname}catch(e){}var srcs=['https://icons.duckduckgo.com/ip3/'+d+'.ico','https://www.google.com/s2/favicons?domain='+encodeURIComponent(d)+'&sz=64'];if(d&&el._fb<srcs.length){el.src=srcs[el._fb++]}else{var t=el.closest('article.ft-card');var ch=(t?t.getAttribute('data-title'):'').trim().charAt(0).toUpperCase()||'?';var sp=document.createElement('span');sp.className='ft-card-icon-ph';sp.textContent=ch;el.replaceWith(sp)}}
  </script>
  <meta property="og:site_name" content="AINav">
  <meta name="twitter:card" content="summary">
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect rx='18' width='100' height='100' fill='%230969da'/><text x='50' y='72' font-size='60' text-anchor='middle' fill='white' font-family='system-ui' font-weight='700'>AI</text></svg>">
  <!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-2B8FBWRX4N"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-2B8FBWRX4N');
</script>
<!-- Google AdSense -->
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6321431447511882" crossorigin="anonymous"></script>
<!-- End Google AdSense -->
  <style>
    :root, html[data-theme="dark"] {
      --bg: #0f1419; --panel: #151b23; --card: #1c2430; --border: #2d3848;
      --text: #e6edf3; --muted: #8b9cb3; --accent: #58a6ff; --accent2: #3fb950;
      --warn: #d29922; --danger: #f85149;
    }
    html[data-theme="light"] {
      --bg: #f6f8fa; --panel: #fff; --card: #fff; --border: #d0d7de;
      --text: #1f2328; --muted: #59636e; --accent: #0969da; --accent2: #1a7f37;
      --warn: #9a6700; --danger: #cf222e;
    }
    @media (prefers-color-scheme: light) {
      html[data-theme="system"] {
        --bg: #f6f8fa; --panel: #fff; --card: #fff; --border: #d0d7de;
        --text: #1f2328; --muted: #59636e; --accent: #0969da; --accent2: #1a7f37;
        --warn: #9a6700; --danger: #cf222e;
      }
    }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: "Segoe UI", system-ui, "PingFang SC", "Microsoft YaHei", sans-serif;
      background: var(--bg); color: var(--text); line-height: 1.5; }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }

    /* ---- Top bar ---- */
    .ft-top { padding: 0.75rem 1rem; border-bottom: 1px solid var(--border); background: var(--panel); position: sticky; top: 0; z-index: 10; }
    .ft-top-inner { max-width: 80rem; margin: 0 auto; display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; justify-content: space-between; }
    .ft-nav a { font-weight: 600; margin-right: 1rem; font-size: 0.88rem; }
    .ft-nav .subnav-sep { color: var(--muted); margin: 0 0.15rem; user-select: none; }
    .ft-toolbar { display: flex; flex-wrap: wrap; gap: 0.35rem; align-items: center; }
    .theme-btn { font-size: 0.72rem; padding: 0.2rem 0.5rem; border-radius: 5px; border: 1px solid var(--border);
      background: var(--card); color: var(--muted); cursor: pointer; font-family: inherit; }
    .theme-btn.is-active { color: var(--accent); border-color: var(--accent); font-weight: 600; }

    /* ---- Main ---- */
    .ft-wrap { max-width: 80rem; margin: 0 auto; padding: 1rem; }
    .ft-wrap h1 { font-size: 1.4rem; margin: 0 0 0.3rem; }
    .ft-subtitle { font-size: 0.88rem; color: var(--muted); margin-bottom: 0.5rem; }
    .ft-updated { font-size: 0.76rem; color: var(--muted); margin-bottom: 1rem; }
    .ft-stats { display: flex; flex-wrap: wrap; gap: 0.35rem 0.8rem; margin-top: 0.5rem; font-size: 0.85rem; }
    .ft-stats span { color: var(--muted); }
    .ft-stats strong { color: var(--accent2); }

    /* ---- Search ---- */
    .ft-filter-fields { display: grid; grid-template-columns: minmax(0,2fr) minmax(0,1fr) minmax(0,1.4fr); gap: 0.5rem; }
    .ft-search-wrap { position: relative; }
    .ft-search { width: 100%; padding: 0.5rem 0.65rem 0.5rem 2rem; border-radius: 8px; border: 1px solid var(--border);
      background: var(--card); color: var(--text); font-size: 0.9rem; outline: none; transition: border-color 0.15s; }
    .ft-search:focus { border-color: var(--accent); }
    .ft-search-icon { position: absolute; left: 0.6rem; top: 50%; transform: translateY(-50%); color: var(--muted); font-size: 0.9rem; pointer-events: none; }
    .ft-filter-fields select { padding-left: 0.5rem; }
    .ft-filter-fields .ft-search { min-width: 0; min-height: 44px; }
    .ft-search-count { color: var(--muted); font-size: 0.83rem; }
    .ft-results-bar { display: flex; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin: 0.5rem 0 0.85rem; }
    .ft-result-actions { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-left: auto; }
    .ft-result-actions .ft-chip { padding: 0.45rem 0.7rem; font-size: 0.8rem; color: var(--accent); }
    .ft-results-bar .ft-search { padding-left: 0.5rem; }
    .ft-results-bar .ft-chip:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

    /* ---- Filter chips ---- */
    .ft-chips { display: flex; flex-wrap: wrap; gap: 0.3rem; }
    .ft-chip { font-size: 0.72rem; padding: 0.2rem 0.55rem; border-radius: 5px; border: 1px solid var(--border);
      background: var(--card); color: var(--muted); cursor: pointer; font-family: inherit; white-space: nowrap;
      transition: color 0.15s, border-color 0.15s, background 0.15s; }
    .ft-chip:hover { color: var(--text); border-color: var(--accent); }
    .ft-chip.is-active { color: var(--accent); border-color: var(--accent); background: color-mix(in srgb, var(--accent) 10%, transparent); font-weight: 600; }

    /* ---- Card grid ---- */
    .ft-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 0.75rem; }
    .ft-card { border: 1px solid var(--border); border-radius: 10px; background: var(--card); overflow: hidden;
      transition: border-color 0.15s, box-shadow 0.15s; }
    .ft-card:hover { border-color: color-mix(in srgb, var(--accent) 40%, transparent); box-shadow: 0 2px 12px rgba(0,0,0,0.12); }
    .ft-card[hidden] { display: none; }
    .ft-card-main { display: flex; gap: 0.7rem; padding: 0.8rem; color: inherit; text-decoration: none; align-items: flex-start; }
    .ft-card-main:hover { text-decoration: none; }
    .ft-card-icon { width: 36px; height: 36px; border-radius: 8px; object-fit: cover; flex-shrink: 0; background: var(--panel); }
    .ft-card-icon-ph { width: 36px; height: 36px; border-radius: 8px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
      background: var(--accent); color: #fff; font-weight: 700; font-size: 0.9rem; }
    .ft-card-body { min-width: 0; flex: 1; overflow-wrap: anywhere; }
    .ft-card-head { display: flex; align-items: center; gap: 0.4rem; margin-bottom: 0.2rem; flex-wrap: wrap; }
    .ft-card-title { margin: 0; font-size: 0.92rem; font-weight: 600; }
    .ft-badge { font-size: 0.62rem; padding: 0.1rem 0.4rem; border-radius: 4px; font-weight: 600; white-space: nowrap; letter-spacing: 0.02em; }
    .ft-badge-free { background: rgba(63,185,80,0.15); color: var(--accent2); border: 1px solid rgba(63,185,80,0.3); }
    .ft-badge-partial { background: rgba(88,166,255,0.12); color: var(--accent); border: 1px solid rgba(88,166,255,0.25); }
    .ft-badge-browse { background: rgba(210,153,34,0.12); color: var(--warn); border: 1px solid rgba(210,153,34,0.25); }
    .ft-badge-oss { background: rgba(139,92,246,0.12); color: #a78bfa; border: 1px solid rgba(139,92,246,0.25); }
    .ft-badge-other { background: rgba(139,156,179,0.12); color: var(--muted); border: 1px solid rgba(139,156,179,0.25); }
    .ft-card-cat { font-size: 0.68rem; color: var(--muted); display: inline-block; margin-bottom: 0.2rem; }
    .ft-card-quota { margin: 0.15rem 0 0; font-size: 0.78rem; color: var(--text); line-height: 1.45; }
    .ft-card-cycle, .ft-card-bonus { margin: 0.1rem 0 0; font-size: 0.74rem; color: var(--muted); line-height: 1.4; }
    .ft-card-label { font-weight: 600; margin-right: 0.25rem; color: var(--text); font-size: 0.72rem; }
    .ft-card-note { margin: 0.2rem 0 0; font-size: 0.7rem; color: var(--muted); line-height: 1.35; font-style: italic; }
    .ft-card-updated { font-size: 0.7rem; color: var(--muted); margin: 0.25rem 0 0; }
    .ft-source { font-size: 0.58rem; padding: 0.05rem 0.32rem; border-radius: 3px; font-weight: 600; white-space: nowrap; margin-left: 0.25rem; vertical-align: middle; }
    .ft-source-manual { background: rgba(63,185,80,0.12); color: var(--accent2); border: 1px solid rgba(63,185,80,0.25); }
    .ft-source-inferred { background: rgba(139,156,179,0.1); color: var(--muted); border: 1px solid rgba(139,156,179,0.2); }
    .ft-trust {
      max-width: 80rem; margin: 0 auto 0.85rem; padding: 0.65rem 0.85rem;
      border: 1px solid rgba(63,185,80,0.28); border-radius: 8px;
      background: rgba(63,185,80,0.06); color: var(--text); font-size: 0.82rem; line-height: 1.55;
    }
    .ft-trust strong { color: var(--accent2); }
    .ft-trust summary { cursor: pointer; }

    .ft-no-results { text-align: center; padding: 3rem 1rem; color: var(--muted); font-size: 0.95rem; }

    .ft-footer { margin-top: 2rem; padding: 1rem 0; border-top: 1px solid var(--border); font-size: 0.76rem; color: var(--muted); text-align: center; }
    .ft-footer a { color: var(--accent); }
    .ad-slot { max-width: 80rem; margin: 0 auto; text-align: center; padding: 0 1rem; }
    .ad-slot::before { content: "广告"; display: block; font-size: 0.6rem; color: var(--muted); opacity: 0.5; margin-bottom: 0.25rem; }
    .ad-bottom { margin-top: 0.5rem; margin-bottom: 0; }
    .ad-mid { margin-bottom: 0.75rem; }

    .back-to-top {
      position: fixed; right: 1.25rem; bottom: 1.25rem; z-index: 100; width: 44px; height: 44px; padding: 0;
      border-radius: 50%; border: 1px solid var(--border); background: var(--card); color: var(--accent);
      font-size: 1.15rem; line-height: 1; cursor: pointer; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 16px rgba(0,0,0,0.35); opacity: 0; visibility: hidden;
      transition: opacity 0.2s, visibility 0.2s, background 0.15s, transform 0.15s;
    }
    .back-to-top:hover { background: var(--panel); color: var(--text); transform: translateY(-2px); }
    .back-to-top.is-visible { opacity: 1; visibility: visible; }

    @media (max-width: 768px) {
      .ft-grid { grid-template-columns: 1fr; }
      .ft-top-inner { justify-content: center; flex-wrap: nowrap; }
      .ft-nav, .ft-toolbar { min-width: 0; max-width: 100%; }
      .ft-filter-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .ft-search-wrap { grid-column: 1 / -1; }
      .ft-results-bar .ft-chips { padding-bottom: 0; }
      .ft-search-count { width: 100%; }
      .ft-result-actions { margin-left: 0; }
      .ft-result-actions .ft-chip { padding-inline: 0.5rem; }
    }
    @media (min-width: 769px) and (max-width: 1100px) {
      .ft-grid { grid-template-columns: repeat(2, 1fr); }
    }
  </style>
</head>
<body>
  <script>
  (function () {
    try {
      var t = localStorage.getItem("ainav-theme");
      if (t === "light" || t === "dark" || t === "system") document.documentElement.setAttribute("data-theme", t);
      else document.documentElement.setAttribute("data-theme", "system");
    } catch (e) { document.documentElement.setAttribute("data-theme", "system"); }
  })();
  </script>
  <header class="ft-top">
    <div class="ft-top-inner">
      <div class="ft-nav">
        ${buildSubpageNav("free-tier.html", "zh")}
      </div>
      <div class="ft-toolbar" role="group" aria-label="外观">
        <button type="button" class="theme-btn" data-theme-set="system">跟随系统</button>
        <button type="button" class="theme-btn" data-theme-set="light">浅色</button>
        <button type="button" class="theme-btn" data-theme-set="dark">深色</button>
      </div>
    </div>
  </header>
  <div class="ft-wrap">
    <h1>🆓 AI工具免费额度一览</h1>
    <p class="ft-subtitle">查工具的免费额度、刷新周期和新用户福利。　<a href="resets.html">查看重置公告、设置个人倒计时 →</a></p>
    <details class="ft-trust">
      <summary>共 <strong>${totalCount}</strong> 款 · 已核实 <strong>${manualCount}</strong> · 推断 ${inferredCount} · 统计与说明</summary>
      已核实的条目由人工维护，推断结果仅供参考，实际额度以官网为准。
      ${priorityCoverage ? priorityCoverage + " · " : ""}构建时间 ${esc(generatedAtLabel)}
      <div class="ft-stats">
        ${levelChipEntries.map(([lv,c])=>`<span>${esc(lv)} <strong>${c}</strong></span>`).join("")}
      </div>
    </details>
    <div class="ad-slot ad-mid" id="ad-freetier-mid">
      <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-6321431447511882" data-ad-slot="XXXXXXX" data-ad-format="auto" data-full-width-responsive="true"></ins>
    </div>
    <div class="ft-filter-fields" role="search" aria-label="筛选工具">
      <div class="ft-search-wrap">
        <span class="ft-search-icon" aria-hidden="true">🔍</span>
        <input type="search" id="ftSearch" class="ft-search" aria-label="搜索工具名、免费额度或分类" placeholder="搜索工具名、免费额度、分类…" autocomplete="off" spellcheck="false">
      </div>
      <select id="ftLevel" class="ft-search" aria-label="免费等级">
        <option value="">全部免费等级</option>${levelOptions}
      </select>
      <select id="ftCat" class="ft-search" aria-label="工具分类">
        <option value="">全部分类</option>${catOptions}
      </select>
    </div>
    <div class="ft-results-bar">
      <div class="ft-chips" id="ftSourceChips" role="group" aria-label="数据来源">
        <button type="button" class="ft-chip is-active" data-filter-source="">全部</button>
        <button type="button" class="ft-chip" data-filter-source="manual">已核实</button>
        <button type="button" class="ft-chip" data-filter-source="inferred">推断</button>
      </div>
      <span class="ft-search-count" id="ftSearchCount" role="status" aria-atomic="true"></span>
      <div class="ft-result-actions">
        <button type="button" class="ft-chip" id="ftExpand" hidden>扩大搜索</button>
        <button type="button" class="ft-chip" id="ftClear" hidden>清空筛选</button>
        <button type="button" class="ft-chip" id="ftShare" aria-live="polite">复制筛选链接</button>
      </div>
      <input id="ftShareUrl" class="ft-search" readonly hidden aria-label="手动复制筛选链接">
    </div>
    <div class="ft-grid" id="ftGrid">
${cardsHtml}
    </div>
    <div class="ft-no-results" id="ftNoResults" hidden>没有匹配的工具，请更换关键词或清空筛选。</div>
    <div class="ad-slot ad-bottom" id="ad-freetier-bottom">
      <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-6321431447511882" data-ad-slot="XXXXXXX" data-ad-format="auto" data-full-width-responsive="true"></ins>
    </div>
    <footer class="ft-footer">
      <p>数据来源：各产品官网公开信息，仅供参考，以官网实时定价为准。最后更新：${esc(generatedAtLabel)}</p>
      <p><a href="index.html">返回 AINav 首页</a> · <a href="free-tier.html">🆓 免费额度</a> · <a href="token-optimization.html">Token优化</a> · <a href="ai-encyclopedia-2026.html">AI工具百科</a> · ${buildLegalFooterLinks()}</p>
    </footer>
  </div>
  <button type="button" class="back-to-top" id="ftBackToTop" aria-label="回到顶部" title="回到顶部">↑</button>
  <script>
(function(){
  var THEME_KEY="ainav-theme";
  function setTheme(mode){
    if(mode!=="light"&&mode!=="dark"&&mode!=="system")mode="system";
    document.documentElement.setAttribute("data-theme",mode);
    try{localStorage.setItem(THEME_KEY,mode);}catch(e){}
    document.querySelectorAll(".theme-btn[data-theme-set]").forEach(function(b){
      var m=b.getAttribute("data-theme-set");
      b.classList.toggle("is-active",m===mode);
      b.setAttribute("aria-pressed",m===mode?"true":"false");
    });
  }
  var cur="system";
  try{var s=localStorage.getItem(THEME_KEY);if(s==="light"||s==="dark"||s==="system")cur=s;}catch(e){}
  setTheme(cur);
  document.querySelectorAll(".theme-btn[data-theme-set]").forEach(function(b){
    b.addEventListener("click",function(){setTheme(b.getAttribute("data-theme-set"));});
  });

  // Filter & Search
  var grid=document.getElementById("ftGrid");
  var cards=grid?grid.querySelectorAll(".ft-card"):[];
  var noResults=document.getElementById("ftNoResults");
  var searchInput=document.getElementById("ftSearch");
  var searchCount=document.getElementById("ftSearchCount");
  var level=document.getElementById("ftLevel");
  var cat=document.getElementById("ftCat");
  var sourceChips=document.querySelectorAll("#ftSourceChips .ft-chip");
  var expand=document.getElementById("ftExpand");
  var reset=document.getElementById("ftClear");
  var share=document.getElementById("ftShare");
  var shareUrl=document.getElementById("ftShareUrl");
  var activeSource="", exact=false, timer, shareTimer;

  function filterUrl(){
    var url=new URL(location.href);
    var state={q:searchInput.value.trim(), exact:exact?"1":"", level:level.value, cat:cat.value, source:activeSource};
    Object.keys(state).forEach(function(key){
      if(state[key]) url.searchParams.set(key,state[key]);
      else url.searchParams.delete(key);
    });
    return url.href;
  }

  function runFilter(){
    clearTimeout(timer);
    var q=searchInput.value.trim().toLowerCase();
    var visible=0, verified=0;
    cards.forEach(function(c){
      var data=c.dataset;
      var match=exact ? data.title.trim().toLowerCase()===q : data.search.includes(q);
      var show=match && (!level.value || data.level===level.value)
        && (!cat.value || data.category===cat.value) && (!activeSource || data.source===activeSource);
      c.hidden=!show;
      if(show){
        visible++;
        if(data.source==="manual") verified++;
      }
    });
    sourceChips.forEach(function(chip){
      var on=chip.dataset.filterSource===activeSource;
      chip.classList.toggle("is-active",on);
      chip.setAttribute("aria-pressed",String(on));
    });
    noResults.hidden=visible>0;
    reset.hidden=!(q || level.value || cat.value || activeSource);
    expand.hidden=!exact;
    searchCount.textContent=(exact?"名称匹配 · ":"")+visible+" 项（已核实 "+verified+"，推断 "+(visible-verified)+"）";
    shareUrl.hidden=true;
    share.textContent="复制筛选链接";
    var url=filterUrl();
    if(url!==location.href){
      try { history.replaceState(history.state,"",url); } catch(e) { /* Local file preview */ }
    }
  }

  function restore(params){
    searchInput.value=params.get("q")||"";
    var q=searchInput.value.trim().toLowerCase();
    exact=!!q && params.get("exact")==="1" && Array.prototype.some.call(cards,function(c){
      return c.dataset.title.trim().toLowerCase()===q;
    });
    level.value=params.get("level")||"";
    cat.value=params.get("cat")||"";
    if(level.selectedIndex<0) level.selectedIndex=0;
    if(cat.selectedIndex<0) cat.selectedIndex=0;
    var source=params.get("source");
    activeSource=source==="manual" || source==="inferred" ? source : "";
    runFilter();
  }

  function restoreUrl(){ restore(new URLSearchParams(location.search)); }
  window.addEventListener("popstate",restoreUrl);
  restoreUrl();
  searchInput.addEventListener("input",function(){
    exact=false;
    clearTimeout(timer);
    timer=setTimeout(runFilter,100);
  });
  searchInput.addEventListener("keydown",function(e){
    if(e.key==="Escape" && !e.isComposing){
      e.preventDefault();
      searchInput.value="";
      exact=false;
      runFilter();
    }
  });
  level.addEventListener("change",runFilter);
  cat.addEventListener("change",runFilter);
  sourceChips.forEach(function(chip){
    chip.addEventListener("click",function(){
      activeSource=chip.dataset.filterSource;
      runFilter();
    });
  });
  expand.addEventListener("click",function(){
    exact=false;
    runFilter();
    searchInput.focus();
  });
  reset.addEventListener("click",function(){
    restore(new URLSearchParams());
    searchInput.focus();
  });
  share.addEventListener("click",async function(){
    runFilter();
    var url=filterUrl();
    clearTimeout(shareTimer);
    try {
      await navigator.clipboard.writeText(url);
      if(url!==filterUrl()) return;
      share.textContent="链接已复制";
      shareTimer=setTimeout(function(){share.textContent="复制筛选链接";},2000);
    } catch(e) {
      if(url!==filterUrl()) return;
      share.textContent="请手动复制";
      shareUrl.value=url;
      shareUrl.hidden=false;
      shareUrl.select();
    }
  });

  // Back to top
  var btt=document.getElementById("ftBackToTop");
  if(btt){
    function syncBtt(){btt.classList.toggle("is-visible",window.scrollY>380);}
    window.addEventListener("scroll",syncBtt,{passive:true});
    syncBtt();
    btt.addEventListener("click",function(){
      var reduce=false;try{reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){}
      window.scrollTo({top:0,behavior:reduce?"auto":"smooth"});
    });
  }
})();
  </script>
<script src="thinking-framework.js"></script>
<script src="back-to-top.js"></script>
</body>
</html>`;
}

try {
  fs.writeFileSync(path.join(ROOT, "free-tier.html"), buildFreeTierDashboard(), "utf8");
  console.log("wrote free-tier.html");
} catch (e) {
  console.error("free-tier.html:", e.message);
}

try {
  const toolResult = buildToolPages(ROOT);
  fs.writeFileSync(
    path.join(ROOT, "sitemap.xml"),
    buildSitemapXml([
      { loc: "https://aiv123.com/about.html", changefreq: "yearly", priority: "0.4" },
      { loc: "https://aiv123.com/contact.html", changefreq: "yearly", priority: "0.4" },
      { loc: "https://aiv123.com/disclaimer.html", changefreq: "yearly", priority: "0.3" },
      ...(toolResult.sitemapExtras || []),
    ]),
    "utf8"
  );
  console.log("wrote sitemap.xml");
} catch (e) {
  console.error("tool pages / sitemap:", e.message);
}

try {
  siteDataRaw.generatedAt = generatedAt;
  siteDataRaw.builtFrom = "local";
  fs.writeFileSync(siteDataPath, JSON.stringify(siteDataRaw, null, 2) + "\n", "utf8");
  console.log("updated site-data.json generatedAt");
} catch (e) {
  console.error("site-data.json generatedAt:", e.message);
}
