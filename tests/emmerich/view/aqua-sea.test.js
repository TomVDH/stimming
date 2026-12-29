import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { StackNode } from 'three/webgpu';
import { setCurrentStack } from 'three/tsl';
import * as THREE from 'three/webgpu';
import { float } from 'three/tsl';
import { seaDefaults, toNodes, createSeaFx, seaFx, LAMPS, sonarAt, waterFx, seaLip, waterline, seaLipIn, sonarEdge, sonarGrad, createSeaMaterial, createWallMaterial } from '../../../emmerich/src/view/aqua/sea.js';

const src = (f) => readFileSync(new URL(`../../../emmerich/src/view/aqua/${f}`, import.meta.url), 'utf8');

// Host-optional uniforms: the sea builds their code only when the host defines them.
const HOST_OPTIONAL = ['uMoon', 'uStarSea', 'uDrizzle', 'uRogue', 'uRogueK', 'uRogueP', 'uSlick', 'uShadowTex2', 'uShadowMat2', 'uShadeK2', 'uFire', 'uFireC'];

test('seaDefaults covers every uniform the sea shaders read', () => {
  const keys = new Set(Object.keys(seaDefaults()));
  // boxfog.js reads the same table through boxFogFactor(U).
  const read = new Set([...(src('sea.js') + src('boxfog.js')).matchAll(/\bU\.(u[A-Z]\w*)/g)].map((m) => m[1]));
  assert.ok(read.size > 90, `found only ${read.size} reads`);
  const missing = [...read].filter((k) => !keys.has(k) && !HOST_OPTIONAL.includes(k));
  assert.deepEqual(missing, []);
});

test('seaDefaults leaves the host-optional uniforms out', () => {
  // A default host, as the Toy, so skips the moon, stars, drizzle and rogue code.
  const keys = Object.keys(seaDefaults());
  assert.deepEqual(HOST_OPTIONAL.filter((k) => keys.includes(k)), []);
});

test('seaDefaults is a plain table of fresh values', () => {
  const a = seaDefaults(), b = seaDefaults();
  for (const [k, e] of Object.entries(a)) assert.ok('value' in e, k);
  assert.notEqual(a.uSun.value, b.uSun.value);
  a.uLambda.value = 9;
  assert.equal(b.uLambda.value, 1.1);
  // Every entry becomes a node that keeps .value.
  const U = toNodes(a);
  assert.equal(U.uLambda.value, 9);
  assert.equal(Object.keys(U).length, Object.keys(a).length);
});

test('each sea fx is its own; the old names point into the default', () => {
  const a = createSeaFx(), b = createSeaFx();
  assert.notEqual(a.sonarAt, b.sonarAt);
  assert.equal(a.lamps.length, 14);
  assert.equal(LAMPS, seaFx.lamps);
  assert.equal(sonarAt, seaFx.sonarAt);
  assert.equal(waterFx, seaFx.waterFx);
  assert.equal(seaLip, seaFx.seaLip);
  assert.equal(waterline, seaFx.waterline);
  // The lip band and two-tone sonar live in each fx too.
  assert.equal(seaLipIn, seaFx.seaLipIn);
  assert.equal(sonarEdge, seaFx.sonarEdge);
  assert.equal(sonarGrad, seaFx.sonarGrad);
  for (const k of ['seaLipIn', 'sonarEdge', 'sonarGrad']) assert.notEqual(a[k], b[k], k);
});

test('the sea material keeps the fx it was built with', () => {
  const U = toNodes(seaDefaults()), fx = createSeaFx();
  assert.equal(createSeaMaterial(U, { fx, slice: false }).userData.seaFx, fx);
  assert.equal(createSeaMaterial(U).userData.seaFx, seaFx);
});

test('every seaDefaults table shares one fallback sky cube', () => {
  assert.equal(seaDefaults().uEnv.value, seaDefaults().uEnv.value);
});

// The Loop nodes a material's colour graph builds, as "start-end" labels.
// Each Fn and If body runs once in a scratch stack; a body that needs a real builder stops there.
const loopsOf = (mat) => graphOf(mat).loops;
// The loops and every node of a material's colour graph.
function graphOf(mat) {
  const out = [], seen = new Set();
  const run = (fn, args) => {
    const st = new StackNode();
    setCurrentStack(st);
    try { const r = fn(args); if (r?.isNode) walk(r); } catch { /* the body needs a real builder */ } finally { setCurrentStack(null); }
    walk(st);
  };
  const walk = (n) => {
    if (!n?.isNode || seen.has(n)) return;
    seen.add(n);
    if (n.type === 'LoopNode') out.push(`${n.params[0].start}-${n.params[0].end}`);
    if (n.isShaderCallNodeInternal) run(n.shaderNode.jsFunc, n.rawInputs);
    else if (n.jsFunc) run(n.jsFunc, []);
    for (const c of n.getChildren()) walk(c);
    if (n.params) for (const p of n.params) if (typeof p === 'function') run(p, { i: n });
  };
  // TSL warns about the scratch builds; the test hides it.
  const warn = console.warn, error = console.error;
  console.warn = console.error = () => {};
  try { walk(mat.colorNode); } finally { console.warn = warn; console.error = error; }
  return { loops: out.sort(), seen };
}
// True when the graph samples this texture.
const reads = (mat, tex) => [...graphOf(mat).seen].some((n) => n.isTextureNode && n.value === tex);

test('slice: false leaves the through-water trace loops out of the shader', () => {
  const U = toNodes(seaDefaults());
  const slice = loopsOf(createSeaMaterial(U, { slice: true })), open = loopsOf(createSeaMaterial(U, { slice: false }));
  // The trace marches 24 steps and the shafts 48; both live in the slice only.
  assert.ok(slice.includes('1-25') && slice.includes('0-48'), slice.join());
  assert.ok(!open.includes('1-25') && !open.includes('0-48'), open.join());
});

test('boxFog: false leaves the fog raymarch out of the shader', () => {
  const U = toNodes(seaDefaults());
  assert.ok(loopsOf(createSeaMaterial(U, { slice: false })).includes('0-32'));
  assert.deepEqual(loopsOf(createSeaMaterial(U, { slice: false, boxFog: false })), []);
});

test('every seaDefaults table shares its 1 x 1 stand-in textures', () => {
  const a = seaDefaults(), b = seaDefaults();
  assert.equal(a.uRipple.value, b.uRipple.value);
  assert.equal(a.uT0.value, b.uT0.value);
});

test('the host wall keeps the trace but drops the fish target', () => {
  const U = toNodes(seaDefaults());
  U.uFishTex.value = new THREE.DataTexture(new Float32Array(4), 1, 1);
  const bench = createWallMaterial(U), host = createWallMaterial(U, { base: () => float(0), bed: () => float(-40), bottom: float(-40) });
  for (const m of [bench, host]) {
    const loops = loopsOf(m);
    assert.ok(loops.includes('1-25') && loops.includes('0-48'), loops.join());
  }
  assert.ok(reads(bench, U.uFishTex.value));
  assert.ok(!reads(host, U.uFishTex.value));
});

test('the optional moon, stars and drizzle reach the shader only when the host defines them', () => {
  const plain = seaDefaults();
  const host = toNodes(Object.assign(seaDefaults(), { uMoon: { value: new THREE.Vector3(0, 0.4, 1) }, uStarSea: { value: 0 }, uDrizzle: { value: 0 } }));
  const uses = (mat, u) => graphOf(mat).seen.has(u);
  const withAll = createSeaMaterial(host, { slice: false });
  for (const k of ['uMoon', 'uStarSea', 'uDrizzle']) assert.ok(uses(withAll, host[k]), k);
  // The default table has no such nodes, so the graph grows none.
  const bare = graphOf(createSeaMaterial(toNodes(plain), { slice: false })).seen.size;
  assert.ok(graphOf(withAll).seen.size > bare);
});
