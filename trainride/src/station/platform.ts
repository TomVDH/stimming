// Load order: world/streets runs first.
import '../world/streets.ts';
import * as THREE from 'three';
import { NL, NOISE, out } from '../world/base.ts';
import { OUTU, UGL, UGX } from '../world/land.ts';
import { BRL, HAZE } from '../sky/haze.ts';
import { TRAIN, TUNL } from '../line/train.ts';

/* Station platforms: a wet slab, a canopy on columns, masts, a fence, benches and the name signs. */
// One platform moves to whichever station is nearest.
// Its parts sit in platform space: x = 0 is the station's centre.
export const PL = 320, CAN = 70, SIGNS = 7;
// Station light at night: two LED strips under the canopy, then masts on the open ends.
export const STNL = /* glsl */`
uniform vec2 uStn;
uniform float uHall, uIsl, uYard;
uniform float uUnder;
// The platform's place across the line: its parts keep their own z, and stand uPz further out.
uniform float uPz;
uniform vec3 uClock;
uniform vec4 uPlat;
const vec3 STNC = vec3(0.84, 0.92, 1.0);
const vec3 HALLC = vec3(1.0, 0.9, 0.76);
const vec3 MASTC = vec3(1.0, 0.82, 0.6);
// Fluorescent tubes in an underground hall: cool and even.
const vec3 UGC = vec3(0.86, 0.93, 1.0);
// x is along the platform from its centre.
float canopyAt(float x) { return smoothstep(uPlat.x + 2.0, uPlat.x - 4.0, abs(x)); }
vec3 stnLight(vec3 P, vec3 N) {
  if (uStn.y <= 0.0) return vec3(0.0);
  float x = P.x - uStn.x;
  // Under ground, rows of tubes light the hall at any hour.
  if (uUnder > 0.5) {
    vec3 u = UGC * 0.3 * (0.45 + 0.55 * max(N.y, 0.0));
    vec3 Q = vec3(P.x, P.y, P.z - uPz);
    ${UGL.map(z => `{ vec3 L = vec3(0.0, 3.2 - Q.y, ${z.toFixed(2)} - Q.z); float d2 = dot(L, L); u += UGC * 4.0 * max(dot(N, L * inversesqrt(d2)) * 0.8 + 0.2, 0.0) / (d2 + 3.0); }`).join('\n    ')}
    return u * smoothstep(${UGX}.0 + 2.0, ${UGX}.0 - 20.0, abs(x));
  }
  if (uDay > 0.999) return vec3(0.0);
  // Under the hall roof, a field of lamps gives even, warm light.
  if (uHall > 0.5) return HALLC * 0.8 * (0.3 + 0.7 * max(N.y, 0.0)) * smoothstep(215.0, 190.0, abs(x)) * (1.0 - uDay);
  vec3 c = vec3(0.0);
  // From here on, z is the platform's own.
  P.z -= uPz;
  // The canopy strips run along z = -3.6 and z = -8.4, under the roof.
  float inC = canopyAt(x);
  for (int i = 0; i < 2; i++) {
    vec3 L = vec3(0.0, 1.32 - P.y, (i == 0 ? -3.6 : -8.4) - P.z);
    float d2 = dot(L, L);
    c += STNC * 3.5 * inC * max(dot(N, L * inversesqrt(d2)) * 0.8 + 0.2, 0.0) / (d2 + 1.5);
  }
  // Beyond the canopy, lamp masts light the open platform.
  float mx = (floor(x / uPlat.z - uPlat.w + 0.5) + uPlat.w) * uPlat.z;
  for (int i = -1; i <= 1; i++) {
    float lx = mx + float(i) * uPlat.z;
    if (abs(lx) < uPlat.x || abs(lx) > uPlat.y) continue;
    vec3 L = vec3(lx - x, 2.3 - P.y, -6.0 - P.z);
    float d2 = dot(L, L);
    c += MASTC * 5.0 * max(dot(N, L * inversesqrt(d2)) * 0.8 + 0.2, 0.0) / (d2 + 1.5);
  }
  return c * (1.0 - uDay);
}`;
export const worldVS = /* glsl */`
varying vec3 vP;
varying vec3 vN;
void main() {
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix;
  #endif
  vec4 w = m * vec4(position, 1.0);
  vP = w.xyz;
  vN = normalize(mat3(m) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
// A lit solid: the fragment sets alb (and may add glow) from vP and N.
// extra adds GLSL the body needs, such as the land heights.
export const solid = (body: string, extra = '') => new THREE.ShaderMaterial({
  uniforms: OUTU,
  vertexShader: worldVS,
  fragmentShader: /* glsl */`
  varying vec3 vP;
  varying vec3 vN;
  uniform vec4 uLP[${NL}];
  uniform float uSmear, uTime;
  ${NOISE}
  ${TRAIN}
  ${HAZE}
  ${STNL}
  ${TUNL}
  ${BRL}
  ${extra}
  uniform vec4 uOv;
  void main() {
    vec3 N = normalize(vN);
    vec3 V = normalize(vP - cameraPosition);
    float x = vP.x - uStn.x;
    vec3 alb = vec3(0.1), glow = vec3(0.0);
    float shade = 1.0;
    ${body}
    vec3 night = vec3(0.008, 0.009, 0.012) + vec3(1.0, 0.66, 0.36) * trainLight(vP) * 0.06 + stnLight(vP, N);
    for (int i = 0; i < ${NL}; i++) {
      vec3 L = uLP[i].xyz - vP;
      float d = length(L);
      night += LAMPC * uLP[i].w * 3.0 / (d * d + 1.0) * max(dot(N, L / d) * 0.8 + 0.2, 0.0);
    }
    // Station day light, Pixar-lite: a wrapped sun and a strong sky fill with a warm bounce.
    float wrapS = clamp((dot(N, uSun) + 0.3) / 1.3, 0.0, 1.0);
    vec3 day = sunC() * wrapS * wrapS * shade + skyA(N.y) * 1.15 + sunC() * vec3(0.08, 0.07, 0.055);
    vec3 lit = mix(night, day, uDay);
    // In a tunnel the wall lamps and the carriage's panes light the bed; daylight reaches in at the mouths.
    float ti = tunIn(vP.x);
    if (ti > 0.0) {
      vec3 inside = night * 0.3 + tunLamps(vP, N) + vec3(1.0, 0.66, 0.36) * trainLight(vP) * 0.25;
      // In an underground hall its own tubes light everything, at full strength.
      float hl = uUnder * step(abs(vP.x - uStn.x), ${UGX}.0);
      inside = mix(inside, night + vec3(1.0, 0.66, 0.36) * trainLight(vP) * 0.25, hl);
      // Past the first few metres only the sky's light reaches in, as on the tube's walls.
      vec3 mouth = mix(skyA(N.y) * 0.8 + sunC() * 0.15, lit, pow(tunDay(vP.x), 6.0));
      lit = mix(inside, mouth, uDay * tunDay(vP.x));
      glow *= mix(mix(0.2, 1.0, tunDay(vP.x)), 1.0, hl);
    }
    gl_FragColor = vec4(alb * lit + glow, 1.0);
  }`,
});
export const platform = new THREE.Group();
out.add(platform);
// A platform part: its body reads the platform's own z, wherever the platform stands.
const plat = (body: string) => solid(body.replace(/vP\.z/g, '(vP.z - uPz)'));
const noCull = <T extends THREE.Object3D>(o: T) => { o.traverse(m => { m.frustumCulled = false; }); return o; };
// The slab: coping, a white safety line, a tactile strip, then wet asphalt.
platform.add(new THREE.Mesh(new THREE.BoxGeometry(PL, 0.6, 9.8).translate(0, -2.2, -6.2), plat(/* glsl */`
  float dz = -1.3 - vP.z;
  float wet = uRain;
  if (N.y > 0.5) {
    // Concrete coping at the edge, with joints every metre that blur with the smear.
    float j = (0.5 - abs(fract(x) - 0.5));
    float joint = (1.0 - smoothstep(0.0, 0.01 + uSmear * 0.5, j)) * 0.03 / (0.03 + uSmear);
    vec3 asph = vec3(0.3, 0.29, 0.27) * (0.96 + 0.08 * vnoise(vec2(x * 0.5, vP.z * 0.9)));
    alb = asph;
    float cop = 1.0 - smoothstep(0.34, 0.36, dz);
    alb = mix(alb, vec3(0.46, 0.45, 0.42) * (1.0 - 0.6 * joint) * (0.9 + 0.2 * vnoise(vec2(x * 3.0, dz * 20.0))), cop);
    // The edge itself is a dark lip.
    alb *= 1.0 - 0.6 * smoothstep(0.03, 0.0, dz);
    float line = smoothstep(1.18, 1.2, dz) * smoothstep(1.32, 1.3, dz);
    alb = mix(alb, vec3(0.85, 0.85, 0.83), line);
    // The tactile guide: pale ribs that run along the platform.
    float tac = smoothstep(1.58, 1.6, dz) * smoothstep(1.92, 1.9, dz);
    alb = mix(alb, vec3(0.42, 0.42, 0.4) * (0.75 + 0.25 * step(0.5, fract(dz * 30.0))), tac);
    // Rain darkens the slab; puddles lie in the low spots of the asphalt.
    float pud = smoothstep(0.55, 0.62, fbm(vec2(x * 0.35, vP.z * 0.6) + 3.0)) * (1.0 - cop) * (1.0 - tac);
    alb *= 1.0 - 0.3 * wet;
    float gloss = wet * mix(0.25, 1.0, pud) * mix(1.0, 0.35, cop);
    // Ripples from the rain stir the puddle mirror.
    vec2 rp = vec2(vnoise(vec2(x, vP.z) * 6.0 + uTime * 3.0), vnoise(vec2(x, vP.z) * 6.0 - uTime * 3.0 + 9.0)) - 0.5;
    vec3 Nr = normalize(vec3(rp.x * 0.12 * wet, 1.0, rp.y * 0.12 * wet));
    vec3 R = reflect(V, Nr);
    float F = 0.04 + 0.96 * pow(1.0 - max(-V.y, 0.0), 5.0);
    if (R.y > 0.0 && uDay < 0.999) {
      // The mirror finds the canopy strips and the mast lamps.
      vec3 h = vP + R * ((1.32 - vP.y) / R.y);
      float hx = h.x - uStn.x;
      float s = (exp(-pow(h.z - uPz + 3.6, 2.0) / 0.01) + exp(-pow(h.z - uPz + 8.4, 2.0) / 0.01)) * canopyAt(hx) * (1.0 - uHall);
      vec3 refl = STNC * s * 3.0;
      float mx = (floor(x / uPlat.z - uPlat.w + 0.5) + uPlat.w) * uPlat.z;
      for (int i = -1; i <= 1; i++) {
        float lx = mx + float(i) * uPlat.z;
        if (abs(lx) < uPlat.x || abs(lx) > uPlat.y) continue;
        vec3 Ld = normalize(vec3(lx + uStn.x, 2.3, -6.0 + uPz) - vP);
        refl += MASTC * 6.0 * pow(max(dot(R, Ld), 0.0), 900.0);
      }
      glow += refl * F * gloss * (1.0 - uDay);
    }
    glow += skyA(1.0) * 0.3 * F * gloss * uDay;
    // The canopy shades the slab by day.
    shade = 1.0 - 0.75 * max(canopyAt(x) * step(dz, 9.0), uHall);
  } else {
    // The platform wall above the track: dark concrete with a drip line.
    alb = vec3(0.24, 0.235, 0.225) * (0.9 + 0.2 * vnoise(vec2(x * 2.0, vP.y * 14.0)));
    alb *= 0.6 + 0.4 * smoothstep(-2.5, -1.95, vP.y);
  }
`)));
// Each platform end slopes down to the ground in a 9 m ramp, so it never ends as a block.
export function ramps(group: THREE.Object3D, half: number, za: number, zb: number, mat: THREE.Material) {
  const x0 = half, x1 = half + 9, y0 = -1.9, y1 = -2.5, out = [];
  const P = [x0, y0, za, x1, y1, za, x1, y1, zb, x0, y0, za, x1, y1, zb, x0, y0, zb, x0, y0, za, x0, y1, za, x1, y1, za, x0, y0, zb, x1, y1, zb, x0, y1, zb];
  for (const sx of [1, -1]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P.map((v, i) => i % 3 === 0 ? v * sx : v), 3));
    // The slope faces up; the two sides face out across the track.
    const up = [0.6 / 9 * sx, 1, 0], N = [];
    for (let k = 0; k < 6; k++) N.push(...up);
    for (let k = 0; k < 3; k++) N.push(0, 0, 1);
    for (let k = 0; k < 3; k++) N.push(0, 0, -1);
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false;
    m.userData.sx = sx;
    group.add(m);
    out.push(m);
  }
  return out;
}
// A rural halt has a shorter slab: the slab scales, and its ramps move in.
const slab = platform.children[platform.children.length - 1] as THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial>;
slab.material.side = THREE.DoubleSide;
const slabRamps = ramps(platform, PL / 2, -1.3, -11.1, slab.material);
// The ground the platform stands on: a gravel apron over the embankment, with grassed banks at its ends and its back.
export const apron = (() => {
  const X = PL / 2 + 14, g0 = new THREE.BoxGeometry(2 * X, 4.5, 13.8).translate(0, -4.72, -8.1).toNonIndexed(), p = g0.attributes.position;
  // The bottom spreads out, so the ends and the back are banks, not walls.
  for (let i = 0; i < p.count; i++) if (p.getY(i) < -4) { p.setX(i, p.getX(i) + Math.sign(p.getX(i)) * 12); if (p.getZ(i) < -8) p.setZ(i, p.getZ(i) - 7); }
  g0.computeVertexNormals();
  const m = new THREE.Mesh(g0, plat(/* glsl */`
    // Gravel on top, a ballast shoulder toward the track, grass on the banks.
    alb = N.y > 0.9 ? mix(vec3(0.15, 0.135, 0.115), vec3(0.16, 0.15, 0.13), smoothstep(-1.4, -2.6, vP.z)) * (0.85 + 0.3 * vnoise(vec2(x, vP.z) * 1.7))
      : vec3(0.1, 0.16, 0.06) * (0.85 + 0.3 * vnoise(vec2(x, vP.y) * 0.8));
  `));
  m.frustumCulled = false;
  platform.add(m);
  return m;
})();
// A halt's platform is short and narrow: slab, ramps and apron shrink toward the platform edge.
export const HALT_W = 0.55;
export function slabHalf(half: number, halt: boolean) {
  const kz = halt ? HALT_W : 1;
  slab.scale.set(half / (PL / 2), 1, kz);
  slab.position.z = -1.3 * (1 - kz);
  for (const m of slabRamps) { m.position.x = -m.userData.sx * (PL / 2 - half); m.scale.z = kz; m.position.z = -1.3 * (1 - kz); }
  apron.scale.set((half + 14) / (PL / 2 + 14), 1, halt ? 0.6 : 1);
  apron.position.z = -1.2 * (1 - (halt ? 0.6 : 1));
}
// The canopy roof: a dark fascia toward the track, a ribbed soffit with two LED strips.
const canopyBody = (z1: string, z2: string) => /* glsl */`
  if (N.y < -0.5) {
    float j = (0.5 - abs(fract(x / 1.5) - 0.5)) * 1.5;
    float rib = (1.0 - smoothstep(0.0, 0.03 + uSmear * 0.5, j)) * 0.06 / (0.06 + uSmear);
    alb = vec3(0.34, 0.35, 0.36) * (1.0 - 0.35 * rib);
    // Each strip is a slim diffuser, 8 cm wide, broken every 3 m.
    float s = (smoothstep(0.045, 0.035, abs(vP.z - (${z1}))) + smoothstep(0.045, 0.035, abs(vP.z - (${z2})))) * mix(smoothstep(1.46, 1.41, abs(fract(x / 3.0) - 0.5) * 3.0), 1.0, smoothstep(0.02, 0.1, uSmear));
    glow = STNC * s * 1.4 * (1.0 - uDay);
    shade = 0.0;
  } else if (N.z > 0.5) {
    alb = vec3(0.6, 0.6, 0.58);
    // A thin lit seam runs under the fascia.
    glow = STNC * 0.4 * smoothstep(1.36, 1.33, vP.y) * (1.0 - uDay);
  } else alb = vec3(0.14);
`;
const canopy = new THREE.Mesh(new THREE.BoxGeometry(CAN * 2, 0.26, 8.4).translate(0, 1.45, -6.2), plat(canopyBody('-3.6', '-8.4')));
platform.add(canopy);
platform.children.forEach(m => { m.frustumCulled = false; });

// Smeared quads in platform space: columns, masts, the fence and the signs.
// Each quad is 1 m wide in x; the vertex stretches it by w plus the smear.
export function pstrip(geo: THREE.BufferGeometry, w: number, xs: number[], order: number, add: boolean, frag: string, attrs: Record<string, number[]> = {}) {
  const g = new THREE.InstancedBufferGeometry().copy(geo as THREE.InstancedBufferGeometry);
  g.instanceCount = xs.length;
  g.setAttribute('aX', new THREE.InstancedBufferAttribute(new Float32Array(xs), 1));
  for (const [k, v] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(v), 1));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: OUTU,
    transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */`
    attribute float aX, aI;
    uniform float uSmear;
    varying vec2 vL;
    varying vec3 vW;
    varying float vI;
    void main() {
      vec3 p = position;
      p.x *= ${w.toFixed(3)} + uSmear;
      vL = p.xy;
      vI = aI;
      vec4 w = modelMatrix * vec4(p + vec3(aX, 0.0, 0.0), 1.0);
      vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
    fragmentShader: /* glsl */`
    uniform float uSmear, uTime;
    uniform vec4 uLP[${NL}];
    uniform sampler2D tSign, tSect;
    varying vec2 vL;
    varying vec3 vW;
    varying float vI;
    ${NOISE}
    ${TRAIN}
    ${HAZE}
    ${STNL}
    vec3 litBy(vec3 P, vec3 N, vec3 alb) {
      vec3 night = vec3(0.01) + vec3(1.0, 0.66, 0.36) * trainLight(P) * 0.15 + stnLight(P, N);
      for (int i = 0; i < ${NL}; i++) { vec3 L = uLP[i].xyz - P; night += LAMPC * uLP[i].w * 2.5 / (dot(L, L) + 1.0); }
      float wrapS = clamp((dot(N, uSun) + 0.3) / 1.3, 0.0, 1.0);
      vec3 day = sunC() * wrapS * wrapS + skyA(N.y) * 1.15 + sunC() * vec3(0.08, 0.07, 0.055);
      // No daylight reaches an underground hall.
      return alb * mix(night, day, uDay * (1.0 - uUnder * step(abs(P.x - uStn.x), ${UGX}.0)));
    }
    ${frag}`,
  }));
  if (!attrs.aI) g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(xs.length), 1));
  m.frustumCulled = false;
  m.renderOrder = order;
  platform.add(m);
  return m;
}
// A box shape convolved with the motion box: a trapezoid of cover.
export const PCOVER = (w: string, x = 'vL.x') => /* glsl */`clamp((${w} + uSmear + 0.001 - abs(${x}) * 2.0) / (2.0 * uSmear + 0.002), 0.0, 1.0) * min(1.0, ${w} / (uSmear + 0.001))`;
const steps = (a: number, b: number, s: number) => Array.from({ length: Math.floor((b - a) / s) + 1 }, (_, i) => a + i * s);
// Canopy columns every 12 m: grey steel, a round face that catches the strips.
const COLX = steps(-66, 66, 12);
// The hall at Zurich HB hides the canopy parts, masts and fence.
export const openParts: THREE.Object3D[] = [canopy];
const COLFRAG = /* glsl */`
void main() {
  float cov = ${PCOVER('0.22')};
  vec3 N = normalize(vec3(clamp(vL.x / (0.11 + uSmear * 0.5), -1.0, 1.0), 0.0, 1.0));
  vec3 c = litBy(vW, N, vec3(0.34, 0.35, 0.35));
  // A dark plinth at the foot.
  c *= 1.0 - 0.5 * smoothstep(-1.5, -1.6, vW.y);
  gl_FragColor = vec4(c, cov);
}`;
const colStrip = (z: number) => pstrip(new THREE.PlaneGeometry(1, 3.3).translate(0, -0.25, z), 0.22, COLX, 3, false, COLFRAG);
openParts.push(colStrip(-6.0));
// Sector plates on the columns: A to D, white on blue.
const sectC = Object.assign(document.createElement('canvas'), { width: 512, height: 128 });
const tSect = new THREE.CanvasTexture(sectC);
tSect.colorSpace = THREE.SRGBColorSpace;
OUTU.tSect.value = tSect;
const drawSect = () => {
  const c = sectC.getContext('2d')!;
  'ABCD'.split('').forEach((l, i) => {
    c.fillStyle = '#2d327d'; c.fillRect(i * 128, 0, 128, 128);
    c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(i * 128 + 10, 10, 108, 108);
    c.fillStyle = '#fff'; c.font = '700 84px B612, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(l, i * 128 + 64, 70);
  });
  tSect.needsUpdate = true;
};
drawSect();
document.fonts?.ready.then(drawSect);
openParts.push(pstrip(new THREE.PlaneGeometry(1, 0.44).translate(0, 0.62, -5.86), 0.44, COLX, 3, false, /* glsl */`
void main() {
  vec3 c = vec3(0.0);
  float a = 0.0;
  for (int i = 0; i < 6; i++) {
    float x = vL.x + ((float(i) + 0.5) / 6.0 - 0.5) * uSmear;
    if (abs(x) < 0.22) { c += texture2D(tSect, vec2((vI + x / 0.44 + 0.5) / 4.0, vL.y / 0.44 + 0.5 - 0.62 / 0.44)).rgb; a += 1.0; }
  }
  if (a < 0.5) discard;
  gl_FragColor = vec4(litBy(vW, vec3(0.0, 0.0, 1.0), c / a) * 0.4, a / 6.0);
}`, { aI: COLX.map(x => Math.min(3, Math.max(0, Math.floor((x + 70) / 35)))) }));
// Masts on the open ends: a slim pole and a lamp head with a halo.
const MASTX = [-156, -132, -108, -84, 84, 108, 132, 156];
const mastSet = (xs: number[]) => [pstrip(new THREE.PlaneGeometry(1, 4.3).translate(0, 0.25, -6.0), 0.12, xs, 3, false, /* glsl */`
void main() {
  float cov = ${PCOVER('0.12')};
  vec3 N = normalize(vec3(clamp(vL.x / (0.06 + uSmear * 0.5), -1.0, 1.0), 0.0, 1.0));
  vec3 c = litBy(vW, N, vec3(0.16, 0.17, 0.17));
  gl_FragColor = vec4(c, cov);
}`), pstrip(new THREE.PlaneGeometry(1, 1.2).translate(0, 2.3, -5.95), 1.2, xs, 4, true, /* glsl */`
void main() {
  float dx = max(abs(vL.x) - 0.2 - uSmear * 0.5, 0.0), dy = vW.y - 2.3;
  float core = exp(-dx * dx / 0.0004 - dy * dy / 0.0002);
  float r2 = dx * dx + dy * dy;
  float halo = exp(-r2 / 0.03) * 0.15 + exp(-r2 / 0.2) * 0.02;
  float k = 0.4 / (0.4 + uSmear);
  gl_FragColor = vec4(MASTC * (1.0 - uDay) * (core * 12.0 + halo * (1.0 + 2.0 * uRain)) * k, 1.0);
}`)];
openParts.push(...mastSet(MASTX));
// A rural halt: a short, narrow platform with five warm masts, a glass shelter and a clock on a post.
export const HALF_HALT = 85, HUTX = 14;
export const haltParts: THREE.Object3D[] = mastSet([-76, -40, -4, 32, 68]);
{
  const hut = new THREE.Group();
  const mat = plat(/* glsl */`
    float lx = x - ${HUTX}.0;
    if (dot(N, V) > 0.0) N = -N;
    if (vP.y > 0.44) {
      // The roof: dark on top; underneath, a pale soffit with one light strip.
      alb = N.y < -0.5 ? vec3(0.5, 0.5, 0.48) : vec3(0.1, 0.105, 0.11);
      if (N.y < -0.5) { glow = vec3(1.0, 0.9, 0.74) * 1.3 * smoothstep(0.07, 0.04, abs(vP.z + 5.5)) * step(abs(lx), 2.6) * (1.0 - uDay); shade = 0.0; }
    } else if (vP.z > -6.41 && vP.z < -6.3 && abs(lx - 1.9) < 0.52 && vP.y > -1.3) {
      // The departures board: yellow, with rows of small type.
      alb = vec3(0.9, 0.7, 0.07) * (1.0 - 0.55 * step(0.55, fract(vP.y * 9.0)) * step(abs(lx - 1.9), 0.4) * step(0.3, fract(lx * 2.5 + floor(vP.y * 9.0) * 0.37)));
      glow = alb * vec3(1.0, 0.9, 0.74) * 0.25 * (1.0 - uDay);
    } else if (vP.y < -1.4 && vP.z > -6.45) {
      // The bench: slats of pale wood.
      alb = vec3(0.42, 0.3, 0.18) * (0.8 + 0.2 * step(0.2, fract(vP.z * 9.0)));
    } else {
      // Walls of glass in a steel frame; a frosted band runs along the lower part.
      float frame = max(step(2.93, abs(lx)), max(step(0.3, vP.y), step(vP.y, -1.82)));
      frame = max(frame, step(abs(fract(lx / 1.5) - 0.5), 0.02) * step(abs(vP.z + 6.5), 0.06));
      vec3 R = reflect(V, N);
      vec3 glassC = vec3(0.07, 0.09, 0.1);
      glow = skyCol(vec3(R.x, abs(R.y), R.z)) * 0.22 * uDay * (1.0 - frame) + vec3(1.0, 0.88, 0.7) * 0.05 * (1.0 - frame) * (1.0 - uDay);
      alb = mix(mix(glassC, vec3(0.55, 0.57, 0.58), smoothstep(-0.95, -1.0, vP.y) * 0.8), vec3(0.3, 0.31, 0.32), frame);
    }
  `);
  mat.side = THREE.DoubleSide;
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => hut.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(HUTX + x, y, z), mat));
  // Back wall, two side walls, two front posts, a roof and a bench; the front stays open to the track.
  box(6, 2.3, 0.06, 0, -0.75, -6.5);
  box(0.06, 2.3, 1.5, -2.97, -0.75, -5.75);
  box(0.06, 2.3, 1.5, 2.97, -0.75, -5.75);
  box(0.08, 2.3, 0.08, -2.96, -0.75, -4.7);
  box(0.08, 2.3, 0.08, 2.96, -0.75, -4.7);
  box(6.7, 0.1, 2.6, 0, 0.5, -5.45);
  box(3.4, 0.07, 0.42, -0.9, -1.45, -6.2);
  box(1.0, 1.3, 0.05, 1.9, -0.62, -6.4);
  platform.add(noCull(hut));
  haltParts.push(hut);
}
// The station clock: a white face, black hands and a red seconds hand that waits at the top for the minute.
// It hangs under the canopy's edge; at a halt it stands on a post.
export const clocks = ([[-9, 0.78, -2.3, false], [-9, 0.78, -5.9, true]] as [number, number, number, boolean][]).map(([cx, cy, cz, post]) => {
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.86).translate(cx, cy, cz), new THREE.ShaderMaterial({
    uniforms: OUTU,
    transparent: true,
    vertexShader: /* glsl */`varying vec2 vU; varying vec3 vP; void main() { vU = uv * 2.0 - 1.0; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
    varying vec2 vU;
    varying vec3 vP;
    uniform vec3 uClock;
    ${NOISE}
    ${HAZE}
    // A hand: p turns by the hand's angle; the hand runs from tail to len along +y.
    float hand(vec2 p, float a, float len, float tail, float w) {
      float c = cos(a), s = sin(a);
      vec2 q = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
      return step(abs(q.x), w) * step(-tail, q.y) * step(q.y, len);
    }
    void main() {
      float r = length(vU), aa = fwidth(r);
      if (r > 1.0) discard;
      float ang = atan(vU.x, vU.y);
      vec3 c = vec3(0.93, 0.93, 0.9);
      // Twelve bold marks and the minute marks between them.
      float hr = step(abs(fract(ang * 12.0 / 6.28318 + 0.5) - 0.5), 0.07 / 0.52) * step(0.6, r) * step(r, 0.86);
      float mn = step(abs(fract(ang * 60.0 / 6.28318 + 0.5) - 0.5), 0.22) * step(0.78, r) * step(r, 0.86);
      c = mix(c, vec3(0.03), max(hr, mn));
      c = mix(c, vec3(0.03), max(hand(vU, uClock.x, 0.5, 0.14, 0.06), hand(vU, uClock.y, 0.8, 0.18, 0.045)));
      // The seconds hand: red, thin, with a disc near its tip.
      float sh = hand(vU, uClock.z, 0.62, 0.2, 0.014);
      float cs = cos(uClock.z), sn = sin(uClock.z);
      sh = max(sh, step(length(vU - vec2(sn, cs) * 0.56), 0.085));
      c = mix(c, vec3(0.78, 0.05, 0.04), sh);
      // A dark rim holds the face.
      c = mix(c, vec3(0.06), smoothstep(0.9, 0.93, r));
      // By day the face takes the daylight; at night it is lit from within.
      vec3 lit = mix(vec3(1.0, 0.95, 0.85) * 0.75, sunC() * 0.35 + skyA(0.3) * 1.1, uDay);
      gl_FragColor = vec4(c * lit, 1.0 - smoothstep(1.0 - aa * 1.5, 1.0, r));
    }`,
  }));
  face.renderOrder = 4;
  g.add(face);
  const dark = plat(/* glsl */`alb = vec3(0.1, 0.105, 0.11);`);
  // The case behind the face; then a rod up to the canopy, or a post down to the slab.
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 20).rotateX(Math.PI / 2).translate(cx, cy, cz - 0.07), dark));
  g.add(post ? new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 0.1).translate(cx, cy - 0.45 - 1.15, cz - 0.07), dark)
    : new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.05).translate(cx, cy + 0.53, cz - 0.07), dark));
  platform.add(noCull(g));
  return g;
});
// A town station has its station house behind the platform: two floors of plaster under a hipped roof.
export const house = (() => {
  const g = new THREE.Group();
  const roof = new THREE.BoxGeometry(35.6, 3.2, 9.6).translate(0, 6.8, -15.6).toNonIndexed(), p = roof.attributes.position;
  // The roof's top draws in to a ridge.
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 7) { p.setX(i, p.getX(i) * 0.7); p.setZ(i, -15.6); }
  roof.computeVertexNormals();
  const mat = plat(/* glsl */`
    float fy = vP.y + 1.9;
    if (vP.y > 5.21) {
      // Brown tile, in courses.
      alb = vec3(0.21, 0.1, 0.065) * (0.85 + 0.15 * step(0.25, fract(vP.y * 3.0)));
    } else {
      // Warm plaster on a stone base, with a pale band between the floors.
      alb = vec3(0.8, 0.69, 0.49) * (0.94 + 0.06 * vnoise(vec2(x, vP.y) * 0.6));
      alb = mix(alb, vec3(0.5, 0.49, 0.46), step(fy, 0.7));
      alb = mix(alb, vec3(0.86, 0.84, 0.78), step(abs(fy - 4.1), 0.14));
      // Splash zone: a darker, rougher band above the stone base.
      alb *= 1.0 - 0.12 * smoothstep(0.7, 0.78, fy) * smoothstep(1.1, 0.95, fy) * (0.7 + 0.3 * vnoise(vec2(x, fy * 9.0)));
      bool front = N.z > 0.5;
      float u = front ? x : vP.z + 15.6, gap = front ? 4.25 : 4.0, cu = (fract(u / gap + 0.5) - 0.5) * gap, id = floor(u / gap + 0.5);
      if (abs(N.y) < 0.5 && abs(u) < (front ? 16.0 : 3.6)) {
        // Ground floor: tall arched openings; the middle three are doors. Upper floor: windows with green shutters.
        bool door = front && abs(id) < 1.5;
        float y0 = door ? 0.0 : 1.1, top = 3.0;
        float arch = fy > top ? length(vec2(cu, fy - top)) : abs(cu);
        float g0 = step(arch, 0.8) * step(y0, fy) * step(fy, top + 0.8);
        float g1 = step(abs(cu), 0.55) * step(abs(fy - 5.6), 0.75);
        float sh = step(abs(abs(cu) - 0.85), 0.28) * step(abs(fy - 5.6), 0.75);
        float lit0 = step(0.25, hash1(vec2(id, 3.0) + uStn.x)), lit1 = step(0.6, hash1(vec2(id, 7.0) + uStn.x));
        // Grime runs down about 1.5 m from each sill.
        float below = 4.85 - fy;
        float streak = smoothstep(0.45, 0.15, abs(cu)) * smoothstep(0.0, 0.12, below) * smoothstep(1.5, 0.3, below) * (0.6 + 0.4 * vnoise(vec2(cu * 7.0 + id * 5.0, fy * 1.5)));
        alb *= 1.0 - 0.09 * streak;
        alb = mix(alb, vec3(0.1, 0.24, 0.13), sh);
        alb = mix(alb, vec3(0.86, 0.84, 0.78), step(arch, 0.95) * step(y0, fy) * step(fy, top + 0.95) * (1.0 - g0));
        float pane = max(g0, g1);
        // Pane height 0 to 1: a ceiling catches light at the top, the floor stays dark.
        float t = g0 > 0.5 ? (fy - y0) / (top + 0.8 - y0) : (fy - 4.85) / 1.5;
        vec3 inside = vec3(0.05, 0.06, 0.07) * mix(0.55, 1.0, t) + vec3(0.03, 0.032, 0.034) * smoothstep(0.8, 1.0, t);
        alb = mix(alb, inside, pane);
        // Glazing bars cross each ground floor opening.
        float bar = g0 * max(step(abs(cu), 0.035), step(abs(fy - top), 0.035)) * (door ? step(2.2, fy) : 1.0);
        alb = mix(alb, vec3(0.8, 0.78, 0.72), bar);
        // The reveal: a thin shadow just inside each opening edge.
        float edge = g0 > 0.5 ? min(0.8 - arch, fy - y0) : min(0.55 - abs(cu), 0.75 - abs(fy - 5.6));
        float rev = pane * smoothstep(0.075, 0.045, edge);
        alb *= 1.0 - 0.55 * rev;
        glow = vec3(1.0, 0.8, 0.52) * (1.1 * g0 * lit0 + 0.9 * g1 * lit1) * (1.0 - uDay);
        float fres = 0.04 + 0.96 * pow(1.0 - clamp(dot(-V, N), 0.0, 1.0), 5.0);
        glow += skyA(max(reflect(V, N).y, 0.05)) * fres * uDay * pane * (1.0 - bar) * (1.0 - rev);
        shade = 1.0;
      }
    }
  `);
  g.add(new THREE.Mesh(new THREE.BoxGeometry(34, 7.7, 8).translate(0, 1.36, -15.6), mat), new THREE.Mesh(roof, mat));
  platform.add(noCull(g));
  return g;
})();
// The back fence: posts every 2.5 m, two rails and a faint mesh.
export const fence = pstrip(new THREE.PlaneGeometry(1, 1.25).translate(0, -1.3, -10.9), PL, [0], 2, false, /* glsl */`
void main() {
  float x = vW.x - uStn.x;
  float dp = abs(fract(x / 2.5 + 0.5) - 0.5) * 2.5;
  float post = ${PCOVER('0.06', 'dp')};
  float rail = max(smoothstep(0.035, 0.02, abs(vW.y + 0.72)), smoothstep(0.03, 0.015, abs(vW.y + 1.55)));
  // The mesh blurs into a faint veil at speed.
  float mesh = 0.12 * mix(step(0.8, fract(x * 12.0)) + step(0.85, fract(vW.y * 12.0)), 0.35, smoothstep(0.02, 0.15, uSmear));
  float a = clamp(max(max(post, rail), mesh), 0.0, 1.0) * step(abs(x), uPlat.y) * step(vW.y, -0.68);
  if (a < 0.01) discard;
  gl_FragColor = vec4(litBy(vW, vec3(0.0, 0.3, 0.95), vec3(0.07, 0.075, 0.075)), a);
}`);
// Benches and bins: slatted wood on steel legs, and green steel bins.
export const benches = (() => {
  const wood: number[][] = [], steel: number[][] = [], bins: number[][] = [];
  for (const x of [-57, -33, -9, 15, 39, 63]) {
    wood.push([x, -1.45, -7.4, 1.8, 0.07, 0.42], [x, -1.15, -7.62, 1.8, 0.42, 0.05]);
    for (const s of [-0.75, 0.75]) steel.push([x + s, -1.7, -7.4, 0.06, 0.42, 0.4]);
  }
  for (const x of [-45, -21, 27, 51]) bins.push([x, -1.55, -5.4, 0.36, 0.7, 0.36]);
  const mtx = new THREE.Matrix4();
  const make = (parts: number[][], body: string) => {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), plat(body), parts.length);
    parts.forEach(([x, y, z, sx, sy, sz], i) => im.setMatrixAt(i, mtx.makeScale(sx, sy, sz).setPosition(x, y, z)));
    im.frustumCulled = false;
    return im;
  };
  const im = make(wood, /* glsl */`
    // The back stands above y = -1.35; its slats run along x, stacked in y.
    float back = step(-1.35, vP.y);
    float sv = mix((vP.z + 7.4) / 0.42 + 0.5, (vP.y + 1.15) / 0.42 + 0.5, back);
    float sl = sv * 5.0;
    float id = floor(sl);
    float gap = smoothstep(0.05, 0.1, fract(sl)) * smoothstep(0.05, 0.1, 1.0 - fract(sl));
    vec3 wd = vec3(0.62, 0.45, 0.28) * (0.85 + 0.3 * hash1(vec2(id, back)));
    // Grain runs along x.
    wd *= 0.92 + 0.08 * vnoise(vec2(x * 6.0, sl * 3.0));
    // Weathering greys and darkens the wood in patches.
    float wear = smoothstep(0.35, 0.75, vnoise(vec2(x * 0.7, sl * 0.8 + back * 9.0)));
    wd = mix(wd, vec3(dot(wd, vec3(0.33))) * vec3(0.8, 0.78, 0.74), 0.55 * wear);
    alb = mix(vec3(0.05, 0.04, 0.035), wd, mix(0.0, 1.0, gap));
  `);
  const legs = make(steel, /* glsl */`
    alb = vec3(0.13, 0.14, 0.15);
    // A faint sheen on upward faces under the sky.
    alb += vec3(0.05, 0.06, 0.07) * max(N.y, 0.0) * uDay;
  `);
  const bin = make(bins, /* glsl */`
    // Bins stand 24 m apart along the platform; u runs -1 to 1 across a face.
    float cx = mod(x + 9.0, 24.0) - 12.0;
    float u = mix(cx / 0.18, (vP.z + 5.4) / 0.18, step(0.5, abs(N.x)));
    vec3 g = vec3(0.06, 0.16, 0.11) * (1.0 - 0.45 * pow(clamp(abs(u), 0.0, 1.0), 3.0));
    float rim = smoothstep(-1.37, -1.35, vP.y);
    g = mix(g, vec3(0.2, 0.31, 0.24) * (1.0 - 0.3 * pow(clamp(abs(u), 0.0, 1.0), 3.0)), rim);
    float slot = step(0.5, abs(N.z)) * step(abs(cx), 0.09) * step(abs(vP.y + 1.3), 0.025);
    alb = mix(g, vec3(0.01), slot) + vec3(0.04, 0.05, 0.05) * max(N.y, 0.0) * uDay;
  `);
  im.add(legs, bin);
  platform.add(im);
  openParts.push(im);
  return im;
})();
