import test from 'node:test';
import assert from 'node:assert/strict';
import { DEV_ROWS, DEV_WIRES } from '../shared/devrows.js';

// Every call accounts for every root: fixed or driven, never both.
test('each call fixes or drives every root of its module', () => {
  for (const [mod, calls] of Object.entries(DEV_WIRES)) {
    const roots = DEV_ROWS[mod].rows.map(r => r[0]);
    for (const [name, c] of Object.entries(calls)) {
      const sem = Object.fromEntries(c.rows.map(r => [r[0], r[5]]));
      const out = c.drive(sem, 0, {});
      for (const k of Object.keys(out)) assert.ok(roots.includes(k), `${mod}.${name} drives an unknown root ${k}`);
      for (const k of Object.keys(c.fixed)) assert.ok(roots.includes(k), `${mod}.${name} fixes an unknown root ${k}`);
      for (const k of roots) assert.ok((k in out) !== (k in c.fixed), `${mod}.${name}: root ${k} must be fixed or driven, once`);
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
