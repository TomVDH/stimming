// Volcano scene: sky, range, vent halo, ash puffs and glowing streaks.
// Each object has its own small ShaderMaterial, so each program links fast.
import * as THREE from 'three';
import { CONE, height, noise3, EYE } from './terrain.js';
import { GRID, SCAR } from './land.js';
import { SLIDE_GLSL, SLIDE_GRID } from './slide.js';
import { BOX, CELL, CELLS, lavaMap, REACH } from './lava.js';
import { OVER_GLSL } from '../shared/clouddeck.js';

export const MAX_BOMB_LIGHTS = 12;

// Shared uniforms: the camera, the vent light, the flash and the bolts.
export function makeUniforms() {
  return {
    uCam: { value: new THREE.Vector3() },
    uLight: { value: new THREE.Vector3() },
    uHeat: { value: 0.2 },
    // How much ash stands before the vent's halo, 0 to 1.
    uVeil: { value: 0 },
    uFlash: { value: 0 },
    uBolt: { value: 0 },
    uBoltPos: { value: new THREE.Vector3() },
    uHorizon: { value: new THREE.Color(0.16, 0.12, 0.13) },
    uDim: { value: 1 },
    // The hour's light; day.js sets it. Top to pale are the sky, land and west fall on the ground, cSky and cGlow on the clouds.
    ...Object.fromEntries(['uTop', 'uLow', 'uWarm', 'uPale', 'uLand', 'uWest', 'uCSky', 'uCGlow', 'uRainSky', 'uKeyC', 'uDisc'].map(k => [k, { value: new THREE.Vector3() }])),
    uKeyD: { value: new THREE.Vector3(0, 1, 0) }, uSunD: { value: new THREE.Vector3(0, -1, 0) }, uGlowD: { value: new THREE.Vector3(0, 0.06, -1) },
    uDay: { value: 0 }, uLampK: { value: 1 }, uPower: { value: 1 }, uWound: { value: 0 }, uDread: { value: 0 }, uLine: { value: 0 }, uBroken: { value: 0 }, uEmber: { value: 0 }, uWay: { value: new THREE.Vector4() }, uSlide: { value: new THREE.Vector2() }, uEven: { value: 0 },
    // How hard it rains, 0 to 1: wet air hides the range.
    uWet: { value: 0 },
    // The shared cloud deck: off at 0, its two maps, its base in metres, and the frame in pixels.
    uShared: { value: 0 }, uCdNow: { value: null }, uCdDome: { value: null }, uDeckB: { value: 3900 }, uFrame: { value: new THREE.Vector2(1, 1) },
  };
}

// Haze: fog toward the horizon colour, warm in-scatter round the vent, cold round a bolt.
export const HAZE = /* glsl */`
uniform vec3 uCam, uLight, uHorizon, uBoltPos;
uniform float uHeat, uFlash, uBolt, uWet, uEven, uDread;
const vec3 FIRE = vec3(1.0, 0.33, 0.07);
const vec3 BOLT = vec3(0.62, 0.68, 1.0);
// The glow along a view ray that passes a point light at distance b.
float pass(vec3 dir, float dist, vec3 at, float r1, float r2) {
  vec3 tv = at - uCam;
  float tc = clamp(dot(tv, dir), 0.0, dist);
  float b = length(tv - dir * tc);
  float near = smoothstep(0.0, 1500.0, tc);
  return near * (exp(-b / r1) * 0.55 + exp(-b / r2) * 0.45);
}
vec3 fogColour(vec3 dir) {
  float up = max(dir.y, 0.0);
  float west = smoothstep(0.2, -0.95, dir.z);
  return uHorizon * mix(0.35 + 0.65 * west, 1.0, uEven) * exp(-up * 7.0);
}
// The air's haze per metre. Rain and dread thicken it.
float hazeK() { return 0.000042 * (1.0 + 2.2 * uWet + 1.2 * uDread); }
vec3 haze(vec3 col, vec3 wp) {
  vec3 d = wp - uCam;
  float dist = length(d);
  vec3 dir = d / dist;
  float f = 1.0 - exp(-dist * hazeK());
  // A low haze layer lies on the plain; it thins with height.
  float low = exp(-max(wp.y - 200.0, 0.0) / 500.0) * (1.0 - exp(-dist * 0.0002));
  col = mix(col, fogColour(dir), clamp(f + low * (0.3 + 0.35 * uWet * (1.0 - f)), 0.0, 1.0));
  float g = pass(dir, dist, uLight, 300.0, 2000.0);
  col += FIRE * g * (uHeat * 0.16 + uFlash * 0.9);
  col += BOLT * pass(dir, dist, uBoltPos, 600.0, 3000.0) * uBolt * 0.2;
  return col;
}
`;

/* ---------- sky ---------- */
// Dark overhead, a paler band low, and the glow in the west. day.js gives the colours by the hour.
export const SKY_BASE = /* glsl */`
uniform vec3 uTop, uLow, uWarm, uPale;
vec3 skyBase(vec3 dir) {
  float e = dir.y, west = smoothstep(0.3, -1.0, dir.z);
  vec3 c = mix(uLow, uTop, smoothstep(0.0, 0.55, e));
  c += uWarm * west * west * exp(-max(e, 0.0) * 14.0);
  return c + uPale * west * exp(-max(e, 0.0) * 4.0);
}`;
function sky(U) {
  const mat = new THREE.ShaderMaterial({
    uniforms: U, depthWrite: false, side: THREE.BackSide,
    vertexShader: /* glsl */`
      varying vec3 vW;
      void main() { vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: /* glsl */`
      ${HAZE}
      ${SKY_BASE}
      ${OVER_GLSL}
      uniform float uDim, uShared;
      uniform vec2 uFrame;
      uniform vec3 uSunD, uDisc;
      varying vec3 vW;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 dir = normalize(vW - uCam);
        float e = dir.y;
        vec3 c = skyBase(dir);
        // Stars: a sparse grid on the sphere, gone near the horizon.
        vec2 g = vec2(atan(dir.x, dir.z), asin(clamp(e, -1.0, 1.0))) * 260.0;
        vec2 cell = floor(g);
        float s = h2(cell);
        vec2 off = vec2(h2(cell + 3.1), h2(cell + 7.7)) * 0.7 + 0.15;
        float star = step(0.993, s) * exp(-dot(g - cell - off, g - cell - off) * 26.0);
        c += vec3(0.85, 0.9, 1.0) * star * pow(h2(cell + 1.3), 3.0) * 0.9 * smoothstep(0.08, 0.4, e) * uDim;
        // The sun: a small disc, and the bright air round it.
        float toSun = dot(dir, uSunD);
        c += uDisc * (smoothstep(0.99996, 0.99998, toSun) * 9.0 + 0.16 * pow(max(toSun, 0.0), 220.0) + 0.05 * pow(max(toSun, 0.0), 14.0));
        // In rain the closed deck runs down into the haze; no bright gap stays under its far edge.
        c = mix(c, fogColour(dir), smoothstep(0.0, 0.35, uWet) * (1.0 - smoothstep(0.07, 0.16, e)));
        if (uShared > 0.5) c = cdOver(c, gl_FragCoord.xy / uFrame);
        // The vent glow and the bolt light the air.
        c += FIRE * pass(dir, 1e5, uLight, 400.0, 2400.0) * (uHeat * 0.16 + uFlash * 0.9);
        c += BOLT * pass(dir, 1e5, uBoltPos, 600.0, 3000.0) * uBolt * 0.25;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(9000, 48, 24), mat);
  m.renderOrder = 0;
  m.frustumCulled = false;
  return m;
}

// A hot body's colour and brightness: 0 is cold, 1 is fresh from the vent.
const BLACKBODY = /* glsl */`
vec3 blackbody(float t) {
  vec3 c = vec3(0.9, 0.08, 0.01) * smoothstep(0.0, 0.3, t);
  c = mix(c, vec3(1.0, 0.36, 0.05), smoothstep(0.25, 0.6, t));
  c = mix(c, vec3(1.0, 0.72, 0.36), smoothstep(0.6, 0.95, t));
  // Some GPUs give no number for pow(0).
  return c * (0.05 + 7.0 * pow(max(t, 1e-3), 2.4));
}`;

/* ---------- lava ---------- */
// The streams lie in the ground's own shader, so they follow every fold that is drawn.
const LAVA = /* glsl */`
uniform sampler2D uLavaMap, uLavaNow;
uniform vec4 uLavaBox;
uniform vec2 uLavaT;
// Width, brightness, crust, light on the ground.
uniform vec4 uLavaK;
// rock: how much new rock covers the ground. hot: the light of the lava. near: its light on the ground beside it.
void lava(vec2 at, out float rock, out vec3 hot, out vec3 near) {
  rock = 0.0; hot = near = vec3(0.0);
  vec2 q = (at - uLavaBox.xy) / uLavaBox.zw, w = fwidth(at);
  float px = clamp(0.5 * min(w.x, w.y) + 0.15 * max(w.x, w.y), 1.0, 25.0);
  if (uLavaT.x < 0.5 || min(q.x, q.y) < 0.0 || max(q.x, q.y) > 1.0) return;
  ivec2 size = textureSize(uLavaMap, 0), top = size - 1;
  float id = texelFetch(uLavaMap, clamp(ivec2(q * vec2(size)), ivec2(0), top), 0).z;
  // Blend only texels of one stream: a blend of two gives a false place on the way down.
  vec2 g = q * vec2(size) - 0.5, f = fract(g);
  ivec2 c0 = ivec2(floor(g));
  vec4 m = vec4(0.0);
  float sum = 0.0;
  for (int i = 0; i < 4; i++) {
    ivec2 o = ivec2(i & 1, i >> 1);
    vec4 c = texelFetch(uLavaMap, clamp(c0 + o, ivec2(0), top), 0);
    float k = (o.x == 1 ? f.x : 1.0 - f.x) * (o.y == 1 ? f.y : 1.0 - f.y) * step(abs(c.z - id), 0.5);
    m += c * k; sum += k;
  }
  m /= max(sum, 1e-4);
  if (m.y > ${REACH}.0) return;
  float s = m.x, d = m.y, side = d * m.w;
  // The front runs out in lobes.
  float lobe = 0.65 * gn(at / 74.0) + 0.35 * gn(at / 31.0 + 9.0);
  vec4 st = texture2D(uLavaNow, vec2(((s + (lobe - 0.5) * 170.0 + d * d * 0.007) / ${CELL}.0 + 0.5) / ${CELLS}.0, (id + 0.5) / float(textureSize(uLavaNow, 0).y)));
  float wide = uLavaK.x * mix(20.0, 44.0, smoothstep(500.0, 4400.0, s)) * (0.7 + 0.6 * gn(vec2(s / 210.0, id * 7.0)));
  float run = wide * (0.3 + 0.7 * sqrt(min(st.x, 2.6))), bed = wide * (0.4 + 0.8 * st.z);
  float e = d + (lobe - 0.5) * wide * 0.7;
  rock = smoothstep(px, -px, e - bed) * smoothstep(0.03, 0.2, st.z);
  float in1 = smoothstep(px, -px, e - run) * smoothstep(0.03, 0.12, st.x);
  // Plates of crust ride down with the lava; two sets take turns.
  float v = st.w * 17.0, f1 = fract(uLavaT.y / 14.0), f2 = fract(uLavaT.y / 14.0 + 0.5);
  float n1 = gn(vec2((s - v * f1 * 14.0) / 58.0 + floor(uLavaT.y / 14.0) * 3.7, side / 17.0 + id * 9.0)), n2 = gn(vec2((s - v * f2 * 14.0) / 58.0 + floor(uLavaT.y / 14.0 + 0.5) * 5.3 + 40.0, side / 17.0 + id * 9.0));
  float plate = mix(n1, n2, abs(2.0 * f1 - 1.0)), edge = clamp(e / max(run, 1.0), 0.0, 1.0);
  // Bright seams part the plates; the skin closes on the way down, and first at the edges.
  float skin = plate + 0.45 * edge * edge + 0.8 * (1.0 - st.y) + 0.3 * smoothstep(200.0, 4200.0, s) - 0.25 * st.w + 0.9 * (uLavaK.z - 0.5);
  float crust = smoothstep(0.35, 0.85, skin);
  hot = blackbody(st.y * mix(0.66, 0.27, crust)) * 0.85 * in1;
  // An emptied channel glows dull red through its cracks.
  float crack = smoothstep(0.75, 0.3, gn(vec2(s / 47.0, side / 15.0 + id * 9.0)));
  hot = max(hot, blackbody(st.y * mix(0.12, 0.36, crack)) * 0.8 * rock * smoothstep(1.0, 0.35, d / max(bed, 1.0)));
  hot *= uLavaK.y;
  near = FIRE * uLavaK.w * st.y * st.y * min(st.x * 2.0 + 0.06 * st.z, 1.0) * (0.9 * exp(-d / 38.0) + 0.16 * exp(-d / 95.0)) * smoothstep(${REACH}.0, 150.0, d);
}`;

/* ---------- terrain ---------- */
// A polar grid about the eye: rings close near it, wide toward the horizon.
// It covers only the view wedge, so the far range keeps its detail.
function terrainGeometry(rings = 440, segs = 760, R = 48000, span = 2.4) {
  const [ex, , ez] = EYE;
  const n = (rings + 1) * (segs + 1), pos = new Float32Array(n * 3);
  let k = 0;
  for (let i = 0; i <= rings; i++) {
    // Most rings lie on the active cone, 29 m apart.
    const f = i / rings, r = f < 0.16 ? 40 + 2160 * (f / 0.16) ** 1.7 : f < 0.86 ? 2200 + (f - 0.16) / 0.7 * 9000 : 11200 + (R - 11200) * ((f - 0.86) / 0.14) ** 1.6;
    for (let j = 0; j <= segs; j++) {
      // Azimuth from the eye's line to the vent, which runs along -z.
      const a = (j / segs - 0.5) * span;
      const x = ex + Math.sin(a) * r, z = ez - Math.cos(a) * r;
      pos[k++] = x; pos[k++] = height(x, z); pos[k++] = z;
    }
  }
  const idx = new Uint32Array(rings * segs * 6);
  k = 0;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * (segs + 1) + j, b = a + segs + 1;
      idx[k++] = a; idx[k++] = a + 1; idx[k++] = b; idx[k++] = a + 1; idx[k++] = b + 1; idx[k++] = b;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  return g;
}
/** The cone's folds, finer than the mesh: the normal's x and z, and how open the sky is, for each cell of cone.bin. */
export function relief(G = CONE) {
  const { w, h, dx } = GRID, n = w * h, out = new Uint8Array(n * 4);
  // A box blur each way: the ground under its neighbours' mean lies in a gully.
  const blur = r => {
    const a = new Float32Array(n), b = new Float32Array(n);
    for (let z = 0; z < h; z++) { let s = 0; for (let x = -r; x < w; x++) { s += G[z * w + Math.min(w - 1, x + r)] - (x - r - 1 >= -r ? G[z * w + Math.max(0, x - r - 1)] : 0); if (x >= 0) a[z * w + x] = s / (2 * r + 1); } }
    for (let x = 0; x < w; x++) { let s = 0; for (let z = -r; z < h; z++) { s += a[Math.min(h - 1, z + r) * w + x] - (z - r - 1 >= -r ? a[Math.max(0, z - r - 1) * w + x] : 0); if (z >= 0) b[z * w + x] = s / (2 * r + 1); } }
    return b;
  };
  const near = blur(4), far = blur(14);
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const i = z * w + x, gx = G[z * w + Math.max(0, x - 1)] - G[z * w + Math.min(w - 1, x + 1)], gz = G[Math.max(0, z - 1) * w + x] - G[Math.min(h - 1, z + 1) * w + x], l = Math.hypot(gx, 8 * dx, gz);
    const deep = (near[i] - G[i]) / 4 / 22 + (far[i] - G[i]) / 4 / 70;
    out[i * 4] = 127.5 + 127.5 * gx / l; out[i * 4 + 1] = 127.5 + 127.5 * gz / l; out[i * 4 + 2] = 255 * Math.min(1, Math.max(0, 0.72 - 0.42 * deep)); out[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(out, w, h);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
/** What the break changed: metres up or down, and how hot the ground is, 0 to 1. With no argument it changes nothing. */
export function cutTexture(heights, hot) {
  const { w, h } = GRID, W2 = heights ? w : 1, H2 = heights ? h : 1, out = new Uint16Array(W2 * H2 * 2);
  if (heights) for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const i = z * w + x;
    out[i * 2] = THREE.DataUtils.toHalfFloat((heights[i] - CONE[i]) / 4); out[i * 2 + 1] = THREE.DataUtils.toHalfFloat(hot[Math.min((h >> 1) - 1, z >> 1) * (w >> 1) + Math.min((w >> 1) - 1, x >> 1)] / 255);
  }
  const t = new THREE.DataTexture(out, W2, H2, THREE.RGFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}
function terrain(U, L) {
  const bombs = Array.from({ length: MAX_BOMB_LIGHTS }, () => new THREE.Vector4(0, -1e4, 0, 0));
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, ...L.u, uBombs: { value: bombs }, uRelief: { value: relief() }, uCut: { value: cutTexture() }, uGrid: { value: new THREE.Vector4(...SLIDE_GRID) } },
    vertexShader: /* glsl */`
      attribute float aFall;
      uniform float uBroken;
      uniform sampler2D uCut;
      uniform vec4 uGrid;
      ${SLIDE_GLSL}
      varying float vRest;
      varying vec3 vW; varying vec3 vN;
      void main() { vW = position; vW.y += slideBy(position, aFall, vRest); vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: /* glsl */`
      ${HAZE}
      uniform vec4 uBombs[${MAX_BOMB_LIGHTS}];
      uniform vec3 uLand, uWest, uKeyC, uKeyD;
      uniform float uDay;
      uniform float uWound, uLine, uBroken, uEmber;
      uniform sampler2D uRelief, uCut;
      uniform vec2 uSlide;
      varying float vRest;
      uniform vec4 uGrid;
      varying vec3 vW; varying vec3 vN;
      float g2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(g2(i), g2(i + vec2(1, 0)), f.x), mix(g2(i + vec2(0, 1)), g2(i + vec2(1, 1)), f.x), f.y); }
      ${BLACKBODY}
      ${LAVA}
      const vec2 SCAR = vec2(${Math.cos(SCAR).toFixed(5)}, ${Math.sin(SCAR).toFixed(5)});
      // Red cracks that open outward from the rim. Lines of even noise on the compass run down the slope.
      vec3 cracks(vec2 p, float r) {
        vec2 d = p / r;
        float wob = (gn(p / 130.0) - 0.5) * 0.9 + (gn(p / 46.0) - 0.5) * 0.4, rag = gn(p / 95.0 + 5.0) - 0.5;
        float a = abs(gn(d * 5.0 + wob * 0.45 + 3.0) * 2.0 - 1.0) * r / 9.0, b = abs(gn(d * 13.0 + wob * 0.9 + 9.0) * 2.0 - 1.0) * r / 24.0;
        float out1 = (r - 150.0) / (80.0 + 1150.0 * uWound) + rag * 0.5, out2 = (r - 150.0) / (50.0 + 620.0 * uWound) + rag * 0.5;
        float big = smoothstep(1.0, 0.5, out1), fine = smoothstep(1.0, 0.4, out2) * 0.7;
        // In metres from the line: a hot core, and its light on the rock beside it.
        float core = big * exp(-a * a / 70.0) + fine * exp(-b * b / 30.0), glow = big * exp(-a / 24.0) + fine * exp(-b / 14.0);
        float k = smoothstep(0.0, 0.25, uWound) * (0.35 + 0.65 * uWound) * step(150.0, r);
        return (vec3(1.0, 0.15, 0.022) * core * 1.9 + vec3(1.0, 0.06, 0.01) * glow * 0.09) * k;
      }
      // The last line: it runs down the old scar, and it breathes slowly.
      vec3 lastLine(vec2 p, float r) {
        float s = dot(p, SCAR), q = dot(p, vec2(-SCAR.y, SCAR.x)), far = smoothstep(0.0, 700.0, s);
        q += (gn(vec2(s / 420.0, 1.7)) - 0.5) * 420.0 * far + (gn(vec2(s / 120.0, 8.3)) - 0.5) * 130.0 * (0.3 + 0.7 * far) + (gn(vec2(s / 34.0, 4.1)) - 0.5) * 34.0;
        float run = 3500.0 * min(uLine, 1.0), on = smoothstep(100.0, 180.0, s) * smoothstep(run, run - 500.0, s), w = 9.0 * max(uLine, 1.0) * (0.6 + 0.8 * gn(vec2(s / 75.0, 6.0)));
        return (vec3(1.0, 0.2, 0.03) * exp(-q * q / (w * w)) * 2.6 + vec3(1.0, 0.07, 0.01) * exp(-abs(q) / 55.0) * 0.16) * on;
      }
      void main() {
        vec3 n = normalize(vN);
        float r = length(vW.xz), sky = 1.0;
        // The cone's own folds, finer than the mesh.
        float own = smoothstep(5650.0, 5300.0, r) * smoothstep(-2050.0, -1700.0, vW.z);
        if (own > 0.0) {
          vec3 f = texture2D(uRelief, (vW.xz - uGrid.xy) / uGrid.zw + 0.5 / vec2(textureSize(uRelief, 0))).xyz;
          vec2 s = f.xy * 2.0 - 1.0;
          n = normalize(mix(n, vec3(s.x, sqrt(max(1.0 - dot(s, s), 0.02)), s.y), own));
          sky = mix(1.0, f.z * 1.35, own);
        }
        // Near-black basalt; the upper cone is paler ash.
        vec3 alb = mix(vec3(0.05, 0.045, 0.043), vec3(0.085, 0.078, 0.074), smoothstep(3000.0, 600.0, r));
        if (uDay > 0.0) {
          // Daylight shows the forest and the fields; they stop under the bare cone.
          float wild = gn(vW.xz / 900.0) * 0.6 + gn(vW.xz / 210.0) * 0.4, field = gn(floor(vW.xz / 160.0) * 3.7);
          vec3 green = mix(vec3(0.030, 0.050, 0.018), vec3(0.075, 0.095, 0.032), wild);
          green = mix(mix(vec3(0.10, 0.11, 0.035), vec3(0.13, 0.105, 0.055), field), green, smoothstep(60.0, 420.0, vW.y + 160.0 * wild));
          float bare = smoothstep(900.0, 1350.0, vW.y + 500.0 * (wild - 0.5)) + smoothstep(0.80, 0.62, n.y);
          alb = mix(alb, mix(green, alb * 1.5, clamp(bare, 0.0, 1.0)), uDay);
        }
        // The broken mountain: fresh rock where the old ground fell away, grey rubble where it came to rest.
        vec2 gone = uBroken > 0.0 ? texture2D(uCut, (vW.xz - uGrid.xy) / uGrid.zw + 0.5 / vec2(textureSize(uRelief, 0))).xy : vec2(0.0);
        float raw = smoothstep(-6.0, -40.0, gone.x), rubble = smoothstep(2.0, 16.0, gone.x), loose = 0.0;
        if (uSlide.x > 0.0) {
          // While it slides, the light falls on the ground as it stands now.
          if (abs(gone.x) > 3.0) { vec3 m = normalize(cross(dFdx(vW), dFdy(vW))); n = m.y < 0.0 ? -m : m; sky = 0.9; }
          // Old skin still lies on the slabs; their broken sides are raw.
          float skin = smoothstep(4.0, 34.0, vRest) * smoothstep(0.42, 0.66, n.y);
          loose = smoothstep(4.0, 30.0, vRest); raw *= 1.0 - skin; gone.y *= smoothstep(30.0, 2.0, vRest);
          rubble *= smoothstep(uSlide.y, uSlide.y - 700.0, dot(vW.xz, SCAR));
        }
        if (raw > 0.0) {
          // Old lava and ash lie in layers.
          float lie = vW.y + 26.0 * gn(vW.xz / 210.0) + 7.0 * gn(vW.xz / 40.0), bed = gn(vec2(lie / 9.0, 3.0)) * 0.45 + gn(vec2(lie / 34.0, 7.0)) * 0.55;
          alb = mix(alb, mix(vec3(0.045, 0.036, 0.034), mix(vec3(0.15, 0.085, 0.055), vec3(0.17, 0.15, 0.13), gn(vec2(lie / 60.0, 12.0))), smoothstep(0.35, 0.7, bed)), raw);
          // A slab in motion is shattered, so its layers blur.
          alb = mix(alb, vec3(0.085, 0.064, 0.053) * (0.55 + 0.9 * gn(vW.xz / 34.0 + vW.y / 21.0)), 0.72 * loose);
        }
        alb = mix(alb, vec3(0.075, 0.066, 0.06) * (0.6 + 0.8 * gn(vW.xz / 26.0)), rubble);
        float rock; vec3 hot, near;
        lava(vW.xz, rock, hot, near);
        alb = mix(alb, vec3(0.03, 0.028, 0.028), rock);
        // Sky light from above, and a lift from the west.
        vec3 lit = uLand * (0.25 + 0.75 * n.y) * sky + uWest * max(-n.z, 0.0) + uKeyC * max(dot(n, uKeyD), 0.0);
        // The vent light: above the rim, so the rim shades the flanks a little.
        vec3 L = uLight - vW;
        float d2 = dot(L, L), d = sqrt(d2);
        float wrap = max(dot(n, L / d) * 0.75 + 0.25, 0.0);
        lit += FIRE * wrap * (uHeat * 1.3e5 + uFlash * 2.2e6) / (d2 + 2.2e5);
        // The lit column overhead throws a second, softer light down the flanks.
        vec3 L2 = uLight + vec3(0.0, 1500.0, 0.0) - vW;
        float c2 = dot(L2, L2);
        lit += FIRE * max(dot(n, L2 * inversesqrt(c2)) * 0.6 + 0.4, 0.0) * (max(uHeat - 0.35, 0.0) * 3.5e5 + uFlash * 1.0e6) / (c2 + 1.5e6);
        // Hot bombs light the ground round them.
        for (int i = 0; i < ${MAX_BOMB_LIGHTS}; i++) {
          vec4 b = uBombs[i];
          vec3 q = b.xyz - vW;
          float e2 = dot(q, q);
          lit += FIRE * b.w * max(dot(n, q * inversesqrt(e2 + 1.0)) * 0.6 + 0.4, 0.0) * 1600.0 / (e2 + 400.0);
        }
        // A bolt lights the land from above.
        vec3 bq = uBoltPos - vW;
        lit += BOLT * uBolt * (0.5 + 0.5 * n.y) * 3e6 / (dot(bq, bq) + 1e7);
        if (uWound > 0.003 && uBroken < 0.5 && r < 1500.0) hot += cracks(vW.xz, r);
        if (uEmber > 0.0 && raw > 0.0) {
          // The heart: melt under slow dark plates on the floor, and hot veins up the walls.
          float t = uLavaT.y, plate = 0.6 * gn(vW.xz / 64.0 + vec2(0.0, t * 0.011)) + 0.4 * gn(vW.xz / 23.0 - vec2(t * 0.013, 0.0)), seam = smoothstep(0.62, 0.36, plate);
          vec3 melt = mix(vec3(1.0, 0.085, 0.012) * 0.3, mix(vec3(1.0, 0.24, 0.035) * 1.6, vec3(1.0, 0.45, 0.11) * 4.5, uEmber), seam);
          float vein = smoothstep(0.9, 1.0, 1.0 - abs(gn(vec2((vW.x - vW.z) / 70.0, vW.y / 120.0) + 0.5 * gn(vW.xz / 33.0)) * 2.0 - 1.0)) * smoothstep(1900.0, 1300.0, vW.y);
          hot += melt * gone.y * uEmber + vec3(1.0, 0.15, 0.022) * vein * raw * 0.9 * uEmber * smoothstep(1900.0, 700.0, r);
          // The melt lights the walls round it.
          vec3 M = vec3(SCAR.x * 380.0, 1300.0, SCAR.y * 380.0) - vW;
          float m2 = dot(M, M);
          near += vec3(1.0, 0.3, 0.06) * uEmber * raw * (0.35 + 0.65 * max(dot(n, M * inversesqrt(m2)), 0.0)) * 3.4e5 / (m2 + 2.2e5);
        }
        if (uLine > 0.0 && r < 3700.0) hot += lastLine(vW.xz, r);
        vec3 col = alb * (lit + near * 9.0) + hot;
        gl_FragColor = vec4(haze(col, vW), 1.0);
      }`,
  });
  const m = new THREE.Mesh(terrainGeometry(), mat);
  m.renderOrder = 1;
  m.frustumCulled = false;
  return { mesh: m, bombs };
}

/* ---------- vent halo ---------- */
function halo(U) {
  const g = new THREE.PlaneGeometry(2, 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uSize: { value: 1200 } },
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      uniform vec3 uLight; uniform float uSize;
      varying vec2 vQ;
      void main() {
        vQ = position.xy;
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 wp = uLight + (right * position.x + up * position.y) * uSize;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uHeat, uFlash, uVeil;
      varying vec2 vQ;
      void main() {
        float r2 = dot(vQ, vQ);
        float g = exp(-r2 * 12.0) * 0.4 + exp(-r2 * 60.0) * 0.8;
        vec3 c = vec3(1.0, 0.38, 0.09) * g * (uHeat * 0.12 * (1.0 - uVeil) + uFlash * 2.2) + vec3(1.0, 0.85, 0.65) * exp(-r2 * 90.0) * uFlash * 1.5;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 2;
  m.frustumCulled = false;
  return m;
}

/* ---------- ash and steam puffs ---------- */
// A tileable noise texture: two octave sets in red and green.
function noiseTexture(N = 128) {
  const data = new Uint8Array(N * N * 4);
  const per = (x, y, f, z) => {
    // Noise on a torus, so the tile has no seam.
    const a = (x / N) * Math.PI * 2, b = (y / N) * Math.PI * 2;
    return noise3(Math.cos(a) * f + 9, Math.sin(a) * f + Math.cos(b) * f, Math.sin(b) * f + z);
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let lo = 0, hi = 0;
    lo += per(x, y, 1.0, 0) * 0.55 + per(x, y, 2.1, 3) * 0.3 + per(x, y, 4.3, 5) * 0.15;
    hi += per(x, y, 6.0, 11) * 0.6 + per(x, y, 12.5, 13) * 0.4;
    const i = (y * N + x) * 4;
    data[i] = Math.round(Math.min(255, Math.max(0, (lo * 0.5 + 0.5) * 255)));
    data[i + 1] = Math.round(Math.min(255, Math.max(0, (hi * 0.5 + 0.5) * 255)));
    data[i + 2] = 0; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
function puffs(U, max) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = {
    p: new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3),
    s: new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4),
    l: new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4),
  };
  Object.values(a).forEach(x => x.setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('iP', a.p); g.setAttribute('iS', a.s); g.setAttribute('iL', a.l);
  g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uNoise: { value: noiseTexture() }, uTime: { value: 0 } },
    transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */`
      uniform vec3 uLight;
      attribute vec3 iP; attribute vec4 iS; attribute vec4 iL;
      varying vec2 vQ; varying vec2 vUv; varying vec4 vS; varying vec4 vL; varying vec3 vW; varying vec2 vTo;
      void main() {
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vQ = position.xy;
        float c = cos(iS.y), s = sin(iS.y);
        vUv = vec2(c * vQ.x - s * vQ.y, s * vQ.x + c * vQ.y) * 0.5;
        vW = iP + (right * vQ.x + up * vQ.y) * iS.x;
        // The light's side of the puff, in the puff's screen frame.
        vec3 tl = uLight - iP;
        vTo = normalize(vec2(dot(tl, right), dot(tl, up)) + 1e-4);
        vS = iS; vL = iL;
        gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
      }`,
    fragmentShader: /* glsl */`
      ${HAZE}
      uniform sampler2D uNoise;
      varying vec2 vQ; varying vec2 vUv; varying vec4 vS; varying vec4 vL; varying vec3 vW; varying vec2 vTo;
      void main() {
        float r2 = dot(vQ, vQ);
        if (r2 > 1.0) discard;
        vec2 o = vec2(vL.w * 7.31, vL.w * 3.17);
        float lo = texture2D(uNoise, vUv * 0.9 + o).r;
        float hi = texture2D(uNoise, vUv * 2.6 + o.yx).g;
        float n = lo * 0.65 + hi * 0.35;
        float steam = vS.w;
        // Billows: the noise cuts the outline and shapes the body.
        float mask = 1.0 - smoothstep(0.0, 1.0, r2 + (0.5 - n) * 2.2);
        float dens = clamp(mask * (0.65 + (n - 0.5) * 2.4), 0.0, 1.0) * vS.z * 0.8;
        if (dens < 0.003) discard;
        // Lit toward the light; thin edges let more through.
        float facing = dot(vQ, vTo);
        float side = smoothstep(-0.9, 0.9, facing) * 0.75 + 0.25;
        float thin = 1.0 - dens * 0.6;
        vec3 alb = mix(vec3(0.19, 0.175, 0.165), vec3(0.55, 0.55, 0.58), steam);
        // Sky light falls on the billow tops; the afterglow lines the thin edges.
        float top = smoothstep(-0.2, 0.9, vQ.y + (n - 0.5));
        vec3 lit = vec3(0.04, 0.048, 0.08) * (0.35 + 0.9 * top) + vec3(0.02, 0.012, 0.01) * steam;
        lit += vec3(0.16, 0.08, 0.06) * thin * thin * 0.6;
        lit += FIRE * vL.x * side * (0.6 + 0.6 * thin);
        lit += BOLT * vL.y * (0.55 + 0.45 * thin);
        vec3 col = alb * lit * (0.55 + 0.9 * n);
        // The jet's own heat: the core near the vent glows.
        col += FIRE * vL.z * dens * smoothstep(0.35, 0.8, n) * 0.6;
        col = haze(col, vW);
        gl_FragColor = vec4(col * dens, dens);
      }`,
  });
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 3;
  m.frustumCulled = false;
  return { mesh: m, g, a, mat };
}

/* ---------- glowing streaks: spatter, bombs, bolts ---------- */
function streaks(max) {
  const g = new THREE.InstancedBufferGeometry();
  // x runs along the streak, y across it.
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = {
    a: new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3),
    b: new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3),
    d: new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4),
  };
  Object.values(a).forEach(x => x.setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('iA', a.a); g.setAttribute('iB', a.b); g.setAttribute('iD', a.d);
  g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uMinPx: { value: 1.3 } },
    transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: /* glsl */`
      uniform vec2 uRes; uniform float uMinPx;
      attribute vec3 iA; attribute vec3 iB; attribute vec4 iD;
      varying float vX; varying float vY; varying vec4 vD; varying float vK;
      void main() {
        vec4 a = projectionMatrix * viewMatrix * vec4(iA, 1.0);
        vec4 b = projectionMatrix * viewMatrix * vec4(iB, 1.0);
        if (a.w < 1.0 || b.w < 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vec2 h = 0.5 * uRes;
        vec2 sa = a.xy / a.w * h, sb = b.xy / b.w * h;
        // Width in pixels from the size in metres, never under the floor.
        float w = max(iD.y * h.y * projectionMatrix[1][1] / a.w, uMinPx);
        vec2 d = sb - sa;
        float L = length(d);
        vec2 dir = L > 1e-3 ? d / L : vec2(0.0, 1.0);
        vec2 nrm = vec2(-dir.y, dir.x);
        vec2 p = mix(sa - dir * w * 0.5, sb + dir * w * 0.5, position.x) + nrm * position.y * w * 0.5;
        float z = mix(a.z / a.w, b.z / b.w, position.x);
        gl_Position = vec4(p / h, z, 1.0);
        vX = position.x; vY = position.y; vD = iD;
        // A long streak spreads its light, so it dims a little.
        vK = mix(1.0, w / (L + w), 0.45);
        // The width floor keeps tiny sparks bright enough but no brighter.
        vK *= min(1.0, iD.y * h.y * projectionMatrix[1][1] / a.w / uMinPx + 0.25);
      }`,
    fragmentShader: /* glsl */`
      varying float vX; varying float vY; varying vec4 vD; varying float vK;
      ${BLACKBODY}
      void main() {
        float g = exp(-vY * vY * 3.2);
        vec3 c = vD.w > 0.5 ? vec3(0.78, 0.82, 1.0) * vD.x : blackbody(vD.x);
        // The head of a falling streak is the hot end.
        float head = vD.w > 0.5 ? 1.0 : mix(0.55, 1.0, vX);
        gl_FragColor = vec4(c * g * vD.z * vK * head, 0.0);
      }`,
  });
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 4;
  m.frustumCulled = false;
  return { mesh: m, g, a, mat };
}

// The streams' two maps: where each stream lies, drawn once, and what flows in it now.
function lavaLayer(flow) {
  const maps = flow => {
    const { data, w, h } = lavaMap(flow.paths), half = Uint16Array.from(data, THREE.DataUtils.toHalfFloat);
    const map = new THREE.DataTexture(half, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
    map.magFilter = map.minFilter = THREE.NearestFilter;
    const cells = new Uint16Array(flow.now.length), now = new THREE.DataTexture(cells, CELLS, flow.paths.length, THREE.RGBAFormat, THREE.HalfFloatType);
    now.magFilter = now.minFilter = THREE.LinearFilter;
    map.needsUpdate = now.needsUpdate = true;
    return { flow, map, cells, now };
  };
  const first = maps(flow), { map, now } = first;
  let on = first;
  const u = { uLavaMap: { value: map }, uLavaNow: { value: now }, uLavaBox: { value: new THREE.Vector4(...BOX) }, uLavaT: { value: new THREE.Vector2(0, 0) }, uLavaK: { value: new THREE.Vector4(1, 1, 0.5, 1) } };
  return {
    u, maps, first,
    /** Hands the streams to the ground; t is the scene's clock. to changes to other streams, made by maps(). */
    show(t, to) {
      if (to) { on = to; u.uLavaMap.value = to.map; u.uLavaNow.value = to.now; }
      const { flow, cells, now } = on;
      u.uLavaT.value.set(flow.any ? 1 : 0, t);
      u.uLavaK.value.set(flow.K.width, flow.K.light, flow.K.crust, flow.K.glow);
      if (!flow.any) return;
      for (let i = 0; i < cells.length; i++) cells[i] = THREE.DataUtils.toHalfFloat(flow.now[i]);
      now.needsUpdate = true;
    },
  };
}

export function buildScene({ maxSparks, maxPuffs, maxSegs, flow }) {
  const scene = new THREE.Scene();
  const U = makeUniforms();
  const lava = lavaLayer(flow), s = sky(U), t = terrain(U, lava), h = halo(U);
  const p = puffs(U, maxPuffs), k = streaks(maxSparks + maxSegs);
  scene.add(s, t.mesh, h, p.mesh, k.mesh);
  return { scene, U, lava, sky: s, terrain: t, halo: h, puffs: p, streaks: k };
}
