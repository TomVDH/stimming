import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';

// The contact patch and the number plate paint a canvas; here they paint nothing.
const INK = new Proxy({}, { get: (_, k) => k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 0 }) : () => {} });
globalThis.document ??= { createElement: () => ({ getContext: () => INK }) };
const { makeCar } = await import('../shared/vehicles/car.js');
const { dressCar, lookOf } = await import('../shared/vehicles/looks-tsl.js');
const { rigCar } = await import('../shared/vehicles/rig-tsl.js');
const { compactNear, loadCompact, useCompact } = await import('../shared/vehicles/compactnear.js');
await loadCompact();
// Node loads no pictures.
useCompact({ ...compactNear(), face: '', leather: null });

const looks = car => new Set(car.group.children.map(m => m.material).filter(lookOf));

test('the close-up sedan marks its paint, its glass and its lamps', () => {
  const car = makeCar(o => o, { kind: 'compact', finish: 'metal' }), all = [...looks(car)].map(lookOf);
  assert.ok(lookOf(car.body).metal);
  assert.equal(all.filter(l => l.ribs).length, 3);
  assert.equal(all.filter(l => l.through === 'back').length, 2);
  assert.equal(all.filter(l => l.through === 'shell').length, 1);
  assert.equal(all.filter(l => l.clear).length, 3);
  // Gloss paint needs no look.
  assert.equal(lookOf(makeCar(o => o, { kind: 'compact' }).body), null);
});

test('dressCar() gives each marked part one node material, and leaves the rest', () => {
  const car = makeCar(o => o, { kind: 'compact', finish: 'metal' }), before = looks(car).size, plain = car.group.children.filter(m => !lookOf(m.material)).map(m => m.material);
  car.body.clearcoat = 0.45;
  const colour = car.body.color.getHex();
  dressCar(TSL, THREE, car);
  assert.equal(looks(car).size, before);
  for (const m of looks(car)) assert.ok(m.isNodeMaterial);
  assert.deepEqual(car.group.children.filter(m => !lookOf(m.material)).map(m => m.material), plain);
  // The toy's own settings stay.
  assert.equal(car.body.clearcoat, 0.45);
  assert.equal(car.body.color.getHex(), colour);
  // Two looks never share a program.
  const programs = new Map();
  for (const m of looks(car)) {
    const key = m.customProgramCacheKey(), look = JSON.stringify(lookOf(m));
    assert.equal(programs.get(key) ?? look, look);
    programs.set(key, look);
  }
});

test('a rigged car takes the looks only when the toy asks', () => {
  const make = o => rigCar(TSL, THREE, makeCar(x => x, { kind: 'compact', finish: 'metal', rig: true }), o);
  assert.equal(make({}).normalNode, null);
  assert.ok(make({ looks: true }).normalNode);
});

test('a toy can move the paint and the windows live', () => {
  const live = { rough: TSL.uniform(0.37), metalShare: TSL.uniform(1), paneShine: TSL.uniform(2.2) };
  const make = o => dressCar(TSL, THREE, makeCar(x => x, { kind: 'compact', finish: 'metal' }), o), a = make(live), b = make({});
  // A live setting has a program of its own, and its value stays out of the key.
  const key = a.body.customProgramCacheKey();
  assert.notEqual(key, b.body.customProgramCacheKey());
  live.metalShare.value = 0;
  assert.equal(a.body.customProgramCacheKey(), key);
});

test('the parts below the car and in the cabin have their wear', () => {
  const worn = [...looks(makeCar(o => o, { kind: 'compact' }))].map(m => lookOf(m).worn).filter(Boolean);
  for (const name of ['under', 'pipe', 'cast', 'bolt', 'gum', 'pile', 'used']) assert.ok(worn.includes(name), name);
});
