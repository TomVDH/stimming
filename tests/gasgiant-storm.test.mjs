import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { cycloneTrack, PIT_FUNNELS, SUN } from '../gasgiant/src/world.ts';

const { outputFiles } = await build({
  entryPoints: ['gasgiant/src/bolts.ts'], bundle: true, write: false, format: 'esm',
});
const { makeBolts, stepBolts, stepBands, bandNormal, bandPlace, flashUniform } = await import(`data:text/javascript,${encodeURIComponent(outputFiles[0].text)}`);

test('thunder follows admitted flashes and preserves burst spacing during descent', t => {
  let seed = 17;
  t.mock.method(Math, 'random', () => (seed = seed * 16807 % 2147483647) / 2147483647);
  const storm = makeBolts(), light = new Float32Array(16);
  let distance, returns = 0, close = 0, mid = 0, far = 0;
  for (let i = 0; i < 18000; i++) {
    stepBolts(storm, 1/30, { alt: -88 - (i%120)/10, aim: [0,-1], soft: false, live: true, deck: 1 });
    assert.ok(storm.starts.length <= 3);
    assert.equal(storm.heard.length, storm.starts.filter(start => start === storm.clock).length);
    for (const hit of storm.heard.splice(0)) {
      flashUniform(storm, light);
      assert.ok(light[3] > 0);
      if (hit.returning) {
        assert.equal(hit.distance, distance);
        returns++;
      } else {
        distance = hit.distance;
        if (distance < 1) close++;
        else if (distance >= 16) far++;
        else mid++;
      }
    }
  }
  assert.ok(returns > 0 && close > 0 && far > close && mid > close + far);
});

test('a flash stays on the same bank while the capsule turns', t => {
  t.mock.method(Math, 'random', () => 0.8);
  const storm = makeBolts();
  const sample = alt => {
    stepBolts(storm, 1/30, { alt, aim: [0,-1], soft: false, live: true });
    const [cx,cz] = cycloneTrack(alt).centre;
    const [x,,z] = storm.strokes[0].pos;
    return [x-cx,z-cz];
  };
  storm.next = 0;
  const start = sample(-330);
  assert.ok(Math.hypot(...start) > 500, 'backlight beyond the rim');
  const end = sample(-331);
  assert.ok(Math.hypot(start[0]-end[0], start[1]-end[1]) < 1e-6);
  assert.equal(storm.heard.length, 0);
});

test('the approach backlights a distant column above its foot, within the march', t => {
  t.mock.method(Math, 'random', () => 0.7);
  const storm = makeBolts();
  storm.next = 0;
  const alt = -274;
  stepBolts(storm, 1/30, { alt, aim: [0,-1], soft: false, live: true });
  const [x,y,z] = storm.strokes[0].pos;
  const [cx,cz] = cycloneTrack(alt).centre;
  const distance = Math.hypot(x,z);
  assert.ok(distance < 4800 && y > alt, 'light reaches the open air above the floor');
  assert.ok(PIT_FUNNELS.some(([fx,fz]) => {
    const dx = cx + fx, dz = cz + fz;
    const along = (x*dx + z*dz) / distance;
    return along > 2000 && along < distance && Math.abs(x*dz - z*dx) / distance < 1;
  }), 'a column lies between the viewer and the pulse');
  assert.equal(storm.heard.length, 0);
});

test('most vortex flashes stay beyond earshot, with occasional distant thunder', t => {
  let seed = 327;
  t.mock.method(Math, 'random', () => (seed = seed * 16807 % 2147483647) / 2147483647);
  for (const alt of [-280, -375, -425, -465]) {
    const storm = makeBolts();
    let seen = 0, heard = 0;
    for (let i = 0; i < 9000; i++) {
      stepBolts(storm, 1/30, { alt, aim: [0,-1], soft: true, live: true });
      assert.ok(storm.starts.length <= 1, 'no rapid returns under reduced motion');
      if (storm.starts.includes(storm.clock)) seen++;
      for (const hit of storm.heard.splice(0)) {
        assert.ok(hit.wall && !hit.returning);
        assert.ok(hit.distance >= 32 && hit.distance <= 45);
        heard++;
      }
    }
    assert.ok(heard > 0 && heard < seen / 2, 'the far banks stay silent');
  }
});

test('a distant return lights the same fold after the first pulse fades', t => {
  t.mock.method(Math, 'random', () => 0.3);
  const storm = makeBolts(), light = new Float32Array(16);
  storm.next = 0;
  const levels = [];
  for (let i = 0; i < 30; i++) {
    stepBolts(storm, 1/60, { alt: -375, aim: [0,-1], soft: false, live: true });
    flashUniform(storm, light);
    levels.push(light[3]+light[7]);
  }
  assert.equal(storm.starts.length, 2);
  assert.equal(storm.heard.length, 0);
  assert.ok(levels[3] > levels[16]*2 && levels[22] > levels[16]*2);
  assert.ok(Math.hypot(light[0]-light[4],light[2]-light[6]) < 1);
});

test('storms in the bands keep to the night side and three starts a second', t => {
  let seed = 17;
  t.mock.method(Math, 'random', () => (seed = seed * 16807 % 2147483647) / 2147483647);
  // The eye at Orbit looks across the night side.
  const storm = makeBolts(), cam = [-SUN[0]*8e5, 9e4, -SUN[2]*8e5];
  let starts = 0, night = 0;
  for (let i = 0; i < 3600; i++) {
    stepBolts(storm, 1/30, { alt: 260, aim: [0,-1], soft: false, live: false });
    stepBands(storm, 1/30, { cam, sun: SUN, t: i/30, soft: false, live: true });
    assert.ok(storm.starts.length <= 3);
    for (const s of storm.bands) if (s.on && s.age === 0) {
      starts++;
      if (bandNormal(s.u, s.v, i/30).reduce((a, x, j) => a + x*SUN[j], 0) < 0) night++;
    }
  }
  assert.ok(starts > 60 && night > 0.9 * starts, `${night} of ${starts}`);
  assert.ok(storm.bands.every(s => s.beats.length <= 6));
  // An idle page starts nothing and lets the last flash end.
  for (let i = 0; i < 60; i++) stepBands(storm, 1/30, { cam, sun: SUN, t: 0, soft: false, live: false });
  assert.equal(storm.bands.length, 0);
});

test('a place in the bands and its normal agree', () => {
  for (const [u, v] of [[0.1, 0.3], [0.62, 0.81], [0.97, 0.5]]) {
    const [a, b] = bandPlace(bandNormal(u, v, 400), 400);
    assert.ok(Math.abs(a - u) < 1e-6 && Math.abs(b - v) < 1e-6);
  }
});
