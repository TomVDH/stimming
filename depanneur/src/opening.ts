// The opening: three still frames out of black, then a slow pan to the shop and the name.
// The camera stands as in an anime's establishing shots: the snow, the smoke and the light move.
import type { Shot, View } from './view.ts';

const near = .3, far = 90;
/** Seconds of black before the shop, seconds the pan takes, degrees it turns, the pan's share before the name, seconds the name stays. */
export const OPENING = { black: .9, pan: 9, swing: 23, name: .62, stay: 5.4 };

/** hold: seconds. rise: metres that the whole frame slides up, at one speed; without it the frame is still. */
interface Cut { hold: number; pos: [number, number, number]; aim: [number, number, number]; fov: number; width: number; rise?: number }
export const CUTS: Cut[] = [
  // The roof and its smoke, with downtown and Mont Royal past it. The frame slides up over the cornice.
  { hold: 6, pos: [3.5, 7.5, 2.6], aim: [1, 8.5, -6.5], fov: 34, width: 4, rise: .6 },
  // The cat in the flat's window. Only the snow moves.
  { hold: 4, pos: [-.3, 4, 4.6], aim: [-1.5, 5.3, 0], fov: 22, width: 1.5 },
  // The street lamp from the road. Only the snow moves.
  { hold: 4.2, pos: [7.5, 1.3, -1.5], aim: [5.6, 6.5, -8.2], fov: 24, width: 3 },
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
        const k = Math.min(1, t / from.hold), up = (from.rise ?? 0) * k;
        live.pos[1] = from.pos[1] + up;
        live.aim[1] = from.aim[1] + up;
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
