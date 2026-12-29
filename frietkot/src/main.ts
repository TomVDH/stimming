import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { initPage, whenVisible, pixelRatio, onQuality, linFit, oklchLinear, reduced, onReducedChange, quality, audioKit, stage as mark, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { FIG_GLSL } from '../figures.js';
import { box, lin, SIT_N, slab, surface } from './world/surfaces.ts';
import { ROAD } from './world/square.ts';
import { A, annexTop, OIL_Y, S, WELL_Z, WELLS } from './world/measures.ts';
import { LAMP, NOISE, setLight, setNeon, VS } from './world/light.ts';
import { CHURCH, FAR_LAMPS, HALL, lateWins, paintWins, setClock, sitters, STREET, VILLAGE } from './world/farside.ts';
import { SHELTER } from './world/busstop.ts';
import { clampZoom, draw, end, frame, look, onShack, resize, touches, unTouch, wake } from './view/camera.ts';
import { type Vec2, type Vec3 } from './values.ts';
import { act } from './util.ts';
import { dropWell, endOrder, fillWell, LOOKS, setDollop, stepOrder, syncActions } from './ui/bar.ts';
import { type Materials, type QueueSpot, type RackSlot, type Well } from './types.ts';
import { game } from './state.ts';
import { sfxShake, sndHush } from './sound/sound.ts';
import { RAIN_N, setWeather } from './sky/weather.ts';
import { DROPS, spit, stepSpatter } from './shack/spatter.ts';
import { loadSign, setSign } from './shack/neonscript.ts';
import { electrodeMats, FRY_SIGN, NEON_RED, NEON_WHITE, NEON_YELLOW, neonTube, tube } from './shack/neon.ts';
import { foamMat, FRIES_COL, SIMMER, UP } from './shack/fryer.ts';
import { coneState } from './shack/cone.ts';
import { poseFryer } from './shack/boil.ts';
import { tiltPass } from './post/tiltshift.ts';
import { makeGrade } from './post/grade.ts';
import { POST } from './post/chain.ts';
import { makeBloom } from './post/bloom.ts';
import { ECHO, FIGS, lightUp, person, TABLE } from './people/people.ts';
import { establish, rnd, SAUCES, V3, whenIntroGone, WX_KEY, WX_PICKS } from './palette.ts';
import { emitWell, PUFFS, stepSteam } from './fx/steam.ts';
import { MOTHS } from './fx/moths.ts';

mark('libs');

export const stage = document.getElementById('stage')!;
const QS = new URLSearchParams(location.search);

const wxSaved = (() => { try { return localStorage.getItem(WX_KEY); } catch { return null; } })();
const ui = initPage({ id: 'frietkot', bar: {
  choice: { label: 'Weather', display: 'stepper', value: WX_PICKS.some(o => o.value === wxSaved) ? wxSaved as string : 'shift', options: WX_PICKS,
    onPick: v => { try { localStorage.setItem(WX_KEY, v); } catch { /* storage is optional */ } act.weather(v); } },
  settings: [
    // The place first, then the lens.
    { type: 'choice', id: 'sign', group: 'Place', label: 'Sign', display: 'stepper', value: 'board', persist: true, onPick: v => act.sign(v),
      options: [{ value: 'neon', label: 'Neon' }, { value: 'board', label: 'Lit board' }, { value: 'box', label: 'Lightbox' }] },
    { type: 'choice', id: 'neon', group: 'Place', label: 'Neon colour', display: 'stepper', value: 'red', persist: true, onPick: v => act.neon(v),
      options: [{ value: 'red', label: 'Red' }, { value: 'blue', label: 'Blue' }, { value: 'green', label: 'Green' }] },
    { type: 'toggle', id: 'traffic', group: 'Place', label: 'Traffic', value: true, persist: true, onToggle: on => act.traffic(on) },
    { type: 'slider', id: 'tilt', group: 'Lens', label: 'Tilt-shift', min: 0, max: 1, step: 0.01, value: 0.4, persist: true, onInput: v => act.tilt(v) },
    { type: 'toggle', id: 'camcorder', group: 'Lens', label: 'Camcorder', value: true, persist: true, onToggle: on => act.camcorder(on) },
  ],
  reset: () => act.reset(),
  quality: true,
  keys: [['drag', 'look around'], ['scroll', 'zoom the view']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Look around'], ['scroll', 'Zoom the view']],
} });

mark('build');
let markReady!: () => void;
const sceneReady = new Promise<void>(r => { markReady = () => { mark('first-frame'); r(); }; });
playIntro({ ready: pageReady() });
sceneReady.then(() => whenIntroGone(establish));

export let renderer!: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  stage.querySelector<HTMLElement>('.fail')!.hidden = false; ui.hideControls?.(); markReady();
  throw err;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
const canvas = renderer.domElement;
stage.prepend(canvas);

const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 1200);

// The sign box's lit face, for its reflection: depth and x0, x1, y0, y1.
const SIGN_REF = { z: 1.15, r: [-2.2, 1.3, S.top + 0.12, S.top + 0.74].map(v => v.toFixed(2)).join(', ') };

/* ---------- light ---------- */
// One uniform set feeds every surface, the shaft and the steam.
export const U = {
  uLamp: { value: V3(S.lamp) },
  uLampCol: { value: new THREE.Vector3() },
  uAp: { value: new THREE.Vector4(...S.ap) },
  uApZ: { value: S.apZ },
  uWin: { value: new THREE.Vector3() },
  uStrip: { value: V3(S.strip) },
  uStripCol: { value: new THREE.Vector3() },
  uNeonA: { value: V3(S.neonA) },
  uNeonB: { value: V3(S.neonB) },
  uNeonCol: { value: new THREE.Vector3() },
  uSky: { value: new THREE.Vector3(...linFit(0.3, 0.04, 262)).multiplyScalar(0.05) },
  uGround: { value: new THREE.Vector3(...linFit(0.3, 0.03, 60)).multiplyScalar(0.02) },
  uHaze: { value: new THREE.Vector3(...linFit(0.2, 0.03, 50)).multiplyScalar(0.3) },
  uHazeK: { value: 0.009 },
  uTime: { value: 0 },
  uFlare: { value: 0 },
  // Outside, the window light reads brighter than the lamp's falloff gives.
  uOut: { value: 6.5 },
  uVeh0: { value: new THREE.Vector4() },
  uPartyP: { value: new THREE.Vector3(-24, 2.2, -60.5) },
  uPartyCol: { value: new THREE.Vector3() },
  uRefSign: { value: new THREE.Vector3() },
  uSodium: { value: new THREE.Vector3(...linFit(0.78, 0.16, 62)).multiplyScalar(14) },
  uStreet: { value: [[-12, 5.8, -38], [8, 5.8, -46], [22, 5.8, -36], [-39, 5.8, -55]].map(v => new THREE.Vector3(...v)) },
  uRefCone: { value: new THREE.Vector3() },
  uRefBox: { value: new THREE.Vector3(1.0, 0.7, 0.45).multiplyScalar(0.55) },
  uVeh1: { value: new THREE.Vector4() },
  // The bus's lit cabin: x, z, half length, strength.
  uBus: { value: new THREE.Vector4() },
  // The shelter's ad panel: x, z, strength.
  uAd: { value: new THREE.Vector3() },
  uWet: { value: 0 },
  uRipple: { value: 0 },
  uAnnexP: { value: new THREE.Vector3((A.x0 + A.x1) / 2, 1.45, A.z1 - 0.1) },
  uAnnexCol: { value: new THREE.Vector3() },
};

export const LIGHT = /* glsl */`
uniform vec3 uLamp, uLampCol, uWin, uStrip, uStripCol, uNeonA, uNeonB, uNeonCol, uSky, uGround, uHaze, uAnnexP, uAnnexCol;
uniform vec4 uAp;
uniform float uApZ, uHazeK, uOut;
uniform vec4 uVeh0, uVeh1, uBus;
uniform vec3 uAd;
// A light along a segment on the x axis: the bus's row of windows.
vec3 busLight(vec3 p, vec3 n) {
  if (uBus.w <= 0.0) return vec3(0.0);
  vec3 q = vec3(clamp(p.x, uBus.x - uBus.z, uBus.x + uBus.z), 1.9, uBus.y);
  vec3 L = q - p;
  float d2 = dot(L, L);
  return vec3(1.0, 0.82, 0.58) * uBus.w * max(dot(n, L * inversesqrt(d2)), 0.0) / (d2 + 1.5);
}
uniform vec3 uPartyP, uPartyCol, uRefSign, uRefCone, uRefBox, uSodium;
uniform vec3 uStreet[4];
// A vehicle's headlights: x, z, heading, power.
vec3 veh(vec3 p, vec4 v) {
  if (v.w <= 0.0) return vec3(0.0);
  vec3 L = vec3(v.x, 0.7, v.y) - p;
  float d2 = dot(L, L);
  float spot = smoothstep(0.8, 0.95, dot(-L * inversesqrt(d2), normalize(vec3(v.z, -0.1, 0.0))));
  return vec3(1.0, 0.92, 0.78) * v.w * spot / (d2 + 0.5);
}
// Light from the ceiling tube passes the window opening only.
// The tube has length, so the edge grows soft with distance.
float apMask(vec3 p) {
  if (p.z <= uApZ) return 0.0;
  float t = (uApZ - uLamp.z) / (p.z - uLamp.z);
  vec2 q = uLamp.xy + t * (p.xy - uLamp.xy);
  vec2 s = vec2(0.55, 0.12) * (1.0 - t) + 0.01;
  float mx = smoothstep(uAp.x - s.x, uAp.x + s.x, q.x) * (1.0 - smoothstep(uAp.y - s.x, uAp.y + s.x, q.x));
  float my = smoothstep(uAp.z - s.y, uAp.z + s.y, q.y) * (1.0 - smoothstep(uAp.w - s.y, uAp.w + s.y, q.y));
  return mx * my;
}
// A soft box test on the window plane, for reflections.
// w: blur across and blur up; wet ground smears a reflection upward.
float rectSoft(vec2 q, vec4 r, vec2 w) {
  return smoothstep(r.x - w.x, r.x + w.x, q.x) * (1.0 - smoothstep(r.y - w.x, r.y + w.x, q.x))
       * smoothstep(r.z - w.y, r.z + w.y, q.y) * (1.0 - smoothstep(r.w - w.y, r.w + w.y, q.y));
}
// A lit rectangle at depth z, as it lies in a wet surface.
vec3 reflRect(vec3 p, vec3 r, float gloss, float z, vec4 rc, vec3 col) {
  if (r.z > -0.01 || p.z <= z) return vec3(0.0);
  float t = (z - p.z) / r.z;
  vec3 q = p + r * t;
  float w = 0.06 + t * (1.0 - gloss) * 0.5;
  return col * rectSoft(q.xy, rc, vec2(w, w * 4.0 + 0.1)) / (1.0 + t * 0.15);
}
// Closest point on the neon strip.
vec3 neonPt(vec3 p) {
  vec3 ba = uNeonB - uNeonA;
  return uNeonA + ba * clamp(dot(p - uNeonA, ba) / dot(ba, ba), 0.0, 1.0);
}
// inside: 1 for surfaces in the shack, 0 for the world outside.
// gloss: 0 matte, 1 a damp polished stone.
vec3 shade(vec3 p, vec3 n, vec3 v, vec3 alb, float gloss, float inside) {
  vec3 c = vec3(0.0);
  // The ceiling tube.
  vec3 L = uLamp - p;
  float d2 = dot(L, L);
  vec3 l = L * inversesqrt(d2);
  float m = mix(apMask(p) * uOut, 1.0, inside);
  float nl = max(dot(n, l), 0.0);
  c += alb * uLampCol * m * nl / (d2 + 0.05);
  // The tube under the awning lights the counter and the ground in front.
  vec3 Ls = uStrip - p;
  float ds2 = dot(Ls, Ls);
  vec3 ls = Ls * inversesqrt(ds2);
  float front = (1.0 - inside) * smoothstep(uApZ - 0.05, uApZ + 0.1, p.z);
  c += alb * uStripCol * front * max(dot(n, ls), 0.0) / (ds2 + 0.3);
  // The neon strip is a line light.
  vec3 Ln = neonPt(p) - p;
  float dn2 = dot(Ln, Ln);
  vec3 ln = Ln * inversesqrt(dn2);
  c += alb * uNeonCol * (1.0 - inside) * max(dot(n, ln), 0.0) / (dn2 + 0.08);
  // The seating room's windows wash the square in front of them.
  vec3 La = uAnnexP - p;
  float da2 = dot(La, La);
  c += alb * uAnnexCol * (1.0 - inside) * step(uAnnexP.z, p.z) * max(dot(n, La * inversesqrt(da2)), 0.0) / (da2 + 0.5);
  // Headlights sweep over the square.
  vec3 Lv0 = normalize(vec3(uVeh0.x, 0.7, uVeh0.y) - p), Lv1 = normalize(vec3(uVeh1.x, 0.7, uVeh1.y) - p);
  c += alb * (1.0 - inside) * (veh(p, uVeh0) * max(dot(n, Lv0), 0.0) + veh(p, uVeh1) * max(dot(n, Lv1), 0.0));
  // The far streetlights each light a pool on the road.
  for (int i = 0; i < 4; i++) {
    vec3 Lst = uStreet[i] - p;
    float ds = dot(Lst, Lst);
    c += alb * uSodium * (1.0 - inside) * max(dot(n, Lst * inversesqrt(ds)), 0.0) / (ds + 2.0);
  }
  // The party's coloured light spills out of the hall.
  vec3 Lp = uPartyP - p;
  c += alb * uPartyCol * (1.0 - inside) * max(dot(n, normalize(Lp)), 0.0) / (dot(Lp, Lp) + 3.0);
  // The passing bus and the shelter's ad panel throw soft light around them.
  c += alb * busLight(p, n) * (1.0 - inside);
  vec3 Lad = vec3(uAd.x, 1.1, uAd.y) - p;
  c += alb * vec3(0.85, 0.9, 1.0) * uAd.z * max(dot(n, normalize(Lad)), 0.0) / (dot(Lad, Lad) + 0.6) * (1.0 - inside);
  // Sky and ground bounce.
  c += alb * mix(uGround, uSky, 0.5 + 0.5 * n.y);
  if (gloss > 0.0) {
    // Reflections see a calmer surface: the setts break them up, not into tiles.
    vec3 nr = normalize(mix(vec3(0.0, 1.0, 0.0), n, 0.3));
    float fr = 0.02 + 0.98 * pow(1.0 - max(dot(nr, v), 0.0), 5.0);
    vec3 r = reflect(-v, nr);
    vec3 spec = vec3(0.0);
    if (r.z < -0.01 && p.z > uApZ) {
      float t = (uApZ - p.z) / r.z;
      vec3 q = p + r * t;
      // Soft edges that widen with distance; the streak smears upward more than across.
      float w = 0.06 + t * (1.0 - gloss) * 0.5;
      float win = rectSoft(q.xy, uAp, vec2(w, w * 4.0 + 0.1));
      // The image fades along its length, as a wet surface scatters more far off.
      spec += uWin * win / (1.0 + t * 0.15);
      // The neon tube is thin; a blurred image of it is dimmer.
      float tn = (uNeonA.z - p.z) / r.z;
      vec3 qn = p + r * tn;
      float wn = 0.05 + tn * (1.0 - gloss) * 0.35;
      float band = exp(-pow((qn.y - uNeonA.y) / wn, 2.0)) * smoothstep(uNeonB.x + wn, uNeonB.x - wn, abs(qn.x)) * 0.03 / wn;
      spec += uNeonCol * 3.0 * band / (1.0 + tn * 0.15);
    }
    // The sign, the fries, the seating room's light box and windows also lie in the wet.
    spec += reflRect(p, r, gloss, ${SIGN_REF.z}, vec4(${SIGN_REF.r}), uRefSign);
    spec += reflRect(p, r, gloss, ${(S.apZ + 0.03).toFixed(2)}, vec4(1.35, 2.05, 1.2, 2.25), uRefCone);
    spec += reflRect(p, r, gloss, ${(A.z1 + 0.03).toFixed(2)}, vec4(${(A.x0 + 0.25).toFixed(2)}, ${(A.x1 - 0.35).toFixed(2)}, ${(A.topL + 0.16).toFixed(2)}, ${(A.topL + 0.48).toFixed(2)}), uRefBox);
    spec += reflRect(p, r, gloss, ${A.z1.toFixed(2)}, vec4(${A.wins[0][0]}, ${A.wins[0][1]}, ${A.wy[0]}, ${A.wy[1]}), uRefBox * 0.35);
    spec += reflRect(p, r, gloss, ${A.z1.toFixed(2)}, vec4(${A.wins[1][0]}, ${A.wins[1][1]}, ${A.wy[0]}, ${A.wy[1]}), uRefBox * 0.35);
    c += spec * fr * gloss * 0.55;
  }
  return c;
}
vec3 haze(vec3 c, vec3 p) {
  float d = length(p - cameraPosition);
  return mix(c, uHaze, 1.0 - exp(-d * uHazeK));
}
`;

const groundMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: VS,
  fragmentShader: /* glsl */`
  ${LIGHT}
  ${NOISE}
  uniform float uWet, uRipple, uTime;
  varying vec3 vP, vN;
  void main() {
    vec2 g = vP.xz;
    // A sett is 17 by 13 cm; each row shifts at random.
    float row = floor(g.y / 0.13);
    float cx = g.x / 0.17 + hash12(vec2(row, 3.0));
    vec2 id = vec2(floor(cx), row);
    vec2 hs = vec2(0.085, 0.065);
    vec2 f = vec2(fract(cx) * 0.17, fract(g.y / 0.13) * 0.13) - hs;
    float sd = length(max(abs(f) - hs + 0.02, 0.0)) - 0.014;
    // Fine detail fades out where a pixel covers several setts.
    float fw = length(fwidth(g));
    float detail = 1.0 - smoothstep(0.015, 0.06, fw);
    float stone = mix(0.8, 1.0 - smoothstep(-0.012, 0.002, sd), detail);
    float r1 = hash12(id), r2 = hash12(id + 7.7);
    // The road in front of the square: smooth dark asphalt between the two curbs.
    float road = step(${ROAD[0].toFixed(2)}, g.y) * step(g.y, ${ROAD[1].toFixed(2)});
    stone = mix(stone, 1.0, road);
    // Each sett is a low dome with its own tilt.
    vec2 grad = (f / (hs * hs) * 0.0012 + (vec2(r1, r2) - 0.5) * vec2(0.02, 0.05)) * stone * detail;
    vec3 n = normalize(vec3(-grad.x, 1.0, -grad.y));
    vec3 v = normalize(cameraPosition - vP);
    vec3 alb = mix(vec3(0.09, 0.09, 0.1), vec3(0.2, 0.19, 0.17), r1) * (0.85 + 0.3 * fbm(g * 0.7));
    alb = mix(alb * 0.5, alb, stone);
    alb = mix(alb, vec3(0.055, 0.055, 0.06) * (0.85 + 0.3 * fbm(g * 3.0)), road);
    grad *= 1.0 - road;
    n = normalize(vec3(-grad.x, 1.0, -grad.y));
    // Damp patches shine more; joints stay rough.
    float wet = 0.55 + 0.45 * smoothstep(0.35, 0.65, fbm(g * 0.25 + 4.0));
    float gloss = mix(stone * wet * mix(0.55, 0.85, r2), mix(0.75, 0.92, stone), uWet);
    alb *= mix(1.0, 0.6, uWet);
    // Wet stone is never flat: a fine unevenness wobbles the reflections.
    vec2 wob = vec2(fbm(g * 3.1 + 7.0), fbm(g * 3.1 + 19.0)) - 0.5;
    n = normalize(n + vec3(wob.x, 0.0, wob.y) * 0.06 * (0.3 + uWet) * detail);
    // Rain rings: each cell starts a ring at its own moment.
    if (uRipple > 0.0) {
      vec2 rc = floor(g * 2.2), rf = fract(g * 2.2) - 0.5;
      vec2 o = vec2(hash12(rc + 3.1), hash12(rc + 7.7)) - 0.5;
      float rt = fract(uTime * 1.1 + hash12(rc));
      vec2 rd = rf - o * 0.5;
      float rr = length(rd), front = rt * 0.42;
      float ring = sin((rr - front) * 70.0) * smoothstep(front + 0.05, front, rr) * smoothstep(0.0, 0.03, rr) * (1.0 - rt);
      n = normalize(n + vec3(rd.x, 0.0, rd.y) / max(rr, 1e-3) * ring * 0.5 * uRipple * detail);
    }
    vec3 c = shade(vP, n, v, alb, gloss, 0.0);
    // Contact shade round the shack and the seating room.
    vec2 dq = max(max(vec2(${S.x0.toFixed(2)}, ${S.z0.toFixed(2)}) - g, g - vec2(${A.x1.toFixed(2)}, ${S.apZ.toFixed(2)})), 0.0);
    c *= mix(0.4, 1.0, smoothstep(0.0, 1.3, length(dq)));
    gl_FragColor = vec4(haze(c, vP), 1.0);
  }`,
});
groundMat.extensions = { derivatives: true } as unknown as THREE.ShaderMaterial['extensions'];
const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), groundMat);
scene.add(ground);
// Two granite curbs: the square's edge behind the road, the near pavement in front.
const curbMat = surface({ alb: linFit(0.4, 0.01, 260) });
for (const z of [ROAD[0] - 0.15, ROAD[1] + 0.15]) {
  const c = new THREE.Mesh(new THREE.BoxGeometry(160, 0.13, 0.3), curbMat);
  c.position.set(0, 0.065, z);
  scene.add(c);
}

const BIN_SPOTS = [[3.25, 1.55], [SHELTER.x + 3.0, SHELTER.z - 0.5]];
{
  const frame = surface({ alb: linFit(0.3, 0.01, 250), gloss: 0.3, rim: 0.5 });
  const g = new THREE.Group();
  g.position.set(SHELTER.x, 0, SHELTER.z);
  const bar = (w: number, h: number, d: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frame); m.position.set(x, y, z); g.add(m); };
  // Four posts, a thin roof, a bench.
  for (const x of [-1.9, 1.9]) for (const z of [-1.3, -0.05]) bar(0.07, 2.4, 0.07, x, 1.2, z);
  bar(4.1, 0.08, 1.5, 0, 2.44, -0.65);
  bar(2.6, 0.06, 0.38, 0.3, 0.46, -1.0);
  bar(0.06, 0.44, 0.3, -0.9, 0.22, -1.0);
  bar(0.06, 0.44, 0.3, 1.5, 0.22, -1.0);
  // Glass: back and one end, faint and cool.
  const glass = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.05, 0.07, 0.08), transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.1), glass);
  back.position.set(0, 1.25, -1.3);
  g.add(back);
  const end = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.1).rotateY(Math.PI / 2), glass);
  end.position.set(1.9, 1.25, -0.68);
  g.add(end);
  // The ad panel: a light box facing the lens, a soft out-of-focus picture in it.
  const ad = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.75), new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      vec2 q = vUv;
      // A pale sky, a warm blur of a face, a band of colour: an ad too far off to read.
      vec3 c = mix(vec3(0.75, 0.82, 0.9), vec3(0.95, 0.85, 0.75), q.y);
      c = mix(c, vec3(0.85, 0.55, 0.45), smoothstep(0.32, 0.12, length((q - vec2(0.5, 0.62)) / vec2(0.8, 1.0))));
      c = mix(c, vec3(0.2, 0.35, 0.6), smoothstep(0.24, 0.2, q.y) * smoothstep(0.08, 0.12, q.y));
      // The tube behind flickers now and then.
      float fl = 0.92 + 0.08 * step(0.97, fract(sin(floor(uTime * 8.0) * 12.9898) * 43758.5));
      float frame = step(0.04, q.x) * step(q.x, 0.96) * step(0.03, q.y) * step(q.y, 0.97);
      gl_FragColor = vec4(mix(vec3(0.02), c * 0.85 * fl, frame), 1.0);
    }`,
  }));
  ad.position.set(2.0, 1.2, -0.62);
  g.add(ad);
  bar(1.32, 1.9, 0.12, 2.0, 1.2, -0.7);
  // The stop's sign on a pole: a yellow disc over a white plate, unlettered.
  bar(0.06, 2.9, 0.06, -2.4, 1.45, 0.35);
  // Reflective film: it catches what light there is.
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...linFit(0.82, 0.16, 95).map(v => v * 0.12) as Vec3) }));
  disc.position.set(-2.4, 2.75, 0.39);
  g.add(disc);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.24), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.06, 0.06, 0.06) }));
  plate.position.set(-2.4, 2.32, 0.39);
  g.add(plate);
  scene.add(g);
  U.uAd.value.set(SHELTER.x + 2.0, SHELTER.z - 0.3, 0.9);
  // Municipal bins: a dark green drum on a post, a lid with a slot.
  const binMat = surface({ alb: linFit(0.32, 0.05, 160), gloss: 0.2, rim: 0.6 });
  for (const [x, z] of BIN_SPOTS) {
    const b = new THREE.Group();
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.62, 16), binMat);
    drum.position.y = 0.62;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.06, 16), binMat);
    lid.position.y = 0.96;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.06), binMat);
    post.position.y = 0.16;
    b.add(drum, lid, post);
    b.position.set(x, 0, z);
    scene.add(b);
  }
}

const M = {
  paint: surface({ alb: lin(0.62, 0.03, 85), ribs: 1, rim: 1 }),
  trim: surface({ alb: lin(0.32, 0.02, 260), rim: 1 }),
  plinth: surface({ alb: lin(0.18, 0.01, 260) }),
  steelOut: surface({ alb: lin(0.6, 0.01, 250), gloss: 0.5 }),
  awning: surface({ alb: lin(0.55, 0.12, 25), rim: 1 }),
  inWall: surface({ alb: lin(0.4, 0.06, 195), inside: 1, tiles: 1 }),
  inPlain: surface({ alb: lin(0.36, 0.04, 200), inside: 1 }),
  steel: surface({ alb: lin(0.62, 0.01, 250), inside: 1 }),
  dark: surface({ alb: lin(0.14, 0.01, 260), inside: 1 }),
  gable: surface({ alb: lin(0.2, 0.012, 260) }),
  cooler: new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...linFit(0.85, 0.04, 230).map(v => v * 1.6) as Vec3) }),
} as Materials;
// The village as a painted backdrop: soft brushed tones, deep haze, never sharp.
M.village = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: VS,
  fragmentShader: /* glsl */`
  ${NOISE}
  uniform vec3 uSky, uHaze, uPartyCol;
  uniform float uHazeK;
  varying vec3 vP, vN;
  void main() {
    vec3 n = normalize(vN);
    // Long horizontal strokes, as a loaded brush lays them.
    float br = fbm(vec2(vP.x * 0.12 + vP.z * 0.05, vP.y * 0.7 + vP.x * 0.02));
    // Warm street glow at the foot of the walls, cool shadow up top.
    vec3 c = mix(vec3(0.03, 0.021, 0.016), vec3(0.008, 0.009, 0.016), smoothstep(0.0, 8.0, vP.y));
    c *= 0.7 + 0.6 * br;
    // Roofs and ledges that face up hold a little sky.
    c += uSky * 5.0 * smoothstep(0.3, 1.0, n.y) * (0.8 + 0.4 * br);
    // Atmosphere: twice the haze of the square, so the village sits back.
    float d = length(vP - cameraPosition);
    c = mix(c, uHaze * 1.15, 1.0 - exp(-d * uHazeK * 2.0));
    gl_FragColor = vec4(c, 1.0);
  }`,
});
// Menu boards: white letters on black, too far off to read.
M.menu = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: VS,
  fragmentShader: /* glsl */`
  ${NOISE}
  uniform vec3 uLampCol;
  varying vec3 vP, vN;
  void main() {
    float row = floor((vP.y - 1.45) / 0.055);
    float rx = fract((vP.y - 1.45) / 0.055);
    // Each line holds a word on the left and a price on the right.
    float u = fract((vP.x + 2.2) / 1.05);
    float len = 0.3 + 0.35 * hash12(vec2(row, floor((vP.x + 2.2) / 1.05)));
    float word = step(0.08, u) * step(u, len) + step(0.82, u) * step(u, 0.93);
    float glyph = step(0.3, hash12(floor(vec2(vP.x * 90.0, row))));
    float ink = word * glyph * step(0.3, rx) * step(rx, 0.75) * step(1.0, row) * step(row, 9.0);
    vec3 c = mix(vec3(0.012), vec3(0.75, 0.74, 0.7), ink) * uLampCol * 0.12;
    gl_FragColor = vec4(c, 1.0);
  }`,
});
export const sitU = Array.from({ length: SIT_N }, () => new THREE.Vector4());
const annexGlass = new THREE.ShaderMaterial({
  uniforms: { ...U, uSit: { value: sitU } },
  vertexShader: VS,
  fragmentShader: /* glsl */`
  ${NOISE}
  uniform float uTime;
  uniform vec4 uSit[${SIT_N}];
  varying vec3 vP, vN;
  // Soft shapes: the fog blurs everything behind the glass.
  float blob(vec2 p, vec2 c, vec2 r) { return smoothstep(1.6, 0.2, length((p - c) / r)); }
  void main() {
    vec2 p = vP.xy;
    vec3 warm = vec3(1.0, 0.55, 0.24);
    float fog = 0.55 + 0.45 * fbm(p * 3.0 + vec2(0.0, uTime * 0.02));
    // Drops run down through the fog in clear streaks.
    float streak = smoothstep(0.92, 1.0, hash12(vec2(floor(p.x * 40.0), 1.0))) * fbm(vec2(p.x * 40.0, p.y * 3.0));
    // Slim shapes behind the fog: they come in, sit, eat, talk, get up and go.
    float sit = 0.0;
    for (int i = 0; i < ${SIT_N}; i++) {
      vec4 o = uSit[i];
      if (o.z < 0.01) continue;
      float fi = float(i);
      vec2 c = vec2(o.x, mix(1.18, 1.5, o.y) + 0.02 * sin(uTime * 0.7 + fi * 2.0));
      float body = blob(p, c - vec2(0.0, mix(0.0, 0.2, o.y)), vec2(0.12, mix(0.2, 0.36, o.y)));
      float head = blob(p, c + vec2(o.w, 0.29), vec2(0.07, 0.085));
      // A fork rises to the mouth now and then, only when sat.
      float fork = blob(p, c + vec2(0.13, 0.08 + 0.12 * max(0.0, sin(uTime * 0.9 + fi * 1.9))), vec2(0.035, 0.04)) * (1.0 - o.y);
      sit = max(sit, max(max(body, head), fork) * o.z);
    }
    // The pane is brightest in its middle, where the lamp inside hangs.
    float x = fract((p.x - 2.9) / 1.5), mid = 1.0 - 0.6 * pow(abs(x - 0.4) * 2.0, 2.0);
    vec3 c = warm * (0.35 + 0.45 * fog) * (1.0 - 0.45 * sit) * (1.0 - 0.4 * streak) * mid;
    gl_FragColor = vec4(c * 0.16, 1.0);
  }`,
});
// Food photos of the period: a burger, fries in a cone, a long sausage, a big special burger.
// Painted from shapes; no words, no marks of any brand.
const foodMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: /* glsl */`varying vec2 vUv; varying float vX; void main() { vUv = uv; vX = (modelMatrix * vec4(position, 1.0)).x; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
  varying vec2 vUv;
  varying float vX;
  float el(vec2 p, vec2 c, vec2 r) { return length((p - c) / r) - 1.0; }
  float bx(vec2 p, vec2 c, vec2 h) { vec2 q = abs(p - c) - h; return max(q.x, q.y); }
  vec3 lay(vec3 base, vec3 col, float d) { return mix(base, col, smoothstep(0.02, -0.02, d)); }
  void main() {
    // The panel is 2.7 to 1; work in a box 2.7 wide and 1 high.
    vec2 p = vec2(vUv.x * 2.7, vUv.y);
    float i = floor((vX - (${S.ap[0].toFixed(2)})) / ((${(S.ap[1] - S.ap[0] - 0.15).toFixed(3)}) / 4.0));
    vec3 c = mix(vec3(0.95, 0.75, 0.35), vec3(0.85, 0.35, 0.12), vUv.y);
    vec2 m = vec2(1.0, 0.48);
    if (i < 0.5) {
      // A burger: bun, sesame, lettuce, cheese, patty, bun.
      c = lay(c, vec3(0.75, 0.42, 0.14), el(p, m + vec2(0.0, 0.18), vec2(0.42, 0.22)));
      c = lay(c, vec3(0.25, 0.65, 0.15), bx(p, m + vec2(0.0, 0.01 + 0.02 * sin(p.x * 30.0)), vec2(0.46, 0.04)));
      c = lay(c, vec3(1.0, 0.75, 0.1), bx(p, m + vec2(0.0, -0.05), vec2(0.44, 0.03)));
      c = lay(c, vec3(0.28, 0.12, 0.05), bx(p, m + vec2(0.0, -0.12), vec2(0.43, 0.05)));
      c = lay(c, vec3(0.8, 0.5, 0.2), el(p, m + vec2(0.0, -0.24), vec2(0.42, 0.08)));
      for (int k = 0; k < 6; k++) c = lay(c, vec3(1.0, 0.95, 0.8), el(p, m + vec2(-0.25 + float(k) * 0.1, 0.27 + 0.03 * sin(float(k) * 2.0)), vec2(0.02, 0.012)));
    } else if (i < 1.5) {
      // Fries in a paper cone, a white dollop on top.
      vec2 q = p - vec2(1.35, 0.1);
      float cone = max(abs(q.x) - 0.06 - q.y * 0.35, max(-q.y, q.y - 0.55));
      for (int k = 0; k < 9; k++) c = lay(c, vec3(1.0, 0.82, 0.3) * (0.85 + 0.15 * sin(float(k) * 3.0)), bx(p, vec2(1.18 + float(k) * 0.045, 0.72 + 0.08 * sin(float(k) * 1.7)), vec2(0.015, 0.14)));
      c = lay(c, vec3(0.95, 0.94, 0.88), cone);
      c = lay(c, vec3(0.85, 0.1, 0.08), max(cone, abs(fract(q.y * 6.0) - 0.5) - 0.22));
      c = lay(c, vec3(1.0, 0.97, 0.85), el(p, vec2(1.35, 0.86), vec2(0.13, 0.07)));
    } else if (i < 2.5) {
      // A long sausage with a zigzag of red sauce and chopped onion.
      c = lay(c, vec3(0.45, 0.2, 0.08), el(p, m, vec2(0.7, 0.13)));
      float zz = abs(p.y - m.y - 0.05 * (abs(fract(p.x * 5.0) - 0.5) * 4.0 - 1.0)) - 0.025;
      c = lay(c, vec3(0.85, 0.15, 0.05), max(zz, el(p, m, vec2(0.66, 0.12))));
      for (int k = 0; k < 8; k++) c = lay(c, vec3(0.97, 0.95, 0.85), el(p, m + vec2(-0.5 + float(k) * 0.14, 0.08), vec2(0.02, 0.015)));
    } else {
      // The big special: a tall burger, three sauces dripping from the top bun.
      c = lay(c, vec3(0.7, 0.38, 0.12), el(p, m + vec2(0.0, 0.22), vec2(0.4, 0.2)));
      c = lay(c, vec3(1.0, 0.85, 0.2), bx(p, m + vec2(-0.2, 0.06 - 0.05 * fract(p.x * 4.0)), vec2(0.1, 0.05)));
      c = lay(c, vec3(0.4, 0.18, 0.06), bx(p, m + vec2(0.0, 0.04 - 0.06 * fract(p.x * 3.0 + 0.3)), vec2(0.08, 0.06)));
      c = lay(c, vec3(0.85, 0.15, 0.05), bx(p, m + vec2(0.2, 0.05 - 0.05 * fract(p.x * 5.0)), vec2(0.09, 0.05)));
      c = lay(c, vec3(0.3, 0.13, 0.05), bx(p, m + vec2(0.0, -0.08), vec2(0.42, 0.07)));
      c = lay(c, vec3(0.8, 0.5, 0.2), el(p, m + vec2(0.0, -0.24), vec2(0.4, 0.08)));
    }
    // A white price tab in the corner, and a thin frame.
    c = lay(c, vec3(1.0), bx(p, vec2(2.38, 0.2), vec2(0.18, 0.1)));
    c = lay(c, vec3(0.9, 0.1, 0.08), bx(p, vec2(2.38, 0.2), vec2(0.13, 0.05)));
    float frame = smoothstep(0.03, 0.0, min(min(p.x, 2.7 - p.x), min(p.y, 1.0 - p.y)));
    c = mix(c, vec3(0.08), frame);
    // Backlit: bright, a little brighter in the middle.
    gl_FragColor = vec4(c * (0.8 + 0.4 * (1.0 - abs(vUv.x - 0.5))) * 1.1, 1.0);
  }`,
});
// The light box over the seating room: warm white over a red band.
const lightBox = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
  varying vec2 vUv;
  void main() {
    vec3 white = vec3(1.0, 0.9, 0.74) * 0.62, red = vec3(0.9, 0.08, 0.05) * 0.7;
    vec3 c = mix(red, white, step(0.36, vUv.y));
    // The tubes behind the panel make it brighter in the middle.
    c *= 0.75 + 0.35 * sin(vUv.x * 3.1416);
    gl_FragColor = vec4(c, 1.0);
  }`,
});
export const shack = new THREE.Group();
scene.add(shack);
// Bike rack places, staggered so the bikes overlap like a real jumble.
export const RACK: RackSlot[] = Array.from({ length: 6 }, (_, i) => ({ x: -5.8 - i * 0.55, z: 3.4 + (i % 2) * 0.32, bike: null }));
{
  const [ax0, ax1, ay0, ay1] = S.ap, t = 0.06, Z = S.apZ, X0 = S.x0, X1 = S.x1, Z0 = S.z0;
  // Plinth, set back so the shack floats a little.
  box(X0 + 0.12, X1 - 0.12, 0, S.floor, Z0 + 0.12, Z - 0.12, M.plinth);
  // Shell: front wall in four pieces round the window, two sides, the back.
  box(X0, X1, S.floor, ay0, Z - t, Z, M.paint);
  box(X0, X1, ay1, S.top, Z - t, Z, M.paint);
  box(X0, ax0, ay0, ay1, Z - t, Z, M.paint);
  box(ax1, X1, ay0, ay1, Z - t, Z, M.paint);
  box(X0, X0 + t, S.floor, S.top, Z0, Z - t, M.paint);
  box(X1 - t, X1, S.floor, S.top, Z0, Z - t, M.paint);
  box(X0, X1, S.floor, S.top, Z0, Z0 + t, M.paint);
  // Roof slab with a small overhang.
  box(X0 - 0.06, X1 + 0.06, S.top, S.top + 0.08, Z0 - 0.06, Z + 0.08, M.trim);
  // Inside: mosaic on the back wall, plain sides, ceiling.
  box(X0 + t, X1 - t, S.floor, S.top, Z0 + t, Z0 + t + 0.01, M.inWall);
  box(X0 + t, X0 + t + 0.01, S.floor, S.top, Z0 + t, Z - t, M.inPlain);
  box(X1 - t - 0.01, X1 - t, S.floor, S.top, Z0 + t, Z - t, M.inPlain);
  box(X0 + t, X1 - t, S.top - 0.01, S.top, Z0 + t, Z - t, M.inPlain);
  // The prep counter along the back, its hood, and the menu boards above it.
  box(X0 + t, X1 - t, S.floor, 0.95, Z0 + t, Z0 + 0.7, M.steel);
  box(X0 + t, -0.2, 2.15, 2.45, Z0 + t, Z0 + 0.65, M.steel);
  for (const [x0, x1] of [[-2.2, -1.25], [-1.15, -0.2], [-0.1, 0.85]]) box(x0, x1, 1.45, 2.05, Z0 + t + 0.01, Z0 + t + 0.04, M.menu);
  // Backlit food photos in a strip over the counter, facing the queue.
  for (let i = 0; i < 4; i++) {
    const w = (ax1 - ax0 - 0.15) / 4, x = ax0 + 0.075 + w * (i + 0.5);
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, 0.24), foodMat);
    ph.position.set(x, ay1 - 0.15, Z - t - 0.03);
    shack.add(ph);
  }
  // A drinks cooler with a lit door at the back right.
  box(1.05, 1.75, S.floor, 2.0, Z0 + t, Z0 + 0.7, M.dark);
  box(1.1, 1.7, 0.4, 1.95, Z0 + 0.7, Z0 + 0.71, M.cooler);
  // The fryer stands just inside the window, so the queue sees it boil.
  box(-1.98, 0.02, S.floor, OIL_Y - 0.005, WELL_Z - 0.26, WELL_Z + 0.26, M.steel);
  // A raised rim round each well.
  for (const x of WELLS) {
    box(x - 0.45, x + 0.45, OIL_Y - 0.01, OIL_Y + 0.03, WELL_Z + 0.2, WELL_Z + 0.24, M.steel);
    box(x - 0.45, x + 0.45, OIL_Y - 0.01, OIL_Y + 0.03, WELL_Z - 0.24, WELL_Z - 0.2, M.steel);
  }
  // The serving counter beside the fryer.
  box(0.05, X1 - t, S.floor, 1.0, WELL_Z - 0.26, WELL_Z + 0.26, M.steel);
  // The serving shelf inside, and the ledge outside.
  box(X0 + t, X1 - t, 1.0, 1.05, 0.85, Z - t, M.steel);
  box(ax0 - 0.1, ax1 + 0.1, 1.02, 1.07, Z, Z + 0.28, M.steelOut);
  // Roof box for the neon glyph.
  box(-2.25, 1.35, S.top + 0.08, S.top + 0.78, 0.9, 1.14, M.trim);
  // Roof vent.
  const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.82, 12), M.trim);
  vent.position.set(S.vent[0], S.top + 0.08 + 0.41, S.vent[2]);
  shack.add(vent);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.08, 12), M.trim);
  cap.position.set(S.vent[0], S.vent[1] + 0.04, S.vent[2]);
  shack.add(cap);
  // The awning flap, hinged at the window top and propped up 25°.
  const flap = new THREE.Group();
  flap.position.set(0, ay1 + 0.03, Z + 0.04);
  flap.rotation.x = Math.PI / 2 - 0.44;
  box(ax0 - 0.12, ax1 + 0.12, 0, 0.95, -0.02, 0.02, M.awning, flap);
  shack.add(flap);

  // The seating room: front wall round two windows, a roof, a light box.
  const [w0, w1] = A.wins, [wy0, wy1] = A.wy;
  box(A.x0, A.x1, S.floor, wy0, A.z1 - t, A.z1, M.paint);
  slab([[A.x0, wy1], [A.x1, wy1], [A.x1, A.topR], [A.x0, A.topL]], A.z1 - t, A.z1, M.paint);
  box(A.x0, w0[0], wy0, wy1, A.z1 - t, A.z1, M.paint);
  box(w0[1], w1[0], wy0, wy1, A.z1 - t, A.z1, M.paint);
  box(w1[1], A.x1, wy0, wy1, A.z1 - t, A.z1, M.paint);
  box(A.x1 - t, A.x1, S.floor, A.topR, A.z0, A.z1 - t, M.paint);
  slab([[A.x0, S.floor], [A.x1, S.floor], [A.x1, A.topR], [A.x0, A.topL]], A.z0, A.z0 + t, M.paint);
  // The roof: one slab laid along the slope, with a small overhang.
  {
    const len = Math.hypot(A.x1 - A.x0 + 0.1, A.topL - A.topR), ang = Math.atan2(A.topL - A.topR, A.x1 - A.x0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(len, 0.07, A.z1 - A.z0 + 0.12), M.trim);
    roof.position.set((A.x0 + A.x1) / 2 + 0.03, (A.topL + A.topR) / 2 + 0.035, (A.z0 + A.z1) / 2);
    roof.rotation.z = -ang;
    shack.add(roof);
  }
  box(A.x0 + 0.1, A.x1 - 0.1, 0, S.floor, A.z0 + 0.1, A.z1 - 0.1, M.plinth);
  for (const [x0, x1] of A.wins) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, wy1 - wy0), annexGlass);
    g.position.set((x0 + x1) / 2, (wy0 + wy1) / 2, A.z1 - 0.02);
    shack.add(g);
  }
  // The light box stays level on two posts; the roof drops away under it.
  const lbY = A.topL + 0.32, lx0 = A.x0 + 0.25, lx1 = A.x1 - 0.35;
  const lb = new THREE.Mesh(new THREE.PlaneGeometry(lx1 - lx0, 0.32), lightBox);
  lb.position.set((lx0 + lx1) / 2, lbY, A.z1 + 0.03);
  shack.add(lb);
  box(lx0 - 0.05, lx1 + 0.05, lbY - 0.2, lbY + 0.2, A.z1 - 0.06, A.z1 + 0.02, M.trim);
  for (const x of [lx0 + 0.3, lx1 - 0.3]) box(x - 0.025, x + 0.025, annexTop(x), lbY - 0.2, A.z1 - 0.04, A.z1, M.trim);

  // A bike rack: a row of steel hoops on the square.
  for (const r of RACK) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.018, 6, 20, Math.PI), M.steelOut);
    hoop.position.set(r.x + 0.26, 0.42, r.z - 0.12);
    shack.add(hoop);
    box(r.x + 0.26 - 0.318, r.x + 0.26 - 0.282, 0, 0.42, r.z - 0.13, r.z - 0.11, M.steelOut);
    box(r.x + 0.26 + 0.282, r.x + 0.26 + 0.318, 0, 0.42, r.z - 0.13, r.z - 0.11, M.steelOut);
  }

  // A high standing table on the square, in the window light.
  box(1.88, 1.92, 0, 1.08, 3.38, 3.42, M.trim);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 20), M.steelOut);
  top.position.set(1.9, 1.1, 3.4);
  shack.add(top);
}

// Oil, seen only at glancing angles through the window.
const oilMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: VS,
  fragmentShader: /* glsl */`
  uniform vec3 uLampCol;
  varying vec3 vP, vN;
  void main() { gl_FragColor = vec4(vec3(0.32, 0.17, 0.03) * uLampCol * 0.06, 1.0); }`,
});

// Wire baskets read as dark see-through boxes at this distance.
const wireMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x0b0c0f), transparent: true, opacity: 0.55, depthWrite: false });
const gripMat = M.dark;
export const wells: Well[] = WELLS.map((x, i) => {
  const oil = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.4).rotateX(-Math.PI / 2), oilMat);
  oil.position.set(x, OIL_Y, WELL_Z);
  shack.add(oil);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), foamMat(i * 3.7 + 1));
  crown.position.set(x, OIL_Y, WELL_Z);
  crown.scale.set(0.44, 0.01, 0.2);
  crown.renderOrder = 1;
  crown.visible = false;
  shack.add(crown);
  // The basket: wire box, fries inside, a long handle to the front.
  const g = new THREE.Group();
  g.position.set(x, OIL_Y, WELL_Z);
  const friesMat = surface({ alb: FRIES_COL[0], inside: 1 });
  const fries = new THREE.Group();
  fries.add(box(-0.15, 0.15, -0.06, 0.04, -0.12, 0.12, friesMat, fries));
  // Loose sticks poke up out of the heap.
  for (let k = 0; k < 14; k++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.1), friesMat);
    st.position.set((rnd() - 0.5) * 0.26, 0.05 + rnd() * 0.02, (rnd() - 0.5) * 0.18);
    st.rotation.set((rnd() - 0.5) * 1.2, rnd() * Math.PI, (rnd() - 0.5) * 0.8);
    fries.add(st);
  }
  fries.visible = false;
  g.add(fries);
  box(-0.17, 0.17, -0.08, 0.08, -0.14, 0.14, wireMat, g).renderOrder = 2;
  const handle = new THREE.Group();
  // The handle points back, to the cook.
  handle.position.set(0, 0.07, -0.14);
  handle.rotation.x = 0.5;
  box(-0.012, 0.012, -0.012, 0.012, -0.32, 0, M.steel, handle);
  box(-0.02, 0.02, -0.02, 0.02, -0.34, -0.22, gripMat, handle);
  g.add(handle);
  shack.add(g);
  return {
    x, crown, g, fries, friesMat,
    boil: SIMMER, foam: SIMMER,
    // fry: -1 empty, 0 raw, 1 blanched, 2 golden. stage: the fry under way.
    fry: -1, stage: 0, inOil: false, t: 0,
    y: UP, vy: 0, shake: 0, dip: 0,
  };
});

export const drops = Array.from({ length: DROPS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), live: false }));
const dropGeo = new THREE.BufferGeometry();
export const dropPos = new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3);
dropGeo.setAttribute('position', dropPos);
export const dropMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uPx: { value: 400 } },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`
  uniform float uPx;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    // A 6 mm droplet, never under 1.5 px.
    gl_PointSize = max(1.5, 0.006 * uPx / -mv.z);
  }`,
  fragmentShader: /* glsl */`
  uniform vec3 uLampCol;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(uLampCol * 0.6 * smoothstep(1.0, 0.0, r), 1.0);
  }`,
});
const spatter = new THREE.Points(dropGeo, dropMat);
spatter.frustumCulled = false;
spatter.renderOrder = 3;
scene.add(spatter);

export const neonMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
{
  // The long strip along the roof edge.
  shack.add(new THREE.Mesh(tube([S.neonA, S.neonB], 0.018), neonMat));
  // Its electrodes glow a little brighter at each end.
  for (const p of [S.neonA, S.neonB]) {
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff });
    electrodeMats.push(m);
    const e = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.07, 8).rotateZ(Math.PI / 2), m);
    e.position.set(...p);
    e.position.x += Math.sign(p[0]) * -0.02;
    shack.add(e);
  }
  // A small fries neon on the front wall, right of the window:
  // a striped paper cone, six fries, a dollop of the picked sauce.
  const z = S.apZ + 0.03, y0 = 1.2, gx = 1.7;
  const K = 1.25;
  const add = (pts: Vec2[], col: Vec3, role: string, r = 0.016) => { const m = neonTube(col); shack.add(new THREE.Mesh(tube(pts.map(([x, y]) => [gx + x * K, y0 + y * K, z]), r * 1.3), m)); FRY_SIGN.push({ m, role, col }); };
  add([[-0.22, 0.46], [0, 0], [0.22, 0.46], [-0.22, 0.46]], NEON_RED, 'cone');
  add([[-0.13, 0.44], [0.02, 0.12]], NEON_WHITE, 'stripe', 0.012);
  add([[0.02, 0.44], [0.1, 0.25]], NEON_WHITE, 'stripe', 0.012);
  [[-0.15, 0.17], [-0.09, 0.25], [-0.03, 0.21], [0.03, 0.28], [0.09, 0.2], [0.15, 0.15]].forEach(([x, h], i) =>
    add([[x, 0.48], [x * 1.3, 0.48 + h]], NEON_YELLOW, 'fry' + i, 0.014));
  add([[-0.1, 0.66], [-0.05, 0.75], [0.03, 0.76], [0.09, 0.68]], NEON_WHITE, 'dollop', 0.02);
  // The warm tube under the awning.
  const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...LAMP.toArray().map(v => v * 6) as Vec3) });
  shack.add(new THREE.Mesh(tube([[S.ap[0] + 0.2, S.strip[1] + 0.05, S.apZ + 0.12], [S.ap[1] - 0.2, S.strip[1] + 0.05, S.apZ + 0.12]], 0.014), stripMat));
}

// The church tower's front face, for the clock.
const TOWER = { x: CHURCH.x, z: CHURCH.z + 3.5, clockY: 21 };
{
  // A private sequence: the village does not shift the rest of the scene.
  let vs = 9173;
  const vr = () => (vs = (vs * 16807) % 2147483647) / 2147483647;
  const geos: THREE.BufferGeometry[] = [];
  // kind 0 a pitched gable, 1 a hipped roof, 2 a stepped gable, 3 a flat cornice.
  const house = (x: number, z: number, w: number, h: number, roofK: number, depth: number, kind: number, hedge = true) => {
    const s = new THREE.Shape();
    const roof = w * roofK;
    s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w, h);
    if (kind === 1) { s.lineTo(w * 0.7, h + roof * 0.8); s.lineTo(w * 0.3, h + roof * 0.8); }
    else if (kind === 2) {
      // Flemish crow steps: four steps each side, a small top.
      const n = 4, sw = w * 0.4 / n, sh = roof / (n + 1);
      for (let i = 0; i < n; i++) { s.lineTo(w - sw * i, h + sh * (i + 1)); s.lineTo(w - sw * (i + 1), h + sh * (i + 1)); }
      s.lineTo(w - sw * n, h + roof); s.lineTo(sw * n, h + roof);
      for (let i = n - 1; i >= 0; i--) { s.lineTo(sw * (i + 1), h + sh * (i + 1)); s.lineTo(sw * i, h + sh * (i + 1)); }
    } else if (kind === 3) { s.lineTo(w, h + 0.5); s.lineTo(0, h + 0.5); }
    else s.lineTo(w / 2, h + roof);
    s.lineTo(0, h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    g.translate(x, 0, z - depth);
    geos.push(g);
    // A chimney on most roofs.
    if (vr() < 0.7 && kind !== 2) geos.push(new THREE.BoxGeometry(0.6, 1.6, 0.6).translate(x + w * (0.2 + vr() * 0.6), h + roof * 0.55 + 0.4, z - depth * 0.5));
    if (hedge) geos.push(new THREE.BoxGeometry(w + 0.4, 0.9 + vr() * 0.4, 0.5).translate(x + w / 2, 0.5, z + 1.6));
    VILLAGE.push({ x, w, h, z });
  };
  // The street front: a closed row of two and three storeys, gaps only now and then.
  // It parts round the church.
  let x = -150;
  while (x < 150) {
    const w = 4.5 + vr() * 3.5, r0 = vr(), storeys = r0 < 0.2 ? 2 : r0 < 0.8 ? 3 : 4, h = storeys * 3.0 + vr() * 0.6;
    if (x + w > CHURCH.x - 9 && x < CHURCH.x + 8) { x = CHURCH.x + 8; continue; }
    const r = vr(), kind = r < 0.3 ? 2 : r < 0.5 ? 3 : r < 0.65 ? 1 : 0;
    house(x, -84 - vr() * 2.5, w, h, 0.5 + vr() * 0.25, 9, kind);
    if (vr() < 0.35) FAR_LAMPS.push([x + w / 2, -79]);
    x += w + (vr() < 0.1 ? 3 + vr() * 5 : 0.05);
  }
  // The town behind: bigger, plainer blocks on rising ground, lost in the haze.
  for (let bx = -190; bx < 190;) {
    const w = 8 + vr() * 12, h = 7 + vr() * 9;
    house(bx, -128 - vr() * 18, w, h, 0.2 + vr() * 0.35, 12, vr() < 0.6 ? 3 : 1, false);
    bx += w + (vr() < 0.2 ? 6 + vr() * 10 : 0.5);
  }
  // Landmarks on the far skyline: a second spire and a mill.
  geos.push(new THREE.BoxGeometry(6, 24, 6).translate(78, 12, -175), new THREE.ConeGeometry(4.4, 20, 4).rotateY(Math.PI / 4).translate(78, 34, -175));
  geos.push(new THREE.CylinderGeometry(2.2, 3.4, 12, 8).translate(135, 6, -150), new THREE.ConeGeometry(2.6, 3.5, 8).translate(135, 13.7, -150));
  geos.push(new THREE.BoxGeometry(0.5, 16, 0.3).rotateZ(0.6).translate(135, 12, -147.5), new THREE.BoxGeometry(0.5, 16, 0.3).rotateZ(-0.97).translate(135, 12, -147.5));
  // Trees: a few on the square's edge, more crowns above the roofs behind.
  for (let i = 0; i < 22; i++) {
    const back = i >= 6;
    const tx = -140 + vr() * 280, tz = back ? -100 - vr() * 14 : -76 - vr() * 10, r = back ? 3 + vr() * 3 : 2 + vr() * 2.5;
    if (tx > -62 && tx < -12 && !back) continue;
    geos.push(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.9 + vr() * 0.4, 1).translate(tx, r + (back ? 5 : 2.2) + vr() * 2, tz));
    geos.push(new THREE.BoxGeometry(0.4, back ? 7 : 3, 0.4).translate(tx, back ? 3.5 : 1.5, tz));
  }
  // Windows: rows of two or three per floor; about a third lit at any time.
  for (const v of VILLAGE) {
    const far = v.z < -110;
    const floors = [];
    for (let fy = 1.4; fy < v.h - 1.0; fy += 3.0) floors.push(fy);
    const cols = v.w > 7 ? [0.2, 0.5, 0.8] : [0.28, 0.72];
    for (const fy of floors) for (const fx of cols) {
      if (vr() < (far ? 0.35 : 0.7)) lateWins.push({ x: v.x + v.w * fx, y: fy, z: v.z + 0.02, tv: false, on: vr() < (far ? 0.3 : 0.45), k: 0 });
    }
  }
  // The church: a west tower and spire on the square, the nave running back behind it.
  const C = CHURCH;
  geos.push(new THREE.BoxGeometry(7, 26, 7).translate(C.x, 13, C.z));
  geos.push(new THREE.ConeGeometry(5.2, 16, 4).rotateY(Math.PI / 4).translate(C.x, 34, C.z));
  const nave = new THREE.Shape();
  nave.moveTo(-7, 0); nave.lineTo(7, 0); nave.lineTo(7, 11); nave.lineTo(0, 19); nave.lineTo(-7, 11); nave.closePath();
  geos.push(new THREE.ExtrudeGeometry(nave, { depth: 30, bevelEnabled: false }).translate(C.x, 0, C.z - 3.5 - 30));
  // A lit door in the tower: a late rehearsal.
  lateWins.push({ x: C.x, y: 1.6, z: C.z + 3.55, tv: false, on: true, k: 0, tall: true });
  scene.add(new THREE.Mesh(mergeGeometries(geos.map(g => (g.index ? g.toNonIndexed() : g))), QS.has('day') ? M.gable : M.village));
}

{
  const head = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...linFit(0.82, 0.16, 62).map(v => v * 6) as Vec3) });
  for (const [x, , z] of STREET) {
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 6, 0.16), M.gable);
    pole.position.set(x, 3, z);
    scene.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.12), M.gable);
    arm.position.set(x + 0.55, 5.95, z);
    scene.add(arm);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.25), head);
    h.position.set(x + 1.05, 5.85, z);
    scene.add(h);
  }
  // A dotted line of lamps along the far street front: poles and heads, no pools.
  const poles: THREE.BufferGeometry[] = [], heads: THREE.BufferGeometry[] = [];
  for (const [x, z] of FAR_LAMPS) {
    poles.push(new THREE.BoxGeometry(0.2, 6, 0.2).translate(x, 3, z));
    heads.push(new THREE.BoxGeometry(0.7, 0.18, 0.35).translate(x + 0.4, 5.9, z));
  }
  if (poles.length) {
    scene.add(new THREE.Mesh(mergeGeometries(poles), M.gable));
    const farHead = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...linFit(0.82, 0.16, 62).map(v => v * 3.5) as Vec3) });
    scene.add(new THREE.Mesh(mergeGeometries(heads), farHead));
  }
}

// Late windows: one instanced mesh; each window fades on or off by itself.
export const winMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 1.5), new THREE.MeshBasicMaterial({ color: 0xffffff }), lateWins.length);
{
  const m4 = new THREE.Matrix4();
  lateWins.forEach((w, i) => { m4.makeTranslation(w.x, w.y, w.z); if (w.tall) m4.scale(new THREE.Vector3(1.4, 2.2, 1)); winMesh.setMatrixAt(i, m4); w.k = w.on ? 1 : 0; });
  scene.add(winMesh);
}
// Each lit window also lights the wall round it, so it sits in a house.
const haloMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`varying vec2 vUv; varying vec3 vC; void main() { vUv = uv; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`varying vec2 vUv; varying vec3 vC; void main() { vec2 q = (vUv - 0.5) * 2.0; gl_FragColor = vec4(vC * 0.12 * exp(-dot(q, q) * 2.6), 1.0); }`,
});
export const haloMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.0, 4.4), haloMat, lateWins.length);
{
  const m4 = new THREE.Matrix4();
  lateWins.forEach((w, i) => { m4.makeTranslation(w.x, w.y, w.z - 0.01); haloMesh.setMatrixAt(i, m4); haloMesh.setColorAt(i, new THREE.Color(0, 0, 0)); });
  scene.add(haloMesh);
}
export const WARM = new THREE.Color().setRGB(...linFit(0.82, 0.1, 70).map(v => v * 0.45) as Vec3);
export const SCREEN = new THREE.Color().setRGB(...linFit(0.7, 0.08, 250).map(v => v * 0.4) as Vec3);
export const OFF = new THREE.Color().setRGB(0.004, 0.004, 0.006);

const HALL_WINS = HALL.wins, HALL_X0 = HALL.x0, HALL_X1 = HALL.x1;
// The parish hall's brick: lit by its own windows, its door and a lamp over the door,
// so the building reads round the light and nothing seems to float.
const hallMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: VS,
  fragmentShader: /* glsl */`
  ${NOISE}
  uniform vec3 uPartyCol, uHaze, uSky;
  uniform float uHazeK;
  varying vec3 vP, vN;
  void main() {
    vec3 n = normalize(vN);
    // Brick courses, dark red-brown.
    vec2 b = vec2(vP.x * 4.0 + floor(vP.y * 13.0) * 0.5, vP.y * 13.0);
    float mortar = smoothstep(0.08, 0.0, min(fract(b.x), fract(b.y)));
    vec3 alb = mix(vec3(0.16, 0.07, 0.05), vec3(0.09, 0.08, 0.07), mortar) * (0.8 + 0.4 * hash12(floor(b)));
    vec3 c = alb * uSky * 3.0;
    float front = step(0.5, n.z);
    // Each tall window throws its colour on the wall round it.
    for (int i = 0; i < ${HALL_WINS}; i++) {
      vec2 w = vec2(${HALL_X0.toFixed(1)} + 1.5 + float(i) * 3.0, 2.3);
      vec2 dv = (vP.xy - w) / vec2(1.4, 1.9);
      c += alb * uPartyCol * 1.4 * exp(-dot(dv, dv)) * front;
    }
    // The open door and the lamp over it.
    vec2 dd = (vP.xy - vec2(${(HALL_X1 - 1.4).toFixed(1)}, 2.9)) / vec2(1.6, 1.4);
    c += alb * vec3(1.0, 0.7, 0.4) * 3.0 * exp(-dot(dd, dd)) * front;
    // The roof edge holds a little sky.
    c += alb * uSky * 6.0 * smoothstep(0.3, 1.0, n.y);
    float dist = length(vP - cameraPosition);
    gl_FragColor = vec4(mix(c, uHaze, 1.0 - exp(-dist * uHazeK)), 1.0);
  }`,
});
// The parish hall across the square: a party is on. Tall windows flash in colour on the beat.
{
  const g = new THREE.BoxGeometry(HALL.x1 - HALL.x0, HALL.h, HALL.d).translate((HALL.x0 + HALL.x1) / 2, HALL.h / 2, HALL.z - HALL.d / 2);
  const sh = new THREE.Shape();
  const w = HALL.x1 - HALL.x0;
  sh.moveTo(0, 0); sh.lineTo(HALL.d, 0); sh.lineTo(HALL.d / 2, 3.2); sh.closePath();
  const roof = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false });
  // The roof ridge runs along the hall, parallel to the square.
  roof.rotateY(Math.PI / 2).translate(HALL.x0, HALL.h, HALL.z);
  scene.add(new THREE.Mesh(mergeGeometries([g.toNonIndexed(), roof.index ? roof.toNonIndexed() : roof]), hallMat));
}
const partyMat = new THREE.ShaderMaterial({
  uniforms: { uTime: U.uTime, uBeat: { value: HALL.beat } },
  vertexShader: /* glsl */`varying vec2 vUv; varying float vX; void main() { vUv = uv; vX = (modelMatrix * vec4(position, 1.0)).x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
  uniform float uTime, uBeat;
  varying vec2 vUv;
  varying float vX;
  vec3 hue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  void main() {
    float i = floor(vX / 3.0);
    float beat = fract(uTime * uBeat);
    // Each window takes its own muted colour, washed toward warm light; the beat only nods.
    vec3 c = mix(vec3(1.0, 0.7, 0.45), hue(fract(uTime * 0.05 + i * 0.23 + floor(uTime * uBeat / 16.0) * 0.37)), 0.45);
    float pulse = 0.7 + 0.3 * exp(-beat * 4.0);
    // Mirror-ball specks drift across the glass.
    vec2 g = vec2(vUv.x * 7.0 + uTime * 0.35, vUv.y * 12.0 - uTime * 0.1);
    float speck = step(0.96, hash(floor(g) + i)) * smoothstep(0.45, 0.1, length(fract(g) - 0.5));
    // Glazing bars and dancers, soft dark shapes bobbing against the light.
    float bars = step(0.06, abs(fract(vUv.x * 2.0) - 0.5) * 2.0 - 0.0) * step(0.04, abs(vUv.y - 0.55));
    float bob = sin(uTime * uBeat * 3.1416 + i * 1.7);
    float dancers = smoothstep(0.32, 0.18, length((vUv - vec2(0.3 + 0.1 * sin(uTime * 0.7 + i), 0.18 + 0.03 * bob)) / vec2(0.9, 1.6)))
                  + smoothstep(0.28, 0.15, length((vUv - vec2(0.72, 0.15 - 0.03 * bob)) / vec2(0.9, 1.7)));
    vec3 col = (c * 0.32 * pulse + vec3(1.0, 0.95, 0.9) * speck * 0.2) * bars * (1.0 - 0.75 * clamp(dancers, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
  }`,
});
for (let i = 0; i < HALL.wins; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.6), partyMat);
  m.position.set(HALL.x0 + 1.5 + i * 3.0, 2.3, HALL.z + 0.02);
  scene.add(m);
}
// The door stands open: warm light, and a couple outside for a smoke.
{
  // The door: a warm corridor seen through a dark frame; now and then someone crosses it.
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.5), new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      vec2 q = vUv;
      float deep = smoothstep(0.0, 0.6, 1.0 - abs(q.x - 0.5) * 2.0) * smoothstep(1.0, 0.15, q.y);
      vec3 c = vec3(1.0, 0.6, 0.3) * (0.08 + 0.45 * deep);
      float px = fract(uTime * 0.06) * 1.8 - 0.4;
      c *= 1.0 - 0.75 * smoothstep(0.1, 0.04, abs(q.x - px)) * step(q.y, 0.72);
      float inner = step(0.08, q.x) * step(q.x, 0.92) * step(q.y, 0.94);
      gl_FragColor = vec4(mix(vec3(0.02, 0.015, 0.012), c, inner), 1.0);
    }`,
  }));
  door.position.set(HALL.x1 - 1.4, 1.25, HALL.z + 0.03);
  scene.add(door);
  // A small lamp over the door.
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.18), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...linFit(0.9, 0.08, 75).map(v => v * 2.5) as Vec3) }));
  lamp.position.set(HALL.x1 - 1.4, 2.85, HALL.z + 0.06);
  scene.add(lamp);
  // A step under the door, and the warm light it throws on the pavement.
  const step = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.6), M.gable);
  step.position.set(HALL.x1 - 1.4, 0.08, HALL.z + 0.3);
  scene.add(step);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(4, 3).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`varying vec2 vUv; void main() { vec2 q = (vUv - vec2(0.5, 0.85)) * vec2(1.6, 1.4); gl_FragColor = vec4(vec3(1.0, 0.6, 0.3) * 0.05 * exp(-dot(q, q) * 3.0), 1.0); }`,
  }));
  pool.position.set(HALL.x1 - 1.4, 0.02, HALL.z + 1.5);
  scene.add(pool);
}

// Two already sit when the night starts.
sitters.push({ x: 3.2, seat: 3.2, up: 0, a: 1, state: 'sit', t: 40, lean: 0, ph: 1 }, { x: 4.7, seat: 4.7, up: 0, a: 1, state: 'sit', t: 70, lean: 0, ph: 3 });

// The tower clock: an open dial. Only the marks and the hands are lit; the stone shows between.
export const clockMat = new THREE.ShaderMaterial({
  uniforms: { uH: { value: 0 }, uM: { value: 0 } },
  transparent: true, depthWrite: false,
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
  uniform float uH, uM;
  varying vec2 vUv;
  float hand(vec2 p, float a, float len, float w, float aa) {
    vec2 d = vec2(sin(a), cos(a));
    float t = clamp(dot(p, d), -0.06, len);
    return smoothstep(w + aa, w - aa, length(p - d * t));
  }
  // A radial bar on the dial: k marks round, from r0 to r1, w wide.
  float bars(vec2 p, float k, float r0, float r1, float w, float aa) {
    float r = length(p), a = atan(p.x, p.y);
    float s = abs(fract(a / 6.2832 * k + 0.5) - 0.5) * 6.2832 / k * r;
    return smoothstep(w + aa, w - aa, s) * smoothstep(r0 - aa, r0 + aa, r) * smoothstep(r1 + aa, r1 - aa, r);
  }
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p), aa = fwidth(r) * 1.2;
    // Twelve bold bars; the quarters run longer.
    float ink = max(bars(p, 12.0, 0.66, 0.92, 0.05, aa), bars(p, 4.0, 0.5, 0.92, 0.06, aa));
    ink = max(ink, max(hand(p, uH, 0.5, 0.055, aa), hand(p, uM, 0.78, 0.035, aa)));
    ink = max(ink, smoothstep(0.07 + aa, 0.07 - aa, r));
    if (ink < 0.01) discard;
    gl_FragColor = vec4(vec3(1.0, 0.88, 0.62) * 2.2 * ink, ink);
  }`,
});
const clock = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), clockMat);
clock.position.set(TOWER.x, TOWER.clockY, TOWER.z + 0.03);
scene.add(clock);
setClock();

/* ---------- sky ---------- */
// Deep blue-black above; the glow of far towns along the horizon.
const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: {
    uZen: { value: new THREE.Vector3(...linFit(0.12, 0.03, 262)) },
    uHor: { value: new THREE.Vector3(...linFit(0.27, 0.04, 55)) },
    uHaze: U.uHaze,
  },
  vertexShader: /* glsl */`varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
  fragmentShader: /* glsl */`
  ${NOISE}
  uniform vec3 uZen, uHor, uHaze;
  varying vec3 vD;
  void main() {
    vec3 d = normalize(vD);
    float h = d.y;
    vec3 c = mix(uHor, uZen, smoothstep(-0.02, 0.45, h));
    c += uHor * 0.6 * exp(-max(h, 0.0) * 14.0);
    // Few stars: town glow washes most of them out.
    vec2 sp = vec2(atan(d.z, d.x) * 220.0, h * 260.0);
    vec2 cell = floor(sp);
    float r = hash12(cell);
    float star = step(0.996, r) * smoothstep(0.35, 0.0, length(fract(sp) - 0.5)) * smoothstep(0.05, 0.35, h);
    c += vec3(0.7, 0.75, 0.9) * star * (r - 0.996) * 40.0;
    c = mix(c, uHaze, smoothstep(0.02, -0.04, h));
    gl_FragColor = vec4(c, 1.0);
  }`,
}));
sky.frustumCulled = false;
sky.renderOrder = -1;
// ?day: a flat daylight view, only to tune the skyline's shapes.
export const DAY = QS.has('day');
if (DAY) {
  U.uSky.value.set(0.55, 0.62, 0.8);
  U.uGround.value.set(0.35, 0.33, 0.3);
  U.uHaze.value.set(0.62, 0.68, 0.78);
  sky.material.uniforms.uZen.value.set(0.18, 0.32, 0.7);
  sky.material.uniforms.uHor.value.set(0.55, 0.62, 0.75);
}
scene.add(sky);

/* ---------- the light shaft ---------- */
// Haze glows where the window light passes: a short ray march in a box.
const SHAFT: { lo: Vec3; hi: Vec3 } = { lo: [-11, 0.0, S.apZ], hi: [9, 2.4, 12] };
export const shaftMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uLo: { value: V3(SHAFT.lo) }, uHi: { value: V3(SHAFT.hi) }, uDens: { value: 0.0022 } },
  side: THREE.BackSide, depthTest: false, depthWrite: false, transparent: true,
  blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`
  ${LIGHT}
  ${NOISE}
  uniform vec3 uLo, uHi;
  uniform float uDens, uTime;
  varying vec3 vP;
  void main() {
    vec3 ro = cameraPosition, rd = normalize(vP - ro);
    vec3 t0 = (uLo - ro) / rd, t1 = (uHi - ro) / rd;
    vec3 tn = min(t0, t1), tf = max(t0, t1);
    float a = max(max(max(tn.x, tn.y), tn.z), 0.0), b = min(min(tf.x, tf.y), tf.z);
    if (b <= a) discard;
    float dt = (b - a) / 16.0;
    float t = a + dt * hash12(gl_FragCoord.xy);
    vec3 acc = vec3(0.0);
    for (int i = 0; i < 16; i++) {
      vec3 p = ro + rd * t;
      vec3 L = uLamp - p;
      float d2 = dot(L, L);
      // Forward scatter: the haze glows most toward the window.
      float mu = dot(rd, L * inversesqrt(d2));
      float g = 0.45;
      float ph = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5);
      float dens = 0.6 + 0.8 * fbm(p.xz * 0.6 + vec2(uTime * 0.05, p.y * 0.4));
      acc += uLampCol * uOut * apMask(p) * ph * dens / (d2 + 0.2);
      t += dt;
    }
    gl_FragColor = vec4(acc * dt * uDens, 1.0);
  }`,
});
{
  const s = new THREE.Vector3(...SHAFT.hi).sub(V3(SHAFT.lo));
  const m = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), shaftMat);
  m.position.set(...new THREE.Vector3(...SHAFT.hi).add(V3(SHAFT.lo)).multiplyScalar(0.5).toArray() as Vec3);
  m.renderOrder = 2;
  m.frustumCulled = false;
  scene.add(m);
}

export const puff = Array.from({ length: PUFFS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), T: 0, age: 1e9, life: 1, size: 0.1, seed: Math.random(), kind: 0 }));
const steamGeo = new THREE.InstancedBufferGeometry();
steamGeo.index = new THREE.PlaneGeometry(1, 1).index;
steamGeo.setAttribute('position', new THREE.PlaneGeometry(1, 1).getAttribute('position'));
export const aPos = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4);
export const aFade = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 2), 2);
steamGeo.setAttribute('aPos', aPos);
steamGeo.setAttribute('aFade', aFade);
steamGeo.instanceCount = PUFFS;
const steamMat = new THREE.ShaderMaterial({
  uniforms: U,
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: /* glsl */`
  attribute vec4 aPos;
  attribute vec2 aFade;
  varying vec3 vP;
  varying vec2 vUv, vF;
  void main() {
    vUv = position.xy + 0.5;
    vF = aFade;
    // Billboards face the lens.
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vP = aPos.xyz + (right * position.x + up * position.y) * aPos.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`,
  fragmentShader: /* glsl */`
  ${LIGHT}
  ${NOISE}
  uniform float uTime;
  varying vec3 vP;
  varying vec2 vUv, vF;
  void main() {
    vec2 q = vUv - 0.5;
    float r = length(q) * 2.0;
    float n = fbm(vUv * 3.0 + vF.y * 17.0 + uTime * 0.08);
    float a = smoothstep(1.0, 0.2, r) * smoothstep(0.25, 0.75, n) * vF.x;
    if (a < 0.003) discard;
    vec3 v = normalize(cameraPosition - vP);
    // Window light scatters forward through the steam.
    vec3 L = uLamp - vP;
    float d2 = dot(L, L);
    float mu = dot(v, -L * inversesqrt(d2));
    float g = 0.6;
    float ph = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5);
    // Inside the shack the tube lights the steam directly.
    float inside = step(vP.z, uApZ) * step(${S.x0.toFixed(2)}, vP.x) * step(vP.x, ${S.x1.toFixed(2)}) * step(vP.y, ${S.top.toFixed(2)}) * step(${S.z0.toFixed(2)}, vP.z);
    // A floor on the phase keeps side-lit steam from going grey.
    vec3 c = uLampCol * mix(uOut * 0.22 * apMask(vP), 0.6, inside) * (0.5 + ph) * 0.12 / (d2 + 0.3);
    // The tube under the awning lights steam as it rolls out.
    vec3 Ls = uStrip - vP;
    c += uStripCol * (1.0 - inside) * 0.25 / (dot(Ls, Ls) + 0.15);
    vec3 Ln = neonPt(vP) - vP;
    float dn2 = dot(Ln, Ln);
    float mun = dot(v, -Ln * inversesqrt(dn2));
    float phn = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mun, 1.5);
    c += uNeonCol * phn * 0.03 / (dn2 + 0.3);
    c += uSky * 4.0 + uHaze * 0.4;
    c = haze(c, vP);
    gl_FragColor = vec4(c * a, a);
  }`,
});
const steam = new THREE.Mesh(steamGeo, steamMat);
steam.frustumCulled = false;
steam.renderOrder = 3;
scene.add(steam);
export let wind = 0.3;
game.puffCap = PUFFS;
export const ROOF = S.top - 0.1, HEADER = S.ap[3] - 0.05;

/* ---------- neon script ---------- */
// The owners' names, bent in glass tube across the roof box.
// Two lines, as on the old signs: FRITUUR in tube capitals, the owners in script.
export const SIGN = { top: 'FRITUUR', name: 'Bij Bruno en Anja', x: -0.45, y: S.top + 0.43, z: 1.152, w: 3.5, h: 0.62 };
export const signCanvas = document.createElement('canvas');
signCanvas.width = 2048;
signCanvas.height = 364;
export const signTex = new THREE.CanvasTexture(signCanvas);
signTex.anisotropy = 4;
export const signMat = new THREE.ShaderMaterial({
  uniforms: { tSign: { value: signTex }, uCol: { value: new THREE.Vector3(1, 0.2, 0.2) }, uOn: { value: 1 }, uStyle: { value: 0 }, uTime: U.uTime },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
  uniform sampler2D tSign;
  uniform vec3 uCol;
  uniform float uOn, uStyle, uTime;
  varying vec2 vUv;
  void main() {
    float core = texture2D(tSign, vUv).r;
    vec3 c;
    if (uStyle < 0.5) {
      float g1 = textureLod(tSign, vUv, 3.0).r, g2 = textureLod(tSign, vUv, 5.0).r;
      // Neon: a white-hot core in the tube, the gas colour round it, a halo on the box.
      c = uCol * (core * 2.4 + g1 * 1.3 + g2 * 0.9) + vec3(1.0, 0.95, 0.9) * pow(core, 3.0) * 1.4;
    } else {
      // A panel: a frame, a field, painted letters.
      vec2 q = abs(vUv - 0.5) * 2.0;
      float field = step(q.x, 0.985) * step(q.y, 0.93);
      vec3 paint = mix(vec3(0.93, 0.88, 0.76), vec3(0.62, 0.06, 0.04), smoothstep(0.35, 0.6, core));
      if (uStyle < 1.5) {
        // Lit board: three gooseneck lamps below throw cones up the face; the top falls dark.
        float lit = 0.0;
        for (int i = 0; i < 3; i++) {
          vec2 d = vec2((vUv.x - (0.17 + 0.33 * float(i))) * 3.5, vUv.y + 0.08);
          lit += exp(-d.x * d.x / (0.03 + d.y * 0.45)) * 1.4 / (0.2 + d.y * 4.5);
        }
        c = paint * field * (lit + 0.02) * vec3(1.0, 0.84, 0.62) * 0.45;
      } else {
        // Lightbox: tubes behind the plastic give soft bands; the plastic glows evenly between.
        float tubes = 0.8 + 0.12 * cos(vUv.y * 6.2832 * 2.0) + 0.04 * step(0.995, fract(sin(floor(uTime * 6.0)) * 437.5));
        c = mix(vec3(0.98, 0.96, 0.88), vec3(0.7, 0.05, 0.03), smoothstep(0.35, 0.6, core)) * field * tubes * 1.6;
      }
      c = mix(vec3(0.015), c, field);
    }
    gl_FragColor = vec4(c * uOn, 1.0);
  }`,
});
{
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.w, SIGN.h), signMat);
  m.position.set(SIGN.x, SIGN.y, SIGN.z);
  m.renderOrder = 2;
  shack.add(m);
}
// The lit board's lamps: three goosenecks on the box's lower lip, heads turned up at the face.
export const signLamps = new THREE.Group();
{
  const arm = new THREE.MeshBasicMaterial({ color: 0x0c0d10 });
  const head = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(4, 3.2, 2.2) });
  for (let i = 0; i < 3; i++) {
    const x = SIGN.x - SIGN.w / 2 + SIGN.w * (0.17 + 0.33 * i);
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.3), arm);
    a.position.set(x, SIGN.y - SIGN.h / 2 - 0.04, SIGN.z + 0.15);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.06), head);
    h.position.set(x, SIGN.y - SIGN.h / 2 - 0.02, SIGN.z + 0.3);
    signLamps.add(a, h);
  }
  signLamps.visible = false;
  shack.add(signLamps);
}

export const rainGeo = new THREE.InstancedBufferGeometry();
{
  const q = new THREE.PlaneGeometry(1, 1);
  rainGeo.index = q.index;
  rainGeo.setAttribute('position', q.getAttribute('position'));
  const seeds = new Float32Array(RAIN_N * 3);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  rainGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 3));
  rainGeo.instanceCount = 0;
}
export const rainMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uFall: { value: 8 }, uLen: { value: 0.4 }, uDrift: { value: 0 }, uRainA: { value: 1 }, uPx: { value: 400 } },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`
  ${LIGHT}
  attribute vec3 aSeed;
  uniform float uTime, uFall, uLen, uDrift, uRainA, uPx;
  varying vec3 vC;
  varying vec2 vUv;
  void main() {
    // The rain fills the view: dense near the lens, thinning out to the far side.
    float sy = 14.0;
    float z = 13.5 - 58.0 * aSeed.z * aSeed.z;
    // The band of drops widens with depth, as the view does.
    float span = 4.0 + 2.0 * (cameraPosition.z - z);
    vec3 c = vec3(0.0, mod(aSeed.y * sy - uTime * uFall, sy), z);
    c.x = cameraPosition.x + (fract(aSeed.x + uTime * uDrift / span) - 0.5) * span;
    vUv = position.xy + 0.5;
    // No rain inside the shack or the seating room.
    bool roof = c.x > ${S.x0.toFixed(2)} && c.x < ${A.x1.toFixed(2)} && c.z > ${S.z0.toFixed(2)} && c.z < 1.25 && c.y < ${S.top.toFixed(2)};
    vec3 vel = normalize(vec3(uDrift, -uFall, 0.0));
    vec3 side = normalize(cross(vel, normalize(cameraPosition - c)));
    // At least one pixel wide, so far streaks do not break into dashes.
    float wide = max(0.012, 1.3 * length(cameraPosition - c) / uPx);
    vec3 w = c + vel * position.y * uLen + side * position.x * wide;
    // The light that reaches this drop.
    vec3 L = uLamp - c;
    vec3 li = uLampCol * apMask(c) * uOut / (dot(L, L) + 0.3);
    vec3 Ln = neonPt(c) - c;
    li += uNeonCol / (dot(Ln, Ln) + 0.1);
    li += uStripCol * step(uApZ, c.z) * 0.6 / (dot(uStrip - c, uStrip - c) + 0.2);
    li += uAnnexCol * step(uAnnexP.z, c.z) * 0.4 / (dot(uAnnexP - c, uAnnexP - c) + 0.5);
    li += veh(c, uVeh0) + veh(c, uVeh1);
    float far = exp(-length(cameraPosition - c) / 22.0);
    vC = (li * 0.25 + uSky * 1.0) * uRainA * 0.018 / wide * (0.25 + 0.75 * far);
    gl_Position = roof ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(w, 1.0);
  }`,
  fragmentShader: /* glsl */`
  varying vec3 vC;
  varying vec2 vUv;
  void main() {
    // MSAA samples a thin quad outside its edge; a negative fade then darkens.
    vec2 uv = clamp(vUv, 0.0, 1.0);
    float a = (1.0 - abs(uv.x * 2.0 - 1.0)) * smoothstep(0.0, 0.3, uv.y) * (1.0 - smoothstep(0.6, 1.0, uv.y));
    // A bad light value must not reach the half-float target.
    vec3 c = clamp(vC, 0.0, 3.0);
    if (c != c) c = vec3(0.0);
    gl_FragColor = vec4(c * a, 1.0);
  }`,
});
export const rain = new THREE.Mesh(rainGeo, rainMat);
rain.frustumCulled = false;
rain.renderOrder = 4;
scene.add(rain);
// Rain curtains: soft sheets of falling rain at several depths, lit where the lamps reach.
// Near ones carry fine streaks; far ones only a moving veil. Together they give the rain volume.
export const curtainMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uRainK: { value: 0 }, uFall: rainMat.uniforms.uFall },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`
  ${LIGHT}
  ${NOISE}
  uniform float uRainK, uFall, uTime;
  varying vec3 vP;
  void main() {
    if (uRainK < 0.01) discard;
    float dist = length(vP - cameraPosition);
    // Streaks: thin, long, falling; finer with distance until they blur to a veil.
    float fine = smoothstep(40.0, 8.0, dist);
    float st = vnoise(vec2(vP.x * 22.0 + vP.z * 3.0, vP.y * 0.5 + uTime * uFall * 0.5));
    st = mix(0.35, pow(st, 7.0) * 3.0, fine);
    // Gusty sheets drift through: the density swells and thins.
    float sheet = smoothstep(0.3, 0.75, fbm(vec2(vP.x * 0.06 + uTime * 0.08 + vP.z * 0.02, vP.y * 0.05 + uTime * 0.02)));
    // Light that reaches the curtain: the window, the neon, the sky.
    vec3 L = uLamp - vP;
    vec3 li = uLampCol * apMask(vP) * uOut / (dot(L, L) + 0.6);
    vec3 Ln = neonPt(vP) - vP;
    li += uNeonCol / (dot(Ln, Ln) + 0.4);
    vec3 c = (li * 0.012 + uHaze * 0.35 + uSky * 0.6) * st * (0.35 + 0.65 * sheet);
    // Fade at the top and bottom, and near the lens.
    c *= smoothstep(0.0, 1.5, vP.y) * smoothstep(14.0, 6.0, vP.y) * smoothstep(1.0, 4.0, dist) * uRainK;
    gl_FragColor = vec4(clamp(c, 0.0, 0.5), 1.0);
  }`,
});
export const curtains = new THREE.Group();
for (const z of [9.0, 4.5, -2.5, -9.0, -18.0, -32.0, -50.0]) {
  const w = 30 + (16 - z) * 1.3;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 14), curtainMat);
  m.position.set(-1, 7, z);
  m.renderOrder = 4;
  curtains.add(m);
}
curtains.visible = false;
scene.add(curtains);
export const HAZE0 = U.uHaze.value.clone();

// kind 0: on foot; 1: on a bike; 2: a parked bike; 3: staff inside; 4: smoking;
// 5: a dog; 6: on a motorbike; 7: a parked motorbike; 8: a car; 9: a parked car.
// A kind plus 0.2 carries an umbrella.
const figQuad = new THREE.PlaneGeometry(2, 2.1).translate(0, 1.05, 0);
const figGeo = new THREE.InstancedBufferGeometry();
figGeo.index = figQuad.index;
figGeo.setAttribute('position', figQuad.getAttribute('position'));
export const fPos = new THREE.InstancedBufferAttribute(new Float32Array(FIGS * ECHO * 4), 4);
export const fPose = new THREE.InstancedBufferAttribute(new Float32Array(FIGS * ECHO * 4), 4);
figGeo.setAttribute('aPos', fPos);
figGeo.setAttribute('aPose', fPose);
export const fGait = new THREE.InstancedBufferAttribute(new Float32Array(FIGS * ECHO), 1);
figGeo.setAttribute('aGait', fGait);
export const fScale = new THREE.InstancedBufferAttribute(new Float32Array(FIGS * ECHO).fill(1), 1);
export const fVar = new THREE.InstancedBufferAttribute(new Float32Array(FIGS * ECHO * 3), 3);
figGeo.setAttribute('aVar', fVar);
figGeo.setAttribute('aScale', fScale);
figGeo.instanceCount = FIGS * ECHO;
const figMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uStyle: { value: 0 }, uPass: { value: 1 } },
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: /* glsl */`
  attribute vec4 aPos;
  attribute vec4 aPose;
  attribute float aGait;
  attribute float aScale;
  attribute vec3 aVar;
  uniform float uPass;
  varying vec3 vVar;
  varying vec3 vP;
  varying vec2 vQ;
  varying vec4 vPose;
  varying float vA, vGait;
  void main() {
    vPose = aPose;
    vA = aPos.w;
    vGait = aGait;
    vVar = aVar;
    // Mirror the shape to face the way it moves.
    // The bus stands taller than the quad: it stretches up as well.
    float sy = abs(aPose.x - 11.0) < 0.5 ? 1.55 : 1.0;
    vQ = vec2(position.x * aScale * aPose.z, position.y * sy);
    // Upright billboards: they turn to the lens round the vertical only.
    vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
    vP = aPos.xyz + right * position.x * aScale + vec3(0.0, position.y * sy, 0.0);
    // Three passes: staff, then those behind the window line, before the light and steam.
    // Everyone nearer than the window line draws after them.
    bool staff = aPose.x > 2.5 && aPose.x < 3.5;
    bool back = aPos.z < 1.5;
    bool mine = uPass < 0.5 ? staff : uPass > 1.5 ? !staff && back : !staff && !back;
    gl_Position = aPos.w > 0.001 && mine ? projectionMatrix * viewMatrix * vec4(vP, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  }`,
  fragmentShader: /* glsl */`
  ${LIGHT}
  uniform float uStyle, uTime;
  varying vec3 vVar;
  varying vec3 vP;
  varying vec2 vQ;
  varying vec4 vPose;
  varying float vA, vGait;
  ${FIG_GLSL}
  void main() {
    if (vA < 0.001) discard;
    // The sky's glow on outlines, as a neutral grey: no blue cast on the people.
    vec3 skyN = vec3(dot(uSky, vec3(0.333))) * vec3(1.0, 0.94, 0.88);
    float kind = floor(vPose.x + 0.05);
    float umb = step(0.1, vPose.x - kind);
    int k = int(kind + 0.5);
    float ph = vPose.y, extra = vPose.w, style = uStyle;
    vec2 p = vQ, hand = vec2(0.27, 1.1);
    float d = 1e3, glass = 0.0, busWin = 0.0, busSign = 0.0;
    bool smoker = k == 4;
    float build = vVar.x, pose = vVar.y, seed = vVar.z;
    // kind 10: someone up to no good, in a long coat and a hat.
    if (k == 10 && build < 0.5) build = 5.0;
    if (k == 3) build = 9.0;
    if (k == 0 || k == 3 || k == 4 || k == 10) {
      float hold = umb > 0.5 ? 2.0 : (smoker || k == 10 ? 0.0 : extra);
      d = style > 1.5 ? pillar(p, ph, vGait) : walker(p, ph, vGait, hold, smoker ? extra : -1.0, build, pose, uTime, seed, hand);
      if (style > 1.5) hand = vec2(0.24, smoker ? mix(1.1, 1.5, extra) : 1.1);
      if (umb > 0.5) d = min(d, umbrella(p, hand, 0.1 + 0.12 * vGait));
    }
    if (k == 1 || k == 2) d = bike(p);
    if (k == 1) d = min(d, style > 1.5 ? pillar(p - vec2(0.05, 0.5), ph, 0.0) : rider(p, ph, hand));
    if (k == 5) d = mutt(p, ph, vGait);
    if (k == 13) {
      int th = int(extra + 0.5);
      if (th == 0) {
        // A boombox, thumping on the beat: two speakers and a carry handle.
        vec2 b = p - vec2(0.0, 0.12 + 0.012 * abs(sin(uTime * 6.6)));
        d = rbox(b, vec2(0.0), vec2(0.22, 0.1), 0.02);
        d = min(d, max(abs(length(b - vec2(0.0, 0.08)) - 0.16) - 0.012, 0.18 - b.y));
        d = max(d, -(abs(length(b - vec2(-0.12, 0.0)) - 0.055) - 0.008));
        d = max(d, -(abs(length(b - vec2(0.12, 0.0)) - 0.055) - 0.008));
      } else if (th == 1) {
        // A crushed can, spinning after each kick.
        vec2 cn = mat2(cos(ph), sin(ph), -sin(ph), cos(ph)) * (p - vec2(0.0, 0.04));
        d = rbox(cn, vec2(0.0), vec2(0.055, 0.032), 0.008);
      } else {
        // A shopping trolley with a friend inside, both arms up.
        vec2 q = vec2(p.x - (p.y - 0.7) * 0.12, p.y);
        float bask = rbox(q, vec2(0.0, 0.72), vec2(0.42, 0.28), 0.02);
        d = max(bask, -rbox(q, vec2(0.0, 0.74), vec2(0.38, 0.24), 0.01) + 0.0);
        d = min(d, min(cap(p, vec2(-0.38, 0.44), vec2(-0.33, 0.1), 0.015), cap(p, vec2(0.38, 0.44), vec2(0.33, 0.1), 0.015)));
        d = min(d, min(cap(p, vec2(-0.36, 0.1), vec2(0.36, 0.1), 0.015), min(length(p - vec2(-0.33, 0.06)) - 0.06, length(p - vec2(0.33, 0.06)) - 0.06)));
        d = min(d, cap(p, vec2(-0.48, 0.98), vec2(-0.64, 1.04), 0.02));
        float rider = smin(length(p - vec2(0.05, 1.33)) - 0.1, taper(p, vec2(0.0, 0.85), vec2(0.04, 1.2), 0.15, 0.14), 0.05);
        rider = min(rider, cap(p, vec2(-0.02, 1.15), vec2(-0.15, 1.52 + 0.05 * sin(uTime * 7.0)), 0.04));
        rider = min(rider, cap(p, vec2(0.1, 1.15), vec2(0.26, 1.52 + 0.05 * sin(uTime * 7.0 + 2.0)), 0.04));
        d = min(d, max(rider, -bask + 0.0) < 0.0 ? rider : min(rider, d));
      }
    }
    // The deal: a small paper packet, held where everyone can see it.
    float pack = (k == 10 && extra > 0.5) ? rbox(p, hand + vec2(0.05, 0.03), vec2(0.1, 0.07), 0.02) : 1e3;
    d = min(d, pack);
    if (k == 6 || k == 7) {
      // A wheelie: the bike tips back on its rear wheel.
      vec2 mp = p;
      if (k == 6 && extra > 0.01) { float wa = -extra * 0.45; vec2 c0 = vec2(-0.72, 0.05); mp = mat2(cos(wa), sin(wa), -sin(wa), cos(wa)) * (p - c0) + c0; }
      d = moto(mp);
      if (k == 6) d = min(d, motoRider(mp));
    }
    if (k == 8 || k == 9) d = car(p, glass);
    if (k == 11) d = bus(p, busWin, busSign);
    // A paper cone, held out at the hand.
    float cone = (k == 0 && extra > 0.5 && umb < 0.5) ? taper(p, hand + vec2(0.01, -0.02), hand + vec2(0.05, 0.15), 0.012, 0.055) : 1e3;
    float aa = max(fwidth(d), 0.004);
    // Light on the figure: back from the window, front from the neon and the strip.
    vec3 L = uLamp - vP;
    float inside = step(vP.z, uApZ);
    vec3 back = uLampCol * mix(apMask(vP) * uOut, 1.0, inside) / (dot(L, L) + 0.3);
    vec3 Ln = neonPt(vP) - vP;
    vec3 front = (uNeonCol / (dot(Ln, Ln) + 0.1) + uStripCol * 0.4 / (dot(uStrip - vP, uStrip - vP) + 0.2)) * (1.0 - inside);
    front += veh(vP, uVeh0) * 0.3 + veh(vP, uVeh1) * 0.3 + busLight(vP, vec3(0.0, 0.0, 1.0)) * 0.4;
    float fall = smoothstep(0.6, 1.7, p.y);
    float a;
    vec3 c;
    if (style < 0.5) {
      // Ink: a filled shape, dark outside with a thin rim; soft and lamp-lit inside.
      // Echoes are softer: they are the smear of a long shutter.
      float soft = (k == 3 ? 0.016 : 0.012) + (1.0 - min(vA * 2.0, 1.0)) * 0.05;
      a = smoothstep(aa + soft, -aa - soft, min(d, cone));
      float rim = smoothstep(-0.05, 0.0, d);
      // Away from the lamps, the sky glow still draws the outline.
      c = mix(vec3(0.004) + front * (0.05 + 0.2 * rim) + back * rim * 0.09 + skyN * 9.0 * rim, back * (0.02 + 0.06 * fall), inside);
    } else if (style < 1.5) {
      // Line: one bright contour, as if drawn in light; a faint fill keeps it solid.
      float line = smoothstep(aa * 1.5, 0.0, abs(d) - 0.011);
      float fill = smoothstep(aa, -aa, d) * 0.35;
      a = max(line, fill);
      vec3 ink = back * mix(0.05, 0.03, inside) + front * 0.25 + skyN * 4.0 + vec3(0.02);
      c = mix(vec3(0.004), ink, line / max(a, 1e-3));
    } else {
      // Haze: an out-of-focus shape; light from behind bleeds round the edge.
      a = smoothstep(0.08, -0.06, d) * 0.95;
      float edge = smoothstep(-0.14, 0.06, d);
      c = mix(vec3(0.004) + back * edge * 0.14 + front * (0.04 + 0.15 * edge) + skyN * 4.0 * edge, back * (0.02 + 0.05 * fall), inside);
    }
    if (cone < 0.0) { c = back * 0.05 + front * 0.2 + uSky; a = max(a, smoothstep(aa, -aa, cone)); }
    // Staff: a white apron front catches the lamp.
    if (k == 3) {
      float apron = smoothstep(0.55, 0.6, p.y) * smoothstep(1.38, 1.33, p.y) * smoothstep(-0.1, -0.04, p.x) * step(d, 0.0);
      c = mix(c, back * 0.16, apron * inside);
    }
    // The packet shines like contraband in a cartoon.
    if (pack < 0.02) {
      float pk = smoothstep(0.01, -0.01, pack);
      c = mix(c, vec3(0.75, 0.6, 0.35) * (back * 0.08 + front * 0.4 + 0.08), pk);
      a = max(a, pk);
      c += vec3(1.0, 0.95, 0.8) * exp(-dot(p - hand - vec2(0.09, 0.07), p - hand - vec2(0.09, 0.07)) / 0.0006) * (1.0 + sin(uTime * 9.0)) * 3.0;
    }
    // Dark glasses at night: a glint on the shady face.
    if (k == 10) {
      vec2 g = vec2(0.13, 1.645);
      float gl = exp(-dot(p - g, p - g) / 0.0004) * (0.6 + 0.4 * sin(uTime * 3.0 + seed * 7.0));
      c += vec3(1.0) * gl * 2.0;
      a = max(a, gl);
    }
    // The bus keeps the ink look: a dark shape, dim warm windows, a small amber sign.
    if (k == 11) {
      float bay = fract((p.x + 5.5) / 1.45);
      float pax = step(0.6, fract(sin(floor((p.x + 5.5) / 1.45) * 12.9 + seed * 7.0) * 437.5))
                * smoothstep(0.2, 0.14, length(vec2(bay * 1.45 - 0.7, p.y - 1.75) / vec2(0.9, 1.2)));
      c = mix(c, vec3(1.0, 0.8, 0.55) * 0.12 * (1.0 - 0.85 * pax) + uSky * 6.0, busWin);
      c += vec3(1.0, 0.55, 0.1) * 0.6 * busSign;
      a = max(a, step(d, 0.0)) * mix(1.0, 0.7, busWin);
    }
    // A car's glass holds a little sky.
    c += (uSky * 14.0 + back * 0.02) * glass;
    // The ember glows hot, brighter on each draw.
    float ember = smoker ? exp(-dot(p - hand, p - hand) / 0.0008) : 0.0;
    c += vec3(1.0, 0.32, 0.06) * ember * (1.5 + 10.0 * extra);
    // Lamps on the move: white at the front, red at the back. Parked ones are dark.
    bool moving = k == 1 || k == 6 || k == 8 || k == 11;
    vec2 head = k == 1 ? vec2(0.5, 0.9) : k == 6 ? vec2(0.82, 0.84) : k == 11 ? vec2(5.88, 0.8) : vec2(2.08, 0.66);
    vec2 tail = k == 6 ? vec2(-0.82, 0.78) : k == 11 ? vec2(-5.88, 0.85) : vec2(-2.08, 0.7);
    float hl = moving ? exp(-dot(p - head, p - head) / (k == 8 || k == 11 ? 0.005 : 0.0015)) : 0.0;
    float tl = (k == 6 || k == 8 || k == 11) ? exp(-dot(p - tail, p - tail) / 0.0025) : 0.0;
    c += vec3(1.0, 0.95, 0.85) * hl * 7.0 + vec3(1.0, 0.05, 0.03) * tl * 3.0;
    a = max(a, max(max(ember, hl), tl) * 0.9);
    if (a < 0.002) discard;
    c = haze(c, vP);
    gl_FragColor = vec4(c * a * vA, a * vA);
  }`,
});
const figs = new THREE.Mesh(figGeo, figMat);
figs.frustumCulled = false;
// After the steam (3) and the rain (4): the queue stands in front of the window's steam.
figs.renderOrder = 5;
scene.add(figs);
// The staff draw first, so the steam inside the shack lies over them.
const figsIn = new THREE.Mesh(figGeo, new THREE.ShaderMaterial({
  uniforms: { ...figMat.uniforms, uPass: { value: 0 } },
  vertexShader: figMat.vertexShader, fragmentShader: figMat.fragmentShader,
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
}));
figsIn.frustumCulled = false;
figsIn.renderOrder = 2;
scene.add(figsIn);
// The back pass: the hall's smokers and far walkers sit under the window's light and haze.
const figsBack = new THREE.Mesh(figGeo, new THREE.ShaderMaterial({
  uniforms: { ...figMat.uniforms, uPass: { value: 2 } },
  vertexShader: figMat.vertexShader, fragmentShader: figMat.fragmentShader,
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
}));
figsBack.frustumCulled = false;
figsBack.renderOrder = 1.5;
scene.add(figsBack);

// Long shadows: the window light throws each figure out across the cobbles.
const shQuad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0);
const shGeo = new THREE.InstancedBufferGeometry();
shGeo.index = shQuad.index;
shGeo.setAttribute('position', shQuad.getAttribute('position'));
export const sAttr = new THREE.InstancedBufferAttribute(new Float32Array(FIGS * 4), 4);
export const sAttr2 = new THREE.InstancedBufferAttribute(new Float32Array(FIGS * 2), 2);
shGeo.setAttribute('aS', sAttr);
shGeo.setAttribute('aS2', sAttr2);
shGeo.instanceCount = FIGS;
const shMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: /* glsl */`
  attribute vec4 aS;   // foot x, foot z, angle, length
  attribute vec2 aS2;  // strength, unused
  varying vec2 vUv;
  varying float vK;
  void main() {
    vUv = vec2(position.x, position.z);
    vK = aS2.x;
    float c = cos(aS.z), s = sin(aS.z);
    // Narrow at the feet, wider at the head.
    vec2 q = vec2(position.x * aS.w, position.z * mix(0.32, 0.6, position.x));
    vec3 w = vec3(aS.x + q.x * c - q.y * s, 0.01, aS.y + q.x * s + q.y * c);
    gl_Position = vK > 0.001 ? projectionMatrix * viewMatrix * vec4(w, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  }`,
  fragmentShader: /* glsl */`
  varying vec2 vUv;
  varying float vK;
  void main() {
    float a = vK * smoothstep(0.5, 0.15, abs(vUv.y)) * (1.0 - 0.7 * vUv.x) * smoothstep(0.0, 0.05, vUv.x);
    gl_FragColor = vec4(0.0, 0.0, 0.0, a);
  }`,
});
const shadows = new THREE.Mesh(shGeo, shMat);
shadows.frustumCulled = false;
shadows.renderOrder = 1;
scene.add(shadows);

// Where people stand: at the window and round the standing table.
export const QUEUE: QueueSpot[] = [-1.6, -0.55, 0.45].map(x => ({ x, z: 2.0, who: null }));
export let traffic = true;
// A shady deal by the side of the kiosk, played for laughs:
// a long coat and a hat glance left, right, left; a packet changes hands; both bolt.
game.dealIn = 30 + rnd() * 30;
// The village youth. One scene at a time, chosen at random:
// a brommer gang, a boombox at the table, a can kicked across, the rack as a bench,
// a trolley ride, a couple in the hall door.
game.youthIn = 8 + rnd() * 8;
// The two in the shack: one minds the fryer, one serves.
export const staff = [
  person({ kind: 3, x: -1.0, z: -0.3, y: S.floor, alpha: 1, speed: 1.6, state: 'work', build: 9 }),
  person({ kind: 3, x: 0.6, z: -0.3, y: S.floor, alpha: 1, speed: 1.6, state: 'work', build: 9 }),
];
// The first frame already has life: one at the window, one at the table.
{
  const f = person({ kind: 0, x: QUEUE[1].x, z: QUEUE[1].z, alpha: 1, state: 'wait', t: 5, spot: QUEUE[1], face: 1 });
  QUEUE[1].who = f;
  lightUp(person({ x: TABLE.x - 0.45, z: TABLE.z, alpha: 1, state: 'smoke', face: 1 }), 30);
  // Two stand outside the parish hall door for a smoke, all night.
  lightUp(person({ x: HALL.x1 - 2.6, z: HALL.z + 0.8, alpha: 1, state: 'party', face: 1 }), 1e9);
  person({ kind: 0, x: HALL.x1 - 0.2, z: HALL.z + 1.0, alpha: 1, state: 'party', t: 1e9, face: -1 });
  // Two bikes already stand at the rack, left from earlier.
  for (const i of [0, 3]) RACK[i].bike = person({ kind: 2, x: RACK[i].x, z: RACK[i].z, face: i ? -1 : 1, alpha: 1, state: 'parked', left: true });
}

export const MOTH_LIGHTS = [
  [-1.8, S.neonA[1], 1.45], [0.2, S.neonA[1], 1.45], [2.1, S.neonA[1], 1.45],
  [0.95, S.top + 1.4, 1.2], [S.lamp[0], S.strip[1] + 0.05, 1.5], [(A.x0 + A.x1) / 2, A.topL + 0.32, 1.2],
];
export const moths = Array.from({ length: MOTHS }, (_, i) => ({ to: i % MOTH_LIGHTS.length, from: i % MOTH_LIGHTS.length, mix: 1, a: rnd() * 6.3, w: 3 + rnd() * 4, r0: 0.15 + rnd() * 0.3, ph: rnd() * 9, dart: 0, next: 4 + rnd() * 10, p: new THREE.Vector3(), flap: rnd() * 6 }));
const mothGeo = new THREE.InstancedBufferGeometry();
{
  const q = new THREE.PlaneGeometry(1, 1);
  mothGeo.index = q.index;
  mothGeo.setAttribute('position', q.getAttribute('position'));
}
export const mothPos = new THREE.InstancedBufferAttribute(new Float32Array(MOTHS * 4), 4);
mothGeo.setAttribute('aM', mothPos);
mothGeo.instanceCount = MOTHS;
const mothMat = new THREE.ShaderMaterial({
  uniforms: U,
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: /* glsl */`
  ${LIGHT}
  attribute vec4 aM;
  varying vec2 vUv;
  varying float vFlap;
  varying vec3 vC;
  void main() {
    vUv = position.xy;
    vFlap = aM.w;
    // Moths are tiny: 7 cm across, drawn a little larger so they read.
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 w = aM.xyz + (right * position.x + up * position.y) * 0.07;
    // Lit by what they circle: the neon, the strip, the window.
    vec3 Ln = neonPt(aM.xyz) - aM.xyz;
    vec3 L = uLamp - aM.xyz;
    vC = uNeonCol * 0.25 / (dot(Ln, Ln) + 0.04) + uLampCol * apMask(aM.xyz) * uOut * 0.05 / (dot(L, L) + 0.3)
       + uStripCol * 0.3 / (dot(uStrip - aM.xyz, uStrip - aM.xyz) + 0.05) + vec3(0.02);
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }`,
  fragmentShader: /* glsl */`
  varying vec2 vUv;
  varying float vFlap;
  varying vec3 vC;
  void main() {
    vec2 p = vUv;
    // Two wings that open and close; a thin body between them.
    float open = 0.25 + 0.75 * abs(sin(vFlap));
    vec2 l = vec2(abs(p.x), p.y);
    float wing = length((l - vec2(0.18 * open, 0.02)) / vec2(0.2 * open + 0.02, 0.14)) - 1.0;
    float body = length(p / vec2(0.04, 0.16)) - 1.0;
    float a = smoothstep(0.15, -0.15, min(wing, body));
    if (a < 0.01) discard;
    // Wing dust catches the light and sparkles a little.
    vec3 c = vC * (0.6 + 0.6 * smoothstep(0.0, -0.6, wing));
    gl_FragColor = vec4(c * a, a);
  }`,
});
const mothMesh = new THREE.Mesh(mothGeo, mothMat);
mothMesh.frustumCulled = false;
mothMesh.renderOrder = 5;
scene.add(mothMesh);
export let mothsOn = true;

/* ---------- the cone ---------- */
// A paper cone on the outside ledge: the fries go in, a dollop of sauce drops on top,
// and the customer at the window takes it.
export const CONE_AT = new THREE.Vector3(0.35, 1.08, S.apZ + 0.15);
export const coneG = new THREE.Group();
coneG.position.copy(CONE_AT);
coneG.visible = false;
shack.add(coneG);
const paperMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: VS,
  fragmentShader: /* glsl */`
  ${LIGHT}
  varying vec3 vP, vN;
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vP);
    // White paper with a red band, as on the old cones.
    float band = step(0.5, fract((vP.y - ${CONE_AT.y.toFixed(2)}) * 22.0));
    vec3 alb = mix(vec3(0.85, 0.83, 0.78), vec3(0.6, 0.06, 0.04), band * 0.6);
    gl_FragColor = vec4(shade(vP, n, v, alb, 0.0, 0.0) + alb * 0.06, 1.0);
  }`,
});
{
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 14, 1, true).rotateX(Math.PI), paperMat);
  cone.position.y = 0.12;
  coneG.add(cone);
}
export const coneFries = new THREE.Group();
coneG.add(coneFries);
const fryStick = surface({ alb: linFit(0.78, 0.13, 78) });
for (let i = 0; i < 9; i++) {
  const st = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.12, 0.014), fryStick);
  st.position.set((rnd() - 0.5) * 0.09, 0.26 + rnd() * 0.04, (rnd() - 0.5) * 0.05);
  st.rotation.set((rnd() - 0.5) * 0.5, rnd() * 3, (rnd() - 0.5) * 0.5);
  coneFries.add(st);
}
export const dollopMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uSauce: { value: new THREE.Vector3(1, 1, 1) } },
  vertexShader: VS,
  fragmentShader: /* glsl */`
  ${LIGHT}
  uniform vec3 uSauce;
  varying vec3 vP, vN;
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vP);
    vec3 c = shade(vP, n, v, uSauce, 0.0, 0.0) + uSauce * 0.05;
    // A wet highlight from the strip light above.
    vec3 h = normalize(normalize(uStrip - vP) + v);
    c += uStripCol * pow(max(dot(n, h), 0.0), 40.0) * 0.6;
    gl_FragColor = vec4(c, 1.0);
  }`,
});
export const dollop = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), dollopMat);
coneG.add(dollop);

export const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
// Depth for the rim light: near edges against far ground or sky.
rt.depthTexture = new THREE.DepthTexture(1, 1);
export const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
// A guard before the bloom: a stray bright or broken pixel must not flash the frame.
// The same pass draws a soft toon rim where a near object meets the far night behind it.
export const guard = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uPx: { value: new THREE.Vector2(1, 1) }, uRim: { value: 0.035 } },
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
  uniform sampler2D tDiffuse, tDepth;
  uniform vec2 uPx;
  uniform float uRim;
  varying vec2 vUv;
  float lin(vec2 uv) { float z = texture2D(tDepth, uv).r * 2.0 - 1.0; return 240.0 / (1200.1 - z * 1199.9); }
  void main() {
    vec3 c = texture2D(tDiffuse, vUv).rgb;
    if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
    float z = lin(vUv);
    if (z < 30.0) {
      // Look a few pixels up and to the sides: a much farther depth there marks a silhouette.
      float e = 0.0;
      for (int i = 0; i < 6; i++) {
        float a = 0.6 + float(i) * 0.38;
        vec2 o = vec2(cos(a) * 1.6, sin(a)) * uPx * 2.5;
        e = max(e, smoothstep(1.25, 2.2, lin(vUv + o) / z));
      }
      // Flat, faint, warm: a toon edge, not a glow.
      c += vec3(1.0, 0.86, 0.72) * uRim * step(0.5, e) * smoothstep(30.0, 10.0, z);
    }
    gl_FragColor = vec4(min(c, vec3(6.0)), 1.0);
  }`,
});
composer.addPass(guard);

composer.addPass(makeBloom(renderer, ...POST.bloom));
export const tilts = [tiltPass([1, 0]), tiltPass([0, 1])];
for (const p of tilts) composer.addPass(p);
export const grade = makeGrade(POST);
composer.addPass(grade);
composer.addPass(new OutputPass());
export let tiltK = 0.4;

// Zoom: 1 is the full wide lens; scroll and pinch narrow it to 0.68.
export let zoomT = 1, camcorder = true;
export let visible = !document.hidden;

/* Frame loop: full rate while something moves, then sleep. */
// QA can shorten the sleep with ?sleep=<ms>.
export const SLEEP = +(QS.get('sleep') as string) || 60000;
game.lastInput = performance.now();
export let lastShake = 0;
game.pace = reduced() ? 0 : 1;
whenVisible(stage, vis => {
  visible = vis;
  if (!vis) sndHush();
  if (!vis) { cancelAnimationFrame(game.raf); game.raf = 0; game.lastT = 0; return; }
  draw();
  wake();
});
new ResizeObserver(() => resize()).observe(stage);
onQuality(() => resize());
onReducedChange(() => wake());

stage.addEventListener('wheel', e => {
  e.preventDefault();
  zoomT = clampZoom(zoomT * Math.exp(e.deltaY * 0.0012));
  wake();
}, { passive: false });
stage.addEventListener('pointerdown', e => {
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size === 2) {
    const [a, b] = [...touches.values()];
    game.pinch = { d0: Math.hypot(a[0] - b[0], a[1] - b[1]), z0: zoomT };
    if (game.press) { clearTimeout(game.press.timer); game.press.drag = true; }
  }
});
stage.addEventListener('pointermove', e => {
  if (!touches.has(e.pointerId)) return;
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (game.pinch && touches.size === 2) {
    const [a, b] = [...touches.values()];
    zoomT = clampZoom(game.pinch.z0 * game.pinch.d0 / Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])));
    wake();
  }
});
stage.addEventListener('pointerup', unTouch);
stage.addEventListener('pointercancel', unTouch);
// The shack's screen box, for taps and holds.
export const SHACK_BOX = [[S.x0 - 0.1, 0, S.z0], [A.x1 + 0.1, 3.5, 1.5]];
stage.addEventListener('pointerdown', e => {
  if (e.button > 0 || touches.size > 1) return;
  stage.setPointerCapture(e.pointerId);
  const hit = onShack(e.clientX, e.clientY);
  game.press = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), drag: false, hold: false, hit, yaw: look.ty, pitch: look.tp };
  // A hold on the shack shakes the basket.
  wake();
});
stage.addEventListener('pointermove', e => {
  if (!game.press || e.pointerId !== game.press.id) return;
  if (!game.press.drag && !game.press.hold && Math.hypot(e.clientX - game.press.x, e.clientY - game.press.y) > 8) { game.press.drag = true; stage.classList.add('held'); }
  if (!game.press.drag || game.pinch) return;
  // Drag swings the lens round the shack, a little each way.
  if (reduced()) return;
  const s = 1.2 / Math.max(game.size.w, game.size.h);
  // A small swing only: the set is built for this frame.
  look.ty = Math.max(-0.1, Math.min(0.1, game.press.yaw - (e.clientX - game.press.x) * s * 0.4));
  look.tp = Math.max(-0.03, Math.min(0.05, game.press.pitch + (e.clientY - game.press.y) * s * 0.2));
  wake();
});
stage.addEventListener('pointerup', e => {
  end(e);
});
stage.addEventListener('pointercancel', end);
stage.addEventListener('lostpointercapture', end);

/* ---------- sound ---------- */
// Sound is muted by default and starts on a gesture.
// The kit sleeps when the toy settles.
// Beds: neon hum, fryer, road, rain, wind and the party.
// Each vehicle carries its own engine voice.
export const kit = audioKit({ keys: new Set([' ']) });

act.drop = () => {
  const w = wells.find(o => !o.inOil && o.fry === 1) ?? wells.find(o => !o.inOil && o.fry === -1);
  if (!w) { game.flare = Math.max(game.flare, 0.2); wake(); return; }
  dropWell(w);
};
act.shake = () => {
  lastShake = performance.now();
  // In the oil: lift a little, shake, drop back; the boil kicks up again.
  const w = wells.filter(o => o.inOil).sort((a, b) => a.t - b.t)[0] ?? wells.find(o => o.fry >= 0);
  if (!w) { game.flare = Math.max(game.flare, 0.2); wake(); return; }
  w.shake = 1;
  sfxShake(w.x);
  if (w.inOil) { w.dip = 0.35; spit(w, reduced() ? 4 : 12); }
  // The shake throws a cloud toward the window.
  emitWell(w, reduced() ? 12 : (w.inOil ? 46 : 18), { speed: 0.7, size: 0.16, life: 7.5, out: w.inOil ? 0.5 : 0.25 });
  wake();
};
act.fill = () => {
  const w = wells.find(o => !o.inOil && o.fry === 2);
  if (w) fillWell(w, SAUCES[Math.floor(Math.random() * SAUCES.length)].value);
};
act.order = () => {
  if (game.orderRun) { act.shake(); return; }
  const w = wells.find(o => !o.inOil && o.fry === -1);
  if (!w) { game.flare = Math.max(game.flare, 0.2); wake(); return; }
  const sauce = SAUCES[Math.floor(Math.random() * SAUCES.length)].value;
  game.orderRun = { w, sauce, rest: 0, shook: false };
  dropWell(w);
  game.orderRun.tick = setInterval(stepOrder, 200);
};
act.sauce = v => { setDollop(v); wake(); };
setDollop('mayo');
act.neon = v => { setNeon(v); draw(); };
act.tilt = v => { tiltK = v; frame(); draw(); };
act.traffic = on => { traffic = on; wake(); };
// Camcorder: the handheld sway and the tape look of the late nineties.
act.camcorder = on => { camcorder = on; grade.uniforms.uDV.value = on ? 1 : 0; frame(); draw(); };
act.weather = v => { setWeather(v); wake(); draw(); };
setWeather(DAY ? 'dry' : ui.choice?.value ?? 'shift');
act.people = v => { figMat.uniforms.uStyle.value = LOOKS[v] ?? 0; draw(); };

act.people(QS.get('people') ?? 'ink');
act.moths = on => { mothsOn = on; mothMesh.visible = on; wake(); };
// Moths stay off: Tom found them too busy.
act.moths(false);
act.reset = () => {
  for (const w of wells) Object.assign(w, { fry: -1, stage: 0, inOil: false, t: 0, boil: SIMMER, foam: SIMMER, y: UP, vy: 0, shake: 0, dip: 0 });
  for (const d of drops) d.live = false;
  coneG.visible = false; coneState.t = -1; coneState.taker = null;
  // The view returns to the opening frame.
  look.ty = look.tp = 0; zoomT = 1;
  endOrder();
  setDollop('mayo');
  syncActions();
  wake();
};
syncActions();
// A light, steady breeze: steam leans a little; rain falls almost straight.
wind = 0.2;
tiltK = (ui.setting('tilt')?.value as number | undefined) ?? 0.4;
setNeon((ui.setting('neon')?.value as string | undefined) ?? 'red');
act.sign = v => { setSign(v); draw(); };
setSign(QS.get('sign') ?? (ui.setting('sign')?.value as string | undefined) ?? 'board');
traffic = (ui.setting('traffic')?.value as boolean | undefined) ?? true;
act.camcorder((ui.setting('camcorder')?.value as boolean | undefined) ?? true);
setLight();
// The vent plume starts 6 s old, so the first frame is a picture.
for (let i = 0; i < 180; i++) stepSteam(1 / 30);
stepSpatter(0);
poseFryer(0);
paintWins();

/* ---------- ready ---------- */
// The intro holds until shaders compile and the first frame draws.
resize();
Promise.all([renderer.compileAsync(scene, camera), loadSign()]).then(() => {
  draw();
  canvas.classList.add('on');
  markReady();
}, () => { canvas.classList.add('on'); markReady(); });
