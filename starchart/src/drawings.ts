// @ts-nocheck: ported from the preview sheet's JavaScript; its types are their own bean (stimming-0j7i).
// Star catalog: filmic drawings of the objects, one per object, for the tray and the bar (Tom, 2026-12-07: the standard icons).
// starchart/drawings-preview.html shows them at 320, 72 and 18 px; its drawing code is a copy of this file.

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
  return s;
}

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
// A teardrop: a star pulled toward a neighbour along dir.
const drop = (x, y, R, dir, k = 0.35, p = 4) => shapePath(Array.from({ length: 96 }, (_, i) => { const t = i / 96 * 2 * Math.PI, rr = R * (1 + k * Math.max(0, Math.cos(t)) ** p); return [x + rr * Math.cos(t + dir * D), y + rr * Math.sin(t + dir * D)]; }));
// A Cassini oval: two stars that share one skin.
const peanut = (x, y, a, b, rot = 0) => shapePath(Array.from({ length: 144 }, (_, i) => { const t = i / 144 * 2 * Math.PI, r2 = a * a * Math.cos(2 * t) + Math.sqrt(b ** 4 - a ** 4 * Math.sin(2 * t) ** 2), rr = Math.sqrt(Math.max(r2, 0)); return [x + rr * Math.cos(t + rot * D), y + rr * Math.sin(t + rot * D)]; }));
// A rounded square, for dust shells.
const squircle = (x, y, rx, ry, n, rot) => shapePath(Array.from({ length: 120 }, (_, i) => { const t = i / 120 * 2 * Math.PI, cs = Math.cos(t), sn = Math.sin(t), px = rx * Math.sign(cs) * Math.abs(cs) ** (2 / n), py = ry * Math.sign(sn) * Math.abs(sn) ** (2 / n), cr = Math.cos(rot * D), sr = Math.sin(rot * D); return [x + px * cr - py * sr, y + px * sr + py * cr]; }));
// A dipole field line, L across, on one side of the axis.
const dipole = (x, y, L, rot, side) => { const cr = Math.cos(rot * D), sr = Math.sin(rot * D); return 'M' + Array.from({ length: 40 }, (_, i) => { const th = 0.14 + (Math.PI - 0.28) * i / 39, rr = L * Math.sin(th) ** 2, px = side * rr * Math.sin(th), py = -rr * Math.cos(th); return `${f(x + px * cr - py * sr)} ${f(y + px * sr + py * cr)}`; }).join('L'); };

// A sunspot: a dark umbra in a paler penumbra, ragged at the edge.
const spot = (S, la, lo, rad, um = ok(0.2, 0.06, 40), pen = ok(0.42, 0.1, 50)) => S.mu(la, lo) < 0.05 ? '' : fillp(S.poly(S.cap(la, lo, rad * 1.9, 24, ragged(rng((la * 99 + lo) | 0), 1.2))), pen, 0.6) + fillp(S.poly(S.cap(la, lo, rad, 18, ragged(rng((lo * 77 + la) | 0), 1.5))), um, 0.9);

// A star's face: a white-hot core, granules, spots, a limb that darkens and reddens, a corona.
function starFace(c, o) {
  const cx = o.cx ?? 64, cy = o.cy ?? 64, R = o.R, h = o.h, ch = o.ch ?? 0.12, L = o.L ?? 0.8, k = uid(c);
  const S = sphere({ cx, cy, R, flat: o.flat ?? 1, roll: o.roll ?? 0, lat0: o.lat0 ?? 12, lon0: 0 });
  const mid = ok(L, ch, h), hot = ok(Math.min(0.995, L + 0.16), ch * 0.35, h), deep = ok(L * 0.42, Math.min(0.2, ch * 1.1), h - 8);
  const shape = o.shape ? x => `<path d="${o.shape}"${x}/>` : x => S.disc(x);
  c.defs.push(`<clipPath id="${k}c">${shape('')}</clipPath>`);
  let s = '';
  const cor = o.corona ?? 0.9;
  if (cor) {
    const rc = R * (1 + cor), a = o.coronaOp ?? 0.5;
    c.defs.push(`<radialGradient id="${k}co" gradientUnits="userSpaceOnUse" cx="${f(cx)}" cy="${f(cy)}" r="${f(rc)}">${stops([[0, fade(mid, a)], [f(R / rc), fade(mid, a * 0.8)], [f(R / rc + (1 - R / rc) * 0.3), fade(mid, a * 0.22)], [1, fade(mid, 0)]])}</radialGradient>`);
    s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rc)}" fill="url(#${k}co)"/>`;
  }
  if (o.back) s += o.back(S);
  s += shape(` fill="${mid}"`) + `<g clip-path="url(#${k}c)">`;
  c.defs.push(`<radialGradient id="${k}h" cx="${o.hx ?? 0.45}" cy="${o.hy ?? 0.43}" r="0.62">${stops([[0, hot], [0.45, fade(hot, 0.6)], [1, fade(hot, 0)]])}</radialGradient>`);
  s += shape(` fill="url(#${k}h)"`);
  // Granules: fine and quiet; a giant's few large cells are softened.
  const g = (o.gran ?? 0.35) * 0.6, fq = o.freq ?? 0.3;
  if (g && c.lod) {
    const [rr, gg, bb] = rgb(L * 0.38, ch, h - 10);
    c.defs.push(`<filter id="${k}g" filterUnits="userSpaceOnUse" x="0" y="0" width="128" height="128" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${fq}" numOctaves="3" seed="${PK * 13 % 997}"/><feGaussianBlur stdDeviation="${f(Math.min(1.6, 0.12 / fq))}"/><feColorMatrix values="0 0 0 0 ${rr}  0 0 0 0 ${gg}  0 0 0 0 ${bb}  2.6 0 0 0 -1.05"/></filter>`);
    s += `<rect width="128" height="128" filter="url(#${k}g)" opacity="${f(g)}"/>`;
  }
  if (o.spots) s += o.spots(S);
  // A fast spinner's equator runs cooler and dimmer than its poles.
  if (o.grav) {
    c.defs.push(`<linearGradient id="${k}gv" x1="0" y1="0" x2="0" y2="1">${stops([[0, fade(hot, 0.25)], [0.5, fade(deep, o.grav)], [1, fade(hot, 0.25)]])}</linearGradient>`);
    s += `<rect x="${f(cx - R)}" y="${f(cy - R * S.fl)}" width="${f(2 * R)}" height="${f(2 * R * S.fl)}" transform="rotate(${f(o.roll ?? 0)} ${f(cx)} ${f(cy)})" fill="url(#${k}gv)"/>`;
  }
  c.defs.push(`<radialGradient id="${k}l" cx="0.5" cy="0.5" r="0.5">${stops([[0, fade(deep, 0)], [0.55, fade(deep, 0.06)], [0.8, fade(deep, 0.32)], [0.93, fade(deep, 0.66)], [1, fade(deep, 0.92)]])}</radialGradient>`);
  s += shape(` fill="url(#${k}l)"`) + '</g>';
  if (o.over) s += o.over(S);
  if ((o.streak ?? 0.26) > 0) s += flare(c, cx, cy, R * (o.streakLen ?? 2.6), mid, o.streak ?? 0.26);
  return s;
}
// Prominences: loops of hot gas on the limb. Each is [angle, height, width].
const proms = (c, S, list, col) => `<g filter="${c.blur('prom', c.pick(0.6, 0.6, 0.65))}" opacity="0.75">` + list.map(([a, hgt, wd]) => {
  const o = [Math.cos(a * D), Math.sin(a * D)], e = (s2) => [S.cx + S.R * 0.98 * Math.cos((a + s2 * 6 * wd) * D), S.cy + S.R * 0.98 * Math.sin((a + s2 * 6 * wd) * D)];
  const [p1, p2] = [e(-1), e(1)], q = hgt * 1.5;
  const d = `M${f(p1[0])} ${f(p1[1])}C${f(p1[0] + o[0] * q)} ${f(p1[1] + o[1] * q)} ${f(p2[0] + o[0] * q)} ${f(p2[1] + o[1] * q)} ${f(p2[0])} ${f(p2[1])}`;
  return strk(d, col, c.lw(3 * wd, 1.4), 0.22) + strk(d, col, c.lw(0.9 * wd, 0.7), 0.6);
}).join('') + '</g>';
// Coronal streamers: long pale wisps off the limb.
const streamers = (c, r, S, col, n) => {
  let s = '';
  for (let i = 0; i < c.pick(0, n, n); i++) {
    const a = (r() * 360) * D, w = 0.22 + r() * 0.2, L = S.R * (1.7 + r() * 0.8), p = s2 => [S.cx + S.R * Math.cos(a + s2 * w), S.cy + S.R * Math.sin(a + s2 * w)], [p1, p2] = [p(-1), p(1)];
    s += fillp(`M${f(p1[0])} ${f(p1[1])}Q${f(S.cx + L * 0.7 * Math.cos(a - 0.05))} ${f(S.cy + L * 0.7 * Math.sin(a - 0.05))} ${f(S.cx + L * Math.cos(a))} ${f(S.cy + L * Math.sin(a))}Q${f(S.cx + L * 0.7 * Math.cos(a + 0.05))} ${f(S.cy + L * 0.7 * Math.sin(a + 0.05))} ${f(p2[0])} ${f(p2[1])}Z`, col, 0.07);
  }
  return `<g filter="${c.blur('strm', 3.6)}">${s}</g>`;
};

// A black hole: its shadow, the photon ring, the disc behind and in front, the far disc lensed over the top.
function hole(c, o) {
  const k = uid(c), { cx = 64, cy = 64, rs, ro, t = 0.2, roll = 0 } = o, ri = o.ri ?? rs * 1.6;
  const hot = o.hot ?? ok(0.98, 0.03, 88), warm = o.warm ?? ok(0.8, 0.13, 62), cool = o.cool ?? ok(0.52, 0.15, 40);
  c.defs.push(`<linearGradient id="${k}d" x1="0" y1="0" x2="1" y2="0">${stops(o.sym ? [[0, warm], [0.3, hot], [0.7, hot], [1, warm]] : [[0, hot], [0.35, warm], [1, cool]])}</linearGradient>`);
  c.defs.push(`<radialGradient id="${k}g">${stops([[0, fade(warm, 0.5)], [0.5, fade(warm, 0.16)], [1, fade(warm, 0)]])}</radialGradient>`);
  c.defs.push(`<clipPath id="${k}b"><rect x="-200" y="-200" width="400" height="200"/></clipPath><clipPath id="${k}f"><rect x="-200" y="0" width="400" height="200"/></clipPath>`);
  const ann = (r1, r2, ty) => `M${f(-r2)} 0A${f(r2)} ${f(r2 * ty)} 0 1 1 ${f(r2)} 0A${f(r2)} ${f(r2 * ty)} 0 1 1 ${f(-r2)} 0ZM${f(-r1)} 0A${f(r1)} ${f(r1 * ty)} 0 1 0 ${f(r1)} 0A${f(r1)} ${f(r1 * ty)} 0 1 0 ${f(-r1)} 0Z`;
  let st = '';
  const ns = c.pick(0, 4, 10);
  for (let i = 0; i < ns; i++) { const rr = ri + (ro - ri) * (i + 0.5) / ns; st += `<ellipse rx="${f(rr)}" ry="${f(rr * t)}" fill="none" stroke="${i % 2 ? ok(0.25, 0.08, 40) : hot}" stroke-width="${f(c.lw((ro - ri) / (ns * 1.6), 0.5))}" stroke-dasharray="${f(rr * 0.9)} ${f(rr * 0.35)} ${f(rr * 0.4)} ${f(rr * 0.5)}" stroke-dashoffset="${f(rr * i)}" opacity="0.25"/>`; }
  const disc = `<path d="${ann(ri, ro, t)}" fill="url(#${k}d)" fill-rule="evenodd"/>${st}`;
  const v = o.archV ?? 0.92, a1 = rs * 1.45, a2 = rs * 1.45 + (ro - ri) * (o.arch ?? 0.38);
  const b1 = rs * 1.12, b2 = rs * (1.12 + (o.under ?? 0.2));
  return `<g transform="translate(${f(cx)} ${f(cy)}) rotate(${f(roll)})">`
    + `<ellipse rx="${f(ro * 1.3)}" ry="${f(ro * Math.max(t * 1.6, 0.4))}" fill="url(#${k}g)"/>`
    + `<g clip-path="url(#${k}b)">${disc}</g>`
    + `<path d="M${f(-a2)} 0A${f(a2)} ${f(a2 * v)} 0 0 1 ${f(a2)} 0L${f(a1)} 0A${f(a1)} ${f(a1 * v)} 0 0 0 ${f(-a1)} 0Z" fill="url(#${k}d)" opacity="${o.lens ?? 0.95}" filter="${c.blur('ab' + k.slice(-4), c.lw(rs * 0.05, 0.5), 'ring')}"/>`
    + `<circle r="${f(rs)}" fill="${ok(0.02, 0.005, 280)}"/>`
    + `<circle r="${f(rs * 1.05)}" fill="none" stroke="${hot}" stroke-width="${f(c.lw(rs * 0.05, 0.8))}" opacity="0.9"/>`
    + `<path d="M${f(-b2)} 0A${f(b2)} ${f(b2 * v)} 0 0 0 ${f(b2)} 0L${f(b1)} 0A${f(b1)} ${f(b1 * v)} 0 0 1 ${f(-b1)} 0Z" fill="url(#${k}d)" opacity="${o.underOp ?? 0.7}"/>`
    + `<g clip-path="url(#${k}f)">${disc}</g></g>`;
}
// The ring the Event Horizon Telescope saw: brightest at peak, with bright knots.
function ehtRing(c, x, y, r, w, peak, knots = []) {
  let s = '';
  const n = 60;
  for (let i = 0; i < n; i++) {
    const a0 = i / n * 360, a1 = (i + 1.2) / n * 360, m = a0 + 180 / n;
    const b = Math.min(1, 0.3 + 0.7 * Math.max(0, Math.cos((m - peak) * D)) ** 1.4 + knots.reduce((q, kk) => q + 0.55 * Math.exp(-(((m - kk + 540) % 360 - 180) ** 2) / 260), 0));
    s += strk(`M${f(x + r * Math.cos(a0 * D))} ${f(y + r * Math.sin(a0 * D))}A${r} ${r} 0 0 1 ${f(x + r * Math.cos(a1 * D))} ${f(y + r * Math.sin(a1 * D))}`, ok(0.3 + 0.62 * b, 0.11 + 0.07 * b, 28 + 48 * b), w, 0.45 + 0.55 * b);
  }
  return `<g filter="${c.blur('eht' + PK++, w * 0.42)}">${s}</g>`;
}
// A body that shines by reflected or faint own light, drawn with the planet kit in its own context.
function body(c, spec) {
  const b = context(c.u + 'w' + PK++, c.size);
  const s = world(b, spec);
  c.defs.push(...b.defs);
  return s;
}

/* ---------- the objects ---------- */
const WARM = ok(0.92, 0.05, 80), BLUE = ok(0.9, 0.05, 245), RED = ok(0.7, 0.16, 32);
const O = {
  // Stars
  proxima: { note: 'A small red flare star: dark spots, and a flare breaking out on the limb.', draw: (c, r) => starFace(c, {
    R: 38, h: 32, ch: 0.18, L: 0.62, freq: c.pick(0.2, 0.28, 0.4), gran: 0.4, corona: 0.9, coronaOp: 0.45,
    back: S => proms(c, S, [[-155, 6, 0.9]], ok(0.62, 0.2, 25)),
    spots: S => `<g filter="${c.blur('spot', 0.4)}">` + [[30, -30, 8], [-22, 18, 6], [8, 42, 4], [-40, -12, 5]].map(([la, lo, rd]) => spot(S, la, lo, rd, ok(0.2, 0.08, 30), ok(0.4, 0.14, 32))).join('') + '</g>'
      + fillp(S.poly(S.cap(28, -52, 7, 24, ragged(r, 2))), ok(0.99, 0.03, 20), 0.85, ` filter="${c.blur('fl', 1.4)}"`),
    over: S => point(c, S.cx - S.R * 0.62, S.cy - S.R * 0.6, 1.6, ok(0.95, 0.05, 15), { glow: 9 }),
  }) },
  epseri: { note: 'An orange dwarf with spots, inside two thin belts of dust.', draw: (c, r) => {
    const belt = (half) => `<g transform="translate(64 64) rotate(-16)"><g clip-path="url(#${c.u}eb${half})">` + [[56, 7, 0.22], [56, 1.2, 0.35], [43, 4, 0.18]].map(([rr, w, op]) => `<ellipse rx="${rr}" ry="${f(rr * 0.24)}" fill="none" stroke="${ok(0.72, 0.06, 60)}" stroke-width="${f(c.lw(w, 0.7))}" opacity="${op}" filter="${c.blur('belt', c.lw(w * 0.25, 0.4), 'ring')}"/>`).join('') + '</g></g>';
    c.defs.push(`<clipPath id="${c.u}ebb"><rect x="-80" y="-80" width="160" height="80"/></clipPath><clipPath id="${c.u}ebf"><rect x="-80" y="0" width="160" height="80"/></clipPath>`);
    return belt('b') + starFace(c, { R: 30, h: 55, ch: 0.15, L: 0.74, freq: c.pick(0.2, 0.34, 0.5), gran: 0.4, corona: 0.7,
      spots: S => `<g filter="${c.blur('spot', 0.3)}">` + [[24, -20, 4], [-16, 10, 3], [30, 26, 2.4]].map(([la, lo, rd]) => spot(S, la, lo, rd)).join('') + '</g>' }) + belt('f');
  } },
  j1407: { note: 'A ring system ninety million km wide, crossing its star.', draw: (c, r) => {
    let s = starFace(c, { cx: 42, cy: 44, R: 27, h: 70, ch: 0.13, L: 0.84, corona: 1, coronaOp: 0.45, streak: 0.3 });
    const G = 'translate(80 80) rotate(-30) scale(1 0.5)';
    c.defs.push(`<clipPath id="${c.u}jst"><circle cx="42" cy="44" r="27"/></clipPath>`);
    let lit = '', dark = '';
    for (let rr = 7, i = 0; rr < 60; i++) {
      const w = 0.8 + r() * 3.5, gap = r() < 0.18 ? 2 + r() * 3 : 0.2;
      lit += `<circle r="${f(rr + w / 2)}" fill="none" stroke="${ok(0.6, 0.07, 60)}" stroke-width="${f(w)}" opacity="${f(0.1 + r() * 0.2)}"/>`;
      dark += `<circle r="${f(rr + w / 2)}" fill="none" stroke="${ok(0.12, 0.03, 50)}" stroke-width="${f(w)}" opacity="${f(0.35 + r() * 0.5)}"/>`;
      rr += w + gap;
    }
    s += `<g transform="${G}">${lit}</g><g clip-path="url(#${c.u}jst)"><g transform="${G}">${dark}</g></g>`;
    return s + `<circle cx="80" cy="80" r="${f(c.lw(2.4, 1.4))}" fill="${ok(0.08, 0.01, 40)}" stroke="${ok(0.8, 0.08, 70)}" stroke-width="${f(c.lw(0.3, 0.5))}"/>`;
  } },
  sun: { note: 'Our star: granules, a few spot groups, prominences and the corona\u2019s streamers.', draw: (c, r) => starFace(c, {
    R: 40, h: 78, ch: 0.14, L: 0.86, freq: c.pick(0.2, 0.34, 0.55), gran: 0.5, corona: 1.2, coronaOp: 0.4,
    back: S => streamers(c, r, S, ok(0.95, 0.04, 85), 6) + proms(c, S, [[-150, 5, 1], [-24, 3.5, 0.8], [160, 4, 0.7]], ok(0.64, 0.2, 30)),
    spots: S => `<g filter="${c.blur('spot', 0.25)}">` + [[16, -24, 2.4], [15, -17, 1.4], [19, -30, 1.1], [-12, 6, 2], [-14, 12, 1.2], [24, 34, 1.5]].map(([la, lo, rd]) => spot(S, la, lo, rd)).join('') + '</g>',
  }) },
  xxtri: { note: 'An orange giant with the largest starspots ever mapped.', draw: (c, r) => starFace(c, {
    R: 44, h: 50, ch: 0.15, L: 0.68, freq: c.pick(0.12, 0.18, 0.26), gran: 0.4, lat0: 24, corona: 0.6,
    spots: S => `<g filter="${c.blur('spot', c.pick(1.2, 1.3, 1.4))}" opacity="0.8">` + [[38, -18, 20], [64, 40, 12], [-22, 14, 9], [4, -46, 6]].map(([la, lo, rd]) => spot(S, la, lo, rd, ok(0.2, 0.06, 35), ok(0.4, 0.12, 42))).join('') + '</g>',
  }) },
  procyon: { note: 'A yellow-white star; its white dwarf partner, Procyon B, a spark beside it.', draw: (c, r) => starFace(c, { R: 38, cx: 58, cy: 58, h: 95, ch: 0.06, L: 0.92, freq: c.pick(0.2, 0.32, 0.5), gran: 0.3, corona: 0.9, coronaOp: 0.4 })
    + point(c, 106, 104, 1.3, BLUE, { spikes: 14, glow: 5 }) },
  przyb: { note: 'The strangest spectrum known: its light, split, is full of odd dark lines.', draw: (c, r) => {
    let s = starFace(c, { cy: 50, R: 32, h: 100, ch: 0.07, L: 0.9, freq: c.pick(0.2, 0.32, 0.5), gran: 0.25, corona: 0.8, coronaOp: 0.4,
      spots: S => `<g filter="${c.blur('pat', 1.2)}">` + [[30, -30, 12, 0], [-20, 20, 10, 1], [10, 50, 8, 0]].map(([la, lo, rd, k]) => fillp(blot(S, r, la, lo, rd, 1.4), k ? ok(0.98, 0.05, 140) : ok(0.7, 0.08, 60), 0.18)).join('') + '</g>' });
    const k = uid(c), x0 = 14, x1 = 114, y = 98, hgt = c.pick(10, 8, 7);
    c.defs.push(`<linearGradient id="${k}">${stops([290, 260, 225, 180, 140, 105, 75, 45, 25].map((hh, i) => [f(i / 8), ok(0.62, 0.11, hh)]))}</linearGradient><linearGradient id="${k}m">${stops([[0, '#000'], [0.12, '#fff'], [0.88, '#fff'], [1, '#000']])}</linearGradient><mask id="${k}k"><rect x="${x0}" y="${y}" width="${x1 - x0}" height="${hgt}" fill="url(#${k}m)"/></mask>`);
    let lines = '';
    for (let i = 0; i < c.pick(6, 26, 70); i++) { const x = x0 + (x1 - x0) * r(), w = c.lw(0.25 + r() ** 2 * 1.6, 0.6); lines += `<rect x="${f(x)}" y="${y}" width="${f(w)}" height="${hgt}" fill="${ok(0.08, 0.01, 260)}" opacity="${f(0.45 + r() * 0.5)}"/>`; }
    s += `<g mask="url(#${k}k)"><rect x="${x0}" y="${y}" width="${x1 - x0}" height="${hgt}" fill="url(#${k})" opacity="0.85"/>${lines}</g>`;
    return s;
  } },
  sirius: { note: 'The brightest star in our sky, its spikes long; Sirius B a speck beside it.', draw: (c, r) => spikes(c, 60, 60, 62, [0, 90], ok(0.95, 0.03, 245), 0.75, 0.7) + glow(c, 60, 60, 44, 44, ok(0.95, 0.03, 245), 0.35)
    + starFace(c, { cx: 60, cy: 60, R: 24, h: 245, ch: 0.03, L: 0.96, gran: 0.15, freq: 0.5, corona: 1, coronaOp: 0.6, streak: 0.4 })
    + point(c, 102, 96, 1.1, BLUE, { glow: 4 }) },
  fomalhaut: { note: 'A young white star off-centre in a wide, sharp-edged ring of dust.', draw: (c, r) => {
    const ring = `<g transform="translate(66 62) rotate(-22)"><path fill-rule="evenodd" fill="#fff" d="M-52 0A52 21 0 1 1 52 0A52 21 0 1 1 -52 0ZM-44 0A44 16.5 0 1 0 44 0A44 16.5 0 1 0 -44 0Z"/></g>`;
    return cloud(c, ring, [0.74, 0.05, 60], { freq: 0.09, gain: 3, bias: -0.85, soft: c.pick(1.2, 1, 0.8) })
      + `<ellipse cx="66" cy="62" rx="44" ry="16.5" transform="rotate(-22 66 62)" fill="none" stroke="${ok(0.85, 0.05, 65)}" stroke-width="${f(c.lw(0.5, 0.7))}" opacity="0.35"/>`
      + glow(c, 58, 66, 22, 22, ok(0.9, 0.04, 240), 0.35) + point(c, 58, 66, 2.6, ok(0.94, 0.03, 240), { spikes: 20, glow: 4, flare: 26 });
  } },
  s5hvs1: { note: 'Thrown out of the galaxy\u2019s centre at 1,755 km/s; a long wake trails behind.', draw: (c, r) => {
    const k = uid(c), x = 86, y = 46;
    c.defs.push(`<linearGradient id="${k}" x1="1" y1="0" x2="0" y2="1">${stops([[0, fade(BLUE, 0.55)], [1, fade(BLUE, 0)]])}</linearGradient>`);
    let s = fillp(`M${x + 8} ${y - 8}L6 118L${x - 8} ${y + 8}Z`, `url(#${k})`, 0.7, ` filter="${c.blur('wake', 3)}"`);
    for (let i = 0; i < c.pick(0, 3, 6); i++) { const o = (r() - 0.5) * 14; s += strk(`M${f(x - 10 + o)} ${f(y + 10 + o)}L${f(20 + o * 2)} ${f(108 + o * 2)}`, ok(0.9, 0.04, 245), c.lw(0.3, 0.5), 0.25); }
    s += strk(`M${x - 6} ${y - 22}Q${x + 22} ${y - 22} ${x + 22} ${y + 6}`, ok(0.85, 0.06, 245), c.lw(1.2, 0.8), 0.3, ` filter="${c.blur('bow', 1)}"`);
    return s + starFace(c, { cx: x, cy: y, R: 13, h: 245, ch: 0.05, L: 0.94, gran: 0, corona: 1.2, coronaOp: 0.6, streak: 0.4 }) + spikes(c, x, y, 30, HUBBLE, BLUE, 0.5, 0.5);
  } },
  vega: { note: 'A white star spun so fast it bulges; its equator runs darker than its poles.', draw: (c, r) => starFace(c, { R: 40, flat: 0.83, roll: -12, lat0: 0, h: 250, ch: 0.035, L: 0.95, gran: 0.12, freq: 0.5, grav: 0.35, corona: 0.8, coronaOp: 0.45, streak: 0.32 }) },
  regulus: { note: 'Spun almost to breaking: a third wider at the equator than pole to pole.', draw: (c, r) => starFace(c, { R: 42, flat: 0.75, roll: -20, lat0: 0, h: 245, ch: 0.08, L: 0.87, gran: 0.12, freq: 0.5, grav: 0.5, corona: 0.8, coronaOp: 0.45, streak: 0.32 }) },
  zetaoph: { note: 'A hot blue runaway; its wind piles up a glowing bow ahead of it.', draw: (c, r) => {
    const x = 78, y = 74, cres = `<g transform="translate(${x} ${y}) rotate(-135)"><path fill="#fff" d="M0 -48A48 48 0 0 1 0 48A30 48 0 0 0 0 -48Z"/></g>`;
    return cloud(c, cres, [0.6, 0.15, 28], { freq: 0.06, gain: 3.4, bias: -1, soft: 2.4 })
      + `<g transform="translate(${x} ${y}) rotate(-135)"><path d="M0 -44A44 44 0 0 1 0 44" fill="none" stroke="${ok(0.72, 0.14, 35)}" stroke-width="${f(c.lw(1.4, 0.9))}" opacity="0.4" filter="${c.blur('bowl', 1.2, 'ring')}"/></g>`
      + starFace(c, { cx: x, cy: y, R: 18, h: 275, ch: 0.15, L: 0.76, gran: 0.2, freq: 0.6, corona: 1.4, coronaOp: 0.55, streak: 0.4 });
  } },
  // Giants
  arcturus: { note: 'An old orange giant, twenty-five suns wide, its face in slow convection.', draw: (c, r) => starFace(c, { R: 48, h: 55, ch: 0.14, L: 0.72, freq: c.pick(0.08, 0.1, 0.13), gran: 0.9, corona: 0.5, streak: 0.22 }) },
  polaris: { note: 'The pole star, a pulsing supergiant; its close partner a spark at its side.', draw: (c, r) => [56, 49, 42].map((rr, i) => `<circle cx="60" cy="66" r="${rr}" fill="none" stroke="${ok(0.9, 0.07, 92)}" stroke-width="${f(c.lw(0.6, 0.6))}" opacity="${[0.08, 0.14, 0.22][i]}" filter="${c.blur('pul', 0.6)}"/>`).join('')
    + starFace(c, { cx: 60, cy: 66, R: 32, h: 92, ch: 0.08, L: 0.9, freq: c.pick(0.2, 0.24, 0.32), gran: 0.35, corona: 0.6 }) + point(c, 102, 30, 1, WARM, { glow: 5 }) },
  hubblev1: { note: 'The pulsing star in Andromeda that showed the galaxies lie beyond our own.', draw: (c, r) => glow(c, 64, 64, 90, 40, ok(0.75, 0.06, 70), 0.3, -30)
    + field(c, r, [0, 70, 380], { col: ok(0.9, 0.05, 75), big: 0.6, avoid: [[64, 64, 9]] })
    + [30, 23, 17].map((rr, i) => `<circle cx="64" cy="64" r="${rr}" fill="none" stroke="${ok(0.9, 0.08, 85)}" stroke-width="${f(c.lw(0.5, 0.6))}" opacity="${[0.12, 0.2, 0.3][i]}"/>`).join('')
    + starFace(c, { R: 9, h: 82, ch: 0.1, L: 0.9, gran: 0, corona: 1.4, coronaOp: 0.6, streak: 0.4 }) },
  rigel: { note: 'A blue supergiant, glaring; faint blue nebula hangs at the edge of the frame.', draw: (c, r) => cloud(c, `<ellipse cx="12" cy="98" rx="26" ry="40" transform="rotate(-25 12 98)" fill="#fff"/>`, [0.62, 0.08, 245], { freq: 0.04, gain: 3, bias: -1.05, soft: 6 })
    + spikes(c, 64, 60, 62, [0, 90], ok(0.92, 0.05, 240), 0.7, 0.7) + glow(c, 64, 60, 46, 46, ok(0.85, 0.07, 240), 0.35)
    + starFace(c, { cx: 64, cy: 60, R: 26, h: 240, ch: 0.08, L: 0.93, gran: 0.15, freq: 0.5, corona: 1, coronaOp: 0.55, streak: 0.38 }) + point(c, 104, 100, 1, BLUE, { glow: 5 }) },
  mira: { note: 'A red giant racing through space, trailing a tail thirteen light years long.', draw: (c, r) => cloud(c, `<path fill="#fff" d="M92 56C60 50 30 46 -6 54L-6 76C30 80 60 76 92 72Z"/>`, [0.8, 0.06, 240], { freq: "0.012 0.08", gain: 3.4, bias: -1.1, soft: 3 })
    + strk('M100 40Q118 64 100 88', ok(0.85, 0.06, 240), c.lw(2, 1), 0.35, ` filter="${c.blur('bow', 1.4)}"`)
    + starFace(c, { cx: 92, cy: 64, R: 15, h: 30, ch: 0.19, L: 0.64, gran: 0.3, freq: 0.5, corona: 1.1, coronaOp: 0.5, streak: 0.35 }) },
  betelgeuse: { note: 'A red supergiant, its face a few giant boiling cells; a plume of gas off one side.', draw: (c, r) => cloud(c, `<ellipse cx="22" cy="26" rx="26" ry="18" transform="rotate(30 22 26)" fill="#fff"/>`, [0.58, 0.15, 40], { freq: 0.06, gain: 3.2, bias: -1, soft: 4 })
    + starFace(c, { R: 50, h: 45, ch: 0.17, L: 0.66, freq: c.pick(0.05, 0.06, 0.07), gran: 1.2, corona: 0.45, streak: 0.22,
      spots: S => fillp(S.poly(S.cap(20, -30, 10, 30, ragged(r, 2))), ok(0.92, 0.1, 70), 0.35, ` filter="${c.blur('hot', 2.5)}"`) }) },
  rlep: { note: 'Hind\u2019s Crimson Star: a carbon star so sooty its light comes through blood red.', draw: (c, r) => starFace(c, { R: 42, h: 25, ch: 0.2, L: 0.5, freq: c.pick(0.08, 0.1, 0.14), gran: 0.9, corona: 0.9, coronaOp: 0.5, streak: 0.2 })
    + cloud(c, `<circle cx="64" cy="64" r="54" fill="#fff"/><circle cx="50" cy="46" r="26" fill="#000"/>`, [0.12, 0.03, 30], { freq: 0.05, gain: 3, bias: -0.8, soft: 6, op: 0.6 }) },
  tzo: { note: 'A Thorne\u2013\u017bytkow object: a red supergiant with a neutron star at its heart.', draw: (c, r) => {
    const k = uid(c);
    c.defs.push(`<radialGradient id="${k}" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="50">${stops([[0, '#fff'], [0.05, ok(0.92, 0.07, 250)], [0.1, ok(0.88, 0.1, 75)], [0.3, ok(0.74, 0.15, 55)], [0.55, ok(0.6, 0.16, 42)], [0.8, ok(0.48, 0.15, 35)], [1, ok(0.36, 0.13, 30)]])}</radialGradient>`);
    let s = starFace(c, { R: 50, h: 35, ch: 0.17, L: 0.56, freq: c.pick(0.07, 0.08, 0.1), gran: 0.9, corona: 0.4, streak: 0.18 });
    s += `<path d="M64 64L114 64A50 50 0 0 1 64 114Z" fill="url(#${k})"/>`;
    for (const rr of [10, 18, 28, 38]) if (c.lod) s += strk(`M${64 + rr} 64A${rr} ${rr} 0 0 1 64 ${64 + rr}`, ok(0.2, 0.06, 35), c.lw(0.4, 0.5), 0.35);
    s += strk('M114 64L64 64L64 114', ok(0.12, 0.03, 35), c.lw(0.7, 0.8), 0.6);
    return s + point(c, 64, 64, 1.4, BLUE, { spikes: c.pick(8, 14, 16), glow: 4 });
  } },
  vycma: { note: 'A red hypergiant buried in the arcs and knots of its own shed skin.', draw: (c, r) => {
    let shp = '<g fill="#fff">';
    for (let i = 0; i < 9; i++) shp += `<ellipse cx="${f(60 + (r() - 0.5) * 50)}" cy="${f(66 + (r() - 0.5) * 50)}" rx="${f(10 + r() * 16)}" ry="${f(6 + r() * 10)}" transform="rotate(${f(r() * 180)} 60 66)"/>`;
    shp += '</g>';
    let arcs = '';
    for (let i = 0; i < c.pick(0, 4, 7); i++) { const a = r() * 360, rr = 20 + r() * 26; arcs += strk(`M${f(60 + rr * Math.cos(a * D))} ${f(66 + rr * Math.sin(a * D))}A${f(rr)} ${f(rr)} 0 0 1 ${f(60 + rr * Math.cos((a + 50) * D))} ${f(66 + rr * Math.sin((a + 50) * D))}`, ok(0.72, 0.13, 45), c.lw(1.2, 0.8), 0.4); }
    return cloud(c, shp, [0.5, 0.13, 35], { freq: 0.05, gain: 3.4, bias: -0.95, soft: 5 }) + `<g filter="${c.blur('arcs', 1)}">${arcs}</g>`
      + cloud(c, `<circle cx="60" cy="66" r="26" fill="#fff"/>`, [0.75, 0.14, 55], { freq: 0.08, gain: 3.4, bias: -1.2, soft: 6 })
      + point(c, 58, 64, 2.6, ok(0.75, 0.16, 40), { glow: 7, flare: 30 });
  } },
  wohg64: { note: 'A dying supergiant inside an egg-shaped cocoon of its own dust.', draw: (c, r) => glow(c, 64, 64, 60, 50, ok(0.6, 0.1, 55), 0.25)
    + cloud(c, `<g transform="translate(64 64) rotate(32)"><path fill-rule="evenodd" fill="#fff" d="M-44 0A44 32 0 1 1 44 0A44 32 0 1 1 -44 0ZM-22 0A22 15 0 1 0 22 0A22 15 0 1 0 -22 0Z"/></g>`, [0.62, 0.12, 58], { freq: 0.07, gain: 3.4, bias: -0.9, soft: 3 })
    + starFace(c, { R: 11, h: 78, ch: 0.12, L: 0.84, gran: 0, corona: 1.6, coronaOp: 0.6, streak: 0.35 }) },
  st218: { note: 'Among the largest stars known: the biggest disc in the tray, dim and deep red.', draw: (c, r) => starFace(c, { R: 53, h: 28, ch: 0.16, L: 0.5, freq: c.pick(0.04, 0.05, 0.06), gran: 1.1, corona: 0.16, coronaOp: 0.55, streak: 0.18 }) },
  // Newborn and failed
  wise: { note: 'The coldest brown dwarf known: no star to light it, only its own faint heat.', draw: (c, r) => body(c, {
    key: 'wise', R: 44, lat0: 6, shade: 'glow', night: ok(0.05, 0.015, 20), ambient: 0.3, haze: 0,
    base: [ok(0.3, 0.06, 25), ok(0.24, 0.05, 22), ok(0.17, 0.04, 20)], rim: ok(0.7, 0.06, 30), rimOp: 0.35,
    air: { col: ok(0.5, 0.08, 25), w: [1.2], op: [0.2] },
    surf: (c2, S, rr) => { let s = ''; for (let i = 0; i < c2.pick(2, 6, 12); i++) { const la = (rr() - 0.5) * 120; s += fillp(S.band(la, la + 3 + rr() * 6, wobble(rr, 1.4)), rr() < 0.5 ? ok(0.4, 0.07, 30) : ok(0.12, 0.03, 20), 0.4); } return `<g filter="${c2.blur('band', 1)}">${s}</g>`; },
  }) },
  luhman: { note: 'The nearest brown dwarfs: a pair, their weather in bands and patches.', draw: (c, r) => {
    const bands = (c2, S, rr) => { let s = ''; for (let i = 0; i < c2.pick(2, 6, 12); i++) { const la = (rr() - 0.5) * 120; s += fillp(S.band(la, la + 2 + rr() * 6, wobble(rr, 1.6)), rr() < 0.5 ? ok(0.68, 0.11, 45) : ok(0.32, 0.08, 30), 0.4); } for (let i = 0; i < c2.pick(0, 3, 6); i++) s += fillp(blot(S, rr, (rr() - 0.5) * 80, (rr() - 0.5) * 120, 6 + rr() * 8, 1.5), ok(0.25, 0.06, 30), 0.4); return `<g filter="${c2.blur('band', 0.9)}">${s}</g>`; };
    const spec = (key, cx, cy, R) => ({ key, cx, cy, R, lat0: 8, shade: 'glow', night: ok(0.08, 0.03, 25), ambient: 0.35, haze: 0, base: [ok(0.56, 0.12, 42), ok(0.48, 0.11, 38), ok(0.36, 0.1, 32)], rim: ok(0.85, 0.08, 50), rimOp: 0.4, air: { col: ok(0.6, 0.1, 40), w: [1], op: [0.25] }, surf: bands });
    return body(c, spec('luhA', 46, 48, 32)) + body(c, spec('luhB', 96, 94, 22));
  } },
  ttauri: { note: 'A newborn star still inside its disc; jets and lit dust fan out above and below.', draw: (c, r) => {
    const up = `<path fill="#fff" d="M64 62C40 50 30 22 34 4L94 4C98 22 88 50 64 62Z"/>`, dn = `<path fill="#fff" d="M64 66C46 74 40 96 42 112L86 112C88 96 82 74 64 66Z"/>`;
    return cloud(c, up, [0.78, 0.1, 70], { freq: 0.05, gain: 3, bias: -0.8, soft: 4 }) + cloud(c, dn, [0.62, 0.09, 60], { freq: 0.06, gain: 3, bias: -1, soft: 4, op: 0.75 })
      + strk('M64 60L64 2', ok(0.9, 0.08, 30), c.lw(0.7, 0.8), 0.6, ` filter="${c.blur('jet', 0.5)}"`) + strk('M64 68L64 126', ok(0.85, 0.08, 30), c.lw(0.6, 0.7), 0.45, ` filter="${c.blur('jet', 0.5)}"`)
      + (c.lod ? [14, 26, 40].map(y => point(c, 64, y, 0.6, ok(0.85, 0.12, 30), { glow: 4 })).join('') : '')
      + glow(c, 64, 60, 26, 10, ok(0.9, 0.08, 75), 0.7)
      + `<ellipse cx="64" cy="64" rx="48" ry="6.5" fill="${ok(0.06, 0.01, 40)}" filter="${c.blur('lane', 1.2)}"/>`;
  } },
  // Pairs and winds
  betalyr: { note: 'A star pulled into a teardrop, pouring gas onto a partner hidden in a thick disc.', draw: (c, r) => {
    const shp = drop(38, 64, 24, 0, 0.42, 5);
    let s = starFace(c, { cx: 38, cy: 64, R: 24, shape: shp, h: 240, ch: 0.08, L: 0.9, gran: 0.15, freq: 0.5, corona: 0.8, coronaOp: 0.45, streak: 0.3 });
    s += strk('M72 64C80 64 84 70 92 70', ok(0.92, 0.06, 230), c.lw(2.4, 1.2), 0.55, ` filter="${c.blur('str', 1)}"`);
    s += strk('M98 52L98 10M98 76L98 118', ok(0.85, 0.06, 240), c.lw(1, 0.8), 0.35, ` filter="${c.blur('jet', 1.2)}"`);
    s += glow(c, 98, 64, 30, 14, ok(0.85, 0.06, 240), 0.5) + `<ellipse cx="98" cy="64" rx="24" ry="8" fill="${ok(0.55, 0.06, 60)}" opacity="0.85" filter="${c.blur('disc', 0.6)}"/>` + `<ellipse cx="98" cy="62.5" rx="22" ry="4" fill="${ok(0.8, 0.06, 70)}" opacity="0.5" filter="${c.blur('disc', 0.6)}"/>`;
    return s;
  } },
  vfts352: { note: 'Two blue stars so close they touch, sharing one skin.', draw: (c, r) => starFace(c, { R: 32, shape: peanut(64, 64, 22, 23.6, -8), h: 270, ch: 0.12, L: 0.84, gran: 0.15, freq: 0.5, corona: 0.9, coronaOp: 0.5, hx: 0.3, hy: 0.42, streak: 0.32 })
    + glow(c, 86, 61, 14, 14, ok(0.98, 0.03, 260), 0.5) + glow(c, 42, 67, 14, 14, ok(0.98, 0.03, 260), 0.5) },
  wr124: { note: 'A Wolf\u2013Rayet star blowing off clumps of gas, its glare split into six spikes.', draw: (c, r) => {
    let k = '';
    // Knots: elongated, pointing away from the star, as the wind combs them out.
    for (let i = 0; i < c.pick(10, 40, 110); i++) { const a = r() * 360, rr = 16 + r() * 34, sz = 0.8 + r() ** 2 * 3, x = 64 + rr * Math.cos(a * D), y = 64 + rr * Math.sin(a * D) * 0.9; k += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(c.lw(sz * 1.8, 1.4))}" ry="${f(c.lw(sz * 0.8, 1))}" transform="rotate(${f(a)} ${f(x)} ${f(y)})" fill="${r() < 0.6 ? ok(0.58, 0.15, 15) : ok(0.7, 0.12, 50)}" opacity="${f(0.2 + r() * 0.45)}"/>`; }
    return cloud(c, `<path fill-rule="evenodd" fill="#fff" d="M14 64A50 45 0 1 1 114 64A50 45 0 1 1 14 64ZM46 64A18 16 0 1 0 82 64A18 16 0 1 0 46 64Z"/>`, [0.5, 0.13, 15], { freq: 0.06, gain: 3, bias: -1.05, soft: 3 })
      + `<g filter="${c.blur('knot', c.pick(0.8, 1, 1.1))}">${k}</g>` + point(c, 64, 64, 2.4, ok(0.95, 0.04, 240), { spikes: 62, angs: JWST, glow: 6 });
  } },
  wr140: { note: 'Two stars whose winds collide every eight years, each pass leaving a shell of dust.', draw: (c, r) => {
    let s = '';
    const n = c.pick(4, 8, 12);
    for (let i = 0; i < n; i++) { const sz = 8 + i * (54 / n); s += strk(squircle(64, 64, sz, sz * 0.94, 3.4, 18), ok(0.62, 0.1, 55), c.lw(1.8 - i * 0.08, 0.8), 0.55 - i * 0.035, r() < 0.4 ? ` stroke-dasharray="${f(sz * 2)} ${f(sz * 0.5)}"` : ''); }
    return `<g filter="${c.blur('shell', c.pick(0.6, 0.6, 0.5))}">${s}</g>` + point(c, 64, 64, 2, ok(0.95, 0.04, 240), { spikes: 42, angs: JWST, glow: 6 });
  } },
  epsaur: { note: 'Every 27 years a vast dark disc slides across this star for two years.', draw: (c, r) => {
    const k = uid(c);
    c.defs.push(`<linearGradient id="${k}" x1="0" y1="0" x2="0" y2="1">${stops([[0, ok(0.08, 0.01, 40, 0.4)], [0.35, ok(0.06, 0.01, 40, 0.95)], [0.65, ok(0.06, 0.01, 40, 0.95)], [1, ok(0.08, 0.01, 40, 0.4)]])}</linearGradient>`);
    return starFace(c, { cx: 58, cy: 56, R: 38, h: 92, ch: 0.08, L: 0.9, freq: c.pick(0.2, 0.26, 0.36), gran: 0.3, corona: 0.8 })
      + `<g transform="rotate(-9 70 72)"><rect x="8" y="60" width="124" height="24" rx="12" fill="url(#${k})" filter="${c.blur('disc', 1.4)}"/><path d="M14 61Q70 57 130 61" fill="none" stroke="${ok(0.8, 0.08, 70)}" stroke-width="${f(c.lw(0.6, 0.7))}" opacity="0.45" filter="${c.blur('edge', 0.5)}"/></g>`;
  } },
  etacar: { note: 'Eta Carinae and the Homunculus: two lobes of gas from an eruption in the 1840s.', draw: (c, r) => {
    const lobes = `<g transform="translate(64 64) rotate(-50)" fill="#fff"><ellipse cx="0" cy="-27" rx="22" ry="28"/><ellipse cx="0" cy="27" rx="22" ry="28"/></g>`;
    let skirt = '';
    for (let i = 0; i < c.pick(0, 8, 18); i++) { const a = 40 + (r() - 0.5) * 30 + (r() < 0.5 ? 180 : 0), L = 20 + r() * 26; skirt += strk(`M${f(64 + 6 * Math.cos(a * D))} ${f(64 + 6 * Math.sin(a * D))}L${f(64 + L * Math.cos(a * D))} ${f(64 + L * Math.sin(a * D))}`, ok(0.8, 0.08, 60), c.lw(0.6, 0.6), 0.3); }
    return cloud(c, lobes, [0.62, 0.11, 55], { freq: 0.08, gain: 3.4, bias: -0.75, soft: 2.4 }) + cloud(c, lobes, [0.3, 0.08, 40], { freq: 0.12, gain: 3.4, bias: -1.4, soft: 2.4, op: 0.8 })
      + `<g filter="${c.blur('skirt', 0.6)}">${skirt}</g>` + point(c, 64, 64, 2.6, ok(0.95, 0.06, 70), { spikes: 34, angs: HUBBLE, glow: 5 });
  } },
  gaiabh1: { note: 'A sunlike star circling a black hole that eats nothing: dark, found by its pull.', draw: (c, r) => {
    let s = field(c, r, [0, 20, 70], { avoid: [[90, 84, 14]] });
    s += starFace(c, { cx: 38, cy: 46, R: 20, h: 82, ch: 0.13, L: 0.86, freq: 0.5, gran: 0.4, corona: 1, coronaOp: 0.45, streak: 0.3 });
    s += `<circle cx="90" cy="84" r="12" fill="none" stroke="${ok(0.9, 0.03, 240)}" stroke-width="${f(c.lw(0.5, 0.6))}" opacity="0.22"/>` + lensArc(c, 90, 84, 12, -150, -95, 2, ok(0.95, 0.03, 240), 0.7) + lensArc(c, 90, 84, 12, 30, 70, 1.6, ok(0.95, 0.03, 240), 0.5);
    return s + `<circle cx="90" cy="84" r="6.5" fill="${ok(0.02, 0.005, 280)}"/><circle cx="90" cy="84" r="6.9" fill="none" stroke="${ok(0.9, 0.04, 80)}" stroke-width="${f(c.lw(0.35, 0.6))}" opacity="0.6"/>`;
  } },
  // Dead stars
  magnetar: { note: 'A magnetar: a city-sized star whose twisted field once flared across the galaxy.', draw: (c, r) => {
    let s = '';
    for (const L of c.pick([34, 54], [24, 38, 54], [18, 26, 36, 46, 58])) for (const side of [-1, 1]) s += strk(dipole(64, 64, L, -18 + (side * 4), side), ok(0.72, 0.17, 320), c.lw(0.9, 0.8), 0.55 - L / 160);
    return `<circle cx="64" cy="64" r="56" fill="none" stroke="${ok(0.7, 0.14, 310)}" stroke-width="${f(c.lw(0.6, 0.6))}" opacity="0.15" filter="${c.blur('shock', 1.2)}"/><g filter="${c.blur('fld', 0.5)}">${s}</g>` + glow(c, 64, 64, 22, 22, ok(0.75, 0.15, 310), 0.5) + point(c, 64, 64, 2.6, ok(0.95, 0.06, 300), { glow: 5, spikes: 16 });
  } },
  neutron: { note: 'A pulsar: two beams from its magnetic poles sweep space like a lighthouse.', draw: (c, r) => {
    const k = uid(c), beam = (a) => { const L = 72, w = 10 * D; return `M64 64L${f(64 + L * Math.cos(a * D - w))} ${f(64 + L * Math.sin(a * D - w))}L${f(64 + L * Math.cos(a * D + w))} ${f(64 + L * Math.sin(a * D + w))}Z`; };
    c.defs.push(`<radialGradient id="${k}" gradientUnits="userSpaceOnUse" cx="64" cy="64" r="70">${stops([[0, ok(0.98, 0.03, 250, 0.95)], [0.3, ok(0.85, 0.1, 265, 0.45)], [1, ok(0.7, 0.12, 270, 0)]])}</radialGradient>`);
    let s = '';
    for (const L of c.pick([], [26], [20, 30])) for (const side of [-1, 1]) s += strk(dipole(64, 64, L, -30, side), ok(0.7, 0.12, 270), c.lw(0.5, 0.6), 0.3);
    return `<g filter="${c.blur('fld', 0.5)}">${s}</g><g filter="${c.blur('beam', c.pick(1, 1.2, 1.4))}">${fillp(beam(-120), `url(#${k})`)}${fillp(beam(60), `url(#${k})`)}</g>` + point(c, 64, 64, 2.2, ok(0.92, 0.08, 265), { glow: 6, spikes: 12 });
  } },
  crab: { note: 'The Crab: what a star left when it blew apart in 1054, a pulsar at its heart.', draw: (c, r) => {
    const shp = `<ellipse cx="64" cy="64" rx="52" ry="36" transform="rotate(-30 64 64)" fill="#fff"/>`;
    return cloud(c, shp, [0.66, 0.1, 245], { freq: 0.04, gain: 2.6, bias: -0.7, soft: 6, op: 0.75 })
      + cloud(c, shp, [0.64, 0.17, 35], { type: 'turbulence', freq: c.pick(0.05, 0.06, 0.07), oct: 4, gain: -6, bias: 1.15, soft: 3 })
      + point(c, 64, 64, 1.4, ok(0.95, 0.04, 240), { glow: 5 });
  } },
  siriusb: { note: 'Sirius B: a white dwarf the size of Earth, beside the glare of Sirius A.', draw: (c, r) => glow(c, 100, 30, 36, 36, ok(0.95, 0.03, 245), 0.45)
    + point(c, 100, 30, 2.8, ok(0.95, 0.03, 245), { glow: 7, spikes: 24, spW: 0.8 })
    + starFace(c, { cx: 52, cy: 74, R: 24, h: 225, ch: 0.05, L: 0.95, gran: 0, corona: 0.4, coronaOp: 0.5, streak: 0.25 }) },
  ring: { note: 'The Ring Nebula: a dying star\u2019s shed shells, a hot white dwarf at the centre.', draw: (c, r) => {
    const ann = `<g transform="translate(64 64) rotate(30)"><path fill-rule="evenodd" fill="#fff" d="M-48 0A48 40 0 1 1 48 0A48 40 0 1 1 -48 0ZM-26 0A26 21 0 1 0 26 0A26 21 0 1 0 -26 0Z"/></g>`;
    const inner = `<ellipse cx="64" cy="64" rx="30" ry="25" transform="rotate(30 64 64)" fill="#fff"/>`;
    let arcs = '';
    if (c.lod) for (let i = 0; i < c.pick(0, 3, 6); i++) arcs += `<ellipse cx="64" cy="64" rx="${52 + i * 2.2}" ry="${44 + i * 2}" transform="rotate(30 64 64)" fill="none" stroke="${ok(0.6, 0.12, 30)}" stroke-width="${f(c.lw(0.4, 0.5))}" opacity="${f(0.18 - i * 0.02)}" stroke-dasharray="${f(14 + r() * 20)} ${f(4 + r() * 8)}"/>`;
    return arcs + cloud(c, inner, [0.72, 0.09, 190], { freq: 0.06, gain: 2.6, bias: -0.6, soft: 4 }) + cloud(c, ann, [0.6, 0.15, 32], { freq: 0.07, gain: 3.2, bias: -0.8, soft: 2 })
      + point(c, 64, 64, 1, ok(0.96, 0.03, 220), { glow: 4 });
  } },
  // Black holes
  cygx1: { note: 'The first black hole found: it strips a blue supergiant into a hot disc.', draw: (c, r) => {
    let s = starFace(c, { cx: 32, cy: 58, R: 26, shape: drop(32, 58, 26, 8, 0.3, 4), h: 245, ch: 0.1, L: 0.9, gran: 0.15, freq: 0.5, corona: 0.8, coronaOp: 0.45, streak: 0.3 });
    s += strk('M62 62C74 66 82 70 92 70', ok(0.9, 0.08, 240), c.lw(2, 1), 0.5, ` filter="${c.blur('str', 1)}"`);
    s += strk('M98 60L104 12M98 76L92 120', ok(0.85, 0.08, 260), c.lw(0.8, 0.8), 0.4, ` filter="${c.blur('jet', 1)}"`);
    return s + hole(c, { cx: 98, cy: 68, rs: 4, ri: 6, ro: 22, t: 0.3, roll: -8, hot: ok(0.98, 0.03, 250), warm: ok(0.8, 0.1, 262), cool: ok(0.5, 0.13, 280), arch: 0.3 });
  } },
  sgra: { note: 'The black hole at our galaxy\u2019s centre, ringed by stars on tight, fast orbits.', draw: (c, r) => {
    let s = '';
    for (let i = 0; i < c.pick(2, 5, 8); i++) {
      const rx = 22 + r() * 36, e = 0.4 + r() * 0.5, ry = rx * Math.sqrt(1 - e * e), rot = r() * 180, fx = rx * e;
      const cx = 64 - fx * Math.cos(rot * D), cy = 64 - fx * Math.sin(rot * D);
      s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" transform="rotate(${f(rot)} ${f(cx)} ${f(cy)})" fill="none" stroke="${ok(0.85, 0.04, 240)}" stroke-width="${f(c.lw(0.35, 0.5))}" opacity="0.3"/>`;
      const t = r() * 2 * Math.PI, px = rx * Math.cos(t), py = ry * Math.sin(t);
      s += point(c, cx + px * Math.cos(rot * D) - py * Math.sin(rot * D), cy + px * Math.sin(rot * D) + py * Math.cos(rot * D), 0.7, BLUE, { glow: 4 });
    }
    return s + ehtRing(c, 64, 64, 13, c.lw(6, 2.6), 100, [30, 160, 270]);
  } },
  qso: { note: '3C 273, the first quasar: a point like a star, firing a jet across its galaxy.', draw: (c, r) => {
    let s = glow(c, 50, 50, 30, 22, ok(0.75, 0.05, 70), 0.3, 30) + field(c, r, [0, 10, 30], { avoid: [[50, 50, 16]] });
    const k = uid(c);
    c.defs.push(`<linearGradient id="${k}" gradientUnits="userSpaceOnUse" x1="50" y1="50" x2="116" y2="110">${stops([[0, ok(0.9, 0.06, 250, 0.1)], [0.4, ok(0.88, 0.06, 250, 0.7)], [0.85, ok(0.85, 0.07, 255, 0.45)], [1, ok(0.8, 0.07, 255, 0)]])}</linearGradient>`);
    s += strk('M54 54L116 110', `url(#${k})`, c.lw(1.6, 1.1), 1, ` filter="${c.blur('jet', 0.8)}"`);
    if (c.lod) for (const t of [0.42, 0.55, 0.68, 0.8]) s += `<circle cx="${f(54 + 62 * t)}" cy="${f(54 + 56 * t)}" r="${f(c.lw(1.4, 1))}" fill="${ok(0.92, 0.06, 250)}" opacity="0.6" filter="${c.blur('knot', 0.6)}"/>`;
    return s + point(c, 50, 50, 2.8, ok(0.92, 0.05, 255), { spikes: 50, glow: 6, flare: 40 });
  } },
  powehi: { note: 'P\u014dwehi, in M87: the first black hole ever pictured, a ring of fire.', draw: (c, r) => {
    let s = glow(c, 64, 64, 56, 56, ok(0.55, 0.15, 40), 0.35) + ehtRing(c, 64, 64, 28, c.lw(14, 3), 100);
    if (c.lod === 2) for (let i = 0; i < 16; i++) { const a = i * 22.5; s += strk(`M${f(64 + 22 * Math.cos(a * D))} ${f(64 + 22 * Math.sin(a * D))}Q${f(64 + 30 * Math.cos((a + 14) * D))} ${f(64 + 30 * Math.sin((a + 14) * D))} ${f(64 + 35 * Math.cos((a + 32) * D))} ${f(64 + 35 * Math.sin((a + 32) * D))}`, ok(0.95, 0.08, 80), 0.4, 0.25); }
    return s;
  } },
  gargantua: { note: 'Gargantua: a thin bright disc, its far side lensed up and over the shadow.', draw: (c, r) => field(c, r, [0, 16, 60], { avoid: [[64, 64, 30]] })
    + hole(c, { rs: 15, ri: 19, ro: 62, t: 0.06, roll: -4, sym: 1, hot: ok(0.99, 0.02, 88), warm: ok(0.86, 0.08, 75), arch: 0.32, archV: 0.98, under: 0.32, underOp: 0.85 }) },
  // Far and strange
  v838: { note: 'V838 Monocerotis: a flash in 2002 lit up shells of dust around it, ring by ring.', draw: (c, r) => {
    const sh = (r1, r2, rot) => `<g transform="translate(64 64) rotate(${rot})"><path fill-rule="evenodd" fill="#fff" d="M${-r2} 0A${r2} ${r2 * 0.9} 0 1 1 ${r2} 0A${r2} ${r2 * 0.9} 0 1 1 ${-r2} 0ZM${-r1} 0A${r1} ${r1 * 0.9} 0 1 0 ${r1} 0A${r1} ${r1 * 0.9} 0 1 0 ${-r1} 0Z"/></g>`;
    return cloud(c, sh(38, 60, 20), [0.48, 0.12, 35], { freq: 0.05, gain: 3.4, bias: -0.95, soft: 4 }) + cloud(c, sh(22, 40, -10), [0.66, 0.11, 55], { freq: 0.07, gain: 3.4, bias: -1, soft: 3 }) + cloud(c, sh(6, 24, 0), [0.8, 0.05, 230], { freq: 0.09, gain: 3.2, bias: -1.1, soft: 3 })
      + point(c, 64, 64, 2.2, ok(0.72, 0.17, 30), { spikes: 28, angs: HUBBLE, glow: 5 });
  } },
  quasi: { note: 'A quasi-star: a black hole growing inside a vast star of the young universe.', draw: (c, r) => starFace(c, { R: 50, h: 35, ch: 0.17, L: 0.52, freq: c.pick(0.06, 0.07, 0.09), gran: 1, corona: 1.1, coronaOp: 0.45, streak: 0.2 })
    // The core burns through the envelope; the hole at its heart is a soft dark knot, not a disc.
    + glow(c, 64, 64, 28, 28, ok(0.92, 0.08, 75), 0.75) + glow(c, 64, 64, 9, 9, ok(0.99, 0.03, 90), 0.9)
    + `<circle cx="64" cy="64" r="${f(c.lw(2.6, 1.4))}" fill="${ok(0.12, 0.04, 40)}" opacity="0.85" filter="${c.blur('core', c.lw(0.9, 0.5))}"/>` },
  earendel: { note: 'Earendel: one star, lensed by a cluster into view, nearly 13 billion years back.', draw: (c, r) => field(c, r, [0, 10, 40], {})
    + [[30, 100, 7, 5, 20], [94, 108, 9, 6, -30], [70, 122, 5, 4, 0]].map(([x, y, rx, ry, rot]) => galaxy(c, x, y, rx, ry, rot, ok(0.82, 0.08, 75), 0.8)).join('')
    + lensArc(c, 64, 150, 108, -122, -58, c.pick(10, 8, 6), ok(0.6, 0.12, 40), 0.85) + lensArc(c, 64, 150, 108, -110, -70, c.pick(4, 3, 2.4), ok(0.75, 0.1, 50), 0.6)
    + point(c, 64, 42, 1.6, ok(0.94, 0.04, 240), { spikes: 16, angs: JWST, glow: 6 }) },
  mothra: { note: 'Mothra: a pair of stars magnified thousands of times on a lensed arc.', draw: (c, r) => field(c, r, [0, 10, 40], {})
    + galaxy(c, 30, 98, 16, 11, -20, ok(0.85, 0.08, 78)) + galaxy(c, 58, 116, 7, 5, 10, ok(0.85, 0.08, 78), 0.7)
    + lensArc(c, 30, 140, 104, -92, -40, c.pick(9, 7, 5.5), ok(0.78, 0.11, 80), 0.8)
    + point(c, 84, 49, 1.2, ok(0.95, 0.06, 85), { glow: 6, spikes: 12, angs: JWST }) + point(c, 89, 53, 0.9, ok(0.95, 0.06, 85), { glow: 5 }) },
  uhz1: { note: 'UHZ1: a black hole already huge when the universe was young, seen in X-rays.', draw: (c, r) => field(c, r, [0, 8, 30], {})
    + [[20, 30, 9, 6, 30], [104, 26, 7, 5, -10], [100, 104, 11, 8, 40], [28, 100, 6, 4, -20]].map(([x, y, rx, ry, rot]) => galaxy(c, x, y, rx, ry, rot, ok(0.85, 0.08, 78), 0.7)).join('')
    + glow(c, 66, 62, 30, 30, ok(0.65, 0.16, 300), 0.4) + galaxy(c, 66, 62, 9, 6, 20, ok(0.6, 0.16, 20)) + point(c, 66, 62, 1.2, ok(0.85, 0.12, 300), { glow: 5 }) },
  momz14: { note: 'MoM-z14: the farthest galaxy confirmed, a red speck from 280 million years after the Big Bang.', draw: (c, r) => {
    let s = field(c, r, [0, 10, 30], {});
    for (let i = 0; i < c.pick(3, 12, 30); i++) { const x = 6 + r() * 116, y = 6 + r() * 116; if (Math.hypot(x - 64, y - 64) < 18) continue; s += galaxy(c, x, y, 1.5 + r() * 4, 1 + r() * 2.5, r() * 180, [ok(0.82, 0.08, 75), ok(0.75, 0.08, 240), ok(0.7, 0.12, 30)][i % 3], 0.5 + r() * 0.4); }
    s += glow(c, 64, 64, c.pick(30, 12, 10), c.pick(30, 12, 10), ok(0.55, 0.18, 25), c.pick(0.9, 0.65, 0.6)) + galaxy(c, 64, 64, c.pick(8, 2.6, 2.4), c.pick(7, 2.2, 2), 0, ok(0.6, 0.18, 25));
    const t = 13, g = 5;
    if (c.lod) s += [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => strk(`M${64 + sx * t} ${64 + sy * (t - g)}L${64 + sx * t} ${64 + sy * t}L${64 + sx * (t - g)} ${64 + sy * t}`, ok(0.85, 0.03, 240), c.lw(0.4, 0.6), 0.5)).join('');
    return s;
  } },
  eincross: { note: 'The Einstein Cross: one quasar, seen four times round the galaxy that bends its light.', draw: (c, r) => field(c, r, [0, 8, 24], {})
    + galaxy(c, 64, 64, 20, 12, 32, ok(0.85, 0.07, 78)) + galaxy(c, 64, 64, 7, 5, 32, ok(0.9, 0.06, 80))
    + `<circle cx="64" cy="64" r="21" fill="none" stroke="${ok(0.85, 0.05, 245)}" stroke-width="${f(c.lw(0.6, 0.6))}" opacity="0.12"/>`
    + [[64, 42, 1.5], [64, 86, 1.3], [43, 66, 1.4], [85, 62, 1.1]].map(([x, y, s]) => point(c, x, y, s, ok(0.92, 0.05, 245), { glow: 5, spikes: c.pick(8, 10, 12) })).join('') },
};

/* ---------- the exports ---------- */
export const hasDrawing = (id: string) => id in O;
// Every drawing fades out before its box edge, so any tile mask, round or square, never cuts a glow.
const edgeMask = c => `<filter id="${c.u}edgeb" filterUnits="userSpaceOnUse" x="-20" y="-20" width="168" height="168"><feGaussianBlur stdDeviation="4.5"/></filter><mask id="${c.u}edge" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect x="7" y="7" width="114" height="114" rx="22" fill="#fff" filter="url(#${c.u}edgeb)"/></mask>`;
/**
 * Returns an object's drawing as an SVG string on a 128 unit square.
 * size is the size it shows at, in CSS pixels: it picks the level of detail.
 */
export function drawing(id: string, size: number, cls = 'sl-glyph sl-draw') {
  const c = context(id, size), body = O[id].draw(c, rng(hash(id) + 3));
  return `<svg class="${cls}" viewBox="0 0 128 128" aria-hidden="true" focusable="false"><defs>${c.defs.join('')}${edgeMask(c)}</defs><g mask="url(#${c.u}edge)">${body}</g></svg>`;
}
