import { HalfFloatType, LinearFilter, Mesh, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderTarget, type Texture } from 'three';
import { SNOW } from '../lib.ts';
import { reduce } from '../setup.ts';
import { state } from '../state.ts';
import { D2R, clamp, rnd } from '../util.ts';
import { QUAD_VS, TH, TW } from '../shaders/atlas.ts';
import { LOOP_FS } from '../shaders/loopback.ts';
import { hiss } from '../sound/voices.ts';
import { panOf } from '../world/physics.ts';
import { sets, type TvSet } from '../world/sets.ts';
import { party } from '../screens/party.ts';
import { watch } from '../screens/watch.ts';
import { renderer, scene } from '../view/render.ts';
import { wake } from '../loop.ts';

/* ---------- the loopback: the top set films the tree, and itself in it ---------- */
// The egg comes every 3 to 5 minutes of the loop running; the show lasts 8 to 12 s.
const FOV = 40, GAP: [number, number] = [180, 300], RETRY = 20, SHOW: [number, number] = [8, 12];
let phase: 'idle' | 'in' | 'show' | 'out' = 'idle';
let run = 0, due = rnd(GAP[0], GAP[1]), left = 0;
let egg: TvSet | null = null, ch0 = -1, swapped = false, ready = false;
// The set's own atlas texture and tile, kept so they come back.
let origTex: Texture, origTile = new Vector4();
const cam = new PerspectiveCamera(FOV, TW / TH, 0.05, 60);
const P = new Vector3(), N = new Vector3(), want = new Vector3(), pos = new Vector3(), look = new Vector3();
// The scene draws linear into rtS; the encode pass fills the ping-pong pair.
let rtS: WebGLRenderTarget, rtA: WebGLRenderTarget, rtB: WebGLRenderTarget, write: WebGLRenderTarget, shownRT: WebGLRenderTarget;
let encScene: Scene, encCam: OrthographicCamera, inited = false;
function init() {
  if (inited) return;
  inited = true;
  rtS = new WebGLRenderTarget(TW, TH, { type: HalfFloatType });
  // The tube shader samples across a tile, so the pair filters linearly.
  const o = { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false };
  rtA = new WebGLRenderTarget(TW, TH, o);
  rtB = new WebGLRenderTarget(TW, TH, o);
  write = rtA;
  shownRT = rtB;
  const mat = new ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: LOOP_FS, depthTest: false, depthWrite: false, uniforms: { tScene: { value: rtS.texture } } });
  const quad = new Mesh(new PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  encScene = new Scene();
  encScene.add(quad);
  encCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
}
// Party, sync, the watchers and the sign-off own the screens; the egg waits.
const free = () => !reduce && state.ready && party.phase === 'idle' && !watch.on && !state.signoff && !sets.some(s => s.syncOn);
// The set hanging highest: the largest world y of its screen centre.
function highest() {
  let best: TvSet | null = null, y = -Infinity;
  for (const s of sets) {
    P.set(s.sx, s.sy, s.sz).applyMatrix4(s.group.matrixWorld);
    if (P.y > y) { y = P.y; best = s; }
  }
  return best;
}
// The camera stands in front of the set, a little high, and looks at its screen.
// It leans toward the viewer's side, so the screen shows at a slant.
function aim(s: TvSet, dt: number, snap: boolean) {
  P.set(s.sx, s.sy, s.sz).applyMatrix4(s.group.matrixWorld);
  N.set(0, 0, 1).applyQuaternion(s.group.quaternion);
  N.y = 0;
  N.z += 0.3;
  if (N.lengthSq() < 0.05) N.set(0, 0, 1);
  N.normalize();
  // The frame is four screens tall, so the tree shows around the set.
  const D = clamp(s.sh * 4, 1.1, 2) / 2 / Math.tan((FOV * D2R) / 2);
  want.copy(P).addScaledVector(N, D);
  want.y += D * 0.22;
  // The set sways; the camera follows softly so the picture does not jerk.
  const k = snap ? 1 : 1 - Math.exp(-dt * 5);
  pos.lerp(want, k);
  look.lerp(P, k);
  cam.position.copy(pos);
  cam.lookAt(look);
  cam.updateMatrixWorld();
}
// A channel-change burst without a channel change.
function tune(s: TvSet) {
  s.burstLen = reduce ? 0.12 : rnd(0.18, 0.24);
  s.burst = s.burstLen;
  hiss(panOf(s), s.burstLen + 0.08, 0.9);
}
// The burst peaks mid-way; the picture swaps there, like a real channel change.
const midway = (s: TvSet) => s.burstLen === 0 || s.burst <= s.burstLen * 0.45;
function take(s: TvSet) {
  const u = s.su;
  origTex = u.tAtlas.value;
  origTile.copy(u.uTile.value);
  u.tAtlas.value = shownRT.texture;
  u.uTile.value.set(0, 0, 1, 1);
  swapped = true;
}
function give(s: TvSet) {
  if (!swapped) return;
  s.su.tAtlas.value = origTex;
  s.su.uTile.value.copy(origTile);
  swapped = false;
}
function finish() {
  if (egg) give(egg);
  egg = null;
  phase = 'idle';
  ready = false;
  run = 0;
  due = rnd(GAP[0], GAP[1]);
}
function start() {
  const s = highest();
  // A set that is off, on Static or mid-change does not take part.
  if (!s || !free() || !s.power || s.off > 0.01 || s.lost > 0 || s.next >= 0 || s.burst > 0 || s.ch === SNOW) return false;
  init();
  egg = s;
  ch0 = s.ch;
  ready = false;
  P.set(s.sx, s.sy, s.sz).applyMatrix4(s.group.matrixWorld);
  pos.copy(P);
  look.copy(P);
  aim(s, 0, true);
  tune(s);
  phase = 'in';
  wake();
  return true;
}
// The loop calls this each step; true keeps the loop awake for the egg.
export function stepLoopback(dt: number) {
  if (phase === 'idle') {
    if (reduce) return false;
    run += dt;
    if (run >= due && !start()) run = due - RETRY;
    return phase !== 'idle';
  }
  const s = egg;
  // A hand on the set, a party or anything else owning the screen ends the egg.
  if (!s || !free() || !s.power || s.off > 0.01 || s.lost > 0 || s.next >= 0 || s.ch !== ch0) { finish(); return false; }
  aim(s, dt, false);
  if (phase === 'in' && ready && midway(s)) {
    take(s);
    phase = 'show';
    left = rnd(SHOW[0], SHOW[1]);
  } else if (phase === 'show') {
    left -= dt;
    if (left <= 0) { tune(s); phase = 'out'; }
  } else if (phase === 'out' && midway(s)) { finish(); return false; }
  return true;
}
// Draws once a frame while the egg runs: the scene from the second camera.
export function drawLoopback() {
  if (phase === 'idle' || !egg) return;
  renderer.setRenderTarget(rtS);
  renderer.render(scene, cam);
  // The pair swaps each frame, so a target is never read while it is written.
  renderer.setRenderTarget(write);
  renderer.render(encScene, encCam);
  renderer.setRenderTarget(null);
  shownRT = write;
  write = write === rtA ? rtB : rtA;
  ready = true;
  if (swapped) egg.su.tAtlas.value = shownRT.texture;
}
// With ?dev, window.__loopback() starts the egg at once.
if (new URLSearchParams(location.search).has('dev')) Object.assign(window, { __loopback: () => state.ready && phase === 'idle' && start() });
