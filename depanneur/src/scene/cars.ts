// Parked cars under a night of snow: a smooth body, glass, wheels, and a soft blanket on top.
// No make and no model: three plain shapes.
import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, Group, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, type Material } from 'three/webgpu';
import { ok } from '../color.ts';
import { ROAD_Y } from '../measures.ts';
import { noise } from '../snow/grid.ts';
import { M, box, matte, put } from './kit.ts';
import { line, skin, snowCap, type Point } from './loft.ts';
import { paint as print } from './print.ts';

type Curve = [number, number][];
/** A car's side view. All lengths are metres from its nose. */
interface Shape {
  long: number;
  /** Half its width. */
  half: number;
  /** The bonnet, the window sills and the boot. */
  belt: Curve;
  /** The windscreen, the roof and the rear window. */
  roof: Curve;
  axles: [number, number];
  wheel: number;
  /** The side glass, pane by pane. */
  panes: [number, number][];
  /** The door gaps. */
  seams: number[];
}
export const SHAPES: Record<'sedan' | 'hatch' | 'tall', Shape> = {
  sedan: {
    long: 4.5, half: 0.87, axles: [0.9, 3.5], wheel: 0.32, panes: [[1.66, 2.5], [2.6, 3.46]], seams: [1.5, 2.55, 3.3],
    belt: [[0, 0.6], [0.06, 0.7], [0.3, 0.8], [1.1, 0.93], [1.5, 0.96], [3.4, 1], [3.75, 1.02], [4.2, 1], [4.42, 0.93], [4.5, 0.7]],
    roof: [[1.15, 0.92], [1.55, 1.13], [2.05, 1.38], [2.5, 1.45], [2.9, 1.43], [3.3, 1.31], [3.72, 1.06], [3.85, 1]],
  },
  hatch: {
    long: 4, half: 0.85, axles: [0.78, 3.3], wheel: 0.31, panes: [[1.45, 2.25], [2.35, 3.2]], seams: [1.3, 2.3, 3.05],
    belt: [[0, 0.6], [0.06, 0.72], [0.28, 0.83], [0.95, 0.97], [2.4, 1], [3.85, 1.03], [3.95, 0.95], [4, 0.72]],
    roof: [[0.92, 0.95], [1.35, 1.2], [1.8, 1.45], [2.4, 1.53], [3.2, 1.49], [3.6, 1.36], [3.92, 0.98]],
  },
  tall: {
    long: 4.5, half: 0.91, axles: [0.88, 3.56], wheel: 0.36, panes: [[1.6, 2.45], [2.55, 3.35], [3.46, 4.02]], seams: [1.42, 2.5, 3.38],
    belt: [[0, 0.74], [0.06, 0.88], [0.28, 0.99], [1.05, 1.1], [2.5, 1.13], [4.35, 1.15], [4.45, 1.08], [4.5, 0.8]],
    roof: [[1.02, 1.08], [1.45, 1.35], [1.92, 1.62], [2.5, 1.7], [3.7, 1.68], [4.1, 1.55], [4.42, 1.1]],
  },
};

const coat = (L: number, C: number, h: number) => new MeshPhysicalMaterial({ color: ok(L, C, h), roughness: 0.42, metalness: 0.25, clearcoat: 0.7, clearcoatRoughness: 0.25 });
/** Paint dulled by road salt. */
export const PAINT = { red: coat(0.42, 0.14, 27), grey: coat(0.5, 0.01, 250), navy: coat(0.3, 0.06, 262), sand: coat(0.62, 0.035, 85), green: coat(0.37, 0.05, 165) };
const glass = new MeshPhysicalMaterial({ color: ok(0.16, 0.01, 250), roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 });
const lens = new MeshPhysicalMaterial({ color: ok(0.72, 0.01, 240), roughness: 0.2, clearcoat: 1 }), tail = new MeshPhysicalMaterial({ color: ok(0.34, 0.14, 22), roughness: 0.25, clearcoat: 1 });
const rim = matte(0.55, 0.006, 250, 0.45);

// A single enamel sheet keeps the six distant plates together.
const tags = ['C84 251', 'V17 032', 'H46 619', 'D51 322', 'L20 715', 'P64 009', 'B12 437'];
const enamel = new MeshStandardMaterial({
  roughness: .46,
  map: print(256, 128 * tags.length, d => {
    for (const tag of tags) {
      d.fillStyle = '#e0d8bd'; d.fillRect(0, 0, 256, 128);
      d.fillStyle = '#142f52'; d.textAlign = 'center';
      d.font = 'bold 25px Arial'; d.fillText('QUÉBEC', 128, 28);
      d.font = 'bold 68px Arial'; d.fillText(tag, 128, 98, 229);
      d.strokeStyle = '#142f52'; d.lineWidth = 5; d.strokeRect(4, 4, 248, 120);
      d.translate(0, 128);
    }
  }),
});

function ends(c: Group, plates: Group, shape: keyof typeof SHAPES, seed: number) {
  const nose = SHAPES[shape].long / 2, rear = -nose, lift = shape === 'tall' ? .12 : 0;
  const front = new Group(), back = new Group();
  front.position.set(nose, lift, 0);
  back.position.set(rear, lift * .8, 0);
  c.add(front, back);
  // Only the back has a plate here.
  const tag = new PlaneGeometry(.305, .15), uv = tag.attributes.uv;
  const row = (seed - 1) % tags.length;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (row + 1 - uv.getY(i)) / tags.length);
  box(back, M.iron, [-.029, 0], [.541, .733], [-.18, .18]);
  const hung = put(plates, tag, enamel, rear - .032, .636 + lift * .8, 0);
  hung.rotation.y = -Math.PI / 2;
  box(back, M.black, [-.078, .03], [.328, .444], [-.747, .747]);
  box(back, rim, [-.084, .025], [.405, .449], [-.748, .748]);
  box(back, M.iron, [-.046, .045], [.747, .78], [-.11, .11]);

  box(front, M.black, [-.04, .016], [.392, .598], [-.666, .666]);
  box(front, rim, [-.06, .024], [.595, .613], [-.663, .663]);
  for (let j = 0; j < 4; j++) {
    const y = .427 + .044 * j;
    box(front, rim, [.016, .026], [y, y + .012], [-.313, .313]);
  }
  box(front, M.black, [-.072, .084], [.262, .376], [-.73, .73]);
  box(front, rim, [-.073, .09], [.346, .391], [-.731, .731]);
  for (const way of [-1, 1]) {
    const z = way * .477;
    box(back, M.black, [-.024, .024], [.562, .765], [z - .169, z + .169]);
    box(back, tail, [-.046, 0], [.582, .745], [z - .151, z + .151]);
    put(back, new BoxGeometry(.052, .15, .069), lens, -.023, .666, z - .11 * way);
    put(back, new BoxGeometry(.056, .15, .059), M.flag, -.023, .666, z + .117 * way);
    snowCap(back, (u, v, h) => [-.02 + u * .056, .762 + h, z + v * .171], .045, way);
    snowCap(back, (u, v, h) => [-.035 + u * .056, .448 + h, way * .37 + v * .36], .066, way * seed);
    if (shape === 'hatch') {
      put(front, new BoxGeometry(.03, .14, .236), lens, .031, .504, z);
    } else {
      for (const offset of [-.073, .073]) {
        put(front, new CylinderGeometry(.071, .071, .026, 14), rim, .027, .504, z + offset).rotation.z = Math.PI / 2;
        put(front, new SphereGeometry(.059, 10, 6), lens, .038, .504, z + offset).scale.x = .29;
      }
    }
    put(front, new BoxGeometry(.045, .119, .042), M.flag, .028, .502, way * .639);
    put(front, new BoxGeometry(.106, .16, .063), M.iron, .054, .33, way * .292);
    snowCap(front, (u, v, h) => [.043 + .05 * u, .39 + h, way * .522 + v * .197], .053, seed + way);
  }
}

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const SIDE = 10, BEND = 4, TOP = 6, ARCH = 0.07, SILL = 0.24;

/** The half of a cross-section from the sill to the middle, then its mirror. */
const mirror = (x: number, half: [number, number][]): Point[] => [...half.map(([z, y]): Point => [x, y, z]), ...half.slice(0, -1).reverse().map(([z, y]): Point => [x, y, -z])];

export interface CarOptions {
  shape?: keyof typeof SHAPES; paint?: Material; snow?: Material;
  /** Metres of snow on the roof. */
  deep?: number;
  seed?: number;
  /** Finer body, glass and snow, with open spokes. */
  near?: boolean;
  /** The wipers stand up off the glass. */
  wipers?: boolean;
}

/** A parked car. x and z give the middle; its nose points along +x before the turn. live takes the plate. */
export function car(live: Group, g: Group, x: number, z: number, turn = 0, o: CarOptions = {}) {
  const { shape = 'sedan', paint = PAINT.grey, snow = M.snow, deep = 0.2, seed = 1, near = false, wipers = false } = o;
  const s = SHAPES[shape], L = s.long, c = new Group(), plates = new Group(), belt = line(s.belt), roof = line(s.roof), r0 = s.roof[0][0], r1 = s.roof.at(-1)![0], peak = Math.max(...s.roof.map(p => p[1]));
  const at = (u: number) => L / 2 - u;
  // The nose and the tail round in, seen from above.
  const wide = (u: number) => s.half * (1 - 0.2 * Math.max(0, 1 - u / 0.6) ** 2.2 - 0.13 * Math.max(0, 1 - (L - u) / 0.45) ** 2.2);
  const under = (u: number) => Math.max(SILL, ...s.axles.map(a => { const R = s.wheel + ARCH, d = R * R - (u - a) ** 2; return d > 0 ? s.wheel + Math.sqrt(d) : 0; }));
  // The flanks belly out at hip height and tuck in at the sill.
  const flank = (u: number, y: number) => wide(u) * (1 - 0.075 * ((y - 0.62) / 0.4) ** 2);

  /* the body */
  const N = near ? 130 : 70, half = (u: number): [number, number][] => {
    const top = belt(u), low = Math.min(under(u), top - 0.12), R = 0.06, list: [number, number][] = [];
    for (let j = 0; j <= SIDE; j++) { const y = low + (top - R - low) * j / SIDE; list.push([flank(u, y), y]); }
    const edge = flank(u, top - R) - R;
    for (let j = 1; j <= BEND; j++) { const a = j / BEND * Math.PI / 2; list.push([edge + R * Math.cos(a), top - R + R * Math.sin(a)]); }
    for (let j = 1; j <= TOP; j++) { const k = 1 - j / TOP; list.push([edge * k, top + 0.035 * (1 - k * k)]); }
    return list;
  };
  const us = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return L * (t - Math.sin(t * Math.PI * 2) * 0.06); });
  const rows = us.map(u => mirror(at(u), half(u)));
  // The ends close on an upright seam: flat, down to the bumper.
  const close = (row: Point[]): Point[] => row.map(p => [p[0], p[1], 0]);
  const last = 2 * (SIDE + BEND + TOP) - 1;
  skin(c, [close(rows[0]), ...rows, close(rows[N])], (i, j) => {
    const k = Math.min(j, last - j);
    // Black sills, and a black skirt under each bumper.
    return k < (i > 1 && i < N ? 1 : 2) ? M.black : paint;
  });

  /* the glass house */
  const G = near ? 64 : 36, cab = Array.from({ length: G + 1 }, (_, i) => r0 + (r1 - r0) * i / G), tall = (u: number) => Math.max(0, roof(u) - belt(u)), full = peak - belt((r0 + r1) / 2);
  const brow = (u: number) => flank(u, belt(u)) - 0.05 - 0.2 * tall(u) / full;
  skin(c, cab.map(u => {
    const h = tall(u), y0 = belt(u) - 0.03, z0 = flank(u, belt(u)) - 0.05, R = 0.09 * Math.min(1, h / 0.3), list: [number, number][] = [];
    for (let j = 0; j <= SIDE; j++) { const k = j / SIDE; list.push([z0 + (brow(u) - z0) * k + 0.012 * Math.sin(k * Math.PI), y0 + (h + 0.03 - R) * k]); }
    const edge = brow(u) - R;
    for (let j = 1; j <= BEND; j++) { const a = j / BEND * Math.PI / 2; list.push([edge + R * Math.cos(a), y0 + h + 0.03 - R + R * Math.sin(a)]); }
    for (let j = 1; j <= TOP; j++) { const k = 1 - j / TOP; list.push([edge * k, y0 + h + 0.03 + 0.03 * (1 - k * k) * Math.min(1, h / 0.2)]); }
    return mirror(at(u), list);
  }), (i, j) => {
    const k = Math.min(j, last - j), u = (cab[i] + cab[Math.min(G, i + 1)]) / 2;
    if (k >= 1 && k < SIDE - 1) return s.panes.some(([a, b]) => u > a && u < b) && tall(u) > 0.16 ? glass : paint;
    if (k >= SIDE + BEND && roof(u) < peak - 0.1 && tall(u) > 0.05) return glass;
    return paint;
  });

  /* under it */
  box(c, M.black, [-L / 2 + 0.25, L / 2 - 0.25], [0.18, 0.62], [-s.half + 0.22, s.half - 0.22]);
  for (const a of s.axles) box(c, M.black, [at(a) - s.wheel - 0.1, at(a) + s.wheel + 0.1], [0.3, s.wheel * 2 + 0.12], [-s.half + 0.2, s.half - 0.2]);
  for (const a of s.axles) for (const way of [-1, 1]) {
    const w = new Group(), r = s.wheel;
    put(w, new CylinderGeometry(r - 0.035, r - 0.035, 0.19, 28), M.tyre).rotation.x = Math.PI / 2;
    put(w, new TorusGeometry(r - 0.05, 0.05, 8, 28), M.tyre, 0, 0, way * 0.07);
    if (near) {
      for (let k = 0; k < 5; k++) put(w, new BoxGeometry(0.05, r * 0.6, 0.03), rim, Math.sin(k * 1.2566) * r * 0.32, Math.cos(k * 1.2566) * r * 0.32, way * 0.1).rotation.z = -k * 1.2566;
      put(w, new TorusGeometry(r * 0.64, 0.02, 6, 28), rim, 0, 0, way * 0.1);
      put(w, new CylinderGeometry(0.05, 0.05, 0.04, 12), rim, 0, 0, way * 0.105).rotation.x = Math.PI / 2;
    } else {
      put(w, new CylinderGeometry(r * .64, r * .64, .02, 18), rim, 0, 0, way * .1).rotation.x = Math.PI / 2;
      put(w, new CylinderGeometry(r * .51, r * .51, .014, 18), M.iron, 0, 0, way * .114).rotation.x = Math.PI / 2;
      put(w, new SphereGeometry(r * (shape === 'sedan' ? .44 : .31), 12, 6), rim, 0, 0, way * .118).scale.z = .34;
      if (shape === 'tall') for (let k = 0; k < 5; k++) {
        const angle = k * 2 * Math.PI / 5;
        put(w, new BoxGeometry(.019, .019, .012), M.iron, Math.cos(angle) * .067, Math.sin(angle) * .067, way * .149);
      }
    }
    w.position.set(at(a), r, way * (s.half - 0.13));
    c.add(w);
  }

  /* the small parts */
  for (const way of [-1, 1]) {
    const u = s.panes[0][0] + 0.02, zm = way * (flank(u, belt(u)) + 0.07), ym = belt(u) + 0.09;
    put(c, new SphereGeometry(0.1, 14, 10), paint, at(u), ym, zm).scale.set(0.6, 0.75, 1);
    put(c, new SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), snow, at(u), ym + 0.04, zm).scale.set(0.72, 0.9, 1.08);
    put(c, new BoxGeometry(.073, .045, .155), M.black, at(u), ym - .04, zm - .101 * way);
    const strip = (pts: Vector3[], thickness: number) =>
      put(c, new TubeGeometry(new CatmullRomCurve3(pts), pts.length + 2, thickness, 5), M.black);
    // The side markers follow the curve of each fender.
    for (const [q, material] of [[.305, M.flag], [L - .236, tail]] as const) {
      const y = belt(q) - .22, z = way * flank(q, y);
      const angle = -way * Math.atan((flank(q - .06, y) - flank(q + .06, y)) / .12);
      put(c, new BoxGeometry(.146, .059, .02), M.iron, at(q), y, z).rotation.y = angle;
      put(c, new BoxGeometry(.125, .041, .027), material, at(q), y, z + .006 * way).rotation.y = angle;
    }
    for (const q of s.seams) {
      const top = belt(q) - .03, low = Math.max(under(q), .3);
      strip(Array.from({ length: 6 }, (_, k) => {
        const y = low + (top - low) * k / 5;
        return new Vector3(at(q), y, way * (flank(q, y) + .001));
      }), .007);
    }
    for (const q of s.seams.slice(1)) {
      const y = belt(q) - .15, z = way * flank(q - .14, y);
      put(c, new BoxGeometry(.191, .048, .023), M.black, at(q) + .14, y, z);
      put(c, new BoxGeometry(.158, .032, .037), rim, at(q) + .14, y + .006, z + way * .012);
    }
    for (const [a, b] of s.panes) {
      snowCap(c, (u, v, h) => {
        const q = (a + b - u * (b - a)) / 2, y = belt(q);
        return [at(q), y - .006 + h, way * (flank(q, y) - .044) + v * .049];
      }, .03 + .029 * noise(a, way, seed), seed + a);
    }
    for (const a of s.axles) {
      strip(Array.from({ length: 15 }, (_, i) => {
        const angle = i * Math.PI / 14, radius = s.wheel + ARCH;
        const q = a + radius * Math.cos(angle), y = s.wheel + radius * Math.sin(angle);
        return new Vector3(at(q), y, way * flank(q, y));
      }), .021);
    }
  }
  ends(c, plates, shape, seed);
  if (wipers) for (const zw of [-.42, .12]) {
    const arm = new Group();
    arm.position.set(at(r0 + .12), belt(r0 + .12), zw);
    arm.rotation.z = -.35;
    c.add(arm);
    put(arm, new CylinderGeometry(.008, .012, .54, 5), M.black, 0, .27, 0);
    put(arm, new BoxGeometry(.071, .034, .026), M.black, .025, .53, 0);
    put(arm, new BoxGeometry(.017, .5, .02), M.black, .06, .53, 0);
  }

  /* the snow */
  const K = near ? 72 : 40, Q = near ? 22 : 14, a0 = 0.07, a1 = L - 0.07, topOf = (u: number) => Math.max(belt(u), u > r0 && u < r1 ? roof(u) : 0);
  // The blanket runs smoothly over every fold of the car.
  const soft = (f: (u: number) => number, u: number, by: number) => { let sum = 0; for (let k = -3; k <= 3; k++) sum += f(Math.min(a1, Math.max(a0, u + k / 3 * by))); return sum / 7; };
  const cover = (u: number) => { const k = smooth(0.1, 0.34, tall(Math.min(r1, Math.max(r0, u)))); return (flank(u, belt(u)) - 0.03) * (1 - k) + (brow(u) + 0.035) * k; };
  const cap = Array.from({ length: K + 1 }, (_, i): Point[] => {
    const t = i / K, u = a0 + (a1 - a0) * (t - Math.sin(t * Math.PI * 2) * 0.07), end = (1 - Math.abs(t * 2 - 1) ** 7) ** 0.5, base = topOf(u), lift = Math.max(soft(topOf, u, 0.3) - base, 0);
    const thick = (deep * (0.8 + 0.45 * noise(u * 0.9, seed, seed + 3)) + lift) * end, w = soft(cover, u, 0.12) * (0.965 + 0.05 * noise(u * 2.6, seed * 3, seed + 4));
    return Array.from({ length: Q + 1 }, (_, j): Point => {
      const q = Math.sin((1 - j / Q * 2) * Math.PI / 2), dome = (1 - Math.abs(q) ** 4.5) ** 0.55;
      const bumps = (noise(u * 3.1, q * 2.2, seed + 5) - 0.5) * 0.045 + (noise(u * 7, q * 5, seed + 6) - 0.5) * 0.014;
      return [at(u), base - 0.03 - 0.05 * (1 - dome) + (thick + 0.035 + bumps * end) * dome, w * q];
    });
  });
  skin(c, cap, () => snow);

  for (const [part, to] of [[c, g], [plates, live]] as const) {
    part.position.set(x, ROAD_Y, z);
    part.rotation.y = turn;
    to.add(part);
  }
}
