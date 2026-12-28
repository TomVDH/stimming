// Robot car park: the faults that the review of 2026-12-24 found stay fixed. GARAGE picks the garage; with none, the test starts one process for each.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const { GARAGE, CALM } = process.env, DT = 0.05, still = () => {};
if (!GARAGE) {
  // One page holds one garage, and so does one process.
  for (const [g, calm] of [['tower'], ['tower', 1], ['shaft'], ['silo'], ['screw'], ['barge'], ['paternoster'], ['carousel'], ['library'], ['library', 1], ['field'], ['field', 1], ['stacker'], ['pencil'], ['sky']]) test(`${g}${calm ? ' with reduced motion' : ''}`, () => {
    const { NODE_TEST_CONTEXT, ...env } = process.env;
    const { status, stdout } = spawnSync(process.execPath, ['--test', fileURLToPath(import.meta.url)], { env: { ...env, GARAGE: g, CALM: calm ? '1' : '' }, encoding: 'utf8' });
    assert.equal(status, 0, stdout);
  });
} else {
  // The shell needs a browser, so a small stand-in takes its place.
  registerHooks({
    resolve: (name, at, next) => name.endsWith('shared/stim.js') ? { url: `data:text/javascript,export const reduced = () => ${!!CALM};`, shortCircuit: true } : next(name, at),
  });
  await import(`../carpark/src/${GARAGE}/site.ts`);
  const { alone, carOn, tonnes } = await import('../carpark/src/lot.ts'), { street } = await import('../carpark/src/street.ts');
  const run = await import(`../carpark/src/${GARAGE}/run.ts`), tower = GARAGE === 'tower' && await import('../carpark/src/tower/park.ts');
  const fill = tower ? (seed, share) => { tower.fill(seed, share); run.halt(); } : run.fill;
  const until = (most, each) => { let t = 0; for (; t < most; t += DT) { const moves = run.stepRun(DT, still); each?.(t); if (!moves) break; } return t; };
  const start = (seed, share) => { fill(seed, share); until(300); };

  if (!CALM) test('a pallet that two taps push out of the line loses its mark', () => {
    start(3, 1);
    // Four pallets of one machine: the first one starts its work, and the others wait.
    const [a, b, c, d] = GARAGE === 'silo' ? [10, 40, 70, 90] : GARAGE === 'sky' ? [2, 6, 8, 12] : [2, 7, 9, 12];
    run.fetch(a);
    for (let i = 0; i < 4; i++) run.stepRun(DT, still);
    if (GARAGE === 'silo') { run.fetch(130); for (let i = 0; i < 2000 && run.silo.queue.length; i++) run.stepRun(DT, still); }
    // The top level of the library has two robots.
    if (GARAGE === 'library') run.fetch(20);
    alone.add(b);
    for (const p of [b, c, d]) run.fetch(p);
    assert.ok(!alone.has(b));
    until(2000);
    // With no pallets a new car can take another place.
    if (!['field', 'stacker'].includes(GARAGE)) assert.ok(carOn[c] >= 0 && carOn[d] >= 0);
  });

  if (GARAGE === 'tower') {
    const { B, ENTRY, PALLETS, R } = await import('../carpark/src/tower/dims.ts');
    test('no pallet is drawn on another one', () => {
      const at = new Float32Array(3 * PALLETS);
      for (const seed of [6, 7, 8]) { start(seed, 0.9);
      for (let r = 0; r < R; r++) for (const i of [5 * B + 7, 7 * B + 9, 6 * B + 2]) run.fetch(tower.rows[r].slot[i]);
      until(900, t => {
        if (Math.round(t / DT) % 2) return;
        run.layout(at);
        const seen = new Set();
        for (let p = 0; p < PALLETS; p++) { const key = CALM ? [at[3 * p], at[3 * p + 1], at[3 * p + 2]].join() : p; assert.ok(!seen.has(key), `${key} at ${t}`); seen.add(key); }
      }); }
    });
    if (!CALM) test('the empty pallet that you tap takes the car, near or far', () => {
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        start(seed, 0.5);
        const bare = [...carOn.keys()].filter(p => carOn[p] < 0), two = [bare[seed * 5], bare[seed * 9]];
        for (const p of two) run.fetch(p);
        // A second tap on the same pallet asks for no second car.
        run.fetch(two[0]);
        const was = carOn.filter(c => c >= 0).length, t = until(900);
        assert.ok(t < 890 && two.every(p => carOn[p] >= 0), `seed ${seed}: ${two} after ${t} s`);
        assert.equal(carOn.filter(c => c >= 0).length, was + 2);
        // The way in is ready for the next car.
        for (let r = 0; r < R; r++) assert.ok(carOn[tower.rows[r].slot[ENTRY]] < 0);
      }
    });
    if (!CALM) test('a rush hour always ends, when the horn sounds all the time', async () => {
      const { rushOn, startRush, stepRush } = await import('../carpark/src/tower/rush.ts');
      const fair = Math.random;
      let s = 2;
      Math.random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
      try {
        // The tower starts empty, so every car in it came during the rush.
        start(2, 0);
        startRush();
        let t = 0;
        for (; t < 9000; t += DT) { if (t < 7200 && Math.round(t / DT) % 200 === 0) startRush(); stepRush(); run.stepRun(DT, still); if (t > 7200 && !rushOn()) break; }
        assert.ok(t < 8900, `the rush still runs after ${t} s`);
      } finally { Math.random = fair; }
    });
  }

  if (GARAGE === 'barge') {
    const { TANKS } = await import('../carpark/src/barge/balance.ts'), { bayX, EACH, HALF, LEVELS, ROWS } = await import('../carpark/src/barge/dims.ts');
    test('the tanks can level the worst load', () => {
      // Vans fill one half from its end to the middle, and one more stands on the ramp.
      let left = EACH, worst = 2.3 * HALF;
      for (let b = 7; left; b--) { const n = Math.min(left, LEVELS * ROWS); worst += n * 2.3 * bayX(b); left -= n; }
      assert.ok(TANKS > worst, `${TANKS} and ${worst}`);
    });
    test('a car that only comes in or only leaves is alone on the ramps', () => {
      const on = d => ['leave', 'face', 'enter', 'round', 'back'].includes(street.doors[d].phase);
      for (const seed of [1, 2, 3]) {
        for (const c of tonnes.keys()) tonnes[c] = [1.1, 1.5, 2.3][(c * 7 + seed) % 3];
        fill(seed, 0.5); run.settle();
        for (let t = 0; t < 1500; t += DT) {
          run.stepAuto(DT, true); run.stepRun(DT, still);
          if (street.doors.some(d => d.job !== 'swap' && d.phase !== 'idle')) assert.ok(!(on(0) && on(1)), `seed ${seed} at ${t}`);
        }
        run.stepAuto(DT, false);
        assert.ok(until(600) < 590);
      }
    });
  }

  if (GARAGE === 'screw') test('a car does not wait for the other door', () => {
    start(5, 1);
    carOn[7 + 64] = -1;
    const twins = [7, 7 + 64];
    street.away.push(...[...Array(130).keys()].filter(c => !carOn.includes(c) && !street.away.includes(c) && !street.doors.some(d => d.wait.some(w => w.c === c))));
    for (const p of twins) run.fetch(p);
    let first = -1;
    until(400, t => { if (first < 0 && street.doors[1].phase === 'enter') first = +(street.doors[0].phase === 'leave' || street.doors[0].phase === 'face'); });
    assert.equal(first, 1);
  });

  if (GARAGE === 'shaft' || GARAGE === 'silo') test('a step of no time starts no lean', () => {
    for (const p of carOn.keys()) {
      fill(4, 1);
      run.fetch(p);
      for (let i = 0; i < 3; i++) run.stepRun(0, still);
      assert.equal(street.leans.length, 0, `pallet ${p}`);
    }
  });

  if (GARAGE === 'field' && !CALM) test('a robot stays in place when the car on its own cell is asked', async () => {
    const { HANDS, OUTS, PLACES } = await import('../carpark/src/field/dims.ts');
    let asked = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      start(seed, 0.9);
      // A car deep in a row, so a robot moves the ones in front.
      run.fetch([...Array(PLACES).keys()].find(p => p % 6 === 2 && carOn[p] >= 0 && carOn[p - 1] >= 0 && carOn[p + 3] >= 0));
      let was = null;
      until(900, t => {
        const { robots } = run.works, now = robots.map(({ x, z }) => ({ x, z }));
        for (const [i, { x, z }] of now.entries()) if (was) assert.ok(Math.hypot(x - was[i].x, z - was[i].z) < 0.6, `robot ${i} jumps at ${t}`);
        was = now;
        // The robot lets this car down now, so it is the next one to take it.
        for (const [i, r] of robots.entries()) if (r.stage === 'drop' && r.to < OUTS && run.works.wants.length < 3 && asked < 40 && !run.works.wants.some(w => w.c === r.c)) { run.fetch(HANDS + i); asked++; }
      });
    }
    assert.ok(asked > 3);
  });

  if (CALM && (GARAGE === 'field' || GARAGE === 'library')) test('no robot is drawn on another one', () => {
    let s = 9;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    for (const seed of [1, 2, 3]) {
      start(seed, 1);
      for (let t = 0; t < 600; t += DT) {
        if (rnd() < DT / 3) run.fetch(Math.floor(rnd() * 84));
        run.stepRun(DT, still);
        const { robots } = run.works;
        for (const [i, a] of robots.entries()) for (const b of robots.slice(0, i)) assert.ok(a.l !== b.l || Math.hypot(a.x - b.x, a.z - b.z) > 2, `two robots in one place at ${t}`);
      }
    }
  });
}
