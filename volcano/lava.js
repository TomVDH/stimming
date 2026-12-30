// Volcano's lava: each blast fills the crater, and a full crater spills streams down the real gullies.
// Units are metres and seconds. This file knows nothing of three.js.
import { height, noise3, CRATER_R, EYE } from './terrain.js';
import { SCAR } from './land.js';

/** The top speed in m/s: Nyiragongo's lava of 1977 ran at up to 60 km/h. */
export const FASTEST = 17;
/** One cell of a stream, in metres, and the cells of the longest stream. */
export const CELL = 20, CELLS = 320;
const D = { crater: 1, feed: 75, pace: FASTEST, set: 2.8, ember: 300, width: 1, light: 1, crust: 0.5, glow: 1 };
/** The lava's knobs, in the form of a shared front, for the Dev sheet. */
export const LAVA_FX = {
  id: 'lava', group: 'Lava', defaults: D,
  rows: [
    ['crater', 'Crater size', 0.2, 4, 0.05, D.crater, 'Full blasts that fill it before it spills.'],
    ['feed', 'Feed (s)', 10, 300, 5, D.feed, 'How long one full blast feeds one stream.'],
    ['pace', 'Top speed (m/s)', 2, 40, 0.5, D.pace, 'The fastest known lava ran at 17 m/s.'],
    ['set', 'Freezing', 0.2, 10, 0.1, D.set, 'High: short streams. Low: they reach the foot sooner.'],
    ['ember', 'Cooling (s)', 20, 900, 10, D.ember, 'How long an emptied channel stays red.'],
    ['width', 'Width', 0.3, 3, 0.05, D.width, 'Stream width.'],
    ['light', 'Brightness', 0.1, 3, 0.05, D.light, 'The light of the lava itself.'],
    ['crust', 'Crust', 0, 1, 0.01, D.crust, 'Dark plates on the lava.'],
    ['glow', 'Light on the ground', 0, 3, 0.05, D.glow, 'The light beside a stream and in the clouds.'],
  ],
  sections: [['Flow', ['crater', 'feed', 'pace', 'set', 'ember']], ['Look', ['width', 'light', 'crust', 'glow']]],
};
const MOST = 3.5;
// Where the rim spills: degrees round from the eye's side, and how far over the brim each notch opens.
// The first one opens into the old scar.
const NOTCHES = [[-10, 0], [16, 0.35], [38, 0.8], [-50, 1.3], [58, 1.8]];
// A stream splits: which stream, where along it in metres, how far to the side, and its share.
const FORKS = [[0, 2100, -300, 0.35], [1, 1900, 300, 0.4], [2, 2300, 280, 0.35]], LEAD = 26;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Walks downhill from a point; it stops on the plain. */
function walk(x, z, dx, dz) {
  const P = [[x, z]], e = 22;
  while (P.length < CELLS) {
    const gx = height(x - e, z) - height(x + e, z), gz = height(x, z - e) - height(x, z + e), g = Math.hypot(gx, gz) || 1, r = Math.hypot(x, z);
    // Some drift from the lie of the ground, some from the way it came, a little sway.
    const sway = 0.3 * noise3(x / 260, z / 260, 5.5);
    dx = dx * 0.55 + gx / g * 0.45 + x / r * 0.2 - dz * sway; dz = dz * 0.55 + gz / g * 0.45 + z / r * 0.2 + dx * sway;
    const l = Math.hypot(dx, dz);
    dx /= l; dz /= l; x += dx * CELL; z += dz * CELL;
    P.push([x, z]);
    // The plain begins where the last 240 m fall less than 9 m.
    const back = P[P.length - 13];
    if (back && r > 4000 && height(...back) - height(x, z) < 9) break;
  }
  for (let k = 0; k < 3; k++) for (let i = 1; i < P.length - 1; i++) P[i] = P[i].map((c, j) => (P[i - 1][j] + 2 * c + P[i + 1][j]) / 4);
  return P;
}

/** The streams' courses, traced once on the drawn ground. */
export function courses() {
  const eye = Math.atan2(EYE[2], EYE[0]), out = [];
  const add = (P, more) => {
    // A stream that meets an earlier one ends there and feeds it.
    let into;
    for (let i = LEAD + 4; i < P.length && !into; i++) out.forEach((o, id) => { const j = into ? -1 : o.P.findIndex(p => Math.hypot(p[0] - P[i][0], p[1] - P[i][1]) < 34); if (j > 0) { into = [id, j]; P = P.slice(0, i + 1); } });
    out.push({ P, into, slope: P.map((p, i) => {
    const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)];
    // Lava piles up and tops a rib, so a fork never stops on one.
    return Math.max(more.from !== undefined && i < LEAD ? 0.2 : 0, (height(...a) - height(...b)) / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1));
    }), ...more });
  };
  for (const [deg, brim] of NOTCHES) {
    const a = eye + deg * Math.PI / 180;
    // From the rim it runs straight down the fresh ash, then the gullies take it.
    const rim = Array.from({ length: 24 }, (_, k) => { const r = CRATER_R * 0.95 + k * CELL, b = a + 0.05 * noise3(r / 130, deg, 1.7); return [Math.cos(b) * r, Math.sin(b) * r]; });
    const [x, z] = rim.at(-1);
    add([...rim, ...walk(x + Math.cos(a) * CELL, z + Math.sin(a) * CELL, Math.cos(a), Math.sin(a))].slice(0, CELLS), { brim });
  }
  for (const [from, at, side, share] of FORKS) {
    const i = Math.round(at / CELL), P = out[from].P, [x, z] = P[i], dx = (P[i + 1][0] - P[i - 1][0]) / (2 * CELL), dz = (P[i + 1][1] - P[i - 1][1]) / (2 * CELL);
    // The fork crosses the rib slantwise into the next gully.
    const lead = Array.from({ length: LEAD }, (_, k) => { const f = k / LEAD, off = side * f * f * (3 - 2 * f); return [x + dx * k * CELL - dz * off, z + dz * k * CELL + dx * off]; });
    add([...lead, ...walk(x + dx * LEAD * CELL - dz * side, z + dz * LEAD * CELL + dx * side, dx, dz)].slice(0, CELLS), { from, at: i, share });
  }
  return out;
}

/** The courses on the broken ground: three streams out of the open hollow, down the shallow way that break.mjs left. height() must read that ground now. */
export function brokenCourses() {
  const dx = Math.cos(SCAR), dz = Math.sin(SCAR);
  return [[-60, 0], [90, 0.5], [-190, 1.1]].map(([side, brim]) => {
    const lead = Array.from({ length: 125 }, (_, k) => { const s = 260 + k * CELL, q = side * (1 + k / 160) + 0.338 * Math.max(0, s - 700) + 46 * noise3(s / 190, side, 4.4); return [dx * s - dz * q, dz * s + dx * q]; }), [x, z] = lead.at(-1);
    const P = [...lead, ...walk(x + dx * CELL, z + dz * CELL, x - lead.at(-3)[0], z - lead.at(-3)[1])].slice(0, CELLS);
    return { P, brim, slope: P.map((_, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)]; return Math.max(i < 125 ? 0.16 : 0.02, (height(...a) - height(...b)) / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1)); }) };
  });
}

/** The ground that the map covers: x and z of its corner, then its width and depth. */
export const BOX = [-4400, -300, 9200, 6700];
/** How far from a stream the map reaches, in metres. */
export const REACH = 240;
/** The nearest stream for each texel: metres along it, metres to its side, its number, and which side (-1 or 1). A distance of 9999 is none. */
export function lavaMap(paths, w = 1024, h = 768) {
  const out = new Float32Array(w * h * 4), sx = BOX[2] / w, sz = BOX[3] / h, best = new Float32Array(w * h).fill(REACH);
  for (let i = 0; i < w * h; i++) out[i * 4 + 1] = 9999;
  paths.forEach(({ P }, id) => {
    for (let i = 1; i < P.length; i++) {
      const [ax, az] = P[i - 1], ex = P[i][0] - ax, ez = P[i][1] - az, l2 = ex * ex + ez * ez;
      const u0 = Math.max(0, Math.floor((Math.min(ax, ax + ex) - REACH - BOX[0]) / sx)), u1 = Math.min(w - 1, Math.ceil((Math.max(ax, ax + ex) + REACH - BOX[0]) / sx));
      const v0 = Math.max(0, Math.floor((Math.min(az, az + ez) - REACH - BOX[1]) / sz)), v1 = Math.min(h - 1, Math.ceil((Math.max(az, az + ez) + REACH - BOX[1]) / sz));
      for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) {
        const px = BOX[0] + (u + 0.5) * sx - ax, pz = BOX[1] + (v + 0.5) * sz - az, f = clamp((px * ex + pz * ez) / l2, 0, 1), d = Math.hypot(px - ex * f, pz - ez * f), k = v * w + u;
        if (d >= best[k]) continue;
        best[k] = d;
        out[k * 4] = (i - 1 + f) * CELL; out[k * 4 + 1] = d; out[k * 4 + 2] = id; out[k * 4 + 3] = px * ez < pz * ex ? -1 : 1;
      }
    }
  });
  return { data: out, w, h };
}

/**
 * The lava. now holds four values a cell: depth (1 is a full channel), heat, old rock, speed (1 is FASTEST).
 * K holds the values of LAVA_FX; a Dev row may change them at any time.
 */
export function makeLava(paths = courses(), K = { ...D }) {
  const n = paths.length, now = new Float32Array(CELLS * n * 4);
  const S = {
    paths, now, K, pool: 0, moving: false, any: false,
    /** A blast lifts the magma in the crater; size runs from 0.1 to 1. */
    feed(size) { S.pool = Math.min(K.crater + MOST, S.pool + 0.08 + 0.95 * size ** 1.5); },
    /** How full the crater is, 0 to 1. */
    get fill() { return Math.min(1, S.pool / K.crater); },
    /** What a stream holds at a distance along it. */
    at(id, s) { const k = (id * CELLS + clamp(Math.round(s / CELL), 0, paths[id].P.length - 1)) * 4; return { depth: now[k], heat: now[k + 1], rock: now[k + 2], speed: now[k + 3] }; },
    clear() { now.fill(0); S.pool = 0; S.moving = S.any = false; },
    step(dt) {
      // The first frame after a pause has no length.
      if (!(dt > 0)) return;
      // The last trickle stays in the crater, so the spill has an end.
      const over = S.pool > K.crater + 0.03 ? S.pool - K.crater : 0;
      if (!S.any && over <= 0) { S.pool *= Math.exp(-dt / 900); return; }
      S.any = true; S.moving = over > 0;
      let out = 0;
      paths.forEach((p, id) => {
        const base = id * CELLS * 4, last = p.P.length - 1;
        // What comes in at the top: the crater's spill, or a share of the parent stream.
        let q = 0, heat = 1;
        if (p.from === undefined) { q = clamp((over - p.brim) * 2.5, 0, 1); out += q; q *= K.pace; }
        else { const k = (p.from * CELLS + p.at) * 4; q = p.share * now[k] * now[k + 3] * FASTEST; heat = now[k + 1]; now[k] = Math.max(0, now[k] - q * dt / CELL); }
        for (let i = 0; i <= last; i++) {
          const k = base + i * 4, g = p.slope[i];
          let h = now[k], T = now[k + 1];
          // Deep lava on steep ground runs fast; thin lava on flat ground stands.
          const v = i === last && !p.into ? 0 : K.pace * Math.sqrt(Math.min(1, g / 0.5)) * Math.min(1.15, h ** 0.67) * smooth(0.012, 0.05, h * (g + 0.03)) * (0.35 + 0.65 * smooth(0.3, 0.7, T));
          const go = Math.min(h * v, h * CELL / dt * 0.9), h1 = Math.max(0, h + (q - go) * dt / CELL);
          // The lava that comes in mixes its heat in.
          // An emptied cell keeps the heat of its bed.
          if (h1 > 0.004) T = Math.min(1, (h * T + (q * heat - go * T) * dt / CELL) / h1);
          heat = T; q = go;
          // Running lava keeps its core hot; standing lava dies in minutes.
          T *= Math.exp(-dt / (K.ember + 1400 * Math.min(1, v / 5) * Math.min(1, h1 * 8)));
          // Each cell freezes to its bed at a fixed rate, so only a steady feed takes a stream to the foot.
          const set = Math.min(h1, K.set * 0.001 * dt);
          now[k] = h1 - set; now[k + 1] = T; now[k + 2] = Math.max(now[k + 2], Math.min(1, h1 * 1.6)); now[k + 3] = v / FASTEST;
          if (h1 > 0.08 && v > 0.5) S.moving = true;
        }
        if (p.into && q > 0) {
          const k = (p.into[0] * CELLS + p.into[1]) * 4, more = q * dt / CELL;
          now[k + 1] = (now[k] * now[k + 1] + more * heat) / (now[k] + more); now[k] += more;
        }
      });
      S.pool = over > 0 ? Math.max(K.crater, S.pool - out * dt / K.feed) : S.pool * Math.exp(-dt / 900);
    },
  };
  return S;
}
