// The water between us and the island: the shared waterscape, calm, with the city in its mirror.
// The sea runs on the shared bundle; this file brings the mirror, the shore, the air and the look.
// The mirror holds linear light; the sea ends with the renderer's film curve.
import { LinearMipmapLinearFilter, PlaneGeometry } from 'three';
import type { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { createWaterscape } from '../../shared/waterscape.js';
import { BAY, bayWeather } from '../../shared/bay-light.js';
import type { SeaLook } from '../../shared/waterscape.js';
import { SHORE } from './island.ts';
import { renderer, U } from './setup.ts';
import { LIGHT_GLSL, LIGHT_U } from './sky.ts';

// The calm sea stands below the quay tops.
export const WATER_Y = -1.5;
// Sea state: 0 is a low swell, 1 a gale. Time is the sea's clock, in seconds.
export const SEA = { state: bayWeather().sea, time: BAY.time, reach: 2500 };

// The mirror plane renders the city upside down; it never joins the scene.
const mirror = new Reflector(new PlaneGeometry(1, 1), { textureWidth: 1, textureHeight: 1, clipBias: 0.003 });
mirror.rotation.x = -Math.PI / 2;
mirror.position.y = WATER_Y;
// Mipmaps let ruffled water blur the mirror.
const mirrorTex = mirror.getRenderTarget().texture;
mirrorTex.generateMipmaps = true;
mirrorTex.minFilter = LinearMipmapLinearFilter;
const mirrorU = (mirror.material as unknown as { uniforms: Record<string, { value: unknown }> }).uniforms;

const DECL = /* glsl */`
uniform sampler2D tMirror;
uniform mat4 uMirrorM;
uniform vec3 uFogL;
uniform float uFogD, uFogH, uReach, uRain;
${LIGHT_GLSL}
// A world point, seen in the mirror's texture.
vec2 inMirror(vec3 q) {
  vec4 t = uMirrorM * vec4(q.x, -q.z, q.y - (${WATER_Y.toFixed(2)}), 1.0);
  return t.xy / max(t.w, 1e-3);
}`;
const MIRROR = /* glsl */`
vec3 seaMirror(vec3 r, float rough, vec3 sk) {
  // Rain dimples the slick water, so the mirror goes soft.
  rough = max(rough, uRain * 0.7);
  // The mirror: the city along the bent ray, blurred where the water is ruffled.
  vec2 uv0 = inMirror(vW), uv = inMirror(vW + r * uReach);
  float blur = 1.0 + rough * 6.0;
  return textureGrad(tMirror, uv, dFdx(uv0) * blur, dFdy(uv0) * blur).rgb;
}`;
const FOG = /* glsl */`
vec3 seaFog(vec3 col, float dist, vec3 d) {
  // The same air as the city's: it takes blue first, and the far sea meets the sky with no seam.
  vec3 through = clearAt(vW);
  col = mix(hazeAt(d, through), col, through);
  // The fog layer, as on the city.
  float Hf = uFogH, dh = vW.y - uCam.y, df = abs(dh) > 1.0 ? Hf * (exp(-uCam.y / Hf) - exp(-vW.y / Hf)) / dh : exp(-uCam.y / Hf);
  return mix(col, uFogL, 1.0 - exp(-uFogD * dist * df));
}`;

const hostU = {
  tMirror: { value: mirrorTex },
  uMirrorM: mirrorU.textureMatrix,
  uReach: { value: SEA.reach },
  uRain: { value: 0 },
  ...U, ...LIGHT_U,
};

// The look reads the scene's light each step.
const look: SeaLook = (u) => {
  const k = U.uKeyC.value, s = U.uSky.value, up = Math.max(U.uKeyD.value.y, 0);
  // Deep water gives back a little blue-green light of its own.
  u.uDeep.value.set((s.x + k.x * up) * 0.024, (s.y + k.y * up) * 0.09, (s.z + k.z * up) * 0.11);
  u.uKey.value.copy(k);
  u.uKeyDir.value.copy(U.uKeyD.value);
  // White foam, lit by the sky and the sun.
  u.uFoamCol.value.set(s.x + k.x * up, s.y + k.y * up, s.z + k.z * up);
  u.uBand.value.copy(U.uFogC.value);
};

export const sea = createWaterscape(renderer, {
  fine: true,
  look,
  host: { shore: SHORE, uniforms: hostU, decl: DECL, mirror: MIRROR, fog: FOG },
});
sea.group.position.y = WATER_Y;
sea.group.frustumCulled = false;

// Time and state: Albedo's clock drives the sea.
// A backward Moment move steps by 0, so the sea holds its time.
export function retuneSea() { sea.set({ weather: SEA.state }); hostU.uReach.value = SEA.reach; }
retuneSea();
sea.eye(0, 0);
// The sea's clock catches up with Albedo's before the layers start.
sea.step(SEA.time);
// The foam field: crests lay foam that stays, drifts and fades.
// Spindrift: breaking crests throw spray, and a gale tears it off them.
sea.layers({ sim: true, spray: true });
export function stepSea(camera: PerspectiveCamera) {
  sea.step(Math.max(0, SEA.time - sea.time), camera);
}

// The city renders into the mirror, with the sea hidden.
export function mirrorPass(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
  mirror.updateMatrixWorld();
  sea.group.visible = false;
  (mirror.onBeforeRender as unknown as (r: WebGLRenderer, s: Scene, c: PerspectiveCamera) => void)(renderer, scene, camera);
  sea.group.visible = true;
}

// Rain on the sea, 0 to 1: weather()'s dimples.
export const rainSea = (k: number) => { hostU.uRain.value = k; };

// The reflection keeps the canvas's own size.
export const sizeWater = (w: number, h: number) => { mirror.getRenderTarget().setSize(w, h); };

addEventListener('pagehide', () => { sea.dispose(); mirror.dispose(); });
