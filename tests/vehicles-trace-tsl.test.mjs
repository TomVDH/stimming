// The WebGPU half of the traced rays reads the same tables as the WebGL2 half.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BufferAttribute, PlaneGeometry, Vector3 } from 'three';
import * as TSL from 'three/tsl';
import * as GPU from 'three/webgpu';
// The contact patch draws on a canvas.
const INK = new Proxy({}, { get: (_, k) => k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 0 }) : () => {} });
globalThis.document ??= { createElement: () => ({ getContext: () => INK }) };
const { makeBoxes } = await import('../shared/vehicles/trace.ts');
const { makeTrace } = await import('../shared/vehicles/trace-tsl.ts');
const { makeCars } = await import('../shared/vehicles/cars-tsl.ts');
const { makeMirrorDress, makeRayPass } = await import('../shared/vehicles/mirror-tsl.ts');
const { VEHICLES_FX } = await import('../shared/vehicles/vehicles-fx.ts');

const AREA = { lo: [-16, -16], hi: [16, 16], floors: [0] };
const quad = () => { const g = new PlaneGeometry(8, 8).rotateX(-Math.PI / 2); return g.setAttribute('color', new BufferAttribute(new Float32Array(12).fill(0.5), 3)); };
const still = { way: 0, sway: { y: 0, pitch: 0, roll: 0 }, brake: false };

test('the rays stand once the tables are baked', () => {
  const boxes = makeBoxes(AREA), v = TSL.vec3(0, 1, 0);
  boxes.fixed([], [{ geometry: quad() }]);
  boxes.bake();
  const rays = makeTrace(TSL, boxes, AREA);
  boxes.sun(new Vector3(1, 0, 0), new Vector3(0, 0, 1));
  boxes.update();
  assert.ok(rays.sunlight(v, v, 0.01, 40).isNode);
  rays.sync();
});

test('a car on WebGPU stands in the tables as it stands in the picture', () => {
  const boxes = makeBoxes(AREA), added = [], values = { ...VEHICLES_FX.defaults };
  const C = makeCars(TSL, GPU, { add: o => added.push(o), values, boxes }), cars = C.cars('sedan', 2), m = new GPU.Matrix4();
  boxes.fixed([], []);
  assert.ok(boxes.bake().tris > 100);
  cars.set(m.makeTranslation(3, 0, 5), { ...still, paint: new GPU.Color(1, 0, 0) });
  cars.done();
  boxes.update();
  const seen = [];
  boxes.each((id, table, at) => seen.push([id, ...table.slice(at, at + 3), ...table.slice(at + 8, at + 11)]));
  assert.deepEqual(seen, [[1, 3, 0, 5, 1, 0, 0]]);
  assert.ok(added.every(o => o.geometry.instanceCount === 1), 'each part draws one copy');
  // WebGPU takes eight vertex buffers for one draw.
  for (const o of added) assert.ok(new Set(Object.values(o.geometry.attributes).map(a => a.data ?? a)).size <= 8, `${o.material.name} has too many buffers`);
});

test('only the parts that mirror sharply read the rays', () => {
  const G = GPU, mirror = makeMirrorDress(TSL, G), sharp = new G.MeshStandardNodeMaterial(), plain = new G.MeshStandardNodeMaterial();
  for (const m of [sharp, plain]) mirror.dress(m);
  const pass = makeRayPass(TSL, G, null, { trace: { nearest: () => ({ found: TSL.float(0), t: TSL.float(1), at: TSL.vec3(0), normal: TSL.vec3(0), tone: TSL.vec3(0) }), sync() {} }, light: () => TSL.vec3(0), soft: () => TSL.vec3(0), values: { trace: 1, rays: 0.4 } });
  pass.add(new G.Mesh(new G.BoxGeometry(), sharp));
  mirror.read(pass);
  assert.match(sharp.customProgramCacheKey(), /rays$/);
  assert.match(plain.customProgramCacheKey(), /mirror$/);
});
