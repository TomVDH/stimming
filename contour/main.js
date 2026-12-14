// Contour map: a survey sheet. Press to raise the land; drag for a ridge.
// The right button, Alt or the Dig pick digs; Smooth softens the land.
// The sea floods in below its level; hollows fill as lakes and spill as rivers.
// The Meteor tool cuts a crater with one tap; Drain empties the oceans.
import { initPage, whenVisible, pageReady, stage as markStage, reduced, onReducedChange, audioKit, sound, oklchRgb } from '../shared/stim.js';
import { intro as playIntro } from '../shared/intro.js';
import { onContextLoss } from '../shared/gl.js';
import { detail } from '../shared/detail.js';
import { makeTerrain, N, H_MIN, H_MAX, STEP, INDEX, KINDS, MASK_W, MASK_H, PATCH, turnMat, solveTurn, frontIn, cellOfDir, dirOfCell, bakePlanet, turnOf, findReuse, packRock, unpackRock, cenOf, REUSE_ANG } from './terrain.js?v=20261213i';
import { makeLabels, FONT_PX } from './labels.js?v=20261213i';
import { makeRenderer, MAX_LABELS, SLOPE_COLS, GEO_COLS, bathyAt } from './render.js?v=20261213i';
import { makeSound } from './sound.js?v=20261213i';
import { fillLakes, STREAM } from './fill.js?v=20261213i';
import { makeWater } from './water.js?v=20261213i';
import { makeSummits } from './summits.js?v=20261213i';
import { makeLava } from './lava.js?v=20261213i';
markStage('libs');

const ID = 'contour';
const stage = document.getElementById('stage');
const fail = stage.querySelector('.fail');
const store = {
  get(k) { try { return localStorage.getItem(`stimming.${ID}.${k}`); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(`stimming.${ID}.${k}`, String(v)); } catch { /* private mode */ } },
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const qa = new URLSearchParams(location.search).has('qa');

/* ---------- state ---------- */
const T = makeTerrain();
// The brush tools a saved pick may restore; Meteor never restores.
const TOOLS = ['raise', 'dig', 'smooth'];
const METEOR_T = 0.5, RING_T = 0.6;
// The crater's radius in cells, from the Brush slider.
const craterR = v => 4 + 22 * v;
// The lowest sea level: a little under the deepest floor.
const SEA_LOW = H_MIN - 10, SEA_T = 6;
let tool = TOOLS.includes(store.get('tool')) ? store.get('tool') : 'raise';
// The map colouring: Elevation, Bathymetric, Slope or Geology.
const MAPS = ['elev', 'bathy', 'slope', 'geo'];
let mapMode = MAPS.includes(store.get('map')) ? store.get('map') : 'elev';
// The kind of land that New makes; ?land= wins over the saved pick.
const urlLand = new URLSearchParams(location.search).get('land');
let landKind = KINDS.includes(urlLand) ? urlLand : KINDS.includes(store.get('land')) ? store.get('land') : 'coast';
// The Strangereal egg: a hidden land kind, with a mask fetched when needed.
let egg = false, maskBytes = null, maskP = null;
// Reads the 1-bit land mask into one byte a pixel; 1 is land. It loads once.
function loadMask() {
  return maskP ||= (async () => {
    const res = await fetch(new URL('./strangereal.png', import.meta.url));
    if (!res.ok) throw new Error('no mask');
    const bmp = await createImageBitmap(await res.blob());
    const cv = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), { width: bmp.width, height: bmp.height });
    const c2 = cv.getContext('2d', { willReadFrequently: true });
    c2.drawImage(bmp, 0, 0);
    const px = c2.getImageData(0, 0, bmp.width, bmp.height).data, out = new Uint8Array(bmp.width * bmp.height);
    for (let i = 0; i < out.length; i++) out[i] = px[i * 4] > 127 ? 1 : 0;
    bmp.close?.();
    if (out.length !== MASK_W * MASK_H) throw new Error('bad mask size');
    return (maskBytes = out);
  })().catch(e => { maskP = null; throw e; });
}
const savedBrush = Number(store.get('brush'));
let brushV = store.get('brush') != null && Number.isFinite(savedBrush) ? clamp(savedBrush, 0, 1) : 0.45;
// The brush's sigma in cells: a narrow knoll to a broad massif.
const sigmaOf = v => 6 + 26 * v ** 1.3;
// Metres a second at the brush's centre, at full press.
const RATE = 300;
let gl = null, R = null, raf = 0, visible = true, last = 0, frameNo = 0, calm = reduced();
let cssW = 1, cssH = 1, dpr = 1, started = false;
// CSS pixels per cell, and the cell at the stage's top-left corner.
let s = 1, org = [0, 0];
// Zoom 1 fits the sheet. cen is the view's centre in cells; tz and tc are the targets.
const ZMIN = 0.15, ZMAX = 6;
// From 0.6x down to 0.5x the flat image crossfades to the globe image; under 0.5x only the globe shows.
const G0 = 0.6, G1 = 0.5;
// The globe's turn in radians, its spin after a drag, and its cover 0 to 1.
// The roll comes from a stored sheet's own frame.
let gYaw = 0, gPitch = 0, gRoll = 0, gVel = [0, 0], gA = 0, gDrag = null;
const globeOn = () => gA > 0.5;
// The planet's frame: turns the sheet's frame into the planet's. Column-major 3x3.
const IDENT3 = () => new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
let world = IDENT3(), fromWorld = false;
// How far the new sheet shows on the globe, 0 to 1. It ramps up after a sheet lands.
let patchA = 1;
const PATCH_FADE = 0.35;
// The sheet melts into the globe over its last 6 percent, in cells.
const FEATHER = 0.06 * N;
// The globe's disc centre in CSS pixels; null puts it under the sheet's middle.
let oc = null;
// The flat image's own turn, off the egg. It changes only while the flat image is hidden, or with a drag.
// A cut for it lands with no turn left; a settle takes any other turn to zero.
let flatT = [0, 0, 0];
// The settle: a turned flat map crossfades to the unturned map over SETTLE_T seconds.
let settle = null;
const SETTLE_T = 0.25;
// The sheet has edits since it landed: brush, meteor, lava, drain or New. An edited sheet never streams.
let dirty = false;
// The old sheet's box in the new sheet's cells; keep is 1 when its cells match the new ones.
let oldBox = [0, 0, 0, 0], keep = 0;
// The wheel's anchor: a planet direction P that stays under the stage point (x, y).
let anchor = null;
// The worker that cuts the sheet for a new front: the request in flight, and a result to adopt.
let wgen = null, wgBusy = null, wgReady = null, wgId = 0, wgTimer = 0, wgSync = null, lastTurnAt = 0, landNew = 0;
// The planet seed: 0 is the first planet; Re-roll picks another.
let planetSeed = 0;

/* ---------- stored sheets ---------- */
// The planet keeps each sheet the user made or edited, at most 24.
// The sheet used least recently drops first. The worker keeps a copy for its cuts.
const STORE_MAX = 24, stored = [];
let storeId = 0;
const nearCen = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > Math.cos(REUSE_ANG);
const sameH = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
// The worker lays each change into the planet grid and posts the rows back.
function tellStore(store, drop) { if (wgen && (store || drop.length)) wgen.postMessage({ store, drop, pseed: planetSeed }); }
// Stores the sheet in view; a stored sheet at the same spot gives way to it.
function stash() {
  if (egg) return;
  const cen = cenOf(world), hs = morph ? morph.to : T.h, sea = seaMove ? seaMove.to : T.sea, now = performance.now();
  const same = stored.find(e => nearCen(e.cen, cen));
  if (same && same.sea === sea && sameH(same.h, hs)) { same.t = now; return; }
  const drop = [];
  for (let k = stored.length - 1; k >= 0; k--) if (nearCen(stored[k].cen, cen)) { drop.push(stored[k].id); stored.splice(k, 1); }
  const e = { id: ++storeId, world: Float32Array.from(world), cen, h: hs.slice(), rock: packRock(T.rock), sea, t: now };
  stored.push(e);
  while (stored.length > STORE_MAX) {
    let o = 0;
    for (let k = 1; k < stored.length; k++) if (stored[k].t < stored[o].t) o = k;
    drop.push(stored[o].id); stored.splice(o, 1);
  }
  tellStore({ id: e.id, world: e.world, cen, h: e.h, rock: e.rock, sea }, drop);
}
// Drops the stored sheets at the middle of frame w.
function dropAt(w) {
  const cen = cenOf(w), drop = [];
  for (let k = stored.length - 1; k >= 0; k--) if (nearCen(stored[k].cen, cen)) { drop.push(stored[k].id); stored.splice(k, 1); }
  tellStore(null, drop);
}
// The product of two column-major 3x3 matrices.
function mul3(a, b) {
  const o = new Float32Array(9);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2];
  return o;
}
const mulV = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
// The transpose of m times v: the inverse turn.
const mulT = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const wrapA = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const transpose3 = m => new Float32Array([m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
let zoom = 1, cen = [N / 2, N / 2], tz = 1, tc = [N / 2, N / 2];
// zAnc holds the cell that stays under the cursor while the zoom eases.
let zAnc = null, viewJump = false, viewWas = false, spaceDown = false;
// Touches down, the pinch in progress, and the pan in progress.
const touches = new Map();
let pinch = null, panning = null;
// The press: where it is, whether it digs, and its eased strength.
const press = { down: false, id: null, x: 0, y: 0, px: 0, py: 0, mode: 'raise', k: 0, hover: false, hx: 0, hy: 0, kind: 'mouse' };
let altDown = false;
// A new land morphs in from the old one.
let morph = null;
// The height under the brush last frame, for the sound.
let underH = null;
// Impacts in flight: the crater grows, then a ring spreads.
let strikes = [];
// The sea level on the move: { from, to, t, dur, fillT }, or null.
let seaMove = null, drained = false;
// The brush's reach shows in kilometres for a moment after a change.
let sizeShow = 0, sizeTimer = 0;
function showSize() {
  sizeShow = performance.now();
  clearTimeout(sizeTimer);
  sizeTimer = setTimeout(() => { sizeShow = 0; drawInk(); }, 1400);
  drawInk();
}

/* ---------- bar ---------- */
// A tray tile: a small line drawing in the ink colour.
const ico = d => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// The Re-roll glyph: a die with five pips. No shared die glyph exists.
const DIE = ico('<rect x="5" y="5" width="22" height="22" rx="4.5"/>' + [[11, 11], [21, 11], [16, 16], [11, 21], [21, 21]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="currentColor"/>`).join(''))
  .replace('<svg ', '<svg style="width:1.25em;height:1.25em;vertical-align:-0.28em;margin-right:0.4em" ');
const ui = initPage({ id: ID, bar: {
  choice: {
    label: 'Tool', value: tool, display: 'tray', ribbon: true,
    options: [
      { value: 'raise', label: 'Raise', key: 'R', group: 'Shape', preview: ico('<path d="M4 25 L12 11 L17 18 L21 13 L28 25 Z"/>') },
      { value: 'dig', label: 'Dig', key: 'D', group: 'Shape', preview: ico('<path d="M4 12 Q16 32 28 12"/>') },
      { value: 'smooth', label: 'Smooth', key: 'S', group: 'Shape', preview: ico('<path d="M4 18 Q10 8 16 18 T28 18"/>') },
      { value: 'meteor', label: 'Meteor', key: 'X', group: 'Forbidden', preview: ico('<circle cx="22" cy="22" r="5"/><path d="M18 18 L5 5 M20 13 L12 6 M13 20 L6 12"/>') },
      { value: 'lava', label: 'Lava', key: 'L', group: 'Forbidden', preview: ico('<path d="M6 27 L13 12 L19 12 L26 27 Z"/><path d="M14 12 Q16 6 18 12 M16 16 Q12 22 15 27"/>') },
      // Drain is a one-shot: it runs, then the tray gives the old tool back.
      { value: 'drain', label: 'Drain', key: 'O', group: 'Forbidden', preview: ico('<path d="M4 8 H28"/><path d="M4 16 Q8 13 12 16 T20 16 T28 16"/><path d="M16 21 V29 M12 25 L16 29 L20 25"/>') },
    ],
    onPick: v => {
      if (v === 'drain') { toggleDrain(); ui.choice?.set(tool, false); return; }
      tool = v; store.set('tool', v); drawInk();
    },
  },
  actions: [
    {
      verb: 'map', label: 'Map', key: 'M',
      // M steps to the next map; a click on the button opens the tray.
      onPress: () => setMap(MAPS[(MAPS.indexOf(mapMode) + 1) % MAPS.length]),
      tray: {
        title: 'Map', hint: 'Pick a map; M steps to the next', ribbon: true, get: () => mapMode,
        options: [
          { value: 'elev', label: 'Elevation', preview: ico('<circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="7.5"/><circle cx="16" cy="16" r="3"/>') },
          { value: 'bathy', label: 'Bathymetric', preview: ico('<path d="M4 8 H28"/><path d="M4 8 L16 26 L28 8"/><path d="M9 16 H23"/>') },
          { value: 'slope', label: 'Slope', preview: ico('<path d="M4 26 L28 6"/><path d="M4 20 L16 10 M10 28 L24 16 M12 26 L28 12"/>') },
          { value: 'geo', label: 'Geology', preview: ico('<path d="M4 8 Q16 4 28 9"/><path d="M4 15 Q16 11 28 16"/><path d="M4 22 Q16 18 28 23"/>') },
        ],
        onPick: v => setMap(v),
      },
    },
    {
      verb: 'new', key: 'N',
      // N makes a land of the current kind; a click on the button opens the tray.
      // On the globe this action hides and N re-rolls the planet.
      onPress: () => (!egg && globeOn() ? reroll() : newLand()),
      tray: {
        title: 'New land', hint: 'Pick a kind; N makes another of the same kind', ribbon: true, get: () => landKind,
        options: [
          { value: 'coast', label: 'Coast', preview: ico('<path d="M4 8 Q12 6 16 13 T28 14"/><path d="M4 16 Q12 14 16 21 T28 22"/><path d="M4 24 Q12 22 16 28 T28 29"/>') },
          { value: 'continent', label: 'Continent', preview: ico('<path d="M9 9 L16 5 L23 9 L27 16 L22 20 L24 27 L15 24 L8 27 L5 18 Z"/><path d="M11 17 L16 12 L21 17"/>') },
          { value: 'archipelago', label: 'Archipelago', preview: ico('<circle cx="8" cy="22" r="3"/><circle cx="14" cy="14" r="4"/><circle cx="23" cy="19" r="3"/><circle cx="26" cy="9" r="2"/>') },
          { value: 'blank', label: 'Open sea', preview: ico('<path d="M4 11 Q8 8 12 11 T20 11 T28 11"/><path d="M4 18 Q8 15 12 18 T20 18 T28 18"/><path d="M4 25 Q8 22 12 25 T20 25 T28 25"/>') },
        ],
        onPick: v => { if (!KINDS.includes(v)) return; landKind = v; store.set('land', v); newLand(v); },
      },
    },
    // Re-roll shows only while the globe is the main view; N reaches it through New.
    { verb: 'reroll', label: `${DIE}Re-roll`, onPress: () => reroll() },
  ],
  slider: { label: 'Brush', min: 0, max: 1, step: 0.01, value: brushV, onInput: v => { brushV = v; store.set('brush', v); showSize(); } },
  quality: true,
  keys: [['hold', 'raise'], ['right-drag', 'dig'], ['wheel', 'zoom'], ['[ ]', 'brush size'], ['N', 'new land; re-roll on the globe']],
  help: [
    ['hold', 'Hold to raise a hill; drag to raise a ridge'],
    ['right-drag', 'Dig with the right button or with Alt held; a hollow fills as a lake'],
    ['R', 'Pick the Raise tool'],
    ['D', 'Pick the Dig tool'],
    ['S', 'Pick the Smooth tool'],
    ['X', 'Pick the Meteor tool; a tap drops one, and Brush sets its size'],
    ['O', 'Drain the oceans; press again to fill them'],
    ['[ ]', 'Make the brush smaller or larger'],
    ['M', 'Change the map colouring'],
    ['wheel', 'Zoom in and out about the cursor'],
    ['middle-drag', 'Pan the map; Space and drag too'],
    ['0', 'Reset the view'],
    ['L', 'Pick Lava: hold to pour from a vent; it runs, cools and turns to rock'],
    ['N', 'Press N for a new land; on the globe N re-rolls the planet'],
    ['?', 'Rarely the sheet shows Strangereal, the world of Ace Combat (\u00a9 Bandai Namco Entertainment), as a fan tribute'],
  ],
} });
// Re-roll starts hidden; the globe shows it in place of New.
const rerollAct = ui.action?.('reroll');
if (rerollAct) rerollAct.hidden = true;
let rollShown = false;
function syncNew() {
  const on = !egg && gA > 0.5;
  if (on === rollShown) return;
  rollShown = on;
  const a = ui.action?.('new');
  if (a) a.hidden = on;
  if (rerollAct) rerollAct.hidden = !on;
}
// Sets the map colouring and redraws both layers.
function setMap(v) {
  if (!MAPS.includes(v)) return;
  mapMode = v; store.set('map', v);
  draw(); drawInk();
}
const introDone = playIntro({ ready: pageReady() });
const kit = audioKit({ keys: new Set(['n', 'N', 'x', 'X', 'o', 'O']), sleepMs: 1500 });
const snd = makeSound(kit);

/* ---------- water and summits ---------- */
const W = makeWater(T);
const V = makeLava(T);
// Lava freezing asks for new lakes at most twice a second.
let lavaFillAt = 0;
const peaks = makeSummits(T, W);
// The fill runs in a worker; the page fills by itself without one.
let filler = null, fillSeq = 0, fillBusy = false, fillWant = false, fillAt = 0;
try {
  filler = new Worker(new URL('./fill.js?v=20261213i', import.meta.url), { type: 'module' });
  filler.onmessage = e => { fillBusy = false; if (e.data.seq === fillSeq) { W.apply(e.data); poke(); } };
  filler.onerror = e => { e.preventDefault?.(); filler?.terminate(); filler = null; fillBusy = false; };
} catch { filler = null; }
// Asks for new lakes at most ten times a second.
function askFill(now) {
  if (!fillWant || fillBusy || now - fillAt < 100) return;
  fillWant = false; fillAt = now;
  if (filler) { fillBusy = true; const h = T.h.slice(); filler.postMessage({ h, n: N, seq: ++fillSeq, sea: T.sea }, [h.buffer]); }
  else W.apply(fillLakes(T.h, N, 0, T.sea));
}

/* ---------- canvases ---------- */
const canvas = document.createElement('canvas');
canvas.className = 'ct-sheet';
canvas.setAttribute('aria-hidden', 'true');
// The ink layer: height labels and the brush ring, drawn in 2D.
const ink = document.createElement('canvas');
ink.className = 'ct-ink';
ink.setAttribute('aria-hidden', 'true');
stage.prepend(canvas, ink);
const ictx = ink.getContext('2d');
const D = detail({ maxDpr: 2, budget: 2.6e6, steps: 1, settle: 2, onChange: () => resize(true) });

/* ---------- tints ---------- */
// Hypsometric tints, OKLCH stops by height in metres.
const TINTS = [
  [-420, [0.4, 0.09, 252]], [-260, [0.47, 0.095, 246]], [-120, [0.56, 0.095, 238]], [-40, [0.66, 0.085, 228]], [-8, [0.75, 0.065, 218]], [-0.01, [0.8, 0.055, 210]],
  [0, [0.74, 0.08, 138]], [60, [0.76, 0.085, 128]], [160, [0.79, 0.085, 112]], [300, [0.8, 0.08, 95]],
  [480, [0.78, 0.075, 78]], [700, [0.72, 0.07, 62]], [950, [0.7, 0.05, 55]], [1200, [0.8, 0.03, 70]], [1500, [0.9, 0.015, 85]], [1900, [0.96, 0.008, 90]],
];
function lut() {
  const at = h => {
    let j = 0;
    while (j < TINTS.length - 2 && TINTS[j + 1][0] < h) j++;
    const [h0, a] = TINTS[j], [h1, b] = TINTS[j + 1];
    const f = clamp((h - h0) / Math.max(1e-3, h1 - h0), 0, 1);
    return oklchRgb(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
  };
  // Row 0: the land from 0 up. Row 1: the sea from 0 down.
  const land = Array.from({ length: 256 }, (_, i) => at((i / 255) * H_MAX));
  const sea = Array.from({ length: 256 }, (_, i) => at(Math.min(-0.02, (i / 255) * H_MIN)));
  return [...land, ...sea];
}

/* ---------- view ---------- */
// The square sheet covers the stage; its centre sits at the stage's centre.
function layout() {
  s = Math.max(cssW, cssH) / N * zoom;
  org = [cen[0] - cssW / 2 / s - 0.5, cen[1] - cssH / 2 / s - 0.5];
}
// The sheet spans cells -0.5 to N - 0.5; the stage may show more.
const outSheet = (cx, cy) => cx < -0.5 || cy < -0.5 || cx > N - 0.5 || cy > N - 0.5;
const baseS = () => Math.max(cssW, cssH) / N;
// The cell under a stage point for a zoom z and a centre c.
const cellAt = (z, c, x, y) => [c[0] + (x - cssW / 2) / (baseS() * z) - 0.5, c[1] + (y - cssH / 2) / (baseS() * z) - 0.5];
// The centre that puts a cell under a stage point at zoom z.
// The globe under the sheet lets the view run half a sheet past its edge.
const centreFor = (cell, x, y, z, lo = 0, hi = N) => [clamp(cell[0] + 0.5 - (x - cssW / 2) / (baseS() * z), lo, hi), clamp(cell[1] + 0.5 - (y - cssH / 2) / (baseS() * z), lo, hi)];
// Sets the target zoom about a stage point; the cell there stays put.
function zoomAbout(x, y, f) {
  const cell = cellAt(tz, tc, x, y);
  tz = clamp(tz * f, ZMIN, ZMAX);
  // Past the sheet's own limit the view centres on the sheet for the globe.
  if (tz < 0.6) { tc = [N / 2, N / 2]; zAnc = null; poke(); return; }
  tc = centreFor(cell, x, y, tz);
  zAnc = { cell, x, y };
  poke();
}
// A wheel or key zoom about a stage point. Off the egg both images scale about that point.
// The turn does not change, so nothing turns or bends while the zoom eases.
function zoomBy(x, y, f) {
  anchor = null;
  if (egg) { zoomAbout(x, y, f); return; }
  // A zoom stops the spin at once.
  gVel = [0, 0];
  tz = clamp(tz * f, ZMIN, ZMAX); zAnc = null;
  anchor = makeAnchor(x, y);
  poke();
}
// The anchor for a zoom about (x, y): the flat image's grid cell there, and the disc centre's offset in radii.
// A hidden image first takes the visible image's spot under (x, y), so the two images agree there.
function makeAnchor(x, y) {
  const w = takeOver(zoom), r = rAt(zoom), o = orthoC();
  let cell = cellAt(zoom, cen, x, y), rel = [(o[0] - x) / r, (o[1] - y) / r];
  if (w >= 1) {
    // The globe is hidden: it takes the flat turn, and its disc moves to show the flat spot under the point.
    [gYaw, gPitch, gRoll] = flatT;
    const e = dirOfCell(cell[0], cell[1]), gc = globeCen();
    rel = e[2] > 0 ? [-e[0], e[1]] : [(gc[0] - x) / r, (gc[1] - y) / r];
  } else if (w <= 0) {
    // The flat image is hidden: it faces the globe spot that reaches the stage's middle at G0.
    const qx = (x - o[0]) / r, qy = (y - o[1]) / r, rr = qx * qx + qy * qy;
    let n = [0, 0, 1];
    if (rr < 1) n = [qx, -qy, Math.sqrt(1 - rr)];
    // Off the disc the zoom goes about the disc's centre.
    else { x = o[0]; y = o[1]; rel = [0, 0]; }
    const r0 = rAt(G0), mx = (cssW / 2 - x) / r0 - rel[0], my = (cssH / 2 - y) / r0 - rel[1], mm = mx * mx + my * my;
    const f = mm < 1 ? [mx, -my, Math.sqrt(1 - mm)] : n, G = turnMat(gYaw, gPitch, gRoll);
    flatT = turnOf(mul3(G, turnMat(Math.atan2(f[0], f[2]), -Math.asin(clamp(f[1], -1, 1)))));
    // Its grid moves so it shows the globe spot under the point.
    cell = cellOfDir(mulT(turnMat(...flatT), mulV(G, n)));
  }
  // A zoom that ends on the flat map keeps the view within half a sheet of the edge.
  const inside = cen[0] >= -N / 2 && cen[0] <= N * 1.5 && cen[1] >= -N / 2 && cen[1] <= N * 1.5;
  return { x, y, cell, rel, lim: inside && takeOver(tz) >= 1 };
}
function resetView() {
  zAnc = null; anchor = null; oc = null;
  // Off the egg a shown globe and the flat image then face the same way about the sheet's middle.
  if (!egg && takeOver(zoom) < 1) lockFlat();
  tz = 1; tc = [N / 2, N / 2];
  poke();
}
// Pan and pinch skip the ease: the current view takes the target at once.
function snapView() { zoom = tz; cen = [...tc]; zAnc = null; anchor = null; oc = null; }
// A pan or pinch off the egg: the spot under (x0, y0) goes to (x1, y1) at zoom z.
// On the plain globe it turns the globe; elsewhere both images move and scale as one.
// Returns false on the egg; the caller pans the plain way.
function moveView(x0, y0, x1, y1, z) {
  if (egg) return false;
  z = clamp(z, ZMIN, ZMAX);
  gVel = [0, 0]; zAnc = null; anchor = null;
  const o = orthoC(), r = rAt(zoom), qx = (x0 - o[0]) / r, qy = (y0 - o[1]) / r, rr = qx * qx + qy * qy;
  if (takeOver(zoom) <= 0 && takeOver(z) <= 0 && rr < 1) {
    const P = mulV(globeRot(), [qx, -qy, Math.sqrt(1 - rr)]);
    const t = solveTurn(P, x1, y1, rAt(z), o[0], o[1], gYaw, gPitch, gRoll);
    gYaw = wrapA(t[0]); gPitch = t[1];
    zoom = tz = z;
    lockFlat();
  } else {
    const c = cellAt(zoom, cen, x0, y0), k = z / zoom, flat = takeOver(z) >= 1;
    oc = [x1 + (o[0] - x0) * k, y1 + (o[1] - y0) * k];
    zoom = tz = z;
    cen = flat ? centreFor(c, x1, y1, z, -N / 2, N * 1.5) : centreFor(c, x1, y1, z, -Infinity, Infinity);
  }
  tc = [...cen];
  layout();
  viewJump = true;
  poke();
  return true;
}
// The flat image takes the globe's turn and puts its middle cell under the disc's centre.
// So both images turn as one.
function lockFlat() {
  flatT = [gYaw, gPitch, gRoll];
  const o = orthoC();
  cen = centreFor([N / 2 - 0.5, N / 2 - 0.5], o[0], o[1], zoom, -Infinity, Infinity);
  tc = [...cen];
}
function jumpView(cell, x, y, z) {
  zoom = tz = clamp(z, ZMIN, ZMAX);
  cen = centreFor(cell, x, y, zoom);
  tc = [...cen];
  anchor = null;
  viewJump = true;
  poke();
}
// The globe's radius for a zoom, and its centre for a sheet centre c.
const rAt = z => N * baseS() * z / (2 * Math.sin(PATCH));
const centreAt = (c, z) => { const q = baseS() * z; return [cssW / 2 + (N / 2 - c[0]) * q, cssH / 2 + (N / 2 - c[1]) * q]; };
const sstep = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// How far the sheet has taken over from the globe: 0 at G1, 1 at G0.
const takeOver = z => sstep((z - G1) / (G0 - G1));
// The front: the flat image's turn. A cut for it centres the new sheet on the flat image's middle.
const frontTurn = () => [...flatT];
const turned = () => !!(flatT[0] || flatT[1] || flatT[2]);
// True when the sheet's middle is more than 0.02 rad from that front.
// Off the egg a cut for the front may still be in flight; the map then faces that front.
const cutting = () => wgBusy?.kind === 'globe' || wgReady?.kind === 'globe';
function sheetOff() {
  if (egg) return false;
  const t = frontTurn();
  return Math.acos(clamp(Math.cos(t[0]) * Math.cos(t[1]), -1, 1)) > 0.02;
}
// An unedited sheet cut from the planet matches any other cut where they overlap.
const matches = () => fromWorld && !dirty;
// True when the sheet shows on the stage: a 5 by 5 grid of stage points looks for its cells.
function sheetSeen() {
  if (takeOver(zoom) <= 0.02) return false;
  const R3 = turnMat(...flatT);
  for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) {
    const g = cellAt(zoom, cen, cssW * i / 4, cssH * j / 4);
    if (!outSheet(...cellOfDir(mulV(R3, dirOfCell(g[0], g[1]))))) return true;
  }
  return false;
}
// The globe's disc centre: its own, or under the sheet's middle.
const orthoC = () => oc || globeCen();
// The anchor scales both images about (x, y): the grid cell stays under it, and the disc keeps its offset in radii.
// The turn stays fixed, so each image stays true at every frame.
function anchorStep() {
  const { x, y, cell, rel, lim } = anchor, r = rAt(zoom);
  oc = [x + rel[0] * r, y + rel[1] * r];
  const lo = lim ? -N / 2 : -Infinity, hi = lim ? N * 1.5 : Infinity;
  cen = centreFor(cell, x, y, zoom, lo, hi); tc = centreFor(cell, x, y, tz, lo, hi);
  zAnc = null;
  if (zoom === tz) anchor = null;
}
// Starts the settle: the map's turn goes to zero at once, and the turned image fades out over it.
// The two images agree at the anchor, or at the stage's middle.
function startSettle() {
  const M0 = turnMat(...flatT);
  const conv = c => cellOfDir(mulV(M0, dirOfCell(c[0], c[1])));
  const x = anchor ? anchor.x : cssW / 2, y = anchor ? anchor.y : cssH / 2;
  const c = conv(cellAt(zoom, cen, x, y)), ct = conv(cellAt(tz, tc, x, y));
  flatT = [0, 0, 0];
  if (anchor) anchor.cell = conv(anchor.cell);
  if (zAnc) zAnc.cell = conv(zAnc.cell);
  cen = centreFor(c, x, y, zoom, -Infinity, Infinity); tc = centreFor(ct, x, y, tz, -Infinity, Infinity);
  settle = { M0: Float32Array.from(M0), f: 0, x, y };
}
// The turned image's top-left cell: it agrees with the map at the settle's point.
function settleOrg() {
  const { M0, x, y } = settle, g = cellAt(zoom, cen, x, y);
  const c = cellOfDir(mulT(M0, dirOfCell(g[0], g[1])));
  const c0 = centreFor(c, x, y, zoom, -Infinity, Infinity);
  return [c0[0] - cssW / 2 / s - 0.5, c0[1] - cssH / 2 / s - 0.5];
}
// Moves the view toward its target. Returns 0 at rest, 1 moving, 2 just settled.
function stepView(dt) {
  // The zoom never waits: the globe under the sheet shows until a new sheet lands.
  const tzE = tz;
  const eased = zoom !== tzE || cen[0] !== tc[0] || cen[1] !== tc[1];
  if (eased) {
    const k = calm ? 1 : 1 - Math.exp(-dt / 0.12);
    zoom *= Math.pow(tzE / zoom, k);
    if (zAnc) cen = centreFor(zAnc.cell, zAnc.x, zAnc.y, zoom);
    else cen = [cen[0] + (tc[0] - cen[0]) * k, cen[1] + (tc[1] - cen[1]) * k];
    if (Math.abs(Math.log(tzE / zoom)) < 0.002 && Math.hypot(tc[0] - cen[0], tc[1] - cen[1]) * s < 0.3) { zoom = tzE; cen = [...tc]; zAnc = null; }
  }
  // The globe fades in under G0 and turns back to face the sheet as it leaves.
  const ga = calm ? (zoom < (G0 + G1) / 2 ? 1 : 0) : clamp((G0 - zoom) / (G0 - G1), 0, 1);
  const gaS = ga * ga * (3 - 2 * ga);
  let globeMoving = gaS !== gA;
  gA = gaS;
  syncNew();
  if (egg) ink.style.opacity = String(1 - gA);
  else {
    // The ink follows the flat image and fades with it. A turned map has no ink.
    const to = turned() ? 0 : 1;
    inkA = calm ? to : inkA + clamp(to - inkA, -dt / 0.12, dt / 0.2);
    inkBusy = inkA !== to;
    const op = inkA * takeOver(zoom);
    if (op !== inkOp) { inkOp = op; ink.style.opacity = String(op); }
  }
  // The new sheet's terrain fades in on the globe.
  if (patchA < 1) { patchA = calm ? 1 : Math.min(1, patchA + dt / PATCH_FADE); globeMoving = true; }
  // A new sheet lands in one frame; the planet frame keeps the image still.
  // A sheet that does not match the old one waits until the old one fades out.
  // A sheet that does not match the old one lands only where the old one is out of sight.
  // Back on the map with the old one in view, it is dropped and the old sheet stays.
  if (wgReady) {
    if (wgReady.force || gA > 0.98 || matches() || !sheetSeen()) { adoptWorld(); globeMoving = true; }
    else if (gA < 0.5) wgReady = null;
  }
  // A turn left on the flat map, with no cut for it in flight, settles: no turn eases.
  if (!egg) {
    if (settle && takeOver(zoom) < 1) settle = null;
    if (!settle && takeOver(zoom) >= 1 && turned() && !cutting() && !gDrag) startSettle();
    if (settle) {
      settle.f = calm ? 1 : Math.min(1, settle.f + dt / SETTLE_T);
      if (settle.f >= 1) settle = null;
      globeMoving = true;
    }
  }
  if (!gDrag && (gVel[0] || gVel[1])) {
    gYaw += gVel[0] * dt; gPitch = clamp(gPitch + gVel[1] * dt, -1.3, 1.3);
    const k = Math.exp(-dt / 0.6);
    gVel = [gVel[0] * k, gVel[1] * k];
    if (Math.hypot(gVel[0], gVel[1]) < 0.01 || calm) gVel = [0, 0];
    if (!egg) lockFlat();
    globeMoving = true;
  }
  // The egg's fixed sheet takes the globe back to face it.
  if (egg && tz >= G1 && (gYaw || gPitch)) {
    const k = calm ? 1 : 1 - Math.exp(-dt / 0.2);
    gYaw *= 1 - k; gPitch *= 1 - k;
    if (Math.abs(gYaw) + Math.abs(gPitch) < 1e-3) gYaw = gPitch = 0;
    globeMoving = true;
  }
  if (anchor && !egg) anchorStep();
  if (globeMoving && gA > 0) lastTurnAt = performance.now();
  maybeAsk();
  if (eased || viewJump || globeMoving) { viewJump = false; viewWas = true; layout(); return 1; }
  if (viewWas) { viewWas = false; return 2; }
  return 0;
}
const toCell = (x, y) => [org[0] + x / s, org[1] + y / s];
const toCss = (cx, cy) => [(cx - org[0]) * s, (cy - org[1]) * s];
// Labels keep clear of the stage's edges and of the bar.
function labelView() {
  const c = ui.cover?.() || { top: 0, bottom: 0, rects: [] };
  const m = 18;
  let [x0, y0] = toCell(m, m + (c.top || 0) * 0.5), [x1, y1] = toCell(cssW - m, cssH - m - (c.bottom || 0) * 0.6);
  // Nothing is searched outside the sheet.
  x0 = Math.max(x0, -0.5); y0 = Math.max(y0, -0.5); x1 = Math.min(x1, N - 0.5); y1 = Math.min(y1, N - 0.5);
  const rects = c.rects || [];
  return {
    s, box: [x0, y0, x1, y1],
    ok(x, y, w) {
      if (outSheet(x, y)) return false;
      const [px, py] = toCss(x, y);
      const hw = w / 2 + 6;
      // No height stands in a lake or next to a summit mark.
      if (W.levelAt(x, y) !== null) return false;
      for (const m of peaks.list) { const [mx, my] = toCss(m.x, m.y); if (Math.abs(mx + 14 - px) < hw + 24 && Math.abs(my - py) < 14) return false; }
      if (px - hw < m || px + hw > cssW - m || py < m + 6 || py > cssH - m - 6) return false;
      for (const r of rects) if (px + hw > r.x0 - 8 && px - hw < r.x1 + 8 && py > r.y0 - 14 && py < r.y1 + 14) return false;
      return true;
    },
  };
}

// The ink layer shows only on an unturned map: the sheet's mapping matches the stage then.
// inkA fades it in after a turn goes; inkOp is its opacity, inkA times the sheet's cover.
let inkA = 1, inkBusy = false, inkOp = 1;
let sizeKey = '';
function resize(force = false) {
  if (!gl || !R) return;
  const r = stage.getBoundingClientRect();
  cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
  dpr = D.dpr(cssW, cssH);
  const c = ui.cover?.() || { top: 0, bottom: 0 };
  const key = [cssW, cssH, dpr, c.top || 0, c.bottom || 0].map(v => Math.round(v * 100)).join();
  if (!force && key === sizeKey) return;
  sizeKey = key;
  R.resize(Math.round(cssW * dpr), Math.round(cssH * dpr));
  ink.width = Math.round(cssW * dpr); ink.height = Math.round(cssH * dpr);
  layout();
  peaks.update(0, labelView(), true, true, true);
  labels.update(0, labelView(), true, true);
  labels.scan(labelView());
  draw();
  drawInk();
}

/* ---------- labels ---------- */
const LABEL_FONT = `600 ${FONT_PX}px B612, "Avenir Next", system-ui, sans-serif`;
const labels = makeLabels(T, {
  max: MAX_LABELS,
  measure: t => { ictx.font = LABEL_FONT; return ictx.measureText(t).width + 2; },
});
const labA = new Float32Array(MAX_LABELS * 4), labB = new Float32Array(MAX_LABELS * 4);

/* ---------- drawing ---------- */
function draw() {
  if (!R) return;
  let n = 0;
  for (const l of labels.list) {
    if (n >= MAX_LABELS || l.a <= 0) continue;
    const [x, y] = toCss(l.x, l.y);
    labA.set([x * dpr, y * dpr, Math.cos(l.ang), Math.sin(l.ang)], n * 4);
    labB.set([(l.w / 2 + 2.5) * dpr, 5.2 * dpr, l.a, 0], n * 4);
    n++;
  }
  // A summit mark cuts the lines under its triangle and its number.
  for (const m of peaks.list) {
    if (n >= MAX_LABELS || m.a <= 0) continue;
    const [x, y] = toCss(m.x, m.y), w = markW(m);
    labA.set([(x + w / 2 - 5) * dpr, y * dpr, 1, 0], n * 4);
    labB.set([(w / 2 + 3) * dpr, 6.5 * dpr, m.a, 0], n * 4);
    n++;
  }
  const sheet = { org: [org[0] + 0.5 / (s * dpr), org[1] + 0.5 / (s * dpr)], px: 1 / (s * dpr), dpr, frame: calm ? 0 : frameNo, relief: 5.5, labA, labB, labN: n, mode: MAPS.indexOf(mapMode), sea: T.sea };
  // A made land eases into the planet, so the globe treats its edge as cut from it.
  const globe = { cen: globeCen().map(v => v * dpr), r: globeR() * dpr, a: gA, rot: globeRot(), sea: T.sea, dpr, egg, world, fromWorld: fromWorld || (!egg && T.fit), patchA };
  // The egg: the sheet, then the globe over it as it fades in.
  if (egg) {
    R.draw(sheet);
    if (gA > 0) R.drawGlobe(globe);
    return;
  }
  // Off the egg the globe lies under the sheet at every zoom; the sheet melts into it.
  // From G1 to G0 the globe image and the flat image crossfade; each keeps its true shape.
  const w = takeOver(zoom), sheetA = w, o = orthoC();
  const flat = !turned();
  const view = {
    org: sheet.org, px: sheet.px, warp: w, flat, ortho: [o[0] * dpr, o[1] * dpr, globeR() * dpr], rot: Float32Array.from(turnMat(...flatT)), grot: globe.rot,
    feather: FEATHER, mode: sheet.mode, relief: sheet.relief, sheetA, keep, patchA, oldBox,
    cover: sheetA >= 1 && patchA >= 1,
  };
  // The globe is skipped when the sheet's solid part fills the stage.
  const [ax, ay] = toCell(0, 0), [bx, by] = toCell(cssW, cssH), m = FEATHER * 1.25 - 0.5;
  const hidden = view.cover && flat && ax > m && ay > m && bx < N - 1 - m && by < N - 1 - m;
  if (!hidden) R.drawGlobe({ ...globe, view });
  if (sheetA <= 0) return;
  R.draw({ ...sheet, view });
  // The settle: the turned image lies over the unturned map and fades out.
  if (settle) {
    const g = settleOrg(), f = sstep(settle.f);
    const v0 = { ...view, org: [g[0] + 0.5 / (s * dpr), g[1] + 0.5 / (s * dpr)], flat: false, rot: settle.M0, sheetA: sheetA * (1 - f) };
    R.draw({ ...sheet, labN: 0, view: v0 });
  }
}
// The globe sits mid-stage, clear of the bar.
// The globe's sheet patch matches the flat sheet's size on screen.
// So zoom drives the globe's radius, and the fade has no jump.
const globeR = () => rAt(zoom);
const globeCen = () => toCss(N / 2 - 0.5, N / 2 - 0.5);
// The turn as a column-major matrix: yaw about the axis, then pitch, then the roll.
const globeRot = () => Float32Array.from(turnMat(gYaw, gPitch, gRoll));
// The ink layer: labels in the contour brown, and the brush ring.
function drawInk() {
  if (!ictx) return;
  // A turned map or the plain globe keeps the old ink, faded out, and draws nothing new.
  if (!egg && (turned() || takeOver(zoom) <= 0)) return;
  ictx.setTransform(1, 0, 0, 1, 0, 0);
  ictx.clearRect(0, 0, ink.width, ink.height);
  ictx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawRivers();
  ictx.textAlign = 'center';
  ictx.textBaseline = 'middle';
  // A full lake shows its level, in blue italic, over its deepest point.
  ictx.font = `italic ${LABEL_FONT}`;
  ictx.fillStyle = 'rgb(28 70 130)';
  for (const L of W.lakes) {
    if (L.area < 500 || L.cur < L.level - 0.3) continue;
    const [x, y] = toCss(L.deep % N, Math.floor(L.deep / N));
    if (x < 20 || y < 20 || x > cssW - 20 || y > cssH - 20) continue;
    ictx.globalAlpha = 0.85;
    ictx.fillText(String(Math.round(L.level)), x, y);
  }
  ictx.font = LABEL_FONT;
  drawSummits();
  for (const l of labels.list) {
    if (l.a <= 0) continue;
    const [x, y] = toCss(l.x, l.y);
    ictx.save();
    ictx.translate(x, y);
    ictx.rotate(l.ang);
    ictx.globalAlpha = l.a;
    ictx.fillStyle = 'rgb(96 52 24)';
    ictx.fillText(l.text, 0, 0.5);
    ictx.restore();
  }
  // Each impact sends one thin ring out, fading as it spreads.
  ictx.globalAlpha = 1;
  ictx.lineWidth = 1.5;
  ictx.setLineDash([]);
  for (const k of strikes) {
    const p = k.el / RING_T;
    if (p >= 1) continue;
    const [x, y] = toCss(k.x, k.y);
    ictx.strokeStyle = `rgb(96 52 24 / ${(0.6 * (1 - p) ** 1.5).toFixed(3)})`;
    ictx.beginPath();
    ictx.arc(x, y, k.r * 3 * s * (1 - (1 - p) ** 3), 0, Math.PI * 2);
    ictx.stroke();
  }
  // The brush ring shows the hill's reach under a mouse.
  const sizing = sizeShow > 0;
  const show = press.down || (press.hover && press.kind === 'mouse') || sizing;
  if (show && started) {
    const [x, y] = press.down ? [press.x, press.y] : press.hover ? [press.hx, press.hy] : [cssW / 2, cssH / 2];
    const mode = press.down ? press.mode : altDown ? 'dig' : tool;
    // A meteor's ring is its crater; the other rings are 2 sigma.
    const r = (mode === 'meteor' ? craterR(brushV) : sigmaOf(brushV) * 2) * s;
    const dig = mode === 'dig', meteor = mode === 'meteor';
    ictx.globalAlpha = 1;
    ictx.lineWidth = 1.25;
    ictx.strokeStyle = dig ? 'rgb(20 50 92 / 0.55)' : mode === 'smooth' ? 'rgb(60 60 40 / 0.5)' : meteor ? 'rgb(130 40 16 / 0.6)' : 'rgb(70 36 14 / 0.5)';
    ictx.setLineDash(dig ? [3, 4] : mode === 'smooth' ? [1, 3.5] : meteor ? [7, 3] : []);
    ictx.beginPath();
    ictx.arc(x, y, r * (press.down ? 1 - 0.08 * press.k : 1), 0, Math.PI * 2);
    ictx.stroke();
    ictx.setLineDash([]);
    // A small survey mark at the centre: a cross, or a bar for digging.
    ictx.lineWidth = 1.5;
    ictx.beginPath();
    if (mode === 'smooth') ictx.arc(x, y, 3.5, 0, Math.PI * 2);
    else if (meteor) { ictx.moveTo(x - 4, y - 4); ictx.lineTo(x + 4, y + 4); ictx.moveTo(x + 4, y - 4); ictx.lineTo(x - 4, y + 4); }
    else {
      ictx.moveTo(x - 5, y); ictx.lineTo(x + 5, y);
      if (!dig) { ictx.moveTo(x, y - 5); ictx.lineTo(x, y + 5); }
    }
    ictx.stroke();
    // The reach in kilometres stands at the ring's top.
    if (sizing) {
      const km = (tool === 'meteor' ? craterR(brushV) : sigmaOf(brushV) * 2) * 0.04;
      ictx.font = LABEL_FONT;
      ictx.fillStyle = 'rgb(70 36 14 / 0.85)';
      ictx.fillText(`${km.toFixed(1)} km`, x, y - r - 9);
    }
  }
  // The legend stands over the labels.
  drawLegend();
  drawSeaLevel();
}
// The sea level in metres, bottom left above the bar, while it is not zero.
function drawSeaLevel() {
  if (Math.abs(T.sea) < 0.5) return;
  const txt = `Sea level ${T.sea < 0 ? '\u2212' : ''}${Math.abs(Math.round(T.sea)).toLocaleString('en-US')} m`;
  const bottom = ui.cover?.()?.bottom || 0;
  ictx.save();
  ictx.font = LABEL_FONT;
  ictx.textAlign = 'left';
  ictx.textBaseline = 'middle';
  const w = ictx.measureText(txt).width + 16, h = 24, x = 12, y = cssH - bottom - 12 - h - (egg ? 20 : 0);
  ictx.globalAlpha = 1;
  ictx.beginPath();
  ictx.roundRect(x, y, w, h, 4);
  ictx.fillStyle = 'rgb(246 240 226 / 0.85)';
  ictx.fill();
  ictx.lineWidth = 1;
  ictx.strokeStyle = 'rgb(96 52 24 / 0.4)';
  ictx.stroke();
  ictx.fillStyle = 'rgb(96 52 24)';
  ictx.fillText(txt, x + 8, y + h / 2 + 0.5);
  ictx.restore();
}
// The legend of a map colouring: swatches from the shader's own colour lists.
const css = c => `rgb(${c.map(v => Math.round(v * 255)).join(' ')})`;
const LEGENDS = {
  bathy: { title: 'Depth', rows: [[5, '0 m'], [55, '50 m'], [105, '100 m'], [205, '200 m'], [405, '400 m']].map(([d, t]) => [css(bathyAt(d)), t]) },
  slope: { title: 'Slope', rows: ['<5\u00b0', '15\u00b0', '25\u00b0', '35\u00b0', '45\u00b0', '>45\u00b0'].map((t, i) => [css(SLOPE_COLS[i]), t]) },
  geo: { title: 'Rock', rows: ['Alluvium', 'Sandstone', 'Limestone', 'Shale', 'Marl', 'Granite'].map((t, i) => [css(GEO_COLS[i]), t]) },
};
function drawLegend() {
  const L = LEGENDS[mapMode];
  if (!L) return;
  const top = ui.cover?.()?.top || 0;
  const x = 12, y = 12 + top, pad = 8, row = 16, sw = 14;
  ictx.save();
  ictx.font = LABEL_FONT;
  let tw = ictx.measureText(L.title).width;
  for (const [, t] of L.rows) tw = Math.max(tw, sw + 6 + ictx.measureText(t).width);
  const w = tw + pad * 2, h = pad * 2 + row * (L.rows.length + 1) - 2;
  ictx.globalAlpha = 1;
  ictx.beginPath();
  ictx.roundRect(x, y, w, h, 4);
  ictx.fillStyle = 'rgb(246 240 226 / 0.85)';
  ictx.fill();
  ictx.lineWidth = 1;
  ictx.strokeStyle = 'rgb(96 52 24 / 0.4)';
  ictx.stroke();
  ictx.textAlign = 'left';
  ictx.textBaseline = 'middle';
  ictx.fillStyle = 'rgb(96 52 24)';
  ictx.fillText(L.title, x + pad, y + pad + row / 2);
  L.rows.forEach(([c, t], i) => {
    const ry = y + pad + row * (i + 1);
    ictx.fillStyle = c;
    ictx.fillRect(x + pad, ry + 2, sw, row - 4);
    ictx.strokeRect(x + pad + 0.5, ry + 2.5, sw - 1, row - 5);
    ictx.fillStyle = 'rgb(96 52 24)';
    ictx.fillText(t, x + pad + sw + 6, ry + row / 2 + 0.5);
  });
  ictx.restore();
}
// Rivers and streams: blue lines, as wide as the water they carry.
// The flow counts the cells that drain through each point.
const flowW = (f, min) => Math.max(min, Math.min(3.4, 0.45 + 0.5 * Math.log2(f / STREAM + 1)));
const wetAt = (cx, cy) => W.levelAt(cx, cy) !== null || (T.at(cx, cy) < T.sea && T.wetAt(cx, cy));
function drawRivers() {
  ictx.lineCap = 'round';
  ictx.lineJoin = 'round';
  drawPlumes();
  ictx.strokeStyle = 'rgb(30 82 148)';
  for (const t of W.streams) drawRun(t, 0.45, 0.8);
  for (const r of W.rivers) drawRun(r, 0.9, 0.9);
  ictx.globalAlpha = 1;
}
function drawRun(r, min, alpha) {
  const n = Math.min(r.pts.length, Math.floor(r.g));
  if (n < 2) return;
  // Short runs of the path, each as wide as its flow.
  const RUN = 8;
  ictx.globalAlpha = alpha;
  for (let i = 0; i < n - 1; i += RUN) {
    const j = Math.min(n - 1, i + RUN);
    ictx.lineWidth = r.flow ? flowW(r.flow[i], min) : Math.min(2.4, 0.9 + i / 160);
    ictx.beginPath();
    // A river under water is hidden: the lake or the sea takes it.
    let pen = false;
    for (let k = i; k <= j; k++) {
      const [cx, cy] = r.pts[k];
      if (wetAt(cx, cy) || V.th[Math.round(cy) * N + Math.round(cx)] > 0.3) { pen = false; continue; }
      const [x, y] = toCss(cx, cy);
      if (!pen) { ictx.moveTo(x, y); pen = true; } else ictx.lineTo(x, y);
    }
    ictx.stroke();
  }
}
// A river that reaches the sea leaves a pale fan of silt off its mouth.
function drawPlumes() {
  for (const r of W.rivers.concat(W.streams)) {
    const n = r.pts.length;
    if (!r.flow || n < 4 || r.g < n) continue;
    const [ex, ey] = r.pts[n - 1];
    if (!(T.at(ex, ey) < T.sea && T.wetAt(ex, ey))) continue;
    // The mouth: the last dry point; the fan points the way the river runs.
    let m = n - 1;
    while (m > 0 && wetAt(...r.pts[m])) m--;
    const [mx, my] = r.pts[m], [px, py] = r.pts[Math.max(0, m - 3)];
    const f = r.flow[m];
    if (f < STREAM * 2) continue;
    const len = Math.min(26, 3 + Math.sqrt(f / STREAM) * 2.6) * s;
    const ang = Math.atan2(my - py, mx - px);
    const [x, y] = toCss(mx, my);
    ictx.save();
    ictx.translate(x, y);
    ictx.rotate(ang);
    ictx.scale(1, 0.62);
    const g = ictx.createRadialGradient(len * 0.35, 0, 0, len * 0.35, 0, len);
    g.addColorStop(0, 'rgb(196 214 186 / 0.5)');
    g.addColorStop(0.5, 'rgb(170 204 196 / 0.22)');
    g.addColorStop(1, 'rgb(150 196 205 / 0)');
    ictx.fillStyle = g;
    ictx.globalAlpha = 1;
    ictx.beginPath();
    ictx.arc(len * 0.35, 0, len, 0, Math.PI * 2);
    ictx.fill();
    ictx.restore();
  }
}
// The width of a summit mark: the triangle, a gap and the number.
const markW = m => { ictx.font = LABEL_FONT; return 11 + ictx.measureText(String(Math.round(m.h))).width; };
function drawSummits() {
  ictx.textAlign = 'left';
  for (const m of peaks.list) {
    if (m.a <= 0) continue;
    const [x, y] = toCss(m.x, m.y);
    ictx.globalAlpha = m.a;
    ictx.fillStyle = 'rgb(52 30 18)';
    // A survey triangle marks the trig point.
    ictx.beginPath();
    ictx.moveTo(x, y - 4.6); ictx.lineTo(x + 4.4, y + 3); ictx.lineTo(x - 4.4, y + 3); ictx.closePath();
    ictx.fill();
    ictx.fillText(String(Math.round(m.h)), x + 7, y + 0.5);
  }
  ictx.textAlign = 'center';
  ictx.globalAlpha = 1;
}

/* ---------- the brush at work ---------- */
// The press eases in and out, so the land swells and settles smoothly.
function work(dt) {
  const want = press.down ? 1 : 0;
  const tau = press.down ? 0.16 : 0.12;
  press.k += (want - press.k) * (calm ? 1 : 1 - Math.exp(-dt / tau));
  if (!press.down && press.k < 0.01) press.k = 0;
  if (press.k <= 0) { press.px = press.x; press.py = press.y; return 0; }
  // Lava pours from its vent in the frame loop; the brush moves no land.
  if (press.mode === 'lava') { press.px = press.x; press.py = press.y; return 0; }
  const sig = sigmaOf(brushV);
  const dig = press.mode === 'dig';
  const sign = dig ? -1 : 1;
  // Digging is a little slower, so valleys read as cut.
  const amount = sign * RATE * (dig ? 0.8 : 1) * press.k * dt * (calm ? 0.6 : 1);
  // A fast drag lays the land along its path, not in dots.
  const [ax, ay] = toCell(press.px, press.py), [bx, by] = toCell(press.x, press.y);
  // The brush does not work outside the sheet.
  if (outSheet(bx, by)) { press.px = press.x; press.py = press.y; return 0; }
  const dist = Math.hypot(bx - ax, by - ay);
  const n = Math.max(1, Math.ceil(dist / (sig * 0.3)));
  if (press.mode === 'smooth') {
    // Smoothing moves each cell part of the way to its local mean.
    const k = 6 * dt * press.k * (1 + 0.5 * dist / sig) / n * (calm ? 0.6 : 1);
    let crossed = 0;
    for (let i = 1; i <= n; i++) crossed += T.soften(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, sig, k);
    press.px = press.x; press.py = press.y;
    return crossed + 1;
  }
  // A drag also lays land by the distance it covers, so a swept ridge rises.
  // Six metres per cell of travel gives a ridge about 2.5 sigma times six high.
  const each = (amount + sign * 6 * dist * press.k * (calm ? 0.6 : 1)) / n;
  let crossed = 0;
  for (let i = 1; i <= n; i++) {
    const f = i / n;
    crossed += T.brush(ax + (bx - ax) * f, ay + (by - ay) * f, sig, each);
  }
  press.px = press.x; press.py = press.y;
  return crossed + 1;
}

/* ---------- the meteor ---------- */
// One tap makes one impact: the crater grows over half a second, then a ring spreads.
function strike(cx, cy) {
  const r = craterR(brushV);
  const pan = clamp(toCss(cx, cy)[0] / Math.max(1, cssW) * 2 - 1, -1, 1);
  // An impact still growing finishes first, so two craters never fight over a cell.
  for (const k of strikes) if (!k.done) { T.craterApply(k.plan, 1); k.done = true; }
  const inSea = T.at(cx, cy) < T.sea && T.wetAt(cx, cy);
  snd.impact(pan, (r - 4) / 22);
  if (inSea) snd.splash(pan, 1);
  W.pressed();
  dirty = true;
  const plan = T.craterPlan(cx, cy, r);
  if (calm) T.craterApply(plan, 1);
  else strikes.push({ x: cx, y: cy, r, plan, el: 0, done: false });
  // The crater may become a lake.
  fillWant = true;
  poke();
}
// Grows each crater and ages each ring. Returns true while the land changes.
function stepStrikes(dt) {
  if (!strikes.length) return false;
  let grew = false;
  for (const k of strikes) {
    k.el += dt;
    if (k.done) continue;
    const t = Math.min(1, k.el / METEOR_T);
    T.craterApply(k.plan, 1 - (1 - t) ** 3);
    grew = true;
    if (t >= 1) k.done = true;
  }
  strikes = strikes.filter(k => k.el < RING_T);
  return grew;
}

/* ---------- the sea level ---------- */
// Drain lowers the sea to just under the deepest floor; a second press fills it again.
function toggleDrain() {
  if (!R) return;
  drained = !drained;
  dirty = true;
  const to = drained ? SEA_LOW : 0, from = T.sea;
  if (calm) { seaMove = null; T.setSea(to); fillWant = true; poke(); return; }
  seaMove = { from, to, t: 0, dur: Math.max(0.6, SEA_T * Math.abs(to - from) / Math.abs(SEA_LOW)), fillT: 0 };
  poke();
}
function stepSea(dt) {
  const m = seaMove;
  m.t = Math.min(1, m.t + dt / m.dur);
  const f = m.t * m.t * (3 - 2 * m.t);
  // The shore finds the new level every fourth frame; a full flood costs a few ms.
  T.setSea(m.from + (m.to - m.from) * f, m.t >= 1 || frameNo % 4 === 0);
  // New lakes in the sea's old hollows: look again twice a second.
  m.fillT += dt;
  if (m.fillT >= 0.5 || m.t >= 1) { m.fillT = 0; fillWant = true; }
  if (m.t >= 1) seaMove = null;
}

/* ---------- a new land ---------- */
function newLand(kind = landKind) {
  if (!R) return;
  // A new land starts at sea level zero, with no impact in flight.
  seaMove = null; drained = false; strikes = []; V.clear();
  // Off the egg the new land keeps the planet and the turn: it lands in the same spot.
  // It is not cut from the planet, so it counts as edited and never streams.
  if (egg || kind === 'strangereal') { world = IDENT3(); gRoll = 0; }
  fromWorld = false; patchA = 1; keep = 0; dirty = true; anchor = null; wgDrop();
  T.setSea(0, false);
  const from = T.h.slice();
  // Only the boot path and the qa hook make the egg; N never does.
  egg = kind === 'strangereal' && !!maskBytes;
  // Off the egg the new land takes this spot's place in the store and eases into the planet.
  if (!egg) dropAt(world);
  T.generate(undefined, kind, maskBytes, egg ? null : { planet: { world, seed: planetSeed, stored } });
  const to = T.h.slice();
  labels.fadeAll();
  snd.newLand();
  drawInk();
  if (calm) { morph = null; labels.clear(); W.clear(); W.apply(fillLakes(T.h, N), true); peaks.update(0, labelView(), true, true, true); labels.scan(labelView()); poke(); return; }
  // The old land flows into the new over a second and a half.
  morph = { t: 0, from, to };
  T.h.set(from);
  poke();
}
// The sheet for a new front is cut in a worker. The page cuts it itself without one.
try {
  wgen = new Worker(new URL('./worldgen.js?v=20261213i', import.meta.url), { type: 'module' });
  wgen.onmessage = e => {
    // The planet's baked heights: a small grid first, then the full one.
    if (e.data.bake) { setPlanet({ data: e.data.data, w: e.data.bake[0], h: e.data.bake[1], pseed: e.data.pseed }); return; }
    // Rows of the grid with the stored sheets laid in.
    if (e.data.stamp) { patchPlanet(e.data); return; }
    if (!wgBusy || e.data.id !== wgBusy.id) return;
    wgReady = { ...e.data, turn: wgBusy.turn, force: wgBusy.force, done: wgBusy.done, kind: wgBusy.kind, reroll: wgBusy.reroll };
    wgBusy = null; poke();
  };
  wgen.onerror = e => { e.preventDefault?.(); wgen?.terminate(); wgen = null; wgBusy?.done?.(); wgBusy = null; poke(); };
  // The globe off the egg samples the planet from a grid the worker bakes once.
  wgen.postMessage({ bake: [256, 128] });
  wgen.postMessage({ bake: [1024, 512] });
} catch { wgen = null; }
// The planet grid the globe samples, kept for a lost context. A bigger grid replaces a smaller.
let planet = null;
// A grid baked for another planet seed is stale and dropped.
function setPlanet(p) {
  if ((p.pseed || 0) !== planetSeed || (planet && planet.w > p.w)) return;
  planet = p;
  if (R) { R.setPlanet(p.data, p.w, p.h); poke(); }
}
// Lays new rows into the planet grid; the copy kept for a lost context takes them too.
function patchPlanet(d) {
  if (d.pseed !== planetSeed || !planet || planet.w !== d.w) return;
  if (planet.data instanceof Uint16Array) planet.data.set(d.data, d.stamp[0] * d.w);
  if (R) { R.upPlanetRows(d.data, d.stamp[0], d.stamp[1]); poke(); }
}
// Re-roll: a new planet seed, a fresh planet grid and a fresh sheet for the front.
// The stored sheets go with the old planet. The small grid comes first, then the cut, then the full grid.
function reroll() {
  if (!R || egg) return;
  planetSeed = 1 + Math.floor(Math.random() * 0x7ffffffe);
  stored.length = 0; planet = null;
  wgDrop(); anchor = null; gVel = [0, 0];
  snd.newLand();
  if (wgen) { wgen.postMessage({ clear: true }); wgen.postMessage({ bake: [256, 128], pseed: planetSeed }); }
  else setPlanet({ data: bakePlanet(256, 128, planetSeed), w: 256, h: 128, pseed: planetSeed });
  askWorld(frontTurn(), true, null, 'globe', true);
  if (wgen) wgen.postMessage({ bake: [1024, 512], pseed: planetSeed });
  poke();
}
// A new land makes the work in flight stale; its result is dropped.
function wgDrop() { wgBusy?.done?.(); wgBusy = null; wgReady = null; }
// Asks for the sheet that faces the turn [yaw, pitch, roll]. One request flies at a time.
// kind: 'globe' for a new front, 'stream' for the flat map's next sheet.
// reroll: the cut is for a new planet; the old sheet is not stored.
function askWorld(turn, force = false, done = null, kind = 'globe', reroll = false) {
  if (!R || egg || wgBusy || wgReady) return false;
  // A made or edited sheet is stored first, so the cut lays it over the planet.
  if (!reroll && (dirty || !fromWorld)) stash();
  const wm = mul3(world, Float32Array.from(turnMat(turn[0], turn[1], turn[2])));
  const id = ++wgId, seed = T.seed;
  wgBusy = { id, turn, force, done, kind, reroll };
  if (wgen) { wgen.postMessage({ id, world: wm, seed, pseed: planetSeed }); return true; }
  // No worker: the page cuts the sheet at once, or takes a stored sheet back whole.
  wgSync ||= makeTerrain();
  const r = findReuse(stored, wm);
  let ww = wm, reuse = 0, sea = 0;
  if (r) { ww = Float32Array.from(r.world); reuse = r.id; sea = r.sea || 0; wgSync.adopt({ h: r.h, wet: wgSync.wet, rock: unpackRock(r.rock) }); wgSync.setSea(sea, true); }
  else { wgSync.setSea(0, false); wgSync.generate(seed, 'world', null, { world: wm, pseed: planetSeed, stored }); }
  wgReady = { id, world: ww, seed, h: wgSync.h, wet: wgSync.wet, rock: wgSync.rock, turn, force, done, kind, reroll, reuse, sea };
  wgBusy = null;
  return true;
}
// On the globe it asks as soon as the front is more than 0.02 rad off the sheet.
// On the flat map it asks for a sheet round the stage's middle once that is a quarter of a sheet out.
// Only an unedited sheet cut from the planet streams. One request flies at a time; idle frames ask nothing.
function maybeAsk() {
  if (egg || wgBusy || wgReady || gDrag) return;
  // A fast zoom may pass the globe first; the front is then asked for on the way in.
  if (gA > 0.5 || (anchor && takeOver(zoom) < 1)) { if (sheetOff()) askWorld(frontTurn()); return; }
  if (takeOver(zoom) < 1 || dirty || !fromWorld || turned() || settle) return;
  const d = dirOfCell(...cellAt(zoom, cen, cssW / 2, cssH / 2)), c = cellOfDir(d);
  if (Math.max(Math.abs(c[0] - (N / 2 - 0.5)), Math.abs(c[1] - (N / 2 - 0.5))) < 0.25 * N) return;
  askWorld([Math.atan2(d[0], d[2]), -Math.asin(clamp(d[1], -1, 1)), 0], false, null, 'stream');
}
// The new sheet takes the old one's place in one frame. The planet frame absorbs the turn,
// so the globe's image stays the same. Lakes, labels and peaks follow in later frames.
function adoptWorld() {
  const m = wgReady; wgReady = null;
  // A made or edited sheet goes to the store; a re-roll drops it with the old planet.
  if (!egg && !m.reroll && (dirty || !fromWorld)) stash();
  // An unedited planet sheet matches the new one where they overlap: its cells stay.
  const kept = fromWorld && !dirty && !m.reroll;
  // A stored sheet taken back whole brings its own frame; the turn comes from that frame.
  if (m.reuse) {
    m.turn = turnOf(mul3(transpose3(world), m.world));
    const e = stored.find(q => q.id === m.reuse);
    if (e) e.t = performance.now();
  }
  // An old cell's place on the new sheet, through the planet.
  const Tm = turnMat(m.turn[0], m.turn[1], m.turn[2] || 0);
  const toNew = (x, y) => cellOfDir(mulT(Tm, dirOfCell(x, y)));
  // Both images keep their planet frame, so neither moves. A cut for the front leaves no turn.
  const t = frontIn(m.turn, [gYaw, gPitch, gRoll]);
  flatT = frontIn(m.turn, flatT);
  if (Math.abs(flatT[0]) + Math.abs(flatT[1]) + Math.abs(flatT[2]) < 1e-6) flatT = [0, 0, 0];
  world = m.world;
  gYaw = t[0]; gPitch = t[1]; gRoll = t[2];
  const c0 = toNew(N / 2 - 0.5, N / 2 - 0.5);
  oldBox = [c0[0] - N / 2, c0[1] - N / 2, c0[0] + N / 2, c0[1] + N / 2];
  keep = kept ? 1 : 0;
  fromWorld = true; dirty = false; patchA = calm ? 1 : 0;
  seaMove = null; drained = false; strikes = []; V.clear(); morph = null;
  T.adopt(m);
  // A stored sheet keeps its sea level; the worker flooded it at that level.
  if (m.sea) { T.setSea(m.sea, false); drained = m.sea < 0; }
  W.clear();
  // The worker fills the lakes too; they land full, with their rivers run.
  if (m.lakes) W.apply(m.lakes, true); else fillWant = true;
  if (kept) {
    for (const l of labels.list) [l.x, l.y] = toNew(l.x, l.y);
    for (const p of peaks.list) [p.x, p.y] = toNew(p.x, p.y);
  } else labels.clear();
  landNew = 2;
  m.done?.();
}
function stepMorph(dt) {
  morph.t = Math.min(1, morph.t + dt / 1.5);
  const f = morph.t * morph.t * (3 - 2 * morph.t);
  const { from, to } = morph, h = T.h;
  for (let i = 0; i < h.length; i++) h[i] = from[i] + (to[i] - from[i]) * f;
  // The sea follows the morph every fourth frame; a full flood costs a few ms.
  T.refresh(frameNo % 4 === 0);
  // The new land gets its full set of labels once it stands still.
  if (morph.t >= 1) { morph = null; T.refresh(true); labels.scan(labelView()); }
}

/* ---------- frame loop ---------- */
// Lively while the land moves, the sea floods, or labels ease.
// There is no ambient motion: the loop sleeps when all of them stop.
function frame(now) {
  raf = 0;
  if (!visible || !gl || !started) return;
  const dt = Math.max(0, Math.min(1 / 20, (now - last) / 1000));
  last = Math.max(last, now);
  let again = false;
  try {
    let changed = false;
    const vm = stepView(dt);
    // A new sheet gets its labels and peaks a frame after it lands.
    const rescan = landNew === 1;
    if (landNew) landNew--;
    if (morph) { stepMorph(dt); changed = true; }
    if (seaMove) stepSea(dt);
    if (stepStrikes(dt)) changed = true;
    const crossed = work(dt);
    if (crossed) changed = dirty = true;
    // A vent pours while the Lava press is down; its rate follows the brush.
    const vent = press.k > 0 && press.mode === 'lava' ? [...toCell(press.x, press.y), (20 + 60 * brushV) * press.k] : null;
    if (vent) dirty = true;
    const lst = V.active || vent ? V.step(calm ? Math.min(dt, 1 / 30) : dt, vent, c => (T.wet[c] > 0 && T.h[c] < T.sea) || W.lv[c] > T.h[c]) : null;
    if (lst?.froze) {
      T.touchH(...lst.froze);
      changed = true;
      if (now - lavaFillAt > 500) { lavaFillAt = now; fillWant = true; }
    }
    snd.lava(lst ? Math.min(1, lst.poured / 400 + (V.active ? 0.25 : 0)) : 0, lst ? Math.min(1, lst.quenched / 20) : 0, clamp(press.x / Math.max(1, cssW) * 2 - 1, -1, 1));
    if (changed && !lst?.froze) fillWant = true;
    askFill(now);
    const wst = W.step(dt, calm, press.k > 0 && press.mode !== 'raise' ? [...toCell(press.x, press.y), sigmaOf(brushV) * 2] : null);
    // The flood advances about seventy cells a second.
    let reached = 0;
    if (calm) { while (T.frontSize) reached += T.floodStep(); }
    else {
      floodAcc += dt * 70;
      while (floodAcc >= 1 && T.frontSize) { reached += T.floodStep(); floodAcc -= 1; }
      if (!T.frontSize) floodAcc = 0;
    }
    T.age(calm ? 1 : dt);
    R.upHeights(T.h, T.takeDirtyH());
    R.upWet(T.wet, T.takeDirtyW());
    R.upLakes(W.lv, W.fm, W.take());
    R.upLava(V.th, V.q, V.take());
    const view = labelView();
    // Marks look again when the land moves, and once when the water settles.
    const settled = waterWas && !wst.busy;
    waterWas = wst.busy;
    const pbusy = peaks.update(dt, view, changed || settled || (egg && vm > 0), calm, settled || vm === 2 || rescan);
    const lbusy = labels.update(dt, view, changed || (egg ? vm > 0 : vm === 2), calm);
    // The labels look again once the view stands still.
    if (vm === 2 || rescan) labels.scan(view);
    listen(dt, reached, wst);
    draw();
    drawInk();
    D.frame(dt);
    frameNo++;
    again = press.down || press.k > 0 || V.active || vm === 1 || !!morph || !!seaMove || strikes.length > 0 || T.flooding || lbusy || pbusy || wst.busy || fillWant || fillBusy || landNew > 0 || snd.tail || inkBusy;
    if (qa) globalThis.__ctWhy = { press: press.down || press.k > 0, morph: !!morph, sea: !!seaMove, strikes: strikes.length, flood: T.flooding, lbusy, pbusy, water: wst.busy, fillWant, fillBusy, tail: snd.tail };
  } finally {
    // A thrown error still leaves the loop able to wake.
    if (again) schedule(); else rest();
  }
}
let floodAcc = 0, waterWas = false;
function rest() { kit.rest(() => !raf && !snd.busy); }
function schedule() {
  if (raf || !visible || !gl || !started) return;
  raf = requestAnimationFrame(frame);
}
function poke() {
  if (!raf) last = performance.now();
  schedule();
}
function halt() { cancelAnimationFrame(raf); raf = 0; }

/* ---------- sound cues ---------- */
// A tick for each contour that passes under the brush; a rumble with the rate.
function listen(dt, reached, wst) {
  const pan = clamp(press.x / Math.max(1, cssW) * 2 - 1, -1, 1);
  if (press.k > 0) {
    const [cx, cy] = toCell(press.x, press.y);
    const h = T.at(cx, cy);
    if (underH !== null) {
      const a = Math.floor(underH / STEP), b = Math.floor(h / STEP);
      if (a !== b) {
        const lv = Math.max(a, b) * STEP;
        snd.tick(lv, lv % INDEX === 0, pan);
      }
      // The land breaks the surface, or the sea pours into a cut.
      if (underH < T.sea && h >= T.sea && T.wetAt(cx, cy)) snd.splash(pan, 0.8);
      if (underH >= T.sea && h < T.sea && T.wetAt(cx, cy)) snd.splash(pan, 0.5);
      const rate = Math.abs(h - underH) / Math.max(dt, 1e-3);
      if (press.mode === 'smooth') { snd.sand(press.k * (0.4 + Math.min(1, rate / 60)), pan); snd.earth(0, false, pan); }
      else { snd.earth(rate, press.mode === 'dig', pan); snd.sand(0, pan); }
    }
    underH = h;
  } else {
    underH = null;
    snd.earth(0, false, pan);
    snd.sand(0, pan);
  }
  snd.wash(reached, pan);
  snd.drain(clamp(T.sea / SEA_LOW, 0, 1), !!seaMove);
  // Lakes trickle as they rise; rivers babble as they run out.
  snd.fill(wst.rising, pan);
  snd.stream(wst.growing);
  for (const m of peaks.fresh()) snd.pip(m.h, clamp(toCss(m.x, m.y)[0] / Math.max(1, cssW) * 2 - 1, -1, 1));
}

/* ---------- pointer ---------- */
const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
stage.addEventListener('contextmenu', e => { if (e.target === canvas || e.target === stage) e.preventDefault(); });
// A middle press would start the browser's autoscroll.
stage.addEventListener('mousedown', e => { if (e.button === 1 && (e.target === canvas || e.target === stage)) e.preventDefault(); });
const capture = id => { try { stage.setPointerCapture(id); } catch { /* capture is optional */ } };
const setCursor = () => { stage.style.cursor = panning ? 'grabbing' : spaceDown ? 'grab' : ''; };
// The midpoint and the span of the first two touches.
function pinchNow() {
  const [a, b] = [...touches.values()];
  return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])) };
}
stage.addEventListener('pointerdown', e => {
  if (!R || !started || (e.target !== canvas && e.target !== stage)) return;
  const [x, y] = local(e);
  if (e.pointerType === 'touch') {
    touches.set(e.pointerId, [x, y]);
    capture(e.pointerId);
    if (touches.size >= 2) {
      // A second finger ends the press; the two fingers pan and zoom.
      press.down = false; press.id = null;
      if (touches.size === 2) pinch = pinchNow();
      poke();
      return;
    }
  } else if (e.button === 1 || (e.button === 0 && spaceDown)) {
    e.preventDefault();
    capture(e.pointerId);
    panning = { id: e.pointerId, x, y };
    setCursor();
    return;
  }
  if (press.id !== null) return;
  if (e.button !== 0 && e.button !== 2) return;
  // On the globe a drag turns the planet; no tool works there.
  if (globeOn()) {
    capture(e.pointerId);
    gDrag = { id: e.pointerId, x, y, t: performance.now() };
    gVel = [0, 0]; anchor = null; oc = egg ? oc : orthoC();
    return;
  }
  if (outSheet(...toCell(x, y))) return;
  // A tap with Meteor drops one impact; it has no hold or drag.
  if (e.button === 0 && !e.altKey && tool === 'meteor') { strike(...toCell(x, y)); return; }
  capture(e.pointerId);
  Object.assign(press, { down: true, id: e.pointerId, x, y, px: x, py: y, kind: e.pointerType || 'mouse' });
  press.mode = e.button === 2 || e.altKey ? 'dig' : tool;
  underH = null;
  W.pressed();
  snd.press(press.mode === 'dig', clamp(x / cssW * 2 - 1, -1, 1));
  poke();
});
stage.addEventListener('pointermove', e => {
  const [x, y] = local(e);
  if (touches.has(e.pointerId)) {
    touches.set(e.pointerId, [x, y]);
    if (touches.size >= 2) {
      const n = pinchNow();
      if (pinch && !moveView(pinch.x, pinch.y, n.x, n.y, zoom * n.d / pinch.d)) {
        snapView();
        jumpView(cellAt(zoom, cen, pinch.x, pinch.y), n.x, n.y, zoom * n.d / pinch.d);
      }
      pinch = n;
      return;
    }
  }
  if (gDrag && e.pointerId === gDrag.id) {
    const r = globeR(), now = performance.now(), dt = Math.max(1, now - gDrag.t) / 1000;
    const dyaw = -(x - gDrag.x) / r, dpitch = (y - gDrag.y) / r;
    gYaw += dyaw; gPitch = clamp(gPitch + dpitch, -1.3, 1.3);
    if (!egg) lockFlat();
    gVel = [dyaw / dt, dpitch / dt];
    lastTurnAt = performance.now();
    Object.assign(gDrag, { x, y, t: now });
    viewJump = true; poke();
    return;
  }
  if (panning && e.pointerId === panning.id) {
    if (!moveView(panning.x, panning.y, x, y, zoom)) {
      snapView();
      jumpView(cellAt(zoom, cen, panning.x, panning.y), x, y, zoom);
    }
    panning.x = x; panning.y = y;
    return;
  }
  press.kind = e.pointerType || 'mouse';
  press.hx = x; press.hy = y; press.hover = true;
  altDown = e.altKey;
  if (e.pointerId === press.id) { press.x = x; press.y = y; poke(); }
  else drawInk();
});
stage.addEventListener('pointerleave', () => { press.hover = false; if (!press.down) drawInk(); });
function endPress(e) {
  if (e.pointerId !== press.id) return;
  press.down = false; press.id = null;
  poke();
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => stage.addEventListener(t, endPress));
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => stage.addEventListener(t, e => {
  touches.delete(e.pointerId);
  if (touches.size < 2) pinch = null;
  if (panning && panning.id === e.pointerId) { panning = null; setCursor(); }
  // A drag let go keeps its spin only if it was still moving.
  if (gDrag && gDrag.id === e.pointerId) { if (performance.now() - gDrag.t > 80) gVel = [0, 0]; gDrag = null; poke(); }
}));
// The wheel zooms about the cursor, eased.
stage.addEventListener('wheel', e => {
  if (!R || !started) return;
  e.preventDefault();
  const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? cssH : 1);
  const [x, y] = local(e);
  zoomBy(x, y, Math.exp(-dy * 0.0015));
}, { passive: false });
// Space and a left drag pan; 0 resets; plus and minus zoom about the centre.
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, button')) return;
  if (e.code === 'Space') { if (!spaceDown) { spaceDown = true; setCursor(); } e.preventDefault(); return; }
  if (!R || !started) return;
  if (e.key === '0') resetView();
  else if (e.key === '+' || e.key === '=') zoomBy(cssW / 2, cssH / 2, 1.25);
  else if (e.key === '-') zoomBy(cssW / 2, cssH / 2, 1 / 1.25);
});
addEventListener('keyup', e => { if (e.code === 'Space') { spaceDown = false; setCursor(); } });
// Alt held turns the brush to dig; the ring shows the change.
addEventListener('keydown', e => { if (e.key === 'Alt') { altDown = true; e.preventDefault(); drawInk(); } });
addEventListener('keyup', e => { if (e.key === 'Alt') { altDown = false; drawInk(); } });
// The bracket keys step the brush by a tenth.
addEventListener('keydown', e => {
  if (e.key !== '[' && e.key !== ']') return;
  if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return;
  const v = clamp(Math.round((brushV + (e.key === ']' ? 0.1 : -0.1)) * 10) / 10, 0, 1);
  if (ui.slider?.set) ui.slider.set(v, true); else { brushV = v; store.set('brush', v); showSize(); }
});
addEventListener('blur', () => { altDown = false; spaceDown = false; setCursor(); });

/* ---------- life cycle ---------- */
whenVisible(stage, on => {
  visible = on;
  if (on) { last = performance.now(); schedule(); }
  else { halt(); snd.quiet(); }
});
onReducedChange(on => { calm = on; poke(); });
sound.onChange(on => { if (on) poke(); });
new ResizeObserver(() => resize()).observe(stage);
ui.onCover?.(() => resize(true));

async function setup() {
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  R = await makeRenderer(gl);
  R.setLut(lut());
  R.upHeights(T.h, [0, 0, N - 1, N - 1]);
  R.upWet(T.wet, [0, 0, N - 1, N - 1]);
  R.upLakes(W.lv, W.fm, [0, 0, N - 1, N - 1]);
  if (maskBytes) R.setMask(maskBytes, MASK_W, MASK_H);
  // The egg's globe has its own program; it links before the egg shows.
  if (egg) await R.needEgg();
  // With no worker the page bakes a small planet grid itself.
  if (!planet && !wgen) planet = { data: bakePlanet(256, 128, planetSeed), w: 256, h: 128, pseed: planetSeed };
  if (planet) R.setPlanet(planet.data, planet.w, planet.h);
  W.take();
  sizeKey = '';
}
onContextLoss(canvas, {
  lost: () => { halt(); gl = null; R = null; },
  restored: async () => { await setup(); resize(true); poke(); },
  failed: () => fail.removeAttribute('hidden'),
});

if (qa) globalThis.__ct = {
  T, W, labels, peaks, get press() { return { ...press }; }, get s() { return s; },
  get stored() { return stored; }, get planetSeed() { return planetSeed; }, reroll,
  get zoom() { return zoom; }, get world() { return world; }, get fromWorld() { return fromWorld; },
  // Faces the globe the given way and cuts the sheet there; the promise ends when it lands.
  home(yaw, pitch) {
    if (egg || !R) return Promise.resolve();
    gYaw = yaw; gPitch = pitch; gRoll = 0; gVel = [0, 0]; anchor = null; settle = null; flatT = [yaw, pitch, 0]; wgDrop();
    return new Promise(done => { askWorld([yaw, pitch, 0], true, done); poke(); });
  },
  setView(z, cx = N / 2, cy = N / 2) {
    zoom = tz = clamp(z, ZMIN, ZMAX); cen = [clamp(cx, 0, N), clamp(cy, 0, N)]; tc = [...cen]; zAnc = null; anchor = null; oc = null; viewJump = true; poke();
    layout(); peaks.update(0, labelView(), true, true, true); labels.clear(); labels.scan(labelView()); draw(); drawInk();
  },
  get busy() { return !!raf; }, get frame() { return frameNo; }, newLand, toCss, toCell,
  // The view's state for tests: zoom, grid, disc, turn and anchor.
  get view() { return { zoom, tz, cen: [...cen], org: [...org], s, oc: orthoC(), r: globeR(), turn: [gYaw, gPitch, gRoll], flatT: [...flatT], world: [...world], cssW, cssH, anchor: anchor && { ...anchor }, settle: settle && { f: settle.f, M0: [...settle.M0], org: settleOrg() }, ink: inkOp }; },
  seed: async (k, kind) => { if (kind === 'strangereal') { await loadMask(); R?.setMask(maskBytes, MASK_W, MASK_H); await R?.needEgg(); } if (egg || kind === 'strangereal') { world = IDENT3(); gRoll = 0; } egg = kind === 'strangereal'; fromWorld = false; dirty = true; keep = 0; patchA = 1; anchor = null; wgDrop(); T.generate(k, kind, maskBytes); labels.clear(); W.clear(); W.apply(fillLakes(T.h, N), true); R?.upHeights(T.h, T.takeDirtyH()); R?.upWet(T.wet, T.takeDirtyW()); R?.upLakes(W.lv, W.fm, W.take()); peaks.update(0, labelView(), true, true, true); labels.scan(labelView()); draw(); drawInk(); },
};

markStage('build');
try {
  const seed = Number(new URLSearchParams(location.search).get('seed')) || 77;
  // The first land is a coast unless the URL names another kind.
  // Rarely it is the Strangereal egg: 1 in 40 with no ?land= and no ?seed=.
  const q0 = new URLSearchParams(location.search);
  let first = KINDS.includes(urlLand) ? urlLand : 'coast';
  if (urlLand === 'strangereal' || (!urlLand && !q0.has('seed') && Math.random() < 1 / 40)) {
    try { await loadMask(); first = 'strangereal'; } catch (e) { console.warn('strangereal mask', e); }
  }
  egg = first === 'strangereal';
  // Off the egg the first land eases into the planet round it.
  T.generate(seed, first, maskBytes, egg ? null : { planet: { world, seed: planetSeed, stored } });
  T.takeDirtyH(); T.takeDirtyW();
  // The first land shows its lakes full and its rivers run.
  W.apply(fillLakes(T.h, N), true);
  await setup();
  await document.fonts?.load?.(LABEL_FONT).catch(() => {});
  resize(true);
  gl.finish();
  canvas.classList.add('on');
  markStage('first-frame');
  await introDone;
  started = true;
  poke();
} catch (err) {
  console.error(err);
  fail.removeAttribute('hidden');
  ui.hideControls?.();
}
