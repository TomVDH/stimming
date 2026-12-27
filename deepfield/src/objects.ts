// The objects in the MVP: the Milky Way, the Sombrero, the cosmic web.
// A disc's lengths are in kpc; the web's are in Mpc. Angles are in degrees.
import type { Frame } from './view/zoom.ts';
import { SUN_ANGLE, SUN_RADIUS } from './objects/milkyway.ts';

export type Disc = {
  kind: 'disc';
  pattern?: 'milkyway';
  // The dust disc's edge, the star disc's scale length, the star and dust scale heights.
  R: number; Rd: number; hz: number; hd: number;
  // The bounding half height: the bulge and the halo fit inside it.
  H: number;
  // The half-light radius: the base rate turns there.
  rhl: number;
  // The rotation curve turns flat past rt; the arm pattern turns at corotation, rco.
  rt: number; rco: number;
  // m arms at a pitch; minor arms sit between the major ones at that weight.
  arms: { m: number; pitch: number; sharp: number; minor: number; start: number; amp: number };
  bulge: { a: number; q: number; L: number };
  bar: { len: number; w: number; L: number };
  halo: { a: number; L: number };
  // k: the disc's gain. tint, young: the old and young disc's colours.
  disc: { L: number; young: number; knots: number; k?: number; tint?: [number, number, number]; youngTint?: [number, number, number] };
  // arm: how much dust follows the arms; ring: centre, width and weight, in R.
  dust: { k: number; arm: number; floor: number; ring: [number, number, number]; inner: number; edge: number; lit?: number; tint?: [number, number, number]; soft?: number; erode?: number };
  // inc: 0 is face-on. pa: 90 minus the sky position angle; 0 lies flat.
  view: { inc: number; pa: number };
  // The long lens and the wide stop aim in the arm pattern's frame, so an arm stays in view.
  stops: { long: Frame; wide: Frame; full: Frame };
};

export type Web = {
  kind: 'web';
  // The repeating box, in Mpc.
  L: number;
  // The observable universe's radius, in Mpc.
  edge: number;
  // yaw: a turn about the box's y axis, so the box's repeat runs off the screen's axes.
  view: { inc: number; pa: number; yaw: number };
  stops: { long: Frame; wide: Frame; full: Frame };
};

// A jet from the core. view: its angle to the eye. pa: its sky position angle.
// len, knots: as seen on the sky, in kpc; knots are [place, light].
// w0, w1: the width at the core and its growth per kpc. counter: the counter-jet's light.
export type Jet = { view: number; pa: number; len: number; w0: number; w1: number; knots: [number, number][]; L: number; counter: number };

// A ring of young stars round the core, in the plane y = 0.
// r0, r1: its inner and outer edge, in kpc.
// bg: a far galaxy seen through the gap, at x, z in kpc.
export type Ring = {
  r0: number; r1: number; L: number;
  bg?: { at: [number, number]; r: number; L: number };
  // The ring's centre, off the core, at x, z in kpc.
  off?: [number, number];
  // One side is wider and brighter: the weight, and the side's angle in degrees.
  lop?: [number, number];
  // The bright knots' colour, in linear light.
  knot?: [number, number, number];
  // Spokes from the inner ring to the outer ring: how many, and their light.
  spokes?: { n: number; L: number };
  // An old inner ring round the core: its radius, half width, light and dust.
  inner?: { r: number; w: number; L: number; dust: number };
  // The fine grain's noise tile, in kpc. A close stop needs a small tile.
  grain?: number;
};

export type Ell = {
  kind: 'ell';
  // The body's Hernquist scale, its flattening and its outer bound, in kpc.
  a: number; q: number; R: number;
  // The softened core's radius; the body's and the clusters' light.
  core: number; L: number; gcL: number;
  // The half-light radius: the base rate turns there. The curve turns flat past rt.
  rhl: number; rt: number;
  // A faint cD envelope: its scale and its light against the body's.
  env: { a: number; L: number };
  // Globular clusters: how many, and their Plummer scale.
  gc: { n: number; a: number };
  jet?: Jet;
  // The core point's light against the default; 0 hides it.
  point?: number;
  // A cored body: flat inside core, then the light falls steeply.
  // The density falls as r^-2 out to a, and r^-4 past it.
  cored?: boolean;
  ring?: Ring;
  view: { inc: number; pa: number };
  stops: { long: Frame; wide: Frame; full: Frame };
};

export type Obj = { id: string; name: string; group: string; colour: string; spec: Disc | Web | Ell };

// The external camera tilt is independent of the bar's angle to the Sun.
const MILKY_WAY: Disc = {
  kind: 'disc', pattern: 'milkyway', R: 16, Rd: 2.6, hz: 0.3, hd: 0.1, H: 3.2, rhl: 5.5, rt: 1.2, rco: 9,
  arms: { m: 4, pitch: 12.5, sharp: 3, minor: 0, start: 0.24, amp: 1 },
  bulge: { a: 0.52, q: 0.6, L: 0.57 },
  // Approximate the 5 kpc half-length by the Gaussian's 20% light contour.
  bar: { len: 5 / Math.sqrt(Math.log(5)), w: 0.97, L: 0.69 },
  halo: { a: 6, L: 0 },
  // White and lavender arms, as the ESO and Hubble pictures (Tom, 2026-12-06).
  disc: { L: 0.76, young: 2.25, knots: 0.06, k: 1.8, tint: [0.96, 0.82, 0.88], youngTint: [0.49, 0.64, 1.16] },
  // lit: the clouds catch the bulge's light, as 3C 273's band. soft: smooth billow edges.
  dust: { k: 34, arm: 1, floor: 0.07, ring: [0.6, 0.1, 0], inner: 0.05, edge: 0.98, lit: 0.35, tint: [0.95, 0.71, 0.61], soft: 0.09, erode: 0.6 },
  view: { inc: 30, pa: 0 },
  stops: {
    long: { at: [SUN_RADIUS * Math.cos(SUN_ANGLE), 0, SUN_RADIUS * Math.sin(SUN_ANGLE)], hw: 1.4 },
    wide: { at: [3.2 * Math.cos(3.9), 0, 3.2 * Math.sin(3.9)], hw: 6.5 },
    full: { at: [0, 0, 0], hw: 17.5 },
  },
};

// The Sombrero (M104): nearly edge-on, a dark dust ring across a vast bright bulge.
const SOMBRERO: Disc = {
  kind: 'disc', R: 13, Rd: 3.2, hz: 0.35, hd: 0.13, H: 12, rhl: 4, rt: 1.0, rco: 7,
  arms: { m: 2, pitch: 6, sharp: 2, minor: 0.5, start: 0.3, amp: 0.35 },
  bulge: { a: 1.4, q: 0.72, L: 0.16 },
  bar: { len: 1, w: 1, L: 0 },
  halo: { a: 3.2, L: 0.07 },
  disc: { L: 0.6, young: 0.25, knots: 0 },
  dust: { k: 30, arm: 0.35, floor: 0.2, ring: [0.68, 0.085, 1], inner: 0.5, edge: 0.82 },
  view: { inc: 84, pa: 0 },
  stops: {
    // The ring where it crosses in front of the bulge.
    long: { at: [0, 0, 8.8], hw: 1.8 },
    wide: { at: [0, 0, 0], hw: 6 },
    full: { at: [0, 0, 0], hw: 15 },
  },
};

// Andromeda (M31): a big barred spiral at 77 degrees, its dust in a ring.
// The dust ring lies 9.8 kpc out; the D25 diameter is 46.6 kpc.
// Source: https://en.wikipedia.org/wiki/Andromeda_Galaxy
const ANDROMEDA: Disc = {
  kind: 'disc', R: 22, Rd: 5.3, hz: 0.6, hd: 0.15, H: 5, rhl: 8, rt: 1.4, rco: 12,
  arms: { m: 2, pitch: 8, sharp: 3, minor: 0.5, start: 0.2, amp: 0.6 },
  bulge: { a: 1.0, q: 0.65, L: 0.4 },
  bar: { len: 3, w: 1.2, L: 0.12 },
  halo: { a: 8, L: 0.02 },
  disc: { L: 0.8, young: 1.5, knots: 0 },
  // Most dust sits in the ring; little follows the arms.
  dust: { k: 36, arm: 0.6, floor: 0.08, ring: [0.45, 0.06, 1.2], inner: 0.1, edge: 0.85 },
  // Sky position angle 38: the spec's pa is 90 minus it.
  view: { inc: 77, pa: 52 },
  stops: {
    // The dust ring where it crosses the near side.
    long: { at: [0, 0, 9.8], hw: 2 },
    wide: { at: [0, 0, 3], hw: 9 },
    full: { at: [0, 0, 0], hw: 26 },
  },
};

// The Pinwheel (M101): nearly face-on, many lopsided arms, rich in star birth.
// Inclination 18 and position angle 39: Bosma and others (1981).
// Diameter 77 kpc at its isophote: https://en.wikipedia.org/wiki/Pinwheel_Galaxy
const PINWHEEL: Disc = {
  kind: 'disc', R: 28, Rd: 5.5, hz: 0.45, hd: 0.14, H: 4, rhl: 9, rt: 1.6, rco: 13,
  arms: { m: 2, pitch: 24, sharp: 4, minor: 0.8, start: 0.12, amp: 1 },
  bulge: { a: 0.6, q: 0.7, L: 0.12 },
  bar: { len: 2.4, w: 0.9, L: 0.06 },
  halo: { a: 8, L: 0 },
  disc: { L: 0.7, young: 6, knots: 0 },
  // Thin lanes, little dust between the arms.
  dust: { k: 16, arm: 1, floor: 0.03, ring: [0.5, 0.1, 0], inner: 0.06, edge: 0.9 },
  // Sky position angle 39: the spec's pa is 90 minus it.
  view: { inc: 18, pa: 51 },
  stops: {
    // A stretch of arm 14 kpc out, rich in hydrogen knots.
    long: { at: [14 * Math.cos(1.5), 0, 14 * Math.sin(1.5)], hw: 2.6 },
    wide: { at: [6 * Math.cos(1.2), 0, 6 * Math.sin(1.2)], hw: 13 },
    full: { at: [0, 0, 0], hw: 38 },
  },
};

// M87 (Virgo A): a giant round elliptical, the cD galaxy of the Virgo Cluster.
// D25 size 40.6 by 32.2 kpc; about 12,000 globular clusters; type E0.
// The half-light radius, about 7.7 kpc, is an estimate.
// Source: https://en.wikipedia.org/wiki/Messier_87
const M87: Ell = {
  kind: 'ell', a: 4.2, q: 0.95, R: 60, core: 0.04, L: 0.15, gcL: 0.22, rhl: 7.7, rt: 1.5,
  env: { a: 25, L: 0.004 },
  gc: { n: 12000, a: 12 },
  // The jet points 17 degrees from the eye (Walker and others, 2018); sky position angle 290.
  // It draws at 70 degrees: the toy's eye is near, so 17 would run the jet past it.
  // K: its knots HST-1, D, A, B, C as Star Chart draws them.
  jet: { view: 70, pa: 290, len: 1.6, w0: 0.012, w1: 0.02, knots: [[0.07, 1.2], [0.25, 0.5], [0.85, 0.5], [1.0, 1.0], [1.15, 0.8], [1.45, 0.5]], L: 0.4, counter: 0.03 },
  view: { inc: 90, pa: 0 },
  stops: {
    // The jet's middle on the sky: 0.75 kpc out at position angle 290.
    long: { at: [0.705, 0.257, 0], hw: 1.1 },
    wide: { at: [0, 0, 0], hw: 6 },
    full: { at: [0, 0, 0], hw: 24 },
  },
};

// IC 1101: Abell 2029's central galaxy, a supergiant elliptical or lenticular.
// Half-light radius 65 kpc: the toy's body and envelope sum to it.
// Apparent size 1.2 by 0.6 arcminutes.
// The core's radius is 4.2 kpc, the largest known.
// The major axis runs north-east; the halo reaches about 600 kpc across.
// No nuclear light shows in the visible.
// Source: https://en.wikipedia.org/wiki/IC_1101
const IC1101: Ell = {
  kind: 'ell', a: 60, q: 0.5, R: 300, core: 4.2, L: 0.2, gcL: 0.22, rhl: 65, rt: 6,
  cored: true,
  env: { a: 150, L: 0.0002 },
  // The article gives no cluster count: this one is the toy's choice.
  gc: { n: 20000, a: 60 },
  point: 0,
  // Sky position angle 45: the spec's pa is 90 minus it.
  view: { inc: 90, pa: 45 },
  stops: {
    // The flat core, 4.2 kpc in radius, and its edge.
    long: { at: [0, 0, 0], hw: 9 },
    wide: { at: [0, 0, 0], hw: 45 },
    full: { at: [0, 0, 0], hw: 170 },
  },
};

// Hoag's Object: a yellow core inside a nearly perfect ring of young blue stars.
// The core is 5.3 kpc across; the ring's edges are 24.8 and 39.9 kpc across.
// A far ring galaxy shows in the gap at about one o'clock.
// Source: https://en.wikipedia.org/wiki/Hoag%27s_Object
const HOAG: Ell = {
  kind: 'ell', a: 1.2, q: 0.95, R: 30, core: 0.05, L: 0.35, gcL: 0.5, rhl: 16, rt: 2,
  env: { a: 10, L: 0 },
  // The article gives no cluster count: this one is the toy's choice.
  gc: { n: 600, a: 5 },
  // The far galaxy's size and place are drawn from the Hubble picture.
  ring: { r0: 12.4, r1: 20, L: 0.09, bg: { at: [4, -6.9], r: 1.1, L: 0.02 } },
  // Face-on.
  view: { inc: 0, pa: 0 },
  stops: {
    // The far galaxy and the ring's inner edge.
    long: { at: [5, 0, -9], hw: 4.5 },
    wide: { at: [0, 0, 0], hw: 12 },
    full: { at: [0, 0, 0], hw: 25 },
  },
};

// The Cartwheel: a head-on collision sent a ring of star birth outward.
// It is 57.69 kpc across; spokes join an inner ring to the outer ring.
// The inner ring holds a ring of dark dust.
// Source: https://en.wikipedia.org/wiki/Cartwheel_Galaxy
const CARTWHEEL: Ell = {
  kind: 'ell', a: 0.8, q: 0.9, R: 12, core: 0.1, L: 0.3, gcL: 0.5, rhl: 12, rt: 2,
  env: { a: 10, L: 0 },
  // The article gives no cluster count: this one is the toy's choice.
  gc: { n: 300, a: 3 },
  point: 0.5,
  // The ring's edges, its offset and its wide side are drawn from the Hubble picture.
  ring: {
    r0: 22, r1: 27, L: 0.09, off: [-2.5, 1.5], lop: [0.4, 149],
    // Star-forming knots glow pink.
    knot: [1.0, 0.55, 0.75],
    spokes: { n: 11, L: 0.02 },
    inner: { r: 5.5, w: 1, L: 0.05, dust: 0.6 },
    grain: 1.2,
  },
  // The sky shape, 1.1 by 0.9 arcmin, gives a tilt of 35 degrees.
  // The position angle is the toy's choice.
  view: { inc: 35, pa: 30 },
  stops: {
    // A stretch of the wide side of the outer ring.
    long: { at: [-24, 0, 14.5], hw: 5 },
    wide: { at: [0, 0, 0], hw: 12 },
    full: { at: [-1, 0, 1], hw: 34 },
  },
};

// The cosmic web fills space, with no edge.
const WEB: Web = {
  kind: 'web', L: 1000, edge: 14300,
  view: { inc: 60, pa: 0, yaw: 21 },
  stops: {
    long: { at: [0, 0, 0], hw: 16 },
    wide: { at: [0, 0, 0], hw: 70 },
    full: { at: [0, 0, 0], hw: 240 },
  },
};

export const OBJECTS: Obj[] = [
  { id: 'milkyway', name: 'Milky Way', group: 'Spirals', colour: 'oklch(0.86 0.06 80)', spec: MILKY_WAY },
  { id: 'm31', name: 'Andromeda', group: 'Spirals', colour: 'oklch(0.86 0.05 60)', spec: ANDROMEDA },
  { id: 'm101', name: 'Pinwheel', group: 'Spirals', colour: 'oklch(0.84 0.06 250)', spec: PINWHEEL },
  { id: 'm87', name: 'M87', group: 'Ellipticals and lenticulars', colour: 'oklch(0.88 0.05 75)', spec: M87 },
  { id: 'ic1101', name: 'IC 1101', group: 'Ellipticals and lenticulars', colour: 'oklch(0.86 0.07 85)', spec: IC1101 },
  { id: 'hoag', name: "Hoag's Object", group: 'Odd shapes', colour: 'oklch(0.84 0.07 240)', spec: HOAG },
  { id: 'cartwheel', name: 'Cartwheel', group: 'Odd shapes', colour: 'oklch(0.84 0.07 300)', spec: CARTWHEEL },
  { id: 'sombrero', name: 'Sombrero', group: 'Odd shapes', colour: 'oklch(0.84 0.08 70)', spec: SOMBRERO },
  { id: 'web', name: 'Cosmic web', group: 'The largest and farthest', colour: 'oklch(0.8 0.08 280)', spec: WEB },
];
export const byId = (id: string) => OBJECTS.find(o => o.id === id) ?? OBJECTS[0];
