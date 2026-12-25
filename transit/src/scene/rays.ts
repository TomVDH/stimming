// All that traces rays or mirrors the scene, in small pictures that are drawn before the frame:
// the wet street's mirror, the edges of the shadows on the block, and what the vehicles mirror.
import { Vector3 } from 'three';
import type { Mesh } from 'three';
import { makeRayPass } from '../../../shared/vehicles/mirror.js';
import type { RayPass } from '../../../shared/vehicles/mirror.js';
import { renderer } from '../setup.ts';
import { look } from '../view.ts';
import { folkSun, folkUniforms } from './folk.ts';
import { GREY, SOLID, uReach } from './grey.ts';
import { flareFaces } from './lamps.ts';
import { f, FINE, NEAR_GLSL } from '../../../shared/diorama/lit.js';
import { GI, LIT, SOFT, uniforms } from './lit.ts';
import { drawMirror } from './puddle.ts';
import { hideRain } from './rain.ts';
import { drawShade, shadeBlock, shadeReady } from './shade.ts';
import { AREA, V } from './vehicles.ts';
import { camera, key, scene } from './world.ts';

// No part or vehicle stands over this height.
const TOP = 25;
/** How far the shadow map looks round a point for an edge, in its texels of 6 cm. */
export const EDGE = 3;
// A sun or a moon weaker than this throws no shadow that rays would make better.
const WEAK = 0.9;
/** GLSL: the light from all that lies in direction d, blurred. It follows the soft light's GLSL. */
export const DIM_GLSL = `${NEAR_GLSL}vec3 mirSoft(vec3 p, vec3 d) { return softAt(p + d * 1.5, d) * ${f(0.36 / Math.PI)}; }`;
// What a vehicle mirrors: plain tones, with the soft light and the sun.
const TONE = /* glsl */`
uniform vec3 uKey, uKeyC;
vec3 mirLight(vec3 p, vec3 n, vec3 tone) {
  float face = dot(n, uKey);
  vec3 e = softAt(p, n) + lampAt(p, n);
  if (face > 0.0) e += uKeyC * face * fieldSun(p, n, uKey, 0.05);
  return tone * e * ${f(1 / Math.PI)};
}
${DIM_GLSL}
`;
const { sunlight, tellPixel } = LIT;
let cars: RayPass;
/** Gives the rays the block and the vehicles. sun is the GLSL of the field. The uniforms are for the materials that mirror sharply. */
export function makeRays(sun: string) {
  // Flat paint casts nothing, and flowers are too small for a ray. The reflections show the big parts.
  const names = Object.keys(GREY), thin = SOLID.solid!, tone = thin.geometry.attributes.aTone, no = ['cream', 'ochre', 'lilac', 'paint', 'road', 'bed', 'cycle'].map(k => names.indexOf(k));
  V.boxes!.fixed([{ geometry: thin.geometry, keep: i => !no.includes(tone.getX(i)) }], [SOLID.big!]);
  V.boxes!.bake();
  cars = makeRayPass(renderer, { area: AREA, glsl: `${sun}${SOFT.glsl}${TONE}`, uniforms: { ...uniforms, ...V.boxes!.uniforms, ...sunlight, uReach }, values: V.values });
  return cars.uniforms;
}
/** Adds the meshes that mirror sharply, and the block that takes the traced shadows. */
export function addRays(sharp: Mesh[], block: Mesh[]) {
  for (const m of sharp) cars.add(m);
  shadeBlock(block, { ...V.boxes!.uniforms, ...folkUniforms, ...sunlight, uReach, uPix: uniforms.uPix, uSunWide: uniforms.uSunWide }, EDGE, TOP, NEAR_GLSL);
}
export const raysReady = () => Promise.all([cars?.ready(scene, camera), cars && shadeReady(scene)]);

/** Tells the rays where the sun stands, or stops them while it moves. */
export function sunRays(on: boolean) {
  known = on;
  if (!on) return;
  sides();
  V.boxes!.sun(side, rise);
  V.boxes!.update();
  folkSun(side, rise, MID);
  table.copy(to);
  begun = null;
}
// The way to the sun and the two sides of its plane, now and when the tables were made.
const to = new Vector3(), side = new Vector3(), rise = new Vector3(), table = new Vector3(), MID = new Vector3(0, 4, -36);
let begun: Vector3 | null = null;
// True while the tables fit the sun.
let known = false;
function sides() {
  to.copy(key.position).sub(key.target.position).normalize();
  side.set(0, 1, 0).cross(to).normalize();
  rise.crossVectors(to, side);
}
/** Keeps the rays with a sun that moves slowly: a little work each frame. */
export function followSun() {
  if (key.intensity <= WEAK) return;
  known = true;
  if (!begun) { sides(); begun = to.clone(); }
  if (!V.boxes!.follow(side, rise, 3)) return;
  folkSun(side, rise, MID);
  table.copy(begun);
  begun = null;
}

/** Turns the dear light off for the mirror view, and gives back how to turn it on. */
function plain() {
  const { lamps } = V.values, { uFull } = uniforms, was = uFull.value;
  // A near lamp is far brighter than the screen shows. From afar its mirror image is a speck, so it gets no more.
  const k = 1 - Math.min(1, Math.max(0, (camera.position.distanceTo(look) - 40) / 110));
  if (GI.softReady()) uFull.value = 0;
  hideRain(true);
  flareFaces(1 + 8 * k);
  V.values.lamps = lamps * (1 + 6 * k);
  V.tune();
  return () => { V.values.lamps = lamps; V.tune(); flareFaces(1); hideRain(false); uFull.value = was; };
}
/** Draws the small pictures. With GI and ray tracing off it draws none, and the materials read none. still is true for a view that stands by itself. */
export function drawRays(still = false) {
  const on = !!uniforms.uFull.value && !!cars, pix = tellPixel();
  drawMirror(plain, on, still);
  if (!on) return;
  // Nothing on the block stands nearer to a high eye than this.
  const near = Math.max(0, camera.position.y - TOP) * pix < FINE;
  // The tables serve while the sun stands within 1.5 degrees of where they were made.
  drawShade(scene, near && known && uniforms.uLow.value < 1 && key.intensity > WEAK && table.dot(sunlight.uKey.value) > 0.9996);
  cars.draw(scene, camera, near);
}
