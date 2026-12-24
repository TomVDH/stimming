// FX lab's Explosion card: shared/explosion.js on its own WebGL2 canvas, three 0.170.
// The card adds a plain of dry ground, a sky and a camera. The module owns the smoke and its light.
import * as THREE from 'three';
import { createExplosion, EX_NO_HOST, EXPLOSION_GLSL } from '../shared/explosion.js';
import { OUTPUT } from '../shared/output.js';

// 4.5 km wide and deep, 6.2 km tall.
const NX = 64, NY = 88, NZ = 64, CELL = 70;
const STEP = 1 / 30;
/** The shot's age at which the next one starts, by kind. */
const AGAIN = { eruption: 150, nuclear: 75 };
/** The sun, the sky on the smoke, the sky's top and foot, and the exposure: day, dusk, night. */
const LIGHTS = [
  { sun: [1.5, 1.36, 1.15], dir: [-0.62, 0.62, 0.48], sky: [0.3, 0.36, 0.48], top: [0.09, 0.2, 0.42], foot: [0.5, 0.58, 0.66], ground: [0.3, 0.24, 0.17] },
  { sun: [0.62, 0.3, 0.13], dir: [-0.86, 0.2, 0.3], sky: [0.1, 0.12, 0.19], top: [0.018, 0.035, 0.1], foot: [0.36, 0.2, 0.15], ground: [0.07, 0.05, 0.045] },
  { sun: [0, 0, 0], dir: [0, 1, 0], sky: [0.05, 0.062, 0.1], top: [0.004, 0.007, 0.02], foot: [0.016, 0.022, 0.045], ground: [0.01, 0.01, 0.013] },
];

const VIEW = /* glsl */`
uniform vec2 uRes;
uniform vec3 uCam;
uniform mat3 uBasis;
uniform float uTan;
vec3 rayAt(vec2 px) { return normalize(uBasis * vec3((px * 2.0 - uRes) / uRes.y * uTan, -1.0)); }`;

const march = head => /* glsl */`${head}${EX_NO_HOST}${EXPLOSION_GLSL}${VIEW}
out vec4 o;
void main() {
  vec3 dir = rayAt(gl_FragCoord.xy);
  float tHit, tEnd = dir.y < -1e-4 ? -uCam.y / dir.y : 1e6;
  o = exMarch(uCam, dir, tEnd, tHit);
}`;

const show = head => /* glsl */`${head}${VIEW}${OUTPUT}
uniform sampler2D uExDye, uSmoke;
uniform vec3 uTop, uFoot, uGround, uSun, uSunD, uSky, uFireAt, uFire;
out vec4 o;
void main() {
  vec3 dir = rayAt(gl_FragCoord.xy);
  vec3 sky = mix(uFoot, uTop, pow(clamp(dir.y * 1.9, 0.0, 1.0), 0.55));
  sky += uSun * 0.25 * pow(max(dot(dir, uSunD), 0.0), 24.0);
  vec3 toFire = normalize(uFireAt - uCam);
  sky += uFire * 0.012 * pow(max(dot(dir, toFire), 0.0), 60.0);
  vec3 bg = sky;
  if (dir.y < -1e-4) {
    float t = -uCam.y / dir.y;
    vec3 p = uCam + dir * t;
    float grain = 0.75 + 0.5 * (vn3(p * 0.004) * 0.6 + vn3(p * 0.019) * 0.4);
    // The cloud's shadow on the ground.
    float sh = 0.0;
    if (uSun.r > 0.0) for (int i = 1; i < 14; i++) { vec3 c = (p + uSunD * float(i) * 420.0 - BMIN) / CELL; if (all(greaterThan(c, vec3(0.0))) && all(lessThan(c, NF))) sh += S(uExDye, c).r; }
    vec3 L = uFireAt - p;
    float d2 = dot(L, L);
    vec3 lit = uSky * 1.4 + uSun * max(uSunD.y, 0.0) * 2.0 * exp(-sh * 1.2) + uFire * (L.y * inversesqrt(d2) * 0.7 + 0.3) * 2.0e6 / (d2 + 1.0e6);
    bg = mix(uGround * grain * lit * 1.6, uFoot, 1.0 - exp(-t * 0.00003));
  }
  // A small tent filter softens the march's grain.
  vec2 uv = gl_FragCoord.xy / uRes, e = 1.0 / vec2(textureSize(uSmoke, 0));
  vec4 s = texture(uSmoke, uv) * 0.4 + 0.15 * (texture(uSmoke, uv + vec2(e.x, 0.0)) + texture(uSmoke, uv - vec2(e.x, 0.0)) + texture(uSmoke, uv + vec2(0.0, e.y)) + texture(uSmoke, uv - vec2(0.0, e.y)));
  vec3 c = s.rgb + bg * (1.0 - s.a);
  o = vec4(ouFilmAces(c, 0.75, gl_FragCoord.xy), 1.0);
}`;

/**
 * Builds the Explosion card on the frame's canvas.
 * Resolves to null when the browser has no WebGL2.
 * @param {HTMLCanvasElement} canvas
 * @param {{ view(v: Record<string, number>): void }} ctx
 */
export async function make(canvas, ctx) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); } catch { return null; }
  const ex = createExplosion(THREE, renderer, { cells: [NX, NY, NZ], tiles: 11, cell: CELL, boxMin: [-NX * CELL / 2, 0, -NZ * CELL / 2] });
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(0, 2250, 0), basis = new THREE.Matrix4();
  const view = { uRes: { value: new THREE.Vector2(1, 1) }, uCam: { value: eye }, uBasis: { value: new THREE.Matrix3() }, uTan: { value: Math.tan(21 * Math.PI / 180) } };
  const V3 = () => ({ value: new THREE.Vector3() });
  const smoke = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const raw = (fragmentShader, uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: ex.fluid.vertex, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const mMarch = raw(march(ex.head), { ...ex.uniforms, ...view, uRes: { value: new THREE.Vector2(1, 1) } });
  const S = { ...view, uExDye: ex.uniforms.uExDye, uSmoke: { value: smoke.texture }, uTop: V3(), uFoot: V3(), uGround: V3(), uSun: V3(), uSunD: V3(), uSky: V3(), uFireAt: V3(), uFire: V3() };
  const mShow = raw(show(ex.head), S);

  let v = { kind: 'eruption', power: 0.7, yaw: 25, pitch: 3, zoom: 1, light: 1, rate: 1, wind: 0.3 }, calm = 1;
  const look = () => {
    const y = v.yaw * Math.PI / 180, p = v.pitch * Math.PI / 180, d = 7800 / v.zoom;
    eye.set(Math.sin(y) * Math.cos(p) * d, Math.max(120, 220 + Math.sin(p) * d), Math.cos(y) * Math.cos(p) * d);
    view.uBasis.value.setFromMatrix4(basis.lookAt(eye, aim, new THREE.Vector3(0, 1, 0)));
    const L = LIGHTS[Math.round(v.light)] ?? LIGHTS[1];
    S.uTop.value.set(...L.top); S.uFoot.value.set(...L.foot); S.uGround.value.set(...L.ground); S.uSun.value.set(...L.sun); S.uSky.value.set(...L.sky);
    S.uSunD.value.set(...L.dir).normalize();
    ex.uniforms.uExSky.value.set(...L.sky); ex.uniforms.uExSun.value.set(...L.sun); ex.uniforms.uExSunD.value.copy(S.uSunD.value);
    ex.wind.set(-30 * v.wind, -6 * v.wind);
  };
  const draw = () => {
    const { at, heat, flash } = ex.light;
    S.uFireAt.value.set(at[0], Math.max(at[1], 60), at[2]);
    S.uFire.value.set(1, 0.42, 0.14).multiplyScalar(heat * 1.5 + flash * 5 * calm);
    ex.fluid.pass(mMarch, smoke);
    ex.fluid.pass(mShow, null);
  };
  const fire = () => { ex.clear(); look(); ex.fire(v.kind, { power: v.power }); };
  const step = dt => { if (ex.age < 0 || ex.age > AGAIN[v.kind]) fire(); ex.tick(dt); };

  // ?dev hands the gas to a test script.
  if (new URLSearchParams(location.search).has('dev')) globalThis.__explosion = { ex, step, draw };
  let raf = 0, playing = false, shown = false, last = 0;
  const run = now => {
    raf = 0;
    if (!playing || !shown || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (dt > 0) step(dt * v.rate);
    draw();
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && playing && shown && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(run); } };
  document.addEventListener('visibilitychange', kick);
  let held = false;
  canvas.addEventListener('pointerdown', e => { held = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    const yaw = ((v.yaw - e.movementX * 0.4 + 540) % 360) - 180, pitch = Math.max(0, Math.min(60, v.pitch + e.movementY * 0.25));
    Object.assign(v, { yaw, pitch });
    ctx.view({ yaw, pitch });
    look();
    if (shown && !playing) draw();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { held = false; });
  // Reduced motion dims the flash.
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = () => { calm = still.matches ? 0.2 : 1; };
  still.addEventListener('change', ease); ease();
  return {
    /** Sizes the canvas to w x h CSS pixels and draws one frame. The smoke draws at half size. */
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.3e6 / (w * h))));
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(view.uRes.value);
      const r = mMarch.uniforms.uRes.value.copy(view.uRes.value).multiplyScalar(0.5).ceil();
      smoke.setSize(r.x, r.y);
      if (shown) draw();
    },
    set(next) {
      const was = v;
      v = { ...v, ...next };
      ex.set(v);
      look();
      if (v.kind !== was.kind || v.power !== was.power) fire();
      if (shown && !playing) draw();
    },
    show(on) { const was = shown; shown = on; if (on && !was) draw(); kick(); },
    play(on) { playing = on; kick(); },
    /** Runs n steps with no frames between, then draws one: a still for reduced motion. */
    warm(n) { for (let i = 0; i < Math.max(n, 900); i++) { if (ex.age < 0) fire(); ex.step(STEP); } draw(); },
    /** Sets the shot off again. */
    clear() { fire(); draw(); },
    dispose() {
      document.removeEventListener('visibilitychange', kick);
      still.removeEventListener('change', ease);
      ex.dispose(); smoke.dispose(); mMarch.dispose(); mShow.dispose(); renderer.dispose();
    },
  };
}
