// The sky, the clouds and the lights they give the city: the FX lab's Albedo scene, on WebGL2.
// The light is linear; every Albedo shader ends with the renderer's film curve.
// The sky is baked to a small map (shared/atmosphere-gl.ts) when the light or the air changes.
// The cloud deck (shared/clouddeck.ts) marches each frame, before the scene draws.
import * as THREE from 'three';
import { BackSide, Mesh, ShaderMaterial, SphereGeometry, Vector2 } from 'three';
import type { Camera } from 'three';
import { BAY, bayWeather, makeBayLight } from '../../shared/bay-light.js';
import { CLOUDDECK_FX } from '../../shared/clouddeck-fx.js';
import { fxValues } from '../../shared/fxrows.js';
import { SMOKE } from '../../shared/airmulti.js';
import { pruneGLSL } from '../../shared/glsl-prune.js';
import { SKY as SKY_GLSL } from '../../shared/sky.js';
import { makeCloudDeck, OVER_GLSL } from '../../shared/clouddeck.js';
import { AIR_KM, hazeSun, makeSkyBakeGL, SKYBAKE_GLSL, smokeSun } from '../../shared/atmosphere-gl.js';
import { AHEAD } from '../../shared/megacity/roads.js';
import { renderer, TOY, U } from './setup.ts';

// The scene's look, set by Settings and the Dev rows: the lab scene's values.
// haze is the distance in km at which the town haze hides 63 percent.
// smoke is the optical depth of fine grains: 0.04 is a clear day, 0.5 forest-fire smoke.
// summer puts the sun on its path over Vancouver on 21 June.
export const SKY = { hour: BAY.hour, expo: BAY.expo, haze: BAY.haze, smoke: BAY.smoke, summer: 0 };
export const DECK = fxValues(CLOUDDECK_FX, TOY);
const HAZE_KM = BAY.hazeKm;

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

const illuminate = makeBayLight(AHEAD, bake, hazeSun, smokeSun);

// A count that steps at each change of light: the fill light waits for it.
export const lightTick = { n: 0 };
let due = true, air = bayWeather();
/** Asks for new light; lightNow() sets it before the next frame. */
export function light() { due = true; }
export function setAir(next: ReturnType<typeof bayWeather>) {
  air = next;
  light();
}

// Sets the sun, the sky, the clouds and the city's lights.
export function lightNow() {
  if (!due) return;
  due = false;
  lightTick.n++;
  const l = illuminate(SKY, { ...air, cover: DECK.cover }), { kd } = l;
  U.uExpo.value = l.e;
  U.uNight.value = l.night;
  U.uStars.value = l.stars;
  U.uMoonD.value.fromArray(l.moon);
  U.uSunD.value.fromArray(l.sun);
  U.uSunC.value.fromArray(l.sunC);
  U.uLampK.value = l.lamp;
  U.uKeyD.value.fromArray(kd);
  U.uKeyC.value.fromArray(l.key);
  U.uSky.value.fromArray(l.sky);
  U.uBounce.value.fromArray(l.bounce);
  U.uHaze.value = l.cloud.haze / 1000;
  U.uSmoke.value = l.cloud.smoke;
  U.uFogC.value.fromArray(l.fog);
  U.uFogL.value.fromArray(l.fogLight);
  U.uFogD.value = air.fogD;
  U.uFogH.value = air.fogH;
  deck.light(l.cloud);
  deck.set(DECK);
  deck.shadeBox(...l.shadeBox);
}
