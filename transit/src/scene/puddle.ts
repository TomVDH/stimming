// The scene as the wet street mirrors it: one more view, from under the road, at half the size.
import { Color, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, Plane, Vector3, Vector4, WebGLRenderTarget } from 'three';
import { fxValues } from '../../../shared/fxrows.js';
import { WETGROUND_FX } from '../../../shared/wetground.js';
import { renderer, TOY } from '../setup.ts';
import { camera, fill, scene } from './world.ts';

/** The knobs of the wet ground; the Dev sheet (?dev) edits them. */
export const WET = fxValues(WETGROUND_FX, TOY);
// The road and the pavements lie round this height.
const LEVEL = 0.08, SHARE = 0.5;
const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
/** uWet: how wet the ground is, the rain now, the clock in s, and the mirror's strength. uWetK: puddles, darkening, film, streaks. */
export const wetUniforms = { uWet: { value: new Vector4() }, uWetK: { value: new Vector4() }, uWetRings: { value: 1 }, uMirror2: { value: target.texture }, uMirrorAt: { value: new Matrix4() } };
export const tuneWet = () => { wetUniforms.uWetK.value.set(WET.puddles, WET.dark, WET.film, WET.streak); wetUniforms.uWetRings.value = WET.rings; };
tuneWet();

let ready = false, asked = false;
/** Builds the shaders for the mirror view, beside the page. again draws a frame when they stand. */
export async function readyMirror(again: () => void) {
  if (asked) return;
  asked = true;
  renderer.setRenderTarget(target);
  const done = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  await done;
  ready = true;
  again();
}
const eye = new PerspectiveCamera(), up = new Vector3(), at = new Vector3(), size = new Vector3(), ground = new Plane(), cut = new Vector4(), q = new Vector4();
const sky = new Color(), UP = new Vector3(0, 1, 0), FOOT = new Vector3(0, LEVEL, 0);
const flip = (v: Vector3) => v.set(v.x, 2 * LEVEL - v.y, v.z);
/** Draws the mirror view. plain turns the dear parts of the light off for it, and gives back how to turn them on. */
export function drawMirror(plain: () => () => void) {
  wetUniforms.uWet.value.w = 0;
  if (!ready || wetUniforms.uWet.value.x < 0.02 || !WET.mirror || camera.position.y < LEVEL + 0.2) return;
  const c = renderer.domElement, w = Math.max(4, Math.round(c.width * SHARE)), h = Math.max(4, Math.round(c.height * SHARE));
  if (target.width !== w || target.height !== h) target.setSize(w, h);
  camera.updateMatrixWorld();
  // The eye goes under the road, and looks up at the same spot.
  at.set(0, 0, -1).applyQuaternion(camera.quaternion).add(camera.position);
  up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  eye.position.copy(flip(size.copy(camera.position)));
  // The view stands on its head, so no face turns round.
  eye.up.set(-up.x, up.y, -up.z);
  eye.lookAt(flip(at));
  eye.updateMatrixWorld();
  eye.projectionMatrix.copy(camera.projectionMatrix);
  wetUniforms.uMirrorAt.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
  // The near plane lies in the road, so nothing under it shows (Lengyel's oblique plane).
  ground.setFromNormalAndCoplanarPoint(UP, FOOT).applyMatrix4(eye.matrixWorldInverse);
  cut.set(ground.normal.x, ground.normal.y, ground.normal.z, ground.constant);
  const e = eye.projectionMatrix.elements;
  q.set((Math.sign(cut.x) + e[8]) / e[0], (Math.sign(cut.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
  cut.multiplyScalar(2 / cut.dot(q));
  [e[2], e[6], e[10], e[14]] = [cut.x, cut.y, cut.z + 1, cut.w];
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
  // The clouds stand where the page has only the dark.
  const back = plain(), dark = scene.background;
  scene.background = sky.copy(fill.color).multiplyScalar(fill.intensity * 0.55);
  renderer.setRenderTarget(target);
  renderer.render(scene, eye);
  renderer.setRenderTarget(null);
  scene.background = dark;
  back();
  wetUniforms.uWet.value.w = WET.mirror;
}
