// The bounced light of a diorama: probegi.ts over the block's distance field, and the soft light that takes its place.
import type { Color, DirectionalLight, HemisphereLight, Texture, WebGLRenderer } from 'three';
import { makeProbeGI } from '../probegi.js';
import { linked } from '../gl.js';
import { f, v3 } from './lit.js';
import type { Lit } from './lit.js';
import type { Tone } from './parts.js';
import type { Soft } from './soft.js';
import type { Solids } from './solid.js';

type Three = [number, number, number];
/** What the probes need from the host. room is the probes' box and their count along x, y and z.
 * horizon is the two heights between which the sky's light comes up. rooms is GLSL: how brightly the ceiling at p is lit, 0 to 1.
 * values holds the knobs of PROBEGI_FX. */
export interface ProbePlace { renderer: WebGLRenderer; lit: Lit; soft: Soft; key: DirectionalLight; fill: HemisphereLight; tones: Record<Tone, Color>; room: { lo: Three; hi: Three; count: Three }; horizon: readonly [number, number]; rooms: string; values: Record<string, number> }
// The sky stands this far out, as the walls of a room.
const SHELL = 22;
/** Makes the bounced light. Nothing is built before build(). */
export function makeProbes({ renderer, lit, soft: grids, key, fill, tones, room, horizon, rooms, values }: ProbePlace) {
  const { uniforms, sunlight, tellSun } = lit;
  let solid: Solids, gi: ReturnType<typeof makeProbeGI> | null = null;
  // The soft light's pass, once its shader stands. stale is true while the probes hold newer light than it.
  let soft: ReturnType<Soft['softLight']> | null = null, stale = true;
  const names = Object.keys(tones) as Tone[];
  const raw = (t: Texture) => (renderer.properties.get(t) as { __webglTexture: WebGLTexture }).__webglTexture;
  /** The GLSL that reads the probes. */
  const glsl = () => gi!.glsl;
  /** True when the soft light can take the probes' place. */
  const softReady = () => !!soft;
  /** Fills the soft light again when the probes have new light. */
  function soften() {
    if (!soft || !stale) return;
    stale = false;
    soft.draw();
  }
  /** Lights the probes for the lights as they stand. */
  function relight() {
    tellSun();
    if (!gi) return;
    Object.assign(gi.values, values);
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
    tex(10, grids.texture);
    gi.light(({ u }) => {
      const c = key.color, s = fill.color, k = fill.intensity / Math.PI;
      gl.uniform3f(u.uSun!, l.x, l.y, l.z);
      gl.uniform3f(u.uSunC!, c.r * key.intensity / Math.PI, c.g * key.intensity / Math.PI, c.b * key.intensity / Math.PI);
      gl.uniform3f(u.uSky!, s.r * k, s.g * k, s.b * k);
      // A long exposure at night must not burn the lit halls out.
      gl.uniform1f(u.uRoom!, lit.values.room / renderer.toneMappingExposure ** 1.2);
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
  function tune() {
    if (!gi) return;
    uniforms.uGiK.value.set(values.gain, values.bias, values.vis, 0);
    stale = true;
    soften();
  }
  /** Builds the probes and the lamps' light, and lights both. It builds all again after a lost context.
   * The answer holds later, the promise that the soft light stands too. */
  async function build(of: Solids) {
    solid = of;
    const mid = solid.lo.map((v, i) => (v + solid.hi[i]) / 2), half = solid.lo.map((v, i) => (solid.hi[i] - v) / 2 + SHELL);
    const scenery = /* glsl */`${solid.sun}
uniform highp usampler3D uTone;
const vec3 TONES[${names.length}] = vec3[](${names.map(k => v3(tones[k].toArray())).join(', ')});
float shell(vec3 p) { vec3 a = ${v3(half)} - abs(p - ${v3(mid)}); return min(a.x, min(a.y, a.z)); }
float giMap(vec3 p) { return min(field(p), shell(p)); }
vec3 giAlbedo(vec3 p, vec3 n) {
  if (shell(p) < 0.4) return vec3(1.0);
  ivec3 c = clamp(ivec3((p - n * 0.2 - F_LO) / ${f(solid.cell)}), ivec3(0), textureSize(uTone, 0) - 1);
  return TONES[min(texelFetch(uTone, c, 0).r, ${names.length - 1}u)];
}
`;
    const light = /* glsl */`${scenery}${grids.lampGlsl}
uniform vec3 uSun, uSunC, uSky;
uniform float uRoom;
vec3 giLight(vec3 p, vec3 n, float foot) {
  // The sky is the shell. Under the street it is the dark round the block.
  if (shell(p) < 0.4) return uSky * mix(0.25, 1.0, smoothstep(${horizon[0].toFixed(1)}, ${horizon[1].toFixed(1)}, p.y));
  float face = dot(n, uSun);
  vec3 e = face > 0.0 ? uSunC * face * fieldSun(p, n, uSun, 0.05) : vec3(0.0);
  e += lampAt(p, n) * ${f(1 / Math.PI)};
  // A lit ceiling.
  if (n.y < -0.7) e += vec3(1.0, 0.93, 0.82) * uRoom * (${rooms});
  return e;
}
`;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    for (const t of [solid.dist, solid.tones]) renderer.initTexture(t);
    await grids.lampLight(solid.sun);
    gi = makeProbeGI(gl, { ...room, rays: 160, far: 320, scene: scenery, light, values });
    soft = null;
    const next = grids.softLight(`${solid.sun}\n${gi.glsl}`);
    await linked(gl, gi.programs);
    relight();
    return { later: next.ready().then(() => { soft = next; }) };
  }
  return { values, glsl, build, relight, tune, soften, softReady };
}
export type Probes = ReturnType<typeof makeProbes>;
