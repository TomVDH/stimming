// @ts-nocheck: ported from the preview sheet's JavaScript, as starchart/src/drawings.ts is; types follow with stimming-0j7i's.
// Planetarium: the worlds in Signal Brut, one drawing per world, for the tray and the bar (Tom, 2026-12-08: "Planetarium icons are approved",
// "get planetarium w/o air arcs in the toy"). Each in three tones of its world's own colour; no air arcs, no corner ticks.
// planetarium/icons-preview.html shows them (?tone) beside the filmic set; its drawing code is a copy of this file.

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

// The key light: its screen angle and its phase angle, in degrees. Every world shares it.
const KEY = { th: -140, al: 80 };
const SUN = ok(0.93, 0.05, 80);

// A sphere seen from latitude lat0 and longitude lon0, turned by roll on the page.
function sphere({ cx = 64, cy = 64, R, flat = 1, roll = 0, lat0 = 0, lon0 = 0 }) {
  const s0 = Math.sin(lat0 * D), c0 = Math.cos(lat0 * D);
  const fl = Math.hypot(flat * c0, s0);
  const cr = Math.cos(roll * D), sr = Math.sin(roll * D);
  const raw = (lat, lon) => {
    const p = lat * D, l = (lon - lon0) * D, cp = Math.cos(p);
    return [cp * Math.sin(l), c0 * Math.sin(p) - s0 * cp * Math.cos(l), s0 * Math.sin(p) + c0 * cp * Math.cos(l)];
  };
  const xy = (x, y) => { const X = x * R, Y = -y * R * fl; return [cx + X * cr - Y * sr, cy + X * sr + Y * cr]; };
  // A point behind the limb moves out to the limb, so a filled shape stays closed.
  const P = (lat, lon) => {
    let [x, y, m] = raw(lat, lon);
    if (m < 0) { const h = Math.hypot(x, y) || 1; x /= h; y /= h; }
    const [X, Y] = xy(x, y);
    return [X, Y, m];
  };
  const mu = (lat, lon) => raw(lat, lon)[2];
  const poly = pts => pts.length ? 'M' + pts.map(p => { const [X, Y] = P(p[0], p[1]); return `${f(X)} ${f(Y)}`; }).join('L') + 'Z' : '';
  const line = pts => {
    let d = '', pen = false;
    for (const p of pts) {
      const [X, Y, m] = P(p[0], p[1]);
      if (m < 0.005) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${f(X)} ${f(Y)}`; pen = true;
    }
    return d;
  };
  const dest = (lat, lon, brg, dist) => {
    const p = lat * D, b = brg * D, d = dist * D;
    const p2 = Math.asin(Math.sin(p) * Math.cos(d) + Math.cos(p) * Math.sin(d) * Math.cos(b));
    const l2 = lon * D + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p), Math.cos(d) - Math.sin(p) * Math.sin(p2));
    return [p2 / D, l2 / D];
  };
  // A small circle on the sphere; jit scales its radius by bearing.
  const cap = (lat, lon, rad, n = 28, jit) => Array.from({ length: n }, (_, i) => { const b = i / n * 360; return dest(lat, lon, b, rad * (jit ? jit(b) : 1)); });
  // A walk across the sphere: bend turns it each step, wig adds a wobble.
  const walk = (lat, lon, brg, len, n = 12, bend = 0, wig) => {
    const pts = [[lat, lon]];
    for (let i = 0; i < n; i++) { [lat, lon] = dest(lat, lon, brg, len / n); brg += bend + (wig ? wig(i) : 0); pts.push([lat, lon]); }
    return pts;
  };
  // A band between two latitudes; wob moves each edge by longitude.
  const band = (la, lb, wob = () => 0, n = 144) => {
    const A = [], B = [];
    for (let i = 0; i <= n; i++) { const lon = lon0 - 180 + 360 * i / n; A.push([la + wob(la, lon), lon]); B.unshift([lb + wob(lb, lon), lon]); }
    return poly([...A, ...B]);
  };
  // The light in the world's own frame: X east, Y north, Z to the eye at lon0.
  const Lb = L => {
    const sa = Math.sin(L.al * D), dx = sa * Math.cos(L.th * D), dy = sa * Math.sin(L.th * D), dz = Math.cos(L.al * D);
    const bx = dx * cr + dy * sr, up = dx * sr - dy * cr;
    return [bx, up * c0 + dz * s0, -up * s0 + dz * c0];
  };
  const vec = (lat, lon) => { const p = lat * D, l = (lon - lon0) * D, cp = Math.cos(p); return [cp * Math.sin(l), Math.sin(p), cp * Math.cos(l)]; };
  const dot = (lat, lon, L) => { const v = vec(lat, lon); return v[0] * L[0] + v[1] * L[1] + v[2] * L[2]; };
  const T = `translate(${f(cx)} ${f(cy)}) rotate(${f(roll)}) scale(${f4(R)} ${f4(R * fl)})`;
  const disc = (x = '') => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(R)}" ry="${f(R * fl)}" transform="rotate(${f(roll)} ${f(cx)} ${f(cy)})"${x}/>`;
  return { cx, cy, R, fl, roll, lat0, lon0, flat, P, mu, poly, line, dest, cap, walk, band, Lb, vec, dot, T, disc, xy };
}

// The lit part of a unit disc: light at angle a, phase al, both in radians.
function litPath(a, al) {
  const p = s => [Math.cos(a + s * Math.PI / 2), Math.sin(a + s * Math.PI / 2)];
  const [p1, p2] = [p(-1), p(1)], k = Math.cos(al);
  return `M${f4(p1[0])} ${f4(p1[1])}A1 1 0 0 1 ${f4(p2[0])} ${f4(p2[1])}A${f4(Math.max(Math.abs(k), 0.001))} 1 ${f(a / D)} 0 ${k > 0 ? 1 : 0} ${f4(p1[0])} ${f4(p1[1])}Z`;
}
// The terminator alone, as an open arc.
function termPath(a, al) {
  const p = s => [Math.cos(a + s * Math.PI / 2), Math.sin(a + s * Math.PI / 2)];
  const [p1, p2] = [p(-1), p(1)], k = Math.cos(al);
  return `M${f4(p2[0])} ${f4(p2[1])}A${f4(Math.max(Math.abs(k), 0.001))} 1 ${f(a / D)} 0 ${k > 0 ? 1 : 0} ${f4(p1[0])} ${f4(p1[1])}`;
}
// A crescent on the limb, faced to angle a: outer radius rr, inner edge k (1 is a hairline).
function crescent(a, k, rr = 1) {
  const p = s => [rr * Math.cos(a + s * Math.PI / 2), rr * Math.sin(a + s * Math.PI / 2)];
  const [p1, p2] = [p(-1), p(1)];
  return `M${f4(p1[0])} ${f4(p1[1])}A${f4(rr)} ${f4(rr)} 0 0 1 ${f4(p2[0])} ${f4(p2[1])}A${f4(rr * k)} ${f4(rr)} ${f(a / D)} 0 0 ${f4(p1[0])} ${f4(p1[1])}Z`;
}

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
const blot = (S, r, lat, lon, rad, amp = 1, n = 36) => S.poly(S.cap(lat, lon, rad, n, ragged(r, amp)));

/* ---------- surface marks ---------- */
// The crater gradient: the wall nearest the light in shadow, the far wall lit.
function craterDefs(c, th, dark = ok(0.1, 0.01, 60, 0.5), lit = ok(0.98, 0.01, 85, 0.26)) {
  const x = Math.cos(th * D) * 0.5, y = Math.sin(th * D) * 0.5;
  c.defs.push(`<linearGradient id="${c.u}crat" x1="${f4(0.5 + x)}" y1="${f4(0.5 + y)}" x2="${f4(0.5 - x)}" y2="${f4(0.5 - y)}">${stops([[0, dark], [0.38, ok(0.1, 0.01, 60, 0.14)], [0.6, ok(0.5, 0, 0, 0)], [0.88, lit], [1, ok(0.98, 0.01, 85, 0.08)]])}</linearGradient>`);
}
const crater = (c, S, lat, lon, rad, x = '') => S.mu(lat, lon) < 0.06 ? '' : fillp(S.poly(S.cap(lat, lon, rad, rad > 3 ? 28 : 14)), c.url('crat'), 1, x);
// A field of craters: many small, few large, on the side that faces the eye.
function craters(c, S, r, { n, rmin, rmax, latMin = -90, latMax = 90, lonMin = -90, lonMax = 90, ejecta = 0 }) {
  const N = c.pick(...n), lo = c.pick(rmax * 0.5, Math.max(rmin, rmax * 0.18), rmin);
  let s = '', k = 0;
  for (let i = 0; i < N * 6 && k < N; i++) {
    const la = Math.asin(2 * r() - 1) / D, ln = S.lon0 + lonMin + (lonMax - lonMin) * r(), rad = lo + (rmax - lo) * r() ** 3;
    if (la < latMin || la > latMax || S.mu(la, ln) < 0.12) continue;
    if (ejecta && r() < ejecta) s += fillp(S.poly(S.cap(la, ln, rad * 1.9, 18)), ok(0.95, 0.01, 85), 0.12);
    s += crater(c, S, la, ln, rad); k++;
  }
  return c.lod ? `<g filter="${c.blur('crb', 0.22)}">${s}</g>` : s;
}
// Bright rays from a young crater.
// Each ray is a soft streak that thins and fades with distance.
function rays(c, S, r, lat, lon, { n, len, col = ok(0.97, 0.01, 85), op = 0.5, w = 0.5 }) {
  let s = '';
  for (let i = 0; i < c.pick(...n); i++) {
    const pts = S.walk(lat, lon, r() * 360, len * (0.35 + 0.65 * r()), 9, (r() - 0.5) * 0.6);
    const W = c.lw(w * (0.8 + 1.2 * r()), 0.7);
    s += strk(S.line(pts.slice(0, 4)), col, W, op * 0.8) + strk(S.line(pts.slice(3, 7)), col, W * 0.75, op * 0.45) + strk(S.line(pts.slice(6)), col, W * 0.55, op * 0.2);
  }
  s += fillp(S.poly(S.cap(lat, lon, len * 0.09 + 1.2, 20)), col, op * 0.5);
  return `<g filter="${c.blur('ray', c.pick(0.4, 0.5, 0.55))}">${s}</g>` + fillp(S.poly(S.cap(lat, lon, len * 0.025 + 0.6, 14)), col, Math.min(1, op + 0.25));
}
// A cliff: a dark face and a lit edge, the edge toward the light.
const cliff = (c, d, w = 1.2, op = 0.5) => `<g filter="${c.blur('cliff', 0.3)}">` + strk(d, ok(0.1, 0.01, 50), c.lw(w, 0.8), op) + strk(d, ok(0.96, 0.01, 80), c.lw(w * 0.45, 0.5), op * 0.7, ` transform="translate(${f(Math.cos(KEY.th * D) * w * 0.7)} ${f(Math.sin(KEY.th * D) * w * 0.7)})"`) + '</g>';
// Grain in two tones from fractal noise, held to the disc.
function mottle(c, seed, freq, dark, light) {
  c.defs.push(`<filter id="${c.u}mot" filterUnits="userSpaceOnUse" x="0" y="0" width="128" height="128" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="4" seed="${seed % 997}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.2 0 0 0 -1.55"/></filter>`);
  c.defs.push(`<filter id="${c.u}mol" filterUnits="userSpaceOnUse" x="0" y="0" width="128" height="128" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${freq * 1.7}" numOctaves="3" seed="${(seed + 31) % 997}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -3.2 0 0 0 1.5"/></filter>`);
  return `<rect width="128" height="128" filter="${c.url('mot')}" opacity="${dark}"/><rect width="128" height="128" filter="${c.url('mol')}" opacity="${light}"/>`;
}
// A star: a white core, a soft glow and a flat flare.
function star(c, x, y, s, col, flare = 1) {
  c.defs.push(`<radialGradient id="${c.u}sg">${stops([[0, '#fff'], [0.22, ok(0.97, 0.04, 85, 0.85)], [0.55, col.replace(')', ' / 0.25)')], [1, col.replace(')', ' / 0)')]])}</radialGradient>`);
  return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 5)}" fill="${c.url('sg')}"/>`
    + (flare ? `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(s * 13 * flare)}" ry="${f(c.lw(s * 0.32, 0.8))}" fill="${c.url('sg')}" opacity="0.9"/>` : '')
    + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(c.lw(s * 0.7, 1))}" fill="#fff"/>`;
}

/* ---------- a world ---------- */
// Layers: haze, back, night side, lit side under the terminator mask, limb shade, rim, air, front.
function world(c, w) {
  const S = sphere(w), L = w.light ?? KEY, r = rng(hash(w.key) + 7);
  const a = (L.th - (w.roll ?? 0)) * D, al = L.al * D;
  const sa = Math.sin(al), sx = sa * Math.cos(a), sy = sa * Math.sin(a);
  const night = w.night ?? ok(0.08, 0.01, 260);
  const shadeK = { airless: [[0, 0], [0.55, 0.05], [0.82, 0.32], [1, 0.62]], air: [[0, 0], [0.35, 0.1], [0.72, 0.45], [1, 0.82]], giant: [[0, 0], [0.3, 0.08], [0.7, 0.42], [1, 0.8]], glow: [[0, 0], [0.6, 0.05], [1, 0.3]] }[w.shade ?? 'airless'];
  const limbK = { airless: [0.8, 0.12], air: [0.5, 0.5], giant: [0.38, 0.7], glow: [0.5, 0.45] }[w.shade ?? 'airless'];
  const soft = w.soft ?? c.pick(0.06, 0.05, 0.04);
  craterDefs(c, L.th);
  const d = c.defs;
  d.push(`<clipPath id="${c.u}body">${w.outline ? `<path d="${w.outline(S)}"/>` : S.disc()}</clipPath>`);
  d.push(`<filter id="${c.u}soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${soft}"/></filter>`);
  d.push(`<mask id="${c.u}lit" maskUnits="userSpaceOnUse" x="-40" y="-40" width="208" height="208"><g transform="${S.T}"><path d="${litPath(a, al)}" fill="#fff" filter="${c.url('soft')}"/></g></mask>`);
  d.push(`<radialGradient id="${c.u}base" cx="0.5" cy="0.5" r="0.5">${stops(w.base.map((col, i) => [f(i / (w.base.length - 1)), col]))}</radialGradient>`);
  d.push(`<radialGradient id="${c.u}shade" cx="${f4(0.5 + 0.5 * sx)}" cy="${f4(0.5 + 0.5 * sy)}" r="0.74">${stops(shadeK.map(([o, k]) => [o, night.replace(')', ` / ${k})`)]))}</radialGradient>`);
  d.push(`<radialGradient id="${c.u}limb" cx="0.5" cy="0.5" r="0.5">${stops([[0, night.replace(')', ' / 0)')], [limbK[0], night.replace(')', ' / 0)')], [1, night.replace(')', ` / ${limbK[1]})`)]])}</radialGradient>`);
  const rim = w.rim ?? ok(0.96, 0.02, 80);
  d.push(`<radialGradient id="${c.u}rim" gradientUnits="userSpaceOnUse" cx="${f4(Math.cos(a))}" cy="${f4(Math.sin(a))}" r="1.55">${stops([[0, rim.replace(')', ' / 0.95)')], [0.42, rim.replace(')', ' / 0.4)')], [1, rim.replace(')', ' / 0)')]])}</radialGradient>`);
  if (c.lod === 2) d.push(`<filter id="${c.u}grain" filterUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="${hash(w.key) % 97}"/><feColorMatrix type="saturate" values="0"/></filter>`);

  const surf = `<g id="${c.u}surf">${S.disc(` fill="${c.url('base')}"`)}${w.surf ? w.surf(c, S, r, L) : ''}</g>`;
  d.push(surf);

  let s = '';
  // The haze: light from the star, off the frame to the upper left.
  if (c.lod > 0 && w.haze !== 0) {
    const hc = w.star ?? SUN, hx = S.cx + Math.cos(L.th * D) * S.R * 1.05, hy = S.cy + Math.sin(L.th * D) * S.R * 1.05;
    d.push(`<radialGradient id="${c.u}haze">${stops([[0, hc.replace(')', ` / ${w.haze ?? 0.16})`)], [0.5, hc.replace(')', ` / ${(w.haze ?? 0.16) * 0.3})`)], [1, hc.replace(')', ' / 0)')]])}</radialGradient>`);
    s += `<ellipse cx="${f(hx)}" cy="${f(hy)}" rx="${f(S.R * 1.6)}" ry="${f(S.R * 1.3)}" fill="${c.url('haze')}"/>`;
  }
  if (w.back) s += w.back(c, S, r, L);
  s += `<g clip-path="${c.url('body')}">`;
  s += S.disc(` fill="${night}"`);
  s += `<use href="#${c.u}surf" opacity="${w.ambient ?? 0.05}"/>`;
  if (w.dark) s += w.dark(c, S, r, L);
  s += `<g mask="${c.url('lit')}"><use href="#${c.u}surf"/><g transform="${S.T}"><circle r="1.05" fill="${c.url('shade')}"/></g></g>`;
  if (w.glow) s += w.glow(c, S, r, L);
  s += `<g transform="${S.T}"><circle r="1.02" fill="${c.url('limb')}"/></g>`;
  if (w.dusk) s += `<g transform="${S.T}"><path d="${termPath(a, al)}" fill="none" stroke="${w.dusk}" stroke-width="0.035" filter="${c.blur('dusk', 0.03, 'unit')}" opacity="0.4"/></g>`;
  if (c.lod === 2) s += `<rect width="128" height="128" filter="${c.url('grain')}" opacity="${w.grain ?? 0.16}" style="mix-blend-mode: overlay"/>`;
  if (w.over) s += w.over(c, S, r, L);
  s += `</g>`;
  // The rim: a thin lit crescent on the limb, thicker at small sizes so it reads.
  const kr = 1 - Math.max((w.rimW ?? 0.9) / S.R, c.pick(1.4, 1.1, 0.9) / c.px / S.R);
  // Soft edges, so the rim reads as light on the limb, not a hard line.
  const rimBlur = c.blur('rimb', Math.max(0.3, 0.45 / c.px) / S.R * 0.6, 'unit');
  s += `<g transform="${S.T}"><path d="${crescent(a, kr)}" fill="${c.url('rim')}" opacity="${w.rimOp ?? 0.5}" filter="${rimBlur}"/></g>`;
  // The air: wider crescents outside the limb. Each is w units out and 2w thicker in the middle.
  const air = w.air ?? { col: rim, w: [1.2], op: [0.12] };
  air.w.forEach((wu, i) => {
    const ww = wu / S.R, rr = 1 + ww, k = 1 - ((1 - kr) + 2 * ww) / rr;
    if (!i) d.push(`<radialGradient id="${c.u}air" gradientUnits="userSpaceOnUse" cx="${f4(Math.cos(a))}" cy="${f4(Math.sin(a))}" r="1.9">${stops([[0, air.col], [0.5, air.col.replace(')', ' / 0.45)')], [1, air.col.replace(')', ' / 0)')]])}</radialGradient>`);
    s += `<g transform="${S.T}"><path d="${crescent(a, k, rr)}" fill="${c.url('air')}" opacity="${air.op[i]}" filter="${c.blur('air' + i, ww * 0.35 + 0.004, 'unit')}"/></g>`;
  });
  // A thick air glows round the whole limb, faint on the night side.
  if (air.ring) {
    d.push(`<linearGradient id="${c.u}ring" gradientUnits="userSpaceOnUse" x1="${f4(Math.cos(a))}" y1="${f4(Math.sin(a))}" x2="${f4(-Math.cos(a))}" y2="${f4(-Math.sin(a))}">${stops([[0, air.col], [0.55, air.col.replace(')', ' / 0.35)')], [1, air.col.replace(')', ` / ${air.ring[2] ?? 0.2})`)]])}</linearGradient>`);
    s += `<g transform="${S.T}"><circle r="${f4(1 + air.ring[0] / S.R)}" fill="none" stroke="${c.url('ring')}" stroke-width="${f4(c.lw(air.ring[1], 0.8) / S.R)}" opacity="${air.ring[3] ?? 0.7}"/></g>`;
  }
  if (w.front) s += w.front(c, S, r, L);
  return `<defs>${d.join('')}</defs>${s}`;
}

/* ---------- the worlds ---------- */
// Coarse coastlines for Earth, as lon, lat pairs.
const LAND = {
  africa: [-6, 35.8, -1, 35.2, 4, 36.9, 10, 37.2, 11, 33.5, 15, 32.3, 20, 30.8, 20, 32.4, 25, 31.8, 30, 31.3, 32.3, 31.2, 34.3, 31.3, 34.9, 29.5, 32.6, 29.9, 35, 24, 38.5, 18, 43.3, 12.6, 51.2, 11.8, 51, 10, 48, 4.5, 42, -1, 40, -5, 39.2, -10, 40.5, -15, 35.5, -22, 32.9, -26, 30.8, -29.8, 27.4, -33.6, 20, -34.8, 18.4, -34, 15.2, -27, 14.5, -23, 11.8, -17, 13.5, -10.5, 12.3, -6, 9.4, -0.8, 9.7, 3.8, 8.5, 4.5, 6, 4.3, 3.3, 6.4, 1.2, 6.1, -3, 5.1, -7.5, 4.4, -11.5, 6.9, -13.3, 9.4, -16.7, 12.5, -17.5, 14.7, -16.5, 19.5, -17, 21.3, -16, 23.7, -13.4, 27.5, -9.8, 31.5, -6, 35.8],
  madagascar: [49.3, -12, 50.5, -15.5, 47.2, -25, 44.1, -25, 43.4, -22, 44.4, -16.2, 47, -13.4],
  arabia: [34.9, 29.5, 36.6, 26, 39.2, 21.5, 42.8, 14, 45, 12.8, 52.2, 15.9, 55.3, 17.6, 57.8, 19.1, 59.8, 22.5, 56.4, 26.3, 51.6, 24.1, 51, 26.1, 50, 26.7, 48.1, 29.4, 48.4, 30.3, 48, 32.5, 45.5, 35.5, 44, 37.2, 40, 37, 36.2, 36.6, 35.9, 34.6, 35, 32.9, 34.3, 31.3],
  europe: [-9.5, 37, -8.8, 42, -9.3, 43.3, -1.8, 43.4, -1.2, 46.2, -4.6, 47.8, -1.6, 48.7, 1.6, 50.1, 4, 51.4, 5, 53.3, 8.6, 53.6, 8.2, 56.5, 10.3, 57.6, 10.6, 56.1, 12.2, 54.4, 14.5, 53.9, 19.5, 54.4, 21.2, 55.3, 21, 57.2, 23.8, 59.2, 29, 60, 34, 62, 40, 64.5, 44, 66, 60, 68, 70, 70, 70, 40, 54, 37, 49, 37.5, 48, 42, 41.6, 41.6, 36, 41.7, 31, 41.1, 29, 41, 28, 43.5, 29.7, 45.3, 33.5, 46, 36.5, 45.3, 38.5, 47.2, 34, 46.7, 31.5, 46.6, 28.6, 44.2, 28, 41.6, 26.3, 40.7, 26.5, 38.5, 28, 36.7, 36, 36.4, 36.2, 36.6, 34, 36.9, 28, 36.7, 26.3, 38.4, 26, 40.4, 22.9, 40.5, 23.5, 38, 22.6, 36.4, 21, 38.3, 19.5, 40, 19.5, 41.8, 15, 44.5, 13.6, 45.7, 12.3, 44.5, 14, 42.5, 16, 41.3, 18.5, 40.1, 17, 39, 16.6, 38.9, 15.6, 38, 15.7, 40, 12.5, 41.5, 10.5, 43, 8.8, 44.4, 6, 43.1, 3.2, 43.3, 3, 41.8, 0.5, 38.8, -2, 36.7, -5.6, 36, -6.3, 36.6],
  scandinavia: [5, 58, 5, 62, 10, 64, 15, 68, 20, 70, 28, 71, 31, 70, 29, 69, 26, 66, 22, 65.5, 25, 65, 21, 63, 17.5, 61, 19, 60, 16.5, 57.5, 12.7, 56, 11, 58.8, 8, 58],
  britain: [-5.7, 50, 1.4, 51.2, 1.7, 52.7, 0, 53.5, -1.5, 55, -2, 57.6, -3.3, 58.6, -5, 58.6, -6.2, 56.5, -5, 55, -3, 54, -4.5, 53.3, -3, 52, -5, 51.7],
  ireland: [-6, 52.2, -6, 54, -7.5, 55.2, -10, 54.2, -10, 51.6],
  iceland: [-24, 64, -22, 66.3, -15, 66.4, -13.5, 65, -18, 63.4, -22.5, 63.8],
  greenland: [-45, 60, -43, 60, -38, 65.5, -22, 70, -18, 76.5, -20, 80, -30, 83, -50, 82.5, -60, 80, -73, 78, -66, 76, -58, 75.5, -56, 72, -53, 69, -52, 66, -50, 63],
  namerica: [-81, 25.2, -80, 27, -81.3, 30.5, -79, 33.5, -76, 35.5, -76.3, 37.5, -74, 40.5, -70, 41.5, -70.5, 43, -66, 44.5, -64, 45.5, -61, 45.5, -60, 47, -64.5, 49, -59, 48.5, -55.5, 52, -61, 56, -64.5, 60.3, -70, 59, -78, 62.5, -82, 64, -95, 68, -110, 68, -125, 50, -125, 30, -110, 23, -105, 20, -100, 17, -95, 16, -92, 14.5, -88, 13.2, -86, 11, -83, 8.2, -80, 7.3, -78, 7, -77.5, 8.5, -81.5, 9, -83.6, 11, -83.3, 15, -88, 16, -87, 21.5, -90.5, 21, -91, 18.7, -94.5, 18.2, -96, 19, -97.5, 22, -97, 26, -97.5, 28, -94, 29.6, -89, 30.2, -84, 30, -82.5, 27.5],
  hudson: [-80, 52, -78, 57, -77, 61, -82, 64, -88, 64, -94, 61, -95, 58.8, -92, 57, -87, 55.3, -82, 53],
  cuba: [-85, 21.8, -80, 23, -74.2, 20.2, -77.5, 19.9, -82, 22.5],
  hispaniola: [-74.4, 19.9, -68.4, 18.6, -71.5, 17.6, -74.4, 18.3],
  samerica: [-77.3, 8.4, -75.5, 10.8, -71.5, 12.4, -71, 11, -68, 10.6, -64, 10.6, -61.5, 10.6, -60, 8.4, -57, 6, -52, 4.8, -50, 1.8, -48.5, -1, -44, -2.5, -40, -2.8, -37, -4.8, -35, -7, -35.2, -9, -37.3, -12.5, -39, -15.5, -39.6, -19, -41, -22, -44.5, -23.2, -48.5, -26, -48.8, -28.5, -51, -31, -53.5, -34, -58.4, -34.6, -57.3, -36.3, -57.7, -38.2, -62, -39, -62.3, -41, -65, -42.5, -64, -43, -65.5, -45, -67.5, -46.5, -66, -47.8, -69, -51.5, -68.4, -53, -71, -54, -74.5, -52, -75.5, -48, -74, -44, -73.5, -39, -72.5, -34, -71.5, -29, -70.3, -23, -70.3, -18.3, -75, -15.5, -79.5, -7.5, -81, -5, -80, -1, -80, 1, -79, 1.6, -77.5, 4, -77.4, 7],
};
const latlon = flat => { const o = []; for (let i = 0; i < flat.length; i += 2) o.push([flat[i + 1], flat[i]]); return o; };
// Fills a coarse coast in: points between each pair of vertices, so long edges curve with the sphere.
const dense = (pts, step = 2) => pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); return Array.from({ length: n }, (_, j) => [p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n]); });
const inside = (pts, lat, lon) => { let o = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ay, ax] = pts[i], [by, bx] = pts[j]; if ((ay > lat) !== (by > lat) && lon < (bx - ax) * (lat - ay) / (by - ay) + ax) o = !o; } return o; };

// Saturn's and Uranus's rings: the far half before the globe, the near half after it.
function rings(c, S, L, list, { shadow = true, op = 1 } = {}) {
  const si = Math.sin(S.lat0 * D), G = `translate(${f(S.cx)} ${f(S.cy)}) rotate(${f(S.roll)}) scale(1 ${f4(si)})`;
  const id = c.id('rh'), R = S.R;
  if (!c.defs.some(x => x.includes(`id="${id}b"`))) {
    c.defs.push(`<clipPath id="${id}b"><rect x="-200" y="-200" width="400" height="200"/></clipPath><clipPath id="${id}f"><rect x="-200" y="0" width="400" height="200"/></clipPath>`);
    const r0 = list[0][0] * R * 0.98, r1 = list.at(-1)[1] * R * 1.02;
    c.defs.push(`<clipPath id="${id}a"><path clip-rule="evenodd" d="M${f(-r1)} 0A${f(r1)} ${f(r1)} 0 1 0 ${f(r1)} 0A${f(r1)} ${f(r1)} 0 1 0 ${f(-r1)} 0ZM${f(-r0)} 0A${f(r0)} ${f(r0)} 0 1 0 ${f(r0)} 0A${f(r0)} ${f(r0)} 0 1 0 ${f(-r0)} 0Z"/></clipPath>`);
  }
  // The globe's shadow on the ring plane: a cylinder cut by the plane, on the side away from the light.
  const [X, Y, Z] = S.Lb(L), h = Math.hypot(X, Z), ux = X / h, uz = Z / h;
  let sh = '';
  if (shadow) {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = (-90 + 180 * i / 40) * D, q = R * Math.sin(t), p = -Math.min(R / Math.max(Math.abs(Y), 0.01), 3 * R) * Math.cos(t);
      pts.push(`${f(p * ux - q * uz)} ${f(p * uz + q * ux)}`);
    }
    sh = `<g clip-path="url(#${id}a)"><path d="M${pts.join('L')}Z" fill="${ok(0.03, 0.005, 260)}" opacity="0.88" filter="${c.blur('rsh', c.pick(0.6, 0.6, 0.5), 'ring')}"/></g>`;
  }
  const draw = half => {
    let o = '';
    for (const [a0, a1, col, o0, steps = 1] of list) {
      const n = Math.max(1, Math.round(c.pick(1, Math.min(steps, 6), steps)));
      for (let i = 0; i < n; i++) {
        const ra = a0 + (a1 - a0) * (i + 0.5) / n, wd = (a1 - a0) / n * R;
        const jit = steps > 1 ? 0.6 + 0.8 * ((Math.sin(ra * 431.7) + 1) / 2) : 1;
        o += `<circle r="${f(ra * R)}" fill="none" stroke="${col}" stroke-width="${f4(Math.max(wd * 1.05, c.lw(0, 0.5)))}" opacity="${f(Math.min(1, o0 * jit * op))}"/>`;
      }
    }
    return `<g transform="${G}" clip-path="url(#${id}${half})">${o}${sh}</g>`;
  };
  return { back: draw('b'), front: draw('f') };
}
// The rings' shadow on the globe: for each meridian, where the ray to the light crosses the ring plane.
function ringShadow(S, L, r1, r2) {
  const [X, Y, Z] = S.Lb(L), sg = Y > 0 ? -1 : 1, top = [], bot = [];
  for (let lon = S.lon0 - 96; lon <= S.lon0 + 96; lon += 3) {
    let inn = null, out = null;
    for (let la = 0; Math.abs(la) < 89.5; la += sg * 0.25) {
      const v = S.vec(la, lon), s = -v[1] / Y;
      if (s <= 0) continue;
      const rho = Math.hypot(v[0] + s * X, v[2] + s * Z);
      if (inn === null && rho >= r1) inn = la;
      if (rho >= r2) { out = la; break; }
    }
    if (inn === null) continue;
    top.push([inn, lon]); bot.unshift([out ?? sg * 89.5, lon]);
  }
  return S.poly([...top, ...bot]);
}


/* ---------- Signal Brut ---------- */
// Signal Brut (Tom, 2026-12-07: "brut is a complete redesign -- in line with the signal stim design style"):
// the flash box's language on objects. Flat white and one ink on the dark ground, hard edges, hairlines,
// hatching for shade, flat diamonds for spikes. No blur, no gradient, no glow.
const BRUT = new URLSearchParams(location.search).has('brut');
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
let BPK = 0;
// A lit body: flat white where lit, hatched through the dusk, a hairline round the night side.
// marks(S, w) cut the features out of the white in dark ink; night(S, w) draws on the dark side.
function bplanet(c, o) {
  const S = sphere(o), w = bw(c), id = `${c.u}bp${BPK++}`;
  const a = ((o.th ?? KEY.th) - (o.roll ?? 0)) * D, al = (o.al ?? KEY.al) * D;
  c.defs.push(`<clipPath id="${id}d">${S.disc()}</clipPath><clipPath id="${id}l"><path d="${litPath(a, al)}" transform="${S.T}"/></clipPath><clipPath id="${id}k"><path d="${litPath(a, Math.min(al + 0.45, 3.1))}" transform="${S.T}"/></clipPath>`);
  let s = (o.back ? o.back(S, w) : '') + S.disc(` fill="${BGD}"`) + `<g clip-path="url(#${id}d)">`;
  // The night side first, so the dusk and the lit side lie over it.
  if (o.night) s += o.night(S, w);
  s += `<g clip-path="url(#${id}k)"><rect width="128" height="128" fill="${BGD}"/><rect width="128" height="128" fill="${hatch(c, c.pick(3, 2.6, 2.1), o.th ?? KEY.th)}"/></g>`;
  s += `<g clip-path="url(#${id}l)"><rect width="128" height="128" fill="${o.lit ?? BW}"/>${o.marks ? o.marks(S, w) : ''}</g>`;
  s += '</g>' + S.disc(` fill="none" stroke="${BG2}" stroke-width="${f4(w.hair)}"`);
  return s + (o.front ? o.front(S, w) : '');
}
// An arc just off the limb, on the lit side: air, or a halo's edge.
const limbArc = (S, off, span, col, wd, th = KEY.th) => { const r = S.R + off, a0 = (th - span) * D, a1 = (th + span) * D; return '<g class="air">' + strk(`M${f(S.cx + r * Math.cos(a0))} ${f(S.cy + r * Math.sin(a0))}A${f(r)} ${f(r)} 0 0 1 ${f(S.cx + r * Math.cos(a1))} ${f(S.cy + r * Math.sin(a1))}`, col, wd) + '</g>'; };
// A star's face in brut: a flat white disc, its limb engraved in halftone, the corona as hairline rings, a flat flare line.
function bsun(c, o) {
  const { cx = 64, cy = 64, R } = o, w = bw(c), id = `${c.u}bs${BPK++}`;
  c.defs.push(`<clipPath id="${id}">${`<circle cx="${cx}" cy="${cy}" r="${R}"/>`}</clipPath>`);
  let s = '';
  for (let i = 0; i < (o.rings ?? 3); i++) s += `<circle cx="${cx}" cy="${cy}" r="${f(R * (1.18 + i * 0.2 + i * i * 0.04))}" fill="none" stroke="${i ? BG2 : BG1}" stroke-width="${f4(w.hair)}"${i === 2 ? ` stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(3, 3))}"` : ''}/>`;
  if (o.flare !== 0) s += strk(`M${f(cx - R * 2.2)} ${cy}L${f(cx + R * 2.2)} ${cy}`, BG1, w.hair);
  if (o.back) s += o.back(w);
  s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${o.face ?? BW}"/>`;
  s += `<g clip-path="url(#${id})">`;
  if (o.limb !== 0) s += `<path fill-rule="evenodd" d="M${cx - R} ${cy}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0ZM${f(cx - R * 0.8)} ${cy}a${f(R * 0.8)} ${f(R * 0.8)} 0 1 1 ${f(R * 1.6)} 0a${f(R * 0.8)} ${f(R * 0.8)} 0 1 1 ${f(-R * 1.6)} 0Z" fill="${halftone(c, c.pick(3, 2.4, 2), 0.55, BGD)}"/>`;
  if (o.marks) s += o.marks(w);
  s += '</g>';
  if (o.ink) s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${o.ink}" stroke-width="${f4(w.line)}"/>`;
  return s + (o.front ? o.front(w) : '');
}
// The pilot: one object of each kind, drawn in brut.
const BR = {
  // Triton: the pink south cap toward us left white, the green-grey cantaloupe ground in grey with dimples, dark plume fans all blown one way.
  triton: c => { const r = rng(55); return bplanet(c, { R: 46, lat0: -38, flat: 0.999,
    marks: (S, w) => { let s = `<rect width="128" height="128" fill="${BG1}"/>`;
      if (c.lod) for (let i = 0; i < c.pick(0, 24, 80); i++) { const la = -6 + r() * 50, lo = (r() - 0.5) * 170; if (S.mu(la, lo) > 0.15) s += strk(S.poly(S.cap(la, lo, 1.2 + r() * 1.2, 8, ragged(r, 1.4))), BG2, w.hair); }
      s += fillp(S.band(-90, -14, wobble(r, 4, [4, 9, 17, 29])), BW) + strk(S.line(Array.from({ length: 61 }, (_, k) => [-14 + wobble(r, 4, [4, 9, 17, 29])(-14, -90 + k * 3), -90 + k * 3])), ok(0.82, 0.06, 20), w.line);
      for (let i = 0; i < c.pick(4, 18, 50); i++) { const la = -20 - r() * 55, lo = (r() - 0.5) * 160; if (S.mu(la, lo) < 0.12) continue; const pts = S.walk(la, lo, 52 + (r() - 0.5) * 12, 3 + r() * 7, 6), a = S.P(...pts[0]), b = S.P(...pts.at(-1)); const nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny) || 1, wd = c.lw(0.6 + r() * 0.6, 0.8) / nl, m = [a[0] + (b[0] - a[0]) * 0.66, a[1] + (b[1] - a[1]) * 0.66]; s += fillp(`M${f(a[0])} ${f(a[1])}L${f(m[0] + nx * wd)} ${f(m[1] + ny * wd)}L${f(b[0])} ${f(b[1])}L${f(m[0] - nx * wd)} ${f(m[1] - ny * wd)}Z`, BGD); }
      return s; } }); },
  // KELT-9b: hotter than most stars. Its own heat as nested rings round the day side, its night side in hatch, a blue-white star's rim.
  kelt9b: c => { const S0 = { cx: 64, cy: 64, R: 40 }, w = bw(c); let rings = '';
    for (let k = 1; k <= c.pick(1, 3, 4); k++) rings += `<circle cx="64" cy="64" r="${f(40 + k * 5)}" fill="none" stroke="${k === 1 ? BW : BG1}" stroke-width="${f4(k === 1 ? w.line : w.hair)}"${k > 2 ? ` stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(3, 3))}"` : ''}/>`;
    return rings + bplanet(c, { R: 40, al: 80, marks: (S, w2) => [-30, -12, 8, 26].map(la => strk(S.line(Array.from({ length: 61 }, (_, k) => [la, -90 + k * 3])), BG1, w2.hair)).join(''),
      night: (S, w2) => S.disc(` fill="${hatch(c, c.pick(3, 2.4, 2), 45, ok(0.62, 0.18, 35))}"`) }) + limbArc(S0, 2, 70, ok(0.9, 0.06, 245), w.line); },
  // LTT 9779b: the mirror world. White, banded in hairlines, one hard glint as a flat four-point star with its flare line.
  ltt9779b: c => { const w = bw(c), al = KEY.al * D, th = KEY.th * D, H = [Math.sin(al) * Math.cos(th), Math.sin(al) * Math.sin(th), 1 + Math.cos(al)], hl = Math.hypot(...H), gx = 64 + 44 * H[0] / hl, gy = 64 + 44 * H[1] / hl;
    return bplanet(c, { R: 44, marks: (S, w2) => [-36, -20, -6, 10, 24, 40].map((la, i) => strk(S.line(Array.from({ length: 61 }, (_, k) => [la, -90 + k * 3])), i % 2 ? BG1 : BG2, w2.hair)).join('') })
      + `<circle cx="${f(gx)}" cy="${f(gy)}" r="${f(c.lw(9, 4))}" fill="${BGD}"/>` + strk(`M${f(gx - 36)} ${f(gy)}L${f(gx + 36)} ${f(gy)}`, BGD, w.line) + bstar(c, gx, gy, c.lw(8, 3.5), [0, 90], BW); },
  // WASP-12b: an egg pulled toward its star. The star's limb a white arc at the left, the stream a white curve onto it.
  wasp12b: c => { const w = bw(c), S0 = sphere({ cx: 84, cy: 64, R: 34, flat: 0.76 });
    const star = `<circle cx="-46" cy="64" r="64" fill="${BW}"/>` + [70, 76].map((rr, i) => `<circle cx="-46" cy="64" r="${rr}" fill="none" stroke="${i ? BG2 : BG1}" stroke-width="${f4(w.hair)}"/>`).join('') + `<circle cx="-46" cy="64" r="${f(64 * 0.82)}" fill="none" stroke="${BG1}" stroke-width="${f4(w.hair)}"/>`;
    const tip = 84 - 34 + 1;
    return star + strk(`M${tip} 64C${tip - 13} 64 ${tip - 17} 72 ${f(-46 + 64 * 0.92)} 87`, BW, w.line) + strk(`M${tip} 61.5C${tip - 12} 61 ${tip - 18} 70 ${f(-46 + 64 * 0.95)} 85`, BG1, w.hair)
      + bplanet(c, { cx: 84, cy: 64, R: 34, flat: 0.76, th: 180, al: 74, marks: (S, w2) => [-24, -8, 8, 24].map(la => strk(S.line(Array.from({ length: 61 }, (_, k) => [la, -90 + k * 3])), BG2, w2.hair)).join('') + fillp(S.poly(S.cap(0, -72, 14, 24)), ok(0.7, 0.16, 50)) }); },
  // Callisto: a dark face (grey), saturated with bright pocks left white, Valhalla's broken rings in white.
  callisto: c => { const r = rng(50); return bplanet(c, { R: 46, lat0: 4, lon0: -40,
    marks: (S, w) => { let s = `<rect width="128" height="128" fill="${BG2}"/>` + fillp(blot(S, r, 18, -66, 7, 1.2), BW);
      for (let k = 0; k < c.pick(2, 5, 8); k++) { const pts = S.cap(18, -66, 11 + k * 4.6 + r() * 1.5, 72, ragged(r, 0.5)); for (let j = 0; j < 72; j += 9) if (r() < 0.75) s += strk(S.line(pts.slice(j, j + 6 + Math.floor(r() * 4))), BW, k < 2 ? w.line : w.hair); }
      for (let i = 0; i < c.pick(8, 40, 150); i++) { const la = Math.asin(2 * r() - 1) / D, lo = -40 + (r() - 0.5) * 180; if (S.mu(la, lo) < 0.12) continue; const rad = 0.4 + r() ** 3 * 2; s += r() < 0.7 ? fillp(S.poly(S.cap(la, lo, rad, 8)), BW) : strk(S.poly(S.cap(la, lo, rad * 1.6, 12)), BW, w.hair); }
      return s; } }); },
  // Rhea: bright and crowded with craters as dark rings; Inktomi's splash cut as a white butterfly with dark rays.
  rhea: c => { const r = rng(51); return bplanet(c, { R: 46, lat0: 4, flat: 0.998,
    marks: (S, w) => { let s = '';
      for (let i = 0; i < c.pick(4, 30, 110); i++) { const la = Math.asin(2 * r() - 1) / D, lo = (r() - 0.5) * 180, rad = 0.8 + r() ** 3 * 8; if (S.mu(la, lo) < 0.14) continue; s += strk(S.poly(S.cap(la, lo, rad, 20)), BG2, rad > 4 ? w.line : w.hair); }
      s += strk(S.poly(S.cap(30, -40, 9, 30)), BGD, w.line) + strk(S.poly(S.cap(-40, 20, 7, 28)), BGD, w.line);
      s += fillp(S.poly(S.cap(-14, -26, 9, 40, b => 1 + 0.55 * Math.cos(2 * (b - 70) * D))), BG1) + fillp(S.poly(S.cap(-14, -26, 7, 40, b => 1 + 0.55 * Math.cos(2 * (b - 70) * D))), BW);
      for (let k = 0; k < c.pick(3, 8, 14); k++) s += strk(S.line(S.walk(-14, -26, k * (360 / c.pick(3, 8, 14)) + r() * 10, 14 + r() * 16, 6)), BG2, w.hair);
      return s + fillp(S.poly(S.cap(-14, -26, 1.8, 12)), BGD); } }); },
  // Dione: the trailing side, a shade darker (grey), the wisps as braided white cliffs, each with its dark face.
  dione: c => { const r = rng(52); return bplanet(c, { R: 46, lon0: 250, flat: 0.995,
    marks: (S, w) => { let s = `<rect width="128" height="128" fill="${BG1}"/>`, sh = '', wp = '';
      for (let i = 0; i < c.pick(2, 14, 40); i++) { const la = Math.asin(2 * r() - 1) / D, lo = 250 + (r() - 0.5) * 180, rad = 0.8 + r() ** 3 * 5; if (S.mu(la, lo) > 0.14) s += strk(S.poly(S.cap(la, lo, rad, 18)), BG2, w.hair); }
      for (let b = 0; b < c.pick(2, 5, 9); b++) { const la = 50 - r() * 100, lo = 175 + r() * 85, brg = 150 + r() * 40; for (let k = 0; k < c.pick(1, 2, 3); k++) { const p = S.dest(la, lo, brg + 90, k * (1.8 + r() * 2.4)), d = S.line(S.walk(p[0], p[1], brg + (r() - 0.5) * 14, 35 + r() * 55, 30, (r() - 0.5) * 1.2, i => Math.sin(i * 0.45 + k * 2) * 1.4)); sh += strk(d, BGD, w.hair); wp += strk(d, BW, k ? w.hair : w.line); } }
      return s + `<g transform="translate(1.2 0.9)">${sh}</g>` + wp; } }); },
  // Enceladus: brilliant white, blue tiger stripes at the south pole, the jets a hatched fan off the limb, every jet a hairline.
  enceladus: c => { const r = rng(53); return bplanet(c, { R: 33, cx: 66, cy: 50, lat0: -24, roll: 34, flat: 0.98,
    back: (S, w) => { const base = 90 + 34 + 8, bx = S.cx + S.R * Math.cos(base * D), by = S.cy + S.R * Math.sin(base * D), L = S.R * 1.05, h = 20 * D;
      const fan = `M${f(bx)} ${f(by)}L${f(bx + L * Math.cos(base * D - h))} ${f(by + L * Math.sin(base * D - h))}L${f(bx + L * Math.cos(base * D + h))} ${f(by + L * Math.sin(base * D + h))}Z`;
      let s = fillp(fan, hatch(c, c.pick(3, 2.6, 2.2), base + 90, BG1));
      for (let i = 0; i < c.pick(3, 7, 12); i++) { const b0 = base + (r() - 0.5) * 36, x = S.cx + S.R * 0.97 * Math.cos(b0 * D), y = S.cy + S.R * 0.97 * Math.sin(b0 * D), dir = b0 + (r() - 0.5) * 16, len = S.R * (0.45 + r() * 0.6); s += strk(`M${f(x)} ${f(y)}L${f(x + len * Math.cos(dir * D))} ${f(y + len * Math.sin(dir * D))}`, BW, i % 4 ? w.hair : w.line); }
      return s; },
    marks: (S, w) => { let s = '';
      for (let i = 0; i < c.pick(0, 10, 30); i++) { const la = 10 + r() * 70, lo = (r() - 0.5) * 160; if (S.mu(la, lo) > 0.15) s += strk(S.poly(S.cap(la, lo, 1 + r() * 3, 14)), BG1, w.hair); }
      for (let k = 0; k < 4; k++) { const p = S.dest(-90, 0, 60, -12 + k * 8); s += strk(S.line(S.walk(p[0], p[1], 150, 34, 14, 0.4)), ok(0.62, 0.12, 225), c.lw(2.4, 1.4)); }
      return s; } }); },
  // Titan: an orange haze world with no ground in sight; the haze as banded grey, the detached layer a white ring all round.
  titan: c => { const r = rng(54); return bplanet(c, { R: 43, lat0: 6,
    marks: (S, w) => fillp(S.band(50, 90, wobble(r, 3)), BG1) + fillp(S.band(36, 50, wobble(r, 3)), hatch(c, c.pick(3, 2.4, 2), 0, BG1)) + [-30, -10, 12].map(la => strk(S.line(Array.from({ length: 61 }, (_, k) => [la, -90 + k * 3])), BG1, w.hair)).join(''),
    front: (S, w) => `<circle cx="${S.cx}" cy="${S.cy}" r="${f(S.R + 3.5)}" fill="none" stroke="${BW}" stroke-width="${f4(w.line)}"/><circle cx="${S.cx}" cy="${S.cy}" r="${f(S.R + 6.5)}" fill="none" stroke="${ok(0.7, 0.1, 275)}" stroke-width="${f4(w.hair)}"/>` + limbArc(S, 1.5, 80, ok(0.78, 0.12, 65), w.line) }); },
  // Pluto: the heart left white, Cthulhu cut out dark beside it, Sputnik's cells as hairlines, blue haze as arcs off the limb.
  pluto: c => { const r = rng(45); return bplanet(c, { R: 45, lat0: 18, lon0: 206,
    marks: (S, w) => { const sp = dense([[42, 176], [40, 168], [32, 160], [20, 158], [8, 162], [-2, 168], [-10, 175], [-6, 182], [4, 186], [18, 188], [32, 186]], 2);
      // The heart as a true heart curve on the sphere, Tombaugh Regio, its west lobe Sputnik.
      const heart = Array.from({ length: 72 }, (_, i) => { const t = i / 72 * 2 * Math.PI, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t), q = -14 * D; return [16 + 1.5 * (x * Math.sin(q) + y * Math.cos(q)), 181 + 1.7 * (x * Math.cos(q) - y * Math.sin(q))]; });
      let s = `<rect width="128" height="128" fill="${BG1}"/>` + fillp(S.poly(heart), BW);
      s += fillp(S.poly(dense([[12, 160], [6, 150], [4, 138], [-2, 124], [-6, 108], [-10, 92], [-20, 76], [-30, 70], [-36, 84], [-32, 104], [-26, 122], [-22, 138], [-16, 150], [-8, 158], [2, 163]], 3)), BGD);
      s += fillp(S.poly(dense([[-6, 232], [0, 244], [-4, 262], [-14, 258], [-16, 240]], 3)), BGD) + fillp(S.band(60, 90, wobble(r, 3)), hatch(c, c.pick(3, 2.4, 2), 0, BGD));
      if (c.lod === 2) for (let i = 0; i < 40; i++) { const la = -4 + r() * 40, lo = 156 + r() * 24; if (inside(heart, la, lo) && lo < 179) s += strk(S.poly(S.cap(la, lo, 1.1 + r() * 0.8, 6, ragged(r, 1.4))), BG1, w.hair); }
      return s; },
    front: (S, w) => limbArc(S, 2, 74, ok(0.72, 0.1, 240), w.line) + limbArc(S, 4.5, 58, ok(0.72, 0.1, 240), w.hair) + limbArc(S, 7, 40, ok(0.72, 0.1, 240), w.hair) }); },
  // Phobos: a lump, grooves in parallel hairlines, Stickney a great ring at one end.
  phobos: c => { const r = rng(46); const spec = { R: 50, flat: 0.7, roll: -22,
    marks: (S, w) => { let s = `<rect width="128" height="128" fill="${BG1}"/>`;
      for (let i = 0; i < c.pick(0, 7, 14); i++) { const la = -30 + i * (60 / c.pick(1, 7, 14)); s += strk(S.line(Array.from({ length: 30 }, (_, k) => [la + Math.sin(k * 0.2 + i) * 1.5, -70 + k * 5])), BGD, w.hair); }
      for (let i = 0; i < c.pick(0, 8, 20); i++) { const la = (r() - 0.5) * 120, lo = (r() - 0.5) * 160; if (S.mu(la, lo) > 0.2) s += strk(S.poly(S.cap(la, lo, 1 + r() * 3, 14)), BGD, w.hair); }
      return s + fillp(S.poly(S.cap(4, -52, 18, 36)), BW) + strk(S.poly(S.cap(4, -52, 18, 36)), BGD, w.bold) + strk(S.poly(S.cap(4, -52, 10, 28)), BG2, w.hair); } };
    return bplanet(c, spec); },
  // Io: white sulphur, black calderas, Pele's ring in ink, a plume over the night limb drawn as a hatched dome.
  io: c => { const r = rng(47); return bplanet(c, { R: 44, cy: 68, lat0: 2, lon0: -30, flat: 0.995,
    marks: (S, w) => { let s = fillp(S.band(52, 90, wobble(r, 5)), BG1) + fillp(S.band(-90, -50, wobble(r, 5)), BG1);
      s += strk(S.poly(S.cap(-19, -55, 17, 48, ragged(r, 1.2))), ok(0.62, 0.18, 32), c.lw(3, 1.6)) + fillp(S.poly(S.cap(-19, -55, 1.8, 10)), BGD);
      s += strk(S.line(S.cap(13, -10, 4.5, 30).slice(0, 25)), BGD, c.lw(2.4, 1.4));
      for (let i = 0; i < c.pick(3, 14, 34); i++) { const la = (r() - 0.5) * 110, lo = -30 + (r() - 0.5) * 160; if (S.mu(la, lo) > 0.18) s += fillp(S.poly(S.cap(la, lo, 0.8 + r() * 2, 8, ragged(r, 2))), BGD); }
      return s; },
    night: (S, w) => [[-10, 18], [24, 26], [-30, 10], [5, 40]].map(([la, lo]) => { if (S.mu(la, lo) < 0.1 || S.dot(la, lo, S.Lb(KEY)) > -0.05) return ''; const [x, y] = S.P(la, lo), z = c.lw(1.6, 1.4); return `<rect x="${f(x - z / 2)}" y="${f(y - z / 2)}" width="${f(z)}" height="${f(z)}" fill="${ok(0.75, 0.18, 40)}" transform="rotate(45 ${f(x)} ${f(y)})"/>`; }).join(''),
    front: (S, w) => { const a = -56, x = S.cx + S.R * Math.cos(a * D), y = S.cy + S.R * Math.sin(a * D), h = S.R * 0.32, wd = S.R * 0.3;
      return `<g transform="translate(${f(x)} ${f(y)}) rotate(${a + 90})"><path d="M${f(-wd)} 0A${f(wd)} ${f(h)} 0 0 1 ${f(wd)} 0Z" fill="${hatch(c, c.pick(3, 2.2, 1.8), a + 90)}"/>${strk(`M${f(-wd)} 0A${f(wd)} ${f(h)} 0 0 1 ${f(wd)} 0`, BW, w.line)}</g>`; } }); },
  // Europa: white ice, the lineae as long dark cuts, doubled; chaos in grey; Pwyll a dark pit with its spokes.
  europa: c => { const r = rng(48); return bplanet(c, { R: 46,
    marks: (S, w) => { let s = '';
      for (let i = 0; i < c.pick(2, 5, 8); i++) s += fillp(blot(S, r, (r() - 0.5) * 80, (r() - 0.5) * 160, 5 + r() * 9, 1.8), BG1);
      for (let i = 0; i < c.pick(3, 7, 11); i++) { const d = S.line(S.walk((r() - 0.5) * 120, (r() - 0.5) * 180, r() * 180, 70 + r() * 110, 36, (r() - 0.5) * 0.6)); s += strk(d, i < 2 ? BGD : BG2, i < 2 ? w.line : w.hair) + (c.lod && i < 2 ? strk(d, BG2, w.hair, 1, ' transform="translate(1.6 1)"') : ''); }
      if (c.lod === 2) for (const [la, lo, b] of [[-38, -30, 80], [30, 20, 110]]) { let p = [la, lo]; for (let k = 0; k < 6; k++) { const pts = S.walk(p[0], p[1], b - 40, 9, 8, 10); s += strk(S.line(pts), BGD, w.hair); p = pts.at(-1); } }
      for (let k = 0; k < c.pick(0, 6, 10); k++) s += strk(S.line(S.walk(-25, -18, k * 36 + 8, 14, 6).slice(2)), BG1, w.hair);
      return s + fillp(S.poly(S.cap(-25, -18, 1.8, 12)), BGD); } }); },
  // Ganymede: old dark ground cut out, the pale grooved belts as parallel hairlines, frost at the poles in hatch, Osiris a pit with spokes.
  ganymede: c => { const r = rng(49); return bplanet(c, { R: 47, lat0: 6, lon0: 160, flat: 0.998,
    marks: (S, w) => { let s = '';
      for (let b = 0; b < c.pick(0, 5, 10); b++) { const la = (r() - 0.5) * 100, lo = 160 + (r() - 0.5) * 150, brg = r() * 180; for (let k = 0; k < c.pick(0, 3, 6); k++) { const p = S.dest(la, lo, brg + 90, k * 1.6); s += strk(S.line(S.walk(p[0], p[1], brg, 22 + r() * 16, 10, 0.4)), BG1, w.hair); } }
      s += [[38, 140, 20, 1.6], [22, 125, 12, 1.4], [-10, 190, 18, 1.6], [6, 205, 12, 1.4], [-38, 150, 12, 1.5], [50, 195, 10, 1.6]].map(([la, lo, rad, amp]) => fillp(blot(S, r, la, lo, rad, amp), BG2)).join('');
      if (c.lod === 2) for (let k = 0; k < 6; k++) s += strk(S.line(S.cap(70, 100, 32 + k * 3.2, 60).slice(30, 52)), BG1, w.hair);
      s += fillp(S.band(58, 90, wobble(r, 4)), hatch(c, c.pick(3, 2.4, 2), 0, BG1)) + fillp(S.band(-90, -58, wobble(r, 4)), hatch(c, c.pick(3, 2.4, 2), 0, BG1));
      for (let k = 0; k < c.pick(0, 7, 12); k++) s += strk(S.line(S.walk(-38, 166, k * 30 + 5, 26, 6)), BG2, w.hair);
      return s + fillp(S.poly(S.cap(-38, 166, 2, 12)), BGD); } }); },
  // Mercury: craters as dark rings in the white, a few fresh pits, the long cliff Discovery Rupes.
  mercury: c => { const r = rng(41); return bplanet(c, { R: 47, lat0: 6, lon0: 30,
    marks: (S, w) => { let s = [[32, 0, 15], [-18, 52, 12], [52, 40, 11]].map(([la, lo, rad]) => fillp(blot(S, r, la, lo, rad), BG1)).join('');
      for (let i = 0; i < c.pick(4, 22, 60); i++) { const la = Math.asin(2 * r() - 1) / D, lo = 30 + (r() - 0.5) * 180, rad = 1 + r() ** 3 * 7; if (S.mu(la, lo) < 0.15) continue; s += r() < 0.2 ? fillp(S.poly(S.cap(la, lo, rad * 0.5, 12)), BGD) : strk(S.poly(S.cap(la, lo, rad, 20)), BGD, rad > 4 ? w.line : w.hair); }
      const rupes = S.line(S.walk(-48, 30, 28, 80, 30, -0.5, i => Math.sin(i * 0.8) * 4));
      return s + strk(rupes, BGD, w.line) + strk(rupes, BG1, w.hair, 1, ' transform="translate(1.2 0.8)"'); } }); },
  // Venus: all cloud. The dark Y on its side in grey, streaks in hairlines, the thick air as three arcs off the limb.
  venus: c => { const r = rng(42); return bplanet(c, { R: 46,
    marks: (S, w) => strk(S.line(S.walk(-4, 70, 268, 120, 40, 0, i => Math.sin(i * 0.5) * 1.5)), BG1, c.lw(9, 3)) + strk(S.line(S.walk(4, 10, 300, 75, 30, -0.4)), BG1, c.lw(6, 2)) + strk(S.line(S.walk(-6, 10, 245, 75, 30, 0.4)), BG1, c.lw(6, 2))
      + Array.from({ length: c.pick(0, 5, 10) }, () => { const la = (r() - 0.5) * 110; return strk(S.line(S.walk(la, 90, 270 + (la > 0 ? 6 : -6), 150, 30, la > 0 ? -0.2 : 0.2)), BG2, w.hair); }).join(''),
    front: (S, w) => limbArc(S, 2.5, 80, BW, w.line) + limbArc(S, 5.5, 64, BW, w.hair) + limbArc(S, 8.5, 44, BG1, w.hair) + `<circle class="air" cx="${S.cx}" cy="${S.cy}" r="${f(S.R + 2.5)}" fill="none" stroke="${BG2}" stroke-width="${f4(w.hair)}" stroke-dasharray="${f(c.lw(1.5, 2))} ${f(c.lw(2.5, 3))}"/>` }); },
  // Mars: the dark albedo cut out, Valles Marineris a bold cut across, Tharsis as rings, the north cap outlined in hatch.
  mars: c => { const r = rng(43); return bplanet(c, { R: 46, lat0: 14, lon0: -52, flat: 0.994,
    marks: (S, w) => [[46, -28, 15, 1.6], [-25, -42, 15, 1.5], [-12, -24, 10, 1.4], [-14, -50, 7, 1.3], [-5, -8, 7, 1.4], [-26, -86, 5.5, 1], [-30, -64, 8, 1.6], [30, -10, 8, 1.5], [52, -60, 9, 1.6]].map(([la, lo, rad, amp]) => fillp(blot(S, r, la, lo, rad, amp), BG2)).join('')
      + strk(S.line([[-7, -102], [-8, -94], [-10, -86], [-11, -78], [-12, -70], [-13, -62], [-12, -54], [-9, -46], [-5, -40]]), BGD, c.lw(2.6, 1.6))
      + [[-9, -121, 3.6], [1, -113, 3.4], [11, -104, 3.6], [18.6, -134, 5.6]].map(([la, lo, rad]) => strk(S.poly(S.cap(la, lo, rad, 20)), BGD, w.line) + fillp(S.poly(S.cap(la, lo, rad * 0.3, 10)), BGD)).join('')
      + fillp(S.band(78, 90, wobble(r, 2.2)), hatch(c, c.pick(3, 2.2, 1.8), 0, BGD)) + strk(S.line(Array.from({ length: 61 }, (_, k) => [78, -160 + k * 3])), BGD, w.hair),
    front: (S, w) => limbArc(S, 2.5, 60, ok(0.7, 0.13, 42), w.line) }); },
  // Uranus: on its side; a pale collar round the pole, thin rings standing upright, the epsilon ring bold.
  uranus: c => { const R = 28.5, lat0 = 34, roll = -78, si = Math.sin(lat0 * D), w = bw(c), id = `${c.u}ur`;
    c.defs.push(`<clipPath id="${id}b"><rect x="-200" y="-200" width="400" height="200"/></clipPath><clipPath id="${id}f"><rect x="-200" y="0" width="400" height="200"/></clipPath>`);
    const lines = [1.64, 1.67, 1.7, 1.75, 1.78, 1.84, 1.86, 1.89].slice(0, c.pick(2, 5, 8)).map(k => `<circle r="${f(k * R)}" fill="none" stroke="${BG1}" stroke-width="${f4(w.hair)}" vector-effect="non-scaling-stroke"/>`).join('') + `<circle r="${f(2 * R)}" fill="none" stroke="${BW}" stroke-width="${f4(w.line)}" vector-effect="non-scaling-stroke"/>`;
    const half = h => `<g transform="translate(64 64) rotate(${roll}) scale(1 ${f4(si)})" clip-path="url(#${id}${h})">${lines}</g>`;
    return bplanet(c, { R, flat: 0.977, roll, lat0, back: () => half('b'), front: () => half('f'),
      marks: (S, w2) => fillp(S.band(40, 56), BG1) + strk(S.line(Array.from({ length: 61 }, (_, k) => [56, -90 + k * 3])), BGD, w2.hair) + strk(S.line(Array.from({ length: 61 }, (_, k) => [-20, -90 + k * 3])), BG1, w2.hair) }); },
  // Neptune: the Great Dark Spot cut out with its white cloud kept bright, a dark southern band, cirrus as hairlines.
  neptune: c => { const r = rng(44); return bplanet(c, { R: 46, lat0: -12, roll: -6, flat: 0.983,
    marks: (S, w) => { const oval = (k, la = -22) => S.poly(Array.from({ length: 36 }, (_, i) => { const t = i / 36 * 2 * Math.PI; return [la + 5 * k * Math.sin(t), -20 + 13 * k * Math.cos(t)]; }));
      return fillp(S.band(-62, -48, wobble(r, 1.5)), BG2) + fillp(S.band(-12, 8, wobble(r, 1.2)), BG1)
        + fillp(oval(1), BGD) + strk(oval(1.35), BGD, w.hair) + strk(S.line(Array.from({ length: 14 }, (_, i) => [-28 - Math.sin(i / 13 * Math.PI), -33 + i * 2])), BG2, w.line)
        + fillp(S.poly(S.cap(-54, 10, 3.4, 16)), BGD) + fillp(S.poly(S.cap(-42, -48, 2.2, 3)), BG2)
        + Array.from({ length: c.pick(0, 3, 6) }, () => strk(S.line(S.walk(22 + r() * 14, -70 + r() * 70, 90, 12 + r() * 14, 10)), BG1, w.hair)).join(''); },
    front: (S, w) => limbArc(S, 2.5, 60, BG1, w.hair) }); },
  earth: c => { const r = rng(11); return bplanet(c, { R: 46, lat0: 14, lon0: -24,
    marks: S => ['africa', 'madagascar', 'arabia', 'europe', 'scandinavia', 'britain', 'ireland', 'iceland', 'namerica', 'cuba', 'hispaniola', 'samerica', 'greenland'].map(k => fillp(S.poly(dense(latlon(LAND[k]))), BGD)).join('') + fillp(S.band(76, 90, wobble(r, 2)), BG1),
    night: (S, w) => { const Lb = S.Lb(KEY); let s = ''; for (const [la, lo, sp, n] of [[48, 8, 9, 40], [40.5, -74, 4, 20], [6.5, 1, 6, 16], [-23, -45, 4, 14], [29, 31.2, 1, 8], [37, 36, 4, 12]]) for (let i = 0; i < c.pick(0, n / 3, n); i++) { const la2 = la + (r() - 0.5) * sp * 2, lo2 = lo + (r() - 0.5) * sp * 2.6; if (S.dot(la2, lo2, Lb) > -0.03 || S.mu(la2, lo2) < 0.06) continue; const [x, y] = S.P(la2, lo2), z = c.lw(0.9, 1.2); s += `<rect x="${f(x - z / 2)}" y="${f(y - z / 2)}" width="${f(z)}" height="${f(z)}" fill="${ok(0.86, 0.14, 75)}"/>`; } return s; },
    front: (S, w) => limbArc(S, 3, 70, ok(0.74, 0.12, 240), w.line) + limbArc(S, 6.5, 46, ok(0.74, 0.12, 240), w.hair) }); },
  jupiter: c => { const r = rng(12); return bplanet(c, { R: 49, flat: 0.935, roll: -8, lat0: 3,
    marks: (S, w) => { const e = wobble(r, c.pick(0.3, 0.6, 0.9)); const oval = k => S.poly(Array.from({ length: 36 }, (_, i) => { const t = i / 36 * 2 * Math.PI; return [-22.5 + 5.6 * k * Math.sin(t), -24 + 12 * k * Math.cos(t)]; }));
      return [[35, 38.5, BG2], [23, 28, BG2], [7, 17.5, BGD], [-19.5, -7.5, BGD], [-31, -27, BG2], [-41, -38, BG2]].map(([a, b, col]) => fillp(S.band(a, b, e), col)).join('')
        + fillp(S.band(46, 90, e), hatch(c, c.pick(3, 2.4, 2), 0, BGD)) + fillp(S.band(-90, -46, e), hatch(c, c.pick(3, 2.4, 2), 0, BGD))
        + fillp(oval(1), ok(0.62, 0.17, 35)) + strk(oval(1.25), BGD, w.hair); } }); },
  saturn: c => { const R = 25.5, lat0 = 20, roll = 24, si = Math.sin(lat0 * D), w = bw(c), id = `${c.u}sr`;
    c.defs.push(`<clipPath id="${id}b"><rect x="-200" y="-200" width="400" height="200"/></clipPath><clipPath id="${id}f"><rect x="-200" y="0" width="400" height="200"/></clipPath>`);
    let lines = '';
    for (const [r0, r1, n, col] of [[1.24, 1.53, c.pick(1, 3, 5), BG1], [1.53, 1.95, c.pick(2, 5, 9), BW], [2.03, 2.21, c.pick(1, 3, 4), BW], [2.23, 2.27, 1, BW], [2.33, 2.33, 1, BG1]]) for (let i = 0; i < n; i++) lines += `<circle r="${f((r0 + (r1 - r0) * (n > 1 ? i / (n - 1) : 0.5)) * R)}" fill="none" stroke="${col}" stroke-width="${f4(i === 0 && col === BW ? w.line : w.hair)}" vector-effect="non-scaling-stroke"/>`;
    const half = h => `<g transform="translate(64 64) rotate(${roll}) scale(1 ${f4(si)})" clip-path="url(#${id}${h})">${lines}</g>`;
    return bplanet(c, { R, flat: 0.902, roll, lat0, back: () => half('b'), front: () => half('f'),
      marks: (S, w) => [-30, -16, -6, 8, 18, 34, 52, 66].map((la, i) => strk(S.line(Array.from({ length: 61 }, (_, k) => [la, S.lon0 - 90 + k * 3])), i === 2 || i === 4 ? BGD : BG1, i === 2 || i === 4 ? w.line : w.hair)).join('') }); },
  moon: c => { const r = rng(13), w = bw(c); const M = [[33, -16, 16], [28, 17, 9.5], [8, 30, 11], [17, 59, 7.5], [-8, 51, 10], [-15, 35, 5.5], [-21, -17, 10], [-24, -39, 6], [15, -50, 14], [30, -45, 10], [0, -55, 12], [-10, -45, 9], [13, 4, 4.5], [56, 0, 5]];
    return bplanet(c, { R: 47, lat0: -3, lon0: 4,
      marks: S => M.map(([la, lo, rad]) => fillp(blot(S, r, la, lo, rad, 1.3), BG1)).join('') + [[-43.3, -11.2, 2.4], [9.6, -20, 2.6], [-58, -14, 5.5], [51.6, -9.3, 2.4], [-5, -68.6, 3.2]].map(([la, lo, rad]) => strk(S.poly(S.cap(la, lo, rad, 24)), BGD, w.line)).join('') }); },
  tres2b: c => { const th = -132, x = 64 + 46.5 * Math.cos(th * D), y = 64 + 46.5 * Math.sin(th * D);
    return bplanet(c, { R: 44, th, al: 150, back: () => bstar(c, x, y, 34, [0, 90]), front: (S, w) => limbArc(S, 3, 42, ok(0.86, 0.12, 70), w.line, th) }); },
};

// Own colours (Tom, 2026-12-08: "do one in the full appropriate colour range"): a brut drawing in three tones of its object's
// own colour, from the toys' data: white to a light tone, the greys to a mid and a dark tone of the same hue.
const TONE = new URLSearchParams(location.search).has('tone');
const OWN = { mercury: 'oklch(0.74 0.02 70)', venus: 'oklch(0.9 0.05 90)', earth: 'oklch(0.74 0.1 240)', mars: 'oklch(0.7 0.13 42)', jupiter: 'oklch(0.82 0.09 60)', saturn: 'oklch(0.86 0.08 85)', uranus: 'oklch(0.85 0.06 205)', neptune: 'oklch(0.68 0.1 250)', pluto: 'oklch(0.8 0.05 60)', moon: 'oklch(0.86 0.01 90)', titan: 'oklch(0.8 0.1 70)', phobos: 'oklch(0.62 0.02 55)', io: 'oklch(0.86 0.1 95)', europa: 'oklch(0.92 0.03 80)', ganymede: 'oklch(0.76 0.025 75)', callisto: 'oklch(0.58 0.02 70)', rhea: 'oklch(0.86 0.01 90)', dione: 'oklch(0.88 0.01 90)', enceladus: 'oklch(0.97 0.01 220)', triton: 'oklch(0.86 0.03 20)', kelt9b: 'oklch(0.8 0.13 55)', tres2b: 'oklch(0.45 0.08 35)', ltt9779b: 'oklch(0.93 0.02 250)', wasp12b: 'oklch(0.62 0.14 42)' };
const toneOf = id => { const m = (OWN[id] ?? 'oklch(0.9 0 0)').match(/oklch\(([\d.]+) ([\d.]+) ([\d.]+)/), L = +m[1], C = Math.min(0.17, +m[2] * 1.35 + 0.02), H = +m[3]; return [ok(f(Math.min(0.95, Math.max(0.72, L + 0.06))), f4(C), H), ok(f(Math.max(0.46, L * 0.7)), f4(C * 0.9), H), ok(f(Math.max(0.3, L * 0.44)), f4(C * 0.75), H)]; };
const toned = (id, s) => { const [a, b, d] = toneOf(id); return s.replaceAll('"#fff"', `"${a}"`).replaceAll(BG1, b).replaceAll(BG2, d); };

/* ---------- the exports ---------- */
export const hasDrawing = (id: string) => id in BR;
// The toy shows no air arcs (Tom, 2026-12-08): the sheet's Air switch, held off.
const noAir = (s: string) => s.replace(/<g class="air">[\s\S]*?<\/g>/g, '').replace(/<circle class="air"[^>]*\/>/g, '');
/**
 * Returns a world's brut drawing as an SVG string on a 128 unit square, in its own colours.
 * size is the size it shows at, in CSS pixels: it picks the level of detail.
 * white keeps brut's own black and white, as the article's test shows it.
 */
export function drawing(id: string, size: number, cls = 'pl-glyph pl-draw', white = false) {
  const tone = (s: string) => white ? s : toned(id, s);
  const c = context(id, size), body = noAir(tone(BR[id](c)));
  return `<svg class="${cls}" viewBox="0 0 128 128" aria-hidden="true" focusable="false"><defs>${tone(c.defs.join(''))}</defs>${body}</svg>`;
}

/**
 * A tray tile's picture (Tom, 2026-12-08: "have the mono brut icons and upon hover they fill out with the colour"):
 * the drawing in black and white, with its own colours over it, which the flash brings in on hover and the pick holds.
 */
export const duo = (id: string, size: number) => `<span class="pl-duo">${drawing(id, size, 'pl-duo-w', true)}${drawing(id, size, 'pl-duo-c')}</span>`;
