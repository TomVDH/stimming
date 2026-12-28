// Water jets that rise from the ground and fall back, for a square or a basin.
// Each drop flies as a thrown thing does, so no state is kept: its place follows from the time alone.
// WebGL2, three.js 0.170 to 0.187. The streaks come from precipfield.js. Front: fountain-fx.ts.
import { DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from 'three';
import type { DirectionalLight, HemisphereLight, Scene, WebGLRenderer } from 'three';
import { PRECIPFIELD } from '../precipfield.js';
import { FOUNTAIN_FX } from './fountain-fx.js';

/** One jet: the nozzle, how high it rises in metres, and its turn in the pattern, 0 to 1. */
export interface Jet { x: number; y: number; z: number; high: number; turn: number }
/** What the fountain needs from the host. key is the sun or the moon, and fill the sky. drops is how many each jet has. values holds the knobs of FOUNTAIN_FX. */
export interface FountainPlace { renderer: WebGLRenderer; scene: Scene; key: DirectionalLight; fill: HemisphereLight; jets: readonly Jet[]; drops?: number; values?: Record<string, number> }
/** Metres per second, each second. */
export const G = 9.81;
/** The seconds that a drop flies, from the nozzle up and back to its height. */
export const flight = (high: number) => 2 * Math.sqrt(2 * high / G);
/** The height of a jet against its full one at time t, as the shader has it. pattern: 0 steady, 1 wave, 2 bursts. */
export function level(t: number, turn: number, { pattern, sink, period }: Record<string, number>): number {
  const at = t / period - turn, part = at - Math.floor(at);
  if (pattern < 0.5) return 1;
  return pattern < 1.5 ? 1 - sink * (0.5 + 0.5 * Math.cos(2 * Math.PI * part)) : part < 0.5 ? 1 : 1 - sink;
}

const VERTEX = /* glsl */`
attribute vec4 aJet;
attribute vec3 aDrop;
uniform float uTime, uPeriod, uDepth, uHigh, uSpread, uRadius, uSplash, uLampGain, uFlight;
uniform int uPattern;
uniform vec2 uFrame, uWind;
uniform vec3 uSun, uSunC, uSky;
varying vec2 vQ;
varying vec4 vCol;
varying float vLen, vW, vKind;
const float G = ${G.toFixed(2)};
float level(float t) {
  float at = t / uPeriod - aDrop.z, part = fract(at);
  if (uPattern == 0) return 1.0;
  return uPattern == 1 ? 1.0 - uDepth * (0.5 + 0.5 * cos(6.283185 * part)) : part < 0.5 ? 1.0 : 1.0 - uDepth;
}
void main() {
  gl_Position = pfOff;
  vQ = vec2(0.0); vCol = vec4(0.0); vLen = vW = 0.0; vKind = aDrop.y;
  float high = aJet.w * uHigh;
  // The same flight time for all drops keeps each one's round even, whatever the pattern does.
  float turns = uTime / uFlight + aDrop.x, n = floor(turns), age = (turns - n) * uFlight, born = uTime - age;
  vec3 r = pfHash3(aDrop.x * 417.3 + mod(n, 61.0) * 7.13 + dot(aJet.xz, vec2(3.7, 9.1)));
  vec3 foot = aJet.xyz, sun = uSunC * fieldSun(foot + vec3(0.0, 0.5, 0.0), vec3(0.0, 1.0, 0.0), uSun, 0.05);
  vec3 lamps = uLampGain * lampAt(foot + vec3(0.0, 0.8, 0.0), vec3(0.0));
  float a = 6.283185 * r.x;
  mat4 pv = projectionMatrix * viewMatrix;
  if (aDrop.y > 1.5) {
    // The foam and the rings lie flat round the foot.
    float now = level(uTime - 0.6 * flightOf(high));
    float wide = 0.55 + 0.35 * sqrt(high * now);
    vQ = position.xy * 2.0;
    vLen = uTime * 1.3 + aDrop.z * 9.0;
    vW = wide;
    vCol = vec4((sun * 0.8 * max(uSun.y, 0.0) + uSky + lamps) * 0.32, uSplash * smoothstep(0.02, 0.4, high * now));
    gl_Position = pv * vec4(foot + vec3(position.x * 2.0 * wide, 0.015, -position.y * 2.0 * wide), 1.0);
    return;
  }
  vec3 p, vel;
  float rad = uRadius * (0.6 + 0.8 * r.z), clear = 1.0;
  if (aDrop.y > 0.5) {
    // A splash: a small hop outward from where the water lands.
    float strong = level(born - 0.6 * flightOf(high)) * high, up = (0.7 + 1.3 * r.y) * min(1.0, 0.45 + 0.35 * strong), hop = 2.0 * up / G;
    age = mod(age, max(hop, 0.05) * 1.6);
    if (age > hop || strong < 0.05) return;
    vec2 out2 = vec2(cos(a), sin(a));
    vel = vec3(out2.x * 0.55, up - G * age, out2.y * 0.55);
    p = foot + vec3(out2.x, 0.0, out2.y) * (0.05 + 0.22 * r.z + 0.55 * age) + vec3(0.0, up * age - 0.5 * G * age * age, 0.0);
    rad *= 0.55;
    clear = uSplash * 0.8;
  } else {
    float rise = level(born) * high * (0.86 + 0.14 * r.y), fly = flightOf(rise);
    // The drop is back on the ground.
    if (rise < 0.03 || age > fly) return;
    float lean = uSpread * sqrt(r.z), v0 = sqrt(2.0 * G * rise);
    vec3 dir = vec3(cos(a) * sin(lean), cos(lean), sin(a) * sin(lean));
    // The air tears the jet apart on its way, and the wind takes the drops along.
    vec2 push = uWind * 0.5;
    vel = dir * v0 + vec3(push.x * age, -G * age, push.y * age);
    p = foot + dir * v0 * age + vec3(0.5 * push.x * age * age, -0.5 * G * age * age, 0.5 * push.y * age * age);
    p.xz += vec2(cos(a * 3.0), sin(a * 5.0)) * 0.05 * age;
    // The column is thick at the nozzle, and loose drops come down.
    float t = age / fly;
    rad *= mix(1.35, 0.6, smoothstep(0.1, 0.65, t));
    clear = mix(0.7, 0.42, smoothstep(0.3, 0.7, t));
  }
  vec4 c1 = pv * vec4(p, 1.0), c0 = pv * vec4(p - vel * 0.028, 1.0);
  if (c1.w < 0.3 || c0.w < 0.3) return;
  float px = uFrame.y * abs(projectionMatrix[1][1]) / (2.0 * c1.w), own = rad * px;
  PfStreak s = pfStreak(pfPx(c0, uFrame), pfPx(c1, uFrame), pfWidth(own, 0.0, 26.0), pfPlaneCorner(position.xy), uFrame, c1.z / c1.w);
  vQ = s.q; vLen = s.len; vW = s.w;
  // Water throws the sun on: it is brightest with the sun behind it.
  vec3 view = normalize(p - cameraPosition);
  float glare = 0.4 + 1.5 * pow(max(dot(view, uSun), 0.0), 6.0) + 0.35 * max(-dot(view, uSun), 0.0);
  vCol = vec4((sun * glare + uSky + lamps) * 0.32, clear * clamp(own / s.w, 0.0, 1.0));
  gl_Position = s.pos;
}`;
const FRAGMENT = /* glsl */`
varying vec2 vQ;
varying vec4 vCol;
varying float vLen, vW, vKind;
void main() {
  float a;
  if (vKind > 1.5) {
    float d = length(vQ), at = atan(vQ.y, vQ.x);
    if (d >= 1.0) discard;
    // Loose foam in the middle, and rings that run out from it.
    float foam = smoothstep(0.42, 0.05, d + 0.07 * sin(at * 5.0 + vLen) + 0.05 * sin(at * 11.0 - vLen * 1.7));
    float rings = pow(0.5 + 0.5 * sin((d * vW * 5.5 - vLen * 0.8) * 6.283185), 3.0) * smoothstep(1.0, 0.45, d) * smoothstep(0.1, 0.35, d);
    a = 0.6 * foam + 0.22 * rings;
  } else a = pfCover(vQ, vLen, vW);
  a *= vCol.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vCol.rgb, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Makes the fountain. No water flies before build(). */
export function makeFountain({ renderer, scene, key, fill, jets, drops = 200, values = { ...FOUNTAIN_FX.defaults } }: FountainPlace) {
  const own = {
    uTime: { value: 40 }, uPeriod: { value: 1 }, uDepth: { value: 0 }, uHigh: { value: 1 }, uSpread: { value: 0 }, uRadius: { value: 0 }, uSplash: { value: 0 }, uLampGain: { value: 0 }, uFlight: { value: 1 }, uPattern: { value: 0 },
    uFrame: { value: new Vector2() }, uWind: { value: new Vector2() }, uSun: { value: new Vector3() }, uSunC: { value: new Vector3() }, uSky: { value: new Vector3() },
  };
  const most = Math.max(0.1, ...jets.map(j => j.high));
  let mesh: Mesh<InstancedBufferGeometry, ShaderMaterial> | null = null, shown = true;
  /** Takes the light and the size of the picture that it draws to. */
  function tell() {
    const to = renderer.getRenderTarget();
    if (to) own.uFrame.value.set(to.width, to.height); else renderer.getDrawingBufferSize(own.uFrame.value);
    own.uSun.value.copy(key.position).sub(key.target.position).normalize();
    own.uSunC.value.setFromColor(key.color).multiplyScalar(key.intensity * values.light);
    own.uSky.value.setFromColor(fill.color).multiplyScalar(fill.intensity * values.light);
    own.uLampGain.value = values.lamps;
    own.uPattern.value = Math.round(values.pattern);
    own.uDepth.value = values.sink;
    own.uPeriod.value = Math.max(0.1, values.period);
    own.uHigh.value = values.rise;
    own.uSpread.value = values.spread * Math.PI / 180;
    own.uRadius.value = values.width / 100;
    own.uSplash.value = values.splash;
    own.uFlight.value = flight(most * values.rise);
  }
  /** Makes the drops. light is the GLSL that has fieldSun() and lampAt(), and uniforms its own. */
  function build(light: string, uniforms: Record<string, { value: unknown }>) {
    const quad = new PlaneGeometry(1, 1), geo = new InstancedBufferGeometry(), count = jets.length * (drops + 1), at = new Float32Array(count * 4), kind = new Float32Array(count * 3);
    geo.index = quad.index;
    geo.setAttribute('position', quad.attributes.position);
    let n = 0;
    const put = ({ x, y, z, high, turn }: Jet, part: number, what: number) => { at.set([x, y, z, high], 4 * n); kind.set([part, what, turn], 3 * n++); };
    // The flat foam comes first, so that the drops lie over it. Then one drop of each jet at a time: Density leaves out the last ones of all.
    for (const j of jets) put(j, 0, 2);
    for (let i = 0; i < drops; i++) jets.forEach((j, k) => put(j, (i * 0.618034 + k * 0.377) % 1, i % 4 === 3 ? 1 : 0));
    geo.setAttribute('aJet', new InstancedBufferAttribute(at, 4));
    geo.setAttribute('aDrop', new InstancedBufferAttribute(kind, 3));
    mesh = new Mesh(geo, new ShaderMaterial({
      uniforms: { ...uniforms, ...own }, transparent: true, depthWrite: false, side: DoubleSide,
      vertexShader: `${PRECIPFIELD}\n${light}\nfloat flightOf(float high) { return 2.0 * sqrt(2.0 * max(high, 0.0) / ${G.toFixed(2)}); }\n${VERTEX}`,
      fragmentShader: PRECIPFIELD + FRAGMENT,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    mesh.onBeforeRender = tell;
    scene.add(mesh);
    step(0);
  }
  /** Moves the water on by dt seconds. wind is the air's way in m/s. */
  function step(dt: number, wind: { x: number; z: number } = { x: 0, z: 0 }) {
    own.uTime.value += dt;
    if (dt) own.uWind.value.set(wind.x, wind.z).multiplyScalar(values.drift);
    if (!mesh) return;
    const n = Math.round(drops * values.amount);
    mesh.geometry.instanceCount = n ? jets.length * (n + 1) : 0;
    mesh.visible = shown && n > 0;
  }
  /** Shows the water, or takes it away. */
  function show(on: boolean) { shown = on; step(0); }
  return { values, build, step, show };
}
export type Fountain = ReturnType<typeof makeFountain>;
