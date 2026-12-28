// What all parts of a diorama's light share: the knobs, the uniforms and the main light's place.
import { Texture, Vector2, Vector3, Vector4 } from 'three';
import type { DirectionalLight, PerspectiveCamera, WebGLRenderer } from 'three';
import { BLOCKLIGHT_FX } from './light-fx.js';

/** Numbers and points for GLSL. */
export const f = (v: number) => v.toFixed(4), v3 = (v: ArrayLike<number>) => `vec3(${Array.from(v, f).join(', ')})`;
export type Uniforms = Record<string, { value: unknown }>;
/** Rays to the models go out where a pixel is smaller than this, in metres. */
export const FINE = 0.05;
/** GLSL: 1 where a point this far from the eye gets rays, down to 0 where its pixel is too big. */
export const NEAR_GLSL = `uniform float uPix;\nfloat mirNear(float far) { return 1.0 - smoothstep(${(FINE * 0.8).toFixed(4)}, ${FINE.toFixed(4)}, far * uPix); }\n`;

/** Makes the shared state of the light. key is the sun or the moon. values holds the knobs of BLOCKLIGHT_FX. */
export function makeLit({ renderer, camera, key, values = { ...BLOCKLIGHT_FX.defaults } }: { renderer: WebGLRenderer; camera: PerspectiveCamera; key: DirectionalLight; values?: Record<string, number> }) {
  /** The uniforms that every lit material shares.
   * uFull is 1 with traced shadows and reflections, and 0 for the shadow map alone. uGi is 1 with bounced light, and 0 for the soft light.
   * uLow is 1 for a low sun: there the shadow map takes over from the field, whose cells are too coarse for long shadows.
   * uFar is 1 for a long street, whose shadow map covers only a part: the field then casts the big shadows at every level.
   * uLampK is the lamps' light. uPix is a pixel's size in metres at one metre from the eye. */
  const uniforms = { uFull: { value: 1 }, uGi: { value: 1 }, uPix: { value: 0 }, uLampK: { value: 0 }, uLow: { value: 0 }, uFar: { value: 0 }, uSunWide: { value: values.sun }, uField: { value: null as unknown }, uSoft: { value: null as unknown }, uGiSH: { value: new Texture() }, uGiD: { value: new Texture() }, uGiK: { value: new Vector4() } };
  /** The sun or the moon, for the rays: the way to it, and its light. */
  const sunlight = { uKey: { value: new Vector3() }, uKeyC: { value: new Vector3() } };
  /** Takes the main light as it stands. */
  function tellSun() {
    sunlight.uKey.value.copy(key.position).sub(key.target.position).normalize();
    sunlight.uKeyC.value.setFromColor(key.color).multiplyScalar(key.intensity);
  }
  const frame = new Vector2();
  /** Takes the size of a pixel from the camera, and gives it. */
  const tellPixel = () => uniforms.uPix.value = 2 / camera.projectionMatrix.elements[5] / renderer.getDrawingBufferSize(frame).y;
  return { values, uniforms, sunlight, tellSun, tellPixel };
}
export type Lit = ReturnType<typeof makeLit>;
