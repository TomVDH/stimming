// Slow TV: the corner's quiet frames, one after the other, while nobody touches the toy.
import { ABOVE, CUTS, drifted, plate, type Cut } from './opening.ts';
import { SHOTS } from './shots.ts';
import type { Shot, View } from './view.ts';

/** open: the frame needs the shop's lights. */
export interface Frame extends Cut { open?: true }
const [SKY, LAMP, CAR, NEON, CAT] = CUTS;
const quiet = ({ pos, aim, fov, width, drift }: Cut, hold: number, more: Partial<Frame> = {}): Frame => ({ hold, pos, aim, fov, width, drift, ...more });
const wide = (id: string, hold: number, more: Partial<Frame> = {}) => quiet({ ...SHOTS.find(s => s.id === id)!, hold }, hold, more);
/** Wide and close frames take turns. No frame flashes. */
export const REEL: Frame[] = [
  quiet(LAMP, 16),
  wide('front', 16),
  quiet(NEON, 14, { open: true }),
  quiet(CAR, 18, { drift: [.9, 0, 0] }),
  quiet(CAT, 14),
  wide('side', 18),
  quiet(ABOVE, 16),
  quiet(SKY, 20, { drift: [2.2, 0, 0] }),
  wide('opposite', 18, { drift: [1.4, 0, 0] }),
];
/** Seconds: the first view goes dark, stays black, then the first frame comes up. */
export const FADE = { dark: 1.4, black: .5, up: 2.6 };

export interface Reel {
  readonly on: boolean;
  start(): void;
  /** The caller puts its own view back. */
  stop(): void;
  step(dt: number): void;
}

/** open: true while the shop's lights are on. */
export function createReel(view: View, dip: HTMLElement | null, open: () => boolean): Reel {
  const black = plate(dip);
  let on = false, at = -1, t = 0, live: Shot | null = null, from: Frame | null = null;
  const next = () => {
    do at = (at + 1) % REEL.length; while (REEL[at].open && !open());
    from = REEL[at]; t = 0;
    live = { id: 'reel', label: '', pos: [...from.pos], aim: [...from.aim], fov: from.fov, width: from.width, loose: 0, near: .3, far: 90 };
    view.cut(live);
  };
  return {
    get on() { return on; },
    start() {
      if (on) return;
      on = true; t = 0; from = null;
      view.rig.hold(true);
      black(true, FADE.dark);
    },
    stop() {
      if (!on) return;
      on = false; from = live = null;
      black(false, .6);
      view.rig.hold(false);
    },
    step(dt) {
      if (!on) return;
      t += dt;
      if (!from) {
        if (t < FADE.dark + FADE.black) return;
        next();
        black(false, FADE.up);
        return;
      }
      if (t >= from.hold) { next(); return; }
      drifted(live!, from, t / from.hold);
    },
  };
}
