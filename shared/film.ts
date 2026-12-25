// Film: how a camera takes each frame, and what the film or the sensor adds.
// This file holds the front (FILM_FX), the maths and no renderer.
// film-tsl.ts draws it on WebGPURenderer. film-gl.ts draws it on raw WebGL2.
// Star Chart's Cinema is the source: 30 fps, blend 0.15, shutter 0.55.
//
// The knobs stand in three groups:
//   look     the frame rate, the frame blend and the shutter (FilmLook)
//   finish   Star Chart's grain, halation and warm white (FinishMul); its colour split and dirt are Lens's
//   medium   the body, film or digital, and all that is inside it (FilmMedium): stock.ts
// What stands before the film has its own front: lens-fx.ts.
// Lens and medium are off by default. They draw in one more stage, filmcam-gl.ts or
// filmcam-tsl.ts, which loads only when filmRig() says a knob needs it.
//
// Use:
//   const look = filmLook({ shutter: 0.4 });
//   const clock = filmClock(look.fps);
//   if (clock.due(now)) draw();   // filmDue still works, but it drifts
import type { FxSpec } from './fx-spec.js';
import { lensOn, type LensLight, type LensLook } from './lens-fx.js';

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

/** The body behind the lens, and what is in it. At FILM_MEDIUM it changes nothing. */
export type FilmMedium = {
  /** 0 the toy's own picture, 1 film, 2 digital: a place in BODY_NAMES. */
  body: number;
  /** Film: a place in STOCK_NAMES, one in GAUGE_NAMES, and the stops the film is pushed. */
  stock: number; gauge: number; push: number;
  /** Film: 0 a scan of the negative, 1 a cinema print of it. */
  print: number;
  /** Film: multiplies the grain's real size. */
  grainSize: number;
  /** Any body: how wide and how readily the halation spreads, 0 to 1. */
  halo: number;
  /** Film: how far the frame drifts in the gate, in CSS pixels; how far its light strays. */
  weave: number; flicker: number;
  /** Film: dust, hairs and scratches; and the dyes' age. Both 0 to 1. */
  dust: number; fade: number;
  /** Digital: a place in SENSOR_NAMES, and the stops of ISO over 100. */
  sensor: number; iso: number;
  /** Digital: multiplies the sensor's measured noise; and the share of it that is colour. */
  noise: number; chroma: number;
  /** Digital: stuck pixels, in-camera processing and compression, 0 to 1. */
  hot: number; process: number; codec: number;
  /** Digital: time to read the sensor from top to bottom, in ms; and a CCD's streak. */
  rollShutter: number; smear: number;
  /** Any body: how long bright light lingers, in s. */
  bulb: number;
  /** Any body: 1 lets a shorter shutter darken the frame. */
  expose: number;
  /** Any body: exposure in stops, colour temperature from cool to warm, and the roll-off. */
  ev: number; temp: number; soft: number;
};

export const FILM_MEDIUM: Readonly<FilmMedium> = {
  body: 0, stock: 2, gauge: 2, push: 0, print: 0, grainSize: 1, halo: 0, weave: 0, flicker: 0, dust: 0, fade: 0,
  sensor: 0, iso: 4, noise: 1, chroma: 0.5, hot: 0, process: 0, codec: 0, rollShutter: 8, smear: 0.4,
  bulb: 0, expose: 0, ev: 0, temp: 0, soft: 0,
};

export const BODY_NAMES = ['None', 'Film', 'Digital'] as const;
/** The stocks, as stock.ts lists them: cinema film, then photo film from PHOTO_FROM on. */
export const STOCK_NAMES = ['50D', '250D', '500T', 'Double-X', 'Portra 400', 'Ektar 100', 'Kodachrome 64', 'Velvia 50', 'Provia 100F', 'Tri-X 400', '800T'] as const;
export const PHOTO_FROM = 4;
export const GAUGE_NAMES = ['Super 8', 'Super 16', 'Super 35', '135', '65 mm', 'IMAX'] as const;
export const SENSOR_NAMES = ['Full frame', 'Low light', 'Phone', 'Global shutter', 'CCD'] as const;

/** The range of each value, low then high. */
export const FILM_MEDIUM_RANGE: Readonly<Record<keyof FilmMedium, readonly [number, number]>> = {
  body: [0, 2], stock: [0, STOCK_NAMES.length - 1], gauge: [0, GAUGE_NAMES.length - 1], push: [-1, 3], print: [0, 1],
  grainSize: [0.5, 4], halo: [0, 1], weave: [0, 4], flicker: [0, 0.3], dust: [0, 1], fade: [0, 1],
  sensor: [0, SENSOR_NAMES.length - 1], iso: [0, 12], noise: [0, 4], chroma: [0, 1], hot: [0, 1], process: [0, 1], codec: [0, 1],
  rollShutter: [0, 40], smear: [0, 1], bulb: [0, 4], expose: [0, 1], ev: [-3, 3], temp: [-1, 1], soft: [0, 1],
};

/** Fills the missing values from FILM_MEDIUM and clamps each to its range. */
export function filmMedium(o: Partial<FilmMedium> = {}): FilmMedium {
  const out = { ...FILM_MEDIUM };
  for (const k of Object.keys(out) as (keyof FilmMedium)[]) if (Number.isFinite(o[k])) out[k] = clamp(o[k] as number, FILM_MEDIUM_RANGE[k]);
  for (const k of ['body', 'stock', 'gauge', 'sensor', 'expose'] as const) out[k] = Math.round(out[k]);
  return out;
}

/** True when the lens or the body changes the picture: only then does their stage load. */
export const filmRig = (m: FilmMedium, l: LensLook, lights?: readonly LensLight[]) => m.body > 0 || m.halo > 0 || m.soft > 0 || m.ev !== 0 || m.temp !== 0 || m.expose > 0 || lensOn(l)
  || !!lights?.some(light => light.k > 0 && light.look && lensOn({ ...l, ...light.look, flare: light.look.flare || 1 }));

// The knobs that only one body uses.
const IN_FILM = new Set(['stock', 'gauge', 'push', 'print', 'grainSize', 'weave', 'flicker', 'dust', 'fade']);
const IN_DIGITAL = new Set(['sensor', 'iso', 'noise', 'chroma', 'hot', 'process', 'codec', 'rollShutter', 'smear']);
/** True for a knob that does nothing at these values, so a panel can hide it. */
export function filmIdle(k: string, v: Record<string, number>): boolean {
  if (IN_FILM.has(k)) return v.body !== 1 || (k === 'print' && STOCK_SLIDE.has(v.stock));
  if (IN_DIGITAL.has(k)) return v.body !== 2 || (k === 'rollShutter' && !SENSOR_ROWS.has(v.sensor)) || (k === 'smear' && v.sensor !== 4);
  if (k === 'grain' || k === 'hal' || k === 'halo') return v.body === 2;
  return false;
}
/** Slides have no negative to print. */
export const STOCK_SLIDE: ReadonlySet<number> = new Set([6, 7, 8]);
/** The sensors that read row after row. */
export const SENSOR_ROWS: ReadonlySet<number> = new Set([0, 1, 2]);

/** What the shutter's shader takes from the medium. At FILM_MEDIUM each number is 0. */
export type FilmShot = {
  /** The rolling shutter, in seconds and in frames. */
  rollS: number; roll: number;
  /** The share of a light that Light trails keeps each frame: 5 % is left after its time. */
  keep: number;
};
export function filmShot(m: FilmMedium, look: FilmLook): FilmShot {
  const rollS = m.body === 2 && SENSOR_ROWS.has(m.sensor) ? m.rollShutter / 1000 : 0;
  return { rollS, roll: rollS * look.fps, keep: m.bulb > 0 ? 0.05 ** (1 / (m.bulb * look.fps)) : 0 };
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
  const light = 2 ** m.ev * (m.expose ? Math.max(1 / 16, look.shutter / 0.5) : 1);
  if (still || m.body !== 1 || (m.weave <= 0 && m.flicker <= 0)) return { x: 0, y: 0, gain: light };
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

const { grain, hal, roll } = finishMul();
const D = { ...FILM, grain, hal, roll, ...FILM_MEDIUM };
const see = (k: keyof FilmLook) => [FILM_RANGE[k][0], FILM_RANGE[k][1]] as const;
const med = (k: keyof FilmMedium) => [FILM_MEDIUM_RANGE[k][0], FILM_MEDIUM_RANGE[k][1]] as const;
/** Film's front: both backends take these keys. The rows follow the light: shutter, film, then tone. */
export const FILM_FX = {
  id: 'film', role: 'bundle', partners: ['lens', 'colour'],
  group: 'Film',
  defaults: D,
  neutral: { shutter: 0, blend: 0, grain: 0, hal: 0, roll: 0 },
  units: { fps: [1, ' fps', 0], shutter: [360, '°', 0], blend: [100, ' %', 0], bulb: [1, ' s', 1], grainSize: [1, '×', 2], weave: [1, ' px', 1], flicker: [100, ' %', 0], noise: [1, '×', 2], chroma: [100, ' %', 0], smear: [100, ' %', 0], rollShutter: [1, ' ms', 1], ev: [1, ' EV', 1] },
  rows: [
    ['fps', 'Frame rate', ...see('fps'), 1, D.fps, 'Frames drawn per second.'],
    ['shutter', 'Shutter angle', ...see('shutter'), 0.005, D.shutter, 'Motion blur: the share of each frame the shutter is open. 0.5 is 180\u00b0.'],
    ['blend', 'Frame blend', ...see('blend'), 0.01, D.blend, 'Share of the previous frame kept in the current one.'],
    ['bulb', 'Persistence', ...med('bulb'), 0.1, D.bulb, 'Long-exposure light trails: decay time of highlights, in seconds.'],
    ['body', 'Medium', ...med('body'), 1, D.body, 'Recording medium: none, photochemical film or a digital sensor.'],
    ['stock', 'Film stock', ...med('stock'), 1, D.stock, 'Tone curve, granularity and halation from the stock\u2019s data sheet.'],
    ['gauge', 'Film format', ...med('gauge'), 1, D.gauge, 'Frame width: sets grain enlargement, resolution and halation radius.'],
    ['push', 'Push / pull', ...med('push'), 0.5, D.push, 'Development in stops: contrast, grain and shadow density.'],
    ['print', 'Print film (2383)', ...med('print'), 0.01, D.print, '0 is a scan of the negative; 1 is a contact print on 2383 print film.'],
    ['grain', 'Grain', ...FINISH_RANGE, 0.01, D.grain, '1 is the stock\u2019s rms granularity at this format. With no medium, 1 is Star Chart\u2019s.'],
    ['grainSize', 'Grain size', ...med('grainSize'), 0.05, D.grainSize, 'Scales the grain\u2019s size on film.'],
    ['hal', 'Halation', ...FINISH_RANGE, 0.01, D.hal, 'Light reflected off the film base back into the red layer. 1 is the stock\u2019s own.'],
    ['halo', 'Halation radius', ...med('halo'), 0.01, D.halo, 'Widens the halation from its physical radius.'],
    ['weave', 'Gate weave', ...med('weave'), 0.1, D.weave, 'Frame registration error, in CSS pixels.'],
    ['flicker', 'Flicker', ...med('flicker'), 0.01, D.flicker, 'Frame-to-frame exposure variation.'],
    ['dust', 'Dust, scratches', ...med('dust'), 0.01, D.dust, 'Dust, hairs and emulsion scratches.'],
    ['fade', 'Dye fade', ...med('fade'), 0.01, D.fade, 'Dark fading of the dyes, cyan first. Follows the stock\u2019s dye stability.'],
    ['sensor', 'Sensor', ...med('sensor'), 1, D.sensor, 'Read noise, full well and readout time of the sensor type, as measured.'],
    ['iso', 'ISO', ...med('iso'), 1, D.iso, 'Stops above ISO 100. Dual-gain sensors drop their read noise at the second native ISO.'],
    ['noise', 'Sensor noise', ...med('noise'), 0.01, D.noise, 'Shot and read noise. 1 is as measured, binned to HD; about 3.4 is per sensor pixel.'],
    ['chroma', 'Chroma noise', ...med('chroma'), 0.01, D.chroma, 'Share of the noise in colour, at low spatial frequency.'],
    ['hot', 'Hot pixels', ...med('hot'), 0.01, D.hot, 'Fixed-position saturated pixels.'],
    ['process', 'Noise reduction', ...med('process'), 0.01, D.process, 'In-camera noise reduction and sharpening: smoothed detail with edge halos.'],
    ['codec', 'Compression', ...med('codec'), 0.01, D.codec, 'Low-bit-rate artefacts: macroblocks and chroma subsampling.'],
    ['rollShutter', 'Rolling shutter', ...med('rollShutter'), 0.5, D.rollShutter, 'Sensor readout time from top to bottom.'],
    ['smear', 'Vertical smear', ...med('smear'), 0.01, D.smear, 'CCD charge smear below and above highlights.'],
    ['ev', 'Exposure', ...med('ev'), 0.1, D.ev, 'Exposure compensation, before the tone curve.'],
    ['expose', 'Shutter exposure', ...med('expose'), 1, D.expose, 'Links exposure to the shutter angle; 180\u00b0 is neutral.'],
    ['temp', 'Temperature', ...med('temp'), 0.01, D.temp, 'Colour temperature: negative is cooler, positive is warmer.'],
    ['soft', 'Highlight roll-off', ...med('soft'), 0.01, D.soft, 'Highlight compression: lowers the knee of the tone curve.'],
    ['roll', 'Highlight tint', ...FINISH_RANGE, 0.01, D.roll, 'Mixes highlights toward warm white. 1 is Star Chart\u2019s.'],
  ],
  sections: [
    ['Shutter', ['fps', 'shutter', 'blend', 'bulb']],
    ['Medium', ['body', 'stock', 'gauge', 'push', 'print', 'grain', 'grainSize', 'hal', 'halo', 'weave', 'flicker', 'dust', 'fade',
      'sensor', 'iso', 'noise', 'chroma', 'hot', 'process', 'codec', 'rollShutter', 'smear']],
    ['Exposure and tone', ['ev', 'expose', 'temp', 'soft', 'roll']],
  ],
  names: { body: BODY_NAMES, stock: STOCK_NAMES, gauge: GAUGE_NAMES, sensor: SENSOR_NAMES, expose: ['Off', 'On'] },
  nameTips: {
    body: ['Display image, no recording medium.', 'Photochemical film: tone curve, granularity, halation.', 'Digital sensor: shot noise, read noise, ISO, readout.'],
    expose: ['The shutter angle leaves the exposure alone.', 'A wider shutter angle brightens the picture.'],
  },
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
