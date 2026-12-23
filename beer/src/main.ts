// Beer pour, the TypeScript and WebGPU build: the entry point.
// Plan: docs/plans/beer-ts.md. The scene reads the pour's state each frame.
import { BufferGeometry, EquirectangularReflectionMapping, LatheGeometry, Matrix4, Mesh, PerspectiveCamera, PMREMGenerator, Quaternion, Vector2, Vector3, Vector4, WebGPURenderer,
  NoToneMapping, LinearSRGBColorSpace, AlwaysStencilFunc, DoubleSide, MeshBasicMaterial, ReplaceStencilOp, type Texture } from 'three/webgpu';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { initPage, whenVisible, pixelRatio, onQuality, reduced, onReducedChange, oklchLinear, audioKit } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { BEERS as ALL_BEERS } from '../catalogue.js';
import { beerPreview } from '../tray.js';
import { makeSound } from '../sound.js';
import { makeInfo } from '../info.js';
import { forceGL } from '../../shared/backend.js';
import { Vessel, vesselProfile, hexLin, sigmaFor, GMAX, BMAX } from './sim/vessel.ts';
import { glassFor, bottleFromSizes, type GlassSizes, type BottleSizes } from './sim/shape.ts';
import { clamp, ease, lerp, smooth } from './util.ts';
import { createPour, type PourBeer } from './sim/pour.ts';
import { createWetClock } from './sim/wetclock.ts';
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
import { createDecals } from './scene/decals.ts';
import { createWetPass, wet } from './scene/wetpass.ts';
import { createBeer, body } from './scene/beer.ts';
import { createHead, head } from './scene/head.ts';
import { createFizz, fizz, fizzGeometry } from './scene/fizz.ts';
import { createPlume, createPlumeCard, cloud, PLUME_PACE } from './scene/plume.ts';
import { createStream } from './scene/stream.ts';
import { createCap } from './scene/cap.ts';
import { createStands } from './scene/stand.ts';
import { createRec } from './dev/rec.ts';

type BeerRow = (typeof ALL_BEERS)[number];
const FIVE = ['duvel', 'westmalle-tripel', 'chimay-blue', 'kwak', 'lindemans-kriek'];
const LIGHTS: Record<string, [number, number, number]> = { warm: [0.93, 0.07, 72], white: [0.96, 0.012, 95], neon: [0.74, 0.21, 352] };
const G = 981;
const byId = (id: string) => ALL_BEERS.find((b: BeerRow) => b.id === id) as BeerRow;
let beer = byId('duvel');
let fizzDial = 0.65;

const stage = document.getElementById('stage') as HTMLElement;
// The shell's ChoiceSpec type has no ribbon field yet; the shell reads it.
// Tray names that fit one slot; the full name stays the spoken label.
const SHORT: Record<string, string> = { 'chimay-blue': 'Chimay Blue' };
const choice = { label: 'Beer', value: beer.id, ribbon: true,
  options: FIVE.map(byId).map(b => ({ value: b.id, label: SHORT[b.id] ?? b.name, aria: b.name, size: 1, preview: beerPreview(b.id) })),
  onPick: (v: string) => { setBeer(v); info.set(v); live(); } };
// Glass dev rows: id, label, min, max, step, start value.
// Today's Local rim, Dark room and Soft reflections rows are no-ops at their values; the port leaves them out.
const GLASS_DEV: [string, string, number, number, number, number][] = [
  ['ior', 'Bend (IOR)', 1, 2.5, 0.01, 2],
  ['lens', 'Bowl lens', 0, 6, 0.05, 0.1],
  ['footLens', 'Foot lens', 0, 4, 0.05, 2],
  ['clear', 'See-through', 0, 1, 0.01, 1],
  ['frost', 'Frost', 0, 0.4, 0.005, 0.055],
  ['fresnel', 'Fresnel', 0, 2, 0.02, 0.36],
  ['refl', 'Reflections', 0, 3, 0.05, 1.15],
  ['disp', 'Dispersion', 0, 1, 0.01, 0],
  ['tint', 'Green tint', 0, 1, 0.01, 0.09],
  ['turn', 'Studio turn', -3.14, 3.14, 0.02, 0],
  ['trace', 'Real wall', 0, 1, 0.01, 0.48],
  ['behind', 'Depth behind', 0, 12, 0.1, 9.1],
  ['smooth', 'Wall smoothing', 0.02, 1, 0.01, 0.14],
  ['bump', 'Logo bump', 0, 0.1, 0.002, 0.008],
  ['edge', 'Logo border', 0, 0.2, 0.005, 0.05],
  ['edgeK', 'Border shade', 0, 1, 0.01, 0.12],
];
// Liquid dev rows: 1 keeps the tuned look.
const LIQUID_DEV: [string, string, number, number, number, number][] = [
  ['depth', 'Colour depth', 0.3, 2.5, 0.01, 1],
  ['haze', 'Haze', 0, 4, 0.01, 1],
  ['back', 'Backlight', 0, 3, 0.01, 1],
  ['shim', 'Shimmer', 0, 2, 0.01, 1],
  ['cream', 'Creamy band', 0, 3, 0.01, 1],
  ['side', 'Side darkening', 0, 1.5, 0.01, 1],
];
const glassDev: Record<string, number> = Object.fromEntries([...GLASS_DEV, ...LIQUID_DEV].map(r => [r[0], r[5]]));
// One liquid dev value onto the beer.
function liquidTune(id: string, v: number) {
  glassDev[id] = v;
  const d = glassDev;
  body.liq.value.set(d.back, d.shim, d.cream, d.side);
  body.depthK.value = lerp(1.6, 1.0, smooth(8, 30, beer.ebc ?? 8)) * d.depth;
  body.haze.value = Math.max(beer.haze, 0.16 * smooth(12, 40, beer.ebc ?? 8)) * d.haze;
  live();
}
let glassMat: ReturnType<typeof glassMaterials> | null = null;
// One dev value onto the shell and the solid foot.
function glassTune(id: string, v: number) {
  glassDev[id] = v;
  if (!glassMat) return;
  const { shell, solid } = glassMat, d = glassDev;
  shell.ior = solid.ior = d.ior;
  trace.ior.value = d.ior;
  shell.thickness = d.lens;
  solid.thickness = d.footLens;
  shell.transmission = solid.transmission = d.clear;
  shell.roughness = solid.roughness = d.frost;
  shell.specularIntensity = solid.specularIntensity = d.fresnel;
  shell.envMapIntensity = d.refl;
  solid.envMapIntensity = d.refl * 0.89;
  shell.dispersion = solid.dispersion = d.disp;
  // Tint 0 is clear glass; tint 1 is a green bottle-glass cast.
  shell.attenuationDistance = 0.9 / Math.max(d.tint, 0.01);
  solid.attenuationDistance = 4 / Math.max(d.tint, 0.01);
  shell.envMapRotation.y = solid.envMapRotation.y = d.turn;
  trace.on.value = d.trace;
  trace.behind.value = d.behind;
  trace.ds.value = d.smooth;
  if (decals) { decals.u.bump.value = d.bump; decals.u.edge.value = d.edge; decals.u.edgeK.value = d.edgeK; }
  live();
}
const ui = initPage({ id: 'beer', bar: {
  choice,
  slider: { label: 'Fizz', min: 0, max: 1, step: 0.01, value: fizzDial, onInput: (v: number) => { fizzDial = v; pour.s.fizz = v; live(); } },
  actions: [
    { verb: 'pour', label: 'Pour', key: 'P', onPress: () => { pour.pourKey(); live(); } },
    { verb: 'sip', label: 'Sip', key: 'S', onPress: () => { pour.sipNow(); live(); } },
    { verb: 'clear', key: 'C', onPress: () => { clearGlass(); live(); } },
  ],
  settings: [
    { type: 'choice', id: 'light', label: 'Light', value: 'warm', persist: true,
      options: [{ value: 'warm', label: 'Warm' }, { value: 'white', label: 'White' }, { value: 'neon', label: 'Neon' }],
      onPick: (v: string) => { light = v; live(); } },
    { type: 'choice', id: 'foamTime', label: 'Foam time', value: 'fast', persist: true,
      options: [{ value: 'fast', label: 'Fast' }, { value: 'real', label: 'Real' }], onPick: (v: string) => { pour.s.foamTime = v; live(); } },
    { type: 'toggle', id: 'cold', label: 'Cold glass', value: true, persist: true, onToggle: (v: boolean) => { coldGlass = v; live(); } },
  ],
  reset: () => { clearGlass(); live(); },
  quality: true,
  keys: [['hold', 'pour the beer'], ['drag glass', 'swirl the glass'], ['s', 'take a sip'], ['c', 'clear the glass']],
  help: [['hold + drag up', 'Pop the cap'], ['hold', 'Pour the beer'], ['hold + drag', 'Move the bottle'], ['drag', 'Swirl the glass'], ['move', 'Look around'],
    ['space', 'Pour the beer'], ['P', 'Pour the beer'], ['S', 'Take a sip'], ['C', 'Clear the glass'], ['I', 'About the beer']],
  // Glass tuning rows; only ?dev shows them.
  dev: [
    ...GLASS_DEV.map(([id, label, min, max, step, value]) => ({ type: 'slider' as const, id, group: 'Glass', label, min, max, step, value, onInput: (v: number) => glassTune(id, v) })),
    ...LIQUID_DEV.map(([id, label, min, max, step, value]) => ({ type: 'slider' as const, id, group: 'Liquid', label, min, max, step, value, onInput: (v: number) => liquidTune(id, v) })),
    { type: 'button' as const, id: 'gcopy', group: 'Glass', label: 'Values', text: 'Copy', onClick: () => navigator.clipboard?.writeText(JSON.stringify(glassDev)) },
  ],
} });
let light: string = ui.setting('light')?.value ?? 'warm';
let coldGlass: boolean = ui.setting('cold')?.value ?? true;

// Sound: muted by default; Space and the action keys wake it.
const kit = audioKit({ keys: new Set([' ', 'p', 'P', 's', 'S', 'c', 'C']), sleepMs: 1500 });
const snd = makeSound(kit);

let markReady = () => {};
const glReady = new Promise<void>(r => { markReady = r; });
const loaded = new Promise<void>(r => (document.readyState === 'complete' ? r() : addEventListener('load', () => r(), { once: true })));
playIntro({ ready: Promise.all([loaded, document.fonts.ready, glReady]) });

const canvas = document.createElement('canvas');
stage.prepend(canvas);
const glass = new Vessel(GMAX), bottleV = new Vessel(BMAX);
const pour = createPour(glass, bottleV, snd);
pour.s.fizz = fizzDial;
pour.s.foamTime = ui.setting('foamTime')?.value ?? 'fast';
const { fill, fx, bot, opener, swirl, pose, rest, G2W, W2G, R_W2G, GRAV } = pour;
const wetClock = createWetClock();
// True once the renderer stands: a new beer then reframes the camera.
let booted = false;

/* ---------- meshes ---------- */
const bottle = createBottle();
const headView = createHead();
const fizzView = createFizz();
const plumeCard = createPlumeCard();
// The glass's silhouette writes 1 to the stencil; the fizz and the plume test for it.
const glassMask = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: DoubleSide,
  stencilWrite: true, stencilRef: 1, stencilFunc: AlwaysStencilFunc, stencilZPass: ReplaceStencilOp }));
glassMask.renderOrder = -5;
// The glass: the bowl's shell and the solid foot on top, the far wall inside.
const glassMesh = new Mesh(new BufferGeometry()), glassFoot = new Mesh(new BufferGeometry()), glassBack = new Mesh(new BufferGeometry(), farWallMaterial());
// The print and the metal badge sit on the outer wall; the lacing on the inner wall.
const glassPrint = new Mesh(new BufferGeometry()), glassBadge = new Mesh(new BufferGeometry()), glassLace = new Mesh(new BufferGeometry());
glassPrint.scale.set(1.002, 1, 1.002);
glassPrint.renderOrder = 2;
glassBadge.scale.set(1.003, 1, 1.003);
glassBadge.renderOrder = 2.1;
glassLace.renderOrder = 3.5;
for (const m of [glassMask, glassMesh, glassFoot, glassBack, glassPrint, glassBadge, glassLace]) m.frustumCulled = false;
let decals: ReturnType<typeof createDecals> | null = null;
let stream: ReturnType<typeof createStream> | null = null;
let cap: ReturnType<typeof createCap> | null = null;
let logoG: { ybot: number; h: number; metal?: string | null } | null = null;
let stands: ReturnType<typeof createStands> | null = null;

/* ---------- the plume ---------- */
// The plume's slice spans the bowl, from just under its floor to over its rim.
const box = { xmax: 5, y0: 0, height: 10 };
let plume: ReturnType<typeof createPlume> | null = null, plumeAwake = 0, plumeStir = 0, plumeZ = 0;
function fitPlume() {
  let rmax = 1;
  for (let y = glass.ybot; y < glass.h; y += 0.2) rmax = Math.max(rmax, glass.ri(y));
  Object.assign(box, { xmax: rmax + 0.4, y0: glass.ybot - 0.3, height: glass.h - glass.ybot + 1.8 });
  plumeCard.fit(box.xmax, box.y0, box.height);
  plume?.fit(box.xmax, box.y0, box.height);
  cloud.k.value.set(box.xmax, box.y0, box.height, plume ? 1 : 0);
}
const _jv = new Vector3();
function fluidStep(dt: number) {
  const jetOn = bot.q > 0.4 && bot.landed;
  // The plume runs on while its gas clears.
  if (jetOn || pour.swirlLively()) plumeAwake = 30;
  plumeAwake -= dt;
  // An etched glass keeps a thin column of bubbles rising from its dimple.
  // It sways, so the column winds like a small tornado. It does not keep the page awake.
  const sat = pour.model.saturation(beer as unknown as PourBeer);
  const etch = (beer.glass as { etch?: boolean }).etch && fill.vol > 20 && sat > 0.05
    ? { x: 0.22 * Math.sin(time * 1.1) + 0.08 * Math.sin(time * 3.1), y: glass.ybot + 0.3, r: 0.26, rate: 2.1 * sat * (0.4 + fizzDial) / PLUME_PACE } : null;
  if (plume && (plumeAwake > 0 || etch) && fill.vol > 0.5) {
    const slope = fill.slope + swirl.sx, T = bot.T;
    _jv.copy(bot.v0).applyMatrix3(R_W2G);
    // The plume runs on a slow clock: it billows at an easy pace (Tom, 2026-11-29).
    plume.step(dt * PLUME_PACE, { level: fill.level, slope, floor: glass.ybot, time, up: { x: -GRAV.x, y: -GRAV.y }, gas: 0.9 / PLUME_PACE * (1 - 0.6 * clamp(pose.tilt / 0.45)), stir: plumeStir,
      jet: jetOn ? { x: bot.aimG.x, y: fill.level + slope * bot.aimG.x - 0.4, r: Math.max(bot.w0 * 0.42, 0.26), len: 2.4, vx: (_jv.x + GRAV.x * G * T) * 0.22, vy: (_jv.y + GRAV.y * G * T) * 0.22 } : null, etch });
    plumeStir = 0;
    cloud.tex.value = plume.texture;
  } else if (plume && fill.vol <= 0.5) plume.clear();
  // The plane follows the jet while it pours, then stays where it was.
  if (jetOn) plumeZ += (clamp(bot.aimG.z, -1.5, 1.5) - plumeZ) * ease(dt, 0.4);
  cloud.z.value = plumeZ;
  plumeCard.mesh.position.z = plumeZ;
  plumeCard.mesh.rotation.y = Math.atan2(camera.position.x, camera.position.z) * 0.6;
  plumeCard.mesh.visible = fill.vol > 0.5;
}

/* ---------- beer ---------- */
const look = { sigma: [0, 0, 0], tint: [1, 0.8, 0.4] };
function setBeer(id: string) {
  beer = byId(id) ?? byId('duvel');
  const G0 = glassFor(beer.id, beer.glass as unknown as GlassSizes);
  glass.load(vesselProfile(G0.outline, GMAX, G0.ybot, () => G0.wall));
  loadProfile(glass);
  trace.gh.value = glass.h;
  trace.gyb.value = glass.ybot;
  for (const m of [glassMesh, glassFoot, glassBack]) m.geometry.dispose();
  glassMesh.geometry = shellGeometry(G0.outline, glass);
  glassFoot.geometry = footGeometry(G0.outline, glass);
  glassBack.geometry = hullGeometry(G0.outline, glass);
  glassMask.geometry = glassBack.geometry;
  fizzView.mesh.geometry.dispose();
  fizzView.mesh.geometry = fizzGeometry(glass, !!(beer.glass as { etch?: boolean }).etch);
  fitPlume();
  traceView?.sync(glassMesh, glassFoot);
  wetView?.sync(glassMesh);
  for (const m of [glassPrint, glassLace]) m.geometry.dispose();
  glassPrint.geometry = glassBadge.geometry = new LatheGeometry(G0.outline.map(([y, r]) => new Vector2(Math.max(r, 0.001), y)), 160);
  const wallIn: Vector2[] = [];
  for (let y = glass.ybot + 0.05; y < glass.h - 0.05; y += 0.1) wallIn.push(new Vector2(Math.max(glass.ri(y) * 0.995, 0.001), y));
  glassLace.geometry = new LatheGeometry(wallIn, 128);
  logoG = G0;
  printLogo();
  for (const st of stands ?? []) st.visible = !!G0.stand;
  const Bs = beer.bottle as unknown as BottleSizes & { kind: string; lab?: number[]; glass: string; paint: string | null; cap: string | null; cl: number };
  const outline = Bs.outline ?? bottleFromSizes(Bs);
  bottleV.load(vesselProfile(outline, BMAX, Bs.kind === 'champ' ? 1.8 : 0.6, ro => (ro < 1.7 ? 0.42 : 0.3)));
  // Pale beers keep the measured colour; amber and dark ones run richer, as they read by eye.
  const rich = 1.05 + 1.7 * smooth(8, 35, beer.ebc ?? 8);
  look.sigma = sigmaFor(beer as { tint?: string; ebc: number }).map(x => x * rich);
  // A finger of this beer, as light sees it.
  look.tint = look.sigma.map(x => Math.exp(-x * 3.5));
  body.sigma.value.fromArray(look.sigma);
  // Pale beers read flat by eye; their view path takes a depth gain.
  body.depthK.value = lerp(1.6, 1.0, smooth(8, 30, beer.ebc ?? 8)) * (glassDev.depth ?? 1);
  // Malt colour brings body: a little scatter keeps amber beer from reading as tinted glass.
  body.haze.value = Math.max(beer.haze, 0.16 * smooth(12, 40, beer.ebc ?? 8)) * (glassDev.haze ?? 1);
  bottle.shape(outline);
  const bu = bottle.u;
  bu.bh.value = bottleV.h;
  bu.lab.value.fromArray(Bs.lab || [0, 0, 0, 0]);
  bu.tintB.value.fromArray(hexLin(Bs.glass).map(c => Math.min(c * 5, 1)));
  bu.painted.value = Bs.paint ? 1 : 0;
  if (Bs.paint) bu.paint.value.fromArray(hexLin(Bs.paint));
  bu.cap.value.fromArray(hexLin(Bs.cap || '#8A8F94'));
  bu.beerCol.value.fromArray(look.sigma.map(s => Math.exp(-s * 3)));
  // The crown cap sized to the bottle's mouth, in the beer's cap colour.
  cap?.fit(bottleV.ro(bottleV.h - 0.3), hexLin(Bs.cap || '#8A8F94'));
  head.foamCol.value.fromArray(hexLin(beer.foam));
  head.cell.value = beer.cell;
  drawLabel(beer as unknown as LabelBeer, () => { bottle.labTex.needsUpdate = true; }, () => beer.id);
  if (booted) { const rc = stage.getBoundingClientRect(); frameCamera(Math.max(rc.width, 1), Math.max(rc.height, 1)); }
  pour.reset(beer as unknown as PourBeer);
  plume?.clear();
  wetClock.reset();
}
// The glass's print for the beer on show.
function printLogo() {
  if (!decals || !logoG) return;
  const r = decals.draw(beer, logoG, () => beer.id);
  glassBadge.visible = r.metal;
  decals.u.foamCol.value.fromArray(hexLin(beer.foam));
}
function clearGlass() { pour.clear(); plume?.clear(); wetClock.reset(); }
setBeer(beer.id);

/* ---------- camera ---------- */
// A macro shot: the glass fills most of the frame; the bottle rests out of focus at the right.
const camera = new PerspectiveCamera(25, 1.6, 0.5, 400);
const camBase = { at: new Vector3(), dist: 34, lift: 3.4 };
const orbit = { yaw: 0, pitch: 0, hx: 0, hy: 0 };
const camW = new Vector3(), _t = new Vector3(), _ca = new Vector3(), _cb = new Vector3();
let time = 0;
// The camera orbits the glass's axis: a slow drift, plus a lean toward the pointer.
function aimCamera() {
  const drift = reduced() ? 0 : 1;
  const yaw = drift * (0.24 * Math.sin(time * 0.11) + 0.09 * Math.sin(time * 0.23 + 1.0)) + orbit.yaw;
  const pitch = drift * 0.05 * Math.sin(time * 0.17 + 0.4) + orbit.pitch;
  // While the cap comes off, the camera rises and moves in on the bottle's neck.
  const k = smooth(0, 1, opener.hold);
  const at = _ca.copy(camBase.at).lerp(_cb.set(0.4, bottleV.h - 3, 0.6), k);
  const dist = camBase.dist - 6 * k, lift = camBase.lift + 5 * k;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const ex = at.x * 0.3, ez = dist;
  // The room-frame camera, moved into the glass frame.
  camW.set(c * ex + s * ez, at.y + lift + dist * Math.sin(pitch), -s * ex + c * ez + at.z);
  camera.position.copy(camW).applyMatrix4(W2G);
  camera.up.set(0, 1, 0).applyMatrix3(R_W2G);
  camera.lookAt(_t.set(c * at.x, at.y + dist * Math.sin(pitch) * 0.3, -s * at.x + at.z).applyMatrix4(W2G));
  camera.updateMatrixWorld();
}
function frameCamera(w: number, h: number) {
  const aspect = w / h, narrow = w < 640, gh = glass.h;
  camBase.at.set(narrow ? 0.6 : 2.6, gh * 0.55, 0);
  aimCamera();
  // The frame always keeps the glass's width, with room for the pour beside it.
  const halfH = Math.max(gh * 0.68, (narrow ? 9.5 : 13.5) / aspect);
  camera.fov = 2 * Math.atan(halfH / camBase.dist) * 180 / Math.PI;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  // The bottle stands close by the glass, a little behind it.
  rest.x = narrow ? 8.6 : 11.5;
  rest.z = narrow ? -9 : -6;
}

/* ---------- renderer ---------- */
let renderer: WebGPURenderer, view: ReturnType<typeof createStage>, table: ReturnType<typeof createTable>;
let traceView: ReturnType<typeof createTrace> | null = null;
let wetView: ReturnType<typeof createWetPass> | null = null;
let beerView: ReturnType<typeof createBeer> | null = null;
let dpr = 1;
// The slow-frame step (docs/standards/code.md): the scene is bound by its pixel count.
// After 4 s, frames slower than 1/38 s for 2 s drop one rung: High to Standard, Standard to 1.
// Only moving frames count; it never steps back up, and it never writes the Quality setting.
const slow = { low: false, avg: 1 / 60, over: 0, t0: performance.now() };
function slowStep(now: number, dt: number) {
  if (slow.low || !lively() || now - slow.t0 < 4000) return;
  slow.avg += (dt - slow.avg) * 0.1;
  slow.over = slow.avg > 1 / 38 ? slow.over + dt : 0;
  if (slow.over > 2) { slow.low = true; resize(); render(); }
}
function resize() {
  const rc = stage.getBoundingClientRect();
  const w = Math.max(1, rc.width), h = Math.max(1, rc.height);
  dpr = pixelRatio(w, h, { maxDpr: 2, budget: 1.4e6, low: slow.low });
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  view.resize(w, h, dpr);
  frameCamera(w, h);
}
// A check can pin the camera to another page's pose.
const camLock: { pos?: number[]; quat?: number[]; fov?: number } = {};
const _m1 = new Matrix4(), _m2 = new Matrix4(), UP = new Vector3(), _cv = new Vector3();
function render() {
  aimCamera();
  if (camLock.pos && camLock.quat) {
    camera.position.fromArray(camLock.pos);
    camera.quaternion.fromArray(camLock.quat);
    if (camLock.fov) { camera.fov = camLock.fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  }
  const lamp = oklchLinear(...LIGHTS[light]);
  room.lamp.value.fromArray(lamp);
  room.time.value = time;
  room.g2w.value.copy(G2W);
  grade.time.value = time;
  const level = fill.vol > 0.5 ? fill.level : glass.ybot - 0.01;
  body.level.value = level;
  body.slope.value.set(fill.slope + swirl.sx, swirl.sz);
  body.surge.value = fx.surge;
  body.clear.value = glass.ybot + pour.model.clearFront() * (fill.level - glass.ybot);
  if (beerView) beerView.mesh.visible = fill.vol > 0.5;
  // The head: its dome, the jet's crater, its rock and its coarsening with age.
  const thick = fill.foam > 0.5 ? fill.top - fill.level : 0;
  headView.mesh.visible = thick > 0.05;
  head.top.value = fill.top;
  head.dome.value = Math.min(0.5, thick * 0.12) + fill.crown;
  head.hit.value.set(bot.aimG.x, bot.aimG.z, clamp(bot.q / 30) * clamp(thick / 0.6));
  head.mound.value = fx.mound;
  head.swirl.value.set(swirl.sx, swirl.sz);
  const rock = (typeof beer.rock === 'number' ? beer.rock : 0) || 0.2;
  head.rock.value = rock * clamp(thick / 2.5) * (0.5 + 0.5 * Math.exp(-fill.age / beer.half));
  head.coarse.value = Math.sqrt(fill.age / beer.half) * 0.6;
  // The fizz: the trains thin out as the beer goes flat.
  fizz.on.value = fill.vol > 1 ? 1 : 0;
  fizz.wall.value = fx.wall;
  fizz.splash.value.set(bot.aimG.x, bot.aimG.y, bot.aimG.z, clamp((bot.q - 2) / 20));
  fizz.wallT.value = fx.wallT;
  fizz.fizz.value = fizzDial * beer.fizz * (0.35 + 0.65 * pour.model.saturation(beer as unknown as PourBeer));
  fizz.focus.value = camera.position.distanceTo(_t.set(0, glass.h * 0.55, 3));
  fizz.px.value = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(renderer.domElement.height, 1);
  // The cold glass, the lacing.
  wet.cold.value = coldGlass ? wetClock.cold : 0;
  wet.wetT.value = wetClock.wetT;
  wet.flow.value = wetClock.move.flow;
  wet.level.value = level;
  if (decals) {
    decals.u.level.value = level;
    for (let i = 0; i < 6; i++) { const l = pour.laces[i]; (decals.u.lace.array[i] as Vector4).set(l ? l.h : 0, l ? l.s : 0, l ? l.age : 0, l ? l.seed : 0); }
  }
  // The bottle and the table live in the room; the glass frame sees them moved.
  table.mesh.matrix.copy(W2G);
  table.mesh.matrixWorldNeedsUpdate = true;
  table.fill.value = fill.vol > 0.5 ? 1 : 0;
  // Contact shade under the bottle: it fades and spreads as the bottle lifts and tips.
  {
    const c0 = table.contacts.array[0] as Vector4, c1 = table.contacts.array[1] as Vector4;
    _cv.copy(bot.pos).applyMatrix4(W2G);
    c0.set(_cv.x, _cv.z, bottleV.ro(0.6), Math.exp(-Math.max(bot.pos.y, 0) / 1.5) * Math.max(0, Math.cos(bot.th)));
    // The cap shades the bar once it lies there; in the air its shade grows as it falls.
    const fl = opener.fly;
    if (fl && cap) { _cv.copy(fl.p).applyMatrix4(W2G); c1.set(_cv.x, _cv.z, bottleV.ro(bottleV.h - 0.3) + 0.15, Math.exp(-Math.max(fl.p.y - 0.3, 0) / 2.5)); } else c1.w = 0;
  }
  bottle.place(_m1.copy(W2G).multiply(_m2.makeTranslation(bot.pos.x, bot.pos.y, bot.pos.z)).multiply(new Matrix4().makeRotationZ(bot.th)));
  const k = bot.focus;
  // The out-of-focus bottle fades as the sharp one comes in.
  bottle.mesh.visible = k < 0.999;
  bottle.u.alpha.value = 1 - k;
  bottle.u.alphaFront.value = k;
  bottle.sharp.visible = bottle.front.visible = k > 0.001;
  bottle.u.bLevel.value = bot.vol > 0.5 ? bot.pos.y + bot.Lw : -99;
  // The cap and the opener ride on the sharp bottle while it swaps in; the painted cap shows otherwise.
  const showCap = opener.capped && bottle.front.visible && opener.swap > 0.5;
  bottle.u.capOn.value = opener.capped && !showCap ? 1 : 0;
  cap?.place(opener, bottleV.h, showCap, W2G, camera.quaternion, time);
  // The stream, while the jet pours.
  if (stream) {
    stream.mesh.visible = stream.top.visible = bot.q > 0.4;
    if (stream.mesh.visible) {
      stream.look(look.tint, lamp);
      stream.update({ lip: bot.jet, v0: bot.v0, T: bot.T, w0: bot.w0, glug: bot.glug, choke: bot.choke, flow: pour.pour.flow }, W2G, R_W2G, GRAV, time);
    }
  }
  // Where the jet meets the inner wall above the beer, a sheet runs down to it.
  if (decals) {
    const a = bot.aimG, top = fill.vol > 0.5 ? fill.top + fill.crown : glass.ybot;
    const onWall = bot.landed && bot.q > 0.4 && a.y > top + 0.25;
    const S = decals.u.sheet.value;
    if (onWall) S.set(Math.atan2(a.x, a.z), a.y, Math.max(bot.w0 * 0.55, 0.25), S.w);
    S.w += ((onWall ? Math.min(pour.pour.flow * 2, 1) : 0) - S.w) * 0.15;
    decals.u.beerTint.value.fromArray(look.tint);
  }
  view.aim(camera, W2G, UP.set(0, 1, 0).applyMatrix3(R_W2G));
  view.render(camera);
}

/* ---------- frame loop ---------- */
// Lively frames run at full rate; drifting frames (fizz, a settling head) at 30 fps.
// 60 s after the last input the fizz eases to a stop over 2 s, and the loop sleeps.
let rec: ReturnType<typeof createRec> | null = null;
let raf = 0, last = 0, lastDraw = 0, visible = true, lastInput = performance.now(), pace = 1, ready = false;
const live = () => { lastInput = performance.now(); wake(); };
function wake() { if (!raf && visible && ready) { last = performance.now(); raf = requestAnimationFrame(frame); } }
const lively = () => pour.lively() || plumeAwake > 0;
const _cq = new Quaternion(), _cs = new Vector3(), _cp = new Vector3(), _cm = new Matrix4();
// Where the cap sits in the room, for the pop.
const capAt = () => {
  cap!.cap.updateWorldMatrix(true, false);
  _cm.copy(G2W).multiply(cap!.cap.matrixWorld).decompose(_cp, _cq, _cs);
  return { p: _cp, q: _cq };
};
function frame(now: number) {
  raf = 0;
  let again = true;
  try {
    if (!lively() && now - lastDraw < 31) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    lastDraw = now;
    const idle = now - lastInput > 60000 && !lively();
    pace += ((idle ? 0 : 1) - pace) * ease(dt, 0.6);
    const wasCapped = opener.capped;
    pour.step(dt, pace, capAt);
    // A drag that goes on after the pop moves the bottle, from here.
    if (wasCapped && !opener.capped && ptr && ptr.cy !== undefined) { ptr.x = ptr.cx!; ptr.y = ptr.cy; }
    wetClock.step(dt * pace, fill.vol > 1, reduced());
    fluidStep(dt);
    time += dt * pace * (reduced() ? 0.25 : 1);
    // The lean follows the pointer, eased.
    orbit.yaw += (orbit.hx * 0.38 - orbit.yaw) * ease(dt, 0.5);
    orbit.pitch += (orbit.hy * 0.1 - orbit.pitch) * ease(dt, 0.5);
    slowStep(now, dt);
    render();
    rec?.tick();
    // Fizz ticks follow the head: a fresh head crackles, an old one whispers.
    const headFizz = fill.vol > 1 ? (fill.foam > 0.5 ? 3 + 22 * Math.exp(-fill.age / (beer.half * 0.6)) : 1.5) * (0.3 + fizzDial * beer.fizz) : 0;
    snd.update(dt, { flow: clamp(pour.pour.flow), fill: clamp((fill.vol + fill.foam) / Math.max(fill.cap, 1)), air: clamp(1 - bot.vol / Math.max(bot.cap, 1)),
      fizz: (headFizz + 18 * clamp(pour.pour.flow)) * pace, awake: true });
    again = !(idle && pace < 0.01);
    if (!again) { snd.update(0, { awake: false }); kit.rest(); }
  } finally {
    if (again && visible) raf = requestAnimationFrame(frame);
  }
}

/* ---------- pointer ---------- */
// Is the pointer over the glass's bowl? Project its box to the screen.
const _v = new Vector3();
function onGlass(e: PointerEvent) {
  const rc = canvas.getBoundingClientRect();
  const px = (e.clientX - rc.left) / rc.width * 2 - 1, py = 1 - (e.clientY - rc.top) / rc.height * 2;
  const R = glass.ro(glass.h * 0.6) + 1.5;
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (const [x, y] of [[-R, glass.ybot - 1], [R, glass.ybot - 1], [-R, glass.h + 3], [R, glass.h + 3]]) {
    _v.set(x, y, 0).project(camera);
    x0 = Math.min(x0, _v.x); x1 = Math.max(x1, _v.x); y0 = Math.min(y0, _v.y); y1 = Math.max(y1, _v.y);
  }
  return px > x0 && px < x1 && py > y0 && py < y1;
}
let ptr: null | { id: number; x: number; y: number; t: number; moved: number; swirl: boolean; cx?: number; cy?: number } = null;
function down(e: PointerEvent) {
  if (ptr || e.button > 0) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* A synthetic pointer has no capture. */ }
  ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, swirl: false };
  if (fill.vol > 5 && bot.lift < 0.05 && pose.tilt < 0.02 && onGlass(e)) {
    ptr.swirl = true;
    swirl.on = true;
    stage.classList.add('pour');
    live();
    return;
  }
  pour.readyPour();
  pour.pour.hx = pour.pour.hy = 0;
  pour.pour.on = true;
  stage.classList.add('pour');
  live();
}
function up(e?: PointerEvent) {
  if (!ptr || (e && e.pointerId !== ptr.id)) return;
  const was = ptr.swirl ? ptr : null;
  ptr = null;
  if (was) {
    swirl.on = false; stage.classList.remove('pour');
    // A tap on the glass rings it and frees a burst of bubbles.
    if (e && e.type === 'pointerup' && was.moved < 8 && performance.now() - was.t < 260) {
      snd.ring(clamp((fill.vol + fill.foam * 0.3) / Math.max(fill.cap, 1)));
      pour.model.agitate(0.012); plumeStir = 0.12; plumeAwake = 30;
    }
    live(); return;
  }
  pour.pour.on = false;
  stage.classList.remove('pour');
  live();
}
canvas.addEventListener('pointerdown', down);
// A mouse hover leans the camera round the glass.
canvas.addEventListener('pointermove', e => {
  if (ptr && e.pointerId === ptr.id) {
    ptr.moved = Math.max(ptr.moved, Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y));
    const cm = 2 * camBase.dist * Math.tan(camera.fov * Math.PI / 360) / Math.max(canvas.clientHeight, 1);
    if (ptr.swirl) {
      // Screen pixels to table cm at the glass; up the screen is away from the viewer.
      const dx = (e.clientX - ptr.x) * cm, dz = (e.clientY - ptr.y) * cm * 1.6;
      const m = Math.hypot(dx, dz), f = m > 3.2 ? 3.2 / m : 1;
      swirl.tx = dx * f; swirl.tz = dz * f;
      live();
    } else if (opener.capped) {
      // While capped, a drag up levers the opener.
      ptr.cx = e.clientX; ptr.cy = e.clientY;
      if (bot.lift >= 0.42 - 0.02) opener.target = clamp((ptr.y - e.clientY) / 110, 0, 1);
      live();
    } else {
      // Dragging moves the bottle: sideways along the rim, up for a longer drop.
      pour.pour.hx = clamp((e.clientX - ptr.x) * cm, -4, 4);
      pour.pour.hy = clamp((ptr.y - e.clientY) * cm, -0.5, 4);
    }
  }
  if (e.pointerType !== 'mouse') return;
  const rc = canvas.getBoundingClientRect();
  orbit.hx = clamp((e.clientX - rc.left) / rc.width * 2 - 1, -1, 1);
  orbit.hy = clamp((e.clientY - rc.top) / rc.height * 2 - 1, -1, 1);
  live();
});
canvas.addEventListener('pointerleave', () => { orbit.hx = orbit.hy = 0; live(); });
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('lostpointercapture', up);
stage.addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat) return;
  e.preventDefault();
  pour.readyPour();
  pour.pour.hx = pour.pour.hy = 0;
  pour.pour.on = true;
  if (opener.capped) opener.key = true;
  live();
});
stage.addEventListener('keyup', e => { if (e.code === 'Space') { pour.pour.on = false; opener.key = false; live(); } });
// I: the beer's card, then its article (after Star Chart); Escape closes it.
const info = makeInfo(stage);
info.set(beer.id);
// It listens on the document: the stage rarely holds focus.
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || (e.target as Element | null)?.closest?.('input, textarea, select')) return;
  if (e.key === 'i' || e.key === 'I') { e.preventDefault(); info.key(); }
  else if (e.key === 'Escape' && info.close()) e.preventDefault();
});

/* ---------- boot ---------- */
// The wood maps and the studio load at once, behind the intro.
const woodLoad = loadWood();
const studioLoad = new RGBELoader().loadAsync('./tex/studio_small_09_1k.hdr').then(t => { t.mapping = EquirectangularReflectionMapping; return t; });
async function boot() {
  renderer = new WebGPURenderer({ canvas, antialias: false, powerPreference: 'high-performance', forceWebGL: forceGL(location.search, navigator.userAgent) });
  // A reload must free the GPU at once: the next page's init waits for it.
  addEventListener('pagehide', () => renderer.dispose(), { once: true });
  // With no usable context, init() can hang, not throw: it gets 20 seconds.
  // A GPU still held by the last page can take over 8 seconds to free.
  const tInit = performance.now();
  await Promise.race([renderer.init(), new Promise((_, no) => setTimeout(() => no(new Error('The renderer did not start.')), 20000))]);
  const initMs = Math.round(performance.now() - tInit);
  renderer.autoClear = false;
  renderer.toneMapping = NoToneMapping;
  renderer.outputColorSpace = LinearSRGBColorSpace;
  wetView = createWetPass(renderer);
  traceView = createTrace(renderer, wetView.a);
  view = createStage(renderer, traceView, wetView);
  const barEnv = buildBarEnv(renderer);
  const gm = glassMaterials(barEnv, traceView.front.texture, traceView.back.texture, wetView);
  glassMat = gm;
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
  cap = createCap(studioEnv ?? barEnv);
  // The stand's wood reflects the studio, as today's.
  stands = createStands(studioEnv ?? barEnv);
  for (const st of stands) st.visible = !!(logoG as { stand?: unknown } | null)?.stand;
  bottle.front.add(cap.hinge, cap.opener);
  const Bs = beer.bottle as unknown as { cap: string | null };
  cap.fit(bottleV.ro(bottleV.h - 0.3), hexLin(Bs.cap || '#8A8F94'));
  printLogo();
  // The beer refracts the room with the lifted bottle in it.
  beerView = createBeer(renderer, view.blur.texture);
  view.prepasses.push(beerView);
  plume = createPlume(renderer);
  fitPlume();
  cloud.tex.value = plume.texture;
  view.mid.add(stands[0], glassMask, glassBack, beerView.mesh, fizzView.mesh, plumeCard.mesh, headView.mesh, glassLace, stream.mesh);
  addLights(view.mid);
  view.top.add(glassFoot, glassMesh, glassPrint, glassBadge, bottle.front, stream.top, cap.fly, cap.mist, stands[1]);
  addLights(view.top);
  const wood = await woodLoad;
  table = createTable(wood, buildEnv(renderer));
  view.back.add(table.mesh, bottle.mesh);
  addLights(view.back);
  view.sharp.add(bottle.sharp);
  addLights(view.sharp);
  resize();
  // Everything that starts hidden shows for the warm-up, so its program compiles now.
  // The stands stay out: an opaque stand in the warm-up breaks the shell's refraction.
  const warm = [beerView.mesh, headView.mesh, fizzView.mesh, plumeCard.mesh, glassLace, glassPrint, bottle.sharp, bottle.front, stream.mesh, stream.top, cap.fly, cap.mist, cap.hinge, cap.opener];
  const was = warm.map(o => o.visible);
  for (const o of warm) o.visible = true;
  // ?compile logs the time each program takes to build, for the Windows check.
  const log = new URLSearchParams(location.search).has('compile');
  const times: Record<string, number> = {};
  if (log) Object.assign(window, { __beerTimes: times });
  const timeIt = async (name: string, job: () => Promise<unknown>) => { const t0 = performance.now(); times[name] = -1; await job(); times[name] = Math.round(performance.now() - t0); };
  await view.compile(camera, timeIt);
  await timeIt('plume', () => plume!.compile());
  warm.forEach((o, i) => { o.visible = was[i]; });
  if (log) console.info('beer compile (ms)', (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'WebGPU' : 'WebGL2', JSON.stringify(times), 'init', initMs, 'boot', Math.round(performance.now()));
  render();
  canvas.classList.add('on');
  booted = true;
  ready = true;
  markReady();
  // The label's font may arrive after the first draw.
  document.fonts.ready.then(() => { drawLabel(beer as unknown as LabelBeer, () => { bottle.labTex.needsUpdate = true; }, () => beer.id); printLogo(); live(); });
  new ResizeObserver(() => { resize(); render(); wake(); }).observe(stage);
  onQuality(() => { resize(); render(); });
  onReducedChange(() => { render(); wake(); });
  // A hidden tab stops the loop and the sim clock with it.
  whenVisible(stage, (on: boolean) => {
    visible = on;
    if (!on) { cancelAnimationFrame(raf); raf = 0; snd.stop(); return; }
    wake();
  });
  wake();
  // Dev, under ?rec: beerRec records the glass by the toy's own clock.
  if (new URLSearchParams(location.search).has('rec')) {
    rec = createRec({ canvas, camera, glass, box, clock: () => time });
    Object.assign(window, { beerRec: rec });
  }
  // A console hook for checks, as the cauldron's __cauldron.
  Object.assign(window, { __beer: { renderer, trace, glassMesh, glassFoot, glassBack, glassPrint, glassBadge, glassLace, decals, view, render, camera, setBeer, pour, wetClock, wet, wetView, traceView, body, head, camLock,
    coldGlass: (v: boolean) => { coldGlass = v; } } });
}
try {
  await boot();
} catch (err) {
  console.error(err);
  (stage.querySelector('.fail') as HTMLElement).hidden = false;
  markReady();
}
