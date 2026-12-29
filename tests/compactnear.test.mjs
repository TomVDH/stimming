import test from 'node:test';
import assert from 'node:assert/strict';

// The contact patch and the number plate paint a canvas; here they paint nothing.
const INK = new Proxy({}, { get: (_, k) => k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 0 }) : () => {} });
globalThis.document ??= { createElement: () => ({ getContext: () => INK }) };
const { makeCar } = await import('../shared/vehicles/car.ts');
// car.ts holds the built file, so the test takes the same one.
const { NEAR_LEVEL, compactBody, compactNear, compactWheel, loadCompact, useCompact } = await import('../shared/vehicles/compactnear.js');
const { CAR } = await import('../shared/vehicles/sizes.ts');

const count = rows => rows.reduce((n, [, g]) => n + (g.index ?? g.attributes.position).count / 3, 0);
const first = () => count(makeCar(x => x, { kind: 'compact' }).group.children.map(m => [0, m.geometry]));

test('without its file the near sedan has its first body', () => {
  assert.equal(compactNear(), null);
  assert.throws(() => compactBody(), RangeError);
  assert.throws(() => compactWheel(), RangeError);
  assert.ok(first() > 200000);
});

test('the level for toys loads, and fits the car', async () => {
  const before = first();
  await loadCompact();
  const near = compactNear();
  assert.equal(near.level, NEAR_LEVEL);
  const body = compactBody(), wheel = compactWheel();
  assert.equal(count(body), 214874);
  assert.equal(count(wheel), 11800);
  // The model of 2026-12-28 has its parts below the car, so it is a little heavier than the first body.
  assert.ok(count(body) + 4 * count(wheel) < before * 1.1, `${count(body) + 4 * count(wheel)} against ${before}`);
  for (const [coat, g] of body) {
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    assert.ok(min.x > -2.35 && max.x < 2.35 && min.y > 0 && max.y < 1.5 && min.z > -1 && max.z < 1, `${coat}: ${min.toArray()} to ${max.toArray()}`);
    for (const v of g.attributes.normal.array) assert.ok(Math.abs(v) <= 1);
  }
  // The body is as wide to the left as to the right.
  const paint = body.find(([coat]) => coat === 'paint')[1].boundingBox;
  assert.ok(Math.abs(paint.min.z + paint.max.z) < 0.01);
  // The wheel turns on the origin, at the car's wheel radius.
  let reach = 0;
  for (const [, g] of wheel) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) reach = Math.max(reach, Math.hypot(p[i], p[i + 1])); }
  assert.ok(Math.abs(reach - CAR.compact.r) < 0.01, `${reach} against ${CAR.compact.r}`);
});

test('the car wears the near model, with one of its two plates', () => {
  // Node loads no pictures.
  useCompact({ ...compactNear(), face: '', leather: null });
  const tris = o => count(makeCar(x => x, { kind: 'compact', ...o }).group.children.map(m => [0, m.geometry]));
  const plate = count(compactBody().filter(([coat]) => coat === 'plateL'));
  assert.ok(plate > 0);
  // The contact patch on the road is two triangles more.
  assert.equal(tris({}), 214874 - plate + 4 * 11800 + 2);
  assert.equal(tris({ plate: 'long' }), 214874 - count(compactBody().filter(([coat]) => coat === 'plateS')) + 4 * 11800 + 2);
  // Lamps, indicators and the reversing lamp compile with the near model.
  const car = makeCar(x => x, { kind: 'compact', lamps: { value: 1 }, signals: { value: { x: 1, y: 0 } }, reverse: { value: 1 } });
  for (const { material: m } of car.group.children) m.onBeforeCompile?.({ uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <emissivemap_fragment>' }, null);
  // The far model stays the far model.
  assert.ok(count(makeCar(x => x, { kind: 'compact', far: true, rig: true }).group.children.map(m => [0, m.geometry])) < 5000);
});
