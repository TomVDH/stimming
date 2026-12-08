// @ts-nocheck: ported from the preview sheet's JavaScript, as planetarium/src/drawings.ts is; types follow with stimming-0j7i's.
// Deep Field: the objects in Signal Brut, one drawing per object, for the tray and the bar (Tom, 2026-12-08: "add star chart icons too -- deep field as well").
// Each in three tones of its object's own colour, or in black and white for the article; no air, no side objects, no corner ticks.
// deepfield/drawings-preview.html shows them (?tone) beside the filmic set; its drawing code is a copy of this file.

/* ---------- the kit ---------- */
const D = Math.PI / 180;
const f = n => +(+n).toFixed(2);
const f4 = n => +(+n).toFixed(4);
const ok = (l, c, h, a = 1) => `oklch(${l} ${c} ${h}${a < 1 ? ` / ${a}` : ''})`;
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const stops = list => list.map(([o, col]) => `<stop offset="${o}" stop-color="${col}"/>`).join('');
const fillp = (d, col, op = 1, x = '') => d ? `<path d="${d}" fill="${col}"${op < 1 ? ` opacity="${f(op)}"` : ''}${x}/>` : '';
const strk = (d, col, w, op = 1, x = '') => d ? `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f4(w)}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${f(op)}"` : ''}${x}/>` : '';

// A drawing's context: its id prefix, its level of detail and its scale.
let serial = 0;
function context(id, size) {
  const u = `${id}-${serial++}-`;
  const lod = size <= 24 ? 0 : size <= 110 ? 1 : 2;
  const px = size / 128;
  const defs = [];
  const c = {
    u, lod, px, defs, size,
    id: n => u + n,
    url: n => `url(#${u}${n})`,
    // A width in units that never draws thinner than minPx pixels.
    lw: (units, minPx = 0.6) => Math.max(units, minPx / px),
    // Pick by level of detail: chip, tile, hero.
    pick: (a, b, h) => [a, b, h][lod],
    // A blur over a fixed box in user space, so a thin line never clips its own blur.
    // box 'unit' is for marks drawn in a world's unit frame; 'ring' for the ring plane.
    blur(name, sd, box = 'page') {
      const [x, y, wd, ht] = { page: [-40, -40, 208, 208], unit: [-2.5, -2.5, 5, 5], ring: [-220, -220, 440, 440] }[box];
      if (!defs.some(d => d.includes(`id="${u}${name}"`))) defs.push(`<filter id="${u}${name}" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${wd}" height="${ht}"><feGaussianBlur stdDeviation="${f4(sd)}"/></filter>`);
      return `url(#${u}${name})`;
    },
  };
  return c;
}

// A wobble along a latitude: a few sines in longitude, their phases set by the edge.
const wobble = (r, amp, ks = [3, 7, 13, 23]) => {
  const ph = ks.map(() => r() * 100), w = [0.55, 0.28, 0.14, 0.07];
  return (lat, lon) => amp * ks.reduce((s, k, i) => s + w[i] * Math.sin(k * lon * D + ph[i] + lat * 0.37 * (i + 1)), 0);
};
// A ragged radius by bearing, for blots and maria.
const ragged = (r, amp = 1) => {
  const ph = [r() * 6.3, r() * 6.3, r() * 6.3, r() * 6.3];
  return b => 1 + amp * (0.1 * Math.sin(2 * b * D + ph[0]) + 0.07 * Math.sin(3 * b * D + ph[1]) + 0.05 * Math.sin(5 * b * D + ph[2]) + 0.03 * Math.sin(9 * b * D + ph[3]));
};

/* ---------- the sky kit ---------- */
// OKLCH to sRGB, 0 to 1, for colours inside filters.
function rgb(L, C, H) {
  const a = C * Math.cos(H * D), b = C * Math.sin(H * D);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return lin.map(v => { v = Math.max(0, Math.min(1, v)); return f4(v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055); });
}
const fade = (col, a) => col.replace(')', ` / ${f(a)})`);
let PK = 0;
const uid = c => `${c.u}k${PK++}`;

// A flat lens flare across a light, as an anamorphic lens draws it.
function flare(c, x, y, len, col, op, th = 0.9) {
  const k = uid(c);
  c.defs.push(`<radialGradient id="${k}">${stops([[0, ok(1, 0, 0, 0.95)], [0.12, fade(col, 0.55)], [0.5, fade(col, 0.12)], [1, fade(col, 0)]])}</radialGradient>`);
  return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(len)}" ry="${f(c.lw(th, 0.8))}" fill="url(#${k})" opacity="${f(op)}"/>`;
}
// Diffraction spikes: each angle is a line through the light; [angle, reach] shortens one.
function spikes(c, x, y, L, angs, col, op = 0.8, w = 0.6) {
  const k = uid(c);
  c.defs.push(`<radialGradient id="${k}" gradientUnits="userSpaceOnUse" cx="${f(x)}" cy="${f(y)}" r="${f(L)}">${stops([[0, '#fff'], [0.2, fade(col, 0.85)], [0.6, fade(col, 0.25)], [1, fade(col, 0)]])}</radialGradient>`);
  const one = (a, l, wd) => { const dx = Math.cos(a * D), dy = Math.sin(a * D), p = (u, v) => `${f(x + dx * u - dy * v)} ${f(y + dy * u + dx * v)}`; return `M${p(l, 0)}L${p(0, wd)}L${p(-l, 0)}L${p(0, -wd)}Z`; };
  return angs.map(a => { const [an, kk] = Array.isArray(a) ? a : [a, 1]; return fillp(one(an, L * kk, c.lw(w * 3, 1.4)), `url(#${k})`, 0.22 * op) + fillp(one(an, L * kk, c.lw(w, 0.6)), `url(#${k})`, op); }).join('');
}
const HUBBLE = [45, 135], JWST = [90, 30, 150, [0, 0.45]];
// A point of light: a glow, a white core, spikes and a flare if asked.
function point(c, x, y, sz, col, o = {}) {
  const k = uid(c);
  c.defs.push(`<radialGradient id="${k}">${stops([[0, '#fff'], [0.18, fade(col, 0.85)], [0.5, fade(col, 0.22)], [1, fade(col, 0)]])}</radialGradient>`);
  let s = `<circle cx="${f(x)}" cy="${f(y)}" r="${f(c.lw(sz * (o.glow ?? 6), 3))}" fill="url(#${k})"/>`;
  if (o.spikes) s += spikes(c, x, y, o.spikes, o.angs ?? [0, 90], col, o.spOp ?? 0.8, o.spW ?? 0.5);
  if (o.flare) s += flare(c, x, y, o.flare, col, o.flOp ?? 0.6, 0.5);
  return s + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(c.lw(sz * 0.55, 1))}" fill="#fff"/>`;
}
// A star field: faint points, a few brighter.
function field(c, r, n, o = {}) {
  const [x0, y0, x1, y1] = o.box ?? [2, 2, 126, 126];
  let s = '';
  for (let i = 0; i < c.pick(...n); i++) {
    const x = x0 + (x1 - x0) * r(), y = y0 + (y1 - y0) * r(), m = r() ** 3;
    if (o.avoid && o.avoid.some(([ax, ay, ar]) => Math.hypot(x - ax, y - ay) < ar)) continue;
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(c.lw(0.22 + m * (o.big ?? 0.7), 0.5))}" fill="${o.col ?? ok(0.92, 0.02, 240)}" opacity="${f((o.op ?? 1) * (0.25 + 0.6 * m + 0.15 * r()))}"/>`;
  }
  return s;
}
// A nebula: fractal noise in one colour, held to a soft shape. col is [l, c, h].
// The noise is soft: the shape's own edge does the work, not holes in the cloud.
function cloud(c, shape, col, o = {}) {
  const k = uid(c), [R, G, B] = rgb(...col);
  const g0 = o.gain ?? 3, b0 = o.bias ?? -1.1, ridged = (o.type ?? 'fractalNoise') === 'turbulence';
  const g = ridged ? g0 : g0 * 0.55, b = ridged ? b0 : b0 + 0.225 * g0;
  c.defs.push(`<filter id="${k}f" filterUnits="userSpaceOnUse" x="-10" y="-10" width="148" height="148" color-interpolation-filters="sRGB"><feTurbulence type="${o.type ?? 'fractalNoise'}" baseFrequency="${o.freq ?? 0.05}" numOctaves="${o.oct ?? 5}" seed="${o.seed ?? PK}"/><feGaussianBlur stdDeviation="${o.blur ?? 0.5}"/><feColorMatrix values="0 0 0 0 ${R}  0 0 0 0 ${G}  0 0 0 0 ${B}  ${f(g)} 0 0 0 ${f(b)}"/></filter>`);
  c.defs.push(`<mask id="${k}m" maskUnits="userSpaceOnUse" x="-10" y="-10" width="148" height="148"><g filter="${c.blur(k.slice(c.u.length) + 'b', o.soft ?? 2)}">${shape}</g></mask>`);
  // A smooth base glow under the noise fills its gaps.
  const base = ridged ? (o.base ?? 0) : (o.base ?? 0.3);
  return (base ? `<rect x="-10" y="-10" width="148" height="148" fill="${ok(col[0] * 0.9, col[1], col[2])}" mask="url(#${k}m)" opacity="${f(base * (o.op ?? 1))}"/>` : '')
    + `<rect x="-10" y="-10" width="148" height="148" filter="url(#${k}f)" mask="url(#${k}m)" opacity="${o.op ?? 1}"/>`;
}
// A soft glow, for haze and halos.
function glow(c, x, y, rx, ry, col, op, rot = 0) {
  const k = uid(c);
  c.defs.push(`<radialGradient id="${k}">${stops([[0, fade(col, op)], [0.45, fade(col, op * 0.35)], [1, fade(col, 0)]])}</radialGradient>`);
  return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" transform="rotate(${f(rot)} ${f(x)} ${f(y)})" fill="url(#${k})"/>`;
}
// A far galaxy: a bright core in a soft oval.
function galaxy(c, x, y, rx, ry, rot, col, op = 1) {
  const k = uid(c);
  c.defs.push(`<radialGradient id="${k}">${stops([[0, ok(0.97, 0.03, 85)], [0.15, fade(col, 0.85)], [0.5, fade(col, 0.3)], [1, fade(col, 0)]])}</radialGradient>`);
  return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(c.lw(rx, 1.2))}" ry="${f(c.lw(ry, 0.9))}" transform="rotate(${f(rot)} ${f(x)} ${f(y)})" fill="url(#${k})" opacity="${op}"/>`;
}
// A lensed arc: a thin crescent that tapers at both ends.
function lensArc(c, x, y, r, a0, a1, w, col, op = 0.8) {
  const P = [], Q = [], n = 48;
  for (let i = 0; i <= n; i++) { const t = i / n, a = (a0 + (a1 - a0) * t) * D, hw = w / 2 * Math.sin(Math.PI * t) ** 0.7; P.push([x + (r + hw) * Math.cos(a), y + (r + hw) * Math.sin(a)]); Q.unshift([x + (r - hw) * Math.cos(a), y + (r - hw) * Math.sin(a)]); }
  return fillp('M' + [...P, ...Q].map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z', col, op, ` filter="${c.blur('arc' + PK++, c.lw(w * 0.14, 0.6))}"`);
}
const shapePath = pts => 'M' + pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z';

/* ---------- the galaxy kit ---------- */
// A point in a disc seen at an angle: k squashes it (1 is face-on), pa turns it on the page.
const tilt = (cx, cy, k, pa) => { const c0 = Math.cos(pa * D), s0 = Math.sin(pa * D); return (x, y) => [cx + x * c0 - y * k * s0, cy + x * s0 + y * k * c0]; };
// A log-spiral arm from r0 out to R over its turns, starting at angle a0; t runs 0 to 1 along it.
const armPts = (r0, R, turns, a0, n, wob) => { const b = Math.log(R / r0) / (turns * 2 * Math.PI); return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, th = a0 + t * turns * 2 * Math.PI, rr = r0 * Math.exp(b * t * turns * 2 * Math.PI) * (1 + (wob ? wob(t) : 0)); return [rr * Math.cos(th), rr * Math.sin(th), t]; }); };
const pathOf = (P, pts) => 'M' + pts.map(p => { const [x, y] = P(p[0], p[1]); return `${f(x)} ${f(y)}`; }).join('L');

// A spiral galaxy: a disc glow, arms in three widths that thin outward, dust on each arm's inner edge,
// young knots along the arms, a bar if asked, and a warm bulge.
function spiralGal(c, r, o) {
  const { cx = 64, cy = 64, R, k = 1, pa = 0, arms = 2, turns = 1.1, phase = 0 } = o, r0 = o.r0 ?? R * 0.14, N = 64;
  const P = tilt(cx, cy, k, pa);
  const arm = o.arm ?? ok(0.8, 0.07, 245), core = o.core ?? ok(0.92, 0.07, 80), knot = o.knot ?? ok(0.72, 0.16, 350), dust = o.dust ?? ok(0.12, 0.03, 45);
  let s = glow(c, cx, cy, R * 1.12, R * 1.12 * k, arm, o.discOp ?? 0.3, pa) + glow(c, cx, cy, R * 0.62, R * 0.62 * k, ok(0.86, 0.06, 70), 0.32, pa);
  let wide = '', mid = '', fine = '', lane = '', knots = '';
  for (let i = 0; i < arms; i++) {
    const minor = o.minor && i % 2 === 1, w = minor ? 0.55 : 1;
    const pts = armPts(r0, R * (o.reach?.[i] ?? 1), turns * (o.tw?.[i] ?? 1), phase + i * 2 * Math.PI / arms, N, t => 0.05 * Math.sin(t * 19 + i * 3.1) + 0.03 * Math.sin(t * 41 + i));
    const seg = c.pick(3, 6, 10);
    for (let j = 0; j < seg; j++) {
      const part = pts.slice(Math.floor(j * N / seg), Math.floor((j + 1) * N / seg) + 1), t = j / seg, d = pathOf(P, part);
      wide += strk(d, arm, R * 0.2 * (1 - 0.45 * t) * w, 0.24 * (1 - 0.4 * t) * w);
      mid += strk(d, arm, c.lw(R * 0.065 * (1 - 0.45 * t) * w, 0.8), 0.5 * (1 - 0.35 * t) * w);
      if (c.lod) fine += strk(d, ok(0.95, 0.04, 240), c.lw(R * 0.016, 0.5), 0.45 * (1 - 0.5 * t) * w);
    }
    if (c.lod) lane += strk(pathOf(P, pts.slice(3, Math.floor(N * 0.8)).map(p => [p[0] * 0.92, p[1] * 0.92])), dust, c.lw(R * 0.028 * w, 0.6), (o.dustOp ?? 0.55) * w);
    for (let q = 0; q < c.pick(0, o.knots ?? 6, (o.knots ?? 6) * 2.6); q++) {
      const p = pts[5 + Math.floor(r() * (N - 8))], [x, y] = P(p[0] + (r() - 0.5) * R * 0.07, p[1] + (r() - 0.5) * R * 0.07);
      knots += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(c.lw(0.4 + r() * 0.9, 0.7))}" fill="${r() < 0.6 ? knot : ok(0.92, 0.05, 240)}" opacity="${f(0.45 + r() * 0.5)}"/>`;
    }
  }
  s += `<g filter="${c.blur('aw' + PK++, R * 0.05)}">${wide}</g><g filter="${c.blur('am' + PK++, R * 0.016)}">${mid}</g><g filter="${c.blur('af' + PK++, 0.3)}">${fine}</g>`;
  s += `<g filter="${c.blur('al' + PK++, c.pick(0.6, 0.55, 0.5))}">${lane}</g><g filter="${c.blur('ak' + PK++, 0.35)}">${knots}</g>`;
  if (o.bar) { const L = r0 * o.bar, [x1, y1] = P(L * Math.cos(phase), L * Math.sin(phase)), [x2, y2] = P(-L * Math.cos(phase), -L * Math.sin(phase)); s += strk(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`, core, c.lw(R * 0.1, 1.4), 0.7, ` filter="${c.blur('bar' + PK++, R * 0.03)}"`); }
  const b = o.bulge ?? 0.22;
  return s + glow(c, cx, cy, R * b, R * b * Math.max(k, 0.7), core, 0.9, pa) + glow(c, cx, cy, R * b * 0.4, R * b * 0.4 * Math.max(k, 0.7), ok(0.99, 0.03, 88), 0.95, pa);
}
// An elliptical galaxy: nested glows, steep toward a bright core, as starlight falls off from the centre.
const ellGal = (c, cx, cy, rx, ry, rot, col, op = 1) => glow(c, cx, cy, rx, ry, col, 0.28 * op, rot) + glow(c, cx, cy, rx * 0.55, ry * 0.55, col, 0.45 * op, rot) + glow(c, cx, cy, rx * 0.24, ry * 0.24, col, 0.75 * op, rot) + glow(c, cx, cy, rx * 0.08, ry * 0.08, ok(0.98, 0.03, 85), 0.95 * op, rot);
// A ring's soft annulus, as a mask shape.
const annulus = (cx, cy, r1, r2, k, rot) => `<g transform="translate(${f(cx)} ${f(cy)}) rotate(${f(rot)})"><path fill-rule="evenodd" fill="#fff" d="M${f(-r2)} 0A${f(r2)} ${f(r2 * k)} 0 1 1 ${f(r2)} 0A${f(r2)} ${f(r2 * k)} 0 1 1 ${f(-r2)} 0ZM${f(-r1)} 0A${f(r1)} ${f(r1 * k)} 0 1 0 ${f(r1)} 0A${f(r1)} ${f(r1 * k)} 0 1 0 ${f(-r1)} 0Z"/></g>`;
// Knots strewn round a ring.
function ringKnots(c, r, cx, cy, rr, k, rot, n, cols, spread = 0.08) {
  let s = '';
  const cr = Math.cos(rot * D), sr = Math.sin(rot * D);
  for (let i = 0; i < c.pick(Math.ceil(n / 4), n, n * 2.4); i++) {
    const a = r() * 2 * Math.PI, q = rr * (1 + (r() - 0.5) * spread * 2), x = q * Math.cos(a), y = q * Math.sin(a) * k;
    s += `<circle cx="${f(cx + x * cr - y * sr)}" cy="${f(cy + x * sr + y * cr)}" r="${f(c.lw(0.5 + r() ** 2 * 1.6, 0.8))}" fill="${cols[Math.floor(r() * cols.length)]}" opacity="${f(0.4 + r() * 0.55)}"/>`;
  }
  return `<g filter="${c.blur('rk' + PK++, 0.4)}">${s}</g>`;
}
// A far background: faint stars and a few tiny galaxies, for depth.
function deep(c, r, n, avoid = []) {
  let s = field(c, r, [0, Math.ceil(n / 3), n], { avoid, op: 0.8 });
  for (let i = 0; i < c.pick(0, 2, Math.ceil(n / 6)); i++) { const x = 10 + r() * 108, y = 10 + r() * 108; if (avoid.some(([ax, ay, ar]) => Math.hypot(x - ax, y - ay) < ar)) continue; s += galaxy(c, x, y, 1.2 + r() * 2.4, 0.7 + r() * 1.2, r() * 180, [ok(0.82, 0.08, 75), ok(0.75, 0.08, 240), ok(0.7, 0.12, 30)][i % 3], 0.5 + r() * 0.3); }
  return s;
}

/* ---------- Signal Brut ---------- */
// Signal Brut (Tom, 2026-12-07: "brut is a complete redesign -- in line with the signal stim design style"):
// the flash box's language on objects. Flat white and one ink on the dark ground, hard edges, hairlines,
// hatching for shade, flat diamonds for spikes. No blur, no gradient, no glow.
const BW = '#fff', BG1 = 'oklch(0.66 0.01 275)', BG2 = 'oklch(0.4 0.014 275)', BGD = 'oklch(0.16 0.012 275)';
// The weights: a hairline, a line and a bold line, never thinner than a device pixel.
const bw = c => ({ hair: c.lw(0.7, 1), line: c.lw(1.4, 1.3), bold: c.lw(2.6, 2) });
// Hatching: parallel lines gap apart at an angle; at chip size a flat tone stands in.
function hatch(c, gap, rot, col = BW, w) {
  if (!c.lod) return BG2;
  const id = `${c.u}h${String(gap).replace('.', '_')}_${rot}_${col.length}`;
  const wd = w ?? c.lw(0.55, 0.9);
  if (!c.defs.some(d => d.includes(`id="${id}"`))) c.defs.push(`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${gap}" height="${gap}" patternTransform="rotate(${rot})"><rect width="${f4(wd)}" height="${gap}" fill="${col}"/></pattern>`);
  return `url(#${id})`;
}
// Halftone: dots on a grid, for a face that is neither lit nor dark.
function halftone(c, gap, r, col = BW) {
  if (!c.lod) return BG1;
  const id = `${c.u}d${String(gap).replace('.', '_')}_${String(r).replace('.', '_')}`;
  if (!c.defs.some(d => d.includes(`id="${id}"`))) c.defs.push(`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${gap}" height="${gap}" patternTransform="rotate(45)"><circle cx="${gap / 2}" cy="${gap / 2}" r="${f4(c.lw(r, 0.6))}" fill="${col}"/></pattern>`);
  return `url(#${id})`;
}
// A flat diamond spike through a point, as the bar's main controls are diamonds.
const bspike = (x, y, L, w, a) => { const dx = Math.cos(a * D), dy = Math.sin(a * D), p = (u, v) => `${f(x + dx * u - dy * v)} ${f(y + dy * u + dx * v)}`; return `M${p(L, 0)}L${p(0, w)}L${p(-L, 0)}L${p(0, -w)}Z`; };
const bstar = (c, x, y, L, angs = [0, 90], col = BW) => angs.map(a => fillp(bspike(x, y, L, c.lw(Math.min(L * 0.07, 1.8), 1), a), col)).join('') + `<rect x="${f(x - c.lw(1.2, 1.5))}" y="${f(y - c.lw(1.2, 1.5))}" width="${f(c.lw(2.4, 3))}" height="${f(c.lw(2.4, 3))}" fill="${col}" transform="rotate(45 ${f(x)} ${f(y)})"/>`;
// Corner ticks: the frame the flash box draws, at hero and tile size only.
// Sheet chrome only (Tom, 2026-12-08: "take off the corner notches for any actual export"): a drawing gets them only when the sheet sets c.frame.
const bframe = c => c.frame && c.lod ? [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => strk(`M${64 - sx * 56} ${64 - sy * 48}L${64 - sx * 56} ${64 - sy * 56}L${64 - sx * 48} ${64 - sy * 56}`, BG2, bw(c).hair)).join('') : '';
const bring = (c, x, y, rx, ry, rot, col = BW, w) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" transform="rotate(${f(rot)} ${f(x)} ${f(y)})" fill="none" stroke="${col}" stroke-width="${f4(w ?? bw(c).hair)}"/>`;
// The pilot: one object of each kind, drawn in brut.
const BR = {
  // The cosmic web: voids as empty cells, galaxies strung along their walls, clusters where walls meet (Tom, 2026-12-08: "brut cosmic web has to be redone").
  // The cells are a Voronoi cut of a jittered grid inside a circle; filaments in three weights, galaxies as squares along them, clusters as halftone knots.
  web: c => { const r = rng(36), w = bw(c), R = 56, seeds = [];
    for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 4; gx++) seeds.push([16 + gx * 32 + (r() - 0.5) * 22, 16 + gy * 32 + (r() - 0.5) * 22]);
    const clip = (poly, a, b, k) => { const out = []; const side = p => p[0] * a + p[1] * b - k; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], sp = side(p), sq = side(q); if (sp <= 0) out.push(p); if (sp * sq < 0) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return out; };
    const disc = Array.from({ length: 48 }, (_, i) => [64 + R * Math.cos(i / 48 * 2 * Math.PI), 64 + R * Math.sin(i / 48 * 2 * Math.PI)]);
    const cells = seeds.map((s, i) => { let poly = disc; seeds.forEach((o, j) => { if (j === i || poly.length < 3) return; const a = o[0] - s[0], b = o[1] - s[1]; poly = clip(poly, a, b, (o[0] * o[0] + o[1] * o[1] - s[0] * s[0] - s[1] * s[1]) / 2); }); return poly; }).filter(p => p.length > 2);
    const onRim = p => Math.hypot(p[0] - 64, p[1] - 64) > R - 0.5, pts = [], snap = p => { const h = pts.find(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 2); if (h) return h; pts.push(p); return p; }, key = p => pts.indexOf(p);
    for (const poly of cells) for (let i = 0; i < poly.length; i++) poly[i] = snap(poly[i]);
    const edges = new Map(), deg = new Map();
    for (const poly of cells) for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; if (onRim(p) && onRim(q)) continue; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.5) continue; if (p === q) continue; const k = [key(p), key(q)].sort((a, b) => a - b).join('|'); if (!edges.has(k)) { edges.set(k, [p, q]); for (const v of [p, q]) if (!onRim(v)) deg.set(key(v), [v, (deg.get(key(v))?.[1] ?? 0) + 1]); } }
    const area = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
    const big = cells.filter(p => !p.some(onRim)).sort((a, b) => area(b) - area(a))[0];
    let fil = '', gal = '', knots = '';
    for (const [p, q] of edges.values()) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), k = r(), out = onRim(p) || onRim(q), strong = !out && k < 0.22;
      fil += strk(`M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`, strong ? BW : out ? BG2 : BG1, strong ? w.line : w.hair);
      for (let i = 0; i < c.pick(0, Math.round(L / (out ? 12 : 6)), Math.round(L / (out ? 5 : 2.4))); i++) { const t = r(), n = (r() - 0.5) * 3, x = p[0] + (q[0] - p[0]) * t - (q[1] - p[1]) / L * n, y = p[1] + (q[1] - p[1]) * t + (q[0] - p[0]) / L * n, z = c.lw(0.8 + r() * 0.9, 1); gal += `<rect x="${f(x - z / 2)}" y="${f(y - z / 2)}" width="${f(z)}" height="${f(z)}" fill="${r() < 0.4 ? BW : BG1}"/>`; } }
    const ks = [...deg.values()].filter(([v]) => Math.hypot(v[0] - 64, v[1] - 64) < R - 6).map(([v, d]) => [v, 1.2 + Math.min(d, 4) * 0.4 + r() * 2]).sort((a, b) => b[1] - a[1]);
    for (const [i, [v, s]] of ks.entries()) {
      knots += `<circle cx="${f(v[0])}" cy="${f(v[1])}" r="${f(s)}" fill="${halftone(c, c.pick(3, 2.2, 1.8), 0.8, BW)}"/>` + (i < 3 ? `<circle cx="${f(v[0])}" cy="${f(v[1])}" r="${f(s + 2.4)}" fill="none" stroke="${ok(0.8, 0.08, 280)}" stroke-width="${f4(w.hair)}"/>` + bstar(c, v[0], v[1], s * 1.6, [0, 90]) : `<circle cx="${f(v[0])}" cy="${f(v[1])}" r="${f(c.lw(1.4, 1.2))}" fill="${BW}"/>`); }
    const vo = big ? (() => { const cx = big.reduce((s, p) => s + p[0], 0) / big.length, cy = big.reduce((s, p) => s + p[1], 0) / big.length; return `<path d="M${big.map(p => `${f(cx + (p[0] - cx) * 0.62)} ${f(cy + (p[1] - cy) * 0.62)}`).join('L')}Z" fill="none" stroke="${BG2}" stroke-width="${f4(w.hair)}" stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(3, 3))}"/>`; })() : '';
    return vo + fil + gal + knots; },
  // Andromeda: a spiral tilted near edge on; its arms nested ellipses, the dust as dark rings between, a white core, M32 and M110 beside it.
  m31: c => { const w = bw(c), G = 'translate(64 64) rotate(-36)'; let s = '';
    for (const [rr, k] of [[56, 0], [48, 1], [40, 0], [32, 1], [24, 0], [17, 1]]) s += `<ellipse rx="${rr}" ry="${f(rr * 0.32)}" fill="none" stroke="${k ? BGD : rr > 44 ? BG1 : BW}" stroke-width="${f4(k ? c.lw(1.8, 1) : rr > 44 ? w.hair : w.line)}"/>`;
    return `<g transform="${G}"><ellipse rx="56" ry="18" fill="${halftone(c, c.pick(3, 2.8, 2.4), 0.5, BG1)}"/>${s}<ellipse rx="13" ry="7" fill="${BW}"/></g>`
      + `<g class="air"><ellipse cx="72" cy="80" rx="3.4" ry="3" fill="${BW}"/>` + `<ellipse cx="34" cy="30" rx="7" ry="4" transform="rotate(-60 34 30)" fill="${halftone(c, c.pick(3, 2.2, 1.8), 0.7, BW)}"/>` + bring(c, 34, 30, 7, 4, -60, BG1, w.hair) + '</g>'; },
  // The Pinwheel: a big face-on spiral, lopsided; four arms of unequal reach, pink knots of new stars as diamonds, a small white core.
  m101: c => { const r = rng(32), w = bw(c), P = tilt(62, 64, 0.96, 12); let s = '';
    for (let i = 0; i < 4; i++) { const pts = armPts(6, 54 * [1, 0.86, 0.94, 0.72][i], 0.95 * [1, 0.9, 1.05, 0.85][i], i * Math.PI / 2, 48, t => 0.04 * Math.sin(t * 17 + i)); s += strk(pathOf(P, pts), i % 2 ? BG1 : BW, i % 2 ? w.line : w.bold);
      for (let q = 0; q < c.pick(0, 4, 9); q++) { const p = pts[8 + Math.floor(r() * 38)], [x, y] = P(p[0], p[1]); s += fillp(bspike(x, y, c.lw(2.2, 1.6), c.lw(1.4, 1.2), 0), ok(0.72, 0.16, 350)); } }
    return `<circle cx="62" cy="64" r="20" fill="${halftone(c, c.pick(3, 2.6, 2.2), 0.6, BG1)}"/>` + s + `<circle cx="62" cy="64" r="5" fill="${BW}"/>`; },
  // M87: a giant elliptical; nested halftone ovals, a swarm of old clusters as tiny squares, the black hole's jet a ruled line with knots.
  m87: c => { const r = rng(33), w = bw(c); let gc = '';
    for (let i = 0; i < c.pick(0, 40, 140); i++) { const a = r() * 2 * Math.PI, d = 14 + 44 * r() ** 1.6, x = 64 + d * Math.cos(a), y = 66 + d * Math.sin(a) * 0.92, z = c.lw(0.9, 1); gc += `<rect x="${f(x)}" y="${f(y)}" width="${f(z)}" height="${f(z)}" fill="${BG1}"/>`; }
    return gc + `<ellipse cx="64" cy="66" rx="40" ry="37" fill="${halftone(c, c.pick(3, 3, 2.8), 0.55, BG1)}"/>` + `<ellipse cx="64" cy="66" rx="24" ry="22" fill="${halftone(c, c.pick(3, 2.4, 2), 0.75, BW)}"/>` + bring(c, 64, 66, 40, 37, 0, BG2, w.hair)
      + `<circle cx="64" cy="66" r="9" fill="${BW}"/>` + strk('M68 62L104 34', ok(0.86, 0.06, 245), w.line) + (c.lod ? [0.4, 0.6, 0.78].map(t => { const x = 68 + 36 * t, y = 62 - 28 * t, z = c.lw(2.2, 2); return `<rect x="${f(x - z / 2)}" y="${f(y - z / 2)}" width="${f(z)}" height="${f(z)}" fill="${ok(0.86, 0.06, 245)}" transform="rotate(45 ${f(x)} ${f(y)})"/>`; }).join('') : ''); },
  // IC 1101: among the largest galaxies known; a vast stretched oval in three halftone grades, the cluster's other galaxies as small outlined ovals.
  ic1101: c => { const w = bw(c), G = 'translate(64 64) rotate(-22)';
    return '<g class="air">' + [[24, 30, 5, 3.5, 20], [104, 34, 4, 3, -40], [100, 98, 6, 4, 30], [30, 100, 3.5, 2.5, 0], [88, 112, 3, 2.4, 60], [16, 66, 3, 2, 80]].map(([x, y, rx, ry, rot]) => bring(c, x, y, rx, ry, rot, BG1, w.hair) + `<ellipse cx="${x}" cy="${y}" rx="${f(rx * 0.4)}" ry="${f(ry * 0.4)}" transform="rotate(${rot} ${x} ${y})" fill="${BG1}"/>`).join('') + '</g>'
      + `<g transform="${G}"><ellipse rx="54" ry="27" fill="none" stroke="${BG2}" stroke-width="${f4(w.hair)}" stroke-dasharray="${f(c.lw(3, 3))} ${f(c.lw(3, 3))}"/><ellipse rx="46" ry="23" fill="${halftone(c, c.pick(3, 3, 2.8), 0.5, BG1)}"/><ellipse rx="30" ry="15" fill="${halftone(c, c.pick(3, 2.4, 2), 0.75, BW)}"/><ellipse rx="12" ry="6" fill="${BW}"/></g>`; },
  // The Cartwheel: a galaxy punched through, its ring of new stars racing out; the ring in hatch with pink diamonds, spokes ruled, a small inner ring.
  cartwheel: c => { const r = rng(34), w = bw(c), cx = 58, cy = 62, rot = 18, cr = Math.cos(rot * D), sr = Math.sin(rot * D), P = (q, a, k = 0.72) => { const x = q * Math.cos(a), y = q * Math.sin(a) * k; return [cx + x * cr - y * sr, cy + x * sr + y * cr]; };
    let s = ''; for (let i = 0; i < c.pick(0, 8, 11); i++) { const a = i / 11 * 2 * Math.PI, [x1, y1] = P(14, a), [x2, y2] = P(38, a); s += strk(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`, BG1, w.hair); }
    let k = ''; for (let i = 0; i < c.pick(4, 14, 28); i++) { const [x, y] = P(44 + (r() - 0.5) * 6, r() * 2 * Math.PI); k += fillp(bspike(x, y, c.lw(2.4, 1.6), c.lw(1.5, 1.2), r() * 180), r() < 0.6 ? ok(0.72, 0.16, 350) : BW); }
    return s + `<g transform="translate(${cx} ${cy}) rotate(${rot})"><path fill-rule="evenodd" fill="${hatch(c, c.pick(3, 2.2, 1.8), 72)}" d="M-50 0A50 36 0 1 1 50 0A50 36 0 1 1 -50 0ZM-38 0A38 27.4 0 1 0 38 0A38 27.4 0 1 0 -38 0Z"/><ellipse rx="50" ry="36" fill="none" stroke="${BW}" stroke-width="${f4(w.line)}"/><ellipse rx="14" ry="10" fill="none" stroke="${BW}" stroke-width="${f4(w.line)}"/><ellipse rx="5" ry="3.6" fill="${BW}"/></g>` + k
      + `<g class="air"><ellipse cx="104" cy="96" rx="6" ry="4" transform="rotate(30 104 96)" fill="${halftone(c, c.pick(3, 2.2, 1.8), 0.7, BG1)}"/>` + bring(c, 108, 74, 6, 3.6, -30, BG1, w.line) + '</g>'; },
  milkyway: c => { const r = rng(31), w = bw(c), P = tilt(64, 64, 0.84, -24); let s = '';
    for (let i = 0; i < 4; i++) { const pts = armPts(9, 52 * (i % 2 ? 0.8 : 1), 1.05, 0.5 + i * Math.PI / 2, 48, t => 0.03 * Math.sin(t * 19 + i)), d = pathOf(P, pts);
      s += strk(d, i % 2 ? BG1 : BW, i % 2 ? w.line : w.bold) + (c.lod ? strk(pathOf(P, pts.slice(4, 40).map(p => [p[0] * 0.93, p[1] * 0.93])), BGD, w.hair) : '');
      for (let q = 0; q < c.pick(0, 3, 6); q++) { const p = pts[6 + Math.floor(r() * 40)], [x, y] = P(p[0], p[1]), z = c.lw(1.6, 1.4); s += `<rect x="${f(x - z / 2)}" y="${f(y - z / 2)}" width="${f(z)}" height="${f(z)}" fill="${ok(0.72, 0.16, 350)}" transform="rotate(45 ${f(x)} ${f(y)})"/>`; } }
    const [x1, y1] = P(19 * Math.cos(0.5), 19 * Math.sin(0.5)), [x2, y2] = P(-19 * Math.cos(0.5), -19 * Math.sin(0.5));
    return `<circle cx="64" cy="64" r="15" fill="${halftone(c, c.pick(3, 2.4, 2), 0.7, BW)}"/>` + s + strk(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`, BW, c.lw(5, 3)) + `<circle cx="64" cy="64" r="6" fill="${BW}"/>`; },
  hoag: c => { const w = bw(c);
    return `<path fill-rule="evenodd" d="M15 64a49 46 0 1 0 98 0a49 46 0 1 0 -98 0ZM31 64a33 31 0 1 1 66 0a33 31 0 1 1 -66 0Z" fill="${hatch(c, c.pick(3, 2.2, 1.8), 45)}"/>`
      + bring(c, 64, 64, 49, 46, 0, BW, w.line) + bring(c, 64, 64, 33, 31, 0, BW, w.hair)
      + `<circle cx="64" cy="64" r="14" fill="${halftone(c, c.pick(3, 2.4, 2), 0.7, BW)}"/><circle cx="64" cy="64" r="8" fill="${BW}"/>` + '<g class="air">' + bring(c, 82, 47, 3.4, 3, 30, ok(0.7, 0.14, 30), w.line) + '</g>'; },
  sombrero: c => { const w = bw(c), id = `${c.u}s`;
    c.defs.push(`<clipPath id="${id}f"><rect x="-80" y="0" width="160" height="80"/></clipPath>`);
    return bring(c, 64, 64, 56, 13, -7, BG1, w.hair) + `<ellipse cx="64" cy="64" rx="36" ry="24" transform="rotate(-7 64 64)" fill="${halftone(c, c.pick(3, 2.6, 2.2), 0.75, BW)}"/>` + `<ellipse cx="64" cy="64" rx="13" ry="9" transform="rotate(-7 64 64)" fill="${BW}"/>`
      + bring(c, 64, 64, 53, 11.5, -7, BW, w.line)
      + `<g transform="translate(64 64) rotate(-7)" clip-path="url(#${id}f)"><ellipse rx="47" ry="9" fill="none" stroke="${BGD}" stroke-width="${f4(c.lw(5, 3))}"/><ellipse rx="50" ry="10.6" fill="none" stroke="${BW}" stroke-width="${f4(w.hair)}"/></g>`; },
};
// Own colours (Tom, 2026-12-08: "do one in the full appropriate colour range"): a brut drawing in three tones of its object's
// own colour, from the toys' data: white to a light tone, the greys to a mid and a dark tone of the same hue.
const OWN = { milkyway: 'oklch(0.86 0.06 80)', m31: 'oklch(0.86 0.05 60)', m101: 'oklch(0.84 0.06 250)', m87: 'oklch(0.88 0.05 75)', ic1101: 'oklch(0.86 0.07 85)', hoag: 'oklch(0.84 0.07 240)', cartwheel: 'oklch(0.84 0.07 300)', sombrero: 'oklch(0.84 0.08 70)', web: 'oklch(0.8 0.08 280)' };
const toneOf = id => { const m = (OWN[id] ?? 'oklch(0.9 0 0)').match(/oklch\(([\d.]+) ([\d.]+) ([\d.]+)/), L = +m[1], C = Math.min(0.17, +m[2] * 1.35 + 0.02), H = +m[3]; return [ok(f(Math.min(0.95, Math.max(0.72, L + 0.06))), f4(C), H), ok(f(Math.max(0.46, L * 0.7)), f4(C * 0.9), H), ok(f(Math.max(0.3, L * 0.44)), f4(C * 0.75), H)]; };
const toned = (id, s) => { const [a, b, d] = toneOf(id); return s.replaceAll('"#fff"', `"${a}"`).replaceAll(BG1, b).replaceAll(BG2, d); };

/* ---------- the exports ---------- */
export const hasDrawing = (id: string) => id in BR;
// The toy shows no air and no side objects (Tom, 2026-12-08): the sheet's Air and extras switch, held off.
const noAir = (s: string) => s.replace(/<g class="air">[\s\S]*?<\/g>/g, '').replace(/<[a-z]+ class="air"[^>]*\/>/g, '');
/**
 * Returns an object's brut drawing as an SVG string on a 128 unit square, in its own colours.
 * size is the size it shows at, in CSS pixels: it picks the level of detail.
 * white keeps brut's own black and white, as the article's test shows it.
 */
export function drawing(id: string, size: number, cls = 'df-glyph sl-glyph df-draw', white = false) {
  const tone = (s: string) => white ? s : toned(id, s);
  const c = context(id, size), body = noAir(tone(BR[id](c)));
  return `<svg class="${cls}" viewBox="0 0 128 128" aria-hidden="true" focusable="false"><defs>${tone(c.defs.join(''))}</defs>${body}</svg>`;
}

/**
 * A tray tile's picture (Tom, 2026-12-08: "have the mono brut icons and upon hover they fill out with the colour"):
 * the drawing in black and white, with its own colours over it, which the flash brings in on hover and the pick holds.
 */
export const duo = (id: string, size: number) => `<span class="df-duo">${drawing(id, size, 'df-duo-w', true)}${drawing(id, size, 'df-duo-c')}</span>`;
