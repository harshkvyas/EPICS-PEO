const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');

const source = readFileSync(resolve(__dirname, '../docs/arcade-games.js'), 'utf8');
const game = runInNewContext(source + ';questGames.find(game => game.id === "circuit")');

test('the three wire loops take one, two, and four turns to close', () => {
  const solutions = [
    ['act'],
    ['act', 'right', 'act'],
    ['act', 'right', 'act', 'act', 'right', 'act']
  ];
  for (const [level, solution] of solutions.entries()) {
    const board = game.create(level);
    for (const key of solution) board.input(key);
    assert.equal(board.moves, [1, 2, 4][level]);
    assert.ok(board.won);
    assert.equal(board.bulbLit, false);
    board.settle(board.settleFor);
    assert.equal(board.bulbLit, true);
    assert.equal(board.progressLabel(), 'Lamp on!');
  }
});

test('extra turns do not end the round, and reduced motion lights the bulb immediately', () => {
  const board = game.create(1);
  board.reducedMotion = true;
  for (let press = 0; press < 11; press++) board.input('act');
  assert.equal(board.ended, false);
  assert.equal(board.bulbLit, false);
  assert.equal(board.selectTile(.96, -1.03), true);
  board.input('act');
  assert.ok(board.won);
  assert.equal(board.bulbLit, true);
});
