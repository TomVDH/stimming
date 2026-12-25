// Volcano's lava (volcano/lava.js): the crater fills, spills, and streams run down the ground that is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOX, CELL, CELLS, courses, FASTEST, LAVA_FX, lavaMap, makeLava, REACH } from '../volcano/lava.js';
import { height } from '../volcano/terrain.js';

const PATHS = courses();
const front = (L, id) => { let f = 0; for (let i = 0; i < CELLS; i++) if (L.now[(id * CELLS + i) * 4 + 2] > 0.08) f = i * CELL; return f; };
const run = (L, s, dt = 1 / 30) => { for (let t = 0; t < s; t += dt) L.step(dt); };

test('each stream runs downhill from the rim to the foot, inside the map', () => {
  for (const { P, from, into } of PATHS) {
    assert.ok(P.length <= CELLS);
    const y = P.map(p => height(...p));
    if (into) assert.ok(Math.hypot(P.at(-1)[0] - PATHS[into[0]].P[into[1]][0], P.at(-1)[1] - PATHS[into[0]].P[into[1]][1]) < 40, 'ends in another stream');
    else assert.ok(y.at(-1) < 200, `ends at ${y.at(-1)} m`);
    if (from === undefined) assert.ok(y[0] > 2000, 'starts on the rim');
    for (let i = 15; i < y.length; i += 15) assert.ok(y[i] < y[i - 15] + 25, 'never climbs');
    for (const [x, z] of P) assert.ok(x > BOX[0] && x < BOX[0] + BOX[2] && z > BOX[1] && z < BOX[1] + BOX[3]);
  }
});

test('one big blast or a few small ones only fill the crater; more of them spill it', () => {
  const taps = makeLava(PATHS);
  for (let i = 0; i < 5; i++) taps.feed(0.1);
  run(taps, 5);
  assert.ok(!taps.any && taps.fill > 0.4 && taps.fill < 1);
  const L = makeLava(PATHS);
  L.feed(1);
  run(L, 60);
  assert.ok(front(L, 0) < 700, 'one blast at most wets the rim');
  L.feed(1);
  run(L, 60);
  assert.ok(L.moving && front(L, 0) > 300);
});

test('the front never outruns the fastest real lava, and more blasts take it further', () => {
  const few = makeLava(PATHS), many = makeLava(PATHS);
  for (let i = 0; i < 2; i++) few.feed(1);
  for (let i = 0; i < 6; i++) { many.feed(1); run(many, 40); }
  assert.ok(front(many, 0) <= 240 * FASTEST * 1.15 + 2 * CELL);
  run(few, 600); run(many, 360);
  assert.ok(front(many, 0) > front(few, 0) + 800, `${front(many, 0)} and ${front(few, 0)}`);
});

test('the lava stops, cools and leaves rock; Reset clears it', () => {
  const L = makeLava(PATHS);
  for (let i = 0; i < 3; i++) L.feed(1);
  run(L, 1600, 1 / 20);
  assert.ok(!L.moving, 'the page can sleep again');
  assert.ok(L.at(0, 400).heat < 0.05 && L.at(0, 400).rock > 0.5);
  assert.ok(L.now.every(Number.isFinite) && L.now.every(x => x >= 0));
  L.clear();
  assert.ok(!L.any && L.pool === 0 && L.now.every(x => x === 0));
});

test('the map gives the distance to the stream', () => {
  const { data, w, h } = lavaMap(PATHS, 512, 384), [x, z] = PATHS[0].P[60];
  const k = (Math.floor((z - BOX[1]) / BOX[3] * h) * w + Math.floor((x - BOX[0]) / BOX[2] * w)) * 4;
  assert.ok(Math.abs(data[k] - 60 * CELL) < 40 && data[k + 1] < 20 && data[k + 2] === 0);
  assert.ok(data[1] > REACH, 'far ground has no stream');
});

test('a frame of no length changes nothing', () => {
  const L = makeLava(PATHS);
  L.feed(1); L.feed(1);
  run(L, 10); L.step(0); run(L, 1);
  assert.ok(L.now.every(Number.isFinite));
});

test('an emptied channel stays warm for minutes', () => {
  const L = makeLava(PATHS);
  L.feed(1); L.feed(1);
  run(L, 260);
  const c = L.at(0, 400);
  assert.ok(c.depth < 0.1 && c.heat > 0.25, JSON.stringify(c));
});

test('each knob has a row and a default, and the pace knob works', () => {
  assert.deepEqual(LAVA_FX.rows.map(r => r[0]).sort(), Object.keys(LAVA_FX.defaults).sort());
  for (const [k, , lo, hi, , def] of LAVA_FX.rows) assert.ok(def >= lo && def <= hi, k);
  const slow = makeLava(PATHS, { ...LAVA_FX.defaults, pace: 5 }), fast = makeLava(PATHS);
  for (const L of [slow, fast]) { L.feed(1); L.feed(1); run(L, 90); }
  assert.ok(front(slow, 0) < front(fast, 0));
});
