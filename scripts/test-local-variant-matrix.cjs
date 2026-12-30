const { test } = require("node:test");
const assert = require("node:assert/strict");
const { types, rows, matches } = require("../local-variant-matrix.js");
const { tasks } = require("../local-model-tasks.js");
const { models } = require("../local-hardware-data.js");

test("the five comparison filters reuse active tasks and keep cross-media variants unique", () => {
  assert.deepEqual(Object.keys(types), ["reason", "image", "edit", "video", "i2v"]);
  assert.equal(rows.length, new Set(rows.map(row => row.key)).size);
  assert.equal(rows.filter(row => matches(row, "all")).length, 11);
  for (const [id, n] of Object.entries({ reason:2, image:2, edit:3, video:3, i2v:4 })) {
    assert.ok(tasks.some(t => t.id === id));
    assert.equal(rows.filter(row => matches(row,id)).length,n);
  }
  for (const row of rows) {
    assert.ok(row.uses.every(key => Object.hasOwn(types,key)));
    assert.ok(row.uses.length && row.uses.length === new Set(row.uses).size);
    assert.ok(!matches(row, "unknown"));
  }
});

test("each comparison includes the scope of evidence, hardware, source, exact artifact and acceptance step", () => {
  for (const r of rows) {
    for (const k of ["name","part","weight","machine","config","result","job","check","detail"]) assert.ok(r[k], r.key + "." + k);
    assert.ok(["试配","实测","作者配置"].includes(r.fit));
    assert.ok(["同题对照","作者工作流","作者样例","组件验证","配置参考"].includes(r.level));
    assert.ok(["Uncensored", "Abliterated"].includes(r.tag));
    for (const url of [r.repo,r.original]) assert.match(url,/^[\w.-]+\/[\w.-]+$/);
    assert.notEqual(r.repo,r.original);
    assert.match(r.file,/\.(gguf|safetensors)$/);
    if (r.hardware) {
      const m = models.find(m => m.id === new URLSearchParams(r.hardware).get("model"));
      assert.equal(m.weights,"https://huggingface.co/"+r.repo);
    }
  }
});

test("encoder results and image/video generation are distinguished", () => {
  const one = key => rows.find(item => item.key === key);
  assert.equal(one("h3int4").level,"组件验证");
  assert.equal(one("huihui2511").level,"组件验证");
  assert.equal(one("h3vis").level,"配置参考");
  assert.equal(one("ltx").level,"作者样例");
  assert.ok(one("wanr1").second.includes("Low"));
  assert.ok(one("omni").license);
});
