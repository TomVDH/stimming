// Probe cameras: the looks of the space probes' cameras, as data.
// Plan: docs/plans/probe-optics.md.
// probecam-tsl.ts draws them on WebGPURenderer.
// A GLSL twin for raw WebGL2 reads the same table.
// probeFlat() turns a preset into Dev row values; probeUniforms() turns them into the shader's numbers.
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
  // The marks on the frame: Voyager's 202 reseau dots, thin crosses, a dot grid, or TIROS's fiducials.
  marks: 'none' | 'reseau' | 'crosses' | 'grid' | 'tiros';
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
  // A pixel's width over its height; blur spreads the scan spot, in sensor pixels.
  aspect: number; blur: number;
  // Wide scatter from a fogged lens; lag takes the red from the frame before.
  halo: number; lag: number;
  // Grain per dye layer; line gain per colour channel.
  chroma: number; lineChroma: number;
  // Dark current toward the readout corner; the dark tail after a bright edge.
  glow: number; undershoot: number;
  // A round kinescope mask; readout smear down each column.
  round: number; smear: number;
  // Dots per side of a reseau grid.
  gridN: number;
};

export const FX0: ProbeFx = {
  gamma: 1, range: [0, 1], contrast: 1, lift: 0, ceil: 1, sat: 1, tint: [1, 1, 1],
  grain: 0, grainSize: 1, lineNoise: 0, streak: 0, streakLen: 24, jitter: 0, humMask: [1, 1, 1],
  band: 0, bandFreq: 0, raster: 0, square: 0,
  stripes: 0, stripeW: 32, stripeDir: 0, seam: 0, slip: 0,
  water: 0, dust: 0, edge: 0, bend: 0, wobble: 0, blocks: 0, errors: 0, hits: 0, hitLen: 6, hot: 0,
  aspect: 1, blur: 0, halo: 0, lag: 0, chroma: 0, lineChroma: 0, glow: 0, undershoot: 0, round: 0, smear: 0, gridN: 11,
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

// The next ten (Tom, 2026-12-06: "can we get more probe cameras").
// Gemini picked them and read real frames; each source is in docs/plans/probe-optics.md.

// Explorer 6, 1959: one photocell swept by the spin; the first picture of Earth from orbit.
// Sources: en.wikipedia.org/wiki/Explorer_6; commons, First_satellite_photo_-_Explorer_VI.jpg.
const EXPLORER6: ProbeLook = {
  ...grey('explorer6', 'Explorer 6', 'spin', [0.38, 0.44, 0.18]),
  lines: 56, bits: 0, gain: 1.25, shade: 0.42, warp: 0.08, noise: 7.5, coherent: 2.5, ghost: 0.25, fps: 4,
  lost: 0.035, fade: 0.8, expo: 2.5,
  fx: { gamma: 1.35, range: [0.14, 0.82], contrast: 1.85, lift: 0.12, ceil: 0.88, sat: 0, tint: [0.99, 0.98, 0.94],
    grain: 10, grainSize: 2.2, lineNoise: 8.5, streak: 24, streakLen: 30, jitter: 1.5, humMask: [0.4, 0.4, 0.4],
    raster: 0.78, band: 3.8, bandFreq: 9, water: 0.12, dust: 0.25, bend: 0.18, wobble: 2, blur: 2.5 },
};

// TIROS-1, 1960: a wide-angle vidicon, 500 lines, five fiducials on the faceplate.
// Sources: science.nasa.gov, TIROS 1 first TV image; commons, TIROS-1_satellite_image_1_April_1960.png.
const TIROS1: ProbeLook = {
  ...grey('tiros1', 'TIROS-1', 'tube', [0.22, 0.56, 0.22]),
  lines: 500, bits: 0, gain: 1.35, shade: 0.82, warp: 0.27, noise: 5.5, coherent: 2.8, ghost: 0.45, fps: 6,
  lost: 0.012, fade: 1.1, expo: 2, marks: 'tiros',
  fx: { gamma: 1.28, range: [0.1, 0.86], contrast: 1.55, lift: 0.08, ceil: 0.93, sat: 0, tint: [0.96, 0.97, 1],
    grain: 6.5, grainSize: 1.6, lineNoise: 4.2, streak: 16, streakLen: 88, jitter: 1.6, humMask: [0.55, 0.55, 0.55],
    raster: 0.52, band: 3.4, bandFreq: 14, dust: 0.35, blur: 1.2, round: 1 },
};

// ATS-3 MSSCC, 1967: a spin-scan camera with three photomultipliers; the first colour Earth disc.
// Each colour came down on its own channel, so a line can flash in one colour.
// Sources: library.ssec.wisc.edu/digital-collections/research-history/msscc-1967; en.wikipedia.org/wiki/ATS-3.
const ATS3: ProbeLook = {
  id: 'ats3', name: 'ATS-3', kind: 'spin',
  lines: 1024, bits: 0, gain: 1.12,
  bands: [[0.9, 0.1, 0], [0.06, 0.86, 0.08], [0, 0.12, 0.88]],
  clear: [0.3, 0.55, 0.15],
  colour: 1, register: [1.1, 0.15, -0.95, -0.1],
  shade: 0.14, warp: 0.02, noise: 2.8, coherent: 1.6, lost: 0.009, ghost: 0.05, fade: 0.2,
  marks: 'none', expo: 1.5, fps: 12,
  fx: { gamma: 1.1, range: [0.04, 0.94], contrast: 1.32, lift: 0.03, ceil: 0.96, sat: 1.35, tint: [1.03, 0.99, 0.95],
    grain: 4, grainSize: 1.4, lineNoise: 4.8, streak: 15, streakLen: 95, jitter: 1.1, humMask: [0.35, 0.25, 0.45],
    raster: 0.24, band: 1.8, bandFreq: 28, stripes: 0.04, stripeW: 18, slip: 0.8, dust: 0.1, bend: 0.04, wobble: 1.4, lineChroma: 0.8 },
};

// Zond 7, 1969: the SKD camera on colour film, brought home and developed on Earth.
// Sources: planetary.org/space-images/zond-7-image-of-earth; mentallandscape.com/C_Zond.htm.
const ZOND7: ProbeLook = {
  id: 'zond7', name: 'Zond 7', kind: 'film',
  lines: 1000, bits: 0, gain: 1.05,
  bands: [[0.9, 0.1, 0], [0.06, 0.82, 0.12], [0.04, 0.08, 0.88]],
  clear: [0.3, 0.56, 0.14],
  colour: 1, register: [0.25, -0.15, -0.3, 0.2],
  shade: 0.3, warp: 0.01, noise: 0.6, coherent: 0, lost: 0, ghost: 0, fade: 0.2,
  marks: 'none', expo: 0.4, fps: 12,
  fx: { gamma: 0.92, range: [0.03, 0.93], contrast: 1.22, lift: 0.05, ceil: 0.94, sat: 1.18, tint: [1.04, 0.98, 0.93],
    grain: 11, grainSize: 2.4, chroma: 0.7, halo: 0.12, water: 0.24, dust: 0.45, humMask: [0, 0, 0] },
};

// Apollo 17, 1972: a Hasselblad 500 EL with an 80 mm lens on 70 mm Ektachrome, flown home.
// Tom, 2026-12-07: the Blue Marble's look for Earth's First light.
// Sources: nasa.gov/image-article/blue-marble-image-of-earth-from-apollo-17; AS17-148-22727.
const APOLLO: ProbeLook = {
  id: 'apollo', name: 'Apollo Hasselblad', kind: 'film',
  lines: 1600, bits: 0, gain: 1,
  bands: [[0.92, 0.08, 0], [0.05, 0.88, 0.07], [0.02, 0.1, 0.88]],
  clear: [0.3, 0.56, 0.14],
  colour: 1, register: [0, 0, 0, 0],
  shade: 0.12, warp: 0, noise: 0.45, coherent: 0, lost: 0, ghost: 0, fade: 0.06,
  marks: 'none', expo: 0.85, fps: 12,
  // Ektachrome as the Blue Marble prints it: a bright disc, navy seas that keep their blue,
  // creamy whites that hold detail, warm ochre land, fine grain (Tom, 2026-12-08: 'the hasselblad isnt quite film like').
  fx: { gamma: 1.18, range: [0.02, 0.97], contrast: 1.1, lift: 0.03, ceil: 0.97, sat: 1.18, tint: [1.04, 1.0, 0.95],
    grain: 6, grainSize: 1.5, chroma: 0.5, blur: 0.45, halo: 0.08, dust: 0.15, humMask: [0, 0, 0] },
};

// Viking Orbiter VIS, 1976-80: selenium-sulfur vidicons, 1056 x 1182, 7 bits; a grid of reseau dots.
// Sources: astrogeology.usgs.gov/docs/concepts/missions/vik/viking-orbiter-data; photojournal PIA00407.
const VIKING: ProbeLook = {
  id: 'viking', name: 'Viking Orbiter', kind: 'tube',
  lines: 1056, bits: 7, gain: 1.08,
  // Red, green, violet.
  bands: [[0.94, 0.06, 0], [0.14, 0.82, 0.04], [0.02, 0.08, 0.9]],
  clear: [0.35, 0.45, 0.2],
  colour: 1, register: [0.45, -0.35, -0.55, 0.4],
  shade: 0.34, warp: 0.03, noise: 2.4, coherent: 3.4, lost: 0.006, ghost: 0.72, fade: 2.4,
  marks: 'grid', expo: 4.48, fps: 10,
  fx: { gamma: 0.88, range: [0.07, 0.91], contrast: 1.38, lift: 0.04, ceil: 0.95, sat: 1.12, tint: [1.06, 0.97, 0.9],
    lineNoise: 1.6, streak: 4.5, streakLen: 28, jitter: 0.3, humMask: [0.25, 0.35, 0.45],
    raster: 0.08, band: 2.6, bandFreq: 64, dust: 0.38, errors: 0.0025, gridN: 11 },
};

// Vega 1 and 2 TVS, 1986: an early CCD at Halley; hot pixels, hum, glow from the readout corner.
// Sources: nssdc.gsfc.nasa.gov/planetary/image/veg1_t9140.gif; mentallandscape.com (Vega).
const VEGA: ProbeLook = {
  ...grey('vega', 'Vega TVS', 'ccd', [0.62, 0.3, 0.08]),
  lines: 512, bits: 8, gain: 1.45, shade: 0.28, warp: 0.01, noise: 6.8, coherent: 5.4, ghost: 0.15, fps: 8,
  lost: 0.008, fade: 0.3, expo: 1.8,
  fx: { gamma: 0.95, range: [0.12, 0.85], contrast: 1.72, lift: 0.09, ceil: 0.97, sat: 0, tint: [0.96, 1, 0.97],
    lineNoise: 2.4, streak: 8, streakLen: 24, jitter: 0.2, humMask: [0.4, 0.4, 0.4], square: 1,
    band: 4.2, bandFreq: 86, stripes: 0.09, stripeW: 8, stripeDir: 1, dust: 0.25,
    errors: 0.0035, hits: 0.025, hitLen: 5, hot: 0.0045, glow: 0.6, smear: 0.05 },
};

// NEAR Shoemaker MSI, 1996-2001: a CCD of tall pixels, 537 x 244; a hydrazine film fogged its lens.
// Sources: photojournal PIA02901, PIA02923; the MSI instrument papers (JHU APL).
const NEAR: ProbeLook = {
  ...grey('near', 'NEAR MSI', 'ccd', [0.68, 0.26, 0.06]),
  lines: 244, bits: 8, gain: 1.15, shade: 0.2, warp: 0.01, noise: 1.8, coherent: 0.4, ghost: 0.08, fps: 12,
  lost: 0.001, fade: 0.15, expo: 1,
  fx: { gamma: 0.5, range: [0.02, 0.94], contrast: 1.18, lift: 0.05, ceil: 0.92, sat: 0, tint: [0.98, 0.98, 0.99],
    lineNoise: 0.4, humMask: [0.1, 0.1, 0.1], square: 1, band: 0.5, bandFreq: 18, dust: 0.3,
    errors: 0.0005, hits: 0.018, hitLen: 6, hot: 0.0012, blocks: 4, aspect: 0.59, halo: 0.35 },
};

// Mars Global Surveyor MOC wide angle, 1997-2006: red and blue line scanners, fisheye; green is made.
// Sources: photojournal PIA02653, PIA03170; msss.com MOC wide-angle notes.
const MOC: ProbeLook = {
  id: 'moc', name: 'MGS MOC', kind: 'ccd',
  lines: 768, bits: 8, gain: 1.05,
  bands: [[0.95, 0.05, 0], [0.52, 0, 0.48], [0, 0.05, 0.95]],
  clear: [0.7, 0.05, 0.25],
  colour: 1, register: [0.6, 0.35, -0.6, -0.35],
  shade: 0.44, warp: 0.29, noise: 2.2, coherent: 0.8, lost: 0.003, ghost: 0, fade: 0.1,
  marks: 'none', expo: 0.8, fps: 15,
  // Each column is one detector of the line array: 1-pixel strips.
  fx: { gamma: 0.6, range: [0.03, 0.95], contrast: 1.35, lift: 0.02, ceil: 0.96, sat: 1.15, tint: [1.04, 0.98, 0.97],
    lineNoise: 1.4, streak: 2.5, streakLen: 20, jitter: 0.4, humMask: [0.1, 0.1, 0.15], band: 0.7, bandFreq: 24,
    stripes: 0.06, stripeW: 1, stripeDir: 1, dust: 0.15, wobble: 0.6,
    errors: 0.0008, hits: 0.008, hitLen: 4, hot: 0.0005, blocks: 8 },
};

// New Horizons LORRI, 2006-: a 1024 x 1024 CCD, 12 bits, no shutter: bright light smears down columns.
// Sources: pluto.jhuapl.edu/soc/lorri_about.html; the LORRI SOC ICD (pds-smallbodies).
const LORRI: ProbeLook = {
  ...grey('lorri', 'New Horizons LORRI', 'ccd', [0.42, 0.4, 0.18]),
  lines: 1024, bits: 12, gain: 1, shade: 0.06, warp: 0, noise: 0.9, coherent: 0.8, ghost: 0, fps: 15,
  lost: 0.0005, fade: 0.1, expo: 1,
  fx: { contrast: 1.15, sat: 0, tint: [0.99, 1, 1.01], lineNoise: 0.15, humMask: [0.05, 0.05, 0.05],
    band: 0.25, bandFreq: 40, stripes: 0.03, stripeW: 4, stripeDir: 1, dust: 0.08,
    hits: 0.045, hitLen: 9, hot: 0.0004, smear: 0.08, undershoot: 0.5 },
};

// DSCOVR EPIC, 2015-: a 2048 x 2048 CCD at L1; red, green and blue are shot tens of seconds apart.
// So moving cloud and limbs fringe in colour; still things do not.
// Sources: epic.gsfc.nasa.gov/about/epic; epic.gsfc.nasa.gov/galleries/2016/lunar_transit.
const EPIC: ProbeLook = {
  id: 'epic', name: 'DSCOVR EPIC', kind: 'ccd',
  lines: 1200, bits: 12, gain: 1.02,
  // 680 nm, 552 nm, 443 nm.
  bands: [[0.98, 0.02, 0], [0.01, 0.97, 0.02], [0, 0.02, 0.98]],
  clear: [0.25, 0.5, 0.25],
  colour: 1, register: [0, 0, 0, 0],
  shade: 0.04, warp: 0, noise: 0.45, coherent: 0, lost: 0, ghost: 0, fade: 0.1,
  marks: 'none', expo: 3, fps: 24,
  fx: { contrast: 1.08, lift: 0.01, ceil: 0.99, sat: 1.16, tint: [0.97, 1, 1.06], humMask: [0, 0, 0],
    dust: 0.05, hits: 0.003, hitLen: 3, hot: 0.0001, lag: 0.6 },
};

// In time order; the Settings list follows it.
export const PROBE_LOOKS: ProbeLook[] = [
  EXPLORER6, LUNA3, TIROS1, RANGER, ORBITER, MARINER4, ATS3, ZOND7, APOLLO, MARINER10, PIONEER,
  VIKING, VOYAGER, VEGA, GALILEO, NEAR, MOC, CASSINI, LORRI, EPIC, JUNOCAM,
];

/** One line for each look, for a list of cameras. */
export const PROBE_LOOK_TIPS: Readonly<Record<string, string>> = {
  explorer6: '1959: one photocell swept by the spin; the first picture of Earth from orbit.',
  luna3: '1959: film developed on board, read by a flying-spot scanner.',
  tiros1: '1960: a wide-angle vidicon of 500 lines, with five fiducials.',
  ranger: '1964 to 1965: slow-scan vidicons of 300 lines, as analogue video.',
  orbiter: '1966 to 1967: film developed on board and read in strips.',
  mariner4: '1965: a slow-scan vidicon, 200 by 200 pixels in 64 steps.',
  ats3: '1967: a spin-scan camera; the first colour picture of the whole Earth.',
  zond7: '1969: colour film, brought home and developed on Earth.',
  apollo: '1972: a hand camera on 70 mm colour film, flown home.',
  mariner10: '1973 to 1975: vidicons, with bit errors in the frames sent live.',
  pioneer: '1973 to 1974: one point detector, one line per roll; the lines bend.',
  viking: '1976 to 1980: vidicons with a grid of reseau dots.',
  voyager: 'Vidicons of 800 by 800 pixels; orange, green and violet make the colour.',
  vega: '1986: an early CCD with hot pixels, hum and glow from one corner.',
  galileo: '1995 to 2003: a CCD whose frames came down through block compression.',
  near: '1996 to 2001: a CCD of tall pixels behind a fogged lens.',
  moc: '1997 to 2006: red and blue line scanners behind a fisheye lens.',
  cassini: '2004 to 2017: a CCD with faint banding, hot pixels and dust rings.',
  lorri: 'From 2006: a CCD with no shutter, so bright light smears down its columns.',
  epic: 'From 2015: colours shot tens of seconds apart, so moving cloud fringes.',
  junocam: 'From 2016: colour strips built up on a spin, with seams between them.',
};

// The Dev rows' values: every part of a look, flat, by row id.
// probeFlat(look) fills them from a preset; probeUniforms reads them back.
export type ProbeKnobs = Record<string, number>;

// The numbers the shader takes.
export type ProbeNumbers = {
  lines: number; levels: number; gain: number; colour: number;
  bandR: Vec3; bandG: Vec3; bandB: Vec3; clear: Vec3;
  register: [number, number, number, number];
  shade: number; warp: number; noise: number; coherent: number;
  lost: number; ghost: number; fade: number; marks: number; markKind: number;
  expo: number; animate: number; fps: number;
  mix: number; frame: number;
  fx: ProbeFx;
};

// The mark kinds, in the shader's order.
const MARK_KINDS: ProbeLook['marks'][] = ['none', 'reseau', 'crosses', 'grid', 'tiros'];

// A preset as Dev row values. Faults are in %, as the rows show them.
export function probeFlat(l: ProbeLook): ProbeKnobs {
  const f = { ...FX0, ...l.fx };
  const [regRx, regRy, regBx, regBy] = l.register;
  return {
    mix: 1, frame: 0, fps: l.fps, animate: 0, expo: l.expo,
    lines: l.lines, bits: l.bits, gain: l.gain, colour: l.colour, regRx, regRy, regBx, regBy,
    shade: l.shade, warp: l.warp, noise: l.noise, coherent: l.coherent,
    humR: f.humMask[0], humG: f.humMask[1], humB: f.humMask[2],
    ghost: l.ghost, fade: l.fade, marks: l.marks === 'none' ? 0 : 1,
    gamma: f.gamma, rangeLo: f.range[0], rangeHi: f.range[1], contrast: f.contrast, lift: f.lift, ceil: f.ceil,
    sat: f.sat, tintR: f.tint[0], tintG: f.tint[1], tintB: f.tint[2],
    grain: f.grain, grainSize: f.grainSize, lineNoise: f.lineNoise, streak: f.streak, streakLen: f.streakLen, jitter: f.jitter,
    raster: f.raster, square: f.square, band: f.band, bandFreq: f.bandFreq,
    stripes: f.stripes, stripeW: f.stripeW, stripeDir: f.stripeDir, seam: f.seam, slip: f.slip,
    water: f.water, dust: f.dust, edge: f.edge, bend: f.bend, wobble: f.wobble,
    aspect: f.aspect, blur: f.blur, halo: f.halo, lag: f.lag, chroma: f.chroma, lineChroma: f.lineChroma,
    glow: f.glow, undershoot: f.undershoot, round: f.round, smear: f.smear, gridN: f.gridN,
    // Faults start off (Tom, 2026-12-06); the look keeps each camera's own.
    lost: 0, errors: 0, hits: 0, hitLen: f.hitLen, hot: f.hot * 100, blocks: f.blocks,
  };
}

// The look with the Dev row values in place: the frame on screen, as data.
export function probeApply(look: ProbeLook, o: ProbeKnobs): ProbeLook {
  const p = { ...probeFlat(look), ...o };
  const pct = (k: string) => p[k] / 100;
  const fx: ProbeFx = {
    gamma: p.gamma, range: [p.rangeLo, p.rangeHi], contrast: p.contrast, lift: p.lift, ceil: p.ceil,
    sat: p.sat, tint: [p.tintR, p.tintG, p.tintB],
    grain: p.grain, grainSize: p.grainSize, lineNoise: p.lineNoise, streak: p.streak, streakLen: p.streakLen, jitter: p.jitter,
    humMask: [p.humR, p.humG, p.humB], band: p.band, bandFreq: p.bandFreq, raster: p.raster, square: p.square,
    stripes: p.stripes, stripeW: p.stripeW, stripeDir: p.stripeDir, seam: p.seam, slip: p.slip,
    water: p.water, dust: p.dust, edge: p.edge, bend: p.bend, wobble: p.wobble,
    blocks: p.blocks, errors: pct('errors'), hits: pct('hits'), hitLen: p.hitLen, hot: pct('hot'),
    aspect: p.aspect, blur: p.blur, halo: p.halo, lag: p.lag, chroma: p.chroma, lineChroma: p.lineChroma,
    glow: p.glow, undershoot: p.undershoot, round: p.round, smear: p.smear, gridN: p.gridN,
  };
  return {
    ...look,
    lines: Math.round(p.lines), bits: Math.round(p.bits), gain: p.gain, colour: p.colour,
    register: [p.regRx, p.regRy, p.regBx, p.regBy],
    shade: p.shade, warp: p.warp, noise: p.noise, coherent: p.coherent, lost: pct('lost'),
    ghost: p.ghost, fade: p.fade, expo: p.expo, fps: p.fps, fx,
  };
}

export function probeUniforms(look: ProbeLook, o: ProbeKnobs): ProbeNumbers {
  const l = probeApply(look, o);
  const p = { ...probeFlat(look), ...o };
  return {
    lines: Math.max(8, l.lines),
    // 0 levels: an analogue signal, no steps.
    levels: l.bits > 0 ? 2 ** l.bits - 1 : 0,
    gain: l.gain, colour: l.colour,
    bandR: l.bands[0], bandG: l.bands[1], bandB: l.bands[2], clear: l.clear,
    register: l.register,
    shade: l.shade, warp: l.warp, noise: l.noise, coherent: l.coherent,
    lost: l.lost, ghost: l.ghost, fade: l.fade,
    marks: p.marks,
    markKind: MARK_KINDS.indexOf(l.marks),
    expo: l.expo, animate: p.animate, fps: Math.max(1, l.fps),
    mix: p.mix, frame: p.frame,
    fx: { ...FX0, ...l.fx },
  };
}

export const probeLook = (id: string): ProbeLook | undefined => PROBE_LOOKS.find(l => l.id === id);

// The Dev export: the rows' values, and the look they make, ready to paste as a preset.
export function probeExport(look: ProbeLook, o: ProbeKnobs) {
  const r = (v: number) => Math.round(v * 1e5) / 1e5;
  const rr = (v: unknown): unknown => (typeof v === 'number' ? r(v) : Array.isArray(v) ? v.map(rr) : v);
  const l = probeApply(look, o);
  const fx = Object.fromEntries(Object.entries(l.fx ?? {})
    .filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(FX0[k as keyof ProbeFx]))
    .map(([k, v]) => [k, rr(v)]));
  const folded = Object.fromEntries(Object.entries({ ...l, fx }).map(([k, v]) => [k, k === 'fx' ? v : rr(v)]));
  const rows = Object.fromEntries(Object.entries({ ...probeFlat(look), ...o }).map(([k, v]) => [k, r(v)]));
  return { camera: look.id, rows, look: folded };
}

// Wavelength filters (Tom, 2026-12-06): one band in front of the sensor.
// The frame holds three broad bins: red near 610, green 545, blue 465 nm.
// A band weighs the bins in linear light; weights below 0 reach past them.
// UV and violet take no weight below 0: it blacks out warm worlds.
// Curve above 1 darkens mid tones: a methane band keeps only high cloud.
// Hue is the band's own colour, for Tint only; a probe sent grey.
// A composite puts three bands into red, green and blue: m, one row each.
type V3or1 = number | Vec3;
export type ProbeBand = {
  id: string; name: string; hue: Vec3;
  // One band: w. A composite: m, the weights for red, green and blue out.
  w?: Vec3; m?: [Vec3, Vec3, Vec3];
  gain: V3or1; curve: V3or1;
  // Saturation after the bands; 1 keeps it.
  sat?: number;
  // A disc band: the toy's mask parts the globe from space.
  disc?: BandDisc;
};
// glow: the disc's own light, lit or not. space: the level off the disc.
// halo and reach: light past the limb, reach in frame heights.
// flat: the signal from the colour, not the light. invert: dark shows bright.
export type BandDisc = { glow: number; space: number; halo: number; reach: number; flat: number; invert: number };

// The single bands, as weights on the frame's bins.
const B = {
  uv: [0, 0.15, 0.85] as Vec3, orange: [0.75, 0.25, 0] as Vec3, red: [1, 0, 0] as Vec3, green: [0.1, 0.85, 0.05] as Vec3,
  halpha: [1.05, -0.1, 0.05] as Vec3, nir: [0.9, 0.5, -0.4] as Vec3, ch4m: [0.95, 0.05, 0] as Vec3, ch4s: [1.1, -0.1, 0] as Vec3,
};
const LUM: Vec3 = [0.2126, 0.7152, 0.0722];
const k = (v: Vec3, f: number): Vec3 => [v[0] * f, v[1] * f, v[2] * f];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const PROBE_BANDS: ProbeBand[] = [
  { id: 'clear', name: 'Clear', w: [0.2126, 0.7152, 0.0722], gain: 1, curve: 1, hue: [1, 1, 1] },
  { id: 'uv', name: 'UV 350 nm', w: B.uv, gain: 1.1, curve: 1.5, hue: [0.55, 0.35, 1] },
  { id: 'violet', name: 'Violet 410 nm', w: [0, 0.05, 0.95], gain: 1, curve: 1.15, hue: [0.6, 0.4, 1] },
  { id: 'blue', name: 'Blue 450 nm', w: [0, 0.1, 0.9], gain: 1, curve: 1, hue: [0.3, 0.5, 1] },
  { id: 'green', name: 'Green 550 nm', w: B.green, gain: 1, curve: 1, hue: [0.4, 1, 0.4] },
  // Sodium D, 589 nm: Io's sodium cloud, Mercury's tail.
  { id: 'sodium', name: 'Sodium D 589 nm', w: [0.6, 0.4, 0], gain: 1.05, curve: 1, hue: [1, 0.8, 0.2] },
  { id: 'orange', name: 'Orange 615 nm', w: B.orange, gain: 1, curve: 1, hue: [1, 0.6, 0.2] },
  { id: 'red', name: 'Red 650 nm', w: B.red, gain: 1, curve: 1, hue: [1, 0.25, 0.2] },
  { id: 'halpha', name: 'H-alpha 656 nm', w: B.halpha, gain: 1, curve: 1.25, hue: [1, 0.15, 0.2] },
  { id: 'ch4w', name: 'Methane 619 nm', w: [0.85, 0.15, 0], gain: 0.9, curve: 1.25, hue: [1, 0.55, 0.25] },
  { id: 'ch4m', name: 'Methane 727 nm', w: B.ch4m, gain: 0.75, curve: 1.6, hue: [0.9, 0.2, 0.2] },
  { id: 'ch4s', name: 'Methane 889 nm', w: B.ch4s, gain: 0.5, curve: 2.4, hue: [0.8, 0.15, 0.3] },
  // Plants shine and water goes black in the near infrared.
  { id: 'nir', name: 'Near IR 750 to 1000 nm', w: B.nir, gain: 1, curve: 1, hue: [0.85, 0.2, 0.35] },
  // Composites. Colour infrared (Landsat): near IR, red, green.
  { id: 'cir', name: 'Colour infrared', m: [B.nir, B.red, B.green], gain: 1, curve: 1, sat: 1.1, hue: [1, 1, 1] },
  // Cassini and JunoCam: the continuum, then the medium and strong methane bands.
  { id: 'ch4rgb', name: 'Methane composite', m: [[1, 0.1, 0], B.ch4m, B.ch4s], gain: [1, 0.85, 0.7], curve: [1, 1.6, 2.4], sat: 1.2, hue: [1, 1, 1] },
  // Hubble palette: sulphur in red, hydrogen in green, oxygen in blue.
  { id: 'sho', name: 'Hubble palette', m: [[0.8, 0, 0], B.halpha, [0, 0.6, 0.5]], gain: [0.85, 1, 1.25], curve: [1.3, 1, 1], sat: 1.3, hue: [1, 1, 1] },
  // Cassini and Juno releases: true hues, each band stretched.
  { id: 'enhanced', name: 'Enhanced colour', m: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], gain: 1.15, curve: 1.15, sat: 1.9, hue: [1, 1, 1] },
  // Mariner 10 and Pioneer Venus releases: orange and UV, blue-white.
  { id: 'uvfalse', name: 'UV false colour', m: [add(k(B.orange, 0.35), k(B.uv, 0.45)), k(B.uv, 0.9), k(B.uv, 1.15)], gain: 1.1, curve: 1.5, hue: [1, 1, 1] },
  // Disc bands: they need the toy's mask; without it they show plain.
  // Lyman-alpha, 121.6 nm: the hydrogen corona glows round the globe.
  { id: 'lya', name: 'Lyman-alpha 121.6 nm', w: LUM, gain: 0.6, curve: 0.6, hue: [0.6, 0.45, 1],
    disc: { glow: 0.1, space: 0.02, halo: 0.9, reach: 0.18, flat: 0, invert: 0 } },
  // Thermal IR, 10 µm, weather satellite style: cold cloud tops show white.
  { id: 'thermal', name: 'Thermal IR 10 µm', w: LUM, gain: 1, curve: 3, hue: [1, 0.5, 0.2],
    disc: { glow: 0.08, space: 0, halo: 0, reach: 0.1, flat: 0.85, invert: 0 } },
  // 5 µm: heat from deep down shines through thin cloud, as Jupiter's hot spots.
  { id: 'hot5', name: '5 µm hot spots', w: LUM, gain: 1.3, curve: 2, hue: [1, 0.35, 0.1],
    disc: { glow: 0.04, space: 0, halo: 0, reach: 0.1, flat: 1, invert: 1 } },
  // Radar, 12.6 cm, as Magellan: a world with a radar map shows it.
  { id: 'radar', name: 'Radar 12.6 cm', w: LUM, gain: 1, curve: 1, hue: [0.8, 0.85, 0.9],
    disc: { glow: 0, space: 0, halo: 0, reach: 0.1, flat: 0, invert: 0 } },
];

export type BandNumbers = { m: [Vec3, Vec3, Vec3]; gain: Vec3; curve: Vec3; sat: number; hue: Vec3; tint: number; disc: number } & BandDisc;

export const probeBand = (id: string): ProbeBand | undefined => PROBE_BANDS.find(b => b.id === id);

const NO_DISC: BandDisc = { glow: 0, space: 0, halo: 0, reach: 0.1, flat: 0, invert: 0 };
const v3 = (v: V3or1): Vec3 => (typeof v === 'number' ? [v, v, v] : v);
/** One line for each band, for a list of filters. */
export const PROBE_BAND_TIPS: Readonly<Record<string, string>> = {
  clear: 'All visible light, in grey.',
  uv: 'Ultraviolet, short of the visible.',
  violet: 'The violet end of the visible.',
  blue: 'Blue light.',
  green: 'Green light.',
  sodium: 'Sodium\u2019s yellow line, as in Io\u2019s sodium cloud.',
  orange: 'Orange light.',
  red: 'Red light.',
  halpha: 'Hydrogen\u2019s red line.',
  ch4w: 'The weak methane band.',
  ch4m: 'The medium methane band: mid tones darken.',
  ch4s: 'The strong methane band: only high cloud stays bright.',
  nir: 'Near infrared: plants shine and water goes black.',
  cir: 'Near infrared, red and green as red, green and blue.',
  ch4rgb: 'The continuum and two methane bands as red, green and blue.',
  sho: 'Sulphur in red, hydrogen in green, oxygen in blue.',
  enhanced: 'True hues, each band stretched.',
  uvfalse: 'Orange and ultraviolet as a blue-white picture.',
  lya: 'Far ultraviolet: the hydrogen corona glows round the globe.',
  thermal: 'Heat, weather satellite style: cold cloud tops show white.',
  hot5: 'Heat from deep down shines through thin cloud.',
  radar: 'Radar: a world with a radar map shows it.',
};

// A band as Dev row values: the weights for red, green and blue out.
export function bandFlat(b: ProbeBand): ProbeKnobs {
  const [r, g, bl] = b.m ?? [b.w!, b.w!, b.w!];
  const gn = v3(b.gain), cv = v3(b.curve), d = b.disc ?? NO_DISC;
  return {
    rR: r[0], rG: r[1], rB: r[2], gR: g[0], gG: g[1], gB: g[2], bR: bl[0], bG: bl[1], bB: bl[2],
    gainR: gn[0], gainG: gn[1], gainB: gn[2], curveR: cv[0], curveG: cv[1], curveB: cv[2],
    sat: b.sat ?? 1, tint: 0,
    disc: b.disc ? 1 : 0, glow: d.glow, space: d.space, halo: d.halo, reach: d.reach, flat: d.flat, invert: d.invert,
  };
}

export function bandUniforms(b: ProbeBand, o: ProbeKnobs): BandNumbers {
  const p = { ...bandFlat(b), ...o };
  const c = (v: number) => Math.max(0.05, v);
  return {
    m: [[p.rR, p.rG, p.rB], [p.gR, p.gG, p.gB], [p.bR, p.bG, p.bB]],
    gain: [p.gainR, p.gainG, p.gainB], curve: [c(p.curveR), c(p.curveG), c(p.curveB)],
    sat: p.sat, hue: b.hue, tint: p.tint,
    disc: p.disc, glow: p.glow, space: p.space, halo: p.halo, reach: Math.max(0.01, p.reach), flat: p.flat, invert: p.invert,
  };
}
