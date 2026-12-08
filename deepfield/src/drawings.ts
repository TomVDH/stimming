// @ts-nocheck: ported from the preview sheet's JavaScript, as starchart/src/drawings.ts is; types follow with stimming-0j7i's.
// Deep Field: filmic drawings of the objects, one per object, for the tray and the bar (bean stimming-tudm; Tom, 2026-12-07: the standard icons).
// deepfield/drawings-preview.html shows them at 320, 72 and 18 px; its drawing code is a copy of this file.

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

/* ---------- the objects ---------- */
const O = {
  milkyway: { note: 'Our galaxy, face on: a barred spiral, two great arms and two lesser, the Sun far out on a spur.', draw: (c, r) => deep(c, r, 30, [[64, 64, 60]])
    + spiralGal(c, r, { R: 52, k: 0.84, pa: -24, arms: 4, minor: true, turns: 1.05, r0: 9, bar: 2.1, phase: 0.5, knots: 8, bulge: 0.2 }) },
  m31: { note: 'Andromeda, tilted almost edge on: dust lanes ring its bright core; M32 and M110 hang beside it.', draw: (c, r) => deep(c, r, 30, [[64, 64, 58]])
    + spiralGal(c, r, { R: 56, k: 0.32, pa: -36, arms: 2, turns: 1.7, r0: 10, knots: 7, dustOp: 0.75, bulge: 0.3, discOp: 0.38, arm: ok(0.8, 0.06, 240) })
    + ellGal(c, 72, 80, 4, 3.4, 0, ok(0.88, 0.05, 80)) + ellGal(c, 34, 30, 8, 4.5, -60, ok(0.85, 0.05, 78), 0.8) },
  m101: { note: 'The Pinwheel: a big face-on spiral, lopsided, its arms studded with pink star-forming knots.', draw: (c, r) => deep(c, r, 30, [[64, 64, 60]])
    + spiralGal(c, r, { cx: 62, cy: 64, R: 54, k: 0.96, pa: 12, arms: 4, turns: 0.95, r0: 6, reach: [1, 0.86, 0.94, 0.72], tw: [1, 0.9, 1.05, 0.85], knots: 14, bulge: 0.12, dustOp: 0.4, arm: ok(0.8, 0.08, 250) }) },
  m87: { note: 'M87, a giant elliptical: a swarm of old star clusters, and a jet thrown out by its black hole.', draw: (c, r) => {
    let s = deep(c, r, 24, [[64, 64, 60]]) + ellGal(c, 64, 66, 50, 46, 0, ok(0.86, 0.06, 78));
    let gc = '';
    for (let i = 0; i < c.pick(0, 50, 180); i++) { const a = r() * 2 * Math.PI, rr = 12 + 46 * r() ** 1.6; gc += `<circle cx="${f(64 + rr * Math.cos(a))}" cy="${f(66 + rr * Math.sin(a) * 0.92)}" r="${f(c.lw(0.3 + r() * 0.3, 0.55))}" fill="${ok(0.92, 0.05, 80)}" opacity="${f(0.3 + r() * 0.5)}"/>`; }
    const k = uid(c);
    c.defs.push(`<linearGradient id="${k}" gradientUnits="userSpaceOnUse" x1="64" y1="66" x2="98" y2="40">${stops([[0, ok(0.95, 0.05, 240, 0.9)], [0.7, ok(0.85, 0.08, 245, 0.55)], [1, ok(0.8, 0.08, 250, 0)]])}</linearGradient>`);
    s += gc + strk('M65 65L98 40', `url(#${k})`, c.lw(1.2, 1), 1, ` filter="${c.blur('jet', 0.5)}"`);
    if (c.lod) for (const t of [0.35, 0.55, 0.72]) s += `<circle cx="${f(65 + 33 * t)}" cy="${f(65 - 25 * t)}" r="${f(c.lw(1, 0.9))}" fill="${ok(0.95, 0.05, 240)}" opacity="0.6" filter="${c.blur('jk', 0.5)}"/>`;
    return s;
  } },
  ic1101: { note: 'IC 1101, among the largest galaxies known: a vast, faint, stretched glow at the heart of a cluster.', draw: (c, r) => deep(c, r, 24, [[64, 64, 56]])
    + glow(c, 64, 64, 58, 30, ok(0.78, 0.06, 70), 0.3, -22) + ellGal(c, 64, 64, 44, 22, -22, ok(0.86, 0.07, 80))
    + [[24, 30, 5, 3.5, 20], [104, 34, 4, 3, -40], [100, 98, 6, 4, 30], [30, 100, 3.5, 2.5, 0], [88, 112, 3, 2.4, 60], [16, 66, 3, 2, 80]].map(([x, y, rx, ry, rot]) => ellGal(c, x, y, rx, ry, rot, ok(0.86, 0.06, 78), 0.85)).join('') },
  hoag: { note: 'Hoag\u2019s Object: a yellow core inside a near-perfect blue ring; another ring galaxy glints in the gap.', draw: (c, r) => deep(c, r, 30, [[64, 64, 54]])
    + cloud(c, annulus(64, 64, 33, 49, 0.94, 0), [0.68, 0.09, 245], { freq: 0.08, gain: 3, bias: -0.9, soft: 2.4 })
    + ringKnots(c, r, 64, 64, 41, 0.94, 0, 26, [ok(0.92, 0.05, 240), ok(0.72, 0.15, 350), ok(0.85, 0.07, 230)])
    + ellGal(c, 64, 64, 15, 14.5, 0, ok(0.88, 0.07, 75))
    + ellGal(c, 80, 49, 2.6, 2.2, 30, ok(0.66, 0.12, 30), 0.85) + `<circle cx="80" cy="49" r="${f(c.lw(1.6, 0.8))}" fill="none" stroke="${ok(0.75, 0.1, 30)}" stroke-width="${f(c.lw(0.4, 0.5))}" opacity="0.5"/>` },
  cartwheel: { note: 'The Cartwheel: a smaller galaxy punched through it, sending a ring of new stars outward.', draw: (c, r) => {
    const rot = 18, cx = 58, cy = 62;
    let spokes = '';
    for (let i = 0; i < c.pick(0, 7, 11); i++) { const a = (i / 11 + r() * 0.03) * 2 * Math.PI, cr = Math.cos(rot * D), sr = Math.sin(rot * D), p = q => { const x = q * Math.cos(a), y = q * Math.sin(a) * 0.72; return [cx + x * cr - y * sr, cy + x * sr + y * cr]; }, [x1, y1] = p(14), [x2, y2] = p(40); spokes += strk(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`, ok(0.75, 0.07, 240), c.lw(1.2, 0.7), 0.3); }
    return deep(c, r, 26, [[60, 64, 54]])
      + glow(c, cx, cy, 48, 36, ok(0.7, 0.07, 240), 0.2, rot) + `<g filter="${c.blur('spk', 1)}">${spokes}</g>`
      + cloud(c, annulus(cx, cy, 38, 50, 0.72, rot), [0.66, 0.12, 330], { freq: 0.09, gain: 3, bias: -0.95, soft: 2 })
      + ringKnots(c, r, cx, cy, 44, 0.72, rot, 30, [ok(0.72, 0.16, 350), ok(0.9, 0.06, 240), ok(0.8, 0.1, 20)])
      + cloud(c, annulus(cx, cy, 9, 15, 0.72, rot), [0.82, 0.08, 75], { freq: 0.12, gain: 3, bias: -0.8, soft: 1.6 }) + ellGal(c, cx, cy, 6, 4.6, rot, ok(0.9, 0.06, 80))
      + ellGal(c, 104, 96, 6, 4, 30, ok(0.86, 0.07, 78), 0.9) + spiralGal(c, r, { cx: 108, cy: 74, R: 7, k: 0.6, pa: -30, arms: 2, turns: 0.8, knots: 1, bulge: 0.3 });
  } },
  sombrero: { note: 'The Sombrero: a brilliant bulge cut across by a dark, sharp lane of dust in its edge-on disc.', draw: (c, r) => {
    const k = uid(c), G = 'translate(64 64) rotate(-7)';
    c.defs.push(`<clipPath id="${k}b"><rect x="-80" y="-80" width="160" height="80"/></clipPath><clipPath id="${k}f"><rect x="-80" y="0" width="160" height="80"/></clipPath>`);
    const ring = (rx, ry, col, w, op, x = '') => `<ellipse rx="${rx}" ry="${ry}" fill="none" stroke="${col}" stroke-width="${f(w)}" opacity="${op}"${x}/>`;
    return deep(c, r, 26, [[64, 64, 58]])
      + glow(c, 64, 64, 56, 34, ok(0.8, 0.06, 75), 0.3, -7)
      + `<g transform="${G}"><g clip-path="url(#${k}b)" filter="${c.blur('sb', 0.8, 'ring')}">${ring(52, 10.5, ok(0.86, 0.06, 75), c.lw(3.4, 1.4), 0.55)}</g></g>`
      + ellGal(c, 64, 64, 34, 24, -7, ok(0.9, 0.07, 80))
      + `<g transform="${G}"><g clip-path="url(#${k}f)">${ring(53, 11.5, ok(0.88, 0.06, 75), c.lw(1.6, 1), 0.75, ` filter="${c.blur('sr', 0.6, 'ring')}"`)}${ring(47, 9, ok(0.1, 0.03, 40), c.lw(5, 2), 0.92, ` filter="${c.blur('sd', c.pick(0.7, 0.6, 0.5), 'ring')}"`)}${ring(47, 9, ok(0.04, 0.02, 40), c.lw(1.6, 0.9), 0.9)}</g></g>`;
  } },
  web: { note: 'The cosmic web: galaxies strung along dark-matter filaments, clusters where they meet, voids between.', draw: (c, r) => {
    const nodes = [[30, 34], [64, 26], [98, 38], [22, 74], [56, 62], [94, 76], [40, 102], [76, 100], [108, 106]].map(([x, y]) => [x + (r() - 0.5) * 8, y + (r() - 0.5) * 8]);
    const edges = new Set();
    nodes.forEach((a, i) => nodes.map((b, j) => [j, Math.hypot(a[0] - b[0], a[1] - b[1])]).filter(([j]) => j !== i).sort((p, q) => p[1] - q[1]).slice(0, 3).forEach(([j]) => edges.add(i < j ? `${i}-${j}` : `${j}-${i}`)));
    let wide = '', thin = '', clumps = '';
    for (const e of edges) {
      const [i, j] = e.split('-').map(Number), [a, b] = [nodes[i], nodes[j]], mx = (a[0] + b[0]) / 2 + (r() - 0.5) * 14, my = (a[1] + b[1]) / 2 + (r() - 0.5) * 14, d = `M${f(a[0])} ${f(a[1])}Q${f(mx)} ${f(my)} ${f(b[0])} ${f(b[1])}`;
      wide += strk(d, ok(0.6, 0.12, 285), c.lw(6, 2), 0.28); thin += strk(d, ok(0.78, 0.09, 270), c.lw(0.9, 0.7), 0.55);
      for (let q = 0; q < c.pick(0, 3, 8); q++) { const t = r(), x = (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * mx + t * t * b[0], y = (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * my + t * t * b[1]; clumps += `<circle cx="${f(x + (r() - 0.5) * 3)}" cy="${f(y + (r() - 0.5) * 3)}" r="${f(c.lw(0.4 + r() * 0.6, 0.6))}" fill="${ok(0.9, 0.06, 70)}" opacity="${f(0.4 + r() * 0.5)}"/>`; }
    }
    return `<g filter="${c.blur('ww', c.pick(2, 2.4, 2.8))}">${wide}</g><g filter="${c.blur('wt', 0.6)}">${thin}</g><g filter="${c.blur('wc', 0.3)}">${clumps}</g>`
      + nodes.map(([x, y], i) => glow(c, x, y, 9 + (i % 3) * 2, 9 + (i % 3) * 2, ok(0.78, 0.1, 290), 0.5) + point(c, x, y, 0.9 + (i % 3) * 0.3, ok(0.92, 0.06, 70), { glow: 4 })).join('');
  } },
};

/* ---------- the exports ---------- */
export const hasDrawing = (id: string) => id in O;
// Every drawing fades out before its box edge, so any tile mask, round or square, never cuts a glow.
const edgeMask = c => `<filter id="${c.u}edgeb" filterUnits="userSpaceOnUse" x="-20" y="-20" width="168" height="168"><feGaussianBlur stdDeviation="4.5"/></filter><mask id="${c.u}edge" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect x="7" y="7" width="114" height="114" rx="22" fill="#fff" filter="url(#${c.u}edgeb)"/></mask>`;
/**
 * Returns an object's drawing as an SVG string on a 128 unit square.
 * size is the size it shows at, in CSS pixels: it picks the level of detail.
 */
export function drawing(id: string, size: number, cls = 'df-glyph sl-glyph df-draw') {
  const c = context(id, size), body = O[id].draw(c, rng(hash(id) + 3));
  return `<svg class="${cls}" viewBox="0 0 128 128" aria-hidden="true" focusable="false"><defs>${c.defs.join('')}${edgeMask(c)}</defs><g mask="url(#${c.u}edge)">${body}</g></svg>`;
}
