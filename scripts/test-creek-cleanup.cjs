const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {runInNewContext}=require('node:vm');

const source=readFileSync(resolve(__dirname,'../docs/arcade-games.js'),'utf8');
const creek=runInNewContext(source+';creek');
const input=(model,...keys)=>keys.forEach(key=>model.input(key));
function finishWave(model){
  for(let i=0;i<420&&model.testing;i++)model.step(1/60);
  assert.equal(model.testing,false);
}

test('the first gate accepts a touch and a retry after litter misses',()=>{
  const model=creek(0);
  model.input('test');
  finishWave(model);
  assert.match(model.notice,/missed the basket/);
  assert.equal(model.score,0);
  assert.ok(model.selectGate(0,-.48));
  input(model,'act','test');
  finishWave(model);
  assert.ok(model.won);
  assert.equal(model.score,3);
});

test('the sorting screen diverts bottles and lets cans pass straight',()=>{
  const model=creek(1);
  input(model,'right','act','right','act','act','right','act','test');
  finishWave(model);
  assert.equal(model.score,3);
  assert.match(model.notice,/Bottle in the wrong basket/);
  input(model,'right','act','test');
  finishWave(model);
  assert.ok(model.won);
  assert.equal(model.score,6);
  assert.match(model.read()[3],/Left 3\/3.*Right 3\/3/);
});

test('a failed second storm wave keeps the first wave and can be rerouted in play',()=>{
  const model=creek(2);
  input(model,'right','right','act','act','right','act','act','test');
  finishWave(model);
  assert.equal(model.score,3);
  assert.equal(model.phaseLabel,'Ready for wave 2');
  assert.match(model.read()[3],/Left 2\/2.*Middle 0\/2.*Right 1\/3/);
  model.input('test');
  finishWave(model);
  assert.equal(model.score,5);
  assert.match(model.notice,/Left basket is full/);
  assert.equal(model.ended,false);
  input(model,'test','left','left','act');
  assert.equal(model.score,3);
  finishWave(model);
  assert.ok(model.won);
  assert.equal(model.score,7);
  assert.match(model.read()[3],/Left 2\/2.*Middle 2\/2.*Right 3\/3/);
});
