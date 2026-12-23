// Look offsets from a drag; they ease toward the target.
import * as THREE from 'three';
import { reduced, pixelRatio } from '../../../shared/stim.js';
import { setLight } from '../world/light.ts';
import { setClock, stepParty, stepSitters, stepWins } from '../world/farside.ts';
import { type Vec2 } from '../values.ts';
import { act } from '../util.ts';
import { game } from '../state.ts';
import { sndPending, soundTick } from '../sound/sound.ts';
import { stepWeather } from '../sky/weather.ts';
import { stepFrySign } from '../shack/neon.ts';
import { coneState, stepCone } from '../shack/cone.ts';
import { fryerBusy, poseFryer, stepFryer } from '../shack/boil.ts';
import { STEP, stepPeople, writePeople } from '../people/people.ts';
import { camcorder, camera, composer, dropMat, grade, guard, kit, lastShake, rainMat, renderer, rt, SHACK_BOX, SLEEP, stage, tiltK, tilts, U, visible, zoomT } from '../main.ts';
import { PUFFS, stepSteam, writeSteam } from '../fx/steam.ts';
import { stepMoths } from '../fx/moths.ts';
export const look = { yaw: 0, pitch: 0, ty: 0, tp: 0 };
export const focusPt = new THREE.Vector3(0.6, 1.6, 0.8);
// The point that sits on the golden section: the service window.
export const GOLD_AT = new THREE.Vector3(0.3, 1.4, 1.2);
export const clampZoom = (z: number) => Math.max(0.68, Math.min(1, z));
// Two fingers pinch the zoom.
export const touches = new Map<number, Vec2>();

export function frame() {
  const portrait = game.size.w < game.size.h * 0.9;
  camera.aspect = game.size.w / game.size.h;
  // A low, wide lens on the cobbles; the shack sits right of centre.
  // Phones step in, centre the shack, and keep sky above for the plume.
  // A still, wide frame on thirds: the horizon on the lower third, the frituur
  // on the right-hand third, the church on the left, two thirds of night sky.
  // A phone holds the shack near mid-height, with cobbles below for reflections.
  const T = portrait ? new THREE.Vector3(1.5, 2.5, 0) : new THREE.Vector3(-2.75, 3.7, 0);
  const P = portrait ? new THREE.Vector3(1.2, 0.95, 16) : new THREE.Vector3(-0.6, 1.05, 16.5);
  // A wide lens; scroll or pinch zooms in a little; the zoom ring breathes slowly.
  const hh = camcorder && !reduced() ? 1 : 0;
  const n = (a: number, b: number, c: number, o: number) => Math.sin(game.simT * a + o) * 0.6 + Math.sin(game.simT * b + o * 2.1) * 0.3 + Math.sin(game.simT * c + o * 3.7) * 0.1;
  camera.fov = (portrait ? 68 : 53) * game.zoom + hh * n(0.19, 0.31, 0.47, 0.5) * 0.35;
  // Handheld: the lens drifts and sways by a few centimetres.
  T.x += hh * n(0.43, 1.13, 2.3, 2.0) * 0.035;
  T.y += hh * n(0.61, 1.57, 3.1, 2.7) * 0.025;
  P.x += hh * n(0.71, 1.37, 2.9, 0.3) * 0.02;
  P.y += hh * n(0.53, 1.91, 3.7, 1.1) * 0.015;
  // A drag swings the lens round the shack a little.
  const off = P.clone().sub(T);
  off.applyAxisAngle(new THREE.Vector3(0, 1, 0), look.yaw);
  camera.position.copy(T).add(off);
  camera.position.y = Math.max(0.35, P.y + look.pitch * 6);
  camera.lookAt(T);
  camera.rotateZ(hh * n(0.37, 0.83, 1.9, 4.2) * 0.004);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  // Wide frames slide sideways: the frituur stands on the golden section, 0.618 across.
  if (!portrait) {
    const a = GOLD_AT.clone().applyMatrix4(camera.matrixWorldInverse);
    const half = -a.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    camera.translateX(a.x - (0.618 * 2 - 1) * half);
    camera.updateMatrixWorld();
  }
  // The sharp band sits on the shack.
  const f = focusPt.clone().project(camera);
  for (const p of tilts) {
    p.uniforms.uFocus.value = f.y * 0.5 + 0.5;
    p.uniforms.uBand.value = portrait ? 0.09 : 0.08;
    p.uniforms.uRamp.value = portrait ? 0.35 : 0.3;
    p.uniforms.uMax.value = 18 * game.size.dpr * tiltK;
  }
  // Droplet size in pixels per metre at unit depth.
  game.puffCap = portrait ? 260 : PUFFS;
  dropMat.uniforms.uPx.value = game.size.h * game.size.dpr * camera.projectionMatrix.elements[5] / 2;
  rainMat.uniforms.uPx.value = dropMat.uniforms.uPx.value;
}
export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, r.width), h = Math.max(1, r.height);
  // Rung 1 of the ladder drops the pixel ratio.
  game.size = { w, h, dpr: pixelRatio(w, h, { maxDpr: 2, budget: 1.8e6, low: game.rung >= 1 }) };
  renderer.setPixelRatio(game.size.dpr);
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  const W = w * game.size.dpr, H = h * game.size.dpr;
  grade.uniforms.uRes.value.set(W, H);
  tilts[0].uniforms.uStep.value.set(1 / W, 0);
  tilts[1].uniforms.uStep.value.set(0, 1 / H);
  guard.uniforms.uPx.value.set(1 / W, 1 / H);
  guard.uniforms.tDepth.value = rt.depthTexture;
  frame();
  draw();
}
export function draw() {
  if (!visible) return;
  // A new grain each frame; a new exposure each step.
  grade.uniforms.uFrame.value = ++game.frameN % 100000;
  const st = Math.floor(game.simT * STEP);
  grade.uniforms.uFlick.value = camcorder ? (Math.sin(st * 12.9898) * 43758.5453 % 1) * 0.01 : 0;
  writeSteam();
  writePeople();
  composer.render();
}
export const busy = () => (coneState.t >= 0 && coneState.t < 2) || Math.abs(zoomT - game.zoom) > 1e-4 || !!game.press || Math.abs(look.ty - look.yaw) + Math.abs(look.tp - look.pitch) > 1e-4 || U.uFlare.value > 0.003 || fryerBusy() || game.fryPuffs > 0;
export function tick(now: number) {
  game.raf = 0;
  if (!visible || document.hidden) { game.lastT = 0; return; }
  const dt = game.lastT ? Math.min(0.1, (now - game.lastT) / 1000) : 0;
  game.lastT = now;
  const lively = busy();
  // Ambient drift eases out over 2 s once idle, and stays off in reduced motion.
  const awake = !reduced() && now - game.lastInput < SLEEP;
  game.pace = awake ? Math.min(1, game.pace + dt / 2) : Math.max(0, game.pace - dt / 2);
  const run = lively ? 1 : game.pace;
  try {
    game.simT += dt * run;
    U.uTime.value = game.simT;
    stepSteam(dt * run * (reduced() ? 0.5 : 1), game.pace);
    stepPeople(dt * run);
    stepWins(dt * run);
    stepParty(game.simT);
    stepFrySign(game.simT, dt);
    stepMoths(dt * run);
    stepCone(dt * run);
    soundTick(dt * run);
    stepSitters(dt * run);
    stepWeather(dt * run);
    // A fixed drift: a changing one would jump every drop sideways.
    rainMat.uniforms.uDrift.value = 0.35;
    if (now - game.clockAt > 10000) { game.clockAt = now; setClock(); }
    // A hold on the shack keeps the basket shaking.
    if (game.press?.hold && now - lastShake > 700) act.shake();
    stepFryer(dt);
    game.flare *= Math.exp(-dt / 0.35);
    U.uFlare.value = Math.max(game.flare, poseFryer(game.simT));
    setLight();
    const k = 1 - Math.exp(-dt * (reduced() ? 6 : 10));
    look.yaw += (look.ty - look.yaw) * k;
    game.zoom += (zoomT - game.zoom) * k;
    look.pitch += (look.tp - look.pitch) * k;
    // Tom, 2026-11-09: the square plays at film rate, 24 fps; the smear carries the motion.
    if (now - game.lastDraw >= 1000 / 24 - 2) {
      frame();
      draw();
      watch(now, lively);
      game.lastDraw = now;
    }
  } finally {
    if (visible && (lively || game.pace > 0)) game.raf = requestAnimationFrame(tick);
    // Once all is still, the sound context sleeps too.
    else { game.lastT = 0; kit.rest(() => !game.raf && !sndPending()); }
  }
}
export function wake() {
  game.lastInput = performance.now();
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
  // Frames come every 42 ms at 24 fps; slower than 20 fps is slow.
  if (game.watchSum / game.watchN > 1000 / 20 && game.rung < 2) { game.rung++; resize(); }
  game.watchFrom = now - 4000; game.watchN = game.watchSum = 0;
}
export const unTouch = (e: PointerEvent) => { touches.delete(e.pointerId); if (touches.size < 2) game.pinch = null; };
export function onShack(cx: number, cy: number) {
  const r = stage.getBoundingClientRect();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const v = new THREE.Vector3();
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) {
    v.set(SHACK_BOX[x][0], SHACK_BOX[y][1], SHACK_BOX[z][2]).project(camera);
    const px = (v.x * 0.5 + 0.5) * r.width, py = (0.5 - v.y * 0.5) * r.height;
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  }
  const px = cx - r.left, py = cy - r.top;
  return px > x0 - 12 && px < x1 + 12 && py > y0 - 12 && py < y1 + 12;
}
export const end = (e: PointerEvent) => {
  if (!game.press || e.pointerId !== game.press.id) return;
  clearTimeout(game.press.timer);
  game.press = null;
  stage.classList.remove('held');
  wake();
};
