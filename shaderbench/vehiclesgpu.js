// The Shader bench's Vehicles card on WebGPU: the shared cars, with traced reflections and traced sun shadows, three.js 0.186.1.
// The car stands on a grey floor under one sun. Two more cars can stand beside it, so there is something to mirror.
// Dragging the picture turns the camera. It draws on change.
// Play pulls the car away and brakes it, so its springs work.
// Buses, trains and ships have no WebGPU half yet: vehiclesbench.js draws them.
import { Matrix4 } from 'three';
import { startRenderer } from '../shared/backend.js';
import { loadCompact } from '../shared/vehicles/compactnear.js';
import { makeCars } from '../shared/vehicles/cars-tsl.js';
import { makeRayPass } from '../shared/vehicles/mirror-tsl.js';
import { CAR_PAINTS, VEHICLES } from '../shared/vehicles/sizes.js';
import { makeSway, SPRINGS, stepSway } from '../shared/vehicles/springs.js';
import { makeBoxes } from '../shared/vehicles/trace.js';
import { makeTrace } from '../shared/vehicles/trace-tsl.js';
import { VEHICLES_FX } from '../shared/vehicles/vehicles-fx.js';
import { dragOn } from './drag.js';
import { FIRST, LOOP, push, SIGNALS } from './vehiclesdrive.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/', GREY = 0x2a2d31, FLOOR = 0x6f6f6e, DEG = Math.PI / 180;
// The page rewrites its query later, so ?gl is read at load.
const SEARCH = location.search;
// The cars beside the first one: the kind, where it stands, its way round and its paint.
// From the opening view, the first car's side mirrors the white one.
const BESIDE = [['hatch', -2.4, 3.5, 0, 'white'], ['suv', 4.7, -2.2, Math.PI / 2, 'yellow']];
// Where the rays look for cars, in metres. There is one floor.
const AREA = { lo: [-24, -24], hi: [24, 24], floors: [] };
// Half the sun's width, as a slope. A thin haze makes it wider than a clear day's.
const SUN_WIDE = 0.012;

/** @param {HTMLCanvasElement} host @param {import('./frame.js').CardCtx} ctx */
export async function make(host, ctx) {
  const [G, T, { RoomEnvironment }] = await Promise.all([import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'), import(R + 'examples/jsm/environments/RoomEnvironment.js'), loadCompact().catch(() => {})]);
  const { renderer, backend } = await startRenderer(G.WebGPURenderer, { antialias: true, search: SEARCH, canvas: host });
  // A failed WebGPU start swaps the canvas.
  const canvas = renderer.domElement;
  renderer.toneMapping = G.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const owned = [], keep = o => { owned.push(o); return o; }, scene = new G.Scene(), camera = new G.PerspectiveCamera(26, 1, 0.5, 400);
  const pmrem = new G.PMREMGenerator(renderer), room = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.background = new G.Color(GREY);
  // The fog hides the floor's far edge.
  const fog = scene.fog = new G.Fog(GREY, 30, 190);
  const sun = new G.DirectionalLight(0xfff4e6, 3.6), sky = new G.HemisphereLight(0xdfe4ea, 0x57544f, 1.5);
  const floor = new G.Mesh(keep(new G.PlaneGeometry(400, 400).rotateX(-Math.PI / 2)), keep(new G.MeshStandardNodeMaterial({ color: FLOOR, roughness: 0.95 })));
  sun.castShadow = floor.receiveShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sky, floor);

  const values = { ...VEHICLES_FX.defaults }, boxes = makeBoxes(AREA), springs = { ...SPRINGS };
  const cars = makeCars(T, G, { keep, add: o => scene.add(o), room, values, boxes });
  /** The kinds that the card draws, with their copies. @type {Map<string, any>} */
  const kinds = new Map(Object.entries(VEHICLES).filter(([, k]) => k.family === 'car').map(([id]) => [id, cars.cars(id, 3)]));
  // The rays see the floor as two large triangles.
  boxes.fixed([], [{ geometry: tinted(new G.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new G.Color(FLOOR)) }]);
  boxes.bake();
  /** Gives each corner of a geometry one colour, as the rays want it. */
  function tinted(g, c) {
    const n = g.attributes.position.count, a = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) c.toArray(a, 3 * i);
    keep(g).setAttribute('color', new G.BufferAttribute(a, 3));
    return g;
  }

  const { Fn, If, dot, max, mix, positionWorld, step, uniform, vec3 } = T;
  const toSun = uniform(new G.Vector3(0, 1, 0)), uTraced = uniform(0), side = new G.Vector3(), rise = new G.Vector3();
  const sunC = uniform(sun.color.clone().multiplyScalar(sun.intensity)), above = uniform(sky.color.clone().multiplyScalar(sky.intensity)), below = uniform(sky.groundColor.clone().multiplyScalar(sky.intensity));
  const dome = n => mix(below, above, n.y.mul(0.5).add(0.5));
  aim(4);
  const trace = makeTrace(T, boxes, AREA);
  // What a car mirrors is a plain matt surface under the same sun and sky.
  const light = (p, n, tone) => tone.mul(dome(n).add(sunC.mul(max(dot(n, toSun), 0)))).div(Math.PI);
  const pass = makeRayPass(T, G, renderer, { trace, light, soft: (p, d) => dome(d).mul(0.36 / Math.PI), values });
  cars.rays(pass);
  // The floor's shadow comes from rays, or from the shadow map.
  floor.material.receivedShadowNode = Fn(([map]) => {
    const open = vec3(map).toVar();
    If(uTraced.greaterThan(0.5), () => {
      const past = trace.sunlight(positionWorld.add(vec3(0, 0.004, 0)), toSun, SUN_WIDE, 40).toVar();
      open.assign(mix(vec3(past), open, step(past, -0.5)));
    });
    return open;
  });

  // With less motion the lamps stay lit, so one picture is enough.
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, m = new Matrix4(), sway = makeSway(), still = makeSway(), hex = id => CAR_PAINTS.findIndex(p => p.id === id);
  const PAINTS = CAR_PAINTS.map(p => new G.Color(p.hex));
  let v = { kind: 'sedan', signal: 0, stop: 1, beside: 1, sunray: 1, paint: FIRST, yaw: 35, pitch: 12, zoom: 1, ...values }, shown = false, playing = false, raf = 0, last = 0, time = 0, speed = 0, way = 0;

  /** Puts the sun and its shadow box round a view this many metres deep. */
  function aim(half) {
    const s = sun.shadow.camera;
    sun.position.set(half * 0.6, half * 1.2, half);
    Object.assign(s, { left: -half, right: half, top: half, bottom: -half, near: 0.1, far: half * 4 });
    s.updateProjectionMatrix();
    toSun.value.copy(sun.position).normalize();
    side.set(0, 1, 0).cross(toSun.value).normalize();
    rise.crossVectors(toSun.value, side);
    if (!aim.done) boxes.sun(side, rise);
    // The sun's way never changes, so one set of tables serves.
    aim.done = true;
  }
  function draw() {
    const { long } = VEHICLES[v.kind], beside = v.beside > 0;
    kinds.get(v.kind).set(m.identity(), { way, sway, brake: playing ? push(time) < 0 || speed < 0.1 : v.stop > 0, paint: PAINTS[Math.round(v.paint)] ?? PAINTS[FIRST], signal: SIGNALS[v.signal] });
    if (beside) for (const [kind, x, z, turn, paint] of BESIDE) kinds.get(kind).set(m.makeRotationY(turn).setPosition(x, 0, z), { way: 0, sway: still, brake: false, paint: PAINTS[hex(paint)] ?? PAINTS[0] });
    for (const k of kinds.values()) k.done();
    boxes.update();
    const tan = Math.tan(camera.fov * DEG / 2), dist = (long / 2 + (beside ? 2.2 : 1)) / tan / Math.max(0.6, camera.aspect) / v.zoom + 3, a = v.yaw * DEG, e = v.pitch * DEG;
    camera.position.set(Math.sin(a) * Math.cos(e) * dist, 1 + Math.sin(e) * dist, Math.cos(a) * Math.cos(e) * dist);
    camera.lookAt(0, 1, 0);
    camera.far = dist + 300;
    fog.near = dist + long;
    fog.far = fog.near + 90;
    camera.updateProjectionMatrix();
    aim(long / 2 + (beside ? 7 : 4));
    uTraced.value = v.sunray;
    pass.draw(scene, camera, true);
    renderer.render(scene, camera);
    ctx.read({ calls: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles });
  }
  function stride(dt) {
    time = (time + dt) % LOOP;
    const a = push(time);
    speed = Math.max(0, speed + a * dt);
    way += speed * dt;
    stepSway(sway, { wb: 2.8, track: 1.5 }, dt, speed > 0 ? a : 0, 0, 0, null, springs);
  }
  /** True while the picture changes by itself: the drive, or a lamp that blinks. */
  const moves = () => shown && (playing || (!calm && v.signal > 0));
  function frame(now) {
    raf = moves() ? requestAnimationFrame(frame) : 0;
    if (playing) stride(Math.min(0.05, last ? (now - last) / 1000 : 0));
    last = now;
    draw();
  }
  const run = () => { last = 0; if (moves() && !raf) raf = requestAnimationFrame(frame); };
  dragOn(canvas, (x, y) => {
    const yaw = ((v.yaw - x * 0.4 + 540) % 360) - 180, pitch = Math.max(2, Math.min(80, v.pitch + y * 0.25));
    Object.assign(v, { yaw, pitch });
    ctx.view({ yaw, pitch });
    if (shown) draw();
  });

  return {
    canvas, backend,
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      if (shown) draw();
    },
    set(next) {
      v = { ...v, ...next };
      for (const k in values) values[k] = v[k];
      for (const k of ['rate', 'damp', 'high']) springs[k] = values[k];
      cars.tune();
      if (shown) draw();
      run();
    },
    show(on) { shown = on; if (on) draw(); run(); },
    play(on) { playing = on; run(); },
    dispose() {
      cancelAnimationFrame(raf);
      for (const o of owned) o.dispose?.();
      pass.dispose();
      room.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
