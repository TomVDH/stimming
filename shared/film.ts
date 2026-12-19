// Film: how a camera takes each frame, and what the film or the sensor adds.
// This file holds the front (FILM_FX), the maths and no renderer.
// film-tsl.ts draws it on WebGPURenderer. film-gl.ts draws it on raw WebGL2.
// Star Chart's Cinema is the source: 30 fps, blend 0.15, shutter 0.55.
//
// The knobs stand in three groups:
//   look     the frame rate, the frame blend and the shutter (FilmLook)
//   finish   Star Chart's grain, colour split, halation, lens dirt and roll-off (FinishMul)
//   medium   the stock or the sensor, and the gate it runs through (FilmMedium); all off at stock 0
//
// Use:
//   const look = filmLook({ shutter: 0.4 });
//   const clock = filmClock(look.fps);
//   if (clock.due(now)) draw();   // filmDue still works, but it drifts
import type { FxSpec } from './fx-spec.js';

/** One Film look. */
export type FilmLook = {
  /** Frames a second the toy draws. */
  fps: number;
  /** Share of the last frame kept in the new one, 0 to 0.9. */
  blend: number;
  /** Share of each pixel's move over one frame that the blur spans, 0 to 1.5. */
  shutter: number;
};

/** Star Chart's Cinema values, which Planetarium ships. */
export const FILM: Readonly<FilmLook> = { fps: 30, blend: 0.15, shutter: 0.55 };

/** The film finish: Star Chart's final pass, as Planetarium ports it (stimming-flmf). */
export const FINISH = {
  /** Film grain: Star Chart's 0.018, times 0.9 in its final pass. */
  grain: 0.018 * 0.9,
  /** A new frame of grain this many times a second. */
  grainFps: 24,
  /** Colour split: 0.0025 of the frame per half frame; blue goes 1.4 times as far as red. */
  split: 0.0025,
  /** Halation: its tint and strength. */
  halTint: [1, 0.42, 0.12] as const,
  hal: 0.45,
  /** Lens dirt: film 0.35, times 0.35 in the final pass. */
  dirt: 0.35 * 0.35,
  /** The light on the glass falls over this share of the frame height from the source. */
  dirtFall: 0.12,
  /** Highlight roll-off toward a warm white. */
  roll: 0.35,
  /** Share of the frame height the halation's blur reaches (WebGL2 reads the frame's mips). */
  halReach: 0.02,
  /** Blurred luminance below this gives no halation; above it, times halGain. */
  halKnee: 0.6,
  halGain: 5,
} as const;

/** One toy's finish amounts: each 1 at Star Chart's look and 0 off. */
export type FinishMul = { grain: number; split: number; hal: number; dirt: number; roll: number };

/** The range of each amount, low then high. */
export const FINISH_RANGE: readonly [number, number] = [0, 4];

/** Fills the missing amounts with 1 and clamps each to FINISH_RANGE. */
export function finishMul(o: Partial<FinishMul> = {}): FinishMul {
  const v = (x: number | undefined) => Math.min(FINISH_RANGE[1], Math.max(FINISH_RANGE[0], Number.isFinite(x) ? (x as number) : 1));
  return { grain: v(o.grain), split: v(o.split), hal: v(o.hal), dirt: v(o.dirt), roll: v(o.roll) };
}

/** What a stock or a sensor does to the picture. */
export type FilmTraits = {
  /** Colour and contrast, each 1 as shot, and the cast. */
  sat: number; con: number; cast: readonly [number, number, number];
  /** Each scales the knob of its name; 0 turns it off. */
  grain: number; hal: number; noise: number; smear: number;
  /** Scales the light level that halation starts at: lower gives wider rims. */
  knee: number;
  /** 1 keeps the grain to the mid-tones. */
  mid: number;
  /** 1 for film, which runs through a gate: it keeps weave and flicker. */
  gate: number;
  /** 1 for a sensor that reads row after row: it keeps the rolling shutter. */
  scan: number;
  /** Faint row banding, as a share of the noise. */
  band: number;
};
const film = (o: Partial<FilmTraits>): FilmTraits => ({ sat: 1, con: 1, cast: [1, 1, 1], grain: 1, hal: 1, knee: 1, noise: 0, smear: 0, mid: 1, gate: 1, scan: 0, band: 0, ...o });
const sensor = (o: Partial<FilmTraits>): FilmTraits => film({ grain: 0, hal: 0, noise: 1, mid: 0, gate: 0, ...o });

/** The stocks and sensors. The stock knob holds a place in this list. */
export const FILM_STOCKS: readonly { name: string; hint: string; traits: FilmTraits }[] = [
  { name: 'None', hint: 'The toy\u2019s own colour.', traits: film({ mid: 0 }) },
  { name: 'Negative', hint: 'Cinema\u2019s usual colour film: soft contrast, gentle colour.', traits: film({ sat: 0.95, con: 0.92 }) },
  { name: 'Slide', hint: 'Film for slides: strong colour and contrast, fine grain.', traits: film({ sat: 1.3, con: 1.18, grain: 0.6, hal: 0.6 }) },
  { name: 'Black and white', hint: 'No colour, strong grain.', traits: film({ sat: 0, con: 1.12, grain: 1.35, hal: 0.4 }) },
  { name: 'Night', hint: 'Film for lamplight: a cool cast and wide red rims round lights.', traits: film({ grain: 1.2, hal: 2, knee: 0.3, cast: [0.93, 1, 1.1] }) },
  { name: 'CMOS', hint: 'Most cameras and phones. The rows read one after another, so fast moves lean.', traits: sensor({ scan: 1, band: 1 }) },
  { name: 'Global shutter', hint: 'A sensor that reads every row at once: no lean, a little more noise.', traits: sensor({ noise: 1.25 }) },
  { name: 'CCD', hint: 'Older video: rich colour, and a bright light leaves a streak down the frame.', traits: sensor({ sat: 1.12, noise: 0.8, smear: 1 }) },
];

/** The stock or sensor, and how the frame runs through the camera. */
export type FilmMedium = {
  /** A place in FILM_STOCKS; 0 is none. */
  stock: number;
  /** Grain size in CSS pixels; above 1 the grain clumps. */
  grainSize: number;
  /** Sensor noise and a CCD's streak, 0 to 1. */
  noise: number; smear: number;
  /** Time to read the sensor from top to bottom, in ms. */
  rollShutter: number;
  /** How far the frame drifts in the gate, in CSS pixels. */
  weave: number;
  /** How far each frame's light strays, as a share. */
  flicker: number;
  /** How long bright light lingers, in s. */
  bulb: number;
  /** 1 lets a shorter shutter darken the frame. */
  expose: number;
};

/** Stock 0 turns off noise, smear and the rolling shutter; the rest start at 0. */
export const FILM_MEDIUM: Readonly<FilmMedium> = { stock: 0, grainSize: 1, noise: 0.15, smear: 0.4, rollShutter: 8, weave: 0, flicker: 0, bulb: 0, expose: 0 };

/** The range of each value, low then high. */
export const FILM_MEDIUM_RANGE: Readonly<Record<keyof FilmMedium, readonly [number, number]>> = {
  stock: [0, FILM_STOCKS.length - 1],
  grainSize: [1, 4],
  noise: [0, 1],
  smear: [0, 1],
  rollShutter: [0, 40],
  weave: [0, 4],
  flicker: [0, 0.3],
  bulb: [0, 4],
  expose: [0, 1],
};

/** Fills the missing values from FILM_MEDIUM and clamps each to its range. */
export function filmMedium(o: Partial<FilmMedium> = {}): FilmMedium {
  const out = { ...FILM_MEDIUM };
  for (const k of Object.keys(out) as (keyof FilmMedium)[]) if (Number.isFinite(o[k])) out[k] = clamp(o[k] as number, FILM_MEDIUM_RANGE[k]);
  out.stock = Math.round(out.stock);
  out.expose = Math.round(out.expose);
  return out;
}

/** The traits of a stock by its place; none when the place is unknown. */
export const filmTraits = (stock: number): FilmTraits => (FILM_STOCKS[stock] ?? FILM_STOCKS[0]).traits;

/** What both shaders take from the medium. At FILM_MEDIUM each number changes nothing. */
export type FilmShot = {
  /** 1 when a stock colours the frame. */
  on: number;
  sat: number; con: number; cast: readonly [number, number, number];
  /** Scales on the finish's grain and halation. */
  grain: number; hal: number; knee: number; mid: number; size: number;
  noise: number; band: number; smear: number;
  /** The rolling shutter, in seconds and in frames. */
  rollS: number; roll: number;
  /** The share of a light that Bulb keeps each frame: 5 % is left after its time. */
  keep: number;
};
export function filmShot(m: FilmMedium, look: FilmLook): FilmShot {
  const t = filmTraits(m.stock), rollS = t.scan * m.rollShutter / 1000;
  return {
    on: m.stock > 0 ? 1 : 0, sat: t.sat, con: t.con, cast: t.cast, grain: t.grain, hal: t.hal, knee: t.knee, mid: t.mid, size: m.grainSize,
    noise: t.noise * m.noise, band: t.band * m.noise, smear: t.smear * m.smear,
    rollS, roll: rollS * look.fps, keep: m.bulb > 0 ? 0.05 ** (1 / (m.bulb * look.fps)) : 0,
  };
}

// A draw from -1 to 1 for one film frame.
const toss = (n: number, salt: number) => { const x = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
// Each frame keeps part of the last one's drift, so the gate wanders.
const drift = (n: number, salt: number, hold: number) => { let s = 0; for (let i = 0; i < 6; i++) s += toss(n - i, salt) * hold ** i; return s; };

/**
 * Where the gate holds this film frame: its drift in CSS pixels, y down, and its light.
 * now is in ms. One film frame gives one answer, so a redraw holds still.
 * still holds the frame, for reduced motion.
 */
export function filmGate(now: number, m: FilmMedium, look: FilmLook, still = false): { x: number; y: number; gain: number } {
  const light = m.expose ? Math.max(1 / 16, look.shutter / 0.5) : 1;
  if (still || !filmTraits(m.stock).gate || (m.weave <= 0 && m.flicker <= 0)) return { x: 0, y: 0, gain: light };
  const n = Math.floor(now * look.fps / 1000);
  return {
    x: drift(n, 1, 0.55) * m.weave,
    y: drift(n, 2, 0.55) * m.weave * 0.6,
    gain: light * (1 + drift(n, 3, 0.3) * m.flicker),
  };
}

/** NDC depth of a point dist along the view axis. proj is a column-major GL projection. */
export function filmNdcZ(proj: ArrayLike<number>, dist: number): number {
  return (proj[14] - proj[10] * dist) / (proj[15] - proj[11] * dist);
}

/** Blur taps along each pixel's move. */
export const FILM_TAPS = 12;

/** Taps down a column for a CCD's streak. */
export const FILM_COLUMN = 48;

/** A gap this long, in ms, drops the last frame: a held frame must not trail into the next. */
export const FILM_GAP = 250;

/** The range of each value, low then high. */
export const FILM_RANGE: Readonly<Record<keyof FilmLook, readonly [number, number]>> = {
  // 8 is a hand-cranked Super 8 camera.
  fps: [6, 60],
  blend: [0, 0.9],
  shutter: [0, 1.5],
};

function clamp(x: number, [lo, hi]: readonly [number, number]) { return Math.min(hi, Math.max(lo, x)); }

const D = { ...FILM, ...finishMul(), ...FILM_MEDIUM };
const see = (k: keyof FilmLook) => [FILM_RANGE[k][0], FILM_RANGE[k][1]] as const;
const med = (k: keyof FilmMedium) => [FILM_MEDIUM_RANGE[k][0], FILM_MEDIUM_RANGE[k][1]] as const;
/** Film's front: both backends take these keys. */
export const FILM_FX = {
  id: 'film',
  group: 'Film',
  defaults: D,
  rows: [
    ['fps', 'Frame rate', ...see('fps'), 1, D.fps, 'Frames a second the toy draws.'],
    ['blend', 'Frame blend', ...see('blend'), 0.01, D.blend, 'Share of the last frame kept in the new one.'],
    ['shutter', 'Motion blur', ...see('shutter'), 0.005, D.shutter, 'How long the shutter stays open in each frame. 0.5 is 180\u00b0, film\u2019s usual.'],
    ['expose', 'Exposure', ...med('expose'), 1, D.expose, '1 lets a shorter shutter darken the frame, as on a real camera.'],
    ['bulb', 'Light trails', ...med('bulb'), 0.1, D.bulb, 'Seconds a bright light lingers, as in a long exposure.'],
    ['grain', 'Grain', ...FINISH_RANGE, 0.01, D.grain, 'Film grain. 1 is Star Chart\u2019s.'],
    ['split', 'Colour split', ...FINISH_RANGE, 0.01, D.split, 'Red and blue part toward the frame\u2019s edge.'],
    ['hal', 'Halation', ...FINISH_RANGE, 0.01, D.hal, 'Red glow round bright light.'],
    ['dirt', 'Lens dirt', ...FINISH_RANGE, 0.01, D.dirt, 'Smudges that catch the light. Needs a light from the toy.'],
    ['roll', 'Roll-off', ...FINISH_RANGE, 0.01, D.roll, 'Highlights fade to a warm white.'],
    ['stock', 'Stock', ...med('stock'), 1, D.stock, FILM_STOCKS.map((s, i) => `${i} ${s.name}`).join(', ') + '.'],
    ['grainSize', 'Grain size', ...med('grainSize'), 0.1, D.grainSize, 'In pixels. Small film gates give big grain.'],
    ['weave', 'Gate weave', ...med('weave'), 0.1, D.weave, 'The picture drifts this many pixels, as film does in its gate. Film stocks only.'],
    ['flicker', 'Flicker', ...med('flicker'), 0.01, D.flicker, 'Each frame a little brighter or darker than the last. Film stocks only.'],
    ['noise', 'Sensor noise', ...med('noise'), 0.01, D.noise, 'Colour speckle in the shadows. Sensors only.'],
    ['rollShutter', 'Rolling shutter', ...med('rollShutter'), 0.5, D.rollShutter, 'Time to read the sensor from top to bottom, in ms. Fast moves lean. CMOS only.'],
    ['smear', 'Smear', ...med('smear'), 0.01, D.smear, 'The streak a bright light leaves down the frame. CCD only.'],
  ],
  backends: { webgl2: 'film-gl.js', webgpu: 'film-tsl.js' },
} satisfies FxSpec;

/** Fills the missing values from FILM and clamps each to its range. */
export function filmLook(o: Partial<FilmLook> = {}): FilmLook {
  const v = { ...FILM, ...o };
  return { fps: clamp(v.fps, FILM_RANGE.fps), blend: clamp(v.blend, FILM_RANGE.blend), shutter: clamp(v.shutter, FILM_RANGE.shutter) };
}

/** True when a new frame is due. now and last are ms; last 0 means no frame yet. 2 ms of slack keeps a 60 Hz screen on a 30 fps beat. */
export function filmDue(now: number, last: number, fps: number): boolean {
  return !last || now - last >= 1000 / fps - 2;
}

/** A frame cap that keeps its phase. Its average is exact on any refresh rate. */
export type FilmClock = {
  /** Frames a second. Set it to change the rate. */
  fps: number;
  /** True when a new frame is due. Call it once per screen frame; now is in ms. */
  due(now: number): boolean;
  /** Forgets the phase: the next call draws. */
  reset(): void;
};

/**
 * A frame cap that adds up the elapsed time and takes one period off per drawn frame.
 * A late frame does not push the next one later, so 30 fps holds on 60, 120, 144 or 165 Hz.
 * A stall keeps at most one period owed: it never bursts.
 */
export function filmClock(fps: number): FilmClock {
  let last = 0, owed = 0, rate = clamp(fps, FILM_RANGE.fps);
  return {
    get fps() { return rate; },
    set fps(v: number) { rate = clamp(v, FILM_RANGE.fps); },
    due(now) {
      const period = 1000 / rate;
      if (!last) { last = now; owed = 0; return true; }
      owed += now - last;
      last = now;
      // Half a millisecond of slack stops a float shortfall from skipping a frame.
      if (owed < period - 0.5) return false;
      owed = Math.min(owed - period, period);
      return true;
    },
    reset() { last = 0; owed = 0; },
  };
}

/** True when the last frame is too old to blend or blur from. at 0 means no frame yet. */
export function filmStale(now: number, at: number, gap = FILM_GAP): boolean {
  return !at || now - at > gap;
}

/** The step in a pixel's place, from where it stood a frame ago, scaled by the shutter. */
export function filmMove(here: number, was: number, shutter: number): number {
  return (here - was) * shutter;
}

/** Where tap k of n samples along the move, from 0 to 1. jitter is 0 to 1 and shifts each pixel's taps. */
export function filmTap(k: number, jitter: number, taps = FILM_TAPS): number {
  return (jitter + k) / taps;
}

/** Interleaved gradient noise (Jimenez 2014): the per-pixel jitter that hides ghost copies. */
export function filmJitter(x: number, y: number): number {
  const f = (v: number) => v - Math.floor(v);
  return f(52.9829189 * f(0.06711056 * x + 0.00583715 * y));
}

/** The shutter's blur on one axis: the mean of sample(t) over the taps. sample takes the distance back along the move. */
export function filmSmear(sample: (back: number) => number, move: number, jitter: number, taps = FILM_TAPS): number {
  let sum = 0;
  for (let k = 0; k < taps; k++) sum += sample(move * filmTap(k, jitter, taps));
  return sum / taps;
}

/** The new frame: the blurred one, with the last frame kept at blend. */
export function filmMix(blurred: number, last: number, blend: number): number {
  return blurred * (1 - blend) + last * blend;
}

/** Frames until a step in brightness shows under `left` of its old value: the blend's trail. */
export function filmTrail(blend: number, left = 0.05): number {
  return blend <= 0 ? 0 : Math.ceil(Math.log(left) / Math.log(blend));
}

/** The blur's length in screen pixels for a pixel that moves `px` pixels a frame. */
export function filmSmearPx(px: number, shutter: number): number {
  return Math.abs(px) * shutter;
}
