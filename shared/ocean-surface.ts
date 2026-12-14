// The sea surface part: the ring mesh and the sea shader Flare stack runs.
// Shared so FX lab renders the same definition (stimming-r3wj).
// The FFT, weather state, foam fluid and rogue scheduling stay with the host.
import type { Texture } from 'three';
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';
import { WATER } from './water.js';

// Rings grow by GROW per step, so triangles stay about one size on screen.
const RINGS = 460, SEGS = 512, R0 = 3, GROW = 1.02;
export function ringMesh() {
  const pos = new Float32Array((RINGS + 1) * SEGS * 3), idx = new Uint32Array(RINGS * SEGS * 6);
  for (let i = 0, o = 0; i <= RINGS; i++) {
    const r = R0 * (GROW ** i - 1);
    for (let j = 0; j < SEGS; j++, o += 3) {
      const a = j / SEGS * Math.PI * 2;
      pos[o] = Math.cos(a) * r;
      pos[o + 2] = Math.sin(a) * r;
    }
  }
  for (let i = 0, o = 0; i < RINGS; i++) for (let j = 0; j < SEGS; j++) {
    const a = i * SEGS + j, b = i * SEGS + (j + 1) % SEGS, c = a + SEGS, d = b + SEGS;
    idx[o++] = a; idx[o++] = b; idx[o++] = c;
    idx[o++] = b; idx[o++] = d; idx[o++] = c;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setIndex(new BufferAttribute(idx, 1));
  return g;
}

// The square mode: nested square rings round the eye, each twice as coarse.
// A level is SQ_N cells across; level 0 cells are SQ_S0 metres.
const SQ_N = 128, SQ_S0 = 0.25, SQ_LEVELS = 12;
/** The host snaps the square mesh to this step, so the near levels stay fixed on the water. */
export const SQUARE_SNAP = 8;
export function squareMesh() {
  const pos: number[] = [], idx: number[] = [], at = new Map<string, number>();
  // Vertices sit on a grid of SQ_S0 units, so neighbouring levels share them.
  const v = (x: number, z: number) => {
    const k = x + ',' + z;
    let i = at.get(k);
    if (i === undefined) { i = pos.length / 3; at.set(k, i); pos.push(x * SQ_S0, 0, z * SQ_S0); }
    return i;
  };
  // Every triangle takes the disc's winding.
  const tri = (a: number[], b: number[], c: number[]) => {
    const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (cr > 0) idx.push(v(a[0], a[1]), v(c[0], c[1]), v(b[0], b[1]));
    else idx.push(v(a[0], a[1]), v(b[0], b[1]), v(c[0], c[1]));
  };
  for (let l = 0; l < SQ_LEVELS; l++) {
    const s = 2 ** l, h = SQ_N / 2 * s, hi = l ? h / 2 : 0;
    for (let x0 = -h; x0 < h; x0 += s) for (let z0 = -h; z0 < h; z0 += s) {
      const x1 = x0 + s, z1 = z0 + s;
      if (l && x0 >= -hi && x1 <= hi && z0 >= -hi && z1 <= hi) continue;
      // Corners in turn round the cell; an edge on the finer level gets its midpoint.
      const ring: number[][] = [];
      const edges = [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]];
      let mid = -1;
      for (const [ax, az, bx, bz] of edges) {
        ring.push([ax, az]);
        const onX = ax === bx && Math.abs(ax) === hi && Math.min(az, bz) >= -hi && Math.max(az, bz) <= hi;
        const onZ = az === bz && Math.abs(az) === hi && Math.min(ax, bx) >= -hi && Math.max(ax, bx) <= hi;
        if (l && (onX || onZ)) { mid = ring.length; ring.push([(ax + bx) / 2, (az + bz) / 2]); }
      }
      if (mid < 0) { tri(ring[0], ring[1], ring[2]); tri(ring[0], ring[2], ring[3]); continue; }
      // A fan from the midpoint closes the crack against the finer level.
      for (let i = 1; i < ring.length - 1; i++) tri(ring[mid], ring[(mid + i) % ring.length], ring[(mid + i + 1) % ring.length]);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(new BufferAttribute(new Uint32Array(idx), 1));
  return g;
}

// The sea's shift at a point: x and z sideways, y up.
export const DISP = /* glsl */`
uniform sampler2D uC0, uC1, uC2, uFoamMap;
uniform vec3 uSizes;
uniform float uChopK;
// 1 reads the long cascade as a cubic B-spline.
uniform float uSpline;
// The slope maps: RG the slopes, BA the shifts' stretch along x and z. uMaps 1 reads them.
uniform sampler2D uD0, uD1, uD2;
uniform float uMaps;
// The summed maps at a footprint in metres; each cascade takes the mip that fits it.
// lp holds the layered points of the two shorter bands.
vec4 slopes(vec2 p, vec4 lp, float foot, float f1, float f2) {
  vec3 lod = log2(128.0 * foot / uSizes);
  return textureLod(uD0, p / uSizes.x, lod.x) + textureLod(uD1, lp.xy / uSizes.y, lod.y) * f1 + textureLod(uD2, lp.zw / uSizes.z, lod.z) * f2;
}
// The normal and the fold J from one map read; chop is the sideways gain.
vec4 mapNormal(vec4 g, float chop) {
  vec2 st = 1.0 + chop * g.zw;
  float J = st.x * st.y;
  return vec4(normalize(vec3(-g.x * st.y, max(J, 0.05), -g.y * st.x)), J);
}
// Bilinear reads crease at the long cascade's cell edges, and tall swell shows them.
// Four filtered taps make a cubic B-spline, so the slope stays continuous (after Storm Passage, MIT).
vec3 dispLong(vec2 uv) {
  if (uSpline < 0.5) return texture2D(uC0, uv).rgb;
  vec2 g = uv * 128.0 - 0.5, i = floor(g), t = g - i, s = 1.0 - t;
  vec2 a = s * s * s / 6.0, d = t * t * t / 6.0, b = (4.0 - 6.0 * t * t + 3.0 * t * t * t) / 6.0, w = a + b;
  vec2 lo = (i - a / w + 0.5) / 128.0, hi = (i + d / (1.0 - w) + 1.5) / 128.0;
  vec3 near = mix(texture2D(uC0, vec2(hi.x, lo.y)).rgb, texture2D(uC0, lo).rgb, w.x);
  vec3 far = mix(texture2D(uC0, hi).rgb, texture2D(uC0, vec2(lo.x, hi.y)).rgb, w.x);
  return mix(far, near, w.y);
}
// 1 layers the bands: each shorter band reads the point the longer ones moved it to.
// Small waves then ride the big crests and bunch on them (after Storm Passage, MIT).
uniform float uLayer;
// The points the shorter bands read: xy for the mid band, zw for the short one.
vec4 layerPts(vec2 p, float f1) {
  if (uLayer < 0.5) return vec4(p, p);
  vec2 q = p + dispLong(p / uSizes.x).rg * uChopK;
  return vec4(q, q + texture2D(uC1, q / uSizes.y).rg * f1 * uChopK);
}
vec3 disp(vec2 p, float f1, float f2) {
  vec3 d = dispLong(p / uSizes.x);
  vec2 q = uLayer < 0.5 ? p : p + d.rg * uChopK;
  vec3 m = texture2D(uC1, q / uSizes.y).rgb * f1;
  d += m + texture2D(uC2, (uLayer < 0.5 ? p : q + m.rg * uChopK) / uSizes.z).rgb * f2;
  return vec3(d.r * uChopK, d.b, d.g * uChopK);
}`;
// Hero rollers: a few long-crested waves in one direction carry the sea's weight.
// The FFT stays as surface detail on top.
// Each roller: direction x and z, length in metres, relative height.
export const ROLLERS = [[0.939, 0.343, 260, 1], [0.892, 0.453, 190, 0.6], [0.982, 0.189, 140, 0.4], [0.825, 0.565, 95, 0.25]] as const;
// Roller lulls, shared by HERO and SPILL; the guard stops a second copy.
const ALONG = /* glsl */`
#ifndef SEA_ALONG
#define SEA_ALONG
// Value noise for the lulls; rollerAlong() in TypeScript uses the same hash.
float rlHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float rlNoise(vec2 p) {
  // p - i, not fract(p): ANGLE's fract can disagree with floor on a lattice line.
  vec2 i = floor(p), f = p - i, u = f * f * (3.0 - 2.0 * f);
  float a = rlHash(i), b = rlHash(i + vec2(1.0, 0.0)), c = rlHash(i + vec2(0.0, 1.0)), d = rlHash(i + 1.0);
  return a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y;
}
// How tall a roller stands along its crest: noise, so lulls fall at no fixed spacing.
// The lulls drift down the wind at the group speed; code red cuts them shorter.
// 1 takes the lulls out: every roller stands full height along its crest.
uniform float uNoLulls;
// 1: the spectrum carries the long waves, so the rollers lay no foam.
uniform float uSwell;
float rollerAlong(vec2 p, vec4 w, float k, float om) {
  if (uNoLulls > 0.5) return 1.0;
  float s = k * dot(vec2(-w.y, w.x), p) / 6.2832 * mix(0.33, 0.8, uRed);
  float q = (k * dot(w.xy, p) - om * 0.5 * uTime) / 6.2832 * 0.25;
  return mix(mix(0.12, 0.08, uRed), 1.0, smoothstep(0.25, 0.7, rlNoise(vec2(s, q) + w.z)));
}
#endif`;
const HERO = /* glsl */`
uniform float uTime, uHero, uFft;
// Crest lean, after Buoy Business: a crest moves ahead by lean times its height.
uniform float uLean;
// Code red, 0 to 1: the top of the Weather slider.
uniform float uRed;
${ALONG}
// One roller: xy is its direction, z its length, w its relative height.
vec3 roller(vec2 p, vec4 w, float r) {
  float k = 6.2832 / w.z, om = sqrt(9.81 * k), run = dot(w.xy, p);
  float ph = k * run - om * uTime;
  // A group travels at half the wave speed, so big sets arrive and pass.
  float grp = 0.6 + 0.4 * sin(k * 0.125 * run - om * 0.0625 * uTime + w.z);
  float along = rollerAlong(p, w, k, om);
  // A roller fades out where the mesh is too coarse for it.
  float a = uHero * w.w * grp * along * smoothstep(14.0 * w.z, 7.0 * w.z, r);
  float y = a * cos(ph), side = -1.6 * a * sin(ph) + uLean * y;
  return vec3(w.x * side, y, w.y * side);
}
// The rogue wave: one focused crest that runs down the wind through the near rig.
// x is its crest's distance past the rig, y its height, z its wavenumber, w how hard it breaks.
uniform vec4 uRogue;
vec3 rogue(vec2 p) {
  if (uRogue.y <= 0.0) return vec3(0.0);
  float ph = uRogue.z * (dot(p, vec2(0.939, 0.343)) - uRogue.x);
  // One crest with a deep trough before and after it; it is about 700 m wide.
  float a = uRogue.y * exp(-pow(ph / 3.46, 2.0) - pow(dot(p, vec2(-0.343, 0.939)) / 350.0, 2.0));
  float side = -1.3 * a * sin(ph);
  return vec3(0.939 * side, a * cos(ph), 0.343 * side);
}
vec3 wave(vec2 p, float f1, float f2, float r) {
  vec3 d = disp(p, f1, f2) * uFft;
  // The wind sea leans the same way as the rollers.
  d.xz += d.y * uLean * vec2(0.939, 0.343);
  d += rogue(p);
  // No roller stands at zero size, so the sea skips them.
  if (uHero > 0.0) d += ${ROLLERS.map(w => `roller(p, vec4(${w.map(v => v.toFixed(3)).join(', ')}), r)`).join(' + ')};
  return d;
}`;
/** Host hooks: GLSL a toy puts into the sea shader. Each hook is optional. */
export interface SeaHost {
  /** Extra uniforms, functions and declarations, pasted into the fragment shader before main. */
  decl?: string;
  /** Uniform objects the decl reads; merged into the surface's uniforms by reference. */
  uniforms?: Record<string, { value: unknown }>;
  /** GLSL that defines `float shoreK(vec2 xz)`: 0 under land, 1 on open water. Pasted into both shaders. */
  shore?: string;
  /** GLSL that defines `vec3 seaMirror(vec3 r, float rough, vec3 sk)`: the reflected colour. It may read vW. */
  mirror?: string;
  /** GLSL that defines `vec3 seaFog(vec3 col, float dist, vec3 d)`: replaces the haze and fog at the end. It may read vW. */
  fog?: string;
  /** The host writes display values: no tone mapping and no colour-space include. */
  raw?: boolean;
}
export function seaVertexShader(host?: SeaHost): string {
  return /* glsl */`
varying vec3 vW;
varying vec2 vP;
${DISP}
${HERO}
${host?.shore ?? ''}
// The horizon curve: the water drops by distance squared over twice the radius.
uniform float uCurve;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  // A cascade fades out of the mesh where the rings are too wide for it.
  float r = length(position.xz);
  vec3 s = wave(w.xz, smoothstep(900.0, 300.0, r), smoothstep(150.0, 50.0, r), r)${host?.shore ? ' * shoreK(w.xz)' : ''};
  vP = w.xz;
  // The mesh height sets the water level.
  vW = vec3(w.x + s.x, w.y + s.y, w.z + s.z);
  vec2 fromEye = vW.xz - cameraPosition.xz;
  vW.y -= uCurve * dot(fromEye, fromEye);
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
}
export const SEA_VS = seaVertexShader();
// Roller foam, shared with the foam fluid: it needs uTime and the water bundle.
export const SPILL = /* glsl */`
${ALONG}
float vn(vec2 p) { return wtNoised(p).x; }
// Foam of one roller: x is the breaking crest, y the trail behind it.
vec2 spill(vec2 p, vec4 w, float r) {
  float k = 6.2832 / w.z, om = sqrt(9.81 * k), run = dot(w.xy, p);
  float ph = k * run - om * uTime;
  float grp = 0.6 + 0.4 * sin(k * 0.125 * run - om * 0.0625 * uTime + w.z);
  float along = rollerAlong(p, w, k, om);
  // Only the tallest waves of a group break; in code red nearly all of them do.
  float big = smoothstep(mix(0.45, 0.3, uRed), mix(0.85, 0.7, uRed), grp * along) * smoothstep(14.0 * w.z, 7.0 * w.z, r) * sqrt(w.w);
  // A crest breaks in pieces along its length; code red breaks it in more, shorter pieces.
  // Two scales of noise, so a piece ends in a ragged tip and not a clean cut; the spread is kept as it was.
  big *= smoothstep(mix(0.3, 0.25, uRed), mix(0.6, 0.5, uRed), 0.5 + 1.35 * (0.65 * (vn(p * mix(0.015, 0.035, uRed) + w.z) - 0.5) + 0.35 * (vn(p * 0.07 + w.z * 2.3) - 0.5)));
  // t is 0 on the crest and grows behind it.
  float t = fract(-ph / 6.2832);
  // In code red the white water tumbles down the front face.
  // The cap's width wavers along the crest, so its edge is lace and not a ruled line.
  float cap = smoothstep(mix(0.93, 0.6, uRed) - 0.1 * (vn(p * 0.05 + w.z * 1.7) - 0.5), 1.0, cos(ph + 0.2 - 0.55 * uRed));
  // The trail grows from the crest over a short run, so fract() leaves no cliff where it wraps.
  // Its length wavers along the crest: the trailing edge is ragged, never a straight line.
  float waver = 0.6 + 0.8 * vn(p * 0.022 + w.z * 1.3);
  float trail = exp(-t * mix(5.0, 3.5, uRed) / waver) * smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.85, 1.0, t));
  // Past about a radian a pixel, the thin strips would alias: they fade to their mean over a period.
  float lod = smoothstep(0.6, 2.0, fwidth(ph));
  return big * vec2(mix(cap, 0.07, lod), mix(trail, mix(0.19, 0.27, uRed), lod));
}
// The rogue wave's white water: x its breaking crest, y the foam it leaves behind.
vec2 rogueSpill(vec2 p) {
  if (uRogue.w <= 0.0) return vec2(0.0);
  float xi = dot(p, vec2(0.939, 0.343)) - uRogue.x, ph = uRogue.z * xi;
  float wide = exp(-pow(dot(p, vec2(-0.343, 0.939)) / 300.0, 2.0)) * uRogue.w;
  // The crest breaks down its front face, in pieces along its length.
  float cap = smoothstep(0.7, 1.0, cos(ph - 0.35)) * (1.0 - smoothstep(2.0, 3.0, abs(ph - 0.35)));
  cap *= 0.55 + 0.45 * smoothstep(0.25, 0.6, vn(p * 0.025 + uTime * 0.1));
  // Small churning lumps tumble down the face.
  cap *= 0.55 + 0.45 * vn(p * 0.16 + vec2(uTime * 0.7, -uTime * 0.4));
  // Behind it the sea stays white for a while.
  float trail = exp(min(xi, 0.0) / 200.0) * (1.0 - smoothstep(-60.0, 0.0, xi));
  return vec2(cap, trail * 0.8) * wide;
}
// Rollers join as a union, not a sum: four code-red trails summed flood the sea white.
vec2 spillAll(vec2 p, float r) {
  vec2 clear = vec2(1.0);
  ${ROLLERS.map(w => `clear *= 1.0 - min(spill(p, vec4(${w.map(v => v.toFixed(3)).join(', ')}), r), 1.0);`).join('\n  ')}
  return (1.0 - clear) * (1.0 - uSwell);
}`;

/** The foam field the surface reads, as the side of each nested square in metres, finest first. */
export interface FoamFieldSizes { sizes: readonly number[] }
/** Surface options. lace: fluid foam takes the roller foam's lace and its square fades over 15 %, not a 6 % sheet. */
/**
 * Surface options. lace: fluid foam takes the roller foam's lace and its square fades over 15 %, not a 6 % sheet.
 * fine: the fine-detail shading, after Storm Passage (MIT): fine normals, ripples, trough shadow, teal scatter, foam lace and bubble light.
 */
export interface SeaSurfaceOptions { lace?: boolean; fine?: boolean; host?: SeaHost }

// GLSL for the foam field: the finest square that covers a point wins, and each fades over its outer 6 %.
function fieldGLSL(f?: FoamFieldSizes): { decl: string; read: string } {
  if (!f) return { decl: '', read: '  float fdye = 0.0, fcov = 0.0;\n' };
  const n = f.sizes.length;
  const decl = f.sizes.map((_, i) => `uniform sampler2D uFoamF${i};\nuniform vec2 uFoamC${i};`).join('\n');
  let read = '  float fdye = 0.0, fcov = 0.0;\n';
  for (let i = n - 1; i >= 0; i--) {
    read += `  { vec2 q = (vP - uFoamC${i}) / ${f.sizes[i].toFixed(1)} + 0.5;\n    float w = smoothstep(0.0, 0.06, 0.5 - max(abs(q.x - 0.5), abs(q.y - 0.5)));\n    fdye = mix(fdye, texture2D(uFoamF${i}, q).r, w); fcov = max(fcov, w); }\n`;
  }
  return { decl, read };
}

export function seaFragmentShader(skyFn: string, fluidL: number, field?: FoamFieldSizes, opts: SeaSurfaceOptions = {}): string {
  const fg = fieldGLSL(field);
  const edge = opts.lace ? '0.15' : '0.06';
  const host = opts.host;
  return /* glsl */`
precision highp float;
uniform float uFocal, uHs, uFoam, uBreak, uFogFar;
// Foam gains. Crest: roller caps, whitecaps, crest heads. Lull: trails, old foam, spume.
uniform float uFoamCrest, uFoamLull, uFoamLod;
// Foam parts on or off, to isolate each one. A: roller caps, fold wash, old foam, field foam.
// B: spume, head caps, head froth, head old foam. C: lace holes, milky veil.
uniform vec4 uFoamOnA, uFoamOnB;
uniform vec2 uFoamOnC;
uniform sampler2D uFluid;
${fg.decl}
uniform vec3 uZen, uMid, uBand, uDeep, uKey, uKeyDir, uFoamCol;
// The light through the wave faces: Storm Passage's teal until a palette sets it.
uniform vec3 uScatter;
varying vec3 vW;
varying vec2 vP;
${WATER}
${DISP}
${HERO}
${skyFn}
${SPILL}
${host?.decl ? host.decl + '\n' : ''}${host?.shore ? host.shore + '\n' : ''}${host?.mirror ? host.mirror + '\n' : ''}${host?.fog ? host.fog + '\n' : ''}float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.3; a *= 0.5; }
  return s / 0.9375;
}
${opts.fine ? `// Lace: the edges between cells, as foam drains into a net.
vec2 laceHash(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
float lace(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)), o = laceHash(i + g);
    o = 0.5 + 0.45 * sin(uTime * 0.35 + 6.2831 * o);
    float dd = length(g + o - f);
    if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd;
  }
  return 1.0 - smoothstep(0.0, 0.16, d2 - d1);
}` : ''}
void main() {
  vec3 d = vW - cameraPosition;
  float dist = length(d);
  d /= dist;
  // Far detail fades out, so the far sea never shimmers.
  float far1 = smoothstep(3500.0, 1500.0, dist), far2 = smoothstep(900.0, 300.0, dist);
  // Foam detail: every foam distance scales by uFoamLod; the waves keep theirs.
  float fd = dist / uFoamLod;
  float ffar1 = smoothstep(3500.0, 1500.0, fd), ffar2 = smoothstep(900.0, 300.0, fd);
  float e = 0.6 + dist * 0.0009;
  vec3 c = wave(vP, far1, far2, dist);
  vec3 nF, nB;
  float J;
  float eb = 3.0 + dist * 0.004;
  // A pixel on a silhouette spans metres of water; the footprint stays near one pixel (after Storm Passage, MIT).
  float mpp = dist / uFocal;
  // From the view slope, not screen derivatives: those step at each triangle edge and draw the mesh.
  float foot = clamp(mpp / max(abs(d.y), 0.02), 0.85 * mpp, 5.1 * mpp);
  if (uMaps > 0.5) {
    // Slope maps: filtered normals from the transform itself, with no extra wave reads.
    vec4 lp = layerPts(vP, far1);
    vec4 g = slopes(vP, lp, max(foot, e), far1, far2) * uFft, gb = slopes(vP, lp, max(foot, eb), far1, 0.0) * uFft;
    if (uRogue.y > 0.0) {
      float r0 = rogue(vP).y;
      vec2 rs = vec2(rogue(vP + vec2(e, 0.0)).y - r0, rogue(vP + vec2(0.0, e)).y - r0) / e;
      g.xy += rs; gb.xy += rs;
    }
    vec4 mf = mapNormal(g, uChopK), mb = mapNormal(gb, uChopK);
    nF = mf.xyz; J = mf.w; nB = mb.xyz;
  } else {
  vec3 px = vec3(e, 0.0, 0.0) + wave(vP + vec2(e, 0.0), far1, far2, dist) - c;
  vec3 pz = vec3(0.0, 0.0, e) + wave(vP + vec2(0.0, e), far1, far2, dist) - c;
  nF = normalize(cross(pz, px));
  J = (px.x / e) * (pz.z / e) - (px.z / e) * (pz.x / e);
  // The broad normal skips the short waves; the mirror reads it as soft gradients.
  vec3 cb = wave(vP, far1, 0.0, dist);
  vec3 bx = vec3(eb, 0.0, 0.0) + wave(vP + vec2(eb, 0.0), far1, 0.0, dist) - cb;
  vec3 bz = vec3(0.0, 0.0, eb) + wave(vP + vec2(0.0, eb), far1, 0.0, dist) - cb;
  nB = normalize(cross(bz, bx));
  }
${opts.fine
    // Fine: near water takes most of the short waves, and a wind ripple rides on top.
    ? `  vec3 n = normalize(mix(nB, nF, mix(0.3, 0.85, far2)));
  vec2 rq = mat2(0.9394, -0.3429, 0.3429, 0.9394) * vP;
  vec3 rp = wtNoised(rq * vec2(1.6, 3.4) + vec2(uTime * 1.3, 0.0)) * 0.6 + wtNoised(rq * vec2(4.1, 7.3) - vec2(uTime * 2.1, 0.0)) * 0.4;
  n = normalize(n + vec3(rp.y, 0.0, rp.z) * 0.07 * smoothstep(160.0, 15.0, dist) * (0.4 + 0.6 * uHs / (uHs + 1.0)));`
    : '  vec3 n = normalize(mix(nB, nF, 0.3));'}
  n = normalize(mix(n, vec3(0.0, 1.0, 0.0), smoothstep(600.0, 4000.0, dist) * 0.45));

  /* ---- foam amount ---- */
  // Rollers: a soft cap on each breaking crest, and a long trail behind it.
  vec2 sp = spillAll(vP, fd);
  // Small whitecaps: where the FFT surface folds, and where it folded before.
  float hRel = c.y / max(uHs * 0.3, 0.1);
  float upper = smoothstep(0.0, 0.6, hRel);
  float fold = clamp((0.72 - J) * 2.0, 0.0, 1.0), memory = texture2D(uFoamMap, vP / uSizes.x).r;
  // With fine shading the crest heads draw the crisp crest foam; the fold's soft wash here is lull foam.
  float caps = fold * mix(0.3, 1.0, upper) * ${opts.fine ? 'uFoamLull' : 'min(uFoamCrest, 1.0)'} * uFoamOnA.y + memory * 0.45 * uFoamLull * uFoamOnA.z;
  // Lull foam shows only where the simulated sea has foam, so it follows its curves.
  float onSim = smoothstep(0.05, 0.45, memory + 0.6 * fold);
  // A roller's cap breaks only where the sea's own peaks ride its crest, never as a bar.
  float onPeak = smoothstep(0.2, 0.6, 0.5 * upper + fold + memory);
  // Near the rig the foam fluid carries the roller foam; far off a plain trail stands in.
  // fluidL <= 1 disables the fluid (FX lab): keep the procedural trail everywhere.
  vec2 fu = vP / ${Math.max(2, fluidL).toFixed(1)} + 0.5;
  float inFluid = ${fluidL > 1 ? `smoothstep(0.0, ${edge}, 0.5 - max(abs(fu.x - 0.5), abs(fu.y - 0.5)))` : "0.0"};
  vec2 dye = texture2D(uFluid, fu).rg * inFluid;
  // With a foam field the roller foam is the simulated dye where the field reaches, and the analytic trail beyond.
${fg.read}  // Roller caps are crest foam. The rollers draw no trail: a straight band reads false.
  // The field's laid foam is lull foam, held to where the sea itself has foam.
  float rollers = mix(uBreak * sp.x * onPeak * 0.9 * uFoamCrest * uFoamOnA.x, fdye * 0.9 * onSim * uFoamLull * uFoamOnA.w, fcov) * (1.0 - inFluid);
  float amount = clamp(rollers + caps * uFoam, 0.0, 1.05);
${host?.shore ? '  amount *= shoreK(vP);\n' : ''}  vec2 wq = mat2(0.9394, -0.3429, 0.3429, 0.9394) * vP;
  // Code red: the wind tears the foam into long spume streaks over the whole sea.
  if (uRed > 0.0) {
    // The streaks meander, and they gather in patches; between the patches the water is dark.
    vec2 sq = wq + vec2(0.0, 14.0 * (fbm(wq * 0.012) - 0.5));
    float spume = smoothstep(0.55, 0.85, fbm(sq * vec2(0.01, 0.09) + vec2(uTime * 0.02, 0.0)));
    spume *= smoothstep(0.35, 0.65, fbm(wq * vec2(0.004, 0.015) + 7.0));
    amount = max(amount, uRed * spume * onSim * mix(0.9, 1.2, upper) * uFoamLull * uFoamOnB.x);
  }

  // The rogue wave breaks white; near the rig the foam fluid carries its trail.
  vec2 rg = rogueSpill(vP);
  amount = max(amount, rg.x + rg.y * (1.0 - inFluid));

  /* ---- foam pattern ---- */
  // Long smears run along the wind; a warped fine noise breaks them softly.
  float smear = fbm(wq * vec2(0.035, 0.2) + vec2(uTime * 0.05, 0.0));
  float bub = fbm(vP * 0.8 + smear * 2.0 - uTime * 0.04);
  // Far off the smear keeps most of its range, and the ramp widens: foam never turns into a threshold.
  // The fine noise fades with distance, so it never shimmers; the long smear stays.
  float pat = mix(0.5, mix(smear, bub, 0.45 * ffar2), 0.55 + 0.45 * ffar2);
  // A wide ramp: foam thins out as a smear, never as a hard edge.
  float rw = 0.3 * (1.0 - ffar2);
  float foam = smoothstep(1.3 - amount - rw, 1.9 - amount + rw, pat + 0.25);
${opts.fine
    // Lace near the eye: the foam breaks into a net with dark water in its holes, stretched down the wind.
    ? `  vec2 lq = wq * vec2(0.55, 1.1) + vec2(smear * 3.0, bub * 2.0);
  float net = max(lace(lq), 0.7 * lace(lq * 2.3 + 11.0));
  float near = smoothstep(220.0, 25.0, fd);
  float netK = 0.28 + 0.72 * mix(net, 1.0, smoothstep(0.75, 1.05, amount));
  // Crest heads, as Storm Passage builds them: crowded water caps white, the tops froth, old foam drains into a net.
  // The net breaks up in patches, so it never reads as a grid.
  float laceV = mix(0.5, net * smoothstep(0.3, 0.7, fbm(wq * 0.05 + 5.0)), near);
  float detail = mix(0.5, fbm(vP * 0.55 + vec2(uTime * 0.1, 0.0)), ffar2);
  float spume = fbm(vec2(wq.y, wq.x) * 0.043 + 3.0);
  foam *= mix(1.0, netK, near * uFoamOnC.x);
  float network = clamp(laceV * 1.02 + detail * 0.28 + spume * 0.19, 0.0, 1.0);
  float crowd = 1.0 - J + 0.1 * detail;
  // Crest foam moves the crowding test: more crests cap white, faint foam stays faint.
  float cap = smoothstep(0.3, 0.62, crowd + 0.15 * (uFoamCrest - 1.0)) * uFoamOnB.y;
  float crestTop = smoothstep(0.2, 0.55, 1.0 - J + 0.15 * (uFoamCrest - 1.0)) * smoothstep(0.1, 0.7, hRel);
  float fres = 0.023 + 0.92 * pow(1.0 - max(dot(-d, n), 0.0), 5.0);
  float froth = crestTop * smoothstep(0.05, 0.64, laceV + 0.22 * detail) * (0.35 + 0.65 * fres) * uFoamOnB.z;
  float remnant = texture2D(uFoamMap, vP / uSizes.x).r * 0.5 * uFoamOnB.w;
  float heads = clamp((remnant + cap * 0.43 - 0.068) * (0.021 + 1.47 * network) + cap * (0.36 + 0.42 * detail + 0.3 * spume) + 0.072 * clamp(spume * 2.0 - 0.35, 0.0, 1.0) * network * uFoamOnB.y + froth * 0.76, 0.0, 1.0);
  foam = max(foam, heads * uFoam * ffar1 * min(uFoamCrest, 1.0));`
    : ''}
  // Fluid foam, as in Salmon run: rafts where the flow gathers it, lace at the edges.
${opts.lace
    // Lace: the dye sets how much foam, and the roller foam's pattern draws it, so it has gaps and no edge.
    ? '  float fa = min(dye.r * 1.8, 1.25) * (0.6 + 0.4 * dye.g);\n  foam = max(foam, smoothstep(1.3 - fa - rw, 1.9 - fa + rw, pat + 0.25 + 0.15 * dye.g)) * 0.92;'
    : '  foam = max(foam, smoothstep(0.12, 0.55, dye.r) * (0.45 + 0.55 * dye.g)) * 0.92;'}
  amount = max(amount, dye.r${opts.lace ? ' * 0.7' : ''});
  // Air under the surface turns the water milky green round the foam.
  float veil = smoothstep(0.25, 1.0, amount) * uFoamOnC.y;

  /* ---- water ---- */
  // Gusts ruffle the water in long patches; between them it lies slick.
  float rough = smoothstep(0.35, 0.7, vn(wq * vec2(0.006, 0.02) + vec2(uTime * 0.03, 0.0)) * 0.6 + vn(wq * vec2(0.02, 0.07) - vec2(uTime * 0.05, 0.0)) * 0.4);
  rough = mix(0.5, rough, far1);
  float sig2 = 0.0004 + rough * 0.006 + ((1.0 - far2) * 0.004 + (1.0 - far1) * 0.006) * uHs;
  // Slick water mirrors at a low angle; ruffled water mirrors less, and wider.
  float F = (0.02 + 0.98 * pow(1.0 - max(dot(-d, n), 0.0), 5.0)) * mix(1.0, 0.55, rough);
  vec3 r = reflect(d, n);
  r.y = abs(r.y);
  // The mirror shows the same sky as the dome, clouds and all; ruffled water blurs it.
  vec3 sk = mix(skyColor(r, 3), skyColor(vec3(r.x, 0.5, r.z), 2), rough * 0.7) * 0.7;
${host?.mirror ? '  sk = seaMirror(r, rough, sk);\n' : ''}  // Relief: troughs darken and crests brighten, so height reads from far away.
  float hk = smoothstep(-0.4 * uHs, 0.4 * uHs, c.y);
  vec3 body = uDeep * (0.5 + 0.5 * hk);
  // Light passes through the thin tops of steep waves: a bottle-green glow.
  float crest = smoothstep(0.05 * uHs, 0.8 * uHs, c.y) * clamp((1.0 - nB.y) * 6.0, 0.0, 1.0);
  float toKey = 0.35 + 0.65 * pow(max(dot(normalize(d.xz), normalize(uKeyDir.xz + 1e-4)), 0.0), 2.0);
${opts.fine
    // Teal through the wave faces: from folds and height, strongest against the light (Storm Passage's scatter).
    ? `  float back = pow(max(dot(d, normalize(uKeyDir + vec3(0.0, -0.15, 0.0))), 0.0), 5.0);
  float curl = smoothstep(0.34, 0.89, clamp(0.94 - J * 0.63, 0.0, 1.0));
  body += uScatter * (curl * (0.39 + 0.61 * hk) + 0.22 * hk + crest * toKey) * (0.47 + 1.5 * back) * (0.6 + 0.4 * length(uKey) / 4.0);
  // Troughs lie in the shade of the crest between them and the key light.
  vec2 kl = normalize(uKeyDir.xz + 1e-4);
  float tanK = uKeyDir.y / max(length(uKeyDir.xz), 0.05);
  float shade = 0.0;
  if (dist < 900.0) {
    for (int i = 1; i <= 3; i++) {
      float k = float(i * i) * 2.5;
      shade = max(shade, wave(vP + kl * k, far1, 0.0, dist).y - c.y - k * tanK);
    }
  }
  shade = smoothstep(0.0, 0.35 + 0.1 * uHs, shade) * smoothstep(900.0, 400.0, dist);
  body *= 1.0 - 0.45 * shade;`
    : '  body += vec3(0.012, 0.07, 0.056) * uKey * crest * toKey;'}
  // The flare shines through the wave faces between the eye and the flame.
  vec3 toF = uSFlamePos[0] - vW;
  float dF = length(toF);
  float thru = pow(max(dot(d, toF / dF), 0.0), 3.0);
  float face = clamp((1.0 - nB.y) * 5.0, 0.0, 1.0) * smoothstep(-0.2 * uHs, 0.6 * uHs, c.y);
  vec3 flameIn = uSFlameCol[0] * 4.0 * 90000.0 / (dF * dF + 90000.0);
  body += vec3(0.05, 0.22, 0.2) * flameIn * (0.3 + thru) * face;
  body = mix(body, uFoamCol * vec3(0.1, 0.24, 0.22), veil * 0.45);
  // The key light: a wide soft sheen, and a tight glint on the fine waves.
  vec3 rF = reflect(d, nF);
  rF.y = abs(rF.y);
  vec3 spec = uKey * F * (0.08 * pow(max(dot(r, uKeyDir), 0.0), 6.0) + 1.35 * wtGlint(rF, uKeyDir, sig2, 0.03));
  // Foam is matt: it hides the mirror and the glint.
${opts.fine
    // Foam is bubbles: lit by the key on its slope, dimmer in shade, blue-white where thin, never a solid sheet.
    ? `  vec3 col = mix(body, sk, F * (1.0 - 0.5 * veil)) + spec * (1.0 - foam) * (1.0 - 0.7 * shade);
  // Bubbles, as Storm Passage lights them: blue-white, brighter on top and toward the light, aerated by the detail.
  float shd = clamp(0.32 + 0.68 * hk - dot(n.xz, uKeyDir.xz) * 0.49, 0.0, 1.0) * (1.0 - 0.4 * shade);
  float diffuse = clamp(dot(n, uKeyDir) * 0.58 + 0.5, 0.0, 1.0);
  float aeration = 0.55 + 0.47 * detail + 0.31 * laceV + 0.15 * cap;
  vec3 bubbles = uFoamCol * vec3(0.56, 0.755, 1.0) * (0.2 + 0.62 * shd + 0.57 * diffuse) * aeration;
  col = mix(col, bubbles, foam * 0.93);`
    : `  vec3 col = mix(body, sk, F * (1.0 - 0.5 * veil)) + spec * (1.0 - foam);
  col = mix(col, uFoamCol * (0.55 + 0.2 * hk + 0.25 * bub), foam);`}
  // From below, the surface is a dim green ceiling that the flare and the key shine through.
  if (!gl_FrontFacing) col = uDeep * 2.5 + vec3(0.05, 0.22, 0.2) * (flameIn * (0.5 + thru) + uKey * 0.04) + uFoamCol * foam * 0.12;
  // Code red: spray torn off the crests hangs low over the water and races down the wind.
  if (uRed > 0.0) {
    float y0 = max(cameraPosition.y, 0.5);
    // The spray thins over 5 m of height; this is its sum along the eye ray.
    float sum = dist * 5.0 / y0 * (1.0 - exp(-y0 / 5.0));
    float bank = 0.35 + 1.3 * smoothstep(0.35, 0.75, fbm(wq * vec2(1.0 / 160.0, 1.0 / 45.0) - vec2(uTime * 0.3, 0.0)));
    col = mix(col, mix(uBand, uFoamCol * 0.8, 0.45), (1.0 - exp(-sum * bank / 350.0)) * uRed * 0.9);
  }
${host?.fog ? '  col = seaFog(col, dist, d);\n' : `  // Haze: light dies out along the eye ray, so the far sea melts into the horizon.
  float haze = 1.0 - exp(-dist / (0.62 * uFogFar));
  // Grazing rays blur the line where the sea meets the sky.
  haze = max(haze, exp(-abs(d.y) * 120.0) * smoothstep(1500.0, 6000.0, dist) * 0.9);
  // The haze takes the glow of the flames and the blast, as the sky above it does.
  // Fog: the weather's fog layer between the eye and the sea.
  haze = max(haze, skHaze(cameraPosition, vW, uSFogD, uSFogH));
  col = mix(col, uBand + skyAir(normalize(vec3(d.x, 0.0, d.z))), haze);
`}  gl_FragColor = vec4(col, 1.0);
${host?.raw ? '' : '  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n'}}`;
}

const v3 = () => ({ value: new Vector3() });
const tex = () => ({ value: null as Texture | null });

export function makeSeaUniforms(skyU: Record<string, unknown>, sizes: [number, number, number]) {
  return {
    uTime: { value: 0 }, uFocal: { value: 1000 }, uHero: { value: 0 }, uLean: { value: 0 }, uFft: { value: 1 }, uBreak: { value: 0 },
    uC0: tex(), uC1: tex(), uC2: tex(), uD0: tex(), uD1: tex(), uD2: tex(), uMaps: { value: 0 }, uFoamMap: tex(), uFluid: tex(),
    uSizes: { value: new Vector3(sizes[0], sizes[1], sizes[2]) },
    uChopK: { value: 1 }, uSpline: { value: 0 }, uLayer: { value: 0 }, uChop: { value: 0 }, uHs: { value: 1 }, uFoam: { value: 1.3 }, uFoamCrest: { value: 1 }, uFoamLull: { value: 1 }, uFoamLod: { value: 1 }, uCurve: { value: 0 }, uFoamOnA: { value: new Vector4(1, 1, 1, 1) }, uFoamOnB: { value: new Vector4(1, 1, 1, 1) }, uFoamOnC: { value: new Vector2(1, 1) },
    uFogFar: { value: 15000 }, uRed: { value: 0 }, uRogue: { value: new Vector4() },
    ...skyU,
    uZen: v3(), uMid: v3(), uBand: v3(), uDeep: v3(), uKey: v3(), uKeyDir: v3(), uFoamCol: v3(),
    uScatter: { value: new Vector3(0.001, 0.071, 0.068) },
  };
}

export function createSeaSurface(skyU: Record<string, unknown>, skyFn: string, sizes: [number, number, number], fluidL: number, field?: FoamFieldSizes, opts: SeaSurfaceOptions = {}) {
  const uniforms: Record<string, any> = makeSeaUniforms(skyU, sizes);
  if (field) field.sizes.forEach((_, i) => { uniforms[`uFoamF${i}`] = tex(); uniforms[`uFoamC${i}`] = { value: new Vector2() }; });
  if (opts.host?.uniforms) Object.assign(uniforms, opts.host.uniforms);
  const mesh = new Mesh(ringMesh(), new ShaderMaterial({
    vertexShader: seaVertexShader(opts.host),
    fragmentShader: seaFragmentShader(skyFn, fluidL, field, opts),
    uniforms,
    side: DoubleSide,
  }));
  if (opts.host?.raw) (mesh.material as ShaderMaterial).toneMapped = false;
  mesh.frustumCulled = false;
  return { mesh, uniforms, ringMesh };
}

export interface Vec4Like { x: number; y: number; z: number; w: number; set(x: number, y: number, z: number, w: number): unknown }
const SWAY: Vec4Like = { x: 0, y: 0, z: 0, w: 0, set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; } };
/**
 * Where the rollers carry the water that stands at a leg, and how fast; it matches roller() in the shader.
 * The foam lives where the water rests, so the leg sways in the foam's frame.
 * out takes x, z, and the speed in z, w. Returns the water's height at the leg.
 * rogue gives the rogue wave's height and fills its sideways shift and speed; the lab has none.
 * lean is the crest lean, as uLean in the shader.
 */
export function legSway(
  x: number, z: number, t: number, hero: number, red: number,
  out: { set(x: number, y: number, z: number, w: number): unknown },
  rogue?: (x: number, z: number, sv: Vec4Like) => number,
  lean = 0,
): number {
  let sx = 0, sz = 0, vx = 0, vz = 0, h = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z, ph = k * run - om * t;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * t + len);
    const along = rollerAlong(k, dx * z - dz * x, len, red, run, t);
    const a = hero * rel * grp * along;
    const side = -1.6 * a * Math.sin(ph) + lean * a * Math.cos(ph), sv = 1.6 * a * om * Math.cos(ph) + lean * a * om * Math.sin(ph);
    sx += dx * side; sz += dz * side; vx += dx * sv; vz += dz * sv; h += a * Math.cos(ph);
  }
  SWAY.set(0, 0, 0, 0);
  if (rogue) h += rogue(x, z, SWAY);
  out.set(x - sx - SWAY.x, z - sz - SWAY.y, -vx - SWAY.z, -vz - SWAY.w);
  return h;
}

// The sea state the host's roller maths read: sea time, code red, the rollers' size and how hard they break.
export interface SeaField { t: number; red: number; hero: number; brk: number }
const fr = (v: number) => v - Math.floor(v);
function hash(x: number, y: number) {
  let qx = fr(x * 0.1031), qy = fr(y * 0.1031), qz = fr(x * 0.1031);
  const d = qx * (qy + 33.33) + qy * (qz + 33.33) + qz * (qx + 33.33);
  qx += d; qy += d; qz += d;
  return fr((qx + qy) * qz);
}
function valueNoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
const ss = (e0: number, e1: number, x: number) => { const k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
// How tall a roller stands along its crest; it matches rollerAlong() in the shader. red is code red, 0 to 1.
// run is the distance down the roller's direction; t is sea time.
export function rollerAlong(k: number, across: number, len: number, red: number, run = 0, t = 0): number {
  const s = k * across / (2 * Math.PI) * (0.33 + 0.47 * red);
  const q = (k * run - Math.sqrt(9.81 * k) * 0.5 * t) / (2 * Math.PI) * 0.25;
  return mix(0.12 - 0.04 * red, 1, ss(0.25, 0.7, valueNoise(s + len, q + len)));
}
/** How white the breaking crests stand at a point; r is its distance from the camera. It matches spill() in the shader. */
export function crestCap(x: number, z: number, r: number, f: SeaField): number {
  let c = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z, ph = k * run - om * f.t;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * f.t + len);
    const along = rollerAlong(k, dx * z - dz * x, len, f.red, run, f.t), m = mix(0.015, 0.035, f.red);
    let big = ss(mix(0.45, 0.3, f.red), mix(0.85, 0.7, f.red), grp * along) * ss(14 * len, 7 * len, r) * Math.sqrt(rel);
    big *= ss(mix(0.3, 0.25, f.red), mix(0.6, 0.5, f.red), valueNoise(x * m + len, z * m + len));
    c += big * ss(mix(0.93, 0.6, f.red), 1, Math.cos(ph + 0.2 - 0.55 * f.red));
  }
  return c * f.brk;
}
/** The rollers' height at a point; the rogue adds its own. It matches roller() in the shader. */
export function rollerHeightAt(x: number, z: number, f: SeaField): number {
  let h = 0;
  for (const [dx, dz, len, rel] of ROLLERS) {
    const k = 2 * Math.PI / len, om = Math.sqrt(9.81 * k), run = dx * x + dz * z;
    const grp = 0.6 + 0.4 * Math.sin(k * 0.125 * run - om * 0.0625 * f.t + len);
    h += f.hero * rel * grp * rollerAlong(k, dx * z - dz * x, len, f.red, run, f.t) * Math.cos(k * run - om * f.t);
  }
  return h;
}
