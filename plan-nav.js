/**
 * Unified navigation for *-plan.html and opc pages.
 * Usage: <script src="plan-nav.js" data-active="coding-plan.html"></script>
 * Data synced from nav-links.json via: node build-html-data.js / syncPlanNavJs()
 */
(function () {
  var script = document.currentScript;
  if (!script || script.getAttribute("data-plan-nav-done") === "1") return;
  script.setAttribute("data-plan-nav-done", "1");

  var LINKS = [
    { href: "index.html", zh: "← AINav 首页", en: "← AINav Home", match: ["index.html",""], group: "tools" },
    { href: "free-tier.html", zh: "🆓 免费额度", en: "🆓 Free Tier", match: ["free-tier.html"], group: "tools" },
    { href: "resets.html", zh: "重置监控", en: "Reset tracker", match: ["resets.html"], group: "tools" },
    { href: "local-studio.html", zh: "OPC 算力池", en: "Local AI studio", match: ["local-studio.html"], group: "models" },
    { href: "radio-run.html", zh: "收音机交付实录", en: "Radio studio run", match: ["radio-run.html"], group: "models" },
    { href: "studio-roadmap.html", zh: "工作室投入路线图", en: "Studio roadmap", match: ["studio-roadmap.html"], group: "models" },
    { href: "blender-hardware.html", zh: "建模购机指南", en: "Blender hardware", match: ["blender-hardware.html"], group: "models" },
    { href: "studio-playbook.html", zh: "工作室 60 问", en: "Studio field guide", match: ["studio-playbook.html"], group: "models" },
    { href: "market-lab.html", zh: "AI 新品实战", en: "AI product lab", match: ["market-lab.html"], group: "models" },
    { href: "traffic.html", zh: "流量实战", en: "Audience growth", match: ["traffic.html"], group: "models" },
    { href: "studio-projects.html", zh: "接单项目库", en: "Freelance projects", match: ["studio-projects.html"], group: "models" },
    { href: "studio-lab.html", zh: "实战工坊", en: "Studio projects", match: ["studio-lab.html","studio-case.html"], group: "models" },
    { href: "agent-teams.html", zh: "AI 组队选型", en: "Agent teams", match: ["agent-teams.html"], group: "models" },
    { href: "studio-line.html", zh: "生产与验收", en: "Production QA", match: ["studio-line.html"], group: "models" },
    { href: "harness-lab.html", zh: "多 Agent 工作台", en: "Agent workspaces", match: ["harness-lab.html"], group: "models" },
    { href: "studio-desk.html", zh: "工作室接单台", en: "Studio orders", match: ["studio-desk.html"], group: "models" },
    { href: "local-hardware.html", zh: "硬件搭配", en: "Local AI hardware", match: ["local-hardware.html"], group: "models" },
    { href: "local-ai.html", zh: "本地部署", en: "Local AI setup", match: ["local-ai.html"], group: "models" },
    { href: "token-optimization.html", zh: "Token优化", en: "Token Opt", match: ["token-optimization.html"], group: "tools" },
    { href: "claude-account-safety.html", zh: "账号使用指南", en: "Account guide", match: ["claude-account-safety.html"], group: "tools" },
    { href: "ainews/index.html", zh: "AI资讯", en: "AI News", match: ["ainews/index.html"], group: "tools" },
    { href: "skill/index.html", zh: "Skill动态", en: "Skill Monitor", match: ["skill/index.html"], group: "tools" },
    { href: "model-finder.html", zh: "模型推荐器", en: "Model Finder", match: ["model-finder.html"], group: "models" },
    { href: "model-plan.html", zh: "模型选型", en: "Models", match: ["model-plan.html"], group: "models" },
    { href: "local-model-plan.html", zh: "本地模型", en: "Local", match: ["local-model-plan.html"], group: "models" },
    { href: "edge-model-plan.html", zh: "端侧模型", en: "On-device", match: ["edge-model-plan.html"], group: "models" },
    { href: "decision-model-plan.html", zh: "决策模型", en: "Decision", match: ["decision-model-plan.html"], group: "models" },
    { href: "security-models.html", zh: "网络安全", en: "Security", match: ["security-models.html"], group: "models" },
    { href: "specialist-models.html", zh: "专用模型", en: "Specialists", match: ["specialist-models.html"], group: "models" },
    { href: "low-filter-api-plan.html", zh: "低过滤API", en: "Low-filter", match: ["low-filter-api-plan.html"], group: "models" },
    { href: "coding-plan.html", zh: "编程套餐", en: "Coding", match: ["coding-plan.html"], group: "plans" },
    { href: "agent-plan.html", zh: "Agent", en: "Agent", match: ["agent-plan.html"], group: "plans" },
    { href: "search-plan.html", zh: "搜索", en: "Search", match: ["search-plan.html"], group: "plans" },
    { href: "video-plan.html", zh: "视频", en: "Video", match: ["video-plan.html"], group: "plans" },
    { href: "image-plan.html", zh: "图像", en: "Image", match: ["image-plan.html"], group: "plans" },
    { href: "voice-plan.html", zh: "语音", en: "Voice", match: ["voice-plan.html"], group: "plans" },
    { href: "music-plan.html", zh: "音乐", en: "Music", match: ["music-plan.html"], group: "plans" },
    { href: "learning-plan.html", zh: "学习", en: "Learning", match: ["learning-plan.html"], group: "plans" },
    { href: "hardware-plan.html", zh: "硬件", en: "Hardware", match: ["hardware-plan.html"], group: "plans" },
    { href: "ai-factory-plan.html", zh: "AI造物", en: "AI Factory", match: ["ai-factory-plan.html"], group: "plans" },
    { href: "ai-roi/", zh: "AI技能落地", en: "AI Skills Audit", match: ["ai-roi/","ai-roi/index.html"], group: "landing" },
    { href: "opc.html", zh: "一人公司", en: "OPC", match: ["opc.html","opc-global.html","opc-resources.html"], group: "landing" },
    { href: "skill-plan.html", zh: "Skill", en: "Skill", match: ["skill-plan.html"], group: "landing" },
    { href: "imagination.html", zh: "想象力实验室", en: "Imagination lab", match: ["imagination.html"], group: "method" },
    { href: "thinking-framework.html", zh: "AI第一思考", en: "Thinking", match: ["thinking-framework.html","ideate.html","ask.html","plan.html","debug.html","agent.html","prompt-guide.html"], group: "method" },
    { href: "ai-encyclopedia-2026.html", zh: "AI百科", en: "Encyclopedia", match: ["ai-encyclopedia-2026.html"], group: "method" }
  ];

  var GROUP_ORDER = ["tools", "models", "plans", "landing", "method"];

  var activePage = script.getAttribute("data-active") || location.pathname.split("/").pop() || "";
  var mount = document.querySelector("[data-plan-nav]") || document.querySelector(".cp-nav");
  if (!mount) return;
  var jump = document.createElement("select");
  jump.className = "cp-nav-jump";
  var strip = document.createElement("div");
  strip.className = "cp-nav-strip";
  mount.parentNode.insertBefore(strip, mount);
  strip.appendChild(jump);
  strip.appendChild(mount);
  if (mount.tagName !== "NAV") mount.setAttribute("role", "navigation");

  jump.addEventListener("change", function () {
    var href = jump.value;
    jump.selectedIndex = 0;
    if (href) location.assign(href);
  });

  // Scroll only the link strip, preserving the page position and URL fragment.
  function revealLink(link) {
    if (!link || mount.scrollWidth <= mount.clientWidth) return;
    var rect = link.getBoundingClientRect();
    mount.scrollLeft += rect.left - mount.getBoundingClientRect().left +
      (rect.width - mount.clientWidth) / 2;
  }

  function revealCurrent() {
    revealLink(mount.querySelector("a:focus") || mount.querySelector(".is-active"));
  }

  mount.addEventListener("keydown", function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
    var links = mount.querySelectorAll("a");
    var index = Array.prototype.indexOf.call(links, event.target);
    if (index < 0) return;
    switch (event.key) {
      case "ArrowLeft": index = Math.max(0, index - 1); break;
      case "ArrowRight": index = Math.min(links.length - 1, index + 1); break;
      case "Home": index = 0; break;
      case "End": index = links.length - 1; break;
      default: return;
    }
    event.preventDefault();
    links[index].focus();
    revealLink(links[index]);
  });

  function getLang() {
    try {
      return localStorage.getItem("ainav-lang") === "en" ? "en" : "zh";
    } catch (e) {
      return "zh";
    }
  }

  function isActive(link) {
    if (!link.match) return false;
    return link.match.indexOf(activePage) !== -1;
  }

  function renderNav(lang) {
    var useEn = lang === "en";
    mount.setAttribute("aria-label", useEn ? "AINav topics" : "AINav 专题导航");
    jump.setAttribute("aria-label", useEn ? "Go to topic" : "跳转到专题");
    jump.options.length = 0;
    var placeholder = new Option(useEn ? "Topics" : "专题", "", true, true);
    placeholder.disabled = true;
    jump.add(placeholder);

    var byGroup = {};
    LINKS.forEach(function (item) {
      var g = item.group || "plans";
      if (!byGroup[g]) byGroup[g] = [];
      byGroup[g].push(item);
    });

    var parts = [];
    GROUP_ORDER.forEach(function (key) {
      var items = byGroup[key];
      if (!items || !items.length) return;
      if (parts.length) parts.push('<span class="cp-nav-sep" aria-hidden="true"></span>');
      items.forEach(function (item) {
        var text = useEn ? item.en : item.zh;
        var active = isActive(item);
        jump.add(new Option((active ? "✓ " : "") + text, item.href));
        if (active) {
          var current = item.href === activePage ? "page" : "location";
          parts.push('<a href="' + item.href + '" class="is-active" aria-current="' + current + '">' + text + "</a>");
        } else {
          parts.push('<a href="' + item.href + '">' + text + "</a>");
        }
      });
    });

    mount.innerHTML = parts.join("");
    mount.classList.add("cp-nav--compact");
    mount.classList.remove("cp-nav--grouped");
    requestAnimationFrame(revealCurrent);
  }

  function ensureLangButtons() {
    var toolbar = document.querySelector(".cp-toolbar");
    if (!toolbar || toolbar.querySelector(".lang-btn")) return;
    var zhBtn = document.createElement("button");
    zhBtn.type = "button";
    zhBtn.className = "theme-btn lang-btn";
    zhBtn.setAttribute("data-lang-set", "zh");
    zhBtn.textContent = "中";
    var enBtn = document.createElement("button");
    enBtn.type = "button";
    enBtn.className = "theme-btn lang-btn";
    enBtn.setAttribute("data-lang-set", "en");
    enBtn.textContent = "EN";
    toolbar.appendChild(zhBtn);
    toolbar.appendChild(enBtn);
    if (!document.querySelector('link[href*="site-mobile.css"]')) {
      var mob = document.createElement("link");
      mob.rel = "stylesheet";
      mob.href = "site-mobile.css";
      document.head.appendChild(mob);
    }
  }

  function ensureNavStyles() {
    if (!document.querySelector("style[data-plan-nav-css]")) {
      var st = document.createElement("style");
      st.setAttribute("data-plan-nav-css", "1");
      st.textContent =
        ".lang-btn{margin-left:.35rem}" +
        ".cp-nav-strip{display:contents}.cp-nav-jump{display:none}" +
        ".cp-nav--compact{display:flex;flex-wrap:wrap;align-items:center;gap:.12rem .28rem;flex:1;min-width:0}" +
        ".cp-nav-sep{flex:0 0 auto;width:1px;height:.85em;margin:0 .1rem;background:var(--border);opacity:.85}" +
        ".cp-nav a{font-weight:600;margin-right:0;font-size:.82rem;line-height:1.35;display:inline-block;padding:.1rem .38rem;border-radius:5px;border:1px solid transparent}" +
        ".cp-nav a.is-active{color:var(--accent2,var(--accent));font-weight:700;background:rgba(88,166,255,.12);border-color:currentColor}" +
        ".cp-nav a:focus-visible,.cp-nav-jump:focus-visible{outline:2px solid currentColor;outline-offset:-3px}" +
        ".cp-nav a:hover{background:rgba(88,166,255,.08);text-decoration:none}" +
        "@media (max-width:768px){" +
        ".cp-nav-strip{display:flex;align-items:center;gap:.35rem;width:100%;min-width:0}" +
        ".cp-nav-jump{display:block;flex:none;width:4.8rem;min-height:40px;padding:0 .35rem;border:1px solid var(--border,var(--line));border-radius:6px;background-color:var(--card);color:var(--text);font:inherit;font-size:.88rem}" +
        ".cp-nav.cp-nav--compact{margin:0;flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}" +
        ".cp-nav--compact::-webkit-scrollbar{display:none}.cp-nav a{flex:0 0 auto;white-space:nowrap;min-height:40px;display:inline-flex;align-items:center}}";
      document.head.appendChild(st);
    }
  }

  function syncLangButtons(lang) {
    document.querySelectorAll(".lang-btn").forEach(function (b) {
      var selected = b.getAttribute("data-lang-set") === lang;
      b.classList.toggle("is-active", selected);
      b.setAttribute("aria-pressed", String(selected));
    });
  }

  function setLang(lang) {
    try {
      localStorage.setItem("ainav-lang", lang);
    } catch (e) {}
    document.dispatchEvent(new CustomEvent("ainav-lang-change", { detail: { lang: lang } }));
  }

  function enhanceFaq() {
    var questions = document.querySelectorAll(".cp-faq-item > div.cp-faq-q");
    if (!questions.length) return;
    var style = document.createElement("style");
    style.textContent =
      ".cp-faq-q:focus-visible{outline:2px solid currentColor;outline-offset:-3px}" +
      ".cp-faq-item.is-open .cp-faq-a{max-height:none;overflow-wrap:anywhere}";
    document.head.appendChild(style);

    questions.forEach(function (question, index) {
      var item = question.parentElement;
      var answer = question.nextElementSibling;
      if (!answer || !answer.classList.contains("cp-faq-a")) return;
      if (!answer.id) answer.id = "cp-faq-answer-" + (index + 1);
      question.tabIndex = 0;
      question.setAttribute("role", "button");
      question.setAttribute("aria-controls", answer.id);
      var arrow = question.querySelector(".cp-faq-arrow");
      if (arrow) arrow.setAttribute("aria-hidden", "true");
      question.addEventListener("keydown", function (event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        if (!event.repeat) question.click();
      });

      // Page-specific click handlers also close siblings in single-open accordions.
      function sync() {
        var open = item.classList.contains("is-open");
        question.setAttribute("aria-expanded", String(open));
        answer.hidden = !open;
      }
      sync();
      new MutationObserver(sync).observe(item, { attributeFilter: ["class"] });
    });
  }

  enhanceFaq();
  ensureNavStyles();
  renderNav(getLang());
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(revealCurrent).observe(mount);
  }
  if (script.getAttribute("data-lang") !== "false") {
    ensureLangButtons();
    syncLangButtons(getLang());
    document.addEventListener("click", function (e) {
      var btn = e.target.closest(".lang-btn");
      if (!btn) return;
      setLang(btn.getAttribute("data-lang-set") || "zh");
    });
  }

  document.addEventListener("ainav-lang-change", function (e) {
    if (e.detail && e.detail.lang) {
      renderNav(e.detail.lang);
      syncLangButtons(e.detail.lang);
    }
  });
})();
