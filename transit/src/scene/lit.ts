// What all parts of the light share: the knobs, the uniforms and the main light's place.
import { Texture, Vector2, Vector3, Vector4 } from 'three';
import { renderer } from '../setup.ts';
import { camera, key } from './world.ts';

/** The light's own values; the Dev sheet (?dev) edits them. sun is the sun's width as a slope, room the lit ceilings underground. */
export const GLOW = { room: 1.6, sun: 0.03 };
/** The knobs of the probes, with values for this block. */
export const PROBES = { gain: 1, bleed: 1, bounces: 3, bias: 0.6, vis: 1 };
/** Numbers and points for GLSL. */
export const f = (v: number) => v.toFixed(4), v3 = (v: ArrayLike<number>) => `vec3(${Array.from(v, f).join(', ')})`;

export type Uniforms = Record<string, { value: unknown }>;
/** The uniforms that every lit material shares.
 * uFull is 1 with GI, ray tracing and reflections, and 0 for the soft light and the shadow map alone.
 * uLow is 1 for a low sun: there the shadow map takes over from the field, whose cells are too coarse for long shadows.
 * uLampK is the lamps' light. uPix is a pixel's size in metres at one metre from the eye. */
export const uniforms = { uFull: { value: 1 }, uPix: { value: 0 }, uLampK: { value: 0 }, uLow: { value: 0 }, uSunWide: { value: GLOW.sun }, uField: { value: null as unknown }, uSoft: { value: null as unknown }, uGiSH: { value: new Texture() }, uGiD: { value: new Texture() }, uGiK: { value: new Vector4() } };
/** The sun or the moon, for the rays: the way to it, and its light. */
export const sunlight = { uKey: { value: new Vector3() }, uKeyC: { value: new Vector3() } };
/** Takes the main light as it stands. */
export function tellSun() {
  sunlight.uKey.value.copy(key.position).sub(key.target.position).normalize();
  sunlight.uKeyC.value.setFromColor(key.color).multiplyScalar(key.intensity);
}
const frame = new Vector2();
/** Takes the size of a pixel from the camera, and gives it. */
export function tellPixel() { return uniforms.uPix.value = 2 / camera.projectionMatrix.elements[5] / renderer.getDrawingBufferSize(frame).y; }
/** Rays to the models go out where a pixel is smaller than this, in metres. */
export const FINE = 0.05;
/** GLSL: 1 where a point this far from the eye gets rays, down to 0 where its pixel is too big. */
export const NEAR_GLSL = `uniform float uPix;\nfloat mirNear(float far) { return 1.0 - smoothstep(${(FINE * 0.8).toFixed(4)}, ${FINE.toFixed(4)}, far * uPix); }\n`;
