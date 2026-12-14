// Load order: world/bake runs first.
import '../world/bake.ts';
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { NG, NOISE, TILE, f8, out } from '../world/base.ts';
import { LAND, OUTU, ROAD, UGX, UGZ } from '../world/land.ts';
import { BRL, HAZE, PBRL } from '../sky/haze.ts';

/* Props: trees, Swiss houses, fences, bales, poles and a country road. */
// A placement pass per kind decides on the GPU where each one stands.
// Each texel holds one instance: its base point and size, or zero for none.
const PROPG = /* glsl */`
uniform float uCamX;
uniform vec2 uStn;
${ROAD}
${BRL}
// Wraps a patch x round the camera; y counts the wraps, so each pass differs.
vec2 wrapP(float x, float P) { float wx = uCamX + mod(x - uCamX + P * 0.5, P) - P * 0.5; return vec2(wx, floor((wx - x) / P + 0.5)); }
float slopeAt(vec2 xz, float e) { float h = land(xz); return 1.0 - normalize(vec3(h - land(xz + vec2(e, 0.0)), e, h - land(xz + vec2(0.0, e)))).y; }
bool atStation(vec2 xz, float m) { return uStn.y > 0.0 && abs(xz.x - uStn.x) < uStn.y + m && xz.y > -45.0; }
// True within m metres of a mapped road's middle line.
bool onRoad(vec2 xz, float m) { return roadD(xz) < m - 2.6; }
// Zurich HB's track field, from 260 m behind the hall to the throat 2.1 km out.
// Every prop also keeps off the ground dug out under a rail bridge.
bool inYard(vec2 xz, float m) {
  if (brIn(xz.x) > -3.0 && xz.y > -44.0) return true;
  float d = mod(xz.x + ${f8(TILE / 2)}, ${f8(TILE)}) - ${f8(TILE / 2)};
  return d > -280.0 - m && d < 2100.0 + m && xz.y > -76.0 + 66.0 * smoothstep(1400.0, 2050.0, d) - 9.0 - m;
}
// The same woods the land paints: fbm on the slopes, none on flat floors.
float forestAt(vec2 xz, float slope) {
  vec3 wm = woodsAt(xz);
  if (wm.x >= 0.0) return smoothstep(0.3, 0.7, wm.x);
  float fm = fbm(xz * 0.0035 + 4.0) + slope * 0.9 + (vnoise(xz * 0.04) - 0.5) * 0.1;
  fm -= 0.3 * smoothstep(0.08, 0.02, slope);
  return smoothstep(0.5, 0.7, fm);
}`;
// Lit like the land: wrapped sun, sky fill, moon by night, town glow, haze.
export const PROPL = /* glsl */`
vec3 propLit(vec3 P, vec3 N, vec3 alb, float ao, float trans) {
  vec3 V = normalize(cameraPosition - P);
  float w = clamp((dot(N, uSun) + 0.3) / 1.3, 0.0, 1.0);
  vec3 day = sunC() * vec3(1.0, 0.95, 0.85) * w * w + skyA(N.y) * 1.25 * ao + sunC() * vec3(0.07, 0.07, 0.05) * (1.0 - w) * (0.6 + 0.4 * (1.0 - N.y));
  // Leaves glow when the sun stands behind them.
  day += sunC() * trans * pow(max(dot(-V, uSun), 0.0), 4.0) * 0.3 * vec3(0.9, 1.0, 0.6) * (1.0 - uRain);
  vec3 night = vec3(0.3, 0.34, 0.42) * 0.5 * clamp((dot(N, uMoon) + 0.25) / 1.25, 0.0, 1.0) + vec3(0.012, 0.016, 0.026);
  vec3 c = alb * mix(night, day, uDay) * mix(0.7, 1.0, ao);
  if (uDay < 0.99) {
    vec3 pool = vec3(0.0);
    for (int i = 0; i < ${NG}; i++) { float d = length(uGP[i].xyz - P); pool += uGC[i].rgb * uGP[i].w * 500.0 / (d * d + 2500.0); }
    c += alb * pool * (1.0 - uDay);
  }
  return c;
}`;
// A pass that runs once a frame, before the draw.
export interface Pass {
  run(r: THREE.WebGLRenderer): void;
}
// One mesh that a placer feeds.
export interface PropDraw {
  geo: THREE.InstancedBufferGeometry;
  // The ids of the instances that the mesh draws.
  ids: Float32Array;
  attr: THREE.InstancedBufferAttribute;
  // True for an instance that this mesh draws; w is its packed size.
  keep: (w: number) => boolean;
}
// A placement pass: its instance count, its output texture, its meshes.
export interface Placer extends Pass {
  n: number;
  tex: THREE.Texture;
  // The pass target; the sheet reads it back.
  rt: THREE.WebGLRenderTarget;
  meshes: PropDraw[];
}
// One part for joinParts: geometry, part number, crown centre.
// The crown centre is optional; with it, the normals turn soft.
export type Part = [THREE.BufferGeometry, number, number[]?];
// Options for propMesh.
export interface PropOpts {
  keep?: (w: number) => boolean;
  uniforms?: Record<string, THREE.IUniform>;
  side?: THREE.Side;
  transparent?: boolean;
  // The render order.
  order?: number;
}
export const placers: Pass[] = [];
// The name the next prop meshes take; the sheet finds them by it.
let tag = '';
export const kind = (k: string) => { tag = k; };
export const PW = 128;
// Culling: each placement pass drops instances outside the view frustum, with a margin.
// The pass is read back without a stall; each mesh then draws only the instances kept.
export function placer(data: ArrayLike<number>, body: string, R = 30): Placer {
  const n = data.length / 4, h = Math.ceil(n / PW), buf = new Float32Array(PW * h * 4);
  buf.set(data);
  const tIn = new THREE.DataTexture(buf, PW, h, THREE.RGBAFormat, THREE.FloatType);
  tIn.needsUpdate = true;
  const rt = new THREE.WebGLRenderTarget(PW, h, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const q = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: Object.assign({}, OUTU, { tIn: { value: tIn } }),
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`
    uniform sampler2D tIn;
    ${NOISE}
    ${LAND}
    ${PROPG}
    ${body}
    uniform mat4 uCullVP;
    uniform vec2 uTun;
    uniform float uUnder;
    void main() {
      vec4 r = place(texelFetch(tIn, ivec2(gl_FragCoord.xy), 0));
      if (r.w > 0.0) {
        float y0 = r.y == 0.0 ? land(r.xz) : r.y;
        // Nothing stands inside the near tunnel's tube.
        if (r.x > uTun.x - 2.0 && r.x < uTun.y + 2.0 && r.z > -12.0 && y0 < 6.5) r = vec4(0.0);
        // Nor inside an underground station's hall.
        if (uUnder > 0.5 && abs(r.x - uStn.x) < ${UGX + 2}.0 && r.z > ${UGZ}.0 && y0 < 6.5) r = vec4(0.0);
        vec4 k = uCullVP * vec4(r.x, y0 + 6.0, r.z, 1.0);
        if (k.w < -${R}.0 || abs(k.x) > k.w + ${(1.6 * R).toFixed(1)} || abs(k.y) > k.w + ${(1.6 * R).toFixed(1)}) r = vec4(0.0);
      }
      gl_FragColor = r;
    }`,
  }));
  const back = new Float32Array(PW * h * 4);
  let busy = false;
  const p: Placer = {
    n, tex: rt.texture, rt, meshes: [],
    run(r) {
      r.setRenderTarget(rt);
      q.render(r);
      if (busy || !p.meshes.length) return;
      if (!r.readRenderTargetPixelsAsync) { for (const m of p.meshes) m.geo.instanceCount = n; return; }
      busy = true;
      r.readRenderTargetPixelsAsync(rt, 0, 0, PW, h, back).then(() => {
        // Compact: each mesh gets the ids of the instances it draws.
        for (const m of p.meshes) {
          let c = 0;
          for (let i = 0; i < n; i++) { const w = back[i * 4 + 3]; if (w > 0 && m.keep(w)) m.ids[c++] = i; }
          m.attr.needsUpdate = true;
          m.geo.instanceCount = c;
        }
        busy = false;
      }).catch(() => { busy = false; });
    },
  };
  placers.push(p);
  return p;
}
// Joins parts into one flat geometry; each vertex keeps its part number.
export function joinParts(list: Part[], soft?: number) {
  const P = [], N = [], T = [];
  for (const [g0, part, c] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const p = g.attributes.position.array, nn = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) {
      P.push(p[i], p[i + 1], p[i + 2]);
      let n = [nn[i], nn[i + 1], nn[i + 2]];
      // A soft crown: leaf clumps share one rounded normal, as in a clay model.
      if (c) {
        const d = [p[i] - c[0], p[i + 1] - c[1], p[i + 2] - c[2]], l = Math.hypot(...d) || 1;
        n = n.map((v, k) => v * (1 - soft!) + d[k] / l * soft!);
      }
      N.push(...n);
      T.push(part);
    }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('part', new THREE.Float32BufferAttribute(T, 1));
  return g;
}
export function propMesh(geo: THREE.InstancedBufferGeometry, pl: Placer, vs: string, fs: string, opts: PropOpts = {}) {
  const ids = new Float32Array(pl.n), attr = new THREE.InstancedBufferAttribute(ids, 1);
  attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aId', attr);
  geo.instanceCount = 0;
  pl.meshes.push({ geo, ids, attr, keep: opts.keep || (() => true) });
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: Object.assign({}, OUTU, { tPl: { value: pl.tex } }, opts.uniforms),
    side: opts.side ?? THREE.FrontSide,
    transparent: !!opts.transparent, depthWrite: !opts.transparent,
    vertexShader: /* glsl */`
    uniform sampler2D tPl;
    attribute float part, aId;
    varying vec3 vP, vN;
    varying float vPart;
    ${NOISE}
    ${LAND}
    #define GID int(aId + 0.5)
    vec4 inst() { return texelFetch(tPl, ivec2(GID % ${PW}, GID / ${PW}), 0); }
    ${vs}`,
    fragmentShader: /* glsl */`
    varying vec3 vP, vN;
    varying float vPart;
    uniform float uTime;
    ${NOISE}
    ${HAZE}
    ${PBRL}
    ${PROPL}
    ${fs}`,
  }));
  m.frustumCulled = false;
  m.name = tag;
  if (opts.order) m.renderOrder = opts.order;
  out.add(m);
  return m;
}
export const HIDE = 'gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return;';
