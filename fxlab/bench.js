// FX lab's bench: one module at a time, on its own test scene.
// The page draws it on a change only.
import { TRI_VS, program, linked, target, bind, tri, free } from '../shared/gl.js';
import { GLOW, bloomChain } from '../shared/glow.js';
import { GRADE } from '../shared/grade.js';
import { OUTPUT } from '../shared/output.js';
import { dayAt, photocell } from '../shared/daytime.js';
import { CLOUDS, CLOUD_FIELD_SHAFTS, clShaftGate } from '../shared/clouds.js';
import { SMOKE } from '../shared/smoke.js';
import { PRECIPFIELD, PF_KINDS } from '../shared/precipfield.js';
import { FLARE, FLARE_LENS, FLARE_PSEUDO, lensStarCount } from '../shared/flare.js';
import { FOAM_SIZES, FOAM_CELLS } from '../shared/foamfluid.js';
import { FOAMFIELD_SIZES, FOAMFIELD_CELLS } from '../shared/foamfield.js';
import { DEV_ROWS, DEV_WIRES } from '../shared/devrows.js';
import { FLASHGUARD } from '../shared/flashguard.js';
import { GLASS_RAIN } from '../shared/glassrain.js';
import { BOKEH } from '../shared/bokeh.js';
import { VOL_NOISE } from '../shared/volnoise.js';
import { GOBO, goboSun, growLeaves, goboWind, goboRenderer } from '../shared/gobo.js';
import { SKY } from '../shared/sky.js';
import { AIR } from '../shared/air.js';
import { ATMOSPHERE, atmosphereFor } from '../shared/atmosphere.js';
import { weather } from '../shared/weather.js';
import { FILM, FILM_RANGE } from '../shared/film.js';
import { PROBE_LOOKS, PROBE_BANDS, probeFlat, bandFlat } from '../shared/probecam.js';

// Six lamps, each with its own photocell mark, for a staggered switch.
const MARKS = [0.55, 0.6, 0.65, 0.7, 0.75, 0.8];

// Each bench module: its file, and knobs as key, label, low, high, step, default.
// The output curves: the select's value, then its label.
export const CURVES = [['ouFilm', 'Film (ouFilm)'], ['ouFilmAces', 'Fitted ACES (ouFilmAces)'], ['knee', 'Knee (ouKnee)'], ['none', 'No curve (ouSrgb)']];
// The post chain's module defaults, for every scene but the post cards.
export const POST = { threshold: 0.8, cap: 6, levels: 5, falloff: 0, knee: 0, strength: 0.6, tintR: 0, tintG: 0, tintB: 0, vig: 0.5, vigIn: 0.4, grain: 0.03, exposure: 1, curve: 'ouFilm', glow: true, grade: true, output: true };
// A module's Dev rows as bench knobs, with no notes.
// A knob keeps its call at index 7, so the call switch still works.
const bare = mod => DEV_ROWS[mod].rows.map(([k, l, lo, hi, st, d, , c]) => (c ? [k, l, lo, hi, st, d, '', c] : [k, l, lo, hi, st, d]));
const row = (mod, key) => bare(mod).find(([k]) => k === key);
// Drops at a kind's count 1; snow's 1.5 gives the card's first 6000.
const PF_N = 4000;
// The Camera card's rows that belong to one medium.
const FILM_ONLY = new Set(['grain', 'halation', 'weave', 'flicker']), SENSOR_ONLY = new Set(['noise', 'roll', 'smear']);

// The Jet exhaust card's rows that only soot uses.
const JET_SOOT = new Set(['sAmount', 'sDark', 'sLife', 'sSpeed', 'sLit', 'sGlow']);

// The Ocean card's rows that belong to the foam fluid: they show with Rig legs on.
const FOAM_ROWS = new Set(['domain', 'grid', 'jacobi', 'eps', 'life', 'drift', 'legR']);
// The rows that belong to the foam field: they show with Foam model on Simulated.
const SIM_ROWS = new Set(['simSize', 'simCells', 'simLife']);

export const BENCH = {
  // Glow, grade and output share one test card and one post chain.
  // The post knobs are the toys' Dev rows: shared/devrows.js holds both.
  // Glow's toy calls replace the pips: the picker sets the roots each toy passes.
  glow: { name: 'Glow', file: 'glow.js', post: true, wires: 'glow', calls: [['roots', 'Module'], ...Object.entries(DEV_WIRES.glow).map(([k, c]) => [k, c.name]).sort((a, b) => a[1].localeCompare(b[1]))], knobs: [...bare('glow'),
    // Opt-in render() options; no toy row yet.
    ['falloff', 'Falloff', 0, 1, 0.01, 0],
    ['knee', 'Knee', 0, 1, 0.01, 0]] },
  grade: { name: 'Grade', file: 'grade.js', post: true, knobs: bare('grade') },
  output: { name: 'Output', file: 'output.js', post: true, curve: true, knobs: bare('output') },
  // One light on a dusk frame; the call picks the knobs. only names the call a knob belongs to.
  flare: { name: 'Flare', file: 'flare.js', calls: [['flare', 'Look rule'], ['buoy', 'Buoy Business'], ['lens', 'Lens kit']],
    callTips: { flare: 'flFlare(): the one-call flare most toys use.', buoy: 'flBuoy(): Buoy Business\'s flare, added before bloom.', lens: 'flLens(): the lens kit (shared/flare.js): light types, aperture, dispersion, coating, spikes.' },
    // The lens kit (shared/flare.js): its rows show on the Lens call; Screen ghosts is a post pass for every call.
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
      ['pseudo', 'Screen ghosts', 0, 2, 0.01, 0]] },
  // The test card with broken pixels, through a lab blur; the call switches the guard.
  guard: { name: 'Flash guard', file: 'flashguard.js', calls: [['on', 'Guard on'], ['off', 'Guard off']], knobs: [
    ['nan', 'NaN pixels', 0, 6, 1, 2],
    ['inf', 'Inf pixels', 0, 6, 1, 2],
    ['spread', 'Blur levels', 1, 6, 1, 5],
    ['strength', 'Blur strength', 0, 1, 0.01, 0.35],
  ] },
  // The sky is shared/atmosphere.js (Rayleigh, Mie and ozone single scatter on air.js), baked small on each hour change;
  // Classic is the card's first gradient sky. Clouds are the Clouds card's deck march, over the sky.
  daytime: { name: 'Daytime', file: 'daytime.js', names: { sky: ['Scattering', 'Classic'], clouds: ['Off', 'On'] },
    rehide: ['sky', 'clouds'],
    hide: (k, v) => (v.sky === 1 && (k === 'haze' || k === 'clouds' || k === 'cover')) || (k === 'cover' && !v.clouds),
    groups: [['Time', 'hour'], ['Sky', 'sky'], ['Clouds', 'clouds']],
    tips: { sky: 'Scattering lights the air by physics: Rayleigh, Mie and ozone (atmosphere.js). Classic is the first gradient sky.', haze: 'How far the horizon haze reaches over the ground. Scattering only.', clouds: 'A cloud deck over the sky, the Clouds card\'s march. Scattering only.', cover: 'How much of the sky the deck covers.' },
    knobs: [...bare('daytime'),
      ['sky', 'Sky', 0, 1, 1, 0], ['haze', 'Haze', 0, 2, 0.05, 1], ['clouds', 'Clouds', 0, 1, 1, 0], ['cover', 'Cover', 0, 1, 0.01, 0.5]] },
  // A deck in km, as in East Van Alley; the lobes run a lab copy of clPhase().
  clouds: { name: 'Clouds', file: 'clouds.js', half: true, knobs: [
    ['cHour', 'Hour', 4, 21, 0.01, 6.7], ['yaw', 'Look', -1.5, 1.5, 0.01, 0],
    // The module's own knobs come from the toys' Dev rows.
    row('clouds', 'gain'), row('clouds', 'ext'), row('clouds', 'reach'), row('clouds', 'base'), row('clouds', 'top'),
    ['cover', 'Cover', 0, 1, 0.01, 0.45],
    ['gF', 'Forward g', 0, 0.95, 0.01, 0.72], ['gB', 'Back g', -0.9, 0, 0.01, -0.2], ['lobe', 'Back share', 0, 1, 0.01, 0.35],
  ] },
  // A test plume lit with smLight() and smPhase(); the look knobs are SmLook's.
  smoke: { name: 'Smoke', file: 'smoke.js', half: true, knobs: [
    ...bare('smoke'),
    ['lightAz', 'Light around', -3.14, 3.14, 0.01, 2.6],
    ['lightEl', 'Light height', -0.2, 1.4, 0.01, 0.35], ['dens', 'Density', 0, 3, 0.01, 1],
  ] },
  // One slice through the baked cube, live from VOL_NOISE; the call picks the channel.
  noise: { name: 'Volume noise', file: 'volnoise.js', half: true, calls: [['all', 'R, G, B'], ['r', 'R billows'], ['g', 'G fine'], ['b', 'B Worley']], knobs: [
    ['slice', 'Slice', 0, 1, 0.01, 0.5],
    ['tiles', 'Tiles', 1, 4, 1, 2],
  ] },
  // Bloom, film grade and depth of field on a three.js 0.170 canvas: fxlab/postbench.js draws it.
  // The defaults are Observatory's chain; a lens blur of 0 turns the depth of field off.
  post3: { name: 'Three post', file: 'three-post.js', own: true, knobs: [
    ['strength', 'Strength', 0, 2, 0.01, 0.5], ['radius', 'Radius', 0, 1, 0.01, 0.5], ['threshold', 'Threshold', 0, 6, 0.05, 2],
    ['dirt', 'Lens dirt', 0, 4, 0.05, 1.6], ['vig', 'Vignette', 0, 1, 0.01, 0.6], ['grain', 'Grain', 0, 0.3, 0.005, 0.075],
    ['focus', 'Focus (m)', 1, 40, 0.1, 6.5], ['aperture', 'Lens blur', 0, 0.04, 0.0005, 0.006],
    ['exposure', 'Exposure', 0.2, 3, 0.01, 1.21],
  ] },
  // Film on a WebGPU canvas: fxlab/filmbench.js draws it, not this bench.
  // Compare puts Planetarium's look on the left of the split.
  // Frame rate reaches down to 6, under Film's range, for hand-cranked 8 fps.
  // Shutter and Frame blend keep Film's units and show as degrees and %; the card's own knobs are in their units.
  // Move picks the camera's path; each path has its own speed. Scene speed runs the car, ball and wheel.
  // The switches (Expose, Pulldown, Object blur, TRAA) are buttons on the card's Extra row.
  // Camera (Tom, 2026-12-08: "why not merge?"): Medium and Format are rows above; the lens is the same for both media,
  // grain, halation, weave and flicker show on film, sensor noise and rolling shutter on a sensor.
  film: { name: 'Camera', file: 'film.js', gpu: true, film: true, compare: [['planetarium', 'Planetarium', { ...FILM }, 'Knobs']],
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
      compare: 'Another look on the left of the split; drag the line.',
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
  // Probe cameras on a WebGPU canvas: fxlab/probebench.js draws them, not this bench.
  // Camera picks a look and loads its preset; Filter picks a band and loads its rows.
  // The rows are DEV_ROWS' probe groups; band rows are keyed band.<row>, apart from the camera's.
  // The filter pick is v.filter: the camera has a row named band.
  probe: { name: 'Probe camera', file: 'probecam.js', gpu: true, film: true, callLabel: 'Camera',
    calls: [['off', 'Off'], ...PROBE_LOOKS.map(l => [l.id, l.name])],
    presets: Object.fromEntries(PROBE_LOOKS.map(l => [l.id, probeFlat(l)])),
    bands: [['off', 'Off'], ...PROBE_BANDS.map(b => [b.id, b.name])],
    bandPresets: Object.fromEntries(PROBE_BANDS.map(b => [b.id, Object.fromEntries(Object.entries(bandFlat(b)).map(([k, v]) => ['band.' + k, v]))])),
    compare: [['clean', 'Clean frame', {}, 'Camera']],
    // The camera's rows show with a camera; the filter's rows with a filter.
    hide: (k, v) => (k.startsWith('band.') ? v.filter === 'off' : v.call === 'off'),
    groups: [['Camera', 'mix'], ['Tone', 'gamma'], ['Film and scan', 'grain'], ['Faults', 'lost'], ['Filter', 'band.rR']],
    knobs: [...['probe', 'probeTone', 'probeFilm', 'probeFaults'].flatMap(m => bare(m)), ...bare('probeBand').map(([k, ...r]) => ['band.' + k, ...r])] },
  // Fire's fluid on a WebGPU canvas: fxlab/firebench.js draws it, not this bench.
  // The knobs are fire.u scalars at the module's defaults.
  fire: { name: 'Fire', file: 'fire.js', gpu: true, knobs: [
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
  // Motion is the pick (Fast is the toy's); Backdrop, Grid, Soot and Show heat are buttons on the card's rows.
  jet: { name: 'Jet exhaust', file: 'jet.js', gpu: true, callLabel: 'Motion',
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
  glass: { name: 'Glass rain', file: 'glassrain.js', anim: true, wires: 'glass', calls: [['train', 'Train Ride'], ['window', 'Window seat'], ['roots', 'Module']], knobs: [
    ...bare('glass'),
    ['hour', 'Hour', 0, 24, 0.05, 19.5],
  ] },
  // Leaf shadows' shadow; anim gives it the Play clock.
  // The call shows the shadow alone, or on a plaster wall.
  // groups put a heading over each run of knobs.
  gobo: { name: 'Gobo', file: 'gobo.js', anim: true, calls: [['shadow', 'Shadow'], ['lit', 'Lit wall']],
    // The card draws the clean filter; Compare puts the toy's own on the left.
    compare: [['orig', 'Original filter', { filter: 'v1' }, 'Clean filter']], postK: { grain: 0.004 },
    groups: [['Shadow', 'cover'], ['Sun', 'az'], ['Wind', 'breeze'], ['View', 'span']], knobs: [
      ['cover', 'Leaf cover', 0.3, 1.6, 0.01, 1], ['soft', 'Softness', 0.2, 3, 0.01, 1],
      ['depth', 'Depth', 0, 1, 0.01, 1], ['size', 'Sun size', 0.25, 4, 0.01, 1],
      ['az', 'Sun around', 0, 80, 0.5, 58], ['el', 'Sun height', 5, 80, 0.5, 28],
      ['breeze', 'Breeze', 0, 1, 0.01, 0.35],
      ['span', 'Wall width (m)', 0.6, 4.4, 0.05, 2.4], ['taps', 'Blur taps', 0.25, 1, 0.05, 1],
    ] },
  // A road to the hills: weather()'s haze, cloud and fog, by the hour.
  weather: { name: 'Weather', file: 'weather.js', knobs: [
    ['storm', 'Storm', 0, 1, 0.01, 0.2], ['fog', 'Fog', 0, 1, 0.01, 0.6],
    ['wHour', 'Hour', 4, 21, 0.01, 8.5], ['yaw', 'Look', -1.5, 1.5, 0.01, 0],
  ] },
  // A lake 2 m down: shared/water.js on its own WebGL2 canvas, sky from shared/sky.js.
  // The four knobs are the module's own gains, as in the All together card.
  // A live FFT ocean from shared/ocean.ts; the card's own three.js canvas.
  ocean: { name: 'Ocean', file: 'ocean.js', own: true, knobs: [
    ['weather', 'Weather', 0, 1, 0.01, 0.35],
    ['waves', 'Wave height', 0.2, 2, 0.05, 1],
    ['chop', 'Chop', 0.2, 2, 0.05, 1],
    ['foam', 'Foam', 0, 2, 0.05, 0.8],
    ['speed', 'Speed', 0.2, 3, 0.05, 1],
    ['hour', 'Hour', 5, 21, 0.1, 14],
    ['clear', 'Clear sky', 0, 1, 0.01, 0],
    ['deep', 'Water depth', 0.3, 3, 0.05, 1],
    ['yaw', 'Yaw', -180, 180, 1, 0],
    ['pitch', 'Pitch', 2, 80, 1, 10],
    ['dist', 'Distance', 30, 900, 5, 180],
    ['fov', 'Field of view', 20, 90, 1, 42],
    ['height', 'Look at height', -5, 60, 1, 8],
    ['sim', 'Foam model', 0, 1, 1, 0],
    ['simSize', 'Sim reach', 0, 3, 1, 1],
    ['simCells', 'Sim detail', 0, 3, 1, 1],
    ['simLife', 'Sim life', 1, 20, 0.5, 4],
    ['legs', 'Rig legs', 0, 1, 1, 0],
    ['spray', 'Spindrift', 0, 1, 1, 0],
    ['domain', 'Domain', 0, 4, 1, 3],
    ['grid', 'Grid', 0, 4, 1, 3],
    ['jacobi', 'Solver steps', 4, 40, 2, 16],
    ['eps', 'Eddies', 0, 6, 0.1, 2],
    ['life', 'Foam life', 2, 40, 1, 10],
    ['drift', 'Drift', 0, 3, 0.05, 1],
    ['legR', 'Leg radius', 1, 8, 0.1, 3.6],
  ],
  // The sea is shared/seascape.ts; its optional layers are Flare stack's own modules.
  names: { sim: ['Analytic', 'Simulated'], simSize: FOAMFIELD_SIZES.map(m => `${m} m`), simCells: FOAMFIELD_CELLS.map(c => `${c} cells`), legs: ['Off', 'On'], spray: ['Off', 'On'], domain: FOAM_SIZES.map(m => `${m} m`), grid: FOAM_CELLS.map(c => `${c} cells`) },
  units: { hour: [1, ' h', 1] },
  rehide: ['legs', 'sim'],
  hide: (k, v) => (FOAM_ROWS.has(k) && !v.legs) || (SIM_ROWS.has(k) && !v.sim),
  groups: [['Sea', 'weather'], ['Sky and light', 'hour'], ['View', 'yaw'], ['Foam model', 'sim'], ['Foam layers', 'legs'], ['Foam fluid', 'domain']],
  tips: {
    weather: 'Dry to storm: it sets the wind, the swell, the breaking and the cloud. The top quarter turns the sea brutal.', waves: 'Scales the big rollers, as a multiple of the weather\'s own height.', chop: 'Scales the short, steep waves on top.', foam: 'How much white water the breaking and the folds lay.', speed: 'How fast sea time runs while Play runs.',
    hour: 'The hour: the sun\'s height and bearing, and the sky\'s colour. The water\'s light follows.', clear: 'Clears the cloud: 1 is a blue sky, 0 is the weather\'s own cover.', deep: 'How bright the water is under the surface: low is ink, high is a lagoon.',
    yaw: 'Turn round the rig. Dragging the picture turns it too; a double click resets the view.', pitch: 'How high the eye stands above the water, as an angle.', dist: 'How far the eye stands from the rig. The wheel moves it too.', fov: 'The lens: low is long and flat, high is wide and steep.', height: 'The height of the point the eye looks at.',
    sim: 'Analytic draws the roller foam as a fixed pattern. Simulated lays it where a crest breaks, in squares round the eye, and lets it stay, drift and fade (shared/foamfield.ts).',
    simSize: 'The finest square round the eye, in metres. Two wider squares, four times each, reach further out.',
    simCells: 'Cells along one side of every square. More cells make finer foam and cost more.',
    simLife: 'Seconds the foam takes to fade: the length of a trail. A crest runs about 15 m a second, so 4 s leaves 60 m.',
    legs: 'Four posts stand in the sea: the foam fluid (shared/foamfluid.ts) breaks white round them and carries the foam downwind.',
    spray: 'The wind tears spray off the breaking crests (shared/crestspray.ts). It starts in a gale, with Weather near 0.8 or more, and it runs while Play runs.',
    domain: 'The square of sea the fluid covers, round the rig. Smaller is finer water: a cell is the domain divided by the grid.',
    grid: 'Cells along one side of the fluid. More cells cost more, four times for each doubling; 1024 is heavy.',
    jacobi: 'Pressure solver steps each frame. Fewer is faster and lets the flow squeeze; more keeps it clean round the legs. Always even.',
    eps: 'How hard the eddies are kept spinning: 0 is smooth flow, high is churned.', life: 'Seconds of sea time the foam takes to fade.',
    drift: 'How fast the surface carries the foam down the wind, as a multiple of the weather\'s own.', legR: 'The legs\' radius in metres: the posts and the water they part.',
  } },
  water: { name: 'Water', file: 'water.js', own: true, knobs: [
    ['swell', 'Swell', 0, 0.04, 0.001, 0.012],
    ['chop', 'Chop', 0, 0.4, 0.01, 0.16],
    ['sets', 'Wave sets', 0, 1, 0.05, 0.35],
    ['rings', 'Rain rings', 0, 1, 0.05, 0],
    ['hour', 'Hour', 0, 24, 0.01, 8.5],
  ] },
  // Instanced drops cross one lamp's beam; the knobs are PfPreset's.
  // A kind loads its PF_KINDS preset; Drops and Light take its count and gain.
  precip: { name: 'Precip', file: 'precipfield.js', anim: true, callLabel: 'Kind',
    calls: Object.keys(PF_KINDS).filter(k => k !== 'none').map(k => [k, k[0].toUpperCase() + k.slice(1)]),
    presets: Object.fromEntries(Object.entries(PF_KINDS).map(([k, p]) => [k, { ...p, count: Math.round(PF_N * p.count) }])),
    knobs: [
      ...bare('precip'),
      ['count', 'Drops', 500, 20000, 100, PF_N * PF_KINDS.snow.count], ['gain', 'Light', 0, 3, 0.01, PF_KINDS.snow.gain],
      ['focus', 'Focus (m)', 1, 12, 0.1, 4], ['aper', 'Lens blur', 0, 0.03, 0.0005, 0.008],
    ] },
};

// The sky bake: atSky() over the whole dome into a small target, azimuth across and elevation up (finer at the horizon).
// It runs only when the hour moves. The scene reads it back through skyBake().
const SKY_BAKE_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform vec3 uSun, uMoon;
uniform float uSunE, uMoonE, uEye;
${AIR}
${ATMOSPHERE}
void main() {
  float az = (vUv.x - 0.5) * 6.2831853, v = vUv.y * 2.0 - 1.0, el = sign(v) * v * v * 1.5707963;
  vec3 d = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el)), T;
  o = vec4(atSky(d, uEye, uSun, uSunE, uMoon, uMoonE, T), 1.0);
}`;

const SCENE_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform vec2 uRes;
uniform vec3 uZen, uMid, uBand, uSunD, uMoonD, uKey, uAmb;
uniform float uStars, uSunUp, uMoonUp;
uniform float uLamp[6];
uniform int uMode;
uniform vec2 uTorch;
// The Daytime card's scattering sky: the baked dome, its exposure, the haze, the camera's turn, the cloud deck.
uniform sampler2D uSkyT;
uniform float uSkyMode, uSkyK, uHazeK, uYawD, uCloudOn;
${SKY}
// The volume noise card: slice, tiles, channel (0 all three).
uniform vec3 uNs;
${VOL_NOISE}
// One slice per channel, side by side; or one channel across the frame.
vec3 noiseScene(float asp) {
  int ch = int(uNs.z + 0.5);
  float w = ch == 0 ? asp / 3.0 : asp, x = vUv.x * asp;
  float k = ch == 0 ? min(floor(x / w), 2.0) : float(ch - 1);
  float cx = ch == 0 ? x - k * w : x;
  // A thin dark gap splits the three panels.
  if (ch == 0 && (cx < 0.004 || cx > w - 0.004)) return vec3(0.0);
  vec4 n = volAt(vec3(vec2(cx, vUv.y) * uNs.y, uNs.x));
  float v = k < 0.5 ? n.r : k < 1.5 ? n.g : n.b;
  return vec3(v * v);
}
// The Flash guard card: NaN and Inf pixel counts, and a zero the driver cannot fold.
uniform vec2 uBad;
uniform float uZero;
uniform vec3 uGlowC, uLob;
uniform float uK, uExt, uReach, uBase, uTop, uCover, uYaw;
float h31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm3(vec3 p) { return 0.55 * vn(p) + 0.3 * vn(p * 2.03 + 7.1) + 0.15 * vn(p * 4.01 + 3.7); }
// The test deck: value noise between base and top, thinned by cover.
float clDensity(vec3 p) {
  float h = (p.y - uBase) / (uTop - uBase);
  if (h <= 0.0 || h >= 1.0) return 0.0;
  float prof = smoothstep(0.0, 0.2, h) * smoothstep(1.0, 0.55, h);
  return max(fbm3(p * vec3(0.8, 1.4, 0.8)) - (1.0 - uCover), 0.0) * prof * 4.0;
}
${CLOUDS}
${CLOUD_FIELD_SHAFTS}
float labPhase(float mu) { return mix(clHg(mu, uLob.x), clHg(mu, uLob.y), uLob.z); }
// The Clouds card's deck, marched along rd and laid over c.
vec3 cloudMarch(vec3 c, vec3 rd, float jit) {
  float mu = dot(rd, uSunD);
  if (rd.y > 0.02) {
    float t0 = uBase / rd.y, t1 = min(uTop / rd.y, 30.0), ds = (t1 - t0) / 12.0, T = 1.0;
    vec3 L = vec3(0.0);
    float ph = labPhase(mu);
    for (int i = 0; i < 12; i++) {
      vec3 p = rd * (t0 + ds * (float(i) + jit));
      float den = clDensity(p);
      if (den < 0.001) continue;
      float od = 0.0;
      for (int j = 0; j < 3; j++) od += clDensity(p + uSunD * 0.12 * float(j + 1));
      float tl = exp(-od * 0.12 * uExt);
      vec3 e = uKey * tl * (ph * 0.3 + 0.1) + uAmb * 0.9;
      float a = 1.0 - exp(-den * uExt * ds);
      L += T * a * e;
      T *= 1.0 - a;
    }
    float fade = exp(-t0 / 14.0);
    c = mix(c, c * T + L, fade);
  }
  return c;
}
// The cloud scene: sky, a sunlit deck marched in 12 steps, shafts from clShaftsField().
vec3 cloudScene(float asp) {
  float az = atan(uSunD.x, -uSunD.z) + uYaw;
  vec3 fw = normalize(vec3(sin(az), 0.2, -cos(az))), rt = normalize(cross(fw, vec3(0, 1, 0))), up = cross(rt, fw);
  vec2 q = (vUv - 0.5) * 2.0 * vec2(asp, 1.0);
  vec3 rd = normalize(fw + (q.x * rt + q.y * up) * 0.75);
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float t = clamp(rd.y, 0.0, 1.0), mu = dot(rd, uSunD);
  vec3 c = mix(uBand, uMid, smoothstep(0.0, 0.15, t));
  c = mix(c, uZen, smoothstep(0.1, 0.7, t));
  c += uKey * uSunUp * (40.0 * smoothstep(0.9996, 0.9998, mu) + 0.3 * pow(max(mu, 0.0), 48.0));
  if (rd.y < 0.0) c = vec3(0.07, 0.08, 0.06) * (uKey * max(uSunD.y, 0.0) * 3.0 + uAmb * 3.0);
  c = cloudMarch(c, rd, jit);
  if (uK > 0.001) {
    vec2 sh = clShaftsField(vec3(0.0), rd, 20.0, uBase, uTop, uSunD, uExt, uReach, jit);
    c = clShaftLook(c, rd, vec2(sh.x, sh.y * 1000.0), uSunD, uGlowC, uK);
  }
  return c;
}
${SMOKE}
uniform vec3 uSmL;
uniform float uAbs, uAmbS, uPow, uMul, uG, uDens;
// The test plume: a widening column with value-noise billows.
float plume(vec3 p) {
  float y = p.y + 1.0;
  vec2 c = p.xz - vec2(0.18 * y * y * 0.3, 0.0);
  float w = 0.16 + 0.22 * y, r = length(c);
  float shape = smoothstep(w, w * 0.25, r) * smoothstep(0.0, 0.15, y) * smoothstep(2.6, 1.7, y);
  return max(shape * (0.25 + 1.3 * fbm3(p * 5.0 + vec3(0.0, -1.3, 0.0))) - 0.5, 0.0) * uDens * 5.0;
}
// The toy's part: taps toward the light. The module's part: smLight and smPhase.
vec3 smokeScene(float asp) {
  vec2 q = (vUv - 0.5) * 2.0 * vec2(asp, 1.0);
  vec3 ro = vec3(0.0, 0.2, 3.2), rd = normalize(vec3(q * 0.42, -1.0));
  vec3 bg = mix(vec3(0.004, 0.005, 0.008), vec3(0.02, 0.022, 0.03), vUv.y);
  vec3 lc = vec3(1.0, 0.86, 0.7);
  bg += lc * 0.06 * pow(max(dot(rd, uSmL), 0.0), 200.0);
  float t0 = 2.0, t1 = 4.6, ds = (t1 - t0) / 48.0, T = 1.0;
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 L = vec3(0.0);
  float ph = smPhase(dot(rd, uSmL), uG) * 12.56637;
  for (int i = 0; i < 48; i++) {
    vec3 p = ro + rd * (t0 + ds * (float(i) + jit));
    float d = plume(p);
    if (d < 0.002) continue;
    float sum = 0.0;
    for (int j = 0; j < 4; j++) sum += plume(p + uSmL * 0.15 * float(j + 1));
    float Lt = smLight(sum * 0.5 * uAbs, uMul, uPow, uAmbS);
    float a = 1.0 - exp(-d * ds * 1.5);
    L += T * a * lc * Lt * ph * 0.08;
    T *= 1.0 - a;
    if (T < 0.01) break;
  }
  return bg * T + L;
}
${FLARE}
${FLARE_LENS}
uniform vec4 uFl, uFlLook, uFlShape, uFlOpt, uFlStyle, uFlTune;
uniform vec3 uFlK;
uniform int uFlMode;
uniform float uFlWarm, uFlSpike, uFlLight, uFlBeat;
float flDot(vec2 p, vec2 c, float r) { return smoothstep(r, r * 0.6, length(p - c)); }
// The Flare backdrop: dusk over dark hills, a few far lamps, the light at the torch.
vec3 flScene(vec2 p, float asp) {
  vec3 c = mix(vec3(0.05, 0.03, 0.05), vec3(0.004, 0.006, 0.02), smoothstep(0.25, 1.0, vUv.y));
  float hill = 0.24 + 0.03 * sin(vUv.x * 7.0) + 0.015 * sin(vUv.x * 23.0 + 1.0);
  if (vUv.y < hill) c = vec3(0.002, 0.002, 0.003);
  for (int i = 0; i < 4; i++) c += vec3(1.0, 0.7, 0.4) * 0.8 * flDot(p, vec2(asp * (0.12 + 0.21 * float(i)), hill - 0.02), 0.003);
  vec3 col = vec3(1.0, 0.86, 0.66);
  // The lens call: a point shows its dot, a disc or strip draws its own body, a pair shows two lamps.
  bool lens = uFlMode == 2, pair = lens && uFlLight > 2.5;
  if (!lens || uFlLight < 0.5) c += col * 12.0 * flDot(p, vec2(uTorch.x * asp, uTorch.y), 0.008);
  if (pair) {
    // Port red on the left, starboard green on the right; Flash lights one, then the other.
    vec2 gap = vec2(uFl.w / asp, 0.0);
    vec3 r = vec3(1.0, 0.12, 0.08), g = vec3(0.1, 1.0, 0.45);
    float a = uFlLight > 3.5 ? clamp(2.0 * (1.0 - uFlBeat), 0.0, 1.0) : 1.0, b = uFlLight > 3.5 ? clamp(2.0 * uFlBeat, 0.0, 1.0) : 1.0;
    vec2 pa = uTorch - gap, pb = uTorch + gap;
    c += r * 12.0 * a * flDot(p, vec2(pa.x * asp, pa.y), 0.008) + g * 12.0 * b * flDot(p, vec2(pb.x * asp, pb.y), 0.008);
    vec4 sh = vec4(0.0, 0.0, 0.0, uFlShape.w);
    c = flcBlend(c, flLens(vUv, pa, asp, r, uFl.x, uFlK, sh, uFlOpt, uFlSpike, uFlLook, uFlStyle, uFlTune) * a, uFlStyle.x);
    return flcBlend(c, flLens(vUv, pb, asp, g, uFl.x, uFlK, sh, uFlOpt, uFlSpike, uFlLook, uFlStyle, uFlTune) * b, uFlStyle.x);
  }
  if (lens) return flcBlend(c, flLens(vUv, uTorch, asp, col, uFl.x, uFlK, vec4(uFlLight, uFlShape.yzw), uFlOpt, uFlSpike, uFlLook, uFlStyle, uFlTune), uFlStyle.x);
  // flFlare screens its light on; flBuoy adds it before bloom, as each toy does.
  if (uFlMode == 0) return flScreen(c, flFlare(vUv, uTorch, asp, col, uFl.x, uFl.yzw));
  return c + flBuoy(vUv, uTorch, asp, col, uFl.x, uFl.yzw, uFlLook, uFlWarm);
}
uniform vec2 uLampS;
// The Precip backdrop: a night street, a lamp head and its cone of haze.
vec3 pfScene(vec2 p, float asp) {
  vec3 c = mix(vec3(0.004, 0.005, 0.009), vec3(0.001, 0.0015, 0.003), vUv.y);
  if (vUv.y < 0.3) c = vec3(0.006, 0.006, 0.007) + vec3(0.12, 0.08, 0.04) * exp(-length((vUv - vec2(uLampS.x, 0.12)) * vec2(asp * 2.5, 7.0)) * 1.5);
  vec2 d = vUv - uLampS;
  float cone = smoothstep(0.0, 0.5, -d.y) * smoothstep(0.55, 0.0, abs(d.x * asp) / max(-d.y + 0.02, 0.02) * 0.6);
  c += vec3(1.0, 0.7, 0.4) * 0.03 * cone * step(vUv.y, uLampS.y);
  c += vec3(1.0, 0.7, 0.4) * 12.0 * smoothstep(0.008, 0.0048, length(p - vec2(uLampS.x * asp, uLampS.y)));
  c = mix(c, vec3(0.008), smoothstep(0.004, 0.002, abs(vUv.x - uLampS.x - 0.004)) * step(vUv.y, uLampS.y - 0.01) * step(0.12, vUv.y));
  return c;
}
float disc(vec2 p, vec2 c, float r) { return smoothstep(r, r * 0.6, length(p - c)); }
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// The daytime scene: sky, sun, moon, stars, a lit field and six street lamps.
// The scattering sky's camera: DS is the tangent per frame height; it turns toward the sun by uYawD.
const float DS = 2.2;
vec3 dayDir(vec2 uv, float asp) {
  vec3 f = vec3(sin(uYawD), 0.0, -cos(uYawD)), r = vec3(cos(uYawD), 0.0, sin(uYawD));
  return normalize(f + r * (uv.x - 0.5) * asp * DS + vec3(0.0, 1.0, 0.0) * (uv.y - 0.38) * DS);
}
// Where a direction lands on the frame, in p units; z is 1 in front of the eye.
vec3 dayProj(vec3 w, float asp) {
  vec3 f = vec3(sin(uYawD), 0.0, -cos(uYawD)), r = vec3(cos(uYawD), 0.0, sin(uYawD));
  float z = dot(w, f);
  if (z < 0.05) return vec3(-9.0, -9.0, 0.0);
  return vec3(asp * 0.5 + dot(w, r) / z / DS, 0.38 + w.y / z / DS, 1.0);
}
vec3 skyBake(vec3 d) {
  float el = asin(clamp(d.y, -1.0, 1.0)), az = atan(d.x, -d.z);
  float v = 0.5 + 0.5 * sign(el) * sqrt(abs(el) / 1.5707963);
  return texture(uSkyT, vec2(az / 6.2831853 + 0.5, v)).rgb * uSkyK;
}
vec3 dayScene(vec2 p, float asp) {
  const float HZ = 0.38;
  bool scat = uSkyMode < 0.5;
  vec3 sp3 = dayProj(uSunD, asp), mp3 = dayProj(uMoonD, asp);
  vec2 sp = scat ? sp3.xy : vec2(asp * (0.5 + 0.42 * uSunD.x), HZ + 0.55 * uSunD.y);
  vec2 mp = scat ? mp3.xy : vec2(asp * (0.5 + 0.42 * uMoonD.x), HZ + 0.55 * uMoonD.y);
  vec3 c;
  if (vUv.y > HZ && scat) {
    vec3 d = dayDir(vUv, asp);
    c = skyBake(d);
    c += vec3(0.9, 0.95, 1.0) * skStarField(d, 0.0) * uStars * 0.12 * smoothstep(0.0, 0.12, d.y);
    c += uKey * 40.0 * uSunUp * disc(p, sp, 0.022) * sp3.z;
    c += vec3(0.75, 0.8, 0.9) * 0.9 * uMoonUp * disc(p, mp, 0.016) * mp3.z;
    if (uCloudOn > 0.5) c = cloudMarch(c, d, fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))));
  } else if (vUv.y > HZ) {
    float t = (vUv.y - HZ) / (1.0 - HZ);
    c = mix(uBand, uMid, smoothstep(0.0, 0.3, t));
    c = mix(c, uZen, smoothstep(0.25, 1.0, t));
    c += uKey * uSunUp * 0.35 * exp(-length(p - sp) * 6.0);
    // One star in a few cells, a point at the cell's centre.
    vec2 q = vUv * vec2(asp, 1.0) * 90.0, g = floor(q), f = fract(q) - 0.5;
    c += vec3(0.9, 0.95, 1.0) * uStars * step(0.97, h21(g)) * h21(g + 3.1) * exp(-dot(f, f) * 60.0) * 0.6 * t;
    c += uKey * 40.0 * uSunUp * disc(p, sp, 0.022);
    c += vec3(0.75, 0.8, 0.9) * 0.9 * uMoonUp * disc(p, mp, 0.016);
  } else {
    vec3 alb = vec3(0.09, 0.11, 0.07);
    c = alb * (uKey * max(uSunD.y, 0.0) * 3.0 + uAmb * 3.0 + uKey * uMoonUp * max(uMoonD.y, 0.0) * 0.5);
    // Haze thickens toward the horizon, in the colour of the sky there.
    if (scat) {
      vec3 hd = dayDir(vec2(vUv.x, HZ), asp);
      c = mix(c, skyBake(normalize(vec3(hd.x, 0.02, hd.z))), clamp(exp(-(HZ - vUv.y) * uHazeK * 14.0), 0.0, 1.0));
    }
  }
  for (int i = 0; i < 6; i++) {
    float x = 0.15 + 0.14 * float(i);
    vec3 warm = vec3(1.0, 0.6, 0.28);
    c = mix(c, vec3(0.01), smoothstep(0.003, 0.0015, abs(vUv.x - x)) * step(0.1, vUv.y) * step(vUv.y, 0.26));
    c += warm * 6.0 * uLamp[i] * disc(p, vec2(x * asp, 0.265), 0.009);
    if (vUv.y < HZ) c += warm * 0.12 * uLamp[i] * exp(-length((vUv - vec2(x, 0.1)) * vec2(asp * 4.0, 9.0)) * 2.0);
  }
  return c;
}
void main() {
  float asp = uRes.x / uRes.y;
  vec2 p = vec2(vUv.x * asp, vUv.y);
  if (uMode == 3) { o = vec4(pfScene(p, asp), 1.0); return; }
  if (uMode == 5) { o = vec4(flScene(p, asp), 1.0); return; }
  if (uMode == 6) { o = vec4(noiseScene(asp), 1.0); return; }
  // The test card, in linear light: lamps from dim to hot, a neon line, colour patches, a grey ramp to 4.
  if (uMode == 4) {
    vec3 c = mix(vec3(0.012, 0.014, 0.03), vec3(0.002, 0.002, 0.006), vUv.y);
    float lamp[5] = float[5](0.6, 1.2, 2.5, 6.0, 16.0);
    for (int i = 0; i < 5; i++) c += vec3(1.0, 0.62, 0.3) * lamp[i] * disc(p, vec2(asp * (0.18 + 0.16 * float(i)), 0.72), 0.018);
    c += vec3(1.0, 0.15, 0.6) * 3.0 * smoothstep(0.006, 0.002, abs(vUv.y - 0.5)) * step(0.15, vUv.x) * step(vUv.x, 0.85);
    vec3 hue[6] = vec3[6](vec3(0.8, 0.05, 0.04), vec3(0.8, 0.35, 0.02), vec3(0.6, 0.7, 0.03), vec3(0.05, 0.6, 0.15), vec3(0.03, 0.2, 0.8), vec3(0.45, 0.05, 0.7));
    if (vUv.y > 0.22 && vUv.y < 0.36) { float x = (vUv.x - 0.1) / 0.8; int k = int(floor(x * 6.0)); if (x > 0.0 && x < 1.0 && fract(x * 6.0) > 0.08) c = hue[k] * 0.35; }
    if (vUv.y < 0.1) c = vec3(pow(vUv.x, 2.0) * 4.0);
    if (vUv.y > 0.1 && vUv.y < 0.115) c = vec3(0.0);
    c += vec3(1.0, 0.95, 0.9) * 8.0 * disc(p, vec2(uTorch.x * asp, uTorch.y), 0.012);
    // NaN sits on the lamps and the patches; Inf sits on the neon line.
    vec2 px = floor(gl_FragCoord.xy);
    for (int i = 0; i < 6; i++) {
      vec2 n = i < 5 ? vec2(0.18 + 0.16 * float(i), 0.72) : vec2(0.5, 0.29);
      if (float(i) < uBad.x && px == floor(n * uRes)) c = vec3(uZero / uZero);
      if (float(i) < uBad.y && px == floor(vec2(0.2 + 0.12 * float(i), 0.5) * uRes)) c = vec3(1.0 / uZero);
    }
    o = vec4(c, 1.0); return;
  }
  o = vec4(uMode == 2 ? smokeScene(asp) : uMode == 1 ? cloudScene(asp) : dayScene(vec2(vUv.x * asp, vUv.y), asp), 1.0);
}`;

// One drop per instance, drawn as a streak with the module's parts.
const PF_VS = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uT, uF, uFall, uRadius, uRadVar, uFlutter, uRate, uRateVar, uLobe, uExpo, uFocus, uAper, uGain;
uniform vec3 uLampP, uLampC, uSky;
out vec3 vCol; out vec2 vQ; out float vLen, vW;
${PRECIPFIELD}
vec4 proj(vec3 p) { return vec4(p.x * uF * uRes.y / uRes.x, p.y * uF, 0.0, -p.z); }
void main() {
  float id = float(gl_InstanceID);
  vec3 r = pfHash3(id * 1.37 + 0.5);
  float rate = uRate + uRateVar * pfH1(id + 3.1), ph = 6.2832 * pfH1(id + 5.7);
  vec3 p = pfPlace(r, vec3(-4.0, -2.2, -12.0), vec3(8.0, 6.0, 11.5), vec2(0.25 * uT, 0.0), uFall * uT, pfFlutter(uT, rate, ph, uFlutter));
  vec3 vel = vec3(0.25, -uFall, 0.0) + pfFlutterVel(uT, rate, ph, uFlutter);
  vec4 c1 = proj(p), c0 = proj(p - vel * uExpo);
  if (c1.w < 0.2 || c0.w < 0.2) { gl_Position = pfOff; return; }
  float rad = uRadius + uRadVar * pfH1(id + 9.3), pxm = uF * uRes.y * 0.5 / c1.w;
  float w = pfWidth(rad * pxm, pfCoc(c1.w, uFocus, uAper, uRes.y), 26.0);
  PfStreak s = pfStreak(pfPx(c0, uRes), pfPx(c1, uRes), w, pfCorner(gl_VertexID), uRes, 0.0);
  vec3 dl = p - uLampP;
  float d2 = dot(dl, dl);
  vec3 l = dl / sqrt(d2), v = normalize(-p);
  // The lamp's cone points down.
  float beam = smoothstep(0.55, 0.85, -l.y);
  vec3 lit = uLampC * pfPoint(beam, d2, 0.3, 0.02) * pfPhase(dot(l, v), uLobe) + uSky;
  vCol = lit * pfSpread(rad * pxm, s.len, s.w) * uGain;
  vQ = s.q; vLen = s.len; vW = s.w;
  gl_Position = s.pos;
}`;
const PF_FS = `#version 300 es
precision highp float;
in vec3 vCol; in vec2 vQ; in float vLen, vW;
out vec4 o;
${PRECIPFIELD}
void main() { o = vec4(vCol * pfCover(vQ, vLen, vW), 1.0); }`;
// The lamp, in metres; the view looks down -z with focal length F.
const LAMP = [0.8, 2.0, -4.5], LAMP_C = [300, 210, 120], PF_F = 1.6;
// The toys' drop light against this lamp: 2600 × 2 / 300.
const PF_TOY = 17;

// The Glass rain card: the roots in, then one toy's blend, over the Daytime test scene.
// Cabin light, reflections and scratches are the toys' scenery; the card leaves them out.
const GR_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uScene, uBok;
uniform vec2 uRes, uM;
uniform vec3 uL;
uniform int uCall;
uniform float uWet, uStrip, uDens, uTl0, uStick, uFlow, uFog, uGrow, uScale, uPane, uDay;
${GLASS_RAIN}
void main() {
  float asp = uRes.x / uRes.y;
  // The frame shows uPane pane units high: Train Ride 1, Window seat 0.56 m.
  vec2 hs = 0.5 * vec2(asp, 1.0) * uPane, p = (vUv - 0.5) * 2.0 * hs;
  vec2 off = vec2(0.0);
  float cover = 0.0, rim = 0.0, spec = 0.0, clear = 0.0;
  vec2 pr = p * uScale;
  grBeads(pr, uWet, uStrip, uDens, uL, off, rim, spec, cover);
  grRuns(pr, uM, uFlow, uWet, uTl0, uStick, uL, off, rim, spec, cover, clear);
  off /= uScale;
  vec2 uv = vUv + off / (2.0 * hs);
  if (uCall == 1) {
    // Window seat's blend: no fog; a stand-in glint for its outside glow and cabin.
    vec3 view = texture(uScene, uv).rgb * (1.0 - 0.7 * rim);
    o = vec4(view + vec3(0.5, 0.48, 0.45) * spec * 0.6, 1.0);
    return;
  }
  // Train Ride's blend; the Module call uses it too.
  vec2 e = abs(p) - hs;
  float gdg = max(e.x, e.y);
  float fog = grFog(p, uFog, gdg, uGrow);
  float contact = smoothstep(-0.035, 0.0, gdg);
  fog = clamp(fog * (1.0 - clear * 0.95) * (1.0 - cover * 0.8), 0.0, 1.0);
  vec3 sharp = texture(uScene, uv).rgb;
  vec3 blur = sharp;
  if (fog > 0.02) blur = mix(sharp, texture(uBok, uv).rgb, smoothstep(0.02, 0.45, fog));
  vec3 col = mix(sharp, blur, smoothstep(0.05, 0.55, fog));
  col *= vec3(0.8, 0.84, 0.81);
  col *= 1.0 - 0.45 * contact;
  // Train Ride's veil without its room terms.
  vec3 veil = blur * 1.1 + vec3(0.006, 0.007, 0.009);
  col = col * (1.0 - 0.8 * fog) + veil * fog * 0.9;
  col *= 1.0 - 0.5 * rim * (1.0 - 0.8 * fog);
  // Stand-in for the warm room light at night; Train Ride's day value.
  col += mix(vec3(0.35, 0.26, 0.16) * 0.35, vec3(0.6, 0.63, 0.66), uDay) * spec;
  o = vec4(col, 1.0);
}`;
// Train Ride's bokeh: two 4 x 4 box steps to an eighth, then BOKEH at half size.
const BK_DOWN = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uTx;
void main() {
  o = vec4(0.25 * (texture(uSrc, vUv + uTx * vec2(-1.0, -1.0)).rgb + texture(uSrc, vUv + uTx * vec2(1.0, -1.0)).rgb
    + texture(uSrc, vUv + uTx * vec2(-1.0, 1.0)).rgb + texture(uSrc, vUv + uTx * vec2(1.0, 1.0)).rgb), 1.0);
}`;
const BK_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uRad;
${BOKEH}
void main() { o = vec4(bokeh(uSrc, vUv, uRad, 0.0, 0.015, 500.0, 0.3), 1.0); }`;

// The Weather card: a road to the hills, posts down it, haze and fog.
// The fog is skHaze() with weather()'s fogD and fogH.
const WX_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform vec2 uRes;
uniform vec3 uZen, uMid, uBand, uSunD, uKey, uAmb;
uniform float uSunUp, uYaw;
uniform float uHazeD, uFogD, uFogH, uSunK, uCloud;
${SKY}
float wxH(float x) { return fract(sin(x * 127.1) * 43758.5453); }
float wxN(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(wxH(i), wxH(i + 1.0), f); }
void main() {
  float asp = uRes.x / uRes.y;
  vec2 q = (vUv - 0.5) * 2.0 * vec2(asp, 1.0);
  vec3 cam = vec3(0.0, 1.7, 0.0);
  vec3 fw = normalize(vec3(sin(uYaw), -0.03, cos(uYaw))), rt = normalize(cross(vec3(0, 1, 0), fw)), up = cross(fw, rt);
  vec3 rd = normalize(fw + (q.x * rt + q.y * up) * 0.6);
  float mu = dot(rd, uSunD), ty = clamp(rd.y, 0.0, 1.0);
  // The sky greys under the cloud cover.
  vec3 sky = mix(uBand, uMid, smoothstep(0.0, 0.15, ty));
  sky = mix(sky, uZen, smoothstep(0.1, 0.7, ty));
  sky = mix(sky, vec3(dot(sky, vec3(0.2126, 0.7152, 0.0722)) * 1.1), 0.75 * uCloud);
  float sunK = uSunK * (1.0 - 0.8 * uCloud);
  vec3 c = sky + uKey * uSunUp * sunK * (40.0 * smoothstep(0.9996, 0.9998, mu) + 0.3 * pow(max(mu, 0.0), 48.0));
  // The ground, with a road and its dashed centre line.
  float t = 1e6;
  vec3 alb = vec3(0.0), n = vec3(0.0, 1.0, 0.0);
  if (rd.y < 0.0) {
    t = -cam.y / rd.y;
    vec3 P = cam + rd * t;
    alb = abs(P.x) < 3.0 ? vec3(0.035) + 0.2 * step(abs(P.x), 0.08) * step(fract(P.z / 6.0), 0.5) : vec3(0.06, 0.075, 0.045);
  }
  // Two ridges, at 1.5 km and 4 km.
  float hz = length(rd.xz), az = atan(rd.x, rd.z);
  for (int i = 1; i >= 0; i--) {
    float R = i == 0 ? 1500.0 : 4000.0, tr = R / hz;
    float h = i == 0 ? 15.0 + 70.0 * wxN(az * 9.0 + 3.0) : 60.0 + 200.0 * wxN(az * 5.0);
    if (cam.y + rd.y * tr < h && tr < t) { t = tr; alb = vec3(0.06, 0.08, 0.05); n = normalize(vec3(0.0, 1.0, -0.4)); }
  }
  // Posts down both sides of the road, farther and farther apart.
  for (int i = 0; i < 14; i++) {
    float z = 10.0 * pow(1.4, float(i)), x = mod(float(i), 2.0) < 0.5 ? -4.5 : 4.5;
    vec2 oc = cam.xz - vec2(x, z);
    float a = dot(rd.xz, rd.xz), b = dot(oc, rd.xz), cc = dot(oc, oc) - 0.014, dk = b * b - a * cc;
    if (dk < 0.0) continue;
    float tp = (-b - sqrt(dk)) / a, y = cam.y + rd.y * tp;
    if (tp > 0.0 && tp < t && y > 0.0 && y < 5.0) { t = tp; alb = vec3(0.04); n = normalize(vec3((cam.xz + rd.xz * tp - vec2(x, z)), 0.0).xzy); }
  }
  // Under fog and cloud the sky light turns grey.
  vec3 amb = mix(vec3(dot(uAmb, vec3(0.2126, 0.7152, 0.0722))), uAmb, sunK);
  if (t < 1e5) c = alb * (uKey * max(dot(n, uSunD), 0.0) * 3.0 * sunK + amb * 3.0);
  // The haze, then the fog layer; the fog takes the horizon's light.
  vec3 P = cam + rd * min(t, 20000.0);
  vec3 hzC = mix(uBand, uMid, 0.5);
  vec3 fogC = mix(hzC, vec3(dot(hzC, vec3(0.2126, 0.7152, 0.0722))), 0.6) * (1.0 + 1.2 * uSunUp * sunK * pow(max(mu, 0.0), 8.0));
  c = mix(c, hzC, skHaze(cam, P, uHazeD, 1500.0));
  c = mix(c, fogC, skHaze(cam, P, uFogD, uFogH));
  o = vec4(c, 1.0);
}`;

// The post chain: bloom, grade, then one output curve; each part can switch off.
// The Gobo card: the shadow alone, or plaster lit by Leaf shadows' sun, sky and bounce.
// The wall is flat and faces you, so only the dapple changes with the sun.
const GOBO_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uFar, uNear;
uniform vec4 uRect, uWall;
uniform int uMask;
${GOBO}
void main() {
  vec2 p = uWall.xy + vUv * uWall.zw;
  vec3 T = goboT(uFar, uNear, uRect, p);
  if (uMask == 1) { o = vec4(T, 1.0); return; }
  vec3 light = vec3(3.1, 1.86, 0.88) * T + vec3(0.15, 0.2, 0.33) + vec3(0.085, 0.055, 0.03) * (1.0 - vUv.y);
  o = vec4(vec3(0.72, 0.62, 0.49) * light, 1.0);
}`;

const FINAL_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uScene, uBloom;
uniform vec2 uRes;
uniform float uStrength, uVig, uVigIn, uGrain, uExpo, uGlow, uGrade, uGuard, uPseudo;
uniform vec3 uTint;
uniform int uCurve;
${FLASHGUARD}
${FLARE_PSEUDO}
${GLOW}
${GRADE}
${OUTPUT}
void main() {
  vec3 c = texture(uScene, vUv).rgb;
  if (uGuard > 0.5) c = fgSafe(c);
  if (uGlow > 0.5) c += texture(uBloom, vUv).rgb * uStrength;
  if (uGlow > 0.5 && uPseudo > 0.0) c += flcPseudo(uBloom, vUv, 0.35, 1.0) * uPseudo;
  if (uGrade > 0.5) c = gdGrade(c, vUv, uRes.x / uRes.y, gl_FragCoord.xy, uTint, uVig, uVigIn, uGrain);
  vec2 px = gl_FragCoord.xy;
  vec3 r;
  if (uCurve == 0) r = ouFilm(c, uExpo, px);
  else if (uCurve == 1) r = ouFilmAces(c, uExpo, px);
  else if (uCurve == 2) r = ouDither(ouSrgb(clamp(ouKnee(c * uExpo), 0.0, 1.0)), px);
  else r = ouDither(ouSrgb(clamp(c * uExpo, 0.0, 1.0)), px);
  o = vec4(r, 1.0);
}`;

// The Flash guard card's blur: a toy's own chain, guarded or bare.
// It has no threshold, so a broken pixel reaches every level.
const LAB_DOWN = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uTex;
uniform float uGuard;
${FLASHGUARD}
vec3 tap(vec2 d) { vec3 c = texture(uSrc, vUv + d * uTex).rgb; return uGuard > 0.5 ? fgSafe(c) : c; }
void main() { o = vec4(0.25 * (tap(vec2(-1.0)) + tap(vec2(1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, -1.0))), 1.0); }`;
const LAB_UP = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc, uAdd;
uniform vec2 uTex;
void main() {
  vec3 s = 0.25 * (texture(uSrc, vUv + uTex * vec2(-0.5)).rgb + texture(uSrc, vUv + uTex * vec2(0.5)).rgb
    + texture(uSrc, vUv + uTex * vec2(-0.5, 0.5)).rgb + texture(uSrc, vUv + uTex * vec2(0.5, -0.5)).rgb);
  o = vec4(s + texture(uAdd, vUv).rgb, 1.0);
}`;

/**
 * Builds the bench on the page's context.
 * @param {WebGL2RenderingContext} gl
 */
export async function bench(gl) {
  const P = await linked(gl, { scene: program(gl, TRI_VS, SCENE_FS), final: program(gl, TRI_VS, FINAL_FS), gr: program(gl, TRI_VS, GR_FS), bkDown: program(gl, TRI_VS, BK_DOWN), bk: program(gl, TRI_VS, BK_FS), pf: program(gl, PF_VS, PF_FS), down: program(gl, TRI_VS, LAB_DOWN), up: program(gl, TRI_VS, LAB_UP), gobo: program(gl, TRI_VS, GOBO_FS), wx: program(gl, TRI_VS, WX_FS), skyBake: program(gl, TRI_VS, SKY_BAKE_FS) });
  // The Gobo card: Leaf shadows' tree, already swaying, as the toy starts it.
  let tree = growLeaves(7), wind = goboWind(tree), cover = 1;
  const gobo = await goboRenderer(gl, { tree });
  for (let i = 0; i < 90; i++) wind.springs(1 / 30, 0.35);
  let goboKey = '', goboClock = 0, goboWall = { x: -1.2, y: -0.75, w: 2.4, h: 1.5 };
  // Six levels: some toys run six.
  const bloom = bloomChain(gl, { max: 6 }), vao = gl.createVertexArray();
  /** @type {ReturnType<typeof target>[]} The lab blur's levels: down, then up. */
  let labD = [], labU = [];
  // Runs the lab blur on a w x h source; returns its top level.
  const labBlur = (src, w, h, n, guard) => {
    if (labD[0]?.w !== w >> 1 || labD[0]?.h !== h >> 1) {
      for (const t of [...labD, ...labU]) free(gl, t);
      labD = []; labU = [];
      for (let i = 0, a = w, b = h; i < 6; i++) { a = Math.max(1, a >> 1); b = Math.max(1, b >> 1); labD.push(target(gl, a, b)); labU.push(target(gl, a, b)); }
    }
    gl.useProgram(P.down.p);
    gl.uniform1f(P.down.u.uGuard, guard ? 1 : 0);
    let from = { tex: src, w, h };
    for (let i = 0; i < n; i++) {
      bind(gl, P.down, 'uSrc', 0, from.tex);
      gl.uniform2f(P.down.u.uTex, 1 / from.w, 1 / from.h);
      tri(gl, labD[i], vao);
      from = labD[i];
    }
    gl.useProgram(P.up.p);
    for (let i = n - 2; i >= 0; i--) {
      const s = i === n - 2 ? labD[i + 1] : labU[i + 1];
      bind(gl, P.up, 'uSrc', 0, s);
      bind(gl, P.up, 'uAdd', 1, labD[i]);
      gl.uniform2f(P.up.u.uTex, 1 / s.w, 1 / s.h);
      tri(gl, labU[i], vao);
    }
    return n > 1 ? labU[0] : labD[0];
  };
  /** @type {ReturnType<typeof target> | null} */
  let sceneT = null, glassT = null, skyT = null, skyHour = NaN;
  /** @type {ReturnType<typeof target>[]} Train Ride's bokeh steps: a quarter, an eighth, a half. */
  let bkT = [];
  // Each call's wire memory: eased and integrated state, and the last clock.
  /** @type {Record<string, Record<string, number>>} */
  const mem = {};
  let wireT = 0;
  return {
    /** Sends a gust front in from the wall's left edge. */
    gust() { wind.gust(goboWall.x - 0.6, 1); },
    /**
     * Draws one module's scene to the canvas.
     * @param {string} id @param {Record<string, number>} v @param {number} W @param {number} H
     * @param {number} [t] The drops' clock, in seconds.
     * @param {Record<string, any>} [post] The post chain's values; module defaults when left out.
     * @param {number[]} [torch] The test card's light, 0 to 1 on the frame.
     * @param {number} [clip] The last pass draws only right of this pixel column.
     */
    draw(id, v, W, H, t = 0, post = POST, torch = [0.82, 0.88], clip = 0) {
      // The cloud march runs at half size; the final pass scales it up.
      const k = BENCH[id].half ? 0.5 : 1, sw = Math.max(1, Math.round(W * k)), sh = Math.max(1, Math.round(H * k));
      if (!sceneT || sceneT.w !== sw || sceneT.h !== sh) { if (sceneT) free(gl, sceneT); sceneT = target(gl, sw, sh); }
      gl.bindVertexArray(vao);
      const cl = id === 'clouds', dayCard = id === 'daytime', d = dayAt(cl ? v.cHour : v.hour);
      if (!skyT) skyT = target(gl, 256, 128);
      // The scattering sky bakes when the hour moves; every other card keeps the classic sky.
      const scat = dayCard && v.sky === 0, atm = scat ? atmosphereFor(d.sun, d.moon) : null;
      if (scat && skyHour !== v.hour) {
        skyHour = v.hour;
        const b = P.skyBake;
        gl.useProgram(b.p);
        gl.uniform3fv(b.u.uSun, d.sun); gl.uniform3fv(b.u.uMoon, d.moon);
        gl.uniform1f(b.u.uSunE, atm.sunE); gl.uniform1f(b.u.uMoonE, atm.moonE); gl.uniform1f(b.u.uEye, 0.02);
        tri(gl, skyT, vao);
      }
      gl.useProgram(P.scene.p);
      const u = P.scene.u;
      bind(gl, P.scene, 'uSkyT', 7, skyT);
      gl.uniform1f(u.uSkyMode, scat ? 0 : 1);
      gl.uniform1f(u.uCloudOn, 0);
      if (scat) {
        gl.uniform1f(u.uSkyK, atm.exposure);
        gl.uniform1f(u.uHazeK, v.haze);
        gl.uniform1f(u.uYawD, 0.6 * Math.atan2(d.sun[0], -d.sun[2]));
        gl.uniform1f(u.uCloudOn, v.clouds);
        if (v.clouds) {
          gl.uniform1f(u.uExt, 7); gl.uniform1f(u.uReach, 0.8); gl.uniform1f(u.uBase, 1.5); gl.uniform1f(u.uTop, 2.7);
          gl.uniform1f(u.uCover, v.cover); gl.uniform3f(u.uLob, 0.72, -0.2, 0.35); gl.uniform1f(u.uK, 0);
        }
      }
      gl.uniform2f(u.uRes, sw, sh);
      gl.uniform2f(u.uTorch, torch[0], torch[1]);
      if (id === 'flare') {
        const buoy = v.call === 'buoy', lens = v.call === 'lens';
        gl.uniform1i(u.uFlMode, lens ? 2 : buoy ? 1 : 0);
        // A lens pair puts half its gap in the fourth slot; the other calls ignore it.
        // Radius, length or gap: whichever the light uses, in the shape's width slot.
        const wid = v.light === 1 ? v.rad : v.light === 2 ? v.slen : v.gap;
        gl.uniform4f(u.uFl, v.size, buoy ? v.orb : v.veil, v.streak, lens ? wid : v.ghost);
        // One engine, two models: Look rule (0) or Buoy Business (1). Thickness and length are as the model had them, times the knob.
        const model = v.model > 0.5 ? 1 : 0;
        gl.uniform3f(u.uFlK, v.lveil, v.streak, v.ghost);
        gl.uniform4f(u.uFlShape, 0, wid, v.ang * Math.PI / 180, v.cyan);
        gl.uniform4f(u.uFlOpt, v.blades < 3 ? 0 : v.blades, v.disp, v.coat, v.source > 1 ? lensStarCount(v.source - 1) : 0);
        gl.uniform1f(u.uFlSpike, v.source === 0 ? 0 : v.spike);
        gl.uniform1f(u.uFlLight, v.light);
        gl.uniform1f(u.uFlBeat, v.beat);
        if (lens) {
          gl.uniform4f(u.uFlLook, model ? 209 / v.thick : 1 / v.thick, (model ? 0.22 : 1.4) * v.slen2, v.orbFall, v.lspread);
          gl.uniform4f(u.uFlStyle, model, v.lwarm, v.reach, v.back);
          gl.uniform4f(u.uFlTune, v.gsize, v.body, v.sharp, v.srot * Math.PI / 180);
        } else {
          gl.uniform4f(u.uFlLook, v.thin, v.len, v.orbFall, v.spread);
        }
        gl.uniform1f(u.uFlWarm, v.warmth);
      }
      const guard = id === 'guard';
      gl.uniform2f(u.uBad, guard ? v.nan : 0, guard ? v.inf : 0);
      gl.uniform1f(u.uZero, 0);
      gl.uniform1i(u.uMode, id === 'noise' ? 6 : id === 'flare' ? 5 : BENCH[id].post || guard ? 4 : id === 'precip' ? 3 : id === 'smoke' ? 2 : cl ? 1 : 0);
      gl.uniform2f(u.uLampS, 0.5 + LAMP[0] * PF_F * (sh / sw) * 0.5 / -LAMP[2], 0.5 + LAMP[1] * PF_F * 0.5 / -LAMP[2]);
      if (id === 'noise') gl.uniform3f(u.uNs, v.slice, v.tiles, ['all', 'r', 'g', 'b'].indexOf(v.call));
      if (id === 'smoke') {
        const ce = Math.cos(v.lightEl);
        gl.uniform3f(u.uSmL, Math.sin(v.lightAz) * ce, Math.sin(v.lightEl), Math.cos(v.lightAz) * ce);
        for (const [n, key] of [['uAbs', 'absorb'], ['uAmbS', 'ambient'], ['uPow', 'powder'], ['uMul', 'multi'], ['uG', 'g'], ['uDens', 'dens']]) gl.uniform1f(u[n], v[key]);
      }
      if (cl) {
        gl.uniform3fv(u.uGlowC, d.sky.band);
        gl.uniform1f(u.uK, v.gain * clShaftGate(d.sun[1], 1 - d.day));
        for (const [n, key] of [['uExt', 'ext'], ['uReach', 'reach'], ['uBase', 'base'], ['uTop', 'top'], ['uCover', 'cover'], ['uYaw', 'yaw']]) gl.uniform1f(u[n], v[key]);
        gl.uniform3f(u.uLob, v.gF, v.gB, v.lobe);
      }
      gl.uniform3fv(u.uZen, d.sky.zen); gl.uniform3fv(u.uMid, d.sky.mid); gl.uniform3fv(u.uBand, d.sky.band);
      gl.uniform3fv(u.uSunD, d.sun); gl.uniform3fv(u.uMoonD, d.moon);
      gl.uniform3fv(u.uKey, d.light.map(x => x * d.level)); gl.uniform3fv(u.uAmb, d.ambient);
      gl.uniform1f(u.uStars, d.stars); gl.uniform1f(u.uSunUp, d.sunUp); gl.uniform1f(u.uMoonUp, d.moonUp);
      gl.uniform1fv(u.uLamp, MARKS.map(m => photocell(d.lamps, m, v.cell ?? 0.025)));
      if (id === 'weather') {
        const x = P.wx.u, wd = dayAt(v.wHour), w = weather(v.storm, { fog: v.fog });
        gl.useProgram(P.wx.p);
        gl.uniform2f(x.uRes, sw, sh);
        gl.uniform3fv(x.uZen, wd.sky.zen); gl.uniform3fv(x.uMid, wd.sky.mid); gl.uniform3fv(x.uBand, wd.sky.band);
        gl.uniform3fv(x.uSunD, wd.sun); gl.uniform3fv(x.uKey, wd.light.map(c => c * wd.level)); gl.uniform3fv(x.uAmb, wd.ambient);
        gl.uniform1f(x.uSunUp, wd.sunUp); gl.uniform1f(x.uYaw, v.yaw);
        // The haze as the toys pass it to skHaze().
        gl.uniform1f(x.uHazeD, w.haze * 0.0008); gl.uniform1f(x.uFogD, w.fogD); gl.uniform1f(x.uFogH, w.fogH);
        gl.uniform1f(x.uSunK, w.sunK); gl.uniform1f(x.uCloud, w.clouds);
        tri(gl, sceneT, vao);
      } else if (id !== 'gobo') tri(gl, sceneT, vao);
      else {
        // The wall in metres, centred; its width is the knob.
        const span = v.span;
        goboWall = { x: -span / 2, y: -span * sh / sw / 2, w: span, h: span * sh / sw };
        const key = `${sw}x${sh}:${span}`;
        if (key !== goboKey) { goboKey = key; gobo.resize(goboWall, span / sw); }
        // A new cover grows a new tree; its wind starts swaying, as the toy's does.
        if (v.cover !== cover) {
          cover = v.cover;
          tree = growLeaves(7, { cover });
          wind = goboWind(tree);
          for (let i = 0; i < 90; i++) wind.springs(1 / 30, v.breeze);
          gobo.setTree(tree);
        }
        const dt = Math.min(0.1, Math.max(0, t - goboClock));
        goboClock = t;
        wind.advance(dt, { amb: v.breeze, right: goboWall.x + goboWall.w + 6 });
        gobo.render({ br: wind.pack(), pt: wind.pt, pf: wind.pf, taps: v.taps, sun: goboSun(v.az, v.el, v.size), soft: v.soft, depth: v.depth, filter: v.filter ?? 'clean' });
        const g = P.gobo, r = gobo.rect;
        gl.useProgram(g.p);
        bind(gl, g, 'uFar', 0, gobo.far);
        bind(gl, g, 'uNear', 1, gobo.near);
        gl.uniform4f(g.u.uRect, r.x, r.y, r.w, r.h);
        gl.uniform4f(g.u.uWall, goboWall.x, goboWall.y, goboWall.w, goboWall.h);
        gl.uniform1i(g.u.uMask, v.call === 'lit' ? 0 : 1);
        tri(gl, sceneT, vao);
      }
      // The drops add onto the scene target.
      if (id === 'precip') {
        const q = P.pf, w = q.u;
        gl.useProgram(q.p);
        gl.uniform2f(w.uRes, sw, sh);
        gl.uniform1f(w.uT, t); gl.uniform1f(w.uF, PF_F);
        for (const [n, key] of [['uFall', 'fall'], ['uRadius', 'radius'], ['uRadVar', 'radiusVar'], ['uFlutter', 'flutter'], ['uRate', 'rate'], ['uRateVar', 'rateVar'], ['uLobe', 'lobe'], ['uExpo', 'expo'], ['uFocus', 'focus'], ['uAper', 'aper']]) gl.uniform1f(w[n], v[key]);
        // Light 1 is the toys' scale: their gain 2600 on a lamp of about 2.
        gl.uniform1f(w.uGain, v.gain * PF_TOY);
        gl.uniform3fv(w.uLampP, LAMP); gl.uniform3fv(w.uLampC, LAMP_C); gl.uniform3f(w.uSky, 0.0004, 0.0005, 0.0008);
        gl.bindFramebuffer(gl.FRAMEBUFFER, sceneT.fb);
        gl.viewport(0, 0, sw, sh);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        gl.bindVertexArray(vao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, v.count);
        gl.disable(gl.BLEND);
      }
      // Glass rain reads the scene through the pane into its own target.
      let srcT = sceneT;
      if (id === 'glass') {
        if (!glassT || glassT.w !== sw || glassT.h !== sh) { if (glassT) free(gl, glassT); glassT = target(gl, sw, sh); }
        const win = v.call === 'window';
        // A toy's call drives the roots; the bench writes them back to v, so the knobs follow.
        const dt = Math.min(0.1, Math.max(0, t - wireT));
        wireT = t;
        const wc = DEV_WIRES.glass[v.call];
        if (wc) Object.assign(v, wc.fixed, wc.drive(v.sem[v.call], dt, mem[v.call] ??= {}));
        if (!win) {
          // Train Ride's bokeh at its own sizes.
          if (bkT[0]?.w !== Math.max(1, Math.round(sw / 4)) || bkT[2]?.w !== Math.max(1, Math.round(sw / 2))) {
            for (const x of bkT) free(gl, x);
            bkT = [4, 8, 2].map(k => target(gl, Math.max(1, Math.round(sw / k)), Math.max(1, Math.round(sh / k))));
          }
          gl.useProgram(P.bkDown.p);
          bind(gl, P.bkDown, 'uSrc', 0, sceneT);
          gl.uniform2f(P.bkDown.u.uTx, 1 / sw, 1 / sh);
          tri(gl, bkT[0], vao);
          bind(gl, P.bkDown, 'uSrc', 0, bkT[0]);
          gl.uniform2f(P.bkDown.u.uTx, 4 / sw, 4 / sh);
          tri(gl, bkT[1], vao);
          gl.useProgram(P.bk.p);
          bind(gl, P.bk, 'uSrc', 0, bkT[1]);
          gl.uniform2f(P.bk.u.uRad, 0.024 * sh / sw, 0.024);
          tri(gl, bkT[2], vao);
        }
        const g = P.gr, w = g.u;
        gl.useProgram(g.p);
        bind(gl, g, 'uScene', 0, sceneT);
        // Window seat has no fog; its uBok takes the scene, so no unit holds the target.
        bind(gl, g, 'uBok', 1, win ? sceneT : bkT[2]);
        gl.uniform2f(w.uRes, sw, sh);
        gl.uniform1i(w.uCall, win ? 1 : 0);
        gl.uniform2f(w.uM, v.mx, v.my);
        gl.uniform3fv(w.uL, win ? [-0.3, 0.6, 0.74] : [0.28, 0.5, 0.82]);
        gl.uniform1f(w.uPane, win ? 0.56 : 1);
        for (const [n, key] of [['uWet', 'wet'], ['uStrip', 'strip'], ['uDens', 'dens'], ['uTl0', 'tl0'], ['uStick', 'stick'], ['uFlow', 'flow'], ['uFog', 'fog'], ['uGrow', 'grow'], ['uScale', 'scale']]) gl.uniform1f(w[n], v[key]);
        gl.uniform1f(w.uDay, d.day);
        tri(gl, glassT, vao);
        srcT = glassT;
      }
      // The Flash guard card skips the shared chain: that chain is always guarded.
      const on = guard && v.call !== 'off', q = guard ? { ...post, glow: true, strength: v.strength } : post;
      const bt = guard ? labBlur(sceneT.tex, sw, sh, v.spread, on) : q.glow ? bloom.render(srcT.tex, sw, sh, { threshold: q.threshold, cap: q.cap, levels: q.levels, falloff: q.falloff, knee: q.knee }) : srcT.tex;
      gl.bindVertexArray(vao);
      gl.useProgram(P.final.p);
      bind(gl, P.final, 'uScene', 0, srcT);
      bind(gl, P.final, 'uBloom', 1, bt);
      const f = P.final.u;
      gl.uniform2f(f.uRes, W, H);
      gl.uniform1f(f.uPseudo, id === 'flare' ? v.pseudo ?? 0 : 0); gl.uniform1f(f.uStrength, q.strength); gl.uniform1f(f.uGlow, q.glow ? 1 : 0); gl.uniform1f(f.uGuard, on ? 1 : 0); gl.uniform1f(f.uGrade, q.grade ? 1 : 0);
      gl.uniform3f(f.uTint, q.tintR, q.tintG, q.tintB);
      gl.uniform1f(f.uVig, q.vig); gl.uniform1f(f.uVigIn, q.vigIn); gl.uniform1f(f.uGrain, q.grain);
      // With output off, the frame shows linear light clipped to sRGB.
      gl.uniform1f(f.uExpo, q.output ? q.exposure : 1);
      gl.uniform1i(f.uCurve, q.output ? Math.max(0, CURVES.findIndex(c => c[0] === q.curve)) : 3);
      // A compare draws its right side over the left with a scissor.
      if (clip > 0) { gl.enable(gl.SCISSOR_TEST); gl.scissor(clip, 0, W - clip, H); }
      tri(gl, null);
      gl.disable(gl.SCISSOR_TEST);
    },
  };
}
