const test = require("node:test");
const assert = require("node:assert/strict");
const {quote} = require("../video-happywan.js");

test("HappyWan Beijing charges both video streams per successful generation", () => {
  const totals = (...args) => quote(...args).map(t => t?.fen ?? null);
  assert.deepEqual(totals("720P",0,25,1), [1500,2250]);
  assert.deepEqual(totals("720P",16.5,25,3), [7470,9423]);
  assert.deepEqual(totals("1080P",0,45,1), [5400,8100]);
  assert.deepEqual(totals("480P",2,2,1), [120,144]);
  assert.deepEqual(totals("4K",45,45,1), [null,23760]);
  assert.deepEqual(totals("4K HDR",45,45,1), [null,26010]);
});

test("HappyWan quotes reject unsupported formats and invalid video durations or counts", () => {
  for (const params of [[1,25,1],[46,25,1],[NaN,25,1],[0,1,1],[0,2.3,1],[0,46,1],[0,25,1.2],[0,25,0],[0,25,1001]]) {
    assert.equal(quote("720P",...params),null);
  }
  assert.equal(quote("1080P HDR",0,5,1),null);
});
