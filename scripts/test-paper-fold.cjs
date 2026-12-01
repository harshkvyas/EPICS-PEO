const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');

const source = readFileSync(resolve(__dirname, '../docs/arcade-games.js'), 'utf8');
const paperPilot = runInNewContext(source + ';questGames.find(game => game.id === "flight")');

test('a crease can start on either wing or be drawn backwards', () => {
  const plane = paperPilot.create(0);
  const lines = () => JSON.parse(JSON.stringify(plane.foldLines()));
  assert.ok(plane.drawFold(.625, .125, .875, .75));
  const expected = lines();
  assert.deepEqual(expected[1], [.375, .125, .125, .75]);
  assert.ok(plane.drawFold(.125, .75, .375, .125));
  assert.deepEqual(lines(), expected);
  assert.equal(plane.drawFold(.75, .3, .75, .31), false);
  assert.deepEqual(lines(), expected);
});

test('wing creases change the distance at the same launch speed and angle', () => {
  function fly(crease) {
    const plane = paperPilot.create(2);
    assert.ok(plane.drawFold(...crease));
    for (let i = 0; i < 8; i++) plane.input('up');
    plane.input('right');
    plane.input('right');
    plane.input('test');
    assert.equal(plane.drawFold(.6, .1, .8, .9), false);
    for (let i = 0; i < 240 && !plane.ended; i++) plane.step(1 / 60);
    assert.ok(plane.won);
    return parseFloat(plane.read()[3]);
  }
  const narrow = fly([.53, .07, .58, .97]);
  const wide = fly([.77, .1, .95, .87]);
  assert.ok(narrow > wide + 1);
});
