// The box that gets legs: no jump, planted feet, a clear way, and a real box that comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHUTE, CHUTES, LOOP, PERIOD, SPEEDS } from '../sorter/src/hub/flow.ts';
import { KINDS, PILE } from '../sorter/src/hub/goods.ts';
import { CAGE_OFF, IDLE, STATIONS } from '../sorter/src/hub/yard.ts';
import { ANKLE, GOALS, HIGH, WALK, askWalk, body, cornerAt, planWalk, resetWalk, slideY, stepWalk, traffic, walk, walkAt, walking } from '../sorter/src/hub/walk.ts';

const plans = GOALS.flatMap(g => [1, 2].flatMap(kind => Object.values(SPEEDS).map(speed => {
  const k = KINDS[kind];
  return planWalk(g.cx, g.z, [k.w / 2, k.h / 2, k.d / 2], 0.2, speed, [-0.25, PILE.floor, -0.25]);
})));
const far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test('the box and its legs never jump', () => {
  const dt = 0.002;
  for (const p of plans) {
    let last = null;
    for (let t = -WALK.stand; t < p.end; t += dt) {
      const b = walkAt(p, t, body()), now = [...Array(8).keys()].map(i => cornerAt(p, b.box, i, [0, 0, 0]));
      const legs = b.legs.flatMap(l => l.size > 0 ? [l.hip, l.knee, l.ankle] : [null, null, null]);
      now.push(...legs);
      now.forEach((c, i) => {
        if (!last || !c || !last[i]) return;
        const v = far(c, last[i]) / dt;
        assert.ok(v < 11, `point ${i}: ${v.toFixed(1)} m/s at ${t.toFixed(2)} s, pace ${p.speed}`);
        assert.ok(c.every(Number.isFinite));
      });
      last = now;
    }
  }
});

test('one foot always stands, and a standing foot does not slide', () => {
  for (const p of plans) for (let t = 0.7; t < p.sit; t += 0.02) {
    const a = walkAt(p, t, body()).legs, b = walkAt(p, t + 0.01, body()).legs;
    const still = a.filter((l, i) => far(l.ankle, b[i].ankle) < 1e-9 && Math.abs(l.ankle[1] - ANKLE) < 1e-6);
    assert.ok(still.length >= 1, `no foot stands at ${t.toFixed(2)} s`);
  }
});

test('the feet stay out of the track, the slides, the cages and the props', () => {
  for (const p of plans) for (let t = -0.8; t < p.sit; t += 0.02) for (const { ankle: [x, y, z] } of walkAt(p, t, body()).legs) {
    const off = Math.abs(x - (p.cx + LOOP.r));
    if (y < LOOP.y - 0.02) assert.ok(off > 0.75, `foot in the track at ${t.toFixed(2)} s, ${off.toFixed(2)} m`);
    if (y > 1.9) continue;
    for (const c of CHUTES.flat()) {
      const foot = c.x + c.out * (CHUTE.edge + CHUTE.run + CAGE_OFF);
      if (Math.abs(x - foot) < 0.54 + 0.12) assert.ok(Math.abs(z - c.z) > 0.54 + 0.12, `foot in a cage at ${t.toFixed(2)} s`);
      if ((x - c.x) * c.out > 0 && (x - c.x) * c.out < 3.5) assert.ok(Math.abs(z - c.z) > 0.62 + 0.12, `foot in a slide at ${t.toFixed(2)} s`);
    }
  }
});

test('the box walks over the cages, then slides into the empty one', () => {
  for (const p of plans) {
    for (let t = 1; t < p.sit; t += 0.05) assert.ok(walkAt(p, t, body()).box.y > HIGH - 0.02);
    for (let t = p.sit + 1.9; t < p.drop; t += 0.02) {
      const { box } = walkAt(p, t, body());
      for (let i = 0; i < 8; i++) {
        const [x, y, z] = cornerAt(p, box, i, [0, 0, 0]);
        assert.ok(y > slideY(p.cx + LOOP.r - x) - 0.01, `corner under the slide at ${t.toFixed(2)} s`);
        assert.ok(Math.abs(z - p.z0) < 0.5);
      }
    }
    const { box } = walkAt(p, p.end, body()), mid = p.cx + LOOP.r - CHUTE.edge - CHUTE.run - CAGE_OFF;
    assert.ok(Math.abs(box.x - mid) < 0.3 && Math.abs(box.z - p.z0) < 0.3 && Math.abs(box.y - PILE.floor) < 1e-6);
    assert.ok(Math.abs(box.tilt) < 1e-6 && Math.abs(box.lean) < 1e-6);
    assert.ok(IDLE.some(s => Math.hypot(s.x - mid, s.z - p.z0) < 0.01), 'the cage has a chute that no box takes');
  }
});

test('the event takes a real box, and puts its parcel and its stock back', () => {
  for (const speed of Object.values(SPEEDS)) {
    const off = new Set(), taken = [], id = p => `p${p.l}-${p.line}-${p.chute}-${p.start}`;
    const flip = (k, on) => { if (on) assert.ok(off.delete(k)); else { assert.ok(!off.has(k)); off.add(k); taken.push(k); } };
    const hands = { parcel: (p, on) => flip(id(p), on), stock: (s, j, b, on) => { assert.ok(j < STATIONS[s].n * STATIONS[s].m); flip(`s${s}-${j}-${b}`, on); } };
    resetWalk(hands);
    let belt = 4000, wait = 0, walks = 0, was = 'idle';
    const dt = 0.05;
    for (let t = 0; t < 1500; t += dt) {
      belt += speed * dt;
      stepWalk(dt, belt, speed, hands);
      if (walk.phase === 'ride') { wait += dt; assert.ok(wait < 60, 'the box takes too long to come'); } else wait = 0;
      if (was === 'ride' && walk.phase === 'off') { walks++; assert.ok(Math.abs(walk.t + WALK.stand) < 0.2, 'it stands up in time'); assert.ok(walking()); }
      was = walk.phase;
    }
    assert.ok(walks >= 4 && walks <= 6, `${walks} walks at pace ${speed}`);
    assert.equal(taken.length, 2 * walks);
    assert.equal(new Set(walk.kept.map(k => `${k.goal}-${k.slot}`)).size, walk.kept.length, 'each box has its own place in the cage');
    assert.ok(new Set(walk.kept.map(k => k.goal)).size === GOALS.length, 'the walks take turns between the chutes');
    resetWalk(hands);
    assert.equal(off.size, 0);
    assert.equal(walk.kept.length, 0);
  }
});

test('a box finds a clear way soon, at any place of the belt', () => {
  const hands = { parcel() {}, stock() {} };
  for (const speed of Object.values(SPEEDS)) for (let k = 0; k < 24; k++) {
    resetWalk(hands); askWalk();
    let belt = 4000 + k * PERIOD / 11, t = 0;
    for (; walk.phase === 'idle' && t < 40; t += 0.1) { belt += speed * 0.1; stepWalk(0.1, belt, speed, hands); }
    assert.ok(t < 30, `no walk within ${t} s at run ${belt.toFixed(0)}, pace ${speed}`);
    const hidden = traffic(walk.plan, belt - speed * walk.t);
    assert.ok(hidden < 5, `cages hide the box for ${hidden} s at run ${belt.toFixed(0)}, pace ${speed}`);
  }
  resetWalk(hands);
});

test('two events never share the cuts, and each has its own view', async () => {
  const { PerspectiveCamera } = await import('three');
  const { SHOTS, cut, frame, freshCut, mayStop, pickCut } = await import('../sorter/src/hub/cuts.ts');
  const { falling, resetFall, stepFall } = await import('../sorter/src/hub/fall.ts');
  const { resetSneeze, sneeze, sneezing, stepSneeze } = await import('../sorter/src/hub/sneeze.ts');
  const { house, housing, resetHouse, stepHouse } = await import('../sorter/src/hub/house.ts');
  const camera = new PerspectiveCamera(54, 1.6, 1, 1700), hands = { parcel() {}, stock() {} }, at = id => SHOTS.findIndex(s => s.id === id), dt = 0.05;
  const clear = () => { resetWalk(hands); resetFall(() => {}); resetSneeze(() => {}); };
  clear(); resetHouse();
  pickCut('wide'); pickCut('auto');
  let belt = 4000, last = null;
  const seen = [];
  for (let t = 0; t < 2400; t += dt) {
    const small = walk.phase === 'idle' && sneeze.phase === 'idle' && !falling(), was = house.phase, way = stepHouse(dt, belt, 2.2, mayStop(false, clear), freshCut());
    belt += way;
    if (was === 'idle' && house.phase === 'on') assert.ok(small, 'the belts stop under a small event');
    stepFall(dt, belt, 2.2, () => {}); stepWalk(dt, belt, 2.2, hands); stepSneeze(dt, belt, 2.2, () => {});
    frame(camera, dt, false);
    assert.ok(falling() + walking() + sneezing() + housing() < 2, `two events at ${t.toFixed(0)} s`);
    assert.equal(cut.at === at('sneeze'), sneezing());
    assert.equal(cut.at === at('walk'), walking());
    assert.equal(cut.at === at('fall'), falling());
    assert.equal(cut.at === at('house'), housing());
    if (house.phase === 'on' && way < 2.2 * dt - 1e-9) assert.ok(housing(), 'the belts stand still out of the picture');
    if (seen.at(-1) !== cut.at) { seen.push(cut.at); last = null; }
    const now = camera.position.toArray();
    if (cut.at === at('walk') && last) assert.ok(far(now, last) / dt < 6, `the camera moves at ${(far(now, last) / dt).toFixed(1)} m/s, second ${walk.t.toFixed(1)}`);
    last = now;
  }
  assert.ok(seen.filter(i => i === at('walk')).length >= 3 && seen.filter(i => i === at('fall')).length >= 3);
  assert.ok(seen.filter(i => i === at('sneeze')).length >= 3);
  assert.ok(seen.filter(i => i === at('house')).length >= 3);
  // The plain cuts still all come round.
  assert.equal(new Set(seen).size, SHOTS.length);
  resetWalk(hands); resetFall(() => {}); pickCut('walk');
  frame(camera, dt, false); stepWalk(dt, belt, 2.2, hands);
  assert.notEqual(walk.wait, WALK.first, 'a held view asks for the walk');
  // Another held view never stops the belts.
  clear(); resetHouse(); pickCut('wide');
  for (let t = 0; t < 400; t += 1) { frame(camera, 1, false); assert.equal(stepHouse(1, belt, 2.2, mayStop(false, clear), freshCut()), 2.2); }
  // Its own view gets the box in the first frame, and ends a small event.
  walk.phase = 'off'; pickCut('house');
  frame(camera, dt, false); stepHouse(dt, belt, 2.2, mayStop(false, clear), freshCut());
  assert.ok(housing() && walk.phase === 'idle');
  clear(); resetHouse();
});
