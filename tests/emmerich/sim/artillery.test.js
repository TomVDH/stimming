import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld, tickWorld, hashWorld } from '../../../emmerich/src/sim/world.js';
import { restoreWorld } from '../../../emmerich/src/sim/snapshot.js';
import { startStrike, shellAt, planBarrage, worldBattery, bombAt, jetAt, BARRAGES, BATTERY, KINDS, JET } from '../../../emmerich/src/sim/military.js';
import { TICK } from '../../../emmerich/src/sim/clock.js';

const run = (w, until) => { while (w.tick < until) tickWorld(w); };

// One plateau world serves the shell, barrage and bomb runs.
const w = buildWorld('havoc-1');
for (let i = 0; i < 10; i++) tickWorld(w);
const calm = hashWorld(w).hash;
const p = w.layout.points.plateau;

test('a shell flies its set time from the off-map battery on a high arc', () => {
  const s = startStrike(w, 'shell-105', p);
  const T = KINDS['shell-105'].flight;
  assert.equal((s.t1 - s.t0) * TICK, T);
  assert.ok(T <= 3, 'a toy answers a tap soon');
  const bat = worldBattery(w.seed);
  assert.ok(Math.sqrt(bat.x * bat.x + bat.z * bat.z) > 1536 / 2 + 1000, 'the battery stands off the map');
  const start = shellAt(s, 0), end = shellAt(s, T), mid = shellAt(s, T / 2);
  assert.ok(Math.abs(start.x - bat.x) < 1e-6 && Math.abs(start.z - bat.z) < 1e-6);
  assert.ok(Math.abs(end.x - p.x) < 1e-6 && Math.abs(end.z - p.z) < 1e-6 && Math.abs(end.y - s.gy) < 1e-6);
  assert.ok(mid.y > 300, `apex ${mid.y.toFixed(0)} m`);
  // Late in the flight the shell is still high in the sky, so it never pops in at the ground.
  assert.ok(shellAt(s, 0.75 * T).y > 200, `late at ${shellAt(s, 0.75 * T).y.toFixed(0)} m`);
  const t0 = w.tick;
  run(w, s.t1 + 2);
  const ev = w.events.filter((e) => e.tick >= t0);
  const fired = ev.find((e) => e.type === 'shell.fired' && e.id === s.id);
  const whistle = ev.find((e) => e.type === 'shell.whistle' && e.id === s.id);
  const blast = ev.find((e) => e.type === 'blast');
  assert.ok(fired && fired.tick === s.t0, 'the gun fires at once');
  assert.ok(whistle && whistle.tick === s.t1 - Math.round(BATTERY.whistle / TICK));
  assert.ok(blast && blast.kind === 'shell-105' && blast.tick === s.t1 - 1);
});

test('barrage plans: counts, ellipse along the firing line, impact window', () => {
  for (const [id, B] of Object.entries(BARRAGES)) {
    const counts = new Set();
    for (let k = 0; k < 20; k++) {
      const bearing = k * 0.9, plan = planBarrage(1000 + k, id, 50, -40, bearing);
      counts.add(plan.length);
      assert.ok(plan.length >= B.count[0] && plan.length <= B.count[1], `${id} count ${plan.length}`);
      const span = Math.max(...plan.map((q) => q.at)) * TICK;
      assert.ok(span <= B.duration + 1e-9, `${id} window ${span}`);
      assert.equal(Math.min(...plan.map((q) => q.at)), 0);
      for (const q of plan) {
        const dx = q.x - 50, dz = q.z + 40;
        // Along points from the battery to the target, so it is minus the bearing.
        const u = -(dx * Math.sin(bearing) + dz * Math.cos(bearing)), v = -dx * Math.cos(bearing) + dz * Math.sin(bearing);
        assert.ok((u / B.along) ** 2 + (v / B.across) ** 2 <= 1 + 1e-6, `${id} shell outside the ellipse`);
      }
    }
    if (B.count[0] !== B.count[1]) assert.ok(counts.size >= 2, `${id} counts ${[...counts]}`);
  }
  // A light barrage spreads its impacts over most of 10 s.
  const spans = Array.from({ length: 20 }, (_, k) => Math.max(...planBarrage(k, 'barrage-light', 0, 0, 0).map((q) => q.at)) * TICK);
  assert.ok(spans.reduce((a, b) => a + b) / spans.length > 6, 'light barrage window');
});

test('a light barrage lands 8 to 12 shells on the plateau; a smoke barrage leaves smoke', () => {
  const t0 = w.tick;
  const shells = startStrike(w, 'barrage-light', p);
  assert.ok(shells.length >= 8 && shells.length <= 12);
  const smoke = startStrike(w, 'barrage-smoke', { x: p.x + 200, z: p.z });
  run(w, Math.max(...shells.concat(smoke).map((s) => s.t1)) + 2);
  const ev = w.events.filter((e) => e.tick >= t0);
  assert.equal(ev.filter((e) => e.type === 'blast' && e.kind === 'shell-105').length, shells.length);
  assert.equal(ev.filter((e) => e.type === 'blast' && e.kind === 'smoke').length, smoke.length);
  assert.equal(ev.filter((e) => e.type === 'smoke.screen').length, smoke.length);
  const first = Math.min(...shells.map((s) => s.t1)), last = Math.max(...shells.map((s) => s.t1));
  assert.ok((first - t0) * TICK > KINDS['shell-105'].flight - 0.1, 'the first shell needs its flight');
  assert.ok((last - first) * TICK <= 10, 'the barrage lands inside 10 s');
});

test('the laser-guided bomb: the jet releases ahead of the target and the bomb glides in', () => {
  const t0 = w.tick;
  const bomb = startStrike(w, 'lgb', p);
  const jet = w.aircraft[bomb.jet];
  // The release point lies before the target on the jet's line.
  const lead = (p.x - bomb.from.x) * bomb.dir.x + (p.z - bomb.from.z) * bomb.dir.z;
  assert.ok(lead > 600 && lead < 1600, `lead ${lead.toFixed(0)} m`);
  const rel = jetAt(jet, bomb.t0);
  assert.ok(Math.hypot(rel.x - bomb.from.x, rel.z - bomb.from.z) < JET.speed * TICK * 1.5, 'the bomb leaves the jet');
  const end = bombAt(bomb, (bomb.t1 - bomb.t0) * TICK);
  assert.ok(Math.hypot(end.x - p.x, end.z - p.z) < 1e-6 && Math.abs(end.y - bomb.gy) < 1e-6);
  // The jet starts and ends off the map.
  for (const q of [jet.from, jet.to]) assert.ok(Math.max(Math.abs(q.x), Math.abs(q.z)) > 768 + 500);
  run(w, jet.t1 + 2);
  const ev = w.events.filter((e) => e.tick >= t0);
  assert.ok(ev.some((e) => e.type === 'lgb.release' && e.tick === bomb.t0));
  const blast = ev.find((e) => e.type === 'blast' && e.kind === 'lgb');
  assert.ok(blast && blast.a === KINDS.lgb.r && blast.tick === bomb.t1 - 1);
  assert.ok(jet.done && ev.some((e) => e.type === 'jet.exit'));
});

test('Reset clears shells, bombs and jets and restores the calm hash', () => {
  startStrike(w, 'barrage-heavy', p);
  startStrike(w, 'lgb', p);
  for (let i = 0; i < 60; i++) tickWorld(w);
  assert.ok(w.strikes.some((s) => !s.done) && w.aircraft.some((j) => !j.done));
  restoreWorld(w, w.calm);
  assert.equal(hashWorld(w).hash, calm);
  assert.equal(w.strikes.length, 0);
  assert.equal(w.aircraft.length, 0);
});

for (const id of ['barrage-heavy', 'precision', 'lgb']) {
  test(`${id} runs the same twice`, () => {
    const once = () => {
      const v = buildWorld('havoc-1');
      startStrike(v, id, v.layout.points.plateau);
      run(v, 500);
      return hashWorld(v).hash;
    };
    assert.equal(once(), once());
  });
}
