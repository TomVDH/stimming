// @ts-nocheck: ported from the preview sheet's JavaScript, as starchart/src/drawings.ts is; types follow with stimming-0j7i's.
// Planetarium: filmic drawings of the worlds, one per world, for the tray and the bar (bean stimming-fneg; Tom, 2026-12-07: "put the planetarium ones in as well").
// planetarium/icons-preview.html shows them at 320, 72 and 18 px; its drawing code is a copy of this file.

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

const W = {
  mercury: {
    R: 47, lat0: 6, lon0: 30, night: ok(0.075, 0.006, 60),
    base: [ok(0.66, 0.018, 70), ok(0.6, 0.02, 64), ok(0.52, 0.018, 58)],
    surf: (c, S, r) => mottle(c, 11, 0.075, 0.4, 0.22)
      + [[32, 0, 15], [-18, 52, 12], [52, 40, 11], [8, -35, 9]].map(([la, lo, rad]) => fillp(blot(S, r, la, lo, rad), ok(0.42, 0.02, 60), 0.22, ` filter="${c.blur('pl', 1)}"`)).join('')
      + craters(c, S, r, { n: [4, 34, 140], rmin: 0.6, rmax: 6, ejecta: 0.08 })
      + rays(c, S, r, 24, 2, { n: [4, 12, 24], len: 38, op: 0.36 })
      + rays(c, S, r, -28, -18, { n: [0, 6, 12], len: 22, op: 0.26 })
      + cliff(c, S.line(S.walk(-48, 30, 28, 80, 30, -0.5, i => Math.sin(i * 0.8) * 4)), 1.1, 0.5),
    note: 'Craters and bright rays; a long cliff runs across the lit face.',
  },
  venus: {
    R: 46, lat0: 0, lon0: 0, shade: 'air', night: ok(0.07, 0.012, 70), ambient: 0.02,
    base: [ok(0.9, 0.045, 88), ok(0.84, 0.06, 82), ok(0.72, 0.07, 72)],
    rim: ok(0.97, 0.04, 88), dusk: ok(0.6, 0.12, 50),
    air: { col: ok(0.93, 0.06, 85), w: [1.6, 3.6, 7], op: [0.6, 0.3, 0.12], ring: [1.4, 1.2, 0.35, 0.6] },
    surf: (c, S, r) => {
      const cloud = c.blur('cl', c.pick(1.6, 2, 2.2));
      let s = '';
      // The dark Y lies on its side: an equatorial band and two arms toward the west.
      s += strk(S.line(S.walk(-4, 70, 268, 120, 40, 0, i => Math.sin(i * 0.5) * 1.5)), ok(0.6, 0.06, 70), 10, 0.3, ` filter="${cloud}"`);
      s += strk(S.line(S.walk(4, 10, 300, 75, 30, -0.4)), ok(0.62, 0.06, 70), 8, 0.28, ` filter="${cloud}"`);
      s += strk(S.line(S.walk(-6, 10, 245, 75, 30, 0.4)), ok(0.62, 0.06, 70), 8, 0.28, ` filter="${cloud}"`);
      // Fine streaks: the clouds run round the world in four days.
      let st = '';
      for (let i = 0; i < c.pick(0, 6, 14); i++) {
        const la = (r() - 0.5) * 120;
        st += strk(S.line(S.walk(la, 90, 270 + (la > 0 ? 8 : -8) * r(), 120 + r() * 60, 30, (la > 0 ? -0.25 : 0.25) * r())), r() < 0.5 ? ok(0.97, 0.03, 90) : ok(0.62, 0.06, 65), c.lw(2 + r() * 3, 1.5), 0.08 + r() * 0.1);
      }
      s += `<g filter="${c.blur('st', 1.6)}">${st}</g>`;
      // The bright polar collars.
      s += fillp(S.band(58, 72, wobble(r, 2)), ok(0.97, 0.03, 90), 0.3, ` filter="${cloud}"`) + fillp(S.band(-72, -58, wobble(r, 2)), ok(0.97, 0.03, 90), 0.3, ` filter="${cloud}"`);
      return s;
    },
    note: 'All cloud: the dark Y on its side, and a thick, glowing limb.',
  },
  earth: {
    R: 46, lat0: 14, lon0: -24, flat: 0.997, shade: 'air', night: ok(0.06, 0.02, 255), ambient: 0.06,
    base: [ok(0.42, 0.1, 248), ok(0.36, 0.1, 252), ok(0.3, 0.09, 256)],
    rim: ok(0.9, 0.06, 235), dusk: ok(0.62, 0.14, 45),
    air: { col: ok(0.76, 0.1, 240), w: [1.2, 2.8, 5.5], op: [0.5, 0.22, 0.08], ring: [0.8, 0.7, 0.2, 0.3] },
    surf: (c, S, r, L) => {
      let s = '';
      const land = ['africa', 'madagascar', 'arabia', 'europe', 'scandinavia', 'britain', 'ireland', 'iceland', 'namerica', 'cuba', 'hispaniola', 'samerica'];
      const desert = ok(0.6, 0.06, 70), green = ok(0.42, 0.05, 135), ice = ok(0.93, 0.01, 230);
      s += `<g filter="${c.blur('coast', c.pick(0.5, 0.35, 0.25))}">` + land.map(k => fillp(S.poly(dense(latlon(LAND[k]))), desert)).join('');
      s += fillp(S.poly(dense(latlon(LAND.hudson))), ok(0.34, 0.1, 252));
      // Green where the rain falls: the Congo, the Amazon, the forests of the north.
      s += `<g filter="${c.blur('veg', 1.6)}">` + [[0, 22, 13], [7, -6, 8], [-6, -60, 16], [-18, -50, 9], [52, 12, 10], [58, 28, 10], [48, -80, 12], [38, -82, 7], [-24, 29, 6]].map(([la, lo, rad]) => fillp(blot(S, r, la, lo, rad, 1.4), green, 0.75)).join('') + '</g>';
      s += fillp(S.poly(dense(latlon(LAND.greenland))), ice, 0.95) + '</g>';
      s += fillp(S.band(72, 90, wobble(r, 3)), ice, 0.9, ` filter="${c.blur('cap', 1)}"`);
      // The glint of the sun on the sea.
      const H = [Math.sin(L.al * D) * Math.cos(L.th * D), Math.sin(L.al * D) * Math.sin(L.th * D), 1 + Math.cos(L.al * D)], hl = Math.hypot(...H);
      c.defs.push(`<radialGradient id="${c.u}gl">${stops([[0, ok(0.95, 0.04, 85, 0.55)], [0.4, ok(0.85, 0.05, 230, 0.18)], [1, ok(0.8, 0.05, 230, 0)]])}</radialGradient>`);
      s += `<circle cx="${f(S.cx + S.R * H[0] / hl)}" cy="${f(S.cy + S.R * H[1] / hl)}" r="${f(S.R * 0.32)}" fill="${c.url('gl')}"/>`;
      // Clouds: storm tracks in the middle latitudes, puffs along the equator, two cyclones.
      let cl = '';
      const n = c.pick(6, 30, 90);
      for (let i = 0; i < n; i++) {
        const band = r(), la = band < 0.35 ? 35 + r() * 25 : band < 0.7 ? -(35 + r() * 25) : (r() - 0.4) * 14;
        const lo = S.lon0 + (r() - 0.5) * 190, eq = band >= 0.7;
        const pts = S.walk(la, lo, eq ? 90 + (r() - 0.5) * 50 : 75 + (r() - 0.5) * 30, eq ? 3 + r() * 6 : 10 + r() * 28, 10, (r() - 0.5) * 3);
        cl += strk(S.line(pts), '#fff', c.lw((eq ? 1.6 : 0.6) + r() * 1.4, 0.9), 0.3 + r() * 0.45);
      }
      s += `<g filter="${c.blur('cl', c.pick(1.2, 0.75, 0.7))}">${cl}</g>`;
      // Cyclones: soft comma clouds, the arms thinning outward.
      let cy = '';
      if (c.lod) for (const [la, lo, dir] of [[54, -30, 1], [-46, -12, -1]]) {
        for (let k = 0; k < 3; k++) {
          const pts = Array.from({ length: 18 }, (_, i) => { const t = i / 17; return S.dest(la, lo, k * 120 + dir * t * 220, 1.5 + t * 10); });
          cy += strk(S.line(pts.slice(0, 10)), '#fff', c.lw(2.2, 1.2), 0.4) + strk(S.line(pts.slice(9)), '#fff', c.lw(1.2, 1), 0.25);
        }
      }
      s += `<g filter="${c.blur('cy', c.pick(1, 1, 1.1))}">${cy}</g>`;
      return s;
    },
    // City lights on the night side, warm and sparse.
    dark: (c, S, r, L) => {
      if (!c.lod) return '';
      const Lb = S.Lb(L), spots = [[40.5, -74, 4, 60], [42, -83, 5, 30], [48, 8, 9, 140], [52, -1.5, 2.5, 30], [41, 15, 5, 40], [6.5, 1, 6, 40], [29, 31.2, 1, 25], [24, 46, 5, 30], [-23, -45, 4, 40], [-34.6, -58.4, 1.6, 14], [-8, -36, 2, 14], [14, -17, 2, 8], [33, -7, 3, 14], [-26, 28, 2.5, 14], [37, 36, 4, 30]];
      let s = '';
      for (const [la, lo, sp, n] of spots) for (let i = 0; i < c.pick(0, n * 0.25, n); i++) {
        const p = [la + (r() - 0.5) * sp * 2 * r(), lo + (r() - 0.5) * sp * 2.6 * r()];
        const dk = S.dot(p[0], p[1], Lb), m = S.mu(p[0], p[1]);
        if (dk > -0.03 || m < 0.06) continue;
        const [x, y] = S.P(p[0], p[1]);
        s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(c.lw(0.22 + r() * 0.35, 0.45))}" fill="${ok(0.9, 0.12, 75)}" opacity="${f(Math.min(1, -dk * 4) * (0.5 + 0.5 * r()))}"/>`;
      }
      return `<g filter="${c.blur('city', 0.18)}">${s}</g>`;
    },
    note: 'The Atlantic in daylight, cloud over the storm tracks, city lights past the dusk line.',
  },
  mars: {
    R: 46, lat0: 14, lon0: -70, flat: 0.994, night: ok(0.07, 0.015, 40), shade: 'airless',
    base: [ok(0.66, 0.12, 48), ok(0.6, 0.125, 44), ok(0.52, 0.11, 40)],
    rim: ok(0.92, 0.06, 60), dusk: ok(0.55, 0.06, 240),
    air: { col: ok(0.82, 0.07, 60), w: [1.2, 2.8], op: [0.35, 0.12] },
    surf: (c, S, r) => {
      let s = mottle(c, 23, 0.07, 0.32, 0.16);
      const dark = ok(0.32, 0.06, 38), soft = ` filter="${c.blur('alb', c.pick(1.4, 1.2, 1.1))}"`;
      // The dark albedo: Acidalium, Erythraeum, Margaritifer, Aurorae, and the Eye at Solis Lacus.
      s += `<g opacity="0.78"${soft}>` + [[46, -28, 13, 1.6], [-25, -42, 13, 1.5], [-12, -24, 8, 1.4], [-14, -50, 6, 1.3], [-5, -8, 6, 1.4], [-26, -86, 4.5, 1], [-30, -64, 6, 1.6], [30, -10, 7, 1.5]].map(([la, lo, rad, amp]) => fillp(blot(S, r, la, lo, rad, amp), dark)).join('') + '</g>';
      // Argyre, a pale basin.
      s += fillp(S.poly(S.cap(-50, -43, 7, 24)), ok(0.8, 0.06, 60), 0.28, soft);
      s += craters(c, S, r, { n: [0, 14, 60], rmin: 0.6, rmax: 4, latMax: 10 });
      // Tharsis: three shield volcanoes in a row, Olympus Mons to the north west.
      if (c.lod) for (const [la, lo, rad] of [[-9, -121, 3.6], [1, -113, 3.4], [11, -104, 3.6], [18.6, -134, 5.6]]) {
        s += fillp(S.poly(S.cap(la, lo, rad * 1.6, 24)), ok(0.7, 0.09, 50), 0.22, ` filter="${c.blur('volc', 0.8)}"`) + crater(c, S, la, lo, rad * 0.3);
      }
      // Valles Marineris: a canyon a fifth of the way round the world.
      // A wide dark trough, parallel chasms inside it, the lit north wall.
      const VM = [[-7, -102], [-8, -94], [-10, -86], [-11, -78], [-12, -70], [-13, -62], [-12, -54], [-9, -46], [-5, -40]];
      const off = dl => S.line(VM.map(([la, lo]) => [la + dl, lo]));
      s += strk(off(0), ok(0.3, 0.06, 36), c.lw(3.4, 1.6), 0.6, ` filter="${c.blur('vm', c.pick(0.8, 0.9, 1))}"`);
      if (c.lod) s += `<g filter="${c.blur('vmc', 0.3)}">` + strk(off(-0.8), ok(0.18, 0.04, 36), c.lw(0.6, 0.6), 0.7) + strk(off(0.9), ok(0.2, 0.04, 36), c.lw(0.5, 0.5), 0.6) + strk(off(2.2), ok(0.9, 0.04, 60), c.lw(0.45, 0.5), 0.5) + strk(S.line([[-3.5, -92], [-4.5, -84], [-5.5, -76]]), ok(0.2, 0.04, 36), c.lw(0.45, 0.5), 0.5) + '</g>';
      // Morning cloud on the volcanoes' west flanks.
      if (c.lod === 2) s += [[-9, -128], [2, -120], [12, -112], [19, -142]].map(([la, lo]) => strk(S.line(S.walk(la, lo, 330, 9, 6, 3)), ok(0.97, 0.02, 230), 1.6, 0.4, ` filter="${c.blur('wisp', 0.8)}"`)).join('');
      // The north polar cap.
      s += fillp(S.band(79, 90, wobble(r, 2.2)), ok(0.9, 0.02, 80), 0.8, ` filter="${c.blur('cap', c.pick(0.8, 0.7, 0.6))}"`);
      s += fillp(S.band(72, 80, wobble(r, 3)), ok(0.84, 0.04, 70), 0.25, ` filter="${c.blur('cap', 0.6)}"`);
      return s;
    },
    note: 'Valles Marineris across the middle, the Tharsis volcanoes and the north cap.',
  },
  jupiter: {
    R: 49, lat0: 3, lon0: 0, flat: 0.935, roll: -8, shade: 'giant', night: ok(0.07, 0.012, 50), ambient: 0.03,
    base: [ok(0.88, 0.045, 82), ok(0.85, 0.05, 78), ok(0.76, 0.05, 70)],
    rim: ok(0.95, 0.04, 80), rimOp: 0.4,
    air: { col: ok(0.85, 0.05, 75), w: [1.2, 2.6], op: [0.25, 0.08] },
    surf: (c, S, r) => {
      const belt = ok(0.6, 0.09, 50), rust = ok(0.55, 0.1, 42), blue = ok(0.55, 0.03, 245);
      const edge = wobble(r, c.pick(0.4, 0.8, 1.1));
      const soft = ` filter="${c.blur('band', c.pick(0.9, 0.7, 0.5))}"`;
      let s = `<g${soft}>`;
      s += fillp(S.band(46, 90, edge), blue, 0.55) + fillp(S.band(-90, -46, edge), blue, 0.55);
      for (const [a0, a1, col, o] of [[35, 38.5, belt, 0.4], [23, 28, belt, 0.6], [7, 17.5, rust, 0.85], [-19.5, -7.5, rust, 0.8], [-31, -27, belt, 0.55], [-41, -38, belt, 0.35], [0, 7, ok(0.72, 0.08, 62), 0.22]]) s += fillp(S.band(a0, a1, edge), col, o);
      // The rift in the south belt, and the north belt's darker south edge.
      s += fillp(S.band(-15, -12, wobble(r, 1.4)), ok(0.86, 0.05, 75), 0.45) + fillp(S.band(7, 10, wobble(r, 0.8)), ok(0.42, 0.08, 40), 0.5);
      s += '</g>';
      // Fine streaks along the bands.
      for (let i = 0; i < c.pick(0, 10, 48); i++) {
        const la = (r() - 0.5) * 100, wb = wobble(r, 0.4);
        const pts = Array.from({ length: 50 }, (_, k) => { const lo = S.lon0 - 95 + k * 4; return [la + wb(la, lo), lo]; });
        s += strk(S.line(pts), r() < 0.5 ? ok(0.95, 0.03, 85) : ok(0.45, 0.08, 45), c.lw(0.3 + r() * 0.5, 0.5), 0.12 + r() * 0.16);
      }
      // Festoons: blue-grey plumes off the north belt into the zone.
      for (let i = 0; i < c.pick(0, 4, 8); i++) s += strk(S.line(S.walk(7.5, S.lon0 - 70 + i * 140 / 8 + r() * 6, 235, 9, 8, -4)), ok(0.4, 0.04, 245), c.lw(1.1, 0.8), 0.45, ` filter="${c.blur('fest', 0.4)}"`);
      // White ovals in the south.
      for (const [la, lo, rr] of [[-33, -38, 2.4], [-33, 30, 2], [-40, -5, 1.4], [-40, 18, 1.3], [-40, 52, 1.3], [24.5, 40, 1.1]]) if (c.lod || rr > 2) s += fillp(S.poly(S.cap(la, lo, rr, 18)), ok(0.97, 0.02, 85), 0.8);
      // The Great Red Spot, its pale hollow and its swirl.
      const L0 = -24, oval = (k, n = 40) => S.poly(Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI; return [-22.5 + 5.6 * k * Math.sin(t), L0 + 12 * k * Math.cos(t)]; }));
      s += fillp(oval(1.4), ok(0.93, 0.04, 80), 0.6, ` filter="${c.blur('grs', 0.6)}"`);
      s += fillp(oval(1), ok(0.62, 0.14, 38), 0.92) + fillp(oval(0.62), ok(0.68, 0.13, 45), 0.6) + strk(oval(0.8), ok(0.5, 0.12, 35), c.lw(0.5, 0.5), 0.45) + fillp(oval(0.3), ok(0.58, 0.13, 36), 0.6);
      return s;
    },
    note: 'Belts and zones in true curvature; the Great Red Spot in the south belt.',
  },
  saturn: {
    R: 25.5, lat0: 20, lon0: 0, flat: 0.902, roll: 24, shade: 'giant', night: ok(0.06, 0.01, 60), ambient: 0.03,
    base: [ok(0.88, 0.06, 85), ok(0.84, 0.065, 80), ok(0.74, 0.06, 70)],
    rim: ok(0.95, 0.04, 85), rimOp: 0.45,
    air: { col: ok(0.88, 0.05, 80), w: [0.8], op: [0.2] },
    ring: [[1.24, 1.53, ok(0.6, 0.03, 70), 0.3, 8], [1.53, 1.95, ok(0.88, 0.05, 82), 0.92, 14], [1.95, 2.03, ok(0.4, 0.02, 70), 0.08, 1], [2.03, 2.2, ok(0.78, 0.04, 78), 0.72, 6], [2.2, 2.225, ok(0.3, 0.02, 70), 0.1, 1], [2.225, 2.27, ok(0.76, 0.04, 78), 0.66, 1], [2.32, 2.335, ok(0.85, 0.03, 80), 0.5, 1]],
    surf: (c, S, r, L) => {
      const edge = wobble(r, 0.5);
      let s = `<g filter="${c.blur('band', c.pick(0.5, 0.45, 0.35))}">`;
      for (const [a0, a1, col, o] of [[-6, 6, ok(0.94, 0.04, 90), 0.5], [12, 22, ok(0.66, 0.07, 65), 0.4], [-22, -12, ok(0.66, 0.07, 65), 0.35], [28, 34, ok(0.7, 0.06, 70), 0.3], [-36, -30, ok(0.7, 0.06, 70), 0.3]]) s += fillp(S.band(a0, a1, edge), col, o);
      s += fillp(S.band(56, 90, edge), ok(0.62, 0.04, 235), 0.45) + '</g>';
      // The hexagon round the north pole.
      if (c.lod) {
        const hex = []; for (let i = 0; i < 6; i++) for (let k = 0; k < 8; k++) {
          const a0 = i * 60 * D, a1 = (i + 1) * 60 * D, t = k / 8, rr = 14;
          const x = rr * Math.cos(a0) * (1 - t) + rr * Math.cos(a1) * t, y = rr * Math.sin(a0) * (1 - t) + rr * Math.sin(a1) * t;
          hex.push([90 - Math.hypot(x, y), Math.atan2(y, x) / D]);
        }
        s += strk(S.poly(hex), ok(0.5, 0.04, 240), c.lw(0.5, 0.5), 0.6);
      }
      for (let i = 0; i < c.pick(0, 6, 22); i++) { const la = (r() - 0.5) * 100; s += strk(S.line(Array.from({ length: 40 }, (_, k) => [la, S.lon0 - 95 + k * 5])), r() < 0.5 ? ok(0.95, 0.03, 88) : ok(0.55, 0.06, 60), c.lw(0.25, 0.4), 0.15); }
      // The rings' shadow on the globe.
      s += fillp(ringShadow(S, L, 1.24, 1.53), ok(0.05, 0.01, 60), 0.4, ` filter="${c.blur('rs', 0.3)}"`) + fillp(ringShadow(S, L, 1.53, 2.27), ok(0.05, 0.01, 60), 0.82, ` filter="${c.blur('rs', 0.3)}"`);
      return s;
    },
    back: (c, S, r, L) => rings(c, S, L, W.saturn.ring).back,
    front: (c, S, r, L) => rings(c, S, L, W.saturn.ring).front,
    note: 'Rings open, the globe\u2019s shadow across them, their shadow on the globe.',
  },
  uranus: {
    R: 28.5, lat0: 34, lon0: 0, flat: 0.977, roll: -78, shade: 'giant', night: ok(0.06, 0.015, 220), ambient: 0.04,
    base: [ok(0.84, 0.055, 200), ok(0.8, 0.06, 205), ok(0.7, 0.06, 215)],
    rim: ok(0.93, 0.04, 200), rimOp: 0.45,
    air: { col: ok(0.86, 0.06, 205), w: [1, 2.4], op: [0.35, 0.12] },
    ring: [[1.635, 1.645, ok(0.72, 0.02, 230), 0.35], [1.665, 1.675, ok(0.72, 0.02, 230), 0.35], [1.695, 1.705, ok(0.72, 0.02, 230), 0.35], [1.745, 1.755, ok(0.74, 0.02, 230), 0.45], [1.775, 1.785, ok(0.74, 0.02, 230), 0.45], [1.835, 1.845, ok(0.72, 0.02, 230), 0.3], [1.855, 1.865, ok(0.76, 0.02, 230), 0.5], [1.885, 1.895, ok(0.76, 0.02, 230), 0.5], [1.97, 2.0, ok(0.86, 0.02, 220), 0.85]],
    surf: (c, S, r) => {
      let s = `<g filter="${c.blur('band', 0.6)}">` + fillp(S.band(55, 90, wobble(r, 1.2)), ok(0.93, 0.04, 195), 0.5) + fillp(S.band(40, 55, wobble(r, 1)), ok(0.88, 0.05, 198), 0.25) + fillp(S.band(-25, 15, wobble(r, 1)), ok(0.72, 0.06, 215), 0.18) + '</g>';
      if (c.lod === 2) for (const [la, lo] of [[32, -20], [26, 15], [-12, -30]]) s += strk(S.line(S.walk(la, lo, 90, 8, 6)), ok(0.97, 0.03, 200), 0.9, 0.55, ` filter="${c.blur('cl', 0.4)}"`);
      return s;
    },
    back: (c, S, r, L) => rings(c, S, L, W.uranus.ring, { op: c.pick(0.8, 0.5, 0.42) }).back,
    front: (c, S, r, L) => rings(c, S, L, W.uranus.ring, { op: c.pick(0.8, 0.5, 0.42) }).front,
    note: 'On its side: thin rings stand upright round a pale, near-blank globe.',
  },
  neptune: {
    R: 46, lat0: -12, lon0: 0, flat: 0.983, roll: -6, shade: 'giant', night: ok(0.05, 0.02, 260), ambient: 0.04,
    base: [ok(0.56, 0.13, 255), ok(0.5, 0.13, 258), ok(0.42, 0.12, 262)],
    rim: ok(0.88, 0.07, 240), rimOp: 0.5,
    air: { col: ok(0.75, 0.1, 245), w: [1.2, 2.8], op: [0.4, 0.14] },
    surf: (c, S, r) => {
      let s = `<g filter="${c.blur('band', 0.8)}">` + fillp(S.band(-62, -48, wobble(r, 1.5)), ok(0.34, 0.11, 262), 0.55) + fillp(S.band(-12, 8, wobble(r, 1.2)), ok(0.6, 0.11, 250), 0.25) + fillp(S.band(25, 45, wobble(r, 1.2)), ok(0.6, 0.1, 248), 0.2) + '</g>';
      // The Great Dark Spot, its bright cloud along the south edge.
      const L0 = -20, oval = (k, la = -22, n = 36) => S.poly(Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI; return [la + 5 * k * Math.sin(t), L0 + 13 * k * Math.cos(t)]; }));
      s += fillp(oval(1.25), ok(0.4, 0.12, 262), 0.5, ` filter="${c.blur('gds', 0.8)}"`) + fillp(oval(1), ok(0.26, 0.11, 265), 0.9);
      const cloud = ` filter="${c.blur('cl', c.pick(0.5, 0.45, 0.35))}"`;
      s += strk(S.line(Array.from({ length: 14 }, (_, i) => [-27.5 + Math.sin(i / 13 * Math.PI) * -1, L0 - 13 + i * 2])), ok(0.97, 0.02, 230), c.lw(1.4, 1), 0.9, cloud);
      if (c.lod) {
        // Scooter, and the second dark spot with its bright core.
        s += fillp(S.poly(S.cap(-42, -48, 2.4, 14)), ok(0.95, 0.02, 230), 0.8, cloud);
        s += fillp(S.poly(S.cap(-54, 10, 3.6, 18)), ok(0.3, 0.1, 262), 0.7) + fillp(S.poly(S.cap(-54, 10, 1.1, 12)), ok(0.95, 0.02, 230), 0.8);
        // High cirrus in the north, each with its shadow on the deck below.
        let ci = '';
        for (let i = 0; i < c.pick(0, 3, 7); i++) {
          const la = 20 + r() * 18, lo = -70 + r() * 70, pts = S.walk(la, lo, 90, 10 + r() * 14, 12, (r() - 0.5) * 0.8), d = S.line(pts);
          ci += strk(d, ok(0.15, 0.06, 262), c.lw(0.6, 0.6), 0.35, ' transform="translate(1.1 1.4)"') + strk(S.line(pts.slice(2, 10)), ok(0.97, 0.02, 220), c.lw(0.7, 0.7), 0.6) + strk(d, ok(0.9, 0.04, 230), c.lw(0.4, 0.5), 0.35);
        }
        s += `<g filter="${c.blur('ci', 0.5)}">${ci}</g>`;
      }
      return s;
    },
    note: 'Deep blue; the Great Dark Spot with its white cloud, cirrus casting shadows.',
  },
  pluto: {
    R: 45, lat0: 18, lon0: 178, shade: 'airless', night: ok(0.065, 0.01, 50),
    base: [ok(0.74, 0.05, 58), ok(0.7, 0.055, 55), ok(0.6, 0.05, 50)],
    rim: ok(0.94, 0.03, 70), rimOp: 0.5,
    air: { col: ok(0.72, 0.1, 240), w: [0.9, 2, 3.4], op: [0.55, 0.3, 0.14], ring: [1.6, 0.5, 0.3, 0.45] },
    surf: (c, S, r) => {
      let s = mottle(c, 41, 0.08, 0.25, 0.14);
      const soft = ` filter="${c.blur('reg', c.pick(1.1, 1, 0.9))}"`;
      // Cthulhu: the long dark whale along the equator, west of the heart.
      s += fillp(S.poly(dense([[12, 160], [6, 150], [4, 138], [-2, 124], [-6, 108], [-10, 92], [-20, 76], [-30, 70], [-36, 84], [-32, 104], [-26, 122], [-22, 138], [-16, 150], [-8, 158], [2, 163]], 3)), ok(0.33, 0.055, 35), 0.85, soft);
      s += fillp(S.poly(dense([[-6, 232], [0, 244], [-4, 262], [-14, 258], [-16, 240]], 3)), ok(0.34, 0.055, 35), 0.8, soft);
      // The heart: Sputnik's smooth ice on the left, the east lobe paler.
      s += fillp(S.poly(dense([[38, 186], [34, 200], [26, 214], [14, 224], [2, 226], [-8, 216], [-10, 202], [-4, 190], [8, 186], [22, 184]], 2)), ok(0.86, 0.025, 75), 0.5, soft);
      const sp = dense([[42, 176], [40, 168], [32, 160], [20, 158], [8, 162], [-2, 168], [-10, 175], [-6, 182], [4, 186], [18, 188], [32, 186]], 2);
      s += fillp(S.poly(sp), ok(0.9, 0.025, 78), 0.85, soft);
      // Sputnik's convection cells, faint troughs in the ice.
      if (c.lod === 2) { let cells = ''; for (let i = 0; i < 30; i++) { const la = -6 + r() * 44, lo = 160 + r() * 26; if (inside(sp, la, lo)) cells += strk(S.poly(S.cap(la, lo, 2 + r() * 1.4, 7, ragged(r, 2))), ok(0.66, 0.03, 60), 0.35, 0.22); } s += `<g filter="${c.blur('cell', 0.25)}">${cells}</g>`; }
      // The north pole's muted cap.
      s += fillp(S.band(58, 90, wobble(r, 3)), ok(0.6, 0.04, 70), 0.4, soft);
      s += craters(c, S, r, { n: [0, 8, 30], rmin: 0.6, rmax: 3, lonMin: -90, lonMax: -10 });
      return s;
    },
    note: 'The pale heart beside the dark whale; blue haze hangs off the limb.',
  },
  moon: {
    R: 47, lat0: -3, lon0: 4, shade: 'airless', night: ok(0.06, 0.006, 250), ambient: 0.09,
    base: [ok(0.8, 0.01, 85), ok(0.76, 0.01, 85), ok(0.7, 0.01, 80)],
    rim: ok(0.97, 0.01, 85),
    surf: (c, S, r) => {
      let s = mottle(c, 5, 0.07, 0.25, 0.18);
      const mare = ok(0.46, 0.014, 75);
      const M = [[33, -16, 16], [28, 17, 9.5], [8, 30, 11], [3, 38, 7], [17, 59, 7.5], [-8, 51, 10], [-15, 35, 5.5], [-21, -17, 10], [-24, -39, 6], [15, -50, 14], [30, -45, 10], [0, -55, 12], [-10, -45, 9], [22, -62, 9], [13, 4, 4.5], [8, -30, 6], [-10, -23, 5], [56, -30, 4], [56, -15, 4], [56, 0, 4.5], [56, 15, 4], [56, 30, 3.5], [-2, 87, 5]];
      s += `<g opacity="0.72" filter="${c.blur('mare', c.pick(1, 0.8, 0.6))}">${M.map(([la, lo, rad]) => fillp(blot(S, r, la, lo, rad, 1.3), mare)).join('')}</g>`;
      s += craters(c, S, r, { n: [0, 26, 130], rmin: 0.5, rmax: 6, latMax: 10, ejecta: 0.05 });
      // Named craters: Copernicus, Kepler, Aristarchus, Plato, Grimaldi, Clavius.
      s += crater(c, S, 9.6, -20, 2.6) + crater(c, S, -58, -14, 5.5) + crater(c, S, -5, -68.6, 3.4, ' opacity="0.9"');
      s += fillp(S.poly(S.cap(51.6, -9.3, 2.4, 16)), ok(0.38, 0.01, 75), 0.85) + fillp(S.poly(S.cap(-5, -68.6, 3.2, 16)), ok(0.38, 0.01, 75), 0.7);
      s += fillp(S.poly(S.cap(23.7, -47.4, 1.1, 12)), ok(0.98, 0.01, 85), 0.95) + fillp(S.poly(S.cap(8.1, -38, 0.9, 12)), ok(0.96, 0.01, 85), 0.8);
      // Tycho's rays reach half way across the near side.
      s += rays(c, S, r, -43.3, -11.2, { n: [5, 14, 26], len: 55, op: 0.42, w: 0.6 }) + crater(c, S, -43.3, -11.2, 2.2);
      s += rays(c, S, r, 9.6, -20, { n: [0, 6, 14], len: 18, op: 0.3 });
      return s;
    },
    note: 'The near side: maria, Tycho\u2019s rays, earthshine on the night side.',
  },
  phobos: {
    R: 50, lat0: 0, lon0: 0, flat: 0.7, roll: -22, shade: 'airless', night: ok(0.05, 0.01, 40), ambient: 0.07, soft: 0.06,
    base: [ok(0.5, 0.02, 52), ok(0.45, 0.02, 50), ok(0.38, 0.02, 45)],
    rim: ok(0.9, 0.02, 60), rimOp: 0.5,
    // A lump, not a ball: the outline wanders off the ellipse.
    outline: S => {
      const pts = [];
      for (let i = 0; i < 72; i++) {
        const t = i / 72 * 2 * Math.PI, k = 1 + 0.05 * Math.sin(2 * t + 0.6) + 0.035 * Math.sin(3 * t + 2.1) + 0.02 * Math.sin(5 * t + 0.4) - 0.05 * Math.exp(-((((t - 3.3 + Math.PI) % (2 * Math.PI)) - Math.PI) ** 2) * 6);
        pts.push(S.xy(Math.cos(t) * k, Math.sin(t) * k));
      }
      return 'M' + pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z';
    },
    surf: (c, S, r) => {
      let s = mottle(c, 61, 0.09, 0.35, 0.18);
      // Grooves: chains of pits in parallel lines, out from Stickney.
      for (let i = 0; i < c.pick(0, 7, 16); i++) {
        const la = -30 + i * (60 / c.pick(1, 7, 16)) + r() * 2;
        const d = S.line(Array.from({ length: 30 }, (_, k) => [la + Math.sin(k * 0.2 + i) * 1.5, -70 + k * 5]));
        s += strk(d, ok(0.15, 0.01, 40), c.lw(0.9, 0.6), 0.32) + strk(d, ok(0.9, 0.01, 60), c.lw(0.35, 0.4), 0.2, ' transform="translate(-0.4 -0.5)"');
      }
      s += craters(c, S, r, { n: [0, 12, 50], rmin: 0.8, rmax: 5 });
      // Stickney, a third of the moon across.
      s += crater(c, S, 4, -52, 18) + fillp(S.poly(S.cap(4, -52, 8, 20)), ok(0.3, 0.02, 45), 0.25);
      return s;
    },
    // Marsshine: the night side holds a little red.
    dark: (c, S) => S.disc(` fill="${ok(0.35, 0.08, 40)}" opacity="0.07"`),
    note: 'A lump, not a ball: grooves run out from the great crater Stickney.',
  },
  io: {
    R: 44, cy: 68, lat0: 2, lon0: -30, flat: 0.995, shade: 'airless', night: ok(0.06, 0.012, 60),
    base: [ok(0.84, 0.11, 96), ok(0.8, 0.12, 90), ok(0.7, 0.11, 78)],
    rim: ok(0.96, 0.06, 95),
    surf: (c, S, r) => {
      let s = mottle(c, 71, 0.06, 0.25, 0.25);
      const soft = ` filter="${c.blur('reg', c.pick(1.2, 0.9, 0.6))}"`;
      s += fillp(S.band(52, 90, wobble(r, 5)), ok(0.5, 0.08, 45), 0.55, soft) + fillp(S.band(-90, -50, wobble(r, 5)), ok(0.5, 0.08, 45), 0.55, soft);
      for (let i = 0; i < c.pick(2, 6, 9); i++) s += fillp(blot(S, r, (r() - 0.5) * 70, S.lon0 + (r() - 0.5) * 160, 5 + r() * 9, 1.6), ok(0.96, 0.03, 100), 0.4, soft);
      for (let i = 0; i < c.pick(1, 5, 8); i++) s += fillp(blot(S, r, (r() - 0.5) * 70, S.lon0 + (r() - 0.5) * 160, 4 + r() * 7, 1.6), ok(0.64, 0.14, 45), 0.4, soft);
      // Pele: a red ring of fallout round a dark vent.
      s += fillp(`${S.poly(S.cap(-19, -55, 19, 48, ragged(r, 1.2)))}${S.poly(S.cap(-19, -55, 14.5, 48, ragged(r, 1.2)).reverse())}`, ok(0.55, 0.16, 32), 0.6, `${soft} fill-rule="evenodd"`) + fillp(S.poly(S.cap(-19, -55, 1.8, 14)), ok(0.15, 0.02, 40), 0.95);
      // Loki: a black lava lake shaped like a horseshoe.
      s += strk(S.line(S.cap(13, -10, 4.5, 30).slice(0, 25)), ok(0.14, 0.02, 40), c.lw(2.4, 1.2), 0.95);
      // Paterae: dark calderas, each in an orange stain.
      for (let i = 0; i < c.pick(3, 16, 42); i++) {
        const la = (r() - 0.5) * 120, lo = S.lon0 + (r() - 0.5) * 170, rad = 0.8 + r() * 2.2;
        if (S.mu(la, lo) < 0.15) continue;
        s += fillp(S.poly(S.cap(la, lo, rad * 2.4, 14)), ok(0.62, 0.15, 48), 0.3) + fillp(S.poly(S.cap(la, lo, rad, 12, ragged(r, 2))), ok(0.18, 0.03, 40), 0.85);
      }
      return s;
    },
    // Lava glows on the night side.
    dark: (c, S, r, L) => {
      const Lb = S.Lb(L); let s = '';
      for (const [la, lo, k] of [[13, -10, 1.4], [-10, 18, 1], [24, 26, 0.8], [-30, 10, 0.9], [5, 40, 0.8]]) {
        if (S.dot(la, lo, Lb) > -0.05 || S.mu(la, lo) < 0.1) continue;
        const [x, y] = S.P(la, lo);
        s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(c.lw(1.6 * k, 1.2))}" fill="${ok(0.7, 0.18, 40)}" opacity="0.7" filter="${c.blur('lava', 0.8)}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(c.lw(0.45 * k, 0.6))}" fill="${ok(0.88, 0.14, 70)}"/>`;
      }
      return s;
    },
    // Two plumes: a tall umbrella over the night limb, its top in sunlight, and a small one on the day side.
    // The canopy is brightest at its shell, where the falling dust is thickest.
    front: (c, S, r, L) => {
      c.defs.push(`<radialGradient id="${c.u}pl" cx="0.5" cy="1" r="1">${stops([[0, ok(0.85, 0.05, 230, 0.05)], [0.6, ok(0.88, 0.05, 228, 0.16)], [0.88, ok(0.95, 0.04, 220, 0.7)], [1, ok(0.95, 0.04, 220, 0)]])}</radialGradient>`);
      const plume = (ang, h, wd, op) => {
        const x = S.cx + S.R * 0.985 * Math.cos(ang * D), y = S.cy + S.R * 0.985 * Math.sin(ang * D);
        const p = `<path d="M${f(-wd)} 0A${f(wd)} ${f(h)} 0 0 1 ${f(wd)} 0Z" fill="url(#${c.u}pl)" filter="${c.blur('plb', c.pick(0.5, 0.45, 0.4))}"/>`
          + (c.lod ? strk(`M${f(-wd * 0.15)} 0L0 ${f(-h * 0.55)}L${f(wd * 0.15)} 0`, ok(0.92, 0.04, 225), c.lw(0.5, 0.6), 0.25, ` filter="${c.blur('plb', 0.45)}"`) : '');
        return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang + 90)})" opacity="${op}">${p}</g>`;
      };
      return plume(-56, S.R * 0.32, S.R * 0.3, 1) + (c.lod ? plume(-176, S.R * 0.11, S.R * 0.12, 0.85) : '');
    },
    note: 'Sulphur, Pele\u2019s red ring, black calderas, and a plume over the night limb.',
  },
  europa: {
    R: 46, lat0: 0, lon0: 0, flat: 0.999, shade: 'airless', night: ok(0.07, 0.008, 70), ambient: 0.06,
    base: [ok(0.92, 0.03, 82), ok(0.89, 0.035, 78), ok(0.82, 0.04, 70)],
    rim: ok(0.98, 0.015, 85),
    surf: (c, S, r) => {
      let s = mottle(c, 83, 0.07, 0.16, 0.14);
      const soft = ` filter="${c.blur('reg', 1.2)}"`;
      // Chaos terrain: rust stains where the ice broke up.
      for (let i = 0; i < c.pick(2, 6, 9); i++) s += fillp(blot(S, r, (r() - 0.5) * 80, (r() - 0.5) * 160, 5 + r() * 11, 1.8), ok(0.62, 0.07, 50), 0.35, soft);
      // Lineae: long cracks, each a dark band with a bright stripe down its middle.
      const brown = ok(0.5, 0.08, 45);
      for (let i = 0; i < c.pick(4, 9, 16); i++) {
        const pts = S.walk((r() - 0.5) * 120, (r() - 0.5) * 180, r() * 180, 70 + r() * 110, 36, (r() - 0.5) * 0.6, k => Math.sin(k * 0.7 + i) * 0.4);
        const d = S.line(pts);
        s += strk(d, brown, c.lw(1.6 + r() * 1.4, 1), 0.4, ` filter="${c.blur('lin', 0.5)}"`) + (c.lod ? strk(d, ok(0.96, 0.02, 85), c.lw(0.35, 0.4), 0.55) : '');
      }
      for (let i = 0; i < c.pick(0, 14, 70); i++) s += strk(S.line(S.walk((r() - 0.5) * 140, (r() - 0.5) * 180, r() * 180, 15 + r() * 50, 12, (r() - 0.5) * 2)), brown, c.lw(0.3 + r() * 0.4, 0.45), 0.3);
      // Cycloids: chains of arcs, cracked by the tide.
      if (c.lod === 2) for (const [la, lo, b] of [[-38, -30, 80], [30, 20, 110]]) {
        let p = [la, lo];
        for (let k = 0; k < 6; k++) { const pts = S.walk(p[0], p[1], b - 40, 9, 8, 10); s += strk(S.line(pts), brown, 0.6, 0.55); p = pts.at(-1); }
      }
      // Pwyll: a young crater with bright rays.
      s += rays(c, S, r, -25, -18, { n: [0, 8, 18], len: 30, op: 0.5, col: ok(0.99, 0.01, 230) });
      return s;
    },
    note: 'Bright ice webbed with rust-brown cracks; Pwyll\u2019s rays in the south.',
  },
  ganymede: {
    R: 47, lat0: 6, lon0: 160, flat: 0.998, shade: 'airless', night: ok(0.065, 0.008, 60), ambient: 0.06,
    base: [ok(0.74, 0.025, 78), ok(0.7, 0.025, 75), ok(0.62, 0.025, 70)],
    rim: ok(0.95, 0.015, 80),
    surf: (c, S, r) => {
      let s = mottle(c, 97, 0.07, 0.25, 0.2);
      // Grooved terrain: bundles of parallel ridges in the pale ground.
      for (let b = 0; b < c.pick(0, 6, 12); b++) {
        const la = (r() - 0.5) * 100, lo = S.lon0 + (r() - 0.5) * 150, brg = r() * 180;
        for (let k = 0; k < c.pick(0, 4, 9); k++) { const p = S.dest(la, lo, brg + 90, k * 1.4); s += strk(S.line(S.walk(p[0], p[1], brg, 22 + r() * 18, 10, 0.4)), k % 2 ? ok(0.9, 0.015, 80) : ok(0.45, 0.02, 60), c.lw(0.35, 0.45), 0.3); }
      }
      // Dark ancient ground: Galileo Regio and Marius Regio, scored by furrows.
      const dark = ok(0.42, 0.03, 58), soft = ` filter="${c.blur('reg', c.pick(1.1, 1, 0.9))}"`;
      s += `<g opacity="0.82"${soft}>` + [[38, 140, 20, 1.6], [22, 125, 12, 1.4], [-10, 190, 18, 1.6], [6, 205, 12, 1.4], [-38, 150, 12, 1.5], [50, 195, 10, 1.6]].map(([la, lo, rad, amp]) => fillp(blot(S, r, la, lo, rad, amp), dark)).join('') + '</g>';
      if (c.lod === 2) for (let k = 0; k < 7; k++) s += strk(S.line(S.cap(70, 100, 32 + k * 3.2, 60).slice(30, 52)), ok(0.8, 0.02, 75), 0.45, 0.25);
      s += fillp(S.band(55, 90, wobble(r, 4)), ok(0.93, 0.01, 230), 0.4, soft) + fillp(S.band(-90, -55, wobble(r, 4)), ok(0.93, 0.01, 230), 0.35, soft);
      s += craters(c, S, r, { n: [0, 10, 45], rmin: 0.6, rmax: 3, ejecta: 0.3 });
      // Osiris: a bright young crater and its rays.
      s += rays(c, S, r, -38, 166, { n: [3, 10, 18], len: 30, op: 0.5 });
      return s;
    },
    note: 'Dark old ground cut by pale grooved belts, frost at the poles, Osiris\u2019s rays.',
  },
  callisto: {
    R: 46, lat0: 4, lon0: -40, shade: 'airless', night: ok(0.055, 0.008, 55), ambient: 0.06,
    base: [ok(0.47, 0.022, 62), ok(0.44, 0.022, 60), ok(0.38, 0.02, 56)],
    rim: ok(0.9, 0.015, 75),
    surf: (c, S, r) => {
      let s = mottle(c, 101, 0.08, 0.3, 0.12);
      // Valhalla: a bright heart in rings that spread a third of the way round.
      const V = [18, -66];
      s += fillp(blot(S, r, V[0], V[1], 7, 1.2), ok(0.74, 0.02, 75), 0.55, ` filter="${c.blur('val', 1.4)}"`);
      // The rings: broken arcs of scarps, never whole circles.
      let rg = '';
      for (let k = 0; k < c.pick(2, 5, 9); k++) {
        const pts = S.cap(V[0], V[1], 11 + k * 4.6 + r() * 1.5, 72, ragged(r, 0.5));
        for (let j = 0; j < 72; j += 9) if (r() < 0.75) rg += strk(S.line(pts.slice(j, j + 6 + Math.floor(r() * 4))), ok(0.8, 0.02, 75), c.lw(0.6, 0.7), 0.4 - k * 0.03);
      }
      s += `<g filter="${c.blur('vr', 0.35)}">${rg}</g>`;
      // Bright pocks: the most cratered ground in the solar system.
      let dots = '';
      for (let i = 0; i < c.pick(10, 60, 300); i++) {
        const la = Math.asin(2 * r() - 1) / D, lo = S.lon0 + (r() - 0.5) * 180;
        if (S.mu(la, lo) < 0.1) continue;
        dots += fillp(S.poly(S.cap(la, lo, 0.25 + r() ** 4 * 2, 8)), ok(0.88, 0.012, 80), 0.3 + r() * 0.5);
      }
      s += `<g filter="${c.blur('dot', c.pick(0.3, 0.25, 0.2))}">${dots}</g>` + craters(c, S, r, { n: [0, 8, 34], rmin: 1, rmax: 4.5 });
      return s;
    },
    note: 'Dark and pocked with bright craters; Valhalla\u2019s rings on the lit side.',
  },
  rhea: {
    R: 46, lat0: 4, lon0: 0, flat: 0.998, shade: 'airless', night: ok(0.065, 0.006, 250), ambient: 0.06,
    base: [ok(0.84, 0.01, 90), ok(0.8, 0.01, 88), ok(0.72, 0.01, 85)],
    rim: ok(0.98, 0.01, 90),
    surf: (c, S, r) => {
      let s = mottle(c, 113, 0.08, 0.24, 0.16);
      s += craters(c, S, r, { n: [3, 34, 150], rmin: 0.6, rmax: 8 });
      s += crater(c, S, 30, -40, 9) + crater(c, S, -40, 20, 7);
      // Inktomi: a young crater, its bright splash spread like wings.
      s += fillp(S.poly(S.cap(-14, -26, 9, 40, b => 1 + 0.55 * Math.cos(2 * (b - 70) * D))), ok(0.99, 0.01, 230), 0.4, ` filter="${c.blur('ink', 1)}"`);
      s += rays(c, S, r, -14, -26, { n: [3, 10, 20], len: 32, op: 0.5 }) + crater(c, S, -14, -26, 1.8);
      // Wisps on the trailing side.
      for (let i = 0; i < c.pick(0, 3, 6); i++) s += strk(S.line(S.walk(-10 + r() * 30, 40 + r() * 20, 170 + r() * 30, 40, 16, 0.6)), ok(0.98, 0.01, 230), c.lw(0.6, 0.5), 0.45);
      return s;
    },
    note: 'Bright, crowded with craters; Inktomi\u2019s fresh splash in the south.',
  },
  dione: {
    R: 46, lat0: 0, lon0: 250, flat: 0.995, shade: 'airless', night: ok(0.065, 0.006, 250), ambient: 0.06,
    base: [ok(0.84, 0.01, 90), ok(0.78, 0.01, 88), ok(0.68, 0.012, 85)],
    rim: ok(0.98, 0.01, 90),
    surf: (c, S, r) => {
      let s = mottle(c, 127, 0.08, 0.22, 0.14);
      s += S.disc(` fill="${ok(0.45, 0.01, 80)}" opacity="0.18"`);
      s += craters(c, S, r, { n: [2, 20, 70], rmin: 0.6, rmax: 6 });
      // The wisps: bright ice cliffs that wander and fork, on a pale wash.
      s += fillp(blot(S, r, 5, S.lon0 - 30, 32, 1.4), ok(0.95, 0.01, 230), 0.14, ` filter="${c.blur('wash', 3)}"`);
      let wp = '', sh = '';
      for (let b = 0; b < c.pick(2, 5, 9); b++) {
        const la = 50 - r() * 100, lo = S.lon0 - 75 + r() * 85, brg = 150 + r() * 40;
        for (let k = 0; k < c.pick(1, 2, 3); k++) {
          const p = S.dest(la, lo, brg + 90, k * (1.6 + r() * 2.4));
          const d = S.line(S.walk(p[0], p[1], brg + (r() - 0.5) * 14, 35 + r() * 55, 30, (r() - 0.5) * 1.2, i => Math.sin(i * 0.45 + k * 2) * 1.4));
          sh += strk(d, ok(0.15, 0.01, 60), c.lw(0.8, 0.6), 0.25);
          wp += strk(d, ok(0.99, 0.01, 230), c.lw(0.45 + r() * 0.8, 0.7), 0.35 + r() * 0.4);
        }
      }
      return s + `<g filter="${c.blur('wisp', c.pick(0.4, 0.4, 0.35))}"><g transform="translate(0.9 0.7)">${sh}</g>${wp}</g>`;
    },
    note: 'Braided ice cliffs, the wisps, sweep across the darker trailing side.',
  },
  enceladus: {
    R: 33, cx: 66, cy: 50, lat0: -24, lon0: 0, flat: 0.98, roll: 34, shade: 'airless', night: ok(0.07, 0.01, 230), ambient: 0.08,
    base: [ok(0.97, 0.012, 220), ok(0.94, 0.015, 220), ok(0.86, 0.02, 225)],
    rim: ok(0.99, 0.01, 220),
    surf: (c, S, r) => {
      let s = mottle(c, 131, 0.1, 0.12, 0.1);
      s += craters(c, S, r, { n: [0, 14, 60], rmin: 0.8, rmax: 4, latMin: 10 });
      // Grooved plains in the middle latitudes.
      for (let i = 0; i < c.pick(0, 6, 16); i++) s += strk(S.line(S.walk(-20 + r() * 40, (r() - 0.5) * 140, 60 + r() * 60, 30, 12, 0.8)), ok(0.7, 0.03, 225), c.lw(0.4, 0.5), 0.35);
      // The tiger stripes: four blue fractures across the south pole.
      for (let k = 0; k < 4; k++) { const p = S.dest(-90, 0, 60, -12 + k * 8); s += strk(S.line(S.walk(p[0], p[1], 150, 34, 14, 0.4)), ok(0.62, 0.08, 225), c.lw(1.3, 1), 0.8); }
      return s;
    },
    // The plumes rise from the south pole, lit against the dark.
    back: (c, S, r) => {
      const R = S.R, base = 90 + S.roll + 8, bx = S.cx + R * Math.cos(base * D), by = S.cy + R * Math.sin(base * D);
      c.defs.push(`<radialGradient id="${c.u}jet" gradientUnits="userSpaceOnUse" cx="${f(bx)}" cy="${f(by)}" r="${f(R * 1.7)}">${stops([[0, ok(0.98, 0.02, 220, 0.95)], [0.35, ok(0.9, 0.04, 225, 0.45)], [1, ok(0.8, 0.05, 230, 0)]])}</radialGradient>`);
      const ex = bx + Math.cos(base * D) * R * 0.7, ey = by + Math.sin(base * D) * R * 0.7;
      let s = `<ellipse cx="${f(ex)}" cy="${f(ey)}" rx="${f(R * 1.1)}" ry="${f(R * 0.75)}" transform="rotate(${f(base)} ${f(ex)} ${f(ey)})" fill="url(#${c.u}jet)" opacity="0.55" filter="${c.blur('plume', c.pick(2.5, 4, 4.5))}"/>`;
      // The jets: fine, faint and many; a few stand brighter.
      let j = '';
      for (let i = 0; i < c.pick(3, 16, 40); i++) {
        const b0 = base + (r() - 0.5) * 46, x = S.cx + R * 0.92 * Math.cos(b0 * D), y = S.cy + R * 0.92 * Math.sin(b0 * D), dir = b0 + (r() - 0.5) * 22, len = R * (0.5 + r() * 0.9);
        j += strk(`M${f(x)} ${f(y)}L${f(x + len * Math.cos(dir * D))} ${f(y + len * Math.sin(dir * D))}`, `url(#${c.u}jet)`, c.lw(0.3 + r() * 0.5, c.pick(1, 0.6, 0.5)), r() < 0.2 ? 0.75 : 0.25 + r() * 0.25);
      }
      return s + `<g filter="${c.blur('jets', c.pick(0.5, 0.45, 0.4))}">${j}</g>`;
    },
    note: 'Brilliant ice; jets of water climb from the tiger stripes at the south pole.',
  },
  titan: {
    R: 43, lat0: 6, lon0: 0, shade: 'air', night: ok(0.06, 0.02, 55), ambient: 0.02,
    base: [ok(0.74, 0.1, 68), ok(0.7, 0.11, 64), ok(0.6, 0.1, 58)],
    rim: ok(0.88, 0.1, 75), dusk: ok(0.5, 0.12, 45),
    air: { col: ok(0.82, 0.11, 70), w: [1.6, 3.8, 7.5], op: [0.6, 0.3, 0.12], ring: [2.6, 1.1, 0.45, 0.9] },
    surf: (c, S, r) => {
      const soft = ` filter="${c.blur('hz', c.pick(1.5, 1.8, 2.2))}"`;
      let s = fillp(S.band(50, 90, wobble(r, 3)), ok(0.48, 0.08, 50), 0.5, soft) + fillp(S.band(-25, 10, wobble(r, 3)), ok(0.82, 0.09, 75), 0.18, soft);
      // The dunes of Shangri-La, faint through the haze.
      if (c.lod) s += fillp(blot(S, r, -5, -20, 22, 1.4), ok(0.4, 0.06, 50), 0.12, soft);
      return s;
    },
    // A detached haze layer: a violet shell round the whole moon.
    front: (c, S, r, L) => {
      const a = L.th * D;
      c.defs.push(`<linearGradient id="${c.u}shell" gradientUnits="userSpaceOnUse" x1="${f(S.cx + S.R * Math.cos(a))}" y1="${f(S.cy + S.R * Math.sin(a))}" x2="${f(S.cx - S.R * Math.cos(a))}" y2="${f(S.cy - S.R * Math.sin(a))}">${stops([[0, ok(0.82, 0.08, 275, 0.9)], [0.6, ok(0.7, 0.08, 275, 0.35)], [1, ok(0.6, 0.08, 275, 0.2)]])}</linearGradient>`);
      return `<circle cx="${S.cx}" cy="${S.cy}" r="${f(S.R + c.lw(4.6, 1.6))}" fill="none" stroke="url(#${c.u}shell)" stroke-width="${f(c.lw(0.7, 0.6))}" opacity="${c.pick(0.6, 0.75, 1)}"/>`;
    },
    note: 'A world in orange haze; a thin violet shell floats above the limb.',
  },
  triton: {
    R: 46, lat0: -38, lon0: 0, flat: 0.999, shade: 'airless', night: ok(0.065, 0.008, 20), ambient: 0.06,
    base: [ok(0.76, 0.025, 110), ok(0.72, 0.025, 100), ok(0.64, 0.02, 80)],
    rim: ok(0.97, 0.02, 30),
    air: { col: ok(0.9, 0.03, 230), w: [1], op: [0.2] },
    surf: (c, S, r) => {
      let s = mottle(c, 139, 0.08, 0.2, 0.12);
      // Cantaloupe terrain: dimples in the north.
      if (c.lod) for (let i = 0; i < c.pick(0, 40, 170); i++) { const la = -8 + r() * 50, lo = (r() - 0.5) * 170; if (S.mu(la, lo) > 0.15) s += strk(S.poly(S.cap(la, lo, 1.2 + r() * 1.2, 10, ragged(r, 1.5))), ok(0.4, 0.03, 100), c.lw(0.3, 0.45), 0.3); }
      // The south cap: pale pink ice with a bright, bluish fringe.
      const cap = S.band(-90, -14, wobble(r, 4, [4, 9, 17, 29]));
      s += fillp(S.band(-18, -8, wobble(r, 4, [4, 9, 17, 29])), ok(0.95, 0.02, 230), 0.4, ` filter="${c.blur('fr', 1)}"`);
      s += fillp(cap, ok(0.86, 0.028, 28), 0.9, ` filter="${c.blur('cap', c.pick(0.9, 0.8, 0.7))}"`);
      // Plume streaks: dark fans all blown the same way.
      let fan = '';
      for (let i = 0; i < c.pick(4, 22, 70); i++) {
        const la = -20 - r() * 55, lo = (r() - 0.5) * 160;
        if (S.mu(la, lo) < 0.12) continue;
        const pts = S.walk(la, lo, 52 + (r() - 0.5) * 12, 3 + r() * 7, 6), a = S.P(...pts[0]), b = S.P(...pts.at(-1));
        const nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny) || 1, wd = c.lw(0.5 + r() * 0.7, 0.7) / nl;
        // A fan: narrow at its vent, widest two thirds along.
        const m = [a[0] + (b[0] - a[0]) * 0.66, a[1] + (b[1] - a[1]) * 0.66];
        fan += fillp(`M${f(a[0])} ${f(a[1])}Q${f(m[0] + nx * wd)} ${f(m[1] + ny * wd)} ${f(b[0])} ${f(b[1])}Q${f(m[0] - nx * wd)} ${f(m[1] - ny * wd)} ${f(a[0])} ${f(a[1])}Z`, ok(0.36, 0.025, 40), 0.3 + r() * 0.35);
      }
      return s + `<g filter="${c.blur('fan', c.pick(0.3, 0.3, 0.28))}">${fan}</g>`;
    },
    note: 'The pink south cap toward us, dark plume streaks blown one way across it.',
  },
  kelt9b: {
    R: 40, lat0: 0, lon0: 0, shade: 'glow', night: ok(0.3, 0.13, 32), ambient: 0.25, star: ok(0.92, 0.05, 245), haze: 0.28,
    base: [ok(0.97, 0.05, 85), ok(0.85, 0.12, 65), ok(0.66, 0.16, 45)],
    rim: ok(0.95, 0.04, 245), rimOp: 0.75,
    air: { col: ok(0.88, 0.06, 245), w: [1.4, 3.2], op: [0.45, 0.16] },
    surf: (c, S, r) => {
      let s = '';
      for (let i = 0; i < c.pick(0, 4, 10); i++) { const la = (r() - 0.5) * 100; s += fillp(S.band(la, la + 3 + r() * 5, wobble(r, 1)), r() < 0.5 ? ok(0.98, 0.04, 85) : ok(0.6, 0.15, 42), 0.15, ` filter="${c.blur('band', 1)}"`); }
      return s;
    },
    // It glows by its own heat: the night side still burns red.
    dark: (c, S, r, L) => {
      const a = L.th * D;
      c.defs.push(`<radialGradient id="${c.u}ember" gradientUnits="userSpaceOnUse" cx="${f(S.cx + S.R * 0.3 * Math.cos(a))}" cy="${f(S.cy + S.R * 0.3 * Math.sin(a))}" r="${f(S.R * 1.3)}">${stops([[0, ok(0.62, 0.17, 45, 0.9)], [0.6, ok(0.45, 0.16, 35, 0.6)], [1, ok(0.25, 0.1, 30, 0)]])}</radialGradient>`);
      return S.disc(` fill="${c.url('ember')}"`);
    },
    // Its air boils off into a wide glowing envelope that trails away from the star.
    back: (c, S, r, L) => {
      const a = L.th * D;
      c.defs.push(`<radialGradient id="${c.u}env">${stops([[0, ok(0.75, 0.14, 45, 0.5)], [0.55, ok(0.6, 0.14, 40, 0.18)], [1, ok(0.5, 0.12, 35, 0)]])}</radialGradient>`);
      const tx = S.cx - Math.cos(a) * S.R * 0.55, ty = S.cy - Math.sin(a) * S.R * 0.55;
      return `<circle cx="${S.cx}" cy="${S.cy}" r="${f(S.R * 1.45)}" fill="${c.url('env')}"/>` + (c.lod ? `<ellipse cx="${f(tx)}" cy="${f(ty)}" rx="${f(S.R * 1.35)}" ry="${f(S.R * 0.9)}" transform="rotate(${f(L.th)} ${f(tx)} ${f(ty)})" fill="${c.url('env')}" opacity="0.6"/>` : '');
    },
    note: 'Hotter than most stars: it burns on its night side; a blue-white star lights its rim.',
  },
  tres2b: {
    R: 44, lat0: 0, lon0: 0, shade: 'air', night: ok(0.035, 0.008, 30), ambient: 0, star: ok(0.93, 0.07, 85), haze: 0.24,
    light: { th: -132, al: 150 },
    base: [ok(0.2, 0.03, 35), ok(0.15, 0.03, 32), ok(0.1, 0.02, 30)],
    rim: ok(0.97, 0.06, 80), rimOp: 0.95, rimW: 1.4,
    air: { col: ok(0.88, 0.1, 70), w: [1.4, 3.2, 6.5], op: [0.75, 0.35, 0.14] },
    // A deep red heat, faint, from the whole disc.
    dark: (c, S) => {
      c.defs.push(`<radialGradient id="${c.u}heat" cx="0.38" cy="0.34" r="0.75">${stops([[0, ok(0.3, 0.1, 30, 0.7)], [0.7, ok(0.18, 0.07, 28, 0.35)], [1, ok(0.1, 0.04, 28, 0)]])}</radialGradient>`);
      return S.disc(` fill="${c.url('heat')}"`);
    },
    // Its star sits just behind the limb.
    back: (c, S, r, L) => star(c, S.cx + (S.R + 1.5) * Math.cos(L.th * D), S.cy + (S.R + 1.5) * Math.sin(L.th * D), c.pick(3.2, 2.6, 2.4), ok(0.9, 0.08, 80), 0),
    front: (c, S, r, L) => {
      const x = S.cx + (S.R + 1.5) * Math.cos(L.th * D), y = S.cy + (S.R + 1.5) * Math.sin(L.th * D);
      c.defs.push(`<radialGradient id="${c.u}fl">${stops([[0, ok(0.99, 0.03, 85, 0.95)], [0.3, ok(0.92, 0.08, 80, 0.4)], [1, ok(0.85, 0.1, 70, 0)]])}</radialGradient>`);
      return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(c.pick(14, 34, 46))}" ry="${f(c.lw(0.7, 0.9))}" fill="${c.url('fl')}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(c.lw(1, 1.2))}" fill="#fff"/>`;
    },
    note: 'Darker than coal; its star breaks round the limb in a thin crescent.',
  },
  ltt9779b: {
    R: 44, lat0: 0, lon0: 0, shade: 'air', night: ok(0.06, 0.01, 250), ambient: 0.04, star: ok(0.93, 0.05, 80),
    base: [ok(0.95, 0.012, 250), ok(0.88, 0.015, 250), ok(0.74, 0.02, 252)],
    rim: ok(0.99, 0.01, 250), rimOp: 0.7,
    air: { col: ok(0.9, 0.03, 240), w: [1.2, 2.8], op: [0.4, 0.14] },
    surf: (c, S, r) => {
      let s = `<g filter="${c.blur('band', 0.8)}">`;
      for (let i = 0; i < c.pick(0, 5, 12); i++) { const la = (r() - 0.5) * 120; s += fillp(S.band(la, la + 2 + r() * 6, wobble(r, 1.2)), r() < 0.5 ? ok(1, 0, 0) : ok(0.62, 0.02, 250), 0.22); }
      return s + '</g>';
    },
    // Its metal clouds mirror the star: a hard glint and a flat flare.
    over: (c, S, r, L) => {
      const H = [Math.sin(L.al * D) * Math.cos(L.th * D), Math.sin(L.al * D) * Math.sin(L.th * D), 1 + Math.cos(L.al * D)], hl = Math.hypot(...H);
      const x = S.cx + S.R * H[0] / hl, y = S.cy + S.R * H[1] / hl;
      c.defs.push(`<radialGradient id="${c.u}gl">${stops([[0, ok(1, 0, 0, 0.95)], [0.2, ok(0.98, 0.02, 85, 0.55)], [1, ok(0.95, 0.02, 85, 0)]])}</radialGradient>`);
      return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(S.R * 0.42)}" fill="${c.url('gl')}"/>`;
    },
    front: (c, S, r, L) => {
      const H = [Math.sin(L.al * D) * Math.cos(L.th * D), Math.sin(L.al * D) * Math.sin(L.th * D), 1 + Math.cos(L.al * D)], hl = Math.hypot(...H);
      const x = S.cx + S.R * H[0] / hl, y = S.cy + S.R * H[1] / hl;
      return star(c, x, y, c.pick(2.4, 1.8, 1.6), ok(0.95, 0.03, 80), c.pick(0.9, 1.6, 1.8));
    },
    note: 'The most mirror-like world known: its clouds throw back the star in one glint.',
  },
  wasp12b: {
    R: 34, cx: 84, cy: 64, lat0: 0, lon0: 0, flat: 0.76, shade: 'glow', night: ok(0.07, 0.02, 35), ambient: 0.08, haze: 0,
    light: { th: 180, al: 74 },
    base: [ok(0.62, 0.15, 45), ok(0.48, 0.14, 40), ok(0.34, 0.11, 35)],
    rim: ok(0.95, 0.07, 80), rimOp: 0.8,
    air: { col: ok(0.85, 0.12, 60), w: [1.4, 3.4], op: [0.5, 0.18] },
    surf: (c, S, r) => {
      // The hot spot faces the star.
      c.defs.push(`<radialGradient id="${c.u}hot" cx="0.08" cy="0.5" r="0.7">${stops([[0, ok(0.9, 0.12, 75, 0.85)], [0.45, ok(0.72, 0.16, 50, 0.4)], [1, ok(0.5, 0.14, 40, 0)]])}</radialGradient>`);
      let s = S.disc(` fill="${c.url('hot')}"`);
      for (let i = 0; i < c.pick(0, 4, 9); i++) { const la = (r() - 0.5) * 90; s += fillp(S.band(la, la + 2 + r() * 5, wobble(r, 1.5)), ok(0.3, 0.08, 35), 0.25, ` filter="${c.blur('band', 0.8)}"`); }
      return s;
    },
    // The star fills the left of the frame; the planet's air streams down onto it.
    back: (c, S, r) => {
      c.defs.push(`<radialGradient id="${c.u}star" cx="0.5" cy="0.5" r="0.5">${stops([[0, ok(0.99, 0.02, 90)], [0.82, ok(0.95, 0.07, 82)], [0.96, ok(0.82, 0.12, 65)], [1, ok(0.7, 0.14, 50)]])}</radialGradient>`);
      c.defs.push(`<radialGradient id="${c.u}cor">${stops([[0.8, ok(0.9, 0.1, 75, 0.5)], [0.88, ok(0.8, 0.12, 65, 0.18)], [1, ok(0.7, 0.12, 55, 0)]])}</radialGradient>`);
      c.defs.push(`<linearGradient id="${c.u}str" x1="1" y1="0" x2="0" y2="1">${stops([[0, ok(0.85, 0.13, 60, 0.85)], [1, ok(0.95, 0.08, 80, 0.2)]])}</linearGradient>`);
      const sx = -46, sr = 64;
      let s = `<circle cx="${sx}" cy="64" r="${f(sr * 1.25)}" fill="${c.url('cor')}"/><circle cx="${sx}" cy="64" r="${sr}" fill="${c.url('star')}"/>`;
      const tip = S.cx - S.R + 1;
      s += fillp(`M${f(tip)} 61.6C${f(tip - 12)} 61 ${f(tip - 18)} 70 ${f(sx + sr * 0.93)} 88C${f(tip - 16)} 74 ${f(tip - 10)} 66 ${f(tip)} 66.4Z`, c.url('str'), 0.9, c.lod ? ` filter="${c.blur('str', 0.5)}"` : '');
      s += strk(`M${f(tip)} 64C${f(tip - 13)} 64 ${f(tip - 17)} 72 ${f(sx + sr * 0.92)} 87`, ok(0.98, 0.05, 85), c.lw(0.6, 0.8), 0.7);
      c.defs.push(`<radialGradient id="${c.u}env">${stops([[0, ok(0.7, 0.13, 45, 0.3)], [1, ok(0.5, 0.12, 40, 0)]])}</radialGradient>`);
      return s + `<ellipse cx="${S.cx}" cy="${S.cy}" rx="${f(S.R * 1.3)}" ry="${f(S.R * S.fl * 1.4)}" fill="${c.url('env')}"/>`;
    },
    note: 'Pulled into an egg by its star; its air streams down onto the star\u2019s face.',
  },
};
for (const k in W) W[k].key = k;

/* ---------- the exports ---------- */
export const hasDrawing = (id: string) => id in W;
// Every drawing fades out before its box edge, so any tile mask, round or square, never cuts a glow.
const edgeMask = c => `<filter id="${c.u}edgeb" filterUnits="userSpaceOnUse" x="-20" y="-20" width="168" height="168"><feGaussianBlur stdDeviation="4.5"/></filter><mask id="${c.u}edge" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><rect x="7" y="7" width="114" height="114" rx="22" fill="#fff" filter="url(#${c.u}edgeb)"/></mask>`;
/**
 * Returns a world's drawing as an SVG string on a 128 unit square.
 * size is the size it shows at, in CSS pixels: it picks the level of detail.
 */
export function drawing(id: string, size: number, cls = 'pl-glyph pl-draw') {
  const c = context(id, size);
  return `<svg class="${cls}" viewBox="0 0 128 128" aria-hidden="true" focusable="false"><defs>${edgeMask(c)}</defs><g mask="url(#${c.u}edge)">${world(c, W[id])}</g></svg>`;
}
