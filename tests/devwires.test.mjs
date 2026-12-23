import test from 'node:test';
import assert from 'node:assert/strict';
import { DEV_ROWS, DEV_WIRES } from '../shared/devrows.js';

// Every call accounts for every root: fixed, driven or free, once.
test('each call fixes, drives or frees every root of its module', () => {
  for (const [mod, calls] of Object.entries(DEV_WIRES)) {
    const roots = DEV_ROWS[mod].rows.map(r => r[0]);
    for (const [name, c] of Object.entries(calls)) {
      const sem = Object.fromEntries(c.rows.map(r => [r[0], r[5]]));
      const out = c.drive(sem, 0, {});
      for (const k of Object.keys(out)) assert.ok(roots.includes(k), `${mod}.${name} drives an unknown root ${k}`);
      for (const k of Object.keys(c.fixed)) assert.ok(roots.includes(k), `${mod}.${name} fixes an unknown root ${k}`);
      const free = c.free ?? {};
      for (const k of Object.keys(free)) assert.ok(roots.includes(k), `${mod}.${name} frees an unknown root ${k}`);
      for (const k of roots) assert.equal(+(k in out) + +(k in c.fixed) + +(k in free), 1, `${mod}.${name}: root ${k} must be fixed, driven or free, once`);
      for (const [root, src] of c.wires) {
        assert.ok(root in out, `${mod}.${name}: the wire on ${root} names a root drive() skips`);
        assert.ok(src in sem, `${mod}.${name}: the wire on ${root} names an unknown row ${src}`);
      }
    }
  }
});

// Train Ride's formulas, from trainride/src/cabin/window.ts and runFlow().
test('Train Ride at 27 m/s gives its own root values', () => {
  const c = DEV_WIRES.glass.train, mem = {};
  const r = c.drive({ speed: 27, wet: 1, fog: 0.15, rainT: 30 }, 0, mem);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  assert.equal(r.tl0, 1 + 27 / 18);
  assert.equal(r.stick, 1 - sm(4, 18, 27));
  assert.ok(Math.abs(r.strip - (1 - 0.5 * sm(5, 40, 27))) < 1e-12);
  assert.ok(Math.abs(Math.hypot(r.mx, r.my) - 1) < 1e-12);
  assert.ok(Math.abs(r.mx / r.my - 27 / 6) < 1e-9);
  // One second at speed adds 0.25 + 27 / 14 to the flow.
  const r2 = c.drive({ speed: 27, wet: 1, fog: 0.15, rainT: 30 }, 1, mem);
  assert.ok(Math.abs(r2.flow - (0.25 + 27 / 14)) < 1e-9);
});

// Glow calls copy each toy's render() line.
test('Glow calls match their toys', () => {
  const g = DEV_WIRES.glow;
  assert.deepEqual(g.starchart.drive({ rung: 0 }), { levels: 5 });
  assert.deepEqual(g.starchart.drive({ rung: 2 }), { levels: 3 });
  assert.equal(g.starchart.fixed.threshold, 0.954);
  assert.deepEqual(g.eclipse.drive({ expo: 0.5, rung: 0 }), { threshold: 2.4, cap: 80, levels: 6 });
  assert.deepEqual(g.ladder.drive({ level: 2 }), { levels: 4 });
  assert.deepEqual(g.sorting.drive({ rung: 0, narrow: 1 }), { levels: 4 });
  assert.deepEqual(g.fireflies.fixed, { cap: 24, levels: 5, falloff: 0, knee: 0, threshold: 0.9 });
});

// Dépanneur runs these links itself: depanneur/src/snow/weather.ts.
test('Dépanneur: the storm covers the sky and thickens the air; Film sets the flakes\u2019 streak', () => {
  const sky = s => DEV_WIRES.sky.depanneur.drive(s, 0, {});
  const clear = sky({ storm: 0, fog: 0 }), snow = sky({ storm: 0.4, fog: 0.3 }), worst = sky({ storm: 1, fog: 0.3 });
  assert.ok(clear.skCover < 0.2 && clear.hazeD < 0.0005);
  assert.equal(snow.skCover, 1);
  assert.ok(snow.hazeD > clear.hazeD && worst.hazeD > snow.hazeD);
  // A full storm leaves about 150 m of sight, as 3 / density.
  assert.ok(3 / worst.hazeD > 120 && 3 / worst.hazeD < 180);
  const fall = s => DEV_WIRES.precip.depanneur.drive({ fps: 30, shutter: 0.55, still: 0.008, ...s }, 0, {}).expo;
  assert.equal(fall({ film: 0 }), 0.008);
  assert.equal(fall({ film: 1 }), 0.55 / 30);
});

test('Dépanneur: the storm drives every layer of the rushing fog', () => {
  const card = DEV_WIRES.rushfog.depanneur, rows = { puff: 0.008, curtain: 0.17, bank: 0.1, drift: 0.6 };
  const at = storm => card.drive({ storm, fog: 0.3, ...rows }, 0, {});
  for (const k of Object.keys(rows)) {
    assert.equal(at(0)[k], 0, `${k} in calm air`);
    assert.ok(Math.abs(at(1)[k] - rows[k]) < 1e-9, `${k} in a full storm`);
    assert.ok(at(0.5)[k] <= at(0.8)[k], `${k} grows with the storm`);
  }
});
