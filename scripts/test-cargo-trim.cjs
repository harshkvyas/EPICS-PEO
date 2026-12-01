const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');

const source = readFileSync(resolve(__dirname, '../docs/arcade-games.js'), 'utf8');
const game = runInNewContext(source + ';questGames.find(game => game.id === "ferry")');

function place(model, bay) {
  while (model.cursor !== bay) model.input(model.cursor < bay ? 'right' : 'left');
  model.input('act');
}

function sail(model) {
  model.input('test');
  for (let frame = 0; model.run && frame < 540; frame++) model.step(1 / 60);
  assert.equal(model.run, null);
}

test('Unequal masses balance at unequal distances in either orientation', () => {
  for (const arrangement of [[0, 2], [3, 1]]) {
    const model = game.create(0);
    arrangement.forEach(bay => place(model, bay));
    sail(model);
    assert.ok(model.won);
    assert.match(model.takeaway, /lighter crate.*twice as far/);
    assert.equal(model.manifest()[arrangement[0]].cargo,'1 ton');
    assert.equal(model.manifest()[arrangement[1]].cargo,'2 tons');
  }
});

test('Sail shows the next crate and opens only when the full load is set down', () => {
  const model = game.create(1);
  [0, 1].forEach(bay => place(model, bay));
  assert.equal(model.launchState().ready, false);
  assert.equal(model.launchState().label,'Place the 1-ton crate');
  assert.deepEqual(Array.from(model.manifest(),item=>item.bay),['Back high','Back low','Front low','Front high']);
  place(model, 2);
  assert.equal(model.launchState().ready, true);
  place(model, 0);
  assert.equal(model.launchState().ready, false);
  place(model, 0);
  model.input('test');
  assert.equal(model.launchState().ready, false);
});

test('The crane carries cargo from the dock and seats a fast swap in the chosen bays', () => {
  const model = game.create(0);
  function bodies() {
    const result = [];
    const world = {
      box(x, y, z, w, h, d, color) {
        if (w === .99 && d === 1.12) result.push({x, y, z, color});
      },
      base() {}, drum() {}, beam() {}, ball() {}, ring() {},
    };
    model.draw(world, 0);
    return result;
  }
  function frames(n) {
    for (let i = 0; i < n; i++) model.step(1 / 60);
  }
  const waiting = bodies();
  place(model, 3);
  frames(24);
  const moving = bodies();
  assert.equal(moving.length, 2);
  assert.ok(moving[0].y > waiting[0].y + .8);
  assert.ok(moving[0].z > waiting[0].z && moving[0].z < 0);

  place(model, 0);
  place(model, 3);
  place(model, 0);
  frames(240);
  const docked = bodies();
  assert.ok(docked[0].x < -2 && docked[1].x > 2);
  assert.ok(docked.every(crate => crate.z === 0));
  assert.equal(docked[0].color, waiting[0].color);
  assert.equal(docked[1].color, waiting[1].color);

  place(model, 0);
  model.reducedMotion = true;
  place(model, 1);
  frames(1);
  const moved = bodies();
  assert.ok(moved[0].x > -1.6 && moved[0].x < -1 && moved[0].z === 0);
});

test('Heavy cargo on a high pad can pass the dock check but fail in a wave', () => {
  const model = game.create(1);
  [0, 3, 2].forEach(bay => place(model, bay));
  const loaded=model.manifest();
  model.input('test');
  let rocked=false,peak=0;
  for(let frame=0;model.run&&frame<360;frame++){
    model.step(1/60);
    if(model.run?.phase==='swell'){
      rocked=true;
      peak=Math.max(peak,Math.abs(model.angle));
    }
  }
  assert.ok(rocked&&peak>.18);
  assert.equal(model.won, false);
  assert.match(model.notice, /heavy crate to a low spot/);
  assert.deepEqual(model.manifest(),loaded);
  place(model,0);place(model,1);
  place(model,2);place(model,0);
  sail(model);
  assert.ok(model.won,model.notice);
  assert.match(model.takeaway,/heavy crates low/);
});

test('A passing departure can fail after the gold crate comes off', () => {
  const model = game.create(2);
  model.reducedMotion = true;
  [0, 2, 1, 3].forEach(bay => place(model, bay));
  model.input('test');
  for (let frame = 0; model.run?.phase==='check' && frame<360; frame++) model.step(1/60);
  assert.equal(model.delivered,1);
  assert.equal(model.score,1);
  assert.equal(model.run.heavy,1);
  assert.equal(model.angle,-Math.atan(3*.081));
  model.step(1/60);
  assert.equal(model.won, false);
  assert.equal(model.notice,'Gold crate off. The front dipped. Move a crate toward the back.');
  assert.equal(model.manifest().filter(bay => bay.cargo !== 'Empty').length, 4);

  // Move the gold crate inboard and shift the heavier loads to opposite ends.
  [[0, 1], [2, 3]].forEach(([from, to]) => {
    place(model, from);
    place(model, to);
  });
  sail(model);
  assert.ok(model.won, model.notice);
  assert.equal(model.score, 3);
  assert.equal(model.delivered, 2);
  assert.equal(model.manifest().filter(bay => bay.cargo === 'Empty').length, 2);
});

test('The final check can fail after both unloads and restores both crates', () => {
  const model=game.create(2);
  [1,0,2,3].forEach(bay=>place(model,bay));
  const manifest=model.manifest();
  model.input('test');
  let checked=0,sank=false;
  for(let frame=0;model.run&&frame<540;frame++){
    model.step(1/60);
    checked=Math.max(checked,model.score);
    sank||=model.run?.phase==='sinking';
  }
  assert.equal(checked,2);
  assert.ok(sank);
  assert.equal(model.won,false);
  assert.equal(model.delivered,0);
  assert.equal(model.run,null);
  assert.match(model.notice,/Green crate off. The back dipped/);
  assert.deepEqual(model.manifest(),manifest);
});

test('Only a submerged deck splits the hull, and the player keeps the cargo for another test', () => {
  for (const [bays, phase, end] of [
    [[0, 1], 'sinking', 'back'],
    [[3, 2], 'sinking', 'front'],
    [[1, 2], 'listing', 'front'],
    [[3, 0], 'listing', 'back'],
    [[0, 3], 'listing', 'front'],
  ]) {
    const model = game.create(0);
    bays.forEach(bay => place(model, bay));
    const loaded = model.manifest();
    model.input('test');
    for (let frame = 0; frame < 65; frame++) model.step(1 / 60);
    assert.equal(model.run.phase, phase);
    assert.equal(model.run.heavy,end==='front'?1:-1);
    assert.match(model.notice, new RegExp(end));
    const cursor = model.cursor;
    model.input('left');
    assert.equal(model.cursor, cursor);
    for (let frame = 0; frame < 170; frame++) model.step(1 / 60);
    assert.equal(model.run, null);
    assert.equal(model.ended, false);
    assert.equal(model.score, 0);
    const other=end==='front'?'back':'front';
    assert.equal(model.notice,'The '+end+' dipped. Move a crate toward the '+other+'.');
    assert.deepEqual(model.manifest(), loaded);
  }
});
