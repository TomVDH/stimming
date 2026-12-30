// The opening: five slow frames out of black, then the corner from above, the name, and a slow turn to the shop.
// The camera stands as in an anime's establishing shots: the snow, the smoke and the light move.
import type { Shot, View } from './view.ts';

const near = .3, far = 90;
/** dark: seconds that the last cut takes to go dark. black: seconds of black. up: seconds that the street takes to come up.
 *  name: seconds before the name. stay: seconds that the name stays. gone: seconds that it fades before the turn.
 *  turn: seconds to the corner. rise: metres a second that the camera climbs under the name. */
export const OPENING = { dark: 1.4, black: .7, up: 2.6, name: 2.2, stay: 5, gone: 1.8, turn: 12, rise: .14 };

/** hold: seconds. drift: metres that the camera travels sideways, up and back, at one speed; without it the frame is still.
 *  storm: the storm is in from this cut on. neon: the window's sign flickers. roll: radians that the head tilts.
 *  door: a gust pushes the shop's door open. */
export interface Cut { hold: number; pos: [number, number, number]; aim: [number, number, number]; fov: number; width: number; drift?: [number, number, number]; storm?: true; neon?: true; roll?: number; door?: true }
export const CUTS: Cut[] = [
  // The sky over the roofs. The near roof slides past a city that stands still.
  { hold: 5.6, pos: [4.8, 9.6, 17], aim: [-3, 12.6, -20], fov: 34, width: 16, drift: [1.5, 0, 0] },
  // The street lamp from the road. The storm blows through its light.
  { hold: 4.4, pos: [7.6, 1.4, -1], aim: [5.4, 6.1, -8.4], fov: 30, width: 4, storm: true },
  // A buried car, and the shop's sign behind the stair. The camera creeps to the shop.
  { hold: 4.6, pos: [-22.2, 1.5, 7.5], aim: [-4.2, 3.6, 1], fov: 20, width: 8, drift: [.45, 0, 0] },
  // Open, and a cat is lost.
  { hold: 4.4, pos: [-2.1, 1.5, 3.9], aim: [-2.75, 2.12, 0], fov: 24, width: 2, neon: true },
  // Low on the shop's floor, the head tilted: the door blows open and the snow comes in.
  { hold: 5.6, pos: [-2.02, .56, -2.95], aim: [-1.02, 1.16, -.98], fov: 62, width: 1.7, roll: .22, drift: [.1, 0, .2], door: true },
  // The cat, upstairs.
  { hold: 5.4, pos: [2.4, 1.6, 8], aim: [-.9, 5.2, 0], fov: 20, width: 3 },
];

/** The last frame: the corner and its entrance from high up, as in Roof, with clean snow for the name. */
export const ABOVE: Cut = { hold: 4.8, pos: [12.6, 15.6, 11.4], aim: [4.6, 0, -.6], fov: 38, width: 16 };

/** An old tube: seconds into its cut, then its level from there on. No second holds more than two dips. */
const TUBE: readonly (readonly [number, number])[] = [
  [0, 1], [1, .3], [1.07, 1], [1.26, .14], [1.4, .7], [1.5, 1], [2.75, .2], [2.83, .9], [3.02, .05], [3.32, .6], [3.4, 1],
];
export const flicker = (t: number) => TUBE.reduce((level, [at, next]) => t >= at ? next : level, 1);

/** The door in its cut: seconds before the gust, and radians that it opens. */
export const GUST = { at: 1.3, wide: 1.18 };
/** The door's angle and the snow, t seconds into the cut. The door starts slowly, swings a little too far and settles. */
export function blown(t: number) {
  const s = Math.max(0, t - GUST.at), far = Math.min(1, s / 1.7);
  return { angle: GUST.wide * (1 - Math.exp(-2.4 * s) * (Math.cos(2.6 * s) + 2.4 / 2.6 * Math.sin(2.6 * s))), snow: Math.min(1, Math.max(0, s - .12) / .5), reach: far * (2 - far) };
}

export interface Opening {
  /** True from the first cut to the end of the turn. */
  readonly on: boolean;
  /** Starts the clock. Until then the first cut stands in black. */
  play(): void;
  /** Ends on the home view at once. */
  skip(): void;
  step(dt: number): void;
}
export interface Plates { word: HTMLElement | null; dip: HTMLElement | null; storm?: () => void; neon?: (level: number) => void; door?: (at: ReturnType<typeof blown>) => void }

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

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Where a view looks: radians round, radians up, metres to its aim. */
const look = ({ pos, aim }: Pick<Shot, 'pos' | 'aim'>) => {
  const [x, y, z] = aim.map((v, i) => v - pos[i]);
  return [Math.atan2(x, -z), Math.atan2(y, Math.hypot(x, z)), Math.hypot(x, y, z)];
};
/** Turns the frame from above to the home view. k is the share of the turn, up the metres climbed. */
export function turned(live: Shot, home: Shot, k: number, up: number) {
  const e = ease(k), from = look(ABOVE), to = look(home);
  const [round, tilt, far] = from.map((v, i) => mix(v, to[i], e));
  for (let i = 0; i < 3; i++) live.pos[i] = mix(ABOVE.pos[i], home.pos[i], e);
  live.pos[1] += up * (1 - e);
  live.aim[0] = live.pos[0] + Math.sin(round) * Math.cos(tilt) * far;
  live.aim[1] = live.pos[1] + Math.sin(tilt) * far;
  live.aim[2] = live.pos[2] - Math.cos(round) * Math.cos(tilt) * far;
  live.fov = mix(ABOVE.fov, home.fov, e);
  live.width = mix(ABOVE.width, home.width, e);
}

/** still: no cuts and no turn, only the name over the home view. */
export function createOpening(view: View, home: Shot, { word, dip, storm, neon, door }: Plates, still: boolean, done: () => void): Opening {
  let on = !still, running = false, cut = -1, t = 0, dark = Infinity, live: Shot = home, named = 0;
  const black = plate(dip);
  const name = () => {
    if (named) return;
    word?.classList.add('on');
    named = Number(setTimeout(() => word?.classList.remove('on'), OPENING.stay * 1000));
  };
  const go = (i: number) => {
    cut = i; t = 0;
    neon?.(1);
    door?.(blown(0));
    const from = CUTS[i] ?? ABOVE;
    if (from.storm) storm?.();
    // The name stands on the clean snow.
    if (from === ABOVE) word?.classList.add('snow');
    live = { id: 'opening', label: '', pos: [...from.pos], aim: [...from.aim], fov: from.fov, width: from.width, loose: 0, roll: from.roll, near, far };
    view.cut(live);
  };
  const finish = (skipped: boolean) => {
    on = running = false;
    neon?.(1);
    door?.(blown(0));
    black(false, .6);
    // The turn already stands on the home view: a cut there would show.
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
        if (from.door) door?.(blown(t));
        drifted(live, from, k);
        const last = cut === CUTS.length - 1;
        if (last && dark === Infinity && t >= from.hold - OPENING.dark) { dark = t; black(true, OPENING.dark); }
        // The picture is dark before the camera leaves the last cut, also when frames are slow.
        if (k >= 1 && (!last || t >= dark + OPENING.dark + .1)) go(cut + 1);
        return;
      }
      const s = t - OPENING.black;
      if (s < 0) return;
      black(false, OPENING.up);
      if (s > OPENING.name) name();
      // The camera turns when the name is almost gone.
      const k = Math.min(1, Math.max(0, (s - OPENING.name - OPENING.stay - OPENING.gone) / OPENING.turn));
      turned(live, home, k, OPENING.rise * s);
      if (k >= 1) finish(false);
    },
  };
}
