// The flare flame: one quad that faces the camera, at the burner.
// A warped noise field draws the flame and its soot; no fluid sim runs.
import { Color, Mesh, NormalBlending, PlaneGeometry, PointLight, ShaderMaterial, Vector3 } from 'three';
import type { Object3D } from 'three';
import { reduced } from '../../../shared/stim.js';

// The quad's size in metres; the flame fills about half its height.
const W = 40, H = 52;
// The wind blows from the quarters towards the flare side.
const WIND = new Vector3(1, 0, -0.3).normalize();
export const FLAME_COLOR = new Color(1, 0.42, 0.1);

// One entry for each flame: its world place and its strength now.
// level runs about 0.7 to 1.1; the sky and the sea can read it.
export interface FlameState { pos: Vector3; level: number; color: Color }
export const flames: FlameState[] = [];

const quad = new PlaneGeometry(1, 1);
const made: ShaderMaterial[] = [];
export function disposeFlames() { quad.dispose(); for (const m of made) m.dispose(); made.length = 0; flames.length = 0; }

const VS = /* glsl */`
  uniform vec3 uWind;
  varying vec2 vUv;
  varying float vLean;
  void main() {
    vUv = uv;
    vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    // The flame stands up in the world, whatever the camera does.
    vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    vec3 side = normalize(cross(up, vec3(0.0, 0.0, 1.0)));
    vLean = dot((viewMatrix * vec4(uWind, 0.0)).xyz, side);
    c.xyz += up * (uv.y - 0.04) * ${H.toFixed(1)} + side * (uv.x - 0.5) * ${W.toFixed(1)};
    gl_Position = projectionMatrix * c;
  }`;
const FS = /* glsl */`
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
    gl_FragColor = vec4(emis + soot * smoke, smoke);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// The flame's strength from the time alone: a slow swell and a fast flutter.
const strength = (t: number, seed: number) => 0.9 + 0.13 * Math.sin(t * 0.9 + seed) * Math.sin(t * 0.37 + seed * 2.1) + 0.07 * Math.sin(t * 7.3 + seed) * Math.sin(t * 11.9 + seed * 0.7);

// Puts a flame on the burner point. light: it also lights the rig's steel.
export function addFlame(tip: Object3D, light: boolean) {
  const seed = flames.length * 2.7;
  const U = { uTime: { value: seed * 10 }, uLevel: { value: 1 }, uWind: { value: WIND } };
  // Premultiplied: the flame adds light, the soot covers the sky.
  const mat = new ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: NormalBlending, premultipliedAlpha: true });
  made.push(mat);
  const mesh = new Mesh(quad, mat);
  mesh.name = 'flame';
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  tip.add(mesh);
  const state: FlameState = { pos: new Vector3(), level: 1, color: FLAME_COLOR };
  flames.push(state);
  // The glow on the steel comes from the flame's middle, not the burner.
  const glow = light ? new PointLight(FLAME_COLOR, 0, 0, 2) : null;
  if (glow) { glow.position.set(0, 9, 0); tip.add(glow); }
  let last = 0;
  // The flame moves only in a frame that draws it, so an idle page rests.
  mesh.onBeforeRender = () => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!reduced()) U.uTime.value += dt;
    state.level = strength(U.uTime.value, seed);
    U.uLevel.value = state.level;
    tip.getWorldPosition(state.pos);
    state.pos.y += 9;
    if (glow) glow.intensity = 16000 * state.level;
  };
  return mesh;
}
