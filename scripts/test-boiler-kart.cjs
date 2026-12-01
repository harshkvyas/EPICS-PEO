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
