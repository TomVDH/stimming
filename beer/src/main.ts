// Beer pour, the TypeScript and WebGPU build: the entry point.
// Base stage: the room, its blur and the grade. Plan: docs/plans/beer-ts.md.
import { Matrix3, Matrix4, PerspectiveCamera, Vector3, WebGPURenderer, NoToneMapping, LinearSRGBColorSpace } from 'three/webgpu';
import { initPage, whenVisible, pixelRatio, onQuality, reduced, oklchLinear } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { BEERS as ALL_BEERS } from '../catalogue.js';
import { beerPreview } from '../tray.js';
import { forceGL } from './backend.ts';
import { Vessel, vesselProfile, hexLin, sigmaFor, tiltLevel, GMAX, BMAX } from './sim/vessel.ts';
import { glassFor, bottleFromSizes, type GlassSizes, type BottleSizes } from './sim/shape.ts';
import { clamp, ease, lerp, smooth } from './util.ts';
import { room } from './shaders/room.ts';
import { grade } from './post/grade.ts';
import { createStage } from './post/stage.ts';
import { loadProfile } from './scene/profile.ts';
import { createTable, loadWood } from './scene/table.ts';
import { addLights, buildEnv } from './scene/lights.ts';
import { createBottle } from './scene/bottle.ts';
import { drawLabel, type LabelBeer } from './scene/label.ts';
import { createTrace, trace } from './scene/trace.ts';
import { buildBarEnv, farWallMaterial, footGeometry, glassMaterials, hullGeometry, shellGeometry } from './scene/glass.ts';
import { BufferGeometry, EquirectangularReflectionMapping, LatheGeometry, Mesh, PMREMGenerator, Vector2, type Texture } from 'three/webgpu';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { createDecals } from './scene/decals.ts';
import { createWetPass, wet } from './scene/wetpass.ts';
import { createWetClock } from './sim/wetclock.ts';
import { createBeer, body } from './scene/beer.ts';
import { createHead, head } from './scene/head.ts';
import { createFizz, fizz, fizzGeometry } from './scene/fizz.ts';
import { createPlume, createPlumeCard, cloud, PLUME_PACE } from './scene/plume.ts';
import { createStream, type Jet } from './scene/stream.ts';
import { AlwaysStencilFunc, DoubleSide, MeshBasicMaterial, ReplaceStencilOp } from 'three/webgpu';

type BeerRow = (typeof ALL_BEERS)[number];
const FIVE = ['duvel', 'westmalle-tripel', 'chimay-blue', 'kwak', 'lindemans-kriek'];
const LIGHTS: Record<string, [number, number, number]> = { warm: [0.93, 0.07, 72], white: [0.96, 0.012, 95], neon: [0.74, 0.21, 352] };
const byId = (id: string) => ALL_BEERS.find((b: BeerRow) => b.id === id) as BeerRow;
let beer = byId('duvel');

const stage = document.getElementById('stage') as HTMLElement;
// The shell's ChoiceSpec type has no ribbon field yet; the shell reads it.
const choice = { label: 'Beer', value: beer.id, ribbon: true,
  options: FIVE.map(byId).map(b => ({ value: b.id, label: b.name, size: 1, preview: beerPreview(b.id) })),
  onPick: (v: string) => { setBeer(v); live(); } };
const ui = initPage({ id: 'beer', bar: {
  choice,
  slider: { label: 'Fizz', min: 0, max: 1, step: 0.01, value: 0.65, onInput: (v: number) => { fizzDial = v; live(); } },
  actions: [
    { verb: 'pour', label: 'Pour', key: 'P', onPress: () => {} },
    { verb: 'sip', label: 'Sip', key: 'S', onPress: () => {} },
    { verb: 'clear', key: 'C', onPress: () => {} },
  ],
  settings: [
    { type: 'choice', id: 'light', label: 'Light', value: 'warm', persist: true,
      options: [{ value: 'warm', label: 'Warm' }, { value: 'white', label: 'White' }, { value: 'neon', label: 'Neon' }],
      onPick: (v: string) => { light = v; live(); } },
    { type: 'choice', id: 'foamTime', label: 'Foam time', value: 'fast', persist: true,
      options: [{ value: 'fast', label: 'Fast' }, { value: 'real', label: 'Real' }], onPick: () => {} },
    { type: 'toggle', id: 'cold', label: 'Cold glass', value: true, persist: true, onToggle: (v: boolean) => { coldGlass = v; live(); } },
  ],
  reset: () => {},
  quality: true,
  keys: [['hold', 'pour the beer'], ['drag glass', 'swirl the glass'], ['s', 'take a sip'], ['c', 'clear the glass']],
  help: [['hold + drag up', 'Pop the cap'], ['hold', 'Pour the beer'], ['hold + drag', 'Move the bottle'], ['drag', 'Swirl the glass'], ['move', 'Look around'],
    ['space', 'Pour the beer'], ['P', 'Pour the beer'], ['S', 'Take a sip'], ['C', 'Clear the glass'], ['I', 'About the beer']],
} });
let light: string = ui.setting('light')?.value ?? 'warm';
let coldGlass: boolean = ui.setting('cold')?.value ?? true;

let markReady = () => {};
const glReady = new Promise<void>(r => { markReady = r; });
const loaded = new Promise<void>(r => (document.readyState === 'complete' ? r() : addEventListener('load', () => r(), { once: true })));
playIntro({ ready: Promise.all([loaded, document.fonts.ready, glReady]) });

const canvas = document.createElement('canvas');
stage.prepend(canvas);
const glass = new Vessel(GMAX), bottleV = new Vessel(BMAX);
// True once the renderer stands: a new beer then reframes the camera.
let booted = false;
const bottle = createBottle();
const headView = createHead();
const fizzView = createFizz();
// The glass's silhouette writes 1 to the stencil; the fizz tests for it.
const glassMask = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: DoubleSide,
  stencilWrite: true, stencilRef: 1, stencilFunc: AlwaysStencilFunc, stencilZPass: ReplaceStencilOp }));
glassMask.frustumCulled = false;
glassMask.renderOrder = -5;
let fizzDial = 0.65;
const plumeCard = createPlumeCard();
// The plume's slice spans the bowl, from just under its floor to over its rim.
const box = { xmax: 5, y0: 0, height: 10 };
let stream: ReturnType<typeof createStream> | null = null;
// Until the pour is ported, a check can set a jet by hand.
const jetState: { on: boolean; jet?: Jet } = { on: false };
let plume: ReturnType<typeof createPlume> | null = null, plumeAwake = 0, plumeStir = 0, plumeZ = 0;
function fitPlume() {
  let rmax = 1;
  for (let y = glass.ybot; y < glass.h; y += 0.2) rmax = Math.max(rmax, glass.ri(y));
  Object.assign(box, { xmax: rmax + 0.4, y0: glass.ybot - 0.3, height: glass.h - glass.ybot + 1.8 });
  plumeCard.fit(box.xmax, box.y0, box.height);
  plume?.fit(box.xmax, box.y0, box.height);
  cloud.k.value.set(box.xmax, box.y0, box.height, plume ? 1 : 0);
}
// The glass: the bowl's shell and the solid foot on top, the far wall inside.
const glassMesh = new Mesh(new BufferGeometry()), glassFoot = new Mesh(new BufferGeometry()), glassBack = new Mesh(new BufferGeometry(), farWallMaterial());
// The print and the metal badge sit on the outer wall; the lacing on the inner wall.
const glassPrint = new Mesh(new BufferGeometry()), glassBadge = new Mesh(new BufferGeometry()), glassLace = new Mesh(new BufferGeometry());
glassPrint.scale.set(1.002, 1, 1.002);
glassPrint.renderOrder = 2;
glassBadge.scale.set(1.003, 1, 1.003);
glassBadge.renderOrder = 2.1;
glassLace.renderOrder = 3.5;
let decals: ReturnType<typeof createDecals> | null = null;
let logoG: { ybot: number; h: number; metal?: string | null } | null = null;
for (const m of [glassMesh, glassFoot, glassBack, glassPrint, glassBadge, glassLace]) m.frustumCulled = false;
// The bottle at rest: upright on the bar, right of the glass and a little behind it.
const rest = { x: 11.5, z: -6 };
const bot = { pos: new Vector3(), vol: 0, cap: 330, Lw: -99 };
const look = { sigma: [0, 0, 0] };
function setBeer(id: string) {
  beer = byId(id) ?? byId('duvel');
  const G = glassFor(beer.id, beer.glass as unknown as GlassSizes);
  glass.load(vesselProfile(G.outline, GMAX, G.ybot, () => G.wall));
  loadProfile(glass);
  trace.gh.value = glass.h;
  trace.gyb.value = glass.ybot;
  for (const m of [glassMesh, glassFoot, glassBack]) m.geometry.dispose();
  glassMesh.geometry = shellGeometry(G.outline, glass);
  glassFoot.geometry = footGeometry(G.outline, glass);
  glassBack.geometry = hullGeometry(G.outline, glass);
  glassMask.geometry = glassBack.geometry;
  fizzView.mesh.geometry.dispose();
  fizzView.mesh.geometry = fizzGeometry(glass, !!(beer.glass as { etch?: boolean }).etch);
  fitPlume();
  traceView?.sync(glassMesh, glassFoot);
  wetView?.sync(glassMesh);
  for (const m of [glassPrint, glassLace]) m.geometry.dispose();
  glassPrint.geometry = glassBadge.geometry = new LatheGeometry(G.outline.map(([y, r]) => new Vector2(Math.max(r, 0.001), y)), 160);
  const wallIn: Vector2[] = [];
  for (let y = glass.ybot + 0.05; y < glass.h - 0.05; y += 0.1) wallIn.push(new Vector2(Math.max(glass.ri(y) * 0.995, 0.001), y));
  glassLace.geometry = new LatheGeometry(wallIn, 128);
  logoG = G;
  printLogo();
  const Bs = beer.bottle as unknown as BottleSizes & { kind: string; lab?: number[]; glass: string; paint: string | null; cap: string | null; cl: number };
  const outline = Bs.outline ?? bottleFromSizes(Bs);
  bottleV.load(vesselProfile(outline, BMAX, Bs.kind === 'champ' ? 1.8 : 0.6, ro => (ro < 1.7 ? 0.42 : 0.3)));
  // Pale beers keep the measured colour; amber and dark ones run richer, as they read by eye.
  const rich = 1.05 + 1.7 * smooth(8, 35, beer.ebc ?? 8);
  look.sigma = sigmaFor(beer as { tint?: string; ebc: number }).map(x => x * rich);
  body.sigma.value.fromArray(look.sigma);
  // Pale beers read flat by eye; their view path takes a depth gain.
  body.depthK.value = lerp(1.6, 1.0, smooth(8, 30, beer.ebc ?? 8));
  // Malt colour brings body: a little scatter keeps amber beer from reading as tinted glass.
  body.haze.value = Math.max(beer.haze, 0.16 * smooth(12, 40, beer.ebc ?? 8));
  bottle.shape(outline);
  const bu = bottle.u;
  bu.bh.value = bottleV.h;
  bu.lab.value.fromArray(Bs.lab || [0, 0, 0, 0]);
  bu.tintB.value.fromArray(hexLin(Bs.glass).map(c => Math.min(c * 5, 1)));
  bu.painted.value = Bs.paint ? 1 : 0;
  if (Bs.paint) bu.paint.value.fromArray(hexLin(Bs.paint));
  bu.cap.value.fromArray(hexLin(Bs.cap || '#8A8F94'));
  bu.beerCol.value.fromArray(look.sigma.map(s => Math.exp(-s * 3)));
  head.foamCol.value.fromArray(hexLin(beer.foam));
  head.cell.value = beer.cell;
  drawLabel(beer as unknown as LabelBeer, () => { bottle.labTex.needsUpdate = true; }, () => beer.id);
  // A full bottle, capped.
  bot.cap = Bs.cl * 10;
  bot.vol = bot.cap;
  bot.Lw = tiltLevel(bottleV, bot.vol, 0);
  bottle.u.capOn.value = 1;
  if (booted) { const rc = stage.getBoundingClientRect(); frameCamera(Math.max(rc.width, 1), Math.max(rc.height, 1)); }
}
// The glass's print for the beer on show.
function printLogo() {
  if (!decals || !logoG) return;
  const r = decals.draw(beer, logoG, () => beer.id);
  glassBadge.visible = r.metal;
  decals.u.foamCol.value.fromArray(hexLin(beer.foam));
  decals.u.level.value = glass.ybot - 0.01;
}
setBeer(beer.id);

/* ---------- the glass's pose ---------- */
// The glass frame keeps the glass upright at the origin; the room turns round it.
// At rest the two frames are one; the pour and the swirl move them apart.
const G2W = new Matrix4(), W2G = new Matrix4(), _m1 = new Matrix4(), R_W2G = new Matrix3(), UP = new Vector3(0, 1, 0), GRAV = new Vector3(0, -1, 0);
function updatePose() {
  W2G.copy(G2W).invert();
  R_W2G.setFromMatrix4(W2G);
  GRAV.set(0, -1, 0).applyMatrix3(R_W2G);
  room.g2w.value.copy(G2W);
}
updatePose();

/* ---------- camera ---------- */
// A macro shot: the glass fills most of the frame; the bottle rests out of focus at the right.
const camera = new PerspectiveCamera(25, 1.6, 0.5, 400);
const camBase = { at: new Vector3(), dist: 34, lift: 3.4 };
const orbit = { yaw: 0, pitch: 0, hx: 0, hy: 0 };
const camW = new Vector3(), _t = new Vector3();
let time = 0;
// The camera orbits the glass's axis: a slow drift, plus a lean toward the pointer.
function aimCamera() {
  const drift = reduced() ? 0 : 1;
  const yaw = drift * (0.24 * Math.sin(time * 0.11) + 0.09 * Math.sin(time * 0.23 + 1.0)) + orbit.yaw;
  const pitch = drift * 0.05 * Math.sin(time * 0.17 + 0.4) + orbit.pitch;
  const at = camBase.at, dist = camBase.dist, lift = camBase.lift;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const ex = at.x * 0.3, ez = dist;
  camW.set(c * ex + s * ez, at.y + lift + dist * Math.sin(pitch), -s * ex + c * ez + at.z);
  camera.position.copy(camW);
  camera.up.set(0, 1, 0);
  camera.lookAt(_t.set(c * at.x, at.y + dist * Math.sin(pitch) * 0.3, -s * at.x + at.z));
  camera.updateMatrixWorld();
}
function frameCamera(w: number, h: number) {
  const aspect = w / h, narrow = w < 640, gh = glass.h;
  // The bottle stands close by the glass, a little behind it.
  rest.x = narrow ? 8.6 : 11.5;
  rest.z = narrow ? -9 : -6;
  camBase.at.set(narrow ? 0.6 : 2.6, gh * 0.55, 0);
  aimCamera();
  // The frame always keeps the glass's width, with room for the pour beside it.
  const halfH = Math.max(gh * 0.68, (narrow ? 9.5 : 13.5) / aspect);
  camera.fov = 2 * Math.atan(halfH / camBase.dist) * 180 / Math.PI;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

/* ---------- renderer ---------- */
let renderer: WebGPURenderer, view: ReturnType<typeof createStage>, table: ReturnType<typeof createTable>;
let traceView: ReturnType<typeof createTrace> | null = null;
let wetView: ReturnType<typeof createWetPass> | null = null;
let beerView: ReturnType<typeof createBeer> | null = null;
const wetClock = createWetClock();
// Until the pour is ported, a check can fill the glass by hand.
const fillState: { filled: boolean; level?: number; top?: number; age?: number } = { filled: false };
let dpr = 1;
function resize() {
  const rc = stage.getBoundingClientRect();
  const w = Math.max(1, rc.width), h = Math.max(1, rc.height);
  dpr = pixelRatio(w, h, { maxDpr: 2, budget: 1.4e6 });
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  view.resize(w, h, dpr);
  frameCamera(w, h);
}
// A check can pin the camera to another page's pose.
const camLock: { pos?: number[]; quat?: number[]; fov?: number } = {};
function render() {
  aimCamera();
  if (camLock.pos && camLock.quat) {
    camera.position.fromArray(camLock.pos);
    camera.quaternion.fromArray(camLock.quat);
    if (camLock.fov) { camera.fov = camLock.fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  }
  room.lamp.value.fromArray(oklchLinear(...LIGHTS[light]));
  room.time.value = time;
  grade.time.value = time;
  wet.cold.value = coldGlass ? wetClock.cold : 0;
  wet.wetT.value = wetClock.wetT;
  wet.flow.value = wetClock.move.flow;
  // The beer stands at the hand-set level until the pour is ported.
  const level = fillState.filled && fillState.level ? fillState.level : glass.ybot - 0.01;
  wet.level.value = level;
  body.level.value = level;
  body.clear.value = level;
  if (beerView) beerView.mesh.visible = fillState.filled;
  // The head at a hand-set top until the pour model is ported.
  const thick = fillState.filled && fillState.top ? fillState.top - level : 0;
  headView.mesh.visible = thick > 0.05;
  head.top.value = level + thick;
  head.dome.value = Math.min(0.5, thick * 0.12);
  const age = fillState.age ?? 0;
  head.rock.value = ((beer.rock as unknown as number) || 0.2) * clamp(thick / 2.5) * (0.5 + 0.5 * Math.exp(-age / beer.half));
  head.coarse.value = Math.sqrt(age / beer.half) * 0.6;
  // The fizz: trains while the glass holds beer; wall bubbles, surge and splash wait for the pour.
  fizz.on.value = fillState.filled ? 1 : 0;
  // The stream, while a jet pours.
  if (stream) {
    const on = jetState.on && !!jetState.jet;
    stream.mesh.visible = stream.top.visible = on;
    if (on) {
      const lamp = oklchLinear(...LIGHTS[light]);
      stream.look(look.sigma.map(x => Math.exp(-x * 3.5)), lamp);
      stream.update(jetState.jet!, W2G, R_W2G, GRAV, time);
    }
  }
  fizz.wallT.value = time;
  fizz.fizz.value = fizzDial * beer.fizz;
  fizz.focus.value = camera.position.distanceTo(_t.set(0, glass.h * 0.55, 3));
  fizz.px.value = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(renderer.domElement.height, 1);
  table.fill.value = fillState.filled ? 1 : 0;
  if (decals) decals.u.level.value = level;
  // The table and the bottle live in the room; the glass frame sees them moved.
  table.mesh.matrix.copy(W2G);
  table.mesh.matrixWorldNeedsUpdate = true;
  bot.pos.set(rest.x, 0, rest.z);
  bottle.mesh.matrix.copy(W2G).multiply(_m1.makeTranslation(bot.pos.x, bot.pos.y, bot.pos.z));
  bottle.mesh.matrixWorldNeedsUpdate = true;
  bottle.u.bLevel.value = bot.vol > 0.5 ? bot.pos.y + bot.Lw : -99;
  view.aim(camera, W2G, UP.set(0, 1, 0).applyMatrix3(R_W2G));
  view.render(camera);
}

/* ---------- the plume ---------- */
// The jet is not ported yet: only the etched dimple feeds the plume.
function fluidStep(dt: number) {
  plumeAwake -= dt;
  // An etched glass keeps a thin column of bubbles rising from its dimple.
  // It sways, so the column winds like a small tornado. It does not keep the page awake.
  const level = fillState.filled && fillState.level ? fillState.level : glass.ybot - 0.01;
  const etched = !!(beer.glass as { etch?: boolean }).etch && fillState.filled && level > glass.ybot + 0.5;
  const sat = 1;
  const etch = etched ? { x: 0.22 * Math.sin(time * 1.1) + 0.08 * Math.sin(time * 3.1), y: glass.ybot + 0.3, r: 0.26, rate: 2.1 * sat * (0.4 + fizzDial) / PLUME_PACE } : null;
  if (!plume) return;
  if ((plumeAwake > 0 || etch) && fillState.filled) {
    // The plume runs on a slow clock: it billows at an easy pace (Tom, 2026-11-29).
    plume.step(dt * PLUME_PACE, { level, slope: 0, floor: glass.ybot, time, up: { x: 0, y: 1 }, gas: 0.9 / PLUME_PACE, stir: plumeStir, jet: null, etch });
    plumeStir = 0;
    cloud.tex.value = plume.texture;
  } else if (!fillState.filled) plume.clear();
  cloud.z.value = plumeZ;
  plumeCard.mesh.position.z = plumeZ;
  plumeCard.mesh.rotation.y = Math.atan2(camera.position.x, camera.position.z) * 0.6;
  plumeCard.mesh.visible = fillState.filled;
}

/* ---------- frame loop ---------- */
// Drifting frames run at 30 fps; 60 s after the last input the loop eases to sleep.
let raf = 0, last = 0, lastDraw = 0, visible = true, lastInput = performance.now(), pace = 1, ready = false;
const live = () => { lastInput = performance.now(); wake(); };
function wake() { if (!raf && visible && ready) { last = performance.now(); raf = requestAnimationFrame(frame); } }
function frame(now: number) {
  raf = 0;
  let again = true;
  try {
    if (now - lastDraw < 31) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    lastDraw = now;
    const idle = now - lastInput > 60000;
    pace += ((idle ? 0 : 1) - pace) * ease(dt, 0.6);
    wetClock.step(dt * pace, fillState.filled, reduced());
    fluidStep(dt);
    time += dt * pace * (reduced() ? 0.25 : 1);
    orbit.yaw += (orbit.hx * 0.38 - orbit.yaw) * ease(dt, 0.5);
    orbit.pitch += (orbit.hy * 0.1 - orbit.pitch) * ease(dt, 0.5);
    render();
    again = !(idle && pace < 0.01);
  } finally {
    if (again && visible) raf = requestAnimationFrame(frame);
  }
}

// A mouse hover leans the camera round the glass.
canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const rc = canvas.getBoundingClientRect();
  orbit.hx = clamp((e.clientX - rc.left) / rc.width * 2 - 1, -1, 1);
  orbit.hy = clamp((e.clientY - rc.top) / rc.height * 2 - 1, -1, 1);
  live();
});
canvas.addEventListener('pointerleave', () => { orbit.hx = orbit.hy = 0; live(); });

// The wood maps load at once, behind the intro.
const woodLoad = loadWood();
const studioLoad = new RGBELoader().loadAsync('./tex/studio_small_09_1k.hdr').then(t => { t.mapping = EquirectangularReflectionMapping; return t; });
async function boot() {
  renderer = new WebGPURenderer({ canvas, antialias: false, powerPreference: 'high-performance', forceWebGL: forceGL(location.search, navigator.userAgent) });
  // With no usable context, init() can hang, not throw: it gets eight seconds.
  await Promise.race([renderer.init(), new Promise((_, no) => setTimeout(() => no(new Error('The renderer did not start.')), 8000))]);
  renderer.autoClear = false;
  renderer.toneMapping = NoToneMapping;
  renderer.outputColorSpace = LinearSRGBColorSpace;
  wetView = createWetPass(renderer);
  traceView = createTrace(renderer, wetView.a);
  view = createStage(renderer, traceView, wetView);
  const barEnv = buildBarEnv(renderer);
  const gm = glassMaterials(barEnv, traceView.front.texture, traceView.back.texture, wetView);
  stream = createStream(barEnv);
  glassMesh.material = gm.shell;
  glassFoot.material = gm.solid;
  traceView.use(glassMesh, glassFoot);
  wetView.use(glassMesh);
  // The glass reflects the bar; the metal print reflects Poly Haven's Studio Small 09 (CC0).
  const studioEnv = await studioLoad.then(hdr => { const pm = new PMREMGenerator(renderer) as unknown as { fromEquirectangular(t: Texture): { texture: Texture }; dispose(): void }; const t = pm.fromEquirectangular(hdr).texture; pm.dispose(); hdr.dispose(); return t as Texture; }).catch(() => null);
  decals = createDecals(studioEnv);
  glassPrint.material = decals.print;
  glassBadge.material = decals.badge;
  glassLace.material = decals.lace;
  printLogo();
  beerView = createBeer(renderer, view.behind.texture);
  view.prepasses.push(beerView);
  plume = createPlume(renderer);
  fitPlume();
  cloud.tex.value = plume.texture;
  view.mid.add(glassMask, glassBack, beerView.mesh, fizzView.mesh, plumeCard.mesh, headView.mesh, glassLace, stream.mesh);
  view.top.add(stream.top);
  view.top.add(glassFoot, glassMesh, glassPrint, glassBadge);
  addLights(view.top);
  const wood = await woodLoad;
  table = createTable(wood, buildEnv(renderer));
  view.back.add(table.mesh, bottle.mesh);
  addLights(view.back);
  resize();
  // ?compile logs the time each program takes to build, for the Windows check.
  const log = new URLSearchParams(location.search).has('compile');
  const times: Record<string, number> = {};
  if (log) Object.assign(window, { __beerTimes: times });
  const time = async (name: string, job: () => Promise<unknown>) => { const t0 = performance.now(); times[name] = -1; await job(); times[name] = Math.round(performance.now() - t0); };
  await view.compile(camera, time);
  await time('plume', () => plume!.compile());
  if (log) console.info('beer compile (ms)', (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'WebGPU' : 'WebGL2', JSON.stringify(times), 'boot', Math.round(performance.now()));
  render();
  canvas.classList.add('on');
  booted = true;
  ready = true;
  markReady();
  // The label's font may arrive after the first draw.
  document.fonts.ready.then(() => { drawLabel(beer as unknown as LabelBeer, () => { bottle.labTex.needsUpdate = true; }, () => beer.id); printLogo(); live(); });
  new ResizeObserver(() => { resize(); render(); }).observe(stage);
  onQuality(() => { resize(); render(); });
  whenVisible(stage, (on: boolean) => { visible = on; if (on) wake(); });
  wake();
  // A console hook for checks, as the cauldron's __cauldron.
  Object.assign(window, { __beer: { renderer, trace, glassMesh, glassFoot, glassBack, glassPrint, glassBadge, glassLace, decals, view, render, camera, setBeer, wetClock, fillState, jetState, setJet: (lip: number[], v0: number[], T: number, w0 = 0.8) => { jetState.on = true; jetState.jet = { lip: new Vector3().fromArray(lip), v0: new Vector3().fromArray(v0), T, w0, glug: 0, choke: 0, flow: 1 }; }, wet, wetView, traceView, body, head, camLock, coldGlass: (v: boolean) => { coldGlass = v; } } });
}
try {
  await boot();
} catch (err) {
  console.error(err);
  (stage.querySelector('.fail') as HTMLElement).hidden = false;
  markReady();
}
