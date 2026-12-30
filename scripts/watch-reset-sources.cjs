"use strict";

const { setTimeout: sleep } = require("node:timers/promises");
// Reviewer tool only. No website fetches, file writes, account cookies or automatic confirmations.
const feeds = [
  { id: "codex", url: "https://learn.chatgpt.com/docs/changelog/rss.xml",
    origins: ["https://learn.chatgpt.com", "https://developers.openai.com"] },
  { id: "antigravity", url: "https://antigravity.google/blog/rss.xml",
    origins: ["https://antigravity.google"] },
  { id: "claude", url: "https://support.claude.com/en/collections/9811145-account-management" }
];
const authors = new Map([
  ["thsottiaux", "codex"], ["ajambrosino", "codex"], ["openaidevs", "codex"],
  ["_mohansolo", "antigravity"], ["claudedevs", "claude"], ["lydiahallie", "claude"],
  ["bot", "grok-bot"], ["ronny_minimax", "minimax"]
]);
const xEndpoint = "https://api.x.com/2/tweets/search/recent";
const day = 86_400_000;
class SourceError extends Error {}
const help = [
  "node scripts/watch-reset-sources.cjs [--x]",
  "node scripts/watch-reset-sources.cjs --verify-post https://x.com/thsottiaux/status/2137714741552595054",
  "node scripts/watch-reset-sources.cjs --ledger",
  "只向标准输出写入待核对 JSON。任一来源无法核查时退出码为 1，其余结果仍可查看。",
  "默认检查 Codex、Antigravity 最近 30 天的 RSS 和 Claude 帮助中心当前列出的活动标题。",
  "--x 另用环境变量 X_BEARER_TOKEN 查询五家团队近 7 天的公开帖及回复。",
  "X 按量计费，每次最多请求一页 100 条，超过上限会提示。默认不调用 X。",
  "--verify-post 和 --ledger 仅通过免密 X oEmbed 核验单条或台账中的 X 原帖。不会请求计费接口。",
  "账号范围 " + [...authors.keys()].map(a => "@" + a).join(" ")
].join("\n");

function plain(text) {
  return text.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&")
    .replace(/\s+/g, " ").trim();
}

function signal(text) {
  // Changelogs also mention TCP resets, resetting a UI, etc.
  if (/\b(?:usage|weekly|quota|limits?|credits?|banked)\s+resets?\b|\b(?:resets?|resetting)\b[^.!?\n]{0,40}\b(?:usage|quota|limits?|credits?|cards?)\b|额度重置|重置卡/i.test(text)) return "重置相关";
  if (/\b(?:usage promotions?|launch offers?|2x usage|double usage|extra quota|usage boost)\b|额度翻倍/i.test(text)) return "活动相关";
  return null;
}

// Both official feeds use RSS 2.0. Refuse HTML error pages or a changed feed format.
function fromRss(feed, xml, now) {
  if (!/<rss\b/i.test(xml) || !/<\/rss>/i.test(xml)) throw new SourceError("RSS 格式异常");
  let scanned = 0, latest = 0;
  const items = [];
  for (const [, body] of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const field = tag => plain(body.match(new RegExp("<" + tag + ">([\\s\\S]*?)</" + tag + ">", "i"))?.[1] || "");
    const time = Date.parse(field("pubDate"));
    if (!Number.isFinite(time)) continue;
    latest = Math.max(latest, time);
    if (time < now - 30 * day || time > now) continue;
    const title = field("title");
    const url = new URL(field("link"));
    if (!title || !feed.origins.includes(url.origin) || url.username || url.password) throw new SourceError("RSS 标题或来源异常");
    scanned++;
    const reason = signal([title, field("description"), field("content:encoded")].join(" "));
    if (reason) items.push({ service: feed.id, title, url: url.href, postedAt: new Date(time).toISOString(), reason });
  }
  if (!latest) throw new SourceError("RSS 未找到带日期的文章");
  return { scanned, items, lastPublication: new Date(latest).toISOString(),
    ...(scanned ? {} : { warning: "近 30 天未找到文章，请检查订阅源是否仍在更新" }) };
}

// The collection links to promotional terms. Its listing supplies no publication dates.
function fromClaude(html) {
  const links = new Map();
  for (const [, url, body] of html.matchAll(/<a\b[^>]*\bhref="(https:\/\/support\.claude\.com\/en\/articles\/\d+[-\w]*)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const title = plain(body);
    if (title) links.set(url, title);
  }
  if (!links.size) throw new SourceError("Claude 帮助中心未找到文章链接");
  const items = [];
  for (const [url, title] of links) {
    const reason = signal(title);
    if (reason) items.push({ service: "claude", title, url, postedAt: null, reason });
  }
  return { scanned: links.size, items };
}

function xQuery() {
  // Keep replies, including short follow-ups to previous announcements.
  const from = [...authors.keys()].map(a => "from:" + a).join(" OR ");
  const terms = 'reset OR resets OR resetting OR banked OR quota OR "rate limits" OR "weekly limits" OR "2x usage" OR "was pressed" OR "pressed the button" OR 重置 OR 额度';
  const params = new URLSearchParams({
    query: "(" + from + ") (" + terms + ") -is:retweet",
    max_results: "100", expansions: "author_id", "user.fields": "username",
    "tweet.fields": "created_at,referenced_tweets"
  });
  return xEndpoint + "?" + params;
}

function fromX(json, now) {
  const { meta, data = [], includes, errors } = JSON.parse(json);
  if (errors?.length || !Array.isArray(data) || meta?.result_count !== data.length) throw new SourceError("X 返回错误或数据不完整");
  const handles = new Map((includes?.users || []).map(u => [u.id, u.username?.toLowerCase()]));
  const items = [];
  let skipped = 0;
  for (const post of data) {
    const handle = handles.get(post.author_id);
    const service = authors.get(handle);
    const time = Date.parse(post.created_at);
    if (!service || typeof post.id !== "string" || !/^\d+$/.test(post.id) || !Number.isFinite(time) || time < now - 7 * day || time > now ||
        post.referenced_tweets?.some(ref => ref.type === "retweeted")) {
      skipped++;
      continue;
    }
    items.push({ service, url: "https://x.com/" + handle + "/status/" + post.id,
      postedAt: new Date(time).toISOString(), reason: signal(post.text || "") || "相关用词，需结合上下文" });
  }
  const warning = [skipped && "已跳过 " + skipped + " 条未通过作者、时间或类型检查的记录",
    meta.next_token && "仅取最新 100 条，还有未核对的更早记录"].filter(Boolean).join("。");
  return { scanned: data.length, items, ...(warning ? { warning } : {}) };
}

async function check({ x = false, token, request = fetch, now = Date.now() } = {}) {
  const targets = x ? [...feeds, { id: "x", url: xEndpoint }] : feeds;
  const sources = await Promise.all(targets.map(async feed => {
    const { id, url } = feed;
    const useX = id === "x";
    if (useX && !token?.trim()) return { id, url, error: "请设置 X_BEARER_TOKEN，未请求 X" };
    try {
      const response = await request(useX ? xQuery() : url, {
        headers: useX ? { Authorization: "Bearer " + token.trim() } : {},
        redirect: "error", signal: AbortSignal.timeout(20000)
      });
      if (!response.ok) {
        const retry = response.headers.get("retry-after");
        return { id, url, error: "HTTP " + response.status + (retry ? "，Retry-After " + retry : "") };
      }
      const body = await response.text();
      const { items, ...details } = useX ? fromX(body, now) : id === "claude" ? fromClaude(body) : fromRss(feed, body, now);
      return { id, url, ...details, items };
    } catch (error) {
      // Never echo API responses, request headers or user credentials.
      const reason = error.name === "TimeoutError" ? "请求超时" :
        error instanceof SourceError ? error.message : "连接或响应格式异常";
      return { id, url, error: reason };
    }
  }));
  const unique = new Map();
  for (const source of sources) {
    for (const item of source.items || []) unique.set(item.url, { state: "review", ...item });
    delete source.items;
  }
  return {
    checkedAt: new Date(now).toISOString(),
    note: "仅供人工核对。发帖时间与到账时间不同，活动条款可能过期。空结果不代表没有重置。",
    sources, candidates: [...unique.values()].sort((a, b) => (b.postedAt || "").localeCompare(a.postedAt || ""))
  };
}

const oEmbed = "https://publish.x.com/oembed";

function parsePost(value) {
  const match = /^https:\/\/(?:twitter|x)\.com\/(\w+)\/status\/([1-9]\d{17,18})\/?(?:[?#].*)?$/i.exec(value);
  if (!match) return null;
  const handle = match[1].toLowerCase(), id = match[2];
  const service = authors.get(handle);
  return service ? { service, handle, id, url: "https://x.com/" + handle + "/status/" + id } : null;
}

// oEmbed confirms the author and post identity, but omits created_at.
// The top 41 bits of a modern X Snowflake store milliseconds since X's epoch.
async function verifyPosts(urls, { request = fetch, delay = sleep, now = Date.now() } = {}) {
  const sources = [], seen = new Set();
  let paused = false;
  for (const value of urls) {
    const post = parsePost(value);
    if (!post) {
      sources.push({ accessible: null, error: "请提供白名单作者的 X 原帖链接" });
      continue;
    }
    const { url, service, id, handle } = post;
    if (seen.has(url)) continue;
    seen.add(url);
    const row = { service, url, accessible: null };
    sources.push(row);
    if (paused) {
      row.error = "来源限流或暂不可用，未请求";
      continue;
    }
    if (seen.size > 1) await delay(1000);
    try {
      const response = await request(oEmbed + "?" + new URLSearchParams({ url, omit_script: "true" }), {
        redirect: "error", signal: AbortSignal.timeout(15000)
      });
      if (!response.ok) {
        const retry = response.headers.get("retry-after");
        row.error = "HTTP " + response.status + (retry ? "，Retry-After " + retry : "");
        if ([404, 410].includes(response.status)) row.accessible = false;
        paused = [401, 403, 429].includes(response.status) || response.status >= 500;
        continue;
      }
      const data = await response.json();
      const profile = /^https:\/\/(?:twitter|x)\.com\/(\w+)\/?$/i.exec(data.author_url);
      const time = Number(BigInt(id) >> 22n) + 1288834974657;
      if (parsePost(data.url)?.url !== url || profile?.[1].toLowerCase() !== handle ||
          typeof data.author_name !== "string" || !data.author_name.trim() || time > now) {
        row.error = "原帖、作者或时间未通过核对";
        continue;
      }
      Object.assign(row, { accessible: true, author: data.author_name, handle: "@" + handle,
        postedAt: new Date(time).toISOString(), beijing: new Date(time + 8 * 3600000).toISOString().slice(0, 19) + "+08:00" });
    } catch (error) {
      row.error = error.name === "TimeoutError" ? "请求超时" : "连接或 oEmbed 格式异常";
    }
  }
  return { checkedAt: new Date(now).toISOString(), source: oEmbed,
    note: "只核验原帖与作者，发帖时间由帖子 ID 推算。可访问不代表重置已到账。null 表示未能判断。",
    sources };
}

function ledgerUrls(activity) {
  return Object.values(activity).flat().map(item => item.url).filter(url => /^https:\/\/(?:twitter|x)\.com\//i.test(url));
}

async function main(args) {
  let report;
  if (!args.length || args.length === 1 && args[0] === "--x") {
    const x = args.length === 1;
    report = await check({ x, token: x ? process.env.X_BEARER_TOKEN : undefined });
  } else if (args.length === 2 && args[0] === "--verify-post") {
    report = await verifyPosts([args[1]]);
  } else if (args.length === 1 && args[0] === "--ledger") {
    report = await verifyPosts(ledgerUrls(require("../reset-ledger.js").activity));
  } else {
    console.log(help);
    if (!args.includes("--help")) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify(report, null, 2));
  if (report.sources.some(s => s.error)) process.exitCode = 1;
}

if (require.main === module) main(process.argv.slice(2));

module.exports = { check, verifyPosts, ledgerUrls };
