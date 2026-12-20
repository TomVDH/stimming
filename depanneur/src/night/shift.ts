// Midnight is 24 so the slider runs in one direction.
export const OPEN = 21, END = 24.5;
const CLOSE = 23, SECONDS = 480;

export function clockText(hour: number) {
  const minutes = Math.round(hour * 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return pad(Math.floor(minutes / 60) % 24) + ':' + pad(minutes % 60);
}

export function stateAt(hour: number) {
  const open = hour < CLOSE;
  const rows: [boolean, boolean, boolean] = [hour < CLOSE + 2/60, hour < CLOSE + 1/60, open];
  return { sign: open, fridge: open, rows, busy: open && hour >= 22.5, crew: hour >= 23.75 && hour < 24 };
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
