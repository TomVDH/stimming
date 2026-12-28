import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { createFxPlayer } from '../../../emmerich/src/view/fxplayer.js';
import { annulus, createParticleView } from '../../../emmerich/src/view/particles.js';
import { slotFor, muteSlot, resolvePresets, setShipped, getShipped, fromPreset } from '../../../emmerich/src/view/fxstyles/index.js';
import { createBlastView } from '../../../emmerich/src/view/blast.js';
import toy, { PRESETS } from '../../../emmerich/src/view/fxstyles/toy.js';
import { buildWorld } from '../../../emmerich/src/sim/world.js';

const recorder = () => {
  const calls = [];
  return { calls, burst: (name, o) => calls.push([name, o]) };
};

test('the player fires each row at its delay and repeat', () => {
  let t = 10;
  const r = recorder();
  const p = createFxPlayer(r.burst, () => t);
  p.play({ bursts: [{ pool: 'fire', n: 5 }, { pool: 'smoke', n: 7, delay: 0.3, repeat: 2, every: 0.5 }] }, { x: 1, y: 2, z: 3 });
  assert.deepEqual(r.calls.map(([n]) => n), ['fire']);
  t = 10.29; p.step();
  assert.equal(r.calls.length, 1);
  t = 10.3; p.step();
  assert.equal(r.calls.length, 2);
  t = 11.3; p.step();
  assert.deepEqual(r.calls.map(([n]) => n), ['fire', 'smoke', 'smoke', 'smoke']);
  assert.equal(p.pending, 0);
});

test('rows place their bursts: shell, height, offset, along', () => {
  const r = recorder();
  const p = createFxPlayer(r.burst, () => 0);
  p.play({ bursts: [{ pool: 'smoke', n: 9, radius: 20, inner: 0.5, height: 6, offset: [2, -3], up: [0.1, 0.2], along: true }] }, { x: 10, y: 1, z: 5, to: [20, 1, 5], perMetre: 2 });
  const [, o] = r.calls[0];
  assert.deepEqual([o.x, o.y, o.z, o.n, o.radius, o.inner, o.up, o.to], [12, 7, 2, 18, 20, 0.5, [0.1, 0.2], [22, 7, 2]]);
});

test('reset clears pending rows', () => {
  let t = 0;
  const r = recorder();
  const p = createFxPlayer(r.burst, () => t);
  p.play({ bursts: [{ pool: 'smoke', delay: 1 }] }, { x: 0, y: 0, z: 0 });
  p.reset();
  t = 5; p.step();
  assert.equal(r.calls.length, 0);
});

test('a shell row never spawns inside inner', () => {
  for (const inner of [0, 0.25, 0.5, 0.9]) {
    for (let i = 0; i <= 100; i++) {
      const k = annulus(i / 100, inner);
      assert.ok(k >= inner - 1e-12 && k <= 1 + 1e-12, `${inner} ${i}`);
    }
  }
  // Inner 0 is the old disc draw, sqrt(u), exactly.
  assert.equal(annulus(0.37, 0), Math.sqrt(0.37));
});

test('slots: replace, add, a missing effect, and a muted slot', () => {
  const fx = { toy: { effects: { big: { bursts: [] } }, use: { blast: { effect: 'big', mode: 'replace' }, water: { effect: 'big', mode: 'add' }, impact: { effect: 'gone', mode: 'add' } } } };
  assert.equal(slotFor(toy, fx, 'blast').mode, 'replace');
  assert.equal(slotFor(toy, fx, 'water').mode, 'add');
  assert.equal(slotFor(toy, fx, 'impact'), null);
  assert.equal(slotFor(toy, fx, 'trail'), null);
  muteSlot('blast', true);
  assert.equal(slotFor(toy, fx, 'blast'), null);
  muteSlot('blast', false);
  assert.equal(slotFor(toy, {}, 'blast'), null);
});

test('new pools copy their from pool, then take their own fields', () => {
  const P = resolvePresets(toy, { toy: { pools: { billow: { from: 'toy:smoke', lift: 12, a: '#FFFFFF' } } } });
  assert.equal(P.billow.lift, 12);
  assert.equal(P.billow.a, '#FFFFFF');
  assert.equal(P.billow.cap, PRESETS.smoke.cap);
  assert.equal(P.billow.from, 'toy:smoke');
  assert.equal(fromPreset('toy:nope'), null);
  assert.equal(fromPreset('nope:smoke'), null);
});

// A blast view on a real world, to see which recipe runs.
const world = buildWorld('havoc-1');
function blastRun(fx) {
  const before = getShipped();
  setShipped(fx);
  const r = recorder();
  const particles = { burst: r.burst, pools: {} };
  const tex = new THREE.DataTexture(new Float32Array(4), 2, 2, THREE.RedFormat, THREE.FloatType);
  const P = world.layout.points.plateau;
  world.events = [{ tick: world.tick, type: 'blast', a: 60, x: P.x, z: P.z }];
  const pipeline = { u: { flash: { value: 0 }, impactAge: { value: 0 }, haze: { value: 0 } }, wash: { pos: { value: new THREE.Vector2() }, wash: { value: 0 }, glow: { value: 0 }, streak: { value: 0 }, ghost: { value: 0 }, srcZ: { value: 0 }, colour: { value: new THREE.Color() } } };
  const player = createFxPlayer(r.burst, () => world.time);
  const view = createBlastView(new THREE.Scene(), world, { terrainView: { heightTexture: () => tex }, ground: { uEmber: { value: 0 } }, pipeline, particles, light: new THREE.PointLight(), player, now: () => world.time });
  try { view.sync(); } finally { setShipped(before); }
  view.dispose();
  return r.calls.map(([n]) => n);
}

test('replace skips the style recipe; add fires both; a missing name falls back', () => {
  const names = blastRun({});
  assert.ok(names.includes('sparks'));
  const eff = { bursts: [{ pool: 'smoke', n: 3 }, { pool: 'fire', n: 2 }] };
  assert.deepEqual(blastRun({ toy: { effects: { e: eff }, use: { blast: { effect: 'e', mode: 'replace' } } } }), ['smoke', 'fire']);
  const add = blastRun({ toy: { effects: { e: eff }, use: { blast: { effect: 'e', mode: 'add' } } } });
  assert.deepEqual(add, [...names, 'smoke', 'fire']);
  assert.deepEqual(blastRun({ toy: { effects: {}, use: { blast: { effect: 'nope', mode: 'replace' } } } }), names);
});

test('a new pool builds a live pool with the from look', () => {
  const heightTexture = () => new THREE.DataTexture(new Float32Array(4), 2, 2, THREE.RedFormat, THREE.FloatType);
  const renderer = { compute: () => {}, computeAsync: async () => {}, getDrawingBufferSize: (v) => v.set(960, 540) };
  const style = { ...toy, shipped: { toy: { pools: { billow: { from: 'toy:smoke', lift: 12 } } } } };
  const view = createParticleView(new THREE.Scene(), { time: 0 }, { renderer, terrainView: { heightTexture }, style });
  assert.ok(view.pools.billow);
  assert.equal(view.poolValues('billow').lift, 12);
  assert.equal(view.pools.billow.mesh.isSprite, undefined);
  view.dispose();
});
