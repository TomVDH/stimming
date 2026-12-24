// The clown truck: a flat steel wedge, and the clown who drives it. Units are metres.
// x runs forward, y up, z across. car.ts adds the wheels, the lamps and the seams.
import { BoxGeometry, BufferGeometry, Color, Euler, Float32BufferAttribute, IcosahedronGeometry, Matrix4, Quaternion, ShapeUtils, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Point = readonly number[];
export interface Wedge {
  half: number;
  /** The wheels: half the wheelbase, and their radius. */
  axle: number; r: number;
  /** The front from the foot up. The belt starts at its third point. */
  nose: Point[];
  /** The peak of the roof, the rear edge of the top, the end of the belt, then down the tail. */
  top: Point[];
  /** The side window. */
  glass: Point[];
  /** The height of the lower edge between the wheels. */
  sill: number;
}

const A = new Vector3(), B = new Vector3(), C = new Vector3();
/** Collects flat faces. out points to the side that shows. */
function sheet() {
  const at: number[] = [], dirs: number[] = [];
  const tri = (a: Point, b: Point, c: Point, out: Point) => {
    A.fromArray(a as number[]); B.fromArray(b as number[]).sub(A); C.fromArray(c as number[]).sub(A);
    const n = B.cross(C).normalize(), back = n.x * out[0] + n.y * out[1] + n.z * out[2] < 0;
    if (back) n.negate();
    for (const p of back ? [a, c, b] : [a, b, c]) { at.push(...p); dirs.push(n.x, n.y, n.z); }
  };
  return {
    quad(a: Point, b: Point, c: Point, d: Point, out: Point) { tri(a, b, c, out); tri(a, c, d, out); },
    /** A flat panel with holes. place gives each corner its point. */
    panel(edge: Point[], holes: Point[][], place: (p: Point) => Point, out: Point) {
      const all = [edge, ...holes].flat(), flat = (l: Point[]) => l.map(([x, y]) => new Vector2(x, y));
      for (const [a, b, c] of ShapeUtils.triangulateShape(flat(edge), holes.map(flat))) tri(place(all[a]), place(all[b]), place(all[c]), out);
    },
    made() {
      const g = new BufferGeometry();
      g.setAttribute('position', new Float32BufferAttribute(at, 3));
      g.setAttribute('normal', new Float32BufferAttribute(dirs, 3));
      g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(at.length / 3 * 2), 2));
      return g;
    },
  };
}

// Half the roof's width at its peak, and how fast the side draws in below the belt.
const PEAK = 0.66, TUCK = 0.1;
/** Builds the steel, the glass and the dark parts. */
export function makeWedge({ half, axle, r, nose, top, glass, sill }: Wedge) {
  const steel = sheet(), dark = sheet(), pane = sheet();
  const [foot, chin, front, brow] = nose, [peak, edge, rear, bump, heel] = top;
  /** The height of the fold along the side. */
  const belt = (x: number) => front[1] + (rear[1] - front[1]) * (front[0] - x) / (front[0] - rear[0]);
  const draw = (half - PEAK) / (peak[1] - belt(peak[0]));
  // The side has two flat faces, over the belt and under it.
  const side = (x: number, y: number) => { const d = y - belt(x); return half - (d > 0 ? draw * d : -TUCK * d); };
  const roof = (x: number) => { const e = x > peak[0] ? brow : edge; return peak[1] + (e[1] - peak[1]) * (x - peak[0]) / (e[0] - peak[0]); };

  /** An arch from front to rear, grown by g. Its feet stand at two heights. */
  const arch = (x: number, g: number, fore: number, aft: number): Point[] => {
    const a = r + 0.1 + g, b = r * 0.66 + g * 0.6, high = 2 * r + 0.05 + g * 0.7;
    return [[x + a, fore], [x + a, r + 0.06], [x + b, high], [x - b, high], [x - a, r + 0.06], [x - a, aft]];
  };
  const cut = (g: number) => [arch(axle, g, foot[1], sill), arch(-axle, g, sill, heel[1])], outer = cut(0.09), inner = cut(0);
  for (const s of [-1, 1]) {
    const on = ([x, y]: Point): Point => [x, y, s * side(x, y)], off = ([x, y]: Point, d: number): Point => [x, y, s * (side(x, y) + d)], out = [0, 0, s];
    steel.panel([front, brow, peak, edge, rear], [glass as Point[]], on, out);
    steel.panel([front, chin, foot, ...outer[0], ...outer[1], heel, bump, rear], [], on, out);
    pane.panel(glass, [], on, out);
    // A dark strip runs round each arch. The well goes right across, so no light shows through.
    [axle, -axle].forEach((x, k) => {
      const o = outer[k], i = inner[k];
      for (let n = 0; n < o.length - 1; n++) {
        const to = [x - (i[n][0] + i[n + 1][0]) / 2, r - (i[n][1] + i[n + 1][1]) / 2, 0], deep = (p: Point): Point => [p[0], p[1], 0];
        dark.quad(off(o[n], 0.012), off(o[n + 1], 0.012), off(i[n + 1], 0.012), off(i[n], 0.012), out);
        dark.quad(off(o[n], 0), off(o[n + 1], 0), off(o[n + 1], 0.012), off(o[n], 0.012), [-to[0], -to[1], 0]);
        dark.quad(off(i[n], 0.012), off(i[n + 1], 0.012), deep(i[n + 1]), deep(i[n]), to);
      }
    });
    // The post between the doors.
    const low = belt(0) + 0.05, high = roof(0) - 0.1;
    dark.quad(off([0.05, low], 0.004), off([-0.04, low], 0.004), off([-0.04, high], 0.004), off([0.05, high], 0.004), out);
  }

  /** A face across the body between two points of the outline. */
  const across = (into: typeof steel, a: Point, b: Point, out: Point) => { const p = side(a[0], a[1]), q = side(b[0], b[1]); into.quad([...a, p], [...b, q], [...b, -q], [...a, -p], out); };
  across(steel, brow, front, [1, 0, 0]);
  across(steel, front, chin, [1, 0, 0]);
  across(dark, chin, foot, [1, 0, 0]);
  across(dark, foot, inner[0][0], [0, -1, 0]);
  across(dark, inner[0][5], inner[1][0], [0, -1, 0]);
  across(dark, inner[1][5], heel, [0, -1, 0]);
  across(dark, heel, bump, [-1, 0, 0]);
  across(steel, bump, rear, [-1, 0, 0]);
  across(steel, rear, edge, [-1, 0, 0]);

  // The two slopes of the top, each with flush panels in it.
  const high = (lift = 0) => ([x, z]: Point): Point => [x, roof(x) + lift, z], up = [0, 1, 0];
  /** A panel's corners between two places along the top, inset from the edge. */
  const across4 = (a: number, b: number, inset: number): Point[] => { const p = side(a, roof(a)) - inset, q = side(b, roof(b)) - inset; return [[a, p], [b, q], [b, -q], [a, -p]]; };
  const screen = across4(1.72, 0.34, 0.06), lid = across4(0.14, -0.94, 0.06), cover = across4(-1.04, edge[0] + 0.09, 0.07);
  steel.panel(across4(brow[0], peak[0], 0), [screen], high(), up);
  steel.panel(across4(peak[0], edge[0], 0), [lid, cover], high(), up);
  pane.panel(screen, [], high(), up);
  pane.panel(lid, [], high(), up);
  dark.panel(cover, [], high(), up);
  // The bonnet's rear seam.
  dark.panel(across4(1.84, 1.826, 0.05), [], high(0.003), up);

  return {
    body: { geometry: steel.made(), lining: dark.made(), side, rim: (x: number) => belt(x) + 0.02, wrap: (g: BufferGeometry, _front: boolean) => g },
    roof: null, glass: pane.made(), narrow: (_y: number) => 1,
  };
}

const SKIN = 0xf2e8dc, HAIR = 0xd9531c, RED = 0xb80f12, BLUE = 0x2f6fb0, DARK = 0x120f10, WHITE = 0xffffff;
/** The clown's head. It looks along +z, and its colours are in the points. */
export function makeClown(far: boolean): BufferGeometry {
  const list: BufferGeometry[] = [], m = new Matrix4(), q = new Quaternion(), e = new Euler(), c = new Color();
  const add = (geo: BufferGeometry, hex: number, at: Point, size: Point = [1, 1, 1], turn = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(m.compose(A.fromArray(at as number[]), q.setFromEuler(e.set(0, 0, turn)), B.fromArray(size as number[])));
    const n = g.attributes.position.count, rgb = new Float32Array(3 * n);
    c.set(hex);
    for (let i = 0; i < n; i++) c.toArray(rgb, 3 * i);
    g.setAttribute('color', new Float32BufferAttribute(rgb, 3));
    list.push(g);
  };
  const ball = (r: number, cut: number) => new SphereGeometry(r, far ? Math.ceil(cut / 2) : cut, far ? Math.ceil(cut / 3) : Math.ceil(cut * 0.65));
  add(ball(0.3, 20), SKIN, [0, 0, 0], [1, 1.12, 0.92]);
  add(ball(0.085, 12), RED, [0, -0.01, 0.31]);
  for (const s of [-1, 1]) {
    // A blue patch, the eye, and the pupil.
    add(ball(0.1, 10), BLUE, [s * 0.115, 0.12, 0.215], [0.72, 1.35, 0.3]);
    add(ball(0.06, 10), WHITE, [s * 0.11, 0.095, 0.235], [0.9, 1.1, 0.5]);
    add(ball(0.026, 8), DARK, [s * 0.1, 0.09, 0.262], [1, 1.2, 0.5]);
    add(ball(0.065, 10), RED, [s * 0.185, -0.08, 0.2], [1, 1, 0.4]);
    if (!far) add(new BoxGeometry(0.09, 0.018, 0.02), DARK, [s * 0.12, 0.262, 0.165], [1, 1, 1], s * -0.35);
  }
  // A wide smile.
  add(new TorusGeometry(0.125, 0.03, far ? 3 : 6, far ? 5 : 12, Math.PI), RED, [0, -0.1, 0.235], [1, 0.85, 0.8], Math.PI);
  // The curls stand round the face.
  const curls = [[0, 0.36, -0.02, 0.15], ...[-1, 1].flatMap(s => [[s * 0.18, 0.33, -0.02, 0.15], [s * 0.32, 0.2, -0.02, 0.16], [s * 0.38, 0.03, -0.04, 0.16], [s * 0.34, -0.14, -0.05, 0.14]])];
  for (const [x, y, z, r] of curls) add(new IcosahedronGeometry(r, far ? 0 : 1), HAIR, [x, y, z]);
  const g = mergeGeometries(list);
  list.forEach(o => o.dispose());
  return g;
}
