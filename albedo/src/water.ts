// The water between us and the island: a mirror for the city, broken by ripples.
// The reflection is a second render of the scene; the page draws rarely, so it is cheap.
import { PlaneGeometry } from 'three';
import type { ShaderMaterial } from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { U } from './setup.ts';

// The water stands below the quay tops.
export const WATER_Y = -1.5;

const VS = /* glsl */`
uniform mat4 textureMatrix;
varying vec4 vUv;
varying vec3 vP;
void main() {
  vUv = textureMatrix * vec4(position, 1.0);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FS = /* glsl */`
uniform sampler2D tDiffuse;
uniform vec3 uFogC, uCam, uSky;
uniform float uHaze, uRipple;
varying vec4 vUv;
varying vec3 vP;
void main() {
  // Seven wave trains, 3 to 50 m long, fanned round one wind.
  // Each fades out before it aliases, so far water lies still.
  vec2 p = vP.xz, g = vec2(0.0);
  float fw = length(fwidth(p));
  for (int i = 0; i < 7; i++) {
    float f = float(i), L = 3.0 * pow(1.6, f), a = 0.9 + sin(f * 2.7) * 0.9;
    vec2 d = vec2(cos(a), sin(a));
    g += d * cos(dot(d, p) * 6.2831853 / L + f * 1.7) * 0.06 * clamp(1.0 - fw / (L * 0.5), 0.0, 1.0);
  }
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y)), V = normalize(uCam - vP);
  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  // A ripple bends the reflection a little sideways on the screen.
  vec4 uv = vUv;
  uv.xy += N.xz * uRipple * uv.w;
  vec3 c = mix(uSky * vec3(0.1, 0.24, 0.28), texture2DProj(tDiffuse, uv).rgb, fres);
  // The same haze as the city's.
  float H = 600.0, dh = vP.y - uCam.y;
  float dense = abs(dh) > 1.0 ? H * (exp(-uCam.y / H) - exp(-vP.y / H)) / dh : exp(-uCam.y / H);
  gl_FragColor = vec4(mix(c, uFogC, 1.0 - exp(-uHaze * length(vP - uCam) * dense)), 1.0);
}`;

export const water = new Reflector(new PlaneGeometry(60000, 60000), {
  textureWidth: 1, textureHeight: 1, clipBias: 0.003,
  shader: { uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } }, vertexShader: VS, fragmentShader: FS },
});
water.rotation.x = -Math.PI / 2;
water.position.y = WATER_Y;
// The Reflector clones its uniforms; the scene's own go in after.
const mat = water.material as ShaderMaterial;
Object.assign(mat.uniforms, { uFogC: U.uFogC, uCam: U.uCam, uSky: U.uSky, uHaze: U.uHaze, uRipple: { value: 0.02 } });

// The reflection keeps the canvas's own size.
export const sizeWater = (w: number, h: number) => { water.getRenderTarget().setSize(w, h); };
