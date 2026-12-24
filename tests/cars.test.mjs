import test from 'node:test';
import assert from 'node:assert/strict';

// The contact patch paints a canvas; here it paints nothing.
globalThis.document ??= { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), setTransform() {}, fillRect() {} }) }) };
const { CARS, makeCar } = await import('../shared/vehicles/car.ts');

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

test('lamps need the rig', () => assert.throws(() => makeCar(x => x, { lamps: { value: 1 } }), RangeError));
