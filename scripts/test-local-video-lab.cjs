const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {plan, position} = require("../local-video-lab.js");

test("H3 takes a full second pass for each selected take", () => {
  const sample = {clips:4,reruns:1,quick:180,detail:777};
  assert.deepEqual(plan(sample),{mixed:1497,all:3108,saved:1611});
  assert.equal(plan({...sample,reruns:4}).saved,-720);
  assert.equal(plan({...sample,reruns:0}).saved,2388);
  assert.equal(plan({...sample,quick:300,detail:400}).saved,0);
  for(const bad of [{clips:0},{clips:1001},{reruns:-1},{reruns:5},{quick:NaN},{detail:0},{quick:1.2}]) {
    assert.equal(plan({...sample,...bad}),null);
  }
});

test("video comparison never seeks beyond the shared duration", () => {
  assert.equal(position(-1/24,16.5),0);
  assert.equal(position(1/24,16.5),1/24);
  assert.equal(position(25,16.5),16.5);
});

test("video cases and Dynamic v3.5 commands stay distinct from legacy baselines", () => {
  const html = fs.readFileSync(path.join(__dirname,"../local-model-plan.html"),"utf8");
  for(const anchor of ["h3-25s","h3-tela","shot-check","qwen4-ud"]) {
    assert.ok(html.includes('id="'+anchor+'"') && html.includes('href="#'+anchor+'"'));
  }
  const variants = [...html.matchAll(/data-ud="([\w-]+)"/g)].map(m=>m[1]);
  assert.deepEqual(variants,["UD-IQ1_S","UD-IQ2_XXS","UD-IQ2_XS","UD-IQ3_XXS","UD-Q3_K_XL","UD-Q4_K_XL","UD-Q8_K_XL"]);
  assert.ok(html.includes('--include "UD-Q4_K_XL/*"'));
  assert.ok(html.includes("UD-Q4_K_XL-00001-of-00002.gguf"));
  assert.ok(html.includes("per_layer_token_embd=CPU"));
});
