import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_IDS, KNOBS, tierIndex, qualityFor } from '../../../emmerich/src/engine/quality.js';

// Today's tables, copied from the files they leave.
const OLD_PIPE = { // src/view/pipeline.js TIERS
  xp: { prepass: 0.5, aoSamples: 16, msaa: 0, fxaa: true, ao: true, pixel: 1.5 },
  max: { prepass: 1, aoSamples: 28, msaa: 4, fxaa: false, ao: true, pixel: 1.25 },
  high: { prepass: 1, aoSamples: 16, msaa: 4, fxaa: false, ao: true },
  medium: { prepass: 0.5, aoSamples: 8, msaa: 0, fxaa: true, ao: true },
  low: { prepass: 0, aoSamples: 0, msaa: 0, fxaa: true, ao: false },
};
const OLD_SHADOW = { xp: { size: 4096, radius: 4 }, max: { size: 3072, radius: 3.5 }, high: { size: 2048, radius: 3 }, medium: { size: 1536, radius: 2 }, low: { size: 1024, radius: 1.5 } };
const OLD_SMALL = { low: false, medium: false, high: true, max: true, xp: true };
const OLD_TERRAIN = { low: false, medium: true, high: true, max: true, xp: true };
const OLD_FX_BUDGET = { low: 0.45, medium: 0.7, high: 1, max: 1.15, xp: 1.3 };
const OLD_FX_TIER = { low: 0, medium: 1, high: 2, max: 3, xp: 4 };
const OLD_BLADES = { high: 262144, medium: 131072, low: 49152 };
const OLD_WALL = { low: { steps: 8, shafts: 0 }, medium: { steps: 12, shafts: 0.6 }, high: { steps: 20, shafts: 1 }, max: { steps: 32, shafts: 1 }, xp: { steps: 48, shafts: 1 } };
// lab/ocean-gpu/graphics.js row tier lists, in tier order.
const OLD_AQUA = {
  scale: [0.6, 0.75, 0.85, 1, 1], fxaa: [0, 0, 0, 1, 1], stepsTop: [1, 2, 4, 6, 8], stepsWall: [8, 12, 20, 32, 48],
  shafts: [0, 0.6, 1, 1, 1], fishTarget: [0.5, 0.75, 1, 1, 1], gpuGrid: [128, 256, 256, 256, 512], gpuHz: [30, 60, 0, 0, 0],
  cube: [128, 256, 256, 512, 512], fogSteps: [6, 8, 12, 16, 24], shadows: [0, 1, 1, 1, 1], shadowSize: [512, 1024, 1024, 2048, 4096],
  flares: [0, 1, 1, 1, 1], fish: [80, 160, 240, 400, 400], gulls: [7, 14, 14, 14, 14], rain: [15000, 30000, 60000, 60000, 60000], lampEvery: [6, 3, 3, 3, 1],
};
// lab/ocean-gpu/bench.js TIERS, the fallback before the menu exists.
const OLD_BENCH = { low: { top: 1, wall: 8, shaft: 0, pixel: 0.6 }, medium: { top: 2, wall: 12, shaft: 0.6, pixel: 0.75 }, high: { top: 4, wall: 20, shaft: 1, pixel: 0.85 }, max: { top: 6, wall: 32, shaft: 1, pixel: 1 }, xp: { top: 8, wall: 48, shaft: 1, pixel: 1 } };
const TOY_KEYS = ['ao', 'aoSamples', 'blades', 'fxBudget', 'fxaa', 'msaa', 'prepass', 'refract', 'scale', 'shadowSize', 'shadowSoft', 'shafts', 'smallShadows', 'stepsWall', 'terrainSegs', 'terrainShadows'];

test('the tiers run low to xp with names and budgets', () => {
  assert.deepEqual(TIER_IDS, ['low', 'medium', 'high', 'max', 'xp']);
  assert.deepEqual(TIERS.map((t) => t.id), TIER_IDS);
  assert.deepEqual(TIERS.map((t) => t.short), ['LO', 'MD', 'HI', 'MX', 'XP']);
  assert.deepEqual(TIERS.map((t) => t.name), ['Low', 'Medium', 'High', 'Ultra', 'Extreme']);
  assert.deepEqual(TIERS.map((t) => t.gpuMs), [3, 6.5, 10, 14, null]);
  for (const t of TIERS) assert.ok(typeof t.promise === 'string' && t.promise.length > 0, t.id);
  assert.ok(Object.isFrozen(TIERS));
  assert.ok(Object.isFrozen(TIER_IDS));
});

test('every row holds five numbers, shared or per page', () => {
  for (const [id, row] of Object.entries(KNOBS)) {
    const keys = Object.keys(row);
    assert.ok(keys.every((k) => ['all', 'toy', 'aqua'].includes(k)), id);
    if ('all' in row) assert.deepEqual(keys, ['all'], id);
    else assert.ok(keys.length > 0, id);
    for (const k of keys) {
      assert.equal(row[k].length, 5, `${id}.${k}`);
      assert.ok(row[k].every(Number.isFinite), `${id}.${k}`);
    }
  }
});

test('tierIndex maps ids to their place', () => {
  assert.equal(tierIndex('low'), 0);
  assert.equal(tierIndex('xp'), 4);
  assert.equal(tierIndex('ultra'), -1);
  assert.equal(tierIndex(undefined), -1);
  assert.equal(tierIndex(''), -1);
});

test('qualityFor throws on an unknown page or tier', () => {
  assert.throws(() => qualityFor('toy', 'ultra'), RangeError);
  assert.throws(() => qualityFor('vfx', 'high'), RangeError);
});

test('qualityFor throws on built-in object names', () => {
  for (const name of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    assert.throws(() => qualityFor('toy', name), RangeError, name);
    assert.throws(() => qualityFor(name, 'high'), RangeError, name);
  }
});

test('qualityFor returns one frozen object per page and tier', () => {
  const q = qualityFor('toy', 'high');
  assert.equal(q, qualityFor('toy', 'high'));
  assert.ok(Object.isFrozen(q));
});

test('shared rows reach both pages; page rows stay on their page', () => {
  assert.equal(qualityFor('toy', 'high').stepsWall, 20);
  assert.equal(qualityFor('aqua', 'high').stepsWall, 20);
  assert.equal('stepsTop' in qualityFor('toy', 'high'), false);
  assert.equal('blades' in qualityFor('aqua', 'high'), false);
});

test('the toy rows equal the tables they replace', () => {
  for (const id of TIER_IDS) {
    const q = qualityFor('toy', id), p = OLD_PIPE[id];
    assert.deepEqual(Object.keys(q).sort(), TOY_KEYS, id);
    assert.equal(q.prepass, p.prepass, id);
    assert.equal(q.aoSamples, p.aoSamples, id);
    assert.equal(q.msaa, p.msaa, id);
    assert.equal(Boolean(q.ao), p.ao, id);
    assert.equal(Boolean(q.fxaa), p.fxaa, id);
    assert.equal(q.scale, p.pixel ?? 1, id);
    assert.equal(q.shadowSize, OLD_SHADOW[id].size, id);
    assert.equal(q.shadowSoft, OLD_SHADOW[id].radius, id);
    assert.equal(Boolean(q.smallShadows), OLD_SMALL[id], id);
    assert.equal(Boolean(q.terrainShadows), OLD_TERRAIN[id], id);
    assert.equal(q.fxBudget, OLD_FX_BUDGET[id], id);
    assert.equal(q.blades, OLD_BLADES[id] ?? OLD_BLADES.high, id);
    assert.equal(q.terrainSegs, id === 'low' ? 256 : 384, id);
    assert.equal(Boolean(q.refract), id === 'xp', id);
    assert.equal(q.stepsWall, OLD_WALL[id].steps, id);
    assert.equal(q.shafts, OLD_WALL[id].shafts, id);
    assert.equal(tierIndex(id), OLD_FX_TIER[id], id);
  }
});

test('the aqua sea grid runs coarse to fine by tier', () => {
  // 7.5 m at LO and MD, 5 m at HI, 3.5 m at MX, 2.5 m at XP over 1,320 m.
  assert.deepEqual(TIER_IDS.map((t) => qualityFor('aqua', t).seaGrid), [176, 176, 264, 377, 528]);
  assert.equal('seaGrid' in qualityFor('toy', 'high'), false);
});

test('the aqua rows equal the Graphics menu presets and the bench fallback', () => {
  for (const id of TIER_IDS) assert.deepEqual(Object.keys(qualityFor('aqua', id)).sort(), [...Object.keys(OLD_AQUA), 'seaGrid'].sort(), id);
  for (const [row, list] of Object.entries(OLD_AQUA)) list.forEach((v, k) => assert.equal(qualityFor('aqua', TIER_IDS[k])[row], v, `${row} ${TIER_IDS[k]}`));
  for (const id of TIER_IDS) {
    const q = qualityFor('aqua', id), b = OLD_BENCH[id];
    assert.equal(q.stepsTop, b.top, id);
    assert.equal(q.stepsWall, b.wall, id);
    assert.equal(q.shafts, b.shaft, id);
    assert.equal(q.scale, b.pixel, id);
  }
});
