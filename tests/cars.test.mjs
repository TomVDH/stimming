import test from 'node:test';
import assert from 'node:assert/strict';

// The contact patch paints a canvas; here it paints nothing.
globalThis.document ??= { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), setTransform() {}, fillRect() {} }) }) };
const { CARS, makeCar } = await import('../shared/vehicles/car.ts');
const { CAR } = await import('../shared/vehicles/sizes.ts');

const SHADER = { vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <emissivemap_fragment>' };
/** The mesh materials of a car, each with its patched shader. */
const parts = o => makeCar(x => x, o).group.children.map(({ material: m }) => {
  const s = { uniforms: {}, ...SHADER };
  m.onBeforeCompile(s, null);
  return { key: m.customProgramCacheKey(), s };
});

test('a car has no lamp light until a toy asks for it', () => {
  for (const kind of Object.keys(CARS)) for (const { s } of parts({ kind, rig: true })) {
    assert.ok(!('carLamps' in s.uniforms));
    assert.equal(s.fragmentShader, SHADER.fragmentShader);
  }
});

test('lamps light the headlamps and the tail lamps only, at the caller\'s strength', () => {
  for (const kind of Object.keys(CARS)) {
    const lamps = { value: 2 }, lit = parts({ kind, rig: true, lamps }).filter(p => 'carLamps' in p.s.uniforms);
    assert.deepEqual(lit.map(p => p.key).sort(), ['car-rig-head', 'car-rig-tail']);
    for (const { s } of lit) {
      assert.equal(s.uniforms.carLamps, lamps);
      assert.match(s.fragmentShader, /totalEmissiveRadiance \+=/);
      assert.match(s.vertexShader, /rigPlace/);
    }
  }
});

/** The attributes of a car's body mesh, and the triangles of the whole car. */
const built = o => {
  const list = makeCar(x => x, o).group.children.map(m => m.geometry);
  return { list, count: list.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0) };
};

test('the curved body keeps the size and the triangle budget', () => {
  for (const [kind, { L, W, H }] of Object.entries(CAR)) for (const far of [false, true]) {
    const { list, count } = built({ kind, far, round: true });
    assert.ok(count < (far ? 2000 : 6000), `${kind}, far ${far}: ${count} triangles`);
    const { position: p } = list[0].attributes, reach = [0, 0, 0];
    for (let i = 0; i < p.count; i++) [p.getX(i), p.getY(i), p.getZ(i)].forEach((v, a) => { reach[a] = Math.max(reach[a], Math.abs(v)); });
    assert.ok(Math.abs(reach[0] - L / 2) < 0.05, `${kind} length`);
    assert.ok(Math.abs(reach[1] - H) < 0.05, `${kind} height`);
    // The mirrors stand out past the sides.
    assert.ok(reach[2] >= W / 2 - 0.02 && reach[2] < W / 2 + 0.2, `${kind} width`);
  }
});

test('the curved body has no broken point, and its faces look out', () => {
  for (const kind of Object.keys(CARS)) for (const far of [false, true]) {
    const { list } = built({ kind, far, round: true });
    for (const g of list) for (const { array } of Object.values(g.attributes)) assert.ok(array.every(Number.isFinite), `${kind}, far ${far}`);
    const { position: { array: p }, normal: { array: n } } = list[0].attributes;
    let wrong = 0;
    for (let t = 0; t < p.length; t += 9) {
      const u = [0, 1, 2].map(i => p[t + 3 + i] - p[t + i]), v = [0, 1, 2].map(i => p[t + 6 + i] - p[t + i]);
      const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], area = Math.hypot(...f) / 2;
      // A sliver at an arch stands across the side. It has no clear direction.
      if (area > 0.001 && [0, 1, 2].every(k => f[0] * n[t + 3 * k] + f[1] * n[t + 3 * k + 1] + f[2] * n[t + 3 * k + 2] < -0.3 * 2 * area)) wrong++;
    }
    assert.equal(wrong, 0, `${kind}, far ${far}`);
  }
});

test('lamps need the rig', () => assert.throws(() => makeCar(x => x, { lamps: { value: 1 } }), RangeError));
