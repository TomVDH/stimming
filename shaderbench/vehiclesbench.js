// The Shader bench's Vehicles card on WebGL2: shared/vehicles/ on its own canvas, three.js 0.170. vehiclesgpu.js draws the cars on WebGPU.
// One vehicle stands on a grey floor under one sun. Dragging the picture turns the camera.
// It draws on change. Play pulls a car or a bus away and brakes it, so its springs work.
// A car with an indicator on draws each frame, so the lamp blinks.
// At rest, the Stop lamps chips set a car's brakes. Play sets them itself.
import { ACESFilmicToneMapping, Color, DirectionalLight, Fog, HemisphereLight, Matrix4, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, WebGLRenderer } from 'three';
import * as THREE from 'three';
import { daySky } from '../shared/diorama/skin.js';
import { makeSurfacesGL } from '../shared/surfaces-gl.js';
import { makeVehicles, plainRoom, VEHICLES } from '../shared/vehicles/index.js';
import { loadCompact } from '../shared/vehicles/compactnear.js';
import { BUS, CAR_PAINTS } from '../shared/vehicles/sizes.js';
import { hangSway, makeSway, stepSway } from '../shared/vehicles/springs.js';

const GREY = 0x2a2d31, PAINTS = CAR_PAINTS.map(p => new Color(p.hex)), LOAD = new Color(0x2f5f8a), DEG = Math.PI / 180;
// A pull-away and a stop: the seconds of each part, then its push in m/s2.
export const DRIVE = [[2.5, 3], [1.5, 0], [1.5, -5], [2, 0]], LOOP = DRIVE.reduce((sum, [t]) => sum + t, 0);
/** The push at a time in the drive. */
export const push = t => { for (const [long, a] of DRIVE) { if (t < long) return a; t -= long; } return 0; };
// The card's first paint.
export const FIRST = CAR_PAINTS.findIndex(p => p.id === 'darkred');
// The Indicators chips, in their order.
export const SIGNALS = ['off', 'left', 'right', 'both'];

// The card always shows the rare car's near model.
await loadCompact().catch(() => {});

/**
 * Builds the Vehicles card on the frame's canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {import('./frame.js').CardCtx} ctx Its view() takes the dragged camera.
 */
export function make(canvas, ctx) {
  canvas.style.touchAction = 'none';
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 0.5, 400), room = plainRoom(renderer), open = daySky(renderer, { ground: [0.09, 0.13, 0.135], shore: 0.14, clouds: 0.5 }), surfaces = makeSurfacesGL(THREE, renderer), owned = [];
  scene.background = new Color(GREY);
  // The fog hides the floor's far edge.
  const fog = scene.fog = new Fog(GREY, 30, 190);
  const sun = new DirectionalLight(0xfff4e6, 3.6), floor = new Mesh(new PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: 0x6f6f6e, roughness: 0.95 }));
  sun.castShadow = floor.receiveShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  owned.push(floor.geometry, floor.material);
  scene.add(sun, new HemisphereLight(0xdfe4ea, 0x57544f, 1.5), floor);

  const V = makeVehicles({ keep: o => { owned.push(o); return o; }, add: o => { o.visible = false; scene.add(o); }, room, open, surfaces });
  /** Each kind that the card has shown in each livery, with its meshes. @type {Map<string, { meshes: import('three').Object3D[], draw: () => void }>} */
  const built = new Map();
  const m = new Matrix4(), sway = makeSway(), front = makeSway(), rear = makeSway(), hung = makeSway(), still = makeSway();
  // The bendy bus's rear body hangs on the front one at the joint.
  const REAR = (BUS.last - BUS.joint) / 2, SWAY = { cityBus: front, bendyFront: front, bendyRear: hung, coach: front, coachFront: front, coachRear: hung, rapidFront: front, rapidRear: hung };
  // The one-floor train has its own second livery.
  const LIVERY = ['flemish', 'brussels', 'rotterdam'], TRAIN_LIVERY = [undefined, 'dutch'];
  // With less motion the lamps stay lit, so one picture is enough.
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let vals = { kind: 'sedan', livery: 0, signal: 0, stop: 1, paint: FIRST, yaw: 35, pitch: 12, zoom: 1, doors: 0, ...V.values }, shown = false, playing = false, raf = 0, last = 0, time = 0, speed = 0, way = 0;

  function build(name, kind) {
    const first = scene.children.length, { family, long, bodies, poles, loads = [] } = VEHICLES[kind];
    let draw;
    if (family === 'car') {
      const car = V.cars(kind, 1);
      draw = () => { car.set(m.identity(), { way, sway, brake: playing ? push(time) < 0 || speed < 0.1 : vals.stop > 0, paint: PAINTS[Math.round(vals.paint)] ?? PAINTS[FIRST], signal: SIGNALS[vals.signal] }); car.done(); };
    } else {
      // Bodies with one model share its meshes.
      const count = new Map(), models = new Map();
      for (const b of [...bodies, ...loads]) count.set(b.body, (count.get(b.body) ?? 0) + 1);
      for (const [id, n] of count) models.set(id, V.body(id, n, { livery: (kind === 'train' ? TRAIN_LIVERY : LIVERY)[vals.livery] }));
      // A trolleybus has two poles, up at their wire.
      const booms = poles === undefined ? null : V.body('trolleyPoles', 1);
      draw = () => {
        booms?.set(m.identity().setPosition(long / 2 - (poles ?? 0), 0, 0));
        booms?.done();
        // The doors open on the side that faces the camera at yaw 0.
        for (const { body, at, back } of bodies) models.get(body).set(m.makeRotationY(back ? Math.PI : 0).setPosition(long / 2 - at, 0, 0), { near: back ? 0 : vals.doors, far: back ? vals.doors : 0, leads: !back, sway: SWAY[body] ?? still });
        for (const { body, at, up } of loads) models.get(body).set(m.identity().setPosition(long / 2 - at, up, 0), { paint: LOAD });
        for (const b of models.values()) b.done();
      };
    }
    built.set(name, { meshes: scene.children.slice(first), draw });
  }
  function draw() {
    const now = `${vals.kind} ${VEHICLES[vals.kind].family === 'car' ? 0 : vals.livery}`;
    if (!built.has(now)) build(now, vals.kind);
    for (const [name, { meshes }] of built) for (const o of meshes) o.visible = name === now;
    built.get(now).draw();
    const { long } = VEHICLES[vals.kind], tan = Math.tan(camera.fov * DEG / 2), dist = (long / 2 + 1) / tan / Math.max(0.6, camera.aspect) / vals.zoom + 3, a = vals.yaw * DEG, e = vals.pitch * DEG;
    camera.position.set(Math.sin(a) * Math.cos(e) * dist, 1 + Math.sin(e) * dist, Math.cos(a) * Math.cos(e) * dist);
    camera.lookAt(0, 1, 0);
    camera.far = dist + 300;
    fog.near = dist + long;
    fog.far = fog.near + 90;
    camera.updateProjectionMatrix();
    // The shadow box fits the vehicle.
    const s = sun.shadow.camera, half = long / 2 + 4;
    sun.position.set(half * 0.6, half * 1.2, half);
    Object.assign(s, { left: -half, right: half, top: half, bottom: -half, near: 0.1, far: half * 4 });
    s.updateProjectionMatrix();
    renderer.render(scene, camera);
    ctx.read({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles });
  }
  function step(dt) {
    time = (time + dt) % LOOP;
    const a = push(time), size = { wb: 2.8, track: 1.5 };
    speed = Math.max(0, speed + a * dt);
    way += speed * dt;
    const on = speed > 0 ? a : 0;
    stepSway(sway, size, dt, on, 0, 0, null, V.springs);
    // A bus pulls away and brakes half as hard as a car.
    stepSway(front, { wb: 2 * BUS.axle, track: BUS.track }, dt, on / 2, 0, 0, null, V.busSprings);
    stepSway(rear, { wb: 2 * REAR, track: BUS.track }, dt, on / 2, 0, 0, null, V.busSprings);
    hangSway(hung, rear, REAR, front, BUS.front - BUS.joint);
  }
  /** True while the picture changes by itself: the drive, or a lamp that blinks. */
  const moves = () => shown && (playing || (!calm && vals.signal > 0 && VEHICLES[vals.kind].family === 'car'));
  function frame(now) {
    raf = moves() ? requestAnimationFrame(frame) : 0;
    if (playing) step(Math.min(0.05, last ? (now - last) / 1000 : 0));
    last = now;
    draw();
  }
  const run = () => { last = 0; if (moves() && !raf) raf = requestAnimationFrame(frame); };

  let held = false;
  canvas.addEventListener('pointerdown', e => { held = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    const yaw = ((vals.yaw - e.movementX * 0.4 + 540) % 360) - 180, pitch = Math.max(2, Math.min(80, vals.pitch + e.movementY * 0.25));
    Object.assign(vals, { yaw, pitch });
    ctx.view({ yaw, pitch });
    if (shown) draw();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { held = false; });

  return {
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      if (shown) draw();
    },
    set(v) {
      vals = { ...vals, ...v };
      Object.assign(V.values, Object.fromEntries(Object.keys(V.values).map(k => [k, vals[k]])));
      V.tune();
      if (shown) draw();
      run();
    },
    show(on) {
      shown = on;
      if (on) draw();
      run();
    },
    play(on) { playing = on; run(); },
    dispose() {
      cancelAnimationFrame(raf);
      for (const o of owned) o.dispose();
      room.dispose();
      open.dispose();
      surfaces.dispose();
      renderer.dispose();
    },
  };
}
