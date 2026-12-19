// FX lab's cards: each bench module's data, apart from the code that draws it.
// The page, the frame (frame.js) and the panel (panel.js) read it; no card has code of its own there.
// name, file      what it is, and the module file in shared/.
// family          its group in the picker (FAMILIES).
// scene           'dockyard', the standard stage, or the name of the card's own scene.
// load            imports the card's file; absent, the shared shader in bench.js draws it.
// key             cards with one key share one canvas.
// needs           what the note names when the browser cannot run the card.
// knobs           key, label, low, high, step, default, and a call at index 7.
// lab             the knobs that belong to the lab's scene; every other knob is the module's.
// dev             the card's modules in DEV_ROWS and FX_PRESETS; devKeys keeps only some of its knobs.
// wires           the module in DEV_WIRES whose toys drive the roots.
// calls, picks    the model, and more pickers; presets and loads set knobs with a pick.
// chips           rows of buttons over the knobs.
// start           values at first open that no knob holds.
// off             the effect switched off: a patch, or true when the card draws its own clean frame.
// looks           more sides for Compare, as name and patch.
// run, autoplay   the Run row's buttons; autoplay starts on open.
// read            the numbers under Run.
// chain           the cards whose values the same frame also takes.
// dragsKnobs      a drag on the picture moves knobs.
// marks           values to mark on a knob.
// A knob made by bare() or row() is a root: a Dev row of shared/devrows.js (isRoot).
import { PF_KINDS, PF_SNOW, PF_RAIN } from '../shared/precipfield.js';
import { FOAM_SIZES, FOAM_CELLS } from '../shared/foamfluid.js';
import { FOAMFIELD_SIZES, FOAMFIELD_CELLS } from '../shared/foamfield.js';
import { DEV_ROWS, DEV_WIRES } from '../shared/devrows.js';
import { FILM, FILM_RANGE, filmTrail } from '../shared/film.js';
import { HOURS } from '../shared/daytime.js';
import { ANGLE_TIP, FORMATS, FORMAT_TIP, FPS_TIP, KINDS, exposure, formatOf, fullFrame, lensFor } from './filmdata.js';
import { OPAL_STONES, OPAL_STONE_IDS, opalLook } from '../shared/opal.js';
import { CRT } from '../shared/crtscreen.js';
import { FX_PRESETS } from '../shared/fx-presets.js';
import { RUSH } from '../shared/fogvolume.js';
import { PROBE_LOOKS, PROBE_BANDS, probeFlat, bandFlat } from '../shared/probecam.js';

// A module's Dev rows as bench knobs, with no notes.
// A knob keeps its call at index 7, so the call switch still works.
// Every knob made from a Dev row is a root (a module argument); the rest are the lab's own scene knobs.
const ROOTS = new WeakSet();
export const bare = mod => DEV_ROWS[mod].rows.map(([k, l, lo, hi, st, d, , c]) => { const r = c ? [k, l, lo, hi, st, d, '', c] : [k, l, lo, hi, st, d]; ROOTS.add(r); return r; });
const row = (mod, key) => bare(mod).find(([k]) => k === key);
/** True for a knob that is a module root (a Dev row); false for the lab's scene knobs. */
export const isRoot = knob => ROOTS.has(knob);
// Drops at a kind's count 1; snow's 1.5 gives the card's first 6000.
export const PF_N = 4000;
// The Camera card's rows that belong to one medium.
export const FILM_ONLY = new Set(['grain', 'halation', 'weave', 'flicker']);
export const SENSOR_ONLY = new Set(['noise', 'roll', 'smear']);

// The Jet exhaust card's rows that only soot uses.
export const JET_SOOT = new Set(['sAmount', 'sDark', 'sLife', 'sSpeed', 'sLit', 'sGlow']);

// The Ocean card's rows that belong to the foam fluid: they show with Foam model on Fluid.
export const FOAM_ROWS = new Set(['legs', 'domain', 'grid', 'jacobi', 'eps', 'life', 'drift']);
// The rows that belong to the foam field: they show with Foam model on Field or Fluid.
export const SIM_ROWS = new Set(['simSize', 'simCells', 'simLife']);
// The Ocean card's rows that the Storm Passage engine reads.
const STORM_ROWS = new Set(['engine', 'rogue', 'expo', 'speed', 'yaw', 'pitch', 'dist', 'fov', 'height', 'spray']);


// The Standard/Own scene switch, one pick per card on the standard stage (cqs5).
// Standard is the default; Own keeps the card's first test scene, frame for frame.
// A card that names its own scene opens on it: the harbour has no broken pixels.
const withScene = (card, tip, own = '') => ({
  ...card,
  scene: own || 'dockyard',
  lab: ['scene', ...(card.lab ?? [])],
  names: { ...card.names, scene: ['Standard', 'Own'] },
  groups: [['Scene', 'scene'], ...(card.groups || [])],
  tips: { ...card.tips, scene: tip },
  knobs: [['scene', 'Scene', 0, 1, 1, own ? 1 : 0], ...card.knobs],
});

// The Glass rain card's roots hide with the Simulated pane; its three knobs hide with Analytic.
const GLASS_ROOTS = new Set(DEV_ROWS.glass.rows.map(r => r[0]));
const GLASS_ROOT_FIRST = DEV_ROWS.glass.rows[0][0];
const GLASS_SIM = new Set(['simRain', 'simMist', 'simWind', 'simDir', 'simRes', 'simTrail', 'simFork']);
// Rain on glass's Rain weather: drops and spray per second at 1.
export const GLASS_SIM_BASE = { rain: 30, mist: 260 };

/** The picker's families, in order. */
export const FAMILIES = [
  ['film', 'Film and camera'], ['light', 'Light and lens'], ['post', 'Post'], ['sky', 'Sky and weather'],
  ['water', 'Water'], ['fire', 'Fire and smoke'], ['glass', 'Glass'], ['matter', 'Matter'],
];
/** The output curves: the function in output.js, and its name. */
export const CURVES = [['ouFilm', 'Film (ouFilm)'], ['ouFilmAces', 'Fitted ACES (ouFilmAces)'], ['knee', 'Knee (ouKnee)'], ['none', 'No curve (ouSrgb)'], ['ouFilmAgx', 'AgX (ouFilmAgx)']];
// Glow, Grade and Output run as one post chain.
const CHAIN = ['glow', 'grade', 'output'];
const HOUR_MARKS = Object.entries(HOURS).map(([n, h]) => [`HOURS.${n}`, h]);
/** The values to mark on a knob. @param {any} card @param {string} k @returns {[string, number][]} */
export const marksOf = (card, k) => card.marks?.[k] ?? (k === 'hour' ? HOUR_MARKS : []);

/* ---------- button rows: label, tip, and the buttons as name, lit, patch, tip ---------- */
const medium = v => (v.medium === 'digital' ? 'digital' : 'analog');
const pick = (v, k, x, name, tip, also = {}) => [name, v[k] === x, { [k]: x, ...also }, tip];
const flip = (v, k, name, tip) => [name, !!v[k], { [k]: !v[k] }, tip];
// A change of medium picks its first kind, its usual format and a lens with the same view.
const mediumPatch = (k, f) => ({ kind: KINDS[k][0][0], format: f, focal: lensFor(f) });
const FILM_CHIPS = v => [
  ['Medium', 'What takes the picture: film or a sensor. The lens is the same for both.', [
    pick(v, 'medium', 'analog', 'Analog', 'Film: grain, halation, gate weave and flicker; a rotary shutter takes the whole frame at once.', mediumPatch('analog', 's35')),
    pick(v, 'medium', 'digital', 'Digital', 'A sensor: noise in the shadows, and a rolling shutter that reads the rows top to bottom.', mediumPatch('digital', 'ff')),
  ]],
  medium(v) === 'digital'
    ? ['Sensor', 'The type of sensor: how it reads the light out.', KINDS.digital.map(([id, name, , t]) => pick(v, 'kind', id, name, t))]
    : ['Stock', 'The film stock: its colour, contrast, grain and halation.', KINDS.analog.map(([id, name, , t]) => pick(v, 'kind', id, name, t))],
  ['Format', 'The size of the film gate or the sensor. Each picks a lens with the same view.',
    FORMATS[medium(v)].map(([id, name, mm]) => pick(v, 'format', id, name, `${FORMAT_TIP[id]}. ${mm} mm wide.`, { focal: lensFor(id) }))],
  ['Rate', 'Frames a second.', [8, 12, 24, 25, 30, 60].map(f => pick(v, 'fps', f, `${f}`, `${f} fps: ${FPS_TIP[f]}`))],
  ['Angle', 'The shutter angle: how much of each frame the shutter stays open.',
    [45, 90, 180, 270, 360].map(a => [`${a}°`, Math.abs(a - v.shutter * 360) < 0.5, { shutter: a / 360 }, ANGLE_TIP[a]])],
  ['Extra', 'Switches: each adds one more thing a real camera or screen does.', [
    flip(v, 'expose', 'Expose', 'A shorter shutter lets in less light, so the frame darkens, as on a real camera.'),
    flip(v, 'pulldown', 'Pulldown', '24 fps on a 60 Hz screen: frames hold for 2 then 3 refreshes, the judder of film on TV.'),
    flip(v, 'oblur', 'Object blur', 'three.js MotionBlur: things that move on their own blur too, not only the camera\'s move.'),
    flip(v, 'traa', 'TRAA', 'three.js temporal anti-aliasing: smooths edges over several frames.'),
  ]],
];
const JET_CHIPS = v => [
  ['Grid', 'The gas\'s cell size. High looks best and costs the most.', [
    pick(v, 'res', 'low', 'Low', '15 cm cells.'), pick(v, 'res', 'med', 'Medium', '10 cm cells.'), pick(v, 'res', 'high', 'High', '7.5 cm cells: the approved look.'),
  ]],
  ['Extra', 'Switches.', [
    flip(v, 'soot', 'Soot', 'The smoke the flame leaves, and the flame\'s glow with it: off leaves only a faint flame.'),
    flip(v, 'showHeat', 'Show heat', 'Paints the heat that bends the light in red, over a dimmed picture.'),
  ]],
];

/* ---------- the numbers under Run: before, number, after, tip ---------- */
const drawn = (live, tip) => (live.drawn == null ? [] : [['drawn', live.drawn.toFixed(1), ' fps', tip]]);
// The view side to side, as three's camera works it out: the gate's long side takes filmGauge.
const viewAngle = (v, w, h) => {
  const a = w / Math.max(1, h), vv = 2 * Math.atan(formatOf(v.format)[2] / Math.max(a, 1) / 2 / v.focal);
  return 2 * Math.atan(Math.tan(vv / 2) * a) * 180 / Math.PI;
};
// The shutter as a film camera has it: the angle, and the time it stays open.
const filmRead = (v, { live, w, h }) => [
  ['frame', (1000 / v.fps).toFixed(1), ' ms', 'How long each frame lasts'],
  ['trail', filmTrail(v.blend).toFixed(0), ' frames', 'Frames until the blend\'s trail fades under 5 %'],
  ['shutter', (v.shutter * 360).toFixed(0), '°', 'The shutter angle'],
  ['open', v.shutter > 0 ? `1/${(v.fps / v.shutter).toFixed(0)}` : '0', ' s', 'How long the shutter stays open: angle ÷ 360 ÷ frame rate'],
  ['view', viewAngle(v, w, h).toFixed(0), '°', 'What the lens takes in, side to side'],
  ['lens', fullFrame(v.format, v.focal).toFixed(0), ' mm', 'The lens on full frame that sees the same'],
  ...(v.expose ? [['light', Math.log2(exposure(v)).toFixed(1), ' stops', 'Light against a 180° shutter']] : []),
  ...drawn(live, 'Film frames drawn each second, measured'),
];
const probeRead = (_v, { live, inst }) => [
  ...(inst?.fps ? [['camera', inst.fps.toFixed(0), ' fps'], ['', inst.lines.toFixed(0), ' lines']] : []),
  ...drawn(live),
];
const backendRead = (_v, { live, inst }) => [
  ...(inst ? [['', '', inst.backend === 'webgpu' ? 'WebGPU' : 'WebGL2 backend']] : []),
  ...drawn(live),
];

export const BENCH = {
  // Glow, grade and output share one test card and one post chain.
  // The post knobs are the toys' Dev rows: shared/devrows.js holds both.
  // Glow's toy calls replace the pips: the picker sets the roots each toy passes.
  glow: withScene({ name: 'Glow', file: 'glow.js',
    family: 'light', dev: 'glow', chain: CHAIN, off: { strength: 0 }, wires: 'glow', calls: [['roots', 'Module'], ...Object.entries(DEV_WIRES.glow).map(([k, c]) => [k, c.name]).sort((a, b) => a[1].localeCompare(b[1]))], knobs: [...bare('glow'),
    // Opt-in render() options; no toy row yet.
    ['falloff', 'Falloff', 0, 1, 0.01, 0],
    ['knee', 'Knee', 0, 1, 0.01, 0]] }, 'Standard: the street-corner stage through the glow chain. Own: the lamp test card.'),
  grade: withScene({ name: 'Grade', file: 'grade.js',
    family: 'post', dev: 'grade', chain: CHAIN, off: { tintR: 0, tintG: 0, tintB: 0, vig: 0, grain: 0 }, knobs: bare('grade') }, 'Standard: the street-corner stage through the grade. Own: the lamp test card.'),
  output: withScene({ name: 'Output', file: 'output.js',
    family: 'post', dev: 'output', chain: CHAIN, off: { exposure: 1, curve: 'none' }, picks: [{ key: 'curve', label: 'Curve', list: CURVES }], knobs: bare('output') }, 'Standard: the street-corner stage through the output curve. Own: the lamp test card.'),
  // One light on a dusk frame; the call picks the knobs. only names the call a knob belongs to.
  flare: withScene({ name: 'Flare', file: 'flare.js',
    family: 'light', dev: 'flare', off: { veil: 0, orb: 0, lveil: 0, streak: 0, ghost: 0, spike: 0, pseudo: 0 }, calls: [['flare', 'Look rule'], ['buoy', 'Buoy Business'], ['lens', 'Lens Sim']],
    callTips: { flare: 'flFlare(): the one-call flare most toys use.', buoy: 'flBuoy(): Buoy Business\'s flare, added before bloom.', lens: 'flLens(): Lens Sim (shared/flare.js): light types, aperture, dispersion, coating, spikes.' },
    // Lens Sim (shared/flare.js): its rows show on the Lens Sim call; Screen ghosts is a post pass for every call.
    names: { light: ['Point', 'Disc', 'Strip', 'Pair', 'Flash'], model: ['Look rule', 'Buoy Business'], blades: ['Round', 'Round', 'Round', '3 blades', '4 blades', '5 blades', '6 blades', '7 blades', '8 blades', '9 blades', '10 blades', '11 blades', '12 blades'], source: ['Off', 'Aperture', '4 points', '6 points', '8 points'] },
    // Picking a model loads the numbers it starts from: Buoy Business has no ghost behind the light and a stronger orb.
    loads: { model: [{ lveil: 0.4, back: 1, lspread: 1, lwarm: 0 }, { lveil: 0.5, back: 0, lspread: 1, lwarm: 0 }] },
    // A row the light or the model does not use is hidden, not dead: these knobs re-check the rows as they move.
    rehide: ['light', 'blades', 'source', 'model'],
    hide: (k, v) => (k === 'rad' && v.light !== 1) || ((k === 'slen' || k === 'ang') && v.light !== 2) || (k === 'gap' && v.light < 3) || (k === 'beat' && v.light !== 4)
      || (k === 'body' && (v.light === 0 || v.light > 2 || (v.model && v.light === 2))) || ((k === 'orbFall' || k === 'lwarm') && !v.model)
      || (k === 'spike' && (v.source === 0 || (v.source === 1 && v.blades < 3))) || ((k === 'reach' || k === 'sharp' || k === 'srot') && (v.source === 0 || (v.source === 1 && v.blades < 3))),
    groups: [['Model', 'model'], ['Source', 'light'], ['Glow and streak', 'lveil'], ['Ghosts', 'gsize'], ['Aperture and spikes', 'blades'], ['Glass', 'disp'], ['Finish', 'pseudo']],
    tips: {
      model: 'One engine, two looks. Look rule: a veil, a cool streak and orange ghosts, screened on. Buoy Business: an orb, a thin hot line and warm ghosts, added before bloom. Picking one loads its starting numbers; every knob stays free.',
      light: 'What the light is: a point, a disc (sun), a strip (tube), a red and green pair, or the pair flashing in turn.', rad: 'The disc radius, in frame heights.', slen: 'The strip half-length, in frame heights.', gap: 'Half the space between the two lamps, in frame heights.', ang: 'The strip\'s angle.', beat: 'Flash: 0 lights red, 1 lights green, 0.5 holds both on.',
      body: 'How bright the disc or the strip itself is, before the glow.',
      lveil: 'The glow round the light: the veil in the Look rule, the orb in Buoy Business.', orbFall: 'Buoy Business: how fast the orb falls off. Low is a wide orb.', thick: 'The streak\'s thickness, as the model has it times this.', slen2: 'The streak\'s length, as the model has it times this.', cyan: 'The streak turns anamorphic blue.', lwarm: 'Buoy Business: above 0 pulls the streak and ghosts to orange, below 0 to cream.',
      gsize: 'The ghosts\' size, 1 as the model has it.', lspread: 'How far the ghosts spread along the line through the frame centre.', back: 'The small ghost behind the light: 1 is the Look rule\'s, 0 is Buoy Business\'s.', disp: 'Red and blue ghosts part along their line. 0 keeps them one colour.', coat: 'Below 0 uncoated: warm, hazy, strong ghosts. Above 0 coated: tinted ghosts, a clean veil.',
      blades: 'Ghosts take the aperture\'s shape: round, or 3 to 12 blades.', source: 'Where the spikes come from: the aperture (an odd blade count doubles them), or a cross-screen filter of 4, 6 or 8 points.', spike: 'The strength of the spikes.', reach: 'How far the spikes reach, in sizes.', sharp: 'How thin the spikes are. High is a needle.', srot: 'Turns the spikes.',
      pseudo: 'Ghosts from the bright pass, flipped across the frame: any bright thing flares, with no light position. Needs Glow on.',
    },
    knobs: [...bare('flare'),
      ['model', 'Model', 0, 1, 1, 0, '', 'lens'],
      ['light', 'Light', 0, 4, 1, 0, '', 'lens'], ['rad', 'Radius', 0.01, 0.2, 0.005, 0.04, '', 'lens'], ['slen', 'Length', 0.02, 0.5, 0.005, 0.12, '', 'lens'], ['gap', 'Gap', 0.05, 0.6, 0.005, 0.2, '', 'lens'],
      ['ang', 'Angle', -90, 90, 1, 0, '', 'lens'], ['beat', 'Beat', 0, 1, 0.01, 0.5, '', 'lens'], ['body', 'Body', 0, 20, 0.5, 6, '', 'lens'],
      ['lveil', 'Glow', 0, 2, 0.01, 0.4, '', 'lens'], ['orbFall', 'Orb fall', 2, 60, 0.5, 20, '', 'lens'],
      ['thick', 'Thickness', 0.3, 3, 0.05, 1, '', 'lens'], ['slen2', 'Streak length', 0.2, 4, 0.05, 1, '', 'lens'], ['cyan', 'Anamorphic tint', 0, 1, 0.01, 0, '', 'lens'], ['lwarm', 'Warmth', -1, 1, 0.01, 0, '', 'lens'],
      ['gsize', 'Ghost size', 0.3, 3, 0.05, 1, '', 'lens'], ['lspread', 'Spread', 0, 2.5, 0.05, 1, '', 'lens'], ['back', 'Back ghost', 0, 1, 0.05, 1, '', 'lens'],
      ['blades', 'Aperture', 2, 12, 1, 2, '', 'lens'], ['source', 'Spikes from', 0, 4, 1, 1, '', 'lens'], ['spike', 'Spike strength', 0, 2, 0.01, 0.5, '', 'lens'],
      ['reach', 'Spike reach', 0.1, 2, 0.05, 0.5, '', 'lens'], ['sharp', 'Spike sharpness', 8, 160, 1, 48, '', 'lens'], ['srot', 'Spike rotation', -90, 90, 1, 0, '', 'lens'],
      ['disp', 'Dispersion', 0, 1, 0.01, 0, '', 'lens'], ['coat', 'Coating', -1, 1, 0.01, 0, '', 'lens'],
      ['pseudo', 'Screen ghosts', 0, 2, 0.01, 0]] }, 'Standard: the flare over the street-corner stage. Own: dusk over the hills.'),
  // The test card with broken pixels, through a lab blur; the call switches the guard.
  guard: withScene({ name: 'Flash guard', file: 'flashguard.js',
    family: 'light', lab: ['nan', 'inf', 'spread', 'strength'], off: { call: 'off' }, calls: [['on', 'Guard on'], ['off', 'Guard off']], knobs: [
    ['nan', 'NaN pixels', 0, 6, 1, 2],
    ['inf', 'Inf pixels', 0, 6, 1, 2],
    ['spread', 'Blur levels', 1, 6, 1, 5],
    ['strength', 'Blur strength', 0, 1, 0.01, 0.35],
  ] }, 'Standard: the guarded blur over the street-corner stage. Own: the broken test card.', 'test card'),
  // The sky is shared/atmosphere.js (Rayleigh, Mie and ozone single scatter on air.js), baked small on each hour change;
  // Classic is the card's first gradient sky. Clouds are the Clouds card's deck march, over the sky.
  daytime: { name: 'Daytime', file: 'daytime.js',
    family: 'sky', scene: 'dockyard', dev: 'daytime', lab: ['scene', 'sky', 'haze', 'clouds', 'cover'], names: { sky: ['Scattering', 'Classic'], clouds: ['Off', 'On'], scene: ['Standard', 'Own'] },
    rehide: ['sky', 'clouds', 'scene'],
    hide: (k, v) => (v.scene === 0 && ['sky', 'haze', 'clouds', 'cover'].includes(k)) || (v.sky === 1 && (k === 'haze' || k === 'clouds' || k === 'cover')) || (k === 'cover' && !v.clouds),
    groups: [['Scene', 'scene'], ['Time', 'hour'], ['Sky', 'sky'], ['Clouds', 'clouds']],
    tips: { scene: 'Standard: the street corner stage (stage.js), its lights driven by the hour. Own: the first test scene, kept frame for frame.', sky: 'Scattering lights the air by physics: Rayleigh, Mie and ozone (atmosphere.js). Classic is the first gradient sky.', haze: 'How far the horizon haze reaches over the ground. Scattering only.', clouds: 'A cloud deck over the sky, the Clouds card\'s march. Scattering only.', cover: 'How much of the sky the deck covers.' },
    knobs: [...bare('daytime'),
      ['scene', 'Scene', 0, 1, 1, 0], ['sky', 'Sky', 0, 1, 1, 0], ['haze', 'Haze', 0, 2, 0.05, 1], ['clouds', 'Clouds', 0, 1, 1, 0], ['cover', 'Cover', 0, 1, 0.01, 0.5]] },
  // A deck in km, as in East Van Alley; the lobes run a lab copy of clPhase().
  clouds: { name: 'Clouds', file: 'clouds.js',
    family: 'sky', scene: 'dockyard', dev: 'clouds', lab: ['scene', 'cHour', 'yaw', 'cover', 'gF', 'gB', 'lobe'], off: { cover: 0 }, names: { scene: ['Standard', 'Own'] },
    groups: [['Scene', 'scene']],
    tips: { scene: 'Standard: the deck over the street-corner stage; the march fills only the open sky. Own: the first sky, kept frame for frame.' },
    knobs: [
      ['scene', 'Scene', 0, 1, 1, 0],
    ['cHour', 'Hour', 4, 21, 0.01, 6.7], ['yaw', 'Look', -1.5, 1.5, 0.01, 0],
    // The module's own knobs come from the toys' Dev rows.
    row('clouds', 'gain'), row('clouds', 'ext'), row('clouds', 'reach'), row('clouds', 'base'), row('clouds', 'top'),
    ['cover', 'Cover', 0, 1, 0.01, 0.45],
    ['gF', 'Forward g', 0, 0.95, 0.01, 0.72], ['gB', 'Back g', -0.9, 0, 0.01, -0.2], ['lobe', 'Back share', 0, 1, 0.01, 0.35],
  ] },
  // A test plume lit with smLight() and smPhase(); the look knobs are SmLook's.
  smoke: withScene({ name: 'Smoke', file: 'smoke.js',
    family: 'fire', dev: 'smoke', lab: ['lightAz', 'lightEl', 'dens'], off: { dens: 0 }, knobs: [
    ...bare('smoke'),
    ['lightAz', 'Light around', -3.14, 3.14, 0.01, 2.6],
    ['lightEl', 'Light height', -0.2, 1.4, 0.01, 0.35], ['dens', 'Density', 0, 3, 0.01, 1],
  ] }, 'Standard: the plume rises through the street. Own: the plume on a gradient.'),
  // One slice through the baked cube, live from VOL_NOISE; the call picks the channel.
  noise: { name: 'Volume noise', file: 'volnoise.js',
    family: 'matter', scene: 'noise slice', lab: ['slice', 'tiles'], calls: [['all', 'R, G, B'], ['r', 'R billows'], ['g', 'G fine'], ['b', 'B Worley']], knobs: [
    ['slice', 'Slice', 0, 1, 0.01, 0.5],
    ['tiles', 'Tiles', 1, 4, 1, 2],
  ] },
  // Bloom, film grade and depth of field on a three.js 0.170 canvas: fxlab/postbench.js draws it.
  // The defaults are Observatory's chain; a lens blur of 0 turns the depth of field off.
  post3: withScene({ name: 'Three post', file: 'three-post.js',
    family: 'post', load: () => import('./postbench.js'), off: { strength: 0, dirt: 0, vig: 0, grain: 0, aperture: 0 }, knobs: [
    ['strength', 'Strength', 0, 2, 0.01, 0.5], ['radius', 'Radius', 0, 1, 0.01, 0.5], ['threshold', 'Threshold', 0, 6, 0.05, 2],
    ['dirt', 'Lens dirt', 0, 4, 0.05, 1.6], ['vig', 'Vignette', 0, 1, 0.01, 0.6], ['grain', 'Grain', 0, 0.3, 0.005, 0.075],
    ['focus', 'Focus (m)', 1, 40, 0.1, 6.5], ['aperture', 'Lens blur', 0, 0.04, 0.0005, 0.006], ['bokeh', 'Clean discs', 0, 1, 1, 0],
    ['exposure', 'Exposure', 0.2, 3, 0.01, 1.21],
  ] }, 'Standard: the street-corner stage through Observatory\'s post chain. Own: the night yard.'),
  // Film on a WebGPU canvas: fxlab/filmbench.js draws it, not this bench.
  // Compare puts Planetarium's look on the left of the split.
  // Frame rate reaches down to 6, under Film's range, for hand-cranked 8 fps.
  // Shutter and Frame blend keep Film's units and show as degrees and %; the card's own knobs are in their units.
  // Move picks the camera's path; each path has its own speed. Scene speed runs the car, ball and wheel.
  // The switches (Expose, Pulldown, Object blur, TRAA) are buttons on the card's Extra row.
  // Camera (Tom, 2026-12-08: "why not merge?"): Medium and Format are rows above; the lens is the same for both media,
  // grain, halation, weave and flicker show on film, sensor noise and rolling shutter on a sensor.
  film: { name: 'Camera', file: 'film.js',
    family: 'film', scene: 'dark yard', dev: 'film', devKeys: ['fps', 'shutter', 'blend'],
    load: () => import('./filmbench.js'), needs: 'WebGPU', run: ['play', 'step'], autoplay: true, off: { fps: 60, shutter: 0, blend: 0 },
    start: { call: 'sweep', medium: 'analog', kind: 'neg', format: 's35', expose: false, pulldown: false, oblur: false, traa: false },
    chips: FILM_CHIPS, read: filmRead,
    // Only frame rate, shutter and blend are the module's today; the rest is the lab's camera.
    lab: ['bulb', 'focal', 'grain', 'halation', 'weave', 'flicker', 'noise', 'roll', 'smear', 'pan', 'sweep', 'track', 'orbit', 'scene', 'car', 'wheel'],
    callLabel: 'Move', calls: [['pan', 'Pan'], ['sweep', 'Sweep'], ['track', 'Track'], ['orbit', 'Orbit'], ['still', 'Still'], ['hand', 'Hand (drag)']],
    // Rolling shutter shows on a CMOS sensor only, Smear on a CCD only.
    hide: (k, v) => (v.medium === 'digital' ? FILM_ONLY.has(k) || (k === 'roll' && v.kind !== 'cmos') || (k === 'smear' && v.kind !== 'ccd') : SENSOR_ONLY.has(k)),
    units: { focal: [1, ' mm', 1], grain: [1, '%', 0], halation: [1, '%', 0], noise: [1, '%', 0], smear: [1, '%', 0], shutter: [360, '°', 0], blend: [100, '%', 0], roll: [1, ' ms', 1], bulb: [1, ' s', 1], weave: [1, ' px', 1], flicker: [1, '%', 0],
      pan: [1, '°/s', 0], sweep: [1, '°/s', 0], track: [1, ' m/s', 1], orbit: [1, '°/s', 0], scene: [1, '×', 2], car: [1, ' km/h', 0], wheel: [1, '/s', 1], fps: [1, ' fps', 0] },
    // Tooltips (Tom, 2026-12-08: "quick tool tips for the controls for film shutter").
    tips: {
      focal: 'The lens. On a smaller gate or sensor the same lens sees less: Format picks a lens with the same view.',
      grain: 'Film grain: soft clumps, new each frame, strongest in the mid-tones. Bigger on a smaller gate.',
      halation: 'Light bounces off the back of the film and comes back red, round bright things.',
      noise: 'Sensor noise: colour speckle, strongest in the shadows. More on a smaller sensor.',
      smear: 'A CCD shifts its charge out down each column, so a bright light leaves a vertical streak through the frame.',
      call: 'How the test camera moves.',
      fps: 'Frames the camera takes each second. 24 is cinema, 12 is animation on twos, 8 is hand-cranked.',
      shutter: 'How long the shutter stays open in each frame, as an angle. 180° is film\'s standard; wider smears more.',
      blend: 'How much of the last frame stays in the new one: a soft trail.',
      roll: 'Time to read the sensor from top to bottom. Phones take 10 to 30 ms: fast pans lean.',
      bulb: 'How long bright light lingers: light trails, as in a long exposure.',
      weave: 'Film is pulled through the camera and projector a frame at a time and held in a metal gate. It never lands in quite the same place, so the picture drifts a hair each frame.',
      flicker: 'Each frame a little brighter or darker than the last: a hand-cranked camera\'s uneven speed, an uneven shutter, an old projector lamp, uneven developing.',
      pan: 'How fast the camera turns.', sweep: 'How fast the camera turns at its fastest.',
      track: 'How fast the camera slides.', orbit: 'How fast the camera circles the wheel.',
      scene: 'Runs the car, the ball and the wheel. 0 freezes them, so only the camera moves.',
      car: 'How fast the car passes.',
      wheel: 'The wheel has 8 spokes: at the frame rate ÷ 8 turns a second it seems to stand still; a little under, it turns back.',
    },
    // A heading's tooltip, by its name.
    groupTips: {
      Shutter: 'How each frame is taken in time.', Lens: 'The glass: the same on film or a sensor.',
      Film: 'What the film stock adds.', Sensor: 'What the sensor adds.',
      Camera: 'How the test camera moves.', Scene: 'The things in front of the camera.',
    },
    callTips: {
      pan: 'Turns at a steady speed: the classic judder test.', sweep: 'Turns and slides, easing at each end.',
      track: 'Slides sideways past the pillars.', orbit: 'Circles the wheel.',
      still: 'The camera holds; only the scene moves.', hand: 'Drag the picture to turn the camera.',
    },
    groups: [['Shutter', 'fps'], ['Lens', 'focal'], ['Film', 'grain'], ['Sensor', 'noise'], ['Camera', ['pan', 'sweep', 'track', 'orbit']], ['Scene', 'scene']], knobs: [
    ['fps', 'Frame rate', 6, FILM_RANGE.fps[1], 1, FILM.fps],
    ['shutter', 'Shutter', ...FILM_RANGE.shutter, 1 / 360, FILM.shutter],
    ['blend', 'Frame blend', ...FILM_RANGE.blend, 0.01, FILM.blend],
    ['bulb', 'Bulb', 0, 4, 0.1, 0],
    ['focal', 'Focal length', 2, 200, 0.5, 19.5],
    ['grain', 'Grain', 0, 100, 1, 25],
    ['halation', 'Halation', 0, 100, 1, 20],
    ['weave', 'Gate weave', 0, 4, 0.1, 0],
    ['flicker', 'Flicker', 0, 30, 1, 0],
    ['noise', 'Noise', 0, 100, 1, 15],
    ['roll', 'Rolling shutter', 0, 40, 0.5, 8],
    ['smear', 'Smear', 0, 100, 1, 40],
    ['pan', 'Camera speed', 0, 120, 1, 30, undefined, 'pan'],
    ['sweep', 'Camera speed', 0, 120, 1, 25, undefined, 'sweep'],
    ['track', 'Camera speed', 0, 10, 0.1, 3, undefined, 'track'],
    ['orbit', 'Camera speed', 0, 60, 1, 12, undefined, 'orbit'],
    ['scene', 'Scene speed', 0, 3, 0.05, 1],
    ['car', 'Car', 0, 120, 1, 32],
    ['wheel', 'Wheel turns', 0, 12, 0.1, 2.9],
  ] },
  // Film on raw WebGL2: fxlab/filmglbench.js draws it, not this bench.
  // Compare leaves the frame clean left of the split.
  filmgl: { name: 'Film WebGL', file: 'film-gl.js',
    family: 'film', scene: 'posts and bars', dev: 'film', load: () => import('./filmglbench.js'), run: ['play'], off: true, knobs: [
    ['fps', 'Frame rate', ...FILM_RANGE.fps, 1, FILM.fps],
    ['shutter', 'Motion blur', ...FILM_RANGE.shutter, 1 / 360, FILM.shutter],
    ['blend', 'Frame blend', ...FILM_RANGE.blend, 0.01, FILM.blend],
    ['grain', 'Grain', 0, 3, 0.01, 1],
    ['split', 'Colour split', 0, 3, 0.01, 1],
    ['hal', 'Halation', 0, 3, 0.01, 1],
    ['dirt', 'Lens dirt', 0, 3, 0.01, 1],
    ['roll', 'Roll-off', 0, 3, 0.01, 1],
  ], groups: [['Finish', 'grain']], units: { fps: [1, ' fps', 0], shutter: [360, '°', 0], blend: [100, '%', 0] },
  tips: {
    fps: 'Frames the card draws each second while Play runs.',
    shutter: 'How long the shutter stays open in each frame, as an angle. Wider smears more.',
    blend: 'How much of the last frame stays in the new one.',
  } },
  // Probe cameras on a WebGPU canvas: fxlab/probebench.js draws them, not this bench.
  // Camera picks a look and loads its preset; Filter picks a band and loads its rows.
  // The rows are DEV_ROWS' probe groups; band rows are keyed band.<row>, apart from the camera's.
  // The filter pick is v.filter: the camera has a row named band.
  // makeFinish() on a night frame; each amount is 1 at Star Chart's look, 0 off.
  finish: { name: 'Film finish', file: 'film-tsl.js',
    family: 'film', scene: 'night frame', dev: 'film', load: () => import('./finishbench.js'), needs: 'WebGPU', run: ['play'], off: true, lab: ['light', 'lx', 'ly'], knobs: [
    ['grain', 'Grain', 0, 4, 0.01, 1],
    ['split', 'Colour split', 0, 4, 0.01, 1],
    ['hal', 'Halation', 0, 4, 0.01, 1],
    ['dirt', 'Lens dirt', 0, 4, 0.01, 1],
    ['roll', 'Roll-off', 0, 2, 0.01, 1],
    ['light', 'Light', 0, 4, 0.01, 1],
    ['lx', 'Light across', 0, 1, 0.001, 0.7],
    ['ly', 'Light down', 0, 1, 0.001, 0.36],
  ], groups: [['Finish', 'grain'], ['Light', 'light']],
  tips: {
    grain: 'Gaussian grain, one CSS pixel a grain, 24 new frames a second while Play runs.',
    split: 'The lens splits colour, more toward the edges. Watch the white bars.',
    hal: 'A red glow round bright light, from light bouncing off the film\'s back.',
    dirt: 'Smudges and specks on the glass, lit by the hot light near them.',
    roll: 'Highlights ease to a warm white, as on film.',
    light: 'The hot light\'s strength; it also lights the dirt.',
    lx: 'The hot light\'s place across the frame.', ly: 'The hot light\'s place down the frame.',
  } },
  probe: { name: 'Probe camera', file: 'probecam.js',
    family: 'film', scene: 'planet and moon', dev: ['probe', 'probeTone', 'probeFilm', 'probeFaults'], load: () => import('./probebench.js'), needs: 'WebGPU', run: ['play'], off: true, read: probeRead, callLabel: 'Camera',
    calls: [['off', 'Off'], ...PROBE_LOOKS.map(l => [l.id, l.name])],
    presets: Object.fromEntries(PROBE_LOOKS.map(l => [l.id, probeFlat(l)])),
    picks: [{ key: 'filter', label: 'Filter', list: [['off', 'Off'], ...PROBE_BANDS.map(b => [b.id, b.name])], loads: Object.fromEntries(PROBE_BANDS.map(b => [b.id, Object.fromEntries(Object.entries(bandFlat(b)).map(([k, v]) => ['band.' + k, v]))])) }],
    // The camera's rows show with a camera; the filter's rows with a filter.
    hide: (k, v) => (k.startsWith('band.') ? v.filter === 'off' : v.call === 'off'),
    groups: [['Camera', 'mix'], ['Tone', 'gamma'], ['Film and scan', 'grain'], ['Faults', 'lost'], ['Filter', 'band.rR']],
    knobs: [...['probe', 'probeTone', 'probeFilm', 'probeFaults'].flatMap(m => bare(m)), ...bare('probeBand').map(([k, ...r]) => ['band.' + k, ...r])] },
  // Screen light in a test room (fxlab/lightroom.js), on three 0.186.1: fxlab/lightbench.js draws both cards.
  // The call is the model; sun, lamp and show are the lab's scene knobs.
  gi: { name: 'Screen GI', file: 'screenlight-tsl.js',
    family: 'light', scene: 'test room', dev: 'gi', key: 'light', load: () => import('./lightbench.js'), run: ['play'], off: true, lab: ['sun', 'lamp', 'show'], read: backendRead, callLabel: 'Model',
    calls: [['ssgi', 'SSGI'], ['gtao', 'GTAO'], ['off', 'Off']],
    callTips: { ssgi: 'Bounce light and contact shade from the frame, in one pass.', gtao: 'Contact shade only, on indirect light. Sun and lamps still reach.', off: 'The lit frame with no screen light.' },
    groups: [['Scene', 'sun'], ['Switches', 'shadeOn'], ['Module', 'slices'], ['Module', 'gRadius'], ['Smoothing', 'taa'], ['Denoise', 'denoise']],
    knobs: [['sun', 'Sun', 0, 3, 0.01, 1], ['lamp', 'Lamp', 0, 3, 0.01, 1], ['show', 'Show', 0, 2, 1, 0], ...bare('gi')],
    tips: { sun: 'Sun through the window. Its patch on the floor bounces colour round the room.', lamp: 'The ceiling lamp.', show: '0 is the lit frame, 1 the shade alone, 2 the bounce alone.' } },
  ssr: { name: 'Screen reflections', file: 'screenlight-tsl.js',
    family: 'light', scene: 'test room', dev: 'ssr', key: 'light', load: () => import('./lightbench.js'), run: ['play'], off: true, lab: ['sun', 'lamp', 'floorMetal', 'floorRough', 'show'], read: backendRead, callLabel: 'Model',
    calls: [['mirror', 'Mirror'], ['stochastic', 'Stochastic'], ['off', 'Off']],
    callTips: { mirror: 'One ray a pixel, blurred by roughness. Clean and fast.', stochastic: 'GGX rays that spread with roughness. Truer on glossy surfaces; smoothing removes the noise.', off: 'The lit frame with no screen reflections.' },
    groups: [['Scene', 'sun'], ['Module', 'quality'], ['Denoise', 'denoise']],
    knobs: [['sun', 'Sun', 0, 3, 0.01, 1], ['lamp', 'Lamp', 0, 3, 0.01, 1], ['floorMetal', 'Floor metal', 0, 1, 0.01, 0.6], ['floorRough', 'Floor rough', 0, 1, 0.01, 0.08], ['show', 'Show', 0, 1, 1, 0], ...bare('ssr')],
    tips: { sun: 'Sun through the window.', lamp: 'The ceiling lamp.', floorMetal: 'Mirror reflects by metalness: at 0 it shows nothing. Stochastic reflects stone too.', floorRough: 'Rougher floors blur the reflection.', show: '0 is the lit frame, 1 the reflection alone.' } },
  // Disc bokeh from depth on the standard stage at night, on three 0.186.1: fxlab/bokehbench.js draws it.
  // The rows are DEV_ROWS.bokeh; hour, lamp, view and show are the lab's scene knobs.
  bokeh: { name: 'Bokeh', file: 'bokeh-tsl.js',
    family: 'light', scene: 'dockyard', dev: 'bokeh', load: () => import('./bokehbench.js'), off: true, lab: ['hour', 'lamp', 'view', 'show'], read: backendRead,
    names: { view: ['Water', 'Street', 'Quay'], show: ['Frame', 'Blur map'] },
    groups: [['Scene', 'hour'], ['Lens', 'radius'], ['Disc', 'blades'], ['Quality', 'edge']],
    knobs: [['hour', 'Hour', 0, 24, 0.1, 21], ['lamp', 'Lamps', 0, 3, 0.01, 1], ['view', 'View', 0, 2, 1, 0], ['show', 'Show', 0, 1, 1, 0], ...bare('bokeh')],
    tips: { hour: 'The time of day. Night lights the lamps, which open into discs.', lamp: 'Every lamp and lit window.', view: 'Where the camera stands.', show: 'Frame, or the blur map: black is sharp, white is a full disc.' } },
  // Fire's fluid on a WebGPU canvas: fxlab/firebench.js draws it, not this bench.
  // The knobs are fire.u scalars at the module's defaults.
  fire: { name: 'Fire', file: 'fire.js',
    family: 'fire', scene: 'burner', load: () => import('./firebench.js'), needs: 'WebGPU', run: ['play', 'clear'], autoplay: true, knobs: [
    ['emitTemperature', 'Heat', 0, 12, 0.1, 5.5], ['emitDensity', 'Smoke', 0, 16, 0.1, 7],
    ['buoyancy', 'Lift', 0, 8, 0.05, 3], ['weight', 'Smoke weight', 0, 1, 0.01, 0.15],
    ['turbulence', 'Turbulence', 0, 10, 0.1, 3.2], ['vorticity', 'Vorticity', 0, 10, 0.1, 3], ['swirl', 'Swirl', 0, 4, 0.05, 0],
    ['cooling', 'Cooling', 0, 3, 0.01, 0.77], ['dissipation', 'Smoke loss', 0, 2, 0.01, 0.42], ['velDamping', 'Damping', 0, 2, 0.01, 0.25],
    ['intensity', 'Brightness', 0, 100, 1, 40], ['glowSpread', 'Glow spread', 1, 10, 0.1, 5],
    ['shadowAbsorption', 'Self-shadow', 0, 6, 0.05, 2], ['shadowAmbient', 'Shadow fill', 0, 1, 0.01, 0.5],
    ['asymmetry', 'Phase g', -0.9, 0.9, 0.01, 0], ['powder', 'Powder', 0, 1, 0.01, 0.59], ['multiScattering', 'Multi-scatter', 0, 1, 0.01, 1],
    ['steps', 'March steps', 8, 48, 1, 22],
  ] },
  // Jet hover's exhaust on a WebGPU canvas (Tom, 2026-12-08: "can the jet hover be brought in the shared fx"):
  // fxlab/jetbench.js draws it. The knobs are Jet hover's Dev rows for the exhaust, with the toy's ids, ranges
  // and Tom's chosen values for the jet as defaults (2026-12-06, "new defaults for jet"; 2026-12-08: "bring in the chosen values of the jet").
  // Motion is the pick (Fast is the toy's); Grid, Soot and Show heat are buttons on the card's rows.
  jet: { name: 'Jet exhaust', file: 'jet.js',
    family: 'fire', scene: 'jet hover', load: () => import('./jetbench.js'), needs: 'WebGPU', run: ['play', 'clear'], autoplay: true,
    start: { res: 'high', soot: true, showHeat: false }, chips: JET_CHIPS, callLabel: 'Motion',
    calls: [['fast', 'Fast'], ['slow', 'Slow'], ['steady', 'Steady']],
    hide: (k, v) => !v.soot && JET_SOOT.has(k),
    units: { thr: [100, '%', 0], len: [1, ' m', 1], r0: [1, ' m', 2], spread: [1, ' m/m', 3], feather: [100, '%', 0], sLife: [1, ' s', 2] },
    tips: {
      call: 'How the gas stirs: Fast is the toy\'s, Slow rolls in big eddies, Steady barely stirs.',
      thr: 'Engine power. 45% is the toy\'s hover. The engine spools up in about 0.4 s and down in about 0.8 s.',
      len: 'How far the jet drives the gas before it runs free.',
      r0: 'The nozzle\'s radius: the width of the hot core.',
      spread: 'How fast the jet widens, in metres per metre down it.',
      feather: 'How softly the flame ends: long fades early, short holds, then cuts.',
      bright: 'The flame\'s glow.',
      heat: 'Heat fed into the jet\'s core: a hotter, longer flame.',
      speed: 'How fast the gas leaves the nozzle. Past 40 m/s it is held, or the gas breaks into puffs.',
      turb: 'How much the gas stirs.',
      dia: 'Shock diamonds: bright cells on the jet\'s axis, where the exhaust leaves faster than sound. More throttle spaces them wider.',
      sAmount: 'Soot made in the jet: the flame cools to it on the way down.',
      sDark: 'From pale steam to black soot; darker soot also hides more of what lies behind it.',
      sLife: 'About how long soot lasts before it thins away.',
      sSpeed: 'The gas\'s own clock: under 1 it rolls slower, over 1 faster.',
      sLit: 'How much the lamp under the nozzle lights the soot.',
      sGlow: 'How much young, hot gas glows.',
      gasK: 'How bright the gas draws over the scene.',
      gasBlur: 'Softens the gas, which draws at half size.',
      occK: 'How much smoke dims what lies behind it.',
      heatK: 'How much the jet\'s heat makes the air shimmer.',
      bendK: 'How far the shimmer bends what lies behind it.',
      capK: 'The most it may bend, so a long path through hot gas never tears the picture.',
      heatBlur: 'Softens the shimmer. Under 0.5 it turns to grain.',
      hFlow: 'How fast the shimmer rides the gas. 0: it stands still and only flickers.',
      shimSize: 'The size of the shimmer\'s cells.',
      flute: 'Ribs in the hot core: it bends like fluted glass.',
      fluteW: 'How wide each rib is.',
      fluteLen: 'How far down the jet the ribs reach.',
    },
    groupTips: { Jet: 'The engine.', Shape: 'The jet\'s shape.', Flame: 'How the flame looks and moves.', Soot: 'The smoke the flame leaves.', Gas: 'How the gas draws over the scene.', 'Heat haze': 'Hot air bends the light through it.' },
    callTips: { fast: 'The toy\'s: small, quick eddies.', slow: 'Big, slow rolls.', steady: 'Barely stirs.' },
    groups: [['Jet', 'thr'], ['Shape', 'len'], ['Flame', 'bright'], ['Soot', 'sAmount'], ['Gas', 'gasK'], ['Heat haze', 'heatK']], knobs: [
    ['thr', 'Throttle', 0, 1, 0.01, 0.45],
    ['len', 'Length', 0.5, 10, 0.1, 3], ['r0', 'Nozzle radius', 0.1, 1, 0.01, 0.53],
    ['spread', 'Spread', 0, 0.5, 0.005, 0], ['feather', 'Tail feather', 0, 1, 0.01, 1],
    ['bright', 'Brightness', 0, 10, 0.05, 1], ['heat', 'Heat', 0, 10, 0.05, 1], ['speed', 'Flow speed', 0, 6, 0.05, 6],
    ['turb', 'Turbulence', 0, 6, 0.05, 0.5], ['dia', 'Diamonds', 0, 20, 0.05, 5],
    ['sAmount', 'Amount', 0, 10, 0.05, 1.4], ['sDark', 'Darkness', 0, 4, 0.01, 0.4], ['sLife', 'Lifetime', 0.1, 10, 0.05, 4.2],
    ['sSpeed', 'Speed', 0.1, 4, 0.05, 1.45], ['sLit', 'Lamp light', 0, 10, 0.05, 1], ['sGlow', 'Hot glow', 0, 10, 0.05, 4.3],
    ['gasK', 'Brightness', 0, 6, 0.05, 1], ['gasBlur', 'Smoothing', 0, 8, 0.05, 1], ['occK', 'Smoke dimming', 0, 10, 0.05, 1],
    ['heatK', 'Heat to shimmer', 0, 10, 0.05, 5.65], ['bendK', 'Bend strength', 0, 12, 0.05, 2.75], ['capK', 'Bend limit', 0.1, 20, 0.05, 20],
    ['heatBlur', 'Smoothing', 0.5, 8, 0.05, 0.9], ['hFlow', 'Speed', 0, 3, 0.05, 1], ['shimSize', 'Flicker size', 0.1, 10, 0.05, 0.1],
    ['flute', 'Ribs', 0, 5, 0.05, 3.2], ['fluteW', 'Rib width', 0.3, 4, 0.05, 1], ['fluteLen', 'Rib length', 0.1, 1, 0.05, 0.65],
  ] },
  // Rain on a pane over the Daytime test scene; anim gives it the Play clock.
  // The knobs are the roots; a toy's call drives them through DEV_WIRES.
  glass: withScene({ name: 'Glass rain', file: 'glassrain.js',
    family: 'glass', dev: 'glass', run: ['play'], lab: ['hour'], off: { call: 'roots', wet: 0, strip: 0, dens: 0, flow: 0, fog: 0, simRain: 0, simMist: 0 }, wires: 'glass', calls: [['train', 'Train Ride'], ['window', 'Window seat'], ['roots', 'Module']],
    // Analytic is glassrain.js; Simulated is wetglass-sim.ts, from Rain on glass. Each model hides the other's rows.
    names: { pmodel: ['Analytic', 'Simulated'] },
    rehide: ['pmodel'],
    hide: (k, v) => v.pmodel ? GLASS_ROOTS.has(k) : GLASS_SIM.has(k),
    groups: [['Model', 'pmodel'], ['Pane', GLASS_ROOT_FIRST], ['Simulated pane', 'simRain']],
    tips: {
      pmodel: 'Analytic is the glassrain.js shader. Simulated is the drop model from Rain on glass: drops land, merge and run, and fog wipes clear. Drag the picture to wipe.',
      simRain: 'How fast drops land. 1 is Rain on glass\'s Rain weather.', simMist: 'How much fine spray lands. 1 is Rain on glass\'s Rain weather.', simWind: 'Wind across the pane: 0 is still air, 1 is a side window at speed.',
      simDir: 'Where the air blows, in degrees: 0 is toward the right, 90 is down, -90 is up.',
      simRes: 'How much the glass grips: clean lanes, greasy smears and dirty specks.',
      simTrail: 'How much a run lowers the grip, and how much later drops follow it.',
      simFork: 'How often a drop splits on grippy glass. More wind, wider splits.',
    },
    knobs: [
      ['pmodel', 'Pane model', 0, 1, 1, 0],
      ...bare('glass'),
      ['hour', 'Hour', 0, 24, 0.05, 19.5],
      ['simRain', 'Rain', 0, 2, 0.01, 1], ['simMist', 'Mist', 0, 2, 0.01, 1], ['simWind', 'Wind', 0, 1, 0.01, 0],
      ['simDir', 'Wind direction', -180, 180, 1, 0], ['simRes', 'Resistance', 0, 2, 0.01, 1], ['simTrail', 'Trails', 0, 2, 0.01, 1], ['simFork', 'Forks', 0, 2, 0.01, 1],
    ] }, 'Standard: the wet pane over the street, its hour driving the stage. Own: the first scene.'),
  // Leaf shadows' shadow; anim gives it the Play clock.
  // The call shows the shadow alone, or on a plaster wall.
  // groups put a heading over each run of knobs.
  gobo: { name: 'Gobo', file: 'gobo.js',
    family: 'light', scene: 'plaster wall', run: ['play', 'gust'], lab: ['span'], calls: [['shadow', 'Shadow'], ['lit', 'Lit wall']],
    // The card draws the clean filter; Compare puts the toy's own on the left.
    looks: [['Original filter', { filter: 'v1' }]], postK: { grain: 0.004 },
    groups: [['Shadow', 'cover'], ['Sun', 'az'], ['Wind', 'breeze'], ['View', 'span']], knobs: [
      // Leaf kind: 0 default, 1 oak, 2 maple, 3 birch, 4 palm, 5 fern, 6 blossom.
      ['cover', 'Leaf cover', 0.3, 1.6, 0.01, 1], ['kind', 'Leaf kind', 0, 6, 1, 0], ['soft', 'Softness', 0.2, 3, 0.01, 1],
      ['depth', 'Depth', 0, 1, 0.01, 1], ['size', 'Sun size', 0.25, 4, 0.01, 1],
      ['az', 'Sun around', 0, 80, 0.5, 58], ['el', 'Sun height', 5, 80, 0.5, 28],
      ['breeze', 'Breeze', 0, 1, 0.01, 0.35],
      // Lamp sway: render({ lean }) swings the light, as a street lamp on a pole.
      ['sway', 'Lamp sway', 0, 1, 0.01, 0],
      ['span', 'Wall width (m)', 0.6, 4.4, 0.05, 2.4], ['taps', 'Blur taps', 0.25, 1, 0.05, 1],
    ] },
  // A road to the hills: weather()'s haze, cloud and fog, by the hour.
  weather: { name: 'Weather', file: 'weather.js',
    family: 'sky', scene: 'road to the hills', lab: ['yaw'], off: { storm: 0, fog: 0 }, knobs: [
    ['storm', 'Storm', 0, 1, 0.01, 0.2], ['fog', 'Fog', 0, 1, 0.01, 0.6],
    ['wHour', 'Hour', 4, 21, 0.01, 8.5], ['yaw', 'Look', -1.5, 1.5, 0.01, 0],
  ] },
  // A lake 2 m down: shared/water.js on its own WebGL2 canvas, sky from shared/sky.js.
  // The four knobs are the module's own gains, as in the All together card.
  // A live FFT ocean from shared/ocean.ts; the card's own three.js canvas.
  ocean: { name: 'Ocean', file: 'ocean.js',
    family: 'water', scene: 'open sea', load: () => import('./oceanbench.js'), run: ['play'], dragsKnobs: true, lab: ['speed', 'yaw', 'pitch', 'dist', 'fov', 'height', 'top'], knobs: [
    ['engine', 'Engine', 0, 1, 1, 0],
    ['rogue', 'Rogue waves', 0, 1, 1, 1],
    ['expo', 'Exposure', 0.3, 3, 0.05, 1],
    ['weather', 'Weather', 0, 1, 0.01, 0.85],
    ['waves', 'Wave height', 0.2, 2, 0.05, 1],
    ['chop', 'Chop', 0.2, 2, 0.05, 1],
    ['lean', 'Crest lean', 0, 1, 1, 0],
    ['lulls', 'Roller lulls', 0, 1, 1, 1],
    ['foam', 'Foam', 0, 2, 0.05, 0.8],
    ['foamCrest', 'Crest foam', 0, 2, 0.05, 1],
    ['foamLull', 'Lull foam', 0, 2, 0.05, 1],
    ['foamLod', 'Foam detail', 0.25, 3, 0.05, 1],
    ['speed', 'Speed', 0.2, 3, 0.05, 1],
    ['hour', 'Hour', 5, 21, 0.1, 14],
    ['clear', 'Clear sky', 0, 1, 0.01, 0],
    ['deep', 'Water depth', 0.3, 3, 0.05, 1],
    ['palette', 'Palette', 0, 6, 1, 0],
    ['yaw', 'Yaw', -180, 180, 1, 0],
    ['pitch', 'Pitch', 2, 80, 1, 6],
    ['dist', 'Distance', 30, 900, 5, 45],
    ['fov', 'Field of view', 20, 90, 1, 42],
    ['height', 'Look at height', -5, 60, 1, 8],
    ['top', 'Top down', 0, 1, 1, 0],
    ['mesh', 'Sea mesh', 0, 1, 1, 0],
    ['curve', 'Horizon curve', 0, 1, 1, 0],
    ['sim', 'Foam model', 0, 2, 1, 0],
    ['simSize', 'Sim reach', 0, 3, 1, 1],
    ['simCells', 'Sim detail', 0, 3, 1, 1],
    ['simLife', 'Sim life', 1, 20, 0.5, 4],
    ['spray', 'Spindrift', 0, 1, 1, 1],
    ['fp_rollerCaps', 'Roller caps', 0, 2, 0.05, 0],
    ['fp_foldWash', 'Fold wash', 0, 2, 0.05, 1],
    ['fp_oldFoam', 'Old foam', 0, 2, 0.05, 1],
    ['fp_fieldFoam', 'Field foam', 0, 2, 0.05, 1],
    ['fp_spume', 'Spume', 0, 2, 0.05, 0],
    ['fp_headCaps', 'Head caps', 0, 2, 0.05, 1],
    ['fp_headFroth', 'Head froth', 0, 2, 0.05, 1],
    ['fp_headOld', 'Head old foam', 0, 2, 0.05, 0],
    ['fp_laceHoles', 'Lace holes', 0, 1, 0.05, 0],
    ['fp_veil', 'Milky veil', 0, 2, 0.05, 1],
    ['legs', 'Rig legs', 0, 1, 1, 0],
    ['domain', 'Domain', 0, 4, 1, 3],
    ['grid', 'Grid', 0, 4, 1, 3],
    ['jacobi', 'Solver steps', 4, 40, 2, 16],
    ['eps', 'Eddies', 0, 6, 0.1, 2],
    ['life', 'Foam life', 2, 40, 1, 10],
    ['drift', 'Drift', 0, 3, 0.05, 1],
    ['legR', 'Leg radius', 1, 8, 0.1, 3.6],
  ],
  // The sea is shared/waterscape.ts; its optional layers are Flare stack's own modules.
  names: { engine: ['Ours', 'Storm Passage'], mesh: ['Disc', 'Square'], lean: ['Off', 'On'], palette: ['Lab', 'Channel', 'North Sea', 'Atlantic', 'Mediterranean', 'Arctic', 'Tropical'], sim: ['Analytic', 'Field', 'Fluid'], simSize: FOAMFIELD_SIZES.map(m => `${m} m`), simCells: FOAMFIELD_CELLS.map(c => `${c} cells`), legs: ['Off', 'On'], spray: ['Off', 'On'], domain: FOAM_SIZES.map(m => `${m} m`), grid: FOAM_CELLS.map(c => `${c} cells`) },
  units: { hour: [1, ' h', 1] },
  checks: ['rogue', 'lean', 'lulls', 'spray', 'legs', 'curve', 'top'],
  rehide: ['engine', 'legs', 'sim'],
  hide: (k, v) => (v.engine ? !STORM_ROWS.has(k) : (k === 'rogue' || k === 'expo')) || (FOAM_ROWS.has(k) && v.sim < 2) || (k === 'legR' && (v.sim < 2 || !v.legs)) || (SIM_ROWS.has(k) && !v.sim),
  groups: [['Sea', 'engine'], ['Sky and light', 'hour'], ['View', 'yaw'], ['Foam model', 'sim'], ['Foam layers', 'spray'], ['Foam parts: brightness, 0 is off', 'fp_rollerCaps'], ['Foam fluid', 'legs']],
  tips: {
    engine: 'Ours: the sea built here (rollers, FFT, foam models). Storm Passage: Heldeneye\'s sea, ported as it is (shared/stormsea.ts): three wave bands, a rogue wave train, its own sky and spray.',
    rogue: 'Storm Passage only. A train of rogue fronts, each over 100 m tall, every 5 to 8 km.',
    expo: 'Storm Passage only. Scales the light before the grade; 1 is the source.',
    weather: 'Dry to storm: it sets the wind, the swell, the breaking and the cloud. The top quarter turns the sea brutal.', waves: 'Scales the big rollers, as a multiple of the weather\'s own height.', chop: 'Scales the short, steep waves on top.', lean: 'Crests lean ahead by their height, more on a steep sea. After Buoy Business.', foam: 'How much white water the breaking and the folds lay.', speed: 'How fast sea time runs while Play runs.',
    hour: 'The hour: the sun\'s height and bearing, and the sky\'s colour. The water\'s light follows.', clear: 'Clears the cloud: 1 is a blue sky, 0 is the weather\'s own cover.', deep: 'How bright the water is under the surface: low is ink, high is a lagoon.',
    foamCrest: 'Foam where water breaks: the big rollers\' caps, the small whitecaps and the crest heads.',
    foamLull: 'Foam that stays behind: the rollers\' trails, the Field\'s laid foam, old whitecap foam and spume. 0 clears the water between the crests.',
    foamLod: 'How far the foam keeps its detail: lace, fine bubbles, crest heads and breaking rollers. 2 reaches twice as far; 0.5 half as far and cheaper.',
    lulls: 'The big rollers dip and rise along their crests. Off: every roller stands full height along its whole crest.',
    top: 'Looks straight down, as a map; Distance sets the height. The foam and wave patterns show flat.',
    mesh: 'Disc: rings round the centre of the card. Square: nested squares that follow the eye, each twice as coarse.',
    curve: 'Drops the far water by the earth\'s curve, so the horizon sits below the eye.',
    fp_rollerCaps: 'The big rollers\' breaking caps, where the sea\'s own peaks ride their crests. Crest foam.',
    fp_foldWash: 'The soft, milky wash where the small waves fold. Lull foam.',
    fp_oldFoam: 'The soft foam the folds leave behind, from the foam memory (2.6 m pixels). Lull foam.',
    fp_fieldFoam: 'The foam the Field model lays where crests break. Field only. Lull foam.',
    fp_spume: 'Long streaks the wind tears off, top quarter of Weather only. Lull foam.',
    fp_headCaps: 'The crisp white tops where the small waves crowd. Crest foam.',
    fp_headFroth: 'The lacy froth on the crest tops. Crest foam.',
    fp_headOld: 'Old foam that drains into a net round the heads. Crest foam.',
    fp_laceHoles: 'Dark water holes that break the near foam into a net. Not a source: it takes foam away.',
    fp_veil: 'The pale tint under the surface round any foam. Not foam itself.',
    palette: 'The sea\'s colours, after Buoy Business: deep water and the light through the waves. Lab is the card\'s own.',
    yaw: 'Turn round the rig. Dragging the picture turns it too; a double click resets the view.', pitch: 'How high the eye stands above the water, as an angle.', dist: 'How far the eye stands from the rig. The wheel moves it too.', fov: 'The lens: low is long and flat, high is wide and steep.', height: 'The height of the point the eye looks at.',
    sim: 'Analytic draws the roller foam as a fixed pattern. Field lays it where a crest breaks, in squares round the eye, and lets it stay, drift and fade (shared/foamfield.ts). Fluid adds a flow: in its square round the rig the foam swirls, gathers and streams downwind (shared/foamfluid.ts), and the field carries on beyond it.',
    simSize: 'The finest square round the eye, in metres. Two wider squares, four times each, reach further out.',
    simCells: 'Cells along one side of every square. More cells make finer foam and cost more.',
    simLife: 'Seconds the foam takes to fade: the length of a trail. A crest runs about 15 m a second, so 4 s leaves 60 m.',
    legs: 'Four posts stand in the fluid: it parts round them, breaks white on them and sheds eddies downwind.',
    spray: 'Breaking crests near the eye throw spray, and in a gale the wind tears spindrift off them (shared/seasplash.ts). It runs while Play runs. Rig legs throw their own impact spray, with Spindrift on or off.',
    domain: 'The square of sea the fluid covers, round the rig. Smaller is finer water: a cell is the domain divided by the grid.',
    grid: 'Cells along one side of the fluid. More cells cost more, four times for each doubling; 1024 is heavy.',
    jacobi: 'Pressure solver steps each frame. Fewer is faster and lets the flow squeeze; more keeps it clean round the legs. Always even.',
    eps: 'How hard the eddies are kept spinning: 0 is smooth flow, high is churned.', life: 'Seconds of sea time the foam takes to fade.',
    drift: 'How fast the surface carries the foam down the wind, as a multiple of the weather\'s own.', legR: 'The legs\' radius in metres: the posts and the water they part.',
  } },
  water: { name: 'Water', file: 'water.js',
    family: 'water', scene: 'lake', load: () => import('./waterbench.js'), run: ['play'], lab: ['hour'], knobs: [
    ['swell', 'Swell', 0, 0.04, 0.001, 0.012],
    ['chop', 'Chop', 0, 0.4, 0.01, 0.16],
    ['sets', 'Wave sets', 0, 1, 0.05, 0.35],
    ['rings', 'Rain rings', 0, 1, 0.05, 0],
    ['hour', 'Hour', 0, 24, 0.01, 8.5],
  ] },
  // Wind farm's fog march on a night sea; the knobs scale fvSea() and feed fvMarch() and fvLight().
  fog: { name: 'Fog volume', file: 'fogvolume.js',
    family: 'sky', scene: 'night sea', load: () => import('./fogbench.js'), run: ['play'], off: { fog: 0, flash: 0 }, lab: ['height', 'expo'], knobs: [
    ['fog', 'Density', 0, 4, 0.01, 1],
    ['top', 'Fog top', 20, 600, 1, 320],
    ['steps', 'Steps', 2, 16, 1, 16],
    ['sun', 'Sun glow', 0, 4, 0.01, 1],
    ['flash', 'Flash', 0, 1, 0.01, 0],
    ['wind', 'Drift', 0, 60, 0.5, 15],
    ['height', 'Eye height', 2, 200, 1, 10],
    ['expo', 'Exposure', 0.2, 6, 0.01, 1.1],
  ], units: { top: [1, ' m', 0], wind: [1, ' m/s', 1], height: [1, ' m', 0] },
  tips: {
    fog: 'Scales the extinction from fvSea(): banks a few km wide, and mist on the water.',
    top: 'The height where the fog stops. Above it the march skips ahead.',
    steps: 'March steps per ray, at most 16. Fewer is cheaper and grainier.',
    sun: 'The glow round the low sun ahead, through the fog.',
    flash: 'Light from inside the fog, as from a flash or a lamp.',
    wind: 'How fast the banks drift while Play runs.',
    height: 'The camera\'s height over the sea.',
    expo: 'Exposure into the ACES output curve. 1.1 matches Wind farm\'s sea shot.',
  } },
  // Rushing fog: RUSH_FOG from fogvolume.js on its own WebGL2 canvas. The call is the toy: its scene, light and values.
  rushfog: { name: 'Rushing fog', file: 'fogvolume.js',
    family: 'sky', scene: 'toy scenes', dev: 'rushfog', load: () => import('./rushbench.js'), run: ['play', 'gust'],
    off: { puff: 0, drift: 0, curtain: 0, bank: 0, gustAmp: 0 }, lab: ['wind', 'angle', 'gustAmp', 'light', 'lamp', 'expo'],
    calls: [['whiteout', 'Whiteout'], ['window', 'Window seat']],
    presets: {
      whiteout: { ...RUSH, ...FX_PRESETS.whiteout.rushfog, wind: 12, angle: 166, light: 1, lamp: 0.6, expo: 3 },
      window: { ...RUSH, ...FX_PRESETS.window.rushfog, wind: 80, angle: 180, light: 1, lamp: 0.3, expo: 0.7 },
    },
    groups: [['Air', 'wind'], ['Light', 'light'], ['Layers', 'puff'], ['March', 'size']],
    knobs: [
      ['wind', 'Speed', 0, 120, 0.5, 12], ['angle', 'Flow angle', 0, 360, 1, 166], ['gustAmp', 'Gust', 0, 2, 0.01, 1],
      ['light', 'Ambient', 0, 4, 0.01, 1], ['lamp', 'Lamp', 0, 3, 0.01, 0.6], ['expo', 'Exposure', 0.2, 12, 0.01, 3],
      ...bare('rushfog'),
    ],
    units: { wind: [1, ' m/s', 1], angle: [1, '\u00b0', 0] },
    tips: {
      wind: 'How fast the air passes the eye while Play runs.', angle: 'The way the air moves, round the vertical.',
      gustAmp: 'The strength of a gust front. Gust sends one across.',
      light: 'The scene\u2019s ambient light, which the fog takes.', lamp: 'The pole lamp, or the wing\u2019s nav light.',
      expo: 'Exposure into the ACES output curve.',
      ...Object.fromEntries(DEV_ROWS.rushfog.rows.map(r => [r[0], r[6]])),
    } },
  // Light as waves: shared/photon2d.js on its own WebGL2 canvas. The call is the scene.
  photon2d: { name: 'Photon2D', file: 'photon2d.js',
    family: 'matter', scene: 'optics table', dev: 'photon2d', load: () => import('./photonbench.js'), lab: ['light', 'nm'],
    calls: [['prism', 'Prism'], ['slit', 'Slit'], ['double', 'Double slit']],
    names: { light: ['White', 'One wavelength'] }, units: { nm: [1, ' nm', 0] },
    hide: (k, v) => k === 'nm' && !v.light, rehide: ['light'],
    groups: [['Light', 'light'], ['Solver', 'cellsPerWave']],
    knobs: [['light', 'Light', 0, 1, 1, 0], ['nm', 'Wavelength', 400, 700, 1, 550], ...bare('photon2d')],
    tips: {
      light: 'White is nine wavelengths, run one at a time.',
      nm: 'The one wavelength that runs.',
      ...Object.fromEntries(DEV_ROWS.photon2d.rows.map(r => [r[0], r[6]])),
    } },
  // The CRT tube face on its own WebGL2 canvas. The call is the toy: its look and phosphor.
  crt: { name: 'CRT screen', file: 'crtscreen.js',
    family: 'film', scene: 'tube face', dev: 'crt', load: () => import('./crtbench.js'), run: ['play'],
    off: { warp: 0, fill: 0, fringe: 0, mask: 0, scan: 0, haloNear: 0, haloWide: 0, echo: 0, mono: 0, vig: 0, sheen: 0, roll: 0, dust: 0, smudge: 0, ghost: 0 },
    calls: [['scope', 'Oscilloscope'], ['sonar', 'Sonar']],
    presets: { scope: { ...CRT }, sonar: { ...CRT, ...FX_PRESETS.sonar.crt } },
    checks: ['fill', 'mono'],
    groups: [['Face', 'warp'], ['Raster', 'mask'], ['Light', 'hud'], ['Falloff', 'vig'], ['Glass', 'dust'], ['Trail', 'ghost']],
    knobs: bare('crt'),
    tips: Object.fromEntries(DEV_ROWS.crt.rows.map(r => [r[0], r[6]])) },
  // Play of colour on a cabochon: shared/opal.js on its own WebGL2 canvas. A stone loads its numbers into the roots.
  opal: { name: 'Opal', file: 'opal.js',
    family: 'matter', scene: 'cabochon', dev: 'opal', load: () => import('./opalbench.js'), dragsKnobs: true, off: { play: 0 }, lab: ['tiltX', 'tiltY', 'lamp'], names: { stone: OPAL_STONE_IDS.map(id => OPAL_STONES[id].label) },
    loads: { stone: OPAL_STONE_IDS.map(id => opalLook(id)) },
    groups: [['Stone', 'stone'], ['View', 'tiltX'], ['Opal', 'play']],
    knobs: [
      ['stone', 'Stone', 0, OPAL_STONE_IDS.length - 1, 1, 0],
      ['tiltX', 'Tilt up', -0.45, 0.45, 0.01, 0.1], ['tiltY', 'Tilt side', -0.45, 0.45, 0.01, -0.15], ['lamp', 'Lamp', 0, 1, 0.01, 0.4],
      ...bare('opal'),
    ],
    tips: {
      stone: 'Five kinds of opal. Picking one loads its numbers into the rows below.',
      tiltX: 'Tilts the stone toward or away from you. Dragging the picture tilts it too.', tiltY: 'Tilts the stone sideways.',
      lamp: 'Moves the soft box from behind left to behind right.',
    } },
  // Instanced drops cross one lamp's beam; the knobs are PfPreset's.
  // A kind loads its PF_KINDS preset; Drops and Light take its count and gain.
  precip: withScene({ name: 'Precip', file: 'precipfield.js',
    family: 'sky', dev: 'precip', run: ['play'], start: { call: 'snow' }, off: { gain: 0 }, lab: ['focus', 'aper'],
    marks: Object.fromEntries(Object.keys(PF_SNOW).map(k => [k, [['PF_SNOW', PF_SNOW[k]], ['PF_RAIN', PF_RAIN[k]]]])), callLabel: 'Kind',
    calls: Object.keys(PF_KINDS).filter(k => k !== 'none').map(k => [k, k[0].toUpperCase() + k.slice(1)]),
    presets: Object.fromEntries(Object.entries(PF_KINDS).map(([k, p]) => [k, { ...p, count: Math.round(PF_N * p.count) }])),
    knobs: [
      ...bare('precip'),
      ['count', 'Drops', 500, 20000, 100, PF_N * PF_KINDS.snow.count], ['gain', 'Light', 0, 3, 0.01, PF_KINDS.snow.gain],
      ['focus', 'Focus (m)', 1, 12, 0.1, 4], ['aper', 'Lens blur', 0, 0.03, 0.0005, 0.008],
    ] }, 'Standard: the drops fall over the street. Own: the night street with its lamp.'),
};
