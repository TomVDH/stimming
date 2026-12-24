// The sneezing box: no jump, a hop that stays on the belt, foam that lands on an empty carrier, and a box that comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHUTE, INDUCT, LAP, LOOP, LOOPS, PERIOD, PITCH, SPEEDS, STRAIGHT, TAKE, life, loopAt, spot } from '../sorter/src/hub/flow.ts';
import { KINDS } from '../sorter/src/hub/goods.ts';
import { CAT } from '../sorter/src/hub/cat.ts';
import {
  BITS, HOP, SNEEZE, SPOT, askSneeze, between, bitAt, body, bodyAt, hopAt, hopHigh, onCarrier, resetSneeze, rowOf, sizeAt, sneeze, sneezeArea, sneezeEye, sneezing, stepSneeze,
} from '../sorter/src/hub/sneeze.ts';

const far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
// Runs one sneeze from its ask to its end; each() sees every step.
function sneezeOnce(run, speed, each = () => {}, dt = 0.02) {
  const shown = new Map(), show = (p, on) => shown.set(p, on);
  resetSneeze(show); askSneeze();
  let belt = run;
  for (let t = 0; t < 140; t += dt) {
    belt += speed * dt;
    stepSneeze(dt, belt, speed, show);
    each(belt, shown);
    if (sneeze.phase === 'idle' && sneeze.wait > 1) break;
  }
  return { belt, shown };
}

test('the pose has no jump, and it starts and ends as a plain box', () => {
  const size = [1, 1, 1];
  for (const t of [SNEEZE.own, SNEEZE.back]) {
    const b = bodyAt(t, body());
    for (const [key, v] of Object.entries(b)) assert.ok(Math.abs(v) < 1e-3, `${key} is ${v} at ${t} s`);
  }
  let last = null;
  for (let t = SNEEZE.own; t < SNEEZE.back; t += 0.001) {
    const b = { ...bodyAt(t, body()) };
    assert.ok(b.lid >= 0 && b.lid <= 2.001 && b.lift >= 0 && b.lift <= HOP.high + 1e-9);
    assert.ok(sizeAt(b.swell, size).every(v => v > 0.7 && v < 1.3));
    if (last) for (const [key, most] of [['swell', 0.08], ['lean', 0.02], ['lift', 0.004], ['back', 0.003], ['lid', 0.06]]) {
      assert.ok(Math.abs(b[key] - last[key]) < most, `${key} jumps by ${Math.abs(b[key] - last[key]).toFixed(3)} at ${t.toFixed(3)} s`);
    }
    last = b;
  }
});

test('each breath is deeper, and the lid opens only at the burst', () => {
  let tops = [], last = 0, up = false;
  for (let t = SNEEZE.own; t < -0.8; t += 0.01) {
    const { swell, lid } = bodyAt(t, body());
    assert.equal(lid, 0);
    if (swell > last + 1e-6) up = true; else if (up && swell < last - 1e-6) { tops.push(last); up = false; }
    last = swell;
  }
  assert.equal(tops.length, 2);
  assert.ok(tops[0] < tops[1] && tops[1] < bodyAt(-0.5, body()).swell);
});

test('the hop goes out from the sneezer as a wave and falls at real speed', () => {
  const out = { y: 0, tip: 0 };
  for (const k of [-25, -10, -1, 1, 10, 25]) {
    let first = null, top = 0, prev = 0;
    for (let t = 0; t < 5; t += 0.002) {
      const { y } = hopAt(k, t, 2.2, 100, 100, out);
      assert.ok(y >= 0 && Math.abs(y - prev) / 0.002 < 3.2, `the box at ${k} m moves too fast`);
      if (y > 0 && first === null) first = t;
      top = Math.max(top, y); prev = y;
    }
    assert.ok(Math.abs(first - Math.abs(k) / HOP.wave) < 0.01, `the box at ${k} m starts at ${first}`);
    assert.ok(Math.abs(top - hopHigh(k)) < 0.002);
  }
  assert.ok(hopHigh(1) > hopHigh(20) && hopHigh(20) > 0.12 && hopHigh(HOP.reach) === 0);
});

test('a box that leaves its carrier in the hop does not hop', () => {
  const out = { y: 0, tip: 0 };
  for (let left = 0; left < 4; left += 0.05) {
    let hops = null;
    for (let t = 0.002; t < 1; t += 0.01) {
      const gone = left - (t - 1 / HOP.wave) * 2.2;
      const { y } = hopAt(1, t, 2.2, 100, gone, out);
      if (gone < 0) assert.equal(y, 0);
      if (t > 1 / HOP.wave && t < 1 / HOP.wave + 0.5) { hops ??= y > 0; assert.equal(y > 0, hops, 'the hop stops in the air'); }
    }
  }
});

test('the shader has the numbers of the hop', () => {
  const glsl = readFileSync(new URL('../sorter/src/hub/parcels.ts', import.meta.url), 'utf8');
  for (const part of ['HOP.reach', 'HOP.far', 'HOP.bounce', 'hopNow(cx, dA + t, t, ride - t)']) assert.ok(glsl.includes(part), part);
});

test('the foam flies up and forward and lands on the empty carrier', () => {
  for (const kind of [1, 2]) {
    const k = KINDS[kind], half = [k.w / 2, k.h / 2, k.d / 2], bit = { at: [0, 0, 0], spin: 0, go: 0, long: 0 };
    for (let i = 0; i < BITS.fly + BITS.lie; i++) {
      let last = null;
      for (let t = 0; t < 3; t += 0.004) {
        const at = [...bitAt(i, t, half, bit).at];
        assert.ok(at.every(Number.isFinite) && at[1] > 0.02 && at[1] < 3);
        if (last) assert.ok(far(at, last) / 0.004 < 24, `bit ${i} moves at ${(far(at, last) / 0.004).toFixed(0)} m/s`);
        last = at;
      }
      if (i >= BITS.fly) { assert.ok(last[1] < 2 * half[1] && Math.abs(last[0]) < half[0] && Math.abs(last[2]) < half[2]); continue; }
      // The next carrier's belt, between its two cheeks.
      assert.ok(Math.abs(last[0]) < 0.4 && last[2] < -PITCH + 0.39 && last[2] > -PITCH - 0.39, `bit ${i} lies at ${last}`);
      assert.ok(last[1] < 0.03);
    }
  }
});

test('the sneezer is a real box with a full row, clear of the cat, the inducts and the drops', () => {
  for (const speed of Object.values(SPEEDS)) for (let run = 4000; run < 4000 + PERIOD; run += 211) {
    let burst = false;
    const { belt, shown } = sneezeOnce(run, speed, (at, map) => {
      if (sneeze.phase !== 'off' || burst || sneeze.t < 0) return;
      burst = true;
      const { box, row, d } = sneeze, l = box.p.l;
      assert.notEqual(l, CAT.l);
      assert.equal(map.get(box.p), false, 'the belt still shows the sneezer');
      assert.ok(Math.abs(d - SPOT) < 0.3, `the burst is at ${d.toFixed(1)} m`);
      assert.equal(onCarrier(l, box.p.c + 1, at), null, 'the carrier in front holds a box');
      assert.ok(row.length >= 40, `${row.length} boxes hop`);
      for (const m of row) {
        const at2 = INDUCT.d[m.p.line] + life(m.p, at);
        assert.ok(Math.abs(between(at2, d) - m.k) < 0.1, 'a mate is not at its place');
        assert.ok(at2 > INDUCT.d[1] && at2 < TAKE.from && at2 < STRAIGHT);
      }
    }, 0.05);
    assert.ok(burst, `no sneeze after run ${run}`);
    assert.ok([...shown.values()].every(Boolean), 'the sneezer does not come back');
    assert.ok(belt - run < 75 * speed + 60, 'the wait is long');
  }
  resetSneeze(() => {});
});

test('the sneezer comes back to its belt while it still rides', () => {
  for (const speed of Object.values(SPEEDS)) {
    let was = null;
    sneezeOnce(4321, speed, belt => {
      if (sneeze.phase === 'off' && was === false && sneeze.home) assert.ok(life(sneeze.box.p, belt) < sneeze.box.p.ride - 1);
      was = sneeze.home;
    });
  }
  resetSneeze(() => {});
});

test('the eye rides with no jump, sees the box, and stays clear of the slides', () => {
  const eye = [0, 0, 0], look = [0, 0, 0], here = spot();
  for (const speed of Object.values(SPEEDS)) {
    let last = null;
    sneezeOnce(4100, speed, () => {
      if (!sneezing()) { last = null; return; }
      sneezeEye(false, eye, look);
      if (last) assert.ok(far(eye, last) / 0.02 < speed * 1.2, `the eye moves at ${(far(eye, last) / 0.02).toFixed(1)} m/s at ${sneeze.t.toFixed(2)} s`);
      last = [...eye];
      assert.ok(eye[1] > LOOP.y + 1.2 && Math.abs(eye[0] - LOOPS[sneeze.box.p.l] - LOOP.r) < CHUTE.edge + CHUTE.run);
      const [x0, x1, z0, z1] = sneezeArea();
      assert.ok(look[0] > x0 && look[0] < x1 && look[2] > z0 + 8 && look[2] < z1 - 8);
      if (sneeze.t < -3 || sneeze.t > 5) return;
      loopAt(sneeze.box.p.l, sneeze.d, here);
      const to = [here.x - eye[0], here.y + 0.2 - eye[1], here.z - eye[2]], aim = look.map((v, i) => v - eye[i]);
      const cos = to.reduce((s, v, i) => s + v * aim[i], 0) / Math.hypot(...to) / Math.hypot(...aim);
      assert.ok(cos > Math.cos(0.45), `the box is ${(Math.acos(cos) * 57).toFixed(0)} degrees off at ${sneeze.t.toFixed(1)} s`);
    });
  }
  resetSneeze(() => {});
  sneezeEye(true, eye, look);
  const still = [...eye];
  sneeze.t = 3;
  sneezeEye(true, eye, look);
  assert.deepEqual(eye, still, 'a calm eye stands still');
  resetSneeze(() => {});
  assert.ok(LAP > 0 && rowOf);
});
