// Press: the ram against a load, and the can fold layout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { forceAt, makePress, RAM, shown, stepPress } from '../press/src/ram.ts';
import { canLoad, foldHeight, kinks, layout, place, solid, wallHeight, CAN } from '../press/src/can.ts';

const can = () => ({ h: CAN.h + 0.02, load: d => canLoad(d), spring: 0.01 });
const run = (s, t, down, secs) => { for (let i = 0; i < secs * 60; i++) stepPress(s, t, down, 1 / 60); };

test('a free ram falls to the thing and stops at its top', () => {
  const s = makePress(), t = can();
  run(s, t, true, 1);
  assert.ok(s.face < RAM.top);
  assert.ok(s.face >= t.h - 0.02);
});

test('a held ram crushes the can until it is solid, then stalls', () => {
  const s = makePress(), t = can();
  run(s, t, true, 40);
  const f = layout();
  assert.ok(s.dmax >= solid(f) - 1e-3, `dmax ${s.dmax}`);
  assert.ok(s.F > 0.95, `F ${s.F}`);
  const face = s.face;
  run(s, t, true, 2);
  assert.ok(Math.abs(s.face - face) < 1e-3);
});

test('the first fold gives: the face lurches past the piston', () => {
  const s = makePress(), t = can();
  let most = 0;
  for (let i = 0; i < 60 * 10; i++) { stepPress(s, t, true, 1 / 60); most = Math.max(most, s.give); }
  assert.ok(most > 0.002, `give ${most}`);
});

test('a crush stays when the ram lifts, less the spring-back', () => {
  const s = makePress(), t = can();
  run(s, t, true, 12);
  const deep = s.dmax;
  run(s, t, false, 10);
  assert.equal(s.face, RAM.top);
  assert.equal(s.F, 0);
  assert.ok(Math.abs(shown(s, t) - (deep - t.spring)) < 1e-9);
});

test('force is zero above the old crush and springs back up to it', () => {
  const t = can();
  assert.equal(forceAt(t, 0.3, 0.2), 0);
  assert.ok(forceAt(t, 0.3, 0.295) > 0);
  assert.ok(Math.abs(forceAt(t, 0.3, 0.3) - canLoad(0.3)) < 1e-9);
});

test('fold heights add up to the crushed wall', () => {
  const f = layout();
  const d = 0.37;
  assert.ok(Math.abs(wallHeight(0) - CAN.h) < 1e-9);
  assert.ok(Math.abs(wallHeight(d) - (CAN.h - d)) < 1e-9);
  assert.equal(foldHeight(f, 0, 0), f.band);
  assert.ok(Math.abs(foldHeight(f, 0, 1) - f.band * CAN.flat) < 1e-9);
});

test('the top of the wall sits at the crushed height', () => {
  const f = layout(), kk = kinks(f.n, () => 0.5), out = [0, 0];
  for (const d of [0, 0.2, 0.6]) {
    place(CAN.h, 1, d, f, kk, out);
    assert.ok(Math.abs(out[0] - wallHeight(d)) < 1e-9);
    assert.equal(out[1], 0);
  }
});

import { CRACKS, SOLID, cracksAt, crackOrder, kinkAt, pieces, staveEdges, woodLoad, bowFor } from '../press/src/wood.ts';

test('wood: each crack drops the load, then it climbs to solid', () => {
  for (const c of CRACKS) assert.ok(woodLoad(c - 1e-4) > woodLoad(c + 1e-4) + 0.15, `crack ${c}`);
  assert.ok(woodLoad(SOLID + 0.02) >= 1);
});

test('wood: a held ram splits the block four times, then stalls', () => {
  const t = { h: 0.9, load: woodLoad, spring: 0.006 };
  const s = makePress();
  let gives = 0;
  for (let i = 0; i < 60 * 30; i++) { stepPress(s, t, true, 1 / 60); if (s.give > 0.004) gives++; }
  assert.equal(cracksAt(s.dmax), CRACKS.length);
  assert.ok(s.F > 0.95);
  assert.ok(gives >= CRACKS.length, `gives ${gives}`);
});

test('wood: pieces cover every stave, and cracks add pieces', () => {
  const r = () => 0.5;
  const e = staveEdges(6, 0.7, r), o = crackOrder(6, r);
  assert.equal(e.length, 7);
  for (let k = 0; k <= 4; k++) {
    const p = pieces(e, o, k, 0.7);
    assert.equal(p.length, k + 1);
    assert.equal(p[0].from, 0);
    assert.equal(p[p.length - 1].to, 6);
  }
  assert.ok(pieces(e, o, 0, 0.7).every(p => p.dir === 0));
  assert.ok(bowFor(0.2) > bowFor(0.05));
  assert.equal(kinkAt(0.3, 0.6, 0.5), 1);
});

import { BALL, ballElastic, ballLoad, burstAt, isBurst, squash } from '../press/src/ball.ts';

const ball = () => ({ h: 2 * BALL.r, load: ballLoad, spring: 0.004, elastic: ballElastic });

test('ball: springs back before the burst', () => {
  const s = makePress(), t = ball();
  for (let i = 0; i < 60 * 3; i++) stepPress(s, t, true, 1 / 60);
  assert.ok(s.dmax > 0.05 && !isBurst(s.dmax));
  for (let i = 0; i < 60 * 5; i++) stepPress(s, t, false, 1 / 60);
  assert.equal(shown(s, t), 0);
});

test('ball: bursts with a big drop, then the ram stalls on the flat skin', () => {
  const s = makePress(), t = ball();
  let most = 0, peak = 0;
  for (let i = 0; i < 60 * 25; i++) { stepPress(s, t, true, 1 / 60); most = Math.max(most, s.give); if (!isBurst(s.dmax)) peak = Math.max(peak, s.F); }
  assert.ok(isBurst(s.dmax));
  assert.ok(peak > 0.8, `peak ${peak}`);
  assert.ok(most > 0.02, `give ${most}`);
  assert.ok(s.F > 0.95);
  assert.ok(s.dmax > 2 * BALL.r - BALL.skin - 0.01);
});

test('ball: the squashed shape stays between the plates', () => {
  const out = [0, 0];
  for (const g of [1, 0.6, 0.42]) for (const y of [-1, -0.5, 0, 0.5, 1]) {
    squash(y, g, out);
    assert.ok(out[0] >= -1e-9 && out[0] <= g + 1e-9);
  }
  assert.ok(ballLoad(burstAt() - 1e-3) > 0.85 && ballLoad(burstAt() + 1e-3) === 0);
});

import { GLASS, FINE, glassElastic, glassLoad, isShattered } from '../press/src/glass.ts';

const glass = () => ({ h: GLASS.h, load: glassLoad, spring: 0.002, elastic: glassElastic });

test('glass: holds near the peak, and springs back before it shatters', () => {
  assert.ok(glassLoad(GLASS.at - 1e-4) > 0.9);
  assert.equal(glassLoad(GLASS.at + 1e-4, GLASS.at + 1e-4), 0);
  const s = makePress(), t = glass();
  for (let i = 0; i < 60 * 2.2; i++) stepPress(s, t, true, 1 / 60);
  assert.ok(s.dmax > 0 && !isShattered(s.dmax));
  for (let i = 0; i < 60 * 5; i++) stepPress(s, t, false, 1 / 60);
  assert.equal(shown(s, t), 0);
});

test('glass: shatters, the ram drops hard, then stalls on the shards', () => {
  const s = makePress(), t = glass();
  let most = 0;
  for (let i = 0; i < 60 * 30; i++) { stepPress(s, t, true, 1 / 60); most = Math.max(most, s.give); }
  assert.ok(isShattered(s.dmax));
  assert.ok(most > 0.02, `give ${most}`);
  assert.ok(s.F > 0.95, `F ${s.F}`);
  assert.ok(s.face < FINE + 0.05 && s.face > 0, `face ${s.face}`);
});

import { BRICK, brickElastic, brickLoad, isCracked, isCrumbled } from '../press/src/brick.ts';

const brick = () => ({ h: BRICK.h, load: brickLoad, spring: 0.003, elastic: brickElastic });

test('brick: cracks with a drop, then crumbles with a big one', () => {
  assert.ok(brickLoad(BRICK.crack - 1e-4) > brickLoad(BRICK.crack + 1e-4, BRICK.crack + 1e-4) + 0.25);
  assert.equal(brickLoad(BRICK.crumble + 1e-3, BRICK.crumble + 1e-3), 0);
  const s = makePress(), t = brick();
  let most = 0;
  for (let i = 0; i < 60 * 40; i++) { stepPress(s, t, true, 1 / 60); most = Math.max(most, s.give); }
  assert.ok(isCracked(s.dmax) && isCrumbled(s.dmax));
  assert.ok(most > 0.02, `give ${most}`);
  assert.ok(s.F > 0.95, `F ${s.F}`);
  assert.ok(Math.abs(s.face - BRICK.rubble) < 0.05, `face ${s.face}`);
});

import { SLUG, slugLoad, slugRadius, slugShape } from '../press/src/copper.ts';

test('copper slug: yields, climbs smooth, and stalls as a disc', () => {
  assert.ok(Math.abs(slugLoad(0.003) - SLUG.yield) < 1e-6);
  for (let d = 0.01; d < SLUG.h - SLUG.end; d += 0.02) assert.ok(slugLoad(d + 0.01) > slugLoad(d));
  assert.ok(Math.abs(slugLoad(SLUG.h - SLUG.end + 0.003) - 1) < 1e-6);
  const s = makePress(), t = { h: SLUG.h, load: slugLoad, spring: 0.004 };
  let most = 0;
  for (let i = 0; i < 60 * 40; i++) { stepPress(s, t, true, 1 / 60); most = Math.max(most, s.give); }
  assert.ok(most < 0.002, `give ${most}`);
  assert.ok(s.F > 0.95 && Math.abs(s.face - SLUG.end) < 0.03, `face ${s.face}`);
});

test('copper slug: the volume stays as it flattens', () => {
  const vol = d => {
    const { h, rc, b } = slugShape(d);
    let v = 0;
    for (let i = 0; i < 200; i++) { const s = -1 + (i + 0.5) / 100; v += Math.PI * slugRadius(rc, b, s) ** 2 * h / 200; }
    return v;
  };
  const v0 = Math.PI * SLUG.r ** 2 * SLUG.h;
  for (const d of [0, 0.2, 0.4]) assert.ok(Math.abs(vol(d) - v0) / v0 < 0.01, `d ${d}`);
});

import { CLAY, clayLoad, clayShape, superArea, superR } from '../press/src/clay.ts';

test('clay: soft most of the way, then stalls as a thin cake', () => {
  assert.ok(clayLoad(0.2) < 0.15, `load ${clayLoad(0.2)}`);
  assert.ok(Math.abs(clayLoad(CLAY.h - CLAY.end + 0.004) - 1) < 1e-6);
  const s = makePress(), t = { h: CLAY.h, load: clayLoad, spring: 0.002 };
  for (let i = 0; i < 60 * 40; i++) stepPress(s, t, true, 1 / 60);
  assert.ok(s.F > 0.95 && Math.abs(s.face - CLAY.end) < 0.03, `face ${s.face}`);
});

test('clay: the plan shape starts as the block and keeps the volume', () => {
  assert.ok(Math.abs(superArea(2) - Math.PI) < 1e-9);
  const s0 = clayShape(0);
  assert.ok(Math.abs(s0.a - CLAY.w / 2) < 1e-9 && Math.abs(s0.b - CLAY.d / 2) < 1e-9);
  assert.ok(Math.abs(superR(0, 2, 1, 4) - 2) < 1e-9);
  const v = d => { const s = clayShape(d); return superArea(s.n) * s.a * s.b * s.h * (1 + 4 * s.lip / 3 + 8 * s.lip ** 2 / 15); };
  for (const d of [0.1, 0.3, 0.38]) assert.ok(Math.abs(v(d) - v(0)) / v(0) < 1e-6);
  const end = clayShape(CLAY.h - CLAY.end);
  assert.ok(end.b * (1 + end.lip) < 0.6, `half depth ${end.b * (1 + end.lip)}`);
});

import { CAKE, cakeBack, cakeLayers, cakeLoad } from '../press/src/cake.ts';

test('sponge cake: soft a long way, then packs and stalls', () => {
  assert.ok(cakeLoad(0.3) < 0.12);
  assert.ok(Math.abs(cakeLoad(CAKE.dense * CAKE.h) - 1) < 1e-9);
  const s = makePress(), t = { h: CAKE.h, load: cakeLoad, spring: 0, back: cakeBack };
  for (let i = 0; i < 60 * 30; i++) stepPress(s, t, true, 1 / 60);
  assert.ok(s.F > 0.95, `F ${s.F}`);
  const deep = s.dmax;
  for (let i = 0; i < 60 * 10; i++) stepPress(s, t, false, 1 / 60);
  assert.ok(Math.abs(shown(s, t) - deep / 2) < 1e-6, `shown ${shown(s, t)}`);
  const l = cakeLayers(deep);
  assert.ok(Math.abs(2 * l.sponge + l.dome + CAKE.fill - (CAKE.h - deep)) < 1e-6);
});

import { CRT, CASE, crtElastic, crtLoad, isCracked as crtCracked, isImploded } from '../press/src/crt.ts';

const crt = () => ({ h: CASE.h, load: crtLoad, spring: 0.004, elastic: crtElastic });

test('crt: the case cracks with a drop, the tube holds, then fails to nothing', () => {
  assert.ok(crtLoad(CRT.crack - 1e-4) > crtLoad(CRT.crack + 1e-4, CRT.crack + 1e-4) + 0.15);
  assert.ok(crtLoad(CRT.implode - 1e-4, CRT.implode - 1e-4) > 0.9);
  assert.equal(crtLoad(CRT.implode + 1e-3, CRT.implode + 1e-3), 0);
});

test('crt: before the crack the case springs back whole', () => {
  const s = makePress(), t = crt();
  while (s.dmax < 0.02) stepPress(s, t, true, 1 / 60);
  assert.ok(!crtCracked(s.dmax));
  run(s, t, false, 6);
  assert.equal(shown(s, t), 0);
});

test('crt: a held ram implodes the tube, drops hard, then stalls on the wreck', () => {
  const s = makePress(), t = crt();
  let most = 0;
  for (let i = 0; i < 60 * 40; i++) { stepPress(s, t, true, 1 / 60); most = Math.max(most, s.give); }
  assert.ok(isImploded(s.dmax));
  assert.ok(most > 0.02, `give ${most}`);
  assert.ok(s.F > 0.95, `F ${s.F}`);
  assert.ok(s.dmax >= CASE.h - CRT.solid - 1e-3, `dmax ${s.dmax}`);
});

import { RADIO, radioElastic, radioLoad, isSplit, isPopped } from '../press/src/radio.ts';

const radio = () => ({ h: RADIO.h, load: radioLoad, spring: 0.005, elastic: radioElastic });

test('radio: the case splits with a drop, the battery holds, then pops', () => {
  assert.ok(radioLoad(RADIO.split - 1e-4) > radioLoad(RADIO.split + 1e-4, RADIO.split + 1e-4) + 0.3);
  assert.ok(radioLoad(RADIO.pop - 1e-4, RADIO.pop - 1e-4) > 0.85);
  assert.equal(radioLoad(RADIO.pop + 1e-3, RADIO.pop + 1e-3), 0);
});

test('radio: a held ram splits the case, pops the battery, then stalls', () => {
  const s = makePress(), t = radio();
  let most = 0, split = false;
  for (let i = 0; i < 60 * 40; i++) {
    stepPress(s, t, true, 1 / 60);
    split ||= isSplit(s.dmax);
    if (isPopped(s.dmax)) most = Math.max(most, s.give);
  }
  assert.ok(split);
  assert.ok(most > 0.02, `give ${most}`);
  assert.ok(s.F > 0.95, `F ${s.F}`);
  assert.ok(s.dmax >= RADIO.h - RADIO.solid - 1e-3, `dmax ${s.dmax}`);
});

import { PHONE, phoneElastic, phoneLoad, isKinked } from '../press/src/phone.ts';

const phone = () => ({ h: PHONE.h, load: phoneLoad, spring: 0.006, elastic: phoneElastic });

test('phone: the glass crack drops the load a little, the kink a lot', () => {
  const c = PHONE.crack, k = PHONE.kink;
  assert.ok(phoneLoad(c - 1e-4, c - 1e-4) > phoneLoad(c + 1e-4, c + 1e-4) + 0.04);
  assert.ok(phoneLoad(k - 1e-4, k - 1e-4) > phoneLoad(k + 1e-4, k + 1e-4) + 0.2);
  assert.equal(phoneLoad(0.4, 0.4), 0);
});

test('phone: a held ram folds it in half, then stalls on the stack', () => {
  const s = makePress(), t = phone();
  let gave = 0;
  for (let i = 0; i < 60 * 40; i++) { stepPress(s, t, true, 1 / 60); if (isKinked(s.dmax)) gave = Math.max(gave, s.give); }
  assert.ok(gave > 0.01, `give ${gave}`);
  assert.ok(s.F > 0.95, `F ${s.F}`);
  assert.ok(s.dmax >= PHONE.h - PHONE.solid - 1e-3, `dmax ${s.dmax}`);
});

import { ALARM, alarmElastic, alarmLoad, isPopped as alarmPopped, isSpilled } from '../press/src/alarm.ts';

const alarm = () => ({ h: ALARM.h, load: alarmLoad, spring: 0.006, elastic: alarmElastic });

test('alarm clock: the glass pop and the spill drop the load', () => {
  const p = ALARM.drum + ALARM.pop, s = ALARM.drum + ALARM.spill;
  assert.ok(alarmLoad(p - 1e-4, p - 1e-4) > alarmLoad(p + 1e-4, p + 1e-4) + 0.25);
  assert.ok(alarmLoad(s - 1e-4, s - 1e-4) > 0.85);
  assert.equal(alarmLoad(s + 1e-3, s + 1e-3), 0);
});

test('alarm clock: a held ram pops the glass, spills the works, then stalls', () => {
  const st = makePress(), t = alarm();
  let gave = 0;
  for (let i = 0; i < 60 * 40; i++) { stepPress(st, t, true, 1 / 60); if (isSpilled(st.dmax)) gave = Math.max(gave, st.give); }
  assert.ok(alarmPopped(st.dmax));
  assert.ok(gave > 0.02, `give ${gave}`);
  assert.ok(st.F > 0.95, `F ${st.F}`);
  assert.ok(st.dmax >= ALARM.h - ALARM.solid - 1e-3, `dmax ${st.dmax}`);
});

import { TOAST, toastElastic, toastLoad, isShot, isSnapped } from '../press/src/toaster.ts';

const toaster = () => ({ h: TOAST.h, load: toastLoad, spring: 0.006, elastic: toastElastic });

test('toaster: the buckle and the tray shot drop the load', () => {
  const b = TOAST.buckle, s = TOAST.shoot;
  assert.ok(toastLoad(b - 1e-4) > toastLoad(b + 1e-4, b + 1e-4) + 0.2);
  assert.ok(toastLoad(s - 1e-4, s - 1e-4) > 0.7);
  assert.equal(toastLoad(s + 1e-3, s + 1e-3), 0);
});

test('toaster: a held ram snaps the lever, shoots the tray, then stalls', () => {
  const st = makePress(), t = toaster();
  let gave = 0;
  for (let i = 0; i < 60 * 40; i++) { stepPress(st, t, true, 1 / 60); if (isShot(st.dmax)) gave = Math.max(gave, st.give); }
  assert.ok(isSnapped(st.dmax));
  assert.ok(gave > 0.02, `give ${gave}`);
  assert.ok(st.F > 0.95, `F ${st.F}`);
  assert.ok(st.dmax >= TOAST.h - TOAST.solid - 1e-3, `dmax ${st.dmax}`);
});

import { KEYS, BOTTOM, keysElastic, keysLoad, isCracked as keysCracked, isSnapped as feetSnapped } from '../press/src/keyboard.ts';

const keyboard = () => ({ h: KEYS.h, load: keysLoad, spring: 0.006, elastic: keysElastic });

test('keyboard: the feet snap, the caps pop, the case cracks', () => {
  const f = KEYS.feet, c = KEYS.crack;
  assert.ok(keysLoad(f - 1e-4) > keysLoad(f + 1e-4, f + 1e-4) + 0.2);
  assert.equal(keysLoad((f + KEYS.tilt) / 2, f), 0);
  assert.ok(keysLoad(BOTTOM + 0.0099, BOTTOM + 0.0099) > keysLoad(BOTTOM + 0.0101, BOTTOM + 0.0101) + 0.05);
  assert.ok(keysLoad(c - 1e-4, c - 1e-4) > 0.8);
  assert.ok(keysLoad(c + 1e-4, c + 1e-4) < 0.2);
});

test('keyboard: a held ram snaps the feet, cracks the case, then stalls', () => {
  const st = makePress(), t = keyboard();
  let gave = 0;
  for (let i = 0; i < 60 * 40; i++) { stepPress(st, t, true, 1 / 60); if (keysCracked(st.dmax)) gave = Math.max(gave, st.give); }
  assert.ok(feetSnapped(st.dmax));
  assert.ok(gave > 0.02, `give ${gave}`);
  assert.ok(st.F > 0.95, `F ${st.F}`);
  assert.ok(st.dmax >= KEYS.h - KEYS.solid - 1e-3, `dmax ${st.dmax}`);
});
