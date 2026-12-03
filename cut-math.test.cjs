'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {calculate, format} = require('./cut-math.js');

const inputs = (repeat, height, top, bottom) => ({repeat, height, top, bottom});
for (const [name, data, expected] of [
  ['house example', inputs(32,135,5,5), [145,160,15,305]],
  ['exact multiple', inputs(40,180,10,10), [200,200,0,400]],
  ['fractional exact multiple', inputs(5.9,90.1,5.1,5.1), [100.3,100.3,0,200.6]],
  ['plain fabric', inputs(0,200,10,10), [220,220,0,440]],
  ['more than one panel length per repeat', inputs(60,25,5,5), [35,60,25,95]],
  ['unequal top and bottom allowances', inputs(12.5,80.75,2.25,3.5), [86.5,87.5,1,174]],
  ['smallest accepted panel', inputs(0,.01,0,0), [.01,.01,0,.02]],
  ['largest accepted fields', inputs(1000,1000,1000,1000), [3000,3000,0,6000]]
]) {
  test(name, () => {
    const p = calculate(data);
    assert.deepEqual([p.length,p.startB,p.gap,p.total].map(n=>n/100),expected);
    assert.equal(p.phase,0);
  });
}
test('end-to-end keeps both lengths and exposes phase difference', () => {
  const p = calculate(inputs(32,135,5,5),'plain');
  assert.deepEqual([p.length,p.startB,p.gap,p.total,p.phase],[14500,14500,0,29000,1700]);
});
test('invalid measurements identify the field without substituting zero', () => {
  for (const [key,value] of [['repeat',''],['height',0],['top',-1],['bottom',1001],['top','12.123'],['repeat',Infinity],['height','0x10']]) {
    assert.throws(()=>calculate({...inputs(32,135,5,5),[key]:value}),err=>err.field===key);
  }
});
test('matched answer is the earliest safe cut over an independent discrete search', () => {
  for (let repeat = 1; repeat <= 47; repeat++) {
    for (let length = 1; length <= 160; length++) {
      const p = calculate(inputs((repeat/100).toFixed(2),(length/100).toFixed(2),0,0));
      let expected = length;
      while (expected % repeat !== 0) expected++;
      assert.equal(p.startB,expected);
      assert.equal(p.total,expected+length);
    }
  }
});
test('format renders integer and decimal centimetres', () => {
  assert.deepEqual([30500,17325,1].map(format),['305','173.25','0.01']);
});
