// Probe cameras: the looks of the space probes' cameras, as data.
// Plan: docs/plans/probe-optics.md.
// probecam-tsl.ts draws them on WebGPURenderer.
// A GLSL twin for raw WebGL2 reads the same table.
// probeUniforms() turns a look and the Dev knobs into the shader's numbers.
// Both paths read it, so both get the same numbers.
// Counts are steps of an 8-bit frame. Sensor pixels are on the camera's own lines.

export type Vec3 = [number, number, number];

export type ProbeLook = {
  id: string;
  // The filter's name: its probe or its camera.
  name: string;
  kind: 'film' | 'tube' | 'spin' | 'ccd';
  // Lines across the square frame.
  lines: number;
  // Bits per pixel; 0 is an analogue signal.
  bits: number;
  // Scales the light before the curve.
  gain: number;
  // The weights of the toy's linear RGB for each filter: red, green and blue out.
  bands: [Vec3, Vec3, Vec3];
  // The clear filter's weights.
  clear: Vec3;
  // 0 is the clear filter in grey; 1 is the three-filter colour.
  colour: number;
  // Each colour frame's shift, in sensor pixels: red x, y, blue x, y.
  register: [number, number, number, number];
  // How much the frame darkens toward its corners.
  shade: number;
  // Barrel distortion at the frame's edge, as a share of the radius.
  warp: number;
  // Random noise, in counts.
  noise: number;
  // Coherent noise from the camera's electronics, in counts.
  coherent: number;
  // The share of lines with a zero-filled segment.
  lost: number;
  // The residual image of bright areas: its weight.
  ghost: number;
  // How long the residual image takes to fade, in seconds.
  fade: number;
  // The marks on the frame: Voyager's 202 reseau dots, or a grid of thin crosses.
  marks: 'none' | 'reseau' | 'crosses';
  // Seconds between exposures: with Animate on, noise and lost lines change once per exposure.
  expo: number;
  // The camera's frame rate: the image updates no faster (Tom, 2026-12-06).
  fps: number;
  // The other parts of the look; a missing part is off.
  fx?: Partial<ProbeFx>;
};

// The parts some cameras have. FX0 holds each part off.
export type ProbeFx = {
  // The response before the steps: 0.5 is a square-root table.
  gamma: number;
  // The scene's share of the signal range: a dim scene uses few steps.
  range: [number, number];
  // The ground's stretch after the steps: contrast round the middle, then the black and white points.
  contrast: number; lift: number; ceil: number;
  // Saturation after the stretch; a tint on the print.
  sat: number; tint: Vec3;
  // Film grain in counts, and the grain's size in sensor pixels.
  grain: number; grainSize: number;
  // An analogue scan: each line's gain jitter, short streaks along a line, and the line start's shift.
  lineNoise: number; streak: number; streakLen: number; jitter: number;
  // Which colours the coherent noise reaches.
  humMask: Vec3;
  // Horizontal bands across the frame, in counts, and the bands per frame height.
  band: number; bandFreq: number;
  // TV raster: the dark gaps between lines; square shows square pixels.
  raster: number; square: number;
  // Strips: the gain step between strips, their width in sensor pixels, rows (0) or columns (1).
  // seam is the seam line's light, below 0 dark; slip shifts each strip's colours, in sensor pixels.
  stripes: number; stripeW: number; stripeDir: number; seam: number; slip: number;
  // Stains from the film's processing.
  water: number;
  // Faint dark rings from dust on the optics.
  dust: number;
  // The film's edge data: a grey bar and sync dashes.
  edge: number;
  // Spin scan: lines bend toward the frame's sides; wobble shifts lines, in sensor pixels.
  bend: number; wobble: number;
  // Block compression: the step on each 8 x 8 block's detail, in counts.
  blocks: number;
  // Salt-and-pepper bit errors: the share of pixels.
  errors: number;
  // Cosmic-ray and radiation hits: the share of 16-pixel cells, and the streak length.
  hits: number; hitLen: number;
  // Hot pixels that never change: the share of pixels.
  hot: number;
};

export const FX0: ProbeFx = {
  gamma: 1, range: [0, 1], contrast: 1, lift: 0, ceil: 1, sat: 1, tint: [1, 1, 1],
  grain: 0, grainSize: 1, lineNoise: 0, streak: 0, streakLen: 24, jitter: 0, humMask: [1, 1, 1],
  band: 0, bandFreq: 0, raster: 0, square: 0,
  stripes: 0, stripeW: 32, stripeDir: 0, seam: 0, slip: 0,
  water: 0, dust: 0, edge: 0, bend: 0, wobble: 0, blocks: 0, errors: 0, hits: 0, hitLen: 6, hot: 0,
};

const grey = (id: string, name: string, kind: ProbeLook['kind'], clear: Vec3): Omit<ProbeLook, 'lines' | 'bits' | 'gain' | 'shade' | 'warp' | 'noise' | 'coherent' | 'ghost' | 'fps' | 'fx'> => ({
  id, name, kind, clear, bands: [clear, clear, clear], colour: 0, register: [0, 0, 0, 0],
  lost: 0, fade: 0.6, marks: 'none', expo: 0.5,
});

// Luna 3, 1959: 35 mm film, developed on board, read by a flying-spot scanner, sent as analogue video.
// Sources: en.wikipedia.org/wiki/Luna_3; nssdc.gsfc.nasa.gov (lu3_phc6).
const LUNA3: ProbeLook = {
  ...grey('luna3', 'Luna 3', 'film', [0.15, 0.55, 0.3]),
  lines: 420, bits: 0, gain: 1.25, shade: 0.25, warp: 0, noise: 3, coherent: 0, ghost: 0, fps: 8,
  fx: { gamma: 0.85, contrast: 1.35, lift: 0.06, ceil: 0.92, sat: 0, tint: [1, 0.97, 0.9],
    grain: 9, grainSize: 1.6, lineNoise: 3, streak: 9, streakLen: 40, jitter: 0.6 },
};

// Lunar Orbiter 1 to 5, 1966-67: 70 mm film, developed on board, read in strips: the framelets.
// Sources: en.wikipedia.org/wiki/Lunar_Orbiter_program; the LO digital film archive figures.
const ORBITER: ProbeLook = {
  ...grey('orbiter', 'Lunar Orbiter', 'film', [0.25, 0.55, 0.2]),
  lines: 900, bits: 0, gain: 1.1, shade: 0.08, warp: 0, noise: 1.5, coherent: 0, ghost: 0, fps: 10,
  marks: 'crosses',
  fx: { gamma: 0.9, contrast: 1.2, lift: 0.04, ceil: 0.96, sat: 0, tint: [1, 0.99, 0.96],
    grain: 4, grainSize: 1, stripes: 0.06, stripeW: 22, stripeDir: 1, seam: 0.06, water: 0.35, edge: 1 },
};

// Ranger 7 to 9, 1964-65: slow-scan vidicons, the P cameras at 300 lines, analogue video.
// Sources: nssdc.gsfc.nasa.gov/planetary/lunar/ranger.txt.
const RANGER: ProbeLook = {
  ...grey('ranger', 'Ranger', 'tube', [0.25, 0.55, 0.2]),
  lines: 300, bits: 0, gain: 1.15, shade: 0.18, warp: 0.02, noise: 4, coherent: 2, ghost: 0.2, fps: 12,
  fx: { contrast: 1.15, lift: 0.03, raster: 0.55, lineNoise: 2, jitter: 0.4 },
};

// Mariner 4, 1965: a slow-scan vidicon, 200 x 200, 6 bits, red and green frames.
// The raw frames are flat; the ground's stretch shows the 64 steps.
// Sources: nssdc.gsfc.nasa.gov (1964-077A-01); en.wikipedia.org/wiki/Mariner_4.
const MARINER4: ProbeLook = {
  ...grey('mariner4', 'Mariner 4', 'tube', [0.7, 0.3, 0]),
  lines: 200, bits: 6, gain: 1.1, shade: 0.2, warp: 0.01, noise: 0.6, coherent: 0.3, ghost: 0.1, fps: 6,
  fx: { range: [0.3, 0.62], square: 1 },
};

// Mariner 10, 1973-75: vidicons, 832 x 700, 8 bits; Venus in false colour from UV and orange.
// Real-time frames carried bit errors.
// Sources: nssdc.gsfc.nasa.gov (1973-085A-01); science.nasa.gov photojournal, Venus from Mariner 10.
const MARINER10: ProbeLook = {
  id: 'mariner10', name: 'Mariner 10', kind: 'tube',
  lines: 700, bits: 8, gain: 1.3,
  // Orange; a made-up middle; UV, which the bluest light stands in for.
  bands: [[0.85, 0.15, 0], [0.43, 0.09, 0.48], [0.02, 0.03, 0.95]],
  clear: [0.2, 0.5, 0.3],
  colour: 1, register: [0.8, 0.3, -0.6, -0.4],
  shade: 0.15, warp: 0.015, noise: 2, coherent: 1, lost: 0.004, ghost: 0.2, fade: 0.6,
  marks: 'none', expo: 0.5, fps: 12,
  fx: { errors: 0.004 },
};

// Pioneer 10 and 11 IPP, 1973-74: one point detector, one line per roll, 6 bits.
// Red and blue only; the green is made from them. Lines bend; gain changes band the frame.
// Sources: NASA SP-349, Pioneer Odyssey; en.wikipedia.org/wiki/Pioneer_10.
const PIONEER: ProbeLook = {
  id: 'pioneer', name: 'Pioneer IPP', kind: 'spin',
  lines: 400, bits: 6, gain: 1.2,
  bands: [[0.9, 0.1, 0], [0.45, 0.125, 0.425], [0, 0.15, 0.85]],
  clear: [0.45, 0.125, 0.425],
  colour: 1, register: [0.5, 0, -0.5, 0],
  shade: 0.05, warp: 0, noise: 1.5, coherent: 1.2, lost: 0.006, ghost: 0, fade: 0.6,
  marks: 'none', expo: 0.5, fps: 8,
  fx: { humMask: [1, 0, 0], bend: 0.04, wobble: 1.5, stripes: 0.05, stripeW: 40, stripeDir: 0 },
};

// Voyager 1 and 2 ISS: selenium-sulfur vidicons, 800 x 800, 8 bits.
// No red filter: orange, green and violet make the colour.
// Sources: pds-rings.seti.org/voyager/iss/inst_cat_wa2.html; VICAR RESLOC help.
const VOYAGER: ProbeLook = {
  id: 'voyager', name: 'Voyager ISS', kind: 'tube',
  lines: 800, bits: 8, gain: 1.45,
  // Orange 615 nm, green 585 nm, violet 400 nm.
  bands: [[0.85, 0.15, 0], [0.45, 0.55, 0], [0.06, 0.04, 0.9]],
  // The selenium-sulfur tube sees blue and green best.
  clear: [0.2, 0.5, 0.3],
  colour: 1,
  register: [1.4, 0.6, -1.1, -0.8],
  shade: 0.14, warp: 0.012,
  noise: 1.4, coherent: 0.8,
  lost: 0.004, ghost: 0.35, fade: 0.6,
  marks: 'reseau', expo: 0.5,
  // Tom, 2026-12-06: "voyager for isntance is at 18 fps".
  fps: 18,
};

// Galileo SSI, 1995-2003: an 800 x 800 CCD, 8 bits; violet, green, red.
// After the antenna failed, frames came down through 8 x 8 block compression.
// Sources: nssdc.gsfc.nasa.gov/planetary/lunar/lunargal.html; ipnpr.jpl.nasa.gov 42-116.
const GALILEO: ProbeLook = {
  id: 'galileo', name: 'Galileo SSI', kind: 'ccd',
  lines: 800, bits: 8, gain: 1.3,
  // Red 671 nm, green 559 nm, violet 404 nm.
  bands: [[0.95, 0.05, 0], [0.25, 0.75, 0], [0.06, 0.04, 0.9]],
  clear: [0.35, 0.5, 0.15],
  colour: 1, register: [0.6, 0.2, -0.5, -0.3],
  shade: 0.03, warp: 0, noise: 1, coherent: 0, lost: 0.003, ghost: 0, fade: 0.6,
  marks: 'none', expo: 0.5, fps: 20,
  fx: { blocks: 18, hits: 0.02, hitLen: 5 },
};

// Cassini ISS, 2004-17: a 1024 x 1024 CCD, 12 bits sent as 8 through a square-root table.
// Faint horizontal banding, hot pixels and dust rings.
// Sources: Cassini ISS data user guide (pds-imaging.jpl.nasa.gov).
const CASSINI: ProbeLook = {
  id: 'cassini', name: 'Cassini ISS', kind: 'ccd',
  lines: 1024, bits: 8, gain: 1.35,
  // RED 650 nm, GRN 568 nm, BL1 451 nm.
  bands: [[0.95, 0.05, 0], [0.15, 0.8, 0.05], [0, 0.1, 0.9]],
  clear: [0.3, 0.5, 0.2],
  colour: 1, register: [0.3, 0.1, -0.3, -0.1],
  shade: 0.02, warp: 0, noise: 0.6, coherent: 0, lost: 0.002, ghost: 0, fade: 0.6,
  marks: 'none', expo: 0.5, fps: 24,
  fx: { gamma: 0.75, band: 1.2, bandFreq: 37, hot: 0.0004, dust: 1, hits: 0.03, hitLen: 4 },
};

// JunoCam, 2016-: a CCD with blue, green and red strips, built frame by frame on a spin.
// Seams between strips, colours that slip at each strip, a wide lens, strong colour.
// Sources: missionjuno.swri.edu/junocam/processing; the JunoCam PDS SIS.
const JUNOCAM: ProbeLook = {
  id: 'junocam', name: 'JunoCam', kind: 'ccd',
  lines: 800, bits: 8, gain: 1.3,
  bands: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  clear: [0.3, 0.5, 0.2],
  colour: 1, register: [0, 0, 0, 0],
  shade: 0.1, warp: 0.09, noise: 1, coherent: 0, lost: 0.003, ghost: 0, fade: 0.6,
  marks: 'none', expo: 0.5, fps: 15,
  // A strip is 128 of 1600 rows: 64 lines of this frame.
  fx: { contrast: 1.2, sat: 1.5, stripes: 0.04, stripeW: 64, stripeDir: 0, seam: -0.15, slip: 1.5 },
};

// In time order; the Settings list follows it.
export const PROBE_LOOKS: ProbeLook[] = [LUNA3, RANGER, ORBITER, MARINER4, MARINER10, PIONEER, VOYAGER, GALILEO, CASSINI, JUNOCAM];

// The Dev knobs: 1 keeps the look's own value; 0 lines, bits or frame rate keeps the look's.
// Lost lines, bit errors, hits and animation start off (Tom, 2026-12-06): each is a slider.
export type ProbeKnobs = Record<string, number>;

// The numbers the shader takes.
export type ProbeNumbers = {
  lines: number; levels: number; gain: number; colour: number;
  bandR: Vec3; bandG: Vec3; bandB: Vec3; clear: Vec3;
  register: [number, number, number, number];
  shade: number; warp: number; noise: number; coherent: number;
  lost: number; ghost: number; fade: number; marks: number; cross: number;
  expo: number; animate: number; fps: number;
  mix: number; frame: number;
  fx: ProbeFx;
};

const k = (o: ProbeKnobs, key: string, d = 1) => o[key] ?? d;

export function probeUniforms(look: ProbeLook, o: ProbeKnobs): ProbeNumbers {
  const reg = k(o, 'register');
  const bits = k(o, 'bits', 0) || look.bits;
  const f = { ...FX0, ...look.fx };
  const marks = k(o, 'marks');
  return {
    lines: Math.round(k(o, 'lines', 0) || look.lines),
    // 0 levels: an analogue signal, no steps.
    levels: bits > 0 ? 2 ** bits - 1 : 0,
    gain: look.gain * k(o, 'gain'),
    colour: look.colour * k(o, 'colour'),
    bandR: look.bands[0], bandG: look.bands[1], bandB: look.bands[2], clear: look.clear,
    register: look.register.map(v => v * reg) as [number, number, number, number],
    shade: look.shade * k(o, 'shade'),
    warp: look.warp * k(o, 'warp'),
    noise: look.noise * k(o, 'noise'),
    coherent: look.coherent * k(o, 'noise'),
    lost: look.lost * k(o, 'lost', 0),
    ghost: look.ghost * k(o, 'ghost'),
    fade: look.fade,
    marks: (look.marks === 'reseau' ? 1 : 0) * marks,
    cross: (look.marks === 'crosses' ? 1 : 0) * marks,
    expo: look.expo * k(o, 'expo'),
    animate: k(o, 'animate', 0),
    fps: k(o, 'fps', 0) || look.fps,
    mix: k(o, 'mix'),
    frame: k(o, 'frame', 0),
    fx: {
      ...f,
      grain: f.grain * k(o, 'grain'),
      lineNoise: f.lineNoise * k(o, 'noise'),
      streak: f.streak * k(o, 'noise'),
      raster: f.raster * k(o, 'raster'),
      stripes: f.stripes * k(o, 'stripes'),
      seam: f.seam * k(o, 'stripes'),
      blocks: f.blocks * k(o, 'blocks'),
      errors: f.errors * k(o, 'errors', 0),
      hits: f.hits * k(o, 'hits', 0),
    },
  };
}

export const probeLook = (id: string): ProbeLook | undefined => PROBE_LOOKS.find(l => l.id === id);

// The Dev export: the look with the knobs folded in, ready to paste as new defaults.
// view keeps the knobs that are not part of a look: mix, frame, the marks' weight, animation.
export function probeExport(look: ProbeLook, o: ProbeKnobs) {
  const n = probeUniforms(look, o);
  const r = (v: number) => Math.round(v * 1e4) / 1e4;
  const folded: ProbeLook = {
    ...look,
    lines: n.lines, bits: Math.round(Math.log2(n.levels + 1)), gain: r(n.gain), colour: r(n.colour),
    register: n.register.map(r) as ProbeLook['register'],
    shade: r(n.shade), warp: r(n.warp), noise: r(n.noise), coherent: r(n.coherent),
    lost: r(n.lost), ghost: r(n.ghost), expo: r(n.expo), fps: n.fps,
    fx: Object.fromEntries(Object.entries(n.fx).filter(([key, v]) => JSON.stringify(v) !== JSON.stringify(FX0[key as keyof ProbeFx]))),
  };
  return { camera: look.id, look: folded, view: { mix: n.mix, frame: n.frame, marks: n.marks + n.cross, animate: n.animate }, knobs: { ...o } };
}
