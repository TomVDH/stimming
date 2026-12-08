// FX lab's Camera card: shared/film.js on its own WebGPU canvas.
// The page maps three 0.186.1 in a scope, apart from the bench's three 0.170.
// Two Films read one frame: the left of the split runs a look, the right runs the knobs.
// The knobs side then runs the gate: rolling shutter, weave, flicker, exposure, Bulb;
// then the finish as it shows: halation and grain on film, noise on a sensor.
import { FILM, filmDue } from '../shared/film.js';
import { makeFilm } from '../shared/film-tsl.js';
import { oklchRgb } from '../shared/stim.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/';
// Pillars on a dark yard: thin, high contrast, at many depths, so the move shows.
const ROWS = [-4, -7, -11, -16, -22, -30, -40], SIDES = [-5.5, -2.8, 2.8, 5.5];
// Pan and Sweep turn 55 degrees each way; Sweep also strafes 3 m. Track slides 6 m each way.
// Orbit circles the wheel at 11 m. The ball rounds its ring once in 14 s at scene speed 1.
const TURN = 55, STRAFE = 3, SLIDE = 6, RING = 11, PERIOD = 14, DEG = Math.PI / 180;
// The car crosses 32 m on wheels of 0.32 m.
const LANE = 16, TYRE = 0.32;
/**
 * Formats by medium (Tom, 2026-12-08: "can't we have a toggle between digital / analog -- optics are the same for either").
 * id, name, width of the gate or sensor in mm, grain or noise scale. A small gate has big grain; a small sensor, more noise.
 * @type {Record<'analog' | 'digital', [string, string, number, number][]>}
 */
export const FORMATS = {
  analog: [['s8', 'Super 8', 5.79, 2.4], ['16', '16 mm', 10.26, 1.6], ['s35', '35 mm', 24.89, 1]],
  digital: [['phone', 'Phone', 9.8, 1.8], ['apsc', 'APS-C', 23.5, 1], ['ff', 'Full frame', 36, 0.7]],
};
/**
 * Kinds by medium (Tom, 2026-12-08: "expand both film and digital (ccd, cmos etc etc)"): film stocks, sensor types.
 * id, name, traits, tooltip. sat and con are colour and contrast; grain, halo and noise scale those knobs;
 * tint is the stock's cast; roll keeps the rolling shutter; band is CMOS row banding; smear is a CCD's streak.
 * @typedef {{ sat?: number, con?: number, grain?: number, halo?: number, noise?: number, tint?: [number, number, number], roll?: boolean, band?: number, smear?: boolean }} Traits
 * @type {Record<'analog' | 'digital', [string, string, Traits, string][]>}
 */
export const KINDS = {
  analog: [
    ['neg', 'Colour negative', { sat: 0.95, con: 0.92 }, 'Cinema\'s usual stock: soft highlights, gentle colour, some grain.'],
    ['slide', 'Slide', { sat: 1.3, con: 1.18, grain: 0.6, halo: 0.6 }, 'Reversal film, as for slides: punchy colour and contrast, fine grain, little room in the highlights.'],
    ['bw', 'Black and white', { sat: 0, con: 1.12, grain: 1.35, halo: 0.4 }, 'Silver only: no colour, strong grain.'],
    ['night', 'Night', { grain: 1.2, halo: 3, tint: [0.93, 1, 1.1] }, 'Tungsten stock with its anti-halation layer taken off: a cool cast and big red halos round lights.'],
  ],
  digital: [
    ['cmos', 'CMOS', { roll: true, band: 1 }, 'Most cameras and phones: the rows read one after another (rolling shutter), with faint row banding in deep shadow.'],
    ['global', 'Global shutter', { noise: 1.25 }, 'A CMOS sensor that reads every row at once: no lean, a little more noise.'],
    ['ccd', 'CCD', { sat: 1.12, noise: 0.8, smear: true }, 'Older video and still cameras: the whole frame at once, rich colour, and a bright light bleeds a vertical streak (smear).'],
  ],
};
/** The kind's traits by id; the medium's first kind when unknown. */
export const kindOf = (medium, id) => { const l = KINDS[medium === 'digital' ? 'digital' : 'analog']; return (l.find(k => k[0] === id) ?? l[0])[2]; };
/** The format by id, 35 mm when unknown. */
export const formatOf = id => [...FORMATS.analog, ...FORMATS.digital].find(f => f[0] === id) ?? FORMATS.analog[2];
/** A lens that gives each format the view of a 28 mm lens on full frame, to the half mm. */
export const lensFor = id => Math.round(28 * formatOf(id)[2] / 36 * 2) / 2;
/** The lens's focal length on full frame with the same view. */
export const fullFrame = (id, mm) => mm * 36 / formatOf(id)[2];
/** A triangle wave from -a to a: p is the distance run, so its slope is 1. */
const tri = (p, a) => { const f = ((p % (4 * a)) + 4 * a) % (4 * a); return f < 2 * a ? f - a : 3 * a - f; };
// Pulldown counts the screen in 60 Hz ticks.
const HZ = 60;

/**
 * Builds the Camera card on a new canvas, placed after the bench canvas.
 * Resolves to null when the browser has no WebGPU.
 * @param {HTMLElement} after
 * @param {(r: { drawn: number }) => void} [onRead] Called twice a second while it plays.
 */
export async function filmBench(after, onRead) {
  if (!('gpu' in navigator)) return null;
  const [THREE, TSL, { motionBlur }, { traa }] = await Promise.all([
    import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'),
    import(R + 'examples/jsm/tsl/display/MotionBlur.js'), import(R + 'examples/jsm/tsl/display/TRAANode.js'),
  ]);
  const renderer = new THREE.WebGPURenderer();
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) { renderer.dispose(); return null; }
  const canvas = renderer.domElement;
  // The page's canvas rule sets display, so hidden alone does not hide it.
  canvas.style.display = 'none';
  after.after(canvas);
  const ok = (L, C, h, k = 1) => new THREE.Color().setRGB(...oklchRgb(L, C, h), THREE.SRGBColorSpace).multiplyScalar(k);
  const flat = c => new THREE.MeshBasicMaterial({ color: c });

  const scene = new THREE.Scene();
  scene.background = ok(0.14, 0.02, 265);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), flat(ok(0.2, 0.01, 260)));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  scene.add(ground);
  const grid = new THREE.GridHelper(300, 150, ok(0.45, 0.04, 250), ok(0.3, 0.03, 255));
  grid.position.y = 0.01;
  scene.add(grid);
  const white = flat(ok(0.9, 0.01, 90));
  const cap = [flat(ok(0.8, 0.15, 60)), flat(ok(0.8, 0.12, 200))];
  const post = new THREE.BoxGeometry(0.28, 3.4, 0.28), tip = new THREE.BoxGeometry(0.4, 0.4, 0.4);
  ROWS.forEach((z, i) => SIDES.forEach((x, j) => {
    const p = new THREE.Mesh(post, white), c = new THREE.Mesh(tip, cap[(i + j) % 2]);
    p.position.set(x + ((i * 7) % 3 - 1) * 0.6, 1.7, z);
    c.position.set(p.position.x, 3.6, z);
    scene.add(p, c);
  }));
  // A bright ball on a ring: it moves on its own, so the blend and Object blur show it.
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 16), flat(ok(0.97, 0.06, 90)));
  scene.add(ball);
  // A spoked wheel faces the camera: at a low frame rate its spokes stand still or turn back.
  /** @param {number} r @param {number} n @param {number} w */
  const wheelOf = (r, n, w) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.TorusGeometry(r, w, 8, 48), white));
    g.add(new THREE.Mesh(new THREE.CircleGeometry(w * 2.2, 16), cap[0]));
    const spoke = new THREE.BoxGeometry(w * 1.1, r * 2, w * 0.6);
    for (let i = 0; i < n / 2; i++) { const s = new THREE.Mesh(spoke, white); s.rotation.z = i * Math.PI * 2 / n; g.add(s); }
    return g;
  };
  const wheel = wheelOf(1.1, 8, 0.06);
  wheel.position.set(0, 2.1, -13);
  scene.add(wheel);
  // A car crosses between the first two rows of pillars, its wheels rolling.
  const car = new THREE.Group();
  const paint = flat(ok(0.62, 0.17, 25));
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 1.1), paint);
  body.position.y = 0.55;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.42, 1), flat(ok(0.35, 0.05, 250)));
  cabin.position.set(-0.15, 1.01, 0);
  car.add(body, cabin);
  const tyres = [-0.8, 0.8].map(x => { const t = wheelOf(TYRE, 6, 0.04); t.position.set(x, TYRE, 0.56); car.add(t); return t; });
  car.position.z = -5.5;
  scene.add(car);
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 400);
  camera.position.set(0, 1.6, 0);
  camera.rotation.order = 'YXZ';

  // The frame: the scene, with three's object blur and TRAA on a switch each.
  const scenePass = TSL.pass(scene, camera);
  scenePass.setMRT(TSL.mrt({ output: TSL.output, velocity: TSL.velocity }));
  const color = scenePass.getTextureNode('output'), depth = scenePass.getTextureNode('depth'), vel = scenePass.getTextureNode('velocity');
  // Velocity is in NDC, y up: half of it, y flipped, is the move in uv over one frame.
  const move = u => vel.sample(u).xy.mul(TSL.vec2(0.5, -0.5));
  const blurBy = TSL.uniform(0);
  const frame = new THREE.RenderPipeline(renderer, TSL.renderOutput(scenePass));
  frame.outputColorTransform = false;
  const outs = new Map();
  /** @param {boolean} mb @param {boolean} aa */
  const frameNode = (mb, aa) => {
    const key = `${mb}${aa}`;
    if (!outs.has(key)) {
      let c = mb ? motionBlur(color, move(TSL.uv()).mul(blurBy)) : color;
      if (aa) c = traa(c, depth, vel, camera);
      outs.set(key, TSL.renderOutput(c));
    }
    return outs.get(key);
  };
  const A = makeFilm(TSL, THREE, renderer, { camera, depth });
  const B = makeFilm(TSL, THREE, renderer, { camera, depth, input: A.frame() });
  A.set({ ...FILM });

  // The gate, on the knobs side only: one pass per film frame, into two targets in turn.
  const { Fn, uniform, texture, uv, vec4, max } = TSL;
  const rt = () => new THREE.RenderTarget(1, 1, { depthBuffer: false, type: THREE.HalfFloatType });
  const gates = [rt(), rt()];
  const gateLast = texture(gates[1].texture), gateShown = texture(gates[0].texture);
  const roll = uniform(0), weave = uniform(new THREE.Vector2()), gain = uniform(1), keep = uniform(0);
  const gateNode = Fn(() => {
    const u = uv();
    // Rolling shutter: the top row reads first, so each row lower sees the scene later.
    // The bottom row reads at the frame's time; a row above reads earlier by its share of roll frames,
    // so it shows each thing where it stood then: back along the frame's move.
    const back = move(u).mul(roll).mul(u.y.oneMinus());
    const c = B.shown.sample(u.add(back).add(weave)).rgb.mul(gain);
    // Bulb: the brightest light stays, fading by keep each frame.
    return vec4(max(c, gateLast.sample(u).rgb.mul(keep)), 1);
  })();
  const gatePipe = new THREE.RenderPipeline(renderer, gateNode);
  gatePipe.outputColorTransform = false;
  let gk = 0, gateOn = false;
  // The split: pixels left of it take the A look, the rest take the knobs.
  const cut = TSL.uniform(0);
  const seed = uniform(0), res = uniform(new THREE.Vector2(1, 1)), grainK = uniform(0), grainPx = uniform(1), noiseK = uniform(0);
  const haloK = uniform(0), haloR = uniform(new THREE.Vector2());
  const satK = uniform(1), conK = uniform(1), tintK = uniform(new THREE.Vector3(1, 1, 1)), bandK = uniform(0), smearK = uniform(0);
  const luma = TSL.vec3(0.2126, 0.7152, 0.0722);
  const hash = p => TSL.fract(TSL.sin(TSL.dot(p, TSL.vec2(12.9898, 78.233))).mul(43758.5453));
  // The finish, on the knobs side: light first (halation), then the medium's own speckle.
  const finish = Fn(() => {
    const u = uv();
    let c = gateShown.sample(u).rgb;
    // Halation: light through the film bounces off its back and comes back red, round bright things.
    let h = TSL.vec3(0);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, r = i % 2 ? 1 : 0.55;
      h = h.add(max(gateShown.sample(u.add(TSL.vec2(Math.cos(a) * r, Math.sin(a) * r).mul(haloR))).rgb.sub(0.62), 0));
    }
    // Only the spread past the pixel's own light shows: a red rim round bright things, not a red cast on them.
    const rim = max(TSL.dot(h, TSL.vec3(0.33)).div(12).sub(TSL.dot(max(c.sub(0.62), 0), TSL.vec3(0.33))), 0);
    c = c.add(TSL.vec3(1, 0.3, 0.12).mul(rim).mul(haloK).mul(4));
    // CCD smear: a bright light's charge spills down its whole column as the frame shifts out.
    // The streak takes the column's brightest light past 0.85, so one small light streaks the whole column.
    let col = TSL.float(0);
    for (let i = 0; i < 48; i++) col = max(col, TSL.dot(gateShown.sample(TSL.vec2(u.x, (i + 0.5) / 48)).rgb, luma));
    c = c.add(TSL.vec3(0.95, 0.97, 1).mul(TSL.smoothstep(0.85, 1, col)).mul(smearK).mul(0.55));
    // The stock or sensor's colour: saturation, contrast round mid-grey, a cast.
    c = TSL.mix(TSL.vec3(TSL.dot(c, luma)), c, satK).sub(0.5).mul(conK).add(0.5).mul(tintK);
    const L = TSL.dot(c, luma).clamp(0, 1);
    const px = u.mul(res);
    // Film grain: soft clumps, new each frame, strongest in the mid-tones.
    const g = TSL.mx_noise_float(TSL.vec3(px.div(grainPx), seed));
    c = c.add(TSL.mix(TSL.vec3(g), TSL.vec3(g, TSL.mx_noise_float(TSL.vec3(px.div(grainPx), seed.add(9))), TSL.mx_noise_float(TSL.vec3(px.div(grainPx), seed.add(19)))), satK.min(1).mul(0.35)).mul(grainK).mul(0.16).mul(L.mul(L.oneMinus()).mul(2.8).add(0.3)));
    // Sensor noise: one pixel each, in colour, strongest in the shadows.
    const q = TSL.floor(px).add(seed.mul(37));
    const n = TSL.vec3(hash(q), hash(q.add(17.3)), hash(q.add(41.9))).sub(0.5);
    const dark = L.oneMinus().pow(2);
    c = c.add(n.mul(noiseK).mul(0.3).mul(dark.mul(0.85).add(0.15)));
    // CMOS row banding: each row's readout is a touch off, the same in every frame.
    c = c.add(hash(TSL.vec2(3.1, TSL.floor(px.y))).sub(0.5).mul(bandK).mul(0.06).mul(dark));
    return max(c, 0);
  })();
  const both = new THREE.RenderPipeline(renderer, vec4(TSL.mix(finish, A.shown.sample(uv()).rgb, TSL.step(uv().x, cut)), 1));
  both.outputColorTransform = false;
  const buf = new THREE.Vector2();
  const gate = () => {
    renderer.getDrawingBufferSize(buf);
    for (const t of gates) if (t.width !== buf.x || t.height !== buf.y) { t.setSize(buf.x, buf.y); gateOn = false; }
    // Weave drifts, flicker jumps: a new draw each film frame, eased a little.
    // Weave and flicker are film's; a rolling shutter is a sensor's.
    const film = gw.medium !== 'digital';
    const px = (film ? gw.weave : 0) / Math.max(1, buf.x / renderer.getPixelRatio()), flicker = film ? gw.flicker / 100 : 0;
    wx = wx * 0.55 + (Math.random() * 2 - 1) * px;
    wy = wy * 0.55 + (Math.random() * 2 - 1) * px * 0.6 * buf.x / buf.y;
    weave.value.set(wx, wy);
    fl = fl * 0.3 + (Math.random() * 2 - 1) * flicker;
    gain.value = exposure(gw) * (1 + fl);
    // Roll in ms is a share of the frame; Bulb in s keeps 5 % of a light after that long.
    roll.value = film || !kindOf(gw.medium, gw.kind).roll ? 0 : gw.roll * look.fps / 1000;
    seed.value = Math.random() * 100;
    finishSet();
    keep.value = gateOn && gw.bulb > 0 ? 0.05 ** (1 / (gw.bulb * look.fps)) : 0;
    gateLast.value = gates[gk ^ 1].texture;
    renderer.setRenderTarget(gates[gk]);
    gatePipe.render();
    gateShown.value = gates[gk].texture;
    renderer.setRenderTarget(null);
    gk ^= 1;
    gateOn = true;
  };

  /**
   * The knobs in their own units: shutter a share of the frame, blend a share, roll ms, bulb s, weave px,
   * flicker %, pan, sweep and orbit degrees a second, track m/s, car km/h, wheel turns a second.
   * call is the move: pan, sweep, track, orbit, still or hand. medium is analog or digital; format an id in FORMATS;
   * kind an id in KINDS; focal mm; grain, halation, noise and smear %.
   * @typedef {{ call: string, medium: string, kind: string, smear: number, format: string, focal: number, grain: number, halation: number, noise: number, fps: number, blend: number, shutter: number, roll: number, bulb: number, weave: number, flicker: number,
   *   pan: number, sweep: number, track: number, orbit: number, scene: number, car: number, wheel: number,
   *   expose: boolean, pulldown: boolean, oblur: boolean, traa: boolean }} Knobs
   */
  /** @type {Knobs} */
  let gw = { ...FILM, call: 'sweep', medium: 'analog', kind: 'neg', format: 's35', smear: 40, focal: lensFor('s35'), grain: 25, halation: 20, noise: 15, roll: 0, bulb: 0, weave: 0, flicker: 0, pan: 30, sweep: 25, track: 3, orbit: 12, scene: 1, car: 32, wheel: 2.9, expose: false, pulldown: false, oblur: false, traa: false };
  let look = { ...FILM }, versus = null, at = 0, lastA = 0, lastB = 0, wx = 0, wy = 0, fl = 0;
  let raf = 0, playing = false, shown = false, lastNow = 0, drawn = 0, since = 0, held = 0, frames = 0, mode = '';
  // Each clock runs in its own units, so a new speed never jumps the picture.
  let path = 0, sceneT = 0, carRun = 0, spin = 0, handYaw = 0, handPitch = 0;
  /** Moves the camera and the scene on by dt seconds. */
  const advance = dt => {
    path += dt * ({ pan: gw.pan, sweep: gw.sweep, track: gw.track, orbit: gw.orbit }[gw.call] ?? 0);
    const k = dt * gw.scene;
    sceneT += k;
    carRun += k * gw.car / 3.6;
    spin += k * gw.wheel * Math.PI * 2;
  };
  const pose = () => {
    let x = 0, z = 0, yaw = 0, pitch = 0;
    if (gw.call === 'pan') yaw = tri(path, TURN) * DEG;
    // Sweep: a sine whose fastest turn is the knob's degrees a second.
    else if (gw.call === 'sweep') { yaw = TURN * Math.sin(path / TURN) * DEG; x = STRAFE * Math.sin(path / TURN / 2); }
    else if (gw.call === 'track') x = tri(path, SLIDE);
    else if (gw.call === 'orbit') {
      const t = path * DEG;
      x = wheel.position.x + Math.sin(t) * RING;
      z = wheel.position.z + Math.cos(t) * RING;
      yaw = t;
    } else if (gw.call === 'hand') { yaw = handYaw; pitch = handPitch; }
    camera.position.set(x, 1.6, z);
    camera.rotation.set(pitch, yaw, 0);
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    const a = sceneT * Math.PI * 2 / PERIOD;
    ball.position.set(Math.cos(a * 3) * 2.2, 1.6 + Math.sin(a * 3) * 0.5, -9 + Math.sin(a * 3) * 0.1);
    wheel.rotation.z = -spin;
    car.position.x = ((carRun % (LANE * 2)) + LANE * 2) % (LANE * 2) - LANE;
    for (const t of tyres) t.rotation.z = -carRun / TYRE;
  };
  // One frame of the lab: draws the scene when either Film is due, then both halves.
  // stepB forces the knobs' Film due or not due: Step and Pulldown pick its frames.
  /** @param {number} now @param {boolean} [stepB] */
  const draw = (now, stepB) => {
    pose();
    const want = `${gw.oblur}${gw.traa}`;
    if (want !== mode) { mode = want; frame.outputNode = frameNode(gw.oblur, gw.traa); frame.needsUpdate = true; }
    // Object blur spans the shutter's share of the frame's move; Film's own blur stands down.
    blurBy.value = gw.oblur ? gw.shutter : 0;
    const dueA = versus && filmDue(now, lastA, versus.fps), dueB = stepB ?? filmDue(now, lastB, look.fps);
    if (dueA || dueB) {
      renderer.setRenderTarget(A.frame());
      B.frame();
      frame.render();
      renderer.setRenderTarget(null);
      if (dueA) { A.render(now, false); lastA = now; }
      if (dueB) { B.render(now, false); gate(); lastB = now; drawn++; }
    }
    cut.value = versus ? at : 0;
    both.render();
  };
  const run = now => {
    raf = 0;
    if (!playing || !shown || document.hidden) { lastNow = 0; return; }
    const dt = lastNow ? Math.min(0.1, (now - lastNow) / 1000) : 0;
    lastNow = now;
    let stepB;
    if (gw.pulldown) {
      // 3:2 pulldown: film frame n holds for its share of 60 Hz ticks (24 fps: 2, 3, 2, 3),
      // while the scene moves on by one even film frame.
      const tick = Math.round(now * HZ / 1000);
      stepB = !held || tick >= held;
      if (stepB) {
        held = tick + Math.floor((frames + 1) * HZ / look.fps) - Math.floor(frames * HZ / look.fps);
        frames++;
        advance(1 / look.fps);
      }
    } else advance(dt);
    draw(now, stepB);
    if (!since) since = now;
    if (now - since >= 500) { onRead?.({ drawn: drawn * 1000 / (now - since) }); drawn = 0; since = now; }
    raf = requestAnimationFrame(run);
  };
  // Hand: a drag on the picture turns the camera; paused, each due film frame still draws.
  let grab = null;
  canvas.addEventListener('pointerdown', e => {
    if (gw.call !== 'hand') return;
    grab = [e.clientX, e.clientY];
    try { canvas.setPointerCapture(e.pointerId); } catch { /* a pointer the browser no longer tracks */ }
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => {
    if (!grab) return;
    const k = camera.fov * DEG / Math.max(1, canvas.clientHeight);
    handYaw += (e.clientX - grab[0]) * k;
    handPitch = Math.max(-0.6, Math.min(0.6, handPitch + (e.clientY - grab[1]) * k));
    grab = [e.clientX, e.clientY];
    if (!playing && shown) draw(performance.now());
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { grab = null; });
  // The lens: the gate or sensor's width, and the focal length on it.
  const lens = () => {
    camera.filmGauge = formatOf(gw.format)[2];
    camera.setFocalLength(gw.focal);
  };
  const finishSet = () => {
    renderer.getDrawingBufferSize(buf);
    const film = gw.medium !== 'digital', f = formatOf(gw.format), pr = renderer.getPixelRatio(), t = kindOf(gw.medium, gw.kind);
    res.value.set(buf.x, buf.y);
    grainK.value = film ? gw.grain / 100 * (t.grain ?? 1) : 0;
    grainPx.value = f[3] * 1.3 * pr;
    noiseK.value = film ? 0 : gw.noise / 100 * f[3] * (t.noise ?? 1);
    haloK.value = film ? gw.halation / 100 * (t.halo ?? 1) : 0;
    satK.value = t.sat ?? 1;
    conK.value = t.con ?? 1;
    tintK.value.set(...(t.tint ?? [1, 1, 1]));
    bandK.value = film ? 0 : (t.band ?? 0) * gw.noise / 100 * f[3];
    smearK.value = t.smear ? gw.smear / 100 : 0;
    haloR.value.set(7 * pr / Math.max(1, buf.x), 7 * pr / Math.max(1, buf.y));
  };
  const kick = () => { if (!raf && playing && shown && !document.hidden) raf = requestAnimationFrame(run); };
  const fresh = () => { A.reset(); B.reset(); gateOn = false; held = 0; frames = 0; };
  // A held frame must not trail into the next one, and a pause keeps the last frame.
  document.addEventListener('visibilitychange', () => { fresh(); kick(); });
  const still = () => { if (shown && !playing) { fresh(); lastA = lastB = 0; draw(performance.now()); } };
  return {
    canvas,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.4e6 / (w * h))));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      lens();
      finishSet();
      still();
    },
    /**
     * Sets the knobs, the look on the left (null for none), and where the split stands, 0 to 1.
     * @param {Knobs} v
     * @param {{ fps: number, blend: number, shutter: number } | null} vs
     * @param {number} split
     */
    set(v, vs, split) {
      gw = { ...gw, ...v };
      lens();
      finishSet();
      canvas.style.cursor = gw.call === 'hand' ? 'grab' : '';
      canvas.style.touchAction = gw.call === 'hand' ? 'none' : '';
      look = { fps: v.fps, blend: v.blend, shutter: v.oblur ? 0 : v.shutter };
      B.set(look);
      versus = vs;
      if (vs) A.set(vs);
      at = split;
      still();
    },
    /** One film frame on, while paused: the blend and Bulb carry over. */
    step() {
      if (playing || !shown) return;
      advance(1 / look.fps);
      draw((lastB || performance.now()) + 1000 / look.fps, true);
    },
    show(on) { const was = shown; shown = on; canvas.style.display = on ? '' : 'none'; if (on && !was) { lastNow = 0; still(); } kick(); },
    play(on) { playing = on; lastNow = 0; since = 0; drawn = 0; held = 0; kick(); },
    get playing() { return playing; },
  };
}

/** The gain from the shutter when Expose is on: 180 degrees (0.5) is 1. */
export function exposure(v) { return v.expose ? Math.max(1 / 16, v.shutter / 0.5) : 1; }
