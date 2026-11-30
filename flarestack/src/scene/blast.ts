// The far rig blows up: a slow fireball, a rolling column, then smoke.
// The smoke is a real volume: each ray is marched through Worley billows.
// The noise and the billow recipe follow Railgun's blast (railgun/storms.js, railgun/src/fx/blast.ts).
import { Camera, DoubleSide, LinearFilter, Mesh, PlaneGeometry, RepeatWrapping, ShaderMaterial, Vector3, WebGL3DRenderTarget } from 'three';
import type { Texture, WebGLRenderer } from 'three';

// The card's width and height in metres; it bounds what the march can show.
const W = 2200, H = 2300;
// t is the seconds since the trigger; it is -1 while nothing happened.
export const blast = { t: -1 };
export const blastU = {
  uBT: { value: 0 }, uBAt: { value: new Vector3() }, uBHaze: { value: new Vector3() }, uBFog: { value: 0 }, uBCover: { value: 0 },
  uVol: { value: null as Texture | null },
};
export function triggerBlast() { blast.t = 0; }
export function resetBlast() { blast.t = -1; }
export function stepBlast(dt: number) { if (blast.t >= 0) blast.t += dt; }
// The fireball's middle above the sea, and its radius, at t seconds.
export const ballHeight = (t: number) => 60 + 640 * (1 - Math.exp(-t / 14));
export const ballRadius = (t: number) => 300 * (1 - Math.exp(-t / 3.5)) * (1 + 0.25 * (1 - Math.exp(-t / 20)));
// How bright the blast is: a short flash, then a fire that cools over a minute.
export const blastLight = (t: number) => t < 0 ? 0 : 30 * Math.exp(-t * 3) + 12 * Math.exp(-t / 22) * (1 - Math.exp(-t / 1.5));
// How far the rig is gone, 0 to 1: it lists and sinks after the first seconds.
export const sink = (t: number) => t < 3 ? 0 : 1 - Math.exp(-(t - 3) / 25);

/* ---------- the billow noise ---------- */
// A tiled 3D noise, baked once on the GPU: R Perlin-Worley, G fine Worley, B Worley.
const VOL_NOISE = /* glsl */`
vec3 vh3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p) * 43758.5453123);
}
// Inverted Worley noise; it tiles at f cells.
float vworley(vec3 uv, float f) {
  vec3 id = floor(uv * f), p = fract(uv * f);
  float md = 9.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 o = vec3(float(x), float(y), float(z));
    vec3 d = o + vh3(mod(id + o, f)) * 0.8 + 0.1 - p;
    md = min(md, dot(d, d));
  }
  return clamp(1.0 - sqrt(md), 0.0, 1.0);
}
float vgrad(vec3 i, vec3 w, vec3 o, float f) { return dot(vh3(mod(i + o, f)) * 2.0 - 1.0, w - o); }
// Gradient noise; it tiles at f cells.
float vperlin(vec3 uv, float f) {
  vec3 p = uv * f, i = floor(p), w = fract(p);
  vec3 u = w * w * w * (w * (w * 6.0 - 15.0) + 10.0);
  return mix(mix(mix(vgrad(i, w, vec3(0, 0, 0), f), vgrad(i, w, vec3(1, 0, 0), f), u.x), mix(vgrad(i, w, vec3(0, 1, 0), f), vgrad(i, w, vec3(1, 1, 0), f), u.x), u.y),
             mix(mix(vgrad(i, w, vec3(0, 0, 1), f), vgrad(i, w, vec3(1, 0, 1), f), u.x), mix(vgrad(i, w, vec3(0, 1, 1), f), vgrad(i, w, vec3(1, 1, 1), f), u.x), u.y), u.z);
}
vec4 volAt(vec3 p) {
  float pf = clamp(0.5 + 0.8 * (vperlin(p, 4.0) + 0.5 * vperlin(p, 8.0) + 0.25 * vperlin(p, 16.0)), 0.0, 1.0);
  float wf = vworley(p, 4.0) * 0.625 + vworley(p, 8.0) * 0.25 + vworley(p, 16.0) * 0.125;
  float fine = vworley(p, 6.0) * 0.625 + vworley(p, 12.0) * 0.25 + vworley(p, 24.0) * 0.125;
  return vec4(wf + pf * (1.0 - wf), fine, wf, 1.0);
}`;
const VOL_N = 64;
let baked = false;
// Bakes the noise before the first blast; call it with the renderer.
export function bakeBlast(renderer: WebGLRenderer) {
  if (baked) return;
  baked = true;
  const rt = new WebGL3DRenderTarget(VOL_N, VOL_N, VOL_N, { depthBuffer: false });
  rt.texture.minFilter = rt.texture.magFilter = LinearFilter;
  rt.texture.wrapS = rt.texture.wrapT = rt.texture.wrapR = RepeatWrapping;
  const bake = new ShaderMaterial({
    uniforms: { uZ: { value: 0 } }, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */`varying vec2 vUv; uniform float uZ;
    ${VOL_NOISE}
    void main() { gl_FragColor = volAt(vec3(vUv, uZ)); }`,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), bake), flat = new Camera();
  const keep = renderer.getRenderTarget();
  for (let z = 0; z < VOL_N; z++) {
    bake.uniforms.uZ.value = (z + 0.5) / VOL_N;
    renderer.setRenderTarget(rt, z);
    renderer.render(quad, flat);
  }
  renderer.setRenderTarget(keep);
  bake.dispose(); quad.geometry.dispose();
  blastU.uVol.value = rt.texture;
}

const VS = /* glsl */`
uniform vec3 uBAt;
varying vec3 vP;
void main() {
  // The card stands upright and turns about its own height to face the camera.
  vec3 to = cameraPosition - uBAt;
  vec3 right = normalize(vec3(to.z, 0.0, -to.x));
  vP = uBAt + right * position.x * ${W.toFixed(1)} + vec3(0.0, (position.y + 0.5) * ${H.toFixed(1)} - 20.0, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;
const FS = /* glsl */`
precision highp float;
precision highp sampler3D;
uniform float uBT, uBFog, uBCover;
uniform vec3 uBAt, uBHaze;
uniform sampler3D uVol;
varying vec3 vP;
float gC, gR;
// The smoke's density at a point. heat comes back for the fire inside it.
float smoke(vec3 p, out float heat) {
  float t = uBT;
  vec3 q = p - uBAt;
  heat = 0.0;
  if (q.y < 0.0) return 0.0;
  vec3 b = q - vec3(0.0, gC, 0.0);
  // The cap is flat below and round above.
  float r = length(b * vec3(1.0, b.y < 0.0 ? 1.7 : 1.05, 1.0)) / gR;
  float d = 0.0;
  if (r < 1.45) {
    vec3 w = b / gR + vec3(0.37, -t * 0.02, 0.11);
    // A slow curl warp turns the ball into torn billows.
    w += (texture(uVol, w * 0.6 + vec3(t * 0.006)).rgb - 0.5) * 0.4;
    // Worley cells round each billow off, like a heap's turrets.
    float n = 0.6 * texture(uVol, w * 0.26).b + 0.28 * texture(uVol, w * 0.6).b + 0.12 * texture(uVol, w * 1.4).r;
    float shape = smoothstep(0.95, 0.75, r + (0.48 - n) * 1.7) * smoothstep(1.3, 1.15, r);
    // Fine cells carve small lobes into each billow.
    d = clamp(shape * (0.55 + 0.6 * texture(uVol, w * 2.6).g) - 0.12, 0.0, 1.0) * 1.4;
    // Hot knots and cool cells: the ball is never one flat colour.
    float kn = texture(uVol, w * 0.42 + vec3(0.5, 0.2, t * 0.02)).b;
    float knot = smoothstep(0.36, 0.7, 0.65 * kn + 0.35 * n);
    heat = (1.0 - smoothstep(0.0, 1.05, r)) * mix(0.25, 1.7, knot * knot);
  }
  // The column under the ball: Worley billows that climb.
  float ws = 50.0 + 55.0 * (1.0 - exp(-t / 6.0)) + 60.0 * exp(-q.y / 70.0);
  float rs = length(q.xz) / ws;
  if (rs < 1.6 && q.y < gC) {
    vec3 sw = vec3(q.x, q.y - t * 28.0, q.z) / 380.0;
    float sn = 0.7 * texture(uVol, sw).b + 0.3 * texture(uVol, sw * 2.3).g;
    float ds = smoothstep(1.0, 0.6, rs + (0.5 - sn) * 1.1) * smoothstep(0.0, 1.5, t);
    heat = max(heat, ds * (0.5 + sn) * smoothstep(gC, gC * 0.3, q.y) * 0.9);
    d = max(d, ds * 0.9);
  }
  return d;
}
void main() {
  float t = uBT;
  gC = 60.0 + 640.0 * (1.0 - exp(-t / 14.0));
  gR = 300.0 * (1.0 - exp(-t / 3.5)) * (1.0 + 0.25 * (1.0 - exp(-t / 20.0))) + 1.0;
  vec3 ro = cameraPosition, rd = normalize(vP - ro);
  // The march runs through the space round the blast's axis.
  float tc = dot((uBAt - ro).xz, rd.xz) / max(dot(rd.xz, rd.xz), 1e-4);
  float D = gR * 1.5 + 120.0;
  const int STEPS = 40;
  float dt = 2.0 * D / float(STEPS);
  float tt = tc - D + dt * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float cool = exp(-t / 24.0);
  // The soot starts thin, so the young ball is all fire.
  float skin = mix(0.3, 1.0, smoothstep(0.5, 9.0, t));
  vec3 col = vec3(0.0);
  float T = 1.0;
  for (int i = 0; i < STEPS; i++) {
    if (T < 0.02) break;
    vec3 p = ro + rd * tt;
    float heat;
    float d = smoke(p, heat);
    if (d > 0.002) {
      heat *= cool;
      // The cloud deck takes the top of the column.
      float a = 1.0 - exp(-d * skin * dt * 0.014 * mix(1.0, 1.0 - uBCover * 0.85, smoothstep(850.0, 1300.0, p.y - uBAt.y)));
      vec3 b = p - uBAt - vec3(0.0, gC, 0.0);
      // The fire's core lights the soot from inside, so it reads brown, not black.
      vec3 glow = vec3(1.0, 0.4, 0.1) * 2.2 * cool * gR * gR * 0.5 / (dot(b, b) + gR * gR * 0.5);
      vec3 soot = mix(vec3(0.07, 0.062, 0.058) * (0.5 + 2.0 * length(uBHaze)), uBHaze, uBFog * 0.7) + vec3(0.1, 0.09, 0.085) * glow;
      vec3 fire = vec3(1.0, 0.22, 0.03) * 3.0 * heat + vec3(1.0, 0.72, 0.32) * 9.0 * heat * heat * heat;
      col += T * a * (soot + fire);
      T *= 1.0 - a;
    }
    tt += dt;
  }
  // The first instant: a white flash over everything.
  vec3 c0 = uBAt + vec3(0.0, gC, 0.0);
  float miss = length(cross(rd, c0 - ro)) / (gR * 2.0 + 60.0);
  float flash = exp(-t * 3.0) * exp(-miss * miss);
  col += vec3(1.0, 0.92, 0.75) * 18.0 * flash;
  float alpha = max(1.0 - T, min(1.0, flash)) * (1.0 - smoothstep(70.0, 150.0, t));
  gl_FragColor = vec4(col / max(alpha, 1e-3), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const blastMesh = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
  vertexShader: VS, fragmentShader: FS, uniforms: blastU, transparent: true, depthWrite: false, side: DoubleSide,
}));
blastMesh.frustumCulled = false;
blastMesh.renderOrder = 5;
blastMesh.visible = false;
