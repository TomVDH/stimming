// The catalog kit's numbers in words: ratios, time spans, the compare mark's sizes.
// No DOM here, so tests import it straight.

const SUP = (n: number) => String(n).replace(/-/, '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);

// A ratio: two figures from 0.01 to 10, whole to 100,000, else powers of ten.
export function fmtRatio(r: number) {
  if (r >= 0.01 && r < 10) return String(+r.toPrecision(2));
  if (r >= 10 && r < 1e5) return Math.round(r).toLocaleString('en');
  const e = Math.floor(Math.log10(r));
  return `${(r / 10 ** e).toFixed(1)} × 10${SUP(e)}`;
}

// The compare mark: the reference body at the left, the object to its right.
// k is the object's size in reference units.
// The larger is H/2 tall at most; past that the smaller keeps 4 px of radius.
// Then the larger shows only the arc of its edge, as wide as the box allows.
export const MARK = { W: 150, H: 52, GAP: 8, BIG: 24, SMALL: 4 };
export function compareLayout(k: number) {
  const { W, GAP, BIG, SMALL } = MARK;
  const refBig = k < 1;
  const ratio = refBig ? 1 / k : k;
  const fits = SMALL * ratio <= BIG;
  const rBig = fits ? BIG : SMALL * ratio, rSmall = fits ? Math.max(BIG / ratio, 1.5) : SMALL;
  if (!refBig) {
    const rx = rSmall + 1, limb = rx + rSmall + GAP;
    return { width: fits ? Math.ceil(limb + 2 * rBig + 1) : W, ref: { x: rx, r: rSmall }, obj: { x: limb + rBig, r: rBig, arc: !fits } };
  }
  // A reference too large to fit shows its right edge in BIG px.
  const edge = fits ? 2 * rBig + 1 : Math.min(2 * rBig, BIG);
  return { width: Math.ceil(edge + GAP + 2 * rSmall + 1), ref: { x: edge - rBig, r: rBig }, obj: { x: edge + GAP + rSmall, r: rSmall, arc: false } };
}

const MIN = 60, HOUR = 3600, DAY = 86400, YEAR = 365.25 * DAY, MYR = 1e6 * YEAR, GYR = 1e9 * YEAR;
// Three significant figures, no trailing zeros.
const sig = (v: number) => String(+v.toPrecision(3));
// A value and its unit in words, plural past one.
const unit = (v: number, w: string) => `${sig(v)} ${w}${sig(v) === '1' ? '' : 's'}`;

// A span of time in one unit, three figures, plain words past a million years.
export function span(s: number) {
  if (s < 1) return `${sig(s * 1000)} ms`;
  if (s < MIN) return unit(s, 'second');
  if (s < HOUR) return unit(s / MIN, 'minute');
  if (s < 2 * DAY) return unit(s / HOUR, 'hour');
  if (s < 2 * YEAR) return unit(s / DAY, 'day');
  if (s < MYR) return unit(s / YEAR, 'year');
  if (s < GYR) return `${sig(s / MYR)} million years`;
  return `${sig(s / GYR)} billion years`;
}

// Elapsed time, two units in short form, plain words past a million years.
export function elapsed(s: number) {
  const two = (u1: number, w1: string, u2: number, w2: string) => {
    const a = Math.floor(s / u1), b = Math.floor(s % u1 / u2);
    return `${a} ${w1} ${String(b).padStart(2, '0')} ${w2}`;
  };
  if (s < MIN) return `${s.toFixed(1)} s`;
  if (s < HOUR) return two(MIN, 'min', 1, 's');
  if (s < DAY) return two(HOUR, 'h', MIN, 'min');
  if (s < YEAR) return two(DAY, 'd', HOUR, 'h');
  if (s < MYR) return `${(s / YEAR).toFixed(2)} yr`;
  if (s < GYR) return `${sig(s / MYR)} million years`;
  return `${sig(s / GYR)} billion years`;
}
