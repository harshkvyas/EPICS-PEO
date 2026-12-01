const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');

const source = readFileSync(resolve(__dirname, '../docs/arcade-games.js'), 'utf8');
const boilerKart = runInNewContext(source + ';questGames.find(game => game.id === "racecar")');

test('the kart rotates on a tight bend and taps select lanes along that road', () => {
  const kart = boilerKart.create(2);
  kart.passed = 2;
  kart.dist = 2.6;
  let pose;
  const painter = new Proxy({kart(...args) { pose = args; }}, {
    get(target, property) { return target[property] ?? (() => {}); }
  });
  kart.draw(painter);
  const [x, , z, , yaw] = pose;
  assert.ok(Math.abs(yaw) > .28);
  const [dx, dz] = [Math.cos(yaw), -Math.sin(yaw)];
  assert.equal(kart.selectLane(x + dx * 1.43, z + dz * 1.43), 1);
  assert.equal(kart.selectLane(x - dx * 1.43, z - dz * 1.43), -1);
});

test('the same wet corner passes at low speed and skids wide at full speed', () => {
  function crossAt(speed, keys) {
    const kart = boilerKart.create(2);
    Object.assign(kart, {passed:2, dist:3.997, lane:-1, x:-1.8, speed});
    kart.step(1 / 60, new Set(keys));
    return kart;
  }
  assert.equal(crossAt(5, ['act']).score, 1);
  const skid = crossAt(11, []);
  assert.equal(skid.bumps, 1);
  assert.match(skid.notice, /Slid on the wet bend/);
});

test('crashes spend one life, slide off the road, and reset until lives run out', () => {
  const kart = boilerKart.create(0);
  const step = () => kart.step(1 / 60, new Set());
  let pose;
  const painter = new Proxy({kart(...args) { pose = args; }}, {
    get(target, property) { return target[property] ?? (() => {}); }
  });
  for (const lives of [2, 1, 0]) {
    const gate = kart.read()[2].split(' ')[0];
    const lane = gate === 'Left' ? 1 : -1;
    Object.assign(kart, {dist:3.997, lane, x:lane*1.8, speed:8});
    step();
    assert.equal(kart.lives, lives);
    assert.ok(kart.skid);
    assert.equal(kart.ended, lives===0);
    if (!lives) break;
    const passed = kart.passed;
    for (let frame = 0; frame < 42; frame++) step();
    kart.draw(painter);
    assert.ok(Math.abs(pose[0]) > 2.5, 'kart slides far enough to leave the asphalt');
    for (let frame = 0; kart.skid && frame < 80; frame++) step();
    assert.equal(kart.skid, null);
    assert.equal(kart.lane, 0);
    assert.equal(kart.passed, passed);
    assert.equal(kart.speed, 6);
  }
});

test('Sprint accelerates faster and the high wing trades speed for corner grip', () => {
  const stock = boilerKart.create(2), sprint = boilerKart.create(2), wing = boilerKart.create(2);
  sprint.fitParts('sprint', 'low');
  wing.fitParts('stock', 'high');
  for (let i = 0; i < 60; i++) {
    for (const kart of [stock, sprint, wing]) kart.step(1 / 60, new Set());
  }
  assert.ok(sprint.speed > stock.speed);
  assert.ok(wing.speed < stock.speed);
  stock.passed = 2;
  wing.passed = 2;
  assert.ok(parseFloat(wing.read()[3]) > parseFloat(stock.read()[3]));
  wing.fitParts('sprint', 'low');
  assert.equal(wing.wing, 'high');
});

test('later courses add moving hazards and puddles reward braking', () => {
  const campus = boilerKart.create(0);
  campus.passed = 1;
  assert.equal(campus.nextHazard(), null);
  function overPuddle(speed) {
    const kart = boilerKart.create(1);
    Object.assign(kart, {passed:1, dist:1.799, speed});
    assert.equal(kart.nextHazard().type, 'puddle');
    kart.step(1 / 60, new Set());
    return kart.lives;
  }
  assert.equal(overPuddle(10), 2);
  assert.equal(overPuddle(6), 3);
  const foundry = boilerKart.create(2);
  foundry.passed = 2;
  assert.equal(foundry.nextHazard().type, 'sweeper');
  const firstLane = foundry.nextHazard().lane;
  foundry.elapsed += .5;
  assert.notEqual(foundry.nextHazard().lane, firstLane);
  const barrier = foundry.nextHazard();
  Object.assign(foundry, {dist:1.799, x:barrier.lane*1.8, lane:Math.round(barrier.lane)});
  foundry.step(1 / 60, new Set());
  assert.equal(foundry.lives, 2);
  assert.equal(foundry.passed, 2);
  assert.match(foundry.notice, /Hit the sweeping barrier/);
});
