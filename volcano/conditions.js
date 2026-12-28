// Volcano's weather state: one storm, wind and clock for the ash, the clouds, the haze and the rain.
import { makeConditions } from '../shared/conditions.js';
import { fxPreset } from '../shared/fx-presets.js';
import { weather } from '../shared/weather.js';

/** The storm that the page opens in: a dry evening with some wind. */
export const STORM0 = fxPreset('volcano', 'weather').storm;
/** Down the wind: from the right of the shot to the left, and a little away. */
const DOWN = Object.freeze({ x: -0.9899, z: -0.1414 });
const dry = weather(STORM0);
const over = (x, from) => Math.max(0, (x - from) / (1 - from));

/** The wind's strength, 0 to 1: still air at 0, the opening's 0.45, and all of it in a storm. */
export const strength = storm => (storm < STORM0 ? 0.45 * storm / STORM0 : 0.45 + 0.55 * over(storm, STORM0));
/** Mean wind on the plain in m/s at full strength; the column up high takes more, and the deck drifts at the umbrella's pace. */
const PLAIN = 10, COLUMN = 2.65, DECK = 0.93;

export function volcanoConditions(storm = STORM0) {
  const wx = makeConditions({
    storm, direction: DOWN,
    // wet: how hard it rains. closed: how far the broken deck has closed. Both are 0 at the opening.
    air: (k, fog) => { const w = weather(k, { fog }); return { ...w, wet: over(w.air, dry.air), closed: over(w.clouds, dry.clouds) }; },
    mean: k => PLAIN * strength(k),
    aloft: mean => mean * DECK,
  });
  return Object.assign(wx, {
    /** The wind on the ash column, in m/s. */
    column: () => wx.steady(COLUMN),
  });
}
