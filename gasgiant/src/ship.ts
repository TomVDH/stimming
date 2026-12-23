// The ship that brings the pods: one long hull from code, after "Large Spaceship" by Sousinho (CREDITS.md).
// Units: about one metre. The bow points along +x. It is 3,400 long.

type P = number[];
type Tint = readonly [number, number, number];
const WHITE: Tint = [0.62, 0.62, 0.59], PLATE: Tint = [0.5, 0.505, 0.49], GREY: Tint = [0.24, 0.25, 0.255], DARK: Tint = [0.035, 0.038, 0.043], GLASS: Tint = [0.02, 0.025, 0.032];
const LAMP: Tint = [1, 0.7, 0.4], BURN: Tint = [0.62, 0.8, 1];
const TAU = Math.PI * 2;
export const LENGTH = 3400;

/** Flat triangles: nine floats of place, then a tint and a glow at each corner. */
class Kit {
  place: number[] = [];
  tint: number[] = [];
  tri(a: P, b: P, c: P, t: Tint, glow = 0) {
    this.place.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.tint.push(t[0], t[1], t[2], glow);
  }
  quad(a: P, b: P, c: P, d: P, t: Tint, glow = 0) { this.tri(a, b, c, t, glow); this.tri(a, c, d, t, glow); }
  /** A block from its eight corners: four at the start, four at the end. */
  block(a: P[], b: P[], t: Tint, glow = 0) {
    for (let i = 0; i < 4; i++) this.quad(a[i], b[i], b[(i + 1) % 4], a[(i + 1) % 4], t, glow);
    this.quad(a[0], a[1], a[2], a[3], t, glow);
    this.quad(b[0], b[1], b[2], b[3], t, glow);
  }
  box(x: number, y: number, z: number, l: number, h: number, d: number, t: Tint, glow = 0) {
    const side = (X: number) => [[X, y - h / 2, z - d / 2], [X, y + h / 2, z - d / 2], [X, y + h / 2, z + d / 2], [X, y - h / 2, z + d / 2]];
    this.block(side(x - l / 2), side(x + l / 2), t, glow);
  }
  bar(a: P, b: P, w: number, t: Tint) {
    const d = b.map((v, i) => v - a[i]), n = Math.hypot(...d), f = d.map(v => v / n);
    const s = Math.abs(f[1]) > 0.9 ? [0, -f[2], f[1]] : [-f[2], 0, f[0]], m = Math.hypot(...s), u = s.map(v => v / m);
    const v = [f[1]*u[2] - f[2]*u[1], f[2]*u[0] - f[0]*u[2], f[0]*u[1] - f[1]*u[0]];
    const end = (p: P) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => p.map((c, k) => c + w / 2 * (i * u[k] + j * v[k])));
    this.block(end(a), end(b), t);
  }
  /** A profile of [x, radius, tint] turned round the hull's axis. */
  turn(line: [number, number, Tint, number?][], n: number, from = 0) {
    for (let i = 0; i < line.length - 1; i++) {
      const [x0, r0, t, glow] = line[i], [x1, r1] = line[i + 1];
      for (let k = 0; k < n; k++) {
        const a = from + k / n * TAU, b = from + (k + 1) / n * TAU;
        this.quad(at(x0, r0, a), at(x1, r1, a), at(x1, r1, b), at(x0, r0, b), t, glow);
      }
    }
  }
}
const at = (x: number, r: number, a: number): P => [x, r * Math.cos(a), r * Math.sin(a)];
const dice = (s: number) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;

export function buildShip() {
  const hull = new Kit(), rings = [new Kit(), new Kit()], roll = dice(4117);
  const shade = (t: Tint): Tint => { const k = 0.68 + 0.42 * roll(); return [t[0] * k, t[1] * k, t[2] * k]; };

  // Raised plates over a turned hull. Gaps show the dark hull under them.
  function plates(k: Kit, radius: (x: number) => number, x0: number, x1: number, rows: number, sides: number, lift: number, bare = 0.1, lit = 0) {
    const L = (x1 - x0) / rows;
    for (let j = 0; j < sides; j++) for (let i = 0; i < rows; i++) {
      if (roll() < bare) continue;
      const wide = roll() < 0.25 && i < rows - 1 ? 2 : 1, a = (j + 0.03) / sides * TAU, b = (j + 0.97) / sides * TAU;
      const X = x0 + (i + 0.03) * L, Y = x0 + (i + wide - 0.03) * L, h = lift * (0.35 + roll()), t = shade(roll() < 0.12 ? GREY : PLATE);
      const end = (x: number) => { const r = radius(x); return [at(x, r - 3, a), at(x, r + h, a), at(x, r + h, b), at(x, r - 3, b)]; };
      k.block(end(X), end(Y), t);
      // Rows of small windows give the scale.
      if (roll() < lit) {
        const n = 4 + Math.floor(roll() * 7), mid = (a + b) / 2, r = radius((X + Y) / 2) + h + 0.8;
        for (let q = 0; q < n; q++) {
          const x = X + (q + 0.7) / (n + 0.4) * (Y - X);
          if (roll() < 0.75) k.box(...(at(x, r, mid) as [number, number, number]), 5, 3, 3, LAMP, 1);
        }
      }
      if (wide === 2) i++;
    }
  }

  // The drive bell: open at the stern, in three steps, with the burn deep inside.
  hull.turn([[-1700, 232, GREY], [-1700, 262, WHITE], [-1640, 276, WHITE], [-1624, 262, GREY], [-1600, 262, WHITE], [-1584, 318, WHITE], [-1560, 332, WHITE], [-1532, 332, GREY],
    [-1520, 300, WHITE], [-1500, 262, GREY], [-1484, 262, WHITE], [-1440, 246, WHITE], [-1425, 214, GREY], [-1412, 150, GREY]], 96);
  // The burn lights the bell's wall, brighter toward the throat.
  hull.turn([...Array(13)].map((_, i) => { const k = i / 12; return [-1700 + 240 * k, 232 - 90 * k ** 1.6, BURN, 0.012 + 0.34 * k ** 2.6] as [number, number, Tint, number]; }), 72);
  hull.turn([[-1462, 104, BURN, 0.5], [-1462, 62, BURN, 1.1], [-1462, 0, BURN, 1.1]], 48);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; hull.bar(at(-1692, 226, a), at(-1470, 148, a), 9, GREY); }
  for (let i = 0; i < 96; i++) if (i % 8) hull.box(...(at(-1546, 333, (i + 0.5) / 96 * TAU) as [number, number, number]), 9, 5, 9, roll() < 0.24 ? LAMP : DARK, 0);

  // The drive drum and its shaft.
  hull.turn([[-1425, 140, GREY], [-1405, 158, DARK], [-1150, 158, DARK], [-1125, 118, WHITE], [-1110, 84, GREY], [-650, 84, DARK], [-640, 60, GREY]], 16, TAU / 32);
  plates(hull, () => 158, -1400, -1155, 4, 16, 14, 0.12, 0.1);
  plates(hull, () => 84, -1105, -655, 9, 12, 9, 0.14, 0.16);
  for (const a of [0.4, 1.2, 2.6, 3.9, 5.2]) { hull.bar(at(-1140, 124, a), at(-820, 106, a), 13, GREY); hull.bar(at(-1120, 112, a + 0.12), at(-700, 104, a + 0.12), 7, WHITE); }

  // Two rings where people live. They turn against each other.
  const ring = (k: Kit, x: number, R: number, w: number, d: number, arms: number, hub: number) => {
    const c = d * 0.26, n = 144;
    k.turn([[x - w / 2, R - d + c, GREY], [x - w / 2, R - c, WHITE], [x - w / 2 + c, R, WHITE], [x + w / 2 - c, R, WHITE], [x + w / 2, R - c, WHITE], [x + w / 2, R - d + c, GREY], [x + w / 2 - c, R - d, GREY], [x - w / 2 + c, R - d, GREY], [x - w / 2, R - d + c, GREY]], n);
    for (let i = 0; i < 36; i++) {
      if (roll() < 0.12) continue;
      const a = (i + 0.04) / 36 * TAU, b = (i + 0.96) / 36 * TAU, h = R + 1 + 3 * roll(), t = shade(PLATE);
      k.block([at(x - w * 0.36, R - 2, a), at(x - w * 0.36, h, a), at(x - w * 0.36, h, b), at(x - w * 0.36, R - 2, b)], [at(x + w * 0.36, R - 2, a), at(x + w * 0.36, h, a), at(x + w * 0.36, h, b), at(x + w * 0.36, R - 2, b)], t);
    }
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      if (i % 12 === 0) continue;
      const a = (i + 0.14) / n * TAU, b = (i + 0.86) / n * TAU, X = x + s * (w / 2 + 0.8), on = roll() < 0.42;
      k.quad(at(X, R - d * 0.6, a), at(X, R - d * 0.42, a), at(X, R - d * 0.42, b), at(X, R - d * 0.6, b), on ? LAMP : GLASS, on ? 0.75 : 0);
    }
    for (let i = 0; i < arms; i++) {
      const a = (i + 0.5) / arms * TAU;
      k.bar(at(x, hub * 0.8, a), at(x, R - d * 0.8, a), w * 0.42, WHITE);
      for (const s of [-1, 1]) k.bar(at(x + s * w * 0.3, hub * 0.8, a), at(x + s * w * 0.3, R - d * 0.8, a), w * 0.12, GREY);
    }
    k.turn([[x - w * 0.8, hub * 0.7, GREY], [x - w * 0.8, hub, WHITE], [x + w * 0.8, hub, WHITE], [x + w * 0.8, hub * 0.7, GREY]], 32);
  };
  ring(rings[0], -755, 304, 54, 44, 6, 118);
  ring(rings[1], -330, 284, 50, 40, 4, 74);

  // The open spine: four rails, frames and ties round a dark pipe.
  const x0 = -650, x1 = 650, H = 30, bays = 30, L = (x1 - x0) / bays, corner = [[-H, -H], [H, -H], [H, H], [-H, H]];
  for (let j = 0; j < 4; j++) hull.bar([x0, ...corner[j]], [x1, ...corner[j]], 8, WHITE);
  for (let i = 0; i <= bays; i++) for (let j = 0; j < 4; j++) {
    hull.bar([x0 + i * L, ...corner[j]], [x0 + i * L, ...corner[(j + 1) % 4]], 5, WHITE);
    if (i < bays) hull.bar([x0 + i * L, ...corner[(j + i) % 4]], [x0 + (i + 1) * L, ...corner[(j + i + 1) % 4]], 4, GREY);
  }
  hull.box(0, 0, 0, x1 - x0, 26, 26, DARK);
  for (let i = 0; i < 14; i++) hull.box(-600 + i * 92, (roll() - 0.5) * 30, (roll() - 0.5) * 30, 30 + 34 * roll(), 38, 38, shade(PLATE));

  // Radiators fore and aft of the deck: dark panels in light frames.
  for (const X of [-540, 420]) for (const s of [-1, 1]) {
    hull.box(X, 0, s * 52, 26, 10, 60, WHITE);
    for (let i = 0; i < 5; i++) {
      const z = s * (92 + i * 36);
      hull.box(X, 0, z, 176, 5, 31, DARK);
      hull.box(X, 0, z + s * 17, 186, 9, 3.5, GREY);
      for (const q of [-1, 1]) hull.box(X + q * 91, 0, z, 6, 11, 36, WHITE);
    }
  }

  // The drop deck: a slab, swept wings, two tall blades, and six empty cradles under the wings.
  hull.box(-20, 6, 0, 370, 46, 130, WHITE);
  hull.box(-20, -22, 0, 330, 14, 110, GREY);
  for (const s of [-1, 1]) {
    for (const [z0, z1, a, b, c, d, y] of [[60, 200, -170, 130, -130, 70, 10], [60, 270, -120, 60, -70, 10, 24], [60, 165, 60, 165, 90, 150, 2]]) {
      const end = (z: number, p: number, q: number, h: number) => [[p, y - h, s * z], [q, y - h, s * z], [q, y + h, s * z], [p, y + h, s * z]];
      hull.block(end(z0, a, b, 11), end(z1, c, d, 6), shade(WHITE));
      for (let i = 0; i < 9; i++) hull.box(a + 26 + roll() * (c < d ? d - a - 46 : 60), y + 10, s * (z0 + 12 + roll() * (z1 - z0) * 0.6), 18 + 30 * roll(), 8, 14 + 16 * roll(), shade(PLATE));
    }
    hull.box(-20, 78, s * 30, 270, 96, 20, WHITE);
    hull.box(-20, 128, s * 30, 210, 8, 12, GREY);
    for (let i = 0; i < 7; i++) hull.box(-134 + i * 38, 70, s * 41, 32, 74, 4, shade(PLATE));
    for (let i = 0; i < 34; i++) { const on = roll() < 0.5; hull.box(-140 + i * 7.3, 112, s * 40.8, 4.4, 5, 1.4, on ? LAMP : GLASS, on ? 0.9 : 0); }
    for (let i = 0; i < 3; i++) {
      const z = s * (92 + i * 46);
      hull.box(-20, -12, z, 130, 10, 8, GREY);
      for (const q of [-1, 0, 1]) { hull.box(-20 + q * 52, -26, z - 13, 6, 26, 4, GREY); hull.box(-20 + q * 52, -26, z + 13, 6, 26, 4, GREY); }
    }
  }

  // Fore: drum, collar, the long bulb, a pair of masts, and the forked bow.
  const bulb = (x: number) => 62 + 56 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - 900) / 470))) ** 0.7;
  hull.turn([[640, 40, GREY], [655, 104, DARK], [860, 104, DARK], [872, 150, WHITE], [900, 150, WHITE], [908, 92, GREY]], 48);
  plates(hull, () => 104, 660, 856, 3, 14, 9, 0.1, 0.2);
  for (let i = 0; i < 48; i++) if (i % 6) hull.box(...(at(886, 151, (i + 0.5) / 48 * TAU) as [number, number, number]), 14, 4, 4, GREY);
  hull.turn([...Array(24)].map((_, i) => { const x = 906 + i * 20; return [x, bulb(x) - 3, DARK] as [number, number, Tint]; }), 32);
  plates(hull, bulb, 912, 1360, 13, 28, 7, 0.09, 0.13);
  for (const s of [-1, 1]) {
    hull.bar([1120, 96, s * 34], [1120, 262, s * 34], 13, WHITE);
    hull.bar([1138, 90, s * 34], [1126, 230, s * 34], 5, GREY);
    hull.box(1120, 268, s * 34, 26, 14, 18, WHITE);
    hull.box(1120, 277, s * 34, 8, 5, 8, LAMP, 1.5);
  }
  for (const y of [150, 205]) hull.bar([1120, y, -34], [1120, y, 34], 6, GREY);
  hull.turn([[1364, 56, GREY], [1400, 44, GREY], [1420, 44, WHITE], [1432, 74, DARK], [1560, 80, DARK], [1612, 62, GREY], [1616, 0, GREY]], 12, TAU / 24);
  plates(hull, x => 74 + (x - 1432) * 0.045, 1436, 1560, 3, 12, 8, 0.08, 0.2);
  for (const s of [-1, 1]) for (const q of [-1, 1]) {
    hull.block([[1590, q * 14, s * 26], [1590, q * 46, s * 26], [1590, q * 46, s * 60], [1590, q * 14, s * 60]], [[1702, q * 16, s * 30], [1702, q * 32, s * 30], [1702, q * 32, s * 50], [1702, q * 16, s * 50]], shade(WHITE));
    hull.box(1650, q * 27, s * 58, 50, 9, 4, GLASS);
  }
  return { hull, rings };
}
