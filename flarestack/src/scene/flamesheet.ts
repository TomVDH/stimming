// The flare flame as a sheet: one quad that faces the camera, at the burner.
// A warped noise field draws the flame and its soot; no gas sim runs.
// It is the Dev sheet's second flame mode, to compare with the gas.
import { Mesh, NormalBlending, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import { FOGT, skyU } from './sky.ts';

// The quad's size in metres; the flame fills about half its height.
const W = 40, H = 52;
// The wind blows from the quarters towards the flare side.
// The caller writes the live wind here; 1 is a fresh breeze of 8 m/s.
export const sheetWind = new Vector3(1, 0, -0.3).normalize();
const WIND = sheetWind;

const quad = new PlaneGeometry(1, 1);
const made: ShaderMaterial[] = [];
export function disposeSheets() { quad.dispose(); for (const m of made) m.dispose(); made.length = 0; }

const VS = /* glsl */`
  uniform vec3 uWind;
  varying vec2 vUv;
  varying float vLean;
  varying vec3 vW;
  void main() {
    vUv = uv;
    vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    // The flame stands up in the world, whatever the camera does.
    vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    vec3 side = normalize(cross(up, vec3(0.0, 0.0, 1.0)));
    vLean = dot((viewMatrix * vec4(uWind, 0.0)).xyz, side);
    c.xyz += up * (uv.y - 0.04) * ${H.toFixed(1)} + side * (uv.x - 0.5) * ${W.toFixed(1)};
    gl_Position = projectionMatrix * c;
    vW = (inverse(viewMatrix) * c).xyz;
  }`;
const FS = /* glsl */`
  ${FOGT}
  varying vec3 vW;
  uniform float uTime, uLevel;
  varying vec2 vUv;
  varying float vLean;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
  void main() {
    float y = vUv.y - 0.04;
    // x in metres from the axis; the wind bends the plume more with height.
    float x = (vUv.x - 0.5) * ${W.toFixed(1)} - vLean * (y * y * 15.0 + y * 4.0);
    float Y = y * ${H.toFixed(1)};
    // The gas climbs at about 11 m/s; two noise fields warp the third.
    vec2 q = vec2(x, Y - uTime * 11.0) / 7.0;
    vec2 w = vec2(fbm(q * 1.6 + vec2(0.0, -uTime * 0.7)), fbm(q * 1.6 + vec2(5.2, 1.3 - uTime * 0.5))) - 0.5;
    float turb = fbm(q * 2.4 + w * 1.8);
    // The flame's length breathes slowly.
    float len = (0.42 + 0.14 * fbm(vec2(uTime * 0.45, 3.0))) * ${H.toFixed(1)};
    // A jet: narrow at the burner, widest at a third, torn at the top.
    float wide = mix(0.9, 6.2, smoothstep(0.0, 9.0, Y)) * (1.0 - 0.7 * smoothstep(len * 0.55, len, Y));
    float d = abs(x + w.x * (2.0 + Y * 0.35)) / wide;
    float body = (1.0 - d) + (turb - 0.5) * (0.5 + Y * 0.11) - Y / len * 0.85;
    body *= step(0.0, y);
    float fl = smoothstep(0.0, 0.45, body);
    float heat = clamp(body, 0.0, 1.6);
    vec3 col = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.5, 0.1), smoothstep(0.08, 0.5, heat));
    col = mix(col, vec3(1.0, 0.86, 0.55), smoothstep(0.55, 1.15, heat));
    vec3 emis = col * fl * (0.7 + heat * 1.6) * uLevel * 2.2;
    // Soot rolls off the top of the flame and thins out downwind.
    float sw = mix(2.5, 13.0, smoothstep(len * 0.4, ${H.toFixed(1)}, Y));
    float sd = abs(x + w.x * (3.0 + Y * 0.3)) / sw;
    float smoke = smoothstep(1.0, 0.15, sd) * smoothstep(len * 0.45, len * 1.05, Y) * (1.0 - smoothstep(0.72, 0.96, vUv.y)) * smoothstep(0.3, 0.62, turb + 0.12);
    smoke *= 0.6 * (1.0 - fl);
    // The flame lights the soot from below.
    vec3 soot = vec3(0.016, 0.014, 0.013) + col * 0.1 * uLevel * (1.0 - smoothstep(len, len + 14.0, Y));
    // Fog between the eye and the flame takes its light and its soot.
    gl_FragColor = vec4(emis + soot * smoke, smoke) * fogT(vW);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;


// One sheet flame; the caller sets uTime and uLevel each frame.
export function sheetFlame(seed: number) {
  const U = { uTime: { value: seed * 10 }, uLevel: { value: 1 }, uWind: { value: WIND }, uSFogD: skyU.uSFogD, uSFogH: skyU.uSFogH };
  // Premultiplied: the flame adds light, the soot covers the sky.
  const mat = new ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: NormalBlending, premultipliedAlpha: true });
  made.push(mat);
  const mesh = new Mesh(quad, mat);
  mesh.name = 'flameSheet';
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return { mesh, U };
}
