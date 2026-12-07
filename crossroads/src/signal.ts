// The signal's sequence: pure maths, no three.js.
// Belgian order: green, amber, red. Red and amber never show together.

export type Lamp = 'red' | 'amber' | 'green';
export type Lamps = Record<Lamp, number>;

// Phase lengths in seconds. The Dev sheet edits them.
export const CYCLE = { green: 20, amber: 3, red: 25 };
// From 00:00 to 06:00 the amber lamp blinks with this period in seconds.
export const BLINK = { from: 0, to: 6, period: 1 };

const wrap = (h: number) => ((h % 24) + 24) % 24;
const total = () => CYCLE.green + CYCLE.amber + CYCLE.red;
const mod = (t: number, p: number) => ((t % p) + p) % p;

export function isNight(hour: number): boolean {
  const h = wrap(hour);
  return h >= BLINK.from && h < BLINK.to;
}

// The lamps at time t: 1 for on, 0 for off.
export function lampsAt(t: number, hour: number): Lamps {
  if (isNight(hour)) {
    const on = mod(t, BLINK.period) < BLINK.period / 2 ? 1 : 0;
    return { red: 0, amber: on, green: 0 };
  }
  const c = mod(t, total());
  if (c < CYCLE.green) return { red: 0, amber: 0, green: 1 };
  if (c < CYCLE.green + CYCLE.amber) return { red: 0, amber: 1, green: 0 };
  return { red: 1, amber: 0, green: 0 };
}

// Seconds from t to the next lamp change; always above 0.
export function nextChange(t: number, hour: number): number {
  if (isNight(hour)) {
    const half = BLINK.period / 2;
    return half - mod(t, half) || half;
  }
  const c = mod(t, total());
  const edges = [CYCLE.green, CYCLE.green + CYCLE.amber, total()];
  const next = edges.find(e => e > c) ?? total();
  return next - c || total();
}
