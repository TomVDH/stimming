// Star catalog: the objects in Signal Brut, one drawing per object, for the tray and the bar (Tom, 2026-12-08: "add star chart icons too -- deep field as well").
// Each in three tones of its object's own colour, or in black and white for the article; no air, no side objects, no corner ticks.

/* ---------- the kit ---------- */
// The kit's types.
type Pt = [number, number];
type V3 = [number, number, number];
// A place on a sphere: latitude and longitude, in degrees.
type LatLon = [number, number];
type Rand = () => number;
// A gradient stop: its offset and its colour, or its opacity.
type Stop = [number, string];
// A light: its screen angle and its phase angle, in degrees.
interface Light { th: number; al: number }
interface Ball { cx?: number; cy?: number; R: number; flat?: number; roll?: number; lat0?: number; lon0?: number }
type Sphere = ReturnType<typeof sphere>;
// frame: the sheet's corner ticks; the toy never sets it.
type Ctx = ReturnType<typeof context> & { frame?: boolean };
type Pen = ReturnType<typeof bw>;
// One value per level of detail: chip, tile, hero.
type Lods = [number, number, number];
type Paint = (c: Ctx, S: Sphere, r: Rand, L: Light) => string;

const D = Math.PI / 180;
const f = (n: number) => +(+n).toFixed(2);
const f4 = (n: number) => +(+n).toFixed(4);
const ok = (l: number, c: number, h: number, a = 1) => `oklch(${l} ${c} ${h}${a < 1 ? ` / ${a}` : ''})`;
const rng = (seed: number): Rand => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (s: string) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const stops = (list: Stop[]) => list.map(([o, col]) => `<stop offset="${o}" stop-color="${col}"/>`).join('');
const fillp = (d: string, col: string, op = 1, x = '') => d ? `<path d="${d}" fill="${col}"${op < 1 ? ` opacity="${f(op)}"` : ''}${x}/>` : '';
const strk = (d: string, col: string, w: number, op = 1, x = '') => d ? `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f4(w)}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${f(op)}"` : ''}${x}/>` : '';

// The key light: its screen angle and its phase angle, in degrees. Every world shares it.
const KEY: Light = { th: -140, al: 80 };
const SUN = ok(0.93, 0.05, 80);

// A sphere seen from latitude lat0 and longitude lon0, turned by roll on the page.
function sphere({ cx = 64, cy = 64, R, flat = 1, roll = 0, lat0 = 0, lon0 = 0 }: Ball) {
  const s0 = Math.sin(lat0 * D), c0 = Math.cos(lat0 * D);
  const fl = Math.hypot(flat * c0, s0);
  const cr = Math.cos(roll * D), sr = Math.sin(roll * D);
  const raw = (lat: number, lon: number): V3 => {
    const p = lat * D, l = (lon - lon0) * D, cp = Math.cos(p);
    return [cp * Math.sin(l), c0 * Math.sin(p) - s0 * cp * Math.cos(l), s0 * Math.sin(p) + c0 * cp * Math.cos(l)];
  };
  const xy = (x: number, y: number): Pt => { const X = x * R, Y = -y * R * fl; return [cx + X * cr - Y * sr, cy + X * sr + Y * cr]; };
  // A point behind the limb moves out to the limb, so a filled shape stays closed.
  const P = (lat: number, lon: number): V3 => {
    let [x, y, m] = raw(lat, lon);
    if (m < 0) { const h = Math.hypot(x, y) || 1; x /= h; y /= h; }
    const [X, Y] = xy(x, y);
    return [X, Y, m];
  };
  const mu = (lat: number, lon: number) => raw(lat, lon)[2];
  const poly = (pts: LatLon[]) => pts.length ? 'M' + pts.map(p => { const [X, Y] = P(p[0], p[1]); return `${f(X)} ${f(Y)}`; }).join('L') + 'Z' : '';
  const line = (pts: LatLon[]) => {
    let d = '', pen = false;
    for (const p of pts) {
      const [X, Y, m] = P(p[0], p[1]);
      if (m < 0.005) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${f(X)} ${f(Y)}`; pen = true;
    }
    return d;
  };
  const dest = (lat: number, lon: number, brg: number, dist: number): LatLon => {
    const p = lat * D, b = brg * D, d = dist * D;
    const p2 = Math.asin(Math.sin(p) * Math.cos(d) + Math.cos(p) * Math.sin(d) * Math.cos(b));
    const l2 = lon * D + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p), Math.cos(d) - Math.sin(p) * Math.sin(p2));
    return [p2 / D, l2 / D];
  };
  // A small circle on the sphere; jit scales its radius by bearing.
  const cap = (lat: number, lon: number, rad: number, n = 28, jit?: (brg: number) => number) => Array.from({ length: n }, (_, i) => { const b = i / n * 360; return dest(lat, lon, b, rad * (jit ? jit(b) : 1)); });
  // A walk across the sphere: bend turns it each step, wig adds a wobble.
  const walk = (lat: number, lon: number, brg: number, len: number, n = 12, bend = 0, wig?: (i: number) => number) => {
    const pts: LatLon[] = [[lat, lon]];
    for (let i = 0; i < n; i++) { [lat, lon] = dest(lat, lon, brg, len / n); brg += bend + (wig ? wig(i) : 0); pts.push([lat, lon]); }
    return pts;
  };
  // A band between two latitudes; wob moves each edge by longitude.
  const band = (la: number, lb: number, wob: (lat: number, lon: number) => number = () => 0, n = 144) => {
    const A: LatLon[] = [], B: LatLon[] = [];
    for (let i = 0; i <= n; i++) { const lon = lon0 - 180 + 360 * i / n; A.push([la + wob(la, lon), lon]); B.unshift([lb + wob(lb, lon), lon]); }
    return poly([...A, ...B]);
  };
  // The light in the world's own frame: X east, Y north, Z to the eye at lon0.
  const Lb = (L: Light): V3 => {
    const sa = Math.sin(L.al * D), dx = sa * Math.cos(L.th * D), dy = sa * Math.sin(L.th * D), dz = Math.cos(L.al * D);
    const bx = dx * cr + dy * sr, up = dx * sr - dy * cr;
    return [bx, up * c0 + dz * s0, -up * s0 + dz * c0];
  };
  const vec = (lat: number, lon: number): V3 => { const p = lat * D, l = (lon - lon0) * D, cp = Math.cos(p); return [cp * Math.sin(l), Math.sin(p), cp * Math.cos(l)]; };
  const dot = (lat: number, lon: number, L: V3) => { const v = vec(lat, lon); return v[0] * L[0] + v[1] * L[1] + v[2] * L[2]; };
  const T = `translate(${f(cx)} ${f(cy)}) rotate(${f(roll)}) scale(${f4(R)} ${f4(R * fl)})`;
  const disc = (x = '') => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(R)}" ry="${f(R * fl)}" transform="rotate(${f(roll)} ${f(cx)} ${f(cy)})"${x}/>`;
  return { cx, cy, R, fl, roll, lat0, lon0, flat, P, mu, poly, line, dest, cap, walk, band, Lb, vec, dot, T, disc, xy };
}

// The lit part of a unit disc: light at angle a, phase al, both in radians.
function litPath(a: number, al: number) {
  const p = (s: number) => [Math.cos(a + s * Math.PI / 2), Math.sin(a + s * Math.PI / 2)];
  const [p1, p2] = [p(-1), p(1)], k = Math.cos(al);
  return `M${f4(p1[0])} ${f4(p1[1])}A1 1 0 0 1 ${f4(p2[0])} ${f4(p2[1])}A${f4(Math.max(Math.abs(k), 0.001))} 1 ${f(a / D)} 0 ${k > 0 ? 1 : 0} ${f4(p1[0])} ${f4(p1[1])}Z`;
}
// The terminator alone, as an open arc.
function termPath(a: number, al: number) {
  const p = (s: number) => [Math.cos(a + s * Math.PI / 2), Math.sin(a + s * Math.PI / 2)];
  const [p1, p2] = [p(-1), p(1)], k = Math.cos(al);
  return `M${f4(p2[0])} ${f4(p2[1])}A${f4(Math.max(Math.abs(k), 0.001))} 1 ${f(a / D)} 0 ${k > 0 ? 1 : 0} ${f4(p1[0])} ${f4(p1[1])}`;
}
// A crescent on the limb, faced to angle a: outer radius rr, inner edge k (1 is a hairline).
function crescent(a: number, k: number, rr = 1) {
  const p = (s: number) => [rr * Math.cos(a + s * Math.PI / 2), rr * Math.sin(a + s * Math.PI / 2)];
  const [p1, p2] = [p(-1), p(1)];
  return `M${f4(p1[0])} ${f4(p1[1])}A${f4(rr)} ${f4(rr)} 0 0 1 ${f4(p2[0])} ${f4(p2[1])}A${f4(rr * k)} ${f4(rr)} ${f(a / D)} 0 0 ${f4(p1[0])} ${f4(p1[1])}Z`;
}

// A drawing's context: its id prefix, its level of detail and its scale.
let serial = 0;
function context(id: string, size: number) {
  const u = `${id}-${serial++}-`;
  const lod = size <= 24 ? 0 : size <= 110 ? 1 : 2;
  const px = size / 128;
  const defs: string[] = [];
  const c = {
    u, lod, px, defs, size,
    id: (n: string) => u + n,
    url: (n: string) => `url(#${u}${n})`,
    // A width in units that never draws thinner than minPx pixels.
    lw: (units: number, minPx = 0.6) => Math.max(units, minPx / px),
    // Pick by level of detail: chip, tile, hero.
    pick: <T>(a: T, b: T, h: T): T => [a, b, h][lod],
    // A blur over a fixed box in user space, so a thin line never clips its own blur.
    // box 'unit' is for marks drawn in a world's unit frame; 'ring' for the ring plane.
    blur(name: string, sd: number, box: 'page' | 'unit' | 'ring' = 'page') {
      const [x, y, wd, ht] = { page: [-40, -40, 208, 208], unit: [-2.5, -2.5, 5, 5], ring: [-220, -220, 440, 440] }[box];
      if (!defs.some(d => d.includes(`id="${u}${name}"`))) defs.push(`<filter id="${u}${name}" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${wd}" height="${ht}"><feGaussianBlur stdDeviation="${f4(sd)}"/></filter>`);
      return `url(#${u}${name})`;
    },
  };
  return c;
}

// A wobble along a latitude: a few sines in longitude, their phases set by the edge.
const wobble = (r: Rand, amp: number, ks = [3, 7, 13, 23]) => {
  const ph = ks.map(() => r() * 100), w = [0.55, 0.28, 0.14, 0.07];
  return (lat: number, lon: number) => amp * ks.reduce((s, k, i) => s + w[i] * Math.sin(k * lon * D + ph[i] + lat * 0.37 * (i + 1)), 0);
};
// A ragged radius by bearing, for blots and maria.
const ragged = (r: Rand, amp = 1) => {
  const ph = [r() * 6.3, r() * 6.3, r() * 6.3, r() * 6.3];
  return (b: number) => 1 + amp * (0.1 * Math.sin(2 * b * D + ph[0]) + 0.07 * Math.sin(3 * b * D + ph[1]) + 0.05 * Math.sin(5 * b * D + ph[2]) + 0.03 * Math.sin(9 * b * D + ph[3]));
};
const blot = (S: Sphere, r: Rand, lat: number, lon: number, rad: number, amp = 1, n = 36) => S.poly(S.cap(lat, lon, rad, n, ragged(r, amp)));

/* ---------- surface marks ---------- */
// The crater gradient: the wall nearest the light in shadow, the far wall lit.
function craterDefs(c: Ctx, th: number, dark = ok(0.1, 0.01, 60, 0.5), lit = ok(0.98, 0.01, 85, 0.26)) {
  const x = Math.cos(th * D) * 0.5, y = Math.sin(th * D) * 0.5;
  c.defs.push(`<linearGradient id="${c.u}crat" x1="${f4(0.5 + x)}" y1="${f4(0.5 + y)}" x2="${f4(0.5 - x)}" y2="${f4(0.5 - y)}">${stops([[0, dark], [0.38, ok(0.1, 0.01, 60, 0.14)], [0.6, ok(0.5, 0, 0, 0)], [0.88, lit], [1, ok(0.98, 0.01, 85, 0.08)]])}</linearGradient>`);
}
const crater = (c: Ctx, S: Sphere, lat: number, lon: number, rad: number, x = '') => S.mu(lat, lon) < 0.06 ? '' : fillp(S.poly(S.cap(lat, lon, rad, rad > 3 ? 28 : 14)), c.url('crat'), 1, x);
// A field of craters: many small, few large, on the side that faces the eye.
function craters(c: Ctx, S: Sphere, r: Rand, { n, rmin, rmax, latMin = -90, latMax = 90, lonMin = -90, lonMax = 90, ejecta = 0 }: { n: Lods; rmin: number; rmax: number; latMin?: number; latMax?: number; lonMin?: number; lonMax?: number; ejecta?: number }) {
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
function rays(c: Ctx, S: Sphere, r: Rand, lat: number, lon: number, { n, len, col = ok(0.97, 0.01, 85), op = 0.5, w = 0.5 }: { n: Lods; len: number; col?: string; op?: number; w?: number }) {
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
const cliff = (c: Ctx, d: string, w = 1.2, op = 0.5) => `<g filter="${c.blur('cliff', 0.3)}">` + strk(d, ok(0.1, 0.01, 50), c.lw(w, 0.8), op) + strk(d, ok(0.96, 0.01, 80), c.lw(w * 0.45, 0.5), op * 0.7, ` transform="translate(${f(Math.cos(KEY.th * D) * w * 0.7)} ${f(Math.sin(KEY.th * D) * w * 0.7)})"`) + '</g>';
// Grain in two tones from fractal noise, held to the disc.
function mottle(c: Ctx, seed: number, freq: number, dark: number, light: number) {
  c.defs.push(`<filter id="${c.u}mot" filterUnits="userSpaceOnUse" x="0" y="0" width="128" height="128" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="4" seed="${seed % 997}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.2 0 0 0 -1.55"/></filter>`);
  c.defs.push(`<filter id="${c.u}mol" filterUnits="userSpaceOnUse" x="0" y="0" width="128" height="128" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${freq * 1.7}" numOctaves="3" seed="${(seed + 31) % 997}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -3.2 0 0 0 1.5"/></filter>`);
  return `<rect width="128" height="128" filter="${c.url('mot')}" opacity="${dark}"/><rect width="128" height="128" filter="${c.url('mol')}" opacity="${light}"/>`;
}
// A star: a white core, a soft glow and a flat flare.
function star(c: Ctx, x: number, y: number, s: number, col: string, flare = 1) {
  c.defs.push(`<radialGradient id="${c.u}sg">${stops([[0, '#fff'], [0.22, ok(0.97, 0.04, 85, 0.85)], [0.55, col.replace(')', ' / 0.25)')], [1, col.replace(')', ' / 0)')]])}</radialGradient>`);
  return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 5)}" fill="${c.url('sg')}"/>`
    + (flare ? `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(s * 13 * flare)}" ry="${f(c.lw(s * 0.32, 0.8))}" fill="${c.url('sg')}" opacity="0.9"/>` : '')
    + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(c.lw(s * 0.7, 1))}" fill="#fff"/>`;
}

/* ---------- a world ---------- */
type Shade = 'airless' | 'air' | 'giant' | 'glow';
// The air: its colour, each crescent's width and opacity, and a ring: offset, width, night opacity, opacity.
interface Air { col: string; w: number[]; op: number[]; ring?: [number, number, number?, number?] }
interface World extends Ball {
  key: string; base: string[]; light?: Light; night?: string; shade?: Shade; soft?: number;
  outline?: (S: Sphere) => string; rim?: string; rimW?: number; rimOp?: number; air?: Air;
  star?: string; haze?: number; ambient?: number; dusk?: string; grain?: number;
  surf?: Paint; back?: Paint; dark?: Paint; glow?: Paint; over?: Paint; front?: Paint;
}
// Layers: haze, back, night side, lit side under the terminator mask, limb shade, rim, air, front.
function world(c: Ctx, w: World) {
  const S = sphere(w), L = w.light ?? KEY, r = rng(hash(w.key) + 7);
  const a = (L.th - (w.roll ?? 0)) * D, al = L.al * D;
  const sa = Math.sin(al), sx = sa * Math.cos(a), sy = sa * Math.sin(a);
  const night = w.night ?? ok(0.08, 0.01, 260);
  const shadeK = ({ airless: [[0, 0], [0.55, 0.05], [0.82, 0.32], [1, 0.62]], air: [[0, 0], [0.35, 0.1], [0.72, 0.45], [1, 0.82]], giant: [[0, 0], [0.3, 0.08], [0.7, 0.42], [1, 0.8]], glow: [[0, 0], [0.6, 0.05], [1, 0.3]] } satisfies Record<Shade, Pt[]>)[w.shade ?? 'airless'];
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
  const air: Air = w.air ?? { col: rim, w: [1.2], op: [0.12] };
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
function rgb(L: number, C: number, H: number) {
  const a = C * Math.cos(H * D), b = C * Math.sin(H * D);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return lin.map(v => { v = Math.max(0, Math.min(1, v)); return f4(v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055); });
}
const fade = (col: string, a: number) => col.replace(')', ` / ${f(a)})`);
let PK = 0;
const uid = (c: Ctx) => `${c.u}k${PK++}`;

// A flat lens flare across a light, as an anamorphic lens draws it.
function flare(c: Ctx, x: number, y: number, len: number, col: string, op: number, th = 0.9) {
  const k = uid(c);
  c.defs.push(`<radialGradient id="${k}">${stops([[0, ok(1, 0, 0, 0.95)], [0.12, fade(col, 0.55)], [0.5, fade(col, 0.12)], [1, fade(col, 0)]])}</radialGradient>`);
  return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(len)}" ry="${f(c.lw(th, 0.8))}" fill="url(#${k})" opacity="${f(op)}"/>`;
}
// Diffraction spikes: each angle is a line through the light; [angle, reach] shortens one.
function spikes(c: Ctx, x: number, y: number, L: number, angs: (number | Pt)[], col: string, op = 0.8, w = 0.6) {
  const k = uid(c);
  c.defs.push(`<radialGradient id="${k}" gradientUnits="userSpaceOnUse" cx="${f(x)}" cy="${f(y)}" r="${f(L)}">${stops([[0, '#fff'], [0.2, fade(col, 0.85)], [0.6, fade(col, 0.25)], [1, fade(col, 0)]])}</radialGradient>`);
  const one = (a: number, l: number, wd: number) => { const dx = Math.cos(a * D), dy = Math.sin(a * D), p = (u: number, v: number) => `${f(x + dx * u - dy * v)} ${f(y + dy * u + dx * v)}`; return `M${p(l, 0)}L${p(0, wd)}L${p(-l, 0)}L${p(0, -wd)}Z`; };
  return angs.map(a => { const [an, kk] = Array.isArray(a) ? a : [a, 1]; return fillp(one(an, L * kk, c.lw(w * 3, 1.4)), `url(#${k})`, 0.22 * op) + fillp(one(an, L * kk, c.lw(w, 0.6)), `url(#${k})`, op); }).join('');
}
const HUBBLE = [45, 135], JWST: (number | Pt)[] = [90, 30, 150, [0, 0.45]];
// A point of light: a glow, a white core, spikes and a flare if asked.
function point(c: Ctx, x: number, y: number, sz: number, col: string, o: { glow?: number; spikes?: number; angs?: (number | Pt)[]; spOp?: number; spW?: number; flare?: number; flOp?: number } = {}) {
  const k = uid(c);
  c.defs.push(`<radialGradient id="${k}">${stops([[0, '#fff'], [0.18, fade(col, 0.85)], [0.5, fade(col, 0.22)], [1, fade(col, 0)]])}</radialGradient>`);
  let s = `<circle cx="${f(x)}" cy="${f(y)}" r="${f(c.lw(sz * (o.glow ?? 6), 3))}" fill="url(#${k})"/>`;
  if (o.spikes) s += spikes(c, x, y, o.spikes, o.angs ?? [0, 90], col, o.spOp ?? 0.8, o.spW ?? 0.5);
  if (o.flare) s += flare(c, x, y, o.flare, col, o.flOp ?? 0.6, 0.5);
  return s + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(c.lw(sz * 0.55, 1))}" fill="#fff"/>`;
}
// A star field: faint points, a few brighter.
function field(c: Ctx, r: Rand, n: Lods, o: { box?: [number, number, number, number]; avoid?: V3[]; big?: number; col?: string; op?: number } = {}) {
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
function cloud(c: Ctx, shape: string, col: V3, o: { gain?: number; bias?: number; type?: 'fractalNoise' | 'turbulence'; freq?: number; oct?: number; seed?: number; blur?: number; soft?: number; base?: number; op?: number } = {}) {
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
function glow(c: Ctx, x: number, y: number, rx: number, ry: number, col: string, op: number, rot = 0) {
  const k = uid(c);
  c.defs.push(`<radialGradient id="${k}">${stops([[0, fade(col, op)], [0.45, fade(col, op * 0.35)], [1, fade(col, 0)]])}</radialGradient>`);
  return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" transform="rotate(${f(rot)} ${f(x)} ${f(y)})" fill="url(#${k})"/>`;
}
// A far galaxy: a bright core in a soft oval.
function galaxy(c: Ctx, x: number, y: number, rx: number, ry: number, rot: number, col: string, op = 1) {
  const k = uid(c);
  c.defs.push(`<radialGradient id="${k}">${stops([[0, ok(0.97, 0.03, 85)], [0.15, fade(col, 0.85)], [0.5, fade(col, 0.3)], [1, fade(col, 0)]])}</radialGradient>`);
  return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(c.lw(rx, 1.2))}" ry="${f(c.lw(ry, 0.9))}" transform="rotate(${f(rot)} ${f(x)} ${f(y)})" fill="url(#${k})" opacity="${op}"/>`;
}
// A lensed arc: a thin crescent that tapers at both ends.
function lensArc(c: Ctx, x: number, y: number, r: number, a0: number, a1: number, w: number, col: string, op = 0.8) {
  const P: Pt[] = [], Q: Pt[] = [], n = 48;
  for (let i = 0; i <= n; i++) { const t = i / n, a = (a0 + (a1 - a0) * t) * D, hw = w / 2 * Math.sin(Math.PI * t) ** 0.7; P.push([x + (r + hw) * Math.cos(a), y + (r + hw) * Math.sin(a)]); Q.unshift([x + (r - hw) * Math.cos(a), y + (r - hw) * Math.sin(a)]); }
  return fillp('M' + [...P, ...Q].map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z', col, op, ` filter="${c.blur('arc' + PK++, c.lw(w * 0.14, 0.6))}"`);
}
const shapePath = (pts: Pt[]) => 'M' + pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z';
// A teardrop: a star pulled toward a neighbour along dir.
const drop = (x: number, y: number, R: number, dir: number, k = 0.35, p = 4) => shapePath(Array.from({ length: 96 }, (_, i) => { const t = i / 96 * 2 * Math.PI, rr = R * (1 + k * Math.max(0, Math.cos(t)) ** p); return [x + rr * Math.cos(t + dir * D), y + rr * Math.sin(t + dir * D)]; }));
// A Cassini oval: two stars that share one skin.
const peanut = (x: number, y: number, a: number, b: number, rot = 0) => shapePath(Array.from({ length: 144 }, (_, i) => { const t = i / 144 * 2 * Math.PI, r2 = a * a * Math.cos(2 * t) + Math.sqrt(b ** 4 - a ** 4 * Math.sin(2 * t) ** 2), rr = Math.sqrt(Math.max(r2, 0)); return [x + rr * Math.cos(t + rot * D), y + rr * Math.sin(t + rot * D)]; }));
// A rounded square, for dust shells.
const squircle = (x: number, y: number, rx: number, ry: number, n: number, rot: number) => shapePath(Array.from({ length: 120 }, (_, i) => { const t = i / 120 * 2 * Math.PI, cs = Math.cos(t), sn = Math.sin(t), px = rx * Math.sign(cs) * Math.abs(cs) ** (2 / n), py = ry * Math.sign(sn) * Math.abs(sn) ** (2 / n), cr = Math.cos(rot * D), sr = Math.sin(rot * D); return [x + px * cr - py * sr, y + px * sr + py * cr]; }));
// A dipole field line, L across, on one side of the axis.
const dipole = (x: number, y: number, L: number, rot: number, side: number) => { const cr = Math.cos(rot * D), sr = Math.sin(rot * D); return 'M' + Array.from({ length: 40 }, (_, i) => { const th = 0.14 + (Math.PI - 0.28) * i / 39, rr = L * Math.sin(th) ** 2, px = side * rr * Math.sin(th), py = -rr * Math.cos(th); return `${f(x + px * cr - py * sr)} ${f(y + px * sr + py * cr)}`; }).join('L'); };

// A sunspot: a dark umbra in a paler penumbra, ragged at the edge.
const spot = (S: Sphere, la: number, lo: number, rad: number, um = ok(0.2, 0.06, 40), pen = ok(0.42, 0.1, 50)) => S.mu(la, lo) < 0.05 ? '' : fillp(S.poly(S.cap(la, lo, rad * 1.9, 24, ragged(rng((la * 99 + lo) | 0), 1.2))), pen, 0.6) + fillp(S.poly(S.cap(la, lo, rad, 18, ragged(rng((lo * 77 + la) | 0), 1.5))), um, 0.9);

// ch, L and h are the face's chroma, lightness and hue; shape is its outline when it is no disc.
interface Face extends Ball {
  h: number; ch?: number; L?: number; shape?: string; corona?: number; coronaOp?: number; hx?: number; hy?: number;
  gran?: number; freq?: number; grav?: number; streak?: number; streakLen?: number;
  back?: (S: Sphere) => string; spots?: (S: Sphere) => string; over?: (S: Sphere) => string;
}
// A star's face: a white-hot core, granules, spots, a limb that darkens and reddens, a corona.
function starFace(c: Ctx, o: Face) {
  const cx = o.cx ?? 64, cy = o.cy ?? 64, R = o.R, h = o.h, ch = o.ch ?? 0.12, L = o.L ?? 0.8, k = uid(c);
  const S = sphere({ cx, cy, R, flat: o.flat ?? 1, roll: o.roll ?? 0, lat0: o.lat0 ?? 12, lon0: 0 });
  const mid = ok(L, ch, h), hot = ok(Math.min(0.995, L + 0.16), ch * 0.35, h), deep = ok(L * 0.42, Math.min(0.2, ch * 1.1), h - 8);
  const shape = o.shape ? (x: string) => `<path d="${o.shape}"${x}/>` : (x: string) => S.disc(x);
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
const proms = (c: Ctx, S: Sphere, list: V3[], col: string) => `<g filter="${c.blur('prom', c.pick(0.6, 0.6, 0.65))}" opacity="0.75">` + list.map(([a, hgt, wd]) => {
  const o = [Math.cos(a * D), Math.sin(a * D)], e = (s2: number) => [S.cx + S.R * 0.98 * Math.cos((a + s2 * 6 * wd) * D), S.cy + S.R * 0.98 * Math.sin((a + s2 * 6 * wd) * D)];
  const [p1, p2] = [e(-1), e(1)], q = hgt * 1.5;
  const d = `M${f(p1[0])} ${f(p1[1])}C${f(p1[0] + o[0] * q)} ${f(p1[1] + o[1] * q)} ${f(p2[0] + o[0] * q)} ${f(p2[1] + o[1] * q)} ${f(p2[0])} ${f(p2[1])}`;
  return strk(d, col, c.lw(3 * wd, 1.4), 0.22) + strk(d, col, c.lw(0.9 * wd, 0.7), 0.6);
}).join('') + '</g>';
// Coronal streamers: long pale wisps off the limb.
const streamers = (c: Ctx, r: Rand, S: Sphere, col: string, n: number) => {
  let s = '';
  for (let i = 0; i < c.pick(0, n, n); i++) {
    const a = (r() * 360) * D, w = 0.22 + r() * 0.2, L = S.R * (1.7 + r() * 0.8), p = (s2: number) => [S.cx + S.R * Math.cos(a + s2 * w), S.cy + S.R * Math.sin(a + s2 * w)], [p1, p2] = [p(-1), p(1)];
    s += fillp(`M${f(p1[0])} ${f(p1[1])}Q${f(S.cx + L * 0.7 * Math.cos(a - 0.05))} ${f(S.cy + L * 0.7 * Math.sin(a - 0.05))} ${f(S.cx + L * Math.cos(a))} ${f(S.cy + L * Math.sin(a))}Q${f(S.cx + L * 0.7 * Math.cos(a + 0.05))} ${f(S.cy + L * 0.7 * Math.sin(a + 0.05))} ${f(p2[0])} ${f(p2[1])}Z`, col, 0.07);
  }
  return `<g filter="${c.blur('strm', 3.6)}">${s}</g>`;
};

// A black hole: its shadow, the photon ring, the disc behind and in front, the far disc lensed over the top.
// rs: the shadow's radius. ri, ro: the disc's inner and outer radius. t: its tilt. arch, under: the lensed parts.
interface Hole { cx?: number; cy?: number; rs: number; ro: number; ri?: number; t?: number; roll?: number; hot?: string; warm?: string; cool?: string; sym?: boolean; arch?: number; archV?: number; under?: number; underOp?: number; lens?: number }
function hole(c: Ctx, o: Hole) {
  const k = uid(c), { cx = 64, cy = 64, rs, ro, t = 0.2, roll = 0 } = o, ri = o.ri ?? rs * 1.6;
  const hot = o.hot ?? ok(0.98, 0.03, 88), warm = o.warm ?? ok(0.8, 0.13, 62), cool = o.cool ?? ok(0.52, 0.15, 40);
  c.defs.push(`<linearGradient id="${k}d" x1="0" y1="0" x2="1" y2="0">${stops(o.sym ? [[0, warm], [0.3, hot], [0.7, hot], [1, warm]] : [[0, hot], [0.35, warm], [1, cool]])}</linearGradient>`);
  c.defs.push(`<radialGradient id="${k}g">${stops([[0, fade(warm, 0.5)], [0.5, fade(warm, 0.16)], [1, fade(warm, 0)]])}</radialGradient>`);
  c.defs.push(`<clipPath id="${k}b"><rect x="-200" y="-200" width="400" height="200"/></clipPath><clipPath id="${k}f"><rect x="-200" y="0" width="400" height="200"/></clipPath>`);
  const ann = (r1: number, r2: number, ty: number) => `M${f(-r2)} 0A${f(r2)} ${f(r2 * ty)} 0 1 1 ${f(r2)} 0A${f(r2)} ${f(r2 * ty)} 0 1 1 ${f(-r2)} 0ZM${f(-r1)} 0A${f(r1)} ${f(r1 * ty)} 0 1 0 ${f(r1)} 0A${f(r1)} ${f(r1 * ty)} 0 1 0 ${f(-r1)} 0Z`;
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
function ehtRing(c: Ctx, x: number, y: number, r: number, w: number, peak: number, knots: number[] = []) {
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
function body(c: Ctx, spec: World) {
  const b = context(c.u + 'w' + PK++, c.size);
  const s = world(b, spec);
  c.defs.push(...b.defs);
  return s;
}

/* ---------- Signal Brut ---------- */
// Signal Brut (Tom, 2026-12-07: "brut is a complete redesign -- in line with the signal stim design style"):
// the flash box's language on objects. Flat white and one ink on the dark ground, hard edges, hairlines,
// hatching for shade, flat diamonds for spikes. No blur, no gradient, no glow.
const BW = '#fff', BG1 = 'oklch(0.66 0.01 275)', BG2 = 'oklch(0.4 0.014 275)', BGD = 'oklch(0.16 0.012 275)';
// The weights: a hairline, a line and a bold line, never thinner than a device pixel.
const bw = (c: Ctx) => ({ hair: c.lw(0.7, 1), line: c.lw(1.4, 1.3), bold: c.lw(2.6, 2) });
// Hatching: parallel lines gap apart at an angle; at chip size a flat tone stands in.
function hatch(c: Ctx, gap: number, rot: number, col = BW, w?: number) {
  if (!c.lod) return BG2;
  const id = `${c.u}h${String(gap).replace('.', '_')}_${rot}_${col.length}`;
  const wd = w ?? c.lw(0.55, 0.9);
  if (!c.defs.some(d => d.includes(`id="${id}"`))) c.defs.push(`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${gap}" height="${gap}" patternTransform="rotate(${rot})"><rect width="${f4(wd)}" height="${gap}" fill="${col}"/></pattern>`);
  return `url(#${id})`;
}
// Halftone: dots on a grid, for a face that is neither lit nor dark.
function halftone(c: Ctx, gap: number, r: number, col = BW) {
  if (!c.lod) return BG1;
  const id = `${c.u}d${String(gap).replace('.', '_')}_${String(r).replace('.', '_')}`;
  if (!c.defs.some(d => d.includes(`id="${id}"`))) c.defs.push(`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${gap}" height="${gap}" patternTransform="rotate(45)"><circle cx="${gap / 2}" cy="${gap / 2}" r="${f4(c.lw(r, 0.6))}" fill="${col}"/></pattern>`);
  return `url(#${id})`;
}
// A flat diamond spike through a point, as the bar's main controls are diamonds.
const bspike = (x: number, y: number, L: number, w: number, a: number) => { const dx = Math.cos(a * D), dy = Math.sin(a * D), p = (u: number, v: number) => `${f(x + dx * u - dy * v)} ${f(y + dy * u + dx * v)}`; return `M${p(L, 0)}L${p(0, w)}L${p(-L, 0)}L${p(0, -w)}Z`; };
const bstar = (c: Ctx, x: number, y: number, L: number, angs = [0, 90], col = BW) => angs.map(a => fillp(bspike(x, y, L, c.lw(Math.min(L * 0.07, 1.8), 1), a), col)).join('') + `<rect x="${f(x - c.lw(1.2, 1.5))}" y="${f(y - c.lw(1.2, 1.5))}" width="${f(c.lw(2.4, 3))}" height="${f(c.lw(2.4, 3))}" fill="${col}" transform="rotate(45 ${f(x)} ${f(y)})"/>`;
// Corner ticks: the frame the flash box draws, at hero and tile size only.
// Sheet chrome only (Tom, 2026-12-08: "take off the corner notches for any actual export"): a drawing gets them only when the sheet sets c.frame.
const bframe = (c: Ctx) => c.frame && c.lod ? [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => strk(`M${64 - sx * 56} ${64 - sy * 48}L${64 - sx * 56} ${64 - sy * 56}L${64 - sx * 48} ${64 - sy * 56}`, BG2, bw(c).hair)).join('') : '';
const bring = (c: Ctx, x: number, y: number, rx: number, ry: number, rot: number, col = BW, w?: number) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" transform="rotate(${f(rot)} ${f(x)} ${f(y)})" fill="none" stroke="${col}" stroke-width="${f4(w ?? bw(c).hair)}"/>`;
let BPK = 0;
// A lit body: flat white where lit, hatched through the dusk, a hairline round the night side.
// marks(S, w) cut the features out of the white in dark ink; night(S, w) draws on the dark side.
type Marks = (S: Sphere, w: Pen) => string;
interface Planet extends Ball { th?: number; al?: number; lit?: string; back?: Marks; marks?: Marks; night?: Marks; front?: Marks }
function bplanet(c: Ctx, o: Planet) {
  const S = sphere(o), w = bw(c), id = `${c.u}bp${BPK++}`;
  const a = ((o.th ?? KEY.th) - (o.roll ?? 0)) * D, al = (o.al ?? KEY.al) * D;
  c.defs.push(`<clipPath id="${id}d">${S.disc()}</clipPath><clipPath id="${id}l"><path d="${litPath(a, al)}" transform="${S.T}"/></clipPath><clipPath id="${id}k"><path d="${litPath(a, Math.min(al + 0.45, 3.1))}" transform="${S.T}"/></clipPath>`);
  let s = (o.back ? o.back(S, w) : '') + S.disc(` fill="${BGD}"`) + `<g clip-path="url(#${id}d)">`;
  s += `<g clip-path="url(#${id}k)"><rect width="128" height="128" fill="${hatch(c, c.pick(3, 2.6, 2.1), o.th ?? KEY.th)}"/></g>`;
  s += `<g clip-path="url(#${id}l)"><rect width="128" height="128" fill="${o.lit ?? BW}"/>${o.marks ? o.marks(S, w) : ''}</g>`;
  if (o.night) s += o.night(S, w);
  s += '</g>' + S.disc(` fill="none" stroke="${BG2}" stroke-width="${f4(w.hair)}"`);
  return s + (o.front ? o.front(S, w) : '');
}
// An arc just off the limb, on the lit side: air, or a halo's edge.
const limbArc = (S: Pick<Sphere, 'cx' | 'cy' | 'R'>, off: number, span: number, col: string, wd: number, th = KEY.th) => { const r = S.R + off, a0 = (th - span) * D, a1 = (th + span) * D; return (off > 0 ? '<g class="air">' : '<g>') + strk(`M${f(S.cx + r * Math.cos(a0))} ${f(S.cy + r * Math.sin(a0))}A${f(r)} ${f(r)} 0 0 1 ${f(S.cx + r * Math.cos(a1))} ${f(S.cy + r * Math.sin(a1))}`, col, wd) + '</g>'; };
// A star's face in brut: a flat white disc, its limb engraved in halftone, the corona as hairline rings, a flat flare line.
interface Sun { cx?: number; cy?: number; R: number; rings?: number; flare?: number; limb?: number; face?: string; ink?: string; back?: (w: Pen) => string; marks?: (w: Pen) => string; front?: (w: Pen) => string }
function bsun(c: Ctx, o: Sun) {
  const { cx = 64, cy = 64, R } = o, w = bw(c), id = `${c.u}bs${BPK++}`;
  c.defs.push(`<clipPath id="${id}">${`<circle cx="${cx}" cy="${cy}" r="${R}"/>`}</clipPath>`);
  let s = '', a = '';
  for (let i = 0; i < (o.rings ?? 3); i++) a += `<circle cx="${cx}" cy="${cy}" r="${f(R * (1.18 + i * 0.2 + i * i * 0.04))}" fill="none" stroke="${i ? BG2 : BG1}" stroke-width="${f4(w.hair)}"${i === 2 ? ` stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(3, 3))}"` : ''}/>`;
  if (o.flare !== 0) a += strk(`M${f(cx - R * 2.2)} ${cy}L${f(cx + R * 2.2)} ${cy}`, BG1, w.hair);
  // The corona rings and the flare line are air: the Air switch shows them (Tom, 2026-12-08: "no air arcs for the suns too").
  if (a) s += `<g class="air">${a}</g>`;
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
const BR: Record<string, (c: Ctx) => string> = {
  // Przybylski's star: the strangest spectrum known; the star white, its light split below into a ruled spectrum barred with dark lines.
  przyb: c => { const r = rng(74), w = bw(c), x0 = 14, x1 = 114, y = 96, h = c.pick(12, 10, 9); let bars = '';
    for (let i = 0; i < c.pick(5, 22, 54); i++) { const x = x0 + (x1 - x0) * r(), wd = c.lw(0.3 + r() ** 2 * 1.6, 0.8); bars += `<rect x="${f(x)}" y="${y}" width="${f(wd)}" height="${h}" fill="${BGD}"/>`; }
    const band = [290, 250, 200, 150, 105, 75, 45, 25].map((hh, i) => `<rect x="${f(x0 + i * (x1 - x0) / 8)}" y="${y}" width="${f((x1 - x0) / 8 + 0.2)}" height="${h}" fill="${ok(0.66, 0.12, hh)}"/>`).join('');
    return bsun(c, { cy: 50, R: 30, rings: 2, flare: 0, ink: ok(0.9, 0.09, 100) }) + strk(`M64 80L64 ${y - 3}`, BG1, w.hair, 1, ` stroke-dasharray="${f(c.lw(1.5, 2))} ${f(c.lw(2, 2))}"`) + band + bars + `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" fill="none" stroke="${BW}" stroke-width="${f4(w.hair)}"/>`; },
  // Mothra: a pair of stars magnified on a lensed arc; the arc in hatch, the pair as two flat diamonds, the lensing cluster galaxy an oval.
  mothra: c => { const w = bw(c), arc = (r1: number, r2: number) => `M${f(30 + r2 * Math.cos(-92 * D))} ${f(140 + r2 * Math.sin(-92 * D))}A${r2} ${r2} 0 0 1 ${f(30 + r2 * Math.cos(-40 * D))} ${f(140 + r2 * Math.sin(-40 * D))}L${f(30 + r1 * Math.cos(-40 * D))} ${f(140 + r1 * Math.sin(-40 * D))}A${r1} ${r1} 0 0 0 ${f(30 + r1 * Math.cos(-92 * D))} ${f(140 + r1 * Math.sin(-92 * D))}Z`;
    return `<ellipse cx="30" cy="98" rx="16" ry="11" transform="rotate(-20 30 98)" fill="${halftone(c, c.pick(3, 2.4, 2), 0.7, BG1)}"/>` + bring(c, 30, 98, 16, 11, -20, BG1, w.hair) + bring(c, 58, 116, 7, 5, 10, BG1, w.hair)
      + fillp(arc(100, 107), hatch(c, c.pick(3, 2.2, 1.8), 60, ok(0.86, 0.12, 85))) + strk(`M${f(30 + 107 * Math.cos(-92 * D))} ${f(140 + 107 * Math.sin(-92 * D))}A107 107 0 0 1 ${f(30 + 107 * Math.cos(-40 * D))} ${f(140 + 107 * Math.sin(-40 * D))}`, ok(0.86, 0.12, 85), w.line)
      + bstar(c, 84, 50, 12, [0, 90]) + bstar(c, 90, 56, 8, [0, 90]); },
  // UHZ1: a black hole already huge in the young universe; the galaxy a small halftone oval, its X-ray glow as dashed rings, the cluster round it.
  uhz1: c => { const w = bw(c); return [[20, 30, 9, 6, 30], [104, 26, 7, 5, -10], [100, 104, 11, 8, 40], [28, 100, 6, 4, -20]].map(([x, y, rx, ry, rot]) => bring(c, x, y, rx, ry, rot, BG2, w.hair) + `<ellipse cx="${x}" cy="${y}" rx="${f(rx * 0.35)}" ry="${f(ry * 0.35)}" transform="rotate(${rot} ${x} ${y})" fill="${BG2}"/>`).join('')
    + [30, 22].map((rr, i) => `<circle cx="66" cy="62" r="${rr}" fill="none" stroke="${i ? BW : BG1}" stroke-width="${f4(i ? w.line : w.hair)}" stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(i ? 2 : 3, 3))}"/>`).join('')
    + `<ellipse cx="66" cy="62" rx="12" ry="8" transform="rotate(20 66 62)" fill="${halftone(c, c.pick(3, 2.4, 2), 0.75, ok(0.66, 0.16, 20))}"/>` + bstar(c, 66, 62, 9, [0, 90]); },
  // MoM-z14: the farthest galaxy confirmed, a red speck from the dawn of time; the speck a red square in a targeting bracket among tiny ovals.
  momz14: c => { const r = rng(75), w = bw(c); let s = '';
    for (let i = 0; i < c.pick(3, 12, 26); i++) { const x = 8 + r() * 112, y = 8 + r() * 112; if (Math.hypot(x - 64, y - 64) < 20) continue; s += bring(c, x, y, 1.6 + r() * 3.4, 1 + r() * 2, r() * 180, BG1, w.hair); }
    const t = 14, g = 5, br = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => strk(`M${64 + sx * t} ${64 + sy * (t - g)}L${64 + sx * t} ${64 + sy * t}L${64 + sx * (t - g)} ${64 + sy * t}`, BW, w.line)).join('');
    const z = c.lw(4, 3.4);
    return s + br + `<rect x="${f(64 - z / 2)}" y="${f(64 - z / 2)}" width="${f(z)}" height="${f(z)}" fill="${ok(0.6, 0.18, 25)}" transform="rotate(45 64 64)"/>`; },
  // The Einstein Cross: one quasar seen four times round the galaxy that bends its light; the galaxy a halftone oval, four flat diamonds round it.
  eincross: c => { const w = bw(c); return `<circle cx="64" cy="64" r="22" fill="none" stroke="${BG2}" stroke-width="${f4(w.hair)}" stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(3, 3))}"/>`
    + `<ellipse cx="64" cy="64" rx="18" ry="11" transform="rotate(32 64 64)" fill="${halftone(c, c.pick(3, 2.4, 2), 0.75, BG1)}"/><ellipse cx="64" cy="64" rx="6" ry="4" transform="rotate(32 64 64)" fill="${BG1}"/>`
    + [[64, 42, 11], [64, 86, 10], [43, 66, 10], [85, 62, 8]].map(([x, y, L]) => bstar(c, x, y, L, [0, 90])).join(''); },
  // 3C 273: the first quasar, a point like a star firing a jet across its galaxy; the jet a line with square knots, the host a halftone oval.
  qso: c => { const w = bw(c); return `<ellipse cx="50" cy="50" rx="26" ry="18" transform="rotate(30 50 50)" fill="${halftone(c, c.pick(3, 2.8, 2.4), 0.5, BG1)}"/>` + bring(c, 50, 50, 26, 18, 30, BG2, w.hair)
    + strk('M56 56L114 108', BW, w.line) + (c.lod ? [0.35, 0.5, 0.65, 0.8].map(t => { const x = 56 + 58 * t, y = 56 + 52 * t, z = c.lw(2.4, 2); return `<rect x="${f(x - z / 2)}" y="${f(y - z / 2)}" width="${f(z)}" height="${f(z)}" fill="${ok(0.86, 0.06, 260)}" transform="rotate(42 ${f(x)} ${f(y)})"/>`; }).join('') : '')
    + bstar(c, 50, 50, 40, [0, 90]) + `<circle cx="50" cy="50" r="${f(c.lw(3.2, 2))}" fill="${BW}"/>`; },
  // Powehi, in M87: the first black hole ever pictured, a ring of fire; drawn as a thick ring brightest below, the shadow cut out, swirls ruled.
  powehi: c => { const w = bw(c); let sw = ''; if (c.lod) for (let i = 0; i < 16; i++) { const a = i * 22.5; sw += strk(`M${f(64 + 22 * Math.cos(a * D))} ${f(64 + 22 * Math.sin(a * D))}Q${f(64 + 30 * Math.cos((a + 14) * D))} ${f(64 + 30 * Math.sin((a + 14) * D))} ${f(64 + 36 * Math.cos((a + 32) * D))} ${f(64 + 36 * Math.sin((a + 32) * D))}`, BGD, w.hair); }
    return `<path fill-rule="evenodd" d="M24 64a40 40 0 1 0 80 0a40 40 0 1 0 -80 0ZM46 64a18 18 0 1 1 36 0a18 18 0 1 1 -36 0Z" fill="${halftone(c, c.pick(3, 2.4, 2), 0.75, BW)}"/>`
      + `<path d="M24 64A40 40 0 0 0 104 64L82 64A18 18 0 0 1 46 64Z" fill="${BW}"/>` + sw
      + `<circle cx="64" cy="64" r="40" fill="none" stroke="${ok(0.72, 0.16, 55)}" stroke-width="${f4(w.line)}"/><circle cx="64" cy="64" r="18" fill="${BGD}" stroke="${BG1}" stroke-width="${f4(w.hair)}"/>`; },
  // V838 Monocerotis: a flash lit up shells of dust ring by ring; the shells as nested rings in three kinds of line, the star a red burst.
  v838: c => { const r = rng(73), w = bw(c); let s = '';
    for (const [rr, kind] of [[58, 0], [50, 1], [42, 2], [34, 1], [26, 0], [18, 2], [12, 1]]) { const k = 0.9 + r() * 0.06, rot = (r() - 0.5) * 30; s += kind === 0 ? bring(c, 64, 64, rr, rr * k, rot, BG2, w.hair) : kind === 1 ? bring(c, 64, 64, rr, rr * k, rot, BW, w.line) : `<ellipse cx="64" cy="64" rx="${rr}" ry="${f(rr * k)}" transform="rotate(${f(rot)} 64 64)" fill="none" stroke="${BG1}" stroke-width="${f4(w.hair)}" stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(3, 3))}"/>`; }
    return `<path fill-rule="evenodd" d="M14 64a50 46 0 1 0 100 0a50 46 0 1 0 -100 0ZM22 64a42 38 0 1 1 84 0a42 38 0 1 1 -84 0Z" fill="${hatch(c, c.pick(3, 2.6, 2.2), 30, BG2)}"/>` + s + bstar(c, 64, 64, 20, [45, 135], ok(0.6, 0.17, 35)) + `<circle cx="64" cy="64" r="${f(c.lw(2.6, 2))}" fill="${ok(0.6, 0.17, 35)}"/>`; },
  // Quasi-star: a black hole growing inside a vast young star; the envelope in halftone, the core burning through white, the hole a black dot.
  quasi: c => { const w = bw(c); return bsun(c, { R: 50, rings: 1, flare: 0, limb: 0, face: halftone(c, c.pick(3, 3, 2.8), 0.85, BW), ink: ok(0.6, 0.19, 35),
    marks: () => `<circle cx="64" cy="64" r="22" fill="${halftone(c, c.pick(3, 2.2, 1.8), 0.9, BW)}"/><circle cx="64" cy="64" r="14" fill="${BW}"/><circle cx="64" cy="64" r="${f(c.lw(3.4, 2))}" fill="${BGD}"/><circle cx="64" cy="64" r="${f(c.lw(5.4, 3))}" fill="none" stroke="${BGD}" stroke-width="${f4(w.hair)}"/>` }); },
  // Earendel: one star, lensed into view on a cluster's arc; the arc a hatched crescent, the star a flat diamond on it, cluster galaxies as ovals.
  earendel: c => { const w = bw(c), arc = (r1: number, r2: number) => `M${f(64 + r2 * Math.cos(-122 * D))} ${f(150 + r2 * Math.sin(-122 * D))}A${r2} ${r2} 0 0 1 ${f(64 + r2 * Math.cos(-58 * D))} ${f(150 + r2 * Math.sin(-58 * D))}L${f(64 + r1 * Math.cos(-58 * D))} ${f(150 + r1 * Math.sin(-58 * D))}A${r1} ${r1} 0 0 0 ${f(64 + r1 * Math.cos(-122 * D))} ${f(150 + r1 * Math.sin(-122 * D))}Z`;
    return fillp(arc(104, 112), hatch(c, c.pick(3, 2.2, 1.8), 90, ok(0.66, 0.12, 40))) + strk(`M${f(64 + 112 * Math.cos(-122 * D))} ${f(150 + 112 * Math.sin(-122 * D))}A112 112 0 0 1 ${f(64 + 112 * Math.cos(-58 * D))} ${f(150 + 112 * Math.sin(-58 * D))}`, ok(0.66, 0.12, 40), w.line)
      + [[30, 100, 7, 5, 20], [94, 108, 9, 6, -30], [70, 120, 5, 4, 0]].map(([x, y, rx, ry, rot]) => bring(c, x, y, rx, ry, rot, BG1, w.hair) + `<ellipse cx="${x}" cy="${y}" rx="${f(rx * 0.35)}" ry="${f(ry * 0.35)}" transform="rotate(${rot} ${x} ${y})" fill="${BG1}"/>`).join('')
      + bstar(c, 64, 41, 16, [0, 90]) + `<circle cx="64" cy="41" r="${f(c.lw(2, 1.8))}" fill="${BW}"/>`; },
  // SGR 1806-20, the magnetar: a city-sized star in twisted field loops; the loops as hairlines in ink, the flare's shock a dashed ring.
  magnetar: c => { const w = bw(c); let s = '';
    for (const [i, L] of c.pick([34, 54], [24, 38, 54], [18, 26, 36, 46, 58]).entries()) for (const side of [-1, 1]) s += strk(dipole(64, 64, L, -18 + side * 4, side), i % 2 ? BG1 : ok(0.74, 0.14, 295), i % 2 ? w.hair : w.line);
    return `<circle cx="64" cy="64" r="58" fill="none" stroke="${BG2}" stroke-width="${f4(w.hair)}" stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(3, 3))}"/>` + s + `<circle cx="64" cy="64" r="${f(c.lw(4, 2.2))}" fill="${BW}"/>` + bstar(c, 64, 64, 14, [0, 90]); },
  // The Ring Nebula: a dying star's shed shells; the ring in hatch with a hard white inner edge, the inside in halftone, outer arcs dashed.
  ring: c => { const w = bw(c), G = 'translate(64 64) rotate(30)';
    return `<g transform="${G}"><ellipse rx="56" ry="48" fill="none" stroke="${BG2}" stroke-width="${f4(w.hair)}" stroke-dasharray="${f(c.lw(4, 3))} ${f(c.lw(3, 3))}"/><path fill-rule="evenodd" fill="${hatch(c, c.pick(3, 2.2, 1.8), 30, ok(0.66, 0.15, 32))}" d="M-48 0A48 40 0 1 1 48 0A48 40 0 1 1 -48 0ZM-26 0A26 21 0 1 0 26 0A26 21 0 1 0 -26 0Z"/><ellipse rx="48" ry="40" fill="none" stroke="${ok(0.66, 0.15, 32)}" stroke-width="${f4(w.line)}"/><ellipse rx="26" ry="21" fill="${halftone(c, c.pick(3, 2.6, 2.2), 0.7, BW)}" stroke="${BW}" stroke-width="${f4(w.line)}"/></g>` + bstar(c, 64, 64, 6, [0, 90]); },
  // Sirius B: a white dwarf the size of Earth beside Sirius A's glare; the dwarf a hard white disc, A a slim-spiked star in the corner.
  siriusb: c => { const w = bw(c); return bstar(c, 100, 30, 24, [0, 90]) + '<g class="air">' + [8, 12].map(rr => `<circle cx="100" cy="30" r="${rr}" fill="none" stroke="${BG1}" stroke-width="${f4(w.hair)}"/>`).join('') + '</g>' + `<circle cx="100" cy="30" r="${f(c.lw(4, 2.4))}" fill="${BW}"/>`
    + bsun(c, { cx: 52, cy: 74, R: 24, rings: 2, flare: 0, limb: 0, ink: ok(0.88, 0.06, 210) }); },
  // Cygnus X-1: a black hole strips a blue supergiant; the star a white teardrop, the stream a line, the disc and hole flat, jets ruled.
  cygx1: c => { const w = bw(c), x = 98, y = 68, id = `${c.u}cx`; c.defs.push(`<clipPath id="${id}"><path d="${drop(32, 58, 26, 8, 0.3, 4)}"/></clipPath>`);
    return fillp(drop(32, 58, 26, 8, 0.3, 4), BW) + `<g clip-path="url(#${id})"><circle cx="32" cy="58" r="27" fill="none" stroke="${halftone(c, c.pick(3, 2.4, 2), 0.55, BGD)}" stroke-width="10"/></g>` + strk(drop(32, 58, 26, 8, 0.3, 4), ok(0.78, 0.1, 255), w.line)
      + strk('M62 62C74 66 82 70 92 70', BW, w.line) + strk(`M${x} 58L${x + 6} 12M${x} 78L${x - 6} 122`, BG1, w.hair, 1, ` stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(2, 2))}"`)
      + `<g transform="translate(${x} ${y}) rotate(-8)"><ellipse rx="22" ry="6.6" fill="${hatch(c, c.pick(3, 2.2, 1.8), 0)}"/><ellipse rx="22" ry="6.6" fill="none" stroke="${BW}" stroke-width="${f4(w.line)}"/><circle r="5" fill="${BGD}" stroke="${BW}" stroke-width="${f4(w.line)}"/></g>`; },
  // Sagittarius A*: the black hole at our galaxy's centre, ringed by stars on tight, fast orbits; the ring bold with three knots, orbits as hairlines.
  sgra: c => { const r = rng(72), w = bw(c); let s = '';
    for (let i = 0; i < c.pick(2, 5, 8); i++) { const rx = 20 + r() * 18, e = 0.35 + r() * 0.4, ry = rx * Math.sqrt(1 - e * e), rot = r() * 180, fx = rx * e, cx = 64 - fx * Math.cos(rot * D), cy = 64 - fx * Math.sin(rot * D); s += bring(c, cx, cy, rx, ry, rot, i % 2 ? BG2 : BG1, w.hair); const t = r() * 2 * Math.PI, px = rx * Math.cos(t), py = ry * Math.sin(t); s += bstar(c, cx + px * Math.cos(rot * D) - py * Math.sin(rot * D), cy + px * Math.sin(rot * D) + py * Math.cos(rot * D), 4, [0, 90]); }
    return s + `<circle cx="64" cy="64" r="13" fill="${BGD}"/><circle cx="64" cy="64" r="13" fill="none" stroke="${BW}" stroke-width="${f4(c.lw(4, 2.4))}"/>` + [30, 160, 270].map(a => fillp(bspike(64 + 13 * Math.cos(a * D), 64 + 13 * Math.sin(a * D), c.lw(4, 2.4), c.lw(4, 2.4), a), ok(0.75, 0.15, 60))).join(''); },
  // WR 124: a Wolf-Rayet star blowing off clumps; the clumps as flat diamonds combed outward, the glare split into JWST's six spikes.
  wr124: c => { const r = rng(69), w = bw(c); let s = '';
    for (let i = 0; i < c.pick(10, 34, 80); i++) { const a = r() * 360, d = 18 + r() * 32, x = 64 + d * Math.cos(a * D), y = 64 + d * Math.sin(a * D) * 0.9, L = c.lw(1.4 + r() * 2.6, 1.6); s += fillp(bspike(x, y, L, L * 0.45, a), r() < 0.6 ? ok(0.62, 0.17, 15) : BG1); }
    return bring(c, 64, 64, 52, 47, 0, BG2, w.hair) + bring(c, 64, 64, 18, 16, 0, BG2, w.hair) + s + bstar(c, 64, 64, 56, [90, 30, 150]) + bstar(c, 64, 64, 22, [0]); },
  // WR 140: two stars whose winds collide every eight years, each pass leaving a shell; the shells as nested rounded squares.
  wr140: c => { const r = rng(70), w = bw(c); let s = ''; const n = c.pick(4, 8, 11);
    for (let i = 0; i < n; i++) { const sz = 9 + i * (52 / n); s += strk(squircle(64, 64, sz, sz * 0.94, 3.4, 18), i % 3 ? BG1 : BW, i % 3 ? w.hair : w.line, 1, r() < 0.35 ? ` stroke-dasharray="${f(sz * 2)} ${f(sz * 0.4)}"` : ''); }
    return s + bstar(c, 64, 64, 30, [90, 30, 150]) + bstar(c, 64, 64, 12, [0]); },
  // Epsilon Aurigae: a vast dark disc slides across the star; the star white with a halftone limb, the disc a black bar lit along its top edge.
  epsaur: c => { const w = bw(c); return bsun(c, { cx: 58, cy: 56, R: 38, rings: 2, flare: 0, ink: ok(0.9, 0.07, 90) })
    + `<g transform="rotate(-9 70 72)"><rect x="8" y="62" width="124" height="20" rx="10" fill="${BGD}"/><rect x="8" y="62" width="124" height="20" rx="10" fill="${hatch(c, c.pick(3, 2.6, 2.2), 0, BG2)}"/>${strk('M18 62L122 62', BW, w.line)}${strk('M18 82L122 82', BG2, w.hair)}</g>`; },
  // Eta Carinae: the Homunculus, two lobes from an eruption in the 1840s; the lobes in halftone, outlined, the skirt ruled across, the star a flat burst.
  etacar: c => { const w = bw(c), G = 'translate(64 64) rotate(-50)'; let skirt = ''; for (let i = -3; i <= 3; i++) skirt += strk(`M${f(64 + 8 * Math.cos(40 * D) + i * 2)} ${f(64 + 8 * Math.sin(40 * D) - i * 2)}L${f(64 + 44 * Math.cos(40 * D) + i * 3)} ${f(64 + 44 * Math.sin(40 * D) - i * 3)}M${f(64 - 8 * Math.cos(40 * D) + i * 2)} ${f(64 - 8 * Math.sin(40 * D) - i * 2)}L${f(64 - 44 * Math.cos(40 * D) + i * 3)} ${f(64 - 44 * Math.sin(40 * D) - i * 3)}`, BG2, w.hair);
    return skirt + `<g transform="${G}"><ellipse cy="-27" rx="22" ry="28" fill="${halftone(c, c.pick(3, 2.6, 2.2), 0.85, BW)}"/><ellipse cy="27" rx="22" ry="28" fill="${halftone(c, c.pick(3, 2.6, 2.2), 0.85, BW)}"/><ellipse cy="-27" rx="22" ry="28" fill="none" stroke="${ok(0.74, 0.11, 60)}" stroke-width="${f4(w.line)}"/><ellipse cy="27" rx="22" ry="28" fill="none" stroke="${ok(0.74, 0.11, 60)}" stroke-width="${f4(w.line)}"/></g>` + bstar(c, 64, 64, 28, [45, 135]); },
  // Gaia BH1: a sunlike star circling a black hole that eats nothing; the hole a black disc in a white ring, background stars bent round it.
  gaiabh1: c => { const r = rng(71), w = bw(c); let s = ''; for (let i = 0; i < c.pick(0, 14, 40); i++) { const x = 8 + r() * 112, y = 8 + r() * 112; if (Math.hypot(x - 90, y - 84) < 16 || Math.hypot(x - 38, y - 46) < 26) continue; const z = c.lw(0.6 + r() ** 3, 1); s += `<rect x="${f(x)}" y="${f(y)}" width="${f(z)}" height="${f(z)}" fill="${BG1}"/>`; }
    return s + bsun(c, { cx: 38, cy: 46, R: 20, rings: 2, flare: 0, ink: ok(0.84, 0.13, 80) }) + strk('M38 46L90 84', BG2, w.hair, 1, ` stroke-dasharray="${f(c.lw(1.5, 2))} ${f(c.lw(2.5, 3))}"`)
      + `<circle cx="90" cy="84" r="13" fill="none" stroke="${BG1}" stroke-width="${f4(w.hair)}"/>` + strk('M78 80A13 13 0 0 1 86 72', BW, w.line) + strk('M101 90A13 13 0 0 1 96 96', BW, w.line) + `<circle cx="90" cy="84" r="7" fill="${BGD}" stroke="${BW}" stroke-width="${f4(w.line)}"/>`; },
  // WISE 0855: the coldest brown dwarf, lit by nothing; a dark world drawn only in hairline bands and a faint lit edge.
  wise: c => { const w = bw(c), S = sphere({ cx: 64, cy: 64, R: 44, lat0: 6 }); let s = `<circle cx="64" cy="64" r="44" fill="${BGD}" stroke="${BG1}" stroke-width="${f4(w.line)}"/>`;
    for (const [la, k] of [[-40, 0], [-24, 1], [-10, 0], [6, 1], [20, 0], [36, 1], [52, 0]]) s += strk(S.line(Array.from({ length: 61 }, (_, i) => [la, -90 + i * 3])), k ? BG1 : BG2, k ? w.line : w.hair);
    return s + limbArc(S, 0, 60, BW, w.hair, -140); },
  // Luhman 16: the nearest pair of brown dwarfs, banded, both lit by nothing but their own dull heat; the nearer one smaller and in front.
  luhman: c => { const r = rng(68), w = bw(c), one = (cx: number, cy: number, R: number, seed: number) => { const S = sphere({ cx, cy, R, lat0: 8 }), rr = rng(seed); return bplanet(c, { cx, cy, R, lat0: 8, al: 70, lit: BG1,
      marks: () => [-30, -14, 2, 18, 34].map((la, i) => fillp(S.band(la, la + 5 + rr() * 4, wobble(rr, 1.4)), i % 2 ? BGD : BW)).join('') + fillp(blot(S, rr, -6, -20, 8, 1.4), BGD) }); };
    return one(46, 48, 32, 1) + one(96, 94, 22, 2); },
  // T Tauri: a newborn star still in its disc; the disc a dark bar, lit dust as hatched fans above and below, jets as dashed lines.
  ttauri: c => { const w = bw(c); return fillp('M64 60C42 50 32 24 36 8L92 8C96 24 86 50 64 60Z', hatch(c, c.pick(3, 2.4, 2), 90)) + strk('M64 60C42 50 32 24 36 8M64 60C86 50 96 24 92 8', BW, w.line)
    + fillp('M64 68C48 76 42 96 44 114L84 114C86 96 80 76 64 68Z', hatch(c, c.pick(3, 2.6, 2.2), 90, BG1)) + strk('M64 68C48 76 42 96 44 114M64 68C80 76 86 96 84 114', BG1, w.hair)
    + strk('M64 58L64 4M64 70L64 124', ok(0.72, 0.15, 60), w.line, 1, ` stroke-dasharray="${f(c.lw(3, 3))} ${f(c.lw(2, 2))}"`)
    + `<rect x="14" y="60" width="100" height="8" rx="4" fill="${BGD}" stroke="${BG1}" stroke-width="${f4(w.hair)}"/>` + bstar(c, 64, 56, 8, [0, 90]); },
  // Beta Lyrae: a star pulled into a teardrop, pouring gas onto a partner hidden in a thick disc; the disc in hatch, the jets ruled.
  betalyr: c => { const w = bw(c), id = `${c.u}bl`; c.defs.push(`<clipPath id="${id}"><path d="${drop(38, 64, 24, 0, 0.42, 5)}"/></clipPath>`);
    return fillp(drop(38, 64, 24, 0, 0.42, 5), BW) + `<g clip-path="url(#${id})"><circle cx="38" cy="64" r="24" fill="none" stroke="${halftone(c, c.pick(3, 2.4, 2), 0.55, BGD)}" stroke-width="10"/></g>` + strk(drop(38, 64, 24, 0, 0.42, 5), ok(0.84, 0.08, 240), w.line)
      + strk('M72 64C80 64 84 70 92 70', BW, w.line) + strk('M98 50L98 10M98 78L98 118', BG1, w.hair, 1, ` stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(2, 2))}"`)
      + `<ellipse cx="98" cy="64" rx="24" ry="8" fill="${hatch(c, c.pick(3, 2.2, 1.8), 0)}"/><ellipse cx="98" cy="64" rx="24" ry="8" fill="none" stroke="${BW}" stroke-width="${f4(w.line)}"/>`; },
  // VFTS 352: two blue stars so close they share one skin; the peanut white, each star's core a halftone glow, the neck a hairline.
  vfts352: c => { const w = bw(c), shp = peanut(64, 64, 22, 23.6, -8), id = `${c.u}vf`; c.defs.push(`<clipPath id="${id}"><path d="${shp}"/></clipPath>`);
    return [`<path d="${peanut(64, 64, 26, 27.4, -8)}" fill="none" stroke="${BG1}" stroke-width="${f4(w.hair)}"/>`, `<path d="${peanut(64, 64, 30, 31.4, -8)}" fill="none" stroke="${BG2}" stroke-width="${f4(w.hair)}" stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(3, 3))}"/>`].join('')
      + fillp(shp, BW) + `<g clip-path="url(#${id})"><path d="${shp}" fill="none" stroke="${halftone(c, c.pick(3, 2.4, 2), 0.55, BGD)}" stroke-width="9"/></g>` + strk(shp, ok(0.76, 0.13, 270), w.line)
      + strk(`M${f(64 + 3 * Math.cos(-98 * D))} ${f(64 + 9 * Math.sin(-98 * D))}L${f(64 - 3 * Math.cos(-98 * D))} ${f(64 + 9)}`, BG1, w.hair); },
  // R Leporis: a carbon star, its light coming through soot; a deep face in coarse halftone, the soot as hatched shells round it.
  rlep: c => { const w = bw(c); return [52, 58].map((rr, i) => fillp(`M${64 - rr} 64a${rr} ${rr} 0 1 0 ${2 * rr} 0a${rr} ${rr} 0 1 0 ${-2 * rr} 0ZM${64 - rr + 4} 64a${rr - 4} ${rr - 4} 0 1 1 ${2 * rr - 8} 0a${rr - 4} ${rr - 4} 0 1 1 ${-2 * rr + 8} 0Z`, hatch(c, c.pick(3, 2.6, 2.2), i ? 30 : -30, BG2))).join('')
    + bsun(c, { R: 40, rings: 0, flare: 0, limb: 0, face: halftone(c, c.pick(3, 3, 2.8), 0.85, BW), ink: ok(0.52, 0.2, 25) }) + `<circle cx="64" cy="64" r="14" fill="${BW}"/>`; },
  // Thorne-Zytkow: a red supergiant with a neutron star at its heart; a cut-away wedge shows the shells down to the core.
  tzo: c => { const w = bw(c); let shells = ''; for (const rr of [44, 34, 24, 14]) shells += `<path d="M64 64L${64 + rr} 64A${rr} ${rr} 0 0 1 64 ${64 + rr}Z" fill="${rr === 44 ? BGD : rr === 34 ? BG2 : rr === 24 ? BG1 : BW}"/>`;
    return bsun(c, { R: 50, rings: 1, flare: 0, face: halftone(c, c.pick(3, 3, 2.8), 0.8, BW), limb: 0, ink: ok(0.58, 0.17, 35), front: () => `<path d="M64 64L114 64A50 50 0 0 1 64 114Z" fill="${BGD}"/>` + shells + strk('M114 64L64 64L64 114', BW, w.line) }) + bstar(c, 64, 64, 12, [0, 90]); },
  // VY Canis Majoris: a red hypergiant buried in its own shed skin; the skin as broken arcs and knots, the star a small glare inside.
  vycma: c => { const r = rng(66), w = bw(c); let s = '';
    for (let i = 0; i < c.pick(4, 10, 16); i++) { const a = r() * 360, rr = 18 + r() * 34, span = 30 + r() * 60; s += strk(`M${f(60 + rr * Math.cos(a * D))} ${f(66 + rr * Math.sin(a * D))}A${f(rr)} ${f(rr)} 0 0 1 ${f(60 + rr * Math.cos((a + span) * D))} ${f(66 + rr * Math.sin((a + span) * D))}`, i % 3 ? BG1 : BW, i % 3 ? w.hair : w.line); }
    for (let i = 0; i < c.pick(0, 8, 18); i++) { const a = r() * 2 * Math.PI, d = 14 + r() * 36, x = 60 + d * Math.cos(a), y = 66 + d * Math.sin(a); s += fillp(`M${f(x)} ${f(y - 2.4)}L${f(x + 2.4)} ${f(y)}L${f(x)} ${f(y + 2.4)}L${f(x - 2.4)} ${f(y)}Z`, r() < 0.5 ? BG1 : ok(0.62, 0.16, 35)); }
    return `<circle cx="60" cy="66" r="22" fill="${hatch(c, c.pick(3, 2.4, 2), 45, BG2)}"/>` + s + bsun(c, { cx: 58, cy: 64, R: 8, rings: 1, flare: 0, limb: 0, ink: ok(0.6, 0.17, 30) }); },
  // WOH G64: a dying supergiant in an egg-shaped cocoon of dust; the cocoon a hatched ring, its edges hairlines, the star a small disc.
  wohg64: c => { const w = bw(c); return `<g transform="translate(64 64) rotate(32)"><path fill-rule="evenodd" fill="${hatch(c, c.pick(3, 2.2, 1.8), 58)}" d="M-44 0A44 32 0 1 1 44 0A44 32 0 1 1 -44 0ZM-22 0A22 15 0 1 0 22 0A22 15 0 1 0 -22 0Z"/><ellipse rx="44" ry="32" fill="none" stroke="${BW}" stroke-width="${f4(w.line)}"/><ellipse rx="22" ry="15" fill="none" stroke="${BG1}" stroke-width="${f4(w.hair)}"/><ellipse rx="52" ry="38" fill="none" stroke="${BG2}" stroke-width="${f4(w.hair)}" stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(3, 3))}"/></g>`
    + bsun(c, { R: 10, rings: 0, flare: 0, ink: ok(0.66, 0.15, 55) }); },
  // Stephenson 2-18: among the largest stars known; the biggest disc in the tray, a cell structure in hairlines, a dark ring for its dim edge.
  st218: c => { const r = rng(67), w = bw(c); let cells = ''; if (c.lod) for (const [q, d] of [[0, 0], ...[0, 1, 2, 3, 4, 5].map(k => [k * 60, 28]), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(k => [k * 30 + 15, 48])]) cells += `<circle cx="${f(64 + d * Math.cos(q * D))}" cy="${f(64 + d * Math.sin(q * D))}" r="${f(12 + r() * 2)}" fill="none" stroke="${BG2}" stroke-width="${f4(w.hair)}"/>`;
    return bsun(c, { R: 54, rings: 0, flare: 0, face: BG1, ink: ok(0.42, 0.15, 25), marks: () => cells + `<circle cx="64" cy="64" r="44" fill="none" stroke="${BW}" stroke-width="${f4(w.hair)}"/>` }); },
  // Arcturus: an old orange giant; its slow convection as a few big cells, each a hairline ring in a halftone face.
  arcturus: c => { const r = rng(63), w = bw(c); let cells = ''; if (c.lod) for (const [q, d] of [[0, 0], ...[0, 1, 2, 3, 4, 5].map(k => [k * 60 + 15, 25])]) cells += `<circle cx="${f(64 + d * Math.cos(q * D))}" cy="${f(64 + d * Math.sin(q * D))}" r="${f(11 + r() * 1.5)}" fill="none" stroke="${BG1}" stroke-width="${f4(w.hair)}"/>`;
    return bsun(c, { R: 46, rings: 2, ink: ok(0.7, 0.15, 50), marks: () => cells }); },
  // Polaris: the pole star, a pulsing supergiant; its beat as rings going out, its close partner a flat diamond.
  polaris: c => { const w = bw(c); return [42, 49, 56].map((rr, i) => `<circle cx="60" cy="66" r="${rr}" fill="none" stroke="${i ? BG2 : BG1}" stroke-width="${f4(i ? w.hair : w.line)}"${i === 2 ? ` stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(3, 3))}"` : ''}/>`).join('')
    + bsun(c, { cx: 60, cy: 66, R: 32, rings: 0, ink: ok(0.92, 0.06, 95) }) + '<g class="air">' + bstar(c, 104, 28, 10, [0, 90]) + strk('M60 66L104 28', BG2, w.hair, 1, ` stroke-dasharray="${f(c.lw(1.5, 2))} ${f(c.lw(2.5, 3))}"`) + '</g>'; },
  // Hubble V1: one pulsing star in Andromeda's crowd; the crowd a field of tiny squares, the star ringed by its beat.
  hubblev1: c => { const r = rng(64), w = bw(c); let s = '';
    for (let i = 0; i < c.pick(0, 50, 220); i++) { const x = 8 + r() * 112, y = 8 + r() * 112; if (Math.hypot(x - 64, y - 64) < 14) continue; const z = c.lw(0.6 + r() ** 3 * 1.4, 1); s += `<rect x="${f(x)}" y="${f(y)}" width="${f(z)}" height="${f(z)}" fill="${r() < 0.7 ? BG1 : BW}"/>`; }
    return s + [30, 23, 17].map((rr, i) => `<circle cx="64" cy="64" r="${rr}" fill="none" stroke="${i === 2 ? BW : BG1}" stroke-width="${f4(w.hair)}"/>`).join('') + bsun(c, { R: 9, rings: 0, flare: 0, limb: 0 }) + bstar(c, 64, 64, 14, [0, 90]); },
  // Rigel: a blue supergiant, long spikes, a far nebula as a hatched patch at the edge, its partner a small diamond.
  rigel: c => { const w = bw(c); return '<g class="air">' + fillp('M4 70C14 64 30 80 30 100C30 118 14 124 4 124Z', hatch(c, c.pick(3, 2.4, 2), 30, BG1)) + strk('M4 70C14 64 30 80 30 100C30 118 14 124 4 124', BG1, w.hair) + '</g>'
    + bstar(c, 64, 60, 60, [0, 90]) + bsun(c, { cx: 64, cy: 60, R: 24, rings: 2, flare: 0, ink: ok(0.8, 0.1, 240) }) + '<g class="air">' + bstar(c, 104, 100, 7, [0, 90]) + '</g>'; },
  // Mira: a red giant racing on, trailing a tail thirteen light years long; the tail ruled in hairlines, the bow an arc ahead.
  mira: c => { const r = rng(65), w = bw(c); let tail = ''; for (let i = 0; i < c.pick(3, 8, 14); i++) { const y0 = 56 + i * (16 / c.pick(3, 8, 14)), wob = (r() - 0.5) * 6; tail += strk(`M84 ${f(y0)}C60 ${f(y0 + wob)} 34 ${f(y0 - wob)} 6 ${f(y0 + wob * 1.5)}`, i % 3 ? BG1 : BW, i % 3 ? w.hair : w.line); }
    return tail + strk('M100 40Q118 64 100 88', BW, w.bold) + strk('M106 44Q120 64 106 84', BG1, w.hair) + bsun(c, { cx: 92, cy: 64, R: 14, rings: 1, flare: 0, ink: ok(0.62, 0.19, 30) }); },
  // Fomalhaut: a young white star off-centre in a wide, sharp-edged ring of dust; the ring a hatched band with a hard inner edge.
  fomalhaut: c => { const w = bw(c); return `<g transform="translate(66 62) rotate(-22)"><path fill-rule="evenodd" d="M-52 0A52 21 0 1 1 52 0A52 21 0 1 1 -52 0ZM-44 0A44 16.5 0 1 0 44 0A44 16.5 0 1 0 -44 0Z" fill="${hatch(c, c.pick(3, 2.2, 1.8), 68)}"/><ellipse rx="44" ry="16.5" fill="none" stroke="${BW}" stroke-width="${f4(w.line)}"/><ellipse rx="52" ry="21" fill="none" stroke="${BG1}" stroke-width="${f4(w.hair)}"/></g>` + bstar(c, 58, 66, 16, [0, 90]); },
  // S5-HVS1: flung from the galaxy's centre; the star a flat diamond, its wake a hatched wedge, speed lines ruled behind.
  s5hvs1: c => { const w = bw(c), x = 86, y = 46; let lines = ''; for (let i = -2; i <= 2; i++) lines += strk(`M${f(x - 12 + i * 4)} ${f(y + 12 + i * 4)}L${f(24 + i * 9)} ${f(104 + i * 9)}`, BG1, w.hair);
    return fillp(`M${x + 6} ${y - 6}L14 112L${x - 6} ${y + 6}Z`, hatch(c, c.pick(3, 2.4, 2), 45)) + lines + strk(`M${x - 6} ${y - 22}Q${x + 22} ${y - 22} ${x + 22} ${y + 6}`, BW, w.line) + bsun(c, { cx: x, cy: y, R: 10, rings: 1, flare: 0, limb: 0 }) + bstar(c, x, y, 22, [45, 135]); },
  // Vega: a white star spun into an oval; its cooler equator a grey band, the poles white, the spin axis a hairline.
  vega: c => { const w = bw(c), id = `${c.u}vg`; c.defs.push(`<clipPath id="${id}"><ellipse cx="64" cy="64" rx="40" ry="33" transform="rotate(-12 64 64)"/></clipPath>`);
    return [46, 53].map((rr, i) => `<ellipse cx="64" cy="64" rx="${rr}" ry="${f(rr * 0.83)}" transform="rotate(-12 64 64)" fill="none" stroke="${i ? BG2 : BG1}" stroke-width="${f4(w.hair)}"/>`).join('')
      + `<ellipse cx="64" cy="64" rx="40" ry="33" transform="rotate(-12 64 64)" fill="${BW}"/><g clip-path="url(#${id})" transform="rotate(-12 64 64)"><rect x="20" y="56" width="88" height="16" fill="${BG1}"/><rect x="20" y="52" width="88" height="4" fill="${halftone(c, c.pick(3, 2.2, 1.8), 0.55, BG1)}"/><rect x="20" y="72" width="88" height="4" fill="${halftone(c, c.pick(3, 2.2, 1.8), 0.55, BG1)}"/></g>`
      + strk(`M${f(64 + 52 * Math.sin(12 * D))} ${f(64 - 52 * Math.cos(12 * D))}L${f(64 - 52 * Math.sin(12 * D))} ${f(64 + 52 * Math.cos(12 * D))}`, BG1, w.hair, 1, ` stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(2, 2))}"`); },
  // Regulus: spun almost to breaking, flatter still; the equator dark, banded, the axis drawn through.
  regulus: c => { const w = bw(c), id = `${c.u}rg`; c.defs.push(`<clipPath id="${id}"><ellipse cx="64" cy="64" rx="44" ry="31" transform="rotate(-20 64 64)"/></clipPath>`);
    return [50, 57].map((rr, i) => `<ellipse cx="64" cy="64" rx="${rr}" ry="${f(rr * 0.7)}" transform="rotate(-20 64 64)" fill="none" stroke="${i ? BG2 : BG1}" stroke-width="${f4(w.hair)}"/>`).join('')
      + `<ellipse cx="64" cy="64" rx="44" ry="31" transform="rotate(-20 64 64)" fill="${BW}"/><g clip-path="url(#${id})" transform="rotate(-20 64 64)"><rect x="18" y="54" width="92" height="20" fill="${BG2}"/><rect x="18" y="47" width="92" height="7" fill="${halftone(c, c.pick(3, 2.2, 1.8), 0.6, BG2)}"/><rect x="18" y="74" width="92" height="7" fill="${halftone(c, c.pick(3, 2.2, 1.8), 0.6, BG2)}"/><rect x="18" y="63.4" width="92" height="${f(c.lw(1, 1))}" fill="${BGD}"/></g>`
      + strk(`M${f(64 + 50 * Math.sin(20 * D))} ${f(64 - 50 * Math.cos(20 * D))}L${f(64 - 50 * Math.sin(20 * D))} ${f(64 + 50 * Math.cos(20 * D))}`, BG1, w.hair, 1, ` stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(2, 2))}"`); },
  // Zeta Ophiuchi: a hot runaway; its bow shock ahead as nested arcs, the outer in ink, hatched between.
  zetaoph: c => { const w = bw(c), x = 78, y = 74, arc = (rr: number) => `M${f(x + rr * Math.cos(-225 * D))} ${f(y + rr * Math.sin(-225 * D))}A${rr} ${rr} 0 0 1 ${f(x + rr * Math.cos(-45 * D))} ${f(y + rr * Math.sin(-45 * D))}`;
    return fillp(`${arc(48)}L${f(x + 34 * Math.cos(-45 * D))} ${f(y + 34 * Math.sin(-45 * D))}A34 34 0 0 0 ${f(x + 34 * Math.cos(-225 * D))} ${f(y + 34 * Math.sin(-225 * D))}Z`, hatch(c, c.pick(3, 2.4, 2), 45, ok(0.62, 0.15, 28)))
      + strk(arc(48), ok(0.66, 0.16, 28), w.bold) + strk(arc(40), BG1, w.hair) + strk(arc(34), BG1, w.hair) + strk(`M${x + 30} ${y + 30}L${x + 44} ${y + 44}`, BG2, w.hair, 1, ` stroke-dasharray="${f(c.lw(2, 2))} ${f(c.lw(2, 2))}"`) + bsun(c, { cx: x, cy: y, R: 16, rings: 2, flare: 0 }); },
  // Proxima: a small red flare star; dark spots, a flare as a flat diamond burst on the limb, a loop in ink.
  proxima: c => { const w = bw(c), fx = 64 - 22, fy = 64 - 21; return bsun(c, { R: 32, ink: ok(0.62, 0.19, 35),
    marks: () => [[52, 70, 5], [74, 58, 3.6], [70, 82, 3], [58, 50, 2.4]].map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${f(rr * 1.7)}" fill="${BG1}"/><circle cx="${x}" cy="${y}" r="${rr}" fill="${BGD}"/>`).join(''),
    front: () => strk(`M${f(64 + 32 * Math.cos(-150 * D))} ${f(64 + 32 * Math.sin(-150 * D))}C20 24 30 12 ${f(64 + 32 * Math.cos(-118 * D))} ${f(64 + 32 * Math.sin(-118 * D))}`, ok(0.62, 0.19, 35), w.line) + bstar(c, fx, fy, 14, [0, 90, 45, 135]) }); },
  // Epsilon Eridani: an orange dwarf inside two dust belts, the belts as dashed hairline ellipses, far half behind.
  epseri: c => { const w = bw(c), id = `${c.u}eb`;
    c.defs.push(`<clipPath id="${id}b"><rect x="-80" y="-80" width="160" height="80"/></clipPath><clipPath id="${id}f"><rect x="-80" y="0" width="160" height="80"/></clipPath>`);
    const belts = (h: string) => `<g transform="translate(64 64) rotate(-16)" clip-path="url(#${id}${h})"><ellipse rx="56" ry="13.4" fill="none" stroke="${BW}" stroke-width="${f4(w.line)}"/><ellipse rx="52" ry="12.4" fill="none" stroke="${BG1}" stroke-width="${f4(w.hair)}" stroke-dasharray="${f(c.lw(1, 1.5))} ${f(c.lw(2, 2.5))}"/><ellipse rx="42" ry="10" fill="none" stroke="${BG1}" stroke-width="${f4(w.hair)}"/></g>`;
    return belts('b') + bsun(c, { R: 26, rings: 0, flare: 0, ink: ok(0.7, 0.17, 50), marks: () => [[56, 56, 3], [70, 70, 2.2], [62, 76, 1.6]].map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="${BGD}"/>`).join('') }) + belts('f'); },
  // J1407b: a ring system ninety million km wide crossing its star; the rings as many hairlines, dark where they cross the white disc.
  j1407: c => { const r = rng(61), w = bw(c), id = `${c.u}jst`; c.defs.push(`<clipPath id="${id}"><circle cx="42" cy="44" r="25"/></clipPath>`);
    let lit = '', dark = '';
    for (let rr = 7; rr < 48;) { const g = 0.8 + r() * 2.4; lit += `<circle r="${f(rr)}" fill="none" stroke="${BG1}" stroke-width="${f4(w.hair)}" vector-effect="non-scaling-stroke"/>`; dark += `<circle r="${f(rr)}" fill="none" stroke="${BGD}" stroke-width="${f4(r() < 0.3 ? w.line : w.hair)}" vector-effect="non-scaling-stroke"/>`; rr += g + (r() < 0.15 ? 3 : 0); }
    const G = 'translate(76 77) rotate(43) scale(1 0.42)';
    return bsun(c, { cx: 42, cy: 44, R: 25, rings: 2, flare: 0 }) + `<g transform="${G}">${c.lod ? lit : `<circle r="40" fill="none" stroke="${BG1}" stroke-width="${f4(w.line)}" vector-effect="non-scaling-stroke"/>`}</g><g clip-path="url(#${id})"><g transform="${G}">${dark}</g></g>` + `<circle cx="76" cy="77" r="${f(c.lw(2.4, 1.6))}" fill="${BW}"/>`; },
  // XX Trianguli: an orange giant with the largest starspots mapped; the spots cut out as huge dark shapes with grey penumbras.
  xxtri: c => { const r = rng(62); return bsun(c, { R: 44, ink: ok(0.7, 0.15, 55),
    marks: () => [[50, 42, 20, 1.6], [86, 66, 12, 1.4], [56, 84, 9, 1.3], [80, 34, 6, 1.2]].map(([x, y, rr, amp]) => { const pts = (n: number) => Array.from({ length: 36 }, (_, i): Pt => { const t = i / 36 * 2 * Math.PI, k = n * (1 + 0.12 * amp * Math.sin(3 * t + rr) + 0.08 * amp * Math.sin(5 * t + x)); return [x + rr * k * Math.cos(t), y + rr * 0.8 * k * Math.sin(t)]; }); return fillp(shapePath(pts(1.35)), BG1) + fillp(shapePath(pts(1)), BGD); }).join('') }); },
  // Procyon: a yellow-white star, its white dwarf partner a small flat diamond off to the side.
  procyon: c => bsun(c, { cx: 58, cy: 58, R: 34, ink: ok(0.9, 0.07, 90) }) + '<g class="air">' + bstar(c, 106, 104, 9, [0, 90]) + '</g>',
  sun: c => bsun(c, { R: 34, ink: ok(0.82, 0.15, 80),
    marks: w => [[56, 52, 3], [62, 50, 1.8], [70, 74, 2.4], [52, 78, 1.6]].map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${f(rr * 1.8)}" fill="${BG1}"/><circle cx="${x}" cy="${y}" r="${rr}" fill="${BGD}"/>`).join(''),
    front: w => [[-150, 9], [-30, 6], [150, 7]].map(([a, h]) => { const p = (s: number) => [64 + 34 * Math.cos((a + s * 7) * D), 64 + 34 * Math.sin((a + s * 7) * D)], o = [Math.cos(a * D) * h * 1.5, Math.sin(a * D) * h * 1.5], [p1, p2] = [p(-1), p(1)]; return strk(`M${f(p1[0])} ${f(p1[1])}C${f(p1[0] + o[0])} ${f(p1[1] + o[1])} ${f(p2[0] + o[0])} ${f(p2[1] + o[1])} ${f(p2[0])} ${f(p2[1])}`, ok(0.66, 0.2, 30), w.line); }).join('') }),
  sirius: c => bstar(c, 60, 60, 58, [0, 90]) + bsun(c, { cx: 60, cy: 60, R: 18, rings: 2, flare: 0 }) + `<rect class="air" x="99" y="95" width="${f(c.lw(2.4, 2))}" height="${f(c.lw(2.4, 2))}" fill="${BW}" transform="rotate(45 100 96)"/>`,
  betelgeuse: c => { const r = rng(17), w = bw(c); let cells = ''; for (let i = 0; i < c.pick(0, 5, 9); i++) { const a = r() * 2 * Math.PI, d = r() * 32; cells += `<circle cx="${f(64 + d * Math.cos(a))}" cy="${f(64 + d * Math.sin(a))}" r="${f(8 + r() * 10)}" fill="${BGD}" opacity="0.7"/>`; }
    return limbArc({ cx: 64, cy: 64, R: 50 }, 4, 30, BG1, w.hair, -130) + bsun(c, { R: 50, rings: 1, flare: 0, limb: 0, face: halftone(c, c.pick(3, 2.8, 2.6), 1, BW), ink: ok(0.68, 0.18, 45), marks: () => cells }); },
  gargantua: c => { const w = bw(c), rs = 15, ann = (r1: number, r2: number, t: number) => `M${-r2} 0A${r2} ${f(r2 * t)} 0 1 1 ${r2} 0A${r2} ${f(r2 * t)} 0 1 1 ${-r2} 0ZM${-r1} 0A${r1} ${f(r1 * t)} 0 1 0 ${r1} 0A${r1} ${f(r1 * t)} 0 1 0 ${-r1} 0Z`, id = `${c.u}g`;
    c.defs.push(`<clipPath id="${id}b"><rect x="-80" y="-80" width="160" height="80"/></clipPath><clipPath id="${id}f"><rect x="-80" y="0" width="160" height="80"/></clipPath>`);
    const disc = `<path d="${ann(19, 58, 0.08)}" fill="${BW}" fill-rule="evenodd"/>` + (c.lod ? [28, 38, 48].map(rr => `<ellipse rx="${rr}" ry="${f(rr * 0.08)}" fill="none" stroke="${BGD}" stroke-width="${f4(w.hair)}"/>`).join('') : '');
    const a1 = rs * 1.45, a2 = a1 + 14, b1 = rs * 1.12, b2 = rs * 1.4;
    return `<g transform="translate(64 64) rotate(-4)"><g clip-path="url(#${id}b)">${disc}</g>`
      + `<path d="M${-a2} 0A${a2} ${a2} 0 0 1 ${a2} 0L${f(a1)} 0A${f(a1)} ${f(a1)} 0 0 0 ${f(-a1)} 0Z" fill="${hatch(c, c.pick(3, 2.2, 1.8), 90)}"/>${strk(`M${-a2} 0A${a2} ${a2} 0 0 1 ${a2} 0`, BW, w.line)}`
      + `<circle r="${rs}" fill="${BGD}"/><circle r="${f(rs * 1.05)}" fill="none" stroke="${BW}" stroke-width="${f4(w.bold)}"/>`
      + `<path d="M${f(-b2)} 0A${f(b2)} ${f(b2)} 0 0 0 ${f(b2)} 0L${f(b1)} 0A${f(b1)} ${f(b1)} 0 0 1 ${f(-b1)} 0Z" fill="${BW}"/><g clip-path="url(#${id}f)">${disc}</g></g>`; },
  neutron: c => { const w = bw(c), beam = (a: number) => { const L = 60, h = 9 * D; return `M64 64L${f(64 + L * Math.cos(a * D - h))} ${f(64 + L * Math.sin(a * D - h))}L${f(64 + L * Math.cos(a * D + h))} ${f(64 + L * Math.sin(a * D + h))}Z`; };
    let s = ''; for (const L of c.pick([], [24], [16, 26, 36])) for (const side of [-1, 1]) s += strk(dipole(64, 64, L, -30, side), BG1, w.hair);
    return s + fillp(beam(-120), hatch(c, c.pick(3, 2.2, 1.8), -30)) + fillp(beam(60), hatch(c, c.pick(3, 2.2, 1.8), -30)) + strk(beam(-120), BW, w.hair) + strk(beam(60), BW, w.hair) + bstar(c, 64, 64, 12, [0, 90]); },
  crab: c => { const r = rng(21), w = bw(c); let fil = '';
    const inside = (x: number, y: number) => ((x - 64) * Math.cos(-30 * D) + (y - 64) * Math.sin(-30 * D)) ** 2 / 48 ** 2 + (-(x - 64) * Math.sin(-30 * D) + (y - 64) * Math.cos(-30 * D)) ** 2 / 32 ** 2 < 1;
    for (let i = 0; i < c.pick(6, 26, 60); i++) { let x = 64 + (r() - 0.5) * 80, y = 64 + (r() - 0.5) * 60, a = r() * 2 * Math.PI, d = `M${f(x)} ${f(y)}`; if (!inside(x, y)) continue; for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 1.4; x += 4 * Math.cos(a); y += 4 * Math.sin(a); if (!inside(x, y)) break; d += `L${f(x)} ${f(y)}`; } fil += strk(d, ok(0.7, 0.17, 35), r() < 0.3 ? w.line : w.hair); }
    return `<ellipse cx="64" cy="64" rx="32" ry="20" transform="rotate(-30 64 64)" fill="${halftone(c, c.pick(3, 2.6, 2.2), 0.6, BG1)}"/>` + bring(c, 64, 64, 50, 34, -30, BG1) + fil + bstar(c, 64, 64, 9, [0, 90]); },
};
// Own colours (Tom, 2026-12-08: "do one in the full appropriate colour range"): a brut drawing in three tones of its object's
// own colour, from the toys' data: white to a light tone, the greys to a mid and a dark tone of the same hue.
const OWN: Record<string, string> = { zetaoph: 'oklch(0.7 0.16 275)', regulus: 'oklch(0.82 0.09 245)', vega: 'oklch(0.94 0.02 250)', sirius: 'oklch(0.9 0.04 250)', procyon: 'oklch(0.9 0.07 90)', przyb: 'oklch(0.9 0.09 100)', sun: 'oklch(0.82 0.15 80)', epseri: 'oklch(0.7 0.17 50)', proxima: 'oklch(0.62 0.19 35)', luhman: 'oklch(0.5 0.12 10)', wise: 'oklch(0.4 0.04 10)', ttauri: 'oklch(0.72 0.15 60)', fomalhaut: 'oklch(0.93 0.03 240)', j1407: 'oklch(0.78 0.15 58)', arcturus: 'oklch(0.7 0.15 50)', polaris: 'oklch(0.92 0.06 95)', hubblev1: 'oklch(0.86 0.1 80)', gaiabh1: 'oklch(0.84 0.13 80)', betalyr: 'oklch(0.84 0.08 240)', s5hvs1: 'oklch(0.9 0.05 245)', rigel: 'oklch(0.8 0.1 240)', mira: 'oklch(0.62 0.19 30)', betelgeuse: 'oklch(0.68 0.18 45)', rlep: 'oklch(0.52 0.2 25)', vycma: 'oklch(0.5 0.17 28)', st218: 'oklch(0.42 0.15 25)', wohg64: 'oklch(0.66 0.15 55)', quasi: 'oklch(0.6 0.19 35)', wr140: 'oklch(0.84 0.07 255)', vfts352: 'oklch(0.76 0.13 270)', xxtri: 'oklch(0.7 0.15 55)', etacar: 'oklch(0.74 0.11 60)', v838: 'oklch(0.6 0.17 35)', epsaur: 'oklch(0.9 0.07 90)', mothra: 'oklch(0.86 0.12 85)', uhz1: 'oklch(0.65 0.18 305)', momz14: 'oklch(0.55 0.16 25)', eincross: 'oklch(0.86 0.06 250)', earendel: 'oklch(0.85 0.08 250)', powehi: 'oklch(0.72 0.16 55)', gargantua: 'oklch(0.82 0.11 70)', wr124: 'oklch(0.78 0.12 270)', siriusb: 'oklch(0.88 0.06 210)', neutron: 'oklch(0.72 0.15 270)', magnetar: 'oklch(0.74 0.14 295)', crab: 'oklch(0.72 0.14 40)', ring: 'oklch(0.8 0.11 175)', tzo: 'oklch(0.58 0.17 35)', cygx1: 'oklch(0.78 0.1 255)', sgra: 'oklch(0.75 0.15 60)', qso: 'oklch(0.86 0.06 260)' };
// Each OWN colour is a plain oklch(), so the match always holds.
const toneOf = (id: string) => { const m = (OWN[id] ?? 'oklch(0.9 0 0)').match(/oklch\(([\d.]+) ([\d.]+) ([\d.]+)/) as RegExpMatchArray, L = +m[1], C = Math.min(0.17, +m[2] * 1.35 + 0.02), H = +m[3]; return [ok(f(Math.min(0.95, Math.max(0.72, L + 0.06))), f4(C), H), ok(f(Math.max(0.46, L * 0.7)), f4(C * 0.9), H), ok(f(Math.max(0.3, L * 0.44)), f4(C * 0.75), H)]; };
const toned = (id: string, s: string) => { const [a, b, d] = toneOf(id); return s.replaceAll('"#fff"', `"${a}"`).replaceAll(BG1, b).replaceAll(BG2, d); };

/* ---------- the exports ---------- */
export const hasDrawing = (id: string) => id in BR;
// The toy shows no air and no side objects (Tom, 2026-12-08): the sheet's Air and extras switch, held off.
const noAir = (s: string) => s.replace(/<g class="air">[\s\S]*?<\/g>/g, '').replace(/<[a-z]+ class="air"[^>]*\/>/g, '');
/**
 * Returns an object's brut drawing as an SVG string on a 128 unit square, in its own colours.
 * size is the size it shows at, in CSS pixels: it picks the level of detail.
 * white keeps brut's own black and white, as the article's test shows it.
 */
export function drawing(id: string, size: number, cls = 'sl-glyph sl-draw', white = false) {
  const tone = (s: string) => white ? s : toned(id, s);
  const c = context(id, size), body = noAir(tone(BR[id](c)));
  return `<svg class="${cls}" viewBox="0 0 128 128" aria-hidden="true" focusable="false"><defs>${tone(c.defs.join(''))}</defs>${body}</svg>`;
}

/**
 * A tray tile's picture (Tom, 2026-12-08: "have the mono brut icons and upon hover they fill out with the colour"):
 * the drawing in black and white, with its own colours over it, which the flash brings in on hover and the pick holds.
 */
export const duo = (id: string, size: number) => `<span class="sl-duo">${drawing(id, size, 'sl-duo-w', true)}${drawing(id, size, 'sl-duo-c')}</span>`;
