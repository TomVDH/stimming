// Star catalog: the two small charts the card and the article share.
// sizeMark: our Sun beside the object at their true ratio (Tom, 2026-11-24).
// skyMark: the object's constellation, the object lit (Tom, 2026-12-06).

import { FIGURES, IN_FIGURE } from './sky.js';

const NS = 'http://www.w3.org/2000/svg';

// A ratio: two figures from 0.01 to 10, whole to 100,000, else powers of ten.
const SUP = n => String(n).replace(/-/, '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
export const fmtRatio = r => {
  if (r >= 0.01 && r < 10) return String(+r.toPrecision(2));
  if (r >= 10 && r < 1e5) return Math.round(r).toLocaleString('en');
  const e = Math.floor(Math.log10(r));
  return `${(r / 10 ** e).toFixed(1)} × 10${SUP(e)}`;
};

/**
 * Our Sun at the left, the object to its right, at their true ratio.
 * The larger is H/2 tall at most; past that the smaller keeps 4 px of radius,
 * and the larger shows only the arc of its edge.
 * @param {number} k The object's radius in R☉; a black hole gives its horizon's.
 * @param {number} H The chart's height in px.
 * @param {number} W The chart's widest, in px.
 */
export function sizeMark(k, H = 40, W = 3 * H) {
  const MID = H / 2, GAP = 6, BIG = H / 2 - 2, SMALL = 4;
  const sunBig = k < 1;
  const ratio = sunBig ? 1 / k : k;
  const fits = SMALL * ratio <= BIG;
  const rBig = fits ? BIG : SMALL * ratio, rSmall = fits ? Math.max(BIG / ratio, 1.5) : SMALL;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'mk-size');
  svg.setAttribute('aria-hidden', 'true');
  const circle = (cx, r, cls) => {
    const c = document.createElementNS(NS, 'circle');
    Object.entries({ cx, cy: MID, r }).forEach(([a, v]) => c.setAttribute(a, v));
    c.setAttribute('class', cls);
    svg.append(c);
  };
  let w;
  if (!sunBig) {
    const sx = rSmall + 1, limb = sx + rSmall + GAP;
    w = fits ? Math.ceil(limb + 2 * rBig + 1) : W;
    circle(sx, rSmall, 'mk-sol');
    circle(limb + rBig, rBig, 'mk-obj' + (fits ? '' : ' is-arc'));
  } else {
    // A Sun too large to fit shows its right edge in BIG px.
    const edge = fits ? 2 * rBig + 1 : Math.min(2 * rBig, BIG);
    circle(edge - rBig, rBig, 'mk-sol');
    circle(edge + GAP + rSmall, rSmall, 'mk-obj');
    w = Math.ceil(edge + GAP + 2 * rSmall + 1);
  }
  svg.setAttribute('width', w); svg.setAttribute('height', H);
  svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
  return svg;
}

/**
 * The object's constellation: its figure in hairlines, the object ringed.
 * East is to the left, as on the sky.
 * @param {string} id The object's id.
 * @param {number} S The chart's side in px.
 * @returns {SVGSVGElement | null} Null for an object with no figure.
 */
export function skyMark(id, S = 88) {
  const at = IN_FIGURE[id];
  if (!at) return null;
  const fig = FIGURES[at[0]], PAD = 8;
  // An object off the figure's lines brings its own position: [ra, dec].
  const own = at[1] ? null : at[2];
  const pts = [...Object.values(fig.stars), ...(own ? [own] : [])];
  // RA wraps at 0°, so the mean and the offsets go round the circle.
  const R = Math.PI / 180;
  const ra0 = Math.atan2(pts.reduce((a, p) => a + Math.sin(p[0] * R), 0), pts.reduce((a, p) => a + Math.cos(p[0] * R), 0)) / R;
  const de0 = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  // An orthographic view from the figure's centre holds its shape near a pole.
  const s0 = Math.sin(de0 * R), c0 = Math.cos(de0 * R);
  const xy = p => {
    const da = (p[0] - ra0) * R, sd = Math.sin(p[1] * R), cd = Math.cos(p[1] * R);
    return [-cd * Math.sin(da) / R, -(c0 * sd - s0 * cd * Math.cos(da)) / R];
  };
  const all = pts.map(xy), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) || 1;
  const f = (S - 2 * PAD) / span, cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const pos = p => { const [x, y] = xy(p); return [S / 2 + (x - cx) * f, S / 2 + (y - cy) * f]; };
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'mk-sky');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', fig.name);
  // The box hugs the drawing, so its edges are the figure's own; 7 px holds the ring.
  const ps = pts.map(pos), RING = 7;
  const x0 = Math.min(...ps.map(p => p[0])) - RING, x1 = Math.max(...ps.map(p => p[0])) + RING;
  const y0 = Math.min(...ps.map(p => p[1])) - RING, y1 = Math.max(...ps.map(p => p[1])) + RING;
  svg.setAttribute('width', Math.ceil(x1 - x0)); svg.setAttribute('height', Math.ceil(y1 - y0));
  svg.setAttribute('viewBox', `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
  const add = (tag, attrs, cls) => {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([a, v]) => e.setAttribute(a, v));
    e.setAttribute('class', cls);
    svg.append(e);
  };
  // A dark casing under each line keeps it clear on a bright disc.
  for (const cls of ['mk-case', 'mk-line']) {
    for (const [a, b] of fig.lines) {
      const [x1, y1] = pos(fig.stars[a]), [x2, y2] = pos(fig.stars[b]);
      add('line', { x1, y1, x2, y2 }, cls);
    }
  }
  // A brighter star draws larger: from 1 px of radius at magnitude 5 to 2.6 at 0.
  for (const [key, p] of Object.entries(fig.stars)) {
    const [x, y] = pos(p), r = Math.min(2.6, Math.max(1, 2.6 - 0.32 * p[2]));
    if (key === at[1]) { add('circle', { cx: x, cy: y, r: 6.5 }, 'mk-ring'); add('circle', { cx: x, cy: y, r: Math.max(r, 2.4) }, 'mk-me'); }
    else add('circle', { cx: x, cy: y, r }, 'mk-star');
  }
  if (own) { const [x, y] = pos(own); add('circle', { cx: x, cy: y, r: 6.5 }, 'mk-ring'); add('circle', { cx: x, cy: y, r: 2.4 }, 'mk-me'); }
  return svg;
}

/** The figure's name, or null. @param {string} id */
export const figureName = id => (IN_FIGURE[id] ? FIGURES[IN_FIGURE[id][0]].name : null);
