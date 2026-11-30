// @ts-check
// Shared Dev rows: one group per shared module, the same in every toy.
// Each row sets one module argument. fxlab/bench.js reads the same table.
// Wires is the reference.
//
// Use:
//   const post = { threshold: 0.8, vig: 0.5, exposure: 1 };
//   dev: [...toyRows, ...moduleRows('glow', post, repaint, { only: ['threshold'] })]
//   after initPage: readRows(ui, 'glow', post);
// Toy rows come first, in groups named for the toy. Module groups follow.

/**
 * One argument: key, label, low, high, step, module default, hint.
 * @typedef {[string, string, number, number, number, number, string?]} DevArg
 */

/** @type {Record<string, { group: string, rows: DevArg[] }>} */
export const DEV_ROWS = {
  glow: { group: 'Glow', rows: [
    ['threshold', 'Threshold', 0, 2, 0.001, 0.8, 'Light above this level blooms.'],
    ['cap', 'Cap', 1, 64, 0.1, 6, 'The most one pixel adds to the bloom.'],
    ['levels', 'Levels', 2, 5, 1, 5, 'Blur steps. More steps make a wider glow.'],
    ['strength', 'Strength', 0, 2, 0.001, 0.6, 'How much bloom the toy mixes in.'],
  ] },
  grade: { group: 'Grade', rows: [
    ['tintR', 'Tint R', 0, 0.01, 0.0001, 0, 'Lifts the red in the blacks.'],
    ['tintG', 'Tint G', 0, 0.01, 0.0001, 0, 'Lifts the green in the blacks.'],
    ['tintB', 'Tint B', 0, 0.01, 0.0001, 0, 'Lifts the blue in the blacks.'],
    ['vig', 'Vignette', 0, 1, 0.01, 0.5, 'Darkens the corners.'],
    ['vigIn', 'Inner edge', 0, 1, 0.01, 0.4, 'Where the vignette starts.'],
    ['grain', 'Grain', 0, 0.3, 0.001, 0.03, 'Film grain. It eases off in the shadows.'],
  ] },
  output: { group: 'Output', rows: [
    ['exposure', 'Exposure', 0.2, 3, 0.01, 1, 'Scales the light before the tone curve.'],
  ] },
};

/**
 * Dev rows for one module, in the table's order.
 * @param {keyof typeof DEV_ROWS} mod The module: 'glow', 'grade' or 'output'.
 * @param {Record<string, number>} values The toy's values; a row writes its key here.
 * @param {(key: string, value: number) => void} onChange Runs after a row writes.
 * @param {{ only?: string[], range?: Record<string, [number, number, number]>, persist?: boolean }} [opts]
 *   only: the keys the toy uses. range: low, high, step for a key in the toy's own scale.
 * @returns {object[]} Slider rows for the shell's dev list.
 */
export function moduleRows(mod, values, onChange, { only, range = {}, persist = true } = {}) {
  const m = DEV_ROWS[mod];
  return m.rows.filter(([k]) => !only || only.includes(k)).map(([k, label, lo, hi, step, def, hint]) => {
    const [min, max, st] = range[k] ?? [lo, hi, step];
    return {
      type: 'slider', id: `${mod}.${k}`, group: m.group, label, hint, min, max, step: st, value: values[k] ?? def, persist,
      onInput: (/** @type {number} */ v) => { values[k] = v; onChange(k, v); },
    };
  });
}

/**
 * Copies restored row values back into the toy's values.
 * Call it once after initPage.
 * @param {{ setting: (id: string) => ({ value: unknown } | null | undefined) }} ui
 * @param {keyof typeof DEV_ROWS} mod
 * @param {Record<string, number>} values
 */
export function readRows(ui, mod, values) {
  for (const [k] of DEV_ROWS[mod].rows) {
    const h = ui.setting(`${mod}.${k}`);
    if (h) values[k] = Number(h.value);
  }
}
