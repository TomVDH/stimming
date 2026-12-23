// The opening: six slow frames out of black, then a slow pan to the shop and the name.
// The camera stands as in an anime's establishing shots: the snow, the smoke and the light move.
import type { Shot, View } from './view.ts';

const near = .3, far = 90;
/** Seconds that the last cut takes to go dark, seconds of black before the shop, seconds that the shop takes to come up, seconds the pan takes, degrees it turns, the pan's share before the name, seconds the name stays. */
export const OPENING = { dark: 1.4, black: .7, up: 2.6, pan: 9, swing: 23, name: .62, stay: 5.4 };

/** hold: seconds. drift: metres that the camera travels sideways, up and back, at one speed; without it the frame is still.
 *  storm: the storm is in from this cut on. neon: the window's sign flickers. */
export interface Cut { hold: number; pos: [number, number, number]; aim: [number, number, number]; fov: number; width: number; drift?: [number, number, number]; storm?: true; neon?: true }
export const CUTS: Cut[] = [
  // The sky over the roofs. The near roof slides past a city that stands still.
  { hold: 5.6, pos: [4.8, 9.6, 17], aim: [-3, 12.6, -20], fov: 34, width: 16, drift: [1.5, 0, 0] },
  // The street lamp from the road. The storm blows through its light.
  { hold: 4.4, pos: [7.6, 1.4, -1], aim: [5.4, 6.1, -8.4], fov: 30, width: 4, storm: true },
  // A bare tree, and one lit window behind it.
  { hold: 3.8, pos: [-17, 1.2, 9.5], aim: [-13, 5, 2], fov: 28, width: 5 },
  // A buried car, and the shop's sign behind the stair. The camera creeps to the shop.
  { hold: 4.6, pos: [-22.2, 1.5, 7.5], aim: [-4.2, 3.6, 1], fov: 20, width: 8, drift: [.45, 0, 0] },
  // Open, and a cat is lost.
  { hold: 4.4, pos: [-2.1, 1.5, 3.9], aim: [-2.75, 2.12, 0], fov: 24, width: 2, neon: true },
  // The cat, upstairs.
  { hold: 5.4, pos: [2.4, 1.6, 8], aim: [-.9, 5.2, 0], fov: 20, width: 3 },
];

/** An old tube: seconds into its cut, then its level from there on. No second holds more than two dips. */
const TUBE: readonly (readonly [number, number])[] = [
  [0, 1], [1, .3], [1.07, 1], [1.26, .14], [1.4, .7], [1.5, 1], [2.75, .2], [2.83, .9], [3.02, .05], [3.32, .6], [3.4, 1],
];
export const flicker = (t: number) => TUBE.reduce((level, [at, next]) => t >= at ? next : level, 1);

export interface Opening {
  /** True from the first cut to the end of the pan. */
  readonly on: boolean;
  /** Starts the clock. Until then the first cut stands in black. */
  play(): void;
  /** Ends on the home view at once. */
  skip(): void;
  step(dt: number): void;
}
export interface Plates { word: HTMLElement | null; dip: HTMLElement | null; storm?: () => void; neon?: (level: number) => void }

/** Moves the frame along its drift. k is the share of its time. */
export function drifted(live: Shot, from: Cut, k: number) {
  from.drift?.forEach((far, i) => {
    live.pos[i] = from.pos[i] + far * k;
    live.aim[i] = from.aim[i] + far * k;
  });
}
/** The black over the stage. It fades in this many seconds. */
export const plate = (dip: HTMLElement | null) => (show: boolean, secs: number) => {
  if (!dip || dip.classList.contains('on') === show) return;
  dip.style.transitionDuration = `${secs}s`;
  dip.classList.toggle('on', show);
};

/** No speed and no push at either end: a heavy head starts and stops like this. */
const ease = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);

/** still: no cuts and no pan, only the name over the home view. */
export function createOpening(view: View, home: Shot, { word, dip, storm, neon }: Plates, still: boolean, done: () => void): Opening {
  let on = !still, running = false, cut = -1, t = 0, dark = Infinity, live: Shot = home, named = 0;
  const dx = home.aim[0] - home.pos[0], dz = home.aim[2] - home.pos[2];
  const black = plate(dip);
  const name = () => {
    if (named) return;
    word?.classList.add('on');
    named = Number(setTimeout(() => word?.classList.remove('on'), OPENING.stay * 1000));
  };
  const turned = (deg: number, to: number[]) => {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    to[0] = home.pos[0] + dx * c - dz * s;
    to[2] = home.pos[2] + dx * s + dz * c;
  };
  const go = (i: number) => {
    cut = i; t = 0;
    neon?.(1);
    const from = CUTS[i];
    if (from?.storm) storm?.();
    live = from
      ? { id: 'opening', label: '', pos: [...from.pos], aim: [...from.aim], fov: from.fov, width: from.width, loose: 0, near, far }
      : { ...home, id: 'opening', pos: [...home.pos], aim: [...home.aim], loose: 0 };
    if (!from) turned(OPENING.swing, live.aim);
    view.cut(live);
  };
  const finish = (skipped: boolean) => {
    on = running = false;
    neon?.(1);
    black(false, .6);
    // The pan already stands on the home view: a cut there would show.
    if (skipped) view.cut(home); else view.take(home);
    view.rig.hold(false);
    done();
  };
  if (on) { view.rig.hold(true); black(true, 0); go(0); }
  return {
    get on() { return on; },
    play() {
      if (!on) { if (still) name(); return; }
      running = true;
      black(false, 1.5);
    },
    skip() {
      if (!on) return;
      clearTimeout(named);
      named = -1;
      word?.classList.remove('on');
      finish(true);
    },
    step(dt) {
      if (!running) return;
      t += dt;
      const from = CUTS[cut];
      if (from) {
        const k = Math.min(1, t / from.hold);
        if (from.neon) neon?.(flicker(t));
        drifted(live, from, k);
        const last = cut === CUTS.length - 1;
        if (last && dark === Infinity && t >= from.hold - OPENING.dark) { dark = t; black(true, OPENING.dark); }
        // The picture is dark before the camera leaves the last cut, also when frames are slow.
        if (k >= 1 && (!last || t >= dark + OPENING.dark + .1)) go(cut + 1);
        return;
      }
      // The pan waits in black, then comes up as it starts to turn.
      if (t < OPENING.black) return;
      black(false, OPENING.up);
      const k = Math.min(1, (t - OPENING.black) / OPENING.pan);
      turned(OPENING.swing * (1 - ease(k)), live.aim);
      if (k > OPENING.name) name();
      if (k >= 1) finish(false);
    },
  };
}
