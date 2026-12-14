// Tests for the pure roller maths in shared/ocean-surface.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROLLERS, rollerAlong, rollerHeightAt, crestCap, legSway } from '../shared/ocean-surface.js';

const calm = { t: 3, red: 0, hero: 0, brk: 0 };
const gale = { t: 3, red: 0, hero: 4, brk: 1 };

test('a calm sea has no roller height and no breaking crests', () => {
  assert.equal(rollerHeightAt(120, -40, calm), 0);
  assert.equal(crestCap(120, -40, 200, calm), 0);
});

test('a rolling sea moves with time and the height stays inside the rollers\' sum', () => {
  const a = rollerHeightAt(50, 20, gale), b = rollerHeightAt(50, 20, { ...gale, t: 7 });
  assert.notEqual(a, b);
  const cap = ROLLERS.reduce((m, [, , , rel]) => m + gale.hero * rel, 0);
  assert.ok(Math.abs(a) <= cap && Math.abs(b) <= cap);
});

test('a roller has lulls: its height along the crest falls below 0.3 and rises above 0.9', () => {
  const v = [];
  for (let x = -3000; x <= 3000; x += 11) v.push(rollerAlong(0.045, x, 140, 0, 0, 0));
  assert.ok(Math.min(...v) < 0.3 && Math.max(...v) > 0.9);
});

test('a roller stands 0.12 to 1 along its crest in a calm, and 0.08 to 1 in code red', () => {
  for (const [red, lo] of [[0, 0.12], [1, 0.08]]) for (let x = -500; x <= 500; x += 37) {
    const v = rollerAlong(0.05, x, 140, red, x * 0.3, 4);
    assert.ok(v >= lo - 1e-9 && v <= 1 + 1e-9, `${red}: ${v}`);
  }
});

test('crest cover is 0 to 1 per roller and scales with the break', () => {
  const half = crestCap(30, 10, 200, { ...gale, brk: 0.5 }), full = crestCap(30, 10, 200, gale);
  assert.ok(Math.abs(half * 2 - full) < 1e-9);
});

test('legSway returns the water height and fills the leg; a rogue callback adds to it', () => {
  const out = { v: null, set(...v) { this.v = v; } };
  const h0 = legSway(10, -20, 5, 3, 0, out);
  assert.equal(out.v.length, 4);
  const h1 = legSway(10, -20, 5, 3, 0, out, (x, z, sv) => { sv.set(1, 2, 3, 4); return 2.5; });
  assert.ok(Math.abs(h1 - h0 - 2.5) < 1e-9);
});

// Parity: the maths Flare stack ran before it moved here (flarestack/src/sea/sea.ts at d1a63b8ad), copied as it was.
const fr = v => v - Math.floor(v);
const wtH = (x, y) => { let qx = fr(x * 0.1031), qy = fr(y * 0.1031), qz = fr(x * 0.1031); const d = qx * (qy + 33.33) + qy * (qz + 33.33) + qz * (qx + 33.33); qx += d; qy += d; qz += d; return fr((qx + qy) * qz); };
const vn = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); const a = wtH(ix, iy), b = wtH(ix + 1, iy), c = wtH(ix, iy + 1), d = wtH(ix + 1, iy + 1); return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy; };
const ss = (e0, e1, x) => { const k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
// The along-crest height since the lulls: noise, drifting at the group speed.
const oldAlong = (k, across, len, red, run, t) => mix(0.12 - 0.04 * red, 1, ss(0.25, 0.7, vn(k * across / (2 * Math.PI) * (0.33 + 0.47 * red) + len, (k * run - Math.sqrt(9.81 * k) * 0.5 * t) / (2 * Math.PI) * 0.25 + len)));
function oldCrestCap(x, z, r, t, red, brk) {
  let c = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z, ph = k * run - om * t;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * t + len);
    const along = oldAlong(k, dx * z - dz * x, len, red, run, t), m = mix(0.015, 0.035, red);
    let big = ss(mix(0.45, 0.3, red), mix(0.85, 0.7, red), grp * along) * ss(14 * len, 7 * len, r) * Math.sqrt(rel);
    big *= ss(mix(0.3, 0.25, red), mix(0.6, 0.5, red), vn(x * m + len, z * m + len));
    c += big * ss(mix(0.93, 0.6, red), 1, Math.cos(ph + 0.2 - 0.55 * red));
  }
  return c * brk;
}
function oldHeight(x, z, t, red, hero) {
  let h = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * t + len);
    h += hero * rel * grp * oldAlong(k, dx * z - dz * x, len, red, run, t) * Math.cos(k * run - om * t);
  }
  return h;
}
function oldLeg(x, z, t, red, hero, rogue) {
  let sx = 0, sz = 0, vx = 0, vz = 0, h = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z, ph = k * run - om * t;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * t + len);
    const a = hero * rel * grp * oldAlong(k, dx * z - dz * x, len, red, run, t), side = -1.6 * a * Math.sin(ph), sv = 1.6 * a * om * Math.cos(ph);
    sx += dx * side; sz += dz * side; vx += dx * sv; vz += dz * sv; h += a * Math.cos(ph);
  }
  return { h: h + rogue.h, out: [x - sx - rogue.sv[0], z - sz - rogue.sv[1], -vx - rogue.sv[2], -vz - rogue.sv[3]] };
}

test('parity: crest cover, roller height and leg sway match what Flare stack ran before the move', () => {
  let n = 0;
  for (const red of [0, 0.5, 1]) for (const hero of [0.5, 2, 4.5]) for (let i = 0; i < 40; i++, n++) {
    const x = -900 + 47.3 * i, z = 600 - 31.7 * i, r = 80 + 20 * i, t = 1 + 3.7 * i, brk = 0.2 + 0.02 * i;
    const f = { t, red, hero, brk };
    assert.equal(crestCap(x, z, r, f), oldCrestCap(x, z, r, t, red, brk));
    assert.equal(rollerHeightAt(x, z, f), oldHeight(x, z, t, red, hero));
    const o = { v: null, set(...v) { this.v = v; } };
    const h = legSway(x, z, t, hero, red, o, (px, pz, sv) => { sv.set(0.1, 0.2, 0.3, 0.4); return 1.5; });
    const old = oldLeg(x, z, t, red, hero, { h: 1.5, sv: [0.1, 0.2, 0.3, 0.4] });
    assert.equal(h, old.h);
    assert.deepEqual(o.v, old.out);
  }
  assert.equal(n, 360);
});

import { FOAM_DEFAULTS, FOAM_SIZES, FOAM_CELLS, foamCell, evenSteps, FLUID_L } from '../shared/foamfluid.js';
import { foamNeedsRebuild } from '../shared/waterscape.js';

test('the foam fluid keeps Flare stack\'s numbers as its defaults, and the lab choices include them', () => {
  assert.deepEqual({ ...FOAM_DEFAULTS }, { size: 512, cells: 768, jacobi: 16, eps: 2, life: 10 });
  assert.equal(FLUID_L, 512);
  assert.ok(FOAM_SIZES.includes(FOAM_DEFAULTS.size) && FOAM_CELLS.includes(FOAM_DEFAULTS.cells));
  assert.deepEqual([...FOAM_SIZES], [...FOAM_SIZES].sort((a, b) => a - b));
});

test('a cell is the domain over the grid; the solver steps stay even and at least two', () => {
  assert.equal(foamCell(512, 768).toFixed(4), '0.6667');
  assert.equal(foamCell(128, 1024), 0.125);
  assert.deepEqual([0, 1, 3, 4, 15, 16, 17, 40].map(evenSteps), [2, 2, 4, 4, 16, 16, 18, 40]);
});

test('only a new domain or grid builds the fluid again', () => {
  const c = { ...FOAM_DEFAULTS };
  assert.equal(foamNeedsRebuild(c, { jacobi: 8, eps: 1, life: 20 }), false);
  assert.equal(foamNeedsRebuild(c, { size: 512 }), false);
  assert.equal(foamNeedsRebuild(c, { size: 128 }), true);
  assert.equal(foamNeedsRebuild(c, { cells: 1024 }), true);
});

import { FOAMFIELD_DEFAULTS, FOAMFIELD_SIZES, FOAMFIELD_CELLS, fieldSizes, snapCentre } from '../shared/foamfield.js';
import { simNeedsRebuild } from '../shared/waterscape.js';
import { seaFragmentShader } from '../shared/ocean-surface.js';

test('the foam field nests: each square is the ratio wider, finest first', () => {
  assert.deepEqual(fieldSizes(FOAMFIELD_DEFAULTS), [96, 384, 1536]);
  assert.deepEqual(fieldSizes({ levels: 2, size: 48, ratio: 3 }), [48, 144]);
  assert.ok(FOAMFIELD_SIZES.includes(FOAMFIELD_DEFAULTS.size) && FOAMFIELD_CELLS.includes(FOAMFIELD_DEFAULTS.cells));
});

test('a square\'s centre snaps to a whole texel, so the foam does not swim', () => {
  const cell = 96 / 512;
  for (const x of [0, 0.01, 12.3456, -77.7, 1234.5]) {
    const c = snapCentre(x, 96, 512);
    assert.ok(Math.abs(c / cell - Math.round(c / cell)) < 1e-9, `${x} -> ${c}`);
    assert.ok(Math.abs(c - x) <= cell / 2 + 1e-9);
  }
});

test('only new squares or cells build the field again', () => {
  const c = { ...FOAMFIELD_DEFAULTS };
  assert.equal(simNeedsRebuild(c, { life: 9 }), false);
  assert.equal(simNeedsRebuild(c, { size: 96 }), false);
  assert.equal(simNeedsRebuild(c, { size: 192 }), true);
  assert.equal(simNeedsRebuild(c, { cells: 1024 }), true);
  assert.equal(simNeedsRebuild(c, { levels: 2 }), true);
});

test('the surface shader reads the field only when it is given one', () => {
  const plain = seaFragmentShader('', 1), withField = seaFragmentShader('', 1, { sizes: [96, 384, 1536] });
  assert.ok(!plain.includes('uFoamF0'));
  for (let i = 0; i < 3; i++) assert.ok(withField.includes(`uniform sampler2D uFoamF${i};`) && withField.includes(`uniform vec2 uFoamC${i};`));
  assert.ok(withField.includes('/ 384.0 + 0.5'));
});

import { seaState } from '../shared/ocean-recipe.js';

test('the sea recipe takes the lab\'s waves and clear-sky multiples', () => {
  const base = seaState(0.6), tall = seaState(0.6, { waves: 2 }), clear = seaState(0.6, { clear: 1 });
  assert.ok(Math.abs(tall.hero - 2 * base.hero) < 1e-9);
  assert.equal(clear.cover, 0);
  assert.ok(base.cover > 0.5);
  assert.equal(base.chopK, seaState(0.6, { chopRatio: 2 }).chopK);
});
