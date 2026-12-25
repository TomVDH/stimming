// The Shader bench's Surge card on WebGPU: shared/surge-tsl.js on a mountain and a plain of its own, three 0.186.1.
// The land is a mesh; the cloud is marched at a smaller size, up to the land's distance.
import { atmosphereFor } from '../shared/atmosphere.js';
import { detail } from '../shared/detail.js';
import { SURGE, SURGE_RUN } from '../shared/surge-fx.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/', STEP = 1 / 30;
/** The land: a square of 12 km with the summit near its back. The camera stands on the plain in front. */
const SIDE = 12000, X0 = -SIDE / 2, Z0 = -3800, GRID = 360, PEAK = 1900, AIM = [0, 620, 300], FAR = 7600;
/** Where the cloud starts, under the summit, and the time after which it starts again. */
const START = [40, 420], AGAIN = 230;
/** The cloud's share of the picture's size, from sharp to fast. */
const SHARP = [0.72, 0.6, 0.48, 0.38];
const SUNS = [34, 9], NIGHT = { sky: [0.03, 0.04, 0.07], top: [0.004, 0.007, 0.02], foot: [0.016, 0.022, 0.045] };
const CLEAR = [110000, 80000, 50000];

const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const soft = t => t * t * (3 - 2 * t);
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = soft(x - i), b = soft(y - j); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
const fbm = (x, y, n) => { let s = 0, k = 0.5; for (let i = 0; i < n; i++) { s += k * vn(x, y); x = x * 2.03 + 17; y = y * 2.03 + 5; k *= 0.5; } return s; };
const ease = (a, b, x) => soft(Math.min(1, Math.max(0, (x - a) / (b - a))));
/** The land's height in metres: a gullied mountain, two shoulders and a rolling plain. */
export function landAt(x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x), wob = 900 * (fbm(x / 2600 + 3, z / 2600, 3) - 0.45), far = Math.max(0, r + wob * ease(200, 2500, r));
  const flank = PEAK * Math.exp(-far / 1750);
  // Gullies run down from the summit and join on their way.
  const lane = a * 7 + 3.2 * fbm(Math.cos(a) * 2 + 9, Math.sin(a) * 2 + r / 2600, 3), cut = 1 - Math.abs(Math.sin(lane)), band = ease(250, 900, r) * (1 - ease(2600, 5200, r));
  const hill = (cx, cz, h, w) => h * Math.exp(-(((x - cx) ** 2 + (z - cz) ** 2) / (w * w)));
  return 60 + flank - 150 * cut ** 2 * band + hill(-2300, 2500, 420, 900) + hill(2500, 1900, 360, 800) + hill(1500, 4300, 150, 700)
    + 90 * (fbm(x / 700, z / 700, 4) - 0.45) * (0.35 + ease(0, 900, flank)) + 26 * fbm(x / 1500 + 40, z / 1500, 3);
}

/** Builds the card on the frame's canvas, or gives null when the browser has no WebGPU. @param {HTMLCanvasElement} canvas @param {{ view(v: Record<string, number>): void, read?(r: object): void }} ctx */
export async function make(canvas, ctx) {
  if (!('gpu' in navigator)) return null;
  const [THREE, TSL, { createSurge }, { gasNoise }, { hazeSun, makeSkyBake, smokeSun }] = await Promise.all([
    import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'), import('../shared/surge-tsl.js'), import('../shared/fluid3d-tsl.js'), import('../shared/atmosphere-tsl.js'),
  ]);
  const renderer = new THREE.WebGPURenderer({ canvas });
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const { Fn, If, attribute, clamp, dot, exp, float, floor, fract, length, mat3, max, min, mix, normalize, positionWorld, normalWorld, pow, screenCoordinate, screenUV, sin, smoothstep, step: edge, texture, uniform, vec2, vec3, vec4 } = TSL;
  const sg = createSurge({ THREE, TSL, renderer }), noise = gasNoise(TSL), bake = makeSkyBake(THREE, TSL, renderer);
  sg.bake();

  const V3 = () => uniform(new THREE.Vector3());
  const U = { cam: V3(), right: V3(), up: V3(), back: V3(), aspect: uniform(1), tan: uniform(Math.tan(0.36)), sunDir: V3(), sun: V3(), sky: V3(), top: V3(), foot: V3(), phys: uniform(0), kind: uniform(0), fire: V3() };
  const rayAt = uv => normalize(U.right.mul(uv.x.mul(2).sub(1).mul(U.aspect).mul(U.tan)).add(U.up.mul(uv.y.mul(-2).add(1).mul(U.tan))).sub(U.back));
  const airAt = Fn(([d]) => {
    const c = vec3(0).toVar(), dir = normalize(vec3(d.x, max(d.y, 0.002), d.z)).toVar();
    If(U.phys.greaterThan(0), () => { c.assign(bake.at(dir).mul(U.phys)); }).Else(() => {
      const q = dir.mul(420).toVar(), h = fract(sin(dot(floor(q), vec3(127.1, 311.7, 74.7))).mul(43758.5453)).toVar();
      c.assign(mix(U.foot, U.top, pow(clamp(dir.y.mul(1.9), 0, 1), 0.55)).add(vec3(0.8, 0.88, 1).mul(edge(0.9965, h)).mul(smoothstep(0.32, 0.05, length(fract(q).sub(0.5)))).mul(fract(h.mul(7919))).mul(0.35).mul(smoothstep(0.02, 0.2, dir.y))));
    });
    return c;
  });
  const hazed = (c, t, dir) => mix(airAt(vec3(dir.x, 0.004, dir.z)), c, exp(vec3(...CLEAR.map(k => -1 / k)).mul(t)));

  /* ---------- the land ---------- */
  const n = GRID + 1, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * n * 3), seen = new Float32Array(n * n).fill(1), index = new Uint32Array(GRID * GRID * 6), D0 = SIDE / GRID;
  const high = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, x = X0 + i * D0, z = Z0 + j * D0; high[k] = landAt(x, z); pos.set([x, high[k], z], k * 3); }
  for (let j = 0, o = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) { const a = j * n + i; index.set([a, a + n, a + 1, a + 1, a + n, a + n + 1], o); o += 6; }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSeen', new THREE.BufferAttribute(seen, 1)); geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.computeVertexNormals();
  /** The mountain's own shadow, for each corner of the mesh. */
  const cast = () => {
    const s = U.sunDir.value, flat = Math.hypot(s.x, s.z) || 1, a = s.x / flat, b = s.z / flat, rise = s.y / flat;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const h = high[j * n + i]; let clear = 1;
      for (let d = 60; d < 6000 && clear > 0; d *= 1.22) {
        const p = Math.round(i + a * d / D0), q = Math.round(j + b * d / D0);
        if (p < 0 || q < 0 || p > GRID || q > GRID) break;
        clear = Math.min(clear, 0.5 + (h + d * rise - high[q * n + p]) / (d * 0.05 + 8));
      }
      seen[j * n + i] = Math.max(0, Math.min(1, clear));
    }
    geo.getAttribute('aSeen').needsUpdate = true;
  };
  const land = new THREE.NodeMaterial();
  land.fog = false; land.blending = THREE.NoBlending;
  land.fragmentNode = Fn(() => {
    const p = positionWorld.toVar(), N = normalize(normalWorld).toVar(), t = length(p.sub(U.cam)).toVar(), n2 = (s, z) => noise(vec3(p.x.div(s), z, p.z.div(s)));
    const wide = n2(900, 3).toVar(), mid = n2(170, 7).toVar(), fine = n2(38, 1).toVar(), close = exp(t.div(-2600)).toVar(), steep = smoothstep(0.9, 0.72, N.y).toVar();
    // Trees stand on the lower slopes and in the hollows.
    const crowns = n2(17, 5).toVar(), trees = smoothstep(0.5, 0.6, mid.mul(0.35).add(wide.mul(0.35)).add(fine.mul(0.3)).add(crowns.sub(0.5).mul(0.3).mul(close.add(0.3)))).mul(smoothstep(950, 500, p.y)).mul(steep.oneMinus());
    const field = mix(vec3(0.12, 0.125, 0.06), vec3(0.2, 0.17, 0.095), n2(420, 11)).mul(fine.mul(0.35).add(0.7)).mul(mix(float(1), n2(4.5, 2).mul(0.7).add(0.65), close));
    const rock = mix(vec3(0.2, 0.175, 0.155), vec3(0.115, 0.1, 0.092), mid);
    const green = mix(mix(field, rock, max(steep, smoothstep(700, 1250, p.y.add(mid.sub(0.5).mul(400))))), vec3(0.05, 0.066, 0.034).mul(crowns.mul(1.3).add(0.3)), trees);
    const white = mix(vec3(0.82, 0.86, 0.92).mul(wide.mul(0.1).add(0.92)), mix(rock, vec3(0.05, 0.07, 0.05), trees), max(steep.mul(smoothstep(0.35, 0.6, mid)), trees.mul(0.85)));
    const sand = mix(vec3(0.5, 0.36, 0.22), vec3(0.36, 0.25, 0.16), mid).mul(fine.mul(0.3).add(0.85));
    const own = mix(mix(green, white, smoothstep(0.5, 1, U.kind)), sand, smoothstep(1.5, 2, U.kind)).toVar();
    const lit = U.sun.mul(max(dot(N, U.sunDir), 0)).mul(attribute('aSeen')).mul(sg.shade(p.add(vec3(0, 4, 0)))).toVar();
    const L = sg.u.fireAt.sub(p).toVar(), r2 = sg.u.reach.mul(sg.u.reach);
    lit.addAssign(U.fire.mul(max(dot(N, normalize(L)), 0).mul(0.8).add(0.2)).mul(r2).div(dot(L, L).add(r2)));
    const c = own.mul(lit.add(U.sky.mul(N.y.mul(0.5).add(0.5)))).toVar();
    return vec4(hazed(c, t, normalize(p.sub(U.cam))), t.div(1000));
  })();
  const scene = new THREE.Scene(), mesh = new THREE.Mesh(geo, land), cam = new THREE.PerspectiveCamera(2 * 0.36 * 180 / Math.PI, 1, 20, 40000);
  mesh.frustumCulled = false; scene.add(mesh);

  /* ---------- the passes ---------- */
  const rt = o => new THREE.RenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false, ...o }), ground = rt({ depthBuffer: true, samples: 0 }), cloud = rt();
  ground.texture.minFilter = ground.texture.magFilter = THREE.NearestFilter;
  const tGround = texture(ground.texture), tCloud = texture(cloud.texture);
  const quad = node => { const m = new THREE.NodeMaterial(); m.depthTest = m.depthWrite = false; m.fog = false; m.fragmentNode = Fn(node)(); return new THREE.QuadMesh(m); };
  const qCloud = quad(() => { const d = tGround.sample(screenUV).level(0).a.toVar(); return sg.march(U.cam, rayAt(screenUV), mix(float(3e4), d.mul(1000), edge(1e-4, d))); });
  const acesIn = mat3(0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777), acesOut = mat3(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602);
  const qShow = quad(() => {
    const dir = rayAt(screenUV).toVar(), g = tGround.sample(screenUV).level(0).toVar(), c = mix(airAt(dir), g.rgb, edge(1e-4, g.a)).toVar();
    const e = vec2(1).div(vec2(tCloud.size(0))).toVar(), at = (x, y) => tCloud.sample(screenUV.add(vec2(e.x.mul(x), e.y.mul(y)))).level(0);
    const s = at(0, 0).mul(0.4).add(at(1, 0).add(at(-1, 0)).add(at(0, 1)).add(at(0, -1)).mul(0.15)).toVar();
    // The cloud stands in the same air as the land behind it.
    const t = min(g.a.add(edge(1e-4, g.a).oneMinus().mul(6)), 6).mul(1000);
    c.assign(hazed(s.rgb.div(max(s.a, 1e-3)), t, dir).mul(s.a).add(c.mul(s.a.oneMinus())));
    const x = acesIn.mul(c.mul(0.72 / 0.6)).toVar();
    const y = clamp(acesOut.mul(x.mul(x.add(0.0245786)).sub(0.000090537).div(x.mul(x.mul(0.983729).add(0.432951)).add(0.238081))), 0, 1).toVar();
    const grain = fract(sin(dot(screenCoordinate, vec2(12.9898, 78.233))).mul(43758.5453)).sub(0.5).div(255);
    return vec4(mix(y.mul(12.92), pow(y, vec3(1 / 2.4)).mul(1.055).sub(0.055), edge(0.0031308, y)).add(grain), 1);
  });

  /* ---------- the card ---------- */
  let v = { ...SURGE, yaw: 12, pitch: 3, zoom: 1, light: 0, rate: 1, go: 0, goes: 0 }, age = 0, lit = -1;
  const box = { x: X0, z: Z0, size: SIDE };
  const light = () => {
    lit = v.light;
    const el = (SUNS[Math.round(v.light)] ?? -90) * Math.PI / 180, day = el > 0, [x, z] = el < 0.2 ? [-0.85, 0.53] : [-0.86, 0.51];
    U.sunDir.value.set(Math.cos(el) * x, Math.sin(el), Math.cos(el) * z);
    U.phys.value = 0;
    if (day) {
      const dir = U.sunDir.value.toArray(), air = { haze: 1 / 90, hazeKm: 1.1, smoke: el < 0.2 ? 0.14 : 0.03 }, a = atmosphereFor(dir, [0, -1, 0], { multi: true, eyeKm: 0.3 });
      bake.render({ dir, eyeKm: 0.3, ...air });
      const dim = hazeSun(dir[1], air.haze, air.hazeKm), red = smokeSun(dir[1], air.smoke);
      U.phys.value = a.exposure;
      U.sun.value.set(...a.sunLight.map((c, i) => c * a.exposure * 0.19 * dim * red[i]));
      U.sky.value.set(...a.ambient.map(c => c * a.exposure * 1.05));
      cast();
    } else { U.sun.value.set(0, 0, 0); U.sky.value.set(...NIGHT.sky); U.top.value.set(...NIGHT.top); U.foot.value.set(...NIGHT.foot); }
    sg.take({ key: U.sunDir.value.toArray(), keyColour: U.sun.value.toArray().map(c => c * 1.1), ambient: U.sky.value.toArray() });
    // By night a glow at the summit shows the cloud.
    U.fire.value.set(1, 0.36, 0.1).multiplyScalar(day ? 0 : 2.4);
    sg.u.fire.value.copy(U.fire.value); sg.u.fireAt.value.set(START[0], landAt(...START) + 260, START[1]); sg.u.reach.value = 1100;
  };
  const look = () => {
    const y = v.yaw * Math.PI / 180, p = v.pitch * Math.PI / 180, d = FAR / v.zoom, eye = cam.position;
    eye.set(Math.sin(y) * Math.cos(p) * d, 0, Math.cos(y) * Math.cos(p) * d + 200);
    eye.y = Math.max(landAt(eye.x, eye.z) + 25, 60 + Math.sin(p) * d);
    cam.lookAt(...AIM); cam.updateMatrixWorld();
    cam.matrixWorld.extractBasis(U.right.value, U.up.value, U.back.value);
    U.cam.value.copy(eye); U.kind.value = Math.round(v.colour);
    if (v.light !== lit) light();
  };
  const pass = (q, to) => { renderer.setRenderTarget(to); q.render(renderer); };
  const draw = () => {
    sg.to(age);
    renderer.setRenderTarget(ground); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
    pass(qCloud, cloud); pass(qShow, null);
  };
  sg.set(v); sg.over(landAt, box, [START]); look();
  const full = new THREE.Vector2(1, 1), sizes = () => { const k = SHARP[D.rung]; cloud.setSize(Math.ceil(full.x * k), Math.ceil(full.y * k)); };
  const D = detail({ steps: 3, settle: 2, onChange: () => sizes() });
  let raf = 0, playing = false, shown = false, last = 0, told = 0, frames = 0;
  const tell = now => {
    frames++;
    if (now - told < 500) return;
    ctx.read?.({ age, front: sg.map.run, stops: sg.map.last, fps: Math.min(999, Math.round(frames * 1000 / (now - told))) });
    told = now; frames = 0;
  };
  const step = dt => { age += dt; if (age > AGAIN) age = 0; };
  const run = now => {
    raf = 0;
    if (!playing || !shown || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (dt > 0) step(dt * v.rate);
    D.frame(dt); draw(); tell(now);
    raf = requestAnimationFrame(run);
  };
  const kick = () => { if (!raf && playing && shown && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(run); } };
  document.addEventListener('visibilitychange', kick);
  let held = false;
  canvas.addEventListener('pointerdown', e => { held = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    const yaw = ((v.yaw - e.movementX * 0.3 + 540) % 360) - 180, pitch = Math.max(0, Math.min(60, v.pitch + e.movementY * 0.2));
    Object.assign(v, { yaw, pitch }); ctx.view({ yaw, pitch }); look();
    if (shown && !playing) draw();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { held = false; });
  if (new URLSearchParams(location.search).has('dev')) globalThis.__surge = { sg, draw, renderer, U, get age() { return age; }, set age(x) { age = x; } };
  return {
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.4e6 / (w * h))));
      renderer.setSize(w, h, false); renderer.getDrawingBufferSize(full);
      U.aspect.value = cam.aspect = full.x / full.y;
      cam.fov = 2 * Math.atan(U.tan.value) * 180 / Math.PI; cam.updateProjectionMatrix();
      ground.setSize(full.x, full.y); sizes();
      if (shown) draw();
    },
    set(next) {
      const was = v;
      v = { ...v, ...next };
      sg.set(v); look();
      if (SURGE_RUN.some(k => v[k] !== was[k])) sg.over();
      if (v.goes !== was.goes) age = v.go;
      if (shown && !playing) draw();
    },
    show(on) { const was = shown; shown = on; if (on && !was) draw(); kick(); },
    play(on) { playing = on; kick(); },
    /** A still for reduced motion: the cloud halfway down. */
    warm() { age = 45; draw(); },
    step() { step(STEP); draw(); told = 0; tell(performance.now()); },
    again() { age = 0; draw(); },
    clear() { this.again(); },
    dispose() {
      document.removeEventListener('visibilitychange', kick);
      sg.dispose(); geo.dispose(); land.dispose(); ground.dispose(); cloud.dispose(); for (const q of [qCloud, qShow]) q.material.dispose(); renderer.dispose();
    },
  };
}
