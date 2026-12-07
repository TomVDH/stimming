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

// The sky's look, set by the Dev rows.
// At 14:39 the sun stands behind the camera, to the left: the walls ahead go white.
// The suggested exposure sets sky-lit walls to mid grey; sunlit white needs less.
// White is the haze's share of grey: dust whitens the horizon.
// Fill scales the light that white streets throw onto shaded walls.
export const SKY = { hour: 14.65, expo: 0.42, haze: 7, white: 0.45, fill: 0.8 };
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
uniform vec3 uSunD, uFogC, uNightSky, uFogL;
uniform float uSunE, uExpo, uEye, uFogD, uFogH;
varying vec3 vD;
// Low sky goes to the haze, so the ground meets the sky with no seam.
float skyW(vec3 d) { return smoothstep(-0.03, 0.12, d.y); }
${SKY_FOG}
${AIR}
${ATMOSPHERE}`;
const ONE = pruneGLSL(/* glsl */`${HEAD}
void main() {
  vec3 d = normalize(vD), T;
  vec3 c = atOne(d, uEye, uSunD, uSunE, T) + atSun(d, uSunD, 0.00465) * uSunE * T;
  gl_FragColor = vec4(mix(mix(uFogC, c * uExpo + uNightSky * (1.3 - 0.5 * d.y), skyW(d)), uFogL, skyFog(d)), 1.0);
}`);
const TWO = pruneGLSL(/* glsl */`${HEAD}
void main() { vec3 d = normalize(vD); gl_FragColor = vec4(atSecond(d, uEye, uSunD, uSunE) * uExpo * skyW(d) * (1.0 - skyFog(d)), 1.0); }`);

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
// The arc turns 208.6 degrees: the opening sun stands where Brussels's 17:00 sun in June stood.
const TURN = 208.62 * Math.PI / 180, CT = Math.cos(TURN), ST = Math.sin(TURN);
const turned = (v: number[]) => [v[0] * CT - v[2] * ST, v[1], v[0] * ST + v[2] * CT];
// The sun stands 6 degrees down, civil dusk, at 18.40.
const DUSK = 18.4007;
const airAt = (hour: number) => {
  const d = dayAt(hour, { moon: 'high' });
  return atmosphereFor(turned(d.sun), turned(d.moon), { eyeKm: U.uEye.value });
};
const v3 = (a: number[], k: number) => [a[0] * k, a[1] * k, a[2] * k] as const;
const lum = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

// Night, after Tarp wrap: past civil dusk the exposure holds, so the lamps keep their strength.
// The night sky's own light is lifted to a dim level, up to a cap.
// Past the cap the model's sky is near zero; a larger lift blows its rest out to white.
const NIGHT = 0.12, NIGHT_GAIN = 1500;
// The town's sodium glow in the night haze, in display units at full lamps.
const GLOW = [0.075, 0.042, 0.018];
// The night sky's deep blue at full night, in display units.
const NAVY = [0.07, 0.11, 0.22];
let duskE = 0;

// Sets the sun, the sky and the city's lights for SKY.
export function light() {
  const a = airAt(SKY.hour);
  if (!duskE) duskE = airAt(DUSK).exposure;
  const E = Math.min(a.exposure, duskE);
  const gain = Math.min(NIGHT_GAIN, Math.max(1, NIGHT / Math.max(lum(a.ambient) * E, 1e-12)));
  const e = E * gain * SKY.expo, d = a.sun.dir;
  // By day the eye closes down and the lamps fade against the sky; they are full from civil dusk.
  U.uLampK.value = Math.sqrt(Math.max(0, (E / duskE - 0.02) / 0.98));
  // The moon is the key light when it outshines the sun.
  const moonKey = lum(a.moonLight) > lum(a.sunLight), kd = moonKey ? a.moon.dir : d;
  U.uExpo.value = e;
  // The blue floor comes in as the lift does.
  U.uNightSky.value.set(...v3(NAVY, 1 - 1 / gain));
  U.uSunE.value = a.sunE;
  U.uSunD.value.set(d[0], d[1], d[2]);
  U.uKeyD.value.set(kd[0], kd[1], kd[2]);
  // A white wall throws back the sun over pi; the sky's own light, whole.
  // Fog lets a share of the sun through.
  U.uKeyC.value.set(...v3(moonKey ? a.moonLight : a.sunLight, FOG.sunK * e / Math.PI));
  // The navy floor lights the walls as the sky does.
  const night = U.uNightSky.value;
  U.uSky.value.set(...v3(a.ambient, e)).addScaledVector(night, 0.6);
  U.uGlass.value.set(...v3(a.zenith, e));
  // White streets and walls throw a strong bounce onto shaded faces.
  const up = Math.max(d[1], 0) / Math.PI;
  U.uBounce.value.set(...v3(a.sunLight.map((s, i) => s * up + a.ambient[i]), SKY.fill * e));
  // The haze takes the sky's colour low on the horizon, ahead.
  const fog = skyLight([AHEAD[0] * 0.995, 0.1, AHEAD[1] * 0.995], d, a.sunE, U.uEye.value);
  const grey = 0.2126 * fog[0] + 0.7152 * fog[1] + 0.0722 * fog[2];
  // The horizon keeps a twilight glow all night, far above the zenith.
  // It takes its own lift; the zenith's lift turns the haze light grey.
  const fogE = E * Math.min(NIGHT_GAIN, Math.max(1, NIGHT / Math.max(grey * E, 1e-12))) * SKY.expo;
  // At night the haze takes the town's sodium glow, and the navy floor as the low sky has it.
  U.uFogC.value.set(...v3(fog.map((c, i) => c + (grey - c) * SKY.white + GLOW[i] * U.uLampK.value / fogE), fogE)).addScaledVector(night, 1.3);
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
  CLOUD.uCloudLit.value.set(...v3([sun * 1.03, sun, sun * 0.96], e * dim));
  CLOUD.uCloudShade.value.set(...v3([amb, amb, amb * 1.04], 0.5 * e * dim * dim));
  // The volume takes the sun as it falls on a white wall, and the sky's grey light.
  // Under a heavy deck, cloud far off shades the sun: the storm goes slate.
  const cov = CLOUD.uCover.value, shade = 1 - 0.7 * cov * cov;
  deck.u.uCdSun.value.set(kd[0], kd[1], kd[2]);
  deck.u.uCdSunC.value.copy(U.uKeyC.value).multiplyScalar(shade);
  // The shaded parts take some of the sky's blue, so the cloud blends with the sky.
  // At night the cloud takes the sky's blue floor, so it does not go brown.
  deck.u.uCdSkyC.value.set(...v3(a.ambient.map((c, i) => amb + (c - amb) * 0.4 + U.uNightSky.value.getComponent(i) / e), e * 0.6 * (1 - 0.5 * cov * cov)));
  deck.u.uCdFogC.value.copy(U.uFogC.value);
  deck.u.uCdHaze.value = U.uHaze.value;
  // The shadow map covers 26 km round the city, moved toward the sun by the deck's height.
  const lean = 700 / Math.max(kd[1], 0.05);
  deck.shadeBox(AHEAD[0] * 7000 + kd[0] * lean, AHEAD[1] * 7000 + kd[2] * lean, 26000);
}
