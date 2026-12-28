// Which street lamps light a place, and who stands in their light: flat tables from above. Pure: no three.js here.
// Each vehicle and each person goes into the cells that its shadow from the strongest lamps may touch.

/** A lamp's middle in metres, and its light against a street lamp's. */
export type Spot = readonly [x: number, y: number, z: number, power?: number];
/** The cells of the lamps, the vehicles and the people, in metres, and how many each cell lists. */
export const CELLS = { lamp: 4, car: 2, folk: 1 } as const, SLOTS = { lamp: 10, car: 10, folk: 8 } as const;
/** A lamp farther off than this throws no shadow, and no shadow is longer than LONG. */
export const REACH = 16, LONG = 10;
// The lamps that count for one caster, and half the width of a person with their arms.
const MOST = 3, BODY = 0.5;
type Point = [x: number, z: number];

/** Makes the tables over a flat box from low, wide by deep metres. */
export function makeLampMap(low: Point, [wide, deep]: Point, spots: readonly Spot[]) {
  const across = (cell: number) => [Math.ceil(wide / cell), Math.ceil(deep / cell)] as const;
  const [lw, lh] = across(CELLS.lamp), [cw, ch] = across(CELLS.car), [fw, fh] = across(CELLS.folk);
  const lamps = new Float32Array(lw * lh * SLOTS.lamp * 4), cars = new Uint8Array(cw * ch * SLOTS.car), folk = new Uint8Array(fw * fh * SLOTS.folk * 2);
  /** The light of a lamp from this far, as soft.ts has it. */
  const power = (s: Spot, d2: number) => (s[3] ?? 1) / (d2 + 0.6);
  const near: Spot[][] = Array.from({ length: lw * lh }, (_, i) => {
    const x = low[0] + (i % lw + 0.5) * CELLS.lamp, z = low[1] + (Math.floor(i / lw) + 0.5) * CELLS.lamp, off = (s: Spot) => (s[0] - x) ** 2 + (s[2] - z) ** 2;
    return spots.filter(s => off(s) < (REACH + CELLS.lamp * 0.75) ** 2).sort((a, b) => power(b, off(b)) - power(a, off(a))).slice(0, SLOTS.lamp);
  });
  near.forEach((list, i) => list.forEach((s, k) => lamps.set([s[0], s[1], s[2], s[3] ?? 1], (i * SLOTS.lamp + k) * 4)));

  /** The lamps that throw the strongest shadows of something at this place, whose foot stands at y. */
  function over(x: number, y: number, z: number): Spot[] {
    const c = Math.floor((x - low[0]) / CELLS.lamp), r = Math.floor((z - low[1]) / CELLS.lamp);
    if (c < 0 || r < 0 || c >= lw || r >= lh) return [];
    const way = (s: Spot) => power(s, (s[0] - x) ** 2 + (s[1] - y) ** 2 + (s[2] - z) ** 2);
    return near[r * lw + c].filter(s => s[1] > y + 1).sort((a, b) => way(b) - way(a)).slice(0, MOST);
  }
  /** Where the lamp throws a point at height high over the ground at y. */
  function thrown(s: Spot, x: number, z: number, y: number, high: number): Point {
    const left = Math.max(0.05, s[1] - y - high), k = high / left, dx = (x - s[0]) * k, dz = (z - s[2]) * k, far = Math.hypot(dx, dz), cut = far > LONG ? LONG / far : 1;
    return [x + dx * cut, z + dz * cut];
  }
  /** Calls to for each cell that the hull of the points touches, grown by some metres. */
  function sweep(points: readonly Point[], grow: number, cell: number, w: number, h: number, to: (at: number) => void) {
    let top = Infinity, end = -Infinity;
    for (const p of points) { top = Math.min(top, p[1]); end = Math.max(end, p[1]); }
    for (let r = Math.max(0, Math.floor((top - grow - low[1]) / cell)); r <= Math.min(h - 1, Math.floor((end + grow - low[1]) / cell)); r++) {
      // The hull between two lines: the ends of all the ways from point to point, clipped to them.
      const z0 = low[1] + r * cell - grow, z1 = z0 + cell + 2 * grow;
      let a = Infinity, b = -Infinity;
      for (let i = 0; i < points.length; i++) for (let j = i; j < points.length; j++) {
        const p = points[i], q = points[j], dz = q[1] - p[1];
        if (Math.max(p[1], q[1]) < z0 || Math.min(p[1], q[1]) > z1) continue;
        const u = dz ? (z0 - p[1]) / dz : 0, v = dz ? (z1 - p[1]) / dz : 1, t0 = Math.max(0, Math.min(u, v)), t1 = Math.min(1, Math.max(u, v)), x0 = p[0] + (q[0] - p[0]) * t0, x1 = p[0] + (q[0] - p[0]) * t1;
        a = Math.min(a, x0, x1);
        b = Math.max(b, x0, x1);
      }
      for (let c = Math.max(0, Math.floor((a - grow - low[0]) / cell)); c <= Math.min(w - 1, Math.floor((b + grow - low[0]) / cell)); c++) to(r * w + c);
    }
  }
  /** Empties the tables of vehicles and people. */
  function start() { cars.fill(0); folk.fill(0); }
  /** Puts vehicle id, from 1 to 255. lo and hi are the corners of its box in its own frame, and dx, dz its way. */
  function car(id: number, x: number, y: number, z: number, dx: number, dz: number, lo: ArrayLike<number>, hi: ArrayLike<number>) {
    const foot: Point[] = [[lo[0], lo[2]], [lo[0], hi[2]], [hi[0], lo[2]], [hi[0], hi[2]]].map(([u, v]) => [x + u * dx - v * dz, z + u * dz + v * dx]);
    for (const s of over(x, y, z)) sweep([...foot, ...foot.map(p => thrown(s, p[0], p[1], y, hi[1]))], 0.3, CELLS.car, cw, ch, c => {
      for (let k = c * SLOTS.car, end = k + SLOTS.car; k < end && cars[k] !== id; k++) if (!cars[k]) { cars[k] = id; break; }
    });
  }
  /** Puts person n, counted from 0. */
  function person(n: number, x: number, y: number, z: number, size: number) {
    const lsb = (n + 1) & 255, msb = (n + 1) >> 8;
    for (const s of over(x, y, z)) sweep([[x, z], thrown(s, x, z, y, 1.9 * size)], BODY * size, CELLS.folk, fw, fh, c => {
      for (let k = c * SLOTS.folk * 2, end = k + SLOTS.folk * 2; k < end; k += 2) {
        if (folk[k] === lsb && folk[k + 1] === msb) break;
        if (!folk[k] && !folk[k + 1]) { folk[k] = lsb; folk[k + 1] = msb; break; }
      }
    });
  }
  return { low, lamps, cars, folk, sizes: { lamp: [lw, lh], car: [cw, ch], folk: [fw, fh] } as const, over, start, car, person };
}
export type LampMap = ReturnType<typeof makeLampMap>;
