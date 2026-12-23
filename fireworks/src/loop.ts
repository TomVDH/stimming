// The horizon sits low; portrait widens the lens to keep the sky tall.
import * as THREE from 'three';
import { pixelRatio, quality, reduced } from '../../shared/stim.js';
import { renderMirror } from './world/water.ts';
import { dimTick } from './world/dimming.ts';
import { cityDim, GROW, rnd } from './util.ts';
import { game } from './state.ts';
import { pending, soundBed } from './sound/sound.ts';
import { weatherTick } from './sky/weather.ts';
import { orbList, slowOn, slowTick } from './shells/slowtv.ts';
import { showTick } from './shells/show.ts';
import { v } from './shells/patterns.ts';
import { showerTick } from './shells/meteors.ts';
import { burstPoint, VIEWS } from './shells/fire.ts';
import { finaleTick } from './shells/finale.ts';
import { chargeTick, kickTick } from './shells/feel.ts';
import { placeOrbs } from './post/orbs.ts';
import { placeFlares } from './post/flares.ts';
import { camera, composer, dotMat, flarePass, FU, grade, kit, lost, mirrorRT, orbPass, renderer, SLEEP, stage, starMat, tv, U, visible } from './main.ts';
import { lights, updateLights } from './fx/lights.ts';
export function frame() {
  const portrait = game.size.w < game.size.h;
  camera.fov = portrait ? 56 : 36;
  camera.aspect = game.size.w / game.size.h;
  const hf = portrait ? Math.min(0.8, game.viewHf + 0.08) : game.viewHf;
  game.horizonNdc = 1 - 2 * hf;
  game.camRx = Math.atan((2 * hf - 1) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  camera.rotation.set(game.camRx, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, r.width), h = Math.max(1, r.height);
  // Rung 1 of the ladder drops the pixel ratio; rung 2 shrinks the mirror.
  game.size = { w, h, dpr: pixelRatio(w, h, { maxDpr: GROW[game.grow].maxDpr, budget: GROW[game.grow].budget, low: game.rung >= 1 }) };
  renderer.setPixelRatio(game.size.dpr);
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  // The mirror runs at full size on High, 0.6 on Standard.
  const m = game.rung >= 2 ? 0.4 : game.grow < GROW.length - 1 ? 0.6 : quality() === 'high' ? 1 : 0.6;
  mirrorRT.setSize(Math.max(1, Math.round(w * game.size.dpr * m)), Math.max(1, Math.round(h * game.size.dpr * m)));
  grade.uniforms.uRes.value.set(w * game.size.dpr, h * game.size.dpr);
  starMat.uniforms.uRes.value.set(w * game.size.dpr, h * game.size.dpr);
  starMat.uniforms.uDpr.value = game.size.dpr;
  dotMat.uniforms.uDpr.value = game.size.dpr;
  frame();
  draw();
}
export function draw() {
  if (!visible || lost) return;
  renderMirror();
  placeOrbs(orbPass, orbList());
  placeFlares(flarePass);
  composer.render();
}
export const busy = () => cityDim.value > 0.01 || !!game.press || game.simT < game.lastDeath || game.simT < game.smokeEnd || lights.length > 0 || !!game.shower || !!game.bolt || !!game.show || !!game.finale || game.simT - game.kickAt < 0.6 || game.viewT < 1;
export function stepView(t: number) {
  const a = game.viewFrom, b = VIEWS[game.viewTo], e = t * t * (3 - 2 * t);
  camera.position.y = a.y + (b.y - a.y) * e;
  camera.position.z = a.z + (b.z - a.z) * e;
  game.viewHf = a.hf + (b.hf - a.hf) * e;
  frame();
}
export function tick(now: number) {
  game.raf = 0;
  if (lost) return;
  if (!visible || document.hidden) { game.lastT = 0; return; }
  // Closed-form stars allow long steps; slow frames do not slow the show.
  const dt = game.lastT ? Math.min(0.1, (now - game.lastT) / 1000) : 0;
  game.lastT = now;
  // Ambient flicker eases out over 2 s once idle, and stays off in reduced motion.
  const awake = !reduced() && now - game.lastInput < SLEEP;
  game.pace = awake ? Math.min(1, game.pace + dt / 2) : Math.max(0, game.pace - dt / 2);
  FU.uPace.value = game.pace;
  const lively = busy();
  try {
    game.simT += dt;
    if (game.viewT < 1) { game.viewT = Math.min(1, game.viewT + dt / 1.2); stepView(game.viewT); }
    U.uTime.value = game.simT;
    // The deck drifts on a wind of about 6 m/s.
    U.uCloudO.value.set(-5.5 * game.simT, 2.0 * game.simT);
    if (game.press) {
      game.press.charge = Math.min(1, (performance.now() - game.press.at) / 1500);
      game.press.seed = burstPoint(game.press.ndc, 1 + game.press.charge, game.press.seed || new THREE.Vector3());
      // Past 4 s the seed strains and trembles.
      const over = (performance.now() - game.press.at) / 1000 - 4;
      if (over > 0 && !reduced()) game.press.seed.add(v.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(Math.min(over, 2) * 3));
    }
    showerTick();
    weatherTick(now);
    showTick();
    finaleTick(dt);
    dimTick(dt);
    slowTick(now);
    chargeTick();
    kickTick();
    if (lively || now - game.lastDraw >= 31) {
      updateLights();
      draw();
      watch(now, lively);
      game.lastDraw = now;
    }
  } finally {
    soundBed(lively);
    if (visible && (lively || game.pace > 0 || slowOn())) game.raf = requestAnimationFrame(tick);
    else { game.lastT = 0; updateLights(); draw(); kit.rest(() => !busy() && !pending()); }
  }
}
export function wake() {
  if (lost) return;
  game.lastInput = performance.now();
  // Only a visitor arms slow TV, never the page load.
  if (game.engaged) tv.touch();
  if (!game.raf && visible && !document.hidden) game.raf = requestAnimationFrame(tick);
}
export function watch(now: number, lively: boolean) {
  const gap = now - game.prevDraw;
  game.prevDraw = now;
  if (gap > 200) { game.watchFrom = now; game.watchN = game.watchSum = 0; return; }
  if (!game.watchFrom) game.watchFrom = now;
  if (now - game.watchFrom < 4000) return;
  game.watchN++; game.watchSum += gap;
  if (game.watchN < 2 || now - game.watchFrom < 6000) return;
  const avg = game.watchSum / game.watchN;
  if (avg > (lively ? 1000 / 38 : 1000 / 22) && game.rung < 2) { game.rung++; resize(); }
  else if (avg < 1000 / 50 && game.rung === 0 && game.grow < GROW.length - 1) { game.grow++; resize(); }
  game.watchFrom = now - 4000; game.watchN = game.watchSum = 0;
}
