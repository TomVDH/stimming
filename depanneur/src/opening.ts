// The opening: four slow frames out of black, then a slow pan to the shop and the name.
// The camera stands as in an anime's establishing shots: the snow, the smoke and the light move.
import type { Shot, View } from './view.ts';

const near = .3, far = 90;
/** Seconds of black before the shop, seconds the pan takes, degrees it turns, the pan's share before the name, seconds the name stays. */
export const OPENING = { black: .9, pan: 9, swing: 23, name: .62, stay: 5.4 };

/** hold: seconds. drift: metres that the camera travels sideways, up and back, at one speed; without it the frame is still. */
interface Cut { hold: number; pos: [number, number, number]; aim: [number, number, number]; fov: number; width: number; drift?: [number, number, number] }
export const CUTS: Cut[] = [
  // The sky over the roofs. The near roof slides past a city that stands still.
  { hold: 6, pos: [4.8, 9.6, 17], aim: [-3, 12.6, -20], fov: 34, width: 16, drift: [1.6, 0, 0] },
  // A buried car, and the shop's sign behind the stair. The camera creeps to the shop.
  { hold: 4.8, pos: [-22.2, 1.5, 7.5], aim: [-4.2, 3.6, 1], fov: 20, width: 8, drift: [.45, 0, 0] },
  // Open, and a cat is lost.
  { hold: 4, pos: [-2.1, 1.5, 3.9], aim: [-2.75, 2.12, 0], fov: 24, width: 2 },
  // The cat, upstairs.
  { hold: 4.8, pos: [2.4, 1.6, 8], aim: [-.9, 5.2, 0], fov: 20, width: 3 },
];

export interface Opening {
  /** True from the first cut to the end of the pan. */
  readonly on: boolean;
  /** Starts the clock. Until then the first cut stands in black. */
  play(): void;
  /** Ends on the home view at once. */
  skip(): void;
  step(dt: number): void;
}
export interface Plates { word: HTMLElement | null; dip: HTMLElement | null }

/** No speed and no push at either end: a heavy head starts and stops like this. */
const ease = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);

/** still: no cuts and no pan, only the name over the home view. */
export function createOpening(view: View, home: Shot, { word, dip }: Plates, still: boolean, done: () => void): Opening {
  let on = !still, running = false, cut = -1, t = 0, live: Shot = home, named = 0;
  const dx = home.aim[0] - home.pos[0], dz = home.aim[2] - home.pos[2];
  const black = (show: boolean) => dip?.classList.toggle('on', show);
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
    const from = CUTS[i];
    live = from
      ? { id: 'opening', label: '', pos: [...from.pos], aim: [...from.aim], fov: from.fov, width: from.width, loose: 0, near, far }
      : { ...home, id: 'opening', pos: [...home.pos], aim: [...home.aim], loose: 0 };
    if (!from) turned(OPENING.swing, live.aim);
    view.cut(live);
  };
  const finish = () => {
    on = running = false;
    black(false);
    view.cut(home);
    view.rig.hold(false);
    done();
  };
  if (on) { view.rig.hold(true); black(true); go(0); }
  return {
    get on() { return on; },
    play() {
      if (!on) { if (still) name(); return; }
      running = true;
      black(false);
    },
    skip() {
      if (!on) return;
      clearTimeout(named);
      named = -1;
      word?.classList.remove('on');
      finish();
    },
    step(dt) {
      if (!running) return;
      t += dt;
      const from = CUTS[cut];
      if (from) {
        const k = Math.min(1, t / from.hold);
        from.drift?.forEach((far, i) => {
          live.pos[i] = from.pos[i] + far * k;
          live.aim[i] = from.aim[i] + far * k;
        });
        if (k < 1) return;
        go(cut + 1);
        if (cut === CUTS.length) black(true);
        return;
      }
      // The pan waits in black, then comes up as it starts to turn.
      if (t < OPENING.black) return;
      black(false);
      const k = Math.min(1, (t - OPENING.black) / OPENING.pan);
      turned(OPENING.swing * (1 - ease(k)), live.aim);
      if (k > OPENING.name) name();
      if (k >= 1) finish();
    },
  };
}
