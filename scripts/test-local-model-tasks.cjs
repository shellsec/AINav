const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { tasks, timeFor, schedule } = require("../local-model-tasks.js");
const { models, profiles } = require("../local-hardware-data.js");
const { benchmark } = require("../local-capacity.js");
const { match } = require("../local-hardware.js");

test("all use cases have a local example, sources and compatible hardware links", () => {
  assert.equal(new Set(tasks.map(t => t.id)).size, 12);
  for (const task of tasks) {
    assert.ok(task.plan && task.sample && task.check && task.work);
    if (task.image) assert.ok(fs.existsSync(path.resolve(__dirname, "..", task.image)));
    const href = task.extra[0].split(/[?#]/)[0];
    if (href && !href.startsWith("https://")) assert.ok(fs.existsSync(path.resolve(__dirname, "..", href)));
    if (task.model) {
      const model = models.find(m => m.id === task.model);
      const gpu = profiles.find(g => g.id === task.gpu);
      assert.ok(model && gpu && model.url, task.id);
      if (task.mode) assert.ok(model.tasks.includes(task.mode));
      assert.ok(match(gpu, task.ram, model).ok, task.id);
    } else assert.ok(task.url && task.name);
    if (!task.rate) continue;
    const entry = benchmark[task.rate];
    assert.ok(entry?.url && entry?.text, task.id);
    if (task.model) assert.equal(task.rate, task.gpu + "/" + task.model);
    if (entry.ram) assert.equal(task.ram, entry.ram);
  }
});

test("timing estimates stay within the chosen workload, unit and batch options", () => {
  function estimate(id,n) {
    const task = tasks.find(t => t.id === id);
    return timeFor(task, benchmark[task.rate], n);
  }
  assert.equal(estimate("reason",100), "1.29 秒");
  assert.equal(estimate("image",4), "11.4 秒");
  assert.equal(estimate("edit",4), "1 分 49 秒");
  assert.equal(estimate("video",12), "29 分");
  assert.equal(estimate("i2v",12), "17 分");
  assert.equal(estimate("tts",60), "1 分 53 秒");
  for (const id of ["asr", "search", "mesh", "vision", "writing"]) assert.equal(estimate(id,1), null);
  assert.equal(estimate("i2v",-1),null);
  assert.equal(timeFor({batch:"clip"},undefined,3),null);
});

test("one GPU and one reviewer may work in parallel but must wait for prior operations", () => {
  assert.equal(schedule("A").minutes,24);
  assert.equal(schedule("B").minutes,21);
  for (const first of ["A","B"]) {
    const {bars, minutes} = schedule(first);
    assert.equal(bars[0].id,first);
    assert.equal(bars[0].render[1],bars[1].render[0]);
    assert.ok(bars[0].review[1]<=bars[1].review[0]);
    assert.equal(bars[1].review[1],minutes);
    for (const job of bars) assert.ok(job.review[0]>=job.render[1]);
  }
});

test("Buckwell laptop rates use matched workloads, separate from demo and desktop estimates", () => {
  const read = name => fs.readFileSync(path.resolve(__dirname, "..", name), "utf8");
  const page = read("local-model-plan.html");
  const lab = page.match(/<section[^>]+id="buckwell"[^>]*>([\s\S]*?)<\/section>/)[1];
  const presets = [...lab.matchAll(/data-bw="([^"]+)"/g)].map(m => m[1].split(",").map(Number));
  const modes = [...lab.matchAll(/class="lm-bar"/g)].length;
  assert.equal(modes, 4);
  assert.equal(presets.length, 6);
  for (const rates of presets) {
    assert.equal(rates.length, modes);
    assert.ok(rates.every(n => Number.isFinite(n) && n > 0));
  }
  // Archived Full 8/8, in order: pooled, Python, SVG, JSON, arithmetic, prose.
  assert.deepEqual(presets.map(r => r[2]), [383.2, 436.6, 396.4, 485.3, 321.3, 210.3]);
  assert.doesNotMatch(lab, /data-rate=/);
  assert.match(read("local-hardware.html"), /href="local-model-plan\.html#buckwell"/);
});
