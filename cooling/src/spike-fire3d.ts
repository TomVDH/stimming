// Spike: the steam as a 3D fluid on shared/fire.js (WebGPU, TSL).
// Fire runs the fluid; this page marches the steam with its own light.
// The steam draws on a clear WebGPU canvas over the scene canvas.
import { bootCooling, CAM, focFor, SUN_C, SKY_C, SUN_D, LOOK, SOURCES } from './scene.ts';
import type { SteamMethod } from './scene.ts';
import { createFire } from '../../shared/fire.js';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

// The fluid box spans every source, x -684..684, y -100..800, 200 m deep.
// Its floor sits under the ground, clear of the wall fade.
const BOX = { size: [1368, 900, 200] as [number, number, number], center: [0, 350, -CAM.dist] as [number, number, number] };
// Cubic cells, 8.34 m on a side.
const GRID: [number, number, number] = [164, 108, 24];
const CELL = BOX.size[0] / GRID[0];
// A thin stack's mouth spans at least 1.5 cells.
const MIN_R = 1.5 * CELL;
// Steam density at a full tower's mouth; heat per unit of source heat.
const FULL = { r: 29.1, speed: 5, dens: 1.5 };
const HEAT = 1.6;
// One fluid step is 1/30 s; emission scales with the step.
const STEP = 1 / 30;
const MARCH = 96;

const stage = document.getElementById('stage') as HTMLElement;
let renderer: Any = null, camera: Any = null, scene: Any = null, fire: Any = null, THREE: Any = null;
let simT = 0, warmLeft = 0, acc = 0;
let uWindMs: Any = null, uTime: Any = null, sourcePass: Any = null, dyeStore: Any = null;
const frames: number[] = [];

// The camera of the scene canvas: eye at 30 m, horizon at 0.2 of the frame.
function frameCamera() {
  const w = stage.clientWidth || 1, h = stage.clientHeight || 1;
  renderer.setSize(w, h, false);
  const asp = w / h, foc = focFor(asp), near = 50, far = 8000;
  const top = near * (1 - CAM.hz) / foc, bottom = -near * CAM.hz / foc, half = near * 0.5 * asp / foc;
  camera.projectionMatrix.makePerspective(-half, half, top, bottom, near, far, renderer.coordinateSystem);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

// Holds each mouth at its source values after each step: steam, heat, exit speed.
// Rate counts steam per mouth; the mouth density keeps that flux.
function makeSourcePass(TSL: Any) {
  const { Fn, vec3, vec4, float, uvec3, instanceIndex, storageTexture, If } = TSL;
  const [GX, GY, GZ] = GRID;
  const velStore = storageTexture(fire.vel).toWriteOnly();
  dyeStore = storageTexture(fire.dye.value).toWriteOnly();
  const bmin = BOX.center.map((c, i) => c - BOX.size[i] / 2);
  return Fn(() => {
    const id = instanceIndex;
    const coord = uvec3(id.mod(GX), id.div(GX).mod(GY), id.div(GX * GY));
    const P = vec3(coord).add(0.5).mul(CELL).add(vec3(...bmin));
    for (const q of SOURCES) {
      const r = Math.max(q.mouth, MIN_R);
      const dens = Math.min(8, q.rate * FULL.dens * (FULL.r * FULL.r * FULL.speed) / (r * r * q.speed));
      const dx = P.x.sub(q.x), dz = P.z.sub(BOX.center[2]);
      const inside = dx.mul(dx).add(dz.mul(dz)).lessThan(r * r)
        .and(P.y.greaterThan(q.top - 1.5 * CELL)).and(P.y.lessThan(q.top + 0.5 * CELL));
      If(inside, () => {
        TSL.textureStore(velStore, coord, vec4(0, q.speed, 0, 0)).toWriteOnly();
        TSL.textureStore(dyeStore, coord, vec4(dens, Math.min(12, q.heat * HEAT), 0, 0)).toWriteOnly();
      });
    }
    void float;
  })().compute(GX * GY * GZ);
}

// One fluid step: wind, evaporation, emission per second held constant.
function simulate(dt: number, windMs: number) {
  const u = fire.u;
  simT += dt;
  u.time.value = simT;
  uTime.value = simT;
  uWindMs.value = windMs;
  // Steam reaches the wind speed against the damping.
  u.wind.value.set(windMs * u.velDamping.value * 1.6, 0, 0);
  u.dissipation.value = 0.014 + 0.03 * Math.abs(windMs) / 14;
  fire.step(dt);
  // The source pass writes into the newest dye texture.
  dyeStore.value = fire.dye.value;
  renderer.compute(sourcePass);
}

// The volume material: a march through the dye, lit by the low sun.
function steamMaterial(TSL: Any) {
  const {
    Fn, vec3, vec4, float, Loop, If, Break, cameraPosition, positionWorld, uniform, max, min, exp, mix,
    mx_noise_float, interleavedGradientNoise, screenCoordinate, frameId, fract, clamp, pow, select, step,
  } = TSL;
  const bmin = vec3(...BOX.center.map((c, i) => c - BOX.size[i] / 2));
  const bsize = vec3(...BOX.size);
  const S = vec3(...SUN_D).normalize();
  const sunC = vec3(...SUN_C), skyC = vec3(...SKY_C);
  const dye = fire.dye;
  const g = float(LOOK.g);
  const density = (p: Any) => {
    const q = p.sub(bmin).div(bsize);
    const inside = q.x.greaterThan(0).and(q.x.lessThan(1)).and(q.y.greaterThan(0)).and(q.y.lessThan(1)).and(q.z.greaterThan(0)).and(q.z.lessThan(1));
    return select(inside, dye.sample(q.clamp(0, 1)).level(0).r, float(0));
  };
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide });
  mat.blending = THREE.CustomBlending;
  mat.blendSrc = THREE.OneFactor;
  mat.blendDst = THREE.OneMinusSrcAlphaFactor;
  mat.blendSrcAlpha = THREE.OneFactor;
  mat.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  mat.fragmentNode = Fn(() => {
    const ro = cameraPosition;
    const rd = positionWorld.sub(ro).normalize().toVar();
    // The ray enters and leaves the box.
    const inv = vec3(1).div(rd);
    const ta = bmin.sub(ro).mul(inv), tb = bmin.add(bsize).sub(ro).mul(inv);
    const tlo = min(ta, tb), thi = max(ta, tb);
    const t0 = max(max(tlo.x, max(tlo.y, tlo.z)), 0.0).toVar();
    const t1 = min(thi.x, min(thi.y, thi.z)).toVar();
    const dt = t1.sub(t0).div(MARCH).toVar();
    const jitter = fract(interleavedGradientNoise(screenCoordinate).add(float(frameId).mul(0.618034)));
    const T = float(1).toVar();
    const C = vec3(0).toVar();
    const cosV = rd.dot(S);
    // Henyey-Greenstein phase, times 4 pi as smoke.js does.
    const phase = float(1).sub(g.mul(g)).div(pow(float(1).add(g.mul(g)).sub(g.mul(2).mul(cosV)), 1.5));
    Loop({ start: 0, end: MARCH, type: 'int' }, ({ i }: Any) => {
      const p = ro.add(rd.mul(t0.add(float(i).add(jitter).mul(dt)))).toVar();
      const d0 = density(p).toVar();
      If(d0.greaterThan(0.004), () => {
        // Fine billows the grid is too coarse to carry.
        const n1 = mx_noise_float(p.div(38).add(vec3(0, uTime.mul(-0.05), uTime.mul(0.02))));
        const n2 = mx_noise_float(p.div(13).add(vec3(5.1, uTime.mul(-0.09), 1.7)));
        const fine = clamp(float(0.75).add(n1.mul(0.45)).add(n2.mul(0.2)), 0.15, 1.6);
        const sigma = d0.mul(fine).mul(0.06);
        // Steam toward the sun shades this point.
        const tauS = float(0).toVar();
        for (const [k, len] of [[12, 12], [30, 18], [60, 30], [105, 45], [170, 65], [260, 90]]) {
          tauS.addAssign(density(p.add(S.mul(k))).mul(len));
        }
        const tau = tauS.mul(0.06 * LOOK.absorb);
        const beer = exp(tau.negate());
        const multi = beer.add(exp(tau.mul(-0.25)).mul(0.5));
        const powder = float(1).sub(exp(tau.mul(-2)));
        const L = clamp(mix(multi, multi.mul(powder), LOOK.powder).add(LOOK.ambient), 0, 1);
        // Steam above shades the sky light, so the bellies go dark.
        const over = density(p.add(vec3(0, 35, 0))).add(density(p.add(vec3(0, 90, 0))));
        const col = sunC.mul(L).mul(phase).add(skyC.mul(1.8).mul(exp(over.mul(-0.35))));
        const a = float(1).sub(exp(sigma.mul(dt).negate()));
        C.addAssign(col.mul(a).mul(T));
        T.mulAssign(float(1).sub(a));
        If(T.lessThan(0.01), () => { Break(); });
      });
    });
    const A = float(1).sub(T);
    // The env's film curve: ACES, then sRGB, on the unpremultiplied colour.
    const c = C.div(max(A, 1e-4));
    const x = c.mul(1.0);
    const aces = clamp(x.mul(x.mul(2.51).add(0.03)).div(x.mul(x.mul(2.43).add(0.59)).add(0.14)), 0, 1);
    const srgb = mix(aces.mul(12.92), pow(aces, vec3(1 / 2.4)).mul(1.055).sub(0.055), step(vec3(0.0031308), aces));
    return vec4(srgb.mul(A), A);
  })();
  return mat;
}

const method: SteamMethod = {
  glsl: 'vec4 steam(vec2 P, vec3 S, vec3 ro, vec3 rd) { return vec4(0.0); }',
  async boot() {
    const fail = stage.querySelector('.fail') as HTMLElement;
    fail.textContent = 'This spike needs WebGPU.';
    if (!('gpu' in navigator)) throw new Error('no WebGPU');
    // The curl addon has no type stub here; the importmap resolves it.
    const CURL = 'three/addons/tsl/math/curlNoise.js';
    const [T3, TSL, curl] = await Promise.all([
      import('three/webgpu') as Promise<Any>,
      import('three/tsl') as Promise<Any>,
      import(/* @vite-ignore */ CURL) as Promise<Any>,
    ]);
    THREE = T3;
    renderer = new THREE.WebGPURenderer({ alpha: true, antialias: false });
    await renderer.init();
    if (!renderer.backend.isWebGPUBackend) throw new Error('no WebGPU backend');
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    const canvas = renderer.domElement as HTMLCanvasElement;
    canvas.className = 'steam on';
    canvas.style.pointerEvents = 'none';
    const sceneCanvas = stage.querySelector('canvas.scene');
    if (sceneCanvas) sceneCanvas.after(canvas); else stage.prepend(canvas);

    camera = new THREE.PerspectiveCamera();
    camera.position.set(0, CAM.h, 0);
    camera.updateProjectionMatrix = () => {};
    camera.coordinateSystem = renderer.coordinateSystem;
    frameCamera();
    new ResizeObserver(frameCamera).observe(stage);

    fire = createFire({ THREE, TSL, curl, renderer, grid: GRID, size: BOX.size, center: BOX.center, pressure: 24, emitMax: 16 });
    const u = fire.u;
    // Steam, not flame: weak lift, slow loss, no glow.
    u.buoyancy.value = 0.0011;
    u.weight.value = 0.00004;
    u.turbulence.value = 0.0009;
    u.turbulenceDecay.value = 0.02;
    u.turbFrequency.value = 6;
    u.velDamping.value = 0.22;
    u.vorticity.value = 1.4;
    u.cooling.value = 0.035;
    u.dissipation.value = 0.014;
    u.intensity.value = 0;
    // The source pass feeds the mouths; Fire's own emitters stay silent.
    u.emitTemperature.value = 0;
    fire.setEmitters([]);
    uWindMs = TSL.uniform(0);
    uTime = TSL.uniform(0);

    scene = new THREE.Scene();
    const box = new THREE.Mesh(new THREE.BoxGeometry(...BOX.size), steamMaterial(TSL));
    box.position.set(...BOX.center);
    box.frustumCulled = false;
    scene.add(box);
    sourcePass = makeSourcePass(TSL);
    await fire.compile([sourcePass]);
    await renderer.compileAsync(scene, camera);
  },
  step(dt, windMs) {
    if (!fire) return;
    const t0 = performance.now();
    // A warm-up runs coarse steps over a few frames.
    if (warmLeft > 0) {
      for (let n = 0; n < 30 && warmLeft > 0; n++, warmLeft -= 0.1) simulate(0.1, windMs);
    } else {
      acc = Math.min(acc + dt, STEP * 4);
      while (acc >= STEP) { simulate(STEP, windMs); acc -= STEP; }
    }
    renderer.render(scene, camera);
    frames.push(performance.now() - t0);
    if (frames.length > 120) frames.shift();
    (window as Any).__fire3d = { cpuMs: frames.reduce((a, b) => a + b, 0) / frames.length, warmLeft, simT };
  },
  warm() {
    if (!fire) return;
    fire.clear();
    warmLeft = 70;
  },
};

void bootCooling('cooling', method);
