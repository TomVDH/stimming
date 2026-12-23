import * as THREE from 'three';
import { linFit, pixelRatio } from '../../../shared/stim.js';
import { VOID } from '../ways/void.ts';
import { bitOn, orbitOn, ufoStays } from '../ways/pigeons.ts';
import { animeGround, animeOn } from '../ways/anime.ts';
import { DEV, S, smooth } from '../util.ts';
import { type Vec3 } from '../types.ts';
import { vars } from '../state.ts';
import { cam, DRIFT, SHOTS } from '../shots.ts';
import { TOP } from '../values.ts';
import { target } from './three.ts';
import { cuts, DOCK_DIR, frozen, lockShot, stage, TRAIL_DIR } from '../main.ts';
import { wake } from '../loop.ts';
import { CAM, LEVER } from '../layout.ts';
import { grab } from '../input.ts';
import { V } from '../fx/crumbs.ts';
import { trait } from '../breads.ts';
import { clamp01, out } from '../arrivals.ts';
export const EYE = new THREE.Vector3(), AT = new THREE.Vector3(), UPY = new THREE.Vector3(0, 1, 0);
// The block size of the 8-bit picture, in CSS pixels.
export const PIXEL = 5;

// Sets the camera for the current shot.
export function setCam() {
  const sh = SHOTS[cam.shot];
  if (!sh) {
    // The wide shot. A narrow stage pulls back so the bag shelf stays in view.
    const fit = Math.max(1, 1.5 / vars.camera.aspect);
    const az = CAM.az * Math.PI / 180, el = CAM.el * Math.PI / 180, d = CAM.dist * fit;
    vars.camera.fov = CAM.fov;
    vars.camera.position.set(target.x + d * Math.sin(az) * Math.cos(el), target.y + d * Math.sin(el), target.z + d * Math.cos(az) * Math.cos(el));
    vars.camera.lookAt(target);
  } else {
    // A restless camera never settles: the push goes on, and the eye circles, sways and rolls.
    // calm: a shot with a still subject keeps a smooth push and no sway.
    const t = cam.t, mv = sh.calm ? 0 : (trait('move') || 0) * (sh.rel ? 3 : 1), sd = cam.shot.length * 1.7 + cam.shot.charCodeAt(0);
    const k = out(clamp01(t / DRIFT)) + (sh.calm ? 0.25 * t : mv * Math.min(0.5, 0.2 * t));
    EYE.fromArray(sh.from).lerp(AT.fromArray(sh.to), k);
    if (sh.rel) EYE.add(VOID);
    // The trail camera rides behind the loaf, a little above its line.
    if (sh.trail) { EYE.copy(vars.loaf.group.position).addScaledVector(TRAIL_DIR, -0.9); EYE.y += 0.24; }
    if (sh.follow) { EYE.copy(vars.loaf.group.position); EYE.x += 0.3; EYE.y += 0.2; EYE.z += 1.05; }
    if (sh.ride) { EYE.copy(vars.loaf.group.position); EYE.x += sh.ride[0]; EYE.y += sh.ride[1]; EYE.z += sh.ride[2]; }
    // The roll: over the loaf in a half circle, from its near side to its far side, during the slide.
    if (sh.twist) { const a = Math.min(1, cam.t / 1.5) * Math.PI; EYE.copy(vars.loaf.group.position); EYE.x += 0.4; EYE.y += 0.12 + Math.sin(a) * 0.42; EYE.z += Math.cos(a) * 0.5; }
    if (sh.spin) { const a = -0.9 + cam.t * 0.5; EYE.set(Math.sin(a) * 1.5, TOP + 0.75, Math.cos(a) * 1.5); }
    if (sh.dock) { EYE.copy(vars.loaf.group.position).addScaledVector(DOCK_DIR, -1.25); EYE.y += 0.32; EYE.x += 0.35; }
    // The blade shake reaches the camera in the close shots.
    const j = 0.0035 * sh.shake * S.buzz;
    EYE.x += Math.sin(S.phase * 1.7) * j; EYE.y += Math.sin(S.phase * 2.3 + 1) * j;
    vars.camera.position.copy(EYE);
    // A low loaf pulls the shot down and in toward it.
    const drop = vars.BREAD.drop || 0;
    // The eye stays above the chute lip.
    vars.camera.position.y -= Math.min(drop * 0.6, Math.max(0, vars.camera.position.y - (TOP + 0.1)));
    AT.fromArray(sh.at).setY(sh.at[1] - drop);
    if (sh.rel) AT.add(VOID);
    if (sh.trail) AT.copy(vars.loaf.group.position).addScaledVector(TRAIL_DIR, 1.4);
    if (sh.follow) { AT.copy(vars.loaf.group.position); AT.x -= 0.1; AT.y += 0.1; }
    if (sh.ride) { AT.copy(vars.loaf.group.position); AT.x += sh.ride[3]; AT.y += sh.ride[4]; AT.z += sh.ride[5]; }
    // The aim leads the loaf's tail a little, so the bag never fills the frame.
    if (sh.watch) { AT.copy(vars.loaf.group.position); AT.x += 0.12; AT.y += 0.1; }
    if (sh.knob) AT.set(0, LEVER.len, 0).applyMatrix4(vars.lever.matrixWorld);
    // The whip pan: the aim holds, snaps across in a fifth of a second, and holds again.
    if (sh.whip) { const u = smooth(clamp01((cam.t - 0.55) / 0.22)); AT.fromArray(sh.whip[0]).lerp(V.fromArray(sh.whip[1]), u); }
    if (sh.twist) { AT.copy(vars.loaf.group.position); AT.x -= 0.25; AT.y += 0.1; }
    if (sh.dock) AT.set(0, TOP + 0.2, -0.15);
    if (mv) {
      // The eye circles the subject, and sways as a held camera does.
      V.copy(vars.camera.position).sub(AT).applyAxisAngle(UPY, mv * (0.05 * t + 0.04 * Math.sin(t * 1.3 + sd)));
      vars.camera.position.copy(AT).add(V);
      vars.camera.position.x += mv * 0.011 * Math.sin(t * 2.1 + sd * 3);
      vars.camera.position.y += mv * 0.008 * Math.sin(t * 2.7 + sd);
    }
    vars.camera.lookAt(AT);
    vars.camera.rotateZ(sh.roll + (sh.turn ? sh.turn * t : 0) + mv * (0.016 * Math.sin(t * 1.7 + sd) + 0.02 * t));
    // The bars crop top and bottom, so the lens is set across the frame.
    // A restless lens creeps in.
    // The trail lens goes from 70 to 138 degrees: the focal length drops as the shot ends.
    // A dolly zoom widens the lens as the eye comes in, in step with the move.
    const lens = sh.trail ? 70 + 68 * S.trail : sh.zoom ? sh.zoom[0] + (sh.zoom[1] - sh.zoom[0]) * Math.min(1.6, k) : sh.fov * (1 - Math.min(0.12, 0.035 * mv * t));
    vars.camera.fov = 2 * Math.atan(Math.tan(lens * Math.PI / 360) / vars.camera.aspect) * 180 / Math.PI;
  }
  // The backdrop fills the frame behind the loaf in a fly take.
  // In the anime scene it is behind every shot, the wide one too, in the stage's colour.
  const ag: [Vec3, number, (boolean | 'flat')?] | null = sh && sh.ground ? null : animeOn() ? animeGround() : ufoStays() && !vars.voidOn ? [[0.14, 0.04, 265], 0, true] : orbitOn() && !vars.voidOn ? [[0.1, 0.03, 275], 0, true] : bitOn() && !vars.voidOn ? [[0.74, 0.11, 235], 0, 'flat'] : null;
  vars.backdrop.visible = (!!sh && !!sh.ground) || !!ag;
  if (vars.backdrop.visible) {
    const hh = 2 * 9 * Math.tan(vars.camera.fov * Math.PI / 360) * 1.8;
    vars.backdrop.scale.set(hh * Math.max(1, vars.camera.aspect), hh * Math.max(1, vars.camera.aspect), 1);
    vars.backdrop.rotation.z = ag ? ag[1] : sh.streak!;
    vars.backdrop.material.color.setRGB(...(linFit(...(ag ? ag[0] : sh.ground!)) as Vec3));
    // Stars for the orbit takes; streaks for the rest.
    vars.backdrop.material.map = ag && ag[2] === 'flat' ? vars.flatMap : (sh && sh.stars) || (ag && ag[2]) ? vars.starMap : vars.streakMap;
  }
  // A jam or a slab landing jolts the whole frame.
  if (S.jolt > 0) {
    vars.camera.position.x += Math.sin(S.phase * 3.1) * 0.014 * S.jolt;
    vars.camera.position.y += Math.sin(S.phase * 4.3 + 1) * 0.02 * S.jolt;
  }
  vars.camera.updateProjectionMatrix();
  vars.camera.updateMatrixWorld();
}
export function aim() {
  if (!vars.camera) return;
  setCam();
  wake();
}
// The shot the action asks for.
export function wantShot() {
  if (lockShot && SHOTS[lockShot]) return lockShot;
  if (!cuts || frozen) return 'wide';
  if (S.take) return S.take;
  if (S.fx) return S.fx;
  if (S.mode === 'loaded' && (grab.lever || S.auto || S.kick) && S.a > 0.04) return DEV.lever ? DEV.lever : trait('cutting') && cuts && S.p >= vars.BREAD.cutsAt[0] ? trait('cutting') : S.p < vars.BREAD.cutsAt[0] ? (trait('stare') && Math.floor(S.stareT / 0.5) % 2 ? 'face' : 'low') : S.p < vars.BREAD.cutsAt[1] ? vars.leverSet[0] : S.p < vars.BREAD.cutsAt[2] ? vars.leverSet[1] : vars.leverSet[2];
  if (S.mode === 'cut' || (S.mode === 'fanned' && S.hold > 0)) return 'fan';
  if (S.mode === 'bagging' && S.pinch > 0 && S.bagY === 0) return 'clip';
  return 'wide';
}
// A hard cut. Bars close in for every shot but the wide one.
export function cutTo(name: string) {
  cam.shot = name; cam.t = 0;
  // The new shot starts on a clean picture, at once.
  vars.film.reset(); vars.filmClock = 1;
  if (name === 'wide') delete stage.dataset.cine;
  else stage.dataset.cine = name;
}
export function resize() {
  if (!vars.renderer) return;
  const r = stage.getBoundingClientRect();
  vars.W = Math.max(1, Math.round(r.width)); vars.H = Math.max(1, Math.round(r.height));
  vars.renderer.setPixelRatio(pixelRatio(vars.W, vars.H));
  vars.renderer.setSize(vars.W, vars.H, false);
  { const b = vars.renderer.getDrawingBufferSize(new THREE.Vector2()); vars.film.resize(b.x, b.y, vars.renderer.getPixelRatio()); }
  vars.fxCanvas.width = Math.ceil(vars.W / 2); vars.fxCanvas.height = Math.ceil(vars.H / 2);
  vars.camera.aspect = vars.W / vars.H;
  // The bars crop the stage to 2.39 to 1.
  stage.style.setProperty('--box', `${Math.max(0, (vars.H - vars.W / 2.39) / 2).toFixed(1)}px`);
  aim();
}
