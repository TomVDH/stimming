// Bounced light from shared/probegi.ts, and sun shadows traced through the block's distance field.
import { Data3DTexture, FloatType, LinearFilter, type Material, type Mesh, MeshStandardMaterial, NearestFilter, RedFormat, RedIntegerFormat, ShaderChunk, Texture, UnsignedByteType, Vector3, Vector4 } from 'three';
import { makeProbeGI } from '../../../shared/probegi.js';
import { linked } from '../../../shared/gl.js';
import { AVENUE, BLOCK, STRIP, UNDER } from '../dims.ts';
import { makeField, thicken } from '../field.ts';
import { renderer } from '../setup.ts';
import { BLOCKS, GREY, mapBig } from './grey.ts';
import { fill, key, scene } from './world.ts';

/** The light's own values; the Dev sheet (?dev) edits them. sun is the sun's width as a slope, room the lit ceilings underground. */
export const GLOW = { room: 1.6, sun: 0.03 };
const LO: [number, number, number] = [-70, -28.2, -138], SIZE: [number, number, number] = [144, 51, BLOCK.front + 138], CELL = 0.6;
const f = (v: number) => v.toFixed(4), v3 = (v: ArrayLike<number>) => `vec3(${Array.from(v, f).join(', ')})`;
// The sky stands this far out, as the walls of a room.
const SHELL = 22;

type Uniforms = Record<string, { value: unknown }>;
let gi: ReturnType<typeof makeProbeGI> | null = null;
let build = async () => {};
/** Builds the probes again after a lost context. */
export const relit = () => build();
let field: Data3DTexture, tones: Data3DTexture;
const uniforms: Uniforms = { uField: { value: null }, uGiSH: { value: new Texture() }, uGiD: { value: new Texture() }, uGiK: { value: new Vector4() }, uSunWide: { value: GLOW.sun }, uFull: { value: 1 } };
/** Turns the bounced light and the traced shadows on or off. Off, the plain lights and the shadow map do it all. */
export function setFull(on: boolean) {
  uniforms.uFull.value = on ? 1 : 0;
  mapBig(!on);
}
const raw = (t: Texture) => (renderer.properties.get(t) as { __webglTexture: WebGLTexture }).__webglTexture;

const FIELD = (lo: number[], hi: number[], top: number) => /* glsl */`
uniform highp sampler3D uField;
const vec3 F_LO = ${v3(lo)}, F_HI = ${v3(hi)};
float field(vec3 p) {
  vec3 c = clamp(p, F_LO + ${f(CELL / 2)}, F_HI - ${f(CELL / 2)});
  // Past the ends in x the lines run on as they are.
  float d = texture(uField, (c - F_LO) / (F_HI - F_LO)).r, o = length(p.yz - c.yz);
  return o > 0.0 ? max(d, 0.0) + o : d;
}
// How much of the sun reaches p. The edge of a shadow widens with the way from its caster.
float fieldSun(vec3 p, vec3 n, vec3 l, float wide) {
  p += n * 0.32;
  float t = 0.12, open = 1.0;
  for (int i = 0; i < 44; i++) {
    vec3 q = p + l * t;
    if (q.y > ${f(top)} || q.z > F_HI.z) break;
    float h = field(q);
    if (h <= 0.0) return 0.0;
    open = min(open, h / (wide * t + 0.02));
    t += clamp(h, 0.15 + 0.006 * t, 14.0);
  }
  return smoothstep(0.0, 1.0, open);
}
`;
const names = Object.keys(GREY) as (keyof typeof GREY)[];

/** Lights the probes for the lights as they stand. */
export function relight() {
  if (!gi) return;
  Object.assign(gi.values, PROBES);
  const gl = renderer.getContext() as WebGL2RenderingContext, l = new Vector3().copy(key.position).sub(key.target.position).normalize();
  // three.js leaves its own state; the full-screen passes need none of it.
  for (const k of [gl.CULL_FACE, gl.DEPTH_TEST, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(k);
  gl.colorMask(true, true, true, true);
  const tex = (unit: number, t: Texture) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_3D, raw(t)); };
  for (const p of Object.values(gi.programs)) {
    gl.useProgram(p.p);
    if (p.u.uField) gl.uniform1i(p.u.uField, 6);
    if (p.u.uTone) gl.uniform1i(p.u.uTone, 7);
  }
  tex(6, field);
  tex(7, tones);
  gi.light(({ u }) => {
    const c = key.color, s = fill.color, k = fill.intensity / Math.PI;
    gl.uniform3f(u.uSun!, l.x, l.y, l.z);
    gl.uniform3f(u.uSunC!, c.r * key.intensity / Math.PI, c.g * key.intensity / Math.PI, c.b * key.intensity / Math.PI);
    gl.uniform3f(u.uSky!, s.r * k, s.g * k, s.b * k);
    gl.uniform1f(u.uRoom!, GLOW.room);
  });
  // bind() puts the two pictures on units; from there they go to three.js.
  gi.bind({ p: null, u: {} } as never, 8);
  (['uGiSH', 'uGiD'] as const).forEach((name, i) => {
    gl.activeTexture(gl.TEXTURE8 + i);
    const p = renderer.properties.get(uniforms[name].value as Texture) as Record<string, unknown>;
    p.__webglTexture = gl.getParameter(gl.TEXTURE_BINDING_2D);
    p.__webglInit = true;
  });
  tune();
  renderer.resetState();
}
/** Sets the values that need no new light in the probes. */
export function tune() {
  if (!gi) return;
  (uniforms.uGiK.value as Vector4).set(PROBES.gain, PROBES.bias, PROBES.vis, 0);
  uniforms.uSunWide.value = GLOW.sun;
}
/** The knobs of the probes, with values for this block. */
export const PROBES = { gain: 1, bleed: 1, bounces: 3, bias: 0.6, vis: 1 };

/** Builds the field and the probes, and lights every lit material with them. Call it once, before the first compile. */
export async function lightUp() {
  const F = makeField(BLOCKS.map(b => thicken(b, CELL * 1.4)), LO, SIZE, CELL);
  field = new Data3DTexture(F.dist, ...F.n);
  field.format = RedFormat;
  field.type = FloatType;
  field.internalFormat = 'R16F';
  field.minFilter = field.magFilter = LinearFilter;
  tones = new Data3DTexture(F.tone, ...F.n);
  tones.format = RedIntegerFormat;
  tones.type = UnsignedByteType;
  tones.internalFormat = 'R8UI';
  tones.minFilter = tones.magFilter = NearestFilter;
  for (const t of [field, tones]) { t.unpackAlignment = 1; t.needsUpdate = true; }
  uniforms.uField.value = field;
  const mid = F.lo.map((v, i) => (v + F.hi[i]) / 2), half = F.lo.map((v, i) => (F.hi[i] - v) / 2 + SHELL), glsl = FIELD(F.lo, F.hi, Math.max(...BLOCKS.map(b => b.hi[1])) + 0.5);
  const scenery = /* glsl */`${glsl}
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
  const light = /* glsl */`${scenery}
uniform vec3 uSun, uSunC, uSky;
uniform float uRoom;
vec3 giLight(vec3 p, vec3 n, float foot) {
  // The sky is the shell. Under the street it is the dark round the block.
  if (shell(p) < 0.4) return uSky * mix(0.25, 1.0, smoothstep(-12.0, 14.0, p.y));
  float face = dot(n, uSun);
  vec3 e = face > 0.0 ? uSunC * face * fieldSun(p, n, uSun, 0.05) : vec3(0.0);
  // The ceilings underground are lit, and the hall under the station a little less.
  if (n.y < -0.7) {
    bool hall = abs(p.y - ${f(UNDER.station)}) < 0.5 && p.x > ${f(AVENUE.kerb[1])} && p.x < ${f(BLOCK.x1)} && p.z < ${f(STRIP.station[0])} && p.z > ${f(BLOCK.back)};
    e += vec3(1.0, 0.93, 0.82) * uRoom * (p.y < -1.0 ? 1.0 : hall ? 0.45 : 0.0);
  }
  return e;
}
`;
  build = async () => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    for (const t of [field, tones]) renderer.initTexture(t);
    gi = makeProbeGI(gl, { lo: [-57, -21.8, -134], hi: [61, 21.6, 18], count: [31, 8, 39], rays: 160, far: 320, scene: scenery, light, values: PROBES });
    await linked(gl, gi.programs);
    relight();
  };
  await build().catch(err => { mapBig(true); throw err; });
  // Each lit material takes its bounced light and its sun shadow from here.
  // The trace runs only where the shadow map leaves some sun.
  const chunk = ShaderChunk.lights_fragment_begin, at = /directLight\.color \*= \([^?]*\? getShadow\( directionalShadowMap[^;]*;/;
  if (!at.test(chunk)) throw new Error('no place for the traced sun');
  const lights = `vec3 giN = inverseTransformDirection(normal, viewMatrix), giP = cameraPosition - vViewPosition * mat3(viewMatrix);
${chunk.replace(at, all => `if (dot(normal, directLight.direction) <= 0.0) directLight.color = vec3(0.0);
else {
  ${all}
  if (uFull > 0.5 && directLight.color.g > 0.0) directLight.color *= fieldSun(giP, giN, inverseTransformDirection(directLight.direction, viewMatrix), uSunWide);
}`)}
if (uFull > 0.5) irradiance = giAt(giP, giN) * PI;`;
  const seen = new Set<Material>();
  scene.traverse(o => {
    const list = (o as Mesh).material;
    for (const m of Array.isArray(list) ? list : list ? [list] : []) {
      if (!(m instanceof MeshStandardMaterial) || seen.has(m)) continue;
      seen.add(m);
      const was = m.onBeforeCompile, name = m.customProgramCacheKey();
      m.onBeforeCompile = (s, r) => {
        was.call(m, s, r);
        Object.assign(s.uniforms, uniforms);
        s.fragmentShader = s.fragmentShader.replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${glsl}uniform float uSunWide, uFull;\n${gi!.glsl}`).replace('#include <lights_fragment_begin>', lights);
      };
      m.customProgramCacheKey = () => `${name}|glow`;
      m.needsUpdate = true;
    }
  });
}
