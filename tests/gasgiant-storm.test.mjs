import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const { outputFiles } = await build({
  entryPoints: ['gasgiant/src/bolts.ts'], bundle: true, write: false, format: 'esm',
});
const { makeBolts, stepBolts, flashUniform } = await import(`data:text/javascript,${encodeURIComponent(outputFiles[0].text)}`);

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

test('the pit flashes beyond earshot on approach and within earshot on the wall', t => {
  let seed = 327;
  t.mock.method(Math, 'random', () => (seed = seed * 16807 % 2147483647) / 2147483647);
  for (const alt of [-280, -375]) {
    const storm = makeBolts();
    let seen = 0, heard = 0;
    for (let i = 0; i < 9000; i++) {
      stepBolts(storm, 1/30, { alt, aim: [0,-1], soft: true, live: true });
      assert.ok(storm.starts.length <= 1, 'no rapid returns under reduced motion');
      if (storm.starts.includes(storm.clock)) seen++;
      for (const hit of storm.heard.splice(0)) {
        assert.ok(hit.distance > 1 && hit.distance <= 45);
        heard++;
      }
    }
    assert.ok(seen > 0);
    if (alt === -280) assert.equal(heard, 0);
    else assert.ok(heard > 0 && heard < seen);
  }
});
