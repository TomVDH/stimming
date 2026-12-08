// Planetarium: each world's camera cuts and where they place the eye.
// Run: node --test tests/planetarium-cuts.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CUTS, frameOf, poseOf, spotAt } from '../planetarium/src/view/cuts.ts';
import { WORLDS, axisOf } from '../planetarium/src/world/bodies.ts';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(...a);
const DEG = Math.PI / 180;
const SUN = [-Math.sin(60 * DEG), 0, Math.cos(60 * DEG)];

test('every world has at least two cuts, each id once', () => {
  for (const id of Object.keys(WORLDS)) {
    const cuts = CUTS[id] ?? [];
    assert.ok(cuts.length >= 2, `${id} has ${cuts.length} cuts`);
    assert.equal(new Set(cuts.map(c => c.id)).size, cuts.length);
    for (const c of cuts) assert.ok(c.probe || (c.lens > 0 && c.lens < 120 && c.eye[2] > 1), `${id} ${c.id}`);
  }
});

test('a probe cut only stands on a world whose intro has a posed photo', async () => {
  const src = await import('node:fs').then(fs => fs.readFileSync(new URL('../planetarium/src/view/firstlight.ts', import.meta.url), 'utf8'));
  for (const [id, cuts] of Object.entries(CUTS)) for (const c of cuts.filter(k => k.probe)) {
    assert.match(src, new RegExp(`^  ${id}: \\{[^\\n]*pose: \\{`, 'm'), `${id} has no posed FIRST entry`);
  }
});

test('frameOf: an even frame, r toward the reference in the equator plane', () => {
  const f = frameOf(axisOf(WORLDS.saturn), SUN);
  for (const [a, b] of [[f.n, f.r], [f.n, f.d], [f.r, f.d]]) near(dot(a, b), 0);
  for (const v of [f.n, f.r, f.d]) near(len(v), 1);
  assert.ok(dot(f.r, SUN) > 0);
});

test('spotAt: azimuth from the reference, elevation from the equator plane', () => {
  const f = frameOf(axisOf(WORLDS.earth), SUN);
  near(len(spotAt(f, [37, 21, 4])), 4);
  near(dot(spotAt(f, [0, 0, 1]), f.r), 1);
  near(dot(spotAt(f, [180, 0, 1]), f.r), -1);
  near(dot(spotAt(f, [90, 0, 1]), f.d), 1);
  near(Math.asin(dot(spotAt(f, [50, 30, 1]), f.n)) / DEG, 30, 1e-9);
});

test("poseOf: the centre by default, else a spot or the reference body's place", () => {
  const ax = axisOf(WORLDS.earth);
  assert.deepEqual(poseOf({ id: 'a', label: 'A', eye: [0, 0, 3], lens: 20 }, ax, SUN).at, [0, 0, 0]);
  const at = poseOf({ id: 'b', label: 'B', eye: [0, 0, 3], at: [10, 0, 1], lens: 20 }, ax, SUN).at;
  near(len(at), 1);
  assert.deepEqual(poseOf({ id: 'c', label: 'C', eye: [0, 0, 3], at: 'ref', lens: 20 }, ax, [1, 0, 0], [50, 0, 0]).at, [50, 0, 0]);
});

test('Saturn eclipse: the eye sits in the shadow, behind the planet from the Sun', () => {
  const c = CUTS.saturn.find(k => k.id === 'eclipse');
  const { eye } = poseOf(c, axisOf(WORLDS.saturn), SUN);
  // The eye's offset from the shadow's line is under one radius.
  const along = dot(eye, SUN);
  assert.ok(along < 0);
  assert.ok(Math.sqrt(dot(eye, eye) - along * along) < 1);
});

test('Earthrise: Earth stands just over the Moon\'s horizon', () => {
  const c = CUTS.moon.find(k => k.id === 'earthrise');
  // Earth 221 Moon radii away, a little off the equator plane.
  const ref = [0.3, 0.05, -0.95], d = len(ref), refAt = ref.map(v => v / d * 221);
  const { eye, at } = poseOf(c, axisOf(WORLDS.moon), ref, refAt);
  const up = eye.map(v => v / len(eye)), to = at.map((v, i) => v - eye[i]);
  const rise = Math.asin(dot(up, to) / len(to)) / DEG, dip = Math.acos(1 / len(eye)) / DEG;
  assert.ok(rise + dip > 0 && rise + dip < 5, `Earth stands ${rise + dip} degrees over the horizon`);
});
