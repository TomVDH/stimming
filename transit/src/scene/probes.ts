// The bounced light: shared/probegi.ts over the block's distance field, and the soft light that takes its place.
import type { Texture } from 'three';
import { makeProbeGI } from '../../../shared/probegi.js';
import { linked } from '../../../shared/gl.js';
import { AVENUE, BLOCK, STRIP, SUBWAY, UNDER } from '../dims.ts';
import { renderer } from '../setup.ts';
import { GREY } from './grey.ts';
import { f, GLOW, PROBES, sunlight, tellSun, uniforms, v3 } from './lit.ts';
import { LAMP_GLSL, lampLight, softGrids, softLight } from './soft.ts';
import { CELL } from './solid.ts';
import type { Solids } from './solid.ts';
import { fill, key } from './world.ts';

// The sky stands this far out, as the walls of a room.
const SHELL = 22;
let solid: Solids, gi: ReturnType<typeof makeProbeGI> | null = null;
// The soft light's pass, once its shader stands. stale is true while the probes hold newer light than it.
let soft: ReturnType<typeof softLight> | null = null, stale = true;
const names = Object.keys(GREY) as (keyof typeof GREY)[];
const raw = (t: Texture) => (renderer.properties.get(t) as { __webglTexture: WebGLTexture }).__webglTexture;
/** The GLSL that reads the probes. */
export const probeGlsl = () => gi!.glsl;
/** True when the soft light can take the probes' place. */
export const softReady = () => !!soft;
/** Fills the soft light again when the probes have new light. */
export function soften() {
  if (!soft || !stale) return;
  stale = false;
  soft.draw();
}
/** Lights the probes for the lights as they stand. */
export function relight() {
  tellSun();
  if (!gi) return;
  Object.assign(gi.values, PROBES);
  const gl = renderer.getContext() as WebGL2RenderingContext, l = sunlight.uKey.value;
  // three.js leaves its own state; the full-screen passes need none of it.
  for (const k of [gl.CULL_FACE, gl.DEPTH_TEST, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(k);
  gl.colorMask(true, true, true, true);
  const tex = (unit: number, t: Texture) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_3D, raw(t)); };
  for (const p of Object.values(gi.programs)) {
    gl.useProgram(p.p);
    if (p.u.uField) gl.uniform1i(p.u.uField, 6);
    if (p.u.uTone) gl.uniform1i(p.u.uTone, 7);
    if (p.u.uSoft) gl.uniform1i(p.u.uSoft, 10);
  }
  tex(6, solid.dist);
  tex(7, solid.tones);
  tex(10, softGrids);
  gi.light(({ u }) => {
    const c = key.color, s = fill.color, k = fill.intensity / Math.PI;
    gl.uniform3f(u.uSun!, l.x, l.y, l.z);
    gl.uniform3f(u.uSunC!, c.r * key.intensity / Math.PI, c.g * key.intensity / Math.PI, c.b * key.intensity / Math.PI);
    gl.uniform3f(u.uSky!, s.r * k, s.g * k, s.b * k);
    // A long exposure at night must not burn the lit halls out.
    gl.uniform1f(u.uRoom!, GLOW.room / renderer.toneMappingExposure ** 1.2);
    gl.uniform1f(u.uLampK!, uniforms.uLampK.value);
  });
  // bind() puts the two pictures on units; from there they go to three.js.
  gi.bind({ p: null, u: {} } as never, 8);
  (['uGiSH', 'uGiD'] as const).forEach((name, i) => {
    gl.activeTexture(gl.TEXTURE8 + i);
    const p = renderer.properties.get(uniforms[name].value) as Record<string, unknown>;
    p.__webglTexture = gl.getParameter(gl.TEXTURE_BINDING_2D);
    p.__webglInit = true;
  });
  renderer.resetState();
  tune();
}
/** Sets the values that need no new light in the probes. */
export function tune() {
  if (!gi) return;
  uniforms.uGiK.value.set(PROBES.gain, PROBES.bias, PROBES.vis, 0);
  stale = true;
  soften();
}
/** Builds the probes and the lamps' light, and lights both. It builds all again after a lost context.
 * The answer holds later, the promise that the soft light stands too. */
export async function makeProbes(of: Solids) {
  solid = of;
  const mid = solid.lo.map((v, i) => (v + solid.hi[i]) / 2), half = solid.lo.map((v, i) => (solid.hi[i] - v) / 2 + SHELL);
  const scenery = /* glsl */`${solid.sun}
uniform highp usampler3D uTone;
const vec3 TONES[${names.length}] = vec3[](${names.map(k => v3(GREY[k].toArray())).join(', ')});
float shell(vec3 p) { vec3 a = ${v3(half)} - abs(p - ${v3(mid)}); return min(a.x, min(a.y, a.z)); }
float giMap(vec3 p) { return min(field(p), shell(p)); }
vec3 giAlbedo(vec3 p, vec3 n) {
  if (shell(p) < 0.4) return vec3(1.0);
  ivec3 c = clamp(ivec3((p - n * 0.2 - F_LO) / ${f(CELL)}), ivec3(0), textureSize(uTone, 0) - 1);
  return TONES[min(texelFetch(uTone, c, 0).r, ${names.length - 1}u)];
}
`;
  const light = /* glsl */`${scenery}${LAMP_GLSL}
uniform vec3 uSun, uSunC, uSky;
uniform float uRoom;
vec3 giLight(vec3 p, vec3 n, float foot) {
  // The sky is the shell. Under the street it is the dark round the block.
  if (shell(p) < 0.4) return uSky * mix(0.25, 1.0, smoothstep(-12.0, 14.0, p.y));
  float face = dot(n, uSun);
  vec3 e = face > 0.0 ? uSunC * face * fieldSun(p, n, uSun, 0.05) : vec3(0.0);
  e += lampAt(p, n) * ${f(1 / Math.PI)};
  // The ceilings underground are lit, and the hall under the station a little less.
  if (n.y < -0.7) {
    bool hall = abs(p.y - ${f(UNDER.station)}) < 0.5 && p.x > ${f(AVENUE.kerb[1])} && p.x < ${f(BLOCK.x1)} && p.z < ${f(STRIP.station[0])} && p.z > ${f(BLOCK.back)};
    e += vec3(1.0, 0.93, 0.82) * uRoom * (p.y < -1.0 ? 1.0 : hall ? 0.45 : 0.0);
  }
  return e;
}
`;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  for (const t of [solid.dist, solid.tones]) renderer.initTexture(t);
  await lampLight(solid.sun);
  gi = makeProbeGI(gl, { lo: [-57, SUBWAY ? -21.8 : -9.4, -134], hi: [61, 21.6, 18], count: [31, SUBWAY ? 8 : 6, 39], rays: 160, far: 320, scene: scenery, light, values: PROBES });
  soft = null;
  const next = softLight(`${solid.sun}\n${gi.glsl}`);
  await linked(gl, gi.programs);
  relight();
  return { later: next.ready().then(() => { soft = next; }) };
}
