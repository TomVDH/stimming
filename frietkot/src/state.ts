// Values that more than one module reads or writes.
import { type OrderRun, type Press, type SoundGraph } from './types.ts';
export const game = {
  // Seeded random keeps the square the same on every load.
  seed: 4021,
  // The performance ladder's rung; slow frames raise it, never lower it.
  rung: 0,
  neonKey: 'red',
  dropsLive: 0,
  spatAcc: 0,
  // The wall sign burns steady; rain gets into it and it sputters.
  sputter: 0,
  winFlip: 3,
  sitIn: 4,
  emitAcc: 0,
  fryPuffs: 0,
  livePuffs: 0,
  puffCap: undefined as unknown as number,
  // Three sign designs: tube neon, a painted board lit from below, a backlit lightbox.
  signKey: 'neon',
  weatherKey: 'dry',
  gust: 1,
  spawnIn: 2,
  busIn: 25,
  dealIn: undefined as unknown as number,
  youthIn: undefined as unknown as number,
  breakIn: 40,
  // The staff work through orders on their own: one when someone waits, now and then besides.
  autoIn: 4,
  /* ---------- camera and size ---------- */
  size: { w: 1, h: 1, dpr: 1 } as { w: number; h: number; dpr: number; },
  zoom: 1,
  frameN: 0,
  clockAt: 0,
  raf: 0,
  lastT: 0,
  lastDraw: 0,
  lastInput: undefined as unknown as number,
  simT: 0,
  flare: 0,
  pace: undefined as unknown as number,
  watchFrom: 0,
  watchN: 0,
  watchSum: 0,
  prevDraw: 0,
  /* Pointer: a press turns into a drag after 8 px, or a hold after 260 ms. */
  press: null as Press | null,
  pinch: null as { d0: number; z0: number } | null,
  SND: null as SoundGraph | null,
  sndPend: 0,
  // One order: blanch, rest, second fry with a shake, then a cone.
  orderRun: null as OrderRun | null,
};
