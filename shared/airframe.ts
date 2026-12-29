// @ts-nocheck: the kit builds plain arrays; its numbers need no types.
// A twin-engine jet built in code: 38 m long, 35 m wide, no brand. Both renderers draw it.
// The nose is +z and up is +y, so the left wing is +x.
// Each vertex carries aPart, its paint. shaderbench/scenes/airliner.ts paints it in TSL, albedo/src/plane.ts in GLSL.
import type * as Three from 'three';

/** The three.js classes the kit needs. */
export type GeoThree = Pick<typeof Three, 'BufferGeometry' | 'BufferAttribute'>;

// The paint of a part: white, the fuselage with its windows, the red fin, rubber and shade, bare metal.
export const WHITE = 0, BODY = 1, RED = 2, DARK = 3, METAL = 4;

/** Collects parts into one geometry. */
function kit(three: GeoThree) {
  const pos = [], part = [], index = [];
  /** Joins rings of equal length; each ring closes on itself. */
  const loft = (rings, paint, caps = [true, true]) => {
    const n = rings[0].length, at = pos.length / 3;
    for (const r of rings) for (const p of r) { pos.push(...p); part.push(paint); }
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) {
      const a = at + i * n + j, b = at + i * n + (j + 1) % n;
      index.push(a, b, a + n, b, b + n, a + n);
    }
    [[0, caps[0]], [rings.length - 1, caps[1]]].forEach(([i, on]) => {
      if (!on) return;
      // A cap has its own corners, so its edge stays sharp.
      const c = pos.length / 3, r = rings[i];
      for (const p of r) { pos.push(...p); part.push(paint); }
      for (let j = 1; j < n - 1; j++) index.push(c, c + j, c + j + 1);
    });
  };
  /** Rings round the z axis: [z, radius, height], moved to x, y. */
  const round = (list, paint, x = 0, y = 0, n = 28, caps) => loft(list.map(([z, r, up = 0]) => Array.from({ length: n }, (_, j) => {
    const a = j / n * 2 * Math.PI;
    return [x + r * Math.cos(a), y + up + r * Math.sin(a), z];
  })), paint, caps);
  /** A wing from aerofoil sections: leading edge, chord, thickness share, droop in radians. flat: thickness runs along x, as on a fin. */
  const wing = (sections, paint, flat = false) => loft(sections.map(([x, y, z, chord, t, droop = 0]) => {
    const pts = [], N = 9;
    for (let k = 0; k < 2 * N; k++) {
      const s = k < N ? k / N : (2 * N - k) / N, c = (1 - Math.cos(Math.PI * s)) / 2;
      const h = (k < N ? 1 : -0.7) * 5 * t * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4) * chord;
      const back = c * chord, dz = -back * Math.cos(droop), dy = h - back * Math.sin(droop);
      pts.push(flat ? [x + h, y, z + dz] : [x, y + dy, z + dz]);
    }
    return pts;
  }), paint);
  /** A wheel or an axle along x. */
  const roll = (x0, x1, y, z, r, paint) => loft([[x0, r * 0.82], [x0 + 0.05 * Math.sign(x1 - x0), r], [x1 - 0.05 * Math.sign(x1 - x0), r], [x1, r * 0.82]].map(([x, q]) => Array.from({ length: 18 }, (_, j) => {
    const a = j / 18 * 2 * Math.PI;
    return [x, y + q * Math.sin(a), z + q * Math.cos(a)];
  })), paint);
  /** A strut between two points. */
  const strut = (a, b, r, paint) => loft([a, b].map(p => Array.from({ length: 8 }, (_, j) => [p[0] + r * Math.cos(j / 4 * Math.PI), p[1], p[2] + r * Math.sin(j / 4 * Math.PI)])), paint);
  const done = () => {
    const g = new three.BufferGeometry();
    g.setAttribute('position', new three.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('aPart', new three.BufferAttribute(new Float32Array(part), 1));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  };
  return { round, wing, roll, strut, done };
}

/** The airframe: fuselage, wings, tail and engines. */
export function airframe(three: GeoThree) {
  const k = kit(three);
  k.round([[18.6, 0.04, -0.55], [18.4, 0.4, -0.52], [17.9, 0.82, -0.44], [17, 1.24, -0.3], [15.6, 1.64, -0.12], [13.8, 1.88, -0.02], [12, 1.97], [-5, 1.97], [-8, 1.92, 0.06], [-11, 1.68, 0.32], [-14, 1.28, 0.72], [-16.8, 0.8, 1.1], [-18.8, 0.36, 1.36], [-19.5, 0.16, 1.42]], BODY, 0, 0, 36);
  // The belly fairing between the wings.
  k.round([[7.2, 0.3, -1.35], [5.6, 1.25, -1.05], [2.5, 1.62, -0.95], [-1.5, 1.62, -0.95], [-4.5, 1.15, -1], [-6.4, 0.25, -1.3]], WHITE, 0, 0, 24);
  k.wing([[0, 1.5, -10.4, 7, 0.08], [0, 2.4, -11.9, 5.4, 0.1], [0, 7.8, -16.6, 2, 0.1]], RED, true);
  for (const s of [1, -1]) {
    k.wing([[s * 1.2, -1.2, 4.9, 7.8, 0.14], [s * 5.8, -0.78, 2.3, 4.7, 0.12], [s * 11.5, -0.22, -0.8, 2.9, 0.11], [s * 16.6, 0.36, -3.6, 1.6, 0.1], [s * 17.15, 0.72, -4, 1.3, 0.09], [s * 17.4, 1.35, -4.5, 1, 0.08], [s * 17.65, 2.75, -5.7, 0.5, 0.08]], WHITE);
    k.wing([[s * 0.5, 1.02, -14, 3.8, 0.09], [s * 6.4, 1.55, -17.3, 1.4, 0.09]], WHITE);
    // The engine: cowl, dark intake, spinner, nozzle and pylon.
    const x = s * 5.6, y = -2.2;
    k.round([[5.5, 0.9], [6.2, 0.96], [6.34, 1.04], [6.2, 1.12], [5.4, 1.22], [4.2, 1.23], [2.9, 1.08], [2.2, 0.94]], WHITE, x, y, 28, [false, true]);
    k.round([[5.52, 0.9], [5.5, 0.9]], DARK, x, y, 28);
    k.round([[6, 0.03], [5.8, 0.2], [5.5, 0.32]], METAL, x, y, 14);
    k.round([[2.25, 0.66], [1.5, 0.5], [1.48, 0.34], [0.7, 0.06]], METAL, x, y, 20);
    k.wing([[x, y + 1.1, 5, 4.6, 0.07], [x, y + 1.75, 3.2, 4.2, 0.07]], WHITE, true);
  }
  return k.done();
}

/** What hangs out for a landing: the flaps and the wheels. */
export function landing(three: GeoThree) {
  const k = kit(three);
  k.strut([0, -1.7, 13.4], [0, -3.7, 13.2], 0.09, METAL);
  for (const s of [1, -1]) {
    k.roll(s * 0.12, s * 0.36, -3.72, 13.2, 0.38, DARK);
    k.strut([s * 3, -1, -1.2], [s * 3, -3.75, -1.3], 0.15, METAL);
    for (const o of [-0.62, 0.22]) k.roll(s * 3 + o, s * 3 + o + 0.4, -3.78, -1.3, 0.56, DARK);
    k.wing([[s * 2.1, -1.2, -2.2, 2, 0.12, 0.5], [s * 5.5, -0.9, -1.95, 1.6, 0.12, 0.5]], WHITE);
    k.wing([[s * 6, -0.84, -1.95, 1.4, 0.12, 0.45], [s * 12, -0.24, -3.35, 0.95, 0.12, 0.45]], WHITE);
  }
  return k.done();
}

// The lights: place, colour, and kind. 0 burns, 1 is a strobe, 2 a beacon, 3 a landing light that looks ahead.
export const LIGHTS: [number[], number[], number][] = [
  [[17.2, 0.75, -3.9], [1, 0.06, 0.04], 0], [[-17.2, 0.75, -3.9], [0.05, 1, 0.3], 0], [[0, 1.45, -19.7], [1, 0.95, 0.85], 0],
  [[17.3, 0.8, -4.4], [0.9, 0.95, 1], 1], [[-17.3, 0.8, -4.4], [0.9, 0.95, 1], 1], [[0, -2.6, 1], [1, 0.1, 0.05], 2], [[0, 2.05, 2], [1, 0.1, 0.05], 2],
  [[2.2, -1.1, 4.9], [1, 0.97, 0.9], 3], [[-2.2, -1.1, 4.9], [1, 0.97, 0.9], 3], [[0, -2.9, 13.5], [1, 0.97, 0.9], 3],
];

/** Each trip: from, speed in m/s, its length in seconds, and how far into it the scene opens. Metres on the terrace's axes. */
export const TRIPS: Record<number, { at: number[], way: number[], speed: number, long: number, open: number }> = {
  // Level, over the towers.
  1: { at: [-3200, 580, -2500], way: [1, 0.012, -0.08], speed: 105, long: 64, open: 14 },
  // In to land: down 3 degrees over the bay, and over the terrace.
  2: { at: [-470, 338, -3950], way: [448, -208, 3950], speed: 72, long: 76, open: 8 },
};

/**
 * Where a trip puts the airplane at t seconds, in the world.
 * world(x, y, z) turns the terrace's metres into the world's.
 */
export function pose(trip: number, t: number, world: (x: number, y: number, z: number) => number[]) {
  const p = TRIPS[trip], o = world(0, 0, 0), w = world(...p.way).map((v, i) => v - o[i]), n = Math.hypot(...w);
  const way = w.map(v => v / n), at = world(...p.at).map((v, i) => v + way[i] * p.speed * t);
  // The air moves it a little.
  const look = [at[0] + way[0], at[1] + way[1] + (trip === 2 ? 0.1 : 0.03) + 0.004 * Math.sin(t * 0.9), at[2] + way[2]];
  return { at, way, look, roll: 0.018 * Math.sin(t * 0.55) + 0.008 * Math.sin(t * 1.37 + 1) };
}
