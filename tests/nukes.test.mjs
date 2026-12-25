// The numbers of the nuclear series: shaderbench/nukes/physics.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SOUND, fireballRadius, peakTime, pulse, fireballAt, shockOf, planck, shadowHeight, ease, pressureAt, cloudRadius } from '../shaderbench/nukes/physics.js';

test('the fireball and its light scale with the yield', () => {
  assert.ok(Math.abs(fireballRadius(20) - 182) < 2);
  assert.ok(fireballRadius(1000) > fireballRadius(20));
  assert.ok(Math.abs(peakTime(1000) - 1.012) < 0.01);
});

test('the light peaks once, at its peak time', () => {
  assert.equal(pulse(0), 0);
  assert.equal(pulse(1), 1);
  for (const tau of [0.1, 0.5, 0.9, 1.1, 2, 10]) assert.ok(pulse(tau) < 1);
  assert.ok(pulse(0.5) > pulse(0.25) && pulse(2) > pulse(4));
});

test('the fireball grows to its full size and cools', () => {
  assert.deepEqual(fireballAt(0, 20), { radius: 0, grow: 0, temp: 0 });
  let last = 0;
  for (const t of [0.01, 0.1, 0.5, 2, 10]) {
    const f = fireballAt(t, 20);
    assert.ok(f.radius > last && f.radius <= fireballRadius(20) && f.grow >= 0);
    last = f.radius;
  }
  assert.ok(fireballAt(5, 20).temp < fireballAt(0.1, 20).temp);
});

test('the shock slows to the speed of sound and never goes back', () => {
  const s = shockOf(20);
  let last = 0;
  for (const t of [0.001, 0.01, 0.1, 1, 5, 30, 200, 600]) {
    const r = s.radius(t);
    assert.ok(r > last);
    last = r;
  }
  assert.ok(s.mach(10) > s.mach(1000) && s.mach(1000) > 1);
  assert.ok(Math.abs(s.speed(1e6) - SOUND) < 0.01);
  assert.ok(s.over(100) > s.over(5000) && s.over(5000) > 0);
});

test('the shock arrives when its radius says so', () => {
  for (const kt of [20, 40, 1100]) {
    const s = shockOf(kt);
    for (const r of [500, 5000, 14000, 55800]) assert.ok(Math.abs(s.radius(s.arrival(r)) - r) < r * 0.002);
    // It beats sound to every place.
    assert.ok(s.arrival(14000) < 14000 / SOUND);
  }
  assert.ok(shockOf(1100).arrival(5000) < shockOf(20).arrival(5000));
});

test('a hot body is blue-white and a cool one is red', () => {
  const sun = planck(5800), hot = planck(8000), cool = planck(2000);
  for (const x of sun) assert.ok(Math.abs(x - 1) < 1e-9);
  assert.ok(hot[2] > hot[1] && hot[1] > hot[0]);
  assert.ok(cool[0] > cool[1] && cool[1] > cool[2]);
  assert.deepEqual(planck(0), [0, 0, 0]);
});

test('the Earth shades the low air after sunset', () => {
  assert.equal(shadowHeight(3), 0);
  assert.ok(shadowHeight(-7) > shadowHeight(-3) && shadowHeight(-3) > 0);
});

test('ease runs smoothly from 0 to 1', () => {
  assert.equal(ease(2, 6, 1), 0);
  assert.equal(ease(2, 6, 4), 0.5);
  assert.equal(ease(2, 6, 9), 1);
});

test('the cap widens like the Tesla shot of 1955', () => {
  // The top and the radius in metres: ORNL/TM-2021/2110, figure 10.
  for (const [top, seen] of [[3650, 840], [4580, 915], [5200, 1070], [5800, 1150], [6700, 1220], [7300, 1400]]) {
    const r = cloudRadius(7, 91, top);
    assert.ok(Math.abs(r / seen - 1) < 0.2, `${top} m: ${r.toFixed(0)} against ${seen}`);
  }
});

test('the air thins with height, and a cloud never shrinks as it climbs', () => {
  assert.equal(pressureAt(0), 1);
  assert.ok(Math.abs(pressureAt(5500) - 0.5) < 0.01 && Math.abs(pressureAt(10999) - pressureAt(11001)) < 0.001);
  let last = 0;
  for (let top = 3600; top < 21000; top += 600) { const r = cloudRadius(1100, 2600, top); assert.ok(r >= last); last = r; }
});
