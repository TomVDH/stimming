// The spacecraft camera's fronts: the Dev rows of probecam.ts, and no renderer.
// A toy takes a front for each part; PROBECAM_FX is them all, for the card.
// The filter has a sat, a glow and a halo of its own: the card keys its rows band.<row>.
import type { FxSpec } from './fx-spec.js';

// Each row is a value of the look, not a scale. The defaults are Voyager ISS's.
const P = { mix: 1, frame: 0, fps: 18, animate: 0, expo: 0.5, lines: 800, bits: 8, gain: 1.45, colour: 1, regRx: 1.4, regRy: 0.6, regBx: -1.1, regBy: -0.8, shade: 0.14, warp: 0.012, noise: 1.4, coherent: 0.8, humR: 1, humG: 1, humB: 1, ghost: 0.35, fade: 0.6, marks: 1, gridN: 11, aspect: 1, blur: 0, halo: 0, lag: 0, glow: 0, round: 0 };
export const PROBE_FX = {
  id: 'probe', group: 'Spacecraft camera', defaults: P,
  units: { fps: [1, ' fps', 0], expo: [1, ' s', 2], fade: [1, ' s', 2], regRx: [1, ' px', 2], regRy: [1, ' px', 2], regBx: [1, ' px', 2], regBy: [1, ' px', 2], blur: [1, ' px', 2] },
  rows: [
    ['mix', 'Effect mix', 0, 1, 0.01, P.mix, '0 is the clean frame.'],
    ['frame', 'Square frame', 0, 1, 1, P.frame, 'The camera\u2019s square frame, or the whole view.'],
    ['fps', 'Frame rate', 1, 60, 1, P.fps, 'Frames a second.'],
    ['animate', 'Animate', 0, 1, 1, P.animate, 'Gives noise, faults and hits a new draw each exposure.'],
    ['expo', 'Exposure', 0.05, 5, 0.01, P.expo, 'The time between exposures, with Animate on.'],
    ['lines', 'Lines', 50, 1200, 1, P.lines, 'Lines across the square frame.'],
    ['bits', 'Bits', 0, 12, 1, P.bits, 'Bits per pixel. 0 is an analogue signal.'],
    ['gain', 'Gain', 0.2, 4, 0.01, P.gain, 'Light before the curve.'],
    ['colour', 'Colour', 0, 1, 0.01, P.colour, '0 is the clear filter in grey.'],
    ['regRx', 'Red offset x', -4, 4, 0.05, P.regRx, 'The red frame\u2019s shift along x.'],
    ['regRy', 'Red offset y', -4, 4, 0.05, P.regRy, 'The red frame\u2019s shift along y.'],
    ['regBx', 'Blue offset x', -4, 4, 0.05, P.regBx, 'The blue frame\u2019s shift along x.'],
    ['regBy', 'Blue offset y', -4, 4, 0.05, P.regBy, 'The blue frame\u2019s shift along y.'],
    ['shade', 'Vignette', 0, 1, 0.01, P.shade, 'How much the corners darken.'],
    ['warp', 'Barrel distortion', -0.2, 0.3, 0.001, P.warp, 'Barrel distortion at the edge.'],
    ['noise', 'Noise', 0, 10, 0.05, P.noise, 'Random noise, in counts.'],
    ['coherent', 'Coherent noise', 0, 6, 0.05, P.coherent, 'Coherent noise from the electronics, in counts.'],
    ['humR', 'Coherent, red', 0, 1, 0.01, P.humR, 'How much hum reaches the red.'],
    ['humG', 'Coherent, green', 0, 1, 0.01, P.humG, 'How much hum reaches the green.'],
    ['humB', 'Coherent, blue', 0, 1, 0.01, P.humB, 'How much hum reaches the blue.'],
    ['ghost', 'Residual image', 0, 1.5, 0.01, P.ghost, 'The residual image of bright areas.'],
    ['fade', 'Residual decay', 0.05, 3, 0.01, P.fade, 'How long the residual image takes to fade.'],
    ['marks', 'Reseau marks', 0, 1, 0.01, P.marks, 'The camera\u2019s marks: reseau dots, crosses, a dot grid or fiducials.'],
    ['gridN', 'Reseau grid', 2, 24, 1, P.gridN, 'Dots per side of a reseau grid.'],
    ['aspect', 'Pixel aspect', 0.2, 4, 0.01, P.aspect, 'A pixel\u2019s width over its height.'],
    ['blur', 'Blur', 0, 6, 0.05, P.blur, 'Soft optics or a wide scan spot.'],
    ['halo', 'Lens scatter', 0, 1, 0.01, P.halo, 'Wide scatter from a fogged or dirty lens.'],
    ['lag', 'Colour-frame lag', 0, 1, 0.01, P.lag, 'Red from the frame before: moving things fringe in colour.'],
    ['glow', 'Amp glow', 0, 2, 0.01, P.glow, 'Dark current that rises toward the readout corner.'],
    ['round', 'Round mask', 0, 1, 0.01, P.round, 'Dark round corners, as a kinescope print.'],
  ],
} as const satisfies FxSpec;

const T = { gamma: 1, rangeLo: 0, rangeHi: 1, contrast: 1, lift: 0, ceil: 1, sat: 1, tintR: 1, tintG: 1, tintB: 1 };
export const PROBETONE_FX = {
  id: 'probeTone', group: 'Spacecraft camera: tone', defaults: T,
  rows: [
    ['gamma', 'Gamma', 0.3, 2, 0.01, T.gamma, 'The response before the steps. 0.5 is a square-root table.'],
    ['rangeLo', 'Range low', 0, 1, 0.01, T.rangeLo, 'The scene\u2019s black in the signal range.'],
    ['rangeHi', 'Range high', 0, 1, 0.01, T.rangeHi, 'The scene\u2019s white in the signal range. A narrow range uses few steps.'],
    ['contrast', 'Contrast', 0.3, 2.5, 0.01, T.contrast, 'The ground\u2019s stretch round the middle.'],
    ['lift', 'Black point', 0, 0.3, 0.005, T.lift, 'The print\u2019s black point.'],
    ['ceil', 'White point', 0.5, 1, 0.005, T.ceil, 'The print\u2019s white point.'],
    ['sat', 'Saturation', 0, 2.5, 0.01, T.sat, 'Colour after the stretch.'],
    ['tintR', 'Tint red', 0.6, 1.2, 0.005, T.tintR, 'The print\u2019s red.'],
    ['tintG', 'Tint green', 0.6, 1.2, 0.005, T.tintG, 'The print\u2019s green.'],
    ['tintB', 'Tint blue', 0.6, 1.2, 0.005, T.tintB, 'The print\u2019s blue.'],
  ],
} as const satisfies FxSpec;

const F = { grain: 0, grainSize: 1, chroma: 0, lineNoise: 0, lineChroma: 0, streak: 0, streakLen: 24, jitter: 0, raster: 0, square: 0, band: 0, bandFreq: 0, stripes: 0, stripeW: 32, stripeDir: 0, seam: 0, slip: 0, water: 0, dust: 0, edge: 0, bend: 0, wobble: 0 };
export const PROBEFILM_FX = {
  id: 'probeFilm', group: 'Spacecraft camera: film and scan', defaults: F,
  units: { grainSize: [1, ' px', 2], jitter: [1, ' px', 2], slip: [1, ' px', 2], wobble: [1, ' px', 2], streakLen: [1, ' px', 0], stripeW: [1, ' px', 0] },
  rows: [
    ['grain', 'Grain', 0, 20, 0.1, F.grain, 'Film grain, in counts.'],
    ['grainSize', 'Grain size', 1, 4, 0.05, F.grainSize, 'The size of the grain clumps.'],
    ['chroma', 'Chroma grain', 0, 1, 0.01, F.chroma, 'Each dye layer\u2019s own grain, as colour film.'],
    ['lineNoise', 'Line gain noise', 0, 10, 0.05, F.lineNoise, 'Each scan line\u2019s gain jitter, in counts.'],
    ['lineChroma', 'Line chroma noise', 0, 1, 0.01, F.lineChroma, 'Line gain per colour: a line flashes in one colour.'],
    ['streak', 'Streaks', 0, 30, 0.1, F.streak, 'Short bright streaks along lines, in counts.'],
    ['streakLen', 'Streak length', 4, 120, 1, F.streakLen, 'How long a streak runs.'],
    ['jitter', 'Line jitter', 0, 3, 0.01, F.jitter, 'Each line\u2019s start shift.'],
    ['raster', 'Raster lines', 0, 1, 0.01, F.raster, 'Dark gaps between TV lines.'],
    ['square', 'Pixel grid', 0, 1, 1, F.square, 'Shows each sensor pixel as a flat square.'],
    ['band', 'Banding', 0, 6, 0.05, F.band, 'Horizontal bands, in counts.'],
    ['bandFreq', 'Band count', 0, 120, 1, F.bandFreq, 'Bands per frame height.'],
    ['stripes', 'Strip gain step', 0, 0.3, 0.005, F.stripes, 'The gain step between strips.'],
    ['stripeW', 'Strip width', 1, 200, 1, F.stripeW, 'How wide one strip is.'],
    ['stripeDir', 'Strip axis', 0, 1, 1, F.stripeDir, 'The way the strips run.'],
    ['seam', 'Strip seams', -0.5, 0.5, 0.01, F.seam, 'The seam line\u2019s light. Below 0 is dark.'],
    ['slip', 'Strip colour offset', 0, 4, 0.05, F.slip, 'Each strip\u2019s colour shift.'],
    ['water', 'Process stains', 0, 1, 0.01, F.water, 'Stains from the film\u2019s processing.'],
    ['dust', 'Dust', 0, 2, 0.01, F.dust, 'Soft dark rings from dust on the optics.'],
    ['edge', 'Edge data', 0, 1, 0.01, F.edge, 'The film\u2019s grey bar and sync dashes.'],
    ['bend', 'Spin-scan bow', -0.2, 0.2, 0.005, F.bend, 'Spin scan: lines bend toward the sides.'],
    ['wobble', 'Spin-scan jitter', 0, 6, 0.05, F.wobble, 'Spin scan: each line shifts.'],
  ],
} as const satisfies FxSpec;

// Faults start off (Tom, 2026-12-06): each preset fills these with 0.
const X = { lost: 0, errors: 0, hits: 0, hitLen: 6, hot: 0, smear: 0, undershoot: 0, blocks: 0 };
export const PROBEFAULTS_FX = {
  id: 'probeFaults', group: 'Spacecraft camera: faults', defaults: X,
  units: { lost: [1, ' %', 2], errors: [1, ' %', 2], hits: [1, ' %', 2], hot: [1, ' %', 3], hitLen: [1, ' px', 0] },
  rows: [
    ['lost', 'Lost lines', 0, 5, 0.01, X.lost, 'The share of lines with a zero-filled segment; Voyager\u2019s own is 0.4.'],
    ['errors', 'Bit errors', 0, 2, 0.01, X.errors, 'The share of flipped pixels; Mariner 10\u2019s own is 0.4.'],
    ['hits', 'Cosmic rays', 0, 20, 0.1, X.hits, 'The share of 16-pixel cells with a cosmic-ray streak; Cassini\u2019s own is 3.'],
    ['hitLen', 'Ray length', 1, 20, 0.5, X.hitLen, 'How long a ray\u2019s streak runs.'],
    ['hot', 'Hot pixels', 0, 0.5, 0.005, X.hot, 'The share of pixels that stay bright.'],
    ['smear', 'Readout smear', 0, 0.5, 0.005, X.smear, 'Readout smear: bright light runs down its column.'],
    ['undershoot', 'Undershoot', 0, 2, 0.01, X.undershoot, 'A dark tail after bright edges, along the line.'],
    ['blocks', 'Block compression', 0, 60, 0.5, X.blocks, 'Block compression: the step on each 8 x 8 block\u2019s detail, in counts.'],
  ],
} as const satisfies FxSpec;

const B = { rR: 0, rG: 0, rB: 0, gR: 0, gG: 0, gB: 0, bR: 0, bG: 0, bB: 0, gainR: 1, gainG: 1, gainB: 1, curveR: 1, curveG: 1, curveB: 1, sat: 1, tint: 0, disc: 0, glow: 0, space: 0, halo: 0, reach: 0.1, flat: 0, invert: 0 };
export const PROBEBAND_FX = {
  id: 'probeBand', group: 'Spacecraft camera: filter', defaults: B,
  rows: [
    ['rR', 'Red from red', -1, 2, 0.01, B.rR, 'How much of the frame\u2019s red goes into the red out.'],
    ['rG', 'Red from green', -1, 2, 0.01, B.rG, 'How much of the frame\u2019s green goes into the red out.'],
    ['rB', 'Red from blue', -1, 2, 0.01, B.rB, 'How much of the frame\u2019s blue goes into the red out.'],
    ['gR', 'Green from red', -1, 2, 0.01, B.gR, 'How much of the frame\u2019s red goes into the green out.'],
    ['gG', 'Green from green', -1, 2, 0.01, B.gG, 'How much of the frame\u2019s green goes into the green out.'],
    ['gB', 'Green from blue', -1, 2, 0.01, B.gB, 'How much of the frame\u2019s blue goes into the green out.'],
    ['bR', 'Blue from red', -1, 2, 0.01, B.bR, 'How much of the frame\u2019s red goes into the blue out.'],
    ['bG', 'Blue from green', -1, 2, 0.01, B.bG, 'How much of the frame\u2019s green goes into the blue out.'],
    ['bB', 'Blue from blue', -1, 2, 0.01, B.bB, 'How much of the frame\u2019s blue goes into the blue out.'],
    ['gainR', 'Gain red', 0.1, 3, 0.01, B.gainR, 'The red out\u2019s light.'],
    ['gainG', 'Gain green', 0.1, 3, 0.01, B.gainG, 'The green out\u2019s light.'],
    ['gainB', 'Gain blue', 0.1, 3, 0.01, B.gainB, 'The blue out\u2019s light.'],
    ['curveR', 'Curve red', 0.3, 4, 0.01, B.curveR, 'Above 1 darkens mid tones: a methane band keeps only high cloud.'],
    ['curveG', 'Curve green', 0.3, 4, 0.01, B.curveG, 'Above 1 darkens mid tones: a methane band keeps only high cloud.'],
    ['curveB', 'Curve blue', 0.3, 4, 0.01, B.curveB, 'Above 1 darkens mid tones: a methane band keeps only high cloud.'],
    ['sat', 'Saturation', 0, 3, 0.01, B.sat, 'Colour after the bands. A single band has none.'],
    ['tint', 'Tint', 0, 1, 0.01, B.tint, '0 is grey, as a probe sent it; 1 is the band\u2019s own colour.'],
    ['disc', 'Disc mask', 0, 1, 0.01, B.disc, 'How much the toy\u2019s mask parts the globe from space.'],
    ['glow', 'Disc glow', 0, 1, 0.01, B.glow, 'The globe\u2019s own light, on the day and the night side.'],
    ['space', 'Space level', 0, 1, 0.01, B.space, 'The level of space off the globe.'],
    ['halo', 'Corona', 0, 2, 0.01, B.halo, 'Light past the limb, as a hydrogen corona.'],
    ['reach', 'Corona radius', 0.01, 0.5, 0.01, B.reach, 'How far the halo reaches, in frame heights.'],
    ['flat', 'Albedo only', 0, 1, 0.01, B.flat, 'Reads the colour, not the light: white cloud is bright.'],
    ['invert', 'Invert', 0, 1, 0.01, B.invert, 'Dark shows bright, as heat through thin cloud.'],
  ],
} as const satisfies FxSpec;

const ON = ['Off', 'On'];
/** A filter key as the card holds it. */
export const bandKey = <K extends string>(k: K) => `band.${k}` as const;
export const PROBECAM_FX: FxSpec = {
  id: 'probecam', role: 'pass', group: 'Spacecraft camera',
  units: { ...PROBE_FX.units, ...PROBEFILM_FX.units, ...PROBEFAULTS_FX.units },
  defaults: { ...P, ...T, ...F, ...X, ...Object.fromEntries(Object.entries(B).map(([k, x]) => [bandKey(k), x])) },
  // A clean, sharp frame in colour; the filter passes each colour as it is.
  neutral: {
    bits: 0, gain: 1, regRx: 0, regRy: 0, regBx: 0, regBy: 0, shade: 0, warp: 0, noise: 0, coherent: 0, ghost: 0, marks: 0,
    'band.rR': 1, 'band.gG': 1, 'band.bB': 1,
  },
  rows: [
    ...PROBE_FX.rows, ...PROBETONE_FX.rows, ...PROBEFILM_FX.rows, ...PROBEFAULTS_FX.rows,
    ...PROBEBAND_FX.rows.map(([k, ...r]) => [bandKey(k), ...r] as const),
  ],
  sections: [
    ['Camera', ['mix', 'frame', 'round', 'fps', 'animate', 'expo']],
    ['Sensor', ['lines', 'bits', 'gain', 'colour', 'aspect', 'square']],
    ['Optics', ['blur', 'halo', 'shade', 'warp', 'marks', 'gridN']],
    ['Colour frames', ['regRx', 'regRy', 'regBx', 'regBy', 'lag']],
    ['Tone', ['gamma', 'rangeLo', 'rangeHi', 'contrast', 'lift', 'ceil', 'sat', 'tintR', 'tintG', 'tintB']],
    ['Noise', ['noise', 'coherent', 'humR', 'humG', 'humB', 'glow', 'ghost', 'fade']],
    ['Film', ['grain', 'grainSize', 'chroma', 'water', 'dust', 'edge']],
    ['Scan', ['lineNoise', 'lineChroma', 'streak', 'streakLen', 'jitter', 'raster', 'band', 'bandFreq', 'bend', 'wobble']],
    ['Strips', ['stripes', 'stripeW', 'stripeDir', 'seam', 'slip']],
    ['Faults', ['lost', 'errors', 'hits', 'hitLen', 'hot', 'smear', 'undershoot', 'blocks']],
    ['Filter mix', ['band.rR', 'band.rG', 'band.rB', 'band.gR', 'band.gG', 'band.gB', 'band.bR', 'band.bG', 'band.bB']],
    ['Filter tone', ['band.gainR', 'band.gainG', 'band.gainB', 'band.curveR', 'band.curveG', 'band.curveB', 'band.sat', 'band.tint', 'band.invert', 'band.flat']],
    ['Filter globe', ['band.disc', 'band.glow', 'band.space', 'band.halo', 'band.reach']],
  ],
  names: { frame: ['Full view', 'Square'], animate: ON, square: ON, stripeDir: ['Rows', 'Columns'] },
  nameTips: { frame: ['The picture fills the view.', 'The camera\u2019s square frame.'], animate: ['One still draw.', 'A new draw each exposure.'], square: ['Pixels blend.', 'Each pixel is a flat square.'], stripeDir: ['Strips run as rows.', 'Strips run as columns.'] },
};
/** The print's level for one light level, with the tone rows applied: the camera's own steps and curve. */
export function probeTone(x: number, v: Record<string, number>): number {
  const c = (y: number) => Math.min(1, Math.max(0, y)), wide = v.rangeHi - v.rangeLo, n = v.bits > 0 ? 2 ** Math.round(v.bits) - 1 : 0;
  const q = c(c(x * v.gain) ** v.gamma) * wide + v.rangeLo, s = n ? Math.floor(q * n + 0.5) / n : q;
  return c(((s - v.rangeLo) / Math.max(wide, 0.001) - 0.5) * v.contrast + 0.5) * (v.ceil - v.lift) + v.lift;
}
