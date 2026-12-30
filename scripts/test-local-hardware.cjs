const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { match, suggest, benchmark } = require("../local-hardware.js");
const { tasks, models, profiles } = require("../local-hardware-data.js");
const { tools } = require("../local-ai-data.js");
const gpu = id => profiles.find(g => g.id === id);
const model = id => models.find(m => m.id === id);
const read = file => readFileSync(path.join(__dirname, "..", file), "utf8");

test("hardware presets, model sources and setup links resolve", () => {
  assert.equal(new Set(profiles.map(g => g.id)).size, profiles.length);
  assert.equal(new Set(models.map(m => m.id)).size, models.length);
  for (const m of models) {
    assert.ok(tools.some(t => t.id === m.tool), m.id);
    assert.ok(m.tasks.length && m.tasks.every(task => tasks[task]));
    assert.ok(m.weight > 0 || (m.ram > 0 && m.gpu >= 0));
    for (const url of [m.url,m.weights].filter(Boolean)) assert.equal(new URL(url).protocol, "https:");
  }
  for (const g of profiles) {
    if (g.price) assert.ok(g.source && g.price > 0);
    for (const task of Object.keys(tasks)) {
      const pick = suggest(g, g.ram, task);
      assert.ok(pick.tasks.includes(task), g.id + " / " + task);
      if (models.some(m => m.tasks.includes(task) && match(g,g.ram,m).ok)) {
        assert.ok(match(g,g.ram,pick).ok, g.id + " / " + task);
      }
    }
  }
});

test("Volta and modern GPUs with the same capacity get different advice", () => {
  for (const id of ["v16","v32"]) {
    assert.equal(match(gpu(id),128,model("fasth3")).ok, false);
    assert.equal(match(gpu(id),128,model("zimage")).ok, false);
  }
  assert.equal(suggest(gpu("v16"),128,"text").id,"qwen4");
  assert.equal(suggest(gpu("v32"),128,"text").id,"qwen4xl");
  assert.equal(match(gpu("v32"),128,model("flash")).ok,true);
  assert.equal(match(gpu("v16"),32,model("qwen4")).ok, false);
  assert.equal(suggest(gpu("5060ti"),64,"video").id,"fasth3");
  assert.equal(suggest(gpu("5060"),32,"video").id,"wan22");
  assert.equal(match(gpu("5060ti"),32,model("fasth3")).ok, false);
  assert.equal(match(gpu("5060"),128,model("fasth3")).ok, false);
  assert.ok(benchmark["5060ti/fasth3"].minutes > 2);
  assert.equal(benchmark["4060ti/fasth3"],undefined);
});

test("current Qwen4 presets distinguish expert offload, image input and lighter fallbacks", () => {
  for (const g of profiles.filter(g=>g.type!=="cpu")) {
    for (const task of ["text","code"]) assert.match(suggest(g,g.ram,task).name,/^Qwen4-/);
  }
  assert.equal(suggest(gpu("3060"),32,"text").id,"qwen4iq");
  assert.equal(suggest(gpu("5060ti"),64,"text").id,"qwen4xl");
  assert.equal(suggest(gpu("5060ti"),64,"vision").id,"qwen4vl");
  assert.equal(suggest(gpu("cpu"),16,"text").id,"gemma4");
  assert.equal(suggest(gpu("mac"),24,"text").id,"qwen4iq");
  assert.equal(match(gpu("mac"),16,model("qwen4iq")).ok,false);
  assert.equal(match(gpu("v16"),128,model("qwen4vl")).ok,false);
  assert.equal(match(gpu("v16"),128,model("klein")).ok,false);
  assert.equal(match(gpu("5060"),32,model("qwen4xl")).ok,true);
  assert.equal(match(gpu("5060"),32,model("qwen4vl")).ok,false);
  assert.equal(suggest(gpu("3060"),32,"image").id,"klein");
  assert.match(model("qimage21").spec,/仅研究评估/);
  assert.equal(benchmark["5060ti/qwen4"],undefined);
  assert.equal(benchmark["5060ti/qwen4vl"],undefined);
  assert.equal(benchmark["5060ti/qwen4xl"].ram,32);
  assert.equal(benchmark["3060/qwen4xl"].ram,123);
  assert.equal(benchmark["3060/qwen4iq"].ram,32);
});

test("a full-memory fit is distinct from offload, with no double-counting", () => {
  assert.equal(match(gpu("v16"),128,model("qwen27")).label,"需混合加载");
  assert.equal(match(gpu("3090"),64,model("qwen27")).label,"权重可放显存");
  assert.equal(match(gpu("mac"),16,model("r32")).ok,false);
  assert.equal(match(gpu("mac"),32,model("r32")).label,"统一内存");
  assert.equal(match(gpu("cpu"),8,model("small")).ok,true);
  assert.equal(match(gpu("cpu"),16,model("gpt120")).ok,false);
});

test("the generated navigation exposes every model, with legal query parameters", () => {
  const index = read("index.html");
  assert.match(read("sitemap.xml"), /\/local-hardware\.html<\/loc>/);
  assert.match(index,/href="local-hardware\.html"/);
  const found = new Set();
  for (const [,id,ram,mid] of index.matchAll(/href="local-hardware\.html\?gpu=([^&"]+)(?:&amp;ram=(\d+))?&amp;model=([^&"]+)"/g)) {
    const g = gpu(id);
    assert.ok(g && model(mid));
    assert.ok(match(g,ram ? Number(ram) : g.ram,model(mid)).ok, id + " / " + mid);
    found.add(mid);
  }
  assert.deepEqual(found,new Set(models.map(m => m.id)));
});

test("reference image trials use their own measured workload and RAM presets", () => {
  const index = read("index.html");
  for (const [id,ram,seconds] of [["qedit2511",64,27.19],["ltx25",128,85]]) {
    const m = model(id), result = benchmark["5060ti/" + id];
    assert.ok(index.includes("local-hardware.html?gpu=5060ti&amp;ram=" + ram + "&amp;model=" + id + '"'));
    assert.ok(m.trial.prompt && m.trial.check);
    assert.ok(match(gpu("5060ti"),ram,m).ok);
    assert.ok(!match(gpu("5060"),ram,m).ok);
    assert.equal(result.reference,seconds/60);
    assert.equal(result.seconds,seconds);
  }
  assert.equal(suggest(gpu("5060ti"),64,"image").id,"klein");
});

test("community cards link to text-only weight estimates without changing default recommendations", () => {
  const index = read("index.html");
  const cards = index.split("<article ").map(s => s.split("</article>",1)[0]);
  const variants = require("../local-community.js").getVariants({models});
  for (const [mid,id,ram,weight,label] of [
    ["cpm2heretic","cpu",128,1.4541,"纯 CPU"],
    ["gemmaheretic","5060ti",64,4.9381,"权重可放显存"],
    ["cpm15fit","5060ti",64,8.485,"权重可放显存"],
    ["musehui","3090",64,14.609,"权重可放显存"],
    ["q4hui","v16",128,32.7682,"需混合加载"],
    ["q4spell","3090",128,32.4675,"需混合加载"]
  ]) {
    const m = model(mid);
    assert.equal(m.community,true);
    assert.equal(m.weight,weight);
    assert.notEqual(m.url,m.weights);
    assert.equal(match(gpu(id),ram,m).label,label);
    const card = cards.find(s => s.includes('data-link="' + m.weights + '"'));
    assert.ok(card,mid);
    const keywords = card.match(/data-keywords="([^"]+)"/)[1];
    assert.ok(keywords.includes(mid === "q4spell" ? "uncensored" : "abliterated"));
    assert.ok(keywords.includes("低拒答"));
    const item = variants.find(v => v.id === mid);
    assert.ok(keywords.includes(item.task));
    assert.equal(item.gpu,id);
    assert.equal(item.ram,ram);
    const params = new URLSearchParams(card.match(/href="local-hardware\.html\?([^"]+)"/)[1].replaceAll("&amp;","&"));
    assert.equal(params.get("model"),mid);
    assert.equal(params.get("gpu"),id);
    assert.equal(Number(params.get("ram") || gpu(id).ram),ram);
  }
  for (const g of profiles) assert.ok(!suggest(g,g.ram,"text").community);
});
