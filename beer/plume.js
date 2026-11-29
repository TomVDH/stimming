// The pour under the surface: a 2-D grid fluid in the jet's plane, on the GPU.
// After Ink Water (ink/index.html): dye in a flow, buoyancy, a noise seed, vorticity.
// Here the dye is gas: the jet drives it down, it billows, and it rises.
// Lengths in cm, time in s. The slice spans x across the glass and y up.
import * as THREE from 'three';

const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// The slice's frame and the glass's wall; every pass shares it.
const HEAD = `
precision highp float;
varying vec2 vUv;
uniform vec4 uBox;       // half span in x, floor y, height, GMAX
uniform sampler2D uGP;   // the glass profile: inner radius in g
uniform vec3 uSurf;      // level at the axis, slope in x, the bowl floor
uniform vec2 uTexel;
uniform vec2 uUp;        // true up in the slice: the glass can lean
vec2 pos(vec2 uv) { return vec2((uv.x - 0.5) * 2.0 * uBox.x, uBox.y + uv.y * uBox.z); }
// 1 inside the beer: within the wall, above the floor, below the surface.
float inside(vec2 uv) {
  vec2 p = pos(uv);
  float r = texture2D(uGP, vec2(clamp(p.y / uBox.w, 0.0, 1.0), 0.5)).y;
  return step(abs(p.x), r - 0.08) * step(uSurf.z + 0.05, p.y) * step(p.y, uSurf.x + uSurf.y * p.x);
}
`;
const ADVECT_VEL = HEAD + `
uniform sampler2D uVel, uDye;
uniform float uDt, uTime, uSeed;
uniform vec4 uJet;       // x, y, radius, strength
uniform float uJetLen;   // the jet reaches this far down from its landing point
uniform vec2 uJetV;      // the jet's velocity
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + 1.0), f.x), f.y); }
void main() {
  vec2 box = vec2(2.0 * uBox.x, uBox.z);
  vec2 v = texture2D(uVel, vUv).xy;
  v = texture2D(uVel, vUv - v * uDt / box).xy * exp(-uDt * 0.35);
  vec2 p = pos(vUv);
  float gas = texture2D(uDye, vUv).r;
  // Gas is light: it lifts the beer round it, gently.
  // The bubbles' own rise is in the gas pass; a strong lift here empties the cloud at once.
  // It rises along true up, not the glass's axis: a leaning glass has no side wind.
  v += uUp * 16.0 * gas * uDt;
  // A faint curl of noise seeds the billows, where there is gas.
  float e = 0.35;
  vec2 q = p * 1.1 + vec2(0.0, -uTime * 0.6);
  vec2 curl = vec2(n(q + vec2(0.0, e)) - n(q - vec2(0.0, e)), n(q - vec2(e, 0.0)) - n(q + vec2(e, 0.0))) / (2.0 * e);
  v += curl * (140.0 * gas + uSeed) * uDt;
  // The jet drives the beer under its landing point.
  vec2 d = p - uJet.xy;
  d.y += clamp(-d.y, 0.0, uJetLen);
  float k = uJet.w * exp(-dot(d, d) / (uJet.z * uJet.z));
  v = mix(v, uJetV, clamp(k * uDt * 9.0, 0.0, 1.0));
  gl_FragColor = vec4(v * inside(vUv), 0.0, 1.0);
}`;
const CURL = HEAD + `
uniform sampler2D uVel;
void main() {
  float l = texture2D(uVel, vUv - vec2(uTexel.x, 0.0)).y, r = texture2D(uVel, vUv + vec2(uTexel.x, 0.0)).y;
  float b = texture2D(uVel, vUv - vec2(0.0, uTexel.y)).x, t = texture2D(uVel, vUv + vec2(0.0, uTexel.y)).x;
  gl_FragColor = vec4(0.5 * (r - l - t + b), 0.0, 0.0, 1.0);
}`;
// Vorticity confinement: it gives back the swirl the grid smears out.
const VORT = HEAD + `
uniform sampler2D uVel, uCurl;
uniform float uDt;
void main() {
  float l = abs(texture2D(uCurl, vUv - vec2(uTexel.x, 0.0)).r), r = abs(texture2D(uCurl, vUv + vec2(uTexel.x, 0.0)).r);
  float b = abs(texture2D(uCurl, vUv - vec2(0.0, uTexel.y)).r), t = abs(texture2D(uCurl, vUv + vec2(0.0, uTexel.y)).r);
  float c = texture2D(uCurl, vUv).r;
  vec2 f = vec2(t - b, l - r);
  f = f / (length(f) + 1e-4) * c * 16.0;
  vec2 v = texture2D(uVel, vUv).xy + f * uDt;
  gl_FragColor = vec4(clamp(v, -400.0, 400.0) * inside(vUv), 0.0, 1.0);
}`;
// A neighbour outside the beer mirrors the velocity: no flow through the wall.
const DIV = HEAD + `
uniform sampler2D uVel;
vec2 at(vec2 uv, vec2 c) { return inside(uv) > 0.5 ? texture2D(uVel, uv).xy : -c; }
void main() {
  vec2 c = texture2D(uVel, vUv).xy;
  float l = at(vUv - vec2(uTexel.x, 0.0), c).x, r = at(vUv + vec2(uTexel.x, 0.0), c).x;
  float b = at(vUv - vec2(0.0, uTexel.y), c).y, t = at(vUv + vec2(0.0, uTexel.y), c).y;
  gl_FragColor = vec4(0.5 * (r - l + t - b), 0.0, 0.0, 1.0);
}`;
const PRESS = HEAD + `
uniform sampler2D uP, uDiv;
float at(vec2 uv, float c) { return inside(uv) > 0.5 ? texture2D(uP, uv).r : c; }
void main() {
  float c = texture2D(uP, vUv).r;
  float l = at(vUv - vec2(uTexel.x, 0.0), c), r = at(vUv + vec2(uTexel.x, 0.0), c);
  float b = at(vUv - vec2(0.0, uTexel.y), c), t = at(vUv + vec2(0.0, uTexel.y), c);
  gl_FragColor = vec4((l + r + b + t - texture2D(uDiv, vUv).r) * 0.25, 0.0, 0.0, 1.0);
}`;
const GRAD = HEAD + `
uniform sampler2D uP, uVel;
float at(vec2 uv, float c) { return inside(uv) > 0.5 ? texture2D(uP, uv).r : c; }
void main() {
  float c = texture2D(uP, vUv).r;
  float l = at(vUv - vec2(uTexel.x, 0.0), c), r = at(vUv + vec2(uTexel.x, 0.0), c);
  float b = at(vUv - vec2(0.0, uTexel.y), c), t = at(vUv + vec2(0.0, uTexel.y), c);
  vec2 v = texture2D(uVel, vUv).xy - 0.5 * vec2(r - l, t - b);
  gl_FragColor = vec4(v * inside(vUv), 0.0, 1.0);
}`;
const ADVECT_DYE = HEAD + `
uniform sampler2D uVel, uDye;
uniform float uDt, uGas, uStir;
uniform vec4 uJet, uEtch;   // uEtch: x, y, radius, rate
uniform float uJetLen;
void main() {
  vec2 box = vec2(2.0 * uBox.x, uBox.z);
  vec2 v = texture2D(uVel, vUv).xy;
  // Fine bubbles rise slowly through the beer, so the cloud clears from the floor up.
  vec2 from = vUv - (v + uUp * 0.5) * uDt / box;
  // A trace that starts in the wall would bring in nothing: the gas would leak away there.
  float g = texture2D(uDye, inside(from) > 0.5 ? from : vUv).r;
  vec2 p = pos(vUv);
  // Bubbles join the head at the surface, and the rest thin out slowly.
  float under = uSurf.x + uSurf.y * p.x - p.y;
  // The cloud lingers after the pour (Tom, 2026-11-29): a slow fade, a slow loss at the surface.
  // Gas far from the jet goes back into solution within a few seconds, so the cloud stays local.
  // Thin gas goes fastest: the cloud keeps a dense core near the jet and loses its outskirts.
  // While the jet pours, thin gas goes fast, so the cloud is a tight plume.
  // Once it stops, what is left fades slowly: a faint golden smoke that lingers and settles.
  float fade = mix(0.09, 0.3 + 1.1 * (1.0 - smoothstep(0.0, 0.3, g)), uJet.w);
  g *= exp(-uDt * (fade + 0.16 * (1.0 - smoothstep(0.0, 0.5, under))));
  vec2 d = p - uJet.xy;
  d.y += clamp(-d.y, 0.0, uJetLen);
  g += uGas * uJet.w * exp(-dot(d, d) / (uJet.z * uJet.z)) * uDt + uStir;
  // The etched dimple in the bowl floor makes bubbles for as long as the beer holds gas.
  vec2 de = p - uEtch.xy;
  g += uEtch.w * exp(-dot(de, de) / (uEtch.z * uEtch.z)) * uDt;
  gl_FragColor = vec4(min(g, 1.5) * inside(vUv), 0.0, 0.0, 1.0);
}`;

export function makePlume(renderer, profTex, GMAX) {
  const W = 96;
  let H = 128, built = false;
  const opt = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping };
  const rt = (w, h) => new THREE.WebGLRenderTarget(w, h, opt);
  let vel = [rt(2, 2), rt(2, 2)], dye = [rt(2, 2), rt(2, 2)], pr = [rt(2, 2), rt(2, 2)], div = rt(2, 2), curl = rt(2, 2);
  const U = {
    uBox: { value: new THREE.Vector4(5, 0, 10, GMAX) }, uGP: { value: profTex }, uSurf: { value: new THREE.Vector3() }, uTexel: { value: new THREE.Vector2() }, uUp: { value: new THREE.Vector2(0, 1) },
    uDt: { value: 0.016 }, uTime: { value: 0 }, uSeed: { value: 0 }, uJet: { value: new THREE.Vector4() }, uJetLen: { value: 0 }, uEtch: { value: new THREE.Vector4(0, 0, 1, 0) }, uJetV: { value: new THREE.Vector2() },
    uGas: { value: 0 }, uStir: { value: 0 },
    uVel: { value: null }, uDye: { value: null }, uP: { value: null }, uDiv: { value: null }, uCurl: { value: null },
  };
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  scene.add(quad);
  const mat = fs => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: U, depthTest: false, depthWrite: false });
  const M = { av: mat(ADVECT_VEL), curl: mat(CURL), vort: mat(VORT), div: mat(DIV), press: mat(PRESS), grad: mat(GRAD), ad: mat(ADVECT_DYE) };
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(scene, cam); };
  const clearAll = () => {
    const keep = renderer.getRenderTarget(), col = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    for (const t of [...vel, ...dye, ...pr, div, curl]) { renderer.setRenderTarget(t); renderer.clear(); }
    renderer.setClearColor(col, a);
    renderer.setRenderTarget(keep);
  };
  const pl = {
    get texture() { return dye[0].texture; },
    // Fit the grid to a slice: half span in x, floor y, height.
    fit(xmax, y0, height) {
      H = Math.round(W * height / (2 * xmax));
      for (const t of [...vel, ...pr, div, curl]) t.setSize(W, H);
      // The gas grid is finer than the flow grid, so its threads stay thin.
      for (const t of dye) t.setSize(W * 2, H * 2);
      U.uBox.value.set(xmax, y0, height, GMAX);
      U.uTexel.value.set(1 / W, 1 / H);
      built = true;
      clearAll();
    },
    clear() { if (built) clearAll(); },
    // Compile every pass now, off the main thread where the browser can.
    async warm() {
      const sc = new THREE.Scene();
      for (const m of Object.values(M)) { const q = new THREE.Mesh(quad.geometry, m); q.frustumCulled = false; sc.add(q); }
      await renderer.compileAsync(sc, cam);
    },
    /**
     * @param {number} dt
     * @param {{ level: number, slope: number, floor: number, time: number, gas: number, stir: number, up?: { x: number, y: number },
     *   jet: null | { x: number, y: number, r: number, len: number, vx: number, vy: number },
     *   etch: null | { x: number, y: number, r: number, rate: number } }} o
     */
    step(dt, o) {
      if (!built) return;
      const keep = renderer.getRenderTarget();
      U.uDt.value = Math.min(dt, 1 / 30);
      U.uTime.value = o.time;
      U.uSurf.value.set(o.level, o.slope, o.floor);
      U.uSeed.value = o.stir * 400;
      U.uStir.value = o.stir;
      if (o.up) U.uUp.value.set(o.up.x, o.up.y).normalize();
      U.uGas.value = o.gas;
      if (o.jet) { U.uJet.value.set(o.jet.x, o.jet.y, o.jet.r, 1); U.uJetV.value.set(o.jet.vx, o.jet.vy); U.uJetLen.value = o.jet.len; } else U.uJet.value.w = 0;
      if (o.etch) U.uEtch.value.set(o.etch.x, o.etch.y, o.etch.r, o.etch.rate); else U.uEtch.value.w = 0;
      U.uDye.value = dye[0].texture;
      U.uVel.value = vel[0].texture; pass(M.av, vel[1]);
      U.uVel.value = vel[1].texture; pass(M.curl, curl);
      U.uCurl.value = curl.texture; pass(M.vort, vel[0]);
      U.uVel.value = vel[0].texture; pass(M.div, div);
      U.uDiv.value = div.texture;
      for (let i = 0; i < 20; i++) { U.uP.value = pr[0].texture; pass(M.press, pr[1]); pr.reverse(); }
      U.uP.value = pr[0].texture; pass(M.grad, vel[1]);
      vel.reverse();
      U.uVel.value = vel[0].texture; pass(M.ad, dye[1]);
      dye.reverse();
      renderer.setRenderTarget(keep);
    },
  };
  return pl;
}
