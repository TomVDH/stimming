// Ripples, wakes and impact VFX on WebGPU, with the same interface as lab/ocean/impact.js.
// The ripple texture holds R = height, G = previous height, B = foam, A = calm, over a fixed window.
// Spray, steam, fire and smoke run on the toy's GPU particle pools.
// Options: fx is the host's particle view; without it the impacts build and sync their own.
// window: { size, centre } is the ripple field in metres; default 1200 m at the origin.
// onClick(x, z) acts on a picked sea point; default drops a rock there.
// The host owns input: it calls pick(event) from its own double-click listener.
// soft: true stamps a smooth bowl that rings outward.
// onImpact(x, z, R) hears each rock landing, inside the window or not.
// onDrop(x, z, R) hears each rock set falling; it lands 4 s later.
import * as THREE from 'three/webgpu';
import { Fn, If, Discard, vec2, vec4, float, uniform, uv, texture, smoothstep, length, exp, max, min, clamp, distance, select, attribute, instancedBufferAttribute } from 'three/tsl';
import { createParticleView } from '../particles.ts';
import { FINE } from '../../sim/grid.ts';
import type { SeaUniforms } from './sea.ts';
import type { ParticleView } from '../particles.ts';
import type { F } from '../tsl.ts';
import type { World } from '../../sim/world.ts';
import type { TerrainView } from '../terrain.ts';
import type { WaterView } from '../water.ts';

const SIZE = 512, STEP = 1 / 60;

// The ripple field's window, in metres.
export interface RippleWindow { size?: number; centre?: { x: number; z: number } }
export interface ImpactOpts {
  renderer: THREE.WebGPURenderer;
  scene: THREE.Object3D;
  camera: THREE.PerspectiveCamera;
  uniforms: SeaUniforms;
  sizeOf: () => number;
  sprayOf?: () => number;
  timeOf?: () => number;
  windOf?: () => { x: number; z: number };
  fx?: ParticleView | null;
  window?: RippleWindow;
  onClick?: ((x: number, z: number) => void) | null;
  soft?: boolean;
  onImpact?: ((x: number, z: number, R: number) => void) | null;
  onDrop?: ((x: number, z: number, R: number) => void) | null;
}
// A rock in flight; T is its fall in seconds.
interface Drop { from: THREE.Vector3; to: THREE.Vector3; t: number; T: number; R: number; last: THREE.Vector3 | null; done?: boolean }

// World x, z to the field's 0 to 1 uv; outside the window is outside 0 to 1.
export function fieldUV(x: number, z: number, { size = 1200, centre = { x: 0, z: 0 } }: RippleWindow = {}): [number, number] {
  return [(x - centre.x) / size + 0.5, (z - centre.z) / size + 0.5];
}
// Ring speed in metres per second; the wave equation needs (c dt / dx)^2 under 0.5.
const SPEED = 18;
// Core settling rate per second inside a soft bowl.
const SETTLE = 4;
// Seconds the field steps after a ring or a wake mark.
// After 90 s a wake is under 0.1 % high, so the sleep clear never shows.
export const HOLD = { ring: 120, wake: 90 };

// The field's sleep clock; it decides each frame what the field does.
// tick(dt, busy) returns 'step', 'clear' (falls asleep now) or 'rest'.
export function createSleep() {
  let awake = 0, idle = false;
  return {
    get awake() { return awake; },
    get idle() { return idle; },
    wake(s: number) { awake = Math.max(awake, s); idle = false; },
    tick(dt: number, busy: boolean): 'step' | 'clear' | 'rest' {
      awake -= dt;
      if (awake > 0 || busy) { idle = false; return 'step'; }
      if (idle) return 'rest';
      idle = true;
      return 'clear';
    },
    reset() { awake = 0; idle = true; },
  };
}

// Soft rim crest width as a share of the radius.
// It never drops under 1.5 texels, so a small ring stays round.
export function rimWidth(R: number, dx: number) {
  return Math.max(0.18, (1.5 * dx) / R);
}

export function createImpacts({ renderer, scene, camera, uniforms: U, sizeOf, sprayOf = () => 1, timeOf = () => performance.now() / 1000, windOf = () => ({ x: 0, z: 0 }),
  fx: hostFx = null, window: win = {}, onClick = null, soft = false, onImpact = null, onDrop = null }: ImpactOpts) {
  const WINDOW = win.size ?? 1200, CX = win.centre?.x ?? 0, CZ = win.centre?.z ?? 0;
  const DX = WINDOW / SIZE;
  const W = { size: WINDOW, centre: { x: CX, z: CZ } };
  // fieldUV per axis, without an array per call.
  const toU = (x: number) => (x - CX) / WINDOW + 0.5, toV = (z: number) => (z - CZ) / WINDOW + 0.5;
  const rt = () => new THREE.RenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  let read = rt(), write = rt();
  const wakeRT = rt();
  const prev = texture(read.texture);
  const wakeTex = texture(wakeRT.texture);
  const tx = 1 / SIZE;
  // Live physics: ring speed term, ring keep per step, hull push and wake foam.
  const uC2 = uniform((SPEED * STEP / DX) ** 2), uRipKeep = uniform(0.9985 - 0.9), uPush = uniform(1), uWakeFoam = uniform(1);

  // One wave-equation step; edges damp, so rings leave instead of bouncing.
  const stepMat = new THREE.MeshBasicNodeMaterial();
  stepMat.fragmentNode = Fn(() => {
    const q = uv();
    const s = prev.sample(q);
    const hl = prev.sample(q.sub(vec2(tx, 0))).r, hr = prev.sample(q.add(vec2(tx, 0))).r;
    const hd = prev.sample(q.sub(vec2(0, tx))).r, hu = prev.sample(q.add(vec2(0, tx))).r;
    const lap = hl.add(hr).add(hd).add(hu).sub(s.r.mul(4));
    const edge = smoothstep(0, 0.08, min(min(q.x, q.y), min(float(1).sub(q.x), float(1).sub(q.y))));
    const h = s.r.mul(2).sub(s.g).add(lap.mul(uC2)).mul(edge.mul(uRipKeep).add(0.9)).toVar();
    // Foam is born only on the raised, steep front of a ring, never in the crater.
    const slope = length(vec2(hr.sub(hl), hu.sub(hd))).div(2 * DX);
    const born = clamp(slope.sub(0.18).mul(2), 0, 1).mul(smoothstep(0.1, 0.6, h));
    // A hull pushes the water up at the bow and down along the hull.
    const w = wakeTex.sample(q);
    h.addAssign(w.g.mul(uPush).mul(STEP));
    // Calm above 1 marks a soft bowl's core.
    // The core settles, so no spike forms.
    if (soft) h.mulAssign(float(1).sub(clamp(s.a.sub(1), 0, 1).mul(SETTLE * STEP)));
    const foam = max(max(s.b.mul(Math.exp(-STEP / 2.2)), born), clamp(w.r.mul(uWakeFoam), 0, 1));
    return vec4(h, s.r, foam, s.a.mul(Math.exp(-STEP / 8)));
  })();
  // Punches a bowl at rest; it collapses into rings. Lays a foam ring and a calm zone.
  const uAt = uniform(new THREE.Vector2()), uR = uniform(0.02), uDepth = uniform(5);
  // One step of ring travel, as a share of the bowl radius.
  const uOut = uniform(0);
  // Soft rim crest width as a share of the radius.
  const uRim = uniform(0.18);
  const stampMat = new THREE.MeshBasicNodeMaterial();
  // The soft bowl: a smooth dip and a narrow crest ring at the rim.
  // The last step holds the same shape one step further in, so the water runs out.
  const softBowl = (d: F) => {
    const rim = d.sub(1).div(uRim);
    return uDepth.mul(0.6).mul(exp(rim.mul(rim).negate())).sub(uDepth.mul(0.5).mul(exp(d.mul(d).mul(-2))));
  };
  stampMat.fragmentNode = soft ? Fn(() => {
    const s = prev.sample(uv());
    const d = distance(uv(), uAt).div(uR);
    const ring = smoothstep(0.85, 1.05, d).mul(smoothstep(1.5, 1.2, d)).mul(0.85);
    // Calm above 1 marks the core.
    // The sea clamps calm at 1, so the core looks the same.
    const core = smoothstep(0.8, 0.4, d).mul(2);
    return vec4(s.r.add(softBowl(d)), s.g.add(softBowl(d.add(uOut))), max(s.b, ring), max(s.a, smoothstep(4, 1, d).add(core)));
  })() : Fn(() => {
    const s = prev.sample(uv());
    const d = distance(uv(), uAt).div(uR);
    const bowl = select(d.lessThan(1), uDepth.negate().mul(float(1).sub(d.mul(d))), float(0));
    // A lip around the bowl keeps the water volume level.
    const lip = select(d.greaterThan(1).and(d.lessThan(1.6)), uDepth.mul(0.55).mul(float(1).sub(d.sub(1.3).abs().div(0.3))), float(0));
    const ring = smoothstep(0.85, 1.05, d).mul(smoothstep(1.5, 1.2, d)).mul(0.85);
    return vec4(s.r.add(bowl).add(lip), s.g.add(bowl).add(lip), max(s.b, ring), max(s.a, smoothstep(4, 1, d)));
  })();
  // Each pass sets its own material before it draws.
  const quad = new THREE.QuadMesh(new THREE.NodeMaterial());
  function pass(mat: THREE.Material) {
    prev.value = read.texture;
    quad.material = mat;
    renderer.setRenderTarget(write);
    quad.render(renderer);
    renderer.setRenderTarget(null);
    [read, write] = [write, read];
  }
  const clearRT = (t: THREE.RenderTarget) => { renderer.setRenderTarget(t); renderer.clear(); };
  const prevC = new THREE.Color();
  const withClear = (fn: () => void) => {
    const a = renderer.getClearAlpha();
    renderer.getClearColor(prevC);
    renderer.setClearColor(0x000000, 0);
    fn();
    renderer.setRenderTarget(null);
    renderer.setClearColor(prevC, a);
  };
  // Starts flat and calm.
  withClear(() => { clearRT(read); clearRT(write); clearRT(wakeRT); });
  U.uRipple.value = read.texture;
  U.uRipWin.value.set(CX, CZ, WINDOW, 1);

  // ---- wake marks: soft discs stamped into the wake target every frame
  const WMAX = 6000;
  const wp = new Float32Array(WMAX * 2), wv = new Float32Array(WMAX * 2), wd = new Float32Array(WMAX * 4), wl = new Float32Array(WMAX), wl0 = new Float32Array(WMAX), wg = new Float32Array(WMAX);
  const wGeo = new THREE.InstancedBufferGeometry();
  wGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  wGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const iP = new THREE.InstancedBufferAttribute(new Float32Array(WMAX * 2), 2), iD = new THREE.InstancedBufferAttribute(new Float32Array(WMAX * 4), 4);
  wGeo.setAttribute('iP', iP);
  wGeo.setAttribute('iD', iD);
  wGeo.instanceCount = WMAX;
  // Double-sided: WebGPU targets flip y, which would turn the quads away and cull them.
  const wakeMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const nP = instancedBufferAttribute<'vec2'>(iP), nD = instancedBufferAttribute<'vec4'>(iD);
  const corner = attribute('position', 'vec3').xy;
  // Clip space directly: the window maps to the whole target; z is the diameter in texels.
  // WebGPU targets run y down; flip, so a mark lands where uv sampling reads it.
  const ySign = renderer.coordinateSystem === THREE.WebGPUCoordinateSystem ? -1 : 1;
  const clip = nP.mul(2).sub(1).add(corner.mul(nD.z.div(SIZE)));
  wakeMat.vertexNode = vec4(clip.x, clip.y.mul(ySign), 0, 1);
  wakeMat.fragmentNode = Fn(() => {
    const r = corner.dot(corner);
    If(r.greaterThan(1), () => { Discard(); });
    // The stamp stays smooth; the water shader breaks foam into lace.
    const soft = float(1).sub(r);
    return vec4(nD.x.mul(soft), nD.y.mul(soft), 0, 1);
  })();
  const wMesh = new THREE.Mesh(wGeo, wakeMat);
  wMesh.frustumCulled = false;
  const wScene = new THREE.Scene();
  wScene.add(wMesh);
  const wCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  let wn = 0, marks = false;
  const sleep = createSleep();
  function wakeMark(x: number, z: number, vx: number, vz: number, sizeM: number, foam: number, push: number, lifeS: number, growM = 0) {
    const i = wn++ % WMAX;
    wp[i * 2] = x; wp[i * 2 + 1] = z; wv[i * 2] = vx; wv[i * 2 + 1] = vz;
    wd[i * 4] = foam; wd[i * 4 + 1] = push; wd[i * 4 + 2] = sizeM; wd[i * 4 + 3] = Math.random() * 97;
    wl[i] = 1; wl0[i] = lifeS; wg[i] = growM;
    sleep.wake(HOLD.wake);
    marks = true;
  }
  // With no live marks the pass skips; the last pass cleared the target.
  function drawWake(dt: number) {
    if (!marks) return;
    const P = iP.array, A = iD.array;
    let live = 0;
    for (let i = 0; i < WMAX; i++) {
      if (wl[i] <= 0) { A[i * 4 + 2] = 0; continue; }
      live++;
      wp[i * 2] += wv[i * 2] * dt; wp[i * 2 + 1] += wv[i * 2 + 1] * dt;
      wd[i * 4 + 2] += wg[i] * dt;
      wl[i] -= dt / wl0[i];
      const k = Math.max(0, wl[i]);
      P[i * 2] = toU(wp[i * 2]); P[i * 2 + 1] = toV(wp[i * 2 + 1]);
      // Foam fades with age; the height push only acts while the mark is young.
      // The height push acts for the first 0.12 s of a mark, however short its life.
      A[i * 4] = wd[i * 4] * k ** 1.4; A[i * 4 + 1] = wd[i * 4 + 1] * ((1 - k) * wl0[i] < 0.12 ? 1 : 0);
      A[i * 4 + 2] = Math.max(1, wd[i * 4 + 2] / DX); A[i * 4 + 3] = wd[i * 4 + 3];
    }
    iP.needsUpdate = iD.needsUpdate = true;
    withClear(() => { clearRT(wakeRT); renderer.render(wScene, wCam); });
    marks = live > 0;
  }

  // ---- VFX: the host's particle view, or the toy's pools on flat ground below the sea
  let simT = 0;
  const fx = hostFx ?? (() => {
    const flat = (n: number, h: number) => { const t = new THREE.DataTexture(new Float32Array(n * n * 4).fill(h), n, n, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
    const ground = flat(FINE.n, -200);
    const water = { n: 4, texNode: { value: flat(4, 0) } };
    // The pools read only the clock, a height texture and a water texture.
    const world = { time: 0 } as World, terrainView = { heightTexture: () => ground } as TerrainView;
    const own = createParticleView(scene, world, { renderer, terrainView, water: water as unknown as WaterView, camera, now: () => simT });
    // Resolves once the pool kernels compile; no burst may dispatch before it.
    return Object.assign(own, { ready: own.warm() });
  })();
  const rnd = (a: number) => (Math.random() - 0.5) * 2 * a;
  // A burst of white water: a crown of drops and a soft plume.
  function burst(x: number, z: number, R: number) {
    const k = sprayOf(), power = Math.sqrt(Math.max(R, 4) / 20);
    fx.burst('spray', { x, y: 0.5, z, n: Math.round((300 + R * 30) * k), radius: R * 0.6, power, scale: Math.max(1, R / 12) });
    // A white column of water, not a smoke plume: a tight, tall jet of spray.
    fx.burst('spray', { x, y: 0.5, z, n: Math.round((160 + R * 12) * k), radius: R * 0.15, power: power * 1.9, scale: Math.max(1, R / 10) });
  }

  // ---- the projectile: a dark rock wrapped in a hot glow, falling on a slant
  const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicNodeMaterial({ color: '#2a1d16' }));
  rock.visible = false;
  scene.add(rock);
  const drops: Drop[] = [];
  // Rocks come in on one bearing, each a few degrees off it and steeper or shallower.
  function drop(x: number, z: number, R: number) {
    onDrop?.(x, z, R);
    const b = Math.atan2(800, -1300) + (Math.random() - 0.5) * 0.28, run = 1530 * (0.85 + Math.random() * 0.3), up = 1700 * (0.85 + Math.random() * 0.3);
    drops.push({ from: new THREE.Vector3(x + Math.cos(b) * run, up, z + Math.sin(b) * run), to: new THREE.Vector3(x, 0, z), t: 0, T: 4, R, last: null });
  }
  // A bowl of radius R and the given depth; it collapses into rings with foam.
  // The default depth is a third of the radius, capped for big impacts.
  // Returns false for a point outside the window.
  function ring(x: number, z: number, R: number, depth = Math.min(12, R / 3)) {
    const [u, v] = fieldUV(x, z, W);
    if (u < 0 || u > 1 || v < 0 || v > 1) return false;
    sleep.wake(HOLD.ring);
    uAt.value.set(u, v); uR.value = R / WINDOW; uDepth.value = depth;
    uRim.value = rimWidth(R, DX);
    uOut.value = (SPEED * STEP) / R;
    pass(stampMat);
    return true;
  }
  function impact(x: number, z: number, R: number) {
    onImpact?.(x, z, R);
    if (!ring(x, z, R)) return;
    burst(x, z, R);
    // A second, wider crown falls back round the column.
    fx.burst('spray', { x, y: 0.5, z, n: Math.round(120 * sprayOf()), radius: R * 1.1, power: 0.6, scale: Math.max(1, R / 12) });
  }

  // A pick finds the sea plane under a pointer event and hands the point to onClick.
  // el is the element the event coordinates map onto.
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  const act = onClick ?? ((x: number, z: number) => drop(x, z, sizeOf()));
  function pick(e: MouseEvent, el: EventTarget | null = e.currentTarget ?? e.target) {
    // Pointer events reach this from elements only.
    const r = (el as Element).getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    if (ray.ray.intersectPlane(plane, hit)) act(hit.x, hit.z);
  }

  // The boat reads one block of the ripple field around itself, at 10 Hz, without a stall.
  const B = 48, half2float = (h: number) => { const e = (h >> 10) & 31, m = h & 1023, sg = h >> 15 ? -1 : 1; return e === 0 ? sg * m * 2 ** -24 : e === 31 ? 0 : sg * (1 + m / 1024) * 2 ** (e - 15); };
  let blk: ArrayLike<number> | null = null, bi = -1, bj = -1, readTick = 0, reading = false;
  function readAround(x: number, z: number) {
    if (sleep.awake <= 0) { bi = -1; return; }
    if (reading || readTick++ % 6 !== 0) return;
    const i = Math.floor(toU(x) * SIZE) - B / 2, j = Math.floor(toV(z) * SIZE) - B / 2;
    if (i < 0 || j < 0 || i + B > SIZE || j + B > SIZE) { bi = -1; return; }
    reading = true;
    renderer.readRenderTargetPixelsAsync(read, i, j, B, B).then((px) => { blk = px; bi = i; bj = j; }).catch(() => { bi = -1; }).finally(() => { reading = false; });
  }
  function rippleAt(x: number, z: number): [number, number] {
    const px = blk;
    if (bi < 0 || !px) return [0, 0];
    const i = Math.floor(toU(x) * SIZE) - bi, j = Math.floor(toV(z) * SIZE) - bj;
    if (i < 0 || j < 0 || i >= B || j >= B) return [0, 0];
    const k = (j * B + i) * 4;
    const f = px instanceof Float32Array ? (q: number) => px[q] : (q: number) => half2float(px[q]);
    return [f(k), f(k + 3)];
  }

  // The field sleeps once every ring has died out; asleep, no pass runs.
  let acc = 0;
  const calm = () => { withClear(() => { clearRT(read); clearRT(write); }); acc = 0; };
  // Bench physics: ring speed in m/s, ring life (1 is the default), hull push and wake foam.
  // The speed stays under the wave equation's stable limit.
  function setPhysics({ speed = SPEED, life = 1, push = 1, foam = 1 } = {}) {
    uC2.value = Math.min(0.45, (speed * STEP / DX) ** 2);
    uRipKeep.value = 1 - (1 - 0.9985) / Math.max(0.05, life) - 0.9;
    uPush.value = push;
    uWakeFoam.value = foam;
  }
  return {
    setPhysics,
    drop,
    ring,
    pick,
    rippleAt,
    readAround,
    wakeMark,
    fx,
    // Debug handles: the ripple field and the wake target.
    targets: { get read() { return read; }, wakeRT, WINDOW, SIZE },
    // The impact's spray, crown and column, with no crater: wakes the particles so they draw.
    spout: (x: number, z: number, R: number) => { sleep.wake(HOLD.ring); burst(x, z, R); },
    // A few drops of spray, for bow splashes.
    splash: (x: number, y: number, z: number, vx: number, vy: number, vz: number, sz: number) => fx.burst('spray', { x, y, z, n: 3, radius: sz * 2, power: Math.max(0.15, Math.hypot(vx, vy, vz) / 30), scale: Math.max(0.4, sz * 2) }),
    // Small smoke, as from an exhaust.
    puff: (x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number) => fx.burst('smoke', { x, y, z, n: 1, radius: size * 0.3, power: 0.2, scale: Math.max(0.2, size / 8) }),
    // A lick of flame at a point, now and then an ember.
    burn: (x: number, y: number, z: number, s: number) => {
      if (Math.random() < 0.35) fx.burst('fire', { x, y, z, n: 1, radius: s * 0.6, power: 0.3, scale: Math.max(0.15, s / 6) });
      if (Math.random() < 0.1) fx.burst('embers', { x, y: y + s, z, n: 2, radius: s, power: 0.6 });
    },
    // Black smoke from a fire; it climbs and spreads.
    soot: (x: number, y: number, z: number, s: number) => { if (Math.random() < 0.3) fx.burst('smoke', { x, y, z, n: 1, radius: s * 0.4, power: 0.3, scale: Math.max(0.2, s / 5) }); },
    // A fuel blast: a ball of flame, a smoke burst and spray.
    blast: (x: number, y: number, z: number, R: number) => {
      fx.burst('fire', { x, y, z, n: 24, radius: R * 0.5, power: R / 20, scale: Math.max(0.5, R / 10) });
      fx.burst('sparks', { x, y, z, n: 120, radius: R * 0.3, power: R / 25 });
      fx.burst('smoke', { x, y: y + R * 0.3, z, n: 14, radius: R * 0.5, power: R / 30, scale: Math.max(0.5, R / 10) });
      burst(x, z, R * 0.8);
    },
    // True while the field steps; false once it sleeps.
    get active() { return !sleep.idle; },
    // Clears the field, the wake marks and any rock in flight.
    reset() {
      drops.length = 0;
      rock.visible = false;
      wl.fill(0);
      marks = false;
      withClear(() => clearRT(wakeRT));
      calm();
      sleep.reset();
      U.uRipple.value = read.texture;
    },
    dispose() {
      for (const t of [read, write, wakeRT]) t.dispose();
      for (const m of [stepMat, stampMat, wakeMat, rock.material]) m.dispose();
      wGeo.dispose();
      rock.geometry.dispose();
      rock.removeFromParent();
      if (!hostFx) fx.dispose?.();
    },
    // The rock in flight: its place and its share of the fall, or null.
    meteor: () => (rock.visible && drops.length ? { p: rock.position, k: Math.min(1, drops[0].t / drops[0].T) } : null),
    update(dt: number) {
      simT = timeOf();
      for (const d of drops) {
        d.t += dt;
        const k = Math.min(1, d.t / d.T);
        rock.visible = k < 1;
        rock.position.lerpVectors(d.from, d.to, k * k);
        const hs = Math.max(2, d.R * 0.12);
        rock.scale.setScalar(hs);
        if (k < 1) {
          // A fire and smoke trail along the path since the last frame.
          const p = rock.position;
          if (d.last) {
            fx.burst('trailFire', { x: p.x, y: p.y, z: p.z, to: [d.last.x, d.last.y, d.last.z], n: 6, radius: hs * 0.6, scale: hs / 6 });
            fx.burst('trailSmoke', { x: p.x, y: p.y, z: p.z, to: [d.last.x, d.last.y, d.last.z], n: 3, radius: hs * 0.8, scale: hs / 6 });
          }
          d.last = p.clone();
        }
        if (k >= 1 && !d.done) { d.done = true; impact(d.to.x, d.to.z, d.R); }
      }
      while (drops.length && drops[0].done) drops.shift();
      if (dt > 0) drawWake(dt);
      // A quiet field clears once and then sleeps.
      const mode = sleep.tick(dt, drops.length > 0 || marks);
      if (mode === 'clear') calm();
      if (mode === 'step') {
        acc = Math.min(acc + dt, 0.25);
        while (acc >= STEP) { pass(stepMat); acc -= STEP; }
      }
      U.uRipple.value = read.texture;
      // A host view gets its wind and sync from the host.
      if (hostFx) return;
      fx.setWind?.(windOf().x, windOf().z);
      fx.sync();
    },
  };
}
