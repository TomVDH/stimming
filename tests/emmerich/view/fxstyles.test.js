import { test } from 'node:test';
import assert from 'node:assert/strict';
import { instancedArray, uniform } from 'three/tsl';
import { STYLES, getStyle, resolvePresets, knobUniforms } from '../../../emmerich/src/view/fxstyles/index.js';
import toy, { PRESETS, rockScale } from '../../../emmerich/src/view/fxstyles/toy.js';
import { setLook, LOOK_DEFAULTS } from '../../../emmerich/src/view/fxlook.js';
import { PRESETS as VIEW_PRESETS } from '../../../emmerich/src/view/particles.js';
import { NO_AO_LAYER } from '../../../emmerich/src/view/pipeline.js';

// Records each burst as [pool, opts].
const recorder = () => {
  const calls = [];
  return { calls, burst: (name, o) => calls.push([name, o]) };
};

test('registry lists nine styles once, toy first', () => {
  assert.deepEqual(STYLES.map((s) => s.id), ['toy', 'pyro', 'bench', 'ink', 'clay', 'paper', 'voxel', 'documentary', 'glass']);
  assert.deepEqual(STYLES.map((s) => s.name), ['Toy', 'Pyro', 'Bench-made', 'Ink', 'Clay', 'Papercraft', 'Voxel', 'Documentary', 'Blown glass']);
  assert.equal(new Set(STYLES.map((s) => s.name)).size, STYLES.length);
  assert.equal(STYLES[0], toy);
  assert.equal(toy.ready, true);
});

test('unknown ids fall back to toy', () => {
  assert.equal(getStyle('nope').id, 'toy');
  assert.equal(getStyle(undefined).id, 'toy');
  // A stub from a later batch loads Toy too.
  // A missing ready field means ready.
  for (const s of STYLES) assert.equal(getStyle(s.id), s.ready !== false ? s : toy, s.id);
});

test('particles.js re-exports the toy presets', () => {
  assert.equal(VIEW_PRESETS, PRESETS);
});

test('presets merge per pool and add new pools', () => {
  // Code-only merges: the shipped fx.json stays out of these checks.
  const P = resolvePresets({ id: 't', name: 'T', presets: { smoke: { a: '#000000' }, dome: { look: 'puff', cap: 8 } } }, {});
  assert.equal(P.smoke.a, '#000000');
  assert.equal(P.smoke.cap, PRESETS.smoke.cap);
  assert.equal(P.dome.look, 'puff');
  assert.equal(P.dome.cap, 8);
  assert.deepEqual(Object.keys(P), [...Object.keys(PRESETS), 'dome']);
  assert.equal(PRESETS.smoke.a, '#5E5752');
  assert.deepEqual(resolvePresets(toy, {}), PRESETS);
});

test('knob uniforms persist', () => {
  const style = {
    id: 't',
    name: 'T',
    knobs: [
      { key: 'density', label: 'Density', min: 0, max: 2, step: 0.1, value: 1 },
      { key: 'rate', label: 'Hold rate', options: [[8, '8'], [12, '12'], [0, 'Smooth']], value: 12 },
    ],
  };
  const a = knobUniforms(style), b = knobUniforms(style);
  assert.equal(a, b);
  assert.equal(a.density, b.density);
  assert.equal(a.density.value, 1);
  assert.equal(a.rate.value, 12);
  assert.notEqual(knobUniforms({ ...style }).density, a.density);
  assert.deepEqual(knobUniforms(toy), {});
});

test("toy recipes fire today's pools", () => {
  const dry = recorder();
  toy.blast({ x: 10, y: 5, z: -4, r: 60, wet: false, surfaceY: 0 }, dry.burst);
  assert.deepEqual(dry.calls.map(([n]) => n), ['sparks', 'embers', 'dust', 'fire', 'glow', 'smoke']);
  assert.deepEqual(dry.calls.map(([, o]) => o.n), [2600, 1500, 420, 150, 24, 260]);
  assert.deepEqual(dry.calls.map(([, o]) => o.y), [7, 6, 7, 8, 11, 9]);

  const wet = recorder();
  toy.blast({ x: 10, y: -8, z: -4, r: 60, wet: true, surfaceY: 0.5 }, wet.burst);
  assert.deepEqual(wet.calls.map(([n]) => n), ['plume', 'spray', 'plume']);
  const y = wet.calls[0][1].y;
  assert.ok(y <= 0.5 && y >= 0.5 - 1.2, `charge depth ${y}`);

  // Past 75 m the strike adds an outward crown.
  const big = recorder();
  toy.blast({ x: 10, y: -8, z: -4, r: 120, wet: true, surfaceY: 0.5 }, big.burst);
  assert.deepEqual(big.calls.map(([n]) => n), ['plume', 'spray', 'plume', 'plume', 'spray']);
});

// A medium fall along the meteor slant, one segment per sim tick, as the meteor view lays it.
const APPROACH = 3.6, TICKS = 108, PATH = 2000 * Math.hypot(1, 0.9);
const fall = (r) => {
  const t = recorder(), segs = [];
  const dx = 0.9 / Math.hypot(1, 0.9), dy = -1 / Math.hypot(1, 0.9), step = PATH / TICKS;
  const at = (i) => [dx * step * i, 2000 + dy * step * i, 0];
  for (let i = 0; i < TICKS; i++) {
    const s = (i + 1) / TICKS, [x, y, z] = at(i);
    const seg = { x, y, z, to: at(i + 1), len: step, k: 0.25 + 0.75 * s ** 1.4, r, left: APPROACH * (1 - s) };
    const from = t.calls.length;
    toy.trail(seg, t.burst);
    segs.push({ seg, calls: t.calls.slice(from) });
  }
  return segs;
};

test('toy trail fires smoke, fire, embers and sparks', () => {
  const t = recorder();
  toy.trail({ x: 0, y: 100, z: 0, to: [3, 94, 0], len: Math.hypot(3, 6), k: 0.5, left: 1 }, t.burst);
  assert.deepEqual(t.calls.map(([n]) => n), ['trailSmoke', 'trailFire', 'embers', 'sparks']);
  // The original Toy fire count per segment, so the tail is at least as dense.
  assert.equal(t.calls[1][1].n, 3);
  const [, smoke] = t.calls[0], [, sparks] = t.calls[3];
  assert.deepEqual([smoke.x, smoke.y, smoke.z, smoke.to], [0, 100, 0, [3, 94, 0]]);
  assert.equal('len' in smoke || 'k' in smoke, false);
  // Sparks burst at the head, not along the segment.
  assert.deepEqual([sparks.x, sparks.y, sparks.z, sparks.to], [3, 94, 0, undefined]);
});

test('in flight the smoke trail has no gap longer than one puff radius', () => {
  const segs = fall(100);
  let end = null;
  for (const { seg, calls } of segs) {
    const smoke = calls.find(([n]) => n === 'trailSmoke')[1];
    // Each burst covers its whole segment and starts where the last one ended.
    assert.deepEqual([smoke.x, smoke.y, smoke.z, smoke.to], [seg.x, seg.y, seg.z, seg.to]);
    if (end) assert.deepEqual([smoke.x, smoke.y, smoke.z], end);
    end = smoke.to;
    // Puff spacing stays under the smallest birth radius.
    const radius = (PRESETS.trailSmoke.size[0] * smoke.scale) / 2;
    assert.ok(seg.len / smoke.n < radius, `spacing ${seg.len / smoke.n} radius ${radius}`);
    // Every puff lives until the impact.
    assert.ok(Math.abs(smoke.lifeAdd - seg.left) < 1e-9);
  }
});

test('after impact the trail halves within about 3 s and is gone within 6 s', () => {
  const [lo, hi] = PRESETS.trailSmoke.life;
  // lifeAdd carries each puff to the impact; the preset life is the breakup after it.
  assert.ok((lo + hi) / 2 <= 3, `half-life ${(lo + hi) / 2}`);
  assert.ok(hi <= 6);
  assert.ok(lo >= 0.5, 'the breakup starts at impact, not before');
  // The smoke shrinks away over its last seconds, so it thins before it goes.
  assert.ok(PRESETS.trailSmoke.fade > 0 && PRESETS.trailSmoke.fade < lo + 1);
  // The fire tail is as long as the original Toy tail.
  assert.deepEqual(PRESETS.trailFire.life, [0.6, 1.4]);
});

test('the tail card scales fire and smoke', () => {
  const run = () => { const t = recorder(); toy.trail({ x: 0, y: 100, z: 0, to: [12, 80, 0], len: Math.hypot(12, 20), k: 0.8, left: 1 }, t.burst); return Object.fromEntries(t.calls); };
  const base = run();
  assert.equal(base.trailFire.lifeMul, 1);
  setLook('tailFireLength', 2);
  setLook('tailFireWidth', 1.5);
  setLook('tailSmokeAmount', 2);
  const more = run();
  assert.equal(more.trailFire.lifeMul, 2);
  assert.ok(Math.abs(more.trailFire.radius / base.trailFire.radius - 1.5) < 1e-9);
  assert.ok(more.trailSmoke.n >= 2 * base.trailSmoke.n - 1);
  setLook('tailFireAmount', 0);
  setLook('tailSmokeAmount', 0);
  const none = run();
  assert.equal(none.trailFire, undefined);
  assert.equal(none.trailSmoke, undefined);
  for (const k of ['tailFireLength', 'tailFireWidth', 'tailSmokeAmount', 'tailFireAmount']) setLook(k, LOOK_DEFAULTS[k]);
});

test('the trail and the rock scale with the tier', () => {
  const smoke = (r) => fall(r)[50].calls.find(([n]) => n === 'trailSmoke')[1];
  const medium = smoke(100), heavy = smoke(180), small = smoke(40);
  assert.ok(Math.abs(heavy.radius / medium.radius - 1.8) < 1e-9);
  assert.ok(Math.abs(heavy.scale / medium.scale - 1.8) < 1e-9);
  assert.ok(small.radius < medium.radius && small.radius > 0.4 * medium.radius);
  assert.equal(rockScale(100), 1);
  assert.equal(rockScale(180), 1.8);
  assert.ok(rockScale(35) < rockScale(45) && rockScale(45) < 1);
});

test('toy look draws sprites and puffs', () => {
  const ctx = (cap) => {
    const pos = instancedArray(cap, 'vec3'), vel = instancedArray(cap, 'vec3'), life = instancedArray(cap, 'vec4');
    return { pos, vel, life, draw: { pos, life }, uTime: uniform(0) };
  };
  const sprite = toy.look('sparks', PRESETS.sparks, ctx(PRESETS.sparks.cap));
  assert.equal(sprite.isSprite, true);
  assert.equal(sprite.count, PRESETS.sparks.cap);
  const puff = toy.look('smoke', PRESETS.smoke, ctx(PRESETS.smoke.cap));
  assert.equal(puff.isMesh && !puff.isSprite, true);
  assert.equal(puff.castShadow, true);
  // Trail pools draw the trail look: lit lumps with their own emissive.
  for (const name of ['trailSmoke', 'trailFire']) {
    const m = toy.look(name, PRESETS[name], ctx(PRESETS[name].cap));
    assert.equal(m.isMesh, true, name);
    assert.equal(m.material.emissiveNode?.isNode, true, name);
  }
});

test('toy ring colours the ring and the skirt', () => {
  const n = () => uniform(0.5);
  const out = toy.ring({ band: n(), breakup: n(), puff: n(), uA: n(), uR: n(), uH: n(), p: { y: n() } });
  for (const part of [out.ring, out.skirt]) {
    assert.equal(part.colorNode.isNode, true);
    assert.equal(part.opacityNode.isNode, true);
  }
});

test('toy meteor head is a faceted rock that tumbles, sized by the tier', () => {
  const head = toy.meteor({});
  assert.equal(head.parts.length, 2);
  for (const m of head.parts) {
    assert.equal(m.frustumCulled, false);
    assert.equal(m.layers.mask, 1 << NO_AO_LAYER);
  }
  const [rock, glow] = head.parts;
  assert.equal(rock.material.flatShading, true);
  assert.equal(glow.isSprite, true);
  // Detail 1: 80 faces, never round.
  const p = rock.geometry.attributes.position;
  assert.equal(p.count, 240);
  const radii = Array.from({ length: p.count }, (_, i) => Math.hypot(p.getX(i), p.getY(i), p.getZ(i)));
  assert.ok(Math.max(...radii) / Math.min(...radii) > 1.3);
  head.update({ k: 1, t: 0, dir: [0, -1, 0], r: 100 });
  const medium = rock.scale.x, spin0 = rock.rotation.x;
  assert.ok(medium > 4 && medium < 16, `rock ${medium}`);
  head.update({ k: 1, t: 1, dir: [0, -1, 0], r: 180 });
  assert.ok(Math.abs(rock.scale.x / medium - 1.8) < 1e-9);
  assert.notEqual(rock.rotation.x, spin0);
  // A soft glow round the rock, a few rock radii wide.
  assert.ok(glow.scale.x > rock.scale.x * 2);
  head.dispose();
  // Every head gets its own rock shape.
  const a = toy.meteor({}), b = toy.meteor({});
  assert.notDeepEqual(Array.from(a.parts[0].geometry.attributes.position.array), Array.from(b.parts[0].geometry.attributes.position.array));
  a.dispose();
  b.dispose();
});

test('the toy glow pool starts at amount 0, so Toy draws no halos', () => {
  assert.equal(PRESETS.glow.amount, 0);
  assert.equal(PRESETS.glow.look, 'sprite');
});
