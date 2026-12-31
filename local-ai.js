(function (catalog) {
  "use strict";
  const { tools, platforms, categories, stacks, checked } = catalog;
  const byId = new Map(tools.map(t => [t.id, t]));
  const methods = [...new Set(tools.map(t => t.method))];
  const repo = t => "https://github.com/" + t.repo;
  const release = t => repo(t) + "/releases/tag/" + encodeURIComponent(t.version);
  const guide = t => t.guide || repo(t) + "#readme";
  const environments = t => t.platforms.map(p => platforms[p]).join(" / ");
  const progressKey = t => "ainav-local-v1:" + t.id + ":" + t.version;
  const examples = {
    strata: ["v16", "qwen4", "X99 + V100 配置"],
    comfyui: ["5060ti", "fasth3", "H3 视频配置"],
    "llama-cpp": ["3060", "qwen9", "模型与显卡搭配"],
    "whisper-cpp": ["cpu", "small", "纯 CPU 做字幕"]
  };

  function filterTools({ q = "", platform, category, method, sort }) {
    const words = q.toLowerCase().trim().split(/\s+/);
    const results = tools.filter(t => {
      if (category && t.category !== category) return false;
      if (platform && !t.platforms.includes(platform)) return false;
      if (method && method !== t.method) return false;
      const text = [t.title, t.aliases, t.subtitle, t.en, t.requires, t.method,
        categories[t.category], environments(t), t.repo, hasGuide(t) ? guideTerms : ""].join(" ").toLowerCase();
      return words.every(w => text.includes(w));
    });
    if (sort === "date") results.sort((a, b) => b.date.localeCompare(a.date));
    if (sort === "name") results.sort((a, b) => a.title.localeCompare(b.title, "en"));
    return results;
  }

  const lu = typeof module !== "undefined" ? require("./local-lu-guide.js") : globalThis.luGuide;
  const hasGuide = t => lu && t.id === "locally-uncensored";
  const guideTerms = lu ? lu.groups.flatMap(g => g.rows.map(row => row[1])).join(" ") : "";

  function modelNotes(device) {
    const links = rows => rows.map(([url, title]) =>
      `[${title}](${new URL(url, "https://aiv123.com/")})`).join(" · ");
    const d = lu.devices[device] || lu.devices[0];
    const lines = [`### 试跑建议 · ${d.label} · ${d.title}`, "", d.plan, "", d.check, "",
      "| 版本与量化 | 输入与规格 | 首次 / 再次耗时 | 峰值内存 / 显存 | 通过 / 总数 |",
      "|---|---|---|---|---|", "| | | | | |", "",
      "### 选型参考", "", lu.notice, ""];
    for (const g of lu.groups) {
      lines.push(`#### ${g.title} · ${g.unit}`, "");
      for (const [size, name, hint] of g.rows) lines.push(`- **${name}**（${size}）　${hint}`);
      lines.push("", g.note, "", links(g.links), "");
    }
    const { order } = lu;
    lines.push("### 项目作者实测", "", lu.result, "", links(lu.links), "",
      "### 试拆 399 元收音机订单", "", order.prompt, "",
      order.review, "", "```json", JSON.stringify(order.expected, null, 2), "```", "",
      "### 通过 n8n 调用本机模型", "", order.api, "",
      "```json", JSON.stringify(order.body, null, 2), "```", "", links(order.links), "");
    return lines;
  }

  function markdown(items, stack, progress, device = 0) {
    const lines = [`# ${stack ? stack.name : items[0].title}部署清单`, "",
      `AINav · 资料核对于 ${checked}，所列日期为版本发布日（UTC）。`, ""];
    if (stack) lines.push(stack.note, "");
    for (const t of items) {
      lines.push(`## ${t.title}`, "", t.subtitle, "", `适用环境　${environments(t)}`,
        "", `运行条件　${t.requires}`, "", `[项目主页](${repo(t)}) · [安装说明](${guide(t)}) · [${t.version}，${t.date}](${release(t)})`, "");
      t.steps.forEach((step, i) => lines.push(`- [${progress(t)[i] ? "x" : " "}] ${step}`));
      if (hasGuide(t)) lines.push("", ...modelNotes(device));
      lines.push("", `数据去向　${t.privacy}` + (t.privacyUrl ? ` [官方说明](${t.privacyUrl})` : ""), "");
    }
    return lines.join("\n");
  }

  if (typeof module !== "undefined") {
    module.exports = { filterTools, markdown, progressKey, release, guide };
    return;
  }

  const $ = id => document.getElementById(id);
  const escape = text => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const icon = key => `<svg aria-hidden="true"><use href="#i-${key}"/></svg>`;
  const external = (url, label) => `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}${icon("out")}</a>`;
  const compact = window.matchMedia("(max-width: 800px)");
  const memory = new Map();
  let ephemeral = false;
  function progress(t) {
    if (!memory.has(t.id)) {
      let saved;
      try { saved = JSON.parse(localStorage.getItem(progressKey(t))); } catch { ephemeral = true; }
      memory.set(t.id, t.steps.map((_, i) => saved?.[i] === true));
    }
    return memory.get(t.id);
  }
  const done = t => progress(t).filter(Boolean).length;

  let stack, category, selected;
  const query = $("query"), platform = $("platform"), method = $("method"), sort = $("sort");
  for (const [key, label] of Object.entries(platforms)) platform.add(new Option(label, key));
  for (const m of methods) method.add(new Option(m, m));
  $("checked").textContent = checked;
  $("theme").value = document.documentElement.dataset.theme;
  $("theme").onchange = event => {
    document.documentElement.dataset.theme = event.target.value;
    try { localStorage.setItem("ainav-theme", event.target.value); } catch {}
  };

  function restore() {
    const params = new URLSearchParams(location.hash.slice(1) || location.search);
    stack = stacks.find(s => s.id === params.get("stack"));
    const cat = params.get("category");
    category = !stack && Object.hasOwn(categories, cat) ? cat : "";
    selected = byId.get(params.get("tool"));
    query.value = stack ? "" : params.get("q") || "";
    platform.value = !stack && Object.hasOwn(platforms, params.get("platform")) ? params.get("platform") : "";
    method.value = !stack && methods.includes(params.get("method")) ? params.get("method") : "";
    sort.value = ["name", "date"].includes(params.get("sort")) ? params.get("sort") : "pick";
    renderTabs();
    render(false);
    if (selected && (params.has("tool") || stack)) revealSelection();
    if (selected && compact.matches && params.has("tool")) showDetail();
  }

  function writeUrl() {
    const params = new URLSearchParams();
    if (stack) params.set("stack", stack.id);
    else {
      if (category) params.set("category", category);
      if (query.value) params.set("q", query.value);
      if (platform.value) params.set("platform", platform.value);
      if (method.value) params.set("method", method.value);
      if (sort.value !== "pick") params.set("sort", sort.value);
    }
    if (selected) params.set("tool", selected.id);
    // Fragment-only updates work on local files too. No query text is sent to a server.
    try { history.replaceState(null, "", "#" + params.toString()); } catch {}
  }

  function renderTabs() {
    $("browse").setAttribute("aria-pressed", String(!stack));
    $("bundles").setAttribute("aria-pressed", String(!!stack));
    $("controls").hidden = $("sort").hidden = !!stack;
    $("recipe").hidden = !stack;
    $("tabs").setAttribute("aria-label", stack ? "选择组合方案" : "按任务筛选");
    const tabs = stack ? stacks.map(s => [s.id, s.name]) : [["", "全部"], ...Object.entries(categories)];
    $("tabs").innerHTML = tabs.map(([id, name]) =>
      `<button data-key="${id}">${stack ? "" : icon(id || "all")}${escape(name)}</button>`).join("");
  }

  function render(update = true) {
    for (const tab of $("tabs").children) {
      tab.setAttribute("aria-pressed", String(tab.dataset.key === (stack ? stack.id : category)));
    }
    const list = stack ? stack.ids.map(id => byId.get(id))
      : filterTools({ q: query.value, platform: platform.value, category, method: method.value, sort: sort.value });
    if (!list.includes(selected)) selected = list[0];
    $("reset").hidden = !!stack || !(category || query.value || platform.value || method.value);
    if (stack) {
      $("recipe").innerHTML = `<h2>${escape(stack.name)}</h2><p>${escape(stack.note)}</p>
        <button class="primary" id="export-all">${icon("download")}下载组合清单</button>`;
      $("export-all").onclick = () => download(list, stack);
    }
    $("count").textContent = stack ? "按顺序配置以下工具" : `${list.length} 个工具`;
    $("results").innerHTML = list.map((t, i) =>
      `<button class="result" data-id="${t.id}" aria-controls="detail">
        <span class="mark ${t.category}">${stack ? i + 1 : icon(t.category)}</span>
        <span class="result-body"><span class="result-title"><strong>${escape(t.title)}</strong>
          <small id="status-${t.id}">${done(t) ? done(t) + "/" + t.steps.length : t.date}</small></span>
          <span class="desc">${escape(t.subtitle)}</span></span>${icon("arrow")}</button>`
    ).join("");
    $("results").scrollTop = 0;
    renderDetail();
    if (update) writeUrl();
  }

  let device = 0;
  const modelLinks = rows => `<div class="sources">${rows.map(([url, label]) =>
      url.startsWith("https://") ? external(url, label) : `<a href="${escape(url)}">${escape(label)} →</a>`
    ).join("")}</div>`;
  function renderModels() {
    $("model-guide").innerHTML = `
      <h3 id="which-model">我的机器先跑什么？</h3>
      <div class="lu-devices" role="group" aria-label="选择设备或独立显存">
        ${lu.devices.map((d, i) => `<button type="button" data-device="${i}" aria-controls="lu-trial">${escape(d.label)}</button>`).join("")}
      </div>
      <div id="lu-trial" aria-live="polite" aria-atomic="true"></div>
      <p class="lu-note">${escape(lu.notice)}</p>
      ${lu.groups.map(g => `<details>
        <summary>${escape(g.title)} <small>${escape(g.unit)}</small></summary>
        ${g.rows.map(([size, name, hint]) => `<div class="lu-row">
          <span>${escape(size)}</span><div><strong>${escape(name)}</strong><p>${escape(hint)}</p></div>
        </div>`).join("")}
        <p class="lu-note">${escape(g.note)}</p>${modelLinks(g.links)}
      </details>`).join("")}
      <div class="lu-bench"><strong>项目作者实测</strong> ${escape(lu.result)}
        <p>此配置按非商用研究许可使用。本站未复测，不能直接套用到改图或社区版。</p>
      </div>${modelLinks(lu.links)}`;
    const group = $("model-guide").querySelector(".lu-devices");
    function select(i) {
      device = i;
      const d = lu.devices[i];
      for (const el of group.children) el.setAttribute("aria-pressed", String(Number(el.dataset.device) === i));
      $("lu-trial").innerHTML = `<strong>${escape(d.title)}</strong><p>${escape(d.plan)}</p><p>${escape(d.check)}</p>`;
    }
    group.onclick = event => {
      const button = event.target.closest("[data-device]");
      if (button) select(Number(button.dataset.device));
    };
    select(device);
  }

  function renderDetail() {
    const t = selected;
    for (const button of $("results").children) button.setAttribute("aria-pressed", String(button.dataset.id === t?.id));
    if (!t) {
      $("detail").innerHTML = `<div class="empty">${icon("search")}<h2>没有找到匹配的工具</h2>
        <p>试试缩短关键词，或换一个安装环境。</p><button id="retry" class="primary">查看全部工具</button></div>`;
      $("retry").onclick = reset;
      return;
    }
    $("detail").innerHTML = `
      <div class="banner" data-category="${t.category}">
        <div class="kind">${icon(t.category)}${categories[t.category]}<span> / </span>${escape(t.method)}</div>
        <h2>${escape(t.title)}</h2>
        <p>${escape(t.subtitle)}</p>
        <div class="env">${t.platforms.map(p => `<span>${platforms[p]}</span>`).join("")}</div>
      </div>
      <div class="panel">
        <p class="requirements"><strong>运行条件</strong>${escape(t.requires)}</p>
        ${hasGuide(t) ? `<section id="model-guide" aria-labelledby="which-model"></section>` : ""}
        <div class="steps-head"><h3>部署清单</h3><span id="progress" role="status"></span>
          <button id="download" class="primary">${icon("download")}下载清单</button></div>
        <div class="steps">${t.steps.map((s, i) => `<label>
          <input type="checkbox" data-index="${i}" ${progress(t)[i] ? "checked" : ""}>
          <span>${escape(s)}</span></label>`).join("")}</div>
        ${hasGuide(t) ? `<details id="lu-order">
          <summary>试拆 399 元收音机订单 <small>提示词与 n8n</small></summary>
          <p>把这段话发给本机对话模型，先看它会追问什么。</p>
          <p class="lu-code" id="lu-prompt">${escape(lu.order.prompt)}</p>
          <button type="button" class="link" data-copy="lu-prompt">复制拆单提示词</button>
          <pre class="lu-code">${escape(JSON.stringify(lu.order.expected, null, 2))}</pre>
          <p>${escape(lu.order.review)}</p>
          <h4>通过 n8n 调用本机模型</h4>
          <p>${escape(lu.order.api)}</p>
          <pre class="lu-code" id="lu-body">${escape(JSON.stringify(lu.order.body, null, 2))}</pre>
          <button type="button" class="link" data-copy="lu-body">复制请求正文</button>
          ${modelLinks(lu.order.links)}
        </details>` : ""}
        <aside>${icon("shield")}<div><strong>数据去向</strong>${escape(t.privacy)}
          ${t.privacyUrl ? external(t.privacyUrl, "官方说明") : ""}</div></aside>
        <div class="sources">${external(guide(t), "安装说明")}
          ${external(release(t), t.version + " · " + t.date)}
          ${external(repo(t), "GitHub")}
          ${examples[t.id] ? `<a href="local-hardware.html?gpu=${examples[t.id][0]}&amp;model=${examples[t.id][1]}">${examples[t.id][2]}</a>` : ""}</div>
        <div class="footnote"><span id="saved"></span><button class="link" id="go-list">返回工具列表</button></div>
      </div>`;
    if (hasGuide(t)) {
      renderModels();
      $("lu-order").onclick = async event => {
        const button = event.target.closest("[data-copy]");
        if (!button) return;
        const block = $(button.dataset.copy);
        const label = button.textContent;
        button.disabled = true;
        try {
          await navigator.clipboard.writeText(block.textContent);
          button.textContent = "已复制";
        } catch {
          const range = document.createRange();
          range.selectNodeContents(block);
          window.getSelection().removeAllRanges();
          window.getSelection().addRange(range);
          button.textContent = "已选中，请手动复制";
        }
        setTimeout(() => { button.textContent = label; button.disabled = false; }, 2200);
      };
    }
    $("download").onclick = () => download([t]);
    $("go-list").onclick = () => {
      $("results").querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
      $("directory").scrollIntoView({ block: "start" });
    };
    refreshProgress();
  }

  function refreshProgress() {
    const t = selected, n = done(t);
    $("progress").textContent = `${n} / ${t.steps.length}${n === t.steps.length ? " 已完成" : ""}`;
    $("status-" + t.id).textContent = n ? n + "/" + t.steps.length : t.date;
    $("saved").textContent = ephemeral ? "进度仅本次有效，请下载留存。" : "勾选进度保存在当前浏览器。";
  }

  function download(items, group) {
    const file = new Blob([markdown(items, group, progress, device)], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = "AINav-" + (group || items[0]).id + ".md";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }

  function revealSelection() {
    const list = $("results");
    const active = list.querySelector('[aria-pressed="true"]');
    if (active) list.scrollTop += active.getBoundingClientRect().top - list.getBoundingClientRect().top;
  }

  function showDetail() {
    $("detail").focus({ preventScroll: true });
    $("detail").scrollIntoView({ block: "start" });
  }

  function reset() {
    category = query.value = method.value = platform.value = "";
    sort.value = "pick";
    selected = null;
    render();
    query.focus();
  }
  $("reset").onclick = reset;
  $("browse").onclick = () => {
    if (!stack) return;
    stack = undefined;
    renderTabs();
    render();
    revealSelection();
  };
  $("bundles").onclick = () => {
    if (stack) return;
    stack = stacks.find(s => s.ids.includes(selected?.id)) || stacks[0];
    selected = null;
    renderTabs();
    render();
  };
  $("tabs").onclick = event => {
    const tab = event.target.closest("button");
    if (!tab) return;
    if (stack) stack = stacks.find(s => s.id === tab.dataset.key);
    else category = tab.dataset.key;
    selected = null;
    render();
  };
  for (const field of [platform, method, sort]) field.onchange = () => { selected = null; render(); };
  query.oninput = () => { selected = null; render(); };
  $("results").onclick = event => {
    const row = event.target.closest("[data-id]");
    if (!row) return;
    selected = byId.get(row.dataset.id);
    renderDetail();
    writeUrl();
    if (compact.matches) showDetail();
  };
  $("detail").onchange = event => {
    if (!event.target.matches("[data-index]")) return;
    const values = progress(selected);
    values[Number(event.target.dataset.index)] = event.target.checked;
    try { localStorage.setItem(progressKey(selected), JSON.stringify(values)); } catch { ephemeral = true; }
    refreshProgress();
  };
  window.addEventListener("hashchange", restore);
  restore();
})(typeof module !== "undefined" ? require("./local-ai-data.js") : localCatalog);
