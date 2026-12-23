// Values that more than one module reads or writes.
import * as THREE from 'three';
import { type Bolt, type DotSet, type Fuse, type Press, type Show, type Shower } from './types.ts';
export const game = {
  // Seeded random keeps the bay the same on every load.
  seed: 4242,
  place: undefined as unknown as string,
  // The performance ladder's rung; slow frames raise it, never lower it.
  rung: 0,
  grow: 0,
  // Unlit hulls and steel, drawn with the barges' material once it exists.
  darkParts: [] as THREE.BufferGeometry[],
  // Light dots: string lights, lanterns, torches and a few homes up the hill.
  dots: { pos: [], col: [], k: [], str: [] } as DotSet,
  // High lamps, such as ski runs, stay out of the mirror.
  hiDots: { pos: [], col: [], k: [], str: [] } as DotSet,
  head: 0,
  dirtyFrom: -1 as number,
  dirtyN: 0,
  lastDeath: 0,
  sHead: 0,
  sFrom: -1 as number,
  sN: 0,
  smokeEnd: 0,
  rvb: null as ConvolverNode | null,
  bed: null as GainNode | null,
  crackBufs: null as AudioBuffer[] | null,
  zzBufs: null as Record<string, AudioBuffer[]> | null,
  zzLoad: null as Promise<void> | null,
  sfx: null as Record<string, AudioBuffer> | null,
  sfxLoad: null as Promise<(void | false | null)[]> | null,
  // One recorded take at time t, through out, at a set rate.
  lastTake: '',
  simT: 0,
  horizonNdc: -0.28 as number,
  viewFrom: undefined as unknown as { label: string; y: number; z: number; hf: number; },
  viewTo: undefined as unknown as string,
  viewT: 1,
  viewHf: undefined as unknown as number,
  spent: undefined as unknown as number,
  shown: undefined as unknown as number,
  billAnim: 0,
  /* ---------- the meteor shower ---------- */
  // An overcharged shell bursts too hard; meteors pour from it into the bay.
  shower: null as Shower | null,
  show: null as Show | null,
  /* ---------- end showtime ---------- */
  
  /* ---------- finale hold ---------- */
  // Holding Finale builds shells faster for six seconds; release fires a closing crown.
  finale: null as { t0: number; acc: number } | null,
  engaged: false,
  slowNext: 0,
  /* ---------- frame and draw ---------- */
  size: { w: 1, h: 1, dpr: 1 } as { w: number; h: number; dpr: number; },
  raf: 0,
  lastT: 0,
  lastDraw: 0,
  lastInput: undefined as unknown as number,
  pace: undefined as unknown as number,
  watchFrom: 0,
  watchN: 0,
  watchSum: 0,
  prevDraw: 0,
  camRx: 0,
  kickAt: -9 as number,
  kickK: 0,
  fuse: null as Fuse | null,
  /* ---------- end launch feel ---------- */
  
  /* Pointer: press grows a seed light; release launches; hold sets the calibre. */
  press: null as Press | null,
  switching: false,
  switchNext: '',
  order: undefined as unknown as string[],
  hold: null as { x: number; y: number; id: string; timer: number } | null,
  bolt: null as Bolt | null,
  boltNext: 0,
};
