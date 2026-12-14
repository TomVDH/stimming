// The keycap family: one drawing for every key in How to play, the nudge and the desk.
// The standard is in DESIGN.md (Keycaps). Styles are in shared/keycaps.css.
// Text labels sit on the slab's cap height; symbol keys are drawn, not typed.

/** Each symbol is a centred line drawing; [box width, box height, path]. */
/** The drawing shows at 0.9 px a unit, near the slab's cap height. */
/** @type {Record<string, [number, number, string]>} */
const SYMBOLS = {
  '←': [10, 10, 'M9 5H1M4 2 1 5l3 3'],
  '↑': [10, 10, 'M5 9V1M2 4l3-3 3 3'],
  '↓': [10, 10, 'M5 1v8M2 6l3 3 3-3'],
  '→': [10, 10, 'M1 5h8M6 2l3 3-3 3'],
  // Backspace: a key pointing left, with a cross in its body.
  '⌫': [16, 12, 'M5.5 2h9v8h-9L1.5 6zM8.5 4.5l3 3M11.5 4.5l-3 3'],
  // Command: a square with a loop at each corner.
  '⌘': [12, 12, 'M4.5 4.5V3a1.5 1.5 0 1 0-1.5 1.5h6A1.5 1.5 0 1 0 7.5 3v6a1.5 1.5 0 1 0 1.5-1.5H3a1.5 1.5 0 1 0 1.5 1.5z'],
  // Option: a switch that leaves the line.
  '⌥': [12, 12, 'M1.5 3h3l3 6h3M7.5 3h3'],
};
/** Modifier words and the label each one shows. */
/** @type {Record<string, string>} */
export const MODIFIERS = { control: 'Ctrl', ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift', command: '⌘', cmd: '⌘', option: '⌥', opt: '⌥' };
/** Spoken names for the drawn keys. */
/** @type {Record<string, string>} */
const NAMES = { '←': 'Left', '↑': 'Up', '↓': 'Down', '→': 'Right', '⌫': 'Backspace', '⌘': 'Command', '⌥': 'Option' };
const esc = (/** @type {string} */ s) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

/**
 * One keycap as HTML.
 * @param {string} key A label or a modifier word, such as 'a', 'Esc' or 'cmd'.
 */
export function keycapHTML(key) {
  const label = MODIFIERS[key.toLowerCase()] ?? key;
  const sym = SYMBOLS[label];
  if (!sym) return `<kbd class="sg-key">${esc(label)}</kbd>`;
  const [w, h, d] = sym;
  return `<kbd class="sg-key is-symbol${label === '⌫' ? ' is-wide' : ''}" aria-label="${NAMES[label]}">`
    + `<svg viewBox="0 0 ${w} ${h}" style="width:${w * 0.9}px;height:${h * 0.9}px" aria-hidden="true"><path d="${d}"/></svg></kbd>`;
}

const SPACE = '<kbd class="sg-key is-space" aria-label="Space"></kbd>';
const ARROWS = `<span class="sg-keys-arrows">${['←', '↑', '↓', '→'].map(keycapHTML).join('')}</span>`;
/** Whole words with a drawing of their own. */
/** @type {Record<string, string>} */
const WORDS = {
  space: SPACE, spacebar: SPACE,
  bksp: keycapHTML('⌫'), backspace: keycapHTML('⌫'),
  arrows: ARROWS, 'arrow keys': ARROWS, 'cursor keys': ARROWS, '← → ↑ ↓': ARROWS,
};

/**
 * The keys of one input word as HTML, such as 'Shift', 'A / D' or 'Arrows'.
 * A lone + is a key; between two keys it only joins them.
 * @param {string} word
 */
export function keysHTML(word) {
  const w = word.trim().toLowerCase();
  if (WORDS[w]) return WORDS[w];
  const keys = word.trim().split(/\s+/)
    .flatMap(k => (k.length > 1 && !/^[←→↑↓]+$/.test(k) ? k.split(/[/+]+/) : [k]))
    .filter(Boolean);
  return keys
    .filter((k, i) => !(k === '+' && i > 0 && i < keys.length - 1))
    .map(k => WORDS[k.toLowerCase()] ?? keycapHTML(k))
    .join('');
}
