// @ts-check
// Sonder: the land north of the city, from real elevations.
// Ridges in haze, a faint snow line, lit runs on one slope, houses low down.
// Data: Terrain Tiles on AWS, from NRCan CDEM (see CREDITS.md).
import {
  Mesh, Points, BufferGeometry, BufferAttribute, ShaderMaterial, AdditiveBlending,
} from 'three';
import { SKY } from '../shared/sky.js';
import { WATER } from '../shared/water.js';
import { weather } from '../shared/weather.js';
import { pruneGLSL } from '../shared/glsl-prune.js';
import { DEM } from './northshore-dem.js';

/** The hero's place on the map: latitude, longitude. */
const HOME = [49.2262, -123.0034];
/** Kilometres per degree, north and east, at this latitude. */
const KM = [111.2, 72.75];
/**
 * Distance on the map to distance in the scene, both in metres.
 * Far land comes in closer, so it fits inside the far plane.
 * Heights scale by the same ratio, so each ridge keeps its angle in the view.
 */
const PULL = { a: 11500, r: 22900 };
const pull = d => PULL.a * (1 - Math.exp(-d / PULL.r));
/** Heights grow by this much, so the ridges clear the far city. */
const LIFT = 1.8;

/** Metres above sea level at a map point, bilinear. */
export function demAt(lat, lon) {
  const fx = (lon - DEM.lon0) / DEM.dlon, fz = (lat - DEM.lat0) / DEM.dlat;
  const i = Math.max(0, Math.min(DEM.nx - 2, Math.floor(fx))), j = Math.max(0, Math.min(DEM.nz - 2, Math.floor(fz)));
  const u = Math.min(1, Math.max(0, fx - i)), v = Math.min(1, Math.max(0, fz - j));
  const e = (a, b) => DEM.e[(j + b) * DEM.nx + i + a];
  return (e(0, 0) * (1 - u) + e(1, 0) * u) * (1 - v) + (e(0, 1) * (1 - u) + e(1, 1) * u) * v;
}

/**
 * A map point in the scene.
 * @param {number} lat @param {number} lon @param {number} h Metres above sea level.
 * @param {{ x: number, z: number }} hero The hero's place in the scene.
 * @returns {[number, number, number]}
 */
export function mapToScene(lat, lon, h, hero) {
  const n = (lat - HOME[0]) * KM[0] * 1000, e = (lon - HOME[1]) * KM[1] * 1000;
  const d = Math.hypot(n, e), k = d > 1 ? pull(d) / d : 1;
  return [hero.x + e * k, h * k * LIFT, hero.z - n * k];
}

/**
 * The inlet's water at calm, as the Dev sheet's Water rows set it.
 * The storm adds what weather() adds over its own calm values.
 */
export const WATERV = { swell: 0.006, chop: 0.08, sets: 0.4, rain: 0, ringSize: 0.6 };
const CALM = weather(0);

/** The south shore runs about here; land south of it lies flat under the city. */
const SHORE = [49.284, 49.298];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Lit runs: top and foot of each, latitude and longitude, on the city face of one mountain. */
const RUNS = [
  [[49.3795, -123.0835], [49.3700, -123.0850]],
  [[49.3790, -123.0810], [49.3690, -123.0790]],
  [[49.3785, -123.0785], [49.3720, -123.0745]],
  [[49.3770, -123.0870], [49.3705, -123.0905]],
];

const LAND_VS = /* glsl */`
attribute float aH, aWet;
varying vec3 vW, vN;
varying float vH, vWet;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vH = aH;
  vWet = aWet;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const LAND_FS = /* glsl */`
uniform vec3 uFogC, uAmb;
uniform float uHazeD, uHazeH, uLandHaze, uSnow, uT, uSwell, uChop, uSets, uRings, uRingSize;
varying vec3 vW, vN;
varying float vH, vWet;
${SKY}
${WATER}
float lnHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float lnNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(lnHash(i), lnHash(i + vec2(1, 0)), f.x), mix(lnHash(i + vec2(0, 1)), lnHash(i + 1.0), f.x), f.y);
}
void main() {
  vec3 n = normalize(vN);
  // Forest is near black; the city glow lifts the faces that look south.
  vec3 c = vec3(0.010, 0.013, 0.016) + uAmb * 0.05 * (0.6 + 0.4 * n.y);
  // Snow holds on gentle slopes above the line; trees break it up.
  float line = uSnow + 120.0 * (lnNoise(vW.xz * 0.004) - 0.5);
  float snow = smoothstep(line, line + 140.0, vH) * smoothstep(0.55, 0.85, n.y);
  snow *= 0.55 + 0.45 * lnNoise(vW.xz * 0.03);
  // The city glow lights the snow a pale, warm grey.
  c = mix(c, uFogC * 2.6 + uAmb * 0.7, snow * 0.7);
  // The inlet: calm water that mirrors the haze and the shore lights.
  if (vWet > 0.01) {
    vec3 d = normalize(vW - cameraPosition);
    float sig2;
    float foot = wtFoot(length(vW - cameraPosition), -d.y, 1500.0);
    vec2 slope = wtWaves(vW.xz, uT, foot, uSwell, uChop, uSets, sig2);
    slope += wtRings(vW.xz, uT, foot, uRings, uRingSize, sig2);
    vec3 wn = wtNormal(slope);
    vec3 r = reflect(d, wn);
    r.y = abs(r.y);
    float F = wtFresnel(d, wn);
    // Shore lights stand in columns; rough water draws each into a streak.
    float az = atan(r.x, -r.z) * 500.0, col = floor(az);
    float lamp = step(0.9, lnHash(vec2(col, 3.0))) * smoothstep(0.35, 0.0, abs(fract(az) - 0.5)) * lnHash(vec2(col, 7.0));
    float streak = lamp * exp(-r.y * r.y / (sig2 * 6.0 + 0.0002));
    vec3 w = mix(vec3(0.004, 0.006, 0.008), uFogC * 1.3, F) + vec3(1.0, 0.7, 0.42) * streak * 0.25 * (0.3 + F);
    c = mix(c, w, smoothstep(0.0, 0.6, vWet));
  }
  // Less haze than the city: the land shows as layers, not one wall.
  c = mix(c, uFogC, skHaze(cameraPosition, vW, uHazeD * uLandHaze, uHazeH));
  gl_FragColor = vec4(c, 1.0);
}`;
const LIGHT_VS = /* glsl */`
attribute float aK;
attribute vec3 aTint;
uniform float uHazeD, uLandHaze, uPx;
varying vec3 vC;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uPx * (0.8 + 0.6 * aK);
  vC = aTint * aK * exp(mv.z * uHazeD * uLandHaze * 0.7);
}`;
const LIGHT_FS = /* glsl */`
varying vec3 vC;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(vC * pow(max(1.0 - r, 0.0), 1.6), 1.0);
}`;

/**
 * The North Shore: one land mesh and one set of lights.
 * @param {Record<string, { value: any }>} U The scene's uniforms: uFogC, uAmb, uHazeD, uHazeH.
 * @param {<T>(x: T) => T} keep Records a thing to dispose.
 * @param {{ x: number, z: number }} hero The hero's place in the scene.
 */
export function makeNorthShore(U, keep, hero) {
  const { nx, nz } = DEM, pos = new Float32Array(nx * nz * 3), hs = new Float32Array(nx * nz), wets = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const lat = DEM.lat0 + j * DEM.dlat, lon = DEM.lon0 + i * DEM.dlon, k = j * nx + i;
    // South of the shore the land lies flat; the water sits a little low.
    const h = DEM.e[k] * smooth(SHORE[0], SHORE[1], lat), wet = DEM.e[k] < 2 && lat > SHORE[0];
    hs[k] = h;
    wets[k] = wet ? 1 : 0;
    // South of the shore the city ground covers the land.
    pos.set(mapToScene(lat, lon, wet ? -3 : lat < SHORE[0] ? -2 : Math.max(h, 0.5), hero), k * 3);
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = keep(new BufferGeometry());
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('aH', new BufferAttribute(hs, 1));
  g.setAttribute('aWet', new BufferAttribute(wets, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  const land = new Mesh(g, keep(new ShaderMaterial({
    vertexShader: LAND_VS, fragmentShader: pruneGLSL(LAND_FS), fog: false,
    uniforms: { uFogC: U.uFogC, uAmb: U.uAmb, uHazeD: U.uHazeD, uHazeH: U.uHazeH, uLandHaze: { value: 0.3 }, uSnow: { value: 1050 }, uT: U.uRoomT,
      uSwell: { value: 0 }, uChop: { value: 0 }, uSets: { value: 0 }, uRings: { value: 0 }, uRingSize: { value: 0 } },
  })));
  land.name = 'northshore';
  land.matrixAutoUpdate = false;

  // Lights: the runs, then houses on the low slopes.
  const lp = [], lk = [], lt = [];
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [top, foot] of RUNS) for (let t = 0; t <= 1.0001; t += 1 / 14) {
    const lat = top[0] + (foot[0] - top[0]) * t, lon = top[1] + (foot[1] - top[1]) * t;
    lp.push(...mapToScene(lat, lon, demAt(lat, lon) + 8, hero));
    lk.push(0.9 + 0.2 * r()); lt.push(0.9, 0.95, 1.0);
  }
  for (let n = 0; n < 9000 && lk.length < 1800; n++) {
    const lat = SHORE[1] + r() * 0.07, lon = DEM.lon0 + r() * (DEM.nx - 1) * DEM.dlon, h = demAt(lat, lon);
    // Streets climb to about 350 m; above that is forest.
    if (h < 6 || h > 380 || r() > 1.15 - h / 330) continue;
    lp.push(...mapToScene(lat, lon, h + 4, hero));
    lk.push(0.25 + 0.6 * r() ** 2); lt.push(1.0, 0.72, 0.42);
  }
  const lg = keep(new BufferGeometry());
  lg.setAttribute('position', new BufferAttribute(new Float32Array(lp), 3));
  lg.setAttribute('aK', new BufferAttribute(new Float32Array(lk), 1));
  lg.setAttribute('aTint', new BufferAttribute(new Float32Array(lt), 3));
  const lights = new Points(lg, keep(new ShaderMaterial({
    vertexShader: LIGHT_VS, fragmentShader: LIGHT_FS,
    uniforms: { uHazeD: U.uHazeD, uLandHaze: land.material.uniforms.uLandHaze, uPx: { value: 4 } },
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  })));
  lights.name = 'northshore-lights';
  lights.matrixAutoUpdate = false;
  // The flat city ground ends where the south shore begins.
  const shoreZ = mapToScene(SHORE[0], HOME[1], 0, hero)[2];
  const wu = land.material.uniforms;
  /**
   * Sets the water from the Water rows and the weather.
   * @param {ReturnType<typeof weather>} w
   */
  const water = w => {
    wu.uSwell.value = WATERV.swell + w.swell - CALM.swell;
    wu.uChop.value = WATERV.chop + w.chop - CALM.chop;
    wu.uSets.value = Math.min(1, WATERV.sets + w.sets - CALM.sets);
    wu.uRings.value = Math.min(1, WATERV.rain + w.rings);
    wu.uRingSize.value = WATERV.ringSize;
  };
  water(CALM);
  return { land, lights, shoreZ, water };
}
