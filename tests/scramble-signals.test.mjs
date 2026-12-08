// Scramble crossing: the signal cycle and the Ginza junction plan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Surface } from '../scramble/src/city/surface.ts';
import { findCrossings, layout } from '../scramble/src/crowd/junction.ts';
import { Cycle, CYCLE, lightsAt, WAIT } from '../scramble/src/crowd/cycle.ts';

const site = JSON.parse(readFileSync(new URL('../scramble/sites/ginza.json', import.meta.url), 'utf8'));
const surface = new Surface();
for (const r of site.roads) {
  const p = [];
  for (let i = 1; i + 1 < r.length; i += 2) p.push([r[i] * site.unit, r[i + 1] * site.unit]);
  surface.add(p, r[0] * site.unit / 2);
}

test('Ginza has four sides in two groups and two diagonals', () => {
  const L = layout(findCrossings(site, surface));
  assert.equal(L.sides.length, 4);
  assert.equal(L.diags.length, 2);
  assert.deepEqual(L.sides.map(s => s.group).sort(), [0, 0, 1, 1]);
  for (const s of L.sides) assert.ok(Math.abs(Math.hypot(s.ox, s.oz) - 1) < 1e-6);
});

test('cars never have a green while walkers do, and never both axes at once', () => {
  for (let t = 0; t < WAIT; t += 0.05) {
    const l = lightsAt('wait', t);
    assert.equal(l.walk, 'red');
    assert.ok(!(l.cars[0] !== 'red' && l.cars[1] !== 'red'), `t ${t}`);
  }
  for (let t = 0; t < CYCLE.walk; t += 0.05) assert.deepEqual(lightsAt('walk', t).cars, ['red', 'red']);
});

test('the walk light flashes only in its last seconds', () => {
  assert.equal(lightsAt('walk', 0).walk, 'green');
  assert.equal(lightsAt('walk', CYCLE.walk - 1).walk, 'flash');
  assert.equal(lightsAt('walk', CYCLE.walk - CYCLE.flash - 0.1).walk, 'green');
});

test('each axis gets its green in the wait', () => {
  const seen = [false, false];
  for (let t = 0; t < WAIT; t += 0.05) lightsAt('wait', t).cars.forEach((c, i) => { if (c === 'green') seen[i] = true; });
  assert.deepEqual(seen, [true, true]);
});

test('the cycle calls go once per wait', () => {
  let go = 0;
  const c = new Cycle({ gather() {}, go() { go++; }, step() {}, hurry: false });
  for (let t = 0; t < WAIT + CYCLE.walk + 0.5; t += 1 / 30) c.step(1 / 30);
  assert.equal(go, 1);
  assert.equal(c.phase, 'wait');
});

test('Ginza car lanes stay on the road and stop before the zebra', async () => {
  const { findLanes } = await import('../scramble/src/traffic/lanes.ts');
  const cs = findCrossings(site, surface);
  const lanes = findLanes(cs, layout(cs), surface);
  assert.ok(lanes.length >= 4, `lanes ${lanes.length}`);
  for (const l of lanes) {
    assert.ok(l.stop > 20 && l.stop < l.len - 20);
    for (let s = 0; s <= l.len; s += 1) {
      let k = 0;
      while (k < 2 && l.at[k + 1] < s) k++;
      const t = (s - l.at[k]) / (l.at[k + 1] - l.at[k] || 1);
      const x = l.pts[2 * k] + (l.pts[2 * k + 2] - l.pts[2 * k]) * t, z = l.pts[2 * k + 1] + (l.pts[2 * k + 3] - l.pts[2 * k + 1]) * t;
      assert.ok(surface.has(x, z), `off the road at ${s.toFixed(0)} of ${l.len.toFixed(0)}`);
    }
  }
});

test('Ximending keeps right: every lane runs on the other side from Ginza\'s', async () => {
  const J = await import('../scramble/src/crowd/junction.ts');
  const { findLanes } = await import('../scramble/src/traffic/lanes.ts');
  const { keepSide } = await import('../scramble/src/city/site.ts');
  // 1 when the lane's stop point lies left of its zebra's middle, as the driver sees it.
  const sides = id => {
    const site = J.withArmZebras(JSON.parse(readFileSync(new URL(`../scramble/sites/${id}.json`, import.meta.url), 'utf8')));
    const sf = J.surfaceOf(site), cs = J.findCrossings(site, sf), lanes = findLanes(cs, J.layout(cs, J.junctionCentre(site)), sf, keepSide(site));
    assert.ok(lanes.length > 3, `${id} lanes ${lanes.length}`);
    return lanes.map(l => {
      const p = l.pts, hx = p[2] - p[0], hz = p[3] - p[1];
      const m = cs.map(c => [(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2]).sort((a, b) => Math.hypot(a[0] - p[2], a[1] - p[3]) - Math.hypot(b[0] - p[2], b[1] - p[3]))[0];
      return Math.sign((p[2] - m[0]) * hz - (p[3] - m[1]) * hx);
    });
  };
  assert.equal(keepSide({ id: 'ximen' }), -1);
  assert.ok(sides('ginza').every(s => s === 1), 'Ginza keeps left');
  assert.ok(sides('ximen').every(s => s === -1), 'Ximending keeps right');
});
