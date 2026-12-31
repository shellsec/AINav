const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { tools, stacks, categories, platforms, checked } = require('../local-ai-data.js');
const { filterTools, markdown, progressKey, release, guide } = require('../local-ai.js');
const nav = require('../nav-links.json');

const read = file => readFileSync(join(__dirname, '..', file), 'utf8');
const byId = new Map(tools.map(t => [t.id, t]));
const ids = rows => rows.map(t => t.id);

function checkDate(value) {
  assert.match(value, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Date(value).toISOString().slice(0, 10), value);
}

test('catalog entries have unique IDs, valid references and dated setup instructions', () => {
  assert.ok(tools.length);
  assert.equal(byId.size, tools.length);
  checkDate(checked);
  for (const t of tools) {
    assert.match(t.id, /^[\w-]+$/);
    for (const key of ['title', 'subtitle', 'en', 'method', 'version', 'requires', 'privacy', 'aliases']) {
      assert.match(t[key], /\S/, t.id + ' ' + key);
    }
    checkDate(t.date);
    if (t.added) checkDate(t.added);
    assert.ok(t.date <= checked, t.id + ' released after catalog check');
    assert.ok(Object.hasOwn(categories, t.category), t.id);
    assert.ok(t.platforms.length && t.platforms.every(p => Object.hasOwn(platforms, p)), t.id);
    assert.ok(t.steps.length && t.steps.every(step => step.trim()), t.id);
  }
});

test('project URLs preserve release tags and progress is scoped to a tool version', () => {
  for (const t of tools) {
    assert.match(t.repo, /^[\w.-]+\/[\w.-]+$/);
    const repo = 'https://github.com/' + t.repo;
    assert.equal(release(t), repo + '/releases/tag/' + encodeURIComponent(t.version));
    assert.equal(guide(t), t.guide || repo + '#readme');
    for (const url of [guide(t), t.link, t.privacyUrl].filter(Boolean)) {
      assert.equal(new URL(url).protocol, 'https:', url);
    }
  }
  const original = tools[0];
  const updated = { ...original, version: 'desktop/v2.0+rc1' };
  assert.ok(release(updated).endsWith('/desktop%2Fv2.0%2Brc1'));
  assert.notEqual(progressKey(original), progressKey(updated));
  assert.notEqual(progressKey(original), progressKey({ ...original, id: 'another-tool' }));
  assert.equal(progressKey(original), progressKey({ ...original, title: 'Renamed' }));
});

test('search combines aliases, platform labels and independent filters', () => {
  assert.ok(ids(filterTools({ q: '  STRATR   Windows  ' })).includes('strata'));
  assert.deepEqual(filterTools({ q: 'stratr no-such-keyword' }), []);
  for (const platform of Object.keys(platforms)) {
    assert.deepEqual(ids(filterTools({ platform })), ids(tools.filter(t => t.platforms.includes(platform))));
  }
  for (const { category, method, platforms: [platform] } of tools) {
    const rows = filterTools({ category, method, platform });
    const matches = tools.filter(t => t.category === category && t.method === method && t.platforms.includes(platform));
    assert.deepEqual(ids(rows), ids(matches));
  }
});

test('release and name sorting preserve the curated order for subsequent searches', () => {
  const curated = ids(tools);
  const dates = filterTools({ sort: 'date' }).map(t => t.date);
  const names = filterTools({ sort: 'name' }).map(t => t.title);
  assert.deepEqual(dates, tools.map(t => t.date).sort().reverse());
  assert.deepEqual(names, tools.map(t => t.title).sort((a, b) => a.localeCompare(b, 'en')));
  assert.deepEqual(ids(filterTools({ q: '  ' })), curated);
});

test('a single-tool export keeps individual checkmarks and privacy references', () => {
  for (const t of tools) {
    const progress = t.steps.map((_, i) => i % 2 === 1);
    const doc = markdown([t], undefined, () => progress);
    assert.ok(doc.includes(t.title) && doc.includes(t.version) && doc.includes(t.date), t.id);
    if (t.privacyUrl) assert.ok(doc.includes(t.privacyUrl), t.id);
    t.steps.forEach((step, i) => assert.ok(doc.includes((progress[i] ? '- [x] ' : '- [ ] ') + step), t.id));
  }
});

test('Locally Uncensored is searchable by model and exports the selected hardware trial', () => {
  const tool = byId.get('locally-uncensored');
  const { devices, groups, result, links, order } = require('../local-lu-guide.js');
  for (const q of ['LU Engine', 'heretic', 'S2V Q4', 'LTX 2.5', 'Qwen-Image 2.1']) {
    assert.ok(filterTools({ q, platform: 'win', category: 'inference' }).includes(tool), q);
  }
  assert.deepEqual(devices.map(d => d.label), ['纯 CPU', '8 GB', '12 GB', '16 GB', '24 GB']);
  for (const [i, d] of devices.entries()) {
    const doc = markdown([tool], undefined, () => [true], i);
    assert.ok(doc.includes(d.title) && doc.includes(d.plan) && doc.includes(d.check));
    assert.ok(doc.includes(result) && doc.includes('非商用') && doc.includes('峰值内存'));
    assert.ok(doc.includes('- [x] ' + tool.steps[0]));
    assert.ok(doc.includes(order.prompt) && doc.includes('POST /chat/completions'));
    const codeBlocks = [...doc.matchAll(/```json\n([\s\S]+?)\n```/g)].map(m => JSON.parse(m[1]));
    assert.deepEqual(codeBlocks, [order.expected, order.body]);
    assert.equal(order.body.messages[0].content, order.prompt);
    for (const group of groups) for (const [, name] of group.rows) assert.ok(doc.includes(name), name);
    for (const [href] of [...links, ...groups.flatMap(g => g.links)]) {
      const url = new URL(href, 'https://aiv123.com/');
      assert.ok(doc.includes(url.href));
      if (url.hostname === 'github.com') assert.ok(url.pathname.startsWith('/' + tool.repo + '/blob/' + tool.version + '/'));
      if (url.hostname === 'aiv123.com') assert.ok(read(url.pathname.slice(1)).includes('id="' + url.hash.slice(1) + '"'));
    }
  }
  assert.ok(!markdown([byId.get('strata')], undefined, () => []).includes(result));
  assert.match(read('local-model-plan.html'), /local-ai\.html\?tool=locally-uncensored/);
  assert.match(read('local-ai.html'), /local-lu-guide\.js[^>]+>[\s\S]*local-ai\.js/);
});

test('each stack exports ordered checklists with per-tool progress and sources', () => {
  assert.ok(stacks.length);
  assert.equal(new Set(ids(stacks)).size, stacks.length);
  for (const stack of stacks) {
    assert.match(stack.name, /\S/);
    assert.match(stack.note, /\S/);
    assert.ok(stack.ids.length > 1 && new Set(stack.ids).size === stack.ids.length, stack.id);
    const items = stack.ids.map(id => byId.get(id));
    assert.ok(items.every(Boolean), stack.id + ' references an unknown tool');
    const doc = markdown(items, stack, t => [t.id === stack.ids[0]]);
    assert.ok(doc.includes(stack.name) && doc.includes(stack.note));
    let position = -1;
    for (const [i, t] of items.entries()) {
      const heading = doc.indexOf('## ' + t.title + '\n');
      assert.ok(heading > position, stack.id + ' / ' + t.id);
      position = heading;
      for (const value of [t.requires, guide(t), release(t), t.privacy]) assert.ok(doc.includes(value), t.id);
      assert.ok(doc.includes((i ? '- [ ] ' : '- [x] ') + t.steps[0]), t.id);
    }
  }
});

test('the homepage and site navigation expose local setup and searchable tool links', () => {
  const index = read('index.html');
  assert.ok(nav.links.some(link => link.href === 'local-ai.html' && link.nav.includes('home')));
  assert.match(index, /href="local-ai\.html"/);
  assert.match(index, /data-tag="local"/);
  assert.match(read('sitemap.xml'), /\/local-ai\.html<\/loc>/);
  const linked = new Set();
  for (const [card] of index.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)) {
    const id = card.match(/href="local-ai\.html\?tool=([^"]+)"/)?.[1];
    if (!id) continue;
    const t = byId.get(id);
    assert.ok(t, 'unknown homepage tool ' + id);
    assert.ok(card.includes(t.link || 'https://github.com/' + t.repo), id);
    assert.match(card, /data-tags="[^"]*\blocal\b[^"]*"/, id);
    const keywords = card.match(/data-keywords="([^"]*)"/)?.[1] || '';
    assert.ok(t.aliases.split(/\s+/).every(alias => keywords.includes(alias)), id);
    linked.add(id); // An existing tool may appear in several homepage sections.
  }
  assert.deepEqual(linked, new Set(ids(tools)));
});
