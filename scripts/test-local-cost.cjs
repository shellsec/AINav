const { test } = require("node:test");
const assert = require("node:assert/strict");
const { calculateCost } = require("../local-cost.js");

const sample = { price: 2000, watts: 500, tariff: 0.6, minutes: 12, yieldPercent: 80, goal: 100 };

test("每次生成一件，失败重试也计时计费，硬件投入只摊一次", () => {
  const result = calculateCost(sample);
  assert.equal(result.attempts, 125);
  assert.equal(result.hours, 25);
  assert.equal(result.attemptCost, 0.06);
  assert.equal(result.electricity, 7.5);
  assert.equal(result.unitCost, 20.075);
});

test("按整次向上取整，复用设备只计电费，允许零电价", () => {
  const reused = calculateCost({ ...sample, price: 0, goal: 3 });
  assert.equal(reused.attempts, 4);
  assert.equal(reused.hours, 0.8);
  assert.equal(reused.unitCost, 0.08);
  const free = calculateCost({ ...sample, tariff: 0, yieldPercent: 100 });
  assert.equal(free.attempts, 100);
  assert.equal(free.electricity, 0);
  assert.equal(free.unitCost, 20);
});

test("空价格不等于零，缺少单次耗时不推测时长或成本", () => {
  for (const missing of [null, undefined, "", NaN, Infinity, -1]) {
    const noPrice = calculateCost({ ...sample, price: missing });
    assert.equal(noPrice.unitCost, null);
    assert.equal(noPrice.hours, 25);
    assert.equal(noPrice.attemptCost, 0.06);
    const noTime = calculateCost({ ...sample, minutes: missing });
    assert.equal(noTime.hours, null);
    assert.equal(noTime.attemptCost, null);
    assert.equal(noTime.unitCost, null);
  }
});

test("非法字段只影响依赖它们的结果，极端值不会输出无穷大", () => {
  for (const fields of [{ goal: 0 }, { goal: 1.5 }, { yieldPercent: 0 }, { yieldPercent: 101 }]) {
    const result = calculateCost({ ...sample, ...fields });
    assert.equal(result.attempts, null);
    assert.equal(result.unitCost, null);
    assert.equal(result.attemptCost, 0.06);
  }
  for (const fields of [{ watts: 0 }, { tariff: -1 }, { minutes: 0 }, { minutes: Number.MAX_VALUE }]) {
    const result = calculateCost({ ...sample, ...fields });
    assert.equal(result.unitCost, null);
    assert.equal(result.attemptCost, null);
  }
});
