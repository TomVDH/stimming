// Bounced light from shared/probegi.ts, and sun shadows traced through the block's distance field.
import { Camera, Data3DTexture, FloatType, HalfFloatType, LinearFilter, type Material, Mesh, MeshStandardMaterial, NearestFilter, PlaneGeometry, RedFormat, RedIntegerFormat, Scene, ShaderChunk, ShaderMaterial, Texture, UnsignedByteType, Vector2, Vector3, Vector4, WebGL3DRenderTarget } from 'three';
import { makeProbeGI } from '../../../shared/probegi.js';
import { linked } from '../../../shared/gl.js';
import { makeRayPass, MIRROR_READ, mirrorBlur, mirrorUse } from '../../../shared/vehicles/mirror.js';
import type { RayPass } from '../../../shared/vehicles/mirror.js';
import { AVENUE, BLOCK, STRIP, UNDER } from '../dims.ts';
import { makeField, thicken } from '../field.ts';
import { renderer } from '../setup.ts';
import { folkSun, folkUniforms } from './folk.ts';
import { BLOCKS, GREY, mapBig, SOLID, uReach } from './grey.ts';
import { AREA, V } from './vehicles.ts';
import { LAMPS, PALE, WARM } from './lamps.ts';
import { makeRain } from './rain.ts';
import { drawShade, SHADE_READ, shadeBlock, shadeReady, shadeUniforms } from './shade.ts';
import { camera, fill, key, scene } from './world.ts';

/** The light's own values; the Dev sheet (?dev) edits them. sun is the sun's width as a slope, room the lit ceilings underground. */
export const GLOW = { room: 1.6, sun: 0.03 };
const LO: [number, number, number] = [-70, -28.2, -138], SIZE: [number, number, number] = [144, 51, BLOCK.front + 138], CELL = 0.6;
const f = (v: number) => v.toFixed(4), v3 = (v: ArrayLike<number>) => `vec3(${Array.from(v, f).join(', ')})`;
// The sky stands this far out, as the walls of a room.
const SHELL = 22;
// No part or vehicle stands over this height.
const TOP = 25;
// How far the shadow map looks round a point for an edge, in its texels of 6 cm.
const EDGE = 3;
// A sun or a moon weaker than this throws no shadow that rays would make better.
const WEAK = 0.9;
// Rays to the models go out where a pixel is smaller than this, in metres.
const FINE = 0.05;
// 1 where a point this far from the eye gets rays, down to 0 where its pixel is too big.
const NEAR_GLSL = `uniform float uPix;\nfloat mirNear(float far) { return 1.0 - smoothstep(${(FINE * 0.8).toFixed(4)}, ${FINE.toFixed(4)}, far * uPix); }\n`;

type Uniforms = Record<string, { value: unknown }>;
let gi: ReturnType<typeof makeProbeGI> | null = null;
let build = async () => {};
/** Builds the probes again after a lost context. */
export const relit = () => build();
let field: Data3DTexture, tones: Data3DTexture;
/** The uniforms that every lit material shares. uRays is 1 while the rays know the sun's place, and uLampK is the lamps' light.
 * uPix is a pixel's size in metres at one metre from the eye. */
export const uniforms: Uniforms = { uRays: { value: 0 }, uPix: { value: 0 }, uLampK: { value: 0 }, uField: { value: null }, uGiSH: { value: new Texture() }, uGiD: { value: new Texture() }, uGiK: { value: new Vector4() }, uSunWide: { value: GLOW.sun }, uFull: { value: 1 }, uSoft: { value: null } };
/** Turns the bounced light and the traced shadows on or off. Off, the soft light and the shadow map take their place. */
export function setFull(on: boolean) {
  full = on;
  // The soft light needs its shader first. warm() comes back here.
  if (gi && !warmed) return;
  uniforms.uFull.value = on ? 1 : 0;
  mapBig(!on);
  soften();
}
/** True while the viewer has GI, ray tracing and reflections on. */
export const raysOn = () => full;
let full = true, warmed = false, rays: RayPass | null = null;
/** Draws the two small pictures that hold rays: the shadows' edges on the block, and what the vehicles mirror. */
export function drawRays() {
  if (!uniforms.uFull.value) return;
  const pix = uniforms.uPix.value = 2 / camera.projectionMatrix.elements[5] / renderer.getDrawingBufferSize(frame).y;
  // Nothing on the block stands nearer to a high eye than this.
  const near = Math.max(0, camera.position.y - TOP) * pix < FINE;
  // The tables serve while the sun stands within 1.5 degrees of where they were made.
  shades = near && !!uniforms.uRays.value && key.intensity > WEAK && table.dot(mirrored.uKey.value as Vector3) > 0.9996;
  drawShade(scene, shades);
  rays?.draw(scene, camera, near);
}
const frame = new Vector2();
let shades = false;
export const raysReady = () => Promise.all([rays?.ready(scene, camera), shadeReady(scene)]);
/** Turns the rays off for one view, and gives back how to turn them on. */
export function plainLight() {
  const was = uniforms.uFull.value;
  if (warmed) uniforms.uFull.value = 0;
  return () => { uniforms.uFull.value = was; };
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
// The soft light, for when the probes are off: their light, worked out once on a grid. Its layers go up in y.
// rgb is the light from all sides, and a tells how much more of it comes from above than from below.
const STEP = 1.5, LOW = [-100, LO[1], LO[2]], GRID = [134, 107, 34] as const, WIDE = [GRID[0] * STEP, GRID[2] * STEP, GRID[1] * STEP];
// The lamps' light stands on the same grid: the mean, then its lean along x, y and z.
const SOFT = /* glsl */`
uniform highp sampler3D uSoft;
uniform float uLampK;
// One texture holds both grids, the soft light under the lamps: a shader has only 16 pictures.
vec4 gridAt(vec3 p, float part) {
  vec3 c = clamp((p - ${v3(LOW)}) / ${v3(WIDE)}, 0.0, 1.0).xzy;
  c.z = (clamp(c.z * ${f(GRID[2])}, 0.5, ${f(GRID[2] - 0.5)}) + part * ${f(GRID[2])}) / ${f(GRID[2] * 2)};
  return textureLod(uSoft, c, 0.0);
}
vec3 lampAt(vec3 p, vec3 n) {
  if (uLampK <= 0.0) return vec3(0.0);
  vec4 s = gridAt(p + n * 0.6, 1.0);
  return mix(${v3(WARM.toArray())}, ${v3(PALE.toArray())}, step(8.0, p.y)) * uLampK * max(s.x + dot(s.yzw, n), 0.0);
}
vec3 softAt(vec3 p, vec3 n) {
  vec4 s = gridAt(p + n * 0.9, 0.0);
  return s.rgb * (1.0 + s.a * n.y);
}
`;
// The key light, for the reflections.
const mirrored: Uniforms = { uKey: { value: new Vector3() }, uKeyC: { value: new Vector3() } };
let stale = true, soften = () => {}, warm = async () => {};
const grids = new WebGL3DRenderTarget(GRID[0], GRID[1], GRID[2] * 2, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
uniforms.uSoft.value = grids.texture;
/** A pass that fills one of the two grids, layer by layer. main sets gl_FragColor for the point p, which stands clear of the solids. */
function layers(own: Uniforms, glsl: string, main: string, part: 0 | 1) {
  const layer = { value: 0 }, to = grids;
  const m = new ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uField: uniforms.uField, ...own, uLayer: layer },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`${glsl}
uniform float uLayer;
const vec2 E = vec2(0.3, 0.0);
void main() {
  vec3 p = ${v3(LOW)} + vec3(gl_FragCoord.x, uLayer + 0.5, gl_FragCoord.y) * ${f(STEP)};
  // A point in a solid goes out to the nearest open place.
  for (int i = 0; i < 3; i++) {
    float d = field(p);
    if (d > 0.5) break;
    p += normalize(vec3(field(p + E.xyy) - field(p - E.xyy), field(p + E.yxy) - field(p - E.yxy), field(p + E.yyx) - field(p - E.yyx)) + vec3(0.0, 1e-4, 0.0)) * (0.6 - d);
  }
${main}
}` });
  const pass = new Scene(), eye = new Camera(), sheet = new Mesh(new PlaneGeometry(2, 2), m);
  sheet.frustumCulled = false;
  pass.add(sheet);
  return {
    // The shader takes seconds the first time, so it builds beside the page. A target sets how it writes its colours.
    async ready() {
      renderer.setRenderTarget(to);
      const done = renderer.compileAsync(pass, eye);
      renderer.setRenderTarget(null);
      await done;
    },
    draw() {
      for (let i = 0; i < GRID[2]; i++) { layer.value = i; renderer.setRenderTarget(to, i + part * GRID[2]); renderer.render(pass, eye); }
      renderer.setRenderTarget(null);
    },
  };
}
/** Makes the pass that fills the soft light. glsl holds the field, and reads the probes. */
function softLight(glsl: string) {
  const { uGiSH, uGiD, uGiK } = uniforms, grid = layers({ uGiSH, uGiD, uGiK }, glsl, `
  const vec3 BRIGHT = vec3(0.3, 0.6, 0.1);
  vec3 all = vec3(0.0);
  float lift = 0.0;
  for (int i = 0; i < 6; i++) {
    float way = i % 2 == 0 ? 1.0 : -1.0;
    vec3 n = i < 2 ? vec3(0.0, way, 0.0) : i < 4 ? vec3(way, 0.0, 0.0) : vec3(0.0, 0.0, way), e = giAt(p, n);
    all += e / 6.0;
    lift += n.y * dot(e, BRIGHT);
  }
  gl_FragColor = vec4(all * ${f(Math.PI)}, clamp(lift / max(2.0 * dot(all, BRIGHT), 1e-4), -0.8, 0.8));`, 0);
  warm = async () => {
    await grid.ready();
    warmed = true;
    setFull(full);
  };
  soften = () => {
    if (!warmed || !stale) return;
    stale = false;
    grid.draw();
  };
}
// A lamp's strength, so that a street lamp lights the road under it by about a quarter of the sun.
const LAMP = 32, FAR = 26;
/** Works out the lamps' light once. The big parts of the block cast its shadows. */
async function lampLight(glsl: string) {
  const grid = layers({}, `${glsl}
const vec3 LAMPS[${LAMPS.length}] = vec3[](${LAMPS.map(v3).join(', ')});
bool seen(vec3 p, vec3 l, float far) {
  float t = 0.25;
  for (int i = 0; i < 28 && t < far - 0.5; i++) {
    float h = field(p + l * t);
    if (h < 0.04) return false;
    t += max(h, 0.2);
  }
  return true;
}`, `
  gl_FragColor = vec4(0.0);
  for (int i = 0; i < ${LAMPS.length}; i++) {
    vec3 l = LAMPS[i] - p;
    float d = length(l);
    if (d > ${f(FAR)} || l.y < 0.0) continue;
    l /= max(d, 0.01);
    if (!seen(p, l, d)) continue;
    float e = ${f(LAMP)} / (d * d + 0.6) * smoothstep(0.0, 0.45, l.y) * smoothstep(${f(FAR)}, ${f(FAR * 0.6)}, d);
    gl_FragColor += e * vec4(0.25, 0.5 * l);
  }`, 1);
  await grid.ready();
  grid.draw();
}
const names = Object.keys(GREY) as (keyof typeof GREY)[];

/** Tells the rays where the sun stands, or stops them while it moves. */
export function sunRays(on: boolean) {
  uniforms.uRays.value = on ? 1 : 0;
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
function sides() {
  to.copy(key.position).sub(key.target.position).normalize();
  side.set(0, 1, 0).cross(to).normalize();
  rise.crossVectors(to, side);
}
/** Keeps the rays with a sun that moves slowly: a little work each frame. */
export function followSun() {
  if (key.intensity <= WEAK) return;
  uniforms.uRays.value = 1;
  if (!begun) { sides(); begun = to.clone(); }
  if (!V.boxes!.follow(side, rise, 3)) return;
  folkSun(side, rise, MID);
  table.copy(begun);
  begun = null;
}
/** Tells the small pictures where the sun is, and its colour. */
export function tellKey() {
  (mirrored.uKey.value as Vector3).copy(key.position).sub(key.target.position).normalize();
  (mirrored.uKeyC.value as Vector3).setFromColor(key.color).multiplyScalar(key.intensity);
}
/** Lights the probes for the lights as they stand. */
export function relight() {
  tellKey();
  if (!gi) return;
  Object.assign(gi.values, PROBES);
  const gl = renderer.getContext() as WebGL2RenderingContext, l = mirrored.uKey.value as Vector3;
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
  tex(6, field);
  tex(7, tones);
  tex(10, grids.texture);
  gi.light(({ u }) => {
    const c = key.color, s = fill.color, k = fill.intensity / Math.PI;
    gl.uniform3f(u.uSun!, l.x, l.y, l.z);
    gl.uniform3f(u.uSunC!, c.r * key.intensity / Math.PI, c.g * key.intensity / Math.PI, c.b * key.intensity / Math.PI);
    gl.uniform3f(u.uSky!, s.r * k, s.g * k, s.b * k);
    // A long exposure at night must not burn the lit halls out.
    gl.uniform1f(u.uRoom!, GLOW.room / renderer.toneMappingExposure ** 1.2);
    gl.uniform1f(u.uLampK!, uniforms.uLampK.value as number);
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
  const light = /* glsl */`${scenery}${SOFT.replace(/vec3 softAt[\s\S]*$/, '')}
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
  // Flat paint casts nothing, and flowers are too small for a ray. The reflections show the big parts.
  const thin = SOLID.solid!, tone = thin.geometry.attributes.aTone, no = (list: (keyof typeof GREY)[]) => list.map(k => names.indexOf(k));
  const flowers = no(['cream', 'ochre', 'lilac']), flat = no(['paint', 'road', 'bed']);
  V.boxes!.fixed([{ geometry: thin.geometry, keep: i => !flowers.includes(tone.getX(i)) && !flat.includes(tone.getX(i)) }], [SOLID.big!]);
  V.boxes!.bake();
  makeRain(`${glsl.replace(/float fieldSun[\s\S]*$/, '')}${SOFT.replace(/vec3 softAt[\s\S]*$/, '')}`, { uField: uniforms.uField, uSoft: uniforms.uSoft, uLampK: uniforms.uLampK });
  build = async () => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    for (const t of [field, tones]) renderer.initTexture(t);
    await lampLight(glsl);
    gi = makeProbeGI(gl, { lo: [-57, -21.8, -134], hi: [61, 21.6, 18], count: [31, 8, 39], rays: 160, far: 320, scene: scenery, light, values: PROBES });
    softLight(`${glsl}\n${gi.glsl}`);
    warmed = false;
    await linked(gl, gi.programs);
    relight();
    const ready = warm().catch(err => console.warn('Transit hub: no soft light', err));
    // The page waits for the soft light only when it opens with it.
    if (!full) await ready;
  };
  await build().catch(err => { mapBig(true); uniforms.uFull.value = 0; throw err; });
  // Each lit material takes its bounced light and its sun shadow from here.
  // The big parts cast through the field. Vehicles and thin parts cast through their triangles, and people as figures.
  const chunk = ShaderChunk.lights_fragment_begin, at = /directLight\.color \*= \([^?]*\? getShadow\( directionalShadowMap[^;]*;/;
  if (!at.test(chunk)) throw new Error('no place for the traced sun');
  const lights = (shiny: boolean) => `vec3 giN = inverseTransformDirection(normal, viewMatrix), giP = cameraPosition - vViewPosition * mat3(viewMatrix);
// The size of a pixel here. A far one sees no more than the shadow map does.
float giFar = length(vViewPosition), giNear = mirNear(giFar);
${chunk.replace(at, all => `if (dot(normal, directLight.direction) <= 0.0) directLight.color = vec3(0.0);
else if (uFull > 0.5) {
  vec3 giL = inverseTransformDirection(directLight.direction, viewMatrix), giO = giP + giN * 0.015, giC = directLight.color;
  directLight.color = vec3(1.0);
${shiny ? '' : `  // The two ways mix pixel by pixel where they meet.
  bool rays = uShadeAt.x > 0.5 && giNear > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
`}  ${shiny ? all : all.replace('directionalLightShadow.shadowRadius', `(rays ? ${f(EDGE)} : directionalLightShadow.shadowRadius)`)}
  float edge = directLight.color.g, sun = edge > 0.001 ? fieldSun(giP, giN, giL, uSunWide) : 0.0;
${shiny ? '  sun *= edge;' : `  // A wide look in the map finds each edge. The small picture holds the rays that went out there.
  if (rays && sun > 0.0 && edge > 0.0 && edge < 0.999) edge = shadeAt(giFar, edge);
  sun *= edge;`}
  directLight.color = giC * sun;
} else {
  ${all}
}`)}
irradiance = (uFull > 0.5 ? giAt(giP, giN) * PI : softAt(giP, giN)) + lampAt(giP, giN);`;
  const soft = `${NEAR_GLSL}vec3 mirSoft(vec3 p, vec3 d) { return softAt(p + d * 1.5, d) * ${f(0.36 / Math.PI)}; }`;
  // What a vehicle mirrors: plain tones, with the soft light and the sun.
  const mirror = /* glsl */`
uniform vec3 uKey, uKeyC;
vec3 mirLight(vec3 p, vec3 n, vec3 tone) {
  float face = dot(n, uKey);
  vec3 e = softAt(p, n) + lampAt(p, n);
  if (face > 0.0) e += uKeyC * face * fieldSun(p, n, uKey, 0.05);
  return tone * e * ${f(1 / Math.PI)};
}
${soft}
`;
  rays = makeRayPass(renderer, { area: AREA, glsl: `${glsl}${SOFT}${mirror}`, uniforms: { ...uniforms, ...V.boxes!.uniforms, ...mirrored, uReach }, values: V.values });
  const seen = new Set<Material>(), sharp: Mesh[] = [], block: Mesh[] = [];
  scene.traverse(o => {
    const list = (o as Mesh).material;
    if (!Array.isArray(list) && list?.userData.mirror === 'sharp') sharp.push(o as Mesh);
    if (!Array.isArray(list) && list?.userData.cut && !list.transparent) block.push(o as Mesh);
    for (const m of Array.isArray(list) ? list : list ? [list] : []) {
      if (!(m instanceof MeshStandardMaterial) || seen.has(m)) continue;
      seen.add(m);
      const was = m.onBeforeCompile, name = m.customProgramCacheKey(), look = m.userData.mirror as 'sharp' | 'soft' | undefined, shiny = !!look;
      m.onBeforeCompile = (s, r) => {
        was.call(m, s, r);
        Object.assign(s.uniforms, uniforms, shadeUniforms, { uReach }, shiny ? { ...rays!.uniforms, uTrace: V.trace } : null);
        s.fragmentShader = s.fragmentShader.replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${glsl}${SOFT}uniform float uSunWide, uFull;\n${gi!.glsl}${look === 'soft' ? `uniform float uTrace;\n${soft}` : shiny ? MIRROR_READ + soft : NEAR_GLSL + SHADE_READ}`).replace('#include <lights_fragment_begin>', lights(shiny));
        if (shiny) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `if (uFull > 0.5) {${look === 'soft' ? mirrorBlur('giP', 'giN') : mirrorUse('giP', 'giN')}}\n#include <lights_fragment_end>`);
      };
      m.customProgramCacheKey = () => `${name}|glow`;
      m.needsUpdate = true;
    }
  });
  for (const m of sharp) rays.add(m);
  shadeBlock(block, { ...V.boxes!.uniforms, ...folkUniforms, ...mirrored, uReach, uPix: uniforms.uPix, uSunWide: uniforms.uSunWide }, EDGE, TOP, NEAR_GLSL);
}
