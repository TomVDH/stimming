// Tests for shared/lens-styles.ts, shared/lenslights.ts and Film's glass option. Run `npm run build` first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLARE_KEYS, LENS_LIGHTS, LENS_RANGE } from '../shared/lens-fx.js';
import { FIRST_STYLE, FLARE_PARTS, lensLights, lightFlare } from '../shared/lenslights.js';
import { GLASS_KEYS, GROUPS, LENS_STYLES, lensStyle } from '../shared/lens-styles.js';
import { FX_PRESETS, fxJson } from '../shared/fx-presets.js';
import { flareRows } from '../shared/film-dev.js';

const at = { x: 0.5, y: 0.5 };
/** A Film that keeps the lights it gets. */
const host = () => { const h = { lights: [], setLight(l) { h.lights = l.map(x => ({ ...x, at: [...x.at], col: [...x.col] })); } }; return h; };
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

test('every style has an id, every flare key, and values in range', () => {
  assert.equal(Object.keys(LENS_STYLES).length, Object.values(GROUPS).flat().length);
  for (const [id, s] of Object.entries(LENS_STYLES)) {
    assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.deepEqual(Object.keys(s.values).sort(), [...FLARE_KEYS].sort(), id);
    for (const [k, x] of Object.entries({ ...s.values, ...s.glass })) if (LENS_RANGE[k]) assert.ok(x >= LENS_RANGE[k][0] && x <= LENS_RANGE[k][1], `${id} ${k} ${x}`);
    assert.deepEqual(Object.keys(s.glass).sort(), [...GLASS_KEYS].sort(), id);
    assert.ok(s.glass.lens > 0, `${id} has a lens`);
  }
  assert.throws(() => lensStyle('no-such-style'), /no-such-style/);
});

test('coated-prime keeps the numbers of the Lens card', () => {
  const { values: v, glass: g } = lensStyle('coated-prime');
  assert.deepEqual([v.flare, v.ghost, v.ghostSize, v.ghostGap, v.ghostCa, v.veil, v.star], [1, 1.25, 0.95, 1.35, 0.8, 0.23, 0]);
  assert.deepEqual([g.lens, g.lensK, g.coatNm, g.coatVar, g.stop], [4, 0.35, 350, 60, 0.5]);
});

test('a light takes its style, then FX_PRESETS over it', () => {
  FX_PRESETS.__l = { flares: { sun: { style: 'sunstar', size: 0.5, veil: 1 }, bad: { style: 'nothing', ghost: 99 } } };
  const sun = lightFlare('__l', 'sun'), bad = lightFlare('__l', 'bad'), none = lightFlare('__l', 'none');
  delete FX_PRESETS.__l;
  assert.deepEqual([sun.style, sun.size, sun.veil, sun.star], ['sunstar', 0.5, 1, lensStyle('sunstar').values.star]);
  // An unknown style keeps the first one; an amount stays in range.
  assert.deepEqual([bad.style, bad.ghost], [FIRST_STYLE, LENS_RANGE.ghost[1]]);
  assert.deepEqual([none.style, none.size], [FIRST_STYLE, 1]);
});

test('one look stands until a value changes', () => {
  const h = host(), f = lensLights(h, '__none'), look = () => { f.put('a', at, { k: 1 }); f.done(0); return h.lights[0].look; };
  const first = look();
  assert.equal(look(), first);
  assert.ok(Object.isFrozen(first));
  assert.equal(f.tune('a', { veil: 1 }).veil, 1);
  assert.notEqual(look(), first);
  assert.equal(look().veil, 1);
  // A new style brings its own parts and keeps the size.
  f.tune('a', { size: 0.3 });
  const v = f.tune('a', { style: 'sunstar' });
  assert.deepEqual([v.style, v.size, v.veil], ['sunstar', 0.3, lensStyle('sunstar').values.veil]);
});

test('five lights keep the brightest four, in any order', () => {
  const h = host(), f = lensLights(() => h, '__none');
  for (const k of [1, 5, 2, 4, 3]) f.put(`l${k}`, at, { k });
  f.done(0);
  assert.equal(h.lights.length, LENS_LIGHTS);
  assert.ok(!h.lights.some(l => l.k === 1));
  assert.equal(h.lights[0].k, 5);
});

test('the last place fades as another light reaches it', () => {
  const last = k => { const h = host(), f = lensLights(h, '__none'); for (const x of [9, 8, 7, 2, k]) f.put(`l${x}`, at, { k: x }); f.done(0); return h.lights[3].k; };
  assert.equal(last(1), 2);
  assert.ok(last(1.9) < 0.5);
});

test('a cover eases, and the first frame snaps', () => {
  const h = host(), f = lensLights(h, '__none'), step = (cover, now) => { f.put('a', at, { k: 1, cover }); f.done(now); return h.lights[0]?.k ?? 0; };
  assert.equal(step(1, 1000), 1);
  assert.equal(f.easing, false);
  const one = step(0, 1016);
  assert.ok(one > 0.8 && one < 1);
  assert.equal(f.easing, true);
  let k = one;
  for (let t = 1032; t < 2500; t += 16) { const next = step(0, t); assert.ok(next <= k); k = next; }
  assert.deepEqual([k, f.easing], [0, false]);
});

test('a light not put this frame is gone', () => {
  const h = host(), f = lensLights(h, '__none');
  f.put('a', at, { k: 1 }); f.done(0);
  f.done(16);
  assert.equal(h.lights.length, 0);
});

test('a world point lands on the frame, fades past the edge and dies behind the eye', () => {
  // A 90 degree square camera at the origin that looks along -z.
  const n = 0.1, r = 100, proj = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0];
  const camera = { projectionMatrix: { elements: proj }, matrixWorldInverse: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 1] } };
  const see = (x, y, z) => { const h = host(), f = lensLights(h, '__none'); f.put('a', { x, y, z }, { camera, k: 1 }); f.done(0); return h.lights[0]; };
  // The eye stands at x 1.
  const l = see(1, 2.5, -5);
  near(l.at[0], 0.5); near(l.at[1], 0.75); assert.equal(l.k, 1);
  const edge = see(1 + 5 * 1.1, 0, -5);
  assert.ok(edge.k > 0 && edge.k < 1);
  assert.equal(see(1 + 5 * 1.5, 0, -5), undefined);
  assert.equal(see(1, 0, 5), undefined);
});

test('Copy FX gives back the same flares entry', () => {
  const f = lensLights(null, 'flarestack'), rows = flareRows(f, { pilot: 'Pilot' }, () => null);
  const j = JSON.parse(fxJson('flarestack', rows.map(r => ({ id: r.id, value: r.value, step: r.step })), ['film']));
  assert.deepEqual(j, { flarestack: { flares: { pilot: { ...f.values('pilot') } } } });
  FX_PRESETS.__c = j.flarestack;
  assert.deepEqual(lightFlare('__c', 'pilot'), { ...f.values('pilot') });
  delete FX_PRESETS.__c;
});

test('a new style moves the part rows', () => {
  const f = lensLights(null, '__none'), set = {}, rows = flareRows(f, { sun: 'Sun' }, id => ({ set: v => { set[id] = v; } }));
  rows.find(r => r.id === 'flares.sun.style').onPick('sunstar');
  assert.deepEqual(set, Object.fromEntries(FLARE_PARTS.map(k => [`flares.sun.${k}`, lensStyle('sunstar').values[k]])));
  rows.find(r => r.id === 'flares.sun.size').onInput(0.4);
  assert.equal(f.values('sun').size, 0.4);
});
