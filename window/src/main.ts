import { initPage, fitCanvas, whenVisible, reduced, onReducedChange, linFit, quality as siteQuality, setQuality as setSiteQuality, onQuality, audioKit, sound, stage as mark, pageReady, buildSteps } from '../../shared/stim.js';
mark('libs');
import { intro as playIntro } from '../../shared/intro.js';
import { makeFilm, type FilmGl } from '../../shared/film-gl.js'; // film-trial
import { filmClock } from '../../shared/film.js'; // film-trial
import { filmRows } from '../../shared/film-dev.js'; // film-trial
import type { SettingRow } from '../../shared/stim.js'; // film-trial
import { QUAD_VS, outsideFS, cabinFS, standIn } from './shader.js';
import { bake, lookup, horizonEl, NU, NV } from '../../shared/skybake.js';
import { bakeNoise } from '../../shared/cloudnoise.js';
import { createWing3, type WingSky } from './wing3.js';
import { createProbe, createSwing, shIrradiance } from './probe.js';
import { WINGLET, edges, flex } from './wingplan.js';
import { createWetPane, wetFx, wetValues } from './wetpane.js';
import { fxRows, fxValues } from '../../shared/fxrows.js';
import { RUSHFOG_FX } from '../../shared/fog-fx.js';
import { rushUniforms } from '../../shared/fogvolume.js';
import { createBolts, type BoltFlash } from './bolts3.js';
import { bakeOde } from './ode.js';
import { VAN, loadVan } from './van.js';
import * as THREE from 'three';

type Vec2 = [number, number];
type Vec3 = [number, number, number];
interface BakedSky { L: Float32Array<ArrayBuffer>; T: Float32Array<ArrayBuffer> }
interface HourSpec {
  mood: Vec3; moon: boolean; az: number; vanAz?: number; rel: number; ev: number;
  skyK?: number; disc: number; r: number; stars: number; flare: number; tint: Vec3;
  floor: Vec3; lit: number; E?: number;
}
interface SkyState extends WingSky {
  h: HourSpec; b: BakedSky; sun: Vec3; sunR: number; up: number; sunL: number[];
  sunAz: Vec2; amb: number[]; glow: number[]; disc: number[]; squash: number;
  tint: number[]; flareCol: number[]; cabin?: number[]; wetK?: number;
}
interface Opts {
  hour: string; storm: number; cloud: number; towns: number; dim: number;
  aurora: string; seat: string; rain: number;
  [k: string]: string | number;
}
interface UniformSlot { m: THREE.RawShaderMaterial; n: string }
type UniformSlots = Record<string, UniformSlot>;
interface Cell {
  x: number; z: number; r: number; top: number; s: number; seed: number; shear: number; glow: number;
  v?: number[]; kind?: string; flashK?: number; life?: number; age?: number;
  grow?: number; told?: boolean; burst?: number; next?: number; dying?: boolean; cauldron?: boolean;
}
interface SimCell extends Cell {
  kind: string; v: number[]; flashK: number; life: number; age: number;
}
interface Flash extends BoltFlash {
  x: number; z: number; y: number; r: number; k: number; strokes: number[];
  age: number; cell: Cell | null; level: number; bolt: boolean;
}
interface Sprite { x: number; z: number; age: number; life: number; seed: number; level: number }
interface FogEp { age: number; rise: number; hold: number; fall: number; peak: number }
interface MeteorEv {
  A: Vec3; B: Vec3; fire: boolean; dur: number; age: number; p: number;
  tail: number; b: number; train: number; trainAge: number; seed: number; hue: number;
}
interface RocketEv { x: number; z: number; hd: number; s: number }
interface Ejecta { vx: number; vy: number; vz: number; life: number }
interface BoomEv {
  x: number; z: number; s: number; seed: number; hd: number; shake: number; ejecta: Ejecta[];
  flash?: number; crater?: number; ring?: number; ringK?: number;
}
interface JetEv { x: number; z: number; y: number; s: number; hist: { x: number; s: number }[] }
interface Airport {
  x: number; z: number; c: number; s: number; half: number; twin: number;
  seed: number; apron: number; planes: number; dist?: number;
}
interface VanAirport extends Airport { at: Vec2; hdg: number; th: number }
interface DragState { x0: number; y0: number; x: number; y: number; moved: boolean; shade?: number }
type FlarePut = (i: number, dirW: Vec3, gain: number, size: number, col: number[], rad?: number, streak?: number, ghost?: number) => void;

// The intro holds until the page, the font and the first frame are ready.
playIntro({ ready: pageReady() });
mark('build');
// Pure maths runs in a module worker; the intro stays smooth.
// A worker that fails hands the bake to the main thread.
function offThread<A extends unknown[], R>(file: string, fn: (...args: A) => R, args: A): Promise<R> {
  const src = `import { ${fn.name} } from '${new URL(file, location.href)}'; onmessage = e => postMessage(${fn.name}(...e.data));`;
  const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
  return new Promise<R>((res, rej) => {
    const wk = new Worker(url, { type: 'module' });
    wk.onmessage = e => { wk.terminate(); res(e.data); };
    wk.onerror = e => { wk.terminate(); rej(e); };
    wk.postMessage(args);
  }).catch(() => fn(...args)).finally(() => URL.revokeObjectURL(url));
}

const PI = Math.PI, TAU = PI * 2, D2R = PI / 180;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/* ---------- settings ---------- */
// Settings persist per browser; storage is optional.
const saved = (k: string) => { try { return localStorage.getItem(`stimming.window.${k}`); } catch { return null; } };
const save = (k: string, v: string | number) => { try { localStorage.setItem(`stimming.window.${k}`, String(v)); } catch { /* storage is optional */ } };
const num = (k: string, d: number) => { const v = saved(k); return v != null && isFinite(+v) ? +v : d; };
const opts: Opts = {
  hour: saved('hour') || 'dusk',
  storm: num('storm', 0),
  cloud: num('cloud', 0.5),
  towns: num('towns', 1),
  dim: num('dim', 0),
  aurora: saved('aurora') || 'on',
  seat: saved('seat') || 'wl',
  rain: +(saved('rain') || 0),
};
// A test hook sets values from the address, for screenshots.
const qs = new URLSearchParams(location.search);
for (const k of Object.keys(opts)) if (qs.has(k)) opts[k] = typeof opts[k] === 'number' ? +qs.get(k)! : qs.get(k)!;
let reduce = reduced();
onReducedChange(v => { reduce = v; });

const ALT = 11;            // cruise height in km
// The arrow keys climb and dive between these heights, in km.
// The mid layer tops out at 6.1 km and the cirrus starts at 12.1 km.
const ALT_LO = 7, ALT_HI = 12;
let alt = ALT;
// The land below: 0 flat country, 1 relief, 2 relief with parallax.
// The hidden ode world: ?ode, or type its name. It needs relief land.
const ODE = qs.has('ode');
// The Vancouver world is the default flight (Tom, 2026-11-15).
// It flies over a baked map of the Lower Mainland, and needs relief land.
// ?van=0 flies the invented country; the ode world wins when asked for.
const VANC = !ODE && qs.get('van') !== '0';
const RELIEF = Math.max(ODE || VANC ? 1 : 0, qs.has('land') ? +qs.get('land')! : 2);
// Its start: map x and y in source pixels, and km per pixel.
const ODE_AT: Vec3 = [960, 638, 4];
const SPEED = 0.25;        // ground speed in km/s, real cruise
let HOR = horizonEl(ALT);
// Each hour places one light: the sun by day and twilight, the moon at midnight.
// az: bearing from straight out, toward the nose positive, in degrees.
// rel: height above the eye's horizon, in degrees; the horizon dips 3.4.
// ev: the camera's exposure for the hour, in stops.
// The light itself never changes: the sun has strength 1, the moon MOON.
// So E, the bake's gain, is the source times 2 to the power ev.
// Noon has the most light, so it takes the least exposure.
// disc: disc brightness.
// tint: the hour's white balance, a small OKLCH grade.
// mood: the cabin's own lamps, as the 787 tunes them through a flight.
// lit: how strongly towns and streets burn below.
const MOON = 0.1;
const HOURS: Record<string, HourSpec> = {
  dawn: { mood: [0.016, 0.0105, 0.012], moon: false, az: 10, rel: 1.6, ev: 2, disc: 5, r: 0.4, stars: 0.12, flare: 0.5, tint: [0.85, 0.05, 70], floor: [0.0003, 0.0003, 0.0006], lit: 0.7 },
  morning: { mood: [0.02, 0.018, 0.015], moon: false, az: 22, rel: 14, ev: 1.8, disc: 5, r: 0.4, stars: 0, flare: 0.45, tint: [0.88, 0.03, 85], floor: [0.0003, 0.0003, 0.0005], lit: 0 },
  noon: { mood: [0.018, 0.018, 0.019], moon: false, az: 35, vanAz: 160, rel: 52, ev: 1.3, disc: 5, r: 0.4, stars: 0, flare: 0.35, tint: [0.9, 0.012, 85], floor: [0.0003, 0.0003, 0.0005], lit: 0 },
  // Afternoon: the sun stands behind the plane, so the glory shows on the deck below.
  afternoon: { mood: [0.02, 0.018, 0.016], moon: false, az: 177, rel: 20, ev: 1.5, disc: 5, r: 0.4, stars: 0, flare: 0, tint: [0.89, 0.03, 90], floor: [0.0003, 0.0003, 0.0005], lit: 0 },
  golden: { mood: [0.022, 0.016, 0.011], moon: false, az: 26, rel: 6, ev: 2.6, disc: 5, r: 0.4, stars: 0, flare: 0.6, tint: [0.84, 0.09, 68], floor: [0.0003, 0.0003, 0.0005], lit: 0.15 },
  dusk: { mood: [0.017, 0.012, 0.009], moon: false, az: 30, rel: -0.7, ev: 3.9, disc: 0, r: 0.4, stars: 0.45, flare: 0, tint: [0.8, 0.06, 330], floor: [0.0004, 0.0004, 0.0009], lit: 1 },
  blue: { mood: [0.008, 0.008, 0.02], moon: false, az: 30, rel: -4.5, ev: 3.8, disc: 0, r: 0.4, stars: 0.7, flare: 0, tint: [0.76, 0.06, 265], floor: [0.0004, 0.0005, 0.0011], lit: 1 },
  night: { mood: [0.0055, 0.0062, 0.016], moon: true, az: 14, rel: 9, ev: 2.3, skyK: 0.45, disc: 1.5, r: 0.5, stars: 1, flare: 0.25, tint: [0.8, 0.05, 255], floor: [0.0005, 0.0007, 0.0014], lit: 1 },
};
for (const h of Object.values(HOURS)) h.E = (h.moon ? MOON : 1) * 2 ** h.ev;
const HOUR_NAMES: Record<string, string> = { dawn: 'Dawn', morning: 'Morning', noon: 'Noon', afternoon: 'Afternoon', golden: 'Golden hour', dusk: 'Dusk', blue: 'Blue hour', night: 'Midnight' };
const lum = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
// The baked sky and the light terms that follow from it.
let sky = null as unknown as SkyState;
const skyArgs = (h: HourSpec): [number, number, number] => [alt, HOR + h.rel * D2R, h.E!];
function buildSky(baked?: BakedSky) {
  const h = HOURS[opts.hour] || HOURS.dusk;
  // Over Vancouver the window looks north, so the noon sun stands behind the plane.
  // It lights the south faces of the mountains, the side the seat sees.
  const el = HOR + h.rel * D2R, az = (VANC && h.vanAz != null ? h.vanAz : h.az) * D2R;
  const b = baked || bake(...skyArgs(h));
  // Night eyes see little colour: moonlit haze goes grey-blue.
  if (h.moon) for (let i = 0; i < b.L.length; i += 4) {
    const y = lum([b.L[i], b.L[i + 1], b.L[i + 2]]);
    for (let c = 0; c < 3; c++) b.L[i + c] = (y + (b.L[i + c] - y) * 0.35) * [0.8, 0.95, 1.25][c];
  }
  const sun: Vec3 = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
  const sunR = h.r * D2R;
  // The part of the disc above the eye's horizon.
  const up = clamp(0.5 + (el - HOR) / (2 * sunR));
  const Tsun = lookup(b.T, el, 0, HOR);
  // Moonlight reads blue to night eyes.
  const shift = h.moon ? [0.8, 0.95, 1.25] : [1, 1, 1];
  const sunL = Tsun.map((v, i) => v * h.E! * 1.5 * up * shift[i]);
  // Mean sky light over the upper dome, scaled to the shading constants.
  const amb = [0, 0, 0]; let n = 0;
  for (const e of [5, 15, 30, 50, 75]) for (let a = 0; a < 180; a += 20) {
    const v = lookup(b.L, e * D2R, a * D2R, HOR), w = Math.cos(e * D2R);
    for (let c = 0; c < 3; c++) amb[c] += v[c] * w;
    n += w;
  }
  // The glow that falls into the cabin, low along the window's bearing.
  const out = Math.abs(az), glow = [0, 0, 0];
  for (const e of [1, 4, 8]) { const v = lookup(b.L, HOR + e * D2R, out, HOR); for (let c = 0; c < 3; c++) glow[c] += v[c]; }
  // The sky itself can dim without dimming the light on the clouds.
  if (h.skyK) for (let i = 0; i < b.L.length; i += 4) for (let c = 0; c < 3; c++) b.L[i + c] *= h.skyK;
  const t = linFit(...h.tint), tl = lum(t);
  sky = {
    h, b, sun, sunR, up, sunL,
    sunAz: [Math.sin(az), Math.cos(az)],
    amb: amb.map((v, i) => v / n * 12 + h.floor[i]), glow: glow.map(v => v),
    disc: (h.moon ? [1, 0.97, 0.92] : [1, 1, 1]).map(v => v * h.disc),
    squash: 0.8 + 0.2 * clamp((el - HOR) / (3 * D2R)),
    tint: t.map(v => 1 + (v / tl - 1) * 0.35),
    flareCol: norm(Tsun.map((v, i) => v * shift[i] + 1e-4)).map(v => v * 1.2),
  };
  // Daylight through the cabin's windows adds to the lamps' mood.
  // The low glow lights the cabin at twilight.
  // A high sun pours in through every window and lights it most.
  const inSun = Math.max(Math.sin(el), 0) / 1.5 * 0.005;
  // The wet pane works near mid grey, so the sky's mean light sets its exposure.
  const mean = [0.05, 0.2, 0.5].reduce((a, e) => a + lum([0, 1, 2, 3].reduce((c, k) => lookup(sky.b.L, HOR + e, k, HOR).map((v, i) => v / 12 + c[i]), [0, 0, 0])), 0);
  sky.wetK = clamp(0.25 / Math.max(mean, 1e-4), 0.5, 10);
  sky.cabin = h.mood.map((v, i) => v + Math.min(glow[i], 6) * 0.0025 + sunL[i] * inSun);
}
const FOV = 64 * D2R;      // field of view across the short side
const ROLL = -6 * D2R;     // the camera tilts a little: a slanted, close look
// The window in the cabin wall, in metres: a tall, wide airliner window.
// The glass you see through is about 27 by 47 cm.
// Local frame: x to the nose, y up, z out through the glass.
const WIN = {
  out: [0.2, 0.31], rOut: 0.19,     // the rim, where the bezel meets the wall
  inn: [0.16, 0.265], rIn: 0.15,    // the pane, at the bottom of the recess
  depth: 0.07, slot: 0.026,         // pane depth and the old shade slot
  // Behind the scratch pane: the inner pane, then the outer pane in the skin.
  zIn: 0.082, zOut: 0.106,
  skin: [0.146, 0.248], rSkin: 0.136, // the skin opening, a little smaller
};
// The eye sits close, a little aft and above the window.
// The head moves within a box around the rest pose, in metres.
const EYE: Vec3 = [-0.04, 0.06, -0.33];
const AIM: Vec3 = [0.03, 0.0, 0.05];
const REACH = { x: [-0.22, 0.2], y: [-0.1, 0.16], z: [-0.14, 0.17] };

/* ---------- WebGL2 ---------- */
const stage = document.getElementById('stage')!;
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
stage.prepend(canvas);
// three.js owns the context, the targets and the textures.
const fail = (): never => { stage.querySelector<HTMLElement>('.fail')!.hidden = false; mark('first-frame'); throw new Error('no webgl2'); };
let renderer!: THREE.WebGLRenderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' }); } catch { fail(); }
const gl = renderer.getContext();
/* ---------- film-trial: Look setting, 30 fps cap, frame blend, shutter blur (a trial; delete this block and the lines marked film-trial) ---------- */
let film: FilmGl | null = null, filmOn = saved('look') === 'film';
const filmTick = filmClock(30);
// Film is made on first use, so Lively never meets it. A new context needs a new Film.
function filmMake() {
  try { film?.dispose(); } catch { /* the context is gone */ }
  film = makeFilm(gl as WebGL2RenderingContext, { look: null, toy: 'window' });
  film.set(filmOn ? film.look : null);
  renderer.resetState();
}
// The rate holds only while Film is on; reduced motion draws no Film.
const filmHeld = () => !!film?.on && !reduce;
const filmRow = () => ({ type: 'choice' as const, id: 'look', label: 'Look', hint: 'Film: a light blend between frames and a touch of shutter blur.', value: filmOn ? 'film' : 'lively', persist: true,
  options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }], onPick: (v: string) => { filmOn = v === 'film'; if (film) film.set(filmOn ? film.look : null); else if (filmOn) filmMake(); filmTick.reset(); wake(); } });
// The view turns with the head. It has no depth: far points blur by the turn only.
const fm = { w: new THREE.Matrix4(), v: new THREE.Matrix4(), p: new THREE.Matrix4(), pi: new THREE.Matrix4(), r: new THREE.Vector3(), u: new THREE.Vector3(), b: new THREE.Vector3() };
function filmPass() {
  if (!film?.on || reduce) return;
  const { Ra, Ua, Fa, eye, focal } = basis;
  fm.w.makeBasis(fm.r.set(Ra[0], Ra[1], Ra[2]), fm.u.set(Ua[0], Ua[1], Ua[2]), fm.b.set(-Fa[0], -Fa[1], -Fa[2])).setPosition(eye[0], eye[1], eye[2]);
  fm.v.copy(fm.w).invert();
  const n = 0.05, f = 1e4;
  fm.p.set(2 * focal / W, 0, 0, 0, 0, 2 * focal / H, 0, 0, 0, 0, -(f + n) / (f - n), -2 * f * n / (f - n), 0, 0, -1, 0);
  fm.pi.copy(fm.p).invert();
  film.render(performance.now(), { proj: fm.p.elements, projInv: fm.pi.elements, view: fm.v.elements, world: fm.w.elements });
  renderer.resetState();
}
/* ---------- end film-trial ---------- */
// A shader that fails to link stops the toy; retries reset weak GPUs.
let broken = false;
const giveUp = () => {
  if (broken) return;
  broken = true;
  // The loop may not exist yet during the first compile.
  try { cancelAnimationFrame(raf); raf = 0; } catch {}
  const p = stage.querySelector<HTMLElement>('.fail')!;
  p.textContent = 'Window seat is too heavy for this graphics chip.';
  p.hidden = false;
  canvas.style.visibility = 'hidden';
};
renderer.debug.onShaderError = (g, prog) => { console.warn('window: shader link failed', g.getProgramInfoLog(prog)); giveUp(); };
// A lost context stops the loop; the toy wakes again only if it still works.
canvas.addEventListener('webglcontextlost', () => { try { cancelAnimationFrame(raf); raf = 0; } catch {} });
canvas.addEventListener('webglcontextrestored', () => { if (film) filmMake(); wetPane.reset(); wake(); }); // film-trial
if (filmOn) filmMake(); // film-trial
renderer.autoClear = false;
renderer.setPixelRatio(1);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// The sun and the bank move slowly: shadows redraw five times a second.
renderer.shadowMap.autoUpdate = false;

// The shaders keep their own version line; three.js adds it again.
const noVer = (src: string) => src.replace(/^\s*#version 300 es\s*\n/, '');
// Each declared uniform gets a slot with a zero value of its type.
const ZERO: Record<string, number> = { float: 1, int: 1, bool: 1, vec2: 2, vec3: 3, vec4: 4, ivec2: 2, ivec3: 3, ivec4: 4, mat3: 9 };
function declared(src: string): Record<string, THREE.IUniform> {
  const out: Record<string, THREE.IUniform> = {};
  for (const [, type, list] of src.matchAll(/uniform\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+([^;]+);/g)) {
    for (const raw of list.split(',')) {
      const m = raw.trim().match(/^(\w+)(?:\[(\w+)\])?$/);
      if (!m) continue;
      const k = ZERO[type], n = m[2] ? (+m[2] || 64) : 0;
      out[m[1]] = { value: type.startsWith('sampler') ? null : n ? new Float32Array(n * k) : k === 1 ? 0 : new Array(k).fill(0) };
    }
  }
  return out;
}
function passMaterial(fs: string, behind = false, uniforms: Record<string, THREE.IUniform> | null = null) {
  const src = noVer(fs);
  // Behind sits the quad on the far plane: the depth test skips pixels under the wing.
  const vs = behind ? noVer(QUAD_VS).replace('vec4(aPos, 0.0, 1.0)', 'vec4(aPos, 1.0, 1.0)') : noVer(QUAD_VS);
  return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: src, uniforms: uniforms || declared(src), depthTest: behind, depthWrite: false, depthFunc: THREE.LessEqualDepth });
}
// One big triangle covers the screen.
const quadGeo = new THREE.BufferGeometry();
quadGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
quadGeo.setAttribute('aPos', new THREE.Float32BufferAttribute([-1, -1, 3, -1, -1, 3], 2));
const quadCam = new THREE.Camera();
const wetPane = createWetPane(renderer, WIN.skin, WIN.zOut);
const passScene = (mat: THREE.Material) => { const sc = new THREE.Scene(), m = new THREE.Mesh(quadGeo, mat); m.frustumCulled = false; sc.add(m); return sc; };
// A pass's u maps each uniform name to its material slot.
const slots = (m: THREE.RawShaderMaterial): UniformSlots => new Proxy({} as UniformSlots, { get: (_, k) => ({ m, n: String(k).replace('[0]', '') }) });
const put = (l: UniformSlot, v: unknown) => { const U = l.m.uniforms; if (U[l.n]) U[l.n].value = v; else U[l.n] = { value: v }; };
const attM = new THREE.Matrix3();
const UG = {
  uniform1f: put, uniform1i: put, uniform1fv: put, uniform2fv: put, uniform3fv: put, uniform4fv: put,
  uniform2f: (l: UniformSlot, a: number, b: number) => put(l, [a, b]),
  uniform3f: (l: UniformSlot, a: number, b: number, c: number) => put(l, [a, b, c]),
  uniform4f: (l: UniformSlot, a: number, b: number, c: number, d: number) => put(l, [a, b, c, d]),
  tex: put,
};
const MAXCELL = 8, MAXFL = 8;
// three.js draws the wing, the nacelle and the fairings instead.
const noWing = (s: string) => s
  .replace('  // The wing is the nearest thing outside', '  tw = 1e5;\n  // The wing is the nearest thing outside')
  .replace('if (tn > 0.0 && tn < tNear)', 'if (false)')
  .replace('if (tf > 0.0 && tf < tNear)', 'if (false)')
  // Each frame moves the march jitter; the resolve pass averages the frames.
  .replace('uniform int uDeckSteps,', 'uniform vec2 uJit; uniform int uDeckSteps,')
  .replace('hash12(gl_FragCoord.xy)', 'hash12(gl_FragCoord.xy + uJit)')
  .replace('hash12(gl_FragCoord.xy + 17.0)', 'hash12(gl_FragCoord.xy + 17.0 + uJit)')
  // The near fog's march moves too; a fixed jitter shows as grain in bright fog.
  .replace('hash12(gl_FragCoord.xy + 5.3)', 'hash12(gl_FragCoord.xy + 5.3 + uJit)')
  .replace('dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))', 'dot(gl_FragCoord.xy + uJit, vec2(0.0671, 0.00584))');
const FS1 = noWing(outsideFS({ ALT, WIN, MAXCELL, MAXFL, van: VANC }));
const M1 = passMaterial(FS1, true), M2 = passMaterial(cabinFS({ ALT, WIN }));
const P1 = { u: slots(M1), scene: passScene(M1) }, P2 = { u: slots(M2), scene: passScene(M2) };
// The stand-in shares the full pass's uniforms, so both get every frame's values.
// It draws only while the full pass compiles; see the start section.
const M1s = passMaterial(standIn(FS1), true, M1.uniforms);
// A constant alpha of 1 replaces the target; less lays the stand-in over the full pass.
Object.assign(M1s, { blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendAlpha: 1 });
// After the swap, the stand-in fades out over the full pass in 1.5 s.
const fade: { scene: THREE.Scene | null; t0: number } = { scene: null, t0: 0 };
// Pass 1 needs a float target for its bright lamps and discs.
const floatOK = renderer.extensions.has('EXT_color_buffer_float');
function dataTex(data: Float32Array<ArrayBuffer>, w: number, h: number) {
  const tx = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  tx.internalFormat = 'RGBA16F';
  tx.minFilter = tx.magFilter = THREE.LinearFilter;
  tx.needsUpdate = true;
  return tx;
}
const skyTex: { L: THREE.DataTexture | null; T: THREE.DataTexture | null } = { L: null, T: null };
function uploadSky() {
  for (const k of ['L', 'T'] as const) { if (skyTex[k]) skyTex[k].dispose(); skyTex[k] = dataTex(sky.b[k], NU, NV); }
}
// The cloud noise volume: 64 cubed, tiling, with mipmaps for far cloud.
const NOISE_N = 64;
// The intro's load line: the two bakes, the map, the shader compile, then the first frame.
const built = buildSteps(VANC ? 5 : 4, ['Baking the clouds', 'Baking the sky', ...(VANC ? ['Mapping the city below'] : []), 'Compiling the view', 'Drawing the first frame']);
// Sky and noise bake side by side, before the bar exists.
const [noiseVol, firstSky, vanMap] = (await Promise.all([offThread('../shared/cloudnoise.js', bakeNoise, [NOISE_N]).then(built), offThread('../shared/skybake.js', bake, skyArgs(HOURS[opts.hour] || HOURS.dusk)).then(built), VANC ? loadVan().then(built) : null])) as [Uint8Array<ArrayBuffer>, BakedSky, Awaited<ReturnType<typeof loadVan>> | null];
const noiseTex = new THREE.Data3DTexture(noiseVol, NOISE_N, NOISE_N, NOISE_N);
Object.assign(noiseTex, {
  format: THREE.RGBAFormat, type: THREE.UnsignedByteType, generateMipmaps: true, unpackAlignment: 1,
  minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
  wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping,
});
noiseTex.needsUpdate = true;
// The ode world's land mask; a blank pixel stands in when it is off.
const odeMask = ODE ? bakeOde() : { W: 1, H: 1, m: new Uint8Array(1) };
const odeTex = new THREE.DataTexture(odeMask.m, odeMask.W, odeMask.H, THREE.RedFormat, THREE.UnsignedByteType);
Object.assign(odeTex, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, unpackAlignment: 1 });
odeTex.needsUpdate = true;
// The Vancouver maps, with mipmaps for far ground.
function mapTex(m: { w: number; h: number; data: Uint8Array<ArrayBuffer> }) {
  const tx = new THREE.DataTexture(m.data, m.w, m.h, THREE.RGBAFormat, THREE.UnsignedByteType);
  Object.assign(tx, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  tx.needsUpdate = true;
  return tx;
}
// The roads and streets are packed numbers, not a picture: no blend and no mipmaps.
function rawTex(m: { w: number; h: number; data: Uint8Array<ArrayBuffer> }) {
  const tx = new THREE.DataTexture(m.data, m.w, m.h, THREE.RGBAFormat, THREE.UnsignedByteType);
  tx.needsUpdate = true;
  return tx;
}
const vanTex = vanMap ? { coast: mapTex(vanMap.coast), land: mapTex(vanMap.land), roads: rawTex(vanMap.roads), streets: rawTex(vanMap.streets) } : null;
// Low is this toy's own step; the site holds the other two.
type Tier = 'low' | 'standard' | 'high';
let tier: Tier = saved('quality') === 'low' ? 'low' : siteQuality();
// out sizes the outside target; msaa smooths the aircraft.
// The tower march covers about 20 km on each step.
// probe is the seconds between two probe faces; 0 is off.
const TIERS = {
  low: { probe: 0, budget: 0.9e6, maxDpr: 1, out: 0.75, msaa: 2, recess: 10, deck: 14, light: 2, tow: 28, towStep: 0.7, fog: 10 },
  standard: { probe: 0.25, budget: 1.6e6, maxDpr: 2, out: 0.67, msaa: 4, recess: 14, deck: 20, light: 3, tow: 40, towStep: 0.5, fog: Infinity },
  high: { probe: 0.08, budget: 1.6e6, maxDpr: 2, out: 0.75, msaa: 4, recess: 28, deck: 26, light: 4, tow: 64, towStep: 0.3, fog: Infinity },
};
const Q = () => TIERS[tier];
// The outside target keeps a depth buffer for the aircraft meshes.
const outBuf = { w: 0, h: 0 };
let outRT: THREE.WebGLRenderTarget | null = null;
function sizeOut() {
  const w = Math.max(1, Math.round(W * Q().out)), h = Math.max(1, Math.round(H * Q().out));
  if (w === outBuf.w && h === outBuf.h && outRT?.samples === Q().msaa) return;
  if (outRT) outRT.dispose();
  outRT = new THREE.WebGLRenderTarget(w, h, {
    type: floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType,
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples: Q().msaa,
  });
  outBuf.w = w; outBuf.h = h;
}
// Temporal resolve: history clamps to the current 3x3 neighbourhood, so nothing smears.
// Each new frame adds a quarter; the jittered marches average out.
const RESOLVE_FS = `#version 300 es
precision highp float;
uniform sampler2D uCur, uHist; uniform vec2 uTexel; uniform float uK;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy * uTexel;
  vec4 c = texture(uCur, uv), mn = c, mx = c;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec4 s = texture(uCur, uv + vec2(i, j) * uTexel);
    mn = min(mn, s); mx = max(mx, s);
  }
  o = mix(clamp(texture(uHist, uv), mn, mx), c, uK);
}`;
const MR = passMaterial(RESOLVE_FS);
const PR = { u: slots(MR), scene: passScene(MR) };
// Eight sub-pixel offsets for the wing's camera, from the Halton 2, 3 sequence.
const halton = (i: number, b: number) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const JIT = Array.from({ length: 8 }, (_, i): Vec2 => [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5]);
const hist: (THREE.WebGLRenderTarget | null)[] = [null, null];
let histFresh = true, frameN = 0, lastBolt: { level: number; dir: THREE.Vector3 } | null = null;
function sizeHist() {
  if (hist[0] && hist[0].width === outBuf.w && hist[0].height === outBuf.h) return;
  hist.forEach(h => h && h.dispose());
  for (let i = 0; i < 2; i++) hist[i] = new THREE.WebGLRenderTarget(outBuf.w, outBuf.h, { type: floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  histFresh = true;
}
// Glow: a bright pass at a quarter of the outside size, blurred twice, added back.
// History stays clean, so the glow never feeds itself.
const BRIGHT_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc; uniform vec2 uTexel; uniform float uThr;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy * uTexel;
  // Four bilinear taps, a quarter texel out, average the 4x4 source block.
  vec3 c = vec3(0.0);
  for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) c += texture(uSrc, uv + (vec2(i, j) - 0.5) * uTexel * 0.5).rgb;
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  // A soft knee keeps the edge of the glow from popping.
  float k = clamp((l - uThr) / (uThr + 1e-4), 0.0, 1.0);
  o = vec4(c * k * k, 1.0);
}`;
const BLUR_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc; uniform vec2 uTexel, uDir;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy * uTexel;
  // Nine taps, Gaussian weights, one texel apart.
  const float w[5] = float[5](0.2270, 0.1945, 0.1216, 0.0541, 0.0162);
  vec3 c = texture(uSrc, uv).rgb * w[0];
  for (int i = 1; i < 5; i++) {
    vec2 d = uDir * uTexel * float(i);
    c += (texture(uSrc, uv + d).rgb + texture(uSrc, uv - d).rgb) * w[i];
  }
  o = vec4(c, 1.0);
}`;
const ADD_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc, uGlow; uniform vec2 uTexel; uniform float uK;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy * uTexel;
  vec4 c = texture(uSrc, uv);
  o = vec4(c.rgb + texture(uGlow, uv).rgb * uK, c.a);
}`;
const MB = passMaterial(BRIGHT_FS), MBl = passMaterial(BLUR_FS), MA = passMaterial(ADD_FS);
const PB = { u: slots(MB), scene: passScene(MB) }, PBl = { u: slots(MBl), scene: passScene(MBl) }, PA = { u: slots(MA), scene: passScene(MA) };
const glowRT: (THREE.WebGLRenderTarget | null)[] = [null, null];
let finalRT: THREE.WebGLRenderTarget | null = null;
const rt = (w: number, h: number) => new THREE.WebGLRenderTarget(w, h, { type: floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
function sizeGlow() {
  const w = Math.max(1, outBuf.w >> 2), h = Math.max(1, outBuf.h >> 2);
  if (glowRT[0] && glowRT[0].width === w && glowRT[0].height === h) return;
  [...glowRT, finalRT].forEach(r => r && r.dispose());
  glowRT[0] = rt(w, h); glowRT[1] = rt(w, h); finalRT = rt(outBuf.w, outBuf.h);
}
function glow(src: THREE.WebGLRenderTarget) {
  sizeGlow();
  const [a, b] = glowRT as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget], tx: Vec2 = [1 / a.width, 1 / a.height];
  UG.tex(PB.u.uSrc, src.texture); UG.uniform2f(PB.u.uTexel, ...tx); UG.uniform1f(PB.u.uThr, 0.85);
  renderer.setRenderTarget(a); renderer.render(PB.scene, quadCam);
  UG.uniform2f(PBl.u.uTexel, ...tx);
  // Two rounds of a separable blur widen the glow without gaps.
  for (let i = 0; i < 2; i++) {
    UG.tex(PBl.u.uSrc, a.texture); UG.uniform2f(PBl.u.uDir, 1, 0);
    renderer.setRenderTarget(b); renderer.render(PBl.scene, quadCam);
    UG.tex(PBl.u.uSrc, b.texture); UG.uniform2f(PBl.u.uDir, 0, 1);
    renderer.setRenderTarget(a); renderer.render(PBl.scene, quadCam);
  }
  UG.tex(PA.u.uSrc, src.texture); UG.tex(PA.u.uGlow, a.texture);
  UG.uniform2f(PA.u.uTexel, 1 / outBuf.w, 1 / outBuf.h); UG.uniform1f(PA.u.uK, 0.35);
  renderer.setRenderTarget(finalRT); renderer.render(PA.scene, quadCam);
  return finalRT!;
}
// The bezel's light: the whole outside, softened, at a quarter size.
// It shares the glow targets' size; the strobe and the bolts reach it the same frame.
const envRT: (THREE.WebGLRenderTarget | null)[] = [null, null];
// It steps down twice, to a sixteenth, so it carries broad colour and no shapes.
const envSmall: (THREE.WebGLRenderTarget | null)[] = [null, null];
function envLight(src: THREE.WebGLRenderTarget) {
  const w0 = glowRT[0]!.width, h0 = glowRT[0]!.height;
  if (!envRT[0] || envRT[0].width !== w0 || envRT[0].height !== h0) { envRT.forEach(r => r && r.dispose()); envRT[0] = rt(w0, h0); envRT[1] = rt(w0, h0); }
  UG.tex(PB.u.uSrc, src.texture); UG.uniform2f(PB.u.uTexel, 1 / w0, 1 / h0); UG.uniform1f(PB.u.uThr, 0);
  renderer.setRenderTarget(envRT[0]); renderer.render(PB.scene, quadCam);
  const w = Math.max(1, w0 >> 2), h = Math.max(1, h0 >> 2);
  if (!envSmall[0] || envSmall[0].width !== w || envSmall[0].height !== h) { envSmall.forEach(r => r && r.dispose()); envSmall[0] = rt(w, h); envSmall[1] = rt(w, h); }
  const [a, b] = envSmall as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget], tx: Vec2 = [1 / w, 1 / h];
  UG.tex(PB.u.uSrc, envRT[0].texture); UG.uniform2f(PB.u.uTexel, ...tx);
  renderer.setRenderTarget(a); renderer.render(PB.scene, quadCam);
  UG.uniform2f(PBl.u.uTexel, ...tx);
  for (let i = 0; i < 3; i++) {
    UG.tex(PBl.u.uSrc, a.texture); UG.uniform2f(PBl.u.uDir, 1, 0);
    renderer.setRenderTarget(b); renderer.render(PBl.scene, quadCam);
    UG.tex(PBl.u.uSrc, b.texture); UG.uniform2f(PBl.u.uDir, 0, 1);
    renderer.setRenderTarget(a); renderer.render(PBl.scene, quadCam);
  }
  return a;
}

/* ---------- the aircraft ---------- */
// Aircraft frame: x to the nose, y up, z out of the left window.
// Units are metres from the eye; the seat sits behind the wing.
// The seat sits over the wing, so the wing fills the lower view.
// wingplan.ts holds the wing's shape.
// Six stations, root to tip, stand in for it in the ray tests: leading edge x, trailing edge x, span z.
const ST = [1.2, 8, 13, 18, 22, 24.2].map(z => [...edges(z), z]);
const WS = ST.map(([l, t, z]) => [[l, flex(z), z], [t, flex(z), z]]);
// Each panel runs leading edge root, leading edge tip, trailing edge tip, trailing edge root.
const PANELS = WS.slice(1).map((w, i) => [WS[i][0], w[0], w[1], WS[i][1]]);
const SPAN = ST.map(w => (w[2] - ST[0][2]) / (ST[5][2] - ST[0][2]));
// A flat quad stands in for the winglet in the ray tests.
const LET = (() => { const a = WINGLET(0.3), b = WINGLET(1); return [[a.le, a.y, a.z], [b.le, b.y, b.z], [b.le - b.c, b.y, b.z], [a.le - a.c, a.y, a.z]]; })();
// The nav light and the strobe share a lens in the leading edge.
// It sits at the corner where the winglet starts, as on the real aircraft.
const TIP: Vec3 = (() => { const b = WINGLET(0.12); return [b.le + 0.02, b.y, b.z]; })();
// The middle of the sail: the tap target for a strike.
const SAIL: Vec3 = (() => { const b = WINGLET(0.6); return [b.le - b.c * 0.5, b.y, b.z]; })();
// The engine hangs under the wing, its inlet ahead of the leading edge.
const NAC = { a: [4.2, -3.85, 7.5], b: [8.6, -3.85, 7.5], r: 1.45 };
// Three capsules stand in for the outer flap-track fairings in the outside shader.
// Each is a nose under the wing and a thin tail aft of it.
const FAIRS = [10, 14.5, 19].map((z, j) => {
  const te = [edges(z)[1], flex(z), z], k = 1 - 0.18 * j;
  return { a: [te[0] + 2.0 * k, te[1] - 0.33 * k, z, 0.3 * k], b: [te[0] - 1.3 * k, te[1] - 0.46 * k, z, 0.045 * k] };
});
// The wing light sits on the fuselage, ahead of the root and below the window.
// It aims out along the leading edge; k is its strength in candela.
const WING_LIGHT: { p: Vec3; aim: Vec3; k: number } = { p: [11, -0.8, -0.4], aim: [4.3, -1.95, 11], k: 600 };
const wing3 = createWing3({ renderer, NAC, FAIR_Z: [5, 10, 14.5, 19], noiseTex, WING_LIGHT });
// The probe draws the outside pass again, one face at a time.
// Lightning and fog have their own lights on the wing.
// So the probe leaves them out.
const NO_FL = new Float32Array(MAXFL * 4);
const probe = createProbe(renderer, ({ F, R, U }, n) => {
  const u = P1.u;
  UG.uniform1f(u.uProbe, 1);
  UG.uniform2f(u.uRes, n, n); UG.uniform2f(u.uOutRes, n, n); UG.uniform1f(u.uFocal, n / 2);
  UG.uniform3fv(u.uF, toAir(F)); UG.uniform3fv(u.uR, toAir(R)); UG.uniform3fv(u.uU, toAir(U));
  UG.uniform1f(u.uFlash, 0); UG.uniform4fv(u['uFl[0]'], NO_FL); UG.uniform1f(u.uFog, 0);
  renderer.render(P1.scene, quadCam);
});
let probeT = 0, cabinT = 0;
// 1 in full sun, 0 at night.
const sunDay = () => smooth(0.2, 2, Math.max(...sky.sunL));
// The cabin's soft light and the window's glow follow the probe.
// Windows on both sides light this wall; at night the lamps do.
const roomSwing = createSwing(), nearSwing = createSwing();
function cabinLight(dt: number) {
  if (!probe.out.k) return { cabin: sky.cabin!, glow: sky.glow };
  const E = (z: number) => { const [x, y, w] = toWorld([0, 0, z]); return shIrradiance(probe.out.sh, { x, y, z: w }); };
  const near = E(1), room = E(-1).map((v, i) => 0.5 * (v + near[i])) as Vec3;
  const f = roomSwing(probe.out, room, dt), n = nearSwing(probe.out, near, dt), day = 1.5 * sunDay();
  return { cabin: sky.cabin!.map((v, i) => v * (1 + day * (f[i] - 1))), glow: sky.glow.map((v, i) => v * n[i]) };
}
// The wing tip's flex offset, in world metres, from the last frame.
let tipBend = [0, 0, 0];
const tipW = () => toWorldA(TIP).map((v, i) => v + tipBend[i]);
const bolts = createBolts();
const sub = (a: number[], b: number[]): Vec3 => a.map((v, i) => v - b[i]) as Vec3;
const cross = (a: number[], b: number[]): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: number[]): Vec3 => { const l = Math.hypot(...a); return a.map(v => v / l) as Vec3; };
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Each quad's normal faces the eye side, so the edge test agrees.
function quadNormal(v: number[][]) {
  const n = norm(cross(sub(v[1], v[0]), sub(v[3], v[0])));
  return dot(n, v[0]) > 0 ? n.map(x => -x) : n;
}

let W = 1, H = 1, dpr = 1, t = 0;
// The plane banks gently left; the roll drifts slowly.
// Pitch lifts the nose (+x) while the plane climbs, and drops it in a dive.
let bank = 6 * D2R, pitch = 0;
// Aircraft axes in the world: pitch about the span axis, after the bank.
// Rows of ATT, the matrix Rz(pitch) Rx(bank).
const ATT: [Vec3, Vec3, Vec3] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
function setAtt() {
  const cb = Math.cos(bank), sb = Math.sin(bank), cp = Math.cos(pitch), sp = Math.sin(pitch);
  ATT[0] = [cp, -sp * cb, sp * sb]; ATT[1] = [sp, cp * cb, -cp * sb]; ATT[2] = [0, sb, cb];
}
const toWorld = (v: number[]): Vec3 => ATT.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) as Vec3;
setAtt();
// The seat: over the wing or a few rows aft, on the left or the right.
// An aft seat moves the whole aircraft forward of the eye, along the roll axis.
// The right side shows the left side's mirror image: the aircraft is symmetric.
const SEATS: Record<string, [number, boolean]> = { wl: [0, false], wr: [0, true], al: [3.2, false], ar: [3.2, true] };
let seatDx = 0, mirror = false;
// Aircraft points to the world, from the seat's eye.
const toWorldA = (v: number[]): Vec3 => toWorld([v[0] + seatDx, v[1], v[2]]);
// The left wingtip carries a red nav light, the right a green one.
const navCol = (): Vec3 => (mirror ? [0.05, 1.0, 0.3] : [1.0, 0.1, 0.05]);
// Camera axes in the cabin (a*) and in the world (F, R, U).
const basis: { F: Vec3; R: Vec3; U: Vec3; Fa: Vec3; Ra: Vec3; Ua: Vec3; eye: Vec3; focal: number } = { F: [0, 0, 1], R: [1, 0, 0], U: [0, 1, 0], Fa: [0, 0, 1], Ra: [1, 0, 0], Ua: [0, 1, 0], eye: EYE.slice() as Vec3, focal: 600 };
function setBasis() {
  // The eye moves with the head; the aim follows a third of the way.
  // The impact's shock shakes the cabin.
  const sk = EV.boom ? EV.boom.shake * (reduce ? 0.2 : 1) : 0;
  // A storm adds its jolts and a fine tremble to the head.
  const tr = reduce ? 0 : turb.level * 0.0006;
  const hx = head.x + head.hx * 0.02 + sk * 0.012 * Math.sin(t * 41) * Math.sin(t * 7.3) + turb.x + tr * Math.sin(t * 29) * Math.sin(t * 5.1),
    hy = head.y + head.hy * 0.015 + sk * 0.01 * Math.sin(t * 33 + 1) + turb.y + tr * Math.sin(t * 37 + 2);
  // Leaning in close moves the anchor to the centre of the port.
  const kz = clamp((head.z - 0.03) / (REACH.z[1] - 0.03)), near = kz * kz * (3 - 2 * kz);
  const eye: Vec3 = [EYE[0] * (1 - near) + hx, EYE[1] * (1 - near) + hy, EYE[2] + head.z];
  const Fa = norm(sub([AIM[0] + hx * 0.35, AIM[1] + hy * 0.35, AIM[2]], eye));
  const R0 = norm(cross([0, 1, 0], Fa)), U0 = cross(Fa, R0);
  // Roll turns the right and up axes about the view.
  const cr = Math.cos(ROLL), sr = Math.sin(ROLL);
  const Ra = R0.map((v, i) => cr * v + sr * U0[i]) as Vec3, Ua = U0.map((v, i) => cr * v - sr * R0[i]) as Vec3;
  Object.assign(basis, { Fa, Ra, Ua, eye, F: toWorld(Fa), R: toWorld(Ra), U: toWorld(Ua) });
  // On tall screens the window still fills most of the height.
  basis.focal = Math.max(Math.min(W, H), H * 0.72) / 2 / Math.tan(FOV / 2);
}
// A cabin point in metres to screen pixels.
function toScreen(p: number[]) {
  const v = sub(p, basis.eye), z = dot(v, basis.Fa);
  return [W / 2 + dot(v, basis.Ra) / z * basis.focal, H / 2 + dot(v, basis.Ua) / z * basis.focal];
}

/* ---------- flight ---------- */
// The plane flies along world x; the left window looks along world z.
// A test hook: ?x=km starts the flight further along, for screenshots.
const cam = { x: +(qs.get('x') as string) || 0, z: 0 };
// The Vancouver flight: the plane's place on the map in km.
// A test hook: ?vy=km moves the track north.
// dir: 1 flies east; a mirrored seat flies west, so the map reads true.
const van: { x: number; y: number; dir: number; set?: boolean } = { x: VAN.startE + cam.x, y: VAN.track + (+(qs.get('vy') as string) || 0), dir: 1 };

// Storm cells live on the map; new ones form ahead as old ones fall behind.
// The high wind blows toward the tail, so the anvils stream aft.
const WIND = PI * 0.92;
const cells: SimCell[] = [];
// New cells take the most open spot of eight tries, by bearing and range, so towers spread evenly.
function newCell(ahead: boolean): SimCell {
  let best: Vec2 | null = null, room = -1;
  for (let k = 0; k < 8; k++) {
    const sd = rnd(25, 160), ah = (ahead ? rnd(70, 160) : rnd(-20, 140)) + sd * rnd(-0.2, 0.4);
    const br = Math.atan2(sd, ah), rg = Math.hypot(sd, ah);
    let near = 1e9;
    for (const c of cells) {
      const cs = c.z - cam.z, ca = c.x - cam.x;
      near = Math.min(near, Math.abs(br - Math.atan2(cs, ca)) * 120 + Math.abs(rg - Math.hypot(cs, ca)) * 0.25);
    }
    if (near > room) { room = near; best = [ah, sd]; }
  }
  const [a, side] = best!;
  return { x: cam.x + a, z: cam.z + side, s: 0, life: rnd(90, 220), age: 0, seed: rnd(0, 100),
    shear: WIND + rnd(-0.35, 0.35), glow: Math.random() ** 2, ...cellKind() };
}
// Four kinds of cell, so no two storms look alike.
// v: anvil size (0 for none), lean, turret spread, decay.
// flashK: how often the cell flashes.
function cellKind() {
  const k = Math.random();
  // A towering cumulus: no anvil, a crisp cauliflower top at 7 to 10 km.
  if (k < 0.3) return { kind: 'tcu', r: rnd(5, 11), top: rnd(7, 10), v: [0, rnd(0.1, 0.5), rnd(0.6, 1), 0], flashK: 0.2 };
  // A multicell cluster: broad, with side turrets nearly as tall as the core.
  if (k < 0.5) return { kind: 'multi', r: rnd(12, 24), top: rnd(9.5, 12.5), v: [rnd(0.3, 0.8), 0.5, rnd(1.4, 1.9), 0], flashK: 1.2 };
  // A decaying cell: a wide, old anvil over a frayed, thinning column.
  if (k < 0.65) return { kind: 'old', r: rnd(12, 22), top: rnd(12, 14), v: [rnd(1.3, 1.9), 1, 1, rnd(0.5, 0.85)], flashK: 0.4 };
  // A mature cumulonimbus, its anvil and lean varied.
  return { kind: 'cb', r: rnd(9, 22), top: rnd(11.5, 14.5), v: [rnd(0.7, 1.5), rnd(0.3, 1), 1, 0], flashK: 1 };
}
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// The tower's frame without billows, as setTower in the shader builds it.
// The top climbs first; the anvil spreads once the top arrives.
function towerGeom(c: Cell) {
  const v = c.v || [1, 1, 1, 0];
  const rc = c.r * 0.36, base = 2.3, anv = smooth(0.3, 0.9, c.s) * (v[0] > 0 ? 1 : 0);
  const top = base + 3.5 + (c.top - base - 3.5) * smooth(0.05, 0.6, c.s);
  const len = c.r * 1.35 * anv * v[0] + 0.3, r1 = rc * (0.8 + 0.45 * anv);
  const r2 = clamp(rc * 0.7 + len * 0.42, r1 - len * 0.8, r1 + len * 0.8);
  return { rc, base, top, anv, len, r1, r2, lean: rc * 0.4 * v[1], ax: [Math.cos(c.shear), Math.sin(c.shear)] as Vec2 };
}
// A calmer storm retires its oldest cells; they die back over 40 s.
// A rising storm is arcade-quick: a cell every 1 to 3 s, in view, boiling up in 12 s.
// A steady storm adds one every 6 to 14 s, growing over 30 s.
// Each cell announces itself with a burst of lightning as it matures.
let cellNext = 0;
function stepCells(dt: number) {
  const want = Math.round(opts.storm * MAXCELL);
  for (let i = cells.length - 1; i >= 0; i--) {
    const c = cells[i];
    c.age += dt;
    c.s = clamp(Math.min(c.age / (c.grow || 30), (c.life - c.age) / 40));
    if (!c.told && c.s > 0.5) { c.told = true; c.burst = 2 + Math.floor(Math.random() * 2); c.next = t + rnd(0.05, 0.4); }
    if (c.age > c.life || c.x - cam.x < -120) cells.splice(i, 1);
  }
  const live = cells.filter(c => !c.dying);
  live.sort((a, b) => b.age - a.age);
  for (let n = live.length; n > want; n--) {
    const c = live[live.length - n];
    c.dying = true; c.life = Math.min(c.life, c.age + 40);
  }
  if (live.length < want && t > cellNext) {
    const rising = stormTarget > opts.storm + 0.02;
    // Half arrive in view, half far ahead; a rising storm builds in view.
    const c = newCell(!rising && Math.random() < 0.5);
    c.grow = rising ? 12 : 30;
    cells.push(c);
    cellNext = t + (rising ? rnd(1, 3) : rnd(6, 14));
  }
}
// A flash is a burst of strokes within about a second.
const flashes: Flash[] = [];
// A flash inside a tower sits at height y, in km.
function flash(x: number, z: number, big = 1, cell: Cell | null = null, y = cell ? rnd(3.5, cell.top - 1.5) : 2.4) {
  const strokes = [0];
  // A flash has one to five strokes, 50 to 220 ms apart.
  const n = 1 + Math.floor(Math.random() * (2 + opts.storm * 3));
  for (let i = 1; i < n; i++) strokes.push(strokes[i - 1] + rnd(0.05, 0.22));
  // Most flashes stay inside the cloud; one in ten shows a bolt, more when tapped.
  const bolt = Math.random() < (big > 1.1 ? 0.45 : 0.1);
  // Brightness is log-normal: most flashes are dim, a few blaze.
  // Size varies too: a small pulse in a cell, or a wide sheet.
  const k = clamp(0.55 * Math.exp(0.6 * randn()), 0.12, 2.2) * big;
  const r = clamp(4.5 * Math.exp(0.4 * randn()), 2, 11) * big;
  flashes.push({ x, z, y, r, k, strokes, age: 0, cell, level: 0, bolt });
  if (flashes.length > MAXFL) flashes.shift();
}
function flashLevel(f: Flash) {
  let s = 0;
  for (const st of f.strokes) { const a = f.age - st; if (a >= 0) s += Math.exp(-a / 0.07) * (a < 0.02 ? a / 0.02 : 1); }
  return s * f.k;
}
// Far storms beyond the cells flicker on the horizon, 180 to 320 km out.
let horizonNext = 0;
function stepFlashes(dt: number) {
  if (opts.storm > 0.15 && t > horizonNext) {
    horizonNext = t + rnd(2, 9) / opts.storm;
    // Out our side of the plane, within about 60 degrees of abeam.
    const a = rnd(-1.05, 1.05), r = rnd(180, 320);
    flash(cam.x + Math.sin(a) * r, cam.z + Math.cos(a) * r, 1.6);
  }
  for (let i = flashes.length - 1; i >= 0; i--) {
    const f = flashes[i];
    f.age += dt;
    if (f.age > f.strokes[f.strokes.length - 1] + 0.6) flashes.splice(i, 1);
  }
  for (const c of cells) {
    // A cell recharges between flashes: about one every 10 to 40 s, often a quick second one.
    if (c.next === undefined) c.next = t + rnd(1, 20);
    if (c.s > 0.3 && t > c.next) {
      c.next = t + (Math.random() < 0.3 ? rnd(0.4, 1.6) : rnd(4, 15) / (0.5 + opts.storm) / (c.flashK || 1));
      // A burst runs its flashes in quick order: a new cell's few, or a cauldron's many.
      if ((c.burst as number) > 0) {
        c.burst!--; c.next = t + (c.cauldron ? rnd(0.06, 0.35) : rnd(0.3, 0.9));
        if (!c.burst) c.cauldron = false;
      } else if (c.s > 0.6 && Math.random() < 0.07 * (c.flashK || 1)) {
        // Now and then a mature cell boils over: six to twelve flashes in a few seconds.
        c.burst = 6 + Math.floor(Math.random() * 7); c.cauldron = true; c.next = t + rnd(0.06, 0.3);
      }
      const g = towerGeom(c), [ax, az] = g.ax;
      // Most flashes sit in the core.
      // A mature cell also sends some through its anvil.
      // Flashes follow the cloud's charge layers.
      // Most run mid-level in the core, at 6 to 8 km.
      // Some spread through the anvil; a few sit low, near the base.
      const zone = Math.random();
      if (g.anv > 0.5 && zone < 0.25) {
        const u = g.lean + rnd(0.15, 0.85) * g.len, v = rnd(-0.5, 0.5) * g.r1;
        flash(c.x + ax * u - az * v, c.z + az * u + ax * v, 1, c, g.top - rnd(0.6, 2.4));
      } else {
        const low = zone > 0.82;
        const y = clamp(low ? rnd(3.2, 5) : 7 + 1.1 * randn(), g.base + 1, g.top - 1.5);
        const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * g.rc * (low ? 0.5 : 0.75);
        const l = g.lean * ((y - g.base) / (g.top - g.base)) ** 2;
        flash(c.x + ax * l + Math.cos(a) * r, c.z + az * l + Math.sin(a) * r, 1, c, y);
      }
      // A big flash can throw a red sprite high over the cell.
      if (opts.storm > 0.4 && Math.random() < 0.03 * opts.storm) sprite(c);
    }
  }
  // Inside a storm's fog bank, flashes go off close by and light the whole murk.
  if (fog.level > 0.3 && opts.storm > 0.2 && Math.random() < fog.level * opts.storm * 0.35 * dt) {
    flash(cam.x + rnd(-5, 5), cam.z + rnd(0.5, 6), rnd(0.5, 1.1));
  }
  // A heavy storm also flashes inside the deck all round the plane.
  if (opts.storm > 0.3 && Math.random() < (opts.storm - 0.3) * 0.12 * dt) {
    const a = rnd(0.2, PI - 0.2), r = rnd(15, 140);
    flash(cam.x + Math.cos(a) * r, cam.z + Math.sin(a) * r, rnd(0.6, 1.3));
  }
}

/* ---------- storm weather ---------- */
// Sprites: red glows 50 to 90 km up.
// Each lasts a fraction of a second.
const sprites: Sprite[] = [];
// They stand over the storm's far side, low enough to see.
function sprite(c: Cell) {
  const dx = c.x - cam.x, dz = c.z - cam.z, k = Math.max(1, rnd(260, 420) / Math.hypot(dx, dz));
  sprites.push({ x: cam.x + dx * k, z: cam.z + dz * k, age: -rnd(0.03, 0.12), life: rnd(0.15, 0.4), seed: rnd(0, 100), level: 0 });
  if (sprites.length > 2) sprites.shift();
}
// Fog banks: the plane flies into thick cloud now and then.
// An episode rises, holds and clears.
// A heavier storm brings more of them.
const fog: { level: number; ep: FogEp | null; hold: number | null } = { level: 0, ep: null, hold: qs.has('fog') ? +qs.get('fog')! : null };
// The wing's Rushing fog: the shared values, thinned by the fog's level.
// The fog has no ground and no gust fronts up here.
const rushValues = fxValues(RUSHFOG_FX, 'window');
const RUSH_KEYS = ['puff', 'curtain', 'bank', 'cover', 'size', 'near', 'far', 'steps', 'tail', 'tailSteps'];
function rushNow() {
  const v = rushValues, k = smooth(0.05, 0.5, fog.level);
  return rushUniforms({ ...v, drift: 0, gust: 0, puff: v.puff * k, curtain: v.curtain * k, bank: v.bank * k, cover: 2 * v.cover * fog.level, steps: Math.min(v.steps, Q().fog) });
}
function stepWeather(dt: number) {
  for (let i = sprites.length - 1; i >= 0; i--) {
    const sp = sprites[i];
    sp.age += dt;
    sp.level = sp.age < 0 ? 0 : Math.min(1, sp.age / 0.03) * Math.exp(-Math.max(sp.age - 0.03, 0) / (sp.life * 0.5));
    if (sp.age > sp.life * 3) sprites.splice(i, 1);
  }
  if (fog.hold != null) { fog.level = fog.hold; return; }
  if (!fog.ep && opts.storm > 0.3 && Math.random() < (opts.storm - 0.3) * 0.03 * dt) {
    fog.ep = { age: 0, rise: rnd(2, 5), hold: rnd(4, 18), fall: rnd(3, 7), peak: rnd(0.55, 1) };
  }
  // In calm air the plane cuts briefly through thin cloud.
  // Broken cloud gives a pass every 50 s; clear sky gives none.
  if (!fog.ep && !reduce && opts.storm <= 0.3 && Math.random() < clamp((0.62 - opts.cloud) / 0.24) * 0.04 * dt) {
    fog.ep = { age: 0, rise: rnd(0.8, 1.6), hold: rnd(3, 8), fall: rnd(1, 2.5), peak: rnd(0.35, 0.5) };
  }
  let goal = 0;
  const e = fog.ep;
  if (e) {
    e.age += dt;
    goal = e.peak * Math.min(smooth(0, e.rise, e.age), 1 - smooth(e.rise + e.hold, e.rise + e.hold + e.fall, e.age));
    if (e.age > e.rise + e.hold + e.fall) fog.ep = null;
  }
  // Thin wisps drift by between the banks.
  goal = Math.max(goal, opts.storm > 0.3 ? (opts.storm - 0.3) * 0.25 * (0.5 + 0.5 * Math.sin(t * 0.07)) : 0);
  fog.level += (goal - fog.level) * (1 - Math.exp(-dt / 0.6));
}

/* ---------- climb and dive ---------- */
// The stick works as a yoke: Down pulls the nose up, Up pushes it down.
// Full stick asks for 5 degrees; a slow, well-damped spring moves the nose there.
// The plane climbs along its nose: the cruise speed times the sine of the pitch.
// That is about 22 m/s at 5 degrees: a firm airliner climb or descent.
// The path follows the nose about 4 s later, as a heavy aircraft's does.
// Near each height limit the request fades, so the plane levels off.
const PITCH_MAX = 5 * D2R;
const climb = { vs: 0, rate: 0, skyAlt: ALT, baking: false };
function stepClimb(dt: number) {
  const room = stick.pitch > 0 ? ALT_HI - alt : alt - ALT_LO;
  const want = stick.pitch * PITCH_MAX * clamp(room / 0.4);
  // A natural frequency of 0.7 rad/s and a damping of 0.9.
  const w = 0.7, z = 0.9, h = Math.min(dt, 0.05);
  climb.rate += ((want - pitch) * w * w - 2 * z * w * climb.rate) * h;
  pitch += climb.rate * h;
  climb.vs += (SPEED * Math.sin(pitch) - climb.vs) * (1 - Math.exp(-dt / 4));
  alt = clamp(alt + climb.vs * dt, ALT_LO, ALT_HI);
  rebakeSky();
}
// The sky table and the horizon dip follow the height, 0.2 km at a time.
// The bake runs in a worker; a new hour drops a stale result.
function rebakeSky() {
  if (climb.baking || Math.abs(alt - climb.skyAlt) < 0.2) return;
  climb.baking = true;
  const a = alt, hor = horizonEl(a), hour = opts.hour, h = HOURS[hour] || HOURS.dusk;
  offThread('../shared/skybake.js', bake, [a, hor + h.rel * D2R, h.E!]).then(b => {
    climb.baking = false;
    if (opts.hour !== hour) return;
    HOR = hor; climb.skyAlt = a;
    buildSky(b); uploadSky();
  }, () => { climb.baking = false; });
}

/* ---------- head and glass ---------- */
// Drag moves the head; hover adds a small sway on mouse devices.
const head = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, hx: 0, hy: 0, thx: 0, thy: 0 };
function moveHead(dx: number, dy: number, dz: number) {
  head.tx = clamp(head.tx + dx, REACH.x[0], REACH.x[1]);
  head.ty = clamp(head.ty + dy, REACH.y[0], REACH.y[1]);
  head.tz = clamp(head.tz + dz, REACH.z[0], REACH.z[1]);
}
// A test hook: ?peer=x,y,z leans the head at the start, for screenshots.
if (qs.has('peer')) { moveHead(...(qs.get('peer')!.split(',').map(v => +v || 0) as Vec3)); head.x = head.tx; head.y = head.ty; head.z = head.tz; }
/* ---------- St Elmo's fire and strikes ---------- */
// Deep in a storm cloud violet streamers burn on sharp points.
// It is rare: one deep bank in five, after sunset.
// A strike on the plane flares it for about 2 s.
// ?elmo keeps it lit in any deep fog, for a look.
const ELMO_ODDS = 0.2, elmoHeld = qs.has('elmo');
const elmo = { level: 0, surge: 0, bank: null as FogEp | null, from: 0, until: 0 };
function stepElmo(dt: number) {
  const field = reduce ? 0 : smooth(0.55, 0.95, opts.storm) * smooth(0.15, 0.6, fog.level);
  // Each bank rolls once, Cozy's bank too.
  if (fog.ep !== elmo.bank) {
    elmo.bank = fog.ep;
    if (fog.ep && fog.ep.peak > 0.7 && dayK() < 0.2 && Math.random() < ELMO_ODDS) {
      elmo.from = t + fog.ep.rise + rnd(0, 0.5) * fog.ep.hold;
      elmo.until = elmo.from + rnd(5, 10);
    }
  }
  // The corona swells and ebbs on its own slow beat.
  const on = elmoHeld || (t > elmo.from && t < elmo.until) ? field : 0;
  elmo.level += (on * (0.6 + 0.4 * Math.sin(t * 1.3) * Math.sin(t * 0.37)) - elmo.level) * Math.min(1, dt);
  elmo.surge *= Math.exp(-dt / 0.9);
  // Now and then a strike finds the plane in the thick of it.
  // In the thick of it, one comes about every half minute.
  if (field > 0.5 && Math.random() < 0.03 * field * dt) strike();
}
let strikeT = -9;
function strike() {
  if (t - strikeT < 3) return;
  strikeT = t;
  elmo.surge = 1;
  // The bolt's light whites out the view; it burns at the plane's own height.
  flash(cam.x + 0.05, cam.z + 0.03, 3, null, alt);
  if (!reduce) turb.a[1] += 4;
  crack();
}
// A strike cracks through the hull like a shot, then booms low.
function crack() {
  const ac = kit.live();
  if (!ac || !sound.on) return;
  const n = Math.round(ac.sampleRate * 1.4), buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0);
  let b = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1, a = i / ac.sampleRate;
    b = (b + 0.05 * w) / 1.05;
    ch[i] = w * Math.exp(-a / 0.012) * 0.9 + b * 4 * Math.exp(-a / 0.4);
  }
  const src = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = buf; lp.type = 'lowpass'; lp.frequency.value = 2400; g.gain.value = 0.8;
  src.connect(lp).connect(g).connect(kit.out!);
  src.start();
}

/* ---------- shade and dimming ---------- */
// The shade: 0 open, 1 shut; it eases toward the finger.
const shade = { s: +(saved('shade') || 0), goal: +(saved('shade') || 0) };
const SHADE_EXT = WIN.out[1] + (WIN.inn[1] - WIN.out[1]) * WIN.slot / WIN.depth;
// The shade's lower edge, in window metres.
const shadeEdge = (s: number) => SHADE_EXT - 0.012 - s * (2 * SHADE_EXT - 0.012);
// The point at depth z the eye sees at screen pixel (x, y).
function panePoint(x: number, y: number, z: number): Vec2 {
  setBasis();
  const d = [0, 1, 2].map(i => basis.Fa[i] * basis.focal + basis.Ra[i] * (x - W / 2) + basis.Ua[i] * (y - H / 2));
  const s = (z - basis.eye[2]) / d[2];
  return [basis.eye[0] + d[0] * s, basis.eye[1] + d[1] * s];
}
// The glass dims in five steps, from clear to deep blue.
// The tint spreads from the rim inward: the edge leads, the centre follows.
const dim = { edge: opts.dim / 4, core: opts.dim / 4 };
const DIM_K = [4.6, 3.3, 2.2];
// Light through the tinted pane, per colour channel.
const dimT = (v: number) => DIM_K.map(k => Math.exp(-v * k));

/* ---------- loop ---------- */
let raf = 0, last = 0, visible = true, ready = false;
const spr = new Float32Array(8);
const fl = new Float32Array(MAXFL * 4), tw = new Float32Array(MAXCELL * 4), twB = new Float32Array(MAXCELL * 4), twC = new Float32Array(MAXCELL * 4), twD = new Float32Array(MAXCELL * 4);
function frameFn(now: number) {
  raf = 0;
  if (broken) return;
  // Film holds its frame rate; a skipped tick draws nothing, and dt adds up.
  if (filmHeld() && (filmTick.fps = film!.look.fps, !filmTick.due(now))) { if (visible) raf = requestAnimationFrame(frameFn); return; } // film-trial
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
  last = now;
  step(dt);
  render();
  if (visible) raf = requestAnimationFrame(frameFn);
}
function wake() { if (visible && ready && !broken && !raf) { last = 0; raf = requestAnimationFrame(frameFn); } }
// Turbulence: in a storm the plane meets bumpy patches, 5 to 20 s long, with calm between.
// One smooth gust field drives it all: the cabin's jolts, the wing's flex, the rumble.
// gw: vertical gust in m/s, up positive. gl: sideways gust.
// Each is a slow swell (2 s) plus a fast chop (0.35 s), as real air turbulence has.
// vz: the plane's own climb rate, which follows the gust about a second late.
const rough = { level: 0, until: -1 };
const turb = { x: 0, y: 0, vx: 0, vy: 0, on: false, until: 0, level: 0, a: [0, 0, 0, 0], gw: 0, gl: 0, vz: 0, vl: 0 };
// A standard normal sample.
const randn = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random());
function stepTurb(dt: number) {
  const s = reduce ? 0 : opts.storm;
  if (t > turb.until) {
    turb.on = !turb.on && Math.random() < 0.3 + 0.6 * s;
    turb.until = t + (turb.on ? rnd(5, 20) : rnd(15, 60));
  }
  // Inside a thick fog bank the air is rough whatever the storm.
  // The dense core is the roughest air of all, rougher than a full storm.
  const inFog = reduce ? 0 : smooth(0.2, 0.8, fog.level) * 0.9 + smooth(0.75, 1, fog.level) * 0.5;
  // Rough air after Cozy quiet flight eases in over 2 s and out over 6 s.
  rough.level += ((t < rough.until && !reduce ? 1 : 0) - rough.level) * Math.min(1, dt / (t < rough.until ? 2 : 6));
  turb.level += (Math.max(turb.on ? s : 0, inFog, rough.level) - turb.level) * Math.min(1, dt / 1.5);
  // Gust strength: about 3.5 m/s at full, moderate turbulence.
  const sig = 3.5 * turb.level * (1 + 0.7 * rough.level), h = Math.min(dt, 0.05);
  // Rough air chops faster: every band's time shortens.
  const fast = 1 + 2 * rough.level;
  // Four noise bands: slow and fast, vertical and sideways.
  [[2.0, 1], [0.35, 0.5], [2.4, 0.4], [0.4, 0.2]].forEach(([tau, k], i) => {
    tau /= fast;
    turb.a[i] += -turb.a[i] / tau * h + sig * k * Math.sqrt(2 * h / tau) * randn();
  });
  turb.gw = turb.a[0] + turb.a[1];
  turb.gl = turb.a[2] + turb.a[3];
  // The plane lifts with an updraft; its lag is the jolt you feel.
  const az = (turb.gw - turb.vz) / 1.1, al = (turb.gl - turb.vl) / 1.1;
  turb.vz += az * h; turb.vl += al * h;
  // An upward lurch leaves the eye behind: it dips, and the spring brings it back.
  // The spring is critically damped, so the head settles without a bob.
  turb.vy += (-0.07 * az - 40 * turb.y - 13 * turb.vy) * h;
  turb.vx += (-0.035 * al - 40 * turb.x - 13 * turb.vx) * h;
  turb.x += turb.vx * h; turb.y += turb.vy * h;
}
// Calm air flexes the wing with a slow swell and a faint chop.
// The tip moves about 7 cm; the cabin stays steady.
const calm = { a: [0, 0], gw: 0 };
function stepCalm(dt: number) {
  const h = Math.min(dt, 0.05);
  // The strength drifts, and rough air replaces it.
  const patch = 0.65 + 0.35 * Math.sin(t * 0.09) * Math.sin(t * 0.037 + 1);
  const sig = reduce ? 0 : patch * clamp(1 - turb.level);
  [[2.5, 1.2], [0.35, 0.3]].forEach(([tau, k], i) => {
    calm.a[i] += -calm.a[i] / tau * h + sig * k * Math.sqrt(2 * h / tau) * randn();
  });
  calm.gw = calm.a[0] + calm.a[1];
}
// A big push on the slider answers at once: a flash in the nearest cell or the deck, and a lurch.
let kickT = -9;
function stormKick(v: number) {
  if (reduce || t - kickT < 1.2) return;
  kickT = t;
  const c = cells.filter(c => c.s > 0.3).sort((a, b) => Math.hypot(a.x - cam.x, a.z - cam.z) - Math.hypot(b.x - cam.x, b.z - cam.z))[0];
  if (c) flash(c.x, c.z, 1.3, c);
  else flash(cam.x + rnd(10, 60), cam.z + rnd(25, 90), 1.3);
  turb.a[1] += (Math.random() < 0.5 ? -1 : 1) * 3 * v;
}
// The slider sets a target; the weather builds fast and calms slowly.
let stormTarget = opts.storm;
// cozyBack holds the storm from before Cozy, or null outside Cozy.
let cozyBack: number | null = null;
function endCozy() {
  if (cozyBack == null) return;
  stormTarget = cozyBack;
  cozyBack = null;
  ui.slider?.set(stormTarget);
}
// Cozy quiet flight is a joke: it throws the flight into its worst weather.
// Full storm, the thick fog bank, and 40 s of fast, hard turbulence.
function cozy() {
  // A second press extends the flight and keeps the first value.
  // Cozy never saves the storm, so a reload restores the weather.
  cozyBack ??= stormTarget;
  stormTarget = 1;
  ui.slider?.set(1);
  fog.ep = { age: 0, rise: 3, hold: 30, fall: 7, peak: 1 };
  rough.until = t + 40;
  stormKick(1);
  wake();
}
// The wing light switches on at once and dies in a blink.
const wlight = { on: false, level: 0 };
function step(dt: number) {
  t += dt;
  if (t > rough.until) endCozy();
  // The storm builds fast and calms slowly.
  opts.storm += (stormTarget - opts.storm) * Math.min(1, dt / (stormTarget > opts.storm ? 4 : 20));
  if (Math.abs(stormTarget - opts.storm) < 1e-3) opts.storm = stormTarget;
  stepTurb(dt);
  stepCalm(dt);
  stepAurora(dt);
  // The plane cruises at a steady pace.
  const dx = (reduce ? SPEED * 0.4 : SPEED) * dt;
  cam.x += dx; van.x += van.dir * dx;
  // The bank breathes between about 3 and 9 degrees.
  if (!reduce) stepBank(dt);
  stepClimb(dt);
  setAtt();
  const k = 1 - Math.exp(-dt / 0.35);
  // The head eases toward its target, so moves feel bodily.
  const kh = 1 - Math.exp(-dt / 0.18);
  head.x += (head.tx - head.x) * kh; head.y += (head.ty - head.y) * kh; head.z += (head.tz - head.z) * kh;
  head.hx += (head.thx - head.hx) * k; head.hy += (head.thy - head.hy) * k;
  const goal = opts.dim / 4;
  dim.edge += (goal - dim.edge) * (1 - Math.exp(-dt / (reduce ? 0.15 : 0.7)));
  dim.core += (dim.edge - dim.core) * (1 - Math.exp(-dt / (reduce ? 0.15 : 1.8)));
  wlight.level += ((wlight.on ? 1 : 0) - wlight.level) * Math.min(1, dt / (wlight.on ? 0.05 : 0.12));
  shade.s += (shade.goal - shade.s) * Math.min(1, dt / 0.08);
  stepElmo(dt);
  stepCells(dt);
  stepFlashes(dt);
  stepWeather(dt);
  stepRumble();
  stepEvents(dt);
}
// An anticollision strobe: two hard 50 ms pulses, 120 ms apart, no afterglow.
const pulse = (p: number) => (p < 0.05 || (p >= 0.12 && p < 0.17) ? 1.25 : 0);
// How far the sun is up, 0 to 1; the moon counts as night.
const dayK = () => (sky.h.moon ? 0 : smooth(-2, 8, sky.h.rel));
// The strobe runs at night and in bad weather only (Tom, 2026-11-15).
// Bad weather is a storm, rain or a fog bank.
const strobeOn = () => Math.max(1 - smooth(0.2, 0.6, dayK()), smooth(0.2, 0.45, opts.storm), smooth(0.08, 0.3, fog.level), opts.rain > 0 ? 1 : 0);
// The wingtip strobe double-flashes every 1.6 seconds.
// By day it burns brighter against the sky, as the real lamp reads at noon.
function strobe() { return pulse(t % 1.6) * (1 + 5 * dayK()) * strobeOn(); }
// Daylight swamps the tip lights' glow on the skin and in fog.
const lampK = () => 1 - 0.92 * dayK();
const fogStrobe = () => (reduce ? 0 : pulse(t % 1.6) * lampK() * strobeOn());
// The sun lights a fog bank from inside; storms and thick cores dim it.
// Moonlight stays out, so night fog keeps its look.
function fogSun() {
  const k = sky.h.moon ? 0 : 0.05 * smooth(-0.05, 0.3, sky.sun[1] + 0.1) * (1 - 0.85 * opts.storm) * (1 - 0.6 * smooth(0.35, 1, fog.level));
  return sky.sunL.map(v => v * k);
}
// The aurora shows at midnight only, when Settings allow it.
// The aurora comes in rare episodes at midnight: one to three minutes, every four to fifteen.
// Settings can still forbid it.
const aurora = { level: 0, on: false, next: rnd(40, 240), until: 0 };
function stepAurora(dt: number) {
  const allowed = opts.hour === 'night' && opts.aurora === 'on';
  if (!aurora.on && t > aurora.next) { aurora.on = true; aurora.until = t + rnd(60, 180); }
  if (aurora.on && t > aurora.until) { aurora.on = false; aurora.next = t + rnd(240, 900); }
  // It swells and fades over about twenty seconds.
  const want = allowed && aurora.on ? 1 : 0;
  aurora.level += (want - aurora.level) * Math.min(1, dt / 20);
}
const auroraOn = () => aurora.level;
/* ---------- events ---------- */
// Rare sights happen on their own: a meteor, a rocket launch, a passing jet.
// Sights are rare: the first comes after one to three minutes, then every four to ten.
const EV: {
  wait: number; meteor: MeteorEv | null; rocket: RocketEv | null; jet: JetEv | null; boom: BoomEv | null;
  held?: boolean; started?: boolean;
} = { wait: rnd(60, 180), meteor: null, rocket: null, jet: null, boom: null };
// A test hook: ?event=meteor, fireball, rocket or jet calls that sight soon and often.
const forced = qs.get('event');
if (forced) EV.wait = 2;
// ?at=seconds starts the called sight part-way in; ?hold=1 freezes the sights there.
const atT = +(qs.get('at') as string) || 0, hold = qs.has('hold');
function startEvent(want: string | null = null) {
  const call = want || forced;
  const pool: string[] = [];
  if (!EV.meteor) pool.push('meteor', 'meteor');
  if (!EV.rocket) pool.push('rocket');
  if (!EV.jet) pool.push('jet');
  if (!EV.boom && Math.random() < 0.15) pool.push('boom');
  if (!pool.length && !call) return;
  const kind = call ? (call === 'fireball' ? 'meteor' : call) : pool[Math.floor(Math.random() * pool.length)];
  if (kind === 'meteor') EV.meteor = newMeteor(call === 'fireball' ? true : call === 'meteor' ? false : null);
  // The rocket heads downrange from its pad.
  // It lifts off 220 to 320 km out, so its whole climb fits the window.
  // The test hook launches it abeam of the window at the ?at moment, 280 km out.
  // It heads about 50 degrees off the line of sight: its bell shows from the side.
  if (kind === 'rocket') {
    const x = cam.x + (forced ? 4 + SPEED * atT : rnd(-60, 120)), z = cam.z + (forced ? 280 : rnd(220, 320));
    EV.rocket = { x, z, hd: Math.atan2(z - cam.z, x - cam.x) + (Math.random() < 0.5 ? 1 : -1) * rnd(0.6, 1.1), s: 0 };
  }
  // The impact is rare on its own; the Sights button calls it any time.
  // The impactor strikes 110 to 160 km out, close enough to loom over the wing.
  if (kind === 'boom') EV.boom = { x: cam.x + rnd(25, 60), z: cam.z + rnd(110, 160), s: 0, seed: -rnd(1, 90), hd: rnd(0, TAU), shake: 0,
    // Ejecta: rock thrown out at 2 to 5 km/s, in arcs under a strong, toy gravity.
    ejecta: Array.from({ length: 36 }, () => { const a = rnd(0, TAU), e = rnd(0.45, 1.3), v = rnd(2, 5); return { vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v, vz: Math.sin(a) * Math.cos(e) * v, life: rnd(20, 45) }; }) };
  if (kind === 'jet') EV.jet = { x: cam.x + (call ? 30 : rnd(45, 60)), z: cam.z + rnd(6, 14), y: rnd(10.5, 11.6), s: 0, hist: [] };
}

// A meteor streaks across the part of the sky the window shows.
// One in four is a fireball: slower, green, with a glowing train.
function newMeteor(fireWant: boolean | null = null): MeteorEv {
  setBasis();
  // Start 6 to 24 degrees up, near the window's own bearing.
  const F = basis.F, azC = Math.atan2(F[0], F[2]);
  const fire = fireWant ?? Math.random() < 0.25;
  // A fireball comes in from high above the window and falls steeply.
  const elA = (fire ? rnd(16, 19) : rnd(6, 24)) * D2R;
  const dir = (a: number, e: number): Vec3 => [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  // Fall at a slant, and end above the horizon.
  const len = fire ? rnd(0.24, 0.3) : rnd(0.12, 0.3), th = fire ? rnd(-1.85, -1.3) : rnd(-2.6, -0.5);
  // A fireball's path centres on the window, so its whole fall stays in view.
  const dAz = Math.cos(th) * len / Math.cos(elA);
  const azA = fire ? azC + rnd(-0.1, 0.1) - dAz / 2 : azC + rnd(-0.45, 0.45);
  const A = dir(azA, elA);
  const elB = Math.max((fire ? 4 : 3) * D2R, elA + Math.sin(th) * len), azB = azA + dAz;
  const B = dir(azB, elB);
  // tail: how far behind the head the glow persists, as a share of the path.
  return { A, B, fire, dur: fire ? rnd(5, 6.5) : rnd(0.6, 1.2), age: 0, p: 0, tail: fire ? 0.25 : 0.12, b: 0, train: 0, trainAge: 0, seed: rnd(0, 100), hue: Math.random() };
}

// Rocket path, u seconds after lift-off: height and downrange in km.
// The engine burns for ROCKET_T; the trail then lingers for ROCKET_FADE.
const ROCKET_T = 75, ROCKET_FADE = 150;
const rocketAt = (r: RocketEv, u: number): Vec3 => {
  // Past cutoff the stack coasts at its last speed, and gravity bends the climb.
  const c = Math.max(0, u - ROCKET_T), f = Math.min(u, ROCKET_T) / ROCKET_T;
  const h = 120 * f ** 1.6 + 192 / ROCKET_T * c - 0.0047 * c * c, dr = 120 * f * f + 240 / ROCKET_T * c;
  return [r.x + Math.cos(r.hd) * dr, h, r.z + Math.sin(r.hd) * dr];
};
// The engine's thrust: full, then gone about a second after cutoff.
const thrustOf = (r: RocketEv) => 1 - smooth(0, 1.2, r.s - ROCKET_T);
// World point relative to the eye, from map x, height and map z.
const rel = (x: number, h: number, z: number): Vec3 => { const X = x - cam.x, Z = z - cam.z; return [X, h - alt - (X * X + Z * Z) / 12742, Z]; };
// True when a point above the ground stands in sunlight, past the Earth's shadow.
function sunlit(p: Vec3) {
  const P = [p[0], 6371 + alt + p[1], p[2]], b = dot(P, sky.sun), r2 = dot(P, P);
  const rmin = b < 0 ? Math.sqrt(Math.max(0, r2 - b * b)) : Math.sqrt(r2);
  return clamp((rmin - 6371 - 12) / 10);
}

// Jump a fresh sight forward by T seconds, for the test hook.
function skipTo(T: number) {
  for (let k = 0; k < T * 20; k++) stepEvents(0.05, true);
}
function stepEvents(dt: number, skipping = false) {
  if (hold && !skipping && !EV.held) { EV.held = true; if (atT && forced) { EV.wait = 0; } }
  if (hold && !skipping && EV.started) return;
  EV.wait -= dt;
  if (EV.wait <= 0 && !skipping) { startEvent(); EV.started = true; if (forced && atT) skipTo(atT); EV.wait = forced ? (({ rocket: 240, jet: 90, boom: 280, fireball: 25 } as Record<string, number>)[forced] || 6) : rnd(240, 600) * (reduce ? 2.5 : 1); }
  const m = EV.meteor;
  if (m) {
    m.age += dt;
    m.p = clamp(m.age / m.dur);
    // It brightens, flares near its end, then its train lingers.
    // A plain meteor swells and dies.
    // A fireball arrives already burning, bursts as it breaks up, then flares at the end.
    const burst = m.fire ? 4 * Math.exp(-(((m.p - 0.62) / 0.035) ** 2)) + 2 * Math.exp(-(((m.p - 0.94) / 0.03) ** 2)) : 0;
    const env = m.fire ? Math.min(1, m.p / 0.05) * Math.sin(Math.PI * (0.35 + 0.65 * m.p)) ** 0.5 : Math.sin(Math.PI * m.p) ** 0.6;
    m.b = m.age < m.dur ? env * (m.fire ? 1.6 : 1.1) + burst : 0;
    m.train = m.fire ? (m.age < m.dur ? 0.6 * m.p : 0.6 * Math.exp(-(m.age - m.dur) / 14)) : 0;
    m.trainAge = m.age < m.dur ? 0 : clamp((m.age - m.dur) / 40);
    if (m.age > m.dur + (m.fire ? 40 : 0.5)) EV.meteor = null;
  }
  const r = EV.rocket;
  if (r) { r.s += dt; if (r.s > ROCKET_T + ROCKET_FADE) EV.rocket = null; }
  const bm = EV.boom;
  if (bm) {
    bm.s += dt;
    const u = bm.s - BOOM_HIT;
    // The flash: a hard peak at impact, then a long glow as the fireball rises.
    bm.flash = u < 0 ? 0 : 1.5 * Math.exp(-u / 2.5) + 0.12 * Math.exp(-u / 40);
    bm.crater = u < 0 ? 0 : Math.min(1, u / 2) * Math.exp(-u / 200);
    bm.ring = u < 0 ? 0 : u * 2.4;
    bm.ringK = u < 0 ? 0 : Math.exp(-u / 30);
    // The ground shakes at impact; the shock front shakes the plane on arrival.
    const q = bm.ring - Math.hypot(bm.x - cam.x, bm.z - cam.z);
    bm.shake = u < 0 ? 0 : 0.25 * Math.exp(-u / 1.5) + (q > 0 ? Math.exp(-q / 8) * Math.min(1, q / 0.5) : 0);
    if (bm.s > 270) EV.boom = null;
  }
  const j = EV.jet;
  if (j) {
    j.s += dt;
    // It flies the other way, so it closes at about twice cruise speed.
    j.x -= 0.25 * dt;
    if (!j.hist.length || j.s - j.hist[j.hist.length - 1].s > 2) j.hist.push({ x: j.x, s: j.s });
    if (j.hist.length > 24) j.hist.shift();
    if (j.x - cam.x < -40) EV.jet = null;
  }
}

// The impactor dives in over BOOM_HIT seconds from 160 km up, along a slant.
const BOOM_HIT = 8;
const boomAt = (b: BoomEv, f: number): Vec3 => {
  const back = 220 * (1 - f);
  return [b.x - Math.cos(b.hd) * back, 160 * (1 - f) ** 1.15, b.z - Math.sin(b.hd) * back];
};
// The fireball, u seconds after impact: radius, centre height, squash, life.
// It grows and rises; after 10 s it flattens into the mushroom cap.
function capAt(b: BoomEv, u: number) {
  const R = 20 * (1 - Math.exp(-u / 4)) + u * 0.04, sq = 1 - 0.45 * clamp((u - 10) / 40);
  return { R, y: R * sq * 0.95 + u * 0.12, sq, life: Math.min(1, u / 0.3) * (b.s > 230 ? Math.max(0, (270 - b.s) / 40) : 1) };
}
// The mushroom stem, as a cell for the tower volume; it rises under the cap.
function boomCell(b: BoomEv): Cell | null {
  const u = b.s - BOOM_HIT;
  if (u <= 6) return null;
  const cap = capAt(b, u);
  return { x: b.x, z: b.z, r: 5 + Math.min(4, u * 0.05), top: Math.max(4.5, cap.y - cap.R * cap.sq * 0.4), s: Math.min(1, (u - 6) / 6) * (b.s > 230 ? Math.max(0, (270 - b.s) / 40) : 1),
    seed: b.seed, shear: b.hd, glow: 6 * b.flash! + 3 * b.crater! };
}

// Trails: rocket plume and contrail, as chains of points with a radius and a colour.
// A zero radius breaks one chain from the next.
const TRAIL_N = 128;
const trA = new Float32Array(TRAIL_N * 4), trB = new Float32Array(TRAIL_N * 4);
const trailData = new Float32Array(TRAIL_N * 8);
const trailTex = new THREE.DataTexture(trailData, TRAIL_N, 2, THREE.RGBAFormat, THREE.FloatType);
trailTex.minFilter = trailTex.magFilter = THREE.NearestFilter;
function trailUniforms() {
  trA.fill(0); trB.fill(0);
  let n = 0;
  // shell: 0 draws a soft tube; 1 draws a hollow sheet, brightest at its rim.
  const push = (p: Vec3, rad: number, col: number[], shell = 0) => { if (n < TRAIL_N) { trA.set([...p, rad], n * 4); trB.set([...col, shell], n * 4); n++; } };
  const end = () => push([0, 0, 0], 0, [0, 0, 0]);
  const r = EV.rocket;
  if (r) {
    const sNow = Math.min(r.s, ROCKET_T), off = Math.max(0, r.s - ROCKET_T);
    // The trail hangs in the sky, then fades to nothing.
    const fade = 1 - smooth(15, ROCKET_FADE, off);
    // Exhaust in sunlight high over the dark ground: blue-white, as in the twilight jellyfish.
    const sunCol = sky.h.moon ? [0.005, 0.006, 0.008] : [0.1, 0.12, 0.15];
    // Exhaust in the Earth's shadow is plain smoke, lit only by the sky.
    const smoke = sky.amb.map((v, c) => v * 0.5 + sky.sunL[c] * 0.02);
    const STAGE = ROCKET_T * 0.55;
    // Winds shear the trail: each height drifts its own way, faster up high.
    // At 100 km they reach about 45 m/s.
    const wind = (h: number, age: number): Vec3 => {
      const a = h * 0.19 + r.hd * 3, k = (0.004 + 0.0004 * h) * age;
      return [Math.cos(a) * k, 0, Math.sin(a) * k];
    };
    const at = (u: number, age: number): Vec3 => { const [x, h, z] = rocketAt(r, u), w = wind(h, age); return [x + w[0], h, z + w[2]]; };
    for (let i = 0; i < 40; i++) {
      const u = sNow * (i / 39) ** 0.8, age = r.s - u;
      const [x, h, z] = at(u, age), p = rel(x, h, z);
      const lit = sunlit(p);
      // The trail spreads with age, faster in thin air; 5 km wide at most.
      const rad = Math.min(5, 0.1 + age * (0.004 + 0.002 * Math.max(h - 20, 0)));
      // Spread exhaust thins: its glow falls as the trail widens.
      const thin = (0.12 / rad) ** 0.7;
      // Staging leaves a short gap in the trail.
      const gap = 1 - 0.85 * Math.exp(-(((u - STAGE) / 1.2) ** 2));
      const col = [0, 1, 2].map(c => (sunCol[c] * lit * 1.6 + smoke[c] * (1 - lit) * 0.15) * thin * gap * fade);
      push(p, rad, col, 0.3 * clamp((h - 50) / 40));
    }
    end();
    const thrust = thrustOf(r), glint = 0.3 * Math.exp(-off / 14);
    if (thrust > 0 || glint > 0.005) {
      const [x, h, z] = rocketAt(r, r.s), head = rel(x, h, z);
      // The flame: a short hot plume behind the head; it lengthens and blues in thin air.
      // At cutoff it shrinks to the stack, a dim point that coasts on.
      const [x0, h0, z0] = rocketAt(r, Math.max(0, r.s - 0.05 - (1.45 + h * 0.02) * thrust));
      const hot = h < 40 ? [1.0, 0.62, 0.3] : [0.75, 0.8, 1.0];
      const k = Math.min(1, r.s / 2) * (0.85 + 0.15 * Math.sin(t * 37)) * thrust;
      const dot1 = off > 0 ? glint * (1 - thrust) : 0;
      push(head, 0.08 + Math.min(h, 120) * 0.004, hot.map(v => v * (0.9 * k + dot1)));
      push(rel(x0, h0, z0), 0.25 + h * 0.012 * thrust, hot.map(v => v * (0.15 * k + dot1 * 0.5)));
      end();
    }
    // Above about 50 km the exhaust balloons into a bell behind the rocket.
    // It opens at about 35 degrees and trails some 30 km; its edges glow.
    // The bell shows against a dark sky only: faint by day, full from dusk.
    // After cutoff the last bell stays behind; it swells and thins away.
    const [hx, hh, hz] = rocketAt(r, sNow), top = rel(hx, hh, hz);
    const bell = clamp((hh - 50) / 30) * sunlit(top) * (0.15 + 0.85 * sky.h.lit), left = Math.exp(-off / 7);
    if (bell * left > 0.01) {
      // Four points make three long frustums: their rims draw the bell's sides, not rings.
      for (let i = 0; i < 4; i++) {
        const back = 0.2 + 10 * (i / 3) ** 1.3;
        const [bx, bh, bz] = at(sNow - back, back + off), q = rel(bx, bh, bz);
        const d = Math.hypot(q[0] - top[0], q[1] - top[1], q[2] - top[2]);
        const rad = 0.2 + d * 0.7 * bell + off * 0.4;
        push(q, rad, sunCol.map(v => v * 2.2 * bell * left * (1 - i / 4.5) * (0.4 / rad) ** 0.4), 0.7);
      }
      end();
    }
    // At staging, one soft puff of exhaust swells round the stack and fades.
    const ps = r.s - STAGE;
    if (ps > 0 && ps < 30) {
      const [x, h, z] = at(STAGE, ps), q = rel(x, h, z), q2 = rel(x, h + 0.05, z);
      const pr = 0.5 + ps * 0.12;
      const col = sunCol.map(v => v * sunlit(q) * 1.2 * Math.exp(-ps / 10) * (0.5 / pr) ** 0.6);
      push(q, pr, col); push(q2, pr, col); end();
    }
  }
  const bm = EV.boom;
  if (bm && bm.s < BOOM_HIT + 40) {
    const f = Math.min(1, bm.s / BOOM_HIT), smokeK = bm.s > BOOM_HIT ? Math.exp(-(bm.s - BOOM_HIT) / 16) : 1;
    // A white-hot plasma head, a glowing wake, and a smoke trail lit by the fall.
    for (let i = 0; i < 24; i++) {
      const g = f * (i / 23);
      const [x, h, z] = boomAt(bm, g);
      const hot = bm.s < BOOM_HIT ? Math.exp(-(f - g) / 0.1) : 0;
      const smokeCol = sky.amb.map(v => v * 0.6 + 0.004);
      push(rel(x, h, z), 1.2 + (f - g) * 9, [1.0, 0.78, 0.55].map((v, c) => v * hot * 1.2 + smokeCol[c] * smokeK));
    }
    end();
  }
  if (bm && bm.ejecta) {
    // Ejecta: glowing rock thrown out in arcs, cooling as it falls.
    for (const e of bm.ejecta) {
      const u = bm.s - BOOM_HIT;
      if (u <= 0 || u > e.life) continue;
      const pos = (s: number): Vec3 => [bm.x + e.vx * s, e.vy * s - 0.06 * s * s, bm.z + e.vz * s];
      const a = pos(u), b2 = pos(Math.max(0, u - 1.5)), b3 = pos(Math.max(0, u - 4));
      if (a[1] < 0) continue;
      const k = Math.exp(-u / 14);
      // A hot head and a thin cooling tail behind it.
      push(rel(a[0], a[1], a[2]), 0.14, [1.0, 0.62, 0.3].map(v => v * k * 1.2));
      push(rel(b2[0], b2[1], b2[2]), 0.2, [1.0, 0.4, 0.15].map(v => v * k * 0.35));
      push(rel(b3[0], b3[1], b3[2]), 0.3, [0.6, 0.2, 0.08].map(v => v * k * 0.08));
      end();
    }
  }
  const j = EV.jet;
  if (j) {
    // Twin contrails from the engines, close at first, merging as they spread.
    const base = sky.sunL.map((v, c) => v * 0.04 + sky.amb[c] * 0.025);
    for (const side of [-1, 1]) {
      for (const hpt of j.hist) {
        const age = j.s - hpt.s;
        const sep = 0.011 * Math.exp(-age / 25);
        push(rel(hpt.x + 0.08, j.y - 0.01 - age * 0.002, j.z + side * sep), 0.006 + age * 0.004, base.map(v => v * Math.exp(-age / 100)));
      }
      push(rel(j.x + 0.08, j.y - 0.01, j.z + side * 0.011), 0.004, base.map(v => v * 0.5));
      end();
    }
  }
  return n;
}

// Event lights go through the flare, as small points with a soft glow.
function eventFlares(put: FlarePut) {
  const m = EV.meteor;
  if (m && m.b > 0.01) {
    const s = Math.sin(Math.acos(clamp(dot(m.A, m.B), -1, 1)));
    const w0 = Math.sin((1 - m.p) * Math.asin(s)) / s, w1 = Math.sin(m.p * Math.asin(s)) / s;
    const H = norm(m.A.map((v, i) => v * w0 + m.B[i] * w1));
    // Only a small, tight glow: the streak itself does the work.
    put(4, H, m.fire ? m.b * 0.05 : m.b * 0.012, m.fire ? 0.3 : 0.15, m.fire ? [0.75, 1.0, 0.85] : [0.85, 0.9, 1.0], 0, 0);
  }
  const r = EV.rocket;
  if (r && thrustOf(r) > 0) {
    const [x, h, z] = rocketAt(r, r.s);
    const p = rel(x, h, z), d = norm(p);
    const flick = 0.85 + 0.15 * Math.sin(t * 37) * Math.sin(t * 23);
    // Under the cloud deck, the flame shows only as a glow.
    put(5, d, (h < 3.5 ? 0.08 : 0.3) * flick * Math.min(1, r.s / 3) * thrustOf(r), 0.35, [1.0, 0.7, 0.4], 0, 0.15);
  }
  const bm = EV.boom;
  if (bm) {
    if (bm.s < BOOM_HIT) {
      const [x, h, z] = boomAt(bm, bm.s / BOOM_HIT);
      put(8, norm(rel(x, h, z)), 0.4 + 1.1 * (bm.s / BOOM_HIT) ** 2, 0.8, [1.0, 0.8, 0.6], 0, 0.4);
    } else {
      // The impact flash: huge at first, a warm glow after.
      put(9, norm(rel(bm.x, 3, bm.z)), Math.min(2.5, bm.flash! * 2), 1 + 2 * bm.flash!, [1.0, 0.75, 0.5], 0, 0.6);
    }
  }
  const j = EV.jet;
  if (j) {
    // Only its strobes throw a flare; the steady lights go in as points.
    const sp = j.s % 1.2, str = Math.exp(-sp / 0.03) + (sp > 0.12 ? Math.exp(-(sp - 0.12) / 0.03) : 0);
    put(6, norm(rel(j.x, j.y, j.z - 0.03)), str * 0.1, 0.18, [0.9, 0.95, 1.0], 0, 0.25);
  }
}
// Small steady lights in the glass pass: screen xy, radius, strength; and colour.
const PTS = 10;
const ptA = new Float32Array(PTS * 4), ptC = new Float32Array(PTS * 3);
function pointUniforms(u: UniformSlots) {
  ptA.fill(0); ptC.fill(0);
  let n = 0;
  const tc = dimT(dim.core);
  const add = (p: Vec3, I: number, col: number[]) => {
    if (n >= PTS || I <= 0) return;
    const dW = norm(p), sp = screenOf(dW);
    if (!sp) return;
    const vis = seen(norm(toAir(dW)));
    if (vis <= 0) return;
    ptA.set([sp[0], sp[1], 1.1 * dpr, I * vis], n * 4);
    ptC.set(col.map((v, c) => v * tc[c]), n * 3);
    n++;
  };
  const j = EV.jet;
  if (j) {
    // Heading aft, its right wing faces us: green there, red on the far tip.
    const sp = j.s % 1.2, str = Math.exp(-sp / 0.03) + (sp > 0.12 ? Math.exp(-(sp - 0.12) / 0.03) : 0);
    const bc = (j.s + 0.5) % 1.0 < 0.1 ? 1 : 0, bc2 = (j.s % 1.0) < 0.1 ? 1 : 0;
    add(rel(j.x, j.y, j.z - 0.03), 0.6, [0.15, 1.0, 0.35]);
    add(rel(j.x, j.y, j.z + 0.03), 0.4, [1.0, 0.1, 0.06]);
    add(rel(j.x, j.y, j.z - 0.031), str * 3, [0.9, 0.95, 1.0]);
    add(rel(j.x, j.y, j.z + 0.031), str * 2, [0.9, 0.95, 1.0]);
    add(rel(j.x, j.y + 0.004, j.z), bc * 2.5, [1.0, 0.08, 0.04]);
    add(rel(j.x, j.y - 0.004, j.z), bc2 * 2.5, [1.0, 0.08, 0.04]);
    add(rel(j.x + 0.032, j.y + 0.002, j.z), 0.5, [1.0, 1.0, 0.95]);
  }
  UG.uniform4fv(u['uPt[0]'], ptA); UG.uniform3fv(u['uPtC[0]'], ptC);
}
// The jet's body for the outside pass: fuselage and wing as capsules, relative to the eye.
function jetUniforms(u: UniformSlots) {
  const j = EV.jet;
  const z = [0, 0, 0];
  UG.uniform3fv(u.uJetF0, j ? rel(j.x - 0.03, j.y, j.z) : z); UG.uniform3fv(u.uJetF1, j ? rel(j.x + 0.03, j.y, j.z) : z);
  UG.uniform3fv(u.uJetW0, j ? rel(j.x + 0.004, j.y - 0.001, j.z - 0.03) : z); UG.uniform3fv(u.uJetW1, j ? rel(j.x + 0.004, j.y - 0.001, j.z + 0.03) : z);
  UG.uniform3fv(u.uJetT0, j ? rel(j.x - 0.026, j.y, j.z) : z); UG.uniform3fv(u.uJetT1, j ? rel(j.x - 0.03, j.y + 0.009, j.z) : z);
  UG.uniform1f(u.uJetOn, j ? 1 : 0);
  // The impact's fireball rises from the ground and spreads into the cap.
  const bm = EV.boom, uu = bm ? bm.s - BOOM_HIT : -1;
  const cap = bm && uu > 0 ? capAt(bm, uu) : null;
  if (cap) {
    const temp = clamp(uu / 8);
    const col = [1.0, 0.95 - 0.5 * temp, 0.85 - 0.75 * temp];
    UG.uniform4fv(u.uBall, [...rel(bm!.x, cap.y, bm!.z), cap.R]);
    UG.uniform4fv(u.uBallC, [...col, 0.9 * Math.exp(-uu / 8) + 0.12 * Math.exp(-uu / 40)]);
    UG.uniform4fv(u.uBallS, [cap.sq, cap.life, 0, 0]);
  } else { UG.uniform4fv(u.uBall, [0, 0, 0, 0]); UG.uniform4fv(u.uBallC, [0, 0, 0, 0]); UG.uniform4fv(u.uBallS, [1, 0, 0, 0]); }
}
/* ---------- airports ---------- */
// One airport site per 60 km cell, by an integer hash, so each stays put.
// Planes land into one steady wind, heading toward the cabin side.
const AP_CELL = 60, AP_N = 8, APP_N = 12, LAND = [-0.3, -0.954];
const ihash = (x: number, y: number, s: number) => {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
};
// The shader's hash12, vnoise and seaField, so no airport lands in the sea.
const fract = (x: number) => x - Math.floor(x);
function hash12(px: number, py: number) {
  let x = fract(px * 0.1031), y = fract(py * 0.1031), z = x;
  const d = x * (y + 33.33) + y * (z + 33.33) + z * (x + 33.33);
  x += d; y += d; z += d;
  return fract((x + y) * z);
}
function vnoise2(px: number, py: number) {
  const ix = Math.floor(px), iy = Math.floor(py);
  let fx = px - ix, fy = py - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash12(ix, iy), b = hash12(ix + 1, iy), c = hash12(ix, iy + 1), e = hash12(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + e) * fx * fy;
}
const SEA = 0.3, SEAR = 0.42;
const seaField = (x: number, z: number) => vnoise2(x / 260 + 3.7, z / 260 + 3.7) * 0.65 + vnoise2((0.8 * x + 0.6 * z) / 95 + 1.3, (-0.6 * x + 0.8 * z) / 95 + 1.3) * 0.35;
// The shader's landField: the sea field, or the ode world's mask.
function landField(x: number, z: number) {
  if (!ODE) return seaField(x, z);
  const { W, H, m } = odeMask;
  const u = ((ODE_AT[0] + x / ODE_AT[2] - 55) / 1890) * W - 0.5, v = clamp(((ODE_AT[1] - z / ODE_AT[2] - 55) / 1085) * H - 0.5, 0, H - 1);
  const i = Math.floor(u), j = Math.min(Math.floor(v), H - 2), fu = u - i, fv = v - j;
  const at = (a: number, b: number) => m[b * W + (((a % W) + W) % W)] / 255;
  const k = (at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv;
  const fr = (vnoise2(x / 70 + 5.1, z / 70 + 5.1) - 0.5) * 0.3 + (vnoise2(x / 22 + 9.7, z / 22 + 9.7) - 0.5) * 0.1;
  return SEAR + 0.8 * (k - 0.5) + fr;
}
// The shader's beltField, so no airport lands on a peak.
const smooth01 = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const beltField = (x: number, z: number) => smooth01(0.55, 0.9, 1 - Math.abs(2 * vnoise2((0.6 * x + 0.8 * z) / 170 + 11.3, (-0.8 * x + 0.6 * z) / 170 + 11.3) - 1)) * smooth01(0.25, 0.6, vnoise2(x / 75 + 2.2, z / 75 + 2.2));
const apCache = new Map<string, Airport | null>();
function airportIn(i: number, j: number): Airport | null {
  const key = `${i},${j}`;
  if (apCache.has(key)) return apCache.get(key)!;
  let a: Airport | null = null;
  if (ihash(i, j, 11) < 0.5) {
    const x = (i + 0.2 + 0.6 * ihash(i, j, 12)) * AP_CELL, z = (j + 0.2 + 0.6 * ihash(i, j, 13)) * AP_CELL;
    if (RELIEF < 0.5 ? seaField(x, z) > SEA + 0.08 : landField(x, z) > SEAR + 0.08 && beltField(x, z) < 0.02) {
      const th = ihash(i, j, 14) * PI, big = ihash(i, j, 15);
      // The runway end that faces the wind takes the landings.
      const s = Math.cos(th) * LAND[0] + Math.sin(th) * LAND[1] < 0 ? -1 : 1;
      a = { x, z, c: Math.cos(th) * s, s: Math.sin(th) * s, half: 1.4 + 0.9 * big, twin: big > 0.6 ? 1.1 : 0,
        seed: ihash(i, j, 16), apron: 0.6 + 0.9 * big, planes: big > 0.7 ? 3 : big > 0.3 ? 2 : 1 };
    }
  }
  apCache.set(key, a);
  return a;
}
// The nearest airports on the window's side, out to the horizon.
const apList: Airport[] = [];
// The Vancouver world's real airports, at their places on the map.
const vanAps: VanAirport[] = VAN.airports.map((a, i) => ({ ...a, seed: 0.13 + 0.17 * i, th: (90 - a.hdg) * D2R }) as VanAirport);
function nearAirports() {
  apList.length = 0;
  if (VANC) {
    for (const a of vanAps) {
      // The nearest copy round the flight loop, as the shader wraps the map.
      const dx = ((a.at[0] - van.x + VAN.loop * 1.5) % VAN.loop) - VAN.loop / 2;
      a.x = cam.x + van.dir * dx; a.z = cam.z + a.at[1] - van.y;
      // Landings head east, so a twin runway lies to the north.
      a.c = Math.cos(a.th) * van.dir; a.s = Math.sin(a.th);
      a.dist = Math.hypot(a.x - cam.x, a.z - cam.z);
      apList.push(a);
    }
    apList.sort((p, q) => p.dist! - q.dist!);
    return;
  }
  const i0 = Math.floor((cam.x - 120) / AP_CELL), i1 = Math.floor((cam.x + 380) / AP_CELL);
  const j0 = Math.floor((cam.z - 40) / AP_CELL), j1 = Math.floor((cam.z + 380) / AP_CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const a = airportIn(i, j);
    if (!a || a.z < cam.z - 30) continue;
    a.dist = Math.hypot(a.x - cam.x, a.z - cam.z);
    if (a.dist < 380) apList.push(a);
  }
  apList.sort((p, q) => p.dist! - q.dist!);
  apList.length = Math.min(apList.length, AP_N);
}
// Planes ride a 3 degree glide path, land, and roll out.
const apA = new Float32Array(AP_N * 4), apB = new Float32Array(AP_N * 4);
const appA = new Float32Array(APP_N * 4), appC = new Float32Array(APP_N * 4);
const GLIDE = Math.tan(3 * D2R), FINAL = 34, VAPP = 0.075;
function airportUniforms(u: UniformSlots) {
  nearAirports();
  apA.fill(0); apB.fill(0);
  apList.forEach((a, i) => { apA.set([a.x, a.z, a.c, a.s], i * 4); apB.set([a.half, a.twin, a.seed, a.apron], i * 4); });
  UG.uniform4fv(u['uAp[0]'], apA); UG.uniform4fv(u['uApB[0]'], apB);
  UG.uniform1f(u.uBlink, reduce ? 0 : 1);
  const planes: { p: Vec3; dist: number; a: Airport; k: number; land: number }[] = [];
  for (const a of apList) for (let k = 0; k < a.planes; k++) {
    // s: km before the threshold; under zero, the rollout.
    const s = 30 - ((t * VAPP + a.seed * FINAL + k * FINAL / a.planes) % FINAL);
    const tx = a.x - a.c * a.half, tz = a.z - a.s * a.half;
    let along = -s, h = GLIDE * s + 0.015, land = 1;
    if (s < 0) {
      const v = clamp(-s / 4);
      along = 0.3 + 1.8 * (1 - (1 - v) ** 2); h = 0.004;
      land = 1 - clamp((v - 0.5) / 0.4);
    }
    const p = rel(tx + a.c * along, h, tz + a.s * along);
    const dist = Math.hypot(...p);
    planes.push({ p, dist, a, k, land: land * clamp((30 - s) / 3) });
  }
  planes.sort((p, q) => p.dist - q.dist);
  appA.fill(0); appC.fill(0);
  planes.slice(0, APP_N).forEach((q, i) => {
    const { p, dist, a, k } = q;
    // Landing lights shine ahead; seen from the side they fade.
    const f = -(p[0] * a.c - p[1] * 0.05 + p[2] * a.s) / dist;
    const lamp = q.land * (0.15 + 2.5 * Math.max(f, 0) ** 4);
    const ph = t + a.seed * 7 + k * 0.37;
    const beacon = !reduce && (ph % 1) < 0.08 ? 1.4 : 0;
    const sp = (ph * 0.83) % 1.2, strobe = reduce ? 0 : pulse(sp);
    const kd = 300 / Math.max(dist, 8) ** 2;
    appA.set([...p, 1], i * 4);
    appC.set([(lamp + strobe * 1.5 + beacon) * kd, (lamp * 0.95 + strobe * 1.5 + beacon * 0.1) * kd, (lamp * 0.85 + strobe * 1.6 + beacon * 0.05) * kd, 0], i * 4);
  });
  UG.uniform4fv(u['uApp[0]'], appA); UG.uniform4fv(u['uAppC[0]'], appC);
}
// Both passes share the view, the bank and the sky table.
function shared(u: UniformSlots) {
  UG.uniform2f(u.uRes, W, H);
  UG.uniform1f(u.uTime, t);
  // The shader takes the cabin axes; it turns outside rays by the bank.
  UG.uniform3fv(u.uF, basis.Fa); UG.uniform3fv(u.uR, basis.Ra); UG.uniform3fv(u.uU, basis.Ua);
  UG.uniform3fv(u.uEye, basis.eye);
  // Matrix3.set takes rows, as ATT holds them.
  attM.set(...ATT[0], ...ATT[1], ...ATT[2]);
  UG.tex(u.uAtt, attM); UG.uniform1f(u.uAlt, alt);
  UG.uniform1f(u.uFocal, basis.focal);
  UG.uniform3fv(u.uSun, sky.sun);
  UG.uniform2fv(u.uSunAz, sky.sunAz);
  UG.uniform1f(u.uHorEl, HOR);
  UG.uniform3fv(u.uTip, tipW()); UG.uniform3fv(u.uNavC, navCol());
  UG.uniform1f(u.uStrobe, reduce ? 0 : strobe());
  UG.tex(u.uSkyL, skyTex.L);
  UG.tex(u.uSkyT, skyTex.T);
}
function render() {
  setBasis();
  fl.fill(0); tw.fill(0); twB.fill(0); twC.fill(0);
  let sum = 0;
  // Near flashes light the cabin; far ones, past about 40 km, barely do.
  flashes.forEach((f, i) => { f.level = flashLevel(f); sum += f.level / (1 + (Math.hypot(f.x - cam.x, f.z - cam.z) / 40) ** 2); fl.set([f.x, f.z, f.level, f.r], i * 4); });
  // A fireball lights the whole scene for a moment, as lightning does.
  const flash = Math.min(1.6, sum * 0.35 + (EV.meteor && EV.meteor.fire ? EV.meteor.b * 0.06 : 0) + (EV.boom ? (EV.boom.flash || 0) * 1.1 : 0));

  // Pass 1: the outside, into its own buffer.
  sizeOut();
  let u = P1.u;
  shared(u);
  UG.uniform1f(u.uProbe, 0);
  UG.uniform2f(u.uOutRes, outBuf.w, outBuf.h);
  UG.uniform1f(u.uTowns, opts.towns);
  UG.uniform1f(u.uLand, RELIEF);
  UG.uniform4f(u.uOde, ODE ? 1 : 0, ...ODE_AT);
  UG.uniform1f(u.uSeaNight, sky.h.moon ? 1 : 0);
  // Sea wind in m/s: a breeze under clear sky, fresher under the deck, a gale in a full storm.
  UG.uniform1f(u.uSeaWind, 6 + 4 * clamp((0.62 - opts.cloud) / 0.24) + 18 * opts.storm ** 1.3 + 4 * fog.level);
  UG.tex(u.uOdeMap, odeTex);
  // The map's place under the plane: map x = dir * world x + offset.
  if (VANC) { UG.uniform3f(u.uVan, van.x - van.dir * cam.x, van.y - cam.z, van.dir); UG.tex(u.uVanA, vanTex!.coast); UG.tex(u.uVanB, vanTex!.land); UG.tex(u.uVanR, vanTex!.roads); UG.tex(u.uVanS, vanTex!.streets); }
  UG.uniform1f(u.uLit, sky.h.lit);
  UG.uniform2f(u.uCam, cam.x, cam.z);
  // A storm closes the deck, fills the mid layer, thickens the cirrus.
  const st = opts.storm;
  UG.uniform1f(u.uCover, opts.cloud + (Math.min(opts.cloud, 0.34) - opts.cloud) * st);
  UG.uniform1f(u.uStorm, st);
  UG.uniform1f(u.uFog, fog.level);
  UG.uniform3fv(u.uFogSun, fogSun());
  UG.uniform4fv(u.uFogLamp, [...navCol().map(v => v * lampK()), fogStrobe()]);
  // Wisp noise repeats every 3264 m in x, 63 m in z.
  UG.uniform3f(u.uWisp, (cam.x * 1000) % 3264, 0, (cam.z * 1000) % 63);
  // The march starts at uWisp, so the travel stays 0.
  UG.uniform3f(u.uRfFlow, 1, 0, 0);
  UG.uniform1f(u.uRfTravel, 0);
  for (const [k, v] of Object.entries(rushNow())) UG.uniform1f(u[k], v);
  spr.fill(0);
  sprites.forEach((sp, i) => spr.set([sp.x, sp.z, sp.level, sp.seed], i * 4));
  UG.uniform4fv(u['uSpr[0]'], spr);
  // Cirrus thickens as the deck closes.
  UG.uniform1f(u.uCirrus, clamp(1.4 - opts.cloud * 1.5, 0.3, 1) * (1 - st) + st);
  // The resolve averages the jittered marches, so steps run finer than the live toy's.
  // A new march offset each frame, from the R2 sequence.
  UG.uniform2f(u.uJit, ((frameN * 0.7548777) % 1) * 64, ((frameN * 0.5698403) % 1) * 64);
  UG.uniform1i(u.uDeckSteps, Q().deck);
  UG.uniform1i(u.uLightSteps, Q().light);
  // The mid layer fills in as the deck closes.
  UG.uniform1f(u.uMid, clamp(1.6 - opts.cloud * 2.1, 0.2, 1) * (1 - st) + st);
  UG.tex(u.uNoise, noiseTex);
  UG.uniform1f(u.uFlash, flash);
  // At midnight the aurora glows over the clouds and tints their tops green.
  // A storm's overcast hides the aurora.
  const aur = auroraOn() * (1 - smooth(0, 0.6, opts.storm));
  UG.uniform1f(u.uAurora, aur);
  UG.uniform3fv(u.uAmb, sky.amb.map((v, i) => v + [0.0004, 0.004, 0.0018][i] * aur)); UG.uniform3fv(u.uSunL, sky.sunL); UG.uniform3fv(u.uFloor, sky.h.floor);
  // The wing goes in world space, so it banks with the cabin.
  UG.uniform3fv(u['uWP[0]'], WS.flatMap(w => w.map(toWorldA)).flat());
  UG.uniform3fv(u['uWN[0]'], PANELS.map(q => quadNormal(q.map(toWorld))).flat());
  UG.uniform1fv(u['uWS[0]'], SPAN);
  // Straight reference edges, root to tip, for the panel lines.
  // The trailing edge line runs on from the outboard part, past the kink.
  UG.uniform4f(u.uWL, ST[0][0], ST[0][2], ST[5][0], ST[5][2]);
  UG.uniform2f(u.uWT, ST[1][1] - (ST[5][1] - ST[1][1]) / (ST[5][2] - ST[1][2]) * (ST[1][2] - ST[0][2]), ST[5][1]);
  const let_ = LET.map(toWorldA);
  UG.uniform3fv(u['uLet[0]'], let_.flat()); UG.uniform3fv(u.uLetN, quadNormal(let_));
  // Aircraft axes in the world: chord runs aft, up, and span runs out the window.
  UG.uniform3fv(u.uChord, toWorld([-1, 0, 0])); UG.uniform3fv(u.uUpA, toWorld([0, 1, 0])); UG.uniform3fv(u.uSpan, toWorld([0, 0, 1]));
  UG.uniform3fv(u.uNacA, toWorldA(NAC.a)); UG.uniform3fv(u.uNacB, toWorldA(NAC.b)); UG.uniform1f(u.uNacR, NAC.r);
  UG.uniform4fv(u['uFairA[0]'], FAIRS.flatMap(f => [...toWorldA(f.a), f.a[3]]));
  UG.uniform4fv(u['uFairB[0]'], FAIRS.flatMap(f => [...toWorldA(f.b), f.b[3]]));
  const n = towerUniforms();
  UG.uniform1i(u.uTowSteps, Q().tow);
  UG.uniform1i(u.uTowOct, 3);
  UG.uniform1f(u.uTowStep, Q().towStep);
  UG.uniform4fv(u['uTw[0]'], tw); UG.uniform4fv(u['uTwB[0]'], twB); UG.uniform4fv(u['uTwC[0]'], twC); UG.uniform4fv(u['uTwD[0]'], twD);
  UG.uniform1i(u.uNTw, n);
  UG.uniform4fv(u['uFl[0]'], fl);
  const b0 = EV.boom;
  UG.uniform4fv(u.uBoom, b0 ? [b0.x, b0.z, b0.ring || 0, b0.ringK || 0] : [0, 0, 0, 0]);
  UG.uniform2fv(u.uBoomL, b0 ? [b0.flash || 0, b0.crater || 0] : [0, 0]);
  jetUniforms(u);
  airportUniforms(u);
  const nTr = trailUniforms();
  // Both rows go up as one 128 by 2 float texture.
  trailData.set(trA, 0); trailData.set(trB, TRAIL_N * 4);
  trailTex.needsUpdate = true;
  UG.tex(u.uTrail, trailTex); UG.uniform1i(u.uTrN, nTr);
  renderer.setRenderTarget(outRT);
  renderer.clear();
  // The aircraft goes first; the outside then fills only the uncovered pixels.
  tipBend = wing3.update({ jitter: reduce ? undefined : [...JIT[frameN % JIT.length], outBuf.w, outBuf.h], basis, bank, pitch, sky, HOR, W, H, t, flash, strobe: fogStrobe(), lamp: lampK(), fogSun: fogSun(), tip: toWorldA(TIP), seatDx, mirror, cover: clamp(1 - opts.cloud), probe: probe.out, share: tier === 'high', nav: navCol(), turb: 0.4 + opts.storm, bolt: lastBolt, gust: turb.gw + calm.gw, fogLevel: fog.level, wet: opts.rain > 0 ? 0.6 + 0.4 * opts.rain : 0,
    veil: (1 - towerCover(sky.sun)) * (1 - opts.storm) ** 2 * (1 - fog.level), storm: opts.storm,
    wisp: [(cam.x * 1000) % 3264, 0, (cam.z * 1000) % 63], rush: rushNow(), shake: !reduce, beam: wlight.level, elmo: Math.min(1.6, elmo.level + elmo.surge * 1.6) });
  renderer.render(wing3.scene, wing3.cam);
  renderer.render(P1.scene, quadCam);
  if (fade.scene) {
    const k = clamp((performance.now() - fade.t0) / 1500);
    if (k >= 1 || reduce) fade.scene = null;
    else { M1s.blendAlpha = 1 - k * k * (3 - 2 * k); renderer.render(fade.scene, quadCam); }
  }
  // Bolts add their light over the outside; the wing's depth hides them.
  // A thick bank swallows them.
  lastBolt = bolts.update({ flashes, camXZ: [cam.x, cam.z], H: alt, wingCam: wing3.cam, outW: outBuf.w, outH: outBuf.h, cover: opts.cloud, haze: smooth(0.3, 0.9, fog.level), sun: Math.max(...sky.sunL) });
  renderer.render(bolts.scene, bolts.cam);
  // St Elmo's fire at the wick tips, over the outside pass.
  renderer.render(wing3.glow, wing3.cam);
  // The next frame's wing takes this probe.
  // Reduced motion draws single frames, so it keeps the still light.
  probe.step(clamp(t - probeT, 0, 0.1), reduce || !floatOK ? 0 : Q().probe, sky, sunDay()); probeT = t;
  // Resolve into the next history target; the cabin pass reads that.
  sizeHist();
  const [prev, next] = (frameN % 2 ? [hist[1], hist[0]] : [hist[0], hist[1]]) as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  UG.tex(PR.u.uCur, outRT!.texture); UG.tex(PR.u.uHist, prev.texture);
  UG.uniform2f(PR.u.uTexel, 1 / outBuf.w, 1 / outBuf.h);
  UG.uniform1f(PR.u.uK, histFresh || reduce ? 1 : 0.25);
  renderer.setRenderTarget(next);
  renderer.render(PR.scene, quadCam);
  histFresh = false; frameN++;
  const lit = glow(next), env = envLight(lit);
  // The storm brings rain to the window, up to heavy.
  wetPane.update(lit.texture, { eye: basis.eye, F: basis.Fa, R: basis.Ra, U: basis.Ua, focal: basis.focal, W, H, dpr }, t, Math.max(opts.rain, smooth(0.2, 0.9, opts.storm)), sky.wetK!, reduce);

  // Pass 2: the cabin, the frame and the glass, to the screen.
  u = P2.u;
  shared(u);
  UG.tex(u.uOut, lit.texture);
  UG.tex(u.uEnv, env.texture); UG.uniform1f(u.uEnvOn, 1);
  UG.uniform3fv(u.uSunC, sky.sunL);
  UG.uniform1f(u.uDpr, dpr);
  UG.uniform1f(u.uDimE, dim.edge); UG.uniform1f(u.uDimC, dim.core);
  UG.uniform1f(u.uFlash, flash);
  UG.uniform1i(u.uSteps, Q().recess);
  UG.uniform1f(u.uRain, Math.max(opts.rain, smooth(0.2, 0.9, opts.storm)));
  UG.tex(u.uWet, wetPane.wet); UG.tex(u.uDry, wetPane.dry); UG.uniform2f(u.uWetK, wetPane.level, sky.wetK!);
  UG.uniform1f(u.uStorm, opts.storm);
  // The wing light's lamp and axis in the cabin frame, with its level and the fog.
  const wa = norm(sub(WING_LIGHT.aim, WING_LIGHT.p));
  UG.uniform4f(u.uBeamL, WING_LIGHT.p[0] + seatDx, WING_LIGHT.p[1], WING_LIGHT.p[2], wlight.level);
  UG.uniform4f(u.uBeamA, wa[0], wa[1], wa[2], fog.level);
  // A point 14 m down the beam, seen from the seat's origin as the wing is.
  const bo = toScreen([0, 1, 2].map(i => WING_LIGHT.p[i] + (i ? 0 : seatDx) + wa[i] * 14 + basis.eye[i]));
  UG.uniform2f(u.uBeamO, bo[0], bo[1]);
  UG.uniform1f(u.uShade, shade.s);
  // Less window light reaches the cabin through dimmed glass, and it turns blue.
  const tg = dimT((dim.edge + dim.core) / 2);
  const cl = cabinLight(clamp(t - cabinT, 0, 0.1)); cabinT = t;
  UG.uniform3fv(u['uSH[0]'], probe.out.sh.flatMap(v => v.toArray()));
  // Lightning, the strobe and fog reach the reveal through the view alone.
  const quiet = (1 - clamp(2 * flash + 2 * strobe())) * (1 - fog.level);
  UG.uniform2f(u.uProbeK, 0.5 * probe.out.k * quiet, 0.45 + 0.55 * sunDay());
  UG.uniform3fv(u.uCabin, cl.cabin);
  UG.uniform3fv(u.uGlow, cl.glow.map((v, i) => (v + [0.004, 0.05, 0.022][i] * aur) * tg[i])); UG.uniform3fv(u.uDisc, sky.disc); UG.uniform3fv(u.uTint, sky.tint);
  UG.uniform1f(u.uSunR, sky.sunR); UG.uniform1f(u.uSquash, sky.squash);
  UG.uniform1f(u.uMoon, sky.h.moon ? 1 : 0); UG.uniform1f(u.uStars, sky.h.stars);
  const m = EV.meteor;
  UG.uniform3fv(u.uMetA, m ? m.A : [0, 0, 1]); UG.uniform3fv(u.uMetB, m ? m.B : [0, 0, 1]);
  UG.uniform4fv(u.uMet, m ? [m.p, m.tail, m.b, m.train] : [0, 0, 0, 0]);
  UG.uniform4fv(u.uMetF, m ? [m.fire ? 1 : 0, m.seed, m.trainAge, m.hue] : [0, 0, 0, 0]);
  flareUniforms(u);
  pointUniforms(u);
  renderer.setRenderTarget(null);
  renderer.setViewport(0, 0, W, H);
  renderer.render(P2.scene, quadCam);
  filmPass(); // film-trial
}
/* ---------- lens flare ---------- */
// A world direction to screen pixels; null when it is behind the camera.
function screenOf(v: Vec3): Vec2 | null {
  const z = dot(v, basis.F);
  if (z < 0.05) return null;
  return [W / 2 + dot(v, basis.R) / z * basis.focal, H / 2 + dot(v, basis.U) / z * basis.focal];
}
// World to aircraft frame: undo the attitude with the transpose.
const toAir = (v: Vec3): Vec3 => [0, 1, 2].map(c => ATT[0][c] * v[0] + ATT[1][c] * v[1] + ATT[2][c] * v[2]) as Vec3;
function sdBox2(x: number, y: number, bx: number, by: number, rr: number) {
  const qx = Math.abs(x) - bx + rr, qy = Math.abs(y) - by + rr;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr;
}
// How much of a source shows through the glass, from 0 to 1.
// The ray must clear the rim and the pane's edges.
// rad is the source's angular radius; points get a 4 mm soft edge.
function seen(dirA: Vec3, rad = 0) {
  const e = basis.eye;
  if (dirA[2] <= 1e-4) return 0;
  let cover = 1;
  for (const z of [0, WIN.slot, WIN.depth, WIN.zOut]) {
    const k = clamp(z / WIN.depth), tt = (z - e[2]) / dirA[2];
    const x = e[0] + dirA[0] * tt, y = e[1] + dirA[1] * tt;
    const bx = WIN.out[0] + (WIN.inn[0] - WIN.out[0]) * k, by = WIN.out[1] + (WIN.inn[1] - WIN.out[1]) * k;
    let sd = z === WIN.zOut ? sdBox2(x, y, WIN.skin[0], WIN.skin[1], WIN.rSkin) : sdBox2(x, y, bx, by, WIN.rOut + (WIN.rIn - WIN.rOut) * k);
    // The disc's radius on this plane, in metres.
    const rr = Math.max(rad * tt, 0.002);
    cover = Math.min(cover, clamp(0.5 - sd / (2 * rr)));
  }
  return cover;
}
// True when a world ray from the eye meets the wing or winglet.
function onWing(d: Vec3) {
  for (const q of [...PANELS, LET]) {
    const v = q.map(toWorldA), n = quadNormal(v), dn = dot(d, n);
    if (Math.abs(dn) < 1e-4) continue;
    const tt = dot(v[0], n) / dn;
    if (tt <= 0) continue;
    const p = d.map(c => c * tt);
    let s0 = 0, inside = true;
    for (let i = 0; i < 4; i++) {
      const s = dot(cross(sub(v[(i + 1) % 4], v[i]), sub(p, v[i])), n);
      if (i === 0) s0 = s; else if (s * s0 < 0) { inside = false; break; }
    }
    if (inside) return true;
  }
  return false;
}
// A world ray from the eye against one tower, by its shape without billows.
// It returns the hit distance and height in km, or null.
function towerHit(c: Cell, d: Vec3) {
  const C = [c.x - cam.x, c.z - cam.z], a2 = d[0] * d[0] + d[2] * d[2];
  const g = towerGeom(c), [ax, az] = g.ax, u = g.lean + g.len * 0.45;
  // Column first, then the anvil fan near the top.
  const parts = [[C[0] + ax * g.lean * 0.4, C[1] + az * g.lean * 0.4, g.rc * 1.15, g.base, g.top],
    [C[0] + ax * u, C[1] + az * u, (g.r1 + g.r2) * 0.45, g.top - 2.2 * g.anv, g.top]];
  for (const [cx, cz, rr, lo, hi] of parts) {
    const t = (d[0] * cx + d[2] * cz) / a2;
    if (t <= 0) continue;
    const m = Math.hypot(d[0] * t - cx, d[2] * t - cz);
    const y = Math.hypot(d[0] * t, 6371 + alt + d[1] * t, d[2] * t) - 6371;
    if (m < rr && y > lo && y < hi) return { t, y };
  }
  return null;
}
// How much the storm towers hide a world direction, from 0 to 1.
function towerCover(d: Vec3) {
  let hide = 0;
  for (const c of cells) if (c.s > 0 && towerHit(c, d)) hide = Math.max(hide, c.s);
  return hide;
}
// Ten flare slots: sun or moon, lightning, strobe, nav light, meteor, rocket, a jet's two lights, and the impact's two.
const FLARES = 10;
const flr = new Float32Array(FLARES * 4), flrC = new Float32Array(FLARES * 4), flrG = new Float32Array(FLARES);
const flareSeen = new Array(FLARES).fill(0);
function flareUniforms(u: UniformSlots) {
  flr.fill(0); flrC.fill(0); flrG.fill(0);
  // Each source shines through the tinted pane, dimmer and bluer.
  const tc = dimT(dim.core), tl = lum(tc);
  // streak: how strongly the source throws a short horizontal streak.
  // ghost: extra strength for the ghosts; -1 removes them.
  const put: FlarePut = (i, dirW, gain, size, col, rad = 0, streak = 0, ghost = 0) => {
    gain *= tl;
    col = col.map((v, c) => v * tc[c] / tl);
    const sp = screenOf(dirW);
    const vis = sp ? seen(norm(toAir(dirW)), rad) : 0;
    // Visibility eases, so a source does not pop at the rim.
    flareSeen[i] += (vis - flareSeen[i]) * 0.35;
    if (!sp || gain * flareSeen[i] < 1e-3) return;
    flr.set([sp[0], sp[1], gain * flareSeen[i], size], i * 4);
    flrC.set([...col, streak], i * 4); flrG[i] = ghost;
  };
  // The sun or the moon: full only once the whole disc clears the frame.
  const clear = sky.up * (onWing(sky.sun) ? 0 : 1) * (1 - towerCover(sky.sun)) * (1 - 0.7 * opts.storm) * (1 - fog.level);
  put(0, sky.sun, sky.h.flare * clear ** 3, 0.5 + 0.5 * clear, sky.flareCol, sky.sunR, sky.h.moon ? 0 : 0.4);
  // Lightning glows inside the cloud, so it throws no lens flare.
  // The strobe and the nav light on the wingtip.
  const tipW = norm(toWorld(sub([TIP[0] + seatDx, TIP[1], TIP[2]], basis.eye)));
  // Neither wingtip light throws ghosts: a ghost of -1 cancels them.
  // In a fog bank both lights swell into a wide, soft bloom.
  const fb = fog.level;
  put(2, tipW, reduce ? 0 : strobe() * 0.8 * (1 + 1.5 * fb), 0.5 + 1.4 * fb, [0.9, 0.95, 1.0], 0, 0.6 * (1 - fb), -1);
  put(3, tipW, 0.08 * (1 + 3 * fb), 0.35 + 1.2 * fb, navCol(), 0, 0, -1);
  eventFlares(put);
  UG.uniform4fv(u['uFlr[0]'], flr); UG.uniform4fv(u['uFlrC[0]'], flrC); UG.uniform1fv(u['uFlrG[0]'], flrG);
}

// Towers go in far to near, so near ones cover far ones.
function towerUniforms() {
  const all: Cell[] = cells.filter(c => c.s > 0.01);
  const bc = EV.boom && boomCell(EV.boom);
  if (bc) all.push(bc);
  const list = all.map(c => ({ c, dist: Math.hypot(c.x - cam.x, c.z - cam.z) }));
  list.sort((a, b) => b.dist - a.dist);
  const near = list.slice(-MAXCELL);
  near.forEach(({ c }, i) => {
    tw.set([c.x, c.z, c.r, c.top], i * 4);
    twB.set([c.seed, c.s, c.shear, c.glow * opts.towns * sky.h.lit], i * 4);
    twD.set(c.v || [1, 1, 1, 0], i * 4);
    // The brightest flash inside this cell lights it from within.
    let best: Flash | null = null;
    for (const f of flashes) if (f.cell === c && (!best || f.level > best.level)) best = f;
    // The mushroom glows from its fireball, low in the stem.
    if (c === bc) twC.set([c.x, c.top * 0.35, c.z, 3 * EV.boom!.flash! + 0.3 * EV.boom!.crater!], i * 4);
    else twC.set(best ? [best.x, best.y, best.z, best.level] : [c.x, 6, c.z, 0], i * 4);
  });
  return near.length;
}

/* ---------- size ---------- */
function resize(force = false) {
  const fit = fitCanvas(canvas, { budget: Q().budget, maxDpr: Q().maxDpr, quality: tier === 'high' ? 'high' : 'standard' });
  if (!force && fit.W === W && fit.H === H) return;
  W = fit.W; H = fit.H; dpr = fit.dpr;
  if (ready) render();
}

/* ---------- seat ---------- */
function applySeat() {
  if (!SEATS[opts.seat]) opts.seat = 'wl';
  [seatDx, mirror] = SEATS[opts.seat];
  canvas.style.transform = mirror ? 'scaleX(-1)' : '';
  // The first seat sets where the flight starts; a later change only turns it round.
  if (VANC && !van.set) { van.x = (mirror ? VAN.startW - cam.x : VAN.startE + cam.x); van.set = true; }
  van.dir = mirror ? -1 : 1;
  histFresh = true;
  film?.reset(); // film-trial: a seat change is a cut
}
applySeat();

/* ---------- input ---------- */
// On the right side the picture is mirrored, so input mirrors with it.
const toPx = (e: PointerEvent): Vec2 => { const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) * dpr; return [mirror ? W - x : x, H - (e.clientY - r.top) * dpr]; };
// A tap on a tower lights it at that spot; elsewhere it lights the deck.
function tapAt(x: number, y: number) {
  setBasis();
  // A tap on the winglet calls a strike on the plane.
  const tip = toScreen([SAIL[0] + seatDx, SAIL[1], SAIL[2]]);
  if (Math.hypot(tip[0] - x, tip[1] - y) < 0.07 * Math.min(W, H)) { strike(); return; }
  const d = norm([0, 1, 2].map(i => basis.F[i] * basis.focal + basis.R[i] * (x - W / 2) + basis.U[i] * (y - H / 2)));
  // The nearest tower under the tap flashes where the tap meets it.
  let hit: { c: SimCell; h: { t: number; y: number } } | null = null;
  for (const c of cells) {
    if (c.s < 0.2) continue;
    const h = towerHit(c, d);
    if (h && (!hit || h.t < hit.h.t)) hit = { c, h };
  }
  if (hit) {
    const { c, h } = hit;
    flash(cam.x + d[0] * h.t, cam.z + d[2] * h.t, 1.2, c, clamp(h.y, 3, c.top - 0.8));
    return;
  }
  const Rr = 6371, b = (Rr + alt) * d[1], c = (alt - 2) * (2 * Rr + alt + 2), disc = b * b - c;
  if (disc < 0 || b > 0) return;
  const tt = -b - Math.sqrt(disc);
  flash(cam.x + d[0] * tt, cam.z + d[2] * tt, 1.2);
}
let drag: DragState | null = null;
// Two touches pinch to lean; the map holds each live pointer.
const touches = new Map<number, Vec2>();
let pinch = 0;
const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
stage.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  stage.setPointerCapture?.(e.pointerId);
  const [x, y] = toPx(e);
  touches.set(e.pointerId, [x, y]);
  if (touches.size === 2) { pinch = spread(); if (drag) drag.moved = true; return; }
  drag = { x0: x, y0: y, x, y, moved: false };
  // A press on the shade or its lip grabs it; the head stays put.
  const sp = panePoint(x, y, WIN.slot);
  if (Math.abs(sp[0]) < WIN.inn[0] + 0.02 && Math.abs(sp[1]) < SHADE_EXT && sp[1] > shadeEdge(shade.goal) - 0.012) {
    drag.shade = sp[1] - shadeEdge(shade.goal); drag.moved = true; return;
  }
  stage.classList.add('dragging');
});
stage.addEventListener('pointermove', e => {
  const [x, y] = toPx(e);
  if (e.pointerType === 'mouse') { head.thx = clamp(x / W * 2 - 1, -1, 1); head.thy = clamp(y / H * 2 - 1, -1, 1); }
  if (touches.has(e.pointerId)) touches.set(e.pointerId, [x, y]);
  if (touches.size === 2) {
    // Fingers apart lean in; together lean back.
    const s2 = spread();
    moveHead(0, 0, (s2 - pinch) / Math.min(W, H) * 0.3);
    pinch = s2;
    return;
  }
  if (!drag) return;
  if (drag.shade !== undefined) {
    // The lip follows the finger, held where it was grabbed.
    const sp = panePoint(x, y, WIN.slot), ey = sp[1] - drag.shade;
    shade.goal = clamp((SHADE_EXT - 0.012 - ey) / (2 * SHADE_EXT - 0.012));
    wake();
    return;
  }
  if (Math.hypot(x - drag.x0, y - drag.y0) > 6 * dpr) drag.moved = true;
  // The head follows the drag: right moves toward the nose, up rises.
  const k = 0.42 / Math.min(W, H);
  moveHead((x - drag.x) * k, (y - drag.y) * k, 0);
  drag.x = x; drag.y = y;
});
function release(e: PointerEvent) {
  touches.delete(e.pointerId);
  if (touches.size) return;
  if (drag && !drag.moved) tapAt(drag.x0, drag.y0);
  if (drag && drag.shade !== undefined) save('shade', shade.goal.toFixed(3));
  drag = null;
  stage.classList.remove('dragging');
}
stage.addEventListener('pointerup', release);
stage.addEventListener('pointercancel', e => { touches.delete(e.pointerId); drag = null; stage.classList.remove('dragging'); });
stage.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { head.thx = 0; head.thy = 0; } });
// The wheel leans toward the glass or back into the seat.
stage.addEventListener('wheel', e => { e.preventDefault(); moveHead(0, 0, -e.deltaY * 0.0004); }, { passive: false });
// Arrow keys fly the plane: left and right bank.
// Down pulls the yoke back to climb; Up pushes it forward to dive.
// Shift and the arrow keys move the head; plus and minus lean.
const held = new Set<string>();
const setStick = () => {
  // Left banks the left wing down; a mirrored seat sees its own wing rise.
  stick.roll = ((held.has('ArrowLeft') ? 1 : 0) - (held.has('ArrowRight') ? 1 : 0)) * (mirror ? -1 : 1);
  stick.pitch = (held.has('ArrowDown') ? 1 : 0) - (held.has('ArrowUp') ? 1 : 0);
  if (stick.roll || stick.pitch) wake();
};
stage.addEventListener('keydown', e => {
  if (e.key.startsWith('Arrow') && !e.shiftKey) { e.preventDefault(); held.add(e.key); setStick(); return; }
  const m = ({ ArrowLeft: [-0.02, 0, 0], ArrowRight: [0.02, 0, 0], ArrowUp: [0, 0.02, 0], ArrowDown: [0, -0.02, 0], '+': [0, 0, 0.02], '=': [0, 0, 0.02], '-': [0, 0, -0.02] } as Record<string, Vec3>)[e.key];
  if (!m) return;
  e.preventDefault();
  if (mirror) m[0] = -m[0];
  moveHead(...m);
});
stage.addEventListener('keyup', e => { if (held.delete(e.key)) setStick(); });
addEventListener('blur', () => { held.clear(); setStick(); });
// An easter egg: typing the ode world's name flies over it, or back home.
let typed = '';
addEventListener('keydown', e => {
  if (e.key.length !== 1 || e.metaKey || e.ctrlKey) return;
  typed = (typed + e.key.toLowerCase()).slice(-11);
  if (typed !== 'strangereal') return;
  const q = new URLSearchParams(location.search);
  if (ODE) q.delete('ode'); else q.set('ode', '');
  location.search = q.toString();
});

/* ---------- bar ---------- */
if (!HOURS[opts.hour]) opts.hour = 'dusk';
const pick3 = (a: [string, string], b: [string, string], c: [string, string]) => [{ value: a[0], label: a[1] }, { value: b[0], label: b[1] }, { value: c[0], label: c[1] }];
const ui = initPage({
  id: 'window',
  bar: {
    choice: {
      label: 'Time', display: 'stepper', value: opts.hour,
      options: Object.keys(HOURS).map(k => ({ value: k, label: HOUR_NAMES[k] })),
      onPick: v => { opts.hour = v; save('hour', v); buildSky(); uploadSky(); histFresh = true; film?.reset(); render(); }, // film-trial
    },
    slider: { label: 'Storm', min: 0, max: 1, step: 0.01, value: opts.storm, onInput: v => { if (v > stormTarget + 0.12) stormKick(v); cozyBack = null; stormTarget = v; save('storm', v); } },
    // Dim steps the glass through five levels, then back to clear.
    actions: [{ verb: 'dim', label: 'Dim', key: 'D', onPress: () => { opts.dim = (opts.dim + 1) % 5; save('dim', opts.dim); } },
      { verb: 'light', label: 'Beacon', key: 'W', onPress: () => { wlight.on = !wlight.on; wake(); } },
      { verb: 'cozy', label: 'Cozy', key: 'Q', onPress: cozy }],
    settings: [
      { type: 'choice', id: 'cloud', group: 'Outside', label: 'Clouds', value: String(opts.cloud), options: pick3(['0.62', 'Clear'], ['0.5', 'Broken'], ['0.38', 'Overcast']), onPick: v => { opts.cloud = +v; save('cloud', v); render(); } },
      { type: 'choice', id: 'rain', group: 'Outside', label: 'Rain', value: String(opts.rain), options: pick3(['0', 'Off'], ['0.5', 'Light'], ['1', 'Heavy']), onPick: v => { opts.rain = +v; save('rain', v); render(); } },
      { type: 'choice', id: 'towns', group: 'Outside', label: 'Towns', value: String(opts.towns), options: pick3(['0.5', 'Few'], ['1', 'Some'], ['1.7', 'Many']), onPick: v => { opts.towns = +v; save('towns', v); render(); } },
      { type: 'toggle', id: 'aurora', group: 'Outside', label: 'Aurora', value: opts.aurora === 'on', onToggle: on => { opts.aurora = on ? 'on' : 'off'; save('aurora', opts.aurora); render(); } },
      { type: 'choice', id: 'seat', group: 'Cabin', label: 'Seat', value: opts.seat, options: [{ value: 'wl', label: 'Wing left' }, { value: 'wr', label: 'Wing right' }, { value: 'al', label: 'Aft left' }, { value: 'ar', label: 'Aft right' }], onPick: v => { opts.seat = v; save('seat', v); applySeat(); render(); } },
      // Sights: each option calls its sight now.
      { type: 'choice', id: 'falling', group: 'Sights', label: 'Falling', value: '', options: [{ value: 'meteor', label: 'Meteor' }, { value: 'fireball', label: 'Fireball' }, { value: 'boom', label: 'Impact' }], onPick: v => startEvent(v) },
      { type: 'choice', id: 'flying', group: 'Sights', label: 'Flying', value: '', options: [{ value: 'rocket', label: 'Rocket' }, { value: 'jet', label: 'Jet' }], onPick: v => startEvent(v) },
    ],
    performance: [{ type: 'choice', id: 'quality', label: 'Quality', value: tier, options: pick3(['low', 'Low'], ['standard', 'Standard'], ['high', 'High']), onPick: v => pickQuality(v as Tier) },
      filmRow()], // film-trial
    dev: [...(filmRows(() => film, 'window') as SettingRow[]), // film-trial
      ...(fxRows(wetFx, wetValues, () => wake()) as SettingRow[]),
      ...(fxRows(RUSHFOG_FX, rushValues, () => wake(), { only: RUSH_KEYS }) as SettingRow[])],
    quality: false,
    keys: [['drag', 'look around'], ['scroll', 'lean to the glass'], ['click', 'flash a storm'], ['arrows', 'fly the plane']],
    // Bar v3 lists every input in How to play: one instruction per row.
    help: [['click', 'Flash a storm'], ['drag', 'Look around'], ['drag', 'Pull the shade'], ['scroll', 'Lean to the glass'],
      ['← →', 'Bank the plane'], ['↑', 'Dive'], ['↓', 'Climb'], ['shift ← → ↑ ↓', 'Look around'], ['+ -', 'Lean to the glass'],
      ['D', 'Dim the glass'], ['W', 'Switch the beacon on and off'], ['Q', 'Start a cozy flight']],
  },
});
// Quality sets the canvas size, the pass 1 size and the march steps.
function setTier(v: Tier) { tier = v; histFresh = true; resize(true); wake(); }
function pickQuality(v: Tier) {
  save('quality', v === 'low' ? v : 'site');
  if (v !== 'low') setSiteQuality(v);
  setTier(v);
}
// A site change moves this toy too, except from Low.
onQuality(q => {
  if (saved('quality') === 'low' || q === tier) return;
  ui.setting('quality')?.set(q);
  setTier(q);
});

/* ---------- start ---------- */
// The flight opens with a few cells already standing.
for (let i = 0; i < Math.round(opts.storm * MAXCELL); i++) { const c = newCell(false); c.age = rnd(50, 80); c.s = 1; cells.push(c); }
// The full outside pass compiles in the background, where the browser allows it.
// A cached program is ready at once; a cold compile on Direct3D takes about 30 s.
// Until it is ready, the stand-in draws pass 1. ?standin pins the stand-in.
if (renderer.extensions.has('KHR_parallel_shader_compile')) {
  const full = P1.scene;
  const done: Promise<boolean> = qs.has('standin') ? new Promise<boolean>(() => {}) : renderer.compileAsync(full, quadCam).then(() => {
    // A failed link keeps the stand-in, so a weak chip still gets a view.
    const prog = (renderer.properties.get(M1) as { currentProgram?: { program?: WebGLProgram } }).currentProgram?.program;
    if (prog && !gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('window: full pass failed to link; the stand-in stays'); return false; }
    return true;
  });
  const ok = await Promise.race([done, new Promise<null>(r => setTimeout(() => r(null), 300))]);
  if (ok !== true) {
    P1.scene = passScene(M1s);
    done.then(good => {
      if (!good) return;
      fade.scene = P1.scene; fade.t0 = performance.now();
      P1.scene = full; mark('full-pass');
      if (ready) render();
    });
  }
}
// The compile is done, or the stand-in took its place.
built();
buildSky(firstSky);
uploadSky();
new ResizeObserver(() => resize()).observe(stage);
resize();
render();
// One finished frame folds shader work into the intro.
gl.finish();
ready = true;
mark('first-frame');
requestAnimationFrame(() => canvas.classList.add('on'));
/* ---------- banking ---------- */
// The autopilot rolls to a new bank now and then, and holds it.
// Most turns stay left-wing-down, as the seat looks best; a few roll right.
// A roll eases in and out at about 2 degrees a second; the hold lasts 12 to 45 s.
const roll = { from: 6, to: 6, t0: 0, dur: 1, hold: rnd(10, 25) };
// The stick: -1, 0 or 1 on each axis, from the arrow keys.
const stick = { roll: 0, pitch: 0 };
// The roll rate in degrees a second: a heavy airliner builds it and loses it slowly.
let rollRate = 0;
function stepBank(dt: number) {
  // Full stick asks for 3 degrees a second; the rate eases toward it over about 1.5 s.
  // Near 25 degrees the request fades, so the bank stops there: an airliner's limit.
  const room = clamp((25 - Math.sign(stick.roll) * roll.to) / 6);
  rollRate += (stick.roll * 3 * room - rollRate) * (1 - Math.exp(-dt / 1.5));
  // The autopilot holds the new bank for 20 s, then flies its own turns again.
  if (stick.roll || Math.abs(rollRate) > 0.05) {
    roll.to = roll.from = clamp(roll.to + rollRate * dt, -25, 25);
    roll.t0 = t - roll.dur; roll.hold = 20;
  }
  if (t > roll.t0 + roll.dur + roll.hold) {
    roll.from = bank / D2R;
    // About one turn in five is steep: up to 25 degrees, rolled in a little faster.
    // The fast roll throws the ailerons and spoilers hard.
    const steep = Math.random() < 0.2;
    roll.to = steep ? (Math.random() < 0.6 ? rnd(18, 25) : rnd(-20, -14)) : Math.random() < 0.75 ? rnd(2, 14) : rnd(-8, 18);
    roll.t0 = t; roll.dur = 2 + Math.abs(roll.to - roll.from) / (steep ? 3 : 2); roll.hold = steep ? rnd(8, 18) : rnd(12, 45);
  }
  const k = clamp((t - roll.t0) / roll.dur), e = k * k * k * (k * (k * 6 - 15) + 10);
  // A slow wander rides on top, as the autopilot trims.
  bank = (roll.from + (roll.to - roll.from) * e + 0.35 * Math.sin(t * 0.31) + 0.15 * Math.sin(t * 0.83)) * D2R + turb.y * 0.4;
}

/* ---------- sound ---------- */
// A recorded cabin bed: engine rumble, air and far voices, looped quietly.
// Source: freesound community 180218, "airplane in flight cabin rumble".
// The seam cross-fades over 2 s inside the buffer, so the loop never clicks.
const BED = 0.2, SEAM = 2;
const kit = audioKit({ gain: 0.55, sleepMs: 1e9 });
let bed: { pending: true } | { src: AudioBufferSourceNode; g: GainNode } | null = null, bedLoad: Promise<AudioBuffer> | null = null;
function seamless(buf: AudioBuffer, ac: AudioContext) {
  // MP3 frames pad both ends; trim 60 ms from each.
  const trim = Math.round(0.06 * buf.sampleRate), F = Math.round(SEAM * buf.sampleRate);
  const N = buf.length - 2 * trim, L = N - F;
  const out = ac.createBuffer(buf.numberOfChannels, L, buf.sampleRate);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const src = buf.getChannelData(c), dst = out.getChannelData(c);
    for (let i = 0; i < L; i++) dst[i] = src[trim + i];
    // The tail fades out over the head as it fades in: equal power.
    for (let i = 0; i < F; i++) {
      const a = (i + 0.5) / F;
      dst[i] = src[trim + i] * Math.sin(a * Math.PI / 2) + src[trim + L + i] * Math.cos(a * Math.PI / 2);
    }
  }
  return out;
}
async function startBed() {
  const ac = kit.live();
  if (!ac || bed) return;
  bedLoad ||= fetch('cabin.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => seamless(b, ac));
  bed = { pending: true };
  try {
    const buf = await bedLoad;
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = buf; src.loop = true;
    // The recording carries an 11 kHz whine and bright clinks above the rumble.
    // Two low-passes at 3 kHz remove the whine and dull the clinks; the rumble sits below 2 kHz.
    const lp = [0, 1].map(() => { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3000; f.Q.value = 0.707; return f; });
    g.gain.setValueAtTime(0, ac.currentTime);
    g.gain.linearRampToValueAtTime(BED, ac.currentTime + 2);
    src.connect(lp[0]).connect(lp[1]).connect(g).connect(kit.out!);
    src.start();
    bed = { src, g };
    startRumble(ac);
  } catch { bed = null; }
}
// Inside a fog bank a deep rumble rises under the bed: brown noise, low-passed.
// Each gust of rough air swells it for a moment.
let rumble: { g: GainNode; lp: BiquadFilterNode; ac: AudioContext } | null = null;
function startRumble(ac: AudioContext) {
  if (rumble) return;
  const n = ac.sampleRate * 4, buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0);
  let b = 0;
  for (let i = 0; i < n; i++) { b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02; ch[i] = b * 3.5; }
  // The loop's ends meet at zero, so it never clicks.
  for (let i = 0; i < 2000; i++) { const k = i / 2000; ch[i] *= k; ch[n - 1 - i] *= k; }
  const src = ac.createBufferSource(), lp = ac.createBiquadFilter(), body = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = buf; src.loop = true;
  lp.type = 'lowpass'; lp.frequency.value = 120; lp.Q.value = 0.5;
  body.type = 'peaking'; body.frequency.value = 48; body.Q.value = 1.2; body.gain.value = 9;
  g.gain.value = 0;
  src.connect(lp).connect(body).connect(g).connect(kit.out!);
  src.start();
  rumble = { g, lp, ac };
}
function stepRumble() {
  if (!rumble) return;
  const { g, lp, ac } = rumble;
  // The bank sets the level; turbulence buffets it and opens the filter a little.
  const lvl = smooth(0.1, 0.8, fog.level) * 0.9 + 0.15 * opts.storm * turb.level;
  // The damped head moves a third as fast, so the gain is three times higher.
  const buffet = Math.min(1, Math.abs(turb.vy) * 36);
  g.gain.setTargetAtTime(lvl * (0.75 + 0.6 * buffet), ac.currentTime, 0.25);
  lp.frequency.setTargetAtTime(100 + 90 * buffet, ac.currentTime, 0.2);
}
sound.onChange(on => { if (on) setTimeout(startBed, 50); });
['pointerup', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, () => setTimeout(startBed, 50), { passive: true }));

// A hidden page goes quiet and still.
whenVisible(stage, v => {
  visible = v;
  if (v) { wake(); if (sound.on) kit.ac?.resume()?.catch(() => {}); startBed(); }
  else kit.ac?.suspend()?.catch(() => {});
});
wake();
