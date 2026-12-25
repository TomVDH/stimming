// Bounced light from shared/probegi.ts, and sun shadows traced through the block's distance field.
import { Camera, Data3DTexture, FloatType, HalfFloatType, LinearFilter, type Material, Mesh, MeshStandardMaterial, NearestFilter, PlaneGeometry, RedFormat, RedIntegerFormat, Scene, ShaderChunk, ShaderMaterial, Texture, UnsignedByteType, Vector3, Vector4, WebGL3DRenderTarget } from 'three';
import { makeProbeGI } from '../../../shared/probegi.js';
import { linked } from '../../../shared/gl.js';
import { mirrorGLSL, mirrorUse } from '../../../shared/vehicles/mirror.js';
import { AVENUE, BLOCK, STRIP, UNDER } from '../dims.ts';
import { makeField, thicken } from '../field.ts';
import { renderer } from '../setup.ts';
import { BLOCKS, GREY, mapBig } from './grey.ts';
import { AREA, V } from './vehicles.ts';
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
const uniforms: Uniforms = { uField: { value: null }, uGiSH: { value: new Texture() }, uGiD: { value: new Texture() }, uGiK: { value: new Vector4() }, uSunWide: { value: GLOW.sun }, uFull: { value: 1 }, uSoft: { value: null } };
/** Turns the bounced light and the traced shadows on or off. Off, the soft light and the shadow map take their place. */
export function setFull(on: boolean) {
  full = on;
  // The soft light needs its shader first. warm() comes back here.
  if (gi && !warmed) return;
  uniforms.uFull.value = on ? 1 : 0;
  mapBig(!on);
  soften();
}
let full = true, warmed = false;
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
// The soft light, for when the probes are off: their light, worked out once on a grid. Its layers go up in y.
// rgb is the light from all sides, and a tells how much more of it comes from above than from below.
const STEP = 1.5, LOW = [-100, LO[1], LO[2]], GRID = [134, 107, 34] as const, WIDE = [GRID[0] * STEP, GRID[2] * STEP, GRID[1] * STEP];
const SOFT = /* glsl */`
uniform highp sampler3D uSoft;
vec3 softAt(vec3 p, vec3 n) {
  vec3 c = clamp((p + n * 0.9 - ${v3(LOW)}) / ${v3(WIDE)}, 0.0, 1.0);
  vec4 s = textureLod(uSoft, c.xzy, 0.0);
  return s.rgb * (1.0 + s.a * n.y);
}
`;
// The key light and the tones, for the reflections.
const mirrored: Uniforms = { uKey: { value: new Vector3() }, uKeyC: { value: new Vector3() }, uTone: { value: null } };
let stale = true, soften = () => {}, warm = async () => {};
/** Makes the pass that fills the soft light. glsl holds the field, and reads the probes. */
function softLight(glsl: string) {
  const layer = { value: 0 }, to = new WebGL3DRenderTarget(...GRID, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
  const { uField, uGiSH, uGiD, uGiK } = uniforms, m = new ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uField, uGiSH, uGiD, uGiK, uLayer: layer },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`${glsl}
uniform float uLayer;
const vec2 E = vec2(0.3, 0.0);
const vec3 BRIGHT = vec3(0.3, 0.6, 0.1);
void main() {
  vec3 p = ${v3(LOW)} + vec3(gl_FragCoord.x, uLayer + 0.5, gl_FragCoord.y) * ${f(STEP)};
  // A point in a solid goes out to the nearest open place.
  for (int i = 0; i < 3; i++) {
    float d = field(p);
    if (d > 0.5) break;
    p += normalize(vec3(field(p + E.xyy) - field(p - E.xyy), field(p + E.yxy) - field(p - E.yxy), field(p + E.yyx) - field(p - E.yyx)) + vec3(0.0, 1e-4, 0.0)) * (0.6 - d);
  }
  vec3 all = vec3(0.0);
  float lift = 0.0;
  for (int i = 0; i < 6; i++) {
    float way = i % 2 == 0 ? 1.0 : -1.0;
    vec3 n = i < 2 ? vec3(0.0, way, 0.0) : i < 4 ? vec3(way, 0.0, 0.0) : vec3(0.0, 0.0, way), e = giAt(p, n);
    all += e / 6.0;
    lift += n.y * dot(e, BRIGHT);
  }
  gl_FragColor = vec4(all * ${f(Math.PI)}, clamp(lift / max(2.0 * dot(all, BRIGHT), 1e-4), -0.8, 0.8));
}` });
  const pass = new Scene(), eye = new Camera(), sheet = new Mesh(new PlaneGeometry(2, 2), m);
  sheet.frustumCulled = false;
  pass.add(sheet);
  uniforms.uSoft.value = to.texture;
  // The shader takes seconds the first time, so it builds beside the page. A target sets how it writes its colours.
  warm = async () => {
    renderer.setRenderTarget(to);
    const done = renderer.compileAsync(pass, eye);
    renderer.setRenderTarget(null);
    await done;
    warmed = true;
    setFull(full);
  };
  soften = () => {
    if (!warmed || !stale) return;
    stale = false;
    for (let i = 0; i < GRID[2]; i++) { layer.value = i; renderer.setRenderTarget(to, i); renderer.render(pass, eye); }
    renderer.setRenderTarget(null);
  };
}
const names = Object.keys(GREY) as (keyof typeof GREY)[];

/** Lights the probes for the lights as they stand. */
export function relight() {
  if (!gi) return;
  Object.assign(gi.values, PROBES);
  const gl = renderer.getContext() as WebGL2RenderingContext, l = new Vector3().copy(key.position).sub(key.target.position).normalize();
  (mirrored.uKey.value as Vector3).copy(l);
  (mirrored.uKeyC.value as Vector3).setFromColor(key.color).multiplyScalar(key.intensity);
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
  renderer.resetState();
  tune();
}
/** Sets the values that need no new light in the probes. */
export function tune() {
  if (!gi) return;
  (uniforms.uGiK.value as Vector4).set(PROBES.gain, PROBES.bias, PROBES.vis, 0);
  stale = true;
  soften();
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
  mirrored.uTone.value = tones;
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
    softLight(`${glsl}\n${gi.glsl}`);
    warmed = false;
    V.boxes!.paint(renderer);
    await linked(gl, gi.programs);
    relight();
    const ready = warm().catch(err => console.warn('Transit hub: no soft light', err));
    // The page waits for the soft light only when it opens with it.
    if (!full) await ready;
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
irradiance = uFull > 0.5 ? giAt(giP, giN) * PI : softAt(giP, giN);`;
  // What a vehicle mirrors: the block, in its plain tones, with the soft light and the sun.
  const mirror = /* glsl */`
uniform highp usampler3D uTone;
uniform vec3 uKey, uKeyC;
const vec3 TONES[${names.length}] = vec3[](${names.map(k => v3(GREY[k].toArray())).join(', ')});
float mirMap(vec3 p) { return field(p); }
vec3 mirLight(vec3 p, vec3 n, vec3 tone) {
  ivec3 c = clamp(ivec3((p - n * 0.2 - F_LO) / ${f(CELL)}), ivec3(0), textureSize(uTone, 0) - 1);
  float face = dot(n, uKey);
  vec3 e = softAt(p, n);
  if (face > 0.0) e += uKeyC * face * fieldSun(p, n, uKey, 0.05);
  return (tone.r < 0.0 ? TONES[min(texelFetch(uTone, c, 0).r, ${names.length - 1}u)] : tone) * e * ${f(1 / Math.PI)};
}
vec3 mirSoft(vec3 p, vec3 d) { return softAt(p + d * 1.5, d) * ${f(0.36 / Math.PI)}; }
${mirrorGLSL(AREA)}`;
  const seen = new Set<Material>();
  scene.traverse(o => {
    const list = (o as Mesh).material;
    for (const m of Array.isArray(list) ? list : list ? [list] : []) {
      if (!(m instanceof MeshStandardMaterial) || seen.has(m)) continue;
      seen.add(m);
      const was = m.onBeforeCompile, name = m.customProgramCacheKey(), shiny = !!m.userData.mirror;
      m.onBeforeCompile = (s, r) => {
        was.call(m, s, r);
        Object.assign(s.uniforms, uniforms, shiny ? { ...mirrored, ...V.boxes!.uniforms, uTrace: V.trace } : null);
        s.fragmentShader = s.fragmentShader.replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${glsl}${SOFT}uniform float uSunWide, uFull;\n${gi!.glsl}${shiny ? mirror : ''}`).replace('#include <lights_fragment_begin>', lights);
        if (shiny) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `if (uFull > 0.5) {${mirrorUse('giP', 'giN')}}\n#include <lights_fragment_end>`);
      };
      m.customProgramCacheKey = () => `${name}|glow`;
      m.needsUpdate = true;
    }
  });
}
