// The sky, the clouds and the lights they give the city: the FX lab's Albedo scene, on WebGL2.
// The light is linear; every Albedo shader ends with the renderer's film curve.
// The sky is baked to a small map (shared/atmosphere-gl.ts) when the light or the air changes.
// The cloud deck (shared/clouddeck.ts) marches each frame, before the scene draws.
import * as THREE from 'three';
import { BackSide, Mesh, ShaderMaterial, SphereGeometry, Vector2 } from 'three';
import type { Camera } from 'three';
import { atmosphereFor } from '../../shared/atmosphere.js';
import { SMOKE } from '../../shared/airmulti.js';
import { dayAt } from '../../shared/daytime.js';
import { pruneGLSL } from '../../shared/glsl-prune.js';
import { SKY as SKY_GLSL } from '../../shared/sky.js';
import { makeCloudDeck, OVER_GLSL } from '../../shared/clouddeck.js';
import { AIR_KM, hazeSun, makeSkyBakeGL, SKYBAKE_GLSL, smokeSun } from '../../shared/atmosphere-gl.js';
import { PLACES, sunAt } from '../../shared/sunmoon.js';
import { AHEAD } from '../../shared/megacity/roads.js';
import { renderer, U } from './setup.ts';
import { DECK_Y, QUAY_LOOK } from './view.ts';

// The scene's look, set by Settings and the Dev rows: the lab scene's values.
// haze is the distance in km at which the town haze hides 63 percent.
// smoke is the optical depth of fine grains: 0.04 is a clear day, 0.5 forest-fire smoke.
// summer puts the sun on its path over Vancouver on 21 June.
const OPEN = 17 + 1 / 6;
export const SKY = { hour: OPEN, expo: 0.64, haze: 36, smoke: 0.04, summer: 0, high: 0.3 };
// The cloud deck's own values, from the Dev sheet's Cloud deck group. Cover comes from the weather.
export const DECK: Record<string, number> = { base: 1.4, top: 3.6, dens: 9, pattern: 1, sheet: 7 };
// The weather thickens the haze: 1 is the calm air, 2 halves the seeing.
export const THICK = { k: 1 };
// The fog layer: weather()'s fogD, fogH and sunK.
export const FOG = { d: 0, h: 200, sunK: 1 };
// The town haze lies in a layer 600 m high.
const HAZE_KM = 0.6;
// The night sky's fill on white walls, linear.
const NIGHT = [0.006, 0.011, 0.024];

export const bake = makeSkyBakeGL(THREE, renderer);
const DECK_SKY = /* glsl */`
${SKYBAKE_GLSL}
uniform float uExpo, uNight;
// The night sky: navy, lighter overhead.
vec3 nightAt(vec3 d) { return mix(vec3(0.010, 0.016, 0.034), vec3(0.020, 0.035, 0.075), sqrt(clamp(d.y, 0.0, 1.0))); }
// The moon's glow in the air: a tight ring and a wide veil.
uniform vec3 uMoonD;
vec3 halo(vec3 d) { float m = max(dot(d, uMoonD), 0.0); return vec3(0.55, 0.62, 0.75) * (pow(m, 9000.0) * 0.16 + pow(m, 700.0) * 0.05 + pow(m, 14.0) * 0.02); }
// The sky along a ray, in the frame's own light.
vec3 skyAt(vec3 d) { return sbAt(d) * uExpo + (nightAt(d) + halo(d)) * uNight; }
vec3 cdSky(vec3 d) { return skyAt(d); }`;
export const deck = makeCloudDeck(THREE, renderer, { sky: { glsl: DECK_SKY, u: { ...bake.u, uExpo: U.uExpo, uNight: U.uNight, uMoonD: U.uMoonD } } });

/** The light's uniforms for LIGHT_GLSL, beside U. */
export const LIGHT_U = { ...bake.u, ...deck.overU };
/** The sky, the haze and the fill light for Albedo's shaders. Hosts add U and LIGHT_U to their uniforms. */
export const LIGHT_GLSL = /* glsl */`
${DECK_SKY}
${OVER_GLSL}
uniform vec3 uCam;
uniform float uHaze, uSmoke;
// The sky with its clouds, for mirrors and fill light.
vec3 cloudy(vec3 d) { return cdMirror(skyAt(d), d); }
// How much air lies from the eye to P: an exponential layer H metres high.
float airTo(vec3 P, float H) {
  float dh = P.y - uCam.y, e0 = exp(-uCam.y / H);
  return length(P - uCam) * (abs(dh) < 1.0 ? e0 : (e0 - exp(-P.y / H)) * H / dh);
}
// What the air lets through from P, by channel: blue goes first, so far white walls warm.
vec3 clearAt(vec3 P) {
  return exp(-(airTo(P, ${HAZE_KM * 1000}.0) * uHaze + airTo(P, 1200.0) * ${(AIR_KM.dust / 1000).toExponential(4)}
    + airTo(P, ${SMOKE.km * 1000}.0) * uSmoke * vec3(${SMOKE.ext.map(k => (k / (SMOKE.km * 1000)).toExponential(4)).join(', ')})
    + airTo(P, 8000.0) * vec3(${AIR_KM.gas.map(k => (k / 1000).toExponential(4)).join(', ')})));
}
// Far air is the sky at the horizon: land and sea meet it with no seam.
// Near air is thin, so it takes the paler sky above the red band.
vec3 hazeAt(vec3 d, vec3 clear) { return skyAt(normalize(vec3(d.x, mix(0.003, 0.07, smoothstep(0.0, 0.9, clear.g)), d.z))); }
// The sky's light on a face: four looks round its normal and one overhead.
vec3 fillAt(vec3 N) {
  vec3 k = vec3(N.x, 0.0, N.z), q = vec3(N.z, 0.0, -N.x);
  return (cloudy(normalize(k + q * 0.8 + vec3(0.001, 0.35, 0.0))) + cloudy(normalize(k - q * 0.8 + vec3(0.001, 0.35, 0.0)))
    + cloudy(normalize(k + vec3(0.001, 0.9, 0.0))) + cloudy(normalize(k * 0.4 + vec3(0.001, 1.0, 0.0))) + cloudy(vec3(0.0, 1.0, 0.0))) * 0.2;
}`;

const VS = /* glsl */`
varying vec3 vD;
void main() {
  vD = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
  gl_Position.z = gl_Position.w;
}`;
// The fog layer from the eye up and out: 0 clear, 1 white out.
const DOME = pruneGLSL(/* glsl */`
varying vec3 vD;
uniform vec3 uSunD, uSunC, uFogL;
uniform float uStars, uStarT, uFogD, uFogH, uMirror;
uniform vec2 uRes;
${LIGHT_GLSL}
${SKY_GLSL}
float skyFog(vec3 d) { return 1.0 - exp(-uFogD * uFogH * exp(-uCam.y / uFogH) / max(d.y, 0.004)); }
// The sun's disc: 1 inside, with a darker limb.
float disc(vec3 d, vec3 s, float size) {
  float a = acos(clamp(dot(d, s), -1.0, 1.0)) / size;
  return a >= 1.0 ? 0.0 : (0.4 + 0.6 * sqrt(1.0 - a * a)) * smoothstep(1.0, 0.97, a);
}
// The moon's disc, 0 to 1: a ball lit from where the sun really stands.
float moon(vec3 d, vec3 at, vec3 s, float size) {
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), at)), up = cross(at, right);
  vec2 p = vec2(dot(d, right), dot(d, up)) / sin(size);
  float r2 = dot(p, p);
  if (r2 >= 1.0 || dot(d, at) < 0.0) return 0.0;
  vec3 n = right * p.x + up * p.y - at * sqrt(1.0 - r2);
  // The seas are darker; the far side still catches a little light from the Earth.
  float sea = 0.82 + 0.18 * sin(p.x * 7.0 + 1.3) * sin(p.y * 5.0 - 0.7) * sin((p.x - p.y) * 3.1);
  return (pow(max(dot(n, s), 0.0), 0.75) * sea + 0.012) * smoothstep(1.0, 0.96, r2);
}
void main() {
  vec3 d = normalize(vD);
  vec3 c = skyAt(normalize(vec3(d.x, max(d.y, 0.003), d.z)));
  c += disc(d, uSunD, 0.00465) * uSunC;
  // Half as large again as the real moon, as the eye remembers it.
  c += vec3(1.0, 0.96, 0.88) * moon(d, uMoonD, uSunD, 0.0068) * uNight * 2.2;
  c += skStarField(d, uStarT) * uStars * 0.12;
  // The water's mirror cannot read this frame's march: it takes the small map of the whole sky.
  c = uMirror > 0.5 ? cdMirror(c, d) : cdOver(c, gl_FragCoord.xy / uRes);
  gl_FragColor = vec4(mix(c, uFogL, skyFog(d)), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`);
const SKYU = { uMirror: { value: 0 }, uRes: { value: new Vector2(1, 1) } };
const dome = new Mesh(new SphereGeometry(1, 64, 32), new ShaderMaterial({
  vertexShader: VS, fragmentShader: DOME, uniforms: { ...U, ...LIGHT_U, ...SKYU }, side: BackSide, depthWrite: false, depthTest: false,
}));
dome.frustumCulled = false;
dome.renderOrder = -2;
// Marks the mirror's draws: any camera but the main one.
export function watchMirror(main: Camera) {
  dome.onBeforeRender = (r, _s, cam) => { SKYU.uMirror.value = cam === main ? 0 : 1; r.getDrawingBufferSize(SKYU.uRes.value); };
}
export const sky = [dome];

// The clock is daytime.js's staged day: the sun is up from 6 to 18, the moon high every night.
// Both views share one sun: at 17:10 it stands 41 degrees left of the quay's axis.
// The June sun stands 12 degrees left, so its sunset shows in the frame.
const openingSun = dayAt(OPEN, { moon: 'high' }).sun;
const quayTurn = (deg: number) => QUAY_LOOK - Math.PI / 2 + deg * Math.PI / 180 - Math.atan2(openingSun[2], openingSun[0]);
const turned = (v: readonly number[]): [number, number, number] => {
  const turn = quayTurn(SKY.summer ? -12 : -41);
  const c = Math.cos(turn), s = Math.sin(turn);
  return [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c];
};
// The sun over Vancouver on 21 June; the hour is Pacific daylight time.
const june = (hour: number) => sunAt(new Date(Date.UTC(2026, 5, 21) + (hour + 7) * 3600e3), ...PLACES.vancouver as [number, number]);
// Both paths set at the same bearing.
const SLANT = (() => { const a = dayAt(18).sun, b = june(21.27).dir; return Math.atan2(a[2], a[0]) - Math.atan2(b[2], b[0]); })();
const dayOf = (hour: number) => {
  if (!SKY.summer) return dayAt(hour, { moon: 'high' });
  const s = june(hour), deg = s.altitude * 180 / Math.PI, c = Math.cos(SLANT), n = Math.sin(SLANT);
  // Night, moon and stars follow the sun's height, as on the staged day.
  return { ...dayAt(hour < 13.2 ? 6 + deg / 15 : 18 - deg / 15, { moon: 'high' }), sun: [s.dir[0] * c - s.dir[2] * n, s.dir[1], s.dir[0] * n + s.dir[2] * c] };
};
const airOf = (d: { sun: number[], moon: number[] }) => atmosphereFor(turned(d.sun), turned(d.moon), { eyeKm: (DECK_Y + 1.62) / 1000, multi: true });
// The sun stands 6 degrees down, civil dusk, at 18.40. The exposure holds past it.
const DUSK = 18.4007;
const lum = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

// A count that steps at each change of light: the fill light waits for it.
export const lightTick = { n: 0 };
let due = true, duskE = 0;
const cover = { k: 0.3 };
/** Asks for new light; lightNow() sets it before the next frame. */
export function light() { due = true; }
/** The cloud cover from the weather, 0 to 1. */
export function setCover(k: number) { cover.k = k; due = true; }

// Sets the sun, the sky, the clouds and the city's lights.
export function lightNow() {
  if (!due) return;
  due = false;
  lightTick.n++;
  const t = dayOf(SKY.hour), a = airOf(t), low = -Math.asin(t.sun[1]) * 180 / Math.PI;
  // The night's own light takes over as the dusk fades, 4 to 11 degrees down.
  const n = Math.max(t.night, Math.min(1, Math.max(0, (low - 4) / 7)));
  duskE ||= airOf(dayAt(DUSK, { moon: 'high' })).exposure;
  const haze = THICK.k / SKY.haze, smoke = SKY.smoke;
  // A full deck is brighter than the ground it shades; the camera closes a little.
  const E = Math.min(a.exposure, duskE), e = E * SKY.expo * (1 - 0.35 * cover.k ** 3);
  // The moon is the key light when it outshines the sun.
  const moonKey = lum(a.moonLight) > lum(a.sunLight), kd = moonKey ? a.moon.dir : a.sun.dir;
  const red = smokeSun(kd[1], smoke), kc = (moonKey ? a.moonLight : a.sunLight).map((c, i) => c * hazeSun(kd[1], haze, HAZE_KM) * red[i] * FOG.sunK);
  U.uExpo.value = e;
  // The night sky and its moon wait for the sun to set, then rise until civil dusk.
  U.uNight.value = n * Math.min(1, Math.max(0, -Math.asin(a.sun.dir[1]) * 180 / Math.PI / 6));
  U.uStars.value = t.stars;
  U.uMoonD.value.set(...turned(t.moon));
  U.uSunD.value.set(a.sun.dir[0], a.sun.dir[1], a.sun.dir[2]);
  const disc = smokeSun(a.sun.dir[1], smoke);
  U.uSunC.value.set(...a.sunLight.map((c, i) => c * e * 60 * hazeSun(a.sun.dir[1], haze, HAZE_KM) * disc[i]) as [number, number, number]);
  // By day the lamps fade against the sky; they are full from civil dusk.
  U.uLampK.value = Math.sqrt(Math.max(0, (E / duskE - 0.02) / 0.98));
  U.uKeyD.value.set(kd[0], kd[1], kd[2]);
  // A white wall throws back the key light over pi.
  U.uKeyC.value.set(...kc.map(c => c * e / Math.PI) as [number, number, number]);
  U.uSky.value.set(...a.ambient.map((c, i) => c * e + NIGHT[i] * n) as [number, number, number]);
  // White streets and walls throw a strong bounce onto shaded faces.
  const up = Math.max(kd[1], 0) / Math.PI;
  U.uBounce.value.set(...a.ambient.map((c, i) => (kc[i] * up * (1 - 0.75 * cover.k ** 2) + c) * e * 0.62 + NIGHT[i] * n * 0.5) as [number, number, number]);
  U.uHaze.value = haze / 1000;
  U.uSmoke.value = smoke;
  // The haze colour for the rain, the spray and the fog layer: the sky's own light.
  U.uFogC.value.set(...a.ambient.map((c, i) => c * e * 0.9 + NIGHT[i] * n) as [number, number, number]);
  // The fog takes the haze's light, greyer: it scatters every colour alike.
  const fc = U.uFogC.value, fg = lum([fc.x, fc.y, fc.z]);
  U.uFogL.value.set(fc.x + (fg - fc.x) * 0.6, fc.y + (fg - fc.y) * 0.6, fc.z + (fg - fc.z) * 0.6);
  U.uFogD.value = FOG.d;
  U.uFogH.value = FOG.h;
  bake.render({ dir: a.sun.dir, sunE: a.sunE, eyeKm: (DECK_Y + 1.62) / 1000, haze, hazeKm: HAZE_KM, smoke });
  // High cloud keeps the sun until it stands 5 degrees down; then the moon takes over.
  const late = a.sun.dir[1] < -0.087, cd = late ? a.moon.dir : a.sun.dir;
  const gain = late ? lum(a.moonLight) / Math.max(1e-9, lum(bake.sunShare(cd[1]))) : a.sunE;
  deck.light({ dir: cd, gain: gain * e / Math.PI * FOG.sunK, night: NIGHT.map(c => c * n * 0.5), haze, hazeKm: HAZE_KM, smoke });
  deck.set({ ...DECK, cover: cover.k, high: SKY.high });
  // The clouds' shadow covers 26 km round the city, moved toward the sun by their height.
  const lean = 2500 / Math.max(kd[1], 0.12);
  deck.shadeBox(AHEAD[0] * 7000 + kd[0] * lean, AHEAD[1] * 7000 + kd[2] * lean, 26000);
}
