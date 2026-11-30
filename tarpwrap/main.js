// Tarp wrap: a condo block in scaffold and white tarp, in a night storm.
// three.js 0.170: a Verlet tarp, lamps behind it, rain in their light.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, FogExp2, Vector2, Vector3, Matrix4, Quaternion, Plane, Raycaster,
  BufferGeometry, BufferAttribute, InstancedBufferGeometry, PlaneGeometry, BoxGeometry, CylinderGeometry, SphereGeometry,
  Mesh, InstancedMesh, ShaderMaterial, MeshStandardMaterial, MeshBasicMaterial,
  PointLight, DirectionalLight, HemisphereLight,
  DoubleSide, BackSide, AdditiveBlending, ACESFilmicToneMapping, DynamicDrawUsage, HalfFloatType,
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { initPage, whenVisible, pageReady, stage as mark, pixelRatio, onQuality, linFit, reduced, onReducedChange } from '../shared/stim.js';
import { intro as playIntro } from '../shared/intro.js';
import { PRECIPFIELD, PF_RAIN, pfFloat as pf } from '../shared/precipfield.js';
import { CLOUDS } from '../shared/clouds.js';
import { SMOKE } from '../shared/smoke.js';
import { sideWall, ROOF, DEEP } from './wall.js';
import { makeTarp, stepTarp, settle, gust, BAY, LIFT, BAYS, WIDE, TOP, H as SIM_H } from './sim.js';
mark('libs');

const ID = 'tarpwrap';
const stage = document.getElementById('stage');
const fail = stage.querySelector('.fail');
const qs = new URLSearchParams(location.search);
const col = (L, C, h) => new Color().setRGB(...linFit(L, C, h));
const v3 = c => new Vector3(c.r, c.g, c.b);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- layout ---------- */
// The outer tubes and the tarp stand at z = 0; the wall is behind.
const INNER = -1.2, WALL = -1.35, STD_TOP = 11, TUBE_R = 0.024;
// The side wall, and the scaffold that turns the corner along it.
const SIDE = -(WIDE + 0.8) / 2, RET_IN = SIDE - 0.15, RET_OUT = SIDE - 1.35, RET_BAYS = 2;
const CAM = { x: -17.5, y: 1.7, z: 21.5, lx: -1.2, ly: 5.4, fov: 34 };
const LOOK = { wind: 1, bloom: 0.35, rain: 1, haze: 1, rise: 5.5 };
// The crane shot, in seconds: hold low, rise, hold high, come down, hold.
const SHOT = { low: 6, up: 38, high: 30, down: 38, rest: 12, look: 0.7 };
// Work lamps on the decks: place, colour, strength.
// The last one stands in the open bottom lift.
const WARM = col(0.86, 0.11, 72), COLD = col(0.9, 0.05, 235);
const LAMPS = [
  { p: [-5.3, 3.35, -0.7], c: WARM, k: 2.6 },
  { p: [1.7, 3.4, -0.75], c: WARM, k: 2.1 },
  { p: [-0.9, 5.4, -0.7], c: COLD, k: 1.7 },
  { p: [5.5, 7.3, -0.7], c: WARM, k: 2.4 },
  { p: [3.3, 1.35, -0.7], c: WARM, k: 1.8 },
];
// A sodium street lamp, out of frame, rakes across the tarp.
const STREET = { p: [-23, 9.5, 15], c: col(0.78, 0.14, 62), k: 1 };
const NIGHT = col(0.36, 0.07, 48), ZENITH = col(0.2, 0.035, 300);

/* ---------- bar ---------- */
const camRow = (id, label, min, max, step, group) => ({
  id, label, type: 'slider', min, max, step, value: CAM[id], persist: true, group,
  onInput: v => { CAM[id] = v; aim(); },
});
const ui = initPage({ id: ID, silent: true, bar: {
  quality: true,
  dev: [
    camRow('x', 'Camera x', -24, 24, 0.1, 'Camera'),
    camRow('y', 'Camera height', 0.3, 14, 0.1),
    camRow('z', 'Camera distance', 6, 40, 0.1),
    camRow('lx', 'Look at x', -10, 10, 0.1),
    camRow('ly', 'Look at height', 0, 12, 0.1),
    camRow('fov', 'Lens', 15, 70, 1),
    { id: 'rise', label: 'Crane rise', type: 'slider', min: 0, max: 16, step: 0.1, value: LOOK.rise, persist: true, hint: 'How far the camera rises on its crane shot; 0 holds it still', onInput: v => { LOOK.rise = v; aim(); } },
    { id: 'wind', label: 'Wind', type: 'slider', min: 0.2, max: 1.5, step: 0.01, value: LOOK.wind, persist: true, group: 'Storm', onInput: v => { LOOK.wind = v; wake(); } },
    { id: 'rain', label: 'Rain light', type: 'slider', min: 0, max: 3, step: 0.01, value: LOOK.rain, persist: true, onInput: v => { LOOK.rain = v; wake(); } },
    { id: 'haze', label: 'Haze', type: 'slider', min: 0, max: 3, step: 0.01, value: LOOK.haze, persist: true, onInput: v => { LOOK.haze = v; wake(); } },
    { id: 'bloom', label: 'Bloom', type: 'slider', min: 0, max: 1.5, step: 0.01, value: LOOK.bloom, persist: true, onInput: v => { LOOK.bloom = v; wake(); } },
  ],
  keys: [['drag', 'gust']],
  help: [['drag', 'Send a gust']],
} });
for (const k of ['x', 'y', 'z', 'lx', 'ly', 'fov']) CAM[k] = ui.setting?.(k)?.value ?? CAM[k];
for (const k of ['wind', 'rain', 'haze', 'bloom', 'rise']) LOOK[k] = ui.setting?.(k)?.value ?? LOOK[k];
const introDone = playIntro({ ready: pageReady() });

/* ---------- shaders ---------- */
const NOISE = /* glsl */`
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}`;

const TARP_VS = /* glsl */`
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xyz;
  // The mirror copy flips y; its normal flips with it.
  vN = normalize(mat3(modelMatrix) * normal);
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const TARP_FS = /* glsl */`
#define LAMPS ${LAMPS.length}
uniform vec3 uLampP[LAMPS];
uniform vec3 uLampC[LAMPS];
uniform vec3 uStreetP, uStreetC, uSky, uFogC, uCam;
uniform float uFogD, uDim, uFlip;
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
${NOISE}
// A tube between the lamp and the sheet casts a soft bar.
float tubes(vec3 P, vec3 L) {
  float t = clamp(-L.z / max(P.z - L.z, 0.05), 0.0, 1.3);
  vec2 q = L.xy + (P.xy - L.xy) * t;
  float gap = abs(P.z);
  // The bar blurs and fades as the sheet lifts off the tube.
  float w = 0.012 + gap * 0.5;
  float deep = ${pf(TUBE_R * 2)} / (${pf(TUBE_R * 2)} + w);
  float dx = abs(mod(q.x + ${pf(WIDE / 2 + BAY / 2)}, ${pf(BAY)}) - ${pf(BAY / 2)});
  float dy = abs(mod(q.y + ${pf(LIFT / 2)}, ${pf(LIFT)}) - ${pf(LIFT / 2)});
  float sx = smoothstep(${pf(TUBE_R)}, ${pf(TUBE_R)} + w, dx);
  float sy = smoothstep(${pf(TUBE_R)}, ${pf(TUBE_R)} + w, dy);
  return mix(1.0, sx * sy, deep);
}
// The decks keep each lamp's light inside its own lift.
float lift(vec3 P, vec3 L) {
  float lo = floor(L.y / ${pf(LIFT)}) * ${pf(LIFT)}, hi = lo + ${pf(LIFT)};
  float k = smoothstep(lo - 0.3, lo - 0.03, P.y) * (1.0 - smoothstep(hi + 0.03, hi + 0.35, P.y));
  return 0.035 + 0.965 * k;
}
void main() {
  vec3 P = vec3(vP.x, vP.y * uFlip, vP.z);
  vec3 N = normalize(vec3(vN.x, vN.y * uFlip, vN.z));
  vec3 Nf = N.z < 0.0 ? -N : N;
  // White poly sheet: grime runs down it, and lapped seams are thicker.
  float grime = vnoise(vec2(vUv.x * 46.0, vUv.y * 5.0)) * 0.6 + vnoise(vUv * vec2(9.0, 7.0)) * 0.4;
  float seam = smoothstep(0.012, 0.0, abs(fract(vUv.x * ${pf(BAYS / 2)} + 0.25) - 0.5) - 0.006);
  vec2 g = vUv * vec2(${pf(WIDE / 0.05)}, ${pf((TOP - 0.86) / 0.05)});
  vec2 fw = fwidth(g);
  float scrim = max(smoothstep(0.42, 0.5, abs(fract(g.x) - 0.5)), smoothstep(0.42, 0.5, abs(fract(g.y) - 0.5))) * clamp(1.0 - max(fw.x, fw.y) * 2.2, 0.0, 1.0);
  float thick = 1.0 - 0.3 * seam - 0.22 * grime - 0.12 * scrim;
  // Lamp light comes through the sheet from behind.
  vec3 through = vec3(0.0);
  for (int i = 0; i < LAMPS; i++) {
    vec3 d = uLampP[i] - P;
    float d2 = dot(d, d);
    float nl = abs(dot(N, d * inversesqrt(d2)));
    float e = (1.0 / (d2 + 0.16)) * mix(0.3, 1.0, pow(nl, 0.7));
    // A weak glow fills the lift; the hot core shows the tube bars.
    through += uLampC[i] * (e * tubes(P, uLampP[i]) + 0.0035 / (1.0 + d2 * 0.08)) * lift(P, uLampP[i]);
  }
  through *= thick * vec3(1.0, 0.97, 0.9);
  // The street lamp rakes the outside, so every fold reads.
  vec3 sd = normalize(uStreetP - P);
  float rake = max(dot(Nf, sd), 0.0);
  vec3 V = normalize(uCam - P);
  float spec = pow(max(dot(Nf, normalize(sd + V)), 0.0), 48.0);
  vec3 outside = (uStreetC * (rake * rake * 1.5 + spec * 0.9) + uSky * (0.55 + 0.45 * Nf.y)) * (0.78 - 0.2 * grime);
  vec3 c = (through + outside) * uDim;
  float fog = 1.0 - exp(-uFogD * length(uCam - P));
  gl_FragColor = vec4(mix(c, uFogC, fog), 1.0);
}`;

const SKY_VS = /* glsl */`
varying vec3 vD;
void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position.z = gl_Position.w; }`;
const SKY_FS = /* glsl */`
uniform vec3 uLow, uHigh, uFogC;
uniform float uT;
varying vec3 vD;
${NOISE}
${CLOUDS}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(13.1, 7.7); a *= 0.5; }
  return s;
}
float h1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
// One far row of towers under construction.
// It returns the lamp light in rgb and the cover in a.
// s: towers per radian. hLo, hHi: tower heights, as a slope.
vec4 towers(float az, float e, float s, float seed, float hLo, float hHi) {
  float x = az * s + seed * 17.0, id = floor(x), fx = fract(x) - 0.5;
  float wx = fwidth(az) * s, we = fwidth(e);
  float r1 = h1(id + seed * 31.0), r2 = h1(id * 1.7 + seed * 11.0), r3 = h1(id * 2.3 + seed * 5.0), r4 = h1(id * 3.1 + seed * 2.0), r5 = h1(id * 4.7 + seed);
  // Low blocks fill the row between the towers.
  float low = hLo * (0.25 + 0.5 * h1(floor(x * 3.0) + seed * 3.0));
  float cover = 1.0 - smoothstep(low - we, low + we, e);
  vec3 lamp = vec3(0.0);
  if (r1 < 0.2) return vec4(lamp, cover);
  float w = 0.17 + 0.17 * r2, H = mix(hLo, hHi, r3 * r3), fh = hHi / 44.0;
  // The frame is closed up to here; above it, slabs and columns stand open.
  float done = H * (0.35 + 0.45 * r4);
  float body = 1.0 - smoothstep(w - wx, w + wx, abs(fx));
  float under = 1.0 - smoothstep(H - we, H + we, e);
  float fy = fract(e / fh), fi = floor(e / fh);
  float bay = (fx / w * 0.5 + 0.5) * 5.0, bi = floor(bay);
  float slab = 1.0 - smoothstep(0.2, 0.2 + we / fh, fy);
  float post = smoothstep(0.82 - wx / w * 2.5, 0.82, fract(bay));
  float core = 1.0 - smoothstep(w * 0.22, w * 0.22 + wx, abs(fx + w * 0.3 * (r5 - 0.5)));
  // A far row cannot resolve its floors: it goes to an even screen.
  float fine = clamp(fh / we * 0.5 - 0.5, 0.0, 1.0);
  float open = mix(0.55, max(slab, max(post, core)), fine);
  float closed = 1.0 - smoothstep(done - we, done + we, e);
  // Some floors of the open frame are wrapped in tarp and lit inside.
  float wrapId = floor(fi / 3.0), wrap = step(0.7, h1(wrapId * 5.3 + id * 7.1 + seed)) * (1.0 - closed);
  cover = max(cover, body * under * max(closed, max(open, wrap)));
  vec3 warm = vec3(1.0, 0.62, 0.3), cold = vec3(0.6, 0.78, 1.0);
  vec3 tint = h1(wrapId * 1.9 + id) > 0.7 ? cold : warm;
  float lit = body * under;
  lamp += tint * 0.11 * wrap * lit * (0.55 + 0.45 * h1(bi + wrapId * 3.0 + id)) * (1.0 - 0.6 * slab * fine);
  // Work lamps hang under some open slabs.
  float bulb = step(0.55, h1(fi * 3.1 + id * 7.7 + seed)) * step(0.5, h1(bi * 5.0 + fi + id));
  lamp += warm * 0.26 * step(0.3, fract(bay)) * step(fract(bay), 0.62) * bulb * lit * (1.0 - closed) * (1.0 - wrap) * fine * smoothstep(0.2, 0.26, fy) * (1.0 - smoothstep(0.3, 0.42, fy));
  // A few windows are lit in the closed part.
  lamp += warm * 0.1 * lit * closed * step(0.94, h1(bi * 9.0 + fi * 2.3 + id)) * step(0.35, fy) * step(fy, 0.8) * fine;
  // A tower crane stands on most towers: a mast and a jib.
  if (r5 > 0.3) {
    float cx = w * 0.55 * (r2 - 0.5), ch = hHi * 0.2, top = H + ch;
    // A parked crane slews free: the jib trails downwind and swings slowly.
    float th = (r4 - 0.5) * 1.3 + 0.95 * sin(uT * (0.06 + 0.06 * r1) + r3 * 6.283) + 0.14 * sin(uT * 0.23 + r2 * 6.283);
    // The swing shows as a jib that grows and shrinks on the frame.
    // Past end-on, the jib comes out on the other side.
    float k = cos(th), u = fx - cx;
    float mast = (1.0 - smoothstep(0.0, max(wx, 0.012), abs(fx - cx))) * step(done, e) * step(e, top);
    float jy = top - ch * 0.12;
    float jib = (1.0 - smoothstep(0.0, max(we, fh * 0.1), abs(e - jy))) * step(min(-0.14 * k, 0.4 * k), u) * step(u, max(-0.14 * k, 0.4 * k));
    cover = max(cover, max(mast, jib));
    // A red lamp marks the mast top and the jib tip.
    float rad = max(we * 1.6, 0.0011);
    vec2 a = vec2((fx - cx) / s, e - top), b = vec2((u - 0.4 * k) / s, e - jy);
    lamp += vec3(1.0, 0.07, 0.03) * 2.2 * (exp(-dot(a, a) / (rad * rad)) + exp(-dot(b, b) / (rad * rad)));
  }
  return vec4(lamp, cover);
}
void main() {
  vec3 d = normalize(vD);
  float up = max(d.y, 0.0);
  // The deck is a flat layer; its plane bends down to the horizon.
  vec2 pl = d.xz / (up + 0.16);
  // The wind runs along +x, as on the tarp.
  // High deck: 1200 m up. Low scud: 300 m up, so it crosses fast.
  vec2 hi = pl * 0.9 + vec2(-uT * 0.011, uT * 0.002);
  vec2 lo = pl * 2.1 + vec2(-uT * 0.043, uT * 0.006);
  float deck = fbm(hi + 0.6 * vec2(fbm(hi * 0.7 + 3.0), fbm(hi * 0.7 - 5.0)));
  float tear = fbm(lo + 0.9 * vec2(fbm(lo * 0.6 + 9.0), fbm(lo * 0.6 + 1.0)));
  float scud = smoothstep(0.4, 0.66, tear);
  // The city lights the deck from below; a gap shows the dark above it.
  float gap = smoothstep(0.42, 0.3, deck);
  vec3 c = mix(uLow * (0.12 + 1.5 * smoothstep(0.3, 0.75, deck)), uHigh * 0.35, gap * 0.9);
  // Scud is near the lamps: a bright torn edge, a dark thick core.
  float edge = scud * (1.0 - smoothstep(0.5, 0.72, tear));
  c = mix(c, uLow * 0.16, scud * 0.85) + uLow * 0.55 * edge;
  // The downtown glow sits low, behind the block.
  c += uLow * 0.05 * clPhase(dot(d, normalize(vec3(0.75, 0.1, -0.65)))) * (0.4 + deck);
  // The horizon goes to the fog, so the road meets the sky.
  c = mix(uFogC, c, smoothstep(-0.02, 0.12, d.y));
  // Three rows of towers stand far off; haze takes the far ones.
  // The rows stop at the horizon; under it the road shows only fog.
  float az = atan(d.x, -d.z), e = d.y / max(length(d.xz), 1e-3);
  float wet = step(0.0, d.y);
  vec3 dark = uLow * 0.035;
  vec4 t3 = towers(az, e, 24.0, 3.0, 0.03, 0.08) * wet;
  c = mix(c, mix(dark, uFogC, 0.84), t3.a) + t3.rgb * 0.3;
  vec4 t2 = towers(az, e, 15.0, 2.0, 0.04, 0.12) * wet;
  c = mix(c, mix(dark, uFogC, 0.68), t2.a) + t2.rgb * 0.55;
  vec4 t1 = towers(az, e, 9.0, 1.0, 0.05, 0.17) * wet;
  c = mix(c, mix(dark, uFogC, 0.5), t1.a) + t1.rgb;
  gl_FragColor = vec4(c, 1.0);
}`;

// Haze: lamp light that the wet air scatters toward the eye.
// One additive pass over the frame; the scene's big shapes end each ray.
const HAZE_VS = /* glsl */`
uniform mat4 uInvPV;
varying vec3 vRay;
void main() {
  vec4 far = uInvPV * vec4(position.xy, 1.0, 1.0);
  vRay = far.xyz / far.w - cameraPosition;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
const HAZE_FS = /* glsl */`
#define LAMPS ${LAMPS.length}
${SMOKE}
uniform vec3 uLampP[LAMPS];
uniform vec3 uLampC[LAMPS];
uniform vec3 uStreetP, uStreetC;
uniform float uHaze;
varying vec3 vRay;
// The light a point lamp leaves in even haze, along the ray to T.
// r0 is the lamp's size; it keeps the core soft.
float air(vec3 o, vec3 d, float T, vec3 S, float r0) {
  vec3 q = S - o;
  float tc = dot(q, d);
  float h = sqrt(max(dot(q, q) - tc * tc, 0.0) + r0 * r0);
  float line = (atan((T - tc) / h) - atan(-tc / h)) / h;
  // Most of the light scatters forward, from a point before the lamp.
  vec3 P = o + d * clamp(tc - h, 0.0, T);
  return line * smPhase(dot(normalize(P - S), -d), 0.55) * 12.566;
}
void main() {
  vec3 o = cameraPosition, d = normalize(vRay);
  // The ray ends at the road, or at the block and its scaffold.
  float T = d.y < -1e-4 ? -o.y / d.y : 400.0;
  vec3 lo = vec3(${pf(-WIDE / 2 - 0.4)}, 0.0, ${pf(WALL - DEEP)}), hi = vec3(${pf(WIDE / 2 + 0.4)}, ${pf(ROOF + 0.25)}, 0.05);
  vec3 ta = (lo - o) / d, tb = (hi - o) / d;
  vec3 t0 = min(ta, tb), t1 = max(ta, tb);
  float tn = max(max(t0.x, t0.y), t0.z), tf = min(min(t1.x, t1.y), t1.z);
  if (tn < tf && tn > 0.0) T = min(T, tn);
  // The work lamps shine out from the face only.
  // Their haze stops at the face plane, beside the block and over it too.
  float Tf = d.z < -1e-4 ? min(T, (0.05 - o.z) / d.z) : T;
  vec3 c = vec3(0.0);
  for (int i = 0; i < LAMPS; i++) {
    // A lamp behind the tarp shines as a wide soft patch on it.
    bool bare = i == LAMPS - 1;
    vec3 S = vec3(uLampP[i].xy, bare ? uLampP[i].z + 0.75 : 0.25);
    c += uLampC[i] * (bare ? 1.6 : 1.1) * air(o, d, Tf, S, bare ? 0.3 : 0.7);
  }
  c += uStreetC * 26.0 * air(o, d, T, uStreetP, 0.5);
  gl_FragColor = vec4(c * uHaze, 1.0);
}`;

const R = PF_RAIN;
const RAIN_VS = /* glsl */`
#define LAMPS ${LAMPS.length}
${PRECIPFIELD}
uniform vec3 uLampP[LAMPS];
uniform vec3 uLampC[LAMPS];
uniform vec3 uStreetP, uStreetC, uSky, uVel, uCam;
uniform vec2 uRes, uDrift;
uniform float uFall, uGain, uFogD;
varying vec2 vQ;
varying vec3 vCol;
varying float vLen;
varying float vW;
void main() {
  float id = float(gl_InstanceID);
  vec3 r = pfHash3(id * 1.37 + 0.5);
  vec3 r2 = pfHash3(id * 2.91 + 7.0);
  // The rain box stands in front of the tarp.
  vec3 lo = vec3(-16.0, 0.0, 0.35), size = vec3(30.0, 13.5, 15.0);
  float spd = 0.8 + 0.4 * r2.x;
  vec3 p = pfPlace(r, lo, size, uDrift * spd, uFall * spd, vec3(0.0));
  vec3 vel = vec3(uVel.x, -${pf(R.fall)}, uVel.z) * spd;
  mat4 pv = projectionMatrix * viewMatrix;
  vec4 c1 = pv * vec4(p, 1.0), c0 = pv * vec4(p - vel * ${pf(R.expo)}, 1.0);
  if (c1.w < 0.4 || c0.w < 0.4) { gl_Position = pfOff; return; }
  vec3 v = normalize(uCam - p);
  // The tarp glows as a wide source; a lamp counts from the sheet.
  vec3 rad = uSky * 0.05;
  for (int i = 0; i < LAMPS; i++) {
    vec3 src = vec3(uLampP[i].xy, i == LAMPS - 1 ? uLampP[i].z : 0.1);
    vec3 dl = p - src;
    float d2 = dot(dl, dl);
    vec3 l = dl * inversesqrt(d2);
    float face = i == LAMPS - 1 ? 1.0 : 0.3 * smoothstep(0.0, 0.5, l.z);
    rad += uLampC[i] * face * pfPoint(1.0, d2, 0.6, 0.02) * pfPhase(dot(l, v), ${pf(R.lobe)});
  }
  vec3 ds = p - uStreetP;
  float s2 = dot(ds, ds);
  rad += uStreetC * 48.0 * pfPoint(1.0, s2, 4.0, 0.02) * pfPhase(dot(ds * inversesqrt(s2), v), ${pf(R.lobe)});
  float pxPerM = uRes.y * projectionMatrix[1][1] / (2.0 * c1.w);
  float rad0 = (${pf(R.radius)} + ${pf(R.radiusVar)} * r.x) * pxPerM;
  float w = pfWidth(rad0, 0.0, 26.0);
  PfStreak s = pfStreak(pfPx(c0, uRes), pfPx(c1, uRes), w, pfPlaneCorner(position.xy), uRes, c1.z / c1.w);
  vQ = s.q; vLen = s.len; vW = s.w;
  vCol = rad * exp(-uFogD * c1.w) * pfSpread(rad0, s.len, s.w) * uGain;
  gl_Position = s.pos;
}`;
const RAIN_FS = /* glsl */`
${PRECIPFIELD}
varying vec2 vQ;
varying vec3 vCol;
varying float vLen;
varying float vW;
void main() {
  float a = pfCover(vQ, vLen, vW);
  if (a <= 0.0) discard;
  gl_FragColor = vec4(vCol * a, 1.0);
}`;

/* ---------- three ---------- */
let renderer = null, composer = null, bloom = null, scene = null, camera = null;
let tarp = null, tarpGeo = null, posAttr = null, rain = null, sky = null, haze = null;
const trash = [];
const keep = o => { trash.push(o); return o; };
const U = {
  uLampP: { value: LAMPS.map(l => new Vector3(...l.p)) },
  uLampC: { value: LAMPS.map(l => v3(l.c).multiplyScalar(l.k)) },
  uStreetP: { value: new Vector3(...STREET.p) },
  uStreetC: { value: v3(STREET.c).multiplyScalar(STREET.k * 0.04) },
  uSky: { value: v3(NIGHT).multiplyScalar(0.16) },
  uFogC: { value: v3(NIGHT).multiplyScalar(0.55) },
  uFogD: { value: 0.016 },
  uCam: { value: new Vector3() },
};
const sim = makeTarp();
const RAIN_N = 9000;

function build() {
  renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  stage.prepend(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); halt(); });
  renderer.domElement.addEventListener('webglcontextrestored', () => wake());

  scene = new Scene();
  const fogC = new Color().setRGB(U.uFogC.value.x, U.uFogC.value.y, U.uFogC.value.z);
  scene.background = fogC;
  scene.fog = new FogExp2(fogC, U.uFogD.value);
  camera = new PerspectiveCamera(CAM.fov, 1, 0.3, 300);

  sky = new Mesh(keep(new SphereGeometry(1, 24, 12)), keep(new ShaderMaterial({
    vertexShader: SKY_VS, fragmentShader: SKY_FS, side: BackSide, depthWrite: false, depthTest: true,
    uniforms: { uLow: { value: v3(col(0.33, 0.05, 45)) }, uHigh: { value: v3(ZENITH) }, uFogC: U.uFogC, uT: { value: 0 } },
  })));
  sky.frustumCulled = false;
  sky.renderOrder = -2;
  scene.add(sky);

  // Light for the solid parts: the street lamp, two work lamps, the sky.
  const street = new DirectionalLight(STREET.c, 1.1);
  street.position.set(...STREET.p);
  scene.add(street, new HemisphereLight(NIGHT, col(0.12, 0.02, 60), 1.3));
  for (const i of [0, LAMPS.length - 1]) {
    const l = new PointLight(LAMPS[i].c, LAMPS[i].k * 14, 14, 2);
    l.position.set(...LAMPS[i].p);
    scene.add(l);
  }

  // The block: dark stucco, a flat roof with a metal cap.
  const stucco = keep(new MeshStandardMaterial({ color: col(0.3, 0.015, 150), roughness: 0.95 }));
  const block = new Mesh(keep(new BoxGeometry(WIDE + 0.8, ROOF, DEEP)), stucco);
  block.position.set(0, ROOF / 2, WALL - DEEP / 2);
  scene.add(block);
  const cap = new Mesh(keep(new BoxGeometry(WIDE + 1.1, 0.25, DEEP + 0.3)), keep(new MeshStandardMaterial({ color: col(0.2, 0.01, 250), roughness: 0.6, metalness: 0.4 })));
  cap.position.set(0, ROOF + 0.12, WALL - DEEP / 2);
  scene.add(cap, sideWall(SIDE, WALL, keep, renderer.capabilities.getMaxAnisotropy()));

  // Wet asphalt; the tarp's mirror copy shows through it.
  const road = new Mesh(keep(new PlaneGeometry(240, 240)), keep(new MeshStandardMaterial({ color: col(0.16, 0.01, 260), roughness: 0.42, metalness: 0.1, transparent: true, opacity: 0.86 })));
  road.rotation.x = -Math.PI / 2;
  road.renderOrder = 1;
  scene.add(road);

  // Scaffold: every tube is one instance of a unit cylinder.
  const tubes = [];
  const tube = (a, b) => tubes.push([a, b]);
  for (let i = 0; i <= BAYS; i++) {
    const x = i * BAY - WIDE / 2;
    tube([x, 0, 0], [x, STD_TOP, 0]);
    tube([x, 0, INNER], [x, STD_TOP, INNER]);
    for (let y = LIFT; y <= TOP; y += LIFT) tube([x, y, INNER - 0.12], [x, y, 0.12]);
  }
  for (let y = LIFT; y <= TOP; y += LIFT) for (const z of [0, INNER]) tube([-WIDE / 2 - 0.15, y, z], [WIDE / 2 + 0.15, y, z]);
  // Guard rails on the inner side, clear of the tarp's shadow bars.
  for (let y = LIFT; y < TOP; y += LIFT) tube([-WIDE / 2, y + 1, INNER], [WIDE / 2, y + 1, INNER]);
  // The return: open scaffold along the side wall, not yet wrapped.
  for (let i = 0; i <= RET_BAYS; i++) {
    const z = -i * BAY;
    for (const x of [RET_OUT, RET_IN]) tube([x, 0, z], [x, STD_TOP, z]);
    for (let y = LIFT; y <= TOP; y += LIFT) tube([RET_OUT - 0.12, y, z], [RET_IN + 0.12, y, z]);
  }
  for (let y = LIFT; y <= TOP; y += LIFT) {
    for (const x of [RET_OUT, RET_IN]) tube([x, y, 0.15], [x, y, -RET_BAYS * BAY - 0.15]);
    // The front ledgers run on to meet the return.
    for (const z of [0, INNER]) tube([RET_OUT, y, z], [-WIDE / 2, y, z]);
    if (y < TOP) for (const h of [0.5, 1]) tube([RET_OUT, y + h, 0], [RET_OUT, y + h, -RET_BAYS * BAY]);
  }
  // Face braces zigzag up the return's outer side.
  for (let k = 0; k < TOP / LIFT; k++) {
    const z0 = k % 2 ? -BAY : 0, z1 = k % 2 ? 0 : -BAY;
    tube([RET_OUT - 0.05, k * LIFT, z0], [RET_OUT - 0.05, (k + 1) * LIFT, z1]);
  }
  const steel = keep(new MeshStandardMaterial({ color: col(0.62, 0.008, 250), roughness: 0.45, metalness: 0.85 }));
  const im = new InstancedMesh(keep(new CylinderGeometry(TUBE_R, TUBE_R, 1, 8, 1, true)), steel, tubes.length);
  const M = new Matrix4(), Q = new Quaternion(), A = new Vector3(), B = new Vector3(), UP = new Vector3(0, 1, 0), S = new Vector3();
  tubes.forEach(([a, b], i) => {
    A.set(...a); B.set(...b);
    const len = A.distanceTo(B);
    Q.setFromUnitVectors(UP, B.clone().sub(A).normalize());
    M.compose(A.add(B).multiplyScalar(0.5), Q, S.set(1, len, 1));
    im.setMatrixAt(i, M);
  });
  im.frustumCulled = false;
  scene.add(im);
  // Plank decks on each lift.
  const plank = keep(new MeshStandardMaterial({ color: col(0.32, 0.03, 70), roughness: 0.9 }));
  const deckGeo = keep(new BoxGeometry(WIDE, 0.05, 0.95));
  for (let y = LIFT; y < TOP; y += LIFT) {
    const d = new Mesh(deckGeo, plank);
    d.position.set(0, y + 0.05, INNER / 2 - 0.02);
    scene.add(d);
  }
  const sideDeck = keep(new BoxGeometry(0.95, 0.05, RET_BAYS * BAY + 0.1));
  for (let y = LIFT; y < TOP; y += LIFT) {
    const d = new Mesh(sideDeck, plank);
    d.position.set((RET_OUT + RET_IN) / 2, y + 0.05, -RET_BAYS * BAY / 2);
    scene.add(d);
  }
  // The lamp heads: only the open lift and the scaffold end show them.
  const headGeo = keep(new BoxGeometry(0.3, 0.2, 0.08)), legGeo = keep(new CylinderGeometry(0.015, 0.015, 1, 6));
  LAMPS.forEach(l => {
    const head = new Mesh(headGeo, keep(new MeshBasicMaterial({ color: l.c.clone().multiplyScalar(l.k * 3) })));
    head.position.set(...l.p);
    const base = Math.floor(l.p[1] / LIFT) * LIFT;
    const leg = new Mesh(legGeo, steel);
    leg.scale.y = l.p[1] - base;
    leg.position.set(l.p[0], base + (l.p[1] - base) / 2, l.p[2] - 0.06);
    scene.add(head, leg);
  });

  // The tarp: the sim's grid, drawn as one sheet.
  tarpGeo = keep(new BufferGeometry());
  posAttr = new BufferAttribute(new Float32Array(sim.n * 3), 3).setUsage(DynamicDrawUsage);
  const uv = new Float32Array(sim.n * 2);
  for (let i = 0; i < sim.rows; i++) for (let j = 0; j < sim.cols; j++) {
    uv[(i * sim.cols + j) * 2] = j / (sim.cols - 1);
    uv[(i * sim.cols + j) * 2 + 1] = i / (sim.rows - 1);
  }
  tarpGeo.setAttribute('position', posAttr);
  tarpGeo.setAttribute('uv', new BufferAttribute(uv, 2));
  tarpGeo.setIndex(new BufferAttribute(sim.tris, 1));
  const sheet = (dim, flip) => keep(new ShaderMaterial({
    vertexShader: TARP_VS, fragmentShader: TARP_FS, side: DoubleSide,
    uniforms: { ...U, uDim: { value: dim }, uFlip: { value: flip } },
  }));
  tarp = new Mesh(tarpGeo, sheet(1, 1));
  tarp.frustumCulled = false;
  const mirror = new Mesh(tarpGeo, sheet(0.9, -1));
  mirror.scale.y = -1;
  mirror.frustumCulled = false;
  scene.add(tarp, mirror);

  // Rain: one streak per instance, placed in the vertex shader.
  const rg = keep(new InstancedBufferGeometry());
  const quad = new PlaneGeometry(1, 1);
  rg.index = quad.index;
  rg.setAttribute('position', quad.attributes.position);
  rg.instanceCount = RAIN_N;
  rain = new Mesh(rg, keep(new ShaderMaterial({
    vertexShader: RAIN_VS, fragmentShader: RAIN_FS, transparent: true, blending: AdditiveBlending, depthWrite: false,
    uniforms: { ...U, uVel: { value: new Vector3() }, uRes: { value: new Vector2(1, 1) }, uDrift: { value: new Vector2() }, uFall: { value: 0 }, uGain: { value: 1 } },
  })));
  rain.frustumCulled = false;
  rain.renderOrder = 3;
  scene.add(rain);

  haze = new Mesh(keep(new PlaneGeometry(2, 2)), keep(new ShaderMaterial({
    vertexShader: HAZE_VS, fragmentShader: HAZE_FS, transparent: true, blending: AdditiveBlending, depthTest: false, depthWrite: false,
    uniforms: { ...U, uInvPV: { value: new Matrix4() }, uHaze: { value: 0 } },
  })));
  haze.frustumCulled = false;
  haze.renderOrder = 2;
  scene.add(haze);

  composer = new EffectComposer(renderer);
  composer.renderTarget1.texture.type = composer.renderTarget2.texture.type = HalfFloatType;
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new Vector2(256, 256), LOOK.bloom, 0.7, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
}

// The sim's arrays go to the mesh; the normals follow the folds.
function writeTarp() {
  const a = posAttr.array, { x, y, z } = sim;
  for (let p = 0, k = 0; p < sim.n; p++) { a[k++] = x[p]; a[k++] = y[p]; a[k++] = z[p] + 0.03; }
  posAttr.needsUpdate = true;
  tarpGeo.computeVertexNormals();
}

/* ---------- camera ---------- */
let W = 1, H = 1, rung = 0;
const eye = new Vector3(), look = new Vector3();
// The crane's place from 0 (low) to 1 (high), at a time in the shot.
function craneAt(t) {
  const loop = SHOT.low + SHOT.up + SHOT.high + SHOT.down + SHOT.rest;
  let u = ((t % loop) + loop) % loop, k = 0;
  if (u < SHOT.low) k = 0;
  else if ((u -= SHOT.low) < SHOT.up) k = u / SHOT.up;
  else if ((u -= SHOT.up) < SHOT.high) k = 1;
  else if ((u -= SHOT.high) < SHOT.down) k = 1 - u / SHOT.down;
  // A heavy arm starts and stops slowly.
  return k * k * k * (k * (k * 6 - 15) + 10);
}
let crane = 0;
function aim() {
  pose();
  wake();
}
function pose() {
  if (!camera) return;
  // A narrow stage pulls the camera back along its own line of sight.
  const fit = Math.max(1, 1.45 / camera.aspect);
  look.set(CAM.lx, CAM.ly, 0);
  eye.set(CAM.x, CAM.y, CAM.z).sub(look).multiplyScalar(fit).add(look);
  // The pull-back keeps the eye at its own height, above the road.
  eye.y = CAM.y + LOOK.rise * crane;
  look.y = CAM.ly + SHOT.look * crane;
  camera.fov = CAM.fov;
  camera.position.copy(eye);
  camera.lookAt(look);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  U.uCam.value.copy(eye);
  haze.material.uniforms.uInvPV.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
}
function resize() {
  if (!renderer) return;
  const r = stage.getBoundingClientRect();
  W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
  // A slow device drops to a lower pixel ratio and half the rain.
  const pr = pixelRatio(W, H) * (rung ? 0.75 : 1);
  renderer.setPixelRatio(pr);
  renderer.setSize(W, H, false);
  composer.setPixelRatio(pr);
  composer.setSize(W, H);
  rain.material.uniforms.uRes.value.set(W * pr, H * pr);
  rain.geometry.instanceCount = rung ? RAIN_N / 2 : RAIN_N;
  camera.aspect = W / H;
  aim();
}

/* ---------- storm ---------- */
let frozen = reduced();
let clock = 0, fall = 0, shot = 0;
const drift = new Vector2();
function step(dt) {
  sim.level = LOOK.wind;
  stepTarp(sim, dt);
  clock += dt;
  // The rain rides the wind; a gust tips it over for a moment.
  const wx = (5.5 + 1.5 * Math.sin(clock * 0.41 + 0.6)) * LOOK.wind + sim.lean * 7;
  const wz = -0.8 * LOOK.wind;
  drift.x += wx * dt; drift.y += wz * dt;
  fall += PF_RAIN.fall * dt;
  const u = rain.material.uniforms;
  u.uVel.value.set(wx, 0, wz);
  u.uDrift.value.copy(drift);
  u.uFall.value = fall;
  // The camera rides its crane; reduced motion never runs this loop.
  shot += dt;
  const k = LOOK.rise > 0 ? craneAt(shot) : 0;
  if (k !== crane) { crane = k; pose(); }
}
function render() {
  rain.material.uniforms.uGain.value = 2600 * LOOK.rain;
  sky.material.uniforms.uT.value = clock;
  haze.material.uniforms.uHaze.value = 0.008 * LOOK.haze;
  bloom.strength = LOOK.bloom;
  writeTarp();
  composer.render();
}
// Reduced motion: a few steps run unseen, then one frame holds.
function still(steps) {
  if (!started) return;
  sim.level = LOOK.wind * 0.45;
  settle(sim, steps);
  clock = sim.t;
  render();
}

/* ---------- pointer ---------- */
const ray = new Raycaster(), ndc = new Vector2(), face = new Plane(new Vector3(0, 0, 1), 0);
const hitA = new Vector3(), hitB = new Vector3();
const SLOP = 8, STROKE = 70;
const grab = { id: -1, x: 0, y: 0, t: 0, moved: false, sent: 0 };
let lastInput = performance.now();
function cast(cx, cy, out) {
  const r = stage.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(face, out);
}
// One stroke sends one front; a fast stroke sends a strong one.
function send(x0, y0, x1, y1, ms) {
  if (!cast(x0, y0, hitA) || !cast(x1, y1, hitB)) return;
  const px = Math.hypot(x1 - x0, y1 - y0), speed = px / Math.max(ms, 16) * 1000;
  gust(sim, clamp(hitA.x, -WIDE, WIDE), clamp(hitA.y, 0, TOP + 2), hitB.x - hitA.x, hitB.y - hitA.y, clamp(speed / 1400, 0.35, 1) * (frozen ? 0.5 : 1));
  if (frozen) still(110);
}
function poke() { lastInput = performance.now(); wake(); }
function endGrab() { grab.id = -1; stage.classList.remove('drag'); }
stage.addEventListener('pointerdown', e => {
  if (!started || grab.id !== -1 || e.button > 0 || e.target !== renderer.domElement) return;
  Object.assign(grab, { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false, sent: 0 });
  // A pointer that is already gone cannot be captured.
  try { renderer.domElement.setPointerCapture(e.pointerId); } catch {}
  poke();
});
stage.addEventListener('pointermove', e => {
  if (e.pointerId !== grab.id) return;
  const d = Math.hypot(e.clientX - grab.x, e.clientY - grab.y);
  if (!grab.moved && d < SLOP) return;
  grab.moved = true;
  stage.classList.add('drag');
  // A long drag sends a new front for each stretch of the stroke.
  if (d >= STROKE) {
    send(grab.x, grab.y, e.clientX, e.clientY, e.timeStamp - grab.t);
    grab.x = e.clientX; grab.y = e.clientY; grab.t = e.timeStamp; grab.sent++;
  }
  poke();
});
function release(e, cancel) {
  if (grab.id === -1 || (e && e.pointerId !== grab.id)) return;
  if (e && !cancel && grab.moved && !grab.sent) send(grab.x, grab.y, e.clientX, e.clientY, e.timeStamp - grab.t);
  endGrab();
  poke();
}
stage.addEventListener('pointerup', e => release(e, false));
stage.addEventListener('pointercancel', e => release(e, true));
stage.addEventListener('lostpointercapture', e => release(e, true));
// The arrow keys send a front across the face.
const KEYS = { ArrowRight: [-WIDE / 2, 6, 1, 0], ArrowLeft: [WIDE / 2, 6, -1, 0], ArrowUp: [0, 2.5, 0, 1], ArrowDown: [0, TOP, 0, -1] };
stage.addEventListener('keydown', e => {
  const k = KEYS[e.key];
  if (!k || !started || e.repeat) return;
  e.preventDefault();
  gust(sim, k[0], k[1], k[2], k[3], frozen ? 0.4 : 0.8);
  if (frozen) still(110);
  poke();
});

/* ---------- frame loop ---------- */
const SLEEP = 60;
let raf = 0, last = 0, visible = true, started = false;
let slowT = 0, slowAvg = 0, upT = 0;
function frame(now) {
  raf = 0;
  if (!visible || !renderer || frozen) return;
  const raw = (now - last) / 1000;
  const idle = (now - lastInput) / 1000;
  // Ambient motion holds 30 fps; input and a live gust run at full rate.
  const lively = idle < 3 || sim.gusts.length > 0;
  if (!lively && raw < 1 / 32) { raf = requestAnimationFrame(frame); return; }
  last = now;
  // The storm eases to a stop after a minute with no input.
  const ease = clamp(1 - (idle - SLEEP) / 2, 0, 1);
  let again = ease > 0;
  try {
    step(Math.min(raw, 1 / 20) * ease);
    render();
    watch(raw);
  } catch (err) {
    again = false;
    throw err;
  } finally {
    if (again) raf = requestAnimationFrame(frame);
  }
}
// After 4 s, 2 s of slow frames drop one rung, once.
function watch(raw) {
  if (rung || raw > 0.25) return;
  upT += raw;
  if (upT < 4) return;
  slowAvg += (raw - slowAvg) * 0.1;
  slowT = slowAvg > 1 / 38 * (sim.gusts.length || performance.now() - lastInput < 3000 ? 1 : 1.25) ? slowT + raw : 0;
  if (slowT > 2) { rung = 1; resize(); }
}
function wake() {
  if (raf || !visible || !renderer || !started) return;
  if (frozen) { render(); return; }
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
function halt() { cancelAnimationFrame(raf); raf = 0; }

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) wake();
  else { release(null, true); halt(); }
});
onReducedChange(on => {
  frozen = on;
  if (on) { halt(); still(200); } else poke();
});
onQuality(() => resize());
new ResizeObserver(() => resize()).observe(stage);
addEventListener('pagehide', () => {
  halt();
  trash.forEach(o => o.dispose());
  composer?.dispose();
  renderer?.dispose();
}, { once: true });
// ?qa: run(sec) steps the toy by hand, for a pane that throttles frames.
if (qs.has('qa')) globalThis.__tarp = {
  sim, CAM, LOOK, still, gust: (...a) => gust(sim, ...a),
  shot: t => { shot = t; },
  run: sec => { for (let i = 0; i < sec * 30; i++) step(1 / 30); render(); },
  get raf() { return raf; }, get started() { return started; }, get rung() { return rung; },
};

mark('build');
try {
  build();
  // The sheet fills before the first frame shows.
  sim.level = LOOK.wind * (frozen ? 0.45 : 1);
  settle(sim, Math.round((frozen ? 4 : 2) / SIM_H));
  clock = sim.t;
  resize();
  step(0);
  render();
  await renderer.compileAsync(scene, camera);
  render();
  renderer.domElement.classList.add('on');
  mark('first-frame');
  await introDone;
  started = true;
  lastInput = performance.now();
  wake();
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
