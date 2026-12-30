const { test } = require("node:test");
const assert = require("node:assert/strict");
const { check, verifyPosts, ledgerUrls } = require("./watch-reset-sources.cjs");

const now = Date.parse("2026-12-30T00:00:00Z");
const item = (link, content, date = "Tue, 29 Dec 2026 00:00:00 GMT") =>
  "<item><title>Release</title><link>" + link + "</link><pubDate>" + date +
  "</pubDate><content:encoded>" + content + "</content:encoded></item>";
const claudeArticle = '<a href="https://support.claude.com/en/articles/123-holiday"><span>Holiday usage promotion</span></a>';
const rss = items => "<rss version='2.0'><channel>" + items + "</channel></rss>";
const publicSource = url => {
  if (url.startsWith("https://support.claude.com/")) return new Response(claudeArticle.repeat(2));
  const link = new URL(url).origin + "/release";
  return new Response(rss(item(link, "Handle TCP resets") + item(link, "Usage resets", "2025-12-15") +
    item(link, "&lt;p&gt;We reset your weekly limits&lt;/p&gt;")));
};

test("default is public only, with dates, relevance filtering and no inferred receipt", async () => {
  const calls = [];
  const report = await check({ now, token: "unused", request: async (url, init) => {
    assert.deepEqual(init.headers, {});
    calls.push(new URL(url).host);
    return publicSource(url);
  }});
  assert.deepEqual(calls.sort(), ["antigravity.google", "learn.chatgpt.com", "support.claude.com"]);
  assert.deepEqual(report.sources.map(s => s.scanned), [2, 2, 1]);
  assert.deepEqual(report.candidates.map(c => c.service), ["codex", "antigravity", "claude"]);
  assert.equal(report.candidates[0].postedAt, "2026-12-29T00:00:00.000Z");
  assert.equal(report.candidates.at(-1).postedAt, null);
  assert.ok(report.candidates.every(c => c.state === "review"));
});

test("missing X token fails only that source and never calls the endpoint", async () => {
  let count = 0;
  const report = await check({ now, x: true, request: async url => {
    count++;
    return publicSource(url);
  }});
  assert.equal(count, 3);
  assert.match(report.sources.at(-1).error, /X_BEARER_TOKEN/);
  assert.equal(report.candidates.length, 3);
});

test("one X page includes replies, validates author and date, and emits no post text or secrets", async () => {
  let calls = 0;
  const report = await check({ now, x: true, token: "my-secret", request: async (url, init) => {
    const { hostname, searchParams } = new URL(url);
    if (hostname !== "api.x.com") return publicSource(url);
    calls++;
    assert.equal(init.headers.Authorization, "Bearer my-secret");
    assert.equal(init.redirect, "error");
    assert.equal(searchParams.get("max_results"), "100");
    const query = searchParams.get("query");
    assert.ok(query.length <= 512);
    assert.doesNotMatch(query, /-is:reply/);
    for (const user of ["thsottiaux", "_mohansolo", "claudedevs", "bot", "ronny_minimax"]) {
      assert.match(query, new RegExp("from:" + user + "\\b"));
    }
    const post = { id: "42", text: "unpublished text", author_id: "1", created_at: "2026-12-29T14:00:00Z",
      referenced_tweets: [{ type: "replied_to" }] };
    return new Response(JSON.stringify({
      data: [post, post, { ...post, author_id: "2" }, { ...post, created_at: "2026-12-01T00:00:00Z" },
        { ...post, id: "../" }, { ...post, referenced_tweets: [{ type: "retweeted" }] }],
      includes: { users: [{ id: "1", username: "Ronny_MiniMax" }, { id: "2", username: "someone" }] },
      meta: { result_count: 6, next_token: "private" }
    }));
  }});
  assert.equal(calls, 1);
  assert.match(report.sources.at(-1).warning, /跳过 4 条.*100/);
  assert.equal(report.candidates.length, 4);
  assert.equal(report.candidates[0].service, "minimax");
  assert.equal(report.candidates[0].url, "https://x.com/ronny_minimax/status/42");
  assert.doesNotMatch(JSON.stringify(report), /unpublished text|my-secret|private/);
});

test("malformed feeds, changed origins, request errors and rate limits never masquerade as an empty check", async () => {
  const report = await check({ now, x: true, token: "my-secret", request: async url => {
    if (url.includes("chatgpt.com")) return new Response(rss(item("https://learn.chatgpt.com.example.org/", "Usage reset")));
    if (url.includes("antigravity.google")) return new Response("<html>Not a feed</html>");
    if (url.includes("claude.com")) throw Error("my-secret");
    return new Response("error response", { status: 429, headers: { "Retry-After": "600" } });
  }});
  assert.ok(report.sources.every(s => s.error));
  assert.match(report.sources.at(-1).error, /429.*600/);
  assert.doesNotMatch(JSON.stringify(report), /my-secret|error response/);
  assert.deepEqual(report.candidates, []);
});

test("X can return no matches, partial failures are explicit", async () => {
  for (const failed of [false, true]) {
    const json = { meta: { result_count: 0 }, ...(failed ? { errors: [{ title: "partial" }] } : {}) };
    const report = await check({ now, x: true, token: "dummy", request: async url =>
      url.includes("api.x.com") ? new Response(JSON.stringify(json)) : publicSource(url) });
    const source = report.sources.at(-1);
    assert.equal(Boolean(source.error), failed);
    if (!failed) assert.equal(source.scanned, 0);
  }
});

const postUrl = "https://x.com/thsottiaux/status/2137714741552595054";
const priorUrl = "https://x.com/thsottiaux/status/2137685978311720999";
const embed = { url: postUrl, author_name: "Tibo", author_url: "https://x.com/thsottiaux", html: "private response" };

test("ledger selects X posts only, deduplicates requests, omits raw embeds, and derives time from post IDs", async () => {
  const urls = ledgerUrls({
    codex: [{ url: postUrl + "?utm_source=tracking" }, { url: postUrl }, { url: priorUrl }],
    claude: [{ url: "https://support.claude.com/en/articles/123" }]
  });
  const steps = [];
  const report = await verifyPosts(urls, { now, delay: async ms => steps.push(ms), request: async (url, init) => {
    const endpoint = new URL(url);
    assert.equal(endpoint.origin + endpoint.pathname, "https://publish.x.com/oembed");
    assert.equal(init.headers, undefined);
    assert.equal(init.redirect, "error");
    const target = endpoint.searchParams.get("url");
    steps.push(target);
    return new Response(JSON.stringify({ ...embed, url: target }));
  }});
  assert.deepEqual(steps, [postUrl, 1000, priorUrl]);
  assert.ok(report.sources.every(row => row.accessible && row.author === "Tibo"));
  assert.equal(report.sources[0].postedAt, "2026-12-29T00:58:05.862Z");
  assert.equal(report.sources[0].beijing, "2026-12-29T08:58:05+08:00");
  assert.doesNotMatch(JSON.stringify(report), /private response|utm_source/);
});

test("unlisted handles and hosts make no requests and mismatched oEmbed metadata is not verified", async () => {
  let calls = 0;
  const report = await verifyPosts([postUrl.replace("thsottiaux", "unknown"), postUrl.replace("x.com", "x.com.evil"),
    postUrl, priorUrl], { now, delay: async () => {}, request: async () =>
    new Response(JSON.stringify(++calls === 1 ? { ...embed, author_url: "https://x.com/bot" } : embed))
  });
  assert.equal(calls, 2);
  assert.ok(report.sources.every(row => row.error && row.accessible === null && !row.postedAt));
});

test("missing posts and temporary blocks are distinct and 429 stops further calls", async () => {
  let calls = 0;
  const report = await verifyPosts([postUrl, priorUrl, "https://x.com/bot/status/2119871982946971659"],
    { now, delay: async () => {}, request: async () => new Response("", { status: ++calls === 1 ? 404 : 429 }) });
  assert.equal(calls, 2);
  assert.deepEqual(report.sources.map(s => s.accessible), [false, null, null]);
  assert.match(report.sources[1].error, /429/);
  assert.match(report.sources[2].error, /未请求/);
});
