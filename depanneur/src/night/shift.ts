// Midnight is 24 so the slider runs in one direction.
export const OPEN = 21, END = 24.5;
const CLOSE = 23, SECONDS = 480;

export function clockText(hour: number) {
  const minutes = Math.round(hour * 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return pad(Math.floor(minutes / 60) % 24) + ':' + pad(minutes % 60);
}

/** Each light's end after 23:00: its first minute and how long it takes. The tubes go from the back to the front. */
const ENDS = { fridge: [0, .15], card: [.1, .5], neon: [1, .4], sign: [2, .6], back: [3.2, .9], middle: [4.4, .9], front: [5.6, .9] } as const;
/** The minute when the last tube is dark, from 21:00. */
export const DARK = (CLOSE - OPEN) * 60 + ENDS.front[0] + ENDS.front[1];

/** How far one light is through its end, 0 to 1. */
const through = (hour: number, [from, long]: readonly [number, number]) => Math.max(0, Math.min(1, ((hour - CLOSE) * 60 + 1e-6 - from) / long));
/** An old tube on its way out: it dips, comes back, dips again and fades. */
function dying(u: number) {
  if (u <= 0) return 1;
  if (u < .14) return .45;
  if (u < .34) return .92;
  if (u < .44) return .3;
  return .62 * ((1 - u) / .56) ** 1.6;
}

/** The shop at one time: each light 0 to 1, and how far the card on the door has turned. */
export function stateAt(hour: number) {
  const open = hour < CLOSE, at = (k: keyof typeof ENDS) => through(hour, ENDS[k]);
  const rows: [number, number, number] = [dying(at('front')), dying(at('middle')), dying(at('back'))];
  const turn = at('card');
  return {
    open, busy: open && hour >= 22.5, crew: hour >= 23.75 && hour < 24,
    fridge: 1 - at('fridge'), neon: dying(at('neon')), sign: dying(at('sign')), rows, card: turn * turn * (3 - 2 * turn),
  };
}

export function createShift() {
  let seconds = 0;
  return {
    get hour() { return OPEN + seconds * (END - OPEN) / SECONDS; },
    set(hour: number) {
      seconds = Math.max(0, Math.min(SECONDS, (hour - OPEN) * SECONDS / (END - OPEN)));
    },
    step(dt: number) {
      seconds += Math.max(0, Math.min(dt, 0.1));
      if (seconds >= SECONDS - 1e-8) seconds = SECONDS;
    },
  };
}
