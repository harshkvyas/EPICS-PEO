const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');

const source = readFileSync(resolve(__dirname, '../docs/arcade-games.js'), 'utf8');
const game = runInNewContext(source + ";questGames.find(game => game.id === 'balance')");

function run(model) {
  model.input('act');
  for (let i = 0; i < 180 && model.run; i++) model.step(1 / 60);
  assert.equal(model.run, null);
}

test('the fan speeds up when the motor gear grows', () => {
  const model = game.create(0);
  run(model);
  assert.equal(model.ended, false);
  assert.equal(model.read()[1], 'Too slow');
  model.input('left');
  run(model);
  assert.equal(model.won, true);
});

test('the crate lift needs pulling power and can retry after a stall', () => {
  const model = game.create(1);
  run(model);
  assert.equal(model.ended, false);
  assert.equal(model.read()[3], 'Too weak');
  model.input('left');
  model.input('left');
  run(model);
  assert.equal(model.won, true);
});

test('the hill cart needs both speed and pull', () => {
  const model = game.create(2);
  run(model);
  assert.equal(model.read()[1], 'Too slow');
  assert.equal(model.read()[3], 'Strong enough');
  model.input('left');
  model.input('left');
  run(model);
  assert.equal(model.read()[1], 'Fast enough');
  assert.equal(model.read()[3], 'Too weak');
  model.input('left');
  model.input('left');
  run(model);
  assert.equal(model.won, true);
});

test('the gear controls work in reduced motion', () => {
  const model = game.create(0);
  model.reducedMotion = true;
  assert.equal(model.pickGear(-1.5, .75), 'left');
  assert.equal(model.pickGear(.2, .75), 'right');
  assert.equal(model.pickGear(3, -1), null);
  model.input('left');
  model.input('act');
  assert.ok(model.ended && model.won);
});
