// The compact sedan in one call: its front, its knobs, and what a toy gets back.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';

// The contact patch and the number plate paint a canvas; here they paint nothing.
const INK = new Proxy({}, { get: (_, k) => k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 0 }) : () => {} });
globalThis.document ??= { createElement: () => ({ getContext: () => INK }) };
const { COMPACT_GREEN, loadCompact, makeCompact } = await import('../shared/vehicles/compact-tsl.js');
const { compactNear, useCompact } = await import('../shared/vehicles/compactnear.js');
const { COMPACT_FX } = await import('../shared/vehicles/compact-fx.js');
const { DEV_ROWS } = await import('../shared/devrows.js');
await loadCompact();
// Node loads no pictures.
useCompact({ ...compactNear(), face: '', leather: null });

test('the front stands in the Dev rows, and each knob has a place in a section', () => {
  assert.equal(DEV_ROWS.compact, COMPACT_FX);
  assert.deepEqual(COMPACT_FX.sections.flatMap(s => s[1]).sort(), Object.keys(COMPACT_FX.defaults).sort());
});

test('the car starts at the front\u2019s defaults, in its own green', () => {
  const car = makeCompact(TSL, THREE), pane = [...car.coats].find(m => m.name === 'glass');
  assert.deepEqual(car.knobs, { ...COMPACT_FX.defaults });
  assert.equal(car.body.color.getHex(), COMPACT_GREEN);
  assert.equal(car.body.clearcoat, COMPACT_FX.defaults.coat);
  assert.equal(pane.opacity, COMPACT_FX.defaults.paneDark);
  assert.ok(car.coats.has(car.body));
  for (const m of car.coats) assert.ok(m.isNodeMaterial, m.name);
});

test('set() moves the paint and the glass, and keeps the other knobs', () => {
  const car = makeCompact(TSL, THREE), pane = [...car.coats].find(m => m.name === 'glass');
  car.set({ coat: 0, paneDark: 0.8 });
  // The coat keeps its place in the shader.
  assert.ok(car.body.clearcoat > 0 && car.body.clearcoat < 0.01);
  assert.equal(pane.opacity, 0.8);
  assert.equal(car.knobs.metal, COMPACT_FX.defaults.metal);
  car.colour(0x123456);
  assert.equal(car.body.color.getHex(), 0x123456);
});

test('the parts lie still, so a toy that moves the car moves all of it', () => {
  for (const part of makeCompact(TSL, THREE).group.children) assert.ok(!part.material.positionNode);
});

test('only an indicator makes the car blink', () => {
  const car = makeCompact(TSL, THREE);
  assert.equal(car.blinks, false);
  car.set({ signal: 3 });
  assert.equal(car.blinks, true);
});
