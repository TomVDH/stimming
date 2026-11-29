// The stream keeper's year: four seasons that run on their own.
// Pure logic with no three.js, so node tests can run it.

export type Season = 'summer' | 'fall' | 'winter' | 'spring';

// Each season's length in seconds; the year lasts eight minutes.
export const SEASONS: readonly { id: Season; length: number }[] = [
  { id: 'summer', length: 120 },
  { id: 'fall', length: 150 },
  { id: 'winter', length: 90 },
  { id: 'spring', length: 120 },
];

// The winter flood's peak in cubic metres per second.
// Lower it if the flood leaves the banks.
export const FLOOD = 7;

// Each season holds one light, not the device clock.
const LIGHT: Record<Season, { hour: number; weather: number }> = {
  summer: { hour: 15.5, weather: 0 },
  fall: { hour: 9, weather: 0.45 },
  winter: { hour: 17.2, weather: 0.85 },
  spring: { hour: 8.5, weather: 0.15 },
};

export interface YearState {
  year: number;
  season: Season;
  // How far through the season, 0 to 1.
  t: number;
  // The scheduled discharge in cubic metres per second.
  flow: number;
  hour: number;
  weather: number;
}

const smooth = (a: number, b: number, x: number): number => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const bump = (t: number, at: number, w: number): number => Math.exp(-(((t - at) / w) ** 2));

// The flow at a point t (0 to 1) through a season.
// Each season starts where the last one ended, so the flow never jumps.
export function flowAt(season: Season, t: number): number {
  switch (season) {
    case 'summer':
      return 0.6;
    case 'fall': {
      // Rain comes in: up to 1.5 in the first tenth, then two rain pulses.
      if (t < 0.1) return 0.6 + 0.9 * smooth(0, 0.1, t);
      const q = 1.5 + 1.0 * smooth(0.1, 1, t) + 0.6 * bump(t, 0.4, 0.07) + 0.5 * bump(t, 0.7, 0.06);
      return Math.min(3, q);
    }
    case 'winter': {
      const start = flowAt('fall', 1);
      if (t <= 0.3) return start + (FLOOD - start) * smooth(0, 0.3, t);
      return FLOOD + (1.5 - FLOOD) * smooth(0.3, 1, t);
    }
    case 'spring':
      return 1.5 - 0.9 * smooth(0.8, 1, t);
  }
}

export function makeYear() {
  let year = 1, k = 0, time = 0;
  const listeners: ((s: Season, year: number) => void)[] = [];

  const at = (): YearState => {
    const s = SEASONS[k];
    const t = Math.min(1, time / s.length);
    return { year, season: s.id, t, flow: flowAt(s.id, t), ...LIGHT[s.id] };
  };
  // Moves to the next season and tells the listeners.
  const turn = (): void => {
    k = (k + 1) % SEASONS.length;
    if (k === 0) year++;
    for (const fn of listeners) fn(SEASONS[k].id, year);
  };

  return {
    // Moves the year on by dt seconds; it may cross several seasons.
    step(dt: number): YearState {
      time += dt;
      while (time >= SEASONS[k].length) {
        time -= SEASONS[k].length;
        turn();
      }
      return at();
    },
    // Jumps to the start of the next season.
    skip(): YearState {
      time = 0;
      turn();
      return at();
    },
    at,
    onSeason(fn: (s: Season, year: number) => void): void { listeners.push(fn); },
  };
}

export type Year = ReturnType<typeof makeYear>;
