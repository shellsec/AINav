const test = require("node:test");
const assert = require("node:assert/strict");
const {getVariants, score} = require("../local-community.js");
const catalog = require("../local-hardware-data.js");

test("each community model uses its own prompt, model card and matching build", () => {
  const cards = getVariants(catalog);
  assert.equal(cards.length, 6);
  assert.deepEqual(new Set(cards.map(c => c.id)), new Set(catalog.models.filter(m => m.community).map(m => m.id)));
  assert.equal(new Set(cards.map(c => c.task)).size, cards.length);
  for (const c of cards) {
    assert.ok(c.prompt && c.check && c.setup);
    assert.ok(catalog.profiles.some(g => g.id === c.gpu));
    const params = new URL(c.hardware, "https://aiv123.com/").searchParams;
    assert.equal(params.get("model"), c.model.id);
    assert.equal(params.get("gpu"), c.gpu);
    assert.equal(params.get("ram"), String(c.ram));
    assert.ok(c.files.every(f => f.endsWith(".gguf")));
    assert.match(c.model.weights, /^https:\/\/huggingface\.co\/[^/]+\/[^/]+$/);
  }
});

test("file sizes in GB include both Qwen shards, exclude optional vision adapters", () => {
  const byId = Object.fromEntries(getVariants(catalog).map(x => [x.id, x]));
  const {q4hui, q4spell, musehui, gemmaheretic} = byId;
  assert.equal(q4hui.files.length, 2);
  assert.match(q4hui.files[1], /00002-of-00002\.gguf$/);
  assert.equal(q4hui.gb.toFixed(2), "35.18");
  assert.equal(q4spell.files.length, 1);
  assert.equal(q4spell.gb.toFixed(2), "34.86");
  assert.equal(q4spell.model.url, q4hui.model.url);
  assert.notEqual(q4spell.model.weights, q4hui.model.weights);
  assert.equal(musehui.gb.toFixed(2), "15.69");
  assert.equal(gemmaheretic.gb.toFixed(2), "5.30");
  for (const item of [gemmaheretic, musehui]) assert.match(item.adapter, /mmproj-/);
});

const sample = {baseRefusals: 3, altRefusals: 1, baseReady: 7, altReady: 5, baseTime: 5, altTime: 9.2};
test("fewer refusals can still result in more editing time and fewer usable drafts", () => {
  assert.equal(score(sample), "每 10 条，社区版比原版误拒少 2 条，直接交付少 2 条，人工用时多 4.2 分钟。");
  const zeros = Object.fromEntries(Object.keys(sample).map(k => [k, 0]));
  assert.equal(score(zeros), "每 10 条，社区版比原版误拒持平，直接交付持平，人工用时持平。");
});

test("disjoint counts must fit the sample and times must be finite and nonnegative", () => {
  for (const change of [{baseRefusals: 4}, {altReady: 10}]) {
    assert.match(score({...sample, ...change}), /不能超过/);
  }
  for (const change of [{baseRefusals: 0.1}, {altReady: -1}, {baseTime: -1}, {altTime: Infinity}]) {
    assert.match(score({...sample, ...change}), /请填/);
  }
});
