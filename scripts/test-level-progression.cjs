const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');

const source = readFileSync(resolve(__dirname, '../docs/arcade-games.js'), 'utf8');
const {questGames, questLevelNames} = runInNewContext(source + ';({questGames, questLevelNames})');
const create = (id, level) => questGames.find(game => game.id === id).create(level);
const noKeys = new Set();
const right = new Set(['right']);
const frame = 1 / 60;

function tick(model, frames, controls = () => noKeys) {
  for (let i = 0; i < frames && !model.ended; i++) model.step(frame, controls(model));
}

test('every level has a distinct name in its game', () => {
  for (const game of questGames) {
    assert.equal(questLevelNames[game.id].length, game.levelCount ?? 3);
    assert.equal(new Set(questLevelNames[game.id]).size, game.levelCount ?? 3);
  }
});

test('a beam that bends without a pier can hold the cart with a middle pier', () => {
  const bridge=create('bridge',0);
  bridge.input('test');
  tick(bridge,190);
  assert.equal(bridge.won,false);
  assert.match(bridge.notice,/beam bent/);
  bridge.input('act');
  bridge.input('test');
  tick(bridge,180);
  assert.ok(bridge.won,bridge.notice);
  assert.equal(bridge.stars,3);
});

test('the truss bridge needs the shown slant in each section', () => {
  const bridge = create('bridge', 1);
  for (const key of ['act', 'right', 'act', 'test']) bridge.input(key);
  tick(bridge, 180);
  assert.equal(bridge.won, false);
  assert.match(bridge.notice, /╲.*middle/);
  for (const key of ['act', 'down', 'act', 'right', 'up', 'act', 'test']) bridge.input(key);
  tick(bridge, 180);
  assert.equal(bridge.won, true, bridge.notice);
  assert.equal(bridge.stars, 3);
});

test('a suspension bridge needs both anchors and evenly spaced hangers', () => {
  const bridge=create('bridge',2);
  bridge.reducedMotion=true;
  const place=x=>{assert.ok(bridge.selectBay(x));bridge.input('act');};
  place(-4.05);
  bridge.input('test');
  assert.match(bridge.notice,/right anchor/);
  place(4.05);
  for(const x of [-2.4,-1.2,0])place(x);
  place(2.4);
  assert.match(bridge.notice,/three short cables are in use/);
  bridge.input('test');
  assert.match(bridge.notice,/Spread your short cables/);
  place(-2.4);
  place(1.2);
  bridge.input('test');
  tick(bridge,180);
  assert.ok(bridge.won,bridge.notice);
  assert.match(bridge.takeaway,/anchors.*short cables/);
});

test('Paper Plane Toss headwinds shorten the same throw as the levels progress', () => {
  const distances = [0, 1, 2].map(level => {
    const model = create('flight', level);
    for (let i = 0; i < 8; i++) model.input('up');
    model.input('right');
    model.input('test');
    tick(model, 180);
    assert.ok(model.won);
    return parseFloat(model.read()[3]);
  });
  assert.ok(distances[0] > distances[1]);
  assert.ok(distances[1] > distances[2]);
});

test('Catch the Sun rewards tracking through the valley’s two shade breaks', () => {
  const tracking = create('solar', 2);
  let shadeBreaks = 0;
  let shaded = false;
  tick(tracking, 1020, model => {
    if (model.shade && !shaded) shadeBreaks++;
    shaded = model.shade;
    return model.orbit - model.angle > .18 ? right : noKeys;
  });
  assert.equal(shadeBreaks, 2);
  assert.equal(tracking.won, true);
  const fixed = create('solar', 2);
  tick(fixed, 1020);
  assert.ok(fixed.ended && !fixed.won);
});

test('only the last sorting line jams when a parcel waits', () => {
  for (const level of [1, 2]) {
    const belt = create('factory', level);
    const move = level === 1 ? 'left' : 'right';
    belt.input(move);
    belt.input('test');
    tick(belt, 360);
    assert.equal(belt.ended, level === 2);
    if (belt.ended) assert.match(belt.notice, /jammed/);
  }
});
