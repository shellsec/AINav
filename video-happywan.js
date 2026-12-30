(() => {
  "use strict";
  // Model Studio Beijing, 2026-12-30, fen per second [video input, video output].
  const rates = {
    "480P": [[30,30],[27,45]],
    "720P": [[60,60],[54,90]],
    "1080P": [[120,120],[108,180]],
    "4K": [null,[198,330]],
    "4K HDR": [null,[198,380]]
  };
  function quote(format,input,output,runs) {
    if (!Object.hasOwn(rates,format) || !Number.isFinite(input) ||
        (input !== 0 && (input < 2 || input > 45)) ||
        !Number.isInteger(output) || output < 2 || output > 45 ||
        !Number.isInteger(runs) || runs < 1 || runs > 1000) return null;
    return rates[format].map(row => {
      if (!row) return null;
      const [inRate,outRate] = row;
      return {inRate,outRate,fen:Math.round((input*inRate+output*outRate)*runs+1e-8)};
    });
  }
  if (typeof module !== "undefined") {
    module.exports = {quote};
    return;
  }
  const form = document.getElementById("hw-form");
  const {format,inputSec,outputSec,runs} = form.elements;
  const result = document.getElementById("hw-result");
  const samples = {spot:["720P",0,25,1],ref:["720P",16.5,25,1],story:["1080P",0,45,1]};
  const currency = fen => "¥" + (fen/100).toFixed(2);
  const en = () => document.documentElement.lang === "en";
  function draw() {
    const input = inputSec.valueAsNumber, output = outputSec.valueAsNumber, count = runs.valueAsNumber;
    const totals = quote(format.value,input,output,count);
    for (const b of form.querySelectorAll("button")) {
      const sample = samples[b.value];
      b.setAttribute("aria-pressed",String([format.value,input,output,count].every((v,i)=>v===sample[i])));
    }
    if (!totals) {
      result.textContent = en() ? "Use 0 or 2–45 seconds of input, 2–45 whole seconds of output and 1–1,000 whole runs." :
        "输入视频填 0 或 2–45 秒，输出填 2–45 整秒，成功次数填 1–1000 的整数。";
      return;
    }
    result.replaceChildren();
    totals.forEach((row,i) => {
      const block = document.createElement("span");
      const name = document.createElement("b"), amount = document.createElement("strong"), calc = document.createElement("small");
      name.textContent = i ? "happywan-prime" : "happywan";
      amount.textContent = row ? currency(row.fen) : "—";
      calc.textContent = row
        ? `(${input}s × ${currency(row.inRate)} + ${output}s × ${currency(row.outRate)}) × ${count}`
        : (en() ? "4K requires Prime" : "4K 仅 Prime 支持");
      block.append(name,amount,calc);
      result.append(block);
    });
  }
  form.onsubmit = e => e.preventDefault();
  form.oninput = draw;
  for (const b of form.querySelectorAll("button")) b.onclick = () => {
    [format.value,inputSec.value,outputSec.value,runs.value] = samples[b.value];
    draw();
  };
  const labels = Array.from(document.querySelectorAll("[data-hw-en]"),el=>[el,el.textContent]);
  function translate() {
    for (const [el,zh] of labels) el.textContent = en() ? el.dataset.hwEn : zh;
    draw();
  }
  new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  translate();
})();
