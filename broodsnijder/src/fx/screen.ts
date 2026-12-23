import * as THREE from 'three';
import { setVoid } from '../ways/void.ts';
import { pyro, RING_MARK, RING_PERCH } from '../ways/ring.ts';
import { putOnBy } from '../ways/regular.ts';
import { flyUfo, FROST, pigeonsIn, UFO_AT, UFO_FAR, ufoHigh, ufoHover, ufoStays } from '../ways/pigeons.ts';
import { GRAVE, puffAt, puffSoil } from '../ways/grave.ts';
import { clearWorks } from '../ways/clockwork.ts';
import { CLAW_AT } from '../ways/claw.ts';
import { arr, arrive } from '../ways/arrivals.ts';
import { DEV, S, smooth, tween } from '../util.ts';
import { vars } from '../state.ts';
import { cam } from '../shots.ts';
import { TOP } from '../values.ts';
import { shapeBag } from '../scene/three.ts';
import { CARD_BAGGED, CARD_BAGGET, CARD_PLACED, CARD_WANTED, freezeCard } from '../scene/cards.ts';
import { animPick, bagCut, cuts, forcedSpecial, frozen, PUT_WAYS, SMOKE, specialMode, ui } from '../main.ts';
import { autoPull, setPower } from '../machine/power.ts';
import { loafZ } from '../machine/pose.ts';
import { BAG_X, BAG_Z, LOAF_LEN, REST } from '../layout.ts';
import { hover } from '../input.ts';
import { SLICES } from '../loaf.ts';
import { clearCrumbs, spawnCrumb, V } from './crumbs.ts';
import { BREADS, drawLevers, drawSpecial, IN_BAG, ORDER, OWN_IN_BAG, OWN_TO_BAG, PUT_NAMES, SPECIAL_RATE, SPECIALS, TO_BAG, trait } from '../breads.ts';
import { clamp01, inn, io, out } from '../arrivals.ts';
export const PAIRS = Math.ceil(SLICES / 2), MIDF = Math.floor(SLICES / 2);
export function drawCut(list: string[], last: string, force: string) {
  if (force && (list.includes(force) || OWN_TO_BAG.includes(force) || OWN_IN_BAG.includes(force))) return force;
  let v = last;
  while (v === last) v = list[Math.floor(Math.random() * list.length)];
  return v;
}

export function drawFx(now: number) {
  const manga = cam.shot === 'manga';
  const on = manga || S.white > 0.01 || S.lines > 0.01 || S.dark > 0.01 || S.slash > 0 || S.tw > 0 || S.flashes > 0;
  if (!on && !vars.fxDirty) return;
  const w = vars.fxCanvas.width, h = vars.fxCanvas.height, g = vars.fxCtx;
  g.clearRect(0, 0, w, h);
  vars.fxDirty = on;
  if (!on) return;
  if (S.dark > 0.01) { g.fillStyle = `rgba(6, 4, 2, ${0.62 * S.dark})`; g.fillRect(0, 0, w, h); }
  // The manga gutters: two thick black bands, slanted, over the panel joins.
  if (manga) {
    g.fillStyle = '#060504';
    for (const [u, lean] of [[1 / 3, 0.035], [2 / 3, -0.035]]) {
      const x = u * w, gw = w * 0.018, d = lean * w;
      g.beginPath(); g.moveTo(x - gw + d, 0); g.lineTo(x + gw + d, 0); g.lineTo(x + gw - d, h); g.lineTo(x - gw - d, h); g.closePath(); g.fill();
    }
  }
  if (S.white > 0.01) { g.fillStyle = `rgba(255, 255, 255, ${0.85 * S.white})`; g.fillRect(0, 0, w, h); }
  if (S.lines > 0.01) {
    // One seed per 90 ms: the lines jump, then hold.
    let seed = 1 + Math.floor(now / 90) * 7919 % 2147483646;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const cx = w / 2, cy = h / 2, far = Math.hypot(w, h);
    // The lines stay outside an oval round the subject.
    const rx = w * 0.4, ry = Math.min(h * 0.4, w * 0.19);
    for (let i = 0; i < 64; i++) {
      const a = r() * Math.PI * 2, width = 0.004 + r() * 0.016, reach = 1 + r() * 0.5;
      const c = Math.cos(a), s = Math.sin(a), ink = r() < 0.6;
      g.fillStyle = ink ? `rgba(8, 5, 2, ${0.55 * S.lines})` : `rgba(255, 244, 222, ${0.3 * S.lines})`;
      g.beginPath();
      g.moveTo(cx + c * rx * reach, cy + s * ry * reach);
      g.lineTo(cx + Math.cos(a - width) * far, cy + Math.sin(a - width) * far);
      g.lineTo(cx + Math.cos(a + width) * far, cy + Math.sin(a + width) * far);
      g.fill();
    }
  }
  if (S.flashes > 0) {
    // Cameras in the dark: a few small flashes, in new places every 90 ms.
    let seed = 7 + Math.floor(now / 90) * 104729 % 2147483646;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const box = Math.max(0, (h - w / 2.39) / 2), count = Math.round(5 * S.flashes);
    g.fillStyle = 'rgba(255, 252, 240, 0.9)';
    for (let i = 0; i < count; i++) {
      const x = r() * w, y = box + r() * (h - 2 * box) * 0.55, a = h * (0.006 + r() * 0.012);
      g.beginPath(); g.moveTo(x - a * 2.2, y); g.lineTo(x, y - a * 0.35); g.lineTo(x + a * 2.2, y); g.lineTo(x, y + a * 0.35); g.fill();
      g.beginPath(); g.moveTo(x, y - a * 2.2); g.lineTo(x - a * 0.35, y); g.lineTo(x, y + a * 2.2); g.lineTo(x + a * 0.35, y); g.fill();
    }
  }
  if (S.tw > 0) {
    // The twinkle: a four-point star that opens and shuts, with a hot core.
    const k = Math.sin(clamp01(S.tw) * Math.PI), x = S.twX * w, y = S.twY * h, len = h * 0.16 * k, thin = Math.max(1, h * 0.006 * k);
    g.save();
    g.translate(x, y); g.rotate(0.2 + S.tw * 0.9);
    g.fillStyle = `rgba(255, 252, 240, ${0.95 * k})`;
    for (let q = 0; q < 4; q++) {
      const far = q % 2 ? len * 0.55 : len;
      g.beginPath(); g.moveTo(0, -thin); g.lineTo(far, 0); g.lineTo(0, thin); g.fill();
      g.rotate(Math.PI / 2);
    }
    g.rotate(Math.PI / 4);
    for (let q = 0; q < 4; q++) { g.beginPath(); g.moveTo(0, -thin * 0.7); g.lineTo(len * 0.28, 0); g.lineTo(0, thin * 0.7); g.fill(); g.rotate(Math.PI / 2); }
    g.beginPath(); g.arc(0, 0, thin * 2.2, 0, 6.3); g.fill();
    g.restore();
  }
  if (S.slash > 0) {
    // One tapered stroke, corner to corner of the film frame; it thins as it fades.
    const k = S.slash, box = Math.max(0, (h - w / 2.39) / 2);
    const x0 = w * 0.04, y0 = h - box - (h - 2 * box) * 0.18, x1 = w * 0.96, y1 = box + (h - 2 * box) * 0.2;
    const head = Math.min(1, k * 3.2), tail = clamp01(k * 3.2 - 1.6) * 0.6;
    const ax = x0 + (x1 - x0) * tail, ay = y0 + (y1 - y0) * tail, bx = x0 + (x1 - x0) * head, by = y0 + (y1 - y0) * head;
    const t = (1 - k) * h * 0.012 * S.slashW, nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny) || 1;
    g.fillStyle = `rgba(255, 250, 238, ${Math.min(1, (1 - k) * 1.6)})`;
    g.beginPath();
    g.moveTo(ax, ay);
    g.lineTo((ax + bx) / 2 + nx / nl * t, (ay + by) / 2 + ny / nl * t);
    g.lineTo(bx, by);
    g.lineTo((ax + bx) / 2 - nx / nl * t, (ay + by) / 2 - ny / nl * t);
    g.fill();
  }
}
export async function bagIt() {
  if (S.mode !== 'fanned') return;
  const ep = vars.epoch;
  S.mode = 'bagging';
  bagCut.step = '';
  hover();
  const g = vars.loaf.group, from = g.position.clone();
  // gone: the saucer took the bag, so it does not leave by hand.
  let gone = false;
  const split0 = S.split;
  const eyes0 = S.eyes;
  await tween(0.35, k => { S.fan = 1 - k; S.split = split0 * (1 - k); S.eyes = eyes0 * (1 - k); });
  if (ep !== vars.epoch) return;
  // S.lead: the loaf's front end, in the bag's own x. The paper follows it.
  const slideTo = (k: number) => { g.position.x = from.x + (BAG_X - 0.06 - from.x) * k; g.position.z = from.z + (BAG_Z - from.z) * k; S.lead = g.position.x - LOAF_LEN / 2 - BAG_X; shapeBag(); };
  if (!cuts || frozen) {
    // The plain bagging: one wide shot.
    await tween(0.8, slideTo);
    if (ep !== vars.epoch) return;
    await tween(0.32, k => { S.pinch = k; shapeBag(); }, out);
    if (ep !== vars.epoch) return;
    await tween(0.22, k => { S.clip = k; }, out);
    if (ep !== vars.epoch) return;
  } else {
    // The transport is a cut (Tom, 2026-11-30). First the camera runs beside the loaf along the chute.
    // A special with the full treatment brings its own before bag cut, unless Dev names one.
    bagCut.step = 'to';
    S.take = bagCut.to = !bagCut.forceTo && trait('toBag') ? trait('toBag') : drawCut(TO_BAG, bagCut.to, bagCut.forceTo);
    if (S.take === 'jump') {
      // The jump: two hops along the chute to the bag, moving in steps, as a sprite does.
      S.take = 'jumpSide';
      await tween(1.3, k => { const u = Math.round(k * 12) / 12; slideTo(0.62 * u); g.position.y = TOP + Math.abs(Math.sin(u * Math.PI * 2)) * 0.26; }, v => v);
      g.position.y = TOP; S.jolt = 0.3;
      if (ep !== vars.epoch) return;
    } else if (S.take === 'bagDock') {
      // Bag docking: the bag drifts in from far off, turning, squares up to the chute, and the loaf docks into it.
      const bx = -1.7, by = 0.9;
      await tween(1.7, k => { const e = io(k); S.bagX = bx * (1 - e); S.bagY = by * (1 - e); vars.bag.rotation.set(0.6 * (1 - e), 0.9 * (1 - e), 0.4 * (1 - e)); }, v => v);
      vars.bag.rotation.set(0, 0, 0); S.bagX = 0; S.bagY = 0;
      if (ep !== vars.epoch) return;
      await tween(1.3, k => slideTo(0.62 * k), io);
      if (ep !== vars.epoch) return;
    } else if (S.take === 'beamCarry') {
      // The beam carry: the saucer comes over, and the loaf floats to the bag in its beam, turning slowly.
      const had = S.ufoOn;
      S.ufoOn = true; S.beam = 1;
      await tween(1.7, k => {
        slideTo(0.62 * io(k));
        g.position.y = TOP + Math.sin(k * Math.PI) * 0.3;
        g.rotation.set(0, Math.sin(k * Math.PI) * 0.6, 0);
        UFO_AT.set(g.position.x, TOP + 1.3, g.position.z);
      }, v => v);
      g.rotation.set(0, 0, 0); g.position.y = TOP; S.beam = 0;
      if (!had && !ufoStays()) S.ufoOn = false;
      if (ep !== vars.epoch) return;
    } else if (S.take === 'dash') {
      // The dash: two frames and it is there; the shutter smears it, speed lines burst.
      S.lines = 1;
      await tween(0.09, k => slideTo(0.62 * k), v => v);
      if (ep !== vars.epoch) return;
      S.jolt = 0.6;
      await tween(0.7, k => { S.lines = 1 - k; });
      S.lines = 0;
    } else if (S.take === 'held') {
      // The held frame: halfway down the slide stops; the picture and its grain hold, a little bleached.
      await tween(0.75, k => slideTo(0.31 * k), v => v * (2 - v));
      if (ep !== vars.epoch) return;
      S.freeze = true; S.mono = 0.3; S.jolt = 0.25;
      await tween(0.8, () => {});
      S.freeze = false; S.mono = 0;
      if (ep !== vars.epoch) return;
      await tween(0.75, k => slideTo(0.31 + 0.31 * k), v => v * v);
    } else await tween(1.5, k => slideTo(0.62 * k), io);
    if (ep !== vars.epoch) return;
    // Then the loaf fills the bag. From inside, it comes at the lens and shuts out the light.
    bagCut.step = 'in';
    if (DEV.stopAt === 'in') return;
    const into = bagCut.into = !bagCut.forceIn && trait('inBag') ? trait('inBag') : drawCut(IN_BAG, bagCut.into, bagCut.forceIn);
    // The item get keeps the flat side-on view.
    S.take = into === 'itemGet' ? 'jumpSide' : into;
    // The final blow: the bag goes black against the red sky.
    if (into === 'finalBlow') vars.bagKit.ink(1);
    // Some in-bag cuts bring their own effect: crumbs ahead, a dimming, see-through paper, a glow.
    if (into === 'crumbsFirst') puffAt(-1.08, TOP + 0.2, BAG_Z, 40, 0.5, null, 0.1, 1.4);
    if (into === 'backlit') vars.bagKit.glow(1);
    await tween(1.0, k => {
      slideTo(0.62 + 0.24 * k);
      if (into === 'lastLight') S.dark = 0.9 * k * k;
      if (into === 'xray') vars.bagKit.see(Math.sin(Math.min(1, k * 1.3) * Math.PI));
    }, out);
    vars.bagKit.see(0);
    if (ep !== vars.epoch) { S.dark = 0; vars.bagKit.glow(0); return; }
    // The breath: the bag puffs out once and settles.
    await tween(0.35, k => { if (into === 'breath') { const b = Math.sin(k * Math.PI); vars.bag.scale.set(1, 1 + 0.09 * b, 1 + 0.12 * b); } });
    vars.bag.scale.set(1, 1, 1); S.dark = 0; vars.bagKit.glow(0);
    if (ep !== vars.epoch) return;
    // The item get: the bag blinks three times and a coin pops out over it.
    if (into === 'itemGet') {
      for (let i = 0; i < 6; i++) { vars.bag.visible = i % 2 === 1; await tween(0.08, () => {}); if (ep !== vars.epoch) { vars.bag.visible = true; return; } }
      vars.bag.visible = true;
      await tween(0.6, k => { S.coin = k; }, v => v);
      S.coin = 0;
      if (ep !== vars.epoch) return;
    }
    // The seal: the mouth shuts like a hatch, with a puff of frozen air.
    if (into === 'seal') {
      puffAt(-0.48, TOP + 0.15, BAG_Z, 36, 0.5, FROST, 0.12, 1.2);
      await tween(0.3, k => { S.pinch = k; shapeBag(); }, out);
      if (ep !== vars.epoch) return;
      await tween(0.5, () => {});
      if (ep !== vars.epoch) return;
    }
    // The anime bag gets its card: BREAD BAGGED, in the same stencil.
    if (into === 'finalBlow') {
      // A light grade keeps the red sky red behind the black bag.
      const ok = await freezeCard(CARD_BAGGED, 1.5, ep, '', 0.3);
      vars.bagKit.ink(0);
      if (!ok) return;
    }
    // The last of the slide happens out of sight, under the cut.
    slideTo(1);
    bagCut.step = 'wrap';
    if (DEV.stopAt === 'wrap') return;
    if (trait('wrap') === 'bagGet') {
      // Bag get: the mouth folds in steps, and the card says what was won.
      S.take = 'jumpSide';
      await tween(0.4, k => { S.pinch = Math.round(k * 4) / 4; shapeBag(); }, v => v);
      if (ep !== vars.epoch) return;
      if (!(await freezeCard(CARD_BAGGET, 1.5, ep, 'pixel', 0))) return;
      S.take = '';
    } else if (trait('wrap') === 'clampDrift') {
      // The clamp: the clip locks on like a docking clamp.
      S.take = 'clip2';
      if (S.pinch < 1) await tween(0.3, k => { S.pinch = Math.max(S.pinch, k); shapeBag(); });
      if (ep !== vars.epoch) return;
      await tween(0.25, k => { S.clip = Math.max(0.002, k * k); }, v => v);
      if (ep !== vars.epoch) return;
      S.clip = 1; S.jolt = 0.5;
      await tween(0.6, () => {});
      if (ep !== vars.epoch) return;
      // Then the bag drifts away into the stars, turning, smaller and smaller.
      S.take = ''; S.loafOn = 0;
      await tween(3.2, k => { const e = k * k; S.bagX = -5 * e; S.bagY = 2.4 * e; vars.bag.rotation.set(k * 1.1, k * 1.7, k * 0.5); }, v => v);
      if (ep !== vars.epoch) return;
      vars.bag.rotation.set(0, 0, 0); gone = true;
    } else if (trait('wrap') === 'beamUp') {
      // The saucer takes the bag: it comes over the bag, the mouth folds, and the bag rises into it.
      S.take = 'bagLift'; S.ufoOn = true;
      const over = new THREE.Vector3(BAG_X, TOP + 1.35, BAG_Z);
      await flyUfo(0.6, UFO_AT.clone(), over);
      if (ep !== vars.epoch) return;
      await tween(0.35, k => { S.pinch = k; shapeBag(); S.beam = k; });
      if (ep !== vars.epoch) return;
      S.loafOn = 0;
      await tween(1.4, k => { S.bagY = 0.98 * io(k); vars.bag.scale.setScalar(1 - 0.92 * smooth(clamp01((k - 0.65) / 0.35))); }, v => v);
      if (ep !== vars.epoch) return;
      S.beam = 0; vars.bag.visible = false;
      // It leaves fast; a twinkle marks where it went.
      await flyUfo(0.45, over, UFO_FAR, inn);
      if (ep !== vars.epoch) return;
      S.ufoOn = false;
      markTwinkle(UFO_FAR);
      await tween(0.45, k => { S.tw = k; }, v => v);
      if (ep !== vars.epoch) return;
      S.tw = 0; vars.bag.scale.set(1, 1, 1); vars.bag.visible = true; gone = true;
      S.take = '';
    } else {
    // The wrap is a cut: close on the mouth as the paper folds shut, slowly.
    S.take = 'clip';
    await tween(1.1, k => { S.pinch = k; shapeBag(); }, io);
    if (ep !== vars.epoch) return;
    await tween(0.3, () => {});
    if (ep !== vars.epoch) return;
    // The clip is a cut: tighter still. It drops on, the frame jolts, and it twinkles.
    S.take = 'clip2';
    await tween(0.5, () => {});
    if (ep !== vars.epoch) return;
    await tween(0.2, k => { S.clip = Math.max(0.002, k * k); }, v => v);
    if (ep !== vars.epoch) return;
    S.clip = 1; S.jolt = 0.4;
    if (trait('wrap') === 'impact') {
      // The impact frame: two pictures in hard black and white, and a white flash.
      S.mono = 1; S.white = 0.9; S.jolt = 1;
      await tween(0.09, () => {});
      S.mono = 0;
      if (ep !== vars.epoch) return;
    }
    markTwinkle(V.set(BAG_X + 0.485, TOP + 0.09, BAG_Z));
    await tween(0.45, k => { S.tw = k; }, v => v);
    if (ep !== vars.epoch) return;
    S.tw = 0;
    await tween(0.6, () => {});
    if (ep !== vars.epoch) return;
    S.take = '';
    }
  }
  if (!gone) {
    // The closed bag hides the loaf.
    S.loafOn = 0;
    await tween(0.25, () => {});
    if (ep !== vars.epoch) return;
    // The bag lifts off the shelf and leaves, as if carried.
    await tween(0.8, k => { S.bagY = 0.9 * k * k; S.bagX = -2.4 * k * k * k; vars.crumbs.sweep = 1 - k; }, v => v);
    if (ep !== vars.epoch) return;
  }
  bagCut.step = 'done';
  if (DEV.stopAt === 'done') return;
  S.pinch = 0; S.clip = 0; S.lead = Infinity; S.p = 0; S.bagX = 0; S.gate = 0; S.hard = false; S.bloom = false; S.split = 0; S.blast = 0; S.surge = 0; S.eyes = 0; S.special = '';
  // The next bread type takes its turn.
  vars.breadAt = (vars.breadAt + 1) % ORDER.length;
  vars.BREAD = BREADS[ORDER[vars.breadAt]];
  clearWorks();
  S.sprout = 0; S.flip = 0; S.planet = 0; vars.bag.rotation.set(0, 0, 0);
  // A loaf that a cut left flat or small gets its size back.
  arr.sx = arr.sy = arr.sz = 1;
  vars.loaf.group.visible = false;
  vars.loaf = vars.loaves[ORDER[vars.breadAt]];
  ui.choice?.set(ORDER[vars.breadAt]);
  clearCrumbs();
  shapeBag();
  // A new bag drops onto the shelf, then a fresh loaf slides in.
  await tween(0.5, k => { S.bagY = 1.6 * (1 - k); }, out);
  if (ep !== vars.epoch) return;
  // The new loaf arrives in one of thirty ways.
  if (!(await arrive(ep))) return;
  S.mode = 'rest';
  hover();
}
// The loaf hops from where it is into the cradle.
// Where the loaf is on the film frame, 0 to 1 each way: the twinkle sits there.
export function markTwinkle(point: THREE.Vector3) {
  V.copy(point).project(vars.camera);
  // The film bars crop a cut shot, so the mark stays inside them. The wide shot has no bars.
  const band = cam.shot === 'wide' ? 0.46 : 0.5 * Math.min(1, (vars.W / 2.39) / vars.H) - 0.04;
  S.twX = THREE.MathUtils.clamp(V.x * 0.5 + 0.5, 0.06, 0.94);
  S.twY = THREE.MathUtils.clamp(0.5 - V.y * 0.5, 0.5 - band, 0.5 + band);
}
// The fly-in (Tom, 2026-11-29): the loaf flies along the lines, spins, leaves up the sky in a twinkle;
// the blades wake; a second twinkle, and the loaf comes down from it into the cradle.
export async function flyIn() {
  const ep = vars.epoch;
  S.mode = 'placing';
  const g = vars.loaf.group;
  g.rotation.order = 'ZYX';
  setVoid(true);
  for (const [take, sec] of [['fly1', 0.7], ['fly2', 0.7], ['fly3', 0.75]] as [string, number][]) {
    S.take = take;
    await tween(sec, () => {});
    if (ep !== vars.epoch) return;
  }
  // The launch, then the twinkle where the loaf went.
  S.take = 'fly4'; S.up = 0;
  await tween(0.6, k => { S.up = k; }, v => v);
  if (ep !== vars.epoch) return;
  markTwinkle(g.position);
  S.loafOn = 0;
  await tween(0.45, k => { S.tw = k; }, v => v);
  if (ep !== vars.epoch) return;
  S.tw = 0; S.up = 0;
  // The blades wake.
  setVoid(false);
  g.rotation.set(0, 0, 0);
  S.take = 'rev';
  await tween(0.9, k => { S.rev = k; });
  if (ep !== vars.epoch) return;
  // The second twinkle, high in the dark over the machine.
  S.twX = 0.74; S.twY = 0.5 - 0.3 * Math.min(1, (vars.W / 2.39) / vars.H);
  await tween(0.45, k => { S.tw = k; }, v => v);
  if (ep !== vars.epoch) return;
  S.tw = 0;
  // The trail: the camera chases the loaf in, and the lens widens to a fisheye.
  S.take = 'trail'; S.loafOn = 1; S.trail = 0; S.lines = 0.7;
  await tween(1.15, k => { S.trail = k * k; }, v => v);
  if (ep !== vars.epoch) return;
  S.lines = 0; S.trail = 0;
  // The drop: the loaf comes down fast into the cradle, on from where the trail left it.
  S.take = 'slam';
  const to = new THREE.Vector3(0, TOP, loafZ(0));
  await tween(0.26, k => { const far = 1 - k * k; g.position.set(to.x - 0.05 * far, to.y + 0.95 * far, to.z - 0.78 * far); g.rotation.set(0, 0, 1.2 * far); }, v => v);
  if (ep !== vars.epoch) return;
  g.position.copy(to); g.rotation.set(0, 0, 0);
  S.jolt = 1; S.rev = 0;
  for (let i = 0; i < 26; i++) spawnCrumb(to.z, 1.4);
  // Two beats of impact, then the freeze and the card.
  await tween(0.16, () => {});
  if (ep !== vars.epoch) return;
  if (trait('cards') && !(await freezeCard(CARD_PLACED, 1.7, ep))) return;
  await tween(0.45, () => {});
  if (ep !== vars.epoch) return;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// The orbit arrival: two slow takes among the stars, then the loaf docks with the machine.
export async function orbitIn() {
  const ep = vars.epoch;
  S.mode = 'placing';
  const g = vars.loaf.group;
  g.rotation.order = 'ZYX';
  setVoid(true);
  S.take = 'sp1';
  await tween(2.4, () => {});
  if (ep !== vars.epoch) return;
  S.take = 'sp2';
  await tween(2.0, () => {});
  if (ep !== vars.epoch) return;
  // The machine waits alone among the stars.
  setVoid(true, true);
  S.take = 'dock'; S.dock = 0;
  await tween(3.4, k => { S.dock = k; }, v => v);
  if (ep !== vars.epoch) return;
  g.position.set(0, TOP, loafZ(0)); g.rotation.set(0, 0, 0);
  S.jolt = 0.25;
  await tween(0.35, () => {});
  if (ep !== vars.epoch) return;
  // The counter comes back with the wide shot.
  setVoid(false);
  S.take = ''; S.dock = 0;
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// The western arrival: the standoff, the stares, the twitch, the draw.
export async function westernIn() {
  const ep = vars.epoch;
  S.mode = 'placing';
  const g = vars.loaf.group;
  // The cut hides the loaf's step to its mark: off to the side, clear of the machine's stare.
  g.position.set(1.28, 0, 0.9); g.rotation.set(0, 0, 0);
  S.take = 'duel';
  await tween(3.0, k => { S.weed = k; }, v => v);
  if (ep !== vars.epoch) return;
  S.weed = 0;
  // The stares: each cut is shorter and closer than the last.
  for (const [take, sec] of [['eyesM', 1.1], ['eyesL', 1.1], ['eyesM2', 0.8], ['eyesL2', 0.8], ['eyesM2', 0.5], ['eyesL2', 0.5]] as [string, number][]) {
    S.take = take;
    await tween(sec, () => {});
    if (ep !== vars.epoch) return;
  }
  // The knob twitches.
  S.take = 'knob'; S.auto = true;
  await tween(1.0, k => { S.a = 0.035 * Math.max(0, Math.sin(k * Math.PI * 5)) * (k > 0.25 ? 1 : 0); }, v => v);
  S.a = 0; S.auto = false;
  if (ep !== vars.epoch) return;
  // The draw: back to the standoff, and the loaf is in the cradle before the eye can follow.
  S.take = 'duel';
  await tween(0.5, () => {});
  if (ep !== vars.epoch) return;
  const from = g.position.clone(), to = new THREE.Vector3(0, TOP, loafZ(0));
  await tween(0.17, k => { g.position.lerpVectors(from, to, k); g.position.y += Math.sin(k * Math.PI) * 0.75; g.rotation.x = k * Math.PI * 2; }, v => v);
  if (ep !== vars.epoch) return;
  g.position.copy(to); g.rotation.set(0, 0, 0);
  S.jolt = 1;
  for (let i = 0; i < 30; i++) spawnCrumb(to.z, 1.5);
  await tween(0.7, () => {});
  if (ep !== vars.epoch) return;
  if (!(await freezeCard(CARD_WANTED, 2.0, ep, 'poster', 0))) return;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// The saucer arrival: it swoops in, lowers the loaf down its beam, and leaves in a twinkle.
export async function ufoIn() {
  const ep = vars.epoch;
  S.mode = 'placing';
  const g = vars.loaf.group;
  g.rotation.order = 'ZYX';
  // The loaf is aboard: out of sight until the beam comes on.
  S.loafOn = 0;
  S.take = 'sky'; S.ufoOn = true; S.beam = 0;
  const over = ufoHover(loafZ(0));
  await flyUfo(1.8, UFO_FAR, over);
  if (ep !== vars.epoch) return;
  await tween(0.6, () => {});
  if (ep !== vars.epoch) return;
  S.take = 'beam';
  await tween(0.3, k => { S.beam = k; });
  if (ep !== vars.epoch) return;
  S.loafOn = 1; S.ride = 0;
  await tween(2.8, k => { S.ride = k; }, v => v);
  if (ep !== vars.epoch) return;
  S.ride = -1;
  g.position.set(0, TOP, loafZ(0)); g.rotation.set(0, 0, 0);
  S.jolt = 0.2; S.beam = 0;
  await tween(0.4, () => {});
  if (ep !== vars.epoch) return;
  if (ufoStays()) {
    // In the saucer scene it rises and stays overhead, and the cut starts by itself.
    await flyUfo(0.8, over, ufoHigh());
    if (ep !== vars.epoch) return;
  } else {
    // It leaves fast; a twinkle marks where it went.
    S.take = 'sky';
    await flyUfo(0.4, over, UFO_FAR, inn);
    if (ep !== vars.epoch) return;
    S.ufoOn = false;
    markTwinkle(UFO_FAR);
    await tween(0.45, k => { S.tw = k; }, v => v);
    if (ep !== vars.epoch) return;
    S.tw = 0;
  }
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
  // No hand on the lever: the beam pulls it.
  if (ufoStays()) { setPower(true); tween(0.4, () => {}).then(() => { if (ep === vars.epoch && S.mode === 'loaded') autoPull(); }); }
}
// The 8-bit arrival: the loaf hops down a stair of blocks, under coins, into the cradle.
export async function bitIn() {
  const ep = vars.epoch;
  S.mode = 'placing';
  const g = vars.loaf.group;
  S.take = 'bit'; S.hop = 0;
  await tween(0.7, () => {});
  if (ep !== vars.epoch) return;
  // Four hops; the last is the long one, over the lever.
  for (let i = 0; i < 4; i++) {
    await tween(i === 3 ? 0.7 : 0.48, k => { S.hop = i + k; }, v => v);
    if (ep !== vars.epoch) return;
    await tween(0.16, () => {});
    if (ep !== vars.epoch) return;
  }
  S.hop = -1;
  g.position.set(0, TOP, loafZ(0)); g.rotation.set(0, 0, 0);
  S.jolt = 0.5;
  for (let i = 0; i < 20; i++) spawnCrumb(loafZ(0), 1.3);
  await tween(0.8, () => {});
  if (ep !== vars.epoch) return;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// The claw arrival: it trundles in with the loaf, stops too hard, lowers in jerks, slips, lets go.
export async function clawIn() {
  const ep = vars.epoch;
  S.mode = 'placing';
  const g = vars.loaf.group, z = loafZ(0), high = TOP + 1.3;
  g.rotation.order = 'ZYX';
  S.take = 'claw1'; S.clawOn = true; S.held = true; S.grip = 0; S.sag = 0; S.swing = 0.1;
  // It runs along its rail at one speed, then stops dead: the loaf swings wide.
  await tween(2.2, k => { CLAW_AT.set(3.0 - 3.0 * k, high, z); }, v => v);
  if (ep !== vars.epoch) return;
  S.swing = 0.42;
  await tween(1.5, k => { S.swing = 0.42 * (1 - k) + 0.05; });
  if (ep !== vars.epoch) return;
  // Down in three jerks.
  S.take = 'claw2';
  let y = high;
  for (const next of [TOP + 1.02, TOP + 0.8, TOP + 0.62]) {
    const from = y;
    await tween(0.3, k => { CLAW_AT.y = from + (next - from) * k; }, v => v);
    if (ep !== vars.epoch) return;
    S.swing = 0.14;
    await tween(0.32, k => { S.swing = 0.14 * (1 - k) + 0.03; });
    if (ep !== vars.epoch) return;
    y = next;
  }
  // The slip: the loaf drops a little in the prongs. A long moment.
  S.sag = 0.07; S.grip = 0.22; S.jolt = 0.35; S.swing = 0.1;
  await tween(0.9, () => {});
  if (ep !== vars.epoch) return;
  // It lets go.
  S.grip = 1; S.held = false;
  const from = g.position.clone(), to = new THREE.Vector3(0, TOP, z);
  await tween(0.2, k => { g.position.lerpVectors(from, to, k * k); g.rotation.z *= 0.6; }, v => v);
  if (ep !== vars.epoch) return;
  g.position.copy(to); g.rotation.set(0, 0, 0);
  S.jolt = 0.7;
  for (let i = 0; i < 24; i++) spawnCrumb(z, 1.4);
  await tween(0.45, () => {});
  if (ep !== vars.epoch) return;
  await tween(0.6, k => { CLAW_AT.y = TOP + 0.62 + 2.4 * k * k; }, v => v);
  if (ep !== vars.epoch) return;
  S.clawOn = false; S.sag = 0;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// The risen arrival: a grave on the counter by moonlight; the earth stirs; the loaf rises and glides home.
export async function risenIn() {
  const ep = vars.epoch;
  S.mode = 'placing';
  const g = vars.loaf.group;
  g.rotation.order = 'ZYX';
  // The loaf lies under the mound.
  S.loafOn = 0; S.graveOn = true;
  S.take = 'grave';
  await tween(2.4, () => {});
  if (ep !== vars.epoch) return;
  // The earth stirs: three small shocks, each stronger.
  S.take = 'mound';
  for (const kick of [0.5, 0.8, 1.2]) {
    S.jolt = 0.25 * kick;
    puffSoil(Math.round(10 * kick), kick);
    await tween(0.6, () => {});
    if (ep !== vars.epoch) return;
  }
  // It rises.
  S.take = 'rise'; S.loafOn = 1; S.rise = 0.001;
  puffSoil(40, 1.5);
  await tween(3.4, k => { S.rise = Math.max(0.001, k); if (Math.random() < 0.25 * (1 - k)) puffSoil(1, 0.8); }, v => v);
  if (ep !== vars.epoch) return;
  await tween(0.8, () => {});
  if (ep !== vars.epoch) return;
  // It lies level in the air and glides to the cradle, with a slow bob.
  S.take = 'glide';
  const a = g.position.clone(), over = new THREE.Vector3(0, TOP + 0.95, loafZ(0)), to = new THREE.Vector3(0, TOP, loafZ(0));
  S.rise = 0;
  await tween(2.6, k => { g.position.lerpVectors(a, over, io(k)); g.position.y += Math.sin(k * Math.PI * 3) * 0.03; g.rotation.set(0, 0, (Math.PI / 2) * (1 - io(clamp01(k * 1.6)))); }, v => v);
  if (ep !== vars.epoch) return;
  await tween(1.5, k => { g.position.lerpVectors(over, to, io(k)); g.rotation.set(0, 0, 0); }, v => v);
  if (ep !== vars.epoch) return;
  g.position.copy(to);
  S.jolt = 0.2;
  await tween(0.9, () => {});
  if (ep !== vars.epoch) return;
  // The grave is gone with the next wide shot.
  S.graveOn = false;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// The magic arrival: two taps of the wand on the hat, a puff, and the loaf is in the cradle.
export async function magicIn() {
  const ep = vars.epoch;
  S.mode = 'placing';
  const g = vars.loaf.group;
  // The loaf is nowhere.
  S.loafOn = 0; S.hatOn = true; S.wandOn = true; S.wand = 0;
  S.take = 'hat';
  await tween(1.4, () => {});
  if (ep !== vars.epoch) return;
  // Tap. Tap. Each lands on the brim with a twinkle.
  for (let n = 0; n < 2; n++) {
    await tween(0.34, k => { S.wand = k; }, v => v);
    if (ep !== vars.epoch) return;
    S.wand = 0; S.jolt = 0.12;
    await tween(0.3, () => {});
    if (ep !== vars.epoch) return;
  }
  // The puff: smoke pours out of the hat.
  puffAt(GRAVE.x, 0.26, GRAVE.z, 70, 1.5, SMOKE, 0.22, 1.6);
  S.jolt = 0.3;
  await tween(0.9, () => {});
  if (ep !== vars.epoch) return;
  // And over at the cradle: a second puff, and there it is.
  S.take = 'poof';
  await tween(0.5, () => {});
  if (ep !== vars.epoch) return;
  const z = loafZ(0);
  puffAt(0, TOP + 0.1, z, 80, 1.6, SMOKE, 0.5, 1.6);
  g.position.set(0, TOP, z); g.rotation.set(0, 0, 0);
  S.loafOn = 1; S.grow = 0.02; S.jolt = 0.4;
  markTwinkle(V.set(0, TOP + 0.2, z));
  await tween(0.4, k => { S.grow = Math.max(0.02, out(k)); S.tw = k; }, v => v);
  if (ep !== vars.epoch) return;
  S.grow = 1; S.tw = 0;
  await tween(1.3, () => {});
  if (ep !== vars.epoch) return;
  // The hat and the wand are gone with the next wide shot.
  S.hatOn = false; S.wandOn = false;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// The ring entrance: the walk-on under spotlights, the climb to the top bar, the pose, the dive.
export async function ringIn() {
  const ep = vars.epoch;
  S.mode = 'placing';
  const g = vars.loaf.group, z = loafZ(0);
  g.rotation.order = 'ZYX';
  const upright = Math.PI / 2;
  // The walk-on: the loaf stands on end on its mark and bounces on the spot. Pyro goes off.
  g.position.copy(RING_MARK); g.rotation.set(0, 0, upright);
  S.take = 'ramp'; S.arena = true; S.flashes = 0.5;
  pyro(26);
  await tween(2.2, k => { g.position.y = RING_MARK.y + Math.abs(Math.sin(k * Math.PI * 4)) * 0.09; g.rotation.y = Math.sin(k * Math.PI * 4) * 0.25; if (Math.random() < 0.3) pyro(1); }, v => v);
  if (ep !== vars.epoch) return;
  // The climb: one leap to the top bar. It lands on end.
  const a = g.position.clone();
  await tween(0.55, k => { g.position.lerpVectors(a, RING_PERCH, k); g.position.y += Math.sin(k * Math.PI) * 0.5; g.rotation.set(0, 0, upright + Math.sin(k * Math.PI) * 0.5); }, v => v);
  if (ep !== vars.epoch) return;
  g.position.copy(RING_PERCH); g.rotation.set(0, 0, upright);
  S.jolt = 0.4;
  // The pose: seen from below, it leans back, slowly, for the crowd.
  S.take = 'topbar'; S.flashes = 1;
  await tween(1.7, k => { g.rotation.set(0.32 * Math.sin(k * Math.PI * 0.5), 0, upright); }, v => v);
  if (ep !== vars.epoch) return;
  // The dive: two full turns, and flat into the cradle.
  S.take = 'dive';
  const to = new THREE.Vector3(0, TOP, z);
  await tween(0.62, k => { g.position.lerpVectors(RING_PERCH, to, k); g.position.y += Math.sin(k * Math.PI) * 0.4; g.rotation.set(0.32 * (1 - k) + k * Math.PI * 4, 0, upright * (1 - k)); }, v => v * v);
  if (ep !== vars.epoch) return;
  g.position.copy(to); g.rotation.set(0, 0, 0);
  S.jolt = 1; S.flashes = 1;
  for (let i = 0; i < 40; i++) spawnCrumb(z, 1.6);
  pyro(30);
  await tween(1.4, k => { S.flashes = 1 - k; }, v => v);
  if (ep !== vars.epoch) return;
  S.arena = false; S.flashes = 0;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// Lays the loaf in. In dev mode the Put on row picks how, and the After cut row picks the finish that follows.
export async function layIn() {
  const ep = vars.epoch;
  await layInBy();
  if (ep !== vars.epoch || !DEV.after) return;
  // The finish may belong to a special: that special takes the loaf from here, with its look.
  S.special = Object.keys(SPECIALS).find(id => SPECIALS[id].finish === DEV.after) || '';
}
export async function layInBy() {
  // The roll: this loaf gets a special if the knock armed one, or by chance.
  S.special = '';
  // The Animation row comes first: it can force one special, or one cut with no special.
  if (cuts && !frozen && animPick.startsWith('special:')) S.special = animPick.slice(8);
  else if (cuts && !frozen && animPick === 'auto' && specialMode !== 'never' && (S.armed || forcedSpecial || specialMode === 'always' || (specialMode === 'chance' && Math.random() < SPECIAL_RATE))) S.special = drawSpecial();
  S.armed = false;
  drawLevers();
  // Dev mode: the Put on row names the way in. Plain is the hop; a special's name is its arrival.
  if (DEV.putOn && cuts && !frozen) S.special = PUT_NAMES[DEV.putOn] ? '' : DEV.putOn;
  // A bread with several cuts draws one for this loaf, never the last one again.
  if (vars.BREAD.finishes) { let f = vars.lastFinish; while (f === vars.lastFinish) f = vars.BREAD.finishes[Math.floor(Math.random() * vars.BREAD.finishes.length)]; S.finish = vars.lastFinish = f; } else S.finish = '';
  if (trait('flyIn') && cuts && !frozen) return flyIn();
  if (trait('orbitIn') && cuts && !frozen) return orbitIn();
  if (trait('westernIn') && cuts && !frozen) return westernIn();
  if (trait('ufoIn') && cuts && !frozen) return ufoIn();
  if (trait('pigeonsIn') && cuts && !frozen) return pigeonsIn();
  if (trait('bitIn') && cuts && !frozen) return bitIn();
  if (trait('clawIn') && cuts && !frozen) return clawIn();
  if (trait('risenIn') && cuts && !frozen) return risenIn();
  if (trait('magicIn') && cuts && !frozen) return magicIn();
  if (trait('ringIn') && cuts && !frozen) return ringIn();
  // A loaf with no special comes on in one of the regular ways: the Dev pick, or one at random.
  const way = PUT_NAMES[DEV.putOn] ? DEV.putOn : cuts && !frozen ? PUT_WAYS[Math.floor(Math.random() * PUT_WAYS.length)] : 'plain';
  if (way !== 'plain') return putOnBy(way);
  const ep = vars.epoch;
  S.mode = 'placing';
  const g = vars.loaf.group, from = g.position.clone(), to = new THREE.Vector3(0, TOP, loafZ(0));
  // The hop clears the blade frame.
  const lift = Math.max(0, 1.05 - Math.max(from.y, to.y));
  await tween(frozen ? 0.6 : 0.5, k => { g.position.lerpVectors(from, to, k); g.position.y += Math.sin(k * Math.PI) * lift * (from.z > 0 ? 1 : 0.2); });
  if (ep !== vars.epoch) return;
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
export async function goHome() {
  const ep = vars.epoch;
  S.mode = 'placing';
  const g = vars.loaf.group, from = g.position.clone();
  await tween(0.4, k => { g.position.lerpVectors(from, REST, k); }, out);
  if (ep !== vars.epoch) return;
  S.mode = 'rest';
  hover();
}
