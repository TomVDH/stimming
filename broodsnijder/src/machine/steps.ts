/* ---------- steps ---------- */
import { countCard, jet, pyro } from '../ways/ring.ts';
import { AIR_PUFF, BIRDS, FEATHER, flock, flyUfo, ICE_CHIP, orbitOn, POP_SCRAP, SPORE, UFO_AT, UFO_FAR, ufoHigh, ufoHover, ufoStays, WATER } from '../ways/pigeons.ts';
import { puffAt } from '../ways/grave.ts';
import { dropWorks, pullWorks, stepWorks, throwWorks } from '../ways/clockwork.ts';
import { CLAW_AT } from '../ways/claw.ts';
import { arr } from '../ways/arrivals.ts';
import { DEV, S, smooth, tween, tweens } from '../util.ts';
import { type StepFn } from '../types.ts';
import { vars } from '../state.ts';
import { cam, DRIFT, HOLD, SHOTS } from '../shots.ts';
import { TOP } from '../values.ts';
import { CARD_CLEAR, CARD_SLICED, freezeCard, hideCard } from '../scene/cards.ts';
import { cutTo, wantShot } from '../scene/camera.ts';
import { CARD_RED, CARD_WHITE, cuts, frozen } from '../main.ts';
import { TRAVEL, Z0 } from '../layout.ts';
import { grab, hover } from '../input.ts';
import { jam, spawnSparks, stepSparks } from '../fx/sparks.ts';
import { markTwinkle, PAIRS } from '../fx/screen.ts';
import { SLICES } from '../loaf.ts';
import { rainConfetti, spawnCrumb, stepCrumbs, V, writeCrumbs } from '../fx/crumbs.ts';
import { makeFinishes } from '../finishes.ts';
import { trait } from '../breads.ts';
import { clamp01, inn, io, out } from '../arrivals.ts';
export function step(dt: number) {
  let lively = false;
  for (let i = tweens.length - 1; i >= 0; i--) {
    const t = tweens[i];
    t.t += dt / t.dur;
    t.fn(t.ease(clamp01(t.t)));
    if (t.t >= 1) { tweens.splice(i, 1); t.done(); }
    lively = true;
  }
  // A free lever springs back up.
  const a0 = (step as StepFn).a ?? S.a;
  if (((!grab.lever && !S.auto) || S.kick) && S.a > 0) {
    S.a += (0 - S.a) * Math.min(1, dt * 7);
    if (S.a < 0.002) S.a = 0;
    lively = true;
  }
  const v = dt > 0 ? (S.a - a0) / dt : 0;
  (step as StepFn).a = S.a;
  // The kick ends when the lever is back up.
  if (S.kick && S.a < 0.03) S.kick = false;
  if (S.mode === 'loaded' && S.a > S.p && !S.kick) {
    const cap = vars.BREAD.gates?.[S.gate] ?? 1, np = Math.min(S.a, cap), dp = np - S.p;
    S.p = np;
    if (np >= cap && cap < 0.9) jam();
    // The loaf meets the blades for this part of the travel.
    if (S.p > vars.BREAD.bite[0] && S.p < vars.BREAD.bite[1]) {
      (step as StepFn).owed = ((step as StepFn).owed || 0) + dp * (frozen ? 70 : 230);
      // A hot loaf sheds embers in place of crumbs, and heats the blades.
      while ((step as StepFn).owed! >= 1) { if (vars.BREAD.hot) { if (Math.random() < 0.3) spawnSparks(1, 1); } else if (vars.BREAD.sparky) { if (Math.random() < 0.5) spawnSparks(1); } else if (!vars.BREAD.ghost && !(vars.BREAD.spongy && S.gate === 0)) spawnCrumb(); (step as StepFn).owed!--; }
      if (vars.BREAD.hot) S.heat = Math.min(1, S.heat + dp * 2.4);
    }
    // The loaf is clear of the blades here; the last part runs alone.
    if (S.p >= 0.9) fanOut();
  }
  const inLoaf = S.mode === 'loaded' && S.p > vars.BREAD.bite[0] && S.p < vars.BREAD.bite[1];
  // rev: the blades wake on their own, before the loaf lands.
  const want = Math.max(S.rev, S.spin, v > 0.02 ? Math.min(1, v * 1.4) * (inLoaf ? 1 : 0.4) : 0);
  S.buzz += (want - S.buzz) * Math.min(1, dt * (want > S.buzz ? 30 : 7));
  if (S.buzz < 0.004) S.buzz = 0;
  S.phase += dt * Math.PI * 2 * (frozen ? 6 : 13);
  // Crumbs fall in slow motion in the cut shots.
  // A freeze frame holds the crumbs and sparks in the air.
  const slow = S.freeze ? 0 : 1;
  stepCrumbs((cam.shot === 'wide' ? dt : dt * 0.3) * slow);
  stepSparks((cam.shot === 'wide' ? dt : dt * 0.45) * slow);
  // The stare-down clock runs while the lever comes down toward the loaf.
  if (S.mode === 'loaded' && (grab.lever || S.auto) && S.a > 0.04 && S.p < vars.BREAD.cutsAt[0]) S.stareT += dt; else if (S.a < 0.02) S.stareT = 0;
  vars.tray.step(dt);
  // The streaks rush past in a fly take.
  if (vars.backdrop.visible) vars.backdrop.material.map!.offset.x -= dt * (SHOTS[cam.shot]?.scroll ?? (vars.backdrop.material.map === vars.starMap ? 0.012 : 3.2));
  if (stepWorks(dt)) lively = true;
  // The flock flaps for as long as it shows.
  if (S.flock) { flock.t += dt; lively = true; }
  // A heavy loaf shakes the frame as it lands in the cradle.
  if (vars.BREAD.heavy && S.mode === 'loaded' && (step as StepFn).modeWas !== 'loaded') S.jolt = Math.max(S.jolt, 0.9);
  (step as StepFn).modeWas = S.mode;
  // The manga cut flashes white each time the wires bite a third deeper.
  if (cam.shot === 'manga' || cam.shot === 'sideScroll') { const b = Math.floor(S.p * 4); if (b > ((step as StepFn).bite ?? 9) && b < 4) S.white = 1; (step as StepFn).bite = b; } else (step as StepFn).bite = 9;
  if (S.white > 0) { S.white *= Math.exp(-dt * 10); if (S.white < 0.02) S.white = 0; lively = true; }
  // In the orbit scene the planet rises as the cut goes on.
  if (orbitOn() && S.mode === 'loaded') S.planet = Math.max(S.planet, S.p);
  // In the saucer scene the beam is on while the lever moves.
  if (ufoStays() && S.mode === 'loaded') { S.beam += ((S.a > 0.04 ? 1 : 0) - S.beam) * Math.min(1, dt * 6); if (S.beam > 0.005 && S.beam < 0.995) lively = true; }
  // A wobble dies away in about two seconds.
  if (S.wob > 0) { S.wob *= Math.exp(-dt * 1.6); if (S.wob < 0.02) S.wob = 0; lively = true; }
  if (S.jolt > 0) { S.jolt *= Math.exp(-dt * 7); if (S.jolt < 0.01) S.jolt = 0; lively = true; }
  // Hot blades cool over a few seconds.
  if (S.heat > 0 && !inLoaf) { S.heat = Math.max(0, S.heat - dt * 0.3); lively = true; }
  // Each slab that lands jolts the frame and throws a few crumbs.
  if (S.hard && S.mode === 'cut') {
    const landed = Math.floor(clamp01(S.fan) * (SLICES + 1));
    if (landed > S.landed) {
      S.landed = landed; S.jolt = Math.max(S.jolt, 0.6);
      for (let i = 0; i < 4; i++) spawnCrumb(vars.loaf.group.position.z, 1.3);
    }
  }
  writeCrumbs();
  const shot = wantShot();
  // A freeze frame holds the camera too.
  if (!S.freeze) cam.t += dt;
  if (shot !== cam.shot) {
    if (cam.shot === 'wide' || shot === 'wide' || cam.t >= HOLD) cutTo(shot);
    lively = true;
  }
  if (cam.shot !== 'wide' && (cam.t < DRIFT || trait('move'))) lively = true;
  return lively || vars.tray.live() > 0 || S.buzz > 0 || vars.crumbs.air > 0 || vars.sparks.live > 0 || S.kick || !!grab.kind;
}
export async function fanOut() {
  const ep = vars.epoch;
  S.mode = 'cut';
  // The review of a cutting cut stops here and keeps its shot.
  if (DEV.stopAt === 'after') { DEV.at = 'after'; S.take = cam.shot; return; }
  S.hard = false; S.bloom = false; S.one = false; S.slashW = 1; S.split = 0; S.blast = 0; S.surge = 0; S.eyes = 0; S.lid = 0; S.look = 0; S.wave = 0; S.toast = 0; S.stack = 0; S.teeter = 0; S.slump = 0; S.blocks = 0; S.glide = 0; S.drift = 0; S.flip = 0;
  const g = vars.loaf.group, z0 = g.position.z;
  g.position.set(0, TOP, z0);
  const z1 = Z0 + TRAVEL + 0.04;
  // Each bread names its own finish; the plain one serves when cuts are off.
  const finish = cuts && !frozen ? trait('finish') : 'plain';
  // The finishes live in finishes.js. They get what they may touch, once, on first use.
  vars.FIN ??= makeFinishes({
    get epoch() { return vars.epoch; }, get loaf() { return vars.loaf; }, get BREAD() { return vars.BREAD; }, get frozen() { return frozen; }, get cuts() { return cuts; },
    UFO_AT, ufoHigh, ufoStays, AIR_PUFF, BIRDS, CARD_CLEAR, CARD_RED, CARD_SLICED, CARD_WHITE, CLAW_AT, FEATHER, ICE_CHIP, PAIRS, POP_SCRAP, S, SLICES, SPORE, TOP, UFO_FAR, V, WATER, arr, clamp01, countCard, dropWorks, flock, flyUfo, freezeCard, hideCard, inn, io, jet, markTwinkle, out, puffAt, pullWorks, pyro, rainConfetti, smooth, spawnCrumb, spawnSparks, throwWorks, trait, tween, ufoHover,
  });
  await (vars.FIN[finish] || vars.FIN.plain)(g, z0, z1, ep);
  if (ep !== vars.epoch) return;
  S.p = 1;
  S.mode = 'fanned';
  hover();
  // The fan shot holds a beat, then the wide shot returns.
  S.hold = 1;
  await tween(0.9, k => { if (ep === vars.epoch) S.hold = 1 - k; });
}
