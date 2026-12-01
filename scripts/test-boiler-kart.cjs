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

test('turn cues distinguish a sweep, tight right, and sharp left before entry', () => {
  const kart=boilerKart.create(2);
  Object.assign(kart,{speed:10,passed:0,dist:.10});
  assert.equal(kart.roadCue(),'');
  Object.assign(kart,{speed:11,passed:1,dist:.10});
  assert.equal(kart.roadCue(),'Tight right · Brake to 9.8 m/s');
  Object.assign(kart,{speed:7,dist:2.70});
  assert.equal(kart.roadCue(),'Sharp left ahead · Brake to 5.8 m/s');
  Object.assign(kart,{speed:5,passed:2,dist:.10});
  assert.equal(kart.roadCue(),'Sharp left · Good speed');
  kart.dist=1.15;
  assert.equal(kart.roadCue(),'Sweeping barrier ahead');
});

test('the same wet corner passes at low speed and skids wide at full speed', () => {
  function crossAt(speed, keys) {
    const kart = boilerKart.create(2);
    Object.assign(kart, {passed:2, dist:2.25, lane:-1, x:-1.8, speed});
    for(let i=0;i<130&&!kart.skid&&!kart.score;i++)kart.step(1/60,new Set(keys));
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

test('the three turbo kits each add acceleration and straight-line speed', () => {
  const engines=['stock','turbo','twin','race-turbo'];
  const fitted=engines.map(id=>{const kart=boilerKart.create(0);kart.fitParts(id,'low');return kart;});
  for(const kart of fitted)for(let i=0;i<30;i++)kart.step(1/60,new Set());
  for(let i=1;i<fitted.length;i++)assert.ok(fitted[i].speed>fitted[i-1].speed);
  assert.equal(fitted[0].boost,0);
  assert.ok(fitted[3].boost>fitted[1].boost);
  const sameBoost=fitted[1].boost;
  fitted[1].step(1/60,new Set(['act']));
  assert.ok(fitted[1].boost<sameBoost);
  for(const kart of fitted){kart.speed=30;kart.step(1/60,new Set());}
  assert.deepEqual(fitted.map(kart=>kart.speed),[12,13.1,14,15.1]);
});

test('every bigger wing raises the corner grip limit while reducing top speed', () => {
  const wings=['low','raised','wide','race-wing'];
  const fitted=wings.map(id=>{
    const kart=boilerKart.create(2);
    kart.fitParts('stock',id);kart.speed=30;kart.step(1/60,new Set());kart.passed=2;return kart;
  });
  for(let i=1;i<fitted.length;i++){
    assert.ok(fitted[i].speed<fitted[i-1].speed);
    assert.ok(parseFloat(fitted[i].read()[3])>parseFloat(fitted[i-1].read()[3]));
  }
  fitted[2].fitParts('race-turbo','low');
  assert.equal(fitted[2].wing,'wide');
  assert.equal(fitted[2].engine,'stock');
});

test('puddles visibly slow the kart at any speed without taking a life', () => {
  for(const speed of [5,7.39,7.41,10,12]){
    const wet=boilerKart.create(1),dry=boilerKart.create(1);
    Object.assign(wet,{passed:5,dist:1.799,lane:1,x:1.8,speed});
    Object.assign(dry,{passed:5,dist:1.799,lane:-1,x:-1.8,speed});
    for(const kart of [wet,dry])kart.step(1/60,new Set());
    assert.ok(wet.speed<dry.speed);
    assert.equal(wet.lives,3);
    assert.ok(!wet.skid);
    assert.match(wet.roadCue(),/Splash/);
    assert.equal(dry.splash,0);
    wet.input('left');
    assert.equal(wet.lane,0);
  }
});

test('Rain Run previews wet speed and forgives a brief overspeed at the gate', () => {
  const kart=boilerKart.create(1);
  Object.assign(kart,{passed:1,dist:.1,speed:11});
  assert.equal(kart.roadCue(),'Wet right · Brake to 8.2 m/s');
  Object.assign(kart,{dist:3.997,x:-1.8,lane:-1});
  kart.step(1/60,new Set());
  assert.equal(kart.score,1);
  assert.equal(kart.lives,3);
  assert.ok(!kart.skid);
});

test('the brake sign matches the displayed speed and tells slow players to release', () => {
  const kart = boilerKart.create(1);
  Object.assign(kart,{passed:1,dist:2.2,lane:-1,x:-1.8,speed:8.24});
  assert.equal(kart.speedLabel(),'8.2 m/s');
  assert.equal(kart.roadCue(),'Wet right · Good speed');
  kart.speed=8.26;
  assert.equal(kart.speedLabel(),'8.3 m/s');
  assert.equal(kart.roadCue(),'Wet right · Brake to 8.2 m/s');
  for(let i=0;i<48;i++)kart.step(1/60,new Set(['act']));
  assert.equal(kart.speedLabel(),'4.0 m/s');
  assert.equal(kart.roadCue(),'Wet right · Release Brake');
  assert.equal(kart.lives,3);
});

test('a brief overspeed at a dry gate clears the gate but sustained overspeed skids', () => {
  const kart = boilerKart.create(0);
  Object.assign(kart,{passed:2,dist:3.997,lane:-1,x:-1.8,speed:11});
  kart.step(1/60,new Set());
  assert.equal(kart.score,1);
  assert.equal(kart.lives,3);
  Object.assign(kart,{passed:2,dist:2,speed:12});
  for(let i=0;i<36&&!kart.skid;i++)kart.step(1/60,new Set());
  assert.match(kart.notice,/Ran wide on the bend/);
  assert.equal(kart.lives,2);
});

test('the sweeping barrier still moves and takes a life on impact', () => {
  const campus = boilerKart.create(0);
  campus.passed = 1;
  assert.equal(campus.nextHazard(), null);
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

test('each course ends only after the checkered line, with a finish celebration', () => {
  for (let level = 0; level < 3; level++) {
    const kart = boilerKart.create(level);
    const step = () => kart.step(1 / 60, new Set());
    Object.assign(kart, {passed:kart.goal-1, score:kart.goal-1, dist:3.997, lane:-1, x:-1.8, speed:5});
    step();
    assert.equal(kart.score, kart.goal);
    assert.equal(kart.ended, false);
    assert.match(kart.roadCue(), /finish line/i);
    assert.equal(kart.finish, null);
    for (let i = 0; i < 100 && !kart.ended; i++) step();
    assert.equal(kart.won, true);
    assert.equal(kart.dist, 1.25);
    assert.equal(kart.finish.time, 0);
    kart.settle(.65);
    let pieces = 0;
    const painter = new Proxy({box(x,y,z,w,h,d) {
      if (w===.16 && h===.027 && d===.106) pieces++;
    }}, {get(target, property) { return target[property] ?? (() => {}); }});
    kart.draw(painter, kart.elapsed);
    assert.ok(pieces>20, 'confetti appears after the finish');
    kart.reducedMotion = true;
    pieces = 0;
    kart.draw(painter, kart.elapsed);
    assert.equal(pieces, 0);
  }
});

test('a missed gate resets before the same gate', () => {
  const kart = boilerKart.create(0);
  Object.assign(kart, {dist:3.997, lane:-1, x:-1.8, speed:7});
  const step = () => kart.step(1 / 60, new Set());
  step();
  assert.match(kart.notice, /Missed the open lane/);
  assert.equal(kart.passed, 0);
  for (let i = 0; i < 100 && kart.skid; i++) step();
  assert.equal(kart.lane, 0);
  assert.ok(kart.dist<4);
  for (let i = 0; i < 100 && !kart.score; i++) step();
  assert.equal(kart.score, 1);
  assert.equal(kart.lives, 2);
});
