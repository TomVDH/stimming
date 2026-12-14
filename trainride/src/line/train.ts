// Load order: props/gantries runs first.
import '../props/gantries.ts';
import * as THREE from 'three';
import { NL, NOISE, out } from '../world/base.ts';
import { OUTU } from '../world/land.ts';
import { HAZE } from '../sky/haze.ts';

// The carriage's lit panes throw warm light out onto the rain and the parapet.
// They fade by day.
export const TRAIN = /* glsl */`
uniform float uCamX;
const vec3 LAMPC = vec3(1.0, 0.8, 0.58);
float trainLight(vec3 P) {
  // Panes repeat every 2.4 m along the train; each is 1.5 m wide.
  float f = abs(fract((P.x - uCamX) / 2.4 + 0.5) - 0.5) * 2.4;
  float d = max(-P.z, 0.0);
  // With distance the pane edges blur into a band.
  float pane = mix(smoothstep(0.85, 0.65, f), 0.62, smoothstep(0.0, 9.0, d) * 0.7);
  float band = smoothstep(0.6 + d * 0.7, 0.3 + d * 0.4, abs(P.y - 0.05));
  return pane * band / (1.0 + d * d * 0.3);
}`;

// Tunnels: uTun holds the near tunnel's mouths in world x, or far off when none is near.
export const TUNL = /* glsl */`
uniform vec2 uTun;
const vec3 TLAMPC = vec3(1.0, 0.88, 0.72);
// 1 inside the near tunnel, 0 outside.
float tunIn(float x) { return step(uTun.x, x) * step(x, uTun.y); }
// Daylight reaches in from each mouth and fades over some 25 m.
float tunDay(float x) { return min(1.0, exp(-(x - uTun.x) / 25.0) + exp(-(uTun.y - x) / 25.0)); }
// The wall lamps every 25 m, high on the far wall, light a point P.
vec3 tunLamps(vec3 P, vec3 N) {
  float x0 = floor(P.x / 25.0 + 0.5) * 25.0;
  vec3 c = vec3(0.0);
  for (int k = -1; k <= 1; k++) {
    vec3 L = vec3(x0 + float(k) * 25.0, 2.3, -10.2) - P;
    float d2 = dot(L, L);
    c += TLAMPC * 2.5 / (d2 + 1.0) * max(dot(N, L * inversesqrt(d2)) * 0.95 + 0.05, 0.0);
  }
  return c;
}`;

/* The viaduct: a concrete parapet below the window. */
export const parapet = new THREE.Mesh(new THREE.BoxGeometry(400, 1.0, 0.4).translate(0, -2.1, -4.0), new THREE.ShaderMaterial({
  uniforms: OUTU,
  vertexShader: /* glsl */`varying vec3 vP; varying vec3 vN; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`
  varying vec3 vP;
  varying vec3 vN;
  uniform vec4 uLP[${NL}];
  uniform float uSmear;
  ${NOISE}
  ${TRAIN}
  ${HAZE}
  uniform vec2 uStn;
  void main() {
    // The parapet gives way to the platform at a station.
    if (abs(vP.x - uStn.x) < uStn.y) discard;
    vec3 N = normalize(vN);
    // Night: dark concrete, lit by the panes and pooled under each lamp.
    vec3 c = vec3(0.004, 0.005, 0.007) + vec3(1.0, 0.66, 0.36) * trainLight(vP) * 0.05;
    for (int i = 0; i < ${NL}; i++) {
      vec3 L = uLP[i].xyz - vP;
      float d = length(L);
      c += LAMPC * uLP[i].w * 1.6 / (d * d + 1.0) * max(dot(N, L / d) * 0.8 + 0.2, 0.0);
    }
    c *= 0.35;
    // Day: weathered concrete; the joints every 3 m blur with the smear.
    float j = (0.5 - abs(fract(vP.x / 3.0) - 0.5)) * 3.0;
    float joint = (1.0 - smoothstep(0.0, 0.02 + uSmear * 0.5, j)) * 0.04 / (0.04 + uSmear);
    vec3 alb = vec3(0.3, 0.29, 0.27) * (0.85 + 0.3 * vnoise(vec2(vP.x * 0.4, vP.y * 9.0))) * (1.0 - 0.6 * joint);
    gl_FragColor = vec4(mix(c, alb * (sunC() * max(dot(N, uSun), 0.0) + skyA(N.y)), uDay), 1.0);
  }`,
}));
parapet.frustumCulled = false;
// The parapet stays out: the line now runs on an embankment beside a second track.

/* Lamp posts every 28 m: a steel post, a slim head, an LED bar and its beam. */
// Each part is a quad that the shader smears by the train speed.
// uSmear is the travel in metres during one frame's shutter.
export const LAMPS = 9;
export const lampX = new Float32Array(LAMPS), lampK = new Float32Array(LAMPS).fill(1);
export const lampAttrs: THREE.InstancedBufferAttribute[] = [];
const QF = /* glsl */`
uniform float uSmear;
varying vec2 vL;
varying vec3 vW;
varying float vK;
${TRAIN}
${HAZE}`;
function strip(geo: THREE.BufferGeometry, w: number, cy: number, add: boolean, order: number, frag: string) {
  const g = new THREE.InstancedBufferGeometry().copy(geo as THREE.InstancedBufferGeometry);
  g.instanceCount = LAMPS;
  for (const [name, arr] of [['aX', lampX], ['aK', lampK]] as const) {
    const a = new THREE.InstancedBufferAttribute(arr, 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(name, a);
    lampAttrs.push(a);
  }
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: OUTU,
    transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */`
    attribute float aX, aK;
    uniform float uSmear;
    varying vec2 vL;
    varying vec3 vW;
    varying float vK;
    void main() {
      vec3 p = position;
      // The local quad is 1 m wide; it stretches by the smear.
      p.x *= ${w.toFixed(3)} + uSmear;
      vL = vec2(p.x, p.y - ${cy.toFixed(3)});
      vK = aK;
      // A mast inside a tunnel is not drawn.
      if (aK < -1.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec4 w = modelMatrix * vec4(p + vec3(aX, 0.0, 0.0), 1.0);
      vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
    fragmentShader: QF + frag,
  }));
  m.frustumCulled = false;
  m.renderOrder = order;
  m.name = 'mast';
  out.add(m);
}
// A box shape convolved with the motion box: a trapezoid of cover.
const COVER = (w: string) => /* glsl */`clamp((${w} + uSmear + 0.001 - abs(vL.x) * 2.0) / (2.0 * uSmear + 0.002), 0.0, 1.0) * min(1.0, ${w} / (uSmear + 0.001))`;
strip(new THREE.PlaneGeometry(1, 7.4).translate(0, 1.1, -2.8), 0.34, 1.1, false, 3, /* glsl */`
void main() {
  // A mast zips past in a few frames; the blur keeps more of its body, so it reads.
  float cov = pow(${COVER('0.34')}, 0.55);
  // An H-beam catenary mast: two lit flanges round a darker web, blurred by the smear.
  float fl = mix(smoothstep(0.1, 0.14, abs(vL.x)), 0.5, smoothstep(0.02, 0.15, uSmear));
  float k = max(vK, 0.0);
  vec3 cn = vec3(0.003, 0.003, 0.004) + vec3(1.0, 0.66, 0.36) * trainLight(vW) * 0.03;
  cn += LAMPC * k * 0.06 * exp(-max(0.1 - vW.y, 0.0) * 1.5) * step(vW.y, 0.23);
  vec3 N = normalize(vec3(clamp(vL.x / (0.17 + uSmear * 0.5), -1.0, 1.0), 0.0, 1.0));
  // Dark galvanised steel, a silhouette against the bright view.
  vec3 cd = vec3(0.05, 0.052, 0.055) * (sunC() * max(dot(N, uSun), 0.0) + skyA(0.0) * 0.8);
  vec3 c = mix(cn, cd, uDay) * (0.55 + 0.6 * fl);
  // The cantilever bracket and its insulator sit near the top.
  c = mix(c, mix(vec3(0.01), vec3(0.25, 0.23, 0.2), uDay), smoothstep(0.04, 0.0, abs(vW.y - 3.9)) * 0.8);
  // At rest the mast is solid: no view shows through it.
  gl_FragColor = vec4(c, cov);
}`);
strip(new THREE.PlaneGeometry(1, 0.16).translate(0, 0.16, -2.72), 0.5, 0.16, false, 3, /* glsl */`
void main() {
  // Masts without a lamp carry no head.
  float cov = ${COVER('0.5')} * (1.0 - smoothstep(0.034, 0.044, abs(vL.y))) * step(-0.5, vK);
  // The lower lip catches its own glow; by day the top catches the sun.
  vec3 cn = vec3(0.004) + LAMPC * max(vK, 0.0) * 0.03 * smoothstep(0.0, -0.04, vL.y);
  vec3 cd = vec3(0.08, 0.085, 0.09) * (sunC() * uSun.y * smoothstep(-0.02, 0.03, vL.y) + skyA(0.5));
  gl_FragColor = vec4(mix(cn, cd, uDay), cov);
}`);
strip(new THREE.PlaneGeometry(1, 2.2).translate(0, -1.0, -2.68), 3.2, -1.0, true, 4, /* glsl */`
void main() {
  // The beam falls and widens below the bar; rain makes it visible.
  float y = 0.1 - vW.y;
  float spread = 0.2 + y * 0.42, sx2 = spread * spread + uSmear * uSmear * 0.12;
  float beam = exp(-vL.x * vL.x / sx2) * spread / sqrt(sx2);
  beam *= smoothstep(0.0, 0.08, y) / (1.0 + y * y * 0.6) * smoothstep(2.15, 1.7, y);
  beam *= smoothstep(1.6 + uSmear * 0.5, 1.1 + uSmear * 0.5, abs(vL.x));
  // Close by, the flat beam would fill the window as a pale panel; it fades out.
  beam *= smoothstep(4.0, 9.0, length(vW - cameraPosition));
  gl_FragColor = vec4(LAMPC * max(vK, 0.0) * (1.0 - uDay) * beam * (0.04 + 0.5 * uRain) * 0.5, 1.0);
}`);
strip(new THREE.PlaneGeometry(1, 1.0).translate(0, 0.1, -2.67), 1.6, 0.1, true, 4, /* glsl */`
void main() {
  // The LED bar under the head: a thin hot line with a soft halo.
  float dx = max(abs(vL.x) - 0.22 - uSmear * 0.5, 0.0), dy = vL.y;
  float core = exp(-dx * dx / 0.0003 - dy * dy / 0.0001);
  float r2 = dx * dx + dy * dy;
  float halo = (exp(-r2 / 0.02) * 0.12 + exp(-r2 / 0.12) * 0.02) * smoothstep(0.5, 0.35, abs(dy)) * smoothstep(0.8, 0.6, dx);
  // The light spreads over its smear, so a fast lamp dims.
  float k = 0.44 / (0.44 + uSmear);
  gl_FragColor = vec4(LAMPC * max(vK, 0.0) * (1.0 - uDay) * (core * 14.0 + halo * 1.2) * k, 1.0);
}`);
