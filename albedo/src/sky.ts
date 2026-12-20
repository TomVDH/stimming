// The day sky by physics, and the lights it gives the city.
// Two passes: one scatter, then its second bounce, added.
// The Windows shader compiler chokes on both in one program.
import { AdditiveBlending, BackSide, CustomBlending, Mesh, NormalBlending, OneFactor, ShaderMaterial, SphereGeometry, SrcAlphaFactor, Vector2, Vector3, ZeroFactor } from 'three';
import * as THREE from 'three';
import type { Camera, Texture } from 'three';
import { AIR } from '../../shared/air.js';
import { ATMOSPHERE, atmosphereFor, skyLight } from '../../shared/atmosphere.js';
import { dayAt } from '../../shared/daytime.js';
import { pruneGLSL } from '../../shared/glsl-prune.js';
import { SKY as SKY_GLSL } from '../../shared/sky.js';
import { makeCloudDeck } from '../../shared/clouddeck.js';
import { AHEAD } from '../../shared/megacity/roads.js';
import { U } from './setup.ts';
import { onQuay, QUAY_LOOK } from './view.ts';

// The sky's look, set by the Dev rows.
// At 17:10 the low sun lights the terrace from the left.
// The suggested exposure sets sky-lit walls to mid grey; sunlit white needs less.
// White is the haze's share of grey: dust whitens the horizon.
// Fill scales the light that white streets throw onto shaded walls.
const OPEN = 17 + 1 / 6;
export const SKY = { hour: OPEN, expo: 0.42, haze: 7, white: 0.45, fill: 0.8 };
// The weather thickens the haze: 1 is the calm air, 2 halves the seeing.
// The fog layer from the eye up and out: 0 clear, 1 white out.
const SKY_FOG = /* glsl */`
float skyFog(vec3 d) { return 1.0 - exp(-uFogD * uFogH * exp(-uEye * 1000.0 / uFogH) / max(d.y, 0.004)); }`;
export const THICK = { k: 1 };
// The fog layer: weather()'s fogD, fogH and sunK.
export const FOG = { d: 0, h: 200, sunK: 1 };

const VS = /* glsl */`
varying vec3 vD;
void main() {
  vD = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
  gl_Position.z = gl_Position.w;
}`;
const HEAD = /* glsl */`
uniform vec3 uSunD, uFogC, uFogL, uMoonD;
uniform float uSunE, uExpo, uEye, uFogD, uFogH, uNight, uStars, uStarT;
varying vec3 vD;
// Low sky goes to the haze, so the ground meets the sky with no seam.
float skyW(vec3 d) { return smoothstep(-0.03, 0.12, d.y); }
${SKY_FOG}
${AIR}
${ATMOSPHERE}`;
const ONE = pruneGLSL(/* glsl */`${HEAD}
${SKY_GLSL}
// Buoy Business's colours went through ACES and the display curve; Albedo writes display values.
vec3 nightLook(vec3 c) { c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
void main() {
  vec3 d = normalize(vD), T;
  vec3 c = atOne(d, uEye, uSunD, uSunE, T) + atSun(d, uSunD, 0.00465) * uSunE * T;
  // The night is Buoy Business's sky: navy, the moon's disc and halo, the stars.
  vec3 night = nightLook(skNight(d, uMoonD) + skStarField(d, uStarT) * uStars * 0.12);
  gl_FragColor = vec4(mix(mix(uFogC, mix(c * uExpo, night, uNight), skyW(d)), uFogL, skyFog(d)), 1.0);
}`);
const TWO = pruneGLSL(/* glsl */`${HEAD}
void main() { vec3 d = normalize(vD); gl_FragColor = vec4(atSecond(d, uEye, uSunD, uSunE) * uExpo * skyW(d) * (1.0 - skyFog(d)) * (1.0 - uNight), 1.0); }`);

const ball = new SphereGeometry(1, 64, 32);
const pass = (fs: string, add: boolean, order: number) => {
  const m = new Mesh(ball, new ShaderMaterial({
    vertexShader: VS, fragmentShader: fs, uniforms: U, side: BackSide,
    depthWrite: false, depthTest: false, blending: add ? AdditiveBlending : NormalBlending,
  }));
  m.frustumCulled = false;
  m.renderOrder = order;
  return m;
};

// The cloud deck: the shared volume (shared/clouddeck.js), marched before the scene draws.
// Cover comes from the weather; the deck drifts on the sea's clock.
export const deck = makeCloudDeck(THREE);
// Albedo draws raw light, so the deck takes its own curve.
// At 2.5 a cloud as bright as a white wall stays as bright.
deck.u.uCdTone.value = 2.5;
// The water's mirror cannot read the march: it takes a flat sheet with the same cover.
export const CLOUD = {
  uCover: { value: 0 }, uCloudT: { value: 0 }, uMirror: { value: 0 },
  uCloudLit: { value: new Vector3() }, uCloudShade: { value: new Vector3() },
  uCdTex: { value: null as Texture | null }, uCdRes: { value: new Vector2(1, 1) },
};
const DECK = pruneGLSL(/* glsl */`
uniform vec3 uSunD, uCloudLit, uCloudShade;
uniform float uCover, uCloudT, uMirror, uEye, uFogD, uFogH;
${SKY_FOG}
uniform sampler2D uCdTex;
uniform vec2 uCdRes;
varying vec3 vD;
${SKY_GLSL}
void main() {
  if (uMirror > 0.5) {
    vec4 cl = skClouds(normalize(vD), uSunD, uCloudT, uCover, uCloudLit, uCloudShade);
    gl_FragColor = vec4(cl.rgb * cl.a, 1.0 - cl.a);
    return;
  }
  // The fog hides the deck as it hides the sky: the sky pass drew the fog.
  vec4 t = texture2D(uCdTex, gl_FragCoord.xy / uCdRes);
  float f = skyFog(normalize(vD));
  gl_FragColor = vec4(t.rgb * (1.0 - f), mix(t.a, 1.0, f));
}`);
// The deck goes over the sky as its light plus the sky times what passes: dst * a + rgb.
// The canvas keeps its alpha of 1; a low alpha lets the white page show through.
const deckPass = new Mesh(ball, new ShaderMaterial({
  vertexShader: VS, fragmentShader: DECK, uniforms: { ...U, ...CLOUD }, side: BackSide, depthTest: false, depthWrite: false,
  blending: CustomBlending, blendSrc: OneFactor, blendDst: SrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
}));
deckPass.frustumCulled = false;
deckPass.renderOrder = -0.5;
// Marks the mirror's draws: any camera but the main one.
export function watchMirror(main: Camera) {
  deckPass.onBeforeRender = (_r, _s, cam) => { CLOUD.uMirror.value = cam === main ? 0 : 1; };
}
export const sky = [pass(ONE, false, -2), pass(TWO, true, -1), deckPass];

// The clock is daytime.js's staged day: the sun is up from 6 to 18, the moon high every night.
// Anchor the arc to the terrace, independent of Dev camera turns.
const openingSun = dayAt(OPEN, { moon: 'high' }).sun;
const QUAY_TURN = QUAY_LOOK - Math.PI / 2 - 41 * Math.PI / 180 - Math.atan2(openingSun[2], openingSun[0]);
const SKYLINE_TURN = 208.62 * Math.PI / 180;
const turned = (v: number[]): [number, number, number] => {
  const turn = onQuay() ? QUAY_TURN : SKYLINE_TURN;
  const c = Math.cos(turn), s = Math.sin(turn);
  return [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c];
};
// The sun stands 6 degrees down, civil dusk, at 18.40.
const DUSK = 18.4007;
const airAt = (hour: number) => {
  const d = dayAt(hour, { moon: 'high' });
  return atmosphereFor(turned(d.sun), turned(d.moon), { eyeKm: U.uEye.value });
};
const v3 = (a: number[], k: number) => [a[0] * k, a[1] * k, a[2] * k] as const;
const lum = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

// Past civil dusk the exposure holds, so the lamps keep their strength.
// The town's sodium glow in the night haze, in display units at full lamps.
const GLOW = [0.075, 0.042, 0.018];
// Buoy Business's night sky, as skNight() draws it: horizon and zenith, linear.
const NIGHT_LO = [0.010, 0.016, 0.034], NIGHT_HI = [0.020, 0.035, 0.075];
// The same curve as nightLook() in the sky pass.
const look = (c: number[]) => c.map(x => Math.pow(Math.min(1, x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14)), 1 / 2.2));
// The night sky at a height: 0 at the horizon, 1 at the zenith.
const nightAt = (y: number) => look(NIGHT_LO.map((c, i) => c + (NIGHT_HI[i] - c) * Math.sqrt(y)));
// The zenith lights the walls; the low sky colours the haze, so sky and haze meet with no seam.
const NIGHT_FILL = nightAt(1), NIGHT_HAZE = nightAt(0.1);
let duskE = 0;
// The night's share of the fill light, and a count that steps at each change of light.
export const nightFill = new Vector3();
export const lightTick = { n: 0 };

// Sets the sun, the sky and the city's lights for SKY.
export function light() {
  const t = dayAt(SKY.hour, { moon: 'high' }), a = airAt(SKY.hour), n = t.night;
  if (!duskE) duskE = airAt(DUSK).exposure;
  const E = Math.min(a.exposure, duskE);
  const e = E * SKY.expo, d = a.sun.dir;
  // The night sky comes in on the clock's night, with its moon and stars.
  U.uNight.value = n;
  U.uStars.value = t.stars;
  U.uMoonD.value.set(...turned(t.moon));
  // By day the eye closes down and the lamps fade against the sky; they are full from civil dusk.
  U.uLampK.value = Math.sqrt(Math.max(0, (E / duskE - 0.02) / 0.98));
  // The moon is the key light when it outshines the sun.
  const moonKey = lum(a.moonLight) > lum(a.sunLight), kd = moonKey ? a.moon.dir : d;
  U.uExpo.value = e;
  U.uSunE.value = a.sunE;
  U.uSunD.value.set(d[0], d[1], d[2]);
  U.uKeyD.value.set(kd[0], kd[1], kd[2]);
  // A white wall throws back the sun over pi; the sky's own light, whole.
  // Fog lets a share of the sun through.
  U.uKeyC.value.set(...v3(moonKey ? a.moonLight : a.sunLight, FOG.sunK * e / Math.PI));
  // The night sky lights the walls, and the glass mirrors it.
  U.uSky.value.set(...a.ambient.map((c, i) => c * e + NIGHT_FILL[i] * 0.6 * n) as [number, number, number]);
  nightFill.set(...v3(NIGHT_FILL, 0.6 * n));
  lightTick.n++;
  U.uGlass.value.set(...a.zenith.map((c, i) => c * e + NIGHT_FILL[i] * n) as [number, number, number]);
  // White streets and walls throw a strong bounce onto shaded faces.
  const up = Math.max(d[1], 0) / Math.PI;
  U.uBounce.value.set(...v3(a.sunLight.map((s, i) => s * up + a.ambient[i]), SKY.fill * e));
  // The haze takes the sky's colour low on the horizon, ahead.
  const fog = skyLight([AHEAD[0] * 0.995, 0.1, AHEAD[1] * 0.995], d, a.sunE, U.uEye.value);
  const grey = 0.2126 * fog[0] + 0.7152 * fog[1] + 0.0722 * fog[2];
  // At night the haze takes the low night sky and the town's sodium glow.
  U.uFogC.value.set(...fog.map((c, i) => (c + (grey - c) * SKY.white) * e + NIGHT_HAZE[i] * n + GLOW[i] * U.uLampK.value) as [number, number, number]);
  U.uHaze.value = THICK.k / (SKY.haze * 1000);
  // The fog takes the haze's light, greyer: it scatters every colour alike.
  const fc = U.uFogC.value, fg = 0.2126 * fc.x + 0.7152 * fc.y + 0.0722 * fc.z;
  U.uFogL.value.set(fc.x + (fg - fc.x) * 0.6, fc.y + (fg - fc.y) * 0.6, fc.z + (fg - fc.z) * 0.6);
  U.uFogD.value = FOG.d;
  U.uFogH.value = FOG.h;
  // Cloud scatters every colour alike: it takes sun and sky as grey.
  // The sunlit side adds a hint of the sun's warmth; the base takes half the sky.
  // A thick deck lets less light through, so a storm's clouds go slate.
  const dim = 1 - 0.55 * CLOUD.uCover.value, amb = lum(a.ambient), sun = lum(a.sunLight) * 0.3 + amb * 0.8;
  // At night the mirror's sheet takes the night sky's light, as the deck does.
  CLOUD.uCloudLit.value.set(...v3([sun * 1.03, sun, sun * 0.96], e * dim)).addScaledVector(new Vector3(...NIGHT_FILL), 0.45 * n * dim);
  CLOUD.uCloudShade.value.set(...v3([amb, amb, amb * 1.04], 0.5 * e * dim * dim)).addScaledVector(new Vector3(...NIGHT_FILL), 0.35 * n * dim * dim);
  // The volume takes the sun as it falls on a white wall, and the sky's grey light.
  // Under a heavy deck, cloud far off shades the sun: the storm goes slate.
  const cov = CLOUD.uCover.value, shade = 1 - 0.7 * cov * cov;
  deck.u.uCdSun.value.set(kd[0], kd[1], kd[2]);
  deck.u.uCdSunC.value.copy(U.uKeyC.value).multiplyScalar(shade);
  // The shaded parts take some of the sky's blue, so the cloud blends with the sky.
  // At night the cloud takes the night sky's blue, so it does not go brown.
  deck.u.uCdSkyC.value.set(...v3(a.ambient.map((c, i) => amb + (c - amb) * 0.4 + NIGHT_FILL[i] * n / e), e * 0.6 * (1 - 0.5 * cov * cov)));
  deck.u.uCdFogC.value.copy(U.uFogC.value);
  deck.u.uCdHaze.value = U.uHaze.value;
  // The shadow map covers 26 km round the city, moved toward the sun by the deck's height.
  const lean = 700 / Math.max(kd[1], 0.05);
  deck.shadeBox(AHEAD[0] * 7000 + kd[0] * lean, AHEAD[1] * 7000 + kd[2] * lean, 26000);
}
