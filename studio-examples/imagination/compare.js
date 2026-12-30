// Demonstration data for the fictional 柑屿果饮社. All amounts are CNY cents.
(() => {
  "use strict";
  const standard = "2026-12-30 常规";
  const catalog = [
    ["GY-01", "金橘浪花", 1600],
    ["GY-02", "山野青提", 1800],
    ["GY-03", "红柚日落", 1900],
    ["GY-04", "桂花雪梨", 1700],
    ["GY-05", "海盐鲜橙", 2000],
    ["GY-06", "芭乐轻风", 2200],
    ["GY-07", "白桃云朵", 2100],
    ["GY-08", "菠萝小岛", 1800]
  ].map(([sku, name, cents]) => ({sku, name, cents, period: standard}));

  // The mobile menu puts featured drinks first. Match by SKU, never by position.
  const products = new Map(catalog.map(item => [item.sku, item]));
  const displayOrder = ["GY-06","GY-01","GY-05","GY-04","GY-08","GY-02","GY-03","GY-07"];
  const after = displayOrder.map(sku => ({...products.get(sku)}));
  const before = after.map(item => {
    const change = item.sku === "GY-01" ? 200 : item.sku === "GY-02" ? -200 : 0;
    return {...item, cents: item.cents + change};
  });
  const blocked = after.map(item => {
    if (item.sku === "GY-01") return {...item, cents: 1400, period: "2026-12-31 限时促销"};
    if (item.sku === "GY-02") return {...products.get("GY-05")};
    return {...item};
  });

  function index(rows) {
    if (!Array.isArray(rows)) throw new TypeError("需提供价表数组。");
    const entries = new Map();
    let total = 0;
    for (const item of rows) {
      if (![item?.sku, item?.name, item?.period].every(v => typeof v === "string" && v.trim())) {
        throw new TypeError("编号、品名和生效时段均需填写。");
      }
      if (!Number.isSafeInteger(item.cents) || item.cents < 0) {
        throw new TypeError("请填写非负整数分，不能把空价当作零元。");
      }
      total += item.cents;
      if (!Number.isSafeInteger(total)) throw new RangeError("价表合计超出精确计算范围。");
      // A duplicate ID has no unambiguous price. Never retain just the last line.
      entries.set(item.sku, entries.has(item.sku) ? null : item);
    }
    return {entries, total};
  }

  function compare(master, board) {
    const {entries: left, total: expectedTotal} = index(master);
    const {entries: right, total: actualTotal} = index(board);
    if (!left.size) throw new Error("请先确认主价表。");
    const rows = [];
    let needsReview = false;
    for (const sku of new Set([...left.keys(), ...right.keys()])) {
      const a = left.get(sku), b = right.get(sku);
      const name = a?.name ?? b?.name ?? "待核品名";
      const expected = a?.cents ?? null, actual = b?.cents ?? null;
      const reasons = [];
      if (a === undefined) reasons.push("主价表缺行");
      if (a === null) reasons.push("主价表编号重复");
      if (b === undefined) reasons.push("渠道价表缺行");
      if (b === null) reasons.push("渠道价表编号重复");
      if (a && b && a.period !== b.period) reasons.push("生效时段不同，先核促销规则");
      if (a && b && a.name !== b.name) reasons.push("同编号品名不一致");
      if (reasons.length) needsReview = true;
      else if (expected !== actual) reasons.push(actual > expected ? "渠道价偏高" : "渠道价偏低");
      else continue;
      rows.push({sku, name, expected, actual, reason: reasons.join("，")});
    }
    const status = needsReview ? "blocked" : rows.length ? "mismatch" : "match";
    return {status, rows, expectedTotal, actualTotal};
  }

  const api = {catalog, boards: {before, after, blocked}, compare};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.PriceExperiment = api;
})();
