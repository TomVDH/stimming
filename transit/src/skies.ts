// The weather to pick from in the Settings, for each place.
import type { Puddle } from '../../shared/diorama/puddle.js';
import type { Weather } from '../../shared/diorama/weather.js';

/** The storm for each choice. */
export const SKIES = { dry: 0, light: 0.3, rain: 0.52, storm: 0.85 } as const;
export type Sky = keyof typeof SKIES;
/** The choice that a place starts with: the saved one, or dry. */
export function savedSky(toy: string): Sky {
  try { const v = localStorage.getItem(`stimming.${toy}.sky`); if (v && v in SKIES) return v as Sky; } catch { /* storage is off */ }
  return 'dry';
}
/** The row in the Settings. wake runs after a choice. */
export const skyRow = ({ first, weather, puddle, draw, wake }: { first: Sky; weather: Weather; puddle: Puddle; draw: () => void; wake: () => void }) => ({
  id: 'sky', label: 'Weather', type: 'choice' as const, display: 'stepper' as const, value: first, persist: true,
  options: [['dry', 'Dry'], ['light', 'Light rain'], ['rain', 'Rain'], ['storm', 'Heavy rain']].map(([value, label]) => ({ value, label })),
  onPick: (v: string) => { weather.turnTo(SKIES[v as Sky]); if (v !== 'dry') puddle.ready(draw); wake(); },
});
