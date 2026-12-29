// The scene as a wet street mirrors it: one more view, from under the road, at half the size.
// WebGL2, three.js 0.170 to 0.187. wetground.ts reads the picture. Front: puddle-fx.ts.
import { Camera, Color, DepthTexture, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NearestFilter, PerspectiveCamera, Plane, PlaneGeometry, Scene, ShaderMaterial, UnsignedIntType, Vector3, Vector4, WebGLRenderTarget } from 'three';
import type { HemisphereLight, WebGLRenderer } from 'three';
import { WETGROUND_FX } from '../wetground-fx.js';
import { PUDDLEMIRROR_FX } from './puddle-fx.js';

/** The road and the pavements lie round this height, in metres. */
export const LEVEL = 0.08;
/** Makes the mirror view. fill is the sky's light: it colours the clouds in the puddles.
 * street is the street's height at the origin, and how much it climbs a metre in x and in z.
 * values holds the knobs of WETGROUND_FX, and picture those of PUDDLEMIRROR_FX. */
export function makePuddle({ renderer, scene, camera, fill, street = [0, 0, 0], values = { ...WETGROUND_FX.defaults }, picture = { ...PUDDLEMIRROR_FX.defaults } }: { renderer: WebGLRenderer; scene: Scene; camera: PerspectiveCamera; fill: HemisphereLight; street?: readonly [number, number, number]; values?: Record<string, number>; picture?: Record<string, number> }) {
  // The water lies in the street's own plane.
  const UP = new Vector3(-street[1], 1, -street[2]).normalize(), FOOT = new Vector3(0, LEVEL + street[0], 0), FAR = UP.dot(FOOT);
  const over = (v: Vector3) => UP.dot(v) - FAR, flip = (v: Vector3) => v.addScaledVector(UP, -2 * over(v));
  const seen = new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter, depthTexture: new DepthTexture(4, 4, UnsignedIntType), samples: 4 });
  // The picture that the ground reads. Its alpha tells how far each thing stands from the water: 0 at the water, 1 far off.
  const pictures = [0, 1].map(() => new WebGLRenderTarget(4, 4, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, depthBuffer: false }));
  let [target, last] = pictures;
  const far = { uSeen: { value: seen.texture }, uDeep: { value: seen.depthTexture }, uBack: { value: new Matrix4() }, uEye: { value: 1 }, uLast: { value: last.texture }, uKeep: { value: 0 }, uPlane: { value: new Vector4(UP.x, UP.y, UP.z, FAR) } };
  const flat = new Scene(), lens = new Camera(), sheet = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: far,
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`uniform sampler2D uSeen; uniform highp sampler2D uDeep; uniform mat4 uBack; uniform vec4 uPlane; uniform sampler2D uLast; uniform float uEye, uKeep; varying vec2 vAt;
void main() {
  float z = texture2D(uDeep, vAt).r;
  vec4 p = uBack * vec4(vec3(vAt, z) * 2.0 - 1.0, 1.0);
  float high = max(dot(uPlane.xyz, p.xyz / p.w) - uPlane.w, 0.0);
  vec4 now = vec4(min(texture2D(uSeen, vAt).rgb, vec3(16.0)), z >= 1.0 ? 1.0 : high / (high + uEye));
  gl_FragColor = mix(now, textureLod(uLast, vAt, 0.0), uKeep);
}` }));
  sheet.frustumCulled = false;
  flat.add(sheet);
  /** uWet: how wet the ground is, the rain now, the clock in s, and the mirror's strength. uWetK: puddles, darkening, film, streaks.
   * uWetMore: rings, the puddles' roughness, and the mirror picture's focal length in pixels. uLevel: street. uWetSky: the clouds' colour. */
  const uniforms = { uWet: { value: new Vector4() }, uWetK: { value: new Vector4() }, uWetMore: { value: new Vector3() }, uMirror2: { value: target.texture }, uMirrorAt: { value: new Matrix4() }, uLevel: { value: new Vector3(...street) }, uWetSky: { value: new Color() } };
  /** Takes the knobs again. */
  const tune = () => { uniforms.uWetK.value.set(values.puddles, values.dark, values.film, values.streak); uniforms.uWetMore.value.set(values.rings, values.still, uniforms.uWetMore.value.z); };
  tune();

  let stands = false, asked = false, rests = false;
  /** Builds the shaders for the mirror view, beside the page. again draws a frame when they stand. */
  async function ready(again: () => void) {
    if (asked) return;
    asked = true;
    renderer.setRenderTarget(seen);
    const done = renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(null);
    await done;
    stands = true;
    again();
  }
  const before = new Matrix4(), eye = new PerspectiveCamera(), up = new Vector3(), at = new Vector3(), size = new Vector3(), ground = new Plane(), cut = new Vector4(), q = new Vector4();
  const sky = new Color();
  /** Draws the mirror view. plain turns the dear parts of the light off for it, and gives back how to turn them on.
   * how is 'none' when the viewer wants no reflections, and 'screen' when screen.ts gives them: then no view is drawn.
   * A running scene draws it in every second frame: each picture keeps its own place, so the puddles stay put. still draws it now. */
  function draw(plain: () => () => void, how: 'mirror' | 'screen' | 'none', still: boolean) {
    const had = uniforms.uWet.value.w > 0;
    uniforms.uWet.value.w = 0;
    if (how === 'none' || uniforms.uWet.value.x < 0.02 || !values.mirror || over(camera.position) < 0.2) return;
    uniforms.uWetSky.value.copy(fill.color).multiplyScalar(fill.intensity * picture.sky);
    if (how === 'screen') { uniforms.uWet.value.w = values.mirror; return; }
    if (!stands || !picture.share) return;
    if (had && !still && (rests = !rests)) { uniforms.uWet.value.w = values.mirror; return; }
    const c = renderer.domElement, w = Math.max(4, Math.round(c.width * picture.share)), h = Math.max(4, Math.round(c.height * picture.share));
    if (target.width !== w || target.height !== h) { for (const t of [seen, target, last]) t.setSize(w, h); before.identity(); }
    camera.updateMatrixWorld();
    // The eye goes under the road, and looks up at the same spot.
    at.set(0, 0, -1).applyQuaternion(camera.quaternion).add(camera.position);
    up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    eye.position.copy(flip(size.copy(camera.position)));
    // The view stands on its head, so no face turns round.
    eye.up.copy(up.addScaledVector(UP, -2 * UP.dot(up)).negate());
    eye.lookAt(flip(at));
    eye.updateMatrixWorld();
    eye.projectionMatrix.copy(camera.projectionMatrix);
    uniforms.uMirrorAt.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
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
    scene.background = sky.copy(uniforms.uWetSky.value);
    renderer.setRenderTarget(seen);
    renderer.render(scene, eye);
    far.uBack.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).invert();
    far.uEye.value = -over(eye.position);
    uniforms.uWetMore.value.z = h * camera.projectionMatrix.elements[5] / 2;
    // A picture from another place of the eye has no use.
    const place = uniforms.uMirrorAt.value.elements, moved = place.reduce((sum, v, i) => sum + Math.abs(v - before.elements[i]), 0);
    before.copy(uniforms.uMirrorAt.value);
    // A far lamp is smaller than a pixel, and flickers without the last picture.
    far.uKeep.value = moved < 1e-4 ? picture.keep : 0;
    [target, last] = [last, target];
    far.uLast.value = last.texture;
    uniforms.uMirror2.value = target.texture;
    renderer.setRenderTarget(target);
    renderer.render(flat, lens);
    renderer.setRenderTarget(null);
    scene.background = dark;
    back();
    uniforms.uWet.value.w = values.mirror;
  }
  return { values, picture, uniforms, tune, ready, draw };
}
export type Puddle = ReturnType<typeof makePuddle>;
