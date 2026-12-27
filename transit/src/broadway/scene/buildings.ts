// The buildings at their true place and height, with plain fronts: shop windows on the street, windows over them, a roof edge. No names.
import { BoxGeometry, Color } from 'three';
import { BLOCK, nearest, street, within } from '../dims.ts';
import { BUILDINGS, ROADS } from '../map.ts';
import type { Point } from '../map.ts';
import { PARTS } from './grey.ts';
import type { Tone } from './grey.ts';
import { body } from './shapes.ts';

/** One look: its walls, its trim, the plain band over the shops, or null for a house with no shop. wide gives ribbon windows. */
interface Look { wall: Tone; trim: Tone; shop: Tone | null; wide?: boolean }
const HOUSE: Look = { wall: 'cream', trim: 'white', shop: null };
/** The looks by the buildings' places in map.ts, after the photographs: brick beside the station, a pale office on the corner, a grey bank. */
const LOOKS: Record<number, Look> = {
  0: { wall: 'brick', trim: 'pale', shop: 'black' }, 1: { wall: 'ochre', trim: 'white', shop: 'steel' }, 2: { wall: 'lilac', trim: 'white', shop: 'steel', wide: true }, 3: { wall: 'pale', trim: 'zinc', shop: 'brick', wide: true },
  4: { wall: 'cream', trim: 'pale', shop: 'green' }, 5: { wall: 'brick', trim: 'cream', shop: 'cream' }, 6: { wall: 'pale', trim: 'white', shop: null }, 7: { wall: 'lilac', trim: 'white', shop: null },
  10: { wall: 'white', trim: 'zinc', shop: null }, 12: { wall: 'brick', trim: 'white', shop: null }, 13: { wall: 'white', trim: 'zinc', shop: null }, 14: { wall: 'ochre', trim: 'pale', shop: 'steel' },
  15: { wall: 'ochre', trim: 'white', shop: null }, 16: { wall: 'slab', trim: 'slab', shop: 'steel', wide: true }, 17: { wall: 'ochre', trim: 'pale', shop: 'blue' },
};
/** The big market has a file of its own: scene/market.ts. */
const OWN = new Set([8, 11]);
// A storey, a shop's height, and the windows of a house.
const STOREY = 3.5, SHOP = 2.9, PANE = { wide: 1.3, high: 1.45, every: 3.1, sill: 0.95 };

// The rooms behind the windows: warm, paler, and one with a small lamp.
const LIT = [new Color(1, 1, 1), new Color(0.95, 1.12, 1.35), new Color(0.75, 0.7, 0.62), new Color(0.4, 0.36, 0.3)], HOME = 0.42, OFFICE = 0.55, OPEN = 0.85;
/** A wall seen from the street: puts boxes on it by metres along it, and by height. */
export function face(a: Point, b: Point, out: Point) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], turn = Math.atan2(u[1], u[0]);
  function put(tone: Tone, s0: number, s1: number, y0: number, y1: number, deep: number, tint?: Color) {
    const s = (s0 + s1) / 2, d = deep / 2 - 0.02, g = new BoxGeometry(s1 - s0, y1 - y0, deep + 0.04).toNonIndexed(), p = g.attributes.position;
    // A lit room is brighter near its ceiling.
    const shades = tint && Array.from({ length: p.count }, (_, i) => p.getY(i) > 0 ? 1 : 0.45);
    PARTS.add(g.rotateY(-turn).translate(a[0] + u[0] * s + out[0] * d, (y0 + y1) / 2, a[1] + u[1] * s + out[1] * d), tone, shades, tint);
  }
  /** A pane of glass. This share of them has a light behind it in the dusk, and some rooms are darker. */
  function pane(s0: number, s1: number, y0: number, y1: number, deep: number, share: number) {
    const r = Math.sin(a[0] * 12.99 + a[1] * 78.23 + s0 * 37.7 + y0 * 9.31) * 43758.55, h = r - Math.floor(r);
    if (h < share) put('glow', s0, s1, y0, y1, deep, LIT[Math.floor(h / share * LIT.length)]); else put('glass', s0, s1, y0, y1, deep);
  }
  return { long, put, pane };
}
const big = ROADS.filter(r => r.kind === 'primary' || r.kind === 'secondary');
/** Dresses one side. n is the number of storeys, and foot the street there. */
function dress({ trim, shop, wide }: Look, a: Point, b: Point, out: Point, roof: number) {
  const { long, put, pane } = face(a, b, out), mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], foot = Math.max(street(...a), street(...b)), high = roof - foot, n = Math.max(1, Math.round(high / STOREY)), storey = high / n;
  // A shop front looks at a big street. The other sides are plain.
  const front = Math.min(...big.map(r => nearest(r.line, mid).d - r.wide / 2)) < 17, sells = front && shop !== null;
  if (long > 1) put(trim, -0.12, long + 0.12, roof - 0.1, roof + 0.4, 0.14);
  if (long < 3) return;
  if (sells) {
    const k = Math.max(1, Math.round((long - 0.8) / 4.4)), bay = (long - 0.8) / k, top = foot + Math.min(SHOP, high - 0.7);
    for (let i = 0; i < k; i++) {
      const s0 = 0.4 + i * bay + 0.2, s1 = 0.4 + (i + 1) * bay - 0.2, door = i % 3 === 1;
      put('black', s0 - 0.07, s1 + 0.07, foot + (door ? 0 : 0.4), top + 0.07, 0.05);
      // A door stands beside its window.
      if (door && s1 - s0 > 2.6) { pane(s0, s0 + 1.1, foot + 0.12, top, 0.08, OPEN); pane(s0 + 1.2, s1, foot + 0.5, top, 0.08, OPEN); } else pane(s0, s1, foot + (door ? 0.12 : 0.5), top, 0.08, OPEN);
    }
    put(shop, 0.15, long - 0.15, top + 0.12, Math.min(top + 0.75, roof - 0.12), 0.22);
  }
  for (let i = sells ? 1 : 0; i < n; i++) {
    const y = foot + i * storey + (i || sells ? PANE.sill : 1.2);
    if (y + PANE.high > roof - 0.25) break;
    if (wide) {
      const bays = Math.max(1, Math.round((long - 1.4) / 1.8)), bay = (long - 1.4) / bays;
      for (let k = 0; k < bays; k += 3) pane(0.7 + k * bay, 0.7 + Math.min(bays, k + 3) * bay, y, y + PANE.high, 0.05, OFFICE);
      for (let k = 0; k <= bays; k++) put('zinc', 0.7 + k * bay - 0.04, 0.7 + k * bay + 0.04, y, y + PANE.high, 0.09);
      continue;
    }
    const k = Math.floor((long - 1) / PANE.every), gap = k ? long / k : 0;
    for (let j = 0; j < k; j++) {
      const s = (j + 0.5) * gap;
      put(trim, s - PANE.wide / 2 - 0.09, s + PANE.wide / 2 + 0.09, y - 0.12, y + PANE.high + 0.09, 0.04);
      pane(s - PANE.wide / 2, s + PANE.wide / 2, y, y + PANE.high, 0.07, HOME);
      put(trim, s - 0.03, s + 0.03, y, y + PANE.high, 0.09);
    }
  }
}
/** Builds the buildings. */
export function buildings() {
  const edge = ([x, z]: Point) => x < BLOCK.x0 + 0.4 || x > BLOCK.x1 - 0.4 || z > BLOCK.front - 0.4;
  BUILDINGS.forEach(({ top: roof, line }, i) => {
    if (OWN.has(i)) return;
    const look = LOOKS[i] ?? HOUSE, low = Math.min(...line.map(p => street(...p))) - 0.5;
    body(look.wall, line, low, roof);
    // Gravel lies on the roof.
    body('road', line, roof - 0.05, roof + 0.05, false);
    PARTS.into('wire', () => line.forEach((a, k) => {
      const b = line[(k + 1) % line.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]), mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], side: Point = [(b[1] - a[1]) / long, (a[0] - b[0]) / long];
      const out: Point = within([mid[0] + side[0] * 0.2, mid[1] + side[1] * 0.2], line) ? [-side[0], -side[1]] : side, before: Point = [mid[0] + out[0] * 1.2, mid[1] + out[1] * 1.2];
      // A side against another building, or cut by the block's edge, stays bare.
      if (long < 0.4 || edge(mid) || BUILDINGS.some((o, j) => j !== i && o.top > roof - 3 && within(before, o.line))) return;
      dress(look, a, b, out, roof);
    }));
    // A few machines stand on a big roof.
    const xs = line.map(p => p[0]), zs = line.map(p => p[1]), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], count = Math.min(7, Math.floor((x1 - x0) * (z1 - z0) / 260));
    for (let k = 0; k < count; k++) {
      const p: Point = [x0 + (x1 - x0) * ((k * 0.618 + i * 0.37) % 1), z0 + (z1 - z0) * ((k * 0.414 + i * 0.71 + 0.2) % 1)], w = 1 + (k * 0.77 % 1);
      if ([[-w, -w], [w, -w], [w, w], [-w, w]].every(([dx, dz]) => within([p[0] + 1.4 * dx, p[1] + 1.4 * dz], line)) && !edge([p[0] - w, p[1] + w])) PARTS.add(new BoxGeometry(2 * w, 1.1 + 0.5 * (k % 2), 1.6).rotateY(0.56).translate(p[0], roof + 0.6, p[1]), 'zinc');
    }
  });
}
