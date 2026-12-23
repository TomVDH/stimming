/* ---------- festival: campfires and light dots on the beach ---------- */
import { linFit } from '../../../shared/stim.js';
import * as THREE from 'three';
import { reduced } from '../../../shared/stim.js';
import { INLET, landAt, sceneH } from './land.ts';
import { type Triple } from '../values.ts';
import { rnd } from '../util.ts';
import { type DotSet, type Vec } from '../types.ts';
import { game } from '../state.ts';
import { brown, CROWD_N, dotMat, flashAt, HB, HEAD, LU, U } from '../main.ts';
import { live, LN, SEED } from '../fx/lights.ts';
export const FN = 16;
export const FIRE = linFit(0.74, 0.17, 52) as Triple;
export const fires: Vec[] = [];
// Fire flicker, shared by the flames and the light they cast.
export const FIRE_GLSL = /* glsl */`
uniform vec4 uF[${FN}];
uniform float uTime;
uniform vec3 uFireCol;
uniform float uPace;
float fireFlick(float seed) {
  float t = uTime;
  float f = sin(t * 7.3 + seed * 11.0) * 0.5 + sin(t * 13.1 + seed * 5.0) * 0.3 + sin(t * 23.7 + seed * 3.0) * 0.2;
  return 0.8 + 0.2 * f * uPace;
}
// Light from every campfire onto a surface with normal N.
vec3 fireLit(vec3 P, vec3 N) {
  vec3 s = vec3(0.0);
  for (int i = 0; i < ${FN}; i++) {
    vec3 L = uF[i].xyz + vec3(0.0, 1.5, 0.0) - P;
    float d2 = dot(L, L);
    s += vec3(max(dot(N, L * inversesqrt(d2)), 0.0) * fireFlick(uF[i].w) / (1.0 + d2 / 500.0));
  }
  return s * uFireCol;
}`;
export const WARM = linFit(0.86, 0.09, 75), AMBER = linFit(0.78, 0.15, 60), COOLW = linFit(0.9, 0.04, 240);
export const PARTY = [linFit(0.7, 0.2, 25), linFit(0.78, 0.18, 145), linFit(0.65, 0.17, 260), linFit(0.82, 0.15, 85), linFit(0.7, 0.2, 330)];
export const crowdPos: number[] = [], crowdSeed: number[] = [];
export const CU2 = { uCrowd: { value: 0 } };
export const crowd = { E: 0, F: 0, last: 0 };

export function heightTexture() {
  const data = new Uint16Array(HB.nx * HB.nz);
  for (let j = 0; j < HB.nz; j++) for (let i = 0; i < HB.nx; i++) {
    const x = HB.x0 + HB.w * (i / (HB.nx - 1)), z = HB.z0 + HB.d * (j / (HB.nz - 1));
    data[j * HB.nx + i] = THREE.DataUtils.toHalfFloat(sceneH(x, z));
  }
  const t = new THREE.DataTexture(data, HB.nx, HB.nz, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
export const landMat = (mirror: boolean, sc: number) => new THREE.ShaderMaterial({
  uniforms: LU, defines: mirror ? { MIRROR: 1, SCENE: sc } : { SCENE: sc },
  vertexShader: /* glsl */`attribute float aB; varying vec3 vP; varying vec3 vN; varying float vB;
  void main() { vB = aB; vN = normal; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`varying vec3 vP; varying vec3 vN; varying float vB; ${HEAD} ${FIRE_GLSL}
  uniform sampler2D tHeight;
  uniform vec4 uHB;
  float landY(vec2 xz) {
    vec2 uv = (xz - uHB.xy) * uHB.zw;
    return (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) ? -10.0 : texture2D(tHeight, uv).r;
  }
  // Soft shadow: march toward the light and test the height field.
  float shade(vec3 P, vec3 Lp) {
    vec3 d = Lp - P;
    float len = length(d), s = 1.0;
    for (int k = 1; k <= 10; k++) {
      float t = float(k) / 10.0;
      t = t * t * 0.5;
      vec3 q = P + d * t;
      s = min(s, clamp((q.y - landY(q.xz)) / (t * len * 0.025 + 1.0), 0.0, 1.0));
    }
    return s;
  }
  void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
    #if SCENE == 1
    // Snow on gentle slopes, dark rock on steep ones, wet stone at the waterline.
    float snow = smoothstep(0.55, 0.8, N.y) * smoothstep(1.0, 3.5, vB);
    vec3 alb = mix(vec3(0.045, 0.048, 0.055), vec3(0.5, 0.53, 0.6), snow);
    #elif SCENE == 2
    // A pale seawall, dark streets, then conifer forest on the park and the North Shore.
    float quay = 1.0 - smoothstep(20.0, 70.0, vB);
    float park = smoothstep(-650.0, -950.0, vP.x) * step(vB, ${INLET[0]}.0);
    float north = step(${INLET[1]}.0, vB);
    float forest = max(park, north) * (1.0 - quay);
    float tex = k2noise(vP.xz * 0.03) * 0.6 + k2noise(vP.xz * 0.11) * 0.4;
    vec3 alb = mix(vec3(0.045, 0.045, 0.047), vec3(0.15, 0.145, 0.14), quay);
    alb = mix(alb, vec3(0.03, 0.042, 0.034) * (0.6 + 0.8 * tex), forest);
    alb *= 1.0 - 0.45 * smoothstep(0.2, 0.6, 1.0 - N.y);
    // Streets and homes glow faintly between the lights.
    vec3 emit = vec3(1.0, 0.66, 0.4) * 0.0016 * (1.0 - forest) * step(60.0, vB) * step(vB, ${INLET[0]}.0)
      + vec3(1.0, 0.7, 0.45) * 0.0026 * north * (1.0 - smoothstep(260.0, 680.0, vP.y)) * (0.4 + tex);
    #else
    // Pale sand on the beach; dark scrub, then darker rock on steep slopes.
    float sand = 1.0 - smoothstep(40.0, 140.0, vB);
    vec3 alb = mix(vec3(0.07, 0.066, 0.06), vec3(0.19, 0.17, 0.14), sand);
    alb *= 1.0 - 0.55 * smoothstep(0.2, 0.6, 1.0 - N.y);
    #endif
    // Each burst lights the slopes that face it; wrap lets light creep round a ridge.
    vec3 lit = vec3(0.0), fill = vec3(0.0);
    for (int i = 0; i < ${LN}; i++) {
      if (i >= uLN) break;
      vec3 L = uL[i].xyz - vP;
      float d2 = dot(L, L);
      L *= inversesqrt(d2);
      float ndl = max(dot(N, L), 0.0), wrap = max((dot(N, L) + 0.3) / 1.3, 0.0);
      // The lit haze above throws a soft, wide fill; upward faces take most.
      fill += uLC[i] * uL[i].w * (0.45 + 0.55 * N.y) / (1.0 + d2 / 1.2e7);
      // Slopes that graze the light catch a bright rim.
      // Flat sand skips it: seen edge-on, it reads as a hard bright line.
      float rim = pow(1.0 - max(dot(N, V), 0.0), 2.0) * smoothstep(0.0, 0.4, ndl) * smoothstep(0.08, 0.35, 1.0 - N.y);
      // The two brightest lights cast shadows over the ridges.
      float sh = 1.0;
      #ifndef MIRROR
      if (i < 2 && ndl > 0.0 && uL[i].w > 0.05) sh = shade(vP + N * 2.0, uL[i].xyz);
      #endif
      lit += uLC[i] * uL[i].w * (wrap + 0.8 * rim) * sh / (1.0 + d2 / 2.2e6);
    }
    // Faint sky light from above keeps the shapes readable; snow holds moonlight.
    vec3 amb = uCool * 0.006 * (0.3 + 0.7 * N.y);
    #if SCENE == 1
    amb *= 1.0 + 6.0 * snow;
    #endif
    #if SCENE == 1
    // Moonlight from one side; bursts light the snow a little less than bare rock.
    amb += vec3(0.62, 0.7, 0.9) * 0.12 * max(dot(N, uMoon.xyz), 0.0) * uMoon.w;
    // Backlit snow catches a thin rim of moonlight on its ridges.
    amb += vec3(0.62, 0.7, 0.9) * 0.05 * snow * uMoon.w * pow(1.0 - max(dot(N, V), 0.0), 2.0) * smoothstep(-0.3, 0.4, dot(N, uMoon.xyz));
    lit *= 0.65;
    #endif
    // Campfires reach only the beach; the mirror skips them.
    vec3 fl = vec3(0.0);
    #ifndef MIRROR
    if (SCENE == 1 || vB < 300.0) fl = fireLit(vP, N) * 1.2;
    #endif
    vec3 c = alb * (amb + lit * 2.0 + fill * 0.3 + fl);
    #if SCENE == 2
    c += emit;
    #endif
    #if SCENE == 1
    // Snow glints: a soft sheen toward each burst.
    for (int i = 0; i < ${LN}; i++) {
      if (i >= uLN) break;
      vec3 L = normalize(uL[i].xyz - vP);
      c += uLC[i] * uL[i].w * snow * 0.05 * pow(max(dot(reflect(-L, N), V), 0.0), 16.0);
    }
    #endif
    gl_FragColor = vec4(k2haze(c, vP), 1.0);
  }`,
});
export function dot(p: Vec, col: number[], k: number, size: number, tw: number, str = -1, set: DotSet = game.dots) { set.pos.push(p.x, p.y, p.z); set.col.push(...col); set.k.push(k, size, tw, rnd() * 100); set.str.push(str); }
export const makeBargeMat = (bob: boolean) => new THREE.ShaderMaterial({
  uniforms: bob ? { ...U, uBob: { value: 1 } } : U,
  defines: bob ? { BOB: 1 } : {},
  vertexShader: /* glsl */`varying vec3 vP; varying vec3 vN;
  #ifdef BOB
  uniform float uBob; uniform float uTime;
  #endif
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vec3 n = mat3(modelMatrix) * normal;
    #ifdef BOB
    // Roll turns about the barge's long axis; the group origin is its centre line.
    float ph = w.x * 0.013, zc = modelMatrix[3].z;
    float a = 0.012 * sin(uTime * 0.55 + ph * 1.7) * uBob, s = sin(a), c = cos(a);
    vec2 yz = vec2(w.y, w.z - zc);
    w.yz = vec2(c * yz.x - s * yz.y, s * yz.x + c * yz.y + zc);
    n.yz = vec2(c * n.y - s * n.z, s * n.y + c * n.z);
    w.y += 0.12 * sin(uTime * 0.7 + ph) * uBob;
    #endif
    vP = w.xyz; vN = normalize(n);
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`,
  fragmentShader: /* glsl */`varying vec3 vP; varying vec3 vN; ${HEAD}
  void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP), lit = vec3(0.0), spec = vec3(0.0);
    float wet = 1.0 - smoothstep(0.15, 0.35, vP.y);
    for (int i = 0; i < ${LN}; i++) {
      if (i >= uLN) break;
      vec3 L = uL[i].xyz - vP;
      float d2 = dot(L, L);
      vec3 Ld = L * inversesqrt(d2);
      float att = uL[i].w / (1.0 + d2 / 1.4e6), nl = max(dot(N, Ld), 0.0);
      lit += uLC[i] * att * nl;
      spec += uLC[i] * att * pow(max(dot(N, normalize(Ld + V)), 0.0), 40.0) * step(0.0, nl);
    }
    vec3 base = mix(vec3(0.075, 0.07, 0.065), vec3(0.09, 0.055, 0.04), 1.0 - smoothstep(0.4, 0.8, vP.y));
    vec3 c = base * (uCool * 0.006 * (0.4 + 0.6 * N.y) + lit * 1.7) * (1.0 - 0.4 * wet) + spec * 0.35 * (1.0 + wet);
    gl_FragColor = vec4(k2haze(c, vP), 1.0);
  }`,
});
// One phone spot on the shore of a place.
export const crowdSpot = (p: string) => (p === 'island' ? new THREE.Vector3(0, -1e4, 0) : landAt((rnd() - 0.5) * 2600, p === 'city' ? 8 + rnd() * 70 : 6 + Math.pow(rnd(), 1.5) * 160, 1.6));
// Called once per drawn frame from updateLights.
export function crowdTick() {
  const dt = Math.min(0.25, Math.max(0, game.simT - crowd.last));
  crowd.last = game.simT;
  let raw = 0;
  for (const L of live) if (!L.wide && L.st !== undefined && L.I > 0.05 && L.col !== SEED) raw += L.I;
  const target = 1 - Math.exp(-raw / 1.6);
  // Fast to rise, slow to settle.
  const tau = target > crowd.E ? 0.6 : 9;
  crowd.E += (target - crowd.E) * (1 - Math.exp(-dt / tau));
  if (crowd.E < 0.002) crowd.E = 0;
  CU2.uCrowd.value = crowd.E;
  // Flashes follow the burst light and fade within about 2 s of the last burst.
  const lit = raw > 0.05 ? 1 : 0;
  crowd.F += (lit - crowd.F) * (1 - Math.exp(-dt / (lit ? 0.3 : 1.2)));
  // Flashes per second: about 3 after one shell, about 40 at Showtime's peak.
  if (reduced() || crowd.E < 0.04 || crowd.F < 0.02) return;
  const rate = (1 + 40 * crowd.E * crowd.E) * crowd.F;
  let n = 0;
  for (let k = rate * dt; k > 0; k--) if (Math.random() < Math.min(1, k)) {
    flashAt.setX(Math.floor(Math.random() * CROWD_N), game.simT + Math.random() * dt);
    n++;
  }
  if (n) flashAt.needsUpdate = true;
}
export function brownTick() {
  const u = dotMat.uniforms.uBrown.value;
  if (reduced()) { u.set(-1, 0); return; }
  if (brown.s < 0 && game.simT > brown.next) { brown.s = Math.floor(Math.random() * 7); brown.t0 = game.simT; }
  if (brown.s < 0) return;
  const a = game.simT - brown.t0;
  // A stutter down, a dim hold, a stutter back up.
  const dip = a < 0.5 ? (Math.sin(a * 60) > 0 ? 0.7 : 0.25) : a < 1.6 ? 0.7 : a < 2.0 ? (Math.sin(a * 50) > 0 ? 0.5 : 0.1) : 0;
  u.set(brown.s, dip);
  if (a > 2.0) { brown.s = -1; brown.next = game.simT + 25 + Math.random() * 50; u.set(-1, 0); }
}
