// The surfaces of a diorama's block: one a tone, on the relief tiles of surfaces-gl.ts, and wet in the rain.
// The tone glow is a window: dark glass by day, and lit while the lamps are on.
// Metal and glass mirror a plain day sky. It dims where little light comes.
// WebGL2, three.js 0.170 to 0.187: GLSL that patches a built-in material. Front: skin-fx.ts.
import * as THREE from 'three';
import type { MeshStandardMaterial, WebGLRenderer } from 'three';
import { makeSurfacesGL } from '../surfaces-gl.js';
import { WATER } from '../water.js';
import { WET_GROUND } from '../wetground.js';
import type { Cover } from './cover.js';
import { v3 } from './lit.js';
import { TONES } from './parts.js';
import { LEVEL } from './puddle.js';
import { SKIN_FX } from './skin-fx.js';

/** What lies round the sky: the ground's colour, a dark far shore up to a height, as the sine of its angle, and how much of the sky has clouds, 0 to 1. */
export interface Round { ground?: readonly [number, number, number]; shore?: number; clouds?: number }
const CLOUDS = /* glsl */`float skyHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float skyNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(skyHash(i), skyHash(i + vec2(1.0, 0.0)), f.x), mix(skyHash(i + vec2(0.0, 1.0)), skyHash(i + 1.0), f.x), f.y); }
float skyFbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * skyNoise(p); p = p * 2.03 + 17.0; a *= 0.5; } return s; }
`;
// The sky is pale at the horizon, with a soft sun. The ground is grey.
const SKY = ({ ground = [0.2, 0.19, 0.18], shore = 0, clouds = 0 }: Round) => /* glsl */`
varying vec3 vD;
${clouds ? CLOUDS : ''}void main() {
  vec3 d = normalize(vD), sun = normalize(vec3(-0.36, 0.47, 0.86));
  vec3 c = mix(vec3(0.95, 0.97, 1.0), vec3(0.36, 0.5, 0.72), pow(max(d.y, 0.0), 0.55));
${clouds ? `  // Clouds lie on a level sheet, so they crowd together at the horizon.
  float puff = skyFbm(d.xz / (max(d.y, 0.0) + 0.16) * 1.3), cloud = smoothstep(${(0.72 - 0.4 * clouds).toFixed(3)}, ${(0.92 - 0.4 * clouds).toFixed(3)}, puff) * smoothstep(0.0, 0.1, d.y);
  c = mix(c, mix(vec3(1.35, 1.33, 1.3), vec3(0.56, 0.6, 0.66), smoothstep(0.55, 0.95, puff)), 0.9 * cloud);
` : ''}${shore ? `  float hill = ${shore.toFixed(3)} * (0.6 + 0.25 * sin(atan(d.x, d.z) * 5.0) + 0.15 * sin(atan(d.x, d.z) * 13.0 + 1.0));
  c = mix(c, vec3(0.13, 0.16, 0.18), smoothstep(hill + 0.02, hill - 0.01, d.y));
` : ''}  c = mix(c, ${v3(ground)}, smoothstep(0.03, -0.06, d.y));
  gl_FragColor = vec4(c + vec3(6.0, 5.4, 4.5) * pow(max(dot(d, sun), 0.0), 90.0), 1.0);
}`;
/** Bakes the plain day sky for metal, glass and paint to mirror. */
export function daySky(renderer: WebGLRenderer, round: Round = {}) {
  const room = new THREE.Scene(), g = new THREE.SphereGeometry(10, 48, 32), m = new THREE.ShaderMaterial({ side: THREE.BackSide, fragmentShader: SKY(round), vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }' });
  room.add(new THREE.Mesh(g, m));
  const bake = new THREE.PMREMGenerator(renderer), { texture } = bake.fromScene(room, 0.01);
  bake.dispose();
  g.dispose();
  m.dispose();
  return texture;
}

/** The roof of a shelter, too thin for the distance field: its ends in x and in z. */
export type Roof = readonly [x0: number, x1: number, z0: number, z1: number];
/** GLSL: roofed() is true for a point under a thin roof. high is the roofs' height. */
export const roofGlsl = (roofs: readonly Roof[], high: number) => roofs.length ? /* glsl */`
const vec4 ROOFS[${roofs.length}] = vec4[](${roofs.map(r => `vec4(${r.map(v => v.toFixed(2)).join(', ')})`).join(', ')});
bool roofed(vec3 p) {
  if (p.y > ${high.toFixed(1)}) return false;
  for (int i = 0; i < ${roofs.length}; i++) if (p.x > ROOFS[i].x && p.x < ROOFS[i].y && p.z > ROOFS[i].z && p.z < ROOFS[i].w) return true;
  return false;
}
` : '\nbool roofed(vec3 p) { return false; }\n';

/** Where the paved floors differ, each as a GLSL test on the point p: slabs of 1.2 m, slabs of 0.8 m, and the ones with a dull polish.
 * All other floors have tiles of 30 cm. */
export interface Paving { wide: string; hall: string; smooth: string }
/** What the surfaces need from the host. wet holds the uniforms of puddle.ts, and roofs is roofGlsl().
 * top is the height over which nothing keeps the rain off. With a cover from cover.ts, that tells what lies under a roof.
 * drains is a GLSL test on p for level parts where no puddle stands, such as a roof. */
export interface SkinPlace { renderer: WebGLRenderer; paving: Paving; roofs: string; top: number; cover?: Cover; drains?: string; wet: Record<string, { value: unknown }>; values?: Record<string, number> }
/** GLSL: skin() turns a tone's colour into a surface. Each branch reads a flat value, so the tiles keep their mips. */
const GLSL = (tiles: string, paving: Paving, pane: string, at: (tone: string) => string) => /* glsl */`
${tiles}
uniform float uDetail, uRelief, uMirror, uGlow;
flat varying float vTone;
struct Skin { vec3 color; float rough; float metal; vec3 normal; };
bool tone(float t) { return abs(vTone - t) < 0.5; }
// A gutter band takes the traced shadow at each pixel.
#define GUTTER (tone(${at('curb')}) && vP.y < 0.05)
// The things in a lit room, as soft shapes in front of its light.
float roomAt(vec3 p, vec3 n) {
  float u = dot(p.xz, normalize(vec2(n.z, -n.x) + 1e-5)), c = u / 0.62;
  float side = mix(sfHash(vec2(floor(c), 7.0)).x, sfHash(vec2(floor(c) + 1.0, 7.0)).x, smoothstep(0.42, 0.58, fract(c)));
  vec4 near = sfTone(p + 1.7, n, 0.55), fine = sfTone(p, n, 1.9);
  return (0.35 + 0.9 * side) * (0.45 + 0.75 * near.y + 0.35 * fine.y);
}
Skin skin(vec3 p, vec3 n, vec3 c) {
  Skin k = Skin(c, 0.92, 0.0, n);
  if (uDetail <= 0.0) return k;
  Surf s;
  bool flatTop = n.y > 0.8;
  if (tone(${at('floor')}) && flatTop) {
    // Big slabs in the station and underground, small grey tiles on the street.
    bool in2 = ${paving.wide}, hall = ${paving.hall};
    if (in2 || hall) {
      s = sfPavers(p, n, c * 1.16, in2 ? 1.2 : 0.8, in2 ? 0.006 : 0.009, uRelief);
      k = Skin(s.color * mix(1.0, s.ao, 0.5), ${paving.smooth} ? s.rough * 0.7 : s.rough, 0.0, s.normal);
    } else {
      vec3 grey = c * vec3(0.93, 0.97, 1.0);
      s = sfPavers(p, n, grey, 0.3, 0.004, uRelief);
      // A tile smaller than a pixel would flicker, so from afar the tiles turn to one tone.
      float far = smoothstep(0.3, 0.9, max(length(dFdx(p.xz)), length(dFdy(p.xz))) / 0.3);
      vec4 wide = sfTone(p + 3.3, n, 0.19);
      k = Skin(mix(s.color * mix(1.0, s.ao, 0.5), grey * (0.92 - 0.3 * (wide.y - 0.35)) * 0.86, far), mix(s.rough, 0.72, far), 0.0, normalize(mix(s.normal, n, far)));
    }
  } else if (tone(${at('ribs')}) && flatTop) {
    // Tiles of 30 cm with ribs along the platform. From afar only their tone stays.
    float px = max(length(dFdx(p.xz)), length(dFdy(p.xz))), rib = 1.0 - smoothstep(0.01, 0.03, px), u = sin(p.z * ${(2 * Math.PI / 0.05).toFixed(2)});
    vec2 tile = abs(fract(p.xz / 0.3) - 0.5) * 0.3;
    float joint = smoothstep(0.146, 0.149, max(tile.x, tile.y)) * (1.0 - smoothstep(0.004, 0.02, px));
    s = sfConcrete(p, n, c * 1.1, c * 0.8, uRelief * 0.5, 0.1);
    k = Skin(s.color * mix(0.88, 0.8 + 0.22 * smoothstep(-0.4, 0.5, u), rib) * (1.0 - 0.45 * joint), 0.75, 0.0, normalize(s.normal + vec3(0.0, 0.0, -0.45 * cos(p.z * ${(2 * Math.PI / 0.05).toFixed(2)}) * rib)));
  } else if (tone(${at('road')}) || tone(${at('bed')}) || tone(${at('cycle')})) {
    // Asphalt: grit, patches, and a dull polish where the tyres run.
    vec4 grit = 0.5 * (sfTone(p, n, 2.9) + sfTone(p.zyx + 1.3, n.zyx, 4.3)), near = sfTone(p + 2.3, n, 0.9), wide = sfTone(p + 7.7, n, 0.13);
    k.color = c * (0.95 + 0.1 * near.y + 0.12 * (wide.y - 0.5)) * (0.88 + 0.24 * grit.y) * (1.0 - 0.15 * near.w);
    k.rough = clamp(0.93 - 0.14 * wide.y + 0.1 * (grit.y - 0.5), 0.55, 1.0);
    k.normal = normalize(n + sfSlope(p, n, 2.9) * uRelief * 0.7 + sfSlope(p + 2.3, n, 0.9) * uRelief * 0.3);
  } else if (tone(${at('paint')})) {
    // Road paint, worn through to the asphalt in spots. Some stretches have had more traffic than others.
    vec4 near = sfTone(p, n, 1.7), fine = sfTone(p, n, 6.1), wide = sfTone(p + 6.6, n, 0.12);
    float worn = smoothstep(0.62, 0.86, near.y * 0.6 + fine.y * 0.5 + 0.55 * (wide.y - 0.5));
    k.color = mix(c * (0.9 + 0.2 * fine.y) * (1.0 - 0.25 * smoothstep(0.4, 0.8, wide.y)), vec3(0.13), worn * 0.7);
    k.rough = mix(0.55, 0.9, worn);
    k.normal = normalize(n + sfSlope(p, n, 6.1) * uRelief * 0.7);
  } else if (tone(${at('brick')}) && !flatTop) {
    // Bricks of 21 by 6 cm with joints of 1 cm, each course half a brick on. From afar only their tone stays.
    vec2 size = vec2(0.22, 0.075), g = vec2(dot(p.xz, normalize(vec2(n.z, -n.x) + 1e-5)), p.y) / size;
    g.x += 0.5 * mod(floor(g.y), 2.0);
    vec2 id = floor(g), f = (0.5 - abs(fract(g) - 0.5)) * size, own = sfHash(id + 71.0);
    float px = max(length(dFdx(p)), length(dFdy(p))), afar = smoothstep(0.012, 0.05, px), joint = (1.0 - smoothstep(0.005 - px * 0.5, 0.005 + px * 0.5, min(f.x, f.y))) * (1.0 - afar);
    vec4 near = sfTone(p, n, 2.7), wide = sfTone(p + 4.4, n, 0.21);
    vec3 fired = c * (0.72 + 0.5 * own.x) * mix(vec3(1.0), vec3(0.86, 0.78, 0.8), own.y);
    k.color = mix(mix(fired, c * 0.94, afar), vec3(0.24, 0.225, 0.205), max(joint, 0.16 * afar)) * (0.86 + 0.2 * near.y) * (1.04 - 0.22 * wide.y);
    k.rough = 0.9;
    k.normal = normalize(n + sfSlope(p, n, 2.7) * uRelief * 0.5 + vec3(0.0, sign(fract(g.y) - 0.5) * smoothstep(0.012, 0.004, f.y) * 0.35 * uRelief * (1.0 - afar), 0.0));
  } else if (tone(${at('wood')})) {
    // Oiled boards of 14 cm, with the grain along the block.
    float board = floor(p.z / 0.14), px = max(length(dFdx(p.z)), length(dFdy(p.z))), gap = (1.0 - smoothstep(0.004, 0.004 + px, (0.5 - abs(fract(p.z / 0.14) - 0.5)) * 0.14)) * (1.0 - smoothstep(0.02, 0.06, px));
    vec4 grain = sfTone(p * vec3(0.12, 1.0, 1.6) + board * 0.37, n, 2.2);
    k.color = c * (0.72 + 0.55 * grain.y) * (0.9 + 0.2 * sfHash(vec2(board, 5.0)).x) * (1.0 - 0.6 * gap);
    k.rough = 0.62;
    k.normal = normalize(n + sfSlope(p * vec3(0.12, 1.0, 1.6), n, 2.2) * uRelief * 0.4);
  } else if (tone(${at('steel')}) || tone(${at('sign')}) || vTone > ${at('yellow')} - 0.5 && vTone < ${at('blue')} + 0.5) {
    s = sfMetal(p, n, c, tone(${at('steel')}) ? 0.12 : 0.0);
    k = Skin(mix(c, s.color, 0.5), s.rough + 0.08, vTone > ${at('white')} - 0.5 ? 0.0 : 0.35, normalize(mix(n, s.normal, 0.3)));
  } else if (tone(${at('rail')})) {
    // The wheels keep the top bright. The sides rust.
    vec4 near = sfTone(p, n, 2.3);
    s = sfSteel(p, n);
    if (flatTop) k = Skin(s.color, s.rough + 0.08, 1.0, n);
    else k = Skin(mix(vec3(0.1, 0.075, 0.06), vec3(0.16, 0.125, 0.1), near.y), 0.88, 0.1, n);
  } else if (tone(${at('glass')})) {
    k = Skin(c * 0.6, 0.07, 0.0, n);
  } else if (tone(${at('glow')})) {
    k = Skin(${pane}, 0.07, 0.0, n);
  } else if (tone(${at('grass')})) {
    vec3 q = vec3(0.8 * p.x + 0.6 * p.z, p.y, 0.8 * p.z - 0.6 * p.x);
    vec4 blade = 0.5 * (sfTone(p, vec3(0.0, 1.0, 0.0), 2.9) + sfTone(q, vec3(0.0, 1.0, 0.0), 1.7)), near = sfTone(p, vec3(0.0, 1.0, 0.0), 0.8), wide = sfTone(p + 4.0, vec3(0.0, 1.0, 0.0), 0.17);
    k.color = c * mix(vec3(0.82, 0.92, 0.72), vec3(1.2, 1.1, 0.95), clamp(near.y * 0.5 + wide.y * 0.6 - 0.05, 0.0, 1.0)) * (0.72 + 0.56 * blade.y);
    k.rough = 0.95;
    k.normal = normalize(n + sfSlope(p, n, 2.9) * uRelief * 1.5);
  } else if (tone(${at('leaf')}) || tone(${at('spray')})) {
    vec4 clump = sfTone(p, n, 1.9), fine = sfTone(p.yzx, n.yzx, 6.7);
    k.color = c * mix(vec3(0.62, 0.75, 0.55), vec3(1.4, 1.25, 0.95), clamp(clump.y * 0.6 + fine.y * 0.6 - 0.1, 0.0, 1.0));
    k.rough = 0.72;
    k.normal = normalize(n + (sfSlope(p, n, 1.9) * 3.0 + sfSlope(p.yzx, n.yzx, 6.7).zxy * 3.0) * uRelief);
  } else if (tone(${at('bark')})) {
    vec4 near = sfTone(p * vec3(3.0, 0.5, 3.0), n, 2.0);
    k.color = c * (0.55 + 0.9 * near.y);
    k.rough = 0.95;
    k.normal = normalize(n + sfSlope(p * vec3(3.0, 0.5, 3.0), n, 2.0) * uRelief * 2.5);
  } else if (tone(${at('soil')})) {
    // Earth in level layers.
    vec4 bed = sfTone(p * vec3(0.16, 1.5, 0.16), n, 0.5), near = 0.5 * (sfTone(p, n, 0.37) + sfTone(p.zyx + 3.1, n.zyx, 0.83));
    k.color = c * mix(vec3(0.7, 0.66, 0.6), vec3(1.35, 1.2, 1.0), bed.y) * (0.75 + 0.5 * near.y);
    k.rough = 1.0;
    k.normal = normalize(n + sfSlope(p, n, 0.37) * uRelief * 1.5);
  } else if (tone(${at('cream')}) || tone(${at('ochre')}) || tone(${at('lilac')})) {
    k.rough = 0.65;
  } else {
    // Cast concrete: the slabs, the walls, the kerbs.
    s = sfConcrete(p, n, c * 1.1, c * 0.68, uRelief * 0.8, tone(${at('pale')}) || tone(${at('curb')}) ? 0.1 : 0.28);
    k = Skin(s.color * mix(1.0, s.ao, 0.5), min(1.0, s.rough + 0.12), 0.0, s.normal);
  }
  return Skin(mix(c, k.color, uDetail), mix(0.92, k.rough, uDetail), k.metal * uDetail, normalize(mix(n, k.normal, uDetail)));
}
`;

// The rain on a level part under the open sky. It gives how wet the part is, and how much the street mirrors.
const RAIN = (roofs: string, top: number, drains: string, cover?: Cover) => /* glsl */`
${WATER}
${WET_GROUND}
${cover?.glsl ?? roofs}
uniform vec4 uWet, uWetK;
uniform vec3 uWetMore, uLevel, uWetSky;
uniform sampler2D uMirror2;
uniform mat4 uMirrorAt;
float streetAt(vec2 q) { return uLevel.x + dot(uLevel.yz, q); }
${cover ? 'float openSky(vec3 p) { return covered(p) ? 0.0 : 1.0; }' : `// How far a point lies under the open sky: the big parts over it keep it dry.
float openSky(vec3 p) {
  float t = 0.7;
  if (p.y < -0.6 || roofed(p)) return 0.0;
  for (int i = 0; i < 9 && p.y + t < ${top.toFixed(1)}; i++) {
    float h = field(p + vec3(0.0, t, 0.0));
    if (h < 0.05) return 0.0;
    t += max(h, 0.4);
  }
  return 1.0;
}`}
// x is how wet, y the puddle, z the mirror's share.
vec3 soak(vec3 p, vec3 n, inout Skin k, inout vec2 slope) {
  // The wind takes the drops in under a roof's edge a little, by patches.
  vec3 q = p + 0.5 * vec3(wtNoised(p.xz * 1.3).x - 0.5, 0.0, wtNoised(p.xz * 1.3 + 9.0).x - 0.5);
  float wet = uWet.x * smoothstep(0.3, 0.9, n.y);
  if (wet > 0.0) wet *= openSky(q);
  if (wet <= 0.0) return vec3(0.0);
  // Track stones and soil let the water run away.
  // A tram's bed in the street is paved, so it mirrors.
  bool green = tone(GRASS) || tone(LEAF) || tone(SPRAY), street = abs(p.y - streetAt(p.xz)) < 0.6, stones = tone(BED) && !street, drains = green || stones;
  float pool = drains || ${drains} ? 0.0 : wdPool(p.xz, wet * smoothstep(0.985, 0.999, n.y), uWetK.x), sig2 = 0.0;
  wdSoak(k.color, k.rough, wet, pool, green ? 0.3 * uWetK.y : uWetK.y, drains ? 0.7 : uWetK.z + 0.12 * (k.rough - 0.7), uWetMore.y * (0.7 + 0.6 * wtNoised(p.xz * 0.9).x));
  float foot = min(length(dFdx(p.xz)), length(dFdy(p.xz)));
  slope = wdRipple(p.xz, uWet.z, foot, uWet.y * uWetMore.x, pool, sig2);
  k.rough = min(1.0, k.rough + sqrt(sig2));
  k.metal *= 1.0 - pool;
  // Water lies level, whatever the stone under it does.
  k.normal = normalize(mix(k.normal, vec3(-slope.x, 1.0, -slope.y), max(pool, stones ? 0.0 : 0.6 * wet)));
  return vec3(wet, pool, street && !drains ? uWet.w * wet : 0.0);
}
`;

/** Makes the surfaces. values holds the knobs of SKIN_FX: call tune() after a change. */
export function makeSkin({ renderer, paving, roofs, top, wet, cover, drains = 'false', values = { ...SKIN_FX.defaults } }: SkinPlace) {
  const S = makeSurfacesGL(THREE, renderer, { mixed: true }), env = daySky(renderer), names = Object.keys(TONES), at = (t: string) => names.indexOf(t).toFixed(1);
  const glsl = GLSL(S.glsl, paving, v3(TONES.glass.clone().multiplyScalar(0.6).toArray()), at), rain = RAIN(roofs, top, `(${drains})`, cover).replace('GRASS', at('grass')).replace('BED', at('bed')).replace('LEAF', at('leaf')).replace('SPRAY', at('spray'));
  const knobs = { detail: { value: 0 }, relief: { value: 0 }, shine: { value: 0 }, glow: { value: 0 } };
  /** Takes the knobs again. */
  const tune = () => { for (const k of ['detail', 'relief', 'shine', 'glow'] as const) knobs[k].value = values[k]; };
  tune();
  /** Gives a material of the block its surfaces. Its shader has vP in metres, and aTone holds each point's tone. */
  function dress(m: MeshStandardMaterial) {
    const was = m.onBeforeCompile;
    m.envMap = env;
    m.onBeforeCompile = (s, r) => {
      was.call(m, s, r);
      Object.assign(s.uniforms, S.u, { uDetail: knobs.detail, uRelief: knobs.relief, uMirror: knobs.shine, uGlow: knobs.glow }, wet, cover?.uniforms);
      s.vertexShader = 'attribute float aTone;\nflat varying float vTone;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTone = aTone;');
      s.fragmentShader = s.fragmentShader
        .replace('void main() {', `${glsl}\n${rain}\nvoid main() {`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec3 ownUp = inverseTransformDirection(normal, viewMatrix);
Skin own = skin(vP, ownUp, diffuseColor.rgb);
vec2 ownSlope = vec2(0.0);
vec3 ownWet = uWet.x > 0.0 ? soak(vP, ownUp, own, ownSlope) : vec3(0.0);
// The part's colour is the light in the room behind the pane.
if (tone(${at('glow')})) totalEmissiveRadiance += diffuseColor.rgb * uGlow * uLampK * roomAt(vP, ownUp);
diffuseColor.rgb = own.color;
roughnessFactor = own.rough;
metalnessFactor = own.metal;
normal = normalize((viewMatrix * vec4(own.normal, 0.0)).xyz);`)
        // The probes give the bounced light, so the sky gives only its mirror image.
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
radiance *= uMirror * smoothstep(0.05, 1.1, dot(irradiance, vec3(0.3, 0.6, 0.1)));
iblIrradiance = vec3(0.0);
if (ownWet.z > 0.0) {
#ifdef SCREEN_LIGHT
  // The picture itself is the mirror. Where a ray finds nothing, the clouds show.
  if (uScreenK.y > 0.0) {
    vec4 ownSeen = screenMirror(vViewPosition.z, ownSlope * 0.05 * uScreenAt.y);
    radiance = mix(radiance, mix(uWetSky * smoothstep(0.05, 1.1, dot(irradiance, vec3(0.3, 0.6, 0.1))), ownSeen.rgb, ownSeen.a), min(1.0, ownWet.z)) * max(1.0, ownWet.z);
  } else {
#endif
  vec4 ownAt = uMirrorAt * vec4(vP.x, streetAt(vP.xz) + ${LEVEL.toFixed(2)}, vP.z, 1.0);
  radiance = mix(radiance, wdMirror(uMirror2, ownAt.xy / ownAt.w, ownSlope, material.roughness, uWetK.w, uWetMore.z), min(1.0, ownWet.z)) * max(1.0, ownWet.z);
#ifdef SCREEN_LIGHT
  }
#endif
}`);
    };
  }
  // The tiles, for a host that has more to surface with them.
  return { values, tune, dress, surfaces: S };
}
export type Skin = ReturnType<typeof makeSkin>;
