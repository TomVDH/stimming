// Scramble crossing: the Ginza junction yields its six crossings, cut to the kerbs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Surface, toKerbs } from '../scramble/src/city/surface.ts';
import { findCrossings } from '../scramble/src/crowd/junction.ts';

const site = JSON.parse(readFileSync(new URL('../scramble/sites/ginza.json', import.meta.url), 'utf8'));
const surface = new Surface();
for (const r of site.roads) {
  const p = [];
  for (let i = 1; i + 1 < r.length; i += 2) p.push([r[i] * site.unit, r[i + 1] * site.unit]);
  surface.add(p, r[0] * site.unit / 2);
}

test('Ginza has four side crossings and two diagonals', () => {
  const c = findCrossings(site, surface);
  assert.equal(c.length, 6);
  for (const k of c) assert.ok(k.len > 10 && k.len < 50, `length ${k.len}`);
});

test('each crossing end sits at the road edge', () => {
  for (const k of findCrossings(site, surface)) {
    for (const [e, s] of [[k.a, -1], [k.b, 1]]) {
      assert.ok(surface.has(e[0], e[1]), 'end is on the road');
      assert.ok(!surface.has(e[0] + s * k.dx * 0.6, e[1] + s * k.dz * 0.6), 'just past the end is off the road');
    }
  }
});

test('toKerbs stops at the edge and never runs past the cap', () => {
  const s = new Surface();
  s.add([[-10, 0], [10, 0]], 5);
  const out = toKerbs([[0, -2], [0, 2]], s, 8);
  assert.ok(Math.abs(out[0][1] + 5) < 0.3 && Math.abs(out[1][1] - 5) < 0.3);
});

test('Shibuya: five sides and one diagonal, each piece of zebra once', async () => {
  const { junctionCentre, layout } = await import('../scramble/src/crowd/junction.ts');
  const sh = JSON.parse(readFileSync(new URL('../scramble/sites/shibuya.json', import.meta.url), 'utf8'));
  const s = new Surface();
  for (const r of sh.roads) {
    const p = [];
    for (let i = 1; i + 1 < r.length; i += 2) p.push([r[i] * sh.unit, r[i + 1] * sh.unit]);
    s.add(p, r[0] * sh.unit / 2);
  }
  const c = findCrossings(sh, s), L = layout(c, junctionCentre(sh));
  assert.equal(L.sides.length, 5);
  assert.equal(L.diags.length, 1);
  assert.ok(c[L.diags[0]].len > 15, 'the diagonal spans the junction');
});

test('arm zebras: Ginza and Shibuya need none; Causeway Bay gets square ones west and east', async () => {
  const { findCrossings, surfaceOf, withArmZebras } = await import('../scramble/src/crowd/junction.ts');
  const load = id => JSON.parse(readFileSync(new URL(`../scramble/sites/${id}.json`, import.meta.url), 'utf8'));
  for (const id of ['ginza', 'shibuya']) {
    const s = load(id), f = withArmZebras(s);
    assert.equal(findCrossings(f, surfaceOf(f)).length, findCrossings(s, surfaceOf(s)).length, id);
  }
  const cw = withArmZebras(load('causeway')), cs = findCrossings(cw, surfaceOf(cw));
  assert.equal(cs.length, 2);
  // Both span the tram road, one each side of the centre, close to north-south.
  const mids = cs.map(k => (k.a[0] + k.b[0]) / 2).sort((a, b) => a - b);
  assert.ok(mids[0] < 0 && mids[1] > 10, `middles ${mids}`);
  for (const k of cs) {
    assert.ok(k.len > 18 && k.len < 30, `length ${k.len}`);
    assert.ok(Math.abs(k.dz) > 0.9, 'square to the road');
  }
});

test('Antwerp: four hand-placed zebras, each cut to its kerbs', async () => {
  const { findCrossings, junctionCentre, surfaceOf, withArmZebras } = await import('../scramble/src/crowd/junction.ts');
  const raw = JSON.parse(readFileSync(new URL('../scramble/sites/antwerp.json', import.meta.url), 'utf8'));
  const site = withArmZebras(raw), sf = surfaceOf(site), cs = findCrossings(site, sf);
  assert.deepEqual(junctionCentre(site), [-8, -8]);
  assert.equal(cs.length, 4);
  for (const k of cs) {
    assert.ok(k.len > 5 && k.len < 40, `length ${k.len}`);
    for (const [e, s] of [[k.a, -1], [k.b, 1]]) assert.ok(!sf.has(e[0] + s * k.dx * 0.6, e[1] + s * k.dz * 0.6), 'just past the end is off the road');
  }
});

for (const [id, n] of [['brussels', 4], ['ghent', 5]]) test(`${id}: ${n} hand-placed zebras, one per arm, and cars both ways`, async () => {
  const J = await import('../scramble/src/crowd/junction.ts');
  const { findLanes } = await import('../scramble/src/traffic/lanes.ts');
  const { keepSide } = await import('../scramble/src/city/site.ts');
  const site = J.withArmZebras(JSON.parse(readFileSync(new URL(`../scramble/sites/${id}.json`, import.meta.url), 'utf8')));
  const sf = J.surfaceOf(site), cs = J.findCrossings(site, sf), plan = J.layout(cs, J.junctionCentre(site));
  assert.equal(cs.length, n);
  assert.equal(plan.diags.length, 0);
  assert.deepEqual([...new Set(plan.sides.map(s => s.group))].sort(), [0, 1]);
  const lanes = findLanes(cs, plan, sf, keepSide(site));
  assert.ok(lanes.some(l => l.group === 0) && lanes.some(l => l.group === 1), 'lanes on both axes');
});

test('Liège: zebra nodes bake to lines, the box is patched, and a bent route carries cars', async () => {
  const J = await import('../scramble/src/crowd/junction.ts');
  const { findLanes } = await import('../scramble/src/traffic/lanes.ts');
  const { keepSide } = await import('../scramble/src/city/site.ts');
  const raw = JSON.parse(readFileSync(new URL('../scramble/sites/liege.json', import.meta.url), 'utf8'));
  assert.ok(raw.cross.length > 30, `zebras ${raw.cross.length}`);
  const site = J.withArmZebras(raw), sf = J.surfaceOf(site);
  assert.ok(sf.has(0, -1), 'the junction box is road');
  const cs = J.findCrossings(site, sf), plan = J.layout(cs, J.junctionCentre(site));
  assert.equal(cs.length, 3);
  assert.ok(findLanes(cs, plan, sf, keepSide(site)).length >= 2);
});
