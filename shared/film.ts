// Film: the frame cap, the frame blend and the shutter, as one look, and the finish.
// This file holds the maths and no renderer.
// film-tsl.ts draws it on WebGPURenderer. film-gl.ts draws it on raw WebGL2.
// Star Chart's Cinema is the source: 30 fps, blend 0.15, shutter 0.55.
// Planetarium still runs its own copy. Plan: docs/plans/shared-shaders.md.
//
// Use:
//   const look = filmLook({ shutter: 0.4 });
//   const clock = filmClock(look.fps);
//   if (clock.due(now)) draw();   // filmDue still works, but it drifts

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

/** NDC depth of a point dist along the view axis. proj is a column-major GL projection. */
export function filmNdcZ(proj: ArrayLike<number>, dist: number): number {
  return (proj[14] - proj[10] * dist) / (proj[15] - proj[11] * dist);
}

/** Blur taps along each pixel's move. */
export const FILM_TAPS = 12;

/** A gap this long, in ms, drops the last frame: a held frame must not trail into the next. */
export const FILM_GAP = 250;

/** The range of each value, low then high. */
export const FILM_RANGE: Readonly<Record<keyof FilmLook, readonly [number, number]>> = {
  fps: [10, 60],
  blend: [0, 0.9],
  shutter: [0, 1.5],
};

const clamp = (x: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, x));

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
