// The day sky by physics, and the lights it gives the city.
// Two passes: one scatter, then its second bounce, added.
// The Windows shader compiler chokes on both in one program.
import { AdditiveBlending, BackSide, Mesh, NormalBlending, ShaderMaterial, SphereGeometry } from 'three';
import { AIR } from '../../shared/air.js';
import { ATMOSPHERE, atmosphereAt, skyLight } from '../../shared/atmosphere.js';
import { PLACES } from '../../shared/sunmoon.js';
import { pruneGLSL } from '../../shared/glsl-prune.js';
import { AHEAD } from '../../shared/megacity/roads.js';
import { U } from './setup.ts';

// The sky's look, set by the Dev rows.
// At 17:00 the sun stands behind the camera, to the left: the walls ahead go white.
// The suggested exposure sets sky-lit walls to mid grey; sunlit white needs less.
// White is the haze's share of grey: dust whitens the horizon.
// Fill scales the light that white streets throw onto shaded walls.
export const SKY = { hour: 17, expo: 0.42, haze: 7, white: 0.45, fill: 0.8 };
// The weather thickens the haze: 1 is the calm air, 2 halves the seeing.
export const THICK = { k: 1 };

const VS = /* glsl */`
varying vec3 vD;
void main() {
  vD = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
  gl_Position.z = gl_Position.w;
}`;
const HEAD = /* glsl */`
uniform vec3 uSunD, uFogC;
uniform float uSunE, uExpo, uEye;
varying vec3 vD;
// Low sky goes to the haze, so the ground meets the sky with no seam.
float skyW(vec3 d) { return smoothstep(-0.03, 0.12, d.y); }
${AIR}
${ATMOSPHERE}`;
const ONE = pruneGLSL(/* glsl */`${HEAD}
void main() {
  vec3 d = normalize(vD), T;
  vec3 c = atOne(d, uEye, uSunD, uSunE, T) + atSun(d, uSunD, 0.00465) * uSunE * T;
  gl_FragColor = vec4(mix(uFogC, c * uExpo, skyW(d)), 1.0);
}`);
const TWO = pruneGLSL(/* glsl */`${HEAD}
void main() { vec3 d = normalize(vD); gl_FragColor = vec4(atSecond(d, uEye, uSunD, uSunE) * uExpo * skyW(d), 1.0); }`);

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
export const sky = [pass(ONE, false, -2), pass(TWO, true, -1)];

// Brussels clock in summer: UTC plus two hours.
const dateAt = (hour: number) => new Date(Date.UTC(2026, 5, 21) + (hour - 2) * 3600e3);
const v3 = (a: number[], k: number) => [a[0] * k, a[1] * k, a[2] * k] as const;

// Sets the sun, the sky and the city's lights for SKY.
export function light() {
  const [lat, lon] = PLACES.brussels;
  const a = atmosphereAt(dateAt(SKY.hour), lat, lon, { eyeKm: U.uEye.value });
  const e = a.exposure * SKY.expo, d = a.sun.dir;
  U.uExpo.value = e;
  U.uSunE.value = a.sunE;
  U.uSunD.value.set(d[0], d[1], d[2]);
  U.uKeyD.value.set(d[0], d[1], d[2]);
  // A white wall throws back the sun over pi; the sky's own light, whole.
  U.uKeyC.value.set(...v3(a.sunLight, e / Math.PI));
  U.uSky.value.set(...v3(a.ambient, e));
  U.uGlass.value.set(...v3(a.zenith, e));
  // White streets and walls throw a strong bounce onto shaded faces.
  const up = Math.max(d[1], 0) / Math.PI;
  U.uBounce.value.set(...v3(a.sunLight.map((s, i) => s * up + a.ambient[i]), SKY.fill * e));
  // The haze takes the sky's colour low on the horizon, ahead.
  const fog = skyLight([AHEAD[0] * 0.995, 0.1, AHEAD[1] * 0.995], d, a.sunE, U.uEye.value);
  const grey = 0.2126 * fog[0] + 0.7152 * fog[1] + 0.0722 * fog[2];
  U.uFogC.value.set(...v3(fog.map(c => c + (grey - c) * SKY.white), e));
  U.uHaze.value = THICK.k / (SKY.haze * 1000);
}
