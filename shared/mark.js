// The Stimmings wordmark's letters: no imports, so any page can load it.
// Each letter: glyph, hue, weight, tilt in degrees, lift in em.
// The hues run as the menu footer's light does: magenta to red (Tom, 2026-11-16).
const MARK = [
  ['S', '0.72 0.22 328', 800, -8, 0.02], ['t', '0.68 0.2 300', 500, 6, -0.04], ['i', '0.74 0.16 250', 900, -3, 0.03],
  ['m', '0.82 0.13 205', 600, 4, -0.02], ['m', '0.84 0.16 150', 700, -5, 0.04], ['i', '0.88 0.16 110', 400, 7, -0.05],
  ['n', '0.86 0.16 84', 800, -4, 0.01], ['g', '0.74 0.2 28', 600, 3, -0.03], ['s', '0.7 0.21 358', 500, -6, 0.02],
];
// The wordmark's letters as spans; the way back and the annex use them.
export const markLetters = () => MARK.map(([ch, c, w, r, y], i) => `<span style="--i: ${i}; --c: oklch(${c}); --w: ${w}; --r: ${r}deg; --y: ${y}em">${ch}</span>`).join('');
