import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BENCH } from '../shaderbench/cards.js';
import { defaultValues, startValues } from '../shaderbench/values.js';
import { BURSTS, STUDIES, shotClock } from '../shaderbench/burstshots.js';
import { PLUMES } from '../shaderbench/plumes.js';
import { GALLERIES, pickShot } from '../shaderbench/gasgallery.js';
import { baked, clipSeconds, loadClips } from '../shaderbench/explosionclips.js';
import { EXPLOSION_KINDS, paceOf } from '../shared/explosion-fx.js';

for (const [id, gallery] of Object.entries(GALLERIES)) {
  test(`${id}: each tile has one position, a complete preset and a reset`, () => {
    const card = BENCH[id], pick = card.picks[0];
    const all = Object.values(gallery.collections).flatMap(groups => Object.values(groups).flat());
    assert.deepEqual(all.sort(), Object.keys(gallery.frames).sort());
    assert.deepEqual(all, pick.list.map(([k]) => k).sort());
    const initial = startValues(id);
    assert.equal(initial.kind, id === 'explosion' ? 'desert' : 'column');
    for (const kind of all) {
      const load = pick.loads[kind];
      const reset = defaultValues(card, { ...initial, ...load, kind, lobe: 0 });
      assert.equal(reset.lobe, load.lobe);
      for (const [key, , low, high] of card.knobs) {
        if (['go', 'goes'].includes(key)) continue;
        assert.ok(load[key] >= low && load[key] <= high, `${kind}.${key}`);
      }
      assert.ok(gallery.frames[kind] > 0);
    }
  });
}

test('Original holds the existing kinds. Astra holds the studies and new sequences', () => {
  const { Original, Astra } = GALLERIES.explosion.collections;
  assert.deepEqual(Object.values(Original).flat().sort(), Object.keys(EXPLOSION_KINDS).sort());
  assert.deepEqual(Astra.Studies, Object.keys(STUDIES));
  assert.deepEqual(Object.values(Astra).flat().sort(), [...Object.keys(STUDIES), ...Object.keys(BURSTS)].sort());
  assert.equal(Object.keys(BURSTS).length, 15);
  assert.equal(Object.keys(PLUMES).length, 11);
  for (const file of ['astra', 'bursts', 'plumes']) {
    const sheet = readFileSync(new URL(`../shaderbench/${file}.webp`, import.meta.url));
    assert.equal(sheet.toString('ascii', 8, 12), 'WEBP');
  }
});

test('the source paths differ and each burst shuts off', () => {
  for (const shots of [BURSTS, PLUMES]) {
    const paths = Object.values(shots).map(({ source, path }) => {
      if (source) assert.deepEqual(source(24), {});
      return JSON.stringify(Array.from({ length: 241 }, (_, i) => (source ?? path)(i / 30)));
    });
    assert.equal(new Set(paths).size, paths.length);
  }
});

test('manual shots use the same step for capture, playback and replay', () => {
  const calls = [], vector = () => ({ value: { set: (...v) => calls.push(v) } });
  const ex = {
    G: Object.fromEntries(['uBall', 'uBallK', 'uShape', 'uGround', 'uTube', 'uTubeTop', 'uCrown', 'uFlare'].map(k => [k, vector()])),
    shock: { uExFront: vector(), uExFrontK: vector() }, set() {}, clear() {}, jet() {}, glow() {}, step(dt) { calls.push(dt); },
  };
  const clock = shotClock(ex);
  const v = { ...startValues('explosion'), kind: 'bloom' };
  clock.set(v);
  clock.fire(v);
  clock.tick(1 / 15);
  const tick = calls.splice(0);
  clock.fire(v);
  assert.equal(clock.age, 0);
  clock.step(1 / 30);
  clock.step(1 / 30);
  assert.deepEqual(calls, tick);
  assert.equal(clock.age, 1 / 15);
});

test('local clips default to Baked, missing clips and explicit Live use a renderer', async t => {
  const v = startValues('explosion'), card = BENCH.explosion;
  assert.equal(baked(v), false);
  assert.equal(pickShot('desert', v, false).go, 19 * paceOf('desert'));
  globalThis.location = { hostname: 'localhost' };
  globalThis.document = { createElement: () => ({ canPlayType: () => 'probably' }) };
  t.after(() => { delete globalThis.document; delete globalThis.location; });
  t.mock.method(globalThis, 'fetch', async () => Response.json(['desert', 'astraOil', 'giant', 'unknown']));
  await loadClips();
  assert.equal(card.key(v), 'explosion-clip');
  assert.equal(card.key({ ...v, live: true }), 'explosion-nuke');
  assert.equal(card.key({ ...v, kind: 'oil' }), 'explosion');
  assert.equal(card.key({ ...v, kind: 'astraOil', live: true }), 'astraOil');
  assert.equal(baked({ kind: 'unknown' }), false);
  assert.equal(pickShot('desert', v, false).go, 19);
  assert.ok(pickShot('giant', v, false).go < clipSeconds('giant'));
  assert.deepEqual(pickShot('astraOil', v, true), { go: 0, goes: 1 });
  assert.equal(pickShot('astraOil', v, false).go, STUDIES.astraOil.scene.still);
});
