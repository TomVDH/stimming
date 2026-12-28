// The Shader bench's Billows card: smoke from fixed and moving vents on either backend.
// WebGPU draws shared/billows-tsl.js on shared/fluid3d-tsl.js (three 0.186.1). WebGL2 draws shared/billows.js in Explosion's march (three 0.170).
import { oklchRgb } from '../shared/stim.js';
import { PLUMES } from './plumes.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/', STEP = 1 / 60;
// Both boxes are 2 wide and 3 high; the camera counts in box widths.
const EYE = [0, 0.12, 2.55], AIM = [0, 0.62, 0], FOV = 34;
/** sRGB to linear, for an OKLCH colour as light. */
const lin = (L, C, h, k = 1) => oklchRgb(L, C, h).map(x => k * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
const LOOK = { sun: lin(0.92, 0.08, 70, 1.15), sky: lin(0.7, 0.07, 250, 0.42), bounce: lin(0.7, 0.05, 75, 0.05), smoke: lin(0.84, 0.012, 70), zenith: lin(0.42, 0.075, 250, 0.8), horizon: lin(0.7, 0.05, 70, 0.8), ground: lin(0.66, 0.04, 75, 1.6) };
/** The vent, in the metres of Volcano's box, and the gas over it. */
const SWELL = 0.09;
/** The sun's direction for an azimuth in degrees: 0 stands behind the camera. */
const sunAt = az => { const a = az * Math.PI / 180, h = 0.5; return [Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h)]; };

/** The frame's calls round a scene's own step, draw and size. */
function host({ step, draw, size, set, clear, dispose }) {
  let raf = 0, playing = false, shown = false, scene, take, time = 0, emit = 1;
  const advance = dt => {
    const { x = 0, flow = 1, drift = 0 } = scene.path(time);
    step(dt, scene.vent, x, emit * flow, drift);
    time += dt;
  };
  const run = () => { raf = 0; if (!playing || !shown || document.hidden) return; advance(STEP); draw(); raf = requestAnimationFrame(run); };
  const kick = () => { if (!raf && playing && shown && !document.hidden) raf = requestAnimationFrame(run); };
  document.addEventListener('visibilitychange', kick);
  return {
    size(w, h) { size(w, h, Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.4e6 / (w * h)))); if (shown) draw(); },
    set(v) {
      const next = PLUMES[v.kind] ?? PLUMES.column, reset = next !== scene || v.take !== take;
      emit = v.emit ?? emit;
      if (reset) { clear(); time = 0; scene = next; take = v.take; }
      set(v, scene, reset);
      // A paused pick needs a plume before the first draw.
      if (reset && !playing) {
        const column = scene === PLUMES.column;
        for (let i = 0; i < (column ? 300 : 180); i++) advance(column ? STEP : 2 * STEP);
      }
      if (shown && !playing) draw();
    },
    show(on) { const was = shown; shown = on; if (on && !was) draw(); kick(); },
    play(on) { playing = on; kick(); },
    /** Runs n steps with no frames between, then draws one: a still for reduced motion. */
    warm(n) { for (let i = 0; i < n; i++) advance(STEP); draw(); },
    clear() { clear(); time = 0; draw(); },
    dispose() { document.removeEventListener('visibilitychange', kick); dispose(); },
  };
}

async function webgpu(canvas) {
  if (!('gpu' in navigator)) return null;
  const [THREE, TSL, { createFluid3D }, { createBillows }] = await Promise.all([
    import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'),
    import('../shared/fluid3d-tsl.js'), import('../shared/billows-tsl.js'),
  ]);
  const renderer = new THREE.WebGPURenderer({ canvas });
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // The same box as the WebGL2 side, in cells half as wide.
  const { vec3, vec4, mix, pow, min, max, smoothstep, exp, positionWorld, cameraPosition, normalize, normalWorldGeometry, length, uniform } = TSL;
  const cells = [96, 144, 96], cell = 35, W = cells[0] * cell, boxMin = [-W / 2, 0, -W / 2], emit = uniform(1), wind = uniform(0);
  // The source: a round vent in the ground.
  const radius = uniform(330), offset = uniform(0), speed = uniform(168), drift = uniform(0), heat = uniform(9.8), smoke = uniform(5.6);
  const vent = P => smoothstep(radius, radius.mul(0.35), length(P.xz.sub(TSL.vec2(offset, 0)))).mul(smoothstep(420, 294, P.y));
  const gas = createFluid3D({
    THREE, TSL, renderer, cells, cell, boxMin, drift: 1 / 14, values: { ...PLUMES.column.gas, turbFreq: 0.0019, damping: 0.03, pressure: 24 },
    emit(v, { P, dt }) {
      const blow = wind.mul(smoothstep(0, W * 0.9, P.y).mul(0.75).add(0.25));
      v.x.assign(mix(v.x, blow, exp(dt.mul(-0.12)).oneMinus()));
      v.assign(mix(v, vec3(drift, speed, 0).mul(emit), vent(P).mul(0.9)));
    },
    dye({ d, P, pc, dt }) {
      const add = vent(P).mul(2.5).mul(emit).mul(dt).mul(smoothstep(cell * 6, cell * 2, P.y));
      const e = min(pc, vec3(...cells).sub(pc)), fade = smoothstep(0, 8, min(e.x, e.z)).mul(smoothstep(0, 8, vec3(...cells).y.sub(pc.y)));
      return vec4(d.r.mul(dt.mul(0.006).oneMinus()).add(add.mul(smoke)).clamp(0, 6), d.g.mul(dt.mul(0.09).oneMinus()).add(add.mul(heat)).clamp(0, 8), 0, 0).mul(fade);
    },
    swell: (s, { P }) => min(s.g, 3).mul(SWELL).mul(smoothstep(0.02, 0.3, s.r)).mul(smoothstep(280, 1120, P.y)),
  });
  const bi = createBillows({ THREE, TSL, renderer, gas, grid: cells, size: [W, W * 1.5, W], per: 2 });

  const { u } = bi, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, W / 100, W * 40);
  camera.position.set(...EYE.map(x => x * W));
  camera.lookAt(...AIM.map(x => x * W));
  for (const k of ['sun', 'sky', 'bounce']) u[k].value.setRGB(...LOOK[k]);
  u.tint.value.setRGB(...LOOK.smoke);
  const air = d => mix(vec3(...LOOK.horizon), vec3(...LOOK.zenith), pow(max(d.y, 0), 0.55));
  scene.backgroundNode = air(normalWorldGeometry);
  const land = new THREE.MeshBasicNodeMaterial();
  // The column's shadow lies on the ground; far ground fades into the air.
  const lit = vec3(...LOOK.ground).mul(u.sun.mul(u.sunDir.y).mul(0.32).mul(bi.shade(positionWorld)).add(vec3(...LOOK.sky).mul(0.4)));
  land.colorNode = mix(lit, air(normalize(positionWorld.sub(cameraPosition))), smoothstep(W * 2, W * 14, length(positionWorld.xz)));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W * 40, W * 40), land);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor, bi.mesh);
  await gas.compile();
  await bi.compile();
  return Object.assign(host({
    step(dt, vent, x, flow, lateral) {
      offset.value = x; drift.value = lateral; emit.value = flow;
      gas.step(dt); bi.step(dt);
    },
    draw() { renderer.render(scene, camera); },
    size(w, h, ratio) { renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    set(v, { gas: flow, vent }, reset) {
      if (reset) {
        gas.set(flow);
        radius.value = vent.radius; speed.value = vent.speed;
        smoke.value = vent.smoke; heat.value = vent.heat;
        u.tint.value.setRGB(...lin(...vent.tint));
      }
      bi.set(v);
      if (typeof v.wind === 'number') wind.value = v.wind * 90;
      if (typeof v.sun === 'number') { u.sunDir.value.set(...sunAt(v.sun)); bi.light(); }
    },
    clear() { gas.clear(); bi.clear(); },
    dispose() { bi.dispose(); gas.dispose(); floor.geometry.dispose(); land.dispose(); renderer.dispose(); },
  }), { renderer, gas, bi });
}

const FRAME = (head, march) => /* glsl */`${head}${march}
uniform vec2 uRes;
uniform vec3 uCam, uSunC, uSkyC, uHor, uZen, uLand;
uniform mat3 uBasis;
uniform float uTan;
out vec4 o;
vec3 air(vec3 d) { return mix(uHor, uZen, pow(max(d.y, 0.0), 0.55)); }
// three.js's ACES fit and the sRGB curve, as the WebGPU side has them.
vec3 film(vec3 c) {
  c = mat3(0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c / 0.6);
  c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.432951) + 0.238081);
  c = clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(0.41666)) - 0.055, step(0.0031308, c));
}
void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
  vec3 dir = normalize(uBasis * vec3(uv * uTan, -1.0)), c = air(dir);
  float end = 1e9, W = NF.x * CELL, hit;
  if (dir.y < 0.0) {
    end = -uCam.y / dir.y;
    vec3 p = uCam + dir * end;
    float sum = 0.0;
    for (int i = 0; i < 24; i++) sum += min(exThick((p + uExSunD * W * 0.07 * (float(i) + 0.5) - BMIN) / CELL), 1.0);
    c = mix(uLand * (uSunC * uExSunD.y * 0.32 * exp(-sum * W * 0.07 / (CELL * uExUnit) * 0.35) + uSkyC * 0.4), c, smoothstep(W * 2.0, W * 14.0, length(p.xz)));
  }
  vec4 s = exMarch(uCam, dir, end, hit);
  o = vec4(film(s.rgb + c * (1.0 - s.a)), 1.0);
}`;

async function webgl2(canvas) {
  const [THREE, { createExplosion, EXPLOSION_GLSL, EX_NO_HOST }] = await Promise.all([import('three'), import('../shared/explosion.js')]);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); } catch { return null; }
  const cell = 70, W = 48 * cell, ex = createExplosion(THREE, renderer, { cells: [48, 72, 48], tiles: 9, cell, boxMin: [-W / 2, 0, -W / 2] });
  ex.set({ flame: 0, cooling: 0.09, turbulence: 60, swell: SWELL });
  const eye = new THREE.Vector3(...EYE.map(x => x * W)), vec = a => ({ value: new THREE.Vector3(...a) });
  const basis = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().lookAt(eye, new THREE.Vector3(...AIM.map(x => x * W)), new THREE.Vector3(0, 1, 0)));
  const U = { ...ex.uniforms, uRes: { value: new THREE.Vector2(1, 1) }, uCam: { value: eye }, uBasis: { value: basis }, uTan: { value: Math.tan(FOV * Math.PI / 360) }, uSunC: vec(LOOK.sun), uSkyC: vec(LOOK.sky), uHor: vec(LOOK.horizon), uZen: vec(LOOK.zenith), uLand: vec(LOOK.ground) };
  ex.uniforms.uExSun.value.set(...LOOK.sun);
  ex.uniforms.uExSky.value.set(...LOOK.sky);
  ex.uniforms.uExBounce.value.set(...LOOK.bounce);
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: ex.fluid.vertex, fragmentShader: FRAME(ex.head, EX_NO_HOST + EXPLOSION_GLSL), uniforms: U, depthTest: false, depthWrite: false });
  let tint = LOOK.smoke;
  return Object.assign(host({
    step(dt, vent, x, flow, lateral) {
      const speed = Math.hypot(lateral, vent.speed);
      ex.jet(0, [x, 0, 0], [lateral / speed, vent.speed / speed, 0], { radius: vent.radius, length: 420, speed: speed * flow, heat: vent.heat * flow, smoke: vent.smoke * flow });
      ex.step(dt);
    },
    draw() { ex.uniforms.uExTint.value.set(...tint); ex.fluid.pass(mat, null); },
    size(w, h, ratio) { renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); renderer.getDrawingBufferSize(U.uRes.value); },
    set(v, scene) {
      ex.set({ ...scene.gas, ...v });
      tint = lin(...scene.vent.tint);
      if (typeof v.wind === 'number') ex.wind.set(v.wind * 90, 0);
      if (typeof v.sun === 'number') ex.uniforms.uExSunD.value.set(...sunAt(v.sun));
    },
    clear() { ex.clear(); },
    dispose() { ex.dispose(); mat.dispose(); renderer.dispose(); },
  }), { ex });
}

/** Builds the card on the frame's canvas, or gives null when the browser lacks the backend. @param {HTMLCanvasElement} canvas @param {{ backend?: string }} ctx */
export function make(canvas, ctx) { return ctx.backend === 'webgl2' ? webgl2(canvas) : webgpu(canvas); }
