// The finishes: what the slices do once the loaf is through the blades.
// Each bread names one; each special has its own. main.js picks one in fanOut().
import * as THREE from 'three';
import type { Loaf } from './loaf.js';

export type FinishFn = (g: THREE.Group, z0: number, z1: number, ep: number) => Promise<void>;
export interface FinishState {
  fan: number; fx: string; lines: number; dark: number; glow: number; slash: number; seam: number;
  slip: number; bloom: boolean; one: boolean; slashW: number; split: number; surge: number;
  jolt: number; blast: number; eyes: number; lid: number; look: number; wave: number; float: number;
  hard: boolean; landed: number; ufoOn: boolean; beam: number; pop: number; clawOn: boolean;
  held: boolean; grip: number; swing: number; pick: number; climb: number; apart: number; tw: number;
  arena: boolean; flashes: number; bounce: number; toast: number; blocks: number; glide: number;
  wob: number; drift: number; cuckoo: number; sprout: number; flip: number; stack: number;
  teeter: number; slump: number; flock: number; flockK: number; scatter: number; peck: number;
  strings: number;
}
export interface FinishEnv {
  UFO_AT: THREE.Vector3; UFO_FAR: THREE.Vector3; CLAW_AT: THREE.Vector3; V: THREE.Vector3;
  ufoHigh: () => THREE.Vector3; ufoStays: () => boolean; ufoHover: (z: number) => THREE.Vector3;
  AIR_PUFF: THREE.Color; CARD_RED: THREE.Color; CARD_WHITE: THREE.Color; FEATHER: THREE.Color;
  ICE_CHIP: THREE.Color; POP_SCRAP: THREE.Color; SPORE: THREE.Color; WATER: THREE.Color;
  CARD_CLEAR: [string, string]; CARD_SLICED: [string, string];
  BIRDS: number; PAIRS: number; SLICES: number; TOP: number;
  S: FinishState;
  arr: { sy: number; sz: number };
  flock: { yaw: number; at: THREE.Vector3; birds: { perch: THREE.Vector3 }[] };
  readonly frozen: boolean;
  readonly epoch: number;
  readonly loaf: Loaf;
  readonly BREAD?: unknown;
  readonly cuts?: boolean;
  clamp01: (v: number) => number;
  inn: (v: number) => number;
  io: (v: number) => number;
  out: (v: number) => number;
  smooth: (v: number) => number;
  countCard: (n: number) => void;
  hideCard: () => void;
  freezeCard: (card: [string, string], dur: number, ep: number, style?: string, mono?: number) => Promise<boolean>;
  dropWorks: () => void;
  pullWorks: () => void;
  throwWorks: (x: number, y: number, z: number) => void;
  flyUfo: (dur: number, a: THREE.Vector3, b: THREE.Vector3, ease?: (v: number) => number) => Promise<void>;
  jet: (x: number, y: number, z: number, n: number) => void;
  markTwinkle: (v: THREE.Vector3) => void;
  puffAt: (x: number, y: number, z: number, n: number, kick: number, col: THREE.Color | null, spread: number, life: number) => void;
  pyro: (n: number) => void;
  rainConfetti: (n: number) => void;
  spawnCrumb: (z: number, kick?: number) => void;
  spawnSparks: (n: number, kick?: number) => void;
  trait: (name: string) => boolean;
  tween: (dur: number, fn: (k: number) => void, ease?: (v: number) => number) => Promise<void>;
}

/**
 * Builds the table of finishes.
 * env holds what a finish may touch: the state S, the tween clock, the effect calls and the props.
 * The loaf in play, the bread, the reset count and the two motion switches change, so env reads them live.
 * A finish gets the loaf group g, its z at the start z0, its z on the chute z1, and the reset count ep.
 * It returns early when a reset has passed; fanOut() checks the count again after it.
 */
export function makeFinishes(env: FinishEnv): Record<string, FinishFn> {
  const { UFO_AT, ufoHigh, ufoStays, AIR_PUFF, BIRDS, CARD_CLEAR, CARD_RED, CARD_SLICED, CARD_WHITE, CLAW_AT, FEATHER, ICE_CHIP, PAIRS, POP_SCRAP, S, SLICES, SPORE, TOP, UFO_FAR, V, WATER, arr, clamp01, countCard, dropWorks, flock, flyUfo, freezeCard, hideCard, inn, io, jet, markTwinkle, out, puffAt, pullWorks, pyro, rainConfetti, smooth, spawnCrumb, spawnSparks, throwWorks, trait, tween, ufoHover } = env;
  return {
    async plain(g, z0, z1, ep) {
      // The plain finish: the slices slide out and fan.
      await tween(env.frozen ? 0.9 : 1.15, k => { S.fan = k; g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
    },
    async slash(g, z0, z1, ep) {
      // The long finish. Beat 1: the env.loaf comes to rest, whole, under speed lines.
      S.fx = 'still'; S.lines = 1;
      await tween(0.55, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.85, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: the picture dips dark, one slash crosses it, the seams light in a sweep.
      S.fx = 'seam'; S.dark = 1; S.glow = 1;
      await tween(0.12, () => {});
      if (ep !== env.epoch) return;
      await tween(0.42, k => { S.dark = 1 - k; S.slash = 0.001 + k; S.seam = k; }, v => v);
      if (ep !== env.epoch) return;
      S.slash = 0; S.dark = 0;
      // Beat 3: nothing moves. The lines die away.
      await tween(0.8, k => { S.lines = 1 - k; });
      if (ep !== env.epoch) return;
      // Beat 4: the cut shows itself. Each slice slips, and crumbs burst from the seams.
      for (let i = 0; i < 70; i++) spawnCrumb(g.position.z, 1.6);
      await tween(1.1, k => { S.slip = k; S.glow = 1 - k; }, out);
      if (ep !== env.epoch) return;
      // Beat 5: the slices fall open, slowly.
      S.fx = 'fan';
      await tween(2.1, k => { S.fan = k; S.slip = 1 - smooth(clamp01(k * 2)); }, v => v);
      if (ep !== env.epoch) return;
      // The second card closes the cut.
      if (trait('cards') && !(await freezeCard(CARD_SLICED, 1.6, ep))) return;
      S.fx = ''; S.seam = 0;
    },
    async katana(g, z0, z1, ep) {
      // The katana finish. Beat 1: a long stillness.
      S.fx = 'still'; S.lines = 1; S.bloom = true; S.one = true; S.slashW = 1.35;
      await tween(0.55, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      await tween(1.3, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: the picture goes dark and one long stroke crosses it.
      S.dark = 1; S.glow = 1;
      await tween(0.16, () => {});
      if (ep !== env.epoch) return;
      await tween(0.75, k => { S.dark = 1 - k * k; S.slash = 0.001 + k; S.seam = k; }, v => v);
      if (ep !== env.epoch) return;
      S.slash = 0; S.dark = 0;
      // Beat 3: the env.loaf looks whole. Only one seam glows.
      await tween(1.1, k => { S.lines = 1 - k; });
      if (ep !== env.epoch) return;
      // Beat 4: the two halves slide off each other.
      S.fx = 'seam';
      for (let i = 0; i < 40; i++) spawnCrumb(g.position.z, 1.5);
      await tween(1.5, k => { S.split = k; S.glow = 1 - k; }, v => v);
      if (ep !== env.epoch) return;
      // Beat 5: the slices fall open from the middle, outward both ways.
      S.fx = 'fan';
      await tween(2.4, k => { S.fan = k; }, v => v);
      if (ep !== env.epoch) return;
      S.fx = ''; S.seam = 0; S.one = false;
    },
    async erupt(g, z0, z1, ep) {
      // The eruption finish. Beat 1: the env.loaf swells with light and the frame starts to shake.
      S.fx = 'still'; S.lines = 1;
      await tween(0.55, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      await tween(1.9, k => { S.surge = k * k; S.jolt = 0.3 * k; if (Math.random() < 0.25 * k) spawnSparks(1, 1); }, v => v);
      if (ep !== env.epoch) return;
      // Beat 2: one dark beat. Every seam catches at once.
      S.fx = 'seam'; S.dark = 1; S.glow = 1; S.seam = 1;
      await tween(0.5, k => { S.dark = 1 - k; S.jolt = 0.3; }, v => v);
      if (ep !== env.epoch) return;
      S.dark = 0;
      // Beat 3: it blows. The slices hop and tumble; embers pour up.
      S.jolt = 1; S.lines = 0;
      spawnSparks(80, 2.2);
      await tween(1.25, k => { S.blast = k; S.fan = 0.5 * smooth(k); S.surge = 1 - k; S.glow = 1 - k; if (Math.random() < 0.5 * (1 - k)) spawnSparks(1, 1.6); }, v => v);
      if (ep !== env.epoch) return;
      S.blast = 1; S.surge = 0;
      // Beat 4: the slices settle open, still glowing.
      S.fx = 'fan';
      await tween(1.7, k => { S.fan = 0.5 + 0.5 * k; }, out);
      if (ep !== env.epoch) return;
      S.fx = ''; S.seam = 0;
    },
    async stare(g, z0, z1, ep) {
      // The stare finish. Beat 1: quiet. No lines, no slash.
      S.fx = 'still'; S.bloom = true;
      await tween(0.55, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      await tween(1.3, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: from above, the env.loaf parts at the middle and opens, slowly.
      S.fx = 'eyes';
      await tween(1.3, k => { S.split = k; });
      if (ep !== env.epoch) return;
      await tween(2.4, k => { S.fan = k; });
      if (ep !== env.epoch) return;
      await tween(0.8, () => {});
      if (ep !== env.epoch) return;
      // Beat 3: two eyes open on the cut faces.
      await tween(0.9, k => { S.eyes = k; }, out);
      if (ep !== env.epoch) return;
      await tween(1.0, () => {});
      if (ep !== env.epoch) return;
      // Beat 4: one blink, then a slow look to each side.
      await tween(0.3, k => { S.lid = Math.sin(k * Math.PI); }, v => v);
      if (ep !== env.epoch) return;
      S.lid = 0;
      await tween(2.2, k => { S.look = Math.sin(k * Math.PI * 2) * 0.9; }, v => v);
      if (ep !== env.epoch) return;
      S.look = 0; S.fx = '';
    },
    async party(g, z0, z1, ep) {
      // The party finish. Beat 1: a drum-roll stillness under speed lines.
      S.fx = 'still'; S.lines = 1;
      await tween(0.55, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.9, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: the wave. Each slice hops in turn, twice, under falling confetti.
      S.lines = 0;
      await tween(3.2, k => { S.wave = k; if (Math.random() < 0.7) rainConfetti(1); }, v => v);
      if (ep !== env.epoch) return;
      S.wave = 0;
      // Beat 3: the pop. The slices fall open at once in a burst of confetti.
      S.fx = 'fan'; S.jolt = 0.6;
      for (let i = 0; i < 80; i++) spawnCrumb(g.position.z, 1.8);
      await tween(1.0, k => { S.fan = k; }, out);
      if (ep !== env.epoch) return;
      await tween(1.2, () => { if (Math.random() < 0.4) rainConfetti(1); });
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async drift(g, z0, z1, ep) {
      // The drift finish. Beat 1: a long, quiet look at the whole env.loaf.
      S.fx = 'still';
      await tween(0.9, k => { g.position.z = z0 + (z1 - z0) * io(k); }, v => v);
      if (ep !== env.epoch) return;
      await tween(1.2, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: the weight goes. The slices lift and turn, slowly.
      S.fx = 'seam';
      await tween(3.2, k => { S.float = k; });
      if (ep !== env.epoch) return;
      S.fx = 'eyes';
      await tween(2.4, () => {});
      if (ep !== env.epoch) return;
      // Beat 3: the weight comes back. They drop at once and land open.
      S.fx = 'fan';
      await tween(0.24, k => { S.float = 1 - k * k; S.fan = k; }, v => v);
      if (ep !== env.epoch) return;
      S.float = 0; S.fan = 1; S.jolt = 0.8;
      for (let i = 0; i < 50; i++) spawnCrumb(g.position.z, 1.5);
      await tween(1.1, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async draw(g, z0, z1, ep) {
      // The draw finish. Beat 1: the env.loaf stands. Nothing moves for a long time.
      S.fx = 'still';
      await tween(0.55, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      await tween(2.2, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: the shot. One jolt, a puff of crumbs, and still it stands.
      S.jolt = 1;
      for (let i = 0; i < 40; i++) spawnCrumb(g.position.z, 1.6);
      await tween(1.1, () => {});
      if (ep !== env.epoch) return;
      // Beat 3: it goes down slowly, slice by slice.
      S.fx = 'fan'; S.hard = true; S.landed = 0;
      await tween(4.2, k => { S.fan = k; }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.8, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async abduct(g, z0, z1, ep) {
      // The abduct finish. Beat 1: the env.loaf rests. A shadow comes.
      S.fx = 'still';
      await tween(0.55, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      // A saucer that is already overhead comes down from where it is.
      const start = S.ufoOn ? UFO_AT.clone() : UFO_FAR;
      S.ufoOn = true; S.beam = 0;
      await flyUfo(1.3, start, ufoHover(z1));
      if (ep !== env.epoch) return;
      // Beat 2: the beam takes the slices up for a look. They turn in it, apart.
      S.fx = 'seam';
      await tween(0.3, k => { S.beam = k; });
      if (ep !== env.epoch) return;
      await tween(2.6, k => { S.float = k; });
      if (ep !== env.epoch) return;
      await tween(1.4, () => {});
      if (ep !== env.epoch) return;
      // Beat 3: the beam env.cuts out. They drop at once and land open; the saucer is gone.
      S.fx = 'fan'; S.beam = 0;
      await tween(0.24, k => { S.float = 1 - k * k; S.fan = k; }, v => v);
      if (ep !== env.epoch) return;
      S.float = 0; S.fan = 1; S.jolt = 0.8;
      for (let i = 0; i < 50; i++) spawnCrumb(g.position.z, 1.5);
      // In the saucer scene it goes back up and stays; otherwise it leaves.
      if (ufoStays()) await flyUfo(0.8, ufoHover(z1), ufoHigh());
      else await flyUfo(0.4, ufoHover(z1), UFO_FAR, inn);
      if (ep !== env.epoch) return;
      if (!ufoStays()) S.ufoOn = false;
      await tween(0.9, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async coins(g, z0, z1, ep) {
      // The coins finish. Beat 1: the env.loaf waits, like a block about to be hit.
      S.fx = 'still';
      await tween(0.55, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.9, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: the slices pop up one after the other, spin as coins do, and land open.
      S.fx = 'fan';
      await tween(4.2, k => { S.pop = k; }, v => v);
      if (ep !== env.epoch) return;
      S.pop = 0; S.fan = 1;
      await tween(0.5, () => {});
      if (ep !== env.epoch) return;
      if (!(await freezeCard(CARD_CLEAR, 1.8, ep, 'pixel', 0))) return;
      S.fx = '';
    },
    async grab(g, z0, z1, ep) {
      // The grab finish. Beat 1: the slices fall open, as on any day.
      S.fx = 'fan';
      await tween(1.2, k => { S.fan = k; g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      // Beat 2: the claw comes down over the row and takes one slice.
      const over = g.position.x + 0.13;
      S.clawOn = true; S.held = false; S.grip = 1; S.swing = 0.12;
      await tween(1.3, k => { CLAW_AT.set(over, TOP + 1.5 - 0.92 * k, z1); }, out);
      if (ep !== env.epoch) return;
      await tween(0.3, k => { S.grip = 1 - k; });
      if (ep !== env.epoch) return;
      await tween(1.1, k => { S.pick = k; CLAW_AT.y = TOP + 0.58 + 0.24 * k; });
      if (ep !== env.epoch) return;
      // Beat 3: it holds, trembling. Then the slice slips out, and the claw goes home with nothing.
      S.swing = 0.2;
      await tween(1.0, () => {});
      if (ep !== env.epoch) return;
      S.grip = 0.35;
      await tween(0.16, k => { S.pick = 1 - k * k; }, v => v);
      if (ep !== env.epoch) return;
      S.pick = 0; S.jolt = 0.45;
      for (let i = 0; i < 12; i++) spawnCrumb(g.position.z, 1.2);
      await tween(0.6, () => {});
      if (ep !== env.epoch) return;
      await tween(0.7, k => { CLAW_AT.y = TOP + 0.82 + 2.2 * k * k; }, v => v);
      if (ep !== env.epoch) return;
      S.clawOn = false;
      S.fx = '';
    },
    async climb(g, z0, z1, ep) {
      // The climb finish. Beat 1: the env.loaf lies still, a long while.
      S.fx = 'still';
      await tween(0.55, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      await tween(1.6, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: one slice stirs, stands, sways and lies down. Then the next. Then all of them.
      S.fx = 'fan';
      await tween(7.0, k => { S.climb = k; }, v => v);
      if (ep !== env.epoch) return;
      S.climb = 0; S.fan = 1;
      await tween(0.9, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async sawn(g, z0, z1, ep) {
      // The sawn finish. Beat 1: the env.loaf, whole. A pause for the house.
      S.fx = 'still';
      await tween(0.55, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      await tween(1.1, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: sawn in fifteen. From above, the slices stand apart, in the air, for all to see.
      S.fx = 'eyes';
      await tween(0.5, k => { S.apart = k; }, out);
      if (ep !== env.epoch) return;
      await tween(1.5, () => {});
      if (ep !== env.epoch) return;
      // Beat 3: restored. They close up in one move, with a twinkle. The env.loaf is whole again.
      S.fx = 'still';
      await tween(0.22, k => { S.apart = 1 - k; });
      if (ep !== env.epoch) return;
      S.apart = 0;
      markTwinkle(V.set(g.position.x, TOP + 0.3, g.position.z));
      await tween(0.45, k => { S.tw = k; }, v => v);
      if (ep !== env.epoch) return;
      S.tw = 0;
      await tween(0.9, () => {});
      if (ep !== env.epoch) return;
      // Beat 4: and then it is not. The slices fall open in a flourish of cards.
      S.fx = 'fan'; S.jolt = 0.4;
      puffAt(g.position.x, TOP + 0.3, g.position.z, 70, 1.7, CARD_WHITE, 0.6, 2.4);
      puffAt(g.position.x, TOP + 0.3, g.position.z, 30, 1.7, CARD_RED, 0.6, 2.4);
      await tween(1.1, k => { S.fan = k; }, out);
      if (ep !== env.epoch) return;
      await tween(1.4, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async pin(g, z0, z1, ep) {
      // The pin finish. Beat 1: the slices go down hard, all at once.
      S.fx = 'fan'; S.arena = true; S.flashes = 0.6;
      await tween(0.5, k => { S.fan = k * k; g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      S.jolt = 1;
      for (let i = 0; i < 40; i++) spawnCrumb(g.position.z, 1.5);
      await tween(0.8, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: the count. One. Two. Three. Each slap of the deck makes the slices jump; they stay down.
      for (let n = 1; n <= 3; n++) {
        countCard(n);
        S.jolt = 0.55;
        await tween(0.28, k => { S.bounce = Math.sin(k * Math.PI); }, v => v);
        if (ep !== env.epoch) return;
        S.bounce = 0;
        await tween(0.5, () => {});
        if (ep !== env.epoch) return;
      }
      hideCard();
      // Beat 3: the bell. Pyro from both corners, and every camera in the house.
      S.flashes = 1; S.jolt = 0.6;
      pyro(34);
      await tween(1.6, k => { if (Math.random() < 0.5 * (1 - k)) pyro(2); }, v => v);
      if (ep !== env.epoch) return;
      S.flashes = 0; S.arena = false;
      S.fx = '';
    },
    async toast(g, z0, z1, ep) {
      // The toaster finish. Beat 1: the env.loaf slides out, whole.
      S.fx = 'still';
      await tween(0.55, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.35, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: the slices pop up in pairs, one pair after the other; each pop jolts the frame.
      S.fx = 'toast';
      let popped = -1;
      await tween(2.6, k => {
        S.toast = k;
        const n = Math.floor(k * (PAIRS + 1.5));
        if (n === popped || n >= PAIRS) return;
        popped = n;
        S.jolt = 0.22;
        for (let c = 0; c < 4; c++) spawnCrumb(g.position.z, 1.2);
      }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.5, () => {});
      if (ep !== env.epoch) return;
      // Beat 3: the pairs fall open into the fan.
      S.fx = 'fan';
      await tween(1.0, k => { S.fan = k; }, v => v);
      if (ep !== env.epoch) return;
      S.toast = 0;
      await tween(0.5, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async crack(g, z0, z1, ep) {
      // The crack finish. Beat 1: the block slides out, whole. Ice slides far and stops late.
      S.fx = 'still';
      await tween(0.9, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.5, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: one hard crack. It parts into five clean blocks; chips fly.
      S.fx = 'seam';
      S.jolt = 0.9;
      puffAt(0, TOP + 0.14, z1, 70, 1.6, ICE_CHIP, 0.5, 1.4);
      await tween(0.16, k => { S.blocks = k; }, out);
      if (ep !== env.epoch) return;
      await tween(0.9, () => {});
      if (ep !== env.epoch) return;
      // Beat 3: the blocks glide apart on the deck, slowly, each its own way.
      S.fx = 'fan';
      await tween(2.0, k => { S.glide = k; }, out);
      if (ep !== env.epoch) return;
      await tween(0.4, () => {});
      if (ep !== env.epoch) return;
      // Beat 4: each block falls open into its slices.
      S.jolt = 0.3;
      puffAt(0.13, TOP + 0.08, z1, 30, 1, ICE_CHIP, 0.6, 1.2);
      await tween(1.0, k => { S.fan = k; }, v => v);
      if (ep !== env.epoch) return;
      S.blocks = 0; S.glide = 0;
      await tween(0.5, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async wobble(g, z0, z1, ep) {
      // The wobble finish. Beat 1: it slides out whole, as if the blades did nothing, and it quivers.
      S.fx = 'still';
      S.wob = 1;
      await tween(0.7, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      // Beat 2: the camera waits for the wobble to stop.
      S.fx = 'seam';
      await tween(2.4, () => {});
      if (ep !== env.epoch) return;
      // Beat 3: it is still. Only now do the slices part, one after the other, and each sets the rest off again.
      S.fx = 'fan';
      let gone = -1;
      await tween(2.6, k => {
        S.fan = k;
        const n = Math.floor(k * 5);
        if (n !== gone) { gone = n; S.wob = Math.max(S.wob, 0.45); }
      }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.8, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async pop(g, z0, z1, ep) {
      // The pop finish. Beat 1: it slides out whole and tight, as if nothing happened.
      S.fx = 'still';
      await tween(0.7, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      S.fx = 'seam';
      await tween(1.1, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: it bursts. The air goes out of it and it tears round the room.
      S.fx = 'room';
      S.jolt = 1; S.flashes = 1;
      puffAt(0, TOP + 0.14, z1, 60, 1.8, POP_SCRAP, 0.5, 1.5);
      g.rotation.order = 'ZYX';
      let puffs = 0;
      await tween(2.4, k => {
        S.flashes = Math.max(0, 1 - k * 12);
        // in: it leaves the deck. home: it comes back to it.
        const inn_ = smooth(clamp01(k / 0.08)), home = smooth(clamp01((k - 0.84) / 0.16)), fly = inn_ * (1 - home);
        g.position.set(Math.sin(k * 13) * 1.15 * fly, TOP + (0.75 + Math.sin(k * 19 + 1) * 0.45) * fly, z1 + (Math.cos(k * 10) * 0.75 - 0.4) * fly);
        g.rotation.set(k * 31 * fly, k * 23 * fly, Math.sin(k * 40) * 0.8 * fly);
        // It goes limp and thin as the air leaves.
        arr.sy = 1 - 0.72 * smooth(clamp01(k / 0.5)); arr.sz = 1 - 0.3 * smooth(clamp01(k / 0.5));
        if (k * 30 > puffs && fly > 0.5) { puffs++; puffAt(g.position.x, g.position.y, g.position.z, 1, 0.3, AIR_PUFF, 0.03, 0.8); }
      }, v => v);
      if (ep !== env.epoch) return;
      // Beat 3: it slaps down on the deck, flat, and falls open as flat slices.
      g.position.set(0, TOP, z1); g.rotation.set(0, 0, 0);
      S.jolt = 0.6;
      S.fx = 'fan';
      await tween(0.9, k => { S.fan = k; }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.7, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async haunt(g, z0, z1, ep) {
      // The haunt finish. Beat 1: it drifts out whole. The blades did nothing to it.
      S.fx = 'still';
      await tween(1.3, k => { g.position.z = z0 + (z1 - z0) * smooth(k); }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.6, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: slice by slice it lets go, drifts up, and is gone.
      S.fx = 'toast';
      await tween(3.2, k => { S.drift = k; }, v => v);
      if (ep !== env.epoch) return;
      // Beat 3: an empty deck.
      S.fx = 'still';
      S.fan = 1;
      await tween(0.9, () => {});
      if (ep !== env.epoch) return;
      // Beat 4: the slices come back down the way they went, and lie open.
      S.fx = 'fan';
      await tween(1.8, k => { S.drift = 1 - k; }, smooth);
      if (ep !== env.epoch) return;
      S.drift = 0;
      await tween(0.6, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async mint(g, z0, z1, ep) {
      // The mint finish. Beat 1: the bar grinds out over the deck and throws sparks all the way.
      S.fx = 'still'; S.hard = true; S.landed = 0;
      let lit = 0;
      await tween(1.3, k => { g.position.z = z0 + (z1 - z0) * k; if (k * 26 > lit) { lit++; jet((Math.random() - 0.5) * 0.5, TOP + 0.01, g.position.z + 0.12, 3); } }, v => v);
      if (ep !== env.epoch) return;
      S.jolt = 0.5;
      await tween(0.7, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: the slabs drop one by one, like bullion; each landing rings, sparks and glints.
      S.fx = 'fan';
      let down = 0;
      await tween(3.4, k => {
        S.fan = k;
        // A slab is down one step after its turn starts.
        const n = Math.floor(k * (SLICES + 1)) - 1;
        if (n < down || n >= SLICES) return;
        down = n + 1;
        const x = 0.13 + env.loaf.slices[SLICES - 1 - n].userData.x0 * 1.18;
        jet(x, TOP + 0.02, z1 + 0.1, 5);
        if (n % 3 === 0) { markTwinkle(V.set(x, TOP + 0.2, z1)); tween(0.3, t => { S.tw = t; }, v => v).then(() => { S.tw = 0; }); }
      }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.6, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async unwind(g, z0, z1, ep) {
      // The unwind finish. Beat 1: it slides out whole, and ticks three times.
      S.fx = 'still';
      await tween(0.6, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      for (let i = 0; i < 3; i++) {
        S.jolt = 0.14;
        await tween(0.38, () => {});
        if (ep !== env.epoch) return;
      }
      // Beat 2: the spring lets go. The slices fly open, and the gears and springs fly out.
      S.fx = 'toast';
      S.jolt = 0.85;
      throwWorks(0, TOP + 0.12, z1);
      await tween(0.45, k => { S.fan = k; }, out);
      if (ep !== env.epoch) return;
      await tween(1.7, () => {});
      if (ep !== env.epoch) return;
      // Beat 3: the cuckoo comes up out of the slices, calls twice, and goes back down.
      await tween(0.22, k => { S.cuckoo = k; }, out);
      if (ep !== env.epoch) return;
      for (let i = 0; i < 2; i++) {
        S.jolt = 0.2;
        markTwinkle(V.set(0.13, TOP + 0.42, z1));
        await tween(0.4, k => { S.tw = k; S.cuckoo = 1 - 0.18 * Math.sin(k * Math.PI); }, v => v);
        if (ep !== env.epoch) return;
        S.tw = 0;
      }
      await tween(0.3, () => {});
      if (ep !== env.epoch) return;
      await tween(0.25, k => { S.cuckoo = 1 - k; }, inn);
      if (ep !== env.epoch) return;
      S.cuckoo = 0;
      S.fx = 'fan';
      await tween(0.7, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async sprout(g, z0, z1, ep) {
      // The sprout finish. Beat 1: it slides out in a cloud of spores, and falls open.
      S.fx = 'still';
      puffAt(0, TOP + 0.2, z0, 40, 0.8, SPORE, 0.5, 0.6);
      await tween(0.7, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      S.fx = 'fan';
      await tween(1.3, k => { S.fan = k; }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.6, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: the slices lie still, and things grow on them. A mushroom comes up on every slice.
      S.fx = 'seam';
      let puffs = 0;
      await tween(3.4, k => {
        S.sprout = k;
        if (k * 9 > puffs) { puffs++; puffAt(0.13 + (Math.random() - 0.5) * 0.6, TOP + 0.2, z1, 5, 0.5, SPORE, 0.1, 0.6); }
      }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.9, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async wring(g, z0, z1, ep) {
      // The wring finish. Beat 1: it slides out whole and quivers.
      S.fx = 'still';
      S.wob = 0.8;
      await tween(0.7, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.5, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: it is wrung flat. Water sprays out of it.
      S.fx = 'toast';
      let sprays = 0;
      await tween(0.7, k => {
        arr.sy = 1 - 0.72 * smooth(k);
        if (k * 10 > sprays) { sprays++; puffAt((Math.random() - 0.5) * 0.5, TOP + 0.06, z1 + 0.1, 8, 1.4, WATER, 0.25, 0.7); }
      }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.35, () => {});
      if (ep !== env.epoch) return;
      // Beat 3: it springs back, past its own height, and the slices fly apart.
      S.jolt = 0.6; S.wob = 1;
      await tween(0.3, k => { arr.sy = 0.28 + 0.72 * k + 0.3 * Math.sin(k * Math.PI); S.fan = k; }, out);
      if (ep !== env.epoch) return;
      arr.sy = 1;
      await tween(1.4, () => {});
      if (ep !== env.epoch) return;
      S.fx = 'fan';
      await tween(0.7, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async snap(g, z0, z1, ep) {
      // The snap finish. Beat 1: it slides out whole. Every loose bit of metal in the shop comes to it.
      S.fx = 'still';
      await tween(0.7, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      S.fx = 'toast';
      pullWorks();
      await tween(2.2, () => {});
      if (ep !== env.epoch) return;
      // Beat 2: the slices try to part, twice. Each time they snap shut again.
      S.fx = 'seam';
      for (let i = 0; i < 2; i++) {
        await tween(0.5, k => { S.fan = 0.3 * k; }, out);
        if (ep !== env.epoch) return;
        await tween(0.09, k => { S.fan = 0.3 * (1 - k); }, v => v);
        if (ep !== env.epoch) return;
        S.fan = 0; S.jolt = 0.55;
        await tween(0.45, () => {});
        if (ep !== env.epoch) return;
      }
      // Beat 3: the middle slice lifts and turns end for end. Like poles now meet.
      await tween(0.9, k => { S.flip = k; }, v => v);
      if (ep !== env.epoch) return;
      await tween(0.25, () => {});
      if (ep !== env.epoch) return;
      // Beat 4: the env.loaf throws itself apart, and the metal falls off it.
      S.fx = 'fan';
      S.jolt = 0.9;
      dropWorks();
      await tween(0.28, k => { S.fan = k; }, out);
      if (ep !== env.epoch) return;
      await tween(1.6, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async stack(g, z0, z1, ep) {
      // The stack finish. Beat 1: the env.loaf slides out, whole.
      S.fx = 'still';
      await tween(0.55, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      // Beat 2: slice by slice it piles itself into one tall, neat stack.
      S.fx = 'stack';
      let laid = -1;
      await tween(3.2, k => {
        S.stack = k;
        // A slice lands three steps after it leaves the row.
        const n = Math.floor(k * (SLICES + 3)) - 3;
        if (n <= laid || n >= SLICES) return;
        laid = n;
        S.jolt = 0.12;
      }, v => v);
      if (ep !== env.epoch) return;
      // Beat 3: the stack leans, further and further.
      await tween(1.1, k => { S.teeter = k; }, inn);
      if (ep !== env.epoch) return;
      // Beat 4: it goes. The slices slide off the top and come to rest as the fan.
      S.jolt = 0.5;
      for (let c = 0; c < 24; c++) spawnCrumb(g.position.z, 1.4);
      await tween(0.9, k => { S.slump = k; }, v => v);
      if (ep !== env.epoch) return;
      S.fan = 1; S.stack = 0; S.teeter = 0; S.slump = 0;
      S.fx = 'fan';
      await tween(0.7, () => {});
      if (ep !== env.epoch) return;
      S.fx = '';
    },
    async peck(g, z0, z1, ep) {
      // The peck finish. Beat 1: the slices fall open, plainly.
      S.fx = 'fan';
      await tween(1.1, k => { S.fan = k; g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      // Beat 2: the flock comes back and lands in a row on the counter, under the chute.
      S.fx = 'peck';
      const from = new THREE.Vector3(-2.6, TOP + 1.7, 3.2), over = new THREE.Vector3(0.13, 0.6, 0.85);
      S.flock = 1; S.flockK = 0; S.scatter = 0; S.peck = 0; S.strings = 0;
      flock.yaw = Math.atan2(over.x - from.x, over.z - from.z);
      await tween(1.3, k => { flock.at.lerpVectors(from, over, k); flock.at.y += Math.sin(k * Math.PI) * 0.2; });
      if (ep !== env.epoch) return;
      await tween(0.6, k => { S.flockK = k; }, v => v);
      if (ep !== env.epoch) return;
      // Beat 3: they peck at the crumbs.
      S.flockK = 1; S.peck = 1;
      let fed = 0;
      await tween(2.8, k => {
        if (k * 14 < fed) return;
        fed++;
        const b = flock.birds[fed % BIRDS].perch;
        puffAt(b.x, 0.03, b.z - 0.1, 2, 0.5, null, 0.04, 1);
      }, v => v);
      if (ep !== env.epoch) return;
      // Beat 4: the machine clunks. They are gone, and the feathers are not.
      S.peck = 0; S.jolt = 0.7;
      puffAt(0.13, 0.25, 0.78, 26, 1.3, FEATHER, 0.5, 2);
      await tween(0.9, k => { S.scatter = k; }, v => v);
      if (ep !== env.epoch) return;
      S.flock = 0; S.scatter = 0; S.flockK = 0;
      S.fx = 'fan';
      await tween(0.7, () => {});
      if (ep !== env.epoch) return;
      S.fan = 1;
      S.fx = '';
    },
    async slabs(g, z0, z1, ep) {
      // The slab finish. Beat 1: the env.loaf stands whole, a long beat.
      S.fx = 'still'; S.lines = 1; S.hard = true; S.landed = 0;
      await tween(0.55, k => { g.position.z = z0 + (z1 - z0) * out(k); }, v => v);
      if (ep !== env.epoch) return;
      await tween(1.0, k => { S.lines = 1 - k * k; });
      if (ep !== env.epoch) return;
      // Beat 2: the slices drop one by one, like stone; each landing jolts the frame.
      S.fx = 'fan';
      await tween(3.2, k => { S.fan = k; }, v => v);
      if (ep !== env.epoch) return;
      S.fx = '';
    },
  };
}
