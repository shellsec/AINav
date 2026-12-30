(function () {
  "use strict";

  const fields = [
    ["price", "新增硬件总投入（元）", "复用设备填 0"],
    ["watts", "平均整机功率（W）", "含主机和显卡", 350],
    ["tariff", "电价（元/度）", "按当地电价填写", 0.6],
    ["minutes", "单次耗时（分钟）", "填自己的实测耗时"],
    ["yieldPercent", "成品可用率（%）", "大于 0，最多 100", 80],
    ["goal", "计划合格成品数", "正整数", 100]
  ];

  function calculateCost({ price, watts, tariff, minutes, yieldPercent, goal }) {
    // Keep independent results available when only the purchase price is unknown.
    const valid = {
      price: Number.isFinite(price) && price >= 0,
      watts: Number.isFinite(watts) && watts > 0,
      tariff: Number.isFinite(tariff) && tariff >= 0,
      minutes: Number.isFinite(minutes) && minutes > 0,
      yieldPercent: Number.isFinite(yieldPercent) && yieldPercent > 0 && yieldPercent <= 100,
      goal: Number.isSafeInteger(goal) && goal > 0
    };
    const attempts = valid.goal && valid.yieldPercent ? Math.ceil(goal * 100 / yieldPercent) : null;
    const hours = valid.minutes && attempts !== null ? attempts * minutes / 60 : null;
    const attemptCost = valid.minutes && valid.watts && valid.tariff ? watts / 1000 * minutes / 60 * tariff : null;
    const electricity = attempts !== null && attemptCost !== null ? attempts * attemptCost : null;
    const unitCost = electricity !== null && valid.price ? (price + electricity) / goal : null;
    const overflow = (attempts !== null && !Number.isSafeInteger(attempts)) ||
      [hours, attemptCost, electricity, unitCost].some(n => n !== null && !Number.isFinite(n));
    if (overflow) return { valid, overflow, attempts: null, hours: null, attemptCost: null, electricity: null, unitCost: null };
    return { valid, attempts, hours, attemptCost, electricity, unitCost };
  }

  function display(n, digits) {
    if (n === null) return "—";
    if (n > 0 && n < 10 ** -digits) return "<" + (10 ** -digits).toFixed(digits);
    if (n >= 1e10) return n.toExponential(3);
    return n.toLocaleString("zh-CN", { maximumFractionDigits: digits });
  }

  function setupLocalCost(root) {
    root.innerHTML = `
      <h2>成品成本与产能</h2>
      <p class="cost-note">默认按预设整机区间中点估算。实际配置不同可直接改金额。功率、电价、可用率和目标数量均为示例。</p>
      <div class="picks" data-purchase></div>
      <div class="cost-fields">${fields.map(([name, label, hint]) =>
        `<label>${label}<input type="number" name="${name}" placeholder="${hint}" required
          min="${name === "goal" ? 1 : 0}" step="${name === "goal" ? 1 : "any"}"
          ${name === "yieldPercent" ? 'max="100"' : ""} inputmode="${name === "goal" ? "numeric" : "decimal"}"></label>`
      ).join("")}</div>
      <p class="cost-note" data-hint role="status"></p>
      <div class="cost-results" role="status" aria-atomic="true">
        <div>总开机时长<strong>—</strong>小时</div>
        <div>单次电费<strong>—</strong>元/次</div>
        <div><span>合格成品成本</span><strong>—</strong>元/件</div>
      </div>
      <p class="cost-note" data-summary></p>
      <p class="cost-note">按每次生成一件、连续串行运行估算。每件成本＝（新增投入＋总电费）÷ 计划合格数。未计人工、闲置耗电、维护和云服务费用。</p>`;

    const inputs = Array.from(root.querySelectorAll("input"));
    const [hours, perRun, perItem] = root.querySelectorAll("strong");
    const hint = root.querySelector("[data-hint]");
    const summary = root.querySelector("[data-summary]");
    const edits = new Map();
    let current = {};
    let referenceTime = false;

    function render() {
      const values = Object.fromEntries(inputs.map(input => [input.name, input.valueAsNumber]));
      const result = calculateCost(values);
      const { valid } = result;
      for (const input of inputs) input.setAttribute("aria-invalid", String(!valid[input.name]));
      hours.textContent = display(result.hours, 2);
      perRun.textContent = display(result.attemptCost, 4);
      perItem.textContent = display(result.unitCost, 3);
      if (result.overflow) {
        hint.textContent = "数值超出计算范围，请调低计划数量或检查输入。";
      } else {
        const warnings = [
          !valid.minutes && "请填入一次生成的实测分钟数，需大于 0。",
          !valid.price && "请填新增硬件投入，复用填 0。",
          !valid.watts && "整机功率需大于 0。",
          !valid.tariff && "请填大于或等于 0 的电价。",
          !valid.yieldPercent && "可用率须大于 0 且不超过 100%。",
          !valid.goal && "计划合格数应为正整数。"
        ];
        hint.textContent = warnings.filter(Boolean).join("") || (referenceTime && !("minutes" in current)
          ? "已填入所选组合的参考耗时，建议按你的工作负载复测。"
          : "按你填写的单次耗时估算。");
      }
      const cost = result.electricity === null ? "" : `，合计电费约 ${display(result.electricity, 2)} 元`;
      summary.textContent = result.attempts === null ? "" :
        `按合格数除以可用率向上取整，预计需运行 ${display(result.attempts, 0)} 次${cost}。`;
      summary.hidden = !summary.textContent;
    }

    for (const input of inputs) {
      input.addEventListener("input", () => {
        current[input.name] = input.value;
        render();
      });
    }
    return function update({ key, price, card, ram, minutes, unit }) {
      if (!edits.has(key)) edits.set(key, {});
      current = edits.get(key);
      referenceTime = Number.isFinite(minutes) && minutes > 0;
      const defaults = {
        price: Number.isFinite(price) && price >= 0 ? price : "",
        minutes: referenceTime ? minutes : ""
      };
      inputs.forEach((input, i) => {
        input.value = current[input.name] ?? defaults[input.name] ?? fields[i][3];
      });
      root.querySelector("span").textContent = `每${unit || "件成品"}成本`;
      const choices = card ? [[ram+"GB 整机", price], ["只购显卡", card], ["已有设备", 0]] : [["已有设备",0]];
      root.querySelector("[data-purchase]").replaceChildren(...choices.map(([name,value]) => {
        const button = document.createElement("button");
        button.textContent = name + " ¥" + value.toLocaleString("zh-CN");
        button.onclick = () => {
          inputs[0].value = value;
          inputs[0].dispatchEvent(new Event("input"));
        };
        return button;
      }));
      render();
    };
  }

  if (typeof module !== "undefined") module.exports = { calculateCost, setupLocalCost };
  else window.setupLocalCost = setupLocalCost;
})();
