// The scene as the wet street mirrors it: one more view, from under the road, at half the size.
import { Camera, Color, DepthTexture, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NearestFilter, PerspectiveCamera, Plane, PlaneGeometry, Scene, ShaderMaterial, UnsignedIntType, Vector3, Vector4, WebGLRenderTarget } from 'three';
import { fxValues } from '../../../shared/fxrows.js';
import { WETGROUND_FX } from '../../../shared/wetground-fx.js';
import { renderer, TOY } from '../setup.ts';
import { camera, fill, scene } from './world.ts';

/** The knobs of the wet ground; the Dev sheet (?dev) edits them. */
export const WET = fxValues(WETGROUND_FX, TOY);
// The road and the pavements lie round this height.
const LEVEL = 0.08, SHARE = 0.5;
const seen = new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter, depthTexture: new DepthTexture(4, 4, UnsignedIntType), samples: 4 });
// The picture that the ground reads. Its alpha tells how far each thing stands from the water: 0 at the water, 1 far off.
const pictures = [0, 1].map(() => new WebGLRenderTarget(4, 4, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, depthBuffer: false }));
let [target, last] = pictures;
// How much of the last picture stays while the eye is still. A far lamp is smaller than a pixel, and flickers without it.
const KEEP = 0.75;
const far = { uSeen: { value: seen.texture }, uDeep: { value: seen.depthTexture }, uBack: { value: new Matrix4() }, uEye: { value: 1 }, uLast: { value: last.texture }, uKeep: { value: 0 } };
const flat = new Scene(), lens = new Camera(), sheet = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: far,
  vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: /* glsl */`uniform sampler2D uSeen; uniform highp sampler2D uDeep; uniform mat4 uBack; uniform sampler2D uLast; uniform float uEye, uKeep; varying vec2 vAt;
void main() {
  float z = texture2D(uDeep, vAt).r;
  vec4 p = uBack * vec4(vec3(vAt, z) * 2.0 - 1.0, 1.0);
  float high = max(p.y / p.w - ${LEVEL.toFixed(2)}, 0.0);
  vec4 now = vec4(min(texture2D(uSeen, vAt).rgb, vec3(16.0)), z >= 1.0 ? 1.0 : high / (high + uEye));
  gl_FragColor = mix(now, textureLod(uLast, vAt, 0.0), uKeep);
}` }));
sheet.frustumCulled = false;
flat.add(sheet);
/** uWet: how wet the ground is, the rain now, the clock in s, and the mirror's strength. uWetK: puddles, darkening, film, streaks.
 * uWetMore: rings, the puddles' roughness, and the mirror picture's focal length in pixels. */
export const wetUniforms = { uWet: { value: new Vector4() }, uWetK: { value: new Vector4() }, uWetMore: { value: new Vector3() }, uMirror2: { value: target.texture }, uMirrorAt: { value: new Matrix4() } };
export const tuneWet = () => { wetUniforms.uWetK.value.set(WET.puddles, WET.dark, WET.film, WET.streak); wetUniforms.uWetMore.value.set(WET.rings, WET.still, wetUniforms.uWetMore.value.z); };
tuneWet();

let ready = false, asked = false, rests = false;
/** Builds the shaders for the mirror view, beside the page. again draws a frame when they stand. */
export async function readyMirror(again: () => void) {
  if (asked) return;
  asked = true;
  renderer.setRenderTarget(seen);
  const done = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  await done;
  ready = true;
  again();
}
const before = new Matrix4(), eye = new PerspectiveCamera(), up = new Vector3(), at = new Vector3(), size = new Vector3(), ground = new Plane(), cut = new Vector4(), q = new Vector4();
const sky = new Color(), UP = new Vector3(0, 1, 0), FOOT = new Vector3(0, LEVEL, 0);
const flip = (v: Vector3) => v.set(v.x, 2 * LEVEL - v.y, v.z);
/** Draws the mirror view. plain turns the dear parts of the light off for it, and gives back how to turn them on.
 * on is false when the viewer wants no reflections. A running scene draws it in every second frame: each picture keeps its own
 * place, so the puddles stay put. still draws it now. */
export function drawMirror(plain: () => () => void, on: boolean, still: boolean) {
  const had = wetUniforms.uWet.value.w > 0;
  wetUniforms.uWet.value.w = 0;
  if (!on || !ready || wetUniforms.uWet.value.x < 0.02 || !WET.mirror || camera.position.y < LEVEL + 0.2) return;
  if (had && !still && (rests = !rests)) { wetUniforms.uWet.value.w = WET.mirror; return; }
  const c = renderer.domElement, w = Math.max(4, Math.round(c.width * SHARE)), h = Math.max(4, Math.round(c.height * SHARE));
  if (target.width !== w || target.height !== h) { for (const t of [seen, target, last]) t.setSize(w, h); before.identity(); }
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
  renderer.setRenderTarget(seen);
  renderer.render(scene, eye);
  far.uBack.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).invert();
  far.uEye.value = LEVEL - eye.position.y;
  wetUniforms.uWetMore.value.z = h * camera.projectionMatrix.elements[5] / 2;
  // A picture from another place of the eye has no use.
  const place = wetUniforms.uMirrorAt.value.elements, moved = place.reduce((sum, v, i) => sum + Math.abs(v - before.elements[i]), 0);
  before.copy(wetUniforms.uMirrorAt.value);
  far.uKeep.value = moved < 1e-4 ? KEEP : 0;
  [target, last] = [last, target];
  far.uLast.value = last.texture;
  wetUniforms.uMirror2.value = target.texture;
  renderer.setRenderTarget(target);
  renderer.render(flat, lens);
  renderer.setRenderTarget(null);
  scene.background = dark;
  back();
  wetUniforms.uWet.value.w = WET.mirror;
}
