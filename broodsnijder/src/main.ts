// Bread Machine: lay a loaf in, pull the lever, bag the slices.
// three.js 0.170: lit enamel and steel, a loaf built as slices, crumbs.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { initPage, whenVisible, pageReady, stage as mark, pixelRatio, onQuality, linFit, reduced, onReducedChange } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { makeLoaf, SLICES, T, LOAF_H, type Loaf, type LoafKind } from './loaf.js';
import { makeBoard, BOARD } from './board.js';
import { makeFinishes, type FinishFn } from './finishes.js';
import { buildMachine } from './machine.js';
import { makeBag } from './bag.js';
import { makeFilm, FPS } from './film.js';
import { makeTray } from './tray.js';
import { ARRIVALS, type ArrivalStage } from './arrivals.js';
import type { ReviewGroup, ReviewItem } from './review.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
mark('libs');

declare global {
  var __slicer: unknown;
}

type Vec3 = [number, number, number];
interface BreadSpec {
  finish: string;
  finishes?: string[];
  bite: [number, number];
  cutsAt: [number, number, number];
  gates?: number[];
  hot?: boolean;
  alive?: boolean;
  party?: boolean;
  icy?: boolean;
  jelly?: boolean;
  balloon?: boolean;
  ghost?: boolean;
  heavy?: boolean;
  sparky?: boolean;
  clock?: boolean;
  moss?: boolean;
  spongy?: boolean;
  magnet?: boolean;
  rice?: boolean;
  drop?: number;
  [k: string]: unknown;
}
interface SpecialSpec {
  weight: number;
  finish: string;
  flyIn?: boolean;
  orbitIn?: boolean;
  westernIn?: boolean;
  ufoIn?: boolean;
  pigeonsIn?: boolean;
  bitIn?: boolean;
  clawIn?: boolean;
  risenIn?: boolean;
  magicIn?: boolean;
  ringIn?: boolean;
  stare?: boolean;
  cards?: boolean;
  move?: number;
  scene?: string;
  cutting?: string;
  toBag?: string;
  inBag?: string;
  wrap?: string;
  arena?: boolean;
  limelight?: boolean;
  night?: boolean;
  pixel?: boolean;
  sepia?: boolean;
  [k: string]: unknown;
}
interface ShotSpec {
  from: Vec3; to: Vec3; at: Vec3; fov: number; roll: number; shake: number;
  calm?: boolean; rel?: boolean; ground?: Vec3; streak?: number; scroll?: number;
  stars?: boolean; trail?: boolean; follow?: boolean;
  ride?: [number, number, number, number, number, number];
  watch?: boolean; knob?: boolean; whip?: [Vec3, Vec3];
  twist?: boolean; spin?: boolean; dock?: boolean; zoom?: [number, number]; turn?: number;
}
interface Sparks {
  im: THREE.InstancedMesh; n: number; head: number; live: number;
  p: Float32Array; v: Float32Array; life: Float32Array;
}
interface Crumbs {
  im: THREE.InstancedMesh; n: number; head: number; air: number; sweep: number;
  p: Float32Array; v: Float32Array; s: Float32Array; on: Uint8Array; spin: Float32Array;
}
interface WorkBit {
  m: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3; on: number; r: number;
  to?: THREE.Vector3; wait?: number; sp?: number;
}
interface Bird {
  g: THREE.Group; wings: THREE.Group[]; folds: THREE.Group[]; legs: THREE.Group[];
  ph: number; off: THREE.Vector3; perch: THREE.Vector3; away: THREE.Vector3;
}
interface PlaceFn { (): void; flat?: number; }
interface StepFn { (dt: number): boolean; a?: number; owed?: number; modeWas?: string; bite?: number; }
interface TraitFn {
  (k: 'move'): number;
  (k: 'finish' | 'scene' | 'cutting' | 'toBag' | 'inBag' | 'wrap'): string;
  (k: string): boolean;
}

const ID = 'broodsnijder';
const stage = document.getElementById('stage')!;
const fail = stage.querySelector('.fail')!;
const qs = new URLSearchParams(location.search);
const col = (L: number, C: number, h: number) => new THREE.Color().setRGB(...(linFit(L, C, h) as Vec3));
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
const io = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
const out = (v: number) => 1 - Math.pow(1 - v, 3);
const inn = (v: number) => v * v * v;
// Past the end and back: a small overshoot.
const back = (v: number) => 1 + 2.7 * Math.pow(v - 1, 3) + 1.7 * Math.pow(v - 1, 2);

/* ---------- layout ---------- */
// The top of the body: the cradle, the chute and the bag shelf.
const TOP = 0.34;
// The loaf waits front right, clear of the crumb drawer.
const REST = new THREE.Vector3(0.62, 0, 1.0);
// The loaf centre travels this far through the blades.
const Z0 = -0.22, TRAVEL = 0.44;
const BAG_X = -0.98, BAG_Z = 0.25;
// The loaf's length: the slices and the two round heels.
const LOAF_LEN = SLICES * T + 0.068;
const LEVER = { rest: -0.6, full: 1.25, len: 0.52 };
const CAM = { az: 30, el: 22, dist: 3.9, fov: 30 };

/* ---------- state ---------- */
// mode: rest, placing, loaded, cut, fanned, bagging.
const S = { mode: 'rest', coin: 0, planet: 0, white: 0, hookOn: 0, flip: 0, sprout: 0, cuckoo: 0, drift: 0, wob: 0, blocks: 0, glide: 0, spin: 0, stop: false, finish: '', toast: 0, stack: 0, teeter: 0, slump: 0, flock: 0, flockK: 0, peck: 0, scatter: 0, strings: 0, a: 0, p: 0, fan: 0, pinch: 0, lead: Infinity, clip: 0, bagX: 0, bagY: 0, buzz: 0, phase: 0, auto: false, loafOn: 1, hold: 0, fx: '', lines: 0, dark: 0, slash: 0, seam: 0, glow: 0, slip: 0, gate: 0, kick: false, jolt: 0, hard: false, landed: 0, pull: 0, bloom: false, split: 0, one: false, slashW: 1, heat: 0, surge: 0, blast: 0, eyes: 0, lid: 0, look: 0, wave: 0, take: '', mono: 0, freeze: false, stareT: 0, up: 0, rev: 0, tw: 0, twX: 0.5, twY: 0.5, trail: 0, tray: 0, trayOpen: false, special: '', armed: false, dock: 0, float: 0, weed: 0, beam: 0, ufoOn: false, ride: -1, hop: -1, pop: 0, clawOn: false, held: false, grip: 0, swing: 0, sag: 0, pick: 0, graveOn: false, rise: 0, climb: 0, hatOn: false, wand: 0, wandOn: false, grow: 1, apart: 0, arena: false, flashes: 0, bounce: 0 };
let frozen = reduced();
let epoch = 0;
// Bread and animation are two separate picks (Tom, 2026-11-30): any loaf can take any animation.
// Auto gives each loaf its own cut, and a special now and then. A cut: entry forces that finish; a special: entry forces that special.
const ANIMS: [string, string][] = [
  ['auto', 'Auto'],
  ['cut:plain', 'Cut · Classic'], ['cut:toast', 'Cut · Toaster'], ['cut:stack', 'Cut · Stack'], ['cut:crack', 'Cut · Crack'], ['cut:wobble', 'Cut · Wobble'], ['cut:pop', 'Cut · Pop'], ['cut:haunt', 'Cut · Haunt'], ['cut:mint', 'Cut · Mint'], ['cut:unwind', 'Cut · Unwind'], ['cut:sprout', 'Cut · Sprout'], ['cut:wring', 'Cut · Wring'], ['cut:snap', 'Cut · Snap'], ['cut:slabs', 'Cut · Slabs'], ['cut:katana', 'Cut · Katana'], ['cut:erupt', 'Cut · Eruption'], ['cut:stare', 'Cut · Stare'], ['cut:party', 'Cut · Wave'],
  ['special:anime', 'Special · Anime'], ['special:orbit', 'Special · Orbit'], ['special:western', 'Special · Western'], ['special:ufo', 'Special · Saucer'],
  ['special:bit', 'Special · 8-bit'], ['special:claw', 'Special · Claw'], ['special:risen', 'Special · Risen'], ['special:magic', 'Special · Magic'], ['special:ring', 'Special · Ring'], ['special:pigeons', 'Special · Pigeons'],
];
// The arrival of a new loaf: random, or one of the thirty by index.
// Dev mode (?dev): one pick per stage of the loop, so every cut can be seen by itself. '' means Auto.
// spawn: the loaf arrival. putOn: how the loaf gets to the cradle. lever: the shot while the lever moves.
// after: the finish. The two bag picks live in bagCut.
// at: the stage the dev loop has reached; it holds until the next one.
// stopAt: the review stops the loop where this stage would start; '' runs on.
const DEV = { spawn: '', putOn: '', lever: '', after: '', run: 0, mine: false, reel: 'after', at: '', stopAt: '' };
// The review (?review) keeps one bread; a pick on the bar changes it.
let reviewBread: LoafKind | '' = '';
let arrivePick = 'random';
try { const v = localStorage.getItem(`stimming.${ID}.arrive`); if (v === 'random' || ARRIVALS[+v!]) arrivePick = v ?? 'random'; } catch {}
let animPick = 'auto';
try { const v = localStorage.getItem(`stimming.${ID}.anim`); if (ANIMS.some(([id]) => id === v)) animPick = v!; } catch {}
// Special cuts: chance, always or never. The stored row wins.
let specialMode = 'chance';
try { const v = localStorage.getItem(`stimming.${ID}.special`); if (v === 'always' || v === 'never' || v === 'chance') specialMode = v; } catch {}
// Motion blur in the cut shots is on unless the stored row says off.
let blur = true;
try { blur = localStorage.getItem(`stimming.${ID}.blur`) !== '0'; } catch {}
// The sub-steps drawn while the shutter is open, per screen frame.
const BLUR_SUBS = 4;
// Camera cuts are on unless the stored row says off.
let cuts = true;
try { cuts = localStorage.getItem(`stimming.${ID}.cuts`) !== '0'; } catch {}

/* ---------- breads ---------- */
// Each bread type picks the finish its cut ends with (Tom, 2026-11-29).
// gates: where a hard loaf jams the blades; each pull goes one gate further.
// bite: the part of the travel where the loaf is in the blades.
// cutsAt: the travel where the shot changes to macro, push and side.
// drop: how far the close shots aim down, for a low loaf.
// move: how restless the camera is in the cut shots; 0 holds each shot after its drift.
const BREADS: Record<LoafKind, BreadSpec> = {
  // flyIn: the loaf flies to the cradle through the void, in three takes.
  // The tin loaf's own cut is the plain one: the slices slide out and fan.
  // finishes: a bread with more than one cut of its own; each loaf draws one (Tom, 2026-11-30).
  tin: { finish: 'plain', finishes: ['plain', 'toast', 'stack'], bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68] },
  rye: { finish: 'slabs', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], gates: [0.34, 0.58] },
  // hot: the loaf burns; it throws embers and heats the blades.
  lava: { finish: 'erupt', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], hot: true },
  // alive: the loaf squirms in the blades, and has eyes inside.
  eye: { finish: 'stare', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], alive: true },
  // party: confetti flies in place of crumbs.
  party: { finish: 'party', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], party: true },
  // icy: hard as rye, so the blades skate and jam once; it sheds white chips, and cracks into blocks.
  ice: { finish: 'crack', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], gates: [0.42], icy: true },
  // jelly: it wobbles when it is moved or cut; the blades leave red drops, and it closes up behind them.
  jelly: { finish: 'wobble', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], jelly: true },
  // balloon: it sheds scraps of latex; its own cut pops it.
  balloon: { finish: 'pop', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], balloon: true },
  // ghost: it floats a little above whatever it rests on, and the blades take nothing from it.
  ghost: { finish: 'haunt', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], ghost: true },
  // heavy: it lands with a hard jolt. sparky: the blades throw sparks from it, not crumbs. It jams the blades twice.
  gold: { finish: 'mint', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], gates: [0.36, 0.62], heavy: true, sparky: true },
  // clock: it sheds brass filings; its key turns in ticks while anything moves.
  clock: { finish: 'unwind', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], clock: true },
  // moss: the blades shake spores out of it: green, small, and many.
  moss: { finish: 'sprout', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], moss: true },
  // spongy: the first pull only squashes it; it springs back, and the second pull cuts it.
  sponge: { finish: 'wring', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], gates: [0.55], spongy: true },
  // magnet: it sheds iron filings; its own cut pulls loose metal to it.
  magnet: { finish: 'snap', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], magnet: true },
  // Baeksulgi (Tom, 2026-11-30): a bread look only; it takes the plain cut. Cuts are not tied to breads for now.
  baek: { finish: 'plain', bite: [0.19, 0.86], cutsAt: [0.19, 0.45, 0.68], rice: true },
  // A thin loaf meets the blades late in the travel.
  baguette: { finish: 'katana', bite: [0.58, 0.83], cutsAt: [0.5, 0.66, 0.79], drop: 0.075 },
};
// Specials (Tom, 2026-11-29): extra dramatic cuts that any loaf can get, now and then.
// A special overrides the loaf's own cut traits for one loaf. weight: its share among the specials.
// flyIn: the loaf flies to the cradle through the void. cards: the freeze-frame cards.
// stare: the stare-down before the blades bite. move: how restless the camera is.
const SPECIALS: Record<string, SpecialSpec> = {
  // The full treatment (Tom, 2026-11-30): its own scene for the whole loop, and its own cutting, bag and clip stages.
  anime: { weight: 1, finish: 'slash', flyIn: true, stare: true, cards: true, move: 1, scene: 'anime', cutting: 'manga', toBag: 'dash', inBag: 'finalBlow', wrap: 'impact' },
  // orbit: slow and grand. The loaf docks with the machine among the stars; the slices float.
  // The full treatment (Tom, 2026-11-30: "Yes, Orbit"): space for the whole loop.
  orbit: { weight: 1, finish: 'drift', orbitIn: true, move: 0.5, scene: 'orbit', cutting: 'zeroG', toBag: 'bagDock', inBag: 'seal', wrap: 'clampDrift' },
  // ring: a fight-night entrance. Spotlights, pyro, a dive from the top bar.
  ring: { weight: 1, finish: 'pin', ringIn: true, move: 0.6, arena: true },
  // magic: a top hat, a wand, a puff. The slicer is the saw.
  magic: { weight: 1, finish: 'sawn', magicIn: true, move: 0.2, limelight: true },
  // risen: a moonlit grave on the counter. The loaf rises, as dough does.
  risen: { weight: 1, finish: 'climb', risenIn: true, move: 0.2, night: true },
  // claw: an arcade claw carries the loaf in, badly; later it tries for a slice.
  claw: { weight: 1, finish: 'grab', clawIn: true, move: 0.2 },
  // bit: an old video game. Fat pixels, blocks and coins; the loaf hops in.
  // The full treatment (Tom, 2026-11-30: "just do 8 bit for now"): a brick level under a flat sky for the whole loop.
  bit: { weight: 1, finish: 'coins', bitIn: true, move: 0, pixel: true, scene: 'bit', cutting: 'sideScroll', toBag: 'jump', inBag: 'itemGet', wrap: 'bagGet' },
  // pigeons: a flock carries the loaf in on strings, badly; later it comes back for the crumbs.
  pigeons: { weight: 1, finish: 'peck', pigeonsIn: true, move: 0.2 },
  // ufo: a flying saucer brings the loaf down a tractor beam, and comes back for a look at the slices.
  // The full treatment (Tom, 2026-11-30: "Saucer"): night for the whole loop, the saucer overhead throughout.
  ufo: { weight: 1, finish: 'abduct', ufoIn: true, move: 0.3, scene: 'saucer', cutting: 'scanner', toBag: 'beamCarry', inBag: 'bagLift', wrap: 'beamUp' },
  // western: a standoff across the counter, in sepia. The loaf and the machine stare; then the draw.
  western: { weight: 1, finish: 'draw', westernIn: true, stare: true, move: 0, sepia: true },
};
// ?special=<id> gives every loaf that special, for a look at it.
const forcedSpecial = SPECIALS[qs.get('special') as string] ? qs.get('special')! : '';
// One loaf in five gets a special, when the Special cuts row is on Sometimes.
const SPECIAL_RATE = 0.2;
// The loaves come in this order, round and round.
const ORDER: LoafKind[] = ['tin', 'rye', 'baguette', 'lava', 'eye', 'party', 'ice', 'jelly', 'balloon', 'ghost', 'gold', 'clock', 'moss', 'sponge', 'magnet', 'baek'];
let breadAt = Math.max(0, ORDER.indexOf(qs.get('bread') as LoafKind));
let BREAD = BREADS[ORDER[breadAt]];

// A cut trait for the loaf in play: the special's, or else the bread's own.
const trait: TraitFn = (k: string) => (S.special && k in SPECIALS[S.special] ? SPECIALS[S.special][k] : k === 'finish' && DEV.after ? DEV.after : k === 'finish' && animPick.startsWith('cut:') ? animPick.slice(4) : k === 'finish' && S.finish ? S.finish : BREAD[k]) as never;
let lastFinish = '';
// Draws one special by weight.
function drawSpecial() {
  if (forcedSpecial) return forcedSpecial;
  const ids = Object.keys(SPECIALS);
  let r = Math.random() * ids.reduce((sum, id) => sum + SPECIALS[id].weight, 0);
  for (const id of ids) { r -= SPECIALS[id].weight; if (r <= 0) return id; }
  return ids[0];
}

// The cutting cuts. Low and Face open a cut; the others fill its three later parts.
const LEVER_SHOTS = ['low', 'face', 'macro', 'push', 'side', 'blade', 'grip', 'crumbs', 'barcode', 'dutch', 'crane', 'nose', 'rail', 'wire', 'circle'];
// Their names in the Dev rows and the reel.
const LEVER_NAMES: Record<string, string> = { low: 'Low', face: 'Face', macro: 'Macro', push: 'Push', side: 'Side', blade: 'Blade line', grip: 'Grip', crumbs: 'Crumb rain', barcode: 'Barcode', dutch: 'Dutch', crane: 'Crane', nose: 'Nose ride', rail: 'Rail', wire: 'Wire macro', circle: 'Circle', manga: 'Manga panels (Anime)', scanner: 'Scanner (Saucer)', zeroG: 'Zero-g cut (Orbit)', sideScroll: 'Side scroll (8-bit)' };
// The cuts a special owns. Dev and the reels list them; Auto draws them only for their special.
const OWN_LEVER = ['manga', 'scanner', 'zeroG', 'sideScroll'], OWN_TO_BAG = ['dash', 'beamCarry', 'bagDock', 'jump'], OWN_IN_BAG = ['finalBlow', 'bagLift', 'seal', 'itemGet'];
// Auto draws three of the later shots for each loaf, so no two cuts look the same.
let leverSet = ['macro', 'push', 'side'];
function drawLevers() {
  const pool = LEVER_SHOTS.slice(2), out: string[] = [];
  while (out.length < 3) { const v = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; out.push(v); }
  leverSet = out;
}
// The bag cuts: one to-bag shot and one in-bag shot per loaf, never the same twice in a row.
const TO_BAG = ['slide', 'slideTop', 'slideBack', 'slideMouth', 'slideRail', 'bagEye', 'floorSkid', 'train', 'whip', 'highTrack', 'longLens', 'roll', 'overBag', 'held', 'vertigo'];
// The regular ways onto the cradle (Tom, 2026-11-30: "lets have 15 min for each"). The specials' arrivals are the rest.
const PUT_NAMES: Record<string, string> = { plain: 'Plain hop', toss: 'Toss', shove: 'Shove', hook: 'Hook', blink: 'Blink' };
const PUT_WAYS = Object.keys(PUT_NAMES);
// Their names in the Dev rows and the reel.
const BAG_NAMES: Record<string, string> = { slide: 'Beside', slideTop: 'Top', slideBack: 'Chase', slideMouth: 'Mouth', slideRail: 'Rail', bagEye: "Bag's eye", floorSkid: 'Floor skid', train: 'Train', whip: 'Whip pan', highTrack: 'High track', longLens: 'Long lens', roll: 'Roll', overBag: 'Over the bag', held: 'Held frame', vertigo: 'Vertigo', inbag: 'Inside', mouth: 'Over the mouth', bulge: 'Side bulge', seamTop: 'Top', lastLight: 'Last light', crumbsFirst: 'Crumbs first', heelGoes: 'Heel goes', endSwell: 'End swell', xray: 'X-ray', pullOut: 'Pull out', sideTrack: 'Side track', creaseMacro: 'Crease macro', breath: 'Breath', backlit: 'Backlit', mouthSpin: 'Mouth spin', dash: 'Dash (Anime)', finalBlow: 'Final blow (Anime)', beamCarry: 'Beam carry (Saucer)', bagLift: 'Bag lift (Saucer)', bagDock: 'Bag docking (Orbit)', seal: 'Seal (Orbit)', jump: 'Jump (8-bit)', itemGet: 'Item get (8-bit)' };
const IN_BAG = ['inbag', 'mouth', 'bulge', 'seamTop', 'lastLight', 'crumbsFirst', 'heelGoes', 'endSwell', 'xray', 'pullOut', 'sideTrack', 'creaseMacro', 'breath', 'backlit', 'mouthSpin'];
// step: the part of the bagging on screen ('to', 'in', 'wrap', 'done'). The review reads it.
const bagCut = { to: '', into: '', step: '', forceTo: qs.get('tobag') || '', forceIn: qs.get('inbag') || '' };
// The wraps. The plain one is the fold and the clip; each other belongs to one special.
const WRAP_NAMES: Record<string, string> = { plain: 'Fold and clip', impact: 'Impact frame (Anime)', clampDrift: 'Docking clamp (Orbit)', bagGet: 'Bag get (8-bit)', beamUp: 'Beam up (Saucer)' };
// Names for the dev rows: each special, and every finish with the bread or special it belongs to.
const SPECIAL_NAME: Record<string, string> = Object.fromEntries(ANIMS.filter(([v]) => v.startsWith('special:')).map(([v, label]) => [v.slice(8), label.replace('Special · ', '')]));
const FINISH_LIST: [string, string][] = [
  ...ANIMS.filter(([v]) => v.startsWith('cut:')).map(([v, label]): [string, string] => [v.slice(4), label.replace('Cut · ', '')]),
  ...Object.keys(SPECIALS).map((id): [string, string] => [SPECIALS[id].finish, `${SPECIAL_NAME[id] || id} finish`]),
];

/* ---------- shots ---------- */
// Each shot drifts from one eye point to another, as a slow dolly.
// fov is the lens across the frame, in degrees.
const SHOTS: Record<string, ShotSpec> = {
  low: { from: [-0.75, TOP + 0.05, 1.25], to: [-0.6, TOP + 0.05, 1.1], at: [0.05, TOP + 0.3, 0], fov: 58, roll: 0, shake: 0.2 },
  macro: { from: [-0.16, TOP + 0.52, 0.56], to: [-0.1, TOP + 0.46, 0.48], at: [0.03, TOP + 0.2, 0], fov: 42, roll: -0.06, shake: 1 },
  push: { from: [0.06, TOP + 0.8, -0.82], to: [0.04, TOP + 0.68, -0.7], at: [0, TOP + 0.1, 0.05], fov: 52, roll: 0.1, shake: 0.6 },
  side: { from: [1.75, TOP + 0.06, 0.78], to: [1.6, TOP + 0.06, 0.7], at: [0, TOP + 0.13, 0.12], fov: 40, roll: 0, shake: 0.4 },
  // dash: the anime before bag cut; side on, the loaf crosses in two frames.
  dash: { calm: true, from: [-0.36, TOP + 0.2, 1.15], to: [-0.38, TOP + 0.19, 1.1], at: [-0.5, TOP + 0.12, 0.25], fov: 52, roll: -0.08, shake: 0 },
  // finalBlow: the anime put in bag cut; low in front, looking up at the bag against a red sky.
  finalBlow: { calm: true, from: [-0.6, TOP + 0.04, 1.75], to: [-0.62, TOP + 0.04, 1.66], at: [-0.95, TOP + 0.2, 0.25], fov: 40, roll: 0.06, shake: 0 },
  // The saucer's own cuts. scanner: down the beam from under the saucer while the scan line sweeps.
  scanner: { calm: true, from: [0.18, TOP + 1.1, 0.3], to: [0.15, TOP + 1.0, 0.26], at: [0, TOP + 0.1, -0.06], fov: 52, roll: 0.3, shake: 0.3 },
  // beamCarry: low to the side; the loaf floats to the bag in the beam.
  beamCarry: { watch: true, calm: true, from: [-0.25, TOP + 0.25, 1.45], to: [-0.27, TOP + 0.25, 1.38], at: [0, 0, 0], fov: 56, roll: 0, shake: 0 },
  // bagLift: low in front, looking up as the bag rises into the saucer.
  bagLift: { calm: true, from: [-0.35, TOP + 0.12, 1.8], to: [-0.37, TOP + 0.12, 1.72], at: [-0.95, TOP + 0.75, 0.25], fov: 54, roll: 0, shake: 0 },
  // The orbit's own cuts. zeroG: slow and wide; the planet rises behind the machine.
  zeroG: { calm: true, from: [1.7, TOP + 0.35, 2.3], to: [1.55, TOP + 0.33, 2.1], at: [0, TOP + 0.35, -0.4], fov: 40, roll: 0.04, shake: 0.2 },
  // bagDock: high in front; the bag drifts in like a capsule and squares up.
  bagDock: { calm: true, from: [-0.3, TOP + 0.65, 1.95], to: [-0.32, TOP + 0.62, 1.85], at: [-0.85, TOP + 0.2, 0.2], fov: 50, roll: 0, shake: 0 },
  // seal: close on the mouth as it shuts like a hatch.
  seal: { calm: true, from: [-0.22, TOP + 0.28, 0.8], to: [-0.23, TOP + 0.27, 0.76], at: [-0.52, TOP + 0.13, 0.25], fov: 40, roll: 0, shake: 0 },
  // The 8-bit's own cuts. sideScroll: far off on a long lens, flat as a side-on game screen.
  sideScroll: { calm: true, from: [0.1, TOP + 0.26, 7], to: [0.1, TOP + 0.26, 6.95], at: [0, TOP + 0.2, -0.1], fov: 9, roll: 0, shake: 0.6 },
  // jumpSide: the same flat view, over the chute; the loaf jumps to the bag, and the bag gets it.
  jumpSide: { calm: true, from: [-0.5, TOP + 0.3, 7], to: [-0.5, TOP + 0.3, 6.95], at: [-0.5, TOP + 0.25, 0.25], fov: 13, roll: 0, shake: 0 },
  // manga: the anime cutting cut. The frame is three panels; this shot only names it, PANELS holds the three views.
  manga: { calm: true, from: [-0.16, TOP + 0.52, 0.56], to: [-0.1, TOP + 0.46, 0.48], at: [0.03, TOP + 0.2, 0], fov: 42, roll: 0, shake: 0 },
  // Ten more cutting cuts (Tom, 2026-11-30: "lets have 15 min for each").
  // blade: at wire height on the far side; the slices come through the wires at the lens.
  blade: { from: [0.04, TOP + 0.2, 1.05], to: [0.03, TOP + 0.19, 0.95], at: [0, TOP + 0.13, -0.1], fov: 50, roll: 0, shake: 0.8 },
  // grip: close on the lever knob as the hand drives it down. knob: the aim follows the knob.
  grip: { knob: true, from: [1.0, TOP + 0.62, 0.62], to: [0.94, TOP + 0.56, 0.56], at: [0, 0, 0], fov: 34, roll: -0.08, shake: 0.5 },
  // crumbs: down on the deck past the blades; the crumbs fall toward the lens.
  crumbs: { from: [-0.48, TOP + 0.03, 0.78], to: [-0.44, TOP + 0.03, 0.72], at: [0.05, TOP + 0.1, 0.05], fov: 56, roll: 0.04, shake: 0.6 },
  // barcode: straight down on the blades, the frame turned a quarter; the loaf crosses the wires like a barcode.
  barcode: { calm: true, from: [0, TOP + 1.25, 0.5], to: [0, TOP + 1.12, 0.46], at: [0, TOP, 0.08], fov: 46, roll: 1.57, shake: 0.3 },
  // dutch: three quarters from the front, the frame tilted hard.
  dutch: { from: [0.8, TOP + 0.38, 1.02], to: [0.72, TOP + 0.35, 0.92], at: [0, TOP + 0.14, 0], fov: 44, roll: 0.38, shake: 0.5 },
  // crane: a long rise from the counter to high over the machine.
  crane: { calm: true, from: [0.95, TOP + 0.12, 1.25], to: [0.45, TOP + 1.15, 0.6], at: [0, TOP + 0.15, 0], fov: 48, roll: 0, shake: 0.2 },
  // nose: rides along just ahead of the loaf, looking back at its face as it pushes through the wires.
  nose: { ride: [0.15, 0.2, 0.58, 0, 0.1, 0], calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 60, roll: 0.04, shake: 1 },
  // rail: behind the pusher and above it, along the line of travel.
  rail: { from: [0.4, TOP + 0.3, -0.98], to: [0.36, TOP + 0.28, -0.88], at: [0, TOP + 0.12, 0.2], fov: 50, roll: -0.03, shake: 0.5 },
  // wire: very close on one wire where it bites the crust.
  wire: { from: [0.24, TOP + 0.33, 0.32], to: [0.22, TOP + 0.31, 0.28], at: [0.04, TOP + 0.21, -0.02], fov: 26, roll: 0.05, shake: 1.3 },
  // circle: the camera circles the machine while the blades run.
  circle: { spin: true, calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, TOP + 0.15, 0], fov: 46, roll: 0, shake: 0.3 },
  fan: { from: [-0.95, TOP + 0.1, 1.75], to: [-0.8, TOP + 0.1, 1.5], at: [0.08, TOP + 0.12, 0.26], fov: 44, roll: 0, shake: 0 },
  // The stack cut: back far enough to hold a tower of fifteen slices.
  stack: { calm: true, from: [-0.5, TOP + 0.3, 2.15], to: [-0.42, TOP + 0.3, 1.95], at: [0.12, TOP + 0.3, 0.26], fov: 46, roll: 0, shake: 0 },
  // The pop cut: the whole room, for a loaf that flies about in it.
  room: { calm: true, from: [0.4, TOP + 0.75, 3.9], to: [0.3, TOP + 0.7, 3.6], at: [0, TOP + 0.6, 0.1], fov: 62, roll: 0, shake: 0 },
  // The regular ways in. tossCam: low by the cradle, looking up at the arc.
  tossCam: { watch: true, calm: true, from: [0.95, TOP + 0.12, 1.15], to: [0.9, TOP + 0.12, 1.08], at: [0, 0, 0], fov: 52, roll: -0.04, shake: 0 },
  // shoveCam: high behind the machine; the loaf skids in across the deck below.
  shoveCam: { calm: true, from: [0.4, TOP + 0.55, -1.0], to: [0.37, TOP + 0.52, -0.94], at: [-0.12, TOP + 0.08, -0.22], fov: 48, roll: 0.03, shake: 0 },
  // hookCam: in front and a little high; the loaf comes down on its chain.
  hookCam: { watch: true, calm: true, from: [0.75, TOP + 0.55, 1.25], to: [0.7, TOP + 0.52, 1.18], at: [0, 0, 0], fov: 44, roll: 0, shake: 0 },
  // blinkCam: close on the cradle from the front.
  blinkCam: { calm: true, from: [0.38, TOP + 0.3, 0.78], to: [0.35, TOP + 0.29, 0.72], at: [0, TOP + 0.12, -0.22], fov: 42, roll: 0, shake: 0 },
  // The toaster cut: low and in front, with room above the loaf for the slices to jump.
  toast: { calm: true, from: [0.55, TOP + 0.05, 1.5], to: [0.46, TOP + 0.05, 1.36], at: [0.02, TOP + 0.24, 0.26], fov: 46, roll: 0, shake: 0 },
  still: { from: [0, TOP + 0.05, 1.5], to: [0, TOP + 0.05, 1.28], at: [0, TOP + 0.14, 0.26], fov: 44, roll: 0, shake: 0 },
  seam: { from: [0.9, TOP + 0.34, 0.95], to: [0.8, TOP + 0.31, 0.88], at: [0, TOP + 0.12, 0.26], fov: 36, roll: 0.2, shake: 0 },
  eyes: { from: [0.1, TOP + 0.95, 1.0], to: [0.06, TOP + 0.82, 0.88], at: [0, TOP + 0.1, 0.28], fov: 34, roll: 0, shake: 0 },
  // The fly-in takes. Their points are measured from the loaf, out in the void.
  // ground: the flat colour behind the loaf. streak: the angle of the speed lines.
  // In the first two the camera is side-on, so the loaf lies along the streaks.
  fly1: { rel: true, from: [0.3, 0.14, 1.55], to: [-0.1, 0.1, 1.4], at: [0, 0.1, 0], fov: 50, roll: 0, shake: 0, ground: [0.66, 0.23, 32], streak: 0, calm: true },
  fly2: { rel: true, from: [-0.35, -0.2, 1.3], to: [0.05, -0.16, 1.08], at: [0, 0.1, 0], fov: 56, roll: 0, shake: 0, ground: [0.56, 0.21, 262], streak: 0.5, calm: true },
  fly3: { rel: true, from: [0.05, 1.6, 0.3], to: [0.02, 1.25, 0.22], at: [0, 0.1, 0], fov: 46, roll: 0.5, shake: 0, ground: [0.88, 0.19, 96], streak: 1.57 },
  // The launch: from below, the loaf leaves up a dusk sky.
  fly4: { rel: true, from: [0.5, -1.0, 1.7], to: [0.46, -1.0, 1.64], at: [0, 2.3, 0], fov: 62, roll: -0.1, shake: 0, ground: [0.4, 0.15, 272], streak: 1.57 },
  // The trail: the camera chases the loaf to the machine through a lens that widens to a fisheye.
  trail: { trail: true, calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 70, roll: 0, shake: 0 },
  // The blades wake: close on the bank, dark above it for the twinkle.
  rev: { from: [-0.62, TOP + 0.2, 0.95], to: [-0.5, TOP + 0.2, 0.82], at: [0.02, TOP + 0.5, 0], fov: 52, roll: 0.08, shake: 1 },
  // The ring takes: the walk-on, low and wide; up at the top bar; the dive, from behind the cradle.
  ramp: { from: [-0.25, 0.14, 3.4], to: [-0.18, 0.14, 3.2], at: [0.55, 0.5, 0.3], fov: 80, roll: 0, shake: 0 },
  topbar: { from: [-1.25, TOP + 0.08, 1.7], to: [-1.12, TOP + 0.08, 1.56], at: [0.05, TOP + 0.98, 0], fov: 62, roll: 0.09, shake: 0 },
  dive: { from: [-1.95, TOP + 0.72, -1.55], to: [-1.8, TOP + 0.68, -1.42], at: [0, TOP + 0.5, -0.12], fov: 64, roll: -0.05, shake: 0 },
  // The magic takes: the hat on the counter; then the cradle, where the loaf appears.
  hat: { calm: true, from: [-1.1, 0.34, 2.4], to: [-1.02, 0.33, 2.28], at: [-0.42, 0.3, 1.25], fov: 38, roll: 0.03, shake: 0 },
  poof: { calm: true, from: [-1.75, TOP + 0.6, -1.4], to: [-1.6, TOP + 0.56, -1.28], at: [0, TOP + 0.25, -0.2], fov: 50, roll: -0.03, shake: 0 },
  // The grave takes: wide and low; close on the mound; up at the rising loaf; then its glide to the cradle.
  grave: { calm: true, from: [-1.05, 0.2, 2.6], to: [-0.98, 0.2, 2.48], at: [-0.38, 0.2, 0.95], fov: 52, roll: 0, shake: 0 },
  mound: { calm: true, from: [-0.8, 0.24, 2.0], to: [-0.76, 0.23, 1.92], at: [-0.4, 0.1, 1.2], fov: 30, roll: 0, shake: 0.3 },
  rise: { calm: true, from: [-1.2, 0.1, 2.05], to: [-1.1, 0.1, 1.95], at: [-0.38, 0.44, 1.2], fov: 50, roll: 0.07, shake: 0 },
  glide: { calm: true, from: [-1.65, TOP + 0.2, 2.15], to: [-1.5, TOP + 0.2, 2.0], at: [0, TOP + 0.75, 0.2], fov: 76, roll: 0.04, shake: 0 },
  // The claw takes: from low in front, looking up the cable; then close on the cradle.
  claw1: { calm: true, from: [-1.55, TOP + 0.22, 2.0], to: [-1.4, TOP + 0.22, 1.85], at: [0.35, TOP + 0.85, -0.2], fov: 74, roll: 0.04, shake: 0 },
  claw2: { calm: true, from: [-1.75, TOP + 0.6, -1.4], to: [-1.6, TOP + 0.56, -1.28], at: [0, TOP + 0.5, -0.2], fov: 58, roll: -0.03, shake: 0 },
  // The 8-bit take: side-on from behind the machine, dead still, as a platform game is seen.
  // scroll: how fast the ground drifts; here slow bands stand in for clouds.
  bit: { calm: true, from: [1.15, TOP + 0.5, -3.7], to: [1.15, TOP + 0.5, -3.7], at: [1.15, TOP + 0.42, -0.24], fov: 52, roll: 0, shake: 0, ground: [0.74, 0.11, 235], streak: 0, scroll: 0.05 },
  // The saucer takes: from low, looking up; then from the side of the beam.
  // The pigeons: the flock comes in over the counter; the drop on the cradle; the row at the crumbs.
  flockIn: { calm: true, from: [1.7, TOP + 0.2, 2.3], to: [1.5, TOP + 0.2, 2.1], at: [0.5, TOP + 1.0, -1.2], fov: 74, roll: -0.05, shake: 0 },
  flockDrop: { calm: true, from: [1.55, TOP + 0.8, -1.55], to: [1.4, TOP + 0.74, -1.42], at: [0, TOP + 0.5, -0.22], fov: 50, roll: 0.03, shake: 0 },
  peck: { calm: true, from: [-1.25, 0.52, 2.15], to: [-1.1, 0.48, 2.0], at: [0.13, 0.15, 0.6], fov: 48, roll: 0, shake: 0 },
  sky: { calm: true, from: [-1.7, TOP + 0.12, 2.1], to: [-1.5, TOP + 0.12, 1.9], at: [0.15, TOP + 0.9, -0.2], fov: 74, roll: 0.06, shake: 0 },
  beam: { calm: true, from: [-2.1, TOP + 0.5, -1.5], to: [-1.9, TOP + 0.48, -1.35], at: [0, TOP + 0.66, -0.2], fov: 62, roll: -0.04, shake: 0 },
  // The western takes. The standoff: low on the counter, the loaf near, the machine beyond.
  duel: { calm: true, from: [0.68, 0.1, 3.2], to: [0.64, 0.1, 3.05], at: [0.6, 0.34, 0.4], fov: 80, roll: 0, shake: 0 },
  // The machine's eyes are its two buttons.
  eyesM: { calm: true, from: [0.345, 0.235, 1.3], to: [0.345, 0.23, 1.18], at: [0.345, 0.218, 0.5], fov: 15, roll: 0, shake: 0 },
  eyesM2: { calm: true, from: [0.345, 0.23, 1.0], to: [0.345, 0.226, 0.94], at: [0.345, 0.218, 0.5], fov: 9, roll: 0, shake: 0 },
  // The loaf's stare: its split is a squint, seen from the machine's side.
  eyesL: { calm: true, from: [1.1, 0.42, 0.05], to: [1.12, 0.4, 0.12], at: [1.28, 0.17, 0.9], fov: 34, roll: 0, shake: 0 },
  eyesL2: { calm: true, from: [1.16, 0.36, 0.3], to: [1.18, 0.35, 0.34], at: [1.28, 0.2, 0.9], fov: 20, roll: 0, shake: 0 },
  // The knob twitches, like a hand over a holster.
  knob: { calm: true, from: [1.35, 0.76, 0.3], to: [1.27, 0.75, 0.24], at: [0.6, 0.7, -0.39], fov: 22, roll: 0.05, shake: 0 },
  // The orbit takes: stars in place of streaks, and a slow camera.
  sp1: { rel: true, calm: true, from: [1.7, 0.5, 2.7], to: [1.4, 0.42, 2.45], at: [0, 0.1, 0], fov: 40, roll: 0.12, shake: 0, ground: [0.98, 0.01, 250], streak: 0, stars: true },
  // The flyby: the crust slides past the lens like a hull.
  sp2: { rel: true, calm: true, from: [0, 0.33, 0.3], to: [0, 0.31, 0.28], at: [0.12, 0.13, 0], fov: 62, roll: -0.06, shake: 0, ground: [0.98, 0.01, 250], streak: 0, stars: true },
  // The docking: the camera rides behind the loaf to the cradle.
  dock: { dock: true, calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 46, roll: 0, shake: 0, ground: [0.98, 0.01, 250], streak: 0, stars: true },
  // The stare-down: the loaf, seen through the blades.
  face: { from: [0.1, TOP + 0.17, 0.5], to: [0.06, TOP + 0.16, 0.38], at: [0, TOP + 0.13, -0.22], fov: 30, roll: 0.06, shake: 0.2 },
  slam: { from: [-1.0, TOP + 0.3, -1.0], to: [-0.92, TOP + 0.26, -0.92], at: [0, TOP + 0.12, -0.2], fov: 50, roll: -0.08, shake: 0 },
  // The bag cuts. The slide: the camera runs beside the loaf along the chute.
  slide: { follow: true, calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 46, roll: 0.03, shake: 0 },
  // More ways to see the loaf go to the bag (Tom, 2026-11-30: "a variety of to bag cuts and in bag cuts").
  // ride: the eye and the aim, each as an offset from the loaf.
  slideTop: { ride: [0, 1.1, 0.25, -0.2, 0, 0], calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 50, roll: 0.3, shake: 0 },
  slideBack: { ride: [0.8, 0.26, 0.14, -0.6, 0.08, 0], calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 60, roll: 0, shake: 0 },
  // watch: the eye stays; the aim follows the loaf.
  // slideMouth looks back from above the bag; slideRail stands clear of the bag, above the chute lip.
  slideMouth: { watch: true, calm: true, from: [-1.2, TOP + 0.92, 0.82], to: [-1.12, TOP + 0.85, 0.76], at: [0, 0, 0], fov: 56, roll: -0.03, shake: 0 },
  slideRail: { watch: true, calm: true, from: [-0.12, TOP + 0.15, 1.2], to: [-0.18, TOP + 0.14, 1.14], at: [0, 0, 0], fov: 44, roll: 0.02, shake: 0 },
  // Ten more before bag cuts (Tom, 2026-11-30: "lets have 15 min for each").
  // bagEye: just above the bag's mouth, looking up the chute; the loaf comes at the lens and goes under it.
  bagEye: { watch: true, calm: true, from: [-0.4, TOP + 0.44, 0.32], to: [-0.4, TOP + 0.42, 0.31], at: [0, 0, 0], fov: 64, roll: 0.02, shake: 0 },
  // floorSkid: flat on the chute beside the loaf's path; it skids past at lens height.
  floorSkid: { watch: true, calm: true, from: [-0.78, TOP + 0.025, 0.62], to: [-0.76, TOP + 0.025, 0.6], at: [0, 0, 0], fov: 60, roll: 0, shake: 0 },
  // train: low and wide from the side; the loaf passes huge.
  train: { watch: true, calm: true, from: [-0.3, TOP + 0.06, 0.8], to: [-0.32, TOP + 0.06, 0.76], at: [0, 0, 0], fov: 72, roll: 0, shake: 0 },
  // whip: the aim sits on the machine, then snaps along the chute to the bag.
  whip: { whip: [[0, TOP + 0.2, 0], [-0.62, TOP + 0.14, 0.25]], calm: true, from: [-0.15, TOP + 0.4, 1.35], to: [-0.18, TOP + 0.38, 1.3], at: [0, 0, 0], fov: 42, roll: 0, shake: 0 },
  // highTrack: high over the chute and a little in front, tracking the loaf; the board's grain below.
  highTrack: { ride: [0.55, 1.55, 0.95, -0.3, 0, 0], calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 40, roll: 0.06, shake: 0 },
  // longLens: far off on a long lens; loaf, chute and bag are stacked flat.
  longLens: { watch: true, calm: true, from: [-2.4, TOP + 0.45, 3.8], to: [-2.38, TOP + 0.45, 3.76], at: [0, 0, 0], fov: 11, roll: 0, shake: 0 },
  // roll: the eye swings over the loaf from its near side to its far side as it slides.
  roll: { twist: true, calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 56, roll: 0, shake: 0 },
  // overBag: high behind the bag, looking back up the chute; the loaf comes down at the lens. (It took Under chute's place: the chute is solid.)
  overBag: { watch: true, calm: true, from: [-1.75, TOP + 0.95, 0.62], to: [-1.7, TOP + 0.9, 0.6], at: [0, 0, 0], fov: 42, roll: -0.04, shake: 0 },
  // held: side on; halfway down, the slide stops in a grainy held frame for a beat.
  held: { watch: true, calm: true, from: [-0.32, TOP + 0.26, 1.0], to: [-0.34, TOP + 0.25, 0.96], at: [0, 0, 0], fov: 44, roll: 0, shake: 0 },
  // vertigo: a dolly zoom on the bag's mouth; the mouth keeps its size while the room stretches. zoom: the lens from start to end.
  vertigo: { zoom: [16, 36], calm: true, from: [-0.52, TOP + 0.2, 2.3], to: [-0.52, TOP + 0.18, 1.3], at: [-0.5, TOP + 0.13, 0.25], fov: 16, roll: 0, shake: 0 },
  // More ways to see the loaf fill the bag.
  // Eleven more put in bag cuts (Tom, 2026-11-30: "lets have 15 min for each").
  // lastLight: inside, low and to one side; the light goes as the loaf fills the mouth.
  lastLight: { calm: true, from: [-1.36, TOP + 0.09, 0.3], to: [-1.35, TOP + 0.09, 0.3], at: [-0.4, TOP + 0.15, 0.25], fov: 70, roll: 0.05, shake: 0 },
  // crumbsFirst: inside on the floor; crumbs tumble in ahead of the loaf.
  crumbsFirst: { calm: true, from: [-1.37, TOP + 0.05, 0.25], to: [-1.36, TOP + 0.05, 0.25], at: [-0.6, TOP + 0.12, 0.25], fov: 66, roll: 0, shake: 0 },
  // heelGoes: low outside the mouth, looking along the bag; the heel slides into the paper.
  heelGoes: { calm: true, from: [-0.18, TOP + 0.06, 0.46], to: [-0.2, TOP + 0.06, 0.44], at: [-0.7, TOP + 0.1, 0.25], fov: 48, roll: 0, shake: 0 },
  // endSwell: beyond the closed end; the paper swells toward the lens.
  endSwell: { calm: true, from: [-1.9, TOP + 0.16, 0.3], to: [-1.85, TOP + 0.15, 0.29], at: [-1.2, TOP + 0.13, 0.25], fov: 44, roll: 0, shake: 0 },
  // xray: side on; the paper turns see-through for a beat and shows the loaf inside.
  xray: { calm: true, from: [-0.95, TOP + 0.3, 1.3], to: [-0.95, TOP + 0.28, 1.22], at: [-0.95, TOP + 0.13, 0.25], fov: 40, roll: 0, shake: 0 },
  // pullOut: from close on the mouth back to the whole room.
  pullOut: { calm: true, from: [-0.35, TOP + 0.2, 0.6], to: [1.2, TOP + 1.6, 3.2], at: [-0.55, TOP + 0.12, 0.25], fov: 40, roll: 0, shake: 0 },
  // sideTrack: rides along the bag at paper height as it fills.
  sideTrack: { ride: [0.3, 0.36, 1.2, -0.25, 0.1, 0], calm: true, from: [0, 0, 0], to: [0, 0, 0], at: [0, 0, 0], fov: 50, roll: 0, shake: 0 },
  // creaseMacro: very close on a crease in the top of the paper as it pulls tight.
  creaseMacro: { calm: true, from: [-0.78, TOP + 0.37, 0.36], to: [-0.8, TOP + 0.36, 0.34], at: [-0.92, TOP + 0.27, 0.22], fov: 28, roll: 0.1, shake: 0 },
  // breath: side on, a little high; the bag puffs once as the air is pushed out.
  breath: { calm: true, from: [-0.9, TOP + 0.42, 1.45], to: [-0.9, TOP + 0.4, 1.38], at: [-0.92, TOP + 0.13, 0.25], fov: 44, roll: 0, shake: 0 },
  // backlit: low behind the bag, facing the lamp; the paper glows.
  backlit: { calm: true, from: [-1.65, TOP + 0.05, -0.5], to: [-1.6, TOP + 0.05, -0.46], at: [-0.8, TOP + 0.16, 0.4], fov: 46, roll: 0, shake: 0 },
  // mouthSpin: straight into the mouth from outside; the frame turns half a turn. turn: radians a second.
  mouthSpin: { turn: 2.2, calm: true, from: [-0.2, TOP + 0.15, 0.25], to: [-0.22, TOP + 0.15, 0.25], at: [-1.2, TOP + 0.13, 0.25], fov: 54, roll: 0, shake: 0 },
  mouth: { calm: true, from: [0.0, TOP + 0.46, 0.72], to: [-0.06, TOP + 0.42, 0.66], at: [-0.9, TOP + 0.1, 0.25], fov: 52, roll: 0.03, shake: 0 },
  bulge: { calm: true, from: [-0.9, TOP + 0.55, 1.75], to: [-0.92, TOP + 0.5, 1.62], at: [-0.92, TOP + 0.12, 0.25], fov: 46, roll: 0, shake: 0 },
  seamTop: { calm: true, from: [-0.9, TOP + 1.6, 0.32], to: [-0.9, TOP + 1.45, 0.32], at: [-0.9, TOP, 0.25], fov: 50, roll: 0.2, shake: 0 },
  // From inside the bag, at its closed end: the mouth is a bright window and the loaf comes at the lens.
  inbag: { calm: true, from: [-1.38, TOP + 0.15, 0.25], to: [-1.38, TOP + 0.15, 0.25], at: [0, TOP + 0.12, 0.25], fov: 78, roll: 0, shake: 0 },
  // Tight on the folded mouth, for the clip.
  clip2: { calm: true, from: [-0.12, TOP + 0.22, 0.72], to: [-0.16, TOP + 0.2, 0.66], at: [-0.5, TOP + 0.09, 0.25], fov: 24, roll: -0.04, shake: 0 },
  clip: { from: [-0.05, TOP + 0.3, 1.0], to: [-0.12, TOP + 0.27, 0.9], at: [-0.5, TOP + 0.1, 0.25], fov: 40, roll: 0, shake: 0 },
};
// A cut shot holds this long before the next cut, so a fast pull does not strobe.
const HOLD = 0.4, DRIFT = 2.6;
const cam = { shot: 'wide', t: 0 };
// ?shot=name holds one shot, for a still.
let lockShot = qs.get('shot');

/* ---------- bar ---------- */
const ui = initPage({ id: ID, silent: true, bar: {
  // The bread picks the cut: each loaf has its own.
  choice: {
    label: 'Bread', value: ORDER[breadAt],
    options: [
      { value: 'tin', label: 'Tin loaf', key: '1' }, { value: 'rye', label: 'Stone rye', key: '2' }, { value: 'baguette', label: 'Baguette', key: '3' },
      { value: 'lava', label: 'Lava loaf', key: '4' }, { value: 'eye', label: 'Quiet loaf', key: '5' }, { value: 'party', label: 'Party loaf', key: '6' },
      { value: 'ice', label: 'Ice loaf', key: '7' }, { value: 'jelly', label: 'Jelly loaf', key: '8' }, { value: 'balloon', label: 'Balloon loaf', key: '9' },
      { value: 'ghost', label: 'Ghost loaf', key: '0' }, { value: 'gold', label: 'Gold bar loaf' }, { value: 'clock', label: 'Clockwork loaf' },
      { value: 'moss', label: 'Moss loaf' }, { value: 'sponge', label: 'Sponge loaf' }, { value: 'magnet', label: 'Magnet loaf' }, { value: 'baek', label: 'Baeksulgi' },
    ],
    onPick: v => { reviewBread = v as LoafKind; pickBread(v as LoafKind); },
  },
  actions: [{ verb: 'next', label: 'Next', key: 'Space', onPress: () => next() }, { verb: 'tray', label: 'Tray', key: 't', onPress: () => toggleTray() }],
  settings: [{ id: 'arrive', label: 'Loaf arrival', type: 'choice', display: 'stepper', value: arrivePick, persist: true, hint: 'How a new loaf comes to its mark on the counter', options: [{ value: 'random', label: 'Random' }, ...ARRIVALS.map(([name], i) => ({ value: String(i), label: `${i + 1} · ${name}` }))], onPick: v => { arrivePick = v; } }, { id: 'anim', label: 'Animation', type: 'choice', display: 'stepper', value: animPick, persist: true, hint: 'The animation every loaf gets. Auto: the loaf’s own cut, and a special now and then.', options: ANIMS.map(([value, label]) => ({ value, label })), onPick: v => { animPick = v; } }, { id: 'special', label: 'Special cuts', type: 'choice', value: specialMode, persist: true, hint: 'How often a loaf gets a special cut', options: [{ value: 'chance', label: 'Sometimes' }, { value: 'always', label: 'Always' }, { value: 'never', label: 'Never' }], onPick: v => { specialMode = v; } }, { id: 'cuts', label: 'Camera cuts', type: 'toggle', value: true, persist: true, hint: 'The camera cuts to close shots while the lever moves', onToggle: on => { cuts = on; wake(); } },
    { id: 'blur', label: 'Motion blur', type: 'toggle', value: true, persist: true, hint: 'Fast moves smear in the close shots, as on film', onToggle: on => { blur = on; wake(); } }],
  quality: true,
  reset: () => reset(),
  dev: [
    { id: 'd-spawn', label: 'Spawn cut', type: 'choice', display: 'stepper', value: '', group: 'Cuts', hint: 'How the loaf comes to its mark on the board', options: [{ value: '', label: 'Auto' }, ...ARRIVALS.map(([name], i) => ({ value: String(i), label: `${i + 1} · ${name}` }))], onPick: v => { DEV.spawn = v; } },
    { id: 'd-put', label: 'Put on bread cut', type: 'choice', display: 'stepper', value: '', hint: 'How the loaf gets from the board to the cradle', options: [{ value: '', label: 'Auto' }, ...PUT_WAYS.map(v => ({ value: v, label: PUT_NAMES[v] })), ...Object.keys(SPECIALS).map(id => ({ value: id, label: SPECIAL_NAME[id] || id }))], onPick: v => { DEV.putOn = v; } },
    { id: 'd-lever', label: 'Cutting cut', type: 'choice', display: 'stepper', value: '', hint: 'The shot while the lever moves', options: [{ value: '', label: 'Auto' }, ...[...LEVER_SHOTS, ...OWN_LEVER].map(v => ({ value: v, label: LEVER_NAMES[v] }))], onPick: v => { DEV.lever = v; } },
    { id: 'd-after', label: 'After cut cut', type: 'choice', display: 'stepper', value: '', hint: 'What the slices do once they are through the blades', options: [{ value: '', label: 'Auto' }, ...FINISH_LIST.map(([value, label]) => ({ value, label }))], onPick: v => { DEV.after = v; } },
    { id: 'd-tobag', label: 'Before bag cut', type: 'choice', display: 'stepper', value: '', hint: 'The shot as the loaf slides to the bag', options: [{ value: '', label: 'Auto' }, ...[...TO_BAG, ...OWN_TO_BAG].map(v => ({ value: v, label: BAG_NAMES[v] || v }))], onPick: v => { bagCut.forceTo = v; } },
    { id: 'd-inbag', label: 'Put in bag cut', type: 'choice', display: 'stepper', value: '', hint: 'The shot as the loaf fills the bag', options: [{ value: '', label: 'Auto' }, ...[...IN_BAG, ...OWN_IN_BAG].map(v => ({ value: v, label: BAG_NAMES[v] || v }))], onPick: v => { bagCut.forceIn = v; } },
    { id: 'd-play', label: 'Play the loop', type: 'button', text: 'Play', hint: 'A new loaf, then every stage by itself, with the picks above', onClick: () => devPlay() },
    { id: 'd-reel', label: 'Reel of', type: 'choice', display: 'stepper', value: 'after', hint: 'Every cut of one type, one after the other', options: [['spawn', 'Spawn cuts'], ['put', 'Put on bread cuts'], ['lever', 'Cutting cuts'], ['after', 'After cut cuts'], ['tobag', 'Before bag cuts'], ['inbag', 'Put in bag cuts']].map(([value, label]) => ({ value, label })), onPick: v => { DEV.reel = v; } },
    { id: 'd-reel-go', label: 'Play the reel', type: 'button', text: 'Play all', hint: 'Plays each cut of the type above in turn; Reset stops it', onClick: () => devReel() },
    { id: 'az', label: 'Camera turn', type: 'slider', min: -80, max: 80, step: 1, value: CAM.az, group: 'Camera', onInput: v => { CAM.az = v; aim(); } },
    { id: 'el', label: 'Camera height', type: 'slider', min: 2, max: 70, step: 1, value: CAM.el, onInput: v => { CAM.el = v; aim(); } },
    { id: 'dist', label: 'Camera distance', type: 'slider', min: 1.5, max: 8, step: 0.05, value: CAM.dist, onInput: v => { CAM.dist = v; aim(); } },
    { id: 'fov', label: 'Lens', type: 'slider', min: 15, max: 60, step: 1, value: CAM.fov, onInput: v => { CAM.fov = v; aim(); } },
  ],
  keys: [['drag', 'loaf in'], ['pull', 'slice'], ['tap', 'bag'], ['space', 'next']],
  help: [
    ['drag', 'Drag the loaf into the cradle behind the blades'],
    ['click', 'Tap the switch on the lever side to turn the machine on'],
    ['drag', 'Drag the lever down; the cut follows your hand'],
    ['click', 'Green cuts the loaf by itself; red stops the blades'],
    ['click', 'Tap the slices to push them into the bag'],
    ['space', 'Do the next step'],
    ['T', 'Open and close the crumb tray'],
    ['1-0', 'Pick a loaf'],
  ],
} });
const introDone = playIntro({ ready: pageReady() });

/* ---------- three ---------- */
let renderer = null as unknown as THREE.WebGLRenderer, scene = null as unknown as THREE.Scene, camera = null as unknown as THREE.PerspectiveCamera;
let machine = null as unknown as ReturnType<typeof buildMachine>, loaf = null as unknown as Loaf, loaves = null as unknown as Record<LoafKind, Loaf>, sparks = null as unknown as Sparks, heatLamp = null as unknown as THREE.PointLight, bankA = null as unknown as THREE.Group, bankB = null as unknown as THREE.Group, pusher = null as unknown as THREE.Group, lever = null as unknown as THREE.Group, knobHit = null as unknown as THREE.Mesh;
let spots: THREE.Mesh[] = [], hat = null as unknown as THREE.Group, wandMesh = null as unknown as THREE.Group, graveSet = null as unknown as THREE.Group, claw = null as unknown as THREE.Group, prongs: THREE.Group[] = [], bitSet = null as unknown as THREE.Group, bitCoins: THREE.Mesh[] = [], ufo = null as unknown as THREE.Group, beamMesh = null as unknown as THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>, weed = null as unknown as THREE.Group, streakMap = null as unknown as THREE.CanvasTexture, starMap = null as unknown as THREE.CanvasTexture, tray = null as unknown as ReturnType<typeof makeTray>, cardEl = null as unknown as HTMLDivElement, backdrop = null as unknown as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>, counter = null as unknown as THREE.Mesh, bag = null as unknown as THREE.Group, bagKit = null as unknown as ReturnType<typeof makeBag>, clip = null as unknown as THREE.Mesh, crumbs = null as unknown as Crumbs, fxCanvas = null as unknown as HTMLCanvasElement, fxCtx = null as unknown as CanvasRenderingContext2D, film = null as unknown as ReturnType<typeof makeFilm>;
const target = new THREE.Vector3(-0.42, 0.36, 0.12);

function build() {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.prepend(renderer.domElement);
  film = makeFilm(renderer);
  // A flat layer over the picture holds the speed lines and the slash.
  fxCanvas = document.createElement('canvas');
  fxCanvas.className = 'on';
  fxCanvas.style.pointerEvents = 'none';
  renderer.domElement.after(fxCanvas);
  fxCtx = fxCanvas.getContext('2d')!;
  // The title card: words over a freeze frame.
  cardEl = document.createElement('div');
  cardEl.className = 'cutcard';
  cardEl.setAttribute('aria-hidden', 'true');
  cardEl.innerHTML = '<span class="slab"></span><b lang="ja"></b><i></i>';
  fxCanvas.after(cardEl);
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); halt(); });
  renderer.domElement.addEventListener('webglcontextrestored', () => wake());

  scene = new THREE.Scene();
  const ground = col(0.15, 0.015, 60);
  scene.background = ground;
  scene.fog = new THREE.Fog(ground, 4.5, 9);
  // A plain room gives the steel something to mirror.
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  pm.dispose();
  camera = new THREE.PerspectiveCamera(CAM.fov, 1, 0.1, 30);
  scene.add(camera);
  // The backdrop: a flat colour with streaks, fixed to the camera, far behind the loaf.
  streakMap = streakTexture(); starMap = starTexture();
  backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: streakMap, fog: false, depthWrite: false }));
  backdrop.position.z = -9;
  backdrop.visible = false;
  camera.add(backdrop);

  // One warm shop lamp from the upper right, and a dim cool fill.
  const key = keyLight = new THREE.DirectionalLight(col(0.93, 0.07, 75), 3.1);
  key.position.set(1.5, 3.8, 2.9);
  key.target.position.set(-0.4, 0.2, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 0.5, far: 9 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 5;
  // The glow a hot loaf throws on the machine. It is dark for other breads.
  heatLamp = new THREE.PointLight(col(0.7, 0.2, 50), 0, 1.6, 2);
  scene.add(heatLamp);
  hemiLight = new THREE.HemisphereLight(col(0.75, 0.04, 250), col(0.3, 0.03, 60), 0.5);
  scene.add(key, key.target, hemiLight);
  // A green glow under the saucer, in the saucer scene.
  ufoGlow = new THREE.PointLight(col(0.8, 0.2, 150), 0, 3, 1.6);
  scene.add(ufoGlow);

  const wood = new THREE.MeshStandardMaterial({ color: col(0.3, 0.035, 62), roughness: 0.7 });
  counter = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), wood);
  counter.rotation.x = -Math.PI / 2;
  counter.receiveShadow = true;
  // The counter lies under the board; the board's top is y = 0, where every prop stands.
  counter.position.y = -BOARD.thick;
  boardMesh = makeBoard();
  scene.add(counter, boardMesh);
  fieldMesh = makeField();
  planetMesh = makePlanet();
  brickMesh = makeBricks();
  scene.add(fieldMesh, planetMesh, brickMesh);
  // A one-pixel white map: a flat sky behind the backdrop.
  flatMap = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  flatMap.needsUpdate = true;

  machine = buildMachine(scene, { col, TOP, SLICES, T, LEVER, BAG_Z });
  ({ bankA, bankB, pusher, lever, knobHit } = machine);
  // The spotlights: two soft cones from high up that sweep the machine.
  for (const [x, tone] of [[-1.9, col(0.9, 0.08, 250)], [2.1, col(0.92, 0.1, 80)]] as [number, THREE.Color][]) {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.6, 4.2, 28, 1, true), new THREE.MeshBasicMaterial({ color: tone, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    // The cone's tip is the lamp: it turns about that point.
    cone.geometry.translate(0, -2.1, 0);
    cone.position.set(x, TOP + 3.3, 1.3);
    cone.visible = false;
    scene.add(cone);
    spots.push(cone);
  }
  // The top hat: brim up, as a hat is held for a trick. And the wand.
  hat = new THREE.Group();
  const felt = new THREE.MeshStandardMaterial({ color: col(0.14, 0.01, 280), roughness: 0.55, side: THREE.DoubleSide });
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.135, 0.24, 32, 1, true), felt);
  crown.position.y = 0.12;
  const hatBase = new THREE.Mesh(new THREE.CircleGeometry(0.135, 32), felt);
  hatBase.rotation.x = -Math.PI / 2; hatBase.position.y = 0.004;
  const brim = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.25, 40), felt);
  brim.rotation.x = -Math.PI / 2; brim.position.y = 0.24;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.153, 0.15, 0.045, 32, 1, true), new THREE.MeshStandardMaterial({ color: col(0.5, 0.19, 27), roughness: 0.5 }));
  band.position.y = 0.2;
  for (const part of [crown, hatBase, brim, band]) { part.castShadow = part.receiveShadow = true; hat.add(part); }
  hat.position.set(GRAVE.x, 0, GRAVE.z);
  hat.visible = false;
  wandMesh = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 10), new THREE.MeshStandardMaterial({ color: col(0.12, 0.01, 280), roughness: 0.4 }));
  wandMesh.add(stick);
  for (const end of [-1, 1]) {
    const tipMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 10), new THREE.MeshStandardMaterial({ color: col(0.97, 0.01, 90), roughness: 0.4 }));
    tipMesh.position.y = end * 0.195;
    wandMesh.add(tipMesh);
  }
  wandMesh.visible = false;
  scene.add(hat, wandMesh);
  // The grave: a mound of dark earth and a plain headstone.
  graveSet = new THREE.Group();
  const soilMat = new THREE.MeshStandardMaterial({ color: col(0.4, 0.05, 60), roughness: 1 });
  const stone = new THREE.MeshStandardMaterial({ color: col(0.78, 0.01, 250), roughness: 0.85 });
  const moundMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), soilMat);
  moundMesh.scale.set(0.34, 0.085, 0.42);
  moundMesh.position.set(GRAVE.x, 0, GRAVE.z);
  const slab = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.24, 0.06, 2, 0.012), stone);
  slab.position.set(GRAVE.x, 0.12, GRAVE.z - 0.46);
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 24, 1, false, 0, Math.PI), stone);
  arch.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  arch.position.set(GRAVE.x, 0.24, GRAVE.z - 0.46);
  for (const part of [moundMesh, slab, arch]) { part.castShadow = part.receiveShadow = true; graveSet.add(part); }
  graveSet.visible = false;
  scene.add(graveSet);
  // The claw: a cable, a hub and three bent prongs.
  claw = new THREE.Group();
  const clawSteel = new THREE.MeshStandardMaterial({ color: col(0.8, 0.008, 250), roughness: 0.25, metalness: 0.95 });
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 6, 8), new THREE.MeshStandardMaterial({ color: col(0.2, 0.01, 260), roughness: 0.6 }));
  cable.position.y = 3.06;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.1, 20), new THREE.MeshStandardMaterial({ color: col(0.5, 0.19, 27), roughness: 0.3 }));
  claw.add(cable, hub);
  for (let i = 0; i < 3; i++) {
    // Each prong hinges at the hub: an arm out and down, then a tip that hooks in.
    const turn = new THREE.Group(), hinge = new THREE.Group();
    turn.rotation.y = i / 3 * Math.PI * 2 + 0.52;
    hinge.position.set(0.06, -0.04, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.03), clawSteel);
    arm.position.set(0.075, -0.1, 0); arm.rotation.z = 0.62;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.17, 0.03), clawSteel);
    tip.position.set(0.118, -0.28, 0); tip.rotation.z = -0.5;
    arm.castShadow = tip.castShadow = true;
    hinge.add(arm, tip);
    turn.add(hinge);
    claw.add(turn);
    prongs.push(hinge);
  }
  claw.visible = false;
  scene.add(claw);
  // The 8-bit set: four brick blocks in a stair, and a coin over each gap.
  bitSet = new THREE.Group();
  const brick = new THREE.MeshStandardMaterial({ color: col(0.56, 0.16, 45), roughness: 0.9 }), capMat = new THREE.MeshStandardMaterial({ color: col(0.72, 0.17, 140), roughness: 0.9 });
  const gold = new THREE.MeshStandardMaterial({ color: col(0.86, 0.17, 95), emissive: col(0.8, 0.17, 90), emissiveIntensity: 0.5, roughness: 0.3, metalness: 0.6 });
  HOPS.slice(0, 4).forEach(([x, y]) => {
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.34), brick);
    block.position.set(x, y - 0.08, HOP_Z);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.34), capMat);
    cap.position.set(x, y - 0.014, HOP_Z);
    block.castShadow = cap.castShadow = true;
    bitSet.add(block, cap);
  });
  for (let i = 0; i < 4; i++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.018, 16), gold);
    coin.rotation.x = Math.PI / 2;
    coin.position.set((HOPS[i][0] + HOPS[i + 1][0]) / 2, Math.max(HOPS[i][1], HOPS[i + 1][1]) + 0.55, HOP_Z);
    bitSet.add(coin);
    bitCoins.push(coin);
  }
  bitSet.visible = false;
  scene.add(bitSet);
  // The saucer: a chrome disc with a green dome, a ring of lamps and a tractor beam.
  ufo = new THREE.Group();
  const chrome = new THREE.MeshStandardMaterial({ color: col(0.82, 0.01, 250), roughness: 0.18, metalness: 1 });
  const hull = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.07], [0.2, -0.065], [0.42, -0.02], [0.46, 0.005], [0.4, 0.03], [0.2, 0.07], [0, 0.08]].map(([x, y]) => new THREE.Vector2(x, y)), 40), chrome);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: col(0.8, 0.16, 150), emissive: col(0.7, 0.2, 150), emissiveIntensity: 0.7, roughness: 0.1, transparent: true, opacity: 0.85 }));
  dome.position.y = 0.06;
  ufo.add(hull, dome);
  const lampGeo = new THREE.SphereGeometry(0.022, 10, 8);
  for (let i = 0; i < 9; i++) {
    const lamp = new THREE.Mesh(lampGeo, new THREE.MeshBasicMaterial({ color: i % 3 ? 0xfff2a8 : 0xff6a4a }));
    lamp.position.set(Math.cos(i / 9 * Math.PI * 2) * 0.4, -0.012, Math.sin(i / 9 * Math.PI * 2) * 0.4);
    ufo.add(lamp);
  }
  // The beam: a soft cone of light under the hull. It hangs from the saucer and does not turn with it.
  beamMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.34, 1, 32, 1, true), new THREE.MeshBasicMaterial({ color: col(0.88, 0.16, 150), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  beamMesh.visible = false;
  ufo.visible = false;
  scene.add(ufo, beamMesh);
  buildFlock();
  buildWorks();
  buildHook();
  // The 8-bit coin: a gold disc, flat shaded.
  coinMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.018, 12), new THREE.MeshStandardMaterial({ color: col(0.84, 0.17, 88), emissive: col(0.6, 0.15, 80), emissiveIntensity: 0.5, flatShading: true }));
  // It stands on edge and spins about the upright axis.
  coinMesh.rotation.order = 'YXZ';
  coinMesh.rotation.x = Math.PI / 2;
  coinMesh.visible = false;
  scene.add(coinMesh);
  scanMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.32), new THREE.MeshBasicMaterial({ color: col(0.88, 0.22, 150), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  scanMesh.rotation.y = Math.PI / 2;
  scanMesh.visible = false;
  scene.add(scanMesh);
  // The tumbleweed: a ball of dry twigs, for the western standoff.
  weed = new THREE.Group();
  const twig = new THREE.LineBasicMaterial({ color: col(0.5, 0.08, 70) });
  for (const [r, turn] of [[0.075, 0], [0.06, 0.7], [0.045, 1.9]]) {
    const ball = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(r, 1)), twig);
    ball.rotation.set(turn, turn * 1.7, 0);
    weed.add(ball);
  }
  weed.visible = false;
  scene.add(weed);
  // The crumb tray: the drawer in the front of the cabinet.
  tray = makeTray({ col, y: machine.drawerY, steel: machine.steel, bright: machine.bright });
  machine.group.add(tray.group);
  scene.add(tray.spill);

  loaves = { tin: makeLoaf('tin'), rye: makeLoaf('rye'), baguette: makeLoaf('baguette'), lava: makeLoaf('lava'), eye: makeLoaf('eye'), party: makeLoaf('party'), ice: makeLoaf('ice'), jelly: makeLoaf('jelly'), balloon: makeLoaf('balloon'), ghost: makeLoaf('ghost'), gold: makeLoaf('gold'), clock: makeLoaf('clock'), moss: makeLoaf('moss'), sponge: makeLoaf('sponge'), magnet: makeLoaf('magnet'), baek: makeLoaf('baek') };
  addEyes(loaves.eye);
  for (const id of ORDER) { loaves[id].group.visible = false; scene.add(loaves[id].group); }
  loaf = loaves[ORDER[breadAt]];
  // Sparks: small bright chips that fly when a hard loaf jams the blades.
  const SN = 90;
  const sm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: col(0.82, 0.19, 62), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }), SN);
  sm.frustumCulled = false;
  sparks = { im: sm, n: SN, head: 0, live: 0, p: new Float32Array(SN * 3), v: new Float32Array(SN * 3), life: new Float32Array(SN) };
  scene.add(sm);
  writeSparks();

  bagKit = makeBag(col);
  bag = bagKit.group; clip = bagKit.clip;
  scene.add(bag);

  // Crumbs: one instanced mesh of small chips.
  const N = 180;
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.9 }), N);
  im.castShadow = true;
  im.frustumCulled = false;
  crumbs = { im, n: N, head: 0, air: 0, sweep: 1, p: new Float32Array(N * 3), v: new Float32Array(N * 3), s: new Float32Array(N), on: new Uint8Array(N), spin: new Float32Array(N) };
  for (let i = 0; i < N; i++) im.setColorAt(i, CRUMB_PALE);
  scene.add(im);
  writeCrumbs();
}

// The mouth folds shut as the bag closes.
function shapeBag() { bagKit.shape(S.pinch, S.lead, LOAF_LEN); }

/* ---------- cards ---------- */
// The two cards, in Japanese with the English under it (Tom, 2026-11-29).
// パン設置: bread placed. パン切断: bread sliced.
const CARD_PLACED: [string, string] = ['パン設置', 'Bread placed'], CARD_SLICED: [string, string] = ['パン切断', 'Bread sliced'], CARD_BAGGED: [string, string] = ['パン袋詰め', 'Bread bagged'];
// The western card is a wanted poster.
const CARD_WANTED: [string, string] = ['Wanted', 'Sliced or whole · Reward 15 slices'];
// The 8-bit card is a score screen.
const CARD_CLEAR: [string, string] = ['Stage clear', 'Score 001500 · Slices ×15'];
// The 8-bit bag's card.
const CARD_BAGGET: [string, string] = ['Bag get', 'Bread ×1 · Slices ×15'];
// A card slams in over a frozen, hard-graded picture.
// style: '' for the stencil card, 'hud' for the mission readout.
function showCard([name, line]: [string, string], style = '') {
  cardEl.dataset.style = style;
  cardEl.querySelector('b')!.lang = style ? 'en' : 'ja';
  cardEl.querySelector('b')!.textContent = name;
  cardEl.querySelector('i')!.textContent = line;
  cardEl.classList.remove('on');
  // A read of the box restarts the slam.
  void cardEl.offsetWidth;
  cardEl.classList.add('on');
}
function hideCard() { if (cardEl) cardEl.classList.remove('on'); }
// The freeze: the grade snaps on, the card shows, nothing in the scene moves.
// mono: 1 for the hard black-and-white grade, 0 to keep the picture as it is.
async function freezeCard(words: [string, string], sec: number, ep: number, style = '', mono = 1) {
  S.freeze = true; S.mono = mono;
  showCard(words, style);
  await tween(sec, () => {});
  if (ep !== epoch) return false;
  hideCard();
  S.freeze = false; S.mono = 0;
  return true;
}

/* ---------- the trail ---------- */
// The loaf's last approach: from high behind the machine to a point over the cradle, where it is laid (Tom, 2026-11-29).
const TRAIL_A = new THREE.Vector3(-0.9, TOP + 2.6, -4.2), TRAIL_B = new THREE.Vector3(-0.05, TOP + 0.95, -1.0);
const TRAIL_DIR = TRAIL_B.clone().sub(TRAIL_A).normalize(), AXIS_X = new THREE.Vector3(1, 0, 0);
// The docking run: a slow, straight line to the cradle from behind and above.
const DOCK_A = new THREE.Vector3(-0.25, TOP + 1.0, -2.6), DOCK_DIR = new THREE.Vector3(0.09, -0.36, 0.93).normalize();

/* ---------- the 8-bit stair ---------- */
// The loaf's stops, as x and the height it stands at: four blocks, then the cradle.
const HOP_Z = -0.24;
const HOPS = [[2.3, TOP - 0.02], [1.85, TOP + 0.2], [1.4, TOP + 0.42], [0.98, TOP + 0.3], [0, TOP]];

/* ---------- arrivals ---------- */
// What an arrival adds to the loaf's pose: a stretch, and an offset for each slice.
const arr: { sx: number; sy: number; sz: number; slice: ((i: number) => [number, number]) | null } = { sx: 1, sy: 1, sz: 1, slice: null };
let lastArrival = -1;
// The loaf's centre is this far above its base; a turn about the centre must shift the base.
const MID_H = 0.118;
/** Plays one arrival for the loaf in play: a new loaf comes to its mark. */
async function arrive(ep: number) {
  const g = loaf.group;
  g.rotation.order = 'ZYX';
  const pickA = DEV.spawn !== '' ? DEV.spawn : arrivePick;
  let n = pickA === 'random' ? Math.floor(Math.random() * ARRIVALS.length) : +pickA;
  // Never the same one twice in a row; reduced motion gets the plain slide.
  if (pickA === 'random' && n === lastArrival) n = (n + 1) % ARRIVALS.length;
  if (frozen) n = 0;
  lastArrival = n;
  const [, sec, play] = ARRIVALS[n], fired = new Set<number>();
  const c: ArrivalStage & { k: number } = {
    at: (dx, dy, dz) => g.position.set(REST.x + dx, REST.y + dy, REST.z + dz),
    rx: a => { g.rotation.x = a; g.position.y += MID_H * (1 - Math.cos(a)); g.position.z -= MID_H * Math.sin(a); },
    ry: a => { g.rotation.y = a; },
    rz: a => { g.rotation.z = a; g.position.x += MID_H * Math.sin(a); g.position.y += MID_H * (1 - Math.cos(a)); },
    size: v => { S.grow = v; },
    stretch: (x, y, z) => { arr.sx = x; arr.sy = y; arr.sz = z; },
    show: on => { S.loafOn = on ? 1 : 0; },
    slices: fn => { arr.slice = fn; },
    once: (t, fn) => { if (!fired.has(t) && c.k >= t) { fired.add(t); fn(); } },
    puff: (count, kick) => puffAt(REST.x, 0.05, REST.z, count, kick, SMOKE, 0.5, 1.5),
    twinkle: dy => { markTwinkle(V.set(REST.x, REST.y + dy, REST.z)); tween(0.4, t => { S.tw = t; }, v => v).then(() => { S.tw = 0; }); },
    jolt: v => { S.jolt = Math.max(S.jolt, v); },
    crumbs: count => puffAt(REST.x, 0.03, REST.z, count, 0.9, null, 0.5, 1),
    k: 0,
  };
  const pose = (k: number) => {
    // Each frame starts from the loaf at rest; the arrival then moves it.
    g.position.copy(REST); g.rotation.set(0, 0, 0);
    S.grow = 1; S.loafOn = 1; arr.sx = arr.sy = arr.sz = 1; arr.slice = null;
    c.k = k;
    play(k, c);
  };
  pose(0);
  await tween(sec, pose, v => v);
  // The loaf ends at rest, whole, whatever the arrival did.
  if (ep !== epoch) return false;
  g.position.copy(REST); g.rotation.set(0, 0, 0);
  S.grow = 1; S.loafOn = 1; arr.sx = arr.sy = arr.sz = 1; arr.slice = null;
  return true;
}

/* ---------- the grave ---------- */
// Where the grave lies on the counter: front left, clear of the loaf's mark.
const GRAVE = new THREE.Vector3(-0.42, 0, 1.25);
const SOIL = col(0.4, 0.05, 60);
// A puff of small bits at a point: earth, smoke, cards. tint: their colour; big: their size factor.
let puffTint: THREE.Color | null = null, puffBig = 1;
function puffAt(x: number, y: number, z: number, count: number, kick: number, tint: THREE.Color | null, spread = 0.4, big = 1) {
  const c = crumbs;
  puffTint = tint; puffBig = big;
  for (let k = 0; k < count; k++) {
    const i = c.head;
    spawnCrumb(0, 1);
    c.p.set([x + (Math.random() - 0.5) * spread, y + Math.random() * 0.05, z + (Math.random() - 0.5) * spread], i * 3);
    c.v.set([(Math.random() - 0.5) * 0.7 * kick, (0.5 + Math.random()) * kick, (Math.random() - 0.5) * 0.7 * kick], i * 3);
  }
  puffTint = null; puffBig = 1;
}
// Throws earth up from the mound.
const puffSoil = (count: number, kick: number) => puffAt(GRAVE.x, 0.07, GRAVE.z, count, kick, SOIL, 0.45);

/* ---------- the ring ---------- */
const AIM = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
// The loaf's mark for the walk-on, and its perch on the top bar. It stands on end at both.
const RING_MARK = new THREE.Vector3(1.3 + 0.117, 0.33, 0.9), RING_PERCH = new THREE.Vector3(0.117, TOP + 0.71 + 0.33, 0);
// A pyro jet: sparks shoot straight up from one spot.
function jet(x: number, y: number, z: number, count: number) {
  const k = sparks;
  for (let c = 0; c < count; c++) {
    const i = k.head;
    spawnSparks(1);
    k.life[i] = 0.5 + Math.random() * 0.7;
    k.p.set([x + (Math.random() - 0.5) * 0.04, y, z + (Math.random() - 0.5) * 0.04], i * 3);
    k.v.set([(Math.random() - 0.5) * 0.5, 1.8 + Math.random() * 1.6, (Math.random() - 0.5) * 0.5], i * 3);
  }
}
// Both corners of the deck fire.
const pyro = (count: number) => { jet(-0.46, TOP, 0.42, count); jet(0.46, TOP, 0.42, count); };
// The count card: one huge numeral, with no freeze.
function countCard(n: number) {
  showCard([String(n), ''], 'count');
}

/* ---------- the magic trick ---------- */
const SMOKE = col(0.94, 0.01, 90), CARD_WHITE = col(0.97, 0.01, 90), CARD_RED = col(0.52, 0.2, 27);

/* ---------- the claw ---------- */
// Where the claw's hub is.
const CLAW_AT = new THREE.Vector3();

/* ---------- the saucer ---------- */
/* ---------- the regular ways in ---------- */
// The hook: a steel hook on a long chain, for the Hook way in.
let hookSet = null as unknown as THREE.Group, scanMesh = null as unknown as THREE.Mesh;
function buildHook() {
  const steel = new THREE.MeshStandardMaterial({ color: col(0.6, 0.01, 250), metalness: 1, roughness: 0.35 });
  hookSet = new THREE.Group();
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.009, 8, 20, Math.PI * 1.5), steel);
  hook.rotation.set(0, 0, Math.PI * 0.75);
  hook.position.y = 0.02;
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 3, 6), steel);
  chain.position.y = 0.06 + 1.5;
  hookSet.add(hook, chain);
  hookSet.traverse(o => { o.castShadow = true; });
  hookSet.visible = false;
  scene.add(hookSet);
}
// The four regular ways in besides the hop. Each ends with the loaf in the cradle, square.
async function putOnBy(way: string) {
  const ep = epoch;
  S.mode = 'placing';
  const g = loaf.group, from = g.position.clone(), to = new THREE.Vector3(0, TOP, loafZ(0));
  g.rotation.order = 'ZYX';
  if (way === 'toss') {
    // Thrown from the board in a high arc, turning twice end over end; it lands, bounces once, and sits.
    S.take = 'tossCam';
    await tween(1.05, k => { g.position.lerpVectors(from, to, k); g.position.y += Math.sin(k * Math.PI) * 1.0; g.rotation.set(0, 0, k * Math.PI * 4); }, v => v);
    if (ep !== epoch) return;
    S.jolt = 0.5;
    for (let i = 0; i < 8; i++) spawnCrumb(to.z, 1);
    await tween(0.3, k => { g.position.copy(to); g.position.y += Math.sin(k * Math.PI) * 0.07; g.rotation.set(0, 0, 0); }, v => v);
  } else if (way === 'shove') {
    // It hops to the far edge of the deck, then is shoved in across it, skids, and rocks to a stop.
    S.take = 'shoveCam';
    const edge = new THREE.Vector3(-0.44, TOP, to.z);
    await tween(0.45, k => { g.position.lerpVectors(from, edge, k); g.position.y += Math.sin(k * Math.PI) * 0.6; }, io);
    if (ep !== epoch) return;
    await tween(0.2, () => {});
    if (ep !== epoch) return;
    S.jolt = 0.3;
    await tween(0.5, k => { g.position.lerpVectors(edge, to, out(k)); g.rotation.set(0, 0, Math.sin(k * 14) * 0.06 * (1 - k)); }, v => v);
  } else if (way === 'hook') {
    // A hook on a chain lowers it from high over the frame, swaying, and lets go just above the cradle.
    S.take = 'hookCam';
    S.loafOn = 0;
    const high = new THREE.Vector3(0, TOP + 1.5, to.z);
    g.position.copy(high);
    S.loafOn = 1; S.hookOn = 1;
    await tween(1.6, k => { g.position.lerpVectors(high, new THREE.Vector3(0, TOP + 0.05, to.z), io(k)); g.position.x = Math.sin(k * 9) * 0.06 * (1 - k); g.rotation.set(0, 0, Math.sin(k * 9 + 0.5) * 0.08 * (1 - k)); }, v => v);
    if (ep !== epoch) return;
    await tween(0.25, () => {});
    if (ep !== epoch) return;
    // It lets go: the loaf drops the last bit, and the hook goes back up.
    S.hookOn = 0; S.jolt = 0.35;
    g.position.copy(to); g.rotation.set(0, 0, 0);
    await tween(0.35, () => {});
  } else if (way === 'blink') {
    // Gone from the board with a twinkle; a beat later it pops into the cradle with another.
    markTwinkle(V.copy(from).setY(from.y + 0.15));
    await tween(0.3, k => { S.tw = k; S.grow = 1 - k; }, v => v);
    if (ep !== epoch) return;
    S.tw = 0; S.loafOn = 0;
    S.take = 'blinkCam';
    await tween(0.45, () => {});
    if (ep !== epoch) return;
    g.position.copy(to); g.rotation.set(0, 0, 0); S.loafOn = 1;
    markTwinkle(V.copy(to).setY(TOP + 0.2));
    await tween(0.35, k => { S.tw = k; S.grow = back(k); }, v => v);
    S.tw = 0; S.grow = 1;
  }
  if (ep !== epoch) return;
  S.hookOn = 0; S.grow = 1; S.loafOn = 1;
  g.position.copy(to); g.rotation.set(0, 0, 0);
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}

/* ---------- the clockwork ---------- */
// What a clockwork loaf is full of: gears and springs that fly out, and a cuckoo on a stick.
const works: { bits: WorkBit[]; air: number; bird: THREE.Group } = { bits: [], air: 0, bird: null as unknown as THREE.Group };
function buildWorks() {
  const brass = new THREE.MeshStandardMaterial({ color: col(0.72, 0.11, 86), metalness: 1, roughness: 0.34 });
  const steel = new THREE.MeshStandardMaterial({ color: col(0.8, 0.01, 250), metalness: 1, roughness: 0.3 });
  // A gear: a toothed disc with a hole.
  const gear = (teeth: number) => {
    const sh = new THREE.Shape();
    for (let i = 0; i < teeth * 4; i++) {
      const a = (i / (teeth * 4)) * Math.PI * 2, r = i % 4 < 2 ? 0.036 : 0.028;
      if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.009, 0, Math.PI * 2, true);
    sh.holes.push(hole);
    return new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false });
  };
  // A spring: a short helix of steel wire.
  const helix = new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.8) * 0.014, i * 0.0016, Math.sin(i * 0.8) * 0.014)));
  const geos = [gear(10), gear(8), gear(12), new THREE.TubeGeometry(helix, 80, 0.0025, 6)];
  for (let i = 0; i < 22; i++) {
    const spring = i % 5 === 4, m = new THREE.Mesh(spring ? geos[3] : geos[i % 3], spring ? steel : brass);
    m.scale.setScalar(spring ? 1.2 : 0.6 + (i % 4) * 0.28);
    m.castShadow = true; m.visible = false;
    scene.add(m);
    works.bits.push({ m, v: new THREE.Vector3(), w: new THREE.Vector3(), on: 0, r: spring ? 0.02 : 0.036 * m.scale.x });
  }
  // The cuckoo: a small yellow bird on a brass stick.
  const bird = new THREE.Group(), yellow = new THREE.MeshStandardMaterial({ color: col(0.86, 0.17, 95), roughness: 0.6 });
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.36, 8), brass);
  stick.position.y = -0.2;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 10), yellow);
  body.scale.set(0.9, 0.9, 1.3);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), yellow);
  head.position.set(0, 0.035, 0.04);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.03, 8), new THREE.MeshStandardMaterial({ color: col(0.66, 0.19, 45), roughness: 0.5 }));
  beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.033, 0.075);
  const eyeG = new THREE.SphereGeometry(0.005, 8, 6), eyeM = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(eyeG, eyeM); e.position.set(sx * 0.016, 0.045, 0.058); bird.add(e); }
  bird.add(stick, body, head, beak);
  bird.traverse(o => { o.castShadow = true; });
  bird.visible = false;
  scene.add(bird);
  works.bird = bird;
}
// Throws every gear and spring out of the loaf at (x, y, z).
function throwWorks(x: number, y: number, z: number) {
  for (const b of works.bits) {
    b.m.visible = true; b.on = 1;
    b.m.position.set(x + (Math.random() - 0.5) * 0.5, y + Math.random() * 0.1, z + (Math.random() - 0.5) * 0.1);
    b.v.set((Math.random() - 0.5) * 1.8, 1.2 + Math.random() * 1.8, 0.2 + Math.random() * 1.5);
    b.w.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16);
    b.m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
  }
  works.air = works.bits.length;
}
// Moves the parts in the air: they bounce on the deck or the board, and come to rest.
function stepWorks(dt: number) {
  if (!works.air) return false;
  for (const b of works.bits) {
    if (b.on === 3 || b.on === 4) {
      // A part on its way to the magnet speeds up as it nears; a stuck part rides the loaf.
      const p = b.m.position, g = loaf.group;
      AIM.copy(b.to!).add(g.position);
      if (b.on === 4) { p.copy(AIM); continue; }
      if ((b.wait! -= dt) > 0) continue;
      b.sp! += dt * 7;
      const d = p.distanceTo(AIM), go = b.sp! * dt;
      b.m.rotation.x += b.w.x * dt; b.m.rotation.y += b.w.y * dt;
      if (d <= go + 0.01) { p.copy(AIM); b.on = 4; S.jolt = Math.max(S.jolt, 0.16); }
      else p.addScaledVector(V.copy(AIM).sub(p).normalize(), go);
      continue;
    }
    if (b.on !== 1) continue;
    const p = b.m.position;
    b.v.y -= 6 * dt;
    p.addScaledVector(b.v, dt);
    b.m.rotation.x += b.w.x * dt; b.m.rotation.y += b.w.y * dt; b.m.rotation.z += b.w.z * dt;
    // The deck holds a part that is over it; past its edge the part falls to the board.
    const floor = (Math.abs(p.x) < 0.5 && p.z < 0.47 && p.z > -0.47 && p.y > TOP - 0.05 ? TOP : 0) + 0.006;
    if (p.y < floor) {
      p.y = floor;
      if (b.v.y < -0.5) { b.v.y *= -0.38; b.v.x *= 0.6; b.v.z *= 0.6; b.w.multiplyScalar(0.5); }
      else { b.on = 2; works.air--; b.m.rotation.set(Math.PI / 2, 0, b.m.rotation.z); }
    }
  }
  return true;
}
// Pulls every gear and spring in from all round, onto the loaf. A part sticks where it lands.
function pullWorks() {
  works.bits.forEach((b, i) => {
    const a = (i / works.bits.length) * Math.PI * 2;
    b.m.visible = true; b.on = 3;
    b.m.position.set(Math.cos(a) * (1.6 + Math.random() * 0.8), TOP + 0.2 + Math.random() * 1.0, loaf.group.position.z + Math.sin(a) * (1.0 + Math.random() * 0.6) + 0.5);
    // to: where on the loaf it sticks, in the loaf's own space.
    b.to = new THREE.Vector3((Math.random() - 0.5) * 0.56, 0.05 + Math.random() * 0.18, (Math.random() < 0.5 ? -1 : 1) * 0.125);
    if (Math.random() < 0.4) b.to.set((Math.random() - 0.5) * 0.56, 0.23, (Math.random() - 0.5) * 0.14);
    b.wait = Math.random() * 0.7; b.sp = 0;
    b.w.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
  });
  works.air = works.bits.length;
}
// Lets every stuck part go: it falls off and bounces to rest.
function dropWorks() {
  for (const b of works.bits) {
    if (b.on !== 4 && b.on !== 3) continue;
    b.on = 1;
    b.v.set((Math.random() - 0.5) * 1.6, 0.6 + Math.random() * 1.4, 0.3 + Math.random() * 1.2);
  }
  works.air = works.bits.length;
}
function clearWorks() { for (const b of works.bits) { b.m.visible = false; b.on = 0; } works.air = 0; }

/* ---------- the pigeons ---------- */
// The flock: seven birds round one point, or in a row at the crumbs.
const BIRDS = 7;
const flock: { at: THREE.Vector3; yaw: number; t: number; birds: Bird[]; lines: THREE.LineSegments } = { at: new THREE.Vector3(), yaw: 0, t: 0, birds: [], lines: null as unknown as THREE.LineSegments };
const FEATHER = new THREE.Color(0.62, 0.64, 0.7);
const FROST = new THREE.Color(0.85, 0.93, 1), WATER = new THREE.Color(0.6, 0.8, 1), ICE_CHIP = new THREE.Color(0.86, 0.95, 1), SPORE = new THREE.Color(0.7, 0.85, 0.3);
const POP_SCRAP = new THREE.Color(0.95, 0.82, 0.14), AIR_PUFF = new THREE.Color(0.9, 0.9, 0.92);
function buildFlock() {
  const mat = (L: number, C: number, h: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: col(L, C, h), roughness: 0.8, ...o });
  const grey = mat(0.66, 0.015, 250), dark = mat(0.36, 0.03, 255), pale = mat(0.86, 0.008, 250);
  // The neck shines green, as on a street pigeon.
  const sheen = mat(0.52, 0.11, 165, { roughness: 0.35, metalness: 0.4 });
  const pink = mat(0.62, 0.13, 20), eyeM = mat(0.7, 0.17, 50, { roughness: 0.3 }), beakM = mat(0.3, 0.02, 60);
  const oval = (rx: number, ry: number, rz: number, x = 0, y = 0, z = 0) => { const g = new THREE.SphereGeometry(0.5, 16, 10); g.scale(rx * 2, ry * 2, rz * 2); g.translate(x, y, z); return g; };
  // The body: a plump teardrop, the chest forward (+z) and the rump thin.
  const bodyG = new THREE.LatheGeometry([[0, -0.1], [0.02, -0.092], [0.04, -0.055], [0.053, -0.005], [0.052, 0.035], [0.04, 0.066], [0.022, 0.084], [0, 0.09]].map(([r, y]) => new THREE.Vector2(r, y)), 18);
  bodyG.rotateX(Math.PI / 2);
  const neckG = new THREE.CapsuleGeometry(0.025, 0.035, 4, 12);
  neckG.rotateX(0.5);
  const headG = new THREE.SphereGeometry(0.027, 14, 10), eyeG = new THREE.SphereGeometry(0.006, 8, 6);
  const beakG = new THREE.ConeGeometry(0.008, 0.028, 8);
  beakG.rotateX(Math.PI / 2);
  const cereG = new THREE.SphereGeometry(0.008, 8, 6);
  const tailG = oval(0.03, 0.005, 0.055, 0, 0.004, -0.13), tailTipG = oval(0.03, 0.006, 0.02, 0, 0.004, -0.17);
  // A wing in the air: a long oval from the shoulder, two dark bars, a dark tip.
  const wingG = oval(0.085, 0.005, 0.045, 0.085), tipG = oval(0.035, 0.006, 0.032, 0.15, 0, -0.006);
  const barG = oval(0.05, 0.006, 0.008, 0.075, 0, -0.012), bar2G = oval(0.045, 0.006, 0.007, 0.07, 0, -0.03);
  // A folded wing: a shell along the flank, with the same two bars.
  const foldG = oval(0.014, 0.036, 0.085, 0, 0, 0), foldBarG = oval(0.015, 0.03, 0.009, 0, -0.004, -0.02), foldBar2G = oval(0.015, 0.026, 0.008, 0, -0.006, -0.048);
  const foldTipG = oval(0.012, 0.016, 0.03, 0, -0.006, -0.09);
  const legG = new THREE.CylinderGeometry(0.0045, 0.0045, 0.04, 6), footG = oval(0.012, 0.003, 0.018, 0, -0.02, 0.008);
  for (let i = 0; i < BIRDS; i++) {
    const g = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, to: THREE.Object3D = g) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; to.add(mesh); return mesh; };
    add(bodyG, grey);
    // A pale rump under the tail.
    add(oval(0.03, 0.02, 0.03), pale, 0, 0.012, -0.07);
    add(neckG, sheen, 0, 0.05, 0.068);
    add(headG, dark, 0, 0.088, 0.088);
    add(beakG, beakM, 0, 0.082, 0.124);
    add(cereG, pale, 0, 0.09, 0.112);
    for (const sx of [-1, 1]) add(eyeG, eyeM, sx * 0.021, 0.094, 0.098);
    add(tailG, grey); add(tailTipG, dark);
    const wings = [1, -1].map(side => {
      const w = new THREE.Group();
      w.position.set(side * 0.032, 0.03, 0.005);
      w.scale.x = side;
      add(wingG, grey, 0, 0, 0, w); add(tipG, dark, 0, 0, 0, w); add(barG, dark, 0, 0, 0, w); add(bar2G, dark, 0, 0, 0, w);
      g.add(w);
      return w;
    });
    const folds = [1, -1].map(side => {
      const f = new THREE.Group();
      f.position.set(side * 0.046, 0.012, -0.012);
      add(foldG, grey, 0, 0, 0, f); add(foldBarG, dark, side * 0.002, 0, 0, f); add(foldBar2G, dark, side * 0.002, 0, 0, f); add(foldTipG, dark, 0, 0, 0, f);
      g.add(f);
      return f;
    });
    const legs = [1, -1].map(side => {
      const l = new THREE.Group();
      l.position.set(side * 0.02, -0.062, 0.0);
      add(legG, pink, 0, 0, 0, l); add(footG, pink, 0, 0, 0, l);
      g.add(l);
      return l;
    });
    g.scale.setScalar(1.35);
    g.visible = false;
    scene.add(g);
    const a = (i / BIRDS) * Math.PI * 2;
    flock.birds.push({
      g, wings, folds, legs, ph: i * 2.4,
      // off: its place in the flying ring. perch: its place in the row at the crumbs. away: where it scatters to.
      off: new THREE.Vector3(Math.cos(a) * 0.34, 0.05 * Math.sin(i * 1.7), Math.sin(a) * 0.2),
      // The row stands on the counter, in front of the machine.
      perch: new THREE.Vector3(-0.3 + i * 0.145, 0.112, 0.74 + (i % 2) * 0.08),
      away: new THREE.Vector3(Math.cos(a) * 0.8 + 0.3, 0.9 + 0.3 * Math.sin(i * 2.1), Math.sin(a) * 0.6 - 0.5).normalize(),
    });
  }
  // The strings: one thin line from each bird down to the loaf.
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BIRDS * 6), 3));
  flock.lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: col(0.3, 0.02, 60) }));
  flock.lines.frustumCulled = false;
  flock.lines.visible = false;
  scene.add(flock.lines);
}
// Sets every bird from the flock state: S.flockK 0 is the ring, 1 is the row.
function poseFlock() {
  const on = !!S.flock, row = smooth(clamp01(S.flockK)), t = flock.t;
  const lp = flock.lines.geometry.attributes.position;
  flock.birds.forEach((b, i) => {
    b.g.visible = on;
    if (!on) return;
    const p = b.g.position;
    p.copy(flock.at).add(b.off);
    p.y += Math.sin(t * 3.1 + b.ph) * 0.035; p.x += Math.sin(t * 2.3 + b.ph * 1.7) * 0.03;
    p.lerp(b.perch, row);
    const gone = S.scatter * S.scatter;
    p.addScaledVector(b.away, gone * 5);
    // A bird in the air flaps; a bird in the row folds its wings.
    const air = row < 0.97 || S.scatter > 0;
    // In the air the open wings show; in the row the folded ones do, and the legs.
    const flap = Math.sin(t * 24 + b.ph) * 0.95 - 0.1;
    b.wings[0].rotation.z = flap; b.wings[1].rotation.z = -flap;
    for (const w of b.wings) w.visible = air;
    for (const f of b.folds) f.visible = !air;
    for (const l of b.legs) l.visible = !air;
    // In the row every bird faces the bread and dips for crumbs, each in its own time.
    const yaw = S.scatter > 0 ? Math.atan2(b.away.x, b.away.z) : flock.yaw + (Math.PI - flock.yaw) * row;
    // A standing bird holds its chest up; a peck tips it right over.
    const dip = S.peck && !air ? -0.2 + Math.max(0, Math.sin(t * 7.5 + b.ph * 3)) * 0.95 : air ? 0.15 : -0.2;
    b.g.rotation.set(dip, yaw + (air ? Math.sin(t * 1.9 + b.ph) * 0.2 : 0), 0, 'YXZ');
    // Its string runs from its belly to a point along the loaf's top.
    const g = loaf.group, a = g.rotation.z, x = (i / (BIRDS - 1) - 0.5) * 0.5;
    lp.setXYZ(i * 2, p.x, p.y - 0.05, p.z);
    lp.setXYZ(i * 2 + 1, g.position.x + Math.cos(a) * x - Math.sin(a) * LOAF_H, g.position.y + Math.sin(a) * x + Math.cos(a) * LOAF_H, g.position.z);
  });
  flock.lines.visible = on && !!S.strings;
  if (flock.lines.visible) lp.needsUpdate = true;
}
// The pigeon arrival: the flock hauls the loaf in on strings, swings it about, and drops it.
async function pigeonsIn() {
  const ep = epoch;
  S.mode = 'placing';
  const g = loaf.group;
  g.rotation.order = 'ZYX';
  const HANG = 0.62, far = new THREE.Vector3(2.7, TOP + 2.1, -4.3), over = new THREE.Vector3(0, TOP + 0.2 + HANG, loafZ(0));
  S.flock = 1; S.flockK = 0; S.scatter = 0; S.peck = 0; S.strings = 1;
  flock.yaw = Math.atan2(over.x - far.x, over.z - far.z);
  let bumped = false;
  S.take = 'flockIn';
  // The loaf swings under the flock like a weight on a rope.
  const hang = (a: number) => { g.position.set(flock.at.x + Math.sin(a) * HANG, flock.at.y - Math.cos(a) * HANG, flock.at.z); g.rotation.set(0, 0, a); };
  await tween(3.2, k => {
    flock.at.lerpVectors(far, over, io(k));
    // The load is too much: the flock sags once, hard, near the machine.
    flock.at.y += Math.sin(k * Math.PI) * 0.3 - 0.3 * Math.exp(-(((k - 0.7) / 0.07) ** 2));
    flock.at.x += Math.sin(k * 9) * 0.14 * (1 - k);
    hang(Math.sin(k * 17) * 0.34 * (1 - 0.6 * k));
    if (!bumped && k > 0.7) { bumped = true; S.jolt = 0.35; puffAt(flock.at.x, flock.at.y, flock.at.z, 16, 1, FEATHER, 0.35, 2); }
  }, v => v);
  if (ep !== epoch) return;
  // Over the cradle the swing dies down.
  S.take = 'flockDrop';
  await tween(0.9, k => { flock.at.copy(over); hang(Math.sin(k * 9) * 0.14 * (1 - k)); }, v => v);
  if (ep !== epoch) return;
  // They let go, all at once.
  S.strings = 0;
  const y0 = g.position.y;
  await tween(0.26, k => { g.position.set(0, y0 + (TOP - y0) * k * k, loafZ(0)); g.rotation.set(0, 0, 0); }, v => v);
  if (ep !== epoch) return;
  g.position.set(0, TOP, loafZ(0)); g.rotation.set(0, 0, 0);
  S.jolt = 0.6;
  for (let i = 0; i < 14; i++) spawnCrumb(g.position.z, 1);
  puffAt(0, TOP + 0.75, loafZ(0), 22, 1.2, FEATHER, 0.4, 2);
  // The flock scatters; a few feathers come down after it.
  await tween(1.0, k => { S.scatter = k; }, v => v);
  if (ep !== epoch) return;
  S.flock = 0; S.scatter = 0;
  await tween(0.4, () => {});
  if (ep !== epoch) return;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}

// Where the saucer is, and how far it leans into a turn.
const UFO_AT = new THREE.Vector3();
let UFO_TILT = 0;
// The saucer flies a curve from a to b; it leans as it goes.
function flyUfo(sec: number, a: THREE.Vector3, b: THREE.Vector3, ease = out) {
  return tween(sec, k => {
    UFO_AT.lerpVectors(a, b, k);
    UFO_AT.y += Math.sin(k * Math.PI) * 0.35;
    UFO_TILT = 0.5 * Math.sin(k * Math.PI);
  }, ease);
}
const ufoHover = (z: number) => new THREE.Vector3(0, TOP + 1.08, z);
const UFO_FAR = new THREE.Vector3(3.6, TOP + 3.0, -5.5);
// In the saucer scene the saucer stays: high over the machine between its jobs.
const ufoHigh = () => new THREE.Vector3(0, TOP + 1.5, -0.1);
const ufoStays = () => trait('scene') === 'saucer' && cuts && !frozen;
const orbitOn = () => trait('scene') === 'orbit' && cuts && !frozen;
const bitOn = () => trait('scene') === 'bit' && cuts && !frozen;

/* ---------- the void ---------- */
// Where the loaf flies in a fly take: clear of the machine.
const VOID = new THREE.Vector3(0, 4, 0);
// Streaks for the backdrop: long light and dark strokes along x. The tile repeats.
function streakTexture() {
  const n = 512, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, n, n);
  let seed = 41;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    const y = r() * n, h = 1 + r() * r() * 16, x = r() * n, len = 120 + r() * 380;
    g.fillStyle = r() < 0.5 ? `rgba(255, 255, 255, ${0.5 + r() * 0.5})` : `rgba(30, 20, 24, ${0.25 + r() * 0.45})`;
    // Each stroke tapers to a point at both ends, and wraps across the edge.
    for (const dx of [0, -n]) {
      g.beginPath();
      g.moveTo(x + dx, y); g.lineTo(x + dx + len * 0.5, y - h / 2); g.lineTo(x + dx + len, y); g.lineTo(x + dx + len * 0.5, y + h / 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.5);
  return tex;
}
// Stars for the orbit takes: a black sky, many faint points, a few bright ones.
function starTexture() {
  const n = 1024, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  g.fillStyle = '#020308'; g.fillRect(0, 0, n, n);
  let seed = 97;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) {
    const big = r() < 0.04, a = big ? 1.2 + r() * 1.3 : 0.4 + r() * 0.6;
    g.fillStyle = `rgba(${220 + r() * 35 | 0}, ${225 + r() * 30 | 0}, 255, ${big ? 0.95 : 0.25 + r() * 0.5})`;
    g.beginPath(); g.arc(r() * n, r() * n, a, 0, 6.3); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.5);
  return tex;
}
// The void hides the machine, the counter, the bag and the crumbs.
// keepMachine: the machine stays, alone among the stars.
function setVoid(on: boolean, keepMachine = false) {
  if (!machine) return;
  voidOn = on;
  for (const o of [counter, bag, crumbs.im, sparks.im, tray.spill]) o.visible = !on;
  machine.group.visible = !on || keepMachine;
}

/* ---------- the anime scene ---------- */
// The board, the void state, and the anime scene's stage colours: flat colour with speed lines behind every shot.
let brickMesh = null as unknown as THREE.Mesh, flatMap = null as unknown as THREE.DataTexture, coinMesh = null as unknown as THREE.Mesh, planetMesh = null as unknown as THREE.Mesh, boardMesh = null as unknown as THREE.Mesh, voidOn = false, fieldMesh = null as unknown as THREE.Mesh, keyLight = null as unknown as THREE.DirectionalLight, hemiLight = null as unknown as THREE.HemisphereLight, ufoGlow = null as unknown as THREE.PointLight;
// The 8-bit scene's ground: blocky bricks in a few flat colours, drawn at a low size and never smoothed.
function makeBricks() {
  const n = 32, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c8682c'; g.fillRect(0, 0, n, n);
  g.fillStyle = '#5a2a10';
  for (let y = 0; y < n; y += 8) {
    g.fillRect(0, y, n, 1);
    for (let x = (y / 8) % 2 ? 0 : 8; x < n; x += 16) g.fillRect(x, y, 1, 8);
  }
  g.fillStyle = '#f0a868';
  for (let y = 1; y < n; y += 8) g.fillRect(0, y, n, 1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(14, 14);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, 0.001, 0.2);
  m.receiveShadow = true;
  m.visible = false;
  return m;
}
// The orbit scene's planet: a big banded world far behind the machine, lit from the lamp's side.
function makePlanet() {
  const w = 512, h = 256, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  for (let y = 0; y < h; y++) {
    const v = y / h, b = Math.sin(v * 31) * 0.5 + Math.sin(v * 83 + 1) * 0.25;
    g.fillStyle = `oklch(${0.42 + 0.14 * b} ${0.08 + 0.03 * b} ${210 + 40 * b})`;
    g.fillRect(0, y, w, 1);
  }
  // Clouds: long pale streaks.
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(240, 245, 255, ${0.04 + Math.random() * 0.1})`;
    g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 10 + Math.random() * 50, 1 + Math.random() * 3, 0, 0, 6.3); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.SphereGeometry(7, 64, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, fog: false }));
  m.rotation.z = 0.35;
  m.visible = false;
  return m;
}
// The saucer scene's ground: a dark field of grass with a crop circle pressed into it.
function makeField() {
  const n = 512, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  g.fillStyle = '#10200e'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 26000; i++) {
    const x = Math.random() * n, y = Math.random() * n, l = 2 + Math.random() * 5, a = Math.random() * 6.3;
    g.strokeStyle = `rgba(${40 + Math.random() * 50}, ${70 + Math.random() * 70}, ${30 + Math.random() * 30}, ${0.3 + Math.random() * 0.4})`;
    g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // The circle: two pale rings of flattened grass round the machine.
  g.strokeStyle = 'rgba(150, 170, 90, 0.35)';
  for (const [r, w] of [[150, 14], [205, 8]]) { g.lineWidth = w; g.beginPath(); g.arc(n / 2, n / 2, r, 0, 6.3); g.stroke(); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.CircleGeometry(3.4, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, 0.001, 0.2);
  m.receiveShadow = true;
  m.visible = false;
  return m;
}
const animeOn = () => trait('scene') === 'anime' && cuts && !frozen;
// One colour per stage of the loop, and the angle of its speed lines.
// The manga panels: the knob, the wires, the loaf's face, side by side.
const PANELS = ['grip', 'wire', 'blade'];
const panelCams = PANELS.map(() => new THREE.PerspectiveCamera());
// Points each panel camera as its own shot would, then puts the main camera back.
function aimPanels() {
  const keep = cam.shot;
  PANELS.forEach((name, i) => { cam.shot = name; setCam(); panelCams[i].copy(camera, false); });
  cam.shot = keep; setCam();
}
// Draws the frame for the film: three panels for the manga cut, else the one camera.
function filmAdd() {
  if (cam.shot !== 'manga') { film.add(scene, camera); return; }
  aimPanels();
  const [c] = animeGround(), bg = backdrop.visible;
  backdrop.visible = false;
  scene.background = new THREE.Color().setRGB(...(linFit(...c) as Vec3));
  film.addPanels(scene, panelCams);
  scene.background = null; backdrop.visible = bg;
}
function animeGround(): [Vec3, number] {
  if (S.mode === 'loaded') return [[0.6, 0.24, 25], 0.35];
  if (S.mode === 'cut' || S.mode === 'fanned') return [[0.56, 0.17, 195], 1.2];
  if (S.mode === 'bagging') return S.take === 'finalBlow' ? [[0.45, 0.2, 27], 0] : [[0.84, 0.18, 95], 1.57];
  return [[0.56, 0.21, 262], 0.5];
}

/* ---------- camera ---------- */
let W = 1, H = 1;
const EYE = new THREE.Vector3(), AT = new THREE.Vector3(), UPY = new THREE.Vector3(0, 1, 0);
// Sets the camera for the current shot.
function setCam() {
  const sh = SHOTS[cam.shot];
  if (!sh) {
    // The wide shot. A narrow stage pulls back so the bag shelf stays in view.
    const fit = Math.max(1, 1.5 / camera.aspect);
    const az = CAM.az * Math.PI / 180, el = CAM.el * Math.PI / 180, d = CAM.dist * fit;
    camera.fov = CAM.fov;
    camera.position.set(target.x + d * Math.sin(az) * Math.cos(el), target.y + d * Math.sin(el), target.z + d * Math.cos(az) * Math.cos(el));
    camera.lookAt(target);
  } else {
    // A restless camera never settles: the push goes on, and the eye circles, sways and rolls.
    // calm: a shot with a still subject keeps a smooth push and no sway.
    const t = cam.t, mv = sh.calm ? 0 : (trait('move') || 0) * (sh.rel ? 3 : 1), sd = cam.shot.length * 1.7 + cam.shot.charCodeAt(0);
    const k = out(clamp01(t / DRIFT)) + (sh.calm ? 0.25 * t : mv * Math.min(0.5, 0.2 * t));
    EYE.fromArray(sh.from).lerp(AT.fromArray(sh.to), k);
    if (sh.rel) EYE.add(VOID);
    // The trail camera rides behind the loaf, a little above its line.
    if (sh.trail) { EYE.copy(loaf.group.position).addScaledVector(TRAIL_DIR, -0.9); EYE.y += 0.24; }
    if (sh.follow) { EYE.copy(loaf.group.position); EYE.x += 0.3; EYE.y += 0.2; EYE.z += 1.05; }
    if (sh.ride) { EYE.copy(loaf.group.position); EYE.x += sh.ride[0]; EYE.y += sh.ride[1]; EYE.z += sh.ride[2]; }
    // The roll: over the loaf in a half circle, from its near side to its far side, during the slide.
    if (sh.twist) { const a = Math.min(1, cam.t / 1.5) * Math.PI; EYE.copy(loaf.group.position); EYE.x += 0.4; EYE.y += 0.12 + Math.sin(a) * 0.42; EYE.z += Math.cos(a) * 0.5; }
    if (sh.spin) { const a = -0.9 + cam.t * 0.5; EYE.set(Math.sin(a) * 1.5, TOP + 0.75, Math.cos(a) * 1.5); }
    if (sh.dock) { EYE.copy(loaf.group.position).addScaledVector(DOCK_DIR, -1.25); EYE.y += 0.32; EYE.x += 0.35; }
    // The blade shake reaches the camera in the close shots.
    const j = 0.0035 * sh.shake * S.buzz;
    EYE.x += Math.sin(S.phase * 1.7) * j; EYE.y += Math.sin(S.phase * 2.3 + 1) * j;
    camera.position.copy(EYE);
    // A low loaf pulls the shot down and in toward it.
    const drop = BREAD.drop || 0;
    // The eye stays above the chute lip.
    camera.position.y -= Math.min(drop * 0.6, Math.max(0, camera.position.y - (TOP + 0.1)));
    AT.fromArray(sh.at).setY(sh.at[1] - drop);
    if (sh.rel) AT.add(VOID);
    if (sh.trail) AT.copy(loaf.group.position).addScaledVector(TRAIL_DIR, 1.4);
    if (sh.follow) { AT.copy(loaf.group.position); AT.x -= 0.1; AT.y += 0.1; }
    if (sh.ride) { AT.copy(loaf.group.position); AT.x += sh.ride[3]; AT.y += sh.ride[4]; AT.z += sh.ride[5]; }
    // The aim leads the loaf's tail a little, so the bag never fills the frame.
    if (sh.watch) { AT.copy(loaf.group.position); AT.x += 0.12; AT.y += 0.1; }
    if (sh.knob) AT.set(0, LEVER.len, 0).applyMatrix4(lever.matrixWorld);
    // The whip pan: the aim holds, snaps across in a fifth of a second, and holds again.
    if (sh.whip) { const u = smooth(clamp01((cam.t - 0.55) / 0.22)); AT.fromArray(sh.whip[0]).lerp(V.fromArray(sh.whip[1]), u); }
    if (sh.twist) { AT.copy(loaf.group.position); AT.x -= 0.25; AT.y += 0.1; }
    if (sh.dock) AT.set(0, TOP + 0.2, -0.15);
    if (mv) {
      // The eye circles the subject, and sways as a held camera does.
      V.copy(camera.position).sub(AT).applyAxisAngle(UPY, mv * (0.05 * t + 0.04 * Math.sin(t * 1.3 + sd)));
      camera.position.copy(AT).add(V);
      camera.position.x += mv * 0.011 * Math.sin(t * 2.1 + sd * 3);
      camera.position.y += mv * 0.008 * Math.sin(t * 2.7 + sd);
    }
    camera.lookAt(AT);
    camera.rotateZ(sh.roll + (sh.turn ? sh.turn * t : 0) + mv * (0.016 * Math.sin(t * 1.7 + sd) + 0.02 * t));
    // The bars crop top and bottom, so the lens is set across the frame.
    // A restless lens creeps in.
    // The trail lens goes from 70 to 138 degrees: the focal length drops as the shot ends.
    // A dolly zoom widens the lens as the eye comes in, in step with the move.
    const lens = sh.trail ? 70 + 68 * S.trail : sh.zoom ? sh.zoom[0] + (sh.zoom[1] - sh.zoom[0]) * Math.min(1.6, k) : sh.fov * (1 - Math.min(0.12, 0.035 * mv * t));
    camera.fov = 2 * Math.atan(Math.tan(lens * Math.PI / 360) / camera.aspect) * 180 / Math.PI;
  }
  // The backdrop fills the frame behind the loaf in a fly take.
  // In the anime scene it is behind every shot, the wide one too, in the stage's colour.
  const ag: [Vec3, number, (boolean | 'flat')?] | null = sh && sh.ground ? null : animeOn() ? animeGround() : ufoStays() && !voidOn ? [[0.14, 0.04, 265], 0, true] : orbitOn() && !voidOn ? [[0.1, 0.03, 275], 0, true] : bitOn() && !voidOn ? [[0.74, 0.11, 235], 0, 'flat'] : null;
  backdrop.visible = (!!sh && !!sh.ground) || !!ag;
  if (backdrop.visible) {
    const hh = 2 * 9 * Math.tan(camera.fov * Math.PI / 360) * 1.8;
    backdrop.scale.set(hh * Math.max(1, camera.aspect), hh * Math.max(1, camera.aspect), 1);
    backdrop.rotation.z = ag ? ag[1] : sh.streak!;
    backdrop.material.color.setRGB(...(linFit(...(ag ? ag[0] : sh.ground!)) as Vec3));
    // Stars for the orbit takes; streaks for the rest.
    backdrop.material.map = ag && ag[2] === 'flat' ? flatMap : (sh && sh.stars) || (ag && ag[2]) ? starMap : streakMap;
  }
  // A jam or a slab landing jolts the whole frame.
  if (S.jolt > 0) {
    camera.position.x += Math.sin(S.phase * 3.1) * 0.014 * S.jolt;
    camera.position.y += Math.sin(S.phase * 4.3 + 1) * 0.02 * S.jolt;
  }
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
function aim() {
  if (!camera) return;
  setCam();
  wake();
}
// The shot the action asks for.
function wantShot() {
  if (lockShot && SHOTS[lockShot]) return lockShot;
  if (!cuts || frozen) return 'wide';
  if (S.take) return S.take;
  if (S.fx) return S.fx;
  if (S.mode === 'loaded' && (grab.lever || S.auto || S.kick) && S.a > 0.04) return DEV.lever ? DEV.lever : trait('cutting') && cuts && S.p >= BREAD.cutsAt[0] ? trait('cutting') : S.p < BREAD.cutsAt[0] ? (trait('stare') && Math.floor(S.stareT / 0.5) % 2 ? 'face' : 'low') : S.p < BREAD.cutsAt[1] ? leverSet[0] : S.p < BREAD.cutsAt[2] ? leverSet[1] : leverSet[2];
  if (S.mode === 'cut' || (S.mode === 'fanned' && S.hold > 0)) return 'fan';
  if (S.mode === 'bagging' && S.pinch > 0 && S.bagY === 0) return 'clip';
  return 'wide';
}
// The block size of the 8-bit picture, in CSS pixels.
const PIXEL = 5;
// Time since the last film picture; over 1 / FPS, the next one shows.
let filmClock = 0;
// A hard cut. Bars close in for every shot but the wide one.
function cutTo(name: string) {
  cam.shot = name; cam.t = 0;
  // The new shot starts on a clean picture, at once.
  film.reset(); filmClock = 1;
  if (name === 'wide') delete stage.dataset.cine;
  else stage.dataset.cine = name;
}
function resize() {
  if (!renderer) return;
  const r = stage.getBoundingClientRect();
  W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
  renderer.setPixelRatio(pixelRatio(W, H));
  renderer.setSize(W, H, false);
  { const b = renderer.getDrawingBufferSize(new THREE.Vector2()); film.resize(b.x, b.y, renderer.getPixelRatio()); }
  fxCanvas.width = Math.ceil(W / 2); fxCanvas.height = Math.ceil(H / 2);
  camera.aspect = W / H;
  // The bars crop the stage to 2.39 to 1.
  stage.style.setProperty('--box', `${Math.max(0, (H - W / 2.39) / 2).toFixed(1)}px`);
  aim();
}

/* ---------- tweens ---------- */
const tweens: { t: number; dur: number; fn: (k: number) => void; ease: (v: number) => number; done: () => void }[] = [];
// A tween runs on the frame clock, so a hidden page holds it.
function tween(dur: number, fn: (k: number) => void, ease = io) {
  return new Promise<void>(done => { tweens.push({ t: 0, dur, fn, ease, done }); wake(); });
}
function dropTweens() {
  const old = tweens.splice(0);
  old.forEach(t => t.done());
}

/* ---------- crumbs ---------- */
const CRUMB_PALE = col(0.9, 0.05, 86), CRUMB_BROWN = col(0.55, 0.12, 60), TINT = new THREE.Color();
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3();
function writeCrumbs() {
  const c = crumbs;
  for (let i = 0; i < c.n; i++) {
    const s = c.on[i] ? c.s[i] * c.sweep : 0;
    E.set(c.spin[i], c.spin[i] * 1.7, 0);
    M4.compose(V.set(c.p[i * 3], c.p[i * 3 + 1], c.p[i * 3 + 2]), Q.setFromEuler(E), SC.set(s, s * 0.6, s));
    c.im.setMatrixAt(i, M4);
  }
  c.im.instanceMatrix.needsUpdate = true;
}
// at: the z the crumb starts near. kick: how hard it flies.
function spawnCrumb(at = 0.02, kick = 1) {
  const c = crumbs, i = c.head;
  c.head = (c.head + 1) % c.n;
  if (c.on[i] === 1) c.air--;
  c.on[i] = 1; c.air++;
  c.s[i] = 0.0035 + Math.random() * 0.006;
  // A party loaf throws confetti: bright, and larger than a crumb.
  if (BREAD.party) { TINT.setHSL(Math.random(), 0.9, 0.56); c.s[i] *= 1.5; }
  else if (puffTint) { TINT.copy(puffTint); c.s[i] *= puffBig; }
  // A balloon loaf sheds scraps of yellow latex.
  else if (BREAD.balloon) TINT.setRGB(0.95, 0.78 + Math.random() * 0.12, 0.12);
  // A clockwork loaf sheds brass filings.
  else if (BREAD.clock) TINT.setRGB(0.8, 0.62 + Math.random() * 0.1, 0.22);
  // A moss loaf sheds spores.
  else if (BREAD.moss) { TINT.setRGB(0.55 + Math.random() * 0.3, 0.8, 0.25); c.s[i] *= 0.6; }
  // A sponge loaf sheds yellow crumbs of foam.
  else if (BREAD.spongy) TINT.setRGB(0.98, 0.86 + Math.random() * 0.1, 0.2);
  // A magnet loaf sheds iron filings.
  else if (BREAD.magnet) { const v = 0.2 + Math.random() * 0.2; TINT.setRGB(v, v, v * 1.1); c.s[i] *= 0.7; }
  // A jelly loaf sheds red drops.
  else if (BREAD.jelly) TINT.setRGB(0.75 + Math.random() * 0.2, 0.08, 0.14);
  // A rice cake sheds soft white crumbs.
  else if (BREAD.rice) { const v = 0.94 + Math.random() * 0.05; TINT.setRGB(v, v, v * 0.98); }
  // An ice loaf sheds white chips.
  else if (BREAD.icy) TINT.setRGB(0.82 + Math.random() * 0.16, 0.92 + Math.random() * 0.06, 1);
  else TINT.copy(CRUMB_PALE).lerp(CRUMB_BROWN, Math.random() < 0.3 ? 1 : Math.random() * 0.25);
  c.im.setColorAt(i, TINT);
  c.im.instanceColor!.needsUpdate = true;
  c.spin[i] = Math.random() * 6;
  c.p.set([(Math.random() - 0.5) * SLICES * T, TOP + 0.02 + Math.random() * LOAF_H * 0.9, at - 0.01 + Math.random() * 0.02 * kick * kick], i * 3);
  c.v.set([(Math.random() - 0.5) * 0.25 * kick, (0.2 + Math.random() * 0.5) * kick, (kick > 1 ? Math.random() - 0.35 : 0.15 + Math.random() * 0.55) * kick * 0.8], i * 3);
}
function stepCrumbs(dt: number) {
  const c = crumbs;
  if (!c.air) return;
  const zeroG = orbitOn() && !voidOn;
  for (let i = 0; i < c.n; i++) {
    if (c.on[i] !== 1) continue;
    const k = i * 3;
    // In the orbit scene there is no weight: a crumb drifts off, and is gone once it is far.
    const space = zeroG;
    if (!space) c.v[k + 1] -= 6.5 * dt;
    c.p[k] += c.v[k] * dt; c.p[k + 1] += c.v[k + 1] * dt; c.p[k + 2] += c.v[k + 2] * dt;
    c.spin[i] += dt * (space ? 2 : 9);
    if (space) { if (Math.abs(c.p[k]) > 3 || c.p[k + 1] > TOP + 2.5 || Math.abs(c.p[k + 2]) > 3) { c.on[i] = 0; c.air--; } continue; }
    // A crumb lands on the chute, or on the counter past its lip.
    const floor = (Math.abs(c.p[k]) < 0.49 && c.p[k + 2] < 0.46 ? TOP : 0) + c.s[i] * 0.5;
    if (c.p[k + 1] <= floor) { c.p[k + 1] = floor; c.on[i] = 2; c.air--; }
  }
}
function clearCrumbs() { crumbs.on.fill(0); crumbs.air = 0; crumbs.sweep = 1; }

// Confetti falls from above the loaf.
function rainConfetti(count: number) {
  const c = crumbs, z = loaf.group.position.z;
  for (let k = 0; k < count; k++) {
    const i = c.head;
    spawnCrumb(z, 1);
    c.p.set([(Math.random() - 0.5) * 0.9, TOP + 0.45 + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.3], i * 3);
    c.v.set([(Math.random() - 0.5) * 0.3, -Math.random() * 0.3, (Math.random() - 0.5) * 0.3], i * 3);
  }
}

/* ---------- eyes ---------- */
// Two eyes sit on the faces that part when the quiet loaf opens.
const eyes: { g: THREE.Group; ir: THREE.Mesh; pu: THREE.Mesh; gl: THREE.Mesh }[] = [];
function addEyes(lf: Loaf) {
  const disc = (r: number) => new THREE.CircleGeometry(r, 40);
  const white = new THREE.MeshStandardMaterial({ color: col(0.96, 0.012, 80), roughness: 0.18 });
  const iris = new THREE.MeshStandardMaterial({ color: col(0.62, 0.13, 165), roughness: 0.3 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x050403 }), glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const [i, dir] of [[MID - 1, 1], [MID, -1]]) {
    const g = new THREE.Group();
    // The disc faces out of the cut face.
    g.rotation.y = dir * Math.PI / 2;
    g.position.set(dir * (T / 2 + 0.002), 0.128, 0);
    const ball = new THREE.Mesh(disc(0.052), white);
    const ir = new THREE.Mesh(disc(0.026), iris), pu = new THREE.Mesh(disc(0.012), dark), gl = new THREE.Mesh(disc(0.005), glint);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.057, 40), new THREE.MeshStandardMaterial({ color: col(0.6, 0.11, 25), roughness: 0.6 }));
    g.add(ball, ring, ir, pu, gl);
    g.visible = false;
    lf.slices[i].add(g);
    eyes.push({ g, ir, pu, gl });
  }
}
const GAZE = new THREE.Vector3(), CAMX = new THREE.Vector3(), CAMY = new THREE.Vector3();
// ptr: where the pointer is on the stage, -1 to 1.
const ptr = { x: 0, y: 0 };
function poseEyes() {
  const open = loaf === loaves.eye ? S.eyes * (1 - S.lid) : 0;
  if (open > 0.02) {
    // The eyes look at the camera, pulled toward the pointer.
    camera.matrixWorld.extractBasis(CAMX, CAMY, V);
    GAZE.copy(camera.position).addScaledVector(CAMX, (ptr.x + S.look) * 1.3).addScaledVector(CAMY, ptr.y * 1.1);
  }
  for (const e of eyes) {
    e.g.visible = open > 0.02;
    if (!e.g.visible) continue;
    e.g.scale.set(1, open, 1);
    e.g.updateWorldMatrix(true, false);
    e.g.worldToLocal(V.copy(GAZE));
    const d = Math.max(0.3, V.z);
    const dx = THREE.MathUtils.clamp((V.x / d) * 0.045, -0.02, 0.02), dy = THREE.MathUtils.clamp((V.y * open / d) * 0.045, -0.017, 0.017);
    e.ir.position.set(dx, dy, 0.0007);
    e.pu.position.set(dx * 1.12, dy * 1.12, 0.0014);
    e.gl.position.set(dx * 1.12 + 0.007, dy * 1.12 + 0.008, 0.0021);
  }
}

/* ---------- sparks ---------- */
function writeSparks() {
  const k = sparks;
  for (let i = 0; i < k.n; i++) {
    const sz = k.life[i] > 0 ? 0.0036 * Math.min(1, k.life[i] * 2.5) : 0;
    M4.compose(V.set(k.p[i * 3], k.p[i * 3 + 1], k.p[i * 3 + 2]), Q.identity(), SC.set(sz, sz, sz));
    k.im.setMatrixAt(i, M4);
  }
  k.im.instanceMatrix.needsUpdate = true;
}
// The sparks leave the blade line, at the top of the loaf.
// ember: slow sparks that drift up from the loaf, where it is now.
function spawnSparks(count: number, ember: false | number = false) {
  const k = sparks;
  for (let c = 0; c < count; c++) {
    const i = k.head;
    k.head = (k.head + 1) % k.n;
    if (k.life[i] <= 0) k.live++;
    k.life[i] = 0.5 + Math.random() * 0.6;
    k.p.set([(Math.random() - 0.5) * SLICES * T, TOP + LOAF_H * (0.55 + Math.random() * 0.4), 0.01], i * 3);
    k.v.set([(Math.random() - 0.5) * 1.6, 0.6 + Math.random() * 1.8, 0.3 + Math.random() * 1.6], i * 3);
    if (ember) {
      k.life[i] = 0.8 + Math.random() * 1.1;
      k.p[i * 3 + 2] = loaf.group.position.z + (Math.random() - 0.5) * 0.2 * ember;
      k.v.set([(Math.random() - 0.5) * 0.5 * ember, 0.5 + Math.random() * 1.1 * ember, (Math.random() - 0.5) * 0.5 * ember], i * 3);
    }
  }
}
function stepSparks(dt: number) {
  const k = sparks;
  if (!k.live) return;
  for (let i = 0; i < k.n; i++) {
    if (k.life[i] <= 0) continue;
    const j = i * 3;
    // Embers are light: they fall slowly.
    k.v[j + 1] -= (BREAD.hot ? 1.6 : 5) * dt;
    k.p[j] += k.v[j] * dt; k.p[j + 1] += k.v[j + 1] * dt; k.p[j + 2] += k.v[j + 2] * dt;
    k.life[i] -= dt;
    if (k.life[i] <= 0 || k.p[j + 1] < TOP) { k.life[i] = 0; k.live--; }
  }
  writeSparks();
}
// The loaf stops the blades dead: sparks, a jolt, and the lever kicks back.
function jam() {
  // A sponge springs back up with a wobble.
  if (BREAD.spongy) S.wob = 1;
  S.gate++; S.kick = true; S.jolt = 1; S.pull++;
  spawnSparks(frozen ? 14 : 46);
  if (grab.lever) endGrab();
}

/* ---------- pose ---------- */
const SIZE2 = new THREE.Vector2();
// The cut that parts the loaf in two lies before this slice.
const MID = 7;
// The loaf centre for travel p. Its back stays on the pusher, whatever its depth.
const loafZ = (p: number) => Z0 + TRAVEL * p - (0.135 - loaf.half);
function place() {
  lever.rotation.x = LEVER.rest + (LEVER.full - LEVER.rest) * S.a;
  pusher.position.z = Z0 - 0.14 + TRAVEL * S.a;
  machine.link(lever.rotation.x);
  const amp = (frozen ? 0.003 : 0.016) * S.buzz, y = Math.sin(S.phase) * amp;
  bankA.position.y = y; bankB.position.y = -y;
  const g = loaf.group;
  if (S.mode === 'loaded') g.position.set(0, TOP + Math.abs(y) * 0.12, loafZ(S.p));
  let size = 1, squash = 1;
  // Each spotlight sweeps round the loaf.
  spots.forEach((cone, n) => {
    cone.visible = S.arena;
    if (!S.arena) return;
    AIM.copy(g.position);
    AIM.x += Math.sin(S.phase * 0.035 + n * 2.4) * 0.7; AIM.z += Math.cos(S.phase * 0.045 + n) * 0.5; AIM.y += 0.15;
    cone.quaternion.setFromUnitVectors(DOWN, AIM.sub(cone.position).normalize());
  });
  // The wand hovers over the hat; a tap swings its tip down onto the brim.
  hat.visible = S.hatOn;
  wandMesh.visible = S.wandOn;
  if (S.wandOn) {
    const tap = Math.max(0, Math.sin(S.wand * Math.PI));
    wandMesh.position.set(GRAVE.x + 0.3, 0.52 - 0.12 * tap + Math.sin(S.phase * 0.07) * 0.012, GRAVE.z + 0.05);
    wandMesh.rotation.set(0, 0, -0.5 - 0.75 * tap);
  }
  graveSet.visible = S.graveOn;
  if (S.rise > 0) {
    // The loaf rises on end out of the mound, slowly, and sways a little.
    const k = smooth(clamp01(S.rise));
    g.rotation.set(0, 0, Math.PI / 2 + Math.sin(S.phase * 0.06) * 0.05 * k);
    g.position.set(GRAVE.x + 0.117, -0.4 + 0.86 * k, GRAVE.z);
  }
  // The claw hangs from its cable and swings; its prongs open with the grip.
  claw.visible = S.clawOn;
  if (S.clawOn) {
    const sw = S.swing * Math.sin(S.phase * 0.12);
    claw.position.copy(CLAW_AT);
    claw.rotation.set(0, 0, sw);
    for (const hinge of prongs) hinge.rotation.z = 0.75 * S.grip;
    if (S.held) {
      // The loaf hangs in the prongs and swings with them.
      const drop = 0.34 + S.sag;
      g.position.set(CLAW_AT.x + Math.sin(sw) * drop, CLAW_AT.y - Math.cos(sw) * drop, CLAW_AT.z);
      g.rotation.set(0, 0, sw);
    }
  }
  bitSet.visible = S.hop >= 0;
  if (S.hop >= 0) {
    // The loaf hops from stop to stop. Its place moves in six steps a hop, as a sprite does.
    const i = Math.min(3, Math.floor(S.hop)), u = Math.min(1, Math.round((S.hop - i) * 6) / 6);
    const [ax, ay] = HOPS[i], [bx, by] = HOPS[i + 1];
    g.position.set(ax + (bx - ax) * u, ay + (by - ay) * u + Math.sin(u * Math.PI) * (i === 3 ? 0.62 : 0.3), i === 3 ? HOP_Z + (loafZ(0) - HOP_Z) * u : HOP_Z);
    g.rotation.set(0, 0, 0);
    // It squashes as it lands and as it leaves.
    size = 1;
    squash = u < 0.17 || u > 0.83 ? 0.78 : 1.08;
    // Each coin turns, and is gone once the loaf has passed under it.
    bitCoins.forEach((coin, c) => { coin.visible = S.hop < c + 0.5; coin.rotation.z = S.phase * 0.12; });
  }
  if (S.ride >= 0) {
    // The loaf rides the beam down: it turns as it sinks, and rocks a little.
    const k = smooth(clamp01(S.ride));
    g.position.set(UFO_AT.x + Math.sin(S.phase * 0.08) * 0.02 * (1 - k), TOP + 0.72 * (1 - k), loafZ(0));
    g.rotation.set(0, (1 - k) * 5, Math.sin(S.phase * 0.1) * 0.12 * (1 - k));
  }
  if (S.take === 'sp1' || S.take === 'sp2') {
    // Among the stars the loaf drifts and turns, slowly.
    const t = cam.t;
    g.position.copy(VOID);
    if (S.take === 'sp1') { g.position.x += -0.5 + 0.4 * t; g.rotation.set(t * 0.5, t * 0.36, 0.3); }
    else { g.position.x += 0.7 - 0.5 * t; g.rotation.set(0.15 + t * 0.22, 0, 0); }
  } else if (S.take === 'dock') {
    // The docking: it comes in on a straight line and squares itself to the cradle.
    const k = io(clamp01(S.dock)), far = 1 - k;
    g.position.set(0, TOP, loafZ(0)).lerp(DOCK_A, far);
    g.rotation.set(0.5 * far, 0.8 * far, 0.25 * far);
  }
  if (S.take === 'trail') {
    // The loaf flies nose first down its line.
    g.position.lerpVectors(TRAIL_A, TRAIL_B, S.trail);
    g.quaternion.setFromUnitVectors(AXIS_X, TRAIL_DIR);
  }
  if (S.take.startsWith('fly')) {
    // In the void the loaf holds one spot; the backdrop gives the speed.
    const t = cam.t;
    g.position.copy(VOID);
    // In the first two takes the loaf is still: it lies along the streaks, and only they move (Tom, 2026-11-29).
    if (S.take === 'fly1') g.rotation.set(0, 0, 0);
    else if (S.take === 'fly2') g.rotation.set(0, 0, 0.5);
    else if (S.take === 'fly3') g.rotation.set(0, t * 11, 0.08);
    else {
      // The launch: it tumbles, climbs faster and faster, and shrinks to a point.
      const u = S.up * S.up * S.up;
      g.rotation.set(t * 9, t * 13, 0.3);
      g.position.y += 3.6 * u;
      size = 1 - 0.8 * S.up;
    }
  }
  g.visible = S.loafOn > 0;
  // A live loaf squirms while the blades are in it.
  const sq = BREAD.alive ? S.buzz : 0;
  // A jelly quivers: it shakes hardest in the blades, and whenever something sets it off.
  // A sponge goes flat under the blades on the first pull; the squash eases in and out.
  const flatTo = BREAD.spongy && S.mode === 'loaded' && S.gate === 0 && !S.kick ? clamp01((S.p - BREAD.bite[0]) / (BREAD.gates![0] - BREAD.bite[0])) : 0;
  (place as PlaceFn).flat = ((place as PlaceFn).flat || 0) + (flatTo - ((place as PlaceFn).flat || 0)) * 0.35;
  // A jolt of the frame sets it off too.
  const wob = Math.max(S.wob, BREAD.jelly ? Math.max(S.buzz * 0.8, S.jolt) : 0);
  const wq = Math.sin(S.phase * 0.42) * 0.09 * wob, wy = (1 + wq) * (1 - 0.62 * (place as PlaceFn).flat!), wz = 1 - wq * 0.6 + Math.sin(S.phase * 0.27 + 1) * 0.03 * wob;
  size *= S.grow;
  g.scale.set(arr.sx * size * (squash === 1 ? 1 : 2 - squash), arr.sy * size * squash * wy * (1 + 0.06 * sq * Math.sin(S.phase * 0.6)), arr.sz * size * wz * (1 + 0.04 * sq * Math.sin(S.phase * 0.83 + 1)));
  // The fan runs along the row: each slice tips after the one before.
  for (let i = 0; i < SLICES; i++) {
    const s = loaf.slices[i];
    // A hard loaf falls one slab at a time, each faster as it drops.
    const hardF = clamp01(S.fan * (SLICES + 1) - (SLICES - 1 - i));
    // The pop: each slice in turn jumps up and comes down open.
    const popU = clamp01((S.pop * (SLICES + 3) - (SLICES - 1 - i)) / 3);
    // The climb: each slice in turn stands up out of the row, sways, and lies down open.
    const climbU = clamp01((S.climb * (SLICES + 4) - (SLICES - 1 - i)) / 4);
    const f = S.climb > 0 ? smooth(clamp01(climbU * 2 - 1)) : S.pop > 0 ? smooth(popU) : S.hard ? hardF * hardF * hardF : smooth(clamp01(S.fan * 1.7 - (1 - i / (SLICES - 1)) * 0.7));
    if (S.bloom) {
      // The bloom: the loaf opens from the middle, each half falling outward.
      const side = i < MID ? -1 : 1, far = side < 0 ? MID - 1 - i : i - MID;
      const fb = smooth(clamp01(S.fan * 1.7 - (far / MID) * 0.7)), lean = 0.7 * fb;
      const sp = out(clamp01(S.split));
      s.position.x = s.userData.x0 * (1 + 0.2 * fb) + side * (0.02 * sp + 0.03 * fb);
      s.position.y = T * 0.5 * Math.sin(lean);
      s.position.z = side * 0.034 * sp * (1 - 0.6 * fb);
      s.rotation.z = -side * lean;
      continue;
    }
    // The tops tip away from the lever, so the cut faces show.
    const lean = 0.66 * f;
    // Sawn apart: the slices stand clear of each other, a little off the deck.
    s.position.x = s.userData.x0 * (1 + 0.18 * f + 0.72 * S.apart) + 0.13 * f;
    s.position.y = T * 0.5 * Math.sin(lean) + 0.05 * S.apart + 0.03 * S.bounce * (0.5 + 0.5 * Math.sin(i * 2.3));
    s.rotation.z = lean;
    // The slip: each slice slides off its neighbour, one after the other.
    const sl = smooth(clamp01(S.slip * 1.8 - (i / (SLICES - 1)) * 0.8));
    s.position.z = 0.024 * sl * (i % 2 ? 1 : -1);
    s.position.y += 0.006 * sl * (i % 2 ? 0 : 1);
    if (S.toast > 0) {
      // The toaster: each pair of slices jumps in turn, and lands a little apart, as in a rack.
      const tu = clamp01((S.toast * (PAIRS + 1.5) - Math.floor(i / 2)) / 1.5);
      s.position.y += Math.sin(tu * Math.PI) * 0.2;
      s.rotation.z += (i % 2 ? 1 : -1) * 0.11 * smooth(tu) * (1 - f);
    }
    if (S.blocks > 0) {
      // The crack: the loaf parts into five blocks of three slices; on ice they glide on, each its own way.
      const b = Math.floor(i / 3) - 2, open = 1 - f;
      s.position.x += b * (0.05 * S.blocks + 0.03 * S.glide) * open;
      s.position.z += Math.sin(b * 2.3 + 1) * 0.07 * S.glide * open;
    }
    if (S.stack > 0) {
      // The stack: each slice in turn hops over, lies flat on the pile, and the pile leans.
      const u = clamp01((S.stack * (SLICES + 3) - i) / 3), e = smooth(u);
      // The slump: the pile slides apart from the top down, into the fan.
      const v = smooth(clamp01(S.slump * 1.6 - (1 - i / (SLICES - 1)) * 0.6));
      const px = 0.25 + i * (0.004 + 0.015 * S.teeter), py = T * (0.5 + i), x0 = s.userData.x0;
      const ax = x0 + (px - x0) * e, ay = py * e + Math.sin(u * Math.PI) * 0.12, ar = e * Math.PI / 2;
      s.position.x = ax + (x0 * 1.18 + 0.13 - ax) * v;
      s.position.y = ay + (T * 0.5 * Math.sin(0.66) - ay) * v;
      s.rotation.z = ar + (0.66 - ar) * v;
      s.position.z = 0;
    }
    // A ghost loaf hangs a little above its rest, and sways while anything moves.
    if (BREAD.ghost) s.position.y += 0.035 + Math.sin(S.phase * 0.03 + i * 0.25) * 0.008;
    // The haunt: each slice in turn drifts up, turns, and dwindles to nothing.
    const du = S.drift > 0 ? clamp01((S.drift * (SLICES + 5) - i) / 5) : 0;
    if (du > 0) { s.position.y += smooth(du) * 0.6; s.position.z += Math.sin(du * 5 + i) * 0.04; s.rotation.z += Math.sin(du * 4 + i * 1.3) * 0.5 * du; }
    s.scale.setScalar(Math.max(0.001, 1 - smooth(du)));
    // An arrival can bring the slices in one by one.
    if (arr.slice) { const o = arr.slice(i); s.position.y += o[0]; s.position.z += o[1]; }
  }
  // The blast: each slice hops and tumbles once.
  if (S.blast > 0 && S.blast < 1) {
    const arc = Math.sin(S.blast * Math.PI);
    for (let i = 0; i < SLICES; i++) {
      const s = loaf.slices[i], q = Math.sin(i * 12.9898) * 43758.5453, rnd = q - Math.floor(q);
      s.position.y += arc * (0.07 + 0.11 * rnd);
      s.position.z += arc * (rnd - 0.5) * 0.08;
      s.rotation.x = arc * (rnd - 0.5) * 1.1;
    }
  } else for (const s of loaf.slices) s.rotation.x = 0;
  // The climb: a slice that is on its way up lifts and rocks from side to side.
  if (S.climb > 0 && S.climb < 1) {
    for (let i = 0; i < SLICES; i++) {
      const s = loaf.slices[i], u = clamp01((S.climb * (SLICES + 4) - (SLICES - 1 - i)) / 4);
      if (u <= 0 || u >= 1) continue;
      const up = Math.sin(u * Math.PI);
      s.position.y += 0.1 * up;
      s.rotation.x = 0.16 * up * Math.sin(u * 22);
    }
  }
  // The pick: the claw lifts one slice out of the row; it stands up and trembles.
  if (S.pick > 0) {
    const s = loaf.slices[MID];
    s.position.y += 0.24 * S.pick;
    s.rotation.z *= 1 - 0.85 * S.pick;
    s.rotation.x = 0.14 * S.pick * Math.sin(S.phase * 0.2);
  }
  // The pop: a jumping slice spins flat, as a coin does.
  if (S.pop > 0 && S.pop < 1) {
    for (let i = 0; i < SLICES; i++) {
      const s = loaf.slices[i], u = clamp01((S.pop * (SLICES + 3) - (SLICES - 1 - i)) / 3);
      if (u <= 0 || u >= 1) continue;
      s.position.y += Math.sin(u * Math.PI) * 0.34;
      s.rotation.y = Math.round(u * 12) / 12 * Math.PI * 4;
    }
  }
  // The float: with no weight the slices lift, spread and turn, each its own way.
  if (S.float > 0) {
    const f = smooth(clamp01(S.float));
    for (let i = 0; i < SLICES; i++) {
      const s = loaf.slices[i], q = Math.sin(i * 12.9898) * 43758.5453, rnd = q - Math.floor(q);
      s.position.y += f * (0.1 + 0.16 * rnd);
      s.position.x += f * s.userData.x0 * 0.45;
      s.position.z += f * (rnd - 0.5) * 0.1;
      s.rotation.x = f * ((rnd - 0.5) * 1.3 + 0.35 * Math.sin(S.phase * 0.03 + i));
      s.rotation.y = f * (0.5 - rnd) * 0.9;
    }
  } else for (const s of loaf.slices) s.rotation.y = 0;
  // The flip: the middle slice lifts and turns end for end.
  if (S.flip > 0) { const s = loaf.slices[MIDF]; s.rotation.y = smooth(clamp01(S.flip)) * Math.PI; s.position.y += Math.sin(clamp01(S.flip) * Math.PI) * 0.16; }
  // The wave: each slice hops in turn, twice along the loaf.
  if (S.wave > 0 && S.wave < 1) {
    for (let i = 0; i < SLICES; i++) {
      const s = loaf.slices[i], t = S.wave * 3.4 - (i / (SLICES - 1)) * 1.4;
      const hop = (t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0) + (t > 1 && t < 2 ? Math.sin((t - 1) * Math.PI) : 0);
      s.position.y += 0.085 * hop;
      s.rotation.x = 0.3 * hop * (i % 2 ? 1 : -1);
    }
  }
  // A hot loaf glows; the glow surges before it erupts.
  const pulse = 1 + 1.6 * S.surge + 0.25 * S.surge * Math.sin(S.phase * 0.9);
  for (const m of loaf.glow) m.emissiveIntensity = loaf.glowBase * pulse;
  heatLamp.intensity = BREAD.hot && S.loafOn > 0 ? 0.9 * pulse : 0;
  heatLamp.position.set(g.position.x, g.position.y + 0.3, g.position.z + 0.1);
  machine.bladeMat.emissive.setRGB(S.heat * 1.4, S.heat * 0.28, S.heat * 0.03);
  // The seams light in a sweep along the loaf.
  for (let b = 0; b < loaf.seams.length; b++) {
    // One seam alone lights for a single-stroke cut.
    const lit = S.one ? (b === MID - 1 ? clamp01(S.seam * 3) : 0) : clamp01(S.seam * (loaf.seams.length + 1) - b);
    const o = 0.8 * lit * S.glow, seam = loaf.seams[b];
    seam.visible = o > 0.003;
    seam.material.opacity = o;
  }
  bag.position.set(BAG_X + S.bagX, TOP + S.bagY, BAG_Z);
  poseFlock();
  // The anime scene has no room: no board and no counter, only the machine on flat colour.
  // The saucer scene: night, the field, a dim cold lamp, and the saucer's green glow.
  const night = ufoStays() && !voidOn, space = orbitOn() && !voidOn;
  // The orbit scene is space: no room, a dim fill, and the planet rising behind the machine.
  planetMesh.visible = space;
  // It stands behind the machine as the cut's slow shot sees it.
  if (space) planetMesh.position.set(-9, -12.5 + 9 * smooth(clamp01(S.planet)), -20);
  const level = bitOn() && !voidOn;
  if (boardMesh) { const room = !voidOn && !animeOn() && !night && !space && !level; counter.visible = room; boardMesh.visible = room; fieldMesh.visible = night; brickMesh.visible = level; }
  if (keyLight) { keyLight.intensity = night ? 1.0 : 3.1; hemiLight.intensity = night ? 0.22 : space ? 0.12 : level ? 0.8 : 0.5; }
  // The 8-bit coin pops over the bag.
  coinMesh.visible = S.coin > 0 && S.coin < 1;
  if (coinMesh.visible) { coinMesh.position.set(BAG_X, TOP + 0.3 + 0.18 * Math.sin(S.coin * Math.PI), BAG_Z); coinMesh.rotation.y = S.coin * 14; }
  if (ufoGlow) { ufoGlow.intensity = night && S.ufoOn ? 1.4 + 1.4 * S.beam : 0; if (S.ufoOn) ufoGlow.position.copy(UFO_AT).setY(UFO_AT.y - 0.25); }
  // The scan line sweeps the loaf in the saucer's cut.
  scanMesh.visible = night && S.mode === 'loaded' && S.beam > 0.3;
  if (scanMesh.visible) scanMesh.position.set(Math.sin(S.phase * 0.05) * 0.34, TOP + 0.13, loaf.group.position.z);
  // The hook hangs over the loaf on its chain while the loaf comes down.
  hookSet.visible = S.hookOn > 0;
  if (hookSet.visible) hookSet.position.set(loaf.group.position.x, loaf.group.position.y + LOAF_H + 0.035 + S.hookOn * 0, loaf.group.position.z);
  // The mushrooms on the slices grow with S.sprout, one slice after the other.
  loaf.sprouts.forEach((m, i) => m.scale.setScalar(Math.max(0.001, m.userData.size * smooth(clamp01(S.sprout * 1.8 - (i / SLICES) * 0.8)))));
  // The key turns a quarter at each tick. The cuckoo rides its stick up out of the slices.
  if (loaf.key) loaf.key.rotation.x = Math.floor(S.phase * 0.045) * Math.PI / 4;
  works.bird.visible = S.cuckoo > 0.001;
  if (works.bird.visible) { works.bird.position.set(0.13, TOP + 0.02 + 0.34 * S.cuckoo, loaf.group.position.z); works.bird.rotation.x = Math.sin(S.phase * 0.2) * 0.25 * S.cuckoo; }
  // The switch rocks to its side; its lamp and the green button glow when the power is on.
  machine.power.rocker.rotation.z = power.on ? -0.2 : 0.2;
  machine.power.mat.emissiveIntensity = power.on ? 1.6 : 0;
  machine.green.mat.emissiveIntensity = power.on ? (S.auto ? 1.5 : 0.5) : 0;
  machine.red.mat.emissiveIntensity = S.stop ? 1.8 : 0;
  machine.green.cap.position.z = machine.green.z - 0.01 * power.pressG;
  machine.red.cap.position.z = machine.red.z - 0.01 * power.pressR;
  // The saucer hovers with a wobble; its beam reaches from the hull down to the deck.
  ufo.visible = S.ufoOn;
  beamMesh.visible = S.ufoOn && S.beam > 0.01;
  if (S.ufoOn) {
    ufo.position.copy(UFO_AT);
    ufo.position.y += Math.sin(S.phase * 0.11) * 0.02;
    ufo.rotation.set(Math.sin(S.phase * 0.07) * 0.08 + UFO_TILT, S.phase * 0.09, Math.sin(S.phase * 0.05) * 0.06);
    const drop = Math.max(0.05, ufo.position.y - 0.07 - TOP);
    beamMesh.scale.set(1, drop * S.beam, 1);
    beamMesh.position.set(ufo.position.x, ufo.position.y - 0.07 - drop * S.beam / 2, ufo.position.z);
    beamMesh.material.opacity = 0.22 + 0.06 * Math.sin(S.phase * 0.5);
  }
  // The tumbleweed rolls across the counter in front of the standoff, in small hops.
  weed.visible = S.weed > 0 && S.weed < 1;
  if (weed.visible) {
    weed.position.set(-2.2 + 4.6 * S.weed, 0.075 + Math.abs(Math.sin(S.weed * Math.PI * 6)) * 0.09 * (1 - 0.5 * S.weed), 2.0);
    weed.rotation.z = -S.weed * 22;
  }
  // The drawer slides out toward the front.
  tray.group.position.z = 0.503 + 0.33 * S.tray;
  setCam();
  // A grain keeps its true size at any lens.
  tray.uniforms.uScale.value = renderer.getDrawingBufferSize(SIZE2).y / (2 * Math.tan(camera.fov * Math.PI / 360));
  poseEyes();
  // The clip comes down onto the folded mouth from above.
  clip.visible = S.clip > 0.001;
  clip.position.y = 0.075 + 0.34 * (1 - clamp01(S.clip));
}

/* ---------- steps ---------- */
function step(dt: number) {
  let lively = false;
  for (let i = tweens.length - 1; i >= 0; i--) {
    const t = tweens[i];
    t.t += dt / t.dur;
    t.fn(t.ease(clamp01(t.t)));
    if (t.t >= 1) { tweens.splice(i, 1); t.done(); }
    lively = true;
  }
  // A free lever springs back up.
  const a0 = (step as StepFn).a ?? S.a;
  if (((!grab.lever && !S.auto) || S.kick) && S.a > 0) {
    S.a += (0 - S.a) * Math.min(1, dt * 7);
    if (S.a < 0.002) S.a = 0;
    lively = true;
  }
  const v = dt > 0 ? (S.a - a0) / dt : 0;
  (step as StepFn).a = S.a;
  // The kick ends when the lever is back up.
  if (S.kick && S.a < 0.03) S.kick = false;
  if (S.mode === 'loaded' && S.a > S.p && !S.kick) {
    const cap = BREAD.gates?.[S.gate] ?? 1, np = Math.min(S.a, cap), dp = np - S.p;
    S.p = np;
    if (np >= cap && cap < 0.9) jam();
    // The loaf meets the blades for this part of the travel.
    if (S.p > BREAD.bite[0] && S.p < BREAD.bite[1]) {
      (step as StepFn).owed = ((step as StepFn).owed || 0) + dp * (frozen ? 70 : 230);
      // A hot loaf sheds embers in place of crumbs, and heats the blades.
      while ((step as StepFn).owed! >= 1) { if (BREAD.hot) { if (Math.random() < 0.3) spawnSparks(1, 1); } else if (BREAD.sparky) { if (Math.random() < 0.5) spawnSparks(1); } else if (!BREAD.ghost && !(BREAD.spongy && S.gate === 0)) spawnCrumb(); (step as StepFn).owed!--; }
      if (BREAD.hot) S.heat = Math.min(1, S.heat + dp * 2.4);
    }
    // The loaf is clear of the blades here; the last part runs alone.
    if (S.p >= 0.9) fanOut();
  }
  const inLoaf = S.mode === 'loaded' && S.p > BREAD.bite[0] && S.p < BREAD.bite[1];
  // rev: the blades wake on their own, before the loaf lands.
  const want = Math.max(S.rev, S.spin, v > 0.02 ? Math.min(1, v * 1.4) * (inLoaf ? 1 : 0.4) : 0);
  S.buzz += (want - S.buzz) * Math.min(1, dt * (want > S.buzz ? 30 : 7));
  if (S.buzz < 0.004) S.buzz = 0;
  S.phase += dt * Math.PI * 2 * (frozen ? 6 : 13);
  // Crumbs fall in slow motion in the cut shots.
  // A freeze frame holds the crumbs and sparks in the air.
  const slow = S.freeze ? 0 : 1;
  stepCrumbs((cam.shot === 'wide' ? dt : dt * 0.3) * slow);
  stepSparks((cam.shot === 'wide' ? dt : dt * 0.45) * slow);
  // The stare-down clock runs while the lever comes down toward the loaf.
  if (S.mode === 'loaded' && (grab.lever || S.auto) && S.a > 0.04 && S.p < BREAD.cutsAt[0]) S.stareT += dt; else if (S.a < 0.02) S.stareT = 0;
  tray.step(dt);
  // The streaks rush past in a fly take.
  if (backdrop.visible) backdrop.material.map!.offset.x -= dt * (SHOTS[cam.shot]?.scroll ?? (backdrop.material.map === starMap ? 0.012 : 3.2));
  if (stepWorks(dt)) lively = true;
  // The flock flaps for as long as it shows.
  if (S.flock) { flock.t += dt; lively = true; }
  // A heavy loaf shakes the frame as it lands in the cradle.
  if (BREAD.heavy && S.mode === 'loaded' && (step as StepFn).modeWas !== 'loaded') S.jolt = Math.max(S.jolt, 0.9);
  (step as StepFn).modeWas = S.mode;
  // The manga cut flashes white each time the wires bite a third deeper.
  if (cam.shot === 'manga' || cam.shot === 'sideScroll') { const b = Math.floor(S.p * 4); if (b > ((step as StepFn).bite ?? 9) && b < 4) S.white = 1; (step as StepFn).bite = b; } else (step as StepFn).bite = 9;
  if (S.white > 0) { S.white *= Math.exp(-dt * 10); if (S.white < 0.02) S.white = 0; lively = true; }
  // In the orbit scene the planet rises as the cut goes on.
  if (orbitOn() && S.mode === 'loaded') S.planet = Math.max(S.planet, S.p);
  // In the saucer scene the beam is on while the lever moves.
  if (ufoStays() && S.mode === 'loaded') { S.beam += ((S.a > 0.04 ? 1 : 0) - S.beam) * Math.min(1, dt * 6); if (S.beam > 0.005 && S.beam < 0.995) lively = true; }
  // A wobble dies away in about two seconds.
  if (S.wob > 0) { S.wob *= Math.exp(-dt * 1.6); if (S.wob < 0.02) S.wob = 0; lively = true; }
  if (S.jolt > 0) { S.jolt *= Math.exp(-dt * 7); if (S.jolt < 0.01) S.jolt = 0; lively = true; }
  // Hot blades cool over a few seconds.
  if (S.heat > 0 && !inLoaf) { S.heat = Math.max(0, S.heat - dt * 0.3); lively = true; }
  // Each slab that lands jolts the frame and throws a few crumbs.
  if (S.hard && S.mode === 'cut') {
    const landed = Math.floor(clamp01(S.fan) * (SLICES + 1));
    if (landed > S.landed) {
      S.landed = landed; S.jolt = Math.max(S.jolt, 0.6);
      for (let i = 0; i < 4; i++) spawnCrumb(loaf.group.position.z, 1.3);
    }
  }
  writeCrumbs();
  const shot = wantShot();
  // A freeze frame holds the camera too.
  if (!S.freeze) cam.t += dt;
  if (shot !== cam.shot) {
    if (cam.shot === 'wide' || shot === 'wide' || cam.t >= HOLD) cutTo(shot);
    lively = true;
  }
  if (cam.shot !== 'wide' && (cam.t < DRIFT || trait('move'))) lively = true;
  return lively || tray.live() > 0 || S.buzz > 0 || crumbs.air > 0 || sparks.live > 0 || S.kick || !!grab.kind;
}

let FIN: Record<string, FinishFn> | null = null;
async function fanOut() {
  const ep = epoch;
  S.mode = 'cut';
  // The review of a cutting cut stops here and keeps its shot.
  if (DEV.stopAt === 'after') { DEV.at = 'after'; S.take = cam.shot; return; }
  S.hard = false; S.bloom = false; S.one = false; S.slashW = 1; S.split = 0; S.blast = 0; S.surge = 0; S.eyes = 0; S.lid = 0; S.look = 0; S.wave = 0; S.toast = 0; S.stack = 0; S.teeter = 0; S.slump = 0; S.blocks = 0; S.glide = 0; S.drift = 0; S.flip = 0;
  const g = loaf.group, z0 = g.position.z;
  g.position.set(0, TOP, z0);
  const z1 = Z0 + TRAVEL + 0.04;
  // Each bread names its own finish; the plain one serves when cuts are off.
  const finish = cuts && !frozen ? trait('finish') : 'plain';
  // The finishes live in finishes.js. They get what they may touch, once, on first use.
  FIN ??= makeFinishes({
    get epoch() { return epoch; }, get loaf() { return loaf; }, get BREAD() { return BREAD; }, get frozen() { return frozen; }, get cuts() { return cuts; },
    UFO_AT, ufoHigh, ufoStays, AIR_PUFF, BIRDS, CARD_CLEAR, CARD_RED, CARD_SLICED, CARD_WHITE, CLAW_AT, FEATHER, ICE_CHIP, PAIRS, POP_SCRAP, S, SLICES, SPORE, TOP, UFO_FAR, V, WATER, arr, clamp01, countCard, dropWorks, flock, flyUfo, freezeCard, hideCard, inn, io, jet, markTwinkle, out, puffAt, pullWorks, pyro, rainConfetti, smooth, spawnCrumb, spawnSparks, throwWorks, trait, tween, ufoHover,
  });
  await (FIN[finish] || FIN.plain)(g, z0, z1, ep);
  if (ep !== epoch) return;
  S.p = 1;
  S.mode = 'fanned';
  hover();
  // The fan shot holds a beat, then the wide shot returns.
  S.hold = 1;
  await tween(0.9, k => { if (ep === epoch) S.hold = 1 - k; });
}

/* ---------- screen effects ---------- */
// Speed lines hold for a few frames, as drawn animation does.
let fxDirty = false;
function drawFx(now: number) {
  const manga = cam.shot === 'manga';
  const on = manga || S.white > 0.01 || S.lines > 0.01 || S.dark > 0.01 || S.slash > 0 || S.tw > 0 || S.flashes > 0;
  if (!on && !fxDirty) return;
  const w = fxCanvas.width, h = fxCanvas.height, g = fxCtx;
  g.clearRect(0, 0, w, h);
  fxDirty = on;
  if (!on) return;
  if (S.dark > 0.01) { g.fillStyle = `rgba(6, 4, 2, ${0.62 * S.dark})`; g.fillRect(0, 0, w, h); }
  // The manga gutters: two thick black bands, slanted, over the panel joins.
  if (manga) {
    g.fillStyle = '#060504';
    for (const [u, lean] of [[1 / 3, 0.035], [2 / 3, -0.035]]) {
      const x = u * w, gw = w * 0.018, d = lean * w;
      g.beginPath(); g.moveTo(x - gw + d, 0); g.lineTo(x + gw + d, 0); g.lineTo(x + gw - d, h); g.lineTo(x - gw - d, h); g.closePath(); g.fill();
    }
  }
  if (S.white > 0.01) { g.fillStyle = `rgba(255, 255, 255, ${0.85 * S.white})`; g.fillRect(0, 0, w, h); }
  if (S.lines > 0.01) {
    // One seed per 90 ms: the lines jump, then hold.
    let seed = 1 + Math.floor(now / 90) * 7919 % 2147483646;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const cx = w / 2, cy = h / 2, far = Math.hypot(w, h);
    // The lines stay outside an oval round the subject.
    const rx = w * 0.4, ry = Math.min(h * 0.4, w * 0.19);
    for (let i = 0; i < 64; i++) {
      const a = r() * Math.PI * 2, width = 0.004 + r() * 0.016, reach = 1 + r() * 0.5;
      const c = Math.cos(a), s = Math.sin(a), ink = r() < 0.6;
      g.fillStyle = ink ? `rgba(8, 5, 2, ${0.55 * S.lines})` : `rgba(255, 244, 222, ${0.3 * S.lines})`;
      g.beginPath();
      g.moveTo(cx + c * rx * reach, cy + s * ry * reach);
      g.lineTo(cx + Math.cos(a - width) * far, cy + Math.sin(a - width) * far);
      g.lineTo(cx + Math.cos(a + width) * far, cy + Math.sin(a + width) * far);
      g.fill();
    }
  }
  if (S.flashes > 0) {
    // Cameras in the dark: a few small flashes, in new places every 90 ms.
    let seed = 7 + Math.floor(now / 90) * 104729 % 2147483646;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const box = Math.max(0, (h - w / 2.39) / 2), count = Math.round(5 * S.flashes);
    g.fillStyle = 'rgba(255, 252, 240, 0.9)';
    for (let i = 0; i < count; i++) {
      const x = r() * w, y = box + r() * (h - 2 * box) * 0.55, a = h * (0.006 + r() * 0.012);
      g.beginPath(); g.moveTo(x - a * 2.2, y); g.lineTo(x, y - a * 0.35); g.lineTo(x + a * 2.2, y); g.lineTo(x, y + a * 0.35); g.fill();
      g.beginPath(); g.moveTo(x, y - a * 2.2); g.lineTo(x - a * 0.35, y); g.lineTo(x, y + a * 2.2); g.lineTo(x + a * 0.35, y); g.fill();
    }
  }
  if (S.tw > 0) {
    // The twinkle: a four-point star that opens and shuts, with a hot core.
    const k = Math.sin(clamp01(S.tw) * Math.PI), x = S.twX * w, y = S.twY * h, len = h * 0.16 * k, thin = Math.max(1, h * 0.006 * k);
    g.save();
    g.translate(x, y); g.rotate(0.2 + S.tw * 0.9);
    g.fillStyle = `rgba(255, 252, 240, ${0.95 * k})`;
    for (let q = 0; q < 4; q++) {
      const far = q % 2 ? len * 0.55 : len;
      g.beginPath(); g.moveTo(0, -thin); g.lineTo(far, 0); g.lineTo(0, thin); g.fill();
      g.rotate(Math.PI / 2);
    }
    g.rotate(Math.PI / 4);
    for (let q = 0; q < 4; q++) { g.beginPath(); g.moveTo(0, -thin * 0.7); g.lineTo(len * 0.28, 0); g.lineTo(0, thin * 0.7); g.fill(); g.rotate(Math.PI / 2); }
    g.beginPath(); g.arc(0, 0, thin * 2.2, 0, 6.3); g.fill();
    g.restore();
  }
  if (S.slash > 0) {
    // One tapered stroke, corner to corner of the film frame; it thins as it fades.
    const k = S.slash, box = Math.max(0, (h - w / 2.39) / 2);
    const x0 = w * 0.04, y0 = h - box - (h - 2 * box) * 0.18, x1 = w * 0.96, y1 = box + (h - 2 * box) * 0.2;
    const head = Math.min(1, k * 3.2), tail = clamp01(k * 3.2 - 1.6) * 0.6;
    const ax = x0 + (x1 - x0) * tail, ay = y0 + (y1 - y0) * tail, bx = x0 + (x1 - x0) * head, by = y0 + (y1 - y0) * head;
    const t = (1 - k) * h * 0.012 * S.slashW, nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny) || 1;
    g.fillStyle = `rgba(255, 250, 238, ${Math.min(1, (1 - k) * 1.6)})`;
    g.beginPath();
    g.moveTo(ax, ay);
    g.lineTo((ax + bx) / 2 + nx / nl * t, (ay + by) / 2 + ny / nl * t);
    g.lineTo(bx, by);
    g.lineTo((ax + bx) / 2 - nx / nl * t, (ay + by) / 2 - ny / nl * t);
    g.fill();
  }
}

const PAIRS = Math.ceil(SLICES / 2), MIDF = Math.floor(SLICES / 2);
function drawCut(list: string[], last: string, force: string) {
  if (force && (list.includes(force) || OWN_TO_BAG.includes(force) || OWN_IN_BAG.includes(force))) return force;
  let v = last;
  while (v === last) v = list[Math.floor(Math.random() * list.length)];
  return v;
}

async function bagIt() {
  if (S.mode !== 'fanned') return;
  const ep = epoch;
  S.mode = 'bagging';
  bagCut.step = '';
  hover();
  const g = loaf.group, from = g.position.clone();
  // gone: the saucer took the bag, so it does not leave by hand.
  let gone = false;
  const split0 = S.split;
  const eyes0 = S.eyes;
  await tween(0.35, k => { S.fan = 1 - k; S.split = split0 * (1 - k); S.eyes = eyes0 * (1 - k); });
  if (ep !== epoch) return;
  // S.lead: the loaf's front end, in the bag's own x. The paper follows it.
  const slideTo = (k: number) => { g.position.x = from.x + (BAG_X - 0.06 - from.x) * k; g.position.z = from.z + (BAG_Z - from.z) * k; S.lead = g.position.x - LOAF_LEN / 2 - BAG_X; shapeBag(); };
  if (!cuts || frozen) {
    // The plain bagging: one wide shot.
    await tween(0.8, slideTo);
    if (ep !== epoch) return;
    await tween(0.32, k => { S.pinch = k; shapeBag(); }, out);
    if (ep !== epoch) return;
    await tween(0.22, k => { S.clip = k; }, out);
    if (ep !== epoch) return;
  } else {
    // The transport is a cut (Tom, 2026-11-30). First the camera runs beside the loaf along the chute.
    // A special with the full treatment brings its own before bag cut, unless Dev names one.
    bagCut.step = 'to';
    S.take = bagCut.to = !bagCut.forceTo && trait('toBag') ? trait('toBag') : drawCut(TO_BAG, bagCut.to, bagCut.forceTo);
    if (S.take === 'jump') {
      // The jump: two hops along the chute to the bag, moving in steps, as a sprite does.
      S.take = 'jumpSide';
      await tween(1.3, k => { const u = Math.round(k * 12) / 12; slideTo(0.62 * u); g.position.y = TOP + Math.abs(Math.sin(u * Math.PI * 2)) * 0.26; }, v => v);
      g.position.y = TOP; S.jolt = 0.3;
      if (ep !== epoch) return;
    } else if (S.take === 'bagDock') {
      // Bag docking: the bag drifts in from far off, turning, squares up to the chute, and the loaf docks into it.
      const bx = -1.7, by = 0.9;
      await tween(1.7, k => { const e = io(k); S.bagX = bx * (1 - e); S.bagY = by * (1 - e); bag.rotation.set(0.6 * (1 - e), 0.9 * (1 - e), 0.4 * (1 - e)); }, v => v);
      bag.rotation.set(0, 0, 0); S.bagX = 0; S.bagY = 0;
      if (ep !== epoch) return;
      await tween(1.3, k => slideTo(0.62 * k), io);
      if (ep !== epoch) return;
    } else if (S.take === 'beamCarry') {
      // The beam carry: the saucer comes over, and the loaf floats to the bag in its beam, turning slowly.
      const had = S.ufoOn;
      S.ufoOn = true; S.beam = 1;
      await tween(1.7, k => {
        slideTo(0.62 * io(k));
        g.position.y = TOP + Math.sin(k * Math.PI) * 0.3;
        g.rotation.set(0, Math.sin(k * Math.PI) * 0.6, 0);
        UFO_AT.set(g.position.x, TOP + 1.3, g.position.z);
      }, v => v);
      g.rotation.set(0, 0, 0); g.position.y = TOP; S.beam = 0;
      if (!had && !ufoStays()) S.ufoOn = false;
      if (ep !== epoch) return;
    } else if (S.take === 'dash') {
      // The dash: two frames and it is there; the shutter smears it, speed lines burst.
      S.lines = 1;
      await tween(0.09, k => slideTo(0.62 * k), v => v);
      if (ep !== epoch) return;
      S.jolt = 0.6;
      await tween(0.7, k => { S.lines = 1 - k; });
      S.lines = 0;
    } else if (S.take === 'held') {
      // The held frame: halfway down the slide stops; the picture and its grain hold, a little bleached.
      await tween(0.75, k => slideTo(0.31 * k), v => v * (2 - v));
      if (ep !== epoch) return;
      S.freeze = true; S.mono = 0.3; S.jolt = 0.25;
      await tween(0.8, () => {});
      S.freeze = false; S.mono = 0;
      if (ep !== epoch) return;
      await tween(0.75, k => slideTo(0.31 + 0.31 * k), v => v * v);
    } else await tween(1.5, k => slideTo(0.62 * k), io);
    if (ep !== epoch) return;
    // Then the loaf fills the bag. From inside, it comes at the lens and shuts out the light.
    bagCut.step = 'in';
    if (DEV.stopAt === 'in') return;
    const into = bagCut.into = !bagCut.forceIn && trait('inBag') ? trait('inBag') : drawCut(IN_BAG, bagCut.into, bagCut.forceIn);
    // The item get keeps the flat side-on view.
    S.take = into === 'itemGet' ? 'jumpSide' : into;
    // The final blow: the bag goes black against the red sky.
    if (into === 'finalBlow') bagKit.ink(1);
    // Some in-bag cuts bring their own effect: crumbs ahead, a dimming, see-through paper, a glow.
    if (into === 'crumbsFirst') puffAt(-1.08, TOP + 0.2, BAG_Z, 40, 0.5, null, 0.1, 1.4);
    if (into === 'backlit') bagKit.glow(1);
    await tween(1.0, k => {
      slideTo(0.62 + 0.24 * k);
      if (into === 'lastLight') S.dark = 0.9 * k * k;
      if (into === 'xray') bagKit.see(Math.sin(Math.min(1, k * 1.3) * Math.PI));
    }, out);
    bagKit.see(0);
    if (ep !== epoch) { S.dark = 0; bagKit.glow(0); return; }
    // The breath: the bag puffs out once and settles.
    await tween(0.35, k => { if (into === 'breath') { const b = Math.sin(k * Math.PI); bag.scale.set(1, 1 + 0.09 * b, 1 + 0.12 * b); } });
    bag.scale.set(1, 1, 1); S.dark = 0; bagKit.glow(0);
    if (ep !== epoch) return;
    // The item get: the bag blinks three times and a coin pops out over it.
    if (into === 'itemGet') {
      for (let i = 0; i < 6; i++) { bag.visible = i % 2 === 1; await tween(0.08, () => {}); if (ep !== epoch) { bag.visible = true; return; } }
      bag.visible = true;
      await tween(0.6, k => { S.coin = k; }, v => v);
      S.coin = 0;
      if (ep !== epoch) return;
    }
    // The seal: the mouth shuts like a hatch, with a puff of frozen air.
    if (into === 'seal') {
      puffAt(-0.48, TOP + 0.15, BAG_Z, 36, 0.5, FROST, 0.12, 1.2);
      await tween(0.3, k => { S.pinch = k; shapeBag(); }, out);
      if (ep !== epoch) return;
      await tween(0.5, () => {});
      if (ep !== epoch) return;
    }
    // The anime bag gets its card: BREAD BAGGED, in the same stencil.
    if (into === 'finalBlow') {
      // A light grade keeps the red sky red behind the black bag.
      const ok = await freezeCard(CARD_BAGGED, 1.5, ep, '', 0.3);
      bagKit.ink(0);
      if (!ok) return;
    }
    // The last of the slide happens out of sight, under the cut.
    slideTo(1);
    bagCut.step = 'wrap';
    if (DEV.stopAt === 'wrap') return;
    if (trait('wrap') === 'bagGet') {
      // Bag get: the mouth folds in steps, and the card says what was won.
      S.take = 'jumpSide';
      await tween(0.4, k => { S.pinch = Math.round(k * 4) / 4; shapeBag(); }, v => v);
      if (ep !== epoch) return;
      if (!(await freezeCard(CARD_BAGGET, 1.5, ep, 'pixel', 0))) return;
      S.take = '';
    } else if (trait('wrap') === 'clampDrift') {
      // The clamp: the clip locks on like a docking clamp.
      S.take = 'clip2';
      if (S.pinch < 1) await tween(0.3, k => { S.pinch = Math.max(S.pinch, k); shapeBag(); });
      if (ep !== epoch) return;
      await tween(0.25, k => { S.clip = Math.max(0.002, k * k); }, v => v);
      if (ep !== epoch) return;
      S.clip = 1; S.jolt = 0.5;
      await tween(0.6, () => {});
      if (ep !== epoch) return;
      // Then the bag drifts away into the stars, turning, smaller and smaller.
      S.take = ''; S.loafOn = 0;
      await tween(3.2, k => { const e = k * k; S.bagX = -5 * e; S.bagY = 2.4 * e; bag.rotation.set(k * 1.1, k * 1.7, k * 0.5); }, v => v);
      if (ep !== epoch) return;
      bag.rotation.set(0, 0, 0); gone = true;
    } else if (trait('wrap') === 'beamUp') {
      // The saucer takes the bag: it comes over the bag, the mouth folds, and the bag rises into it.
      S.take = 'bagLift'; S.ufoOn = true;
      const over = new THREE.Vector3(BAG_X, TOP + 1.35, BAG_Z);
      await flyUfo(0.6, UFO_AT.clone(), over);
      if (ep !== epoch) return;
      await tween(0.35, k => { S.pinch = k; shapeBag(); S.beam = k; });
      if (ep !== epoch) return;
      S.loafOn = 0;
      await tween(1.4, k => { S.bagY = 0.98 * io(k); bag.scale.setScalar(1 - 0.92 * smooth(clamp01((k - 0.65) / 0.35))); }, v => v);
      if (ep !== epoch) return;
      S.beam = 0; bag.visible = false;
      // It leaves fast; a twinkle marks where it went.
      await flyUfo(0.45, over, UFO_FAR, inn);
      if (ep !== epoch) return;
      S.ufoOn = false;
      markTwinkle(UFO_FAR);
      await tween(0.45, k => { S.tw = k; }, v => v);
      if (ep !== epoch) return;
      S.tw = 0; bag.scale.set(1, 1, 1); bag.visible = true; gone = true;
      S.take = '';
    } else {
    // The wrap is a cut: close on the mouth as the paper folds shut, slowly.
    S.take = 'clip';
    await tween(1.1, k => { S.pinch = k; shapeBag(); }, io);
    if (ep !== epoch) return;
    await tween(0.3, () => {});
    if (ep !== epoch) return;
    // The clip is a cut: tighter still. It drops on, the frame jolts, and it twinkles.
    S.take = 'clip2';
    await tween(0.5, () => {});
    if (ep !== epoch) return;
    await tween(0.2, k => { S.clip = Math.max(0.002, k * k); }, v => v);
    if (ep !== epoch) return;
    S.clip = 1; S.jolt = 0.4;
    if (trait('wrap') === 'impact') {
      // The impact frame: two pictures in hard black and white, and a white flash.
      S.mono = 1; S.white = 0.9; S.jolt = 1;
      await tween(0.09, () => {});
      S.mono = 0;
      if (ep !== epoch) return;
    }
    markTwinkle(V.set(BAG_X + 0.485, TOP + 0.09, BAG_Z));
    await tween(0.45, k => { S.tw = k; }, v => v);
    if (ep !== epoch) return;
    S.tw = 0;
    await tween(0.6, () => {});
    if (ep !== epoch) return;
    S.take = '';
    }
  }
  if (!gone) {
    // The closed bag hides the loaf.
    S.loafOn = 0;
    await tween(0.25, () => {});
    if (ep !== epoch) return;
    // The bag lifts off the shelf and leaves, as if carried.
    await tween(0.8, k => { S.bagY = 0.9 * k * k; S.bagX = -2.4 * k * k * k; crumbs.sweep = 1 - k; }, v => v);
    if (ep !== epoch) return;
  }
  bagCut.step = 'done';
  if (DEV.stopAt === 'done') return;
  S.pinch = 0; S.clip = 0; S.lead = Infinity; S.p = 0; S.bagX = 0; S.gate = 0; S.hard = false; S.bloom = false; S.split = 0; S.blast = 0; S.surge = 0; S.eyes = 0; S.special = '';
  // The next bread type takes its turn.
  breadAt = (breadAt + 1) % ORDER.length;
  BREAD = BREADS[ORDER[breadAt]];
  clearWorks();
  S.sprout = 0; S.flip = 0; S.planet = 0; bag.rotation.set(0, 0, 0);
  // A loaf that a cut left flat or small gets its size back.
  arr.sx = arr.sy = arr.sz = 1;
  loaf.group.visible = false;
  loaf = loaves[ORDER[breadAt]];
  ui.choice?.set(ORDER[breadAt]);
  clearCrumbs();
  shapeBag();
  // A new bag drops onto the shelf, then a fresh loaf slides in.
  await tween(0.5, k => { S.bagY = 1.6 * (1 - k); }, out);
  if (ep !== epoch) return;
  // The new loaf arrives in one of thirty ways.
  if (!(await arrive(ep))) return;
  S.mode = 'rest';
  hover();
}

// The loaf hops from where it is into the cradle.
// Where the loaf is on the film frame, 0 to 1 each way: the twinkle sits there.
function markTwinkle(point: THREE.Vector3) {
  V.copy(point).project(camera);
  // The film bars crop a cut shot, so the mark stays inside them. The wide shot has no bars.
  const band = cam.shot === 'wide' ? 0.46 : 0.5 * Math.min(1, (W / 2.39) / H) - 0.04;
  S.twX = THREE.MathUtils.clamp(V.x * 0.5 + 0.5, 0.06, 0.94);
  S.twY = THREE.MathUtils.clamp(0.5 - V.y * 0.5, 0.5 - band, 0.5 + band);
}
// The fly-in (Tom, 2026-11-29): the loaf flies along the lines, spins, leaves up the sky in a twinkle;
// the blades wake; a second twinkle, and the loaf comes down from it into the cradle.
async function flyIn() {
  const ep = epoch;
  S.mode = 'placing';
  const g = loaf.group;
  g.rotation.order = 'ZYX';
  setVoid(true);
  for (const [take, sec] of [['fly1', 0.7], ['fly2', 0.7], ['fly3', 0.75]] as [string, number][]) {
    S.take = take;
    await tween(sec, () => {});
    if (ep !== epoch) return;
  }
  // The launch, then the twinkle where the loaf went.
  S.take = 'fly4'; S.up = 0;
  await tween(0.6, k => { S.up = k; }, v => v);
  if (ep !== epoch) return;
  markTwinkle(g.position);
  S.loafOn = 0;
  await tween(0.45, k => { S.tw = k; }, v => v);
  if (ep !== epoch) return;
  S.tw = 0; S.up = 0;
  // The blades wake.
  setVoid(false);
  g.rotation.set(0, 0, 0);
  S.take = 'rev';
  await tween(0.9, k => { S.rev = k; });
  if (ep !== epoch) return;
  // The second twinkle, high in the dark over the machine.
  S.twX = 0.74; S.twY = 0.5 - 0.3 * Math.min(1, (W / 2.39) / H);
  await tween(0.45, k => { S.tw = k; }, v => v);
  if (ep !== epoch) return;
  S.tw = 0;
  // The trail: the camera chases the loaf in, and the lens widens to a fisheye.
  S.take = 'trail'; S.loafOn = 1; S.trail = 0; S.lines = 0.7;
  await tween(1.15, k => { S.trail = k * k; }, v => v);
  if (ep !== epoch) return;
  S.lines = 0; S.trail = 0;
  // The drop: the loaf comes down fast into the cradle, on from where the trail left it.
  S.take = 'slam';
  const to = new THREE.Vector3(0, TOP, loafZ(0));
  await tween(0.26, k => { const far = 1 - k * k; g.position.set(to.x - 0.05 * far, to.y + 0.95 * far, to.z - 0.78 * far); g.rotation.set(0, 0, 1.2 * far); }, v => v);
  if (ep !== epoch) return;
  g.position.copy(to); g.rotation.set(0, 0, 0);
  S.jolt = 1; S.rev = 0;
  for (let i = 0; i < 26; i++) spawnCrumb(to.z, 1.4);
  // Two beats of impact, then the freeze and the card.
  await tween(0.16, () => {});
  if (ep !== epoch) return;
  if (trait('cards') && !(await freezeCard(CARD_PLACED, 1.7, ep))) return;
  await tween(0.45, () => {});
  if (ep !== epoch) return;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// The orbit arrival: two slow takes among the stars, then the loaf docks with the machine.
async function orbitIn() {
  const ep = epoch;
  S.mode = 'placing';
  const g = loaf.group;
  g.rotation.order = 'ZYX';
  setVoid(true);
  S.take = 'sp1';
  await tween(2.4, () => {});
  if (ep !== epoch) return;
  S.take = 'sp2';
  await tween(2.0, () => {});
  if (ep !== epoch) return;
  // The machine waits alone among the stars.
  setVoid(true, true);
  S.take = 'dock'; S.dock = 0;
  await tween(3.4, k => { S.dock = k; }, v => v);
  if (ep !== epoch) return;
  g.position.set(0, TOP, loafZ(0)); g.rotation.set(0, 0, 0);
  S.jolt = 0.25;
  await tween(0.35, () => {});
  if (ep !== epoch) return;
  // The counter comes back with the wide shot.
  setVoid(false);
  S.take = ''; S.dock = 0;
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// The western arrival: the standoff, the stares, the twitch, the draw.
async function westernIn() {
  const ep = epoch;
  S.mode = 'placing';
  const g = loaf.group;
  // The cut hides the loaf's step to its mark: off to the side, clear of the machine's stare.
  g.position.set(1.28, 0, 0.9); g.rotation.set(0, 0, 0);
  S.take = 'duel';
  await tween(3.0, k => { S.weed = k; }, v => v);
  if (ep !== epoch) return;
  S.weed = 0;
  // The stares: each cut is shorter and closer than the last.
  for (const [take, sec] of [['eyesM', 1.1], ['eyesL', 1.1], ['eyesM2', 0.8], ['eyesL2', 0.8], ['eyesM2', 0.5], ['eyesL2', 0.5]] as [string, number][]) {
    S.take = take;
    await tween(sec, () => {});
    if (ep !== epoch) return;
  }
  // The knob twitches.
  S.take = 'knob'; S.auto = true;
  await tween(1.0, k => { S.a = 0.035 * Math.max(0, Math.sin(k * Math.PI * 5)) * (k > 0.25 ? 1 : 0); }, v => v);
  S.a = 0; S.auto = false;
  if (ep !== epoch) return;
  // The draw: back to the standoff, and the loaf is in the cradle before the eye can follow.
  S.take = 'duel';
  await tween(0.5, () => {});
  if (ep !== epoch) return;
  const from = g.position.clone(), to = new THREE.Vector3(0, TOP, loafZ(0));
  await tween(0.17, k => { g.position.lerpVectors(from, to, k); g.position.y += Math.sin(k * Math.PI) * 0.75; g.rotation.x = k * Math.PI * 2; }, v => v);
  if (ep !== epoch) return;
  g.position.copy(to); g.rotation.set(0, 0, 0);
  S.jolt = 1;
  for (let i = 0; i < 30; i++) spawnCrumb(to.z, 1.5);
  await tween(0.7, () => {});
  if (ep !== epoch) return;
  if (!(await freezeCard(CARD_WANTED, 2.0, ep, 'poster', 0))) return;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// The saucer arrival: it swoops in, lowers the loaf down its beam, and leaves in a twinkle.
async function ufoIn() {
  const ep = epoch;
  S.mode = 'placing';
  const g = loaf.group;
  g.rotation.order = 'ZYX';
  // The loaf is aboard: out of sight until the beam comes on.
  S.loafOn = 0;
  S.take = 'sky'; S.ufoOn = true; S.beam = 0;
  const over = ufoHover(loafZ(0));
  await flyUfo(1.8, UFO_FAR, over);
  if (ep !== epoch) return;
  await tween(0.6, () => {});
  if (ep !== epoch) return;
  S.take = 'beam';
  await tween(0.3, k => { S.beam = k; });
  if (ep !== epoch) return;
  S.loafOn = 1; S.ride = 0;
  await tween(2.8, k => { S.ride = k; }, v => v);
  if (ep !== epoch) return;
  S.ride = -1;
  g.position.set(0, TOP, loafZ(0)); g.rotation.set(0, 0, 0);
  S.jolt = 0.2; S.beam = 0;
  await tween(0.4, () => {});
  if (ep !== epoch) return;
  if (ufoStays()) {
    // In the saucer scene it rises and stays overhead, and the cut starts by itself.
    await flyUfo(0.8, over, ufoHigh());
    if (ep !== epoch) return;
  } else {
    // It leaves fast; a twinkle marks where it went.
    S.take = 'sky';
    await flyUfo(0.4, over, UFO_FAR, inn);
    if (ep !== epoch) return;
    S.ufoOn = false;
    markTwinkle(UFO_FAR);
    await tween(0.45, k => { S.tw = k; }, v => v);
    if (ep !== epoch) return;
    S.tw = 0;
  }
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
  // No hand on the lever: the beam pulls it.
  if (ufoStays()) { setPower(true); tween(0.4, () => {}).then(() => { if (ep === epoch && S.mode === 'loaded') autoPull(); }); }
}
// The 8-bit arrival: the loaf hops down a stair of blocks, under coins, into the cradle.
async function bitIn() {
  const ep = epoch;
  S.mode = 'placing';
  const g = loaf.group;
  S.take = 'bit'; S.hop = 0;
  await tween(0.7, () => {});
  if (ep !== epoch) return;
  // Four hops; the last is the long one, over the lever.
  for (let i = 0; i < 4; i++) {
    await tween(i === 3 ? 0.7 : 0.48, k => { S.hop = i + k; }, v => v);
    if (ep !== epoch) return;
    await tween(0.16, () => {});
    if (ep !== epoch) return;
  }
  S.hop = -1;
  g.position.set(0, TOP, loafZ(0)); g.rotation.set(0, 0, 0);
  S.jolt = 0.5;
  for (let i = 0; i < 20; i++) spawnCrumb(loafZ(0), 1.3);
  await tween(0.8, () => {});
  if (ep !== epoch) return;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// The claw arrival: it trundles in with the loaf, stops too hard, lowers in jerks, slips, lets go.
async function clawIn() {
  const ep = epoch;
  S.mode = 'placing';
  const g = loaf.group, z = loafZ(0), high = TOP + 1.3;
  g.rotation.order = 'ZYX';
  S.take = 'claw1'; S.clawOn = true; S.held = true; S.grip = 0; S.sag = 0; S.swing = 0.1;
  // It runs along its rail at one speed, then stops dead: the loaf swings wide.
  await tween(2.2, k => { CLAW_AT.set(3.0 - 3.0 * k, high, z); }, v => v);
  if (ep !== epoch) return;
  S.swing = 0.42;
  await tween(1.5, k => { S.swing = 0.42 * (1 - k) + 0.05; });
  if (ep !== epoch) return;
  // Down in three jerks.
  S.take = 'claw2';
  let y = high;
  for (const next of [TOP + 1.02, TOP + 0.8, TOP + 0.62]) {
    const from = y;
    await tween(0.3, k => { CLAW_AT.y = from + (next - from) * k; }, v => v);
    if (ep !== epoch) return;
    S.swing = 0.14;
    await tween(0.32, k => { S.swing = 0.14 * (1 - k) + 0.03; });
    if (ep !== epoch) return;
    y = next;
  }
  // The slip: the loaf drops a little in the prongs. A long moment.
  S.sag = 0.07; S.grip = 0.22; S.jolt = 0.35; S.swing = 0.1;
  await tween(0.9, () => {});
  if (ep !== epoch) return;
  // It lets go.
  S.grip = 1; S.held = false;
  const from = g.position.clone(), to = new THREE.Vector3(0, TOP, z);
  await tween(0.2, k => { g.position.lerpVectors(from, to, k * k); g.rotation.z *= 0.6; }, v => v);
  if (ep !== epoch) return;
  g.position.copy(to); g.rotation.set(0, 0, 0);
  S.jolt = 0.7;
  for (let i = 0; i < 24; i++) spawnCrumb(z, 1.4);
  await tween(0.45, () => {});
  if (ep !== epoch) return;
  await tween(0.6, k => { CLAW_AT.y = TOP + 0.62 + 2.4 * k * k; }, v => v);
  if (ep !== epoch) return;
  S.clawOn = false; S.sag = 0;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// The risen arrival: a grave on the counter by moonlight; the earth stirs; the loaf rises and glides home.
async function risenIn() {
  const ep = epoch;
  S.mode = 'placing';
  const g = loaf.group;
  g.rotation.order = 'ZYX';
  // The loaf lies under the mound.
  S.loafOn = 0; S.graveOn = true;
  S.take = 'grave';
  await tween(2.4, () => {});
  if (ep !== epoch) return;
  // The earth stirs: three small shocks, each stronger.
  S.take = 'mound';
  for (const kick of [0.5, 0.8, 1.2]) {
    S.jolt = 0.25 * kick;
    puffSoil(Math.round(10 * kick), kick);
    await tween(0.6, () => {});
    if (ep !== epoch) return;
  }
  // It rises.
  S.take = 'rise'; S.loafOn = 1; S.rise = 0.001;
  puffSoil(40, 1.5);
  await tween(3.4, k => { S.rise = Math.max(0.001, k); if (Math.random() < 0.25 * (1 - k)) puffSoil(1, 0.8); }, v => v);
  if (ep !== epoch) return;
  await tween(0.8, () => {});
  if (ep !== epoch) return;
  // It lies level in the air and glides to the cradle, with a slow bob.
  S.take = 'glide';
  const a = g.position.clone(), over = new THREE.Vector3(0, TOP + 0.95, loafZ(0)), to = new THREE.Vector3(0, TOP, loafZ(0));
  S.rise = 0;
  await tween(2.6, k => { g.position.lerpVectors(a, over, io(k)); g.position.y += Math.sin(k * Math.PI * 3) * 0.03; g.rotation.set(0, 0, (Math.PI / 2) * (1 - io(clamp01(k * 1.6)))); }, v => v);
  if (ep !== epoch) return;
  await tween(1.5, k => { g.position.lerpVectors(over, to, io(k)); g.rotation.set(0, 0, 0); }, v => v);
  if (ep !== epoch) return;
  g.position.copy(to);
  S.jolt = 0.2;
  await tween(0.9, () => {});
  if (ep !== epoch) return;
  // The grave is gone with the next wide shot.
  S.graveOn = false;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// The magic arrival: two taps of the wand on the hat, a puff, and the loaf is in the cradle.
async function magicIn() {
  const ep = epoch;
  S.mode = 'placing';
  const g = loaf.group;
  // The loaf is nowhere.
  S.loafOn = 0; S.hatOn = true; S.wandOn = true; S.wand = 0;
  S.take = 'hat';
  await tween(1.4, () => {});
  if (ep !== epoch) return;
  // Tap. Tap. Each lands on the brim with a twinkle.
  for (let n = 0; n < 2; n++) {
    await tween(0.34, k => { S.wand = k; }, v => v);
    if (ep !== epoch) return;
    S.wand = 0; S.jolt = 0.12;
    await tween(0.3, () => {});
    if (ep !== epoch) return;
  }
  // The puff: smoke pours out of the hat.
  puffAt(GRAVE.x, 0.26, GRAVE.z, 70, 1.5, SMOKE, 0.22, 1.6);
  S.jolt = 0.3;
  await tween(0.9, () => {});
  if (ep !== epoch) return;
  // And over at the cradle: a second puff, and there it is.
  S.take = 'poof';
  await tween(0.5, () => {});
  if (ep !== epoch) return;
  const z = loafZ(0);
  puffAt(0, TOP + 0.1, z, 80, 1.6, SMOKE, 0.5, 1.6);
  g.position.set(0, TOP, z); g.rotation.set(0, 0, 0);
  S.loafOn = 1; S.grow = 0.02; S.jolt = 0.4;
  markTwinkle(V.set(0, TOP + 0.2, z));
  await tween(0.4, k => { S.grow = Math.max(0.02, out(k)); S.tw = k; }, v => v);
  if (ep !== epoch) return;
  S.grow = 1; S.tw = 0;
  await tween(1.3, () => {});
  if (ep !== epoch) return;
  // The hat and the wand are gone with the next wide shot.
  S.hatOn = false; S.wandOn = false;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// The ring entrance: the walk-on under spotlights, the climb to the top bar, the pose, the dive.
async function ringIn() {
  const ep = epoch;
  S.mode = 'placing';
  const g = loaf.group, z = loafZ(0);
  g.rotation.order = 'ZYX';
  const upright = Math.PI / 2;
  // The walk-on: the loaf stands on end on its mark and bounces on the spot. Pyro goes off.
  g.position.copy(RING_MARK); g.rotation.set(0, 0, upright);
  S.take = 'ramp'; S.arena = true; S.flashes = 0.5;
  pyro(26);
  await tween(2.2, k => { g.position.y = RING_MARK.y + Math.abs(Math.sin(k * Math.PI * 4)) * 0.09; g.rotation.y = Math.sin(k * Math.PI * 4) * 0.25; if (Math.random() < 0.3) pyro(1); }, v => v);
  if (ep !== epoch) return;
  // The climb: one leap to the top bar. It lands on end.
  const a = g.position.clone();
  await tween(0.55, k => { g.position.lerpVectors(a, RING_PERCH, k); g.position.y += Math.sin(k * Math.PI) * 0.5; g.rotation.set(0, 0, upright + Math.sin(k * Math.PI) * 0.5); }, v => v);
  if (ep !== epoch) return;
  g.position.copy(RING_PERCH); g.rotation.set(0, 0, upright);
  S.jolt = 0.4;
  // The pose: seen from below, it leans back, slowly, for the crowd.
  S.take = 'topbar'; S.flashes = 1;
  await tween(1.7, k => { g.rotation.set(0.32 * Math.sin(k * Math.PI * 0.5), 0, upright); }, v => v);
  if (ep !== epoch) return;
  // The dive: two full turns, and flat into the cradle.
  S.take = 'dive';
  const to = new THREE.Vector3(0, TOP, z);
  await tween(0.62, k => { g.position.lerpVectors(RING_PERCH, to, k); g.position.y += Math.sin(k * Math.PI) * 0.4; g.rotation.set(0.32 * (1 - k) + k * Math.PI * 4, 0, upright * (1 - k)); }, v => v * v);
  if (ep !== epoch) return;
  g.position.copy(to); g.rotation.set(0, 0, 0);
  S.jolt = 1; S.flashes = 1;
  for (let i = 0; i < 40; i++) spawnCrumb(z, 1.6);
  pyro(30);
  await tween(1.4, k => { S.flashes = 1 - k; }, v => v);
  if (ep !== epoch) return;
  S.arena = false; S.flashes = 0;
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
// Lays the loaf in. In dev mode the Put on row picks how, and the After cut row picks the finish that follows.
async function layIn() {
  const ep = epoch;
  await layInBy();
  if (ep !== epoch || !DEV.after) return;
  // The finish may belong to a special: that special takes the loaf from here, with its look.
  S.special = Object.keys(SPECIALS).find(id => SPECIALS[id].finish === DEV.after) || '';
}
async function layInBy() {
  // The roll: this loaf gets a special if the knock armed one, or by chance.
  S.special = '';
  // The Animation row comes first: it can force one special, or one cut with no special.
  if (cuts && !frozen && animPick.startsWith('special:')) S.special = animPick.slice(8);
  else if (cuts && !frozen && animPick === 'auto' && specialMode !== 'never' && (S.armed || forcedSpecial || specialMode === 'always' || (specialMode === 'chance' && Math.random() < SPECIAL_RATE))) S.special = drawSpecial();
  S.armed = false;
  drawLevers();
  // Dev mode: the Put on row names the way in. Plain is the hop; a special's name is its arrival.
  if (DEV.putOn && cuts && !frozen) S.special = PUT_NAMES[DEV.putOn] ? '' : DEV.putOn;
  // A bread with several cuts draws one for this loaf, never the last one again.
  if (BREAD.finishes) { let f = lastFinish; while (f === lastFinish) f = BREAD.finishes[Math.floor(Math.random() * BREAD.finishes.length)]; S.finish = lastFinish = f; } else S.finish = '';
  if (trait('flyIn') && cuts && !frozen) return flyIn();
  if (trait('orbitIn') && cuts && !frozen) return orbitIn();
  if (trait('westernIn') && cuts && !frozen) return westernIn();
  if (trait('ufoIn') && cuts && !frozen) return ufoIn();
  if (trait('pigeonsIn') && cuts && !frozen) return pigeonsIn();
  if (trait('bitIn') && cuts && !frozen) return bitIn();
  if (trait('clawIn') && cuts && !frozen) return clawIn();
  if (trait('risenIn') && cuts && !frozen) return risenIn();
  if (trait('magicIn') && cuts && !frozen) return magicIn();
  if (trait('ringIn') && cuts && !frozen) return ringIn();
  // A loaf with no special comes on in one of the regular ways: the Dev pick, or one at random.
  const way = PUT_NAMES[DEV.putOn] ? DEV.putOn : cuts && !frozen ? PUT_WAYS[Math.floor(Math.random() * PUT_WAYS.length)] : 'plain';
  if (way !== 'plain') return putOnBy(way);
  const ep = epoch;
  S.mode = 'placing';
  const g = loaf.group, from = g.position.clone(), to = new THREE.Vector3(0, TOP, loafZ(0));
  // The hop clears the blade frame.
  const lift = Math.max(0, 1.05 - Math.max(from.y, to.y));
  await tween(frozen ? 0.6 : 0.5, k => { g.position.lerpVectors(from, to, k); g.position.y += Math.sin(k * Math.PI) * lift * (from.z > 0 ? 1 : 0.2); });
  if (ep !== epoch) return;
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
async function goHome() {
  const ep = epoch;
  S.mode = 'placing';
  const g = loaf.group, from = g.position.clone();
  await tween(0.4, k => { g.position.lerpVectors(from, REST, k); }, out);
  if (ep !== epoch) return;
  S.mode = 'rest';
  hover();
}
/* ---------- power, go and stop ---------- */
// The machine starts switched off. The switch is on its lever side (Tom, 2026-11-30).
const power = { on: false, pressG: 0, pressR: 0, run: 0 };
// The switch: on, the motor spins the blades up once and settles; off, a cut in progress halts.
function setPower(on: boolean) {
  if (power.on === on) return;
  power.on = on;
  S.jolt = Math.max(S.jolt, 0.12);
  if (on) { S.stop = false; tween(0.9, k => { S.spin = Math.sin(k * Math.PI) * 0.6; }, v => v).then(() => { S.spin = 0; }); }
  else haltCut();
  wake();
}
// Ends an automatic pull where it is; the lever springs back, the loaf stays.
function haltCut() { power.run++; S.pull++; S.auto = false; S.spin = 0; endGrab(); }
// The green button: the machine cuts the loaf by itself. It also clears a stop.
function pressGreen() {
  tween(0.2, k => { power.pressG = Math.sin(k * Math.PI); }, v => v);
  if (!power.on) return;
  S.stop = false;
  if (S.mode === 'loaded') autoPull();
  wake();
}
// The red button: an emergency stop. The blades halt and the loaf stays where it is.
function pressRed() {
  tween(0.2, k => { power.pressR = Math.sin(k * Math.PI); }, v => v);
  if (!power.on) return;
  if (S.mode === 'loaded' && S.p < 0.9) { haltCut(); S.stop = true; S.jolt = Math.max(S.jolt, 0.5); }
  wake();
}
async function autoPull() {
  if (S.auto || S.stop) return;
  // With the power off, the next step is to switch on.
  if (!power.on) { setPower(true); return; }
  const ep = epoch, run = ++power.run;
  S.auto = true;
  const a0 = S.a, id = S.pull;
  // A hard loaf lets the pull go only to its next gate.
  const cap = BREAD.gates?.[S.gate], to = cap ? Math.min(1, cap + 0.04) : 1;
  // A slow, even pull gives each shot its beat. A jam ends the pull.
  await tween(2.9 * Math.max(0, to - a0) + 0.1, k => { if (id === S.pull && run === power.run) S.a = a0 + (to - a0) * k; }, v => v);
  if (ep === epoch && run === power.run) await tween(0.2, () => {});
  // A stop or a new run has already taken the lever.
  if (run === power.run) S.auto = false;
  wake();
}
// The tray: a tap slides the drawer out or in. Each opening throws crumbs over its front.
let trayEpoch = 0;
async function toggleTray() {
  if (!started || S.take) return;
  const id = ++trayEpoch, from = S.tray, to = S.trayOpen ? 0 : 1;
  S.trayOpen = !S.trayOpen;
  // The drawer jerks open, and the crumbs fly as it stops.
  await tween(to ? 0.32 : 0.4, k => { if (id === trayEpoch) S.tray = from + (to - from) * k; }, to ? out : io);
  if (id !== trayEpoch || !to) return;
  S.jolt = Math.max(S.jolt, 0.35);
  tray.burst(frozen ? 120 : 520);
  wake();
}
// The Bread control: a fresh loaf of the picked kind, at rest.
function pickBread(id: LoafKind) {
  const at = ORDER.indexOf(id);
  if (at < 0 || !loaves) return;
  reset();
  loaf.group.visible = false;
  breadAt = at;
  BREAD = BREADS[id];
  loaf = loaves[id];
  loaf.group.position.copy(REST);
  loaf.group.rotation.set(0, 0, 0);
  // A picked loaf arrives too.
  const ep = epoch;
  S.mode = 'placing';
  arrive(ep).then(ok => { if (ok) { S.mode = 'rest'; hover(); } });
  wake();
}
// Dev mode: plays one loop without a hand, as far as the stage named by stop, with the Dev picks.
// stop: 'rest' (the loaf has arrived), 'loaded' (it is in the cradle), 'cut' (the lever is done),
// 'fanned' (the finish is done) or 'bagged' (the bag has gone). False when a reset ended the run.
async function devLoop(stop: string, run: number) {
  const until = async (test: () => boolean) => { while (run === DEV.run && !test()) await tween(0.15, () => {}); return run === DEV.run; };
  const hold = async (sec: number) => { await tween(sec, () => {}); return run === DEV.run; };
  DEV.mine = true; pickBread(ORDER[breadAt]); DEV.mine = false;
  DEV.at = 'spawn';
  setPower(true);
  if (!await until(() => S.mode === 'rest')) return false;
  if (stop === 'rest') return hold(0.8);
  DEV.at = 'put';
  layIn();
  if (!await until(() => S.mode !== 'placing')) return false;
  if (stop === 'loaded') return hold(0.6);
  DEV.at = 'lever';
  for (;;) {
    if (!await until(() => !S.auto && !S.kick)) return false;
    if (S.mode !== 'loaded') break;
    S.stop = false;
    autoPull();
    if (!await until(() => S.auto || S.mode !== 'loaded')) return false;
  }
  if (stop === 'cut') return hold(0.3);
  if (!await until(() => S.mode === 'fanned' && S.hold === 0)) return false;
  if (stop === 'fanned') return hold(0.5);
  DEV.at = 'tobag';
  bagIt();
  if (!await until(() => S.mode === 'bagging')) return false;
  return until(() => S.mode === 'rest');
}
async function devPlay() { devTag(''); await devLoop('bagged', ++DEV.run); }
// The reel: every cut of one type, one after the other. The other rows keep their picks.
// stop: how far each loop runs, so a reel shows its own stage and no more.
const REELS: Record<string, { name: string; stop: string; list: () => [string, string][]; set: (v: string) => void }> = {
  spawn: { name: 'Spawn cut', stop: 'rest', list: () => ARRIVALS.map(([n], i) => [String(i), n]), set: v => { DEV.spawn = v; } },
  put: { name: 'Put on bread cut', stop: 'loaded', list: () => [...PUT_WAYS.map((v): [string, string] => [v, PUT_NAMES[v]]), ...Object.keys(SPECIALS).map((id): [string, string] => [id, SPECIAL_NAME[id] || id])], set: v => { DEV.putOn = v; } },
  lever: { name: 'Cutting cut', stop: 'cut', list: () => [...LEVER_SHOTS, ...OWN_LEVER].map(v => [v, LEVER_NAMES[v]]), set: v => { DEV.lever = v; } },
  after: { name: 'After cut cut', stop: 'fanned', list: () => FINISH_LIST, set: v => { DEV.after = v; } },
  tobag: { name: 'Before bag cut', stop: 'bagged', list: () => [...TO_BAG, ...OWN_TO_BAG].map(v => [v, BAG_NAMES[v] || v]), set: v => { bagCut.forceTo = v; } },
  inbag: { name: 'Put in bag cut', stop: 'bagged', list: () => [...IN_BAG, ...OWN_IN_BAG].map(v => [v, BAG_NAMES[v] || v]), set: v => { bagCut.forceIn = v; } },
};
async function devReel() {
  const R = REELS[DEV.reel], run = ++DEV.run, list = R.list();
  // The row's own pick comes back when the reel ends.
  const keep = { ...DEV, forceTo: bagCut.forceTo, forceIn: bagCut.forceIn };
  for (let n = 0; n < list.length; n++) {
    R.set(list[n][0]);
    devTag(`${R.name} ${n + 1}/${list.length} · ${list[n][1]}`);
    if (!await devLoop(R.stop, run)) break;
  }
  Object.assign(DEV, { spawn: keep.spawn, putOn: keep.putOn, lever: keep.lever, after: keep.after });
  bagCut.forceTo = keep.forceTo; bagCut.forceIn = keep.forceIn;
  if (run === DEV.run) devTag('');
}
// A small line on the stage, in dev and review mode only: the cut on stage.
let devTagEl: HTMLDivElement | null = null;
function devTag(text: string) {
  if (!qs.has('dev') && !qs.has('review')) return;
  if (!devTagEl) {
    devTagEl = document.createElement('div');
    devTagEl.style.cssText = 'position:absolute;left:12px;top:12px;z-index:5;padding:4px 8px;font:700 12px/1.2 ui-monospace,monospace;color:#fff;background:#000a;border-radius:4px;pointer-events:none';
    stage.append(devTagEl);
  }
  devTagEl.textContent = text;
  devTagEl.hidden = !text;
}

/* ---------- review (?review) ---------- */
// Steps the loop with no draw.
function skipAhead(sec: number) { for (let i = 0; i < sec * 20; i++) step(0.05); place(); }
// The special that owns a cut, else ''.
function ownerOf(cut: string) {
  return Object.keys(SPECIALS).find(id => ['cutting', 'toBag', 'inBag', 'wrap', 'finish'].some(k => SPECIALS[id][k] === cut)) || '';
}
// Every cut, by stage. id: the stored key. pick: the Dev value. special: the special it needs.
function reviewGroups(): ReviewGroup[] {
  const item = (id: string, raw: string, pick: string, special: string): ReviewItem => {
    const label = raw.replace(/ \(.+\)$/, ''), name = SPECIAL_NAME[special] || '';
    return { id, label, pick, special, note: name && !label.includes(name) ? name : '' };
  };
  const list = (kind: string, pairs: [string, string][]) => pairs.map(([v, raw]) => item(v, raw, v, kind === 'put' ? (SPECIALS[v] ? v : '') : ownerOf(v)));
  const wraps = ['plain', ...(Object.keys(SPECIALS).map(id => SPECIALS[id].wrap).filter(Boolean) as string[])];
  return [
    { kind: 'spawn', name: 'Spawn', items: ARRIVALS.map(([n], i) => item(n, n, String(i), '')) },
    ...['put', 'lever', 'after', 'tobag', 'inbag'].map(kind => ({ kind, name: REELS[kind].name.replace(/ cut$/, ''), items: list(kind, REELS[kind].list()) })),
    { kind: 'wrap', name: 'Wrap and clip', items: wraps.map(w => item(w, WRAP_NAMES[w] || w, '', w === 'plain' ? '' : ownerOf(w))) },
  ];
}
// Where each stage starts and ends, read from the loop state.
// Each kind: the dev loop's stop, the review's stop, its start test and its end test.
// A start test holds once true, as the dev loop moves on at once.
// The loop stops at the end of the stage, so the hold shows no other cut.
const STAGE_AT: Record<string, [string, string, () => boolean, () => boolean]> = {
  spawn: ['rest', '', () => true, () => S.mode === 'rest'],
  put: ['loaded', '', () => DEV.at === 'put', () => S.mode === 'loaded'],
  lever: ['cut', 'after', () => DEV.at === 'lever', () => DEV.at === 'after'],
  after: ['fanned', '', () => S.mode === 'cut', () => S.mode === 'fanned' && S.hold === 0],
  tobag: ['bagged', 'in', () => DEV.at === 'tobag', () => bagCut.step === 'in'],
  inbag: ['bagged', 'wrap', () => bagCut.step === 'in', () => bagCut.step === 'wrap'],
  wrap: ['bagged', 'done', () => bagCut.step === 'wrap', () => bagCut.step === 'done'],
};
const canReview = () => cuts && !frozen;
// The newest review play. An older play leaves the picks to it.
let reviewToken = 0;
// Plays one cut three times: a run with no draw to its stage, then the stage in real time.
// Returns 'done', 'stopped' (a new pick, a reset, cuts off) or 'stuck'.
async function reviewPlay(kind: string, id: string, laps = 3) {
  const group = reviewGroups().find(g => g.kind === kind), it = group?.items.find(i => i.id === id);
  if (!it || !canReview()) return 'stopped';
  const me = ++reviewToken;
  const [stop, stopAt, startAt, endAt] = STAGE_AT[kind];
  reviewBread ||= ORDER[breadAt];
  // Every Dev pick goes to Auto, then the one pick. 'plain' keeps chance specials out.
  Object.assign(DEV, { spawn: '', putOn: it.special || 'plain', lever: '', after: '', stopAt });
  bagCut.forceTo = bagCut.forceIn = '';
  if (kind !== 'wrap') REELS[kind].set(it.pick);
  const tag = `${group!.name} · ${it.label}${it.note ? ` (${it.note})` : ''}`;
  let lap = 0;
  const live = () => DEV.run === lap && canReview();
  // The end of a play: the dev loop stops and the picks go back to Auto.
  const end = (result: string) => {
    if (DEV.run === lap) DEV.run++;
    if (me !== reviewToken) return result;
    Object.assign(DEV, { spawn: '', putOn: '', lever: '', after: '', stopAt: '' });
    bagCut.forceTo = bagCut.forceIn = '';
    if (result === 'stuck') devTag(`${tag} · stuck`);
    return result;
  };
  for (let n = 0; n < laps; n++) {
    breadAt = ORDER.indexOf(reviewBread);
    ui.choice?.set(reviewBread);
    lap = ++DEV.run;
    devTag(tag);
    devLoop(stop, lap);
    for (let i = 0; live() && !startAt(); i++) {
      if (i >= 2000) return end('stuck');
      skipAhead(0.1);
      await null; await null; await null;
    }
    if (!live()) return end('stopped');
    wake();
    for (let t = 0; live() && !endAt(); t += 0.1) {
      if (t > 30) return end('stuck');
      await tween(0.1, () => {});
    }
    if (!live()) return end('stopped');
    await tween(0.8, () => {});
    if (!live()) return end('stopped');
  }
  end('done');
  // A fresh loaf comes to rest out of sight, so the toy is ready for play by hand.
  devTag('');
  DEV.mine = true; pickBread(reviewBread); DEV.mine = false;
  for (let i = 0; i < 2000 && S.mode !== 'rest' && me === reviewToken; i++) { skipAhead(0.1); await null; await null; await null; }
  wake();
  return 'done';
}
// The cuts fixed since Tom marked them, with the ISO time of the fix.
// The drawer shows them blue.
const REVIEW_FIXED = {};
if (qs.has('review')) import('./review.js').then(({ makeReview }) => makeReview({ id: ID, groups: reviewGroups(), play: reviewPlay, canPlay: canReview, fixed: REVIEW_FIXED }));
// Space: the next step of the loop.
function next() {
  if (!started) return;
  if (S.mode === 'rest') layIn();
  // The next step also clears a stop.
  else if (S.mode === 'loaded') { S.stop = false; autoPull(); }
  else if (S.mode === 'fanned') bagIt();
  wake();
}
function reset() {
  epoch++; trayEpoch++;
  // A reset by hand ends a dev run; the dev run's own resets do not.
  if (!DEV.mine) { DEV.run++; devTag(''); }
  arr.sx = arr.sy = arr.sz = 1; arr.slice = null;
  dropTweens();
  endGrab();
  Object.assign(S, { mode: 'rest', coin: 0, planet: 0, white: 0, hookOn: 0, flip: 0, sprout: 0, cuckoo: 0, drift: 0, wob: 0, blocks: 0, glide: 0, spin: 0, stop: false, finish: '', toast: 0, stack: 0, teeter: 0, slump: 0, flock: 0, flockK: 0, peck: 0, scatter: 0, strings: 0, a: 0, p: 0, fan: 0, pinch: 0, lead: Infinity, clip: 0, bagX: 0, bagY: 0, buzz: 0, auto: false, loafOn: 1, hold: 0, fx: '', lines: 0, dark: 0, slash: 0, seam: 0, glow: 0, slip: 0, gate: 0, kick: false, jolt: 0, hard: false, landed: 0, bloom: false, split: 0, one: false, slashW: 1, heat: 0, surge: 0, blast: 0, eyes: 0, lid: 0, look: 0, wave: 0, take: '', mono: 0, freeze: false, stareT: 0, up: 0, rev: 0, tw: 0, trail: 0, tray: 0, trayOpen: false, special: '', armed: false, dock: 0, float: 0, weed: 0, beam: 0, ufoOn: false, ride: -1, hop: -1, pop: 0, clawOn: false, held: false, grip: 0, swing: 0, sag: 0, pick: 0, graveOn: false, rise: 0, climb: 0, hatOn: false, wand: 0, wandOn: false, grow: 1, apart: 0, arena: false, flashes: 0, bounce: 0 });
  tray.clear();
  bagCut.step = '';
  clearWorks();
  bagKit.see(0); bagKit.glow(0); bagKit.ink(0); bag.scale.set(1, 1, 1); bag.visible = true; bag.rotation.set(0, 0, 0);
  hideCard();
  setVoid(false);
  // The wide shot comes back at once, not on the next frame.
  cutTo('wide');
  loaf.group.rotation.set(0, 0, 0);
  (step as StepFn).a = 0;
  clearCrumbs();
  shapeBag();
  loaf.group.position.copy(REST);
  hover();
  wake();
}

/* ---------- pointer ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(), hit = new THREE.Vector3();
// grab.kind: loaf, lever or tap.
const grab: { kind: string; lever: boolean; id: number; x: number; y: number; moved: boolean; off: THREE.Vector3; a0: number; stir?: THREE.Vector3 | null } = { kind: '', lever: false, id: -1, x: 0, y: 0, moved: false, off: new THREE.Vector3(), a0: 0 };
const SLOP = 8;
function cast(e: PointerEvent) {
  const r = stage.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
// Where the pointer meets the top of the grains, in the tray's own space. The answer is in hit.
const bedPlane = new THREE.Plane();
function trayPoint(e: PointerEvent) {
  cast(e);
  tray.group.getWorldPosition(V);
  bedPlane.set(UPY, -(V.y + tray.bedY));
  if (!ray.ray.intersectPlane(bedPlane, hit)) return false;
  tray.group.worldToLocal(hit);
  return true;
}
function pick(e: PointerEvent) {
  cast(e);
  if (ray.intersectObject(knobHit, false).length) return 'lever';
  if (ray.intersectObject(machine.power.hit, false).length) return 'power';
  if (ray.intersectObject(machine.green.hit, false).length) return 'green';
  if (ray.intersectObject(machine.red.hit, false).length) return 'red';
  // The loaf comes first: at rest it sits in front of the drawer.
  if (S.loafOn && ray.intersectObject(loaf.group, true).length) {
    const kind = S.mode === 'rest' ? 'loaf' : S.mode === 'fanned' ? 'tap' : '';
    if (kind) return kind;
  }
  // In the open drawer the grains come first: a drag stirs them, a tap still shuts the drawer.
  if (S.tray > 0.9 && ray.intersectObject(tray.hitBed, false).length) return 'swirl';
  if (ray.intersectObject(tray.hit, false).length || (S.tray > 0.5 && ray.intersectObject(tray.hitBed, false).length)) return 'tray';
  return '';
}
let lastMove: PointerEvent | null = null;
function hover(e: PointerEvent | null = lastMove) {
  if (!camera || !e || grab.kind) return;
  const k = pick(e);
  stage.classList.toggle('grab', k === 'loaf' || k === 'lever' || k === 'swirl');
  stage.classList.toggle('tap', k === 'tap' || k === 'tray' || k === 'power' || k === 'green' || k === 'red');
}
function endGrab() {
  grab.kind = ''; grab.lever = false; grab.id = -1;
  stage.classList.remove('drag');
}
stage.addEventListener('pointerdown', e => {
  if (!started || grab.kind || e.button > 0) return;
  if (e.target !== renderer.domElement) return;
  const k = pick(e);
  if (!k) return;
  grab.kind = k; grab.id = e.pointerId; grab.x = e.clientX; grab.y = e.clientY; grab.moved = false;
  renderer.domElement.setPointerCapture(e.pointerId);
  if (k === 'lever') {
    // A pull by hand clears a stop.
    if (power.on) S.stop = false;
    grab.lever = true;
    grab.a0 = S.a;
    stage.classList.add('drag');
  } else if (k === 'loaf') {
    // The loaf moves on a plane that faces the camera.
    const at = ray.intersectObject(loaf.group, true)[0].point;
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(V).clone(), at);
    grab.off.copy(loaf.group.position).sub(at);
  } else if (k === 'swirl') {
    grab.stir = trayPoint(e) ? hit.clone() : null;
  }
  wake();
});
stage.addEventListener('pointermove', e => {
  lastMove = e;
  // The eyes follow the pointer; one frame shows the new gaze.
  { const r = stage.getBoundingClientRect(); ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.y = -(((e.clientY - r.top) / r.height) * 2 - 1); if (S.eyes > 0) wake(); }
  if (!grab.kind) { if (started && e.pointerType === 'mouse') hover(e); return; }
  if (e.pointerId !== grab.id) return;
  if (!grab.moved && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < SLOP && grab.kind !== 'lever') return;
  grab.moved = true;
  if (grab.kind === 'lever') {
    // A pull down the screen drives the lever; a camera cut cannot break it.
    // With the power off the lever gives a little and no more.
    if (!S.auto && !S.kick) S.a = Math.min(power.on ? 1 : 0.08, clamp01(grab.a0 + (e.clientY - grab.y) / (H * 0.3)));
  } else if (grab.kind === 'loaf') {
    stage.classList.add('drag');
    cast(e);
    if (ray.ray.intersectPlane(plane, hit)) {
      loaf.group.position.copy(hit).add(grab.off);
      loaf.group.position.y = Math.max(0, loaf.group.position.y);
    }
  } else if (grab.kind === 'swirl') {
    // The finger moves over the grains; each move ploughs them.
    stage.classList.add('drag');
    if (trayPoint(e)) {
      if (grab.stir) tray.stir(hit.x, hit.z, hit.x - grab.stir.x, hit.z - grab.stir.z);
      else grab.stir = new THREE.Vector3();
      grab.stir.copy(hit);
    }
  }
  wake();
});
// The loaf drops in when it is let go near the cradle, on screen.
function nearCradle() {
  const a = V.set(0, TOP + 0.12, Z0).project(camera).clone();
  const b = hit.copy(loaf.group.position).setY(loaf.group.position.y + 0.12).project(camera);
  return Math.hypot((a.x - b.x) * W, (a.y - b.y) * H) / 2 < Math.max(70, Math.min(W, H) * 0.2);
}
let knocks: number[] = [];
function release(e: PointerEvent | null, cancel: boolean) {
  if (!grab.kind || (e && e.pointerId !== grab.id)) return;
  const k = grab.kind, moved = grab.moved;
  // The secret knock: three quick taps on the lever knob arm a special for the next loaf.
  if (k === 'lever' && e && !cancel && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < SLOP && S.a < 0.05) {
    const now = performance.now();
    knocks = knocks.filter(t => now - t < 1400);
    knocks.push(now);
    if (knocks.length >= 3 && cuts && !frozen) {
      knocks = [];
      S.armed = true;
      // A twinkle on the knob says it took.
      markTwinkle(V.set(0, LEVER.len, 0).applyMatrix4(lever.matrixWorld));
      tween(0.45, t => { S.tw = t; }, v => v).then(() => { S.tw = 0; });
    }
  }
  endGrab();
  if (k === 'loaf' && S.mode === 'rest') {
    if (!cancel && moved && nearCradle()) layIn();
    else if (moved) goHome();
  } else if (k === 'tap' && !cancel && !moved) bagIt();
  else if ((k === 'tray' || k === 'swirl') && !cancel && !moved) toggleTray();
  else if (k === 'power' && !cancel && !moved) setPower(!power.on);
  else if (k === 'green' && !cancel && !moved) pressGreen();
  else if (k === 'red' && !cancel && !moved) pressRed();
  if (e) hover(e);
  wake();
}
stage.addEventListener('pointerup', e => release(e, false));
stage.addEventListener('pointercancel', e => release(e, true));
stage.addEventListener('lostpointercapture', e => release(e, true));

/* ---------- frame loop ---------- */
let raf = 0, last = 0, visible = true, started = false;
function render() { renderer.render(scene, camera); }
function frame(now: number) {
  raf = 0;
  if (!visible || !renderer) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  let again = false;
  try {
    // A cut shot is film: 24 pictures a second, with no blend between them (Tom, 2026-11-29).
    // The 8-bit special plays at half the rate.
    const rate = trait('pixel') ? FPS / 2 : FPS, span = 1 / rate;
    // Motion blur (Tom, 2026-11-30): the shutter is open for the last half of each picture.
    // The move in that time is drawn in sub-steps, and the picture is their mean.
    const subs = cam.shot !== 'wide' && blur && !frozen && !trait('pixel') && !S.freeze ? BLUR_SUBS : 1;
    for (let i = 0; i < subs; i++) {
      again = step(dt / subs);
      place();
      if (subs === 1) break;
      filmClock += dt / subs;
      if (cam.shot !== 'wide' && filmClock >= span * 0.5) filmAdd();
    }
    if (cam.shot === 'wide') { render(); drawFx(now); }
    else {
      if (subs === 1) filmClock += dt;
      // The last picture of a run shows at once.
      if (filmClock >= span || !again) { filmClock %= span; if (subs === 1) film.reset(); if (subs === 1 || !film.count()) filmAdd(); film.grade(S.mono); if (ufoStays()) film.tint(0.72, 1.12, 0.82, 0.55); else if (trait('limelight')) film.tint(1.14, 0.97, 0.78, 0.7); else if (trait('arena')) film.tint(0.66, 0.68, 0.9, 0.6); else film.tint(0.62, 0.8, 1.15, trait('night') ? 0.9 : 0); film.pixel(trait('pixel') ? PIXEL : 0); film.sepia(trait('sepia') ? 1 : 0); film.lens(cam.shot === 'trail' ? 0.3 + 0.7 * S.trail : 0); film.show(S.freeze); drawFx(now); }
    }
  } finally {
    // The loop stops when nothing moves.
    if (again) raf = requestAnimationFrame(frame);
  }
}
function wake() {
  if (raf || !visible || !renderer || !started) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
function halt() { cancelAnimationFrame(raf); raf = 0; }

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) wake();
  else { release(null, true); halt(); }
});
onReducedChange(on => { frozen = on; wake(); });
onQuality(() => resize());
new ResizeObserver(() => resize()).observe(stage);
// ?qa: run(sec) steps the toy by hand, for a pane that throttles frames.
let runClock = 0;
const run = (sec: number) => {
  for (let i = 0; i < sec * 60; i++) step(1 / 60);
  runClock += sec * 1000; place();
  if (cam.shot === 'wide') render(); else { film.reset(); filmAdd(); film.grade(S.mono); if (ufoStays()) film.tint(0.72, 1.12, 0.82, 0.55); else if (trait('limelight')) film.tint(1.14, 0.97, 0.78, 0.7); else if (trait('arena')) film.tint(0.66, 0.68, 0.9, 0.6); else film.tint(0.62, 0.8, 1.15, trait('night') ? 0.9 : 0); film.pixel(trait('pixel') ? PIXEL : 0); film.sepia(trait('sepia') ? 1 : 0); film.lens(cam.shot === 'trail' ? 0.3 + 0.7 * S.trail : 0); film.show(S.freeze); }
  drawFx(runClock);
};
if (qs.has('qa')) globalThis.__slicer = { S, next, reset, run, anim: (v: string) => { animPick = v; }, frame: (now: number) => frame(now), dev: DEV, devPlay: () => devPlay(), devReel: () => devReel(), power: (on: boolean) => setPower(on), green: () => pressGreen(), red: () => pressRed(), pw: power, bagcut: (to: string, into: string) => { bagCut.forceTo = to || ''; bagCut.forceIn = into || ''; }, bread: (id: LoafKind) => pickBread(id), skip: skipAhead, review: { groups: reviewGroups, play: reviewPlay }, arrive: (n: string | number) => { arrivePick = String(n); pickBread(ORDER[breadAt]); }, card: (words: [string, string], style?: string) => showCard(words, style), shot: cam, lock: (n: string) => { lockShot = n; if (SHOTS[n]) cutTo(n); }, get started() { return started; }, get raf() { return raf; }, get tweens() { return tweens.length; }, cam: () => camera, loaf: () => loaf, lever: () => lever };

mark('build');
try {
  build();
  loaf.group.position.copy(REST);
  resize();
  place();
  render();
  await renderer.compileAsync(scene, camera);
  render();
  renderer.domElement.classList.add('on');
  mark('first-frame');
  await introDone;
  started = true;
  wake();
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
