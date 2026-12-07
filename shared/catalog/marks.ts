// Catalog kit: the two small charts the card and the article share.
// sizeMark: the compare body beside the object at their true ratio.
// skyMark: a constellation in hairlines, the object ringed.
// Star Chart is the reference; each toy gives its own figures.

const NS = 'http://www.w3.org/2000/svg';

// A star on a figure: right ascension and declination in degrees, then magnitude.
export type FigureStar = [ra: number, dec: number, mag: number];

// A constellation's stick figure.
export interface SkyFigure {
  name: string;
  stars: Record<string, FigureStar>;
  lines: [string, string][];
}

/**
 * The compare body at the left, the object to its right, at their true ratio.
 * The larger is H/2 tall at most.
 * Past that the smaller keeps 4 px of radius; the larger shows only its edge's arc.
 * k is the object's size in compare units; H the height and W the widest, in px.
 */
export function sizeMark(k: number, H = 40, W = 3 * H) {
  const MID = H / 2, GAP = 6, BIG = H / 2 - 2, SMALL = 4;
  const sunBig = k < 1;
  const ratio = sunBig ? 1 / k : k;
  const fits = SMALL * ratio <= BIG;
  const rBig = fits ? BIG : SMALL * ratio, rSmall = fits ? Math.max(BIG / ratio, 1.5) : SMALL;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'mk-size');
  svg.setAttribute('aria-hidden', 'true');
  const circle = (cx: number, r: number, cls: string) => {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', String(cx)); c.setAttribute('cy', String(MID)); c.setAttribute('r', String(r));
    c.setAttribute('class', cls);
    svg.append(c);
  };
  let w: number;
  if (!sunBig) {
    const sx = rSmall + 1, limb = sx + rSmall + GAP;
    w = fits ? Math.ceil(limb + 2 * rBig + 1) : W;
    circle(sx, rSmall, 'mk-sol');
    circle(limb + rBig, rBig, 'mk-obj' + (fits ? '' : ' is-arc'));
  } else {
    // A compare body too large to fit shows its right edge in BIG px.
    const edge = fits ? 2 * rBig + 1 : Math.min(2 * rBig, BIG);
    circle(edge - rBig, rBig, 'mk-sol');
    circle(edge + GAP + rSmall, rSmall, 'mk-obj');
    w = Math.ceil(edge + GAP + 2 * rSmall + 1);
  }
  svg.setAttribute('width', String(w)); svg.setAttribute('height', String(H));
  svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
  return svg;
}

/**
 * A constellation: its figure in hairlines, the object ringed. East is to the left, as on the sky.
 * star: the figure's star that is the object, or null.
 * own: the object's [ra, dec] when it stands off the figure's stars.
 * S is the chart's side in px.
 */
export function skyMark(fig: SkyFigure, star: string | null, own: [number, number] | null, S = 88) {
  const PAD = 8;
  const pts: number[][] = [...Object.values(fig.stars), ...(own ? [own] : [])];
  // RA wraps at 0°, so the mean and the offsets go round the circle.
  const R = Math.PI / 180;
  const ra0 = Math.atan2(pts.reduce((a, p) => a + Math.sin(p[0] * R), 0), pts.reduce((a, p) => a + Math.cos(p[0] * R), 0)) / R;
  const de0 = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  // An orthographic view from the figure's centre holds its shape near a pole.
  const s0 = Math.sin(de0 * R), c0 = Math.cos(de0 * R);
  const xy = (p: number[]) => {
    const da = (p[0] - ra0) * R, sd = Math.sin(p[1] * R), cd = Math.cos(p[1] * R);
    return [-cd * Math.sin(da) / R, -(c0 * sd - s0 * cd * Math.cos(da)) / R];
  };
  const all = pts.map(xy), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) || 1;
  const f = (S - 2 * PAD) / span, cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const pos = (p: number[]) => { const [x, y] = xy(p); return [S / 2 + (x - cx) * f, S / 2 + (y - cy) * f]; };
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'mk-sky');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', fig.name);
  // The box hugs the drawing, so its edges are the figure's own; 7 px holds the ring.
  const ps = pts.map(pos), RING = 7;
  const x0 = Math.min(...ps.map(p => p[0])) - RING, x1 = Math.max(...ps.map(p => p[0])) + RING;
  const y0 = Math.min(...ps.map(p => p[1])) - RING, y1 = Math.max(...ps.map(p => p[1])) + RING;
  svg.setAttribute('width', String(Math.ceil(x1 - x0))); svg.setAttribute('height', String(Math.ceil(y1 - y0)));
  svg.setAttribute('viewBox', `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
  const add = (tag: string, attrs: Record<string, number>, cls: string) => {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([a, v]) => e.setAttribute(a, String(v)));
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
    if (key === star) { add('circle', { cx: x, cy: y, r: 6.5 }, 'mk-ring'); add('circle', { cx: x, cy: y, r: Math.max(r, 2.4) }, 'mk-me'); }
    else add('circle', { cx: x, cy: y, r }, 'mk-star');
  }
  if (own) { const [x, y] = pos(own); add('circle', { cx: x, cy: y, r: 6.5 }, 'mk-ring'); add('circle', { cx: x, cy: y, r: 2.4 }, 'mk-me'); }
  return svg;
}
