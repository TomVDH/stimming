import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK, STATION } from '../transit/src/dims.ts';
import { PARK, ROUTES, SWITCHES, zOn } from '../transit/src/switches.ts';
import { poseOn } from '../shared/trafficsim.js';
import { TRAINS } from '../shared/vehicles/sizes.ts';

const [, , t3, t4, t5] = STATION.tracks, { cross, siding } = ROUTES;

test('the crossover joins tracks 4 and 5, and the siding ends in the middle between 3 and 4', () => {
  assert.equal(cross.z0, t4);
  assert.equal(cross.z1, t5);
  assert.equal(siding.z0, t3);
  assert.ok(Math.abs(siding.z1 - (t3 + t4) / 2) < 1e-9);
  // Two trains, each 3 m wide, pass with room on the straight part.
  for (const z of [t3, t4]) assert.ok(Math.abs(siding.z1 - z) > 3 + 0.8);
});

test('each route is smooth, and its two forms agree', () => {
  for (const [name, r] of Object.entries(ROUTES)) {
    const p = { x: 0, z: 0, dx: 1, dz: 0 };
    let was = null;
    for (let s = 0; s <= r.way.long; s += 0.25) {
      poseOn(r.way, s, p);
      assert.ok(Math.abs(zOn(r, p.x) - p.z) < 1e-6, `${name} at ${s}: ${p.z} and ${zOn(r, p.x)}`);
      if (was) assert.ok(Math.hypot(p.dx - was.dx, p.dz - was.dz) < 0.25 / 80 + 1e-6, `${name} at ${s}`);
      was = { ...p };
    }
    poseOn(r.way, r.way.long, p);
    assert.ok(Math.abs(p.x - r.end) < 1e-6 && Math.abs(p.z - r.z1) < 1e-6 && Math.abs(p.dz) < 1e-6, name);
  }
});

test('the switches lie past the platforms, and the first ones on the block', () => {
  for (const w of SWITCHES) {
    assert.ok(w.x > STATION.ends[1], `${w.x}`);
    assert.ok(STATION.tracks.includes(w.z));
  }
  assert.ok(cross.x0 + 17.5 < BLOCK.x1 && siding.x0 < BLOCK.x1);
  // The two ends of the crossover leave a part between them.
  assert.ok(cross.half > 17.5 && siding.half > 17.5);
});

test('the shunter on the siding keeps clear of the trains on tracks 3 and 4', () => {
  const p = poseOn(ROUTES.siding.way, PARK, { x: 0, z: 0, dx: 1, dz: 0 }), half = TRAINS.shunter.cars[0].long / 2;
  for (const u of [-half, half]) for (const n of [-1.41, 1.41]) {
    const z = p.z + u * p.dz + n * p.dx;
    for (const track of [t3, t4]) assert.ok(Math.abs(z - track) > 1.45 + 0.3, `a corner is ${Math.abs(z - track).toFixed(2)} m from the track`);
  }
});
