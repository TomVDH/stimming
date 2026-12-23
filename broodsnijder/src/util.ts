import * as THREE from 'three';
import { linFit } from '../../shared/stim.js';
import { type Vec3 } from './types.ts';
import { wake } from './loop.ts';
export const ID = 'broodsnijder';
export const col = (L: number, C: number, h: number) => new THREE.Color().setRGB(...(linFit(L, C, h) as Vec3));
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (v: number) => v * v * (3 - 2 * v);
export const io = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
export const out = (v: number) => 1 - Math.pow(1 - v, 3);
export const inn = (v: number) => v * v * v;
// Past the end and back: a small overshoot.
export const back = (v: number) => 1 + 2.7 * Math.pow(v - 1, 3) + 1.7 * Math.pow(v - 1, 2);
/* ---------- state ---------- */
// mode: rest, placing, loaded, cut, fanned, bagging.
export const S = { mode: 'rest', coin: 0, planet: 0, white: 0, hookOn: 0, flip: 0, sprout: 0, cuckoo: 0, drift: 0, wob: 0, blocks: 0, glide: 0, spin: 0, stop: false, finish: '', toast: 0, stack: 0, teeter: 0, slump: 0, flock: 0, flockK: 0, peck: 0, scatter: 0, strings: 0, a: 0, p: 0, fan: 0, pinch: 0, lead: Infinity, clip: 0, bagX: 0, bagY: 0, buzz: 0, phase: 0, auto: false, loafOn: 1, hold: 0, fx: '', lines: 0, dark: 0, slash: 0, seam: 0, glow: 0, slip: 0, gate: 0, kick: false, jolt: 0, hard: false, landed: 0, pull: 0, bloom: false, split: 0, one: false, slashW: 1, heat: 0, surge: 0, blast: 0, eyes: 0, lid: 0, look: 0, wave: 0, take: '', mono: 0, freeze: false, stareT: 0, up: 0, rev: 0, tw: 0, twX: 0.5, twY: 0.5, trail: 0, tray: 0, trayOpen: false, special: '', armed: false, dock: 0, float: 0, weed: 0, beam: 0, ufoOn: false, ride: -1, hop: -1, pop: 0, clawOn: false, held: false, grip: 0, swing: 0, sag: 0, pick: 0, graveOn: false, rise: 0, climb: 0, hatOn: false, wand: 0, wandOn: false, grow: 1, apart: 0, arena: false, flashes: 0, bounce: 0 };
// Bread and animation are two separate picks (Tom, 2026-11-30): any loaf can take any animation.
// Auto gives each loaf its own cut, and a special now and then. A cut: entry forces that finish; a special: entry forces that special.
export const ANIMS: [string, string][] = [
  ['auto', 'Auto'],
  ['cut:plain', 'Cut · Classic'], ['cut:toast', 'Cut · Toaster'], ['cut:stack', 'Cut · Stack'], ['cut:crack', 'Cut · Crack'], ['cut:wobble', 'Cut · Wobble'], ['cut:pop', 'Cut · Pop'], ['cut:haunt', 'Cut · Haunt'], ['cut:mint', 'Cut · Mint'], ['cut:unwind', 'Cut · Unwind'], ['cut:sprout', 'Cut · Sprout'], ['cut:wring', 'Cut · Wring'], ['cut:snap', 'Cut · Snap'], ['cut:slabs', 'Cut · Slabs'], ['cut:katana', 'Cut · Katana'], ['cut:erupt', 'Cut · Eruption'], ['cut:stare', 'Cut · Stare'], ['cut:party', 'Cut · Wave'],
  ['special:anime', 'Special · Anime'], ['special:orbit', 'Special · Orbit'], ['special:western', 'Special · Western'], ['special:ufo', 'Special · Saucer'],
  ['special:bit', 'Special · 8-bit'], ['special:claw', 'Special · Claw'], ['special:risen', 'Special · Risen'], ['special:magic', 'Special · Magic'], ['special:ring', 'Special · Ring'], ['special:pigeons', 'Special · Pigeons'],
];
// The arrival of a new loaf: random, or one of the thirty by index.
// Dev mode (?dev): one pick per stage of the loop, so every cut can be seen by itself. '' means Auto.
// spawn: the loaf arrival. putOn: how the loaf gets to the cradle. lever: the shot while the lever moves.
// after: the finish. The two bag picks live in bagCut.
// at: the stage the dev loop has reached; it holds until the next one.
// stopAt: the review stops the loop where this stage would start; '' runs on.
export const DEV = { spawn: '', putOn: '', lever: '', after: '', run: 0, mine: false, reel: 'after', at: '', stopAt: '' };
// The sub-steps drawn while the shutter is open, per screen frame.
export const BLUR_SUBS = 4;
/* ---------- tweens ---------- */
export const tweens: { t: number; dur: number; fn: (k: number) => void; ease: (v: number) => number; done: () => void }[] = [];
export function dropTweens() {
  const old = tweens.splice(0);
  old.forEach(t => t.done());
}

// A tween runs on the frame clock, so a hidden page holds it.
export function tween(dur: number, fn: (k: number) => void, ease = io) {
  return new Promise<void>(done => { tweens.push({ t: 0, dur, fn, ease, done }); wake(); });
}
