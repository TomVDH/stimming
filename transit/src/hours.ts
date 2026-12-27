// The hours to pick from in the Settings, for each place, and how the working day runs. Pure: no three.js here.

/** The hours. The afternoon has the light that the hub was built in. */
export const HOURS = { dawn: 7.1, rush: 8.3, noon: 12.5, afternoon: 16.13, golden: 17.05, dusk: 19.6, night: 23 } as const;
export type Hour = keyof typeof HOURS;
/** An hour that stands still, or the day that runs by itself. */
export type Choice = Hour | 'day';

const soft = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const bell = (h: number, at: number, wide: number) => Math.exp(-(((h - at) / wide) ** 2) / 2);
/** The working day, 0 to 1. */
export const day = (h: number) => soft(4.8, 7.6, h) * (1 - soft(18.6, 23.4, h));
/** The two rush hours, 0 to 1. */
export const rush = (h: number) => Math.min(1, bell(h, 8.3, 0.6) + bell(h, 17.4, 0.55));
/** How many hours pass in a second when the day runs by itself. speed is the hours a minute by day. The quiet night goes three times as fast. */
export const paceAt = (h: number, speed: number) => speed / 60 * (1 + 2 * (1 - soft(4, 5, h) * (1 - soft(23, 24, h))));

/** The choice that a place starts with: the saved one, or the running day. */
export function savedHour(toy: string): Choice {
  try { const v = localStorage.getItem(`stimming.${toy}.hour`); if (v && v in HOURS) return v as Hour; } catch { /* storage is off */ }
  return 'day';
}
/** The hour on the clock when the page opens. The running day begins in the afternoon. */
export const hourOf = (c: Choice) => HOURS[c === 'day' ? 'afternoon' : c];
/** The row in the Settings. wake runs after a choice. */
export const hourRow = ({ first, day, wake }: { first: Choice; day: { run: () => void; goTo: (hour: number) => void }; wake: () => void }) => ({
  id: 'hour', label: 'Time of day', type: 'choice' as const, display: 'stepper' as const, value: first, persist: true,
  options: [['day', 'Slow day'], ['dawn', 'Dawn'], ['rush', 'Morning rush'], ['noon', 'Noon'], ['afternoon', 'Afternoon'], ['golden', 'Golden hour'], ['dusk', 'Dusk'], ['night', 'Night']].map(([value, label]) => ({ value, label })),
  onPick: (v: string) => { if (v === 'day') day.run(); else day.goTo(HOURS[v as Hour]); wake(); },
});
