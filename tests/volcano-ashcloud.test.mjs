import test from 'node:test';
import assert from 'node:assert/strict';
import { LEAVES, REACH, START, SURGE } from '../volcano/ashcloud.js';
import { SCAR, VILLAGE } from '../volcano/land.js';
import { CONE, height, loadBroken, setGround } from '../volcano/terrain.js';
import { surgeAt, surgeMap, WAKES } from '../shared/surge-map.js';

const { heights } = await loadBroken();
setGround(heights);
const map = surgeMap(height, REACH, { from: [START], speed: SURGE.speed, release: SURGE.release, friction: SURGE.friction });
setGround(CONE);
/** The front at r metres from the vent, down the scar. */
const down = r => surgeAt(map, Math.cos(SCAR) * r, Math.sin(SCAR) * r);
const speed = ([, , x, z]) => Math.hypot(x, z);

test('the ash cloud leaves the hollow after the great blast and runs over the rubble', () => {
  assert.ok(LEAVES > 5 && LEAVES < 30);
  assert.ok(speed(down(2500)) > 40, `${speed(down(2500))} m/s`);
  assert.ok(down(2500)[0] < down(4000)[0] && down(4000)[0] < 80);
});

test('it never passes 100 m/s', () => {
  for (let r = 1000; r < 7000; r += 100) assert.ok(speed(down(r)) <= 100);
});

test('it stops before the village', () => {
  const [x, z] = VILLAGE;
  assert.ok(speed(surgeAt(map, x, z)) < WAKES[0]);
  assert.ok(map.run > 4000 && map.run < Math.hypot(x, z) - 900, `${map.run} m`);
});
