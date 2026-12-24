import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  WATER_MODES, resolveWaterMode, liteFallback, BIND, SPECTRUM, AQUA_DEFAULTS, tuneShape, applyLook, spectrumTweak, fromBench, isBenchJSON, BAKE_OF,
} from '../emmerich/src/view/aqua/toylook.ts';
import { AQUA_ROWS } from '../emmerich/src/view/aqua/aquarows.ts';
import { SEA_STATES } from '../emmerich/src/view/aqua/toywater.ts';
import { seaDefaults, createSeaFx } from '../emmerich/src/view/aqua/sea.ts';
import { PRESETS, modesAll, gpuLayout, depthFactor } from '../emmerich/src/view/aqua/spectrum.ts';
import { remorph, morphOf, morphWeight, settle, TWEAK_S, MORPH_S } from '../emmerich/src/view/aqua/seamorph.ts';
import defaults from '../emmerich/src/config/defaults.json' with { type: 'json' };
import { SETTINGS, byKey, baseOf, parseSettings, forWaterMode, exportSettings, visible, flatten } from '../emmerich/src/ui/settings.ts';
import { packWater } from '../emmerich/src/view/waterpack.ts';

test('the URL beats the saved mode, which beats the page default', () => {
  assert.equal(resolveWaterMode({ query: 'lite', saved: 'new', page: 'classic' }), 'lite');
  assert.equal(resolveWaterMode({ query: null, saved: 'new', page: 'classic' }), 'new');
  assert.equal(resolveWaterMode({ query: 'bogus', saved: null, page: 'new' }), 'new');
  assert.equal(resolveWaterMode({}), 'classic');
  assert.deepEqual(WATER_MODES, ['classic', 'lite', 'new']);
});

test('index.html defaults to Classic; a page default sets the base mode', () => {
  assert.equal(baseOf(defaults)['water.mode'], 'classic');
  assert.equal(baseOf(defaults, { page: 'new' })['water.mode'], 'new');
});

test('New Lite without bakes runs as New and says so', () => {
  assert.deepEqual(liteFallback('lite', true), { mode: 'lite', note: '' });
  const f = liteFallback('lite', false);
  assert.equal(f.mode, 'new');
  assert.ok(f.note.length > 0);
  assert.deepEqual(liteFallback('classic', false), { mode: 'classic', note: '' });
});

test('every sea state names its bake, and the bake is its spectrum', () => {
  for (const [name, bake] of Object.entries(BAKE_OF)) assert.equal(SEA_STATES[name].spectrum, bake, name);
  assert.equal(BAKE_OF.regular, 'groups');
  assert.equal(BAKE_OF.stormy, 'rough');
});

test('every bound row names a real sea uniform or waterFx uniform', () => {
  const U = seaDefaults(), fx = createSeaFx().waterFx, shape = SEA_STATES.regular;
  for (const [id, b] of Object.entries(BIND)) {
    if (b.u) assert.ok(b.u in U, `${id}: ${b.u}`);
    else if (b.fx) assert.ok(b.fx in fx, `${id}: ${b.fx}`);
    else if (b.shape) assert.ok(b.shape in shape, `${id}: ${b.shape}`);
    else assert.ok(b.micro, id);
  }
});

test('the schema gives the Toy every bound row once, in range, and no slice rows', () => {
  const rows = AQUA_ROWS;
  const ids = rows.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of [...Object.keys(BIND), ...Object.keys(SPECTRUM)]) assert.ok(ids.includes(id), id);
  for (const r of rows) {
    const v = AQUA_DEFAULTS[r.id];
    assert.ok(v >= r.min && v <= r.max, `${r.id} = ${v} outside ${r.min}..${r.max}`);
    assert.ok(r.label.length <= 14, r.label);
  }
  for (const id of ['seeThru', 'refract', 'uwTint', 'waterline', 'cHull', 'wakeBreak', 'spray', 'patScale']) assert.ok(!ids.includes(id), id);
});

test('shape rows at their Regular value leave every sea state as tuned', () => {
  const look = { ...AQUA_DEFAULTS };
  for (const [name, s] of Object.entries(SEA_STATES)) assert.deepEqual(tuneShape(s, look, SEA_STATES.regular), s, name);
});

test('shape rows scale, or shift, every sea state alike', () => {
  const look = { ...AQUA_DEFAULTS, elev: 3.2, sharp: 0.9, amp1: 1.4 };
  const calm = tuneShape(SEA_STATES.calm, look, SEA_STATES.regular);
  assert.equal(calm.elev, SEA_STATES.calm.elev * 2);
  assert.ok(Math.abs(calm.sharp - (SEA_STATES.calm.sharp + 0.5)) < 1e-9);
  assert.equal(calm.amp[1], SEA_STATES.calm.amp[1] * 2);
  const reg = tuneShape(SEA_STATES.regular, look, SEA_STATES.regular);
  assert.equal(reg.elev, 3.2);
});

test('applyLook writes the rows into the uniforms through the binding', () => {
  const U = Object.fromEntries(Object.entries(seaDefaults()).map(([k, v]) => [k, { value: v.value }]));
  const fx = createSeaFx().waterFx;
  applyLook(U, fx, { clarity: 3, cMaster: 0.4, micro: -0.5, elev: 9 });
  assert.equal(U.uClarity.value, 3);
  assert.equal(fx.cMaster.value, 0.4);
  assert.equal(U.uMicro.value, 0);
  assert.equal(U.uSmooth.value, 0.5);
  // Shape rows apply through the sea state each frame, not here.
  assert.equal(U.uElev.value, 1);
});

test('the spectrum rows map onto the bench tweak names', () => {
  assert.deepEqual(spectrumTweak({ gpuWind: 9, gpuFetch: 50, gpuSpread: 2, gpuGamma: 1.5, gpuDamp: 0.3, gpuDepth: 20, clarity: 1 }),
    { wind: 9, fetch: 50, spread: 2, gamma: 1.5, damp: 0.3, depth: 20 });
});

test('depth damps long waves only, and 0 is deep water', () => {
  assert.equal(depthFactor(0.5, 0), 1);
  assert.ok(depthFactor(0.3, 5) < 0.2);
  assert.equal(depthFactor(3, 50), 1);
  const M = 32, layout = gpuLayout(64).map((c) => ({ ...c, M }));
  const deep = modesAll('groups', layout, {}), shallow = modesAll('groups', layout, { depth: 8 });
  const energy = (md) => md.spec.reduce((s, v) => s + v * v, 0);
  assert.ok(energy(shallow[0]) < energy(deep[0]));
  assert.ok(PRESETS.groups);
});

test('a slider morph runs TWEAK_S, then settles at MORPH_S again', () => {
  const M = remorph(morphOf('calm'), 'calm', 0);
  assert.equal(M.to, 'calm');
  assert.equal(morphWeight(M, TWEAK_S * 500), 0.5);
  const done = settle(M, TWEAK_S * 1000);
  assert.equal(done.to, null);
  assert.equal(done.s, MORPH_S);
});

test('rows of other water modes hide, and Copy JSON leaves them out', () => {
  const base = baseOf(defaults);
  const now = (m) => ({ ...base, 'water.mode': m });
  assert.equal(visible(byKey['water.swell'], now('classic')), true);
  assert.equal(visible(byKey['water.swell'], now('new')), false);
  assert.equal(visible(byKey['aqua.clarity'], now('lite')), true);
  assert.equal(visible(byKey['aqua.gpuWind'], now('lite')), false);
  assert.equal(visible(byKey['aqua.gpuWind'], now('new')), true);
  assert.equal(visible(byKey['water.palette'], now('lite')), true);
  const lite = forWaterMode(base, 'lite');
  assert.ok('aqua.clarity' in lite && !('aqua.gpuWind' in lite) && !('water.swell' in lite) && 'water.palette' in lite && 'water.mode' in lite);
  const classic = forWaterMode(base, 'classic');
  assert.ok(!Object.keys(classic).some((k) => k.startsWith('aqua.')) && 'water.swell' in classic);
});

test('an Aqua-mode Copy uses the bench water.* names and round-trips', () => {
  const base = baseOf(defaults);
  const out = exportSettings({ ...base, 'aqua.glint': 4, 'aqua.clarity': 2.2, 'aqua.amp0': 1.5 }, 'new');
  assert.equal(out.water.mode, 'new');
  assert.equal(out.water.glint, 4);
  assert.equal(out.water.clarity, 2.2);
  assert.equal(out.water.swell, 1.5);
  assert.ok(!('glint' in out.aqua) && !('clarity' in out.aqua) && 'crestFoam' in out.aqua && 'gpuWind' in out.aqua);
  const back = parseSettings(JSON.stringify(out));
  assert.equal(back['aqua.glint'], 4);
  assert.equal(back['aqua.clarity'], 2.2);
  assert.equal(back['aqua.amp0'], 1.5);
  assert.equal(Object.keys(back).at(-1), 'water.mode');
  for (const k of Object.keys(back)) assert.ok(byKey[k], k);
});

test('a Classic Copy keeps the Toy water.* knobs and names its mode', () => {
  const base = baseOf(defaults);
  const out = exportSettings({ ...base, 'water.clarity': 2 }, 'classic');
  assert.equal(out.water.mode, 'classic');
  assert.equal(out.water.clarity, 2);
  assert.ok(!('aqua' in out));
  assert.equal(parseSettings(JSON.stringify(out))['water.clarity'], 2);
});

test('a changes-only Copy still names its water mode', () => {
  assert.deepEqual(exportSettings({}, 'lite'), { water: { mode: 'lite' } });
});

test('packWater with flow false writes height and depth only', () => {
  const n = 2, f = { n, d: new Float32Array([1, 0, 2, 3]), bed: new Float32Array([-1, -2, -3, -4]), qx: new Float32Array((n + 1) * n).fill(1), qz: new Float32Array(n * (n + 1)).fill(1) };
  const full = packWater(f), lean = packWater(f, undefined, 0, n - 1, false);
  for (let i = 0; i < n * n; i++) {
    assert.equal(lean[i * 4], full[i * 4]);
    assert.equal(lean[i * 4 + 1], full[i * 4 + 1]);
    assert.equal(lean[i * 4 + 2], 0);
    assert.equal(lean[i * 4 + 3], 0);
  }
  assert.notEqual(full[2], 0);
});

test('a bench Copy JSON loads: water.* names Aqua rows, aqua.weather the sea state', () => {
  const bench = { water: { palette: 'atlantic', clarity: 2.5, swell: 1.1, ripples: 0.3, spray: 1.5 }, quality: { tier: 'max', gfx: {} }, aqua: { weather: 'stormy', mode: 'slice', glint: 5, boatSize: 3 }, toggles: { sky: true } };
  assert.ok(isBenchJSON(bench));
  assert.ok(!isBenchJSON({ water: { mode: 'new' }, aqua: {} }));
  const flat = parseSettings(JSON.stringify(bench));
  assert.equal(flat['aqua.clarity'], 2.5);
  assert.equal(flat['aqua.amp0'], 1.1);
  assert.equal(flat['aqua.micro'], 0.3);
  assert.equal(flat['aqua.glint'], 5);
  assert.equal(flat['water.palette'], 'atlantic');
  assert.equal(flat['water.seaState'], 'stormy');
  assert.equal(flat['water.spray'], 1.5);
  assert.equal(flat['quality.tier'], 'max');
  assert.ok(!('water.clarity' in flat) && !('aqua.boatSize' in flat));
  assert.deepEqual(fromBench(flatten({ water: { glow: 1 } })), { 'aqua.glow': 1 });
});

test('every Aqua row default sits in defaults or the Aqua table', () => {
  const base = baseOf(defaults);
  for (const s of SETTINGS) assert.ok(s.key in base, s.key);
});
