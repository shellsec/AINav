'use strict';
// Runs the same module used by the native Page, with only local storage and confirmation mocked.
const assert = require('node:assert/strict');
let page, record;
global.Page = definition => { page={...definition,setData(next){Object.assign(this.data,next);}}; };
global.wx = {
  getStorageSync(){ return record&&JSON.parse(record); },
  setStorageSync(key,value){record=JSON.stringify(value);},
  showModal({success}) {success({confirm:true});}
};
require('./miniprogram/pages/shop/index.js');
const tap=(action,i)=>page.tap({currentTarget:{dataset:{action,i}}});
page.onLoad();
tap('next');
assert.equal(page.data.screen,'shop');
tap('add',0);tap('add',0);tap('add',1);
assert.equal(page.data.total,'35.70');
tap('next');tap('remove',0);
assert.equal(page.data.total,'22.80');
tap('clear');
assert.equal(page.data.total,'0.00');
tap('add',0);tap('add',1);tap('add',2);
assert.equal(page.data.total,'39.60');
tap('next');tap('next');
assert.equal(page.data.no,'A001');
assert.equal(page.data.pending,true);
page.onLoad();
assert.equal(page.data.screen,'ticket');
tap('next');
assert.equal(page.data.used,true);
tap('next');tap('add',2);tap('next');tap('next');
assert.equal(page.data.no,'A002');
assert.equal(page.data.total,'16.80');
console.log('PASS · native Page logic, prices in cents, cart, local restore, pickup, redemption and duplicate guard.');
