// Run with node --test scripts/test-construction.cjs.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');

const source = readFileSync(resolve(__dirname, '../docs/arcade-games.js'), 'utf8');
const frame = runInNewContext(source + ';questGames.find(game => game.id === "construction")');

function testLoads(model) {
  model.input('test');
  for (let tick = 0; model.run && tick < 300; tick++) model.step(1 / 60);
  assert.equal(model.run, null);
}

const designs = [
  'act',
  'act right act up act',
  'act act act right act up act act act',
  'act act act up act left act act up act act right act',
];

for (const [level, design] of designs.entries()) {
  test(`Steel frame level ${level + 1} fails without braces and passes with a supported design`, () => {
    const model = frame.create(level);
    testLoads(model);
    assert.ok(model.slip);
    assert.equal(model.won, false);
    model.selectBay(level === 3 ? 1.5 : -1.5, 1.1);
    for (const key of design.split(' ')) model.input(key);
    testLoads(model);
    assert.equal(model.won, true, model.notice);
  });
}

test('The loading bay stays clear even when tapped on the swayed frame', () => {
  const model = frame.create(3);
  testLoads(model);
  assert.equal(model.selectBay(-1.5, 1.1), true);
  model.input('act');
  assert.equal(model.read()[1], '0 / 6');
  assert.match(model.notice, /deliveries/);
});
