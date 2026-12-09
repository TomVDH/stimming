// Solar loop model: active regions, coronal loops, flares.
// Lengths are in Mm; the sun's radius is 696. Times are in seconds.
// The sun frame equals the view frame when the sun is not turned:
// x right, y up, z toward the viewer; the limb's top stands at (0, R, 0).
// Each frame writes one strand per loop thread into a Float32Array.

export const R = 696;
// A black hole's shadow edge, in Schwarzschild radii; it stands at R.
export const BCRIT = 2.598;
// The toy runs each star's rotation this many times faster than life.
export const SPIN_UP = 1e4;
export const STRIDE = 16;
export const MAX_STRANDS = 3072;
// Up to sixteen flares run at once; a seventeenth tap waits for one to end (Tom, 2026-11-25).
export const MAX_FLARES = 16;
// The most CMEs in flight at once.
export const MAX_CME = 4;
// A flare runs this long, then the region is calm again.
export const FLARE_END = 50;

type Vec3 = [number, number, number];
type Vec4 = [number, number, number, number];
export interface StarNs { u: number; rl: number; wind: number; beam: number; spin?: number; real?: number; }
export interface StarHoleVol { dens: number; light: number; reach?: number; }
export interface StarHoleQso { torus: number; clouds: number; winds: number; }
export interface StarHole { tilt: number; roll?: number; light: number; heat: number; stars: number; riaf?: number; hot?: number; vol: StarHoleVol; qso?: StarHoleQso; }
export interface StarRing { tau: number; ratio: number; angle: number; glow: number; cx: number; cy: number; cz?: number; inner: number; outer: number; bands?: number; cloud?: number; width?: number; clump?: number; }
export interface StarBin { a: number; rd: number; th: number; q: number; tilt: number; jet: number; light: number; heat: number; }
export interface StarBow { kind: number; style?: number; heading: number; orbit?: number; size: number; col: Vec3; }
export interface StarPair { at: Vec3; size: number; neck: number; cool: number; }
export interface StarSpec {
  crown: number; starspot: Vec4; discE: Vec4; ns: StarNs | null; hole: StarHole | null; reach: number; jet: number;
  wind: Vec4; core: number; ring: StarRing | null; bin: StarBin | null; bow: StarBow | null; day: number; spots: number;
  flare: number; promSz: [number, number]; rope: number; ribbon: number; rain: number; sat: number; bubble: number;
  field: number; beam: number; oblate: number; grav: Vec4; clouds: Vec4; yso: Vec4; lump: Vec4;
  row: number; rsun: number; expo: number; hotW: number; coolW: number; loop: number; prom: number; dust: number; rays: number;
  hal: Vec3; streak: Vec3; disk: Vec4; disk2: Vec4; tex: Vec4; wide: string; long: string; root: number;
  twist?: number; quake?: { gap: number; light: number }; puff?: number; veil?: { dens: number; light: number; cool?: number };
  clumps?: number; burst?: number; cme?: Vec4; superflare?: number; pearl?: number;
  beat?: { days: number; swell: number; light: number }; nebArc?: number; shells?: { light: number; gap: number; orbit: number };
  pair?: StarPair; spotSz?: number; far?: boolean;
}
export interface Bundle {
  id: number; rank: number; a: number; off: number; shear: number; tilt: number; period: number; phase: number;
  lt: number; threads: number; tall: number; faint?: number; turn: number; mid: number;
}
export interface FlareSite {
  c: Vec3; e: Vec3; f: Vec3; span: [number, number]; len: number; sz?: number; hk: number; lastFlare: number;
  site?: boolean; ropeTurn?: number; lit?: number;
}
export interface Region extends FlareSite {
  psi: number; beta: number; theta: number; n: number; lt: number; ri: number; bundles: Bundle[]; spot: number;
}
export interface Prominence {
  type: 'hedge' | 'arch'; psi: number; beta: number; theta: number; len: number; h: number; n: number;
  c: Vec3; e: Vec3; f: Vec3; id: number; erupt: number; lit?: number;
  h0?: number; len0?: number; cmed?: boolean;
}
export interface Flare { rg: FlareSite; t: number; k: number; seed: number; face?: number; }
export interface SunState { regions: Region[]; proms: Prominence[]; flares: Flare[]; }

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const norm: (a: Vec3) => Vec3 = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const gauss = (x: number, m: number, w: number) => Math.exp(-(((x - m) / w) ** 2));
// A hash in 0 to 1 for integer keys.
function hash(a: number, b = 0, c = 0) {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const sphere = (psi: number, beta: number): Vec3 => [Math.sin(psi) * Math.cos(beta), Math.cos(psi) * Math.cos(beta), Math.sin(beta)];

/* ---------- stars ---------- */
// The model runs in star units: the star's radius is always R.
// rsun: the star's radius in suns; a scale body's size follows from it.
// row: the star's pair of colour ramps. hotW, coolW: channel weights.
// disk: base light, texture, limb mix (0 darkens, 1 brightens), corona at the limb.
// disk2: corona scale height, chromosphere and spicules, moss, region haze.
// tex: granule scale, swirl scale, network weight, limb darkening power.
// loop, prom: loop and prominence light. dust: a clumpy envelope of ejecta.
// rays: light shaft gain. hal: halation tint. streak: lens streak tint.
// wide, long: the scale body beside the limb and the one in transit.
// field, beam: a neutron star's field lines and pulsar beams. twist: the field's twist, in radians.
// quake: a magnetar's giant flare: the gap between flares in s, its light.
// puff: a red supergiant's tap lifts a plume that cools into dust; its weight.
// veil: dust puffs round a star that truly sits in dust: density, light,
// and cool: the share of their light on the cool ramp, for glowing gas.
// clumps: a hot star's tap throws a burst of wind clumps; its weight.
// burst: a young star's tap lights its accretion funnels; its weight.
// cme: a tap's CME: speed, width, light, and the chance its field holds it back.
// flare: a tap's flare strength, after the star's field: ribbons, rope, loops, core and bubble.
// promSz: prominence size and eruption pace, after the star's gravity: giants large and slow.
// A star with no cme row throws none: hot, dead and far lensed stars, brown dwarfs.
// oblate: how much wider the equator is than the poles, seen side-on.
// grav: the spin axis in the star's frame, and the gravity darkening at its equator.
// clouds: a brown dwarf's cloud deck: weight, band count, turbulence, drift speed.
// yso: a young star's dust disk and jets: its axis in the star's frame, and weight.
// lump: a cool giant's few giant cells: limb heave (of R), lobe scale, churn pace, cell light.
// day: the true rotation period in days; the toy runs it 10,000 times faster.
// spots: sunspot strength; only stars with a convecting surface have them.
// hole: a black hole's disc tilt toward the eye, disc light, disc heat, lensed star gain.
// reach: how much farther the full view stands back. jet: a quasar's jet light.
// wind: a Wolf-Rayet wind's glow, its clumps, the nebula's light and its radius in R.
// core: a buried neutron star shown in cutaway through the disk.
// ring: a giant ring system in front: its opacity, axis ratio, tilt, glow, centre in R.
// starspot: giant spots: weight, the caps' edge latitude, the big spot's latitude and longitude.
// spotSz: the big spot's size; at 1 the umbra reaches 0.3 rad.
// discE: a dark disc in front, edge on: light, centre, half width, half thickness, in R.
// bow: a runaway's bow shock (kind 0) or wake (kind 1): the heading in radians, the size in R, the colour.
// kind 2, a lensed far star: the heading and distance in R to the lensing cluster, the host galaxy's colour.
// kind 3, Mira: a bow shock and a long tail; size is the bow's stand-off in R.
// kind 5, the Ring Nebula: a barrel marched in 3D; size is its outer edge in R.
// kind 4, the Crab Nebula: its filament cage round the pulsar; size is the half length in R.
// beat: a pulsing star: the period in days, the radius swell and the light swell, each a fraction.
// bin: a binary partner in a thick disc: separation, disc radius and thickness in R; mass ratio; the orbit's tilt toward the eye; jet, light and heat.
// crown: the full view's streamer corona; 0 on hot, brown and dead stars.
// pearl: the share of haze and corona light drawn pale, as the white-light corona is.
// Only a star with a convecting surface holds a streamer corona.
const FLARE = { crown: 1, starspot: [0, 0, 0, 0] as Vec4, discE: [0, 0, 0, 0] as Vec4, ns: null as StarNs | null, hole: null as StarHole | null, reach: 1, jet: 0, wind: [0, 0, 0, 0] as Vec4, core: 0, ring: null as StarRing | null, bin: null as StarBin | null, bow: null as StarBow | null, day: 0, spots: 0, flare: 1, promSz: [1, 1] as [number, number], rope: 1, ribbon: 1.6, rain: 0.9, sat: 1, bubble: 0.22, field: 0, beam: 0, oblate: 0, grav: [0, 1, 0, 0] as Vec4, clouds: [0, 0, 0, 0] as Vec4, yso: [0, 1, 0, 0] as Vec4, lump: [0, 0, 0, 0] as Vec4 };
export const STARS: Record<string, StarSpec> = {
  // The Vela pulsar: a neutron star 24 km across, a city's width, spinning.
  // Field lines, two beam cones, bent light, and a wind nebula round it.
  neutron: {
    ...FLARE, crown: 0, flare: 0.4, ribbon: 2, rain: 0, bubble: 0.1, field: 1, beam: 1,
    // True physics (Tom, 2026-11-24): its gravity bends its own light; the striped wind spirals out.
    // u: compactness, the Schwarzschild radius over the radius. rl: the light cylinder in R, not to scale.
    ns: { u: 0.34, rl: 2.2, wind: 1, beam: 1 },
    row: 5, rsun: 1.72e-5, expo: 1, hotW: 1, coolW: 1, loop: 0, prom: 0, dust: 0, rays: 0.7,
    hal: [0.6, 0.65, 1], streak: [0.6, 0.7, 1],
    // A smooth, white-hot face: a neutron star has no craters; its hot caps show its turn.
    disk: [0.75, 0.1, 0.15, 0.25], disk2: [60, 0, 0, 0], tex: [24, 3, 0, 0.35],
    wide: 'none', long: 'none', root: 440,
  },
  // The Ring Nebula (M57): a white dwarf of 125,000 K in the gas it blew off 1,600 years ago.
  // The nebula stands 24 R out here; the true ring is about 1 light year wide.
  ring: {
    ...FLARE, flare: 0.4, day: 1, rain: 0, bubble: 0.1, reach: 18,
    bow: { kind: 5, heading: 0, size: 24, col: [0.3, 0.85, 0.75] },
    row: 6, rsun: 0.02, expo: 1, hotW: 1, coolW: 1, loop: 0, prom: 0, dust: 0, rays: 1,
    hal: [0.55, 0.85, 1], streak: [0.55, 0.85, 1],
    // A white dwarf: a smooth face, no granules, no corona.
    disk: [1.2, 0.06, 0.2, 0], disk2: [40, 0, 0, 0], tex: [80, 6, 0, 0.6],
    wide: 'none', long: 'none', root: 369.99,
  },
  // The Crab Nebula: the remnant of the supernova of 1054, round the Crab pulsar.
  // The pulsar turns 30 times a second; on screen it turns in 0.3 s, so its beams blend to a glow.
  // The nebula stands 280 R out so the pulsar reads as a pinprick inside a vast remnant.
  crab: {
    ...FLARE, crown: 0, flare: 0.4, ribbon: 2, rain: 0, bubble: 0.1, field: 1, beam: 1, reach: 180,
    ns: { u: 0.34, rl: 2.2, wind: 1, beam: 1, spin: 0.3, real: 0.0333924 },
    bow: { kind: 4, heading: 0.45, size: 280, col: [1, 0.4, 0.2] },
    row: 5, rsun: 1.44e-5, expo: 1, hotW: 1, coolW: 1, loop: 0, prom: 0, dust: 0, rays: 0.7,
    hal: [0.6, 0.65, 1], streak: [0.6, 0.7, 1],
    disk: [0.75, 0.55, 0.15, 0.25], disk2: [60, 0, 0, 0], tex: [24, 3, 0, 0.35],
    wide: 'none', long: 'none', root: 415.3,
  },
  // SGR 1806-20: a magnetar, the strongest known magnetic field, about 10^15 gauss.
  // It turns every 7.56 s, drawn at true speed; no beams sweep the eye.
  // Its twisted field snaps in starquakes: the giant flare of 27 December 2004.
  // spin: one turn on screen in s; real: the true spin in s.
  magnetar: {
    ...FLARE, crown: 0, flare: 0.4, ribbon: 2, rain: 0, bubble: 0.1, field: 2.2, twist: 0.9, beam: 0,
    ns: { u: 0.34, rl: 3, wind: 0, beam: 0, spin: 7.56, real: 7.55592 },
    quake: { gap: 45, light: 1 },
    row: 5, rsun: 1.44e-5, expo: 1, hotW: 1, coolW: 1, loop: 0, prom: 0, dust: 0, rays: 0.9,
    hal: [0.7, 0.6, 1], streak: [0.7, 0.65, 1],
    // A smooth, white-hot face, as the Vela pulsar's.
    disk: [1.1, 0.1, 0.2, 0.3], disk2: [60, 0, 0, 0], tex: [18, 2.5, 0, 0.35],
    wide: 'none', long: 'none', root: 349.23,
  },
  // WR 124: a Wolf-Rayet star, twelve suns wide, hidden in its own dense wind.
  // The wind's clumps stream out; the nebula M1-67 shows as the view pulls back.
  wr124: {
    ...FLARE, crown: 0, flare: 0.25, clumps: 1.4, rain: 0, bubble: 0.3, wind: [1, 1, 2.4, 5],
    // Thin clumps of its wind glow hydrogen pink.
    veil: { dens: 0.25, light: 1, cool: 1 },
    row: 20, rsun: 11.93, expo: 1, hotW: 1, coolW: 1, loop: 0, prom: 0, dust: 0, rays: 1.2,
    hal: [0.6, 0.6, 1], streak: [0.6, 0.72, 1],
    disk: [1.4, 0.12, 0.3, 0.3], disk2: [260, 0, 0, 0], tex: [40, 4, 0, 0.3],
    wide: 'none', long: 'none', root: 155.56,
  },
  // A Thorne-Zytkow object: the 1977 prediction, a red supergiant round a neutron star.
  // No one is confirmed; this is the model. A cutaway shows the core through the disk.
  tzo: {
    ...FLARE, promSz: [1.6, 0.6], flare: 0.5, cme: [0.55, 1.4, 0.55, 0], day: 13000, ribbon: 1.2, bubble: 0.15, core: 1,
    row: 21, rsun: 1000, expo: 1, hotW: 1, coolW: 1.1, loop: 0, prom: 0.6, dust: 0.35, rays: 0.8,
    hal: [1, 0.3, 0.12], streak: [1, 0.5, 0.3],
    disk: [1.85, 1.3, 0, 0.3], disk2: [150, 0.6, 0.3, 0.05], tex: [6, 2.8, 0, 0.8],
    wide: 'none', long: 'none', root: 103.83,
  },
  // Sirius B: a white dwarf, a star's mass in a ball smaller than the earth.
  siriusb: {
    ...FLARE, flare: 0.4, day: 1, rain: 0, bubble: 0.1,
    row: 6, rsun: 0.0084, expo: 1, hotW: 1, coolW: 1, loop: 0, prom: 0, dust: 0, rays: 1,
    hal: [0.6, 0.85, 0.95], streak: [0.6, 0.85, 1],
    // A smooth face, no granules, no corona.
    disk: [1.2, 0.06, 0.2, 0], disk2: [40, 0, 0, 0], tex: [80, 6, 0, 0.6],
    wide: 'none', long: 'none', root: 392,
  },
  // Our sun: a yellow dwarf, the furnace in gold and white.
  sun: {
    ...FLARE, cme: [1, 1, 1, 0], spots: 1, pearl: 0.7, day: 25.4, row: 0, rsun: 1, expo: 1, hotW: 1, coolW: 1.15, loop: 1, prom: 1, dust: 0, rays: 0.9,
    hal: [1, 0.42, 0.12], streak: [1, 0.7, 0.34],
    disk: [2.1, 0.7, 0.12, 0.35], disk2: [55, 0.9, 0.5, 0.12], tex: [170, 16, 0.15, 0.55],
    wide: 'none', long: 'mercury', root: 220,
  },
  // Proxima: a small red flare star, a seventh of the sun's width.
  proxima: {
    // superflare: a tap's white-light flash, after the 2016 superflare (about 68 times brighter).
    ...FLARE, promSz: [0.7, 1.4], flare: 1.3, cme: [1.2, 0.8, 1, 0.67], spots: 1.5, day: 83, ribbon: 2.4, sat: 1.4, bubble: 0.3, superflare: 1.6,
    row: 1, rsun: 0.154, expo: 1, hotW: 1, coolW: 1.2, loop: 0.8, prom: 0.9, dust: 0, rays: 0.7,
    hal: [1, 0.3, 0.1], streak: [1, 0.5, 0.3],
    disk: [1.7, 0.8, 0.1, 0.45], disk2: [40, 1.2, 0.7, 0.15], tex: [190, 18, 0.2, 0.7],
    wide: 'none', long: 'none', root: 261.63,
  },
  // Zeta Ophiuchi: an O star, nine suns wide, hot violet blue.
  // It is a runaway: its bow shock glows ahead of it, seen as the view pulls back.
  zetaoph: {
    ...FLARE, crown: 0, flare: 0.25, clumps: 0.6, day: 1.0, rain: 0.2, oblate: 0.15, grav: [0, 1, 0, 0.35],
    bow: { kind: 0, heading: 2.35, size: 6, col: [1, 0.36, 0.3] },
    row: 8, rsun: 9.1, expo: 0.95, hotW: 1, coolW: 0.8, loop: 0.5, prom: 0.45, dust: 0, rays: 1.25,
    hal: [0.5, 0.6, 1], streak: [0.5, 0.65, 1],
    disk: [1.5, 0.1, 0.05, 0.45], disk2: [100, 0, 0.3, 0.08], tex: [80, 9, 0.08, 0.38],
    wide: 'none', long: 'none', root: 164.81,
  },
  // S5-HVS1: an A star that Sagittarius A* threw out of the galaxy's centre at 1,755 km/s.
  // A long faint wake trails behind it; the wake is the toy's, not observed.
  s5hvs1: {
    ...FLARE, crown: 0, flare: 0.25, day: 1.0, rain: 0.3,
    bow: { kind: 1, heading: 0.35, size: 40, col: [0.6, 0.76, 1] },
    row: 10, rsun: 2, expo: 1, hotW: 1, coolW: 1, loop: 0.4, prom: 0.4, dust: 0, rays: 1,
    hal: [0.8, 0.85, 1], streak: [0.75, 0.82, 1],
    disk: [1.4, 0.1, 0.1, 0.4], disk2: [70, 0, 0.3, 0.06], tex: [120, 10, 0.05, 0.5],
    wide: 'none', long: 'none', root: 311.13,
  },
  // Regulus: a B star, four suns wide, spun almost to breaking.
  // Seen side-on: its equator is a third wider than its poles.
  // The equator is about half as bright as the poles.
  regulus: {
    ...FLARE, crown: 0, flare: 0.25, day: 0.66, rain: 0.3, oblate: 0.32, grav: [0, 1, 0, 0.32],
    row: 9, rsun: 4.2, expo: 1, hotW: 1, coolW: 0.85, loop: 0.5, prom: 0.5, dust: 0, rays: 1.1,
    hal: [0.6, 0.72, 1], streak: [0.55, 0.75, 1],
    disk: [1.45, 0.1, 0.06, 0.42], disk2: [85, 0.3, 0.3, 0.07], tex: [100, 9, 0.08, 0.45],
    wide: 'none', long: 'none', root: 174.61,
  },
  // Vega: an A star, near three suns wide, pure white, spinning fast.
  // Shown side-on (Tom), not pole-on as from the earth.
  // Its equator is a fifth wider than its poles, and 2000 K cooler.
  // The equator is about half as bright as the poles.
  vega: {
    ...FLARE, crown: 0, flare: 0.25, day: 0.68, oblate: 0.19, grav: [0, 1, 0, 0.3],
    row: 10, rsun: 2.7, expo: 1, hotW: 1, coolW: 1, loop: 0.4, prom: 0.45, dust: 0, rays: 1,
    hal: [0.8, 0.85, 1], streak: [0.75, 0.82, 1],
    disk: [1.4, 0.08, 0.1, 0.4], disk2: [70, 0.35, 0.3, 0.06], tex: [120, 10, 0.05, 0.5],
    wide: 'none', long: 'none', root: 185,
  },
  // Sirius: a white star, near twice the sun's width.
  sirius: {
    ...FLARE, crown: 0, flare: 0.25, day: 5.5,
    row: 7, rsun: 1.71, expo: 1, hotW: 1, coolW: 1, loop: 0.45, prom: 0.5, dust: 0, rays: 1,
    hal: [0.75, 0.8, 1], streak: [0.7, 0.8, 1],
    disk: [1.4, 0.1, 0.1, 0.4], disk2: [70, 0, 0.3, 0.06], tex: [120, 10, 0.05, 0.55],
    wide: 'none', long: 'none', root: 293.66,
  },
  // Procyon: an F star, twice the sun's width, cream white.
  procyon: {
    ...FLARE, promSz: [1.2, 0.9], flare: 0.6, cme: [0.9, 1, 0.7, 0], spots: 0.3, day: 23,
    row: 11, rsun: 2.05, expo: 1, hotW: 1, coolW: 1.05, loop: 0.75, prom: 0.75, dust: 0, rays: 0.95,
    hal: [1, 0.7, 0.4], streak: [1, 0.85, 0.6],
    disk: [1.8, 0.6, 0.1, 0.38], disk2: [60, 0.7, 0.4, 0.1], tex: [150, 14, 0.12, 0.55],
    wide: 'none', long: 'none', root: 207.65,
  },
  // Epsilon Eridani: a young K star, spotty and active, three quarters of the sun.
  epseri: {
    ...FLARE, promSz: [0.8, 1.2], flare: 1.2, cme: [1.1, 0.9, 1, 0.5], spots: 1.3, day: 11.2, ribbon: 1.9, sat: 1.2,
    row: 12, rsun: 0.74, expo: 1, hotW: 1, coolW: 1.15, loop: 1, prom: 0.95, dust: 0, rays: 0.8,
    hal: [1, 0.38, 0.12], streak: [1, 0.6, 0.32],
    disk: [1.9, 0.85, 0.1, 0.4], disk2: [48, 1, 0.6, 0.14], tex: [140, 14, 0.2, 0.62],
    wide: 'none', long: 'none', root: 233.08,
  },
  // Luhman 16: an L/T brown dwarf, Jupiter's width, magenta brown.
  luhman: {
    ...FLARE, crown: 0, day: 0.22, ribbon: 0.7, rope: 0.5, rain: 0, bubble: 0.08, clouds: [1, 6, 1.6, 1],
    row: 13, rsun: 0.1, expo: 0.9, hotW: 1, coolW: 1, loop: 0, prom: 0, dust: 0, rays: 0.4,
    hal: [0.8, 0.25, 0.3], streak: [0.9, 0.4, 0.45],
    disk: [1.3, 0.9, 0, 0.12], disk2: [30, 0, 0, 0], tex: [14, 4, 0, 0.2],
    wide: 'none', long: 'none', root: 293.66,
  },
  // WISE 0855: a Y brown dwarf, the coldest known; dark, with water ice clouds.
  wise: {
    ...FLARE, crown: 0, day: 0.42, ribbon: 0.4, rope: 0.3, rain: 0, bubble: 0.05, clouds: [1, 4, 1.2, 0.6],
    row: 14, rsun: 0.1, expo: 0.85, hotW: 1, coolW: 1, loop: 0, prom: 0, dust: 0, rays: 0.25,
    hal: [0.5, 0.25, 0.3], streak: [0.6, 0.4, 0.45],
    disk: [1.1, 1, 0, 0.08], disk2: [25, 0, 0, 0], tex: [10, 3, 0, 0.25],
    wide: 'none', long: 'none', root: 329.63,
  },
  // T Tauri: a young star, three suns wide, still wrapped in its birth dust.
  // A ringed dust disk circles it at a slant; a jet leaves each pole.
  ttauri: {
    ...FLARE, promSz: [1.2, 1], flare: 1.3, cme: [1, 1, 1, 0], burst: 1.2, spots: 1.8, day: 2.8, ribbon: 2.1, sat: 1.3, bubble: 0.28, yso: [0.28, 0.9, 0.34, 1], grav: [0.28, 0.9, 0.34, 0],
    // A young star still inside the cloud it formed from.
    veil: { dens: 0.45, light: 1 },
    row: 15, rsun: 3, expo: 1, hotW: 1, coolW: 1.2, loop: 0.95, prom: 0.95, dust: 0.4, rays: 0.85,
    hal: [1, 0.45, 0.15], streak: [1, 0.65, 0.35],
    disk: [1.8, 0.8, 0.08, 0.4], disk2: [70, 0.35, 0.6, 0.16], tex: [90, 12, 0.18, 0.6],
    wide: 'none', long: 'none', root: 185,
  },
  // Fomalhaut: an A star 25 light years off, ringed by a belt of icy dust that Hubble and JWST imaged.
  fomalhaut: {
    ...FLARE, crown: 0, flare: 0.25, day: 1.0, rain: 0.3,
    // Fomalhaut and its dust belts (Tom, 2026-11-24), scaled from 133 to 158 AU down to 6 radii.
    // cx, cy: the belt's centre, a little off the star; inner, outer: the inner belt's and main belt's radii.
    // The long axis lies at position angle 336 degrees, 24 degrees west of north.
    ring: { tau: 1, ratio: 0.41, angle: 1.15, glow: 1.2, cx: 0.23, cy: 0.52, inner: 3.4, outer: 6 }, reach: 2.8,
    row: 22, rsun: 1.84, expo: 1, hotW: 1, coolW: 1, loop: 0.4, prom: 0.45, dust: 0, rays: 1,
    hal: [0.8, 0.85, 1], streak: [0.75, 0.82, 1],
    disk: [1.4, 0.1, 0.1, 0.4], disk2: [70, 0, 0.3, 0.06], tex: [120, 10, 0.05, 0.5],
    wide: 'none', long: 'none', root: 196,
  },
  // J1407b: vast 37+ ring system (0.6 AU wide) round a hidden companion eclipsing V1400 Centauri in 2007.
  // Rings sit centred left of the K5 star so their right wing sweeps across and eclipses its face.
  j1407: {
    ...FLARE, flare: 1.2, cme: [1, 1, 1, 0], spots: 1.2, day: 3.2, ribbon: 1.8, sat: 1.1,
    ring: { tau: 1, ratio: 0.34, angle: 0.28, glow: 1.45, cx: -2.55, cy: -0.38, cz: 1.5, inner: 0.42, outer: 6.2, bands: 1 }, reach: 3.9,
    row: 31, rsun: 0.96, expo: 1, hotW: 1, coolW: 1, loop: 0.4, prom: 0.4, dust: 0.08, rays: 0.85,
    hal: [1, 0.45, 0.15], streak: [1, 0.65, 0.35],
    disk: [1.8, 0.8, 0.1, 0.38], disk2: [50, 0.9, 0.55, 0.13], tex: [130, 13, 0.18, 0.62],
    wide: 'none', long: 'none', root: 207.65,
  },
  // Arcturus: an orange giant, 25 suns wide.
  arcturus: {
    ...FLARE, promSz: [1.4, 0.7], flare: 0.5, cme: [0.7, 1.25, 0.7, 0], spots: 0.4, day: 730, bubble: 0.18, lump: [0.015, 2.2, 1.2, 0.15],
    row: 16, rsun: 25.4, expo: 1, hotW: 1, coolW: 1.1, loop: 0.45, prom: 0.6, dust: 0.15, rays: 0.85,
    hal: [1, 0.4, 0.14], streak: [1, 0.6, 0.32],
    disk: [1.85, 1, 0.02, 0.32], disk2: [110, 0.6, 0.35, 0.07], tex: [30, 6, 0.05, 0.7],
    wide: 'none', long: 'none', root: 138.59,
  },
  // Beta Lyrae: a blue-white giant pours gas onto a heavier partner hidden in a thick disc.
  // The donor turns once per orbit, 12.94 days; its partner circles it about four radii out.
  betalyr: {
    ...FLARE, crown: 0, flare: 0.25, day: 12.94, rain: 0.3, reach: 3.1,
    bin: { a: 5, rd: 2.4, th: 1.4, q: 0.226, tilt: 0.42, jet: 0.6, light: 1.6, heat: 1 },
    row: 23, rsun: 15, expo: 1, hotW: 1, coolW: 1, loop: 0.35, prom: 0.3, dust: 0, rays: 1,
    hal: [0.6, 0.72, 1], streak: [0.6, 0.76, 1],
    disk: [1.5, 0.5, 0.06, 0.4], disk2: [90, 0.25, 0.3, 0.07], tex: [70, 8, 0.08, 0.42],
    wide: 'none', long: 'none', root: 130.81,
  },
  // Rigel: a blue supergiant, 74 suns wide.
  rigel: {
    ...FLARE, crown: 0, flare: 0.25, clumps: 0.8, day: 100, rain: 0.3,
    row: 2, rsun: 74, expo: 1, hotW: 1, coolW: 0.8, loop: 0.55, prom: 0.55, dust: 0, rays: 1.1,
    hal: [0.55, 0.7, 1], streak: [0.5, 0.75, 1],
    disk: [1.5, 0.1, 0.05, 0.42], disk2: [95, 0, 0.3, 0.08], tex: [60, 8, 0.1, 0.4],
    wide: 'none', long: 'none', root: 329.63,
  },
  // Eta Carinae: a luminous blue variable of about 100 suns' mass, 240 suns wide here (60 to 800).
  // Its Great Eruption of the 1840s threw off the Homunculus, marched in the final pass (runaway kind 6).
  // The nebula's lobes stand 22 R out; the full view stands 18 times back.
  etacar: {
    ...FLARE, crown: 0, flare: 0.25, clumps: 1.0, day: 2022, rain: 0.5, bubble: 0.2, reach: 18,
    bow: { kind: 6, heading: 0, size: 22, col: [1, 0.7, 0.44] },
    row: 2, rsun: 240, expo: 1, hotW: 1, coolW: 0.8, loop: 0, prom: 0.7, dust: 0.3, rays: 1.2,
    hal: [0.6, 0.75, 1], streak: [0.55, 0.78, 1],
    disk: [1.5, 0.55, 0.05, 0.42], disk2: [95, 0.3, 0.3, 0.08], tex: [40, 7, 0.1, 0.4],
    wide: 'none', long: 'none', root: 110,
  },
  // Betelgeuse: a red supergiant, 760 suns wide, with a handful of giant cells.
  betelgeuse: {
    ...FLARE, promSz: [1.6, 0.6], flare: 0.5, cme: [0.55, 1.4, 0.55, 0], day: 13000, ribbon: 1.2, bubble: 0.15, lump: [0.06, 1.4, 1, 0.35], puff: 1,
    // Dust clumps form a few radii out; one caused the Great Dimming.
    veil: { dens: 0.4, light: 1 },
    row: 3, rsun: 764, expo: 1, hotW: 1, coolW: 1.1, loop: 0, prom: 0.65, dust: 0.45, rays: 0.8,
    hal: [1, 0.35, 0.12], streak: [1, 0.55, 0.3],
    disk: [1.9, 1.3, 0, 0.3], disk2: [150, 0.6, 0.3, 0.05], tex: [7, 3, 0, 0.8],
    wide: 'none', long: 'none', root: 164.81,
  },
  // Polaris: the North Star, a yellow supergiant 46 suns wide, and a Cepheid.
  // It beats every 3.97 days; it turns every 100 days, too slowly to show at the beat's pace.
  // The true swing is now under 0.05 magnitude; the toy's beat is about three times larger.
  polaris: {
    ...FLARE, promSz: [1.6, 0.6], flare: 0.5, cme: [0.55, 1.4, 0.55, 0], day: 0, rain: 0.4, bubble: 0.2,
    beat: { days: 3.97, swell: 0.05, light: 0.15 },
    row: 11, rsun: 46.27, expo: 1, hotW: 1, coolW: 1.05, loop: 0.5, prom: 0.6, dust: 0.05, rays: 1,
    hal: [1, 0.75, 0.45], streak: [1, 0.85, 0.6],
    disk: [1.7, 0.6, 0.08, 0.36], disk2: [90, 0.5, 0.35, 0.08], tex: [40, 8, 0.1, 0.5],
    wide: 'none', long: 'none', root: 185,
  },
  // Przybylski's star: an Ap star, rare earth metals in patches, a strong field, a quiet face.
  // Its true turn may take near 188 years; the clock caps it at the slowest.
  przyb: {
    ...FLARE, crown: 0, spots: 0, day: 50000, ribbon: 0.4, bubble: 0.1, starspot: [0.45, 1.45, 0.35, 2.0],
    row: 11, rsun: 1.98, expo: 1, hotW: 1, coolW: 0.9, loop: 0.25, prom: 0.2, dust: 0, rays: 0.8,
    hal: [1, 0.82, 0.42], streak: [1, 0.9, 0.6],
    disk: [1.8, 0.6, 0.1, 0.38], disk2: [60, 0.7, 0.4, 0.1], tex: [150, 14, 0.12, 0.55],
    wide: 'none', long: 'none', root: 220,
  },
  // Hubble V1: the Cepheid in the Andromeda Galaxy that set the distance to the galaxies (Hubble, 1923).
  // It beats every 31.4 days; its light swings about a magnitude, so 45 percent each way here.
  hubblev1: {
    ...FLARE, promSz: [1.6, 0.6], flare: 0.5, cme: [0.55, 1.4, 0.55, 0], day: 0, rain: 0.4, bubble: 0.2,
    beat: { days: 31.4, swell: 0.08, light: 0.45 },
    row: 28, rsun: 150, expo: 1, hotW: 1, coolW: 1.05, loop: 0.5, prom: 0.6, dust: 0.08, rays: 1,
    hal: [1, 0.62, 0.3], streak: [1, 0.78, 0.5],
    disk: [1.7, 0.75, 0.08, 0.36], disk2: [90, 0.5, 0.35, 0.08], tex: [24, 6, 0.1, 0.55],
    wide: 'none', long: 'none', root: 174.61,
  },
  // Gaia BH1: a sun-like star round a dormant black hole of 9.6 suns, every 186 days, 1.4 AU apart.
  // Framed after NOIRLab's view: G star prominent beside the orbiting dark hole (32 R out, full view 24x).
  gaiabh1: {
    ...FLARE, flare: 0.9, cme: [1, 1, 1, 0], spots: 0.8, day: 25, reach: 24,
    bow: { kind: 8, heading: 0.42, orbit: 186, size: 32, col: [0, 0, 0] },
    row: 0, rsun: 0.99, expo: 1, hotW: 1, coolW: 1.15, loop: 0.9, prom: 0.9, dust: 0, rays: 0.9,
    hal: [1, 0.45, 0.14], streak: [1, 0.72, 0.36],
    disk: [2.1, 0.7, 0.12, 0.35], disk2: [55, 0.9, 0.5, 0.12], tex: [170, 16, 0.15, 0.55],
    wide: 'none', long: 'none', root: 246.94,
  },
  // Mira: a pulsing red giant, about 330 to 400 suns wide, beating every 332 days.
  // It ploughs through the gas at 130 km/s: a bow shock ahead, a tail 13 light years long.
  // The tail is the toy's, not to scale; its blue is GALEX's ultraviolet light.
  mira: {
    ...FLARE, promSz: [1.6, 0.6], flare: 0.5, cme: [0.55, 1.4, 0.55, 0], day: 0, ribbon: 1.2, bubble: 0.15, lump: [0.05, 1.5, 0.9, 0.35], reach: 3,
    beat: { days: 332, swell: 0.1, light: 0.45 },
    // Thin dust shells form two to three radii out.
    veil: { dens: 0.35, light: 1 },
    bow: { kind: 3, heading: 0.2, size: 2.6, col: [0.55, 0.78, 1] },
    row: 3, rsun: 332, expo: 1, hotW: 1, coolW: 1.1, loop: 0.25, prom: 0.5, dust: 0.5, rays: 0.8,
    hal: [1, 0.33, 0.12], streak: [1, 0.52, 0.3],
    disk: [1.85, 1.3, 0, 0.3], disk2: [150, 0.6, 0.3, 0.05], tex: [7, 3, 0, 0.8],
    wide: 'none', long: 'none', root: 130.81,
  },
  // R Leporis, Hind's Crimson Star: a carbon star about 710 to 910 suns wide.
  // Soot in its air filters out the blue; it is reddest when dimmest.
  // It beats every 427 days, its light swinging more than its size.
  rlep: {
    ...FLARE, promSz: [1.6, 0.6], flare: 0.5, cme: [0.55, 1.4, 0.55, 0], day: 0, ribbon: 1, bubble: 0.12, lump: [0.06, 1.5, 0.8, 0.4],
    // A carbon star in soot shells it blew off.
    veil: { dens: 0.5, light: 1 },
    beat: { days: 427, swell: 0.06, light: 0.5 },
    row: 30, rsun: 800, expo: 1, hotW: 1, coolW: 1.1, loop: 0.15, prom: 0.45, dust: 0.9, rays: 0.7,
    hal: [1, 0.2, 0.12], streak: [1, 0.35, 0.25],
    disk: [1.8, 1.4, 0, 0.18], disk2: [140, 0.45, 0.2, 0.05], tex: [6, 2.6, 0, 0.7],
    wide: 'none', long: 'none', root: 116.54,
  },
  // V838 Monocerotis: two stars merged in 2002; the flash made it briefly one of the brightest stars in the galaxy.
  // Now a cool red supergiant, 470 suns wide here, in thick dust. Pulled back, the flash's light echo grows through its shells.
  // The echo stands 40 R out; the full view stands 30 times back.
  v838: {
    ...FLARE, promSz: [1.6, 0.6], flare: 0.5, cme: [0.55, 1.4, 0.55, 0], day: 0, ribbon: 1, bubble: 0.12, lump: [0.06, 1.5, 0.8, 0.4], reach: 30,
    bow: { kind: 7, heading: 0, size: 40, col: [1, 0.6, 0.4] },
    row: 30, rsun: 470, expo: 1, hotW: 1, coolW: 1.1, loop: 0.15, prom: 0.4, dust: 1.1, rays: 0.7,
    hal: [1, 0.22, 0.12], streak: [1, 0.38, 0.26],
    disk: [1.8, 1.4, 0, 0.18], disk2: [140, 0.45, 0.2, 0.05], tex: [6, 2.6, 0, 0.7],
    wide: 'none', long: 'none', root: 130.81,
  },
  // VY Canis Majoris: a red hypergiant, 1420 suns wide, in its own dust.
  vycma: {
    ...FLARE, promSz: [1.6, 0.6], flare: 0.5, cme: [0.55, 1.4, 0.55, 0], day: 20000, ribbon: 1, bubble: 0.12, lump: [0.08, 1.6, 0.8, 0.4], puff: 1.2,
    // Hubble shows knots and arcs of dust close round it.
    veil: { dens: 0.6, light: 1 },
    // nebArc: the light of its arc-and-knot nebula, seen as the view pulls back.
    nebArc: 1.2,
    row: 4, rsun: 1420, expo: 0.95, hotW: 1, coolW: 1.1, loop: 0.18, prom: 0.55, dust: 1, rays: 0.75,
    hal: [0.9, 0.25, 0.1], streak: [1, 0.45, 0.28],
    disk: [1.9, 1.5, 0, 0.16], disk2: [140, 0.45, 0.2, 0.05], tex: [5, 2.5, 0, 0.65],
    wide: 'none', long: 'none', root: 110,
  },
  // Cygnus X-1: a black hole of 21 suns, fed by a blue supergiant; an X-ray hot disc.
  // A hole has no surface: the shadow's edge stands where a star's limb would.
  cygx1: {
    ...FLARE, rope: 0, ribbon: 0, rain: 0, bubble: 0, sat: 0,
    hole: { tilt: 0.16, light: 0.9, heat: 1.2, stars: 1, vol: { dens: 1, light: 1 } }, reach: 3,
    row: 18, rsun: 9.0e-5, expo: 1, hotW: 1, coolW: 1, loop: 0, prom: 0, dust: 0, rays: 0.6,
    hal: [0.55, 0.7, 1], streak: [0.6, 0.75, 1],
    disk: [0, 0, 0, 0], disk2: [60, 0, 0, 0], tex: [60, 5, 0, 0.35],
    wide: 'none', long: 'none', root: 98,
  },
  // Sagittarius A*: the hole at the centre of our galaxy, 4.3 million suns.
  // We see its flow about 25 degrees from face on (EHT 2022; GRAVITY 2018, 2023).
  sgra: {
    ...FLARE, rope: 0, ribbon: 0, rain: 0, bubble: 0, sat: 0,
    // A starved hole: a thick, clear hot flow and no thin disc (EHT 2022 Paper V).
    hole: { tilt: 1.13, light: 0.8, heat: 0.85, stars: 1.2, riaf: 1, vol: { dens: 1.7, light: 1.25 } }, reach: 3,
    row: 17, rsun: 18.3, expo: 1, hotW: 1, coolW: 1, loop: 0, prom: 0, dust: 0, rays: 0.6,
    hal: [0.6, 0.7, 1], streak: [0.7, 0.8, 1],
    disk: [0, 0, 0, 0], disk2: [60, 0, 0, 0], tex: [60, 5, 0, 0.35],
    wide: 'none', long: 'none', root: 82.41,
  },
  // 3C 273: the first quasar found, a hole of about 890 million suns feeding hard.
  // Its horizon here is 1,100 suns, from an older mass of 260 million.
  // A blue-white disc and a one-sided jet with knots that travel out.
  qso: {
    ...FLARE, rope: 0, ribbon: 0, rain: 0, bubble: 0, sat: 0,
    // Overhauled (Tom, 2026-11-24): a blazing disc, a dusty torus, broad-line clouds, winds, a helical jet.
    // The tilt looks over the torus's rim into the nucleus, as a quasar is seen.
    hole: { tilt: 0.38, light: 1.25, heat: 1.9, stars: 0.8, vol: { dens: 1.3, light: 1.6 }, qso: { torus: 1, clouds: 1, winds: 1 } }, reach: 4.2, jet: 1.3,
    row: 19, rsun: 1100, expo: 1, hotW: 1, coolW: 1, loop: 0, prom: 0, dust: 0, rays: 0.6,
    hal: [0.6, 0.7, 1], streak: [0.7, 0.8, 1],
    disk: [0, 0, 0, 0], disk2: [60, 0, 0, 0], tex: [60, 5, 0, 0.35],
    wide: 'none', long: 'none', root: 73.42,
  },
  // Stephenson 2-18: the largest known star, about 1,840 suns wide, 3,200 K.
  // It sheds mass fast, so its dust is the thickest here; few, broad cells.
  st218: {
    ...FLARE, promSz: [1.6, 0.6], flare: 0.5, cme: [0.55, 1.4, 0.55, 0], day: 25000, ribbon: 0.9, bubble: 0.1, lump: [0.1, 1.2, 0.7, 0.45], puff: 1.2,
    row: 24, rsun: 1840, expo: 0.9, hotW: 1, coolW: 1.1, loop: 0.14, prom: 0.5, dust: 1.25, rays: 0.7,
    hal: [0.85, 0.2, 0.1], streak: [1, 0.4, 0.26],
    disk: [1.9, 1.6, 0, 0.14], disk2: [150, 0.45, 0.2, 0.05], tex: [4, 2, 0, 0.75],
    wide: 'none', long: 'none', root: 98,
  },
  // WOH G64: a red supergiant in the Large Magellanic Cloud, about 1,540 suns wide.
  // VLTI imaged it in 2024: an egg-shaped glow inside a ragged dust torus.
  // The thick dust hides the surface; the glow stretches across, the torus stands upright.
  wohg64: {
    ...FLARE, promSz: [1.6, 0.6], flare: 0.5, cme: [0.55, 1.4, 0.55, 0], day: 25000, ribbon: 0.9, bubble: 0.1, oblate: 0.3, lump: [0.05, 1.4, 0.7, 0.3], reach: 1.7, puff: 1,
    ring: { tau: 1, ratio: 0.62, angle: 1.35, glow: 1.6, cx: 0.05, cy: -0.05, inner: 0, outer: 2.3, cloud: 0, width: 0.3, clump: 1.5 },
    row: 25, rsun: 1540, expo: 1, hotW: 1, coolW: 1.1, loop: 0.1, prom: 0.35, dust: 1.4, rays: 0.8,
    hal: [1, 0.45, 0.12], streak: [1, 0.6, 0.3],
    disk: [1.9, 0.6, 0.06, 0.2], disk2: [150, 0.4, 0.2, 0.05], tex: [4, 2, 0, 0.45],
    wide: 'none', long: 'none', root: 103.83,
  },
  // A quasi-star: a model from the early universe, 8,200 to 40,700 suns wide.
  // A black hole at its heart feeds on the envelope instead of fusion.
  // Drawn in cutaway, as the Thorne-Zytkow object is; 18,000 suns sits between the models.
  quasi: {
    ...FLARE, promSz: [1.6, 0.6], flare: 0.5, cme: [0.55, 1.4, 0.55, 0], day: 50000, ribbon: 1, bubble: 0.1, core: 2, lump: [0.05, 1.8, 0.6, 0.3],
    row: 26, rsun: 18000, expo: 1, hotW: 1, coolW: 1.1, loop: 0, prom: 0.5, dust: 0.05, rays: 0.9,
    hal: [1, 0.35, 0.12], streak: [1, 0.55, 0.3],
    disk: [1.85, 1.2, 0, 0.3], disk2: [160, 0.6, 0.3, 0.05], tex: [3, 1.6, 0, 0.7],
    wide: 'none', long: 'none', root: 87.31,
  },
  // WR 140: a Wolf-Rayet star and an O star whose winds collide.
  // Each close pass, every 2,895 days, puffs out a new shell of soot.
  // The disk is the O star, 35 suns wide, veiled by the pair's winds.
  // shells: their light, their spacing in R, the orbit in days.
  wr140: {
    ...FLARE, crown: 0, flare: 0.25, clumps: 1.2, rain: 0, bubble: 0.3, wind: [0.8, 0.6, 0, 9], reach: 2.6,
    shells: { light: 2.6, gap: 0.62, orbit: 2895 },
    row: 27, rsun: 35, expo: 1, hotW: 1, coolW: 1, loop: 0, prom: 0, dust: 0, rays: 1.2,
    hal: [0.6, 0.65, 1], streak: [0.65, 0.75, 1],
    disk: [1.4, 0.12, 0.3, 0.3], disk2: [240, 0, 0, 0], tex: [40, 4, 0, 0.3],
    wide: 'none', long: 'none', root: 146.83,
  },
  // VFTS 352: two hot O stars of nearly equal size, so close their envelopes touch.
  // They orbit in under 27 hours, tidally locked, so the turn carries the twin round.
  // pair: the twin's place in R and its size; the radius is not in the article: 7 suns is the toy's.
  // The centres stand 17.6 suns apart (Almeida 2015): 2.43 R, so a narrow waist shows.
  vfts352: {
    ...FLARE, crown: 0, flare: 0.25, day: 1.124, rain: 0, bubble: 0.2, pair: { at: [2.43, 0, 0], size: 1, neck: 1, cool: 0 }, reach: 1.75,
    row: 8, rsun: 7, expo: 0.95, hotW: 1, coolW: 0.8, loop: 0, prom: 0, dust: 0, rays: 1.25,
    hal: [0.5, 0.6, 1], streak: [0.5, 0.65, 1],
    disk: [1.5, 0.3, 0.05, 0.3], disk2: [100, 0.1, 0, 0.04], tex: [80, 9, 0.04, 0.38],
    wide: 'none', long: 'none', root: 164.81,
  },
  // XX Trianguli: an orange giant, 9 to 11 suns wide, blotched with giant spots.
  // Doppler images show dark polar caps and a spot wider than the whole Sun.
  xxtri: {
    ...FLARE, promSz: [1.4, 0.8], flare: 1.5, cme: [1, 1, 1, 0], spots: 0.8, day: 24, ribbon: 1.6, bubble: 0.2, starspot: [1, 1.0, 0.75, 0.6], spotSz: 1.6,
    row: 0, rsun: 10, expo: 1, hotW: 1, coolW: 1.1, loop: 0.6, prom: 0.7, dust: 0.1, rays: 0.85,
    hal: [1, 0.4, 0.14], streak: [1, 0.6, 0.32],
    disk: [1.85, 1, 0.02, 0.32], disk2: [100, 0.6, 0.4, 0.1], tex: [22, 5, 0.08, 0.7],
    wide: 'none', long: 'none', root: 196,
  },
  // Epsilon Aurigae: an F supergiant, about 143 to 358 suns wide; 200 here.
  // Every 27 years a disc 3.8 AU wide and 0.475 AU thick crosses it for about two years.
  // Disc centre sits left of the supergiant (after Spitzer's view); full view stands 2.6 times back.
  epsaur: {
    ...FLARE, promSz: [1.6, 0.6], flare: 0.5, cme: [0.55, 1.4, 0.55, 0], day: 0, rain: 0.3, bubble: 0.15, discE: [1, -1.55, 2.95, 0.42], reach: 2.6,
    row: 11, rsun: 200, expo: 1, hotW: 1, coolW: 1, loop: 0.35, prom: 0.4, dust: 0.1, rays: 1,
    hal: [1, 0.85, 0.6], streak: [1, 0.9, 0.7],
    disk: [1.6, 0.6, 0.05, 0.35], disk2: [110, 0.3, 0.3, 0.06], tex: [30, 6, 0.06, 0.5],
    wide: 'none', long: 'none', root: 138.59,
  },
  // Mothra: a yellow hypergiant, 271 suns, and a blue supergiant, 60 suns, 10.5 billion light years off.
  // An unseen lens of 10,000 to a million suns magnifies them; the orbit is unknown.
  // Far out the host galaxy shows as an arc. The partner holds still; its place is the toy's.
  // The full view stands 400 times back: the pair is a pip in its lens (Tom, 2026-11-24).
  mothra: {
    ...FLARE, day: 0, rain: 0.3, rope: 0, bubble: 0.15, reach: 400,
    pair: { at: [2.5, 0.35, 1.2], size: 0.22, neck: 0, cool: 1 },
    bow: { kind: 2, style: 1, heading: 0.5, size: 460, col: [1, 0.45, 0.6] },
    row: 28, rsun: 271, expo: 1, hotW: 1, coolW: 1, loop: 0.3, prom: 0, dust: 0.1, rays: 1,
    hal: [1, 0.8, 0.45], streak: [1, 0.85, 0.6],
    disk: [1.7, 0.7, 0.04, 0.3], disk2: [120, 0, 0.3, 0.06], tex: [20, 5, 0.06, 0.55],
    wide: 'none', long: 'none', root: 130.81,
  },
  // UHZ1: a galaxy 13.2 billion light years back, its black hole seen in X-rays by Chandra.
  // Abell 2744 magnifies it about four times: a small purple dot, as the composite shows it; one image, no arc.
  // A far galaxy: no near view, so the zoom stops at the full view.
  uhz1: {
    ...FLARE, day: 0, rain: 0, rope: 0, bubble: 0, sat: 0, reach: 400, far: true,
    bow: { kind: 2, style: 2, heading: 1.1, size: 520, col: [0.72, 0.38, 1] },
    row: 2, rsun: 1, expo: 1, hotW: 1, coolW: 0.8, loop: 0, prom: 0, dust: 0, rays: 0,
    hal: [0.75, 0.45, 1], streak: [0.8, 0.55, 1],
    disk: [1.5, 0.55, 0.05, 0.42], disk2: [95, 0.3, 0.3, 0.08], tex: [50, 7, 0.1, 0.4],
    wide: 'none', long: 'none', root: 116.54,
  },
  // MoM-z14: the most distant galaxy confirmed, seen 280 million years after the Big Bang.
  // No cluster lies in front: a faint red smudge in an open deep field.
  momz14: {
    ...FLARE, day: 0, rain: 0, rope: 0, bubble: 0, sat: 0, reach: 400, far: true,
    bow: { kind: 2, style: 3, heading: 2.2, size: 520, col: [1, 0.24, 0.12] },
    row: 2, rsun: 1, expo: 1, hotW: 1, coolW: 0.8, loop: 0, prom: 0, dust: 0, rays: 0,
    hal: [1, 0.35, 0.2], streak: [1, 0.45, 0.3],
    disk: [1.5, 0.55, 0.05, 0.42], disk2: [95, 0.3, 0.3, 0.08], tex: [50, 7, 0.1, 0.4],
    wide: 'none', long: 'none', root: 103.83,
  },
  // The Einstein Cross: a quasar lensed four times by the bulge of a near spiral galaxy.
  // A far object: no near view, so the zoom stops at the full view.
  eincross: {
    ...FLARE, day: 0, rain: 0, rope: 0, bubble: 0, sat: 0, reach: 400, far: true,
    bow: { kind: 2, style: 4, heading: 0, size: 820, col: [0.8, 0.88, 1] },
    row: 2, rsun: 1, expo: 1, hotW: 1, coolW: 0.8, loop: 0, prom: 0, dust: 0, rays: 0,
    hal: [0.7, 0.8, 1], streak: [0.7, 0.8, 1],
    disk: [1.5, 0.55, 0.05, 0.42], disk2: [95, 0.3, 0.3, 0.08], tex: [50, 7, 0.1, 0.4],
    wide: 'none', long: 'none', root: 98,
  },
  // Earendel: perhaps the most distant star, its light 12.9 billion years old.
  // If single, a B star of 13,000 to 16,000 K and 103 to 393 suns; 200 here.
  // A galaxy cluster magnifies it; far out its host galaxy shows as the Sunrise Arc.
  // The full view stands 400 times back: the star is a pip on the Sunrise Arc (Tom, 2026-11-24).
  earendel: {
    ...FLARE, crown: 0, flare: 0.25, day: 0, rain: 0.3, bubble: 0.2, reach: 400,
    bow: { kind: 2, heading: 2.6, size: 520, col: [1, 0.38, 0.3] },
    row: 2, rsun: 200, expo: 1, hotW: 1, coolW: 0.8, loop: 0.45, prom: 0.5, dust: 0, rays: 1.15,
    hal: [0.55, 0.7, 1], streak: [0.5, 0.75, 1],
    disk: [1.5, 0.55, 0.05, 0.42], disk2: [95, 0.3, 0.3, 0.08], tex: [50, 7, 0.1, 0.4],
    wide: 'none', long: 'none', root: 155.56,
  },
  // Powehi (M87*): the first black hole imaged, 6.5 billion suns, in the galaxy Messier 87.
  // The EHT sees its ring about 17 degrees from face on; the jet leaves near the line of sight.
  // A slow, hot, thin flow: the EHT sees a thin ring, bright south.
  // roll turns the jet west, to PA about 288 degrees.
  // hot: 0 keeps Sagittarius A*'s hot-spot flares off.
  powehi: {
    ...FLARE, rope: 0, ribbon: 0, rain: 0, bubble: 0, sat: 0,
    hole: { tilt: 1.27, roll: 5.03, light: 1.0, heat: 0.85, stars: 1, riaf: 1, hot: 0, vol: { dens: 1.4, light: 1.3, reach: 9 } }, reach: 3, jet: 0.6,
    row: 29, rsun: 25800, expo: 1, hotW: 1, coolW: 1, loop: 0, prom: 0, dust: 0, rays: 0,
    hal: [1, 0.5, 0.18], streak: [1, 0.72, 0.4],
    disk: [0, 0, 0, 0], disk2: [60, 0, 0, 0], tex: [60, 5, 0, 0.35],
    wide: 'none', long: 'none', root: 65.41,
  },
  // Gargantua: a film's black hole, 100 million suns, its thin disc seen near edge on.
  // Paler, bigger, brighter and more violent than Sagittarius A* (Tom).
  gargantua: {
    ...FLARE, rope: 0, ribbon: 0, rain: 0, bubble: 0, sat: 0,
    hole: { tilt: 0.1, light: 1.8, heat: 1.35, stars: 1.3, vol: { dens: 1.9, light: 1.5 } }, reach: 2,
    row: 29, rsun: 423, expo: 1, hotW: 1, coolW: 1, loop: 0, prom: 0, dust: 0, rays: 0.8,
    hal: [1, 0.84, 0.66], streak: [1, 0.9, 0.76],
    disk: [0, 0, 0, 0], disk2: [60, 0, 0, 0], tex: [60, 5, 0, 0.35],
    wide: 'none', long: 'none', root: 69.3,
  },
};
/* ---------- a binary's stream, traced through gravity ---------- */
// A parcel of gas leaves L1 and falls in the rotating frame of the pair.
// The restricted three-body problem: two point masses, Coriolis, the spin's pull.
// Units: the separation is 1, the pair's mass is 1, the orbit's rate is 1.
// Returns 12 points in the donor's frame, in donor radii: x, y, z and the stream's width.
const paths = new WeakMap<StarBin, Vec4[]>();
export function streamPath(bin: StarBin): Vec4[] {
  if (paths.has(bin)) return paths.get(bin)!;
  const q = bin.q, md = q / (1 + q), mg = 1 / (1 + q), xd = -mg, xg = md;
  // L1: where the pulls and the spin balance on the line between the stars.
  const f: (x: number) => number = x => x - md * (x - xd) / Math.abs(x - xd) ** 3 - mg * (x - xg) / Math.abs(x - xg) ** 3;
  let lo = xd + 0.01, hi = xg - 0.01;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; }
  const acc = (x: number, y: number, vx: number, vy: number): [number, number] => {
    const r1 = Math.hypot(x - xd, y) ** 3, r2 = Math.hypot(x - xg, y) ** 3;
    return [2 * vy + x - md * (x - xd) / r1 - mg * (x - xg) / r2, -2 * vx + y - md * y / r1 - mg * y / r2];
  };
  const d: (st: number[]) => number[] = st => { const a = acc(...(st as Vec4)); return [st[2], st[3], a[0], a[1]]; };
  let s: number[] = [(lo + hi) / 2 + 0.003, 0, 0.01, 0];
  const pts: [number, number][] = [[s[0], s[1]]];
  const rdA = bin.rd / bin.a, dt = 0.0005;
  // RK4 until the parcel strikes the disc's rim.
  for (let n = 0; n < 40000 && Math.hypot(s[0] - xg, s[1]) > rdA; n++) {
    const k1 = d(s), k2 = d(s.map((v, i) => v + dt / 2 * k1[i])), k3 = d(s.map((v, i) => v + dt / 2 * k2[i])), k4 = d(s.map((v, i) => v + dt * k3[i]));
    s = s.map((v, i) => v + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    pts.push([s[0], s[1]]);
  }
  // The donor's frame: the donor at the centre, the partner on +x, the spin about +y.
  // Even steps along the path: the parcel starts slowly, so time steps would bunch at L1.
  const R3 = [[1, 0], ...pts.map(q => [(q[0] - xd) * bin.a, -q[1] * bin.a])];
  const cum = [0];
  for (let i = 1; i < R3.length; i++) cum.push(cum[i - 1] + Math.hypot(R3[i][0] - R3[i - 1][0], R3[i][1] - R3[i - 1][1]));
  const at: (u: number) => Vec3 = u => {
    const L = u * cum[cum.length - 1];
    let k = 1;
    while (k < cum.length - 1 && cum[k] < L) k++;
    const f = (L - cum[k - 1]) / Math.max(cum[k] - cum[k - 1], 1e-9);
    return [R3[k - 1][0] + (R3[k][0] - R3[k - 1][0]) * f, 0, R3[k - 1][1] + (R3[k][1] - R3[k - 1][1]) * f];
  };
  const out: Vec4[] = [];
  for (let i = 0; i < 12; i++) {
    const p = at(i / 11);
    // A broad neck at the donor, narrowing, then spreading as it meets the disc.
    out.push([...p, 0.32 - 0.15 * Math.sin(Math.PI * i / 11) + 0.06 * i / 11]);
  }
  paths.set(bin, out);
  return out;
}

// Every star weights its loops by one temperature response.
export const resp: (lt: number) => number = lt => gauss(lt, 5.95, 0.2) + 0.04 * gauss(lt, 7.0, 0.3);
// Scale bodies: diameter in km; bright bodies shine, dark ones block light.
// kind: 0 bare rock. No body beside a star: only Mercury crosses the sun.
export const BODIES: Record<string, { km: number; kind: number }> = {
  mercury: { km: 4879, kind: 0 },
  none: { km: 0, kind: 0 },
};
// A body's diameter in star units, where the star's radius is R.
export const bodySize = (star: StarSpec, body: string) => BODIES[body].km / 1000 / star.rsun;

/* ---------- a neutron star's spin ---------- */
// The magnetic axis turns about the spin axis on a cone that crosses the line of sight.
// Halfway between up and the eye: a beam rises overhead, then sweeps past the eye.
export const SPIN = norm([0.1, 0.7, 0.7]);
export const SPIN_PERIOD = 1.6;
export function magAxis(time: number): Vec3 {
  const a = 2 * Math.PI * time / SPIN_PERIOD;
  const u = norm(cross(SPIN, [0, 0, 1])), v = cross(SPIN, u);
  // The cone's half angle equals the spin axis's angle from the eye, so a beam sweeps past it.
  const off = Math.acos(SPIN[2]);
  return norm(add(scale(SPIN, Math.cos(off)), add(scale(u, Math.cos(a)), v, Math.sin(a)), Math.sin(off)));
}

/* ---------- regions ---------- */
// psi: angle round the limb from its top. beta: toward the viewer (+) or behind (-).
// theta: the bipole axis, 0 along the limb. span: half the footpoint gap.
// psi runs clockwise round the limb from the north pole; the spin axis points up.
// Every region sits in a belt 5 to 35 degrees from the equator, as on the sun.
const REGION_DEFS: { psi: number; beta: number; theta: number; span: [number, number]; len: number; hk: number; n: number; lt: number }[] = [
  // The west limb's northern belt, on the right: the wide view.
  { psi: 1.12, beta: 0.03, theta: 0.12, span: [12, 69], len: 96, hk: 1.05, n: 16, lt: 5.95 },
  { psi: 1.44, beta: -0.07, theta: -0.35, span: [21, 96], len: 84, hk: 1.15, n: 14, lt: 6.0 },
  { psi: 1.71, beta: 0.16, theta: 1.1, span: [10, 42], len: 60, hk: 0.95, n: 10, lt: 5.9 },
  { psi: 0.99, beta: -0.02, theta: 0.55, span: [15, 57], len: 75, hk: 1.0, n: 12, lt: 5.95 },
  { psi: 1.3, beta: 0.2, theta: 0.3, span: [10, 39], len: 68, hk: 0.9, n: 10, lt: 5.9 },
  // Its southern belt: the long lens.
  { psi: 1.86, beta: 0.04, theta: 0.2, span: [12, 66], len: 90, hk: 1.1, n: 16, lt: 5.95 },
  { psi: 2.0, beta: -0.06, theta: -0.3, span: [18, 90], len: 80, hk: 1.15, n: 14, lt: 6.0 },
  { psi: 2.12, beta: 0.12, theta: 0.9, span: [10, 45], len: 60, hk: 0.95, n: 10, lt: 5.9 },
  { psi: 2.06, beta: -0.25, theta: 0.5, span: [12, 50], len: 70, hk: 1.0, n: 12, lt: 5.95 },
  { psi: 1.93, beta: 0.22, theta: 0.3, span: [10, 40], len: 65, hk: 0.9, n: 10, lt: 5.9 },
  // The rest of the belts: the near disk, the far side and behind.
  { psi: 0.0, beta: 1.26, theta: 0.4, span: [12, 55], len: 70, hk: 1.0, n: 12, lt: 5.95 },
  { psi: 3.14, beta: -1.33, theta: -0.2, span: [10, 48], len: 60, hk: 1.05, n: 10, lt: 5.95 },
  { psi: -1.13, beta: -0.48, theta: 0.7, span: [12, 52], len: 66, hk: 1.0, n: 12, lt: 5.95 },
  { psi: -2.04, beta: 0.1, theta: 0.1, span: [10, 44], len: 60, hk: 0.95, n: 10, lt: 5.9 },
];
// The number of regions: the disk pass takes one uniform each.
export const NR = REGION_DEFS.length;

/* ---------- giant prominences ---------- */
// Cool plasma held high in the corona: far larger than the loops.
// len: the footprint along the limb; h: the height, both in Mm.
const PROM_DEFS: { type: 'hedge' | 'arch'; psi: number; beta: number; theta: number; len: number; h: number; n: number }[] = [
  // A hedgerow: a curtain of fine upright threads.
  { type: 'hedge', psi: 0.99, beta: 0.015, theta: 0, len: 260, h: 165, n: 80 },
  // An arch: a twisted rope that rises from behind the limb.
  { type: 'arch', psi: 1.59, beta: -0.035, theta: 0.08, len: 270, h: 205, n: 18 },
  // A tall curtain: the wall that fills the wide view's sky.
  { type: 'hedge', psi: 1.3, beta: 0.01, theta: 0, len: 140, h: 240, n: 46 },
  // The southern belt, framed by the long lens.
  { type: 'arch', psi: 1.82, beta: -0.03, theta: 0.06, len: 250, h: 220, n: 18 },
  { type: 'hedge', psi: 2.12, beta: 0.015, theta: 0, len: 200, h: 150, n: 60 },
  // The east limb, for the full star.
  { type: 'hedge', psi: -1.56, beta: 0.01, theta: 0, len: 150, h: 230, n: 46 },
  // The polar crowns, for the full star.
  { type: 'arch', psi: 2.84, beta: -0.03, theta: 0.1, len: 200, h: 160, n: 14 },
  { type: 'hedge', psi: -0.11, beta: 0.01, theta: 0, len: 180, h: 120, n: 50 },
];
// An eruption lifts the prominence off; it forms again by this time.
export const PROM_END = 46;

// A frame on the sphere: centre c, axis e along the bipole, f across it.
function basis(psi: number, beta: number, theta: number) {
  const c = sphere(psi, beta);
  const t1 = norm(cross(c, [0, 0, 1]));
  const t2 = cross(t1, c);
  const e = norm(add(scale(t1, Math.cos(theta)), t2, Math.sin(theta)));
  return { c, e, f: cross(c, e) };
}

export function makeSun(): SunState {
  const proms: Prominence[] = PROM_DEFS.map((d, pi) => ({ ...d, ...basis(d.psi, d.beta, d.theta), id: pi + 1, erupt: -1 }));
  const regions: Region[] = REGION_DEFS.map((d, ri) => {
    const { c, e, f } = basis(d.psi, d.beta, d.theta);
    const bundles: Bundle[] = [];
    for (let i = 0; i < d.n; i++) {
      const h: (k: number) => number = k => hash(ri * 97 + i, k, 3);
      bundles.push({
        id: ri * 100 + i,
        rank: h(1),
        // Nested spans: the inner loops are low, the outer loops tall.
        a: d.span[0] + (d.span[1] - d.span[0]) * Math.pow(h(2), 0.8),
        off: (h(3) - 0.5) * d.len * 0.8,
        shear: (h(4) - 0.5) * 16,
        // Loops lean outward from the region's middle, as a fan.
        tilt: (h(5) - 0.5) * 0.5 + (h(3) - 0.5) * 0.9,
        period: 24 + 22 * h(6),
        phase: h(7),
        lt: d.lt + (h(8) - 0.5) * 0.32,
        threads: 3 + Math.floor(h(9) * 4),
        tall: 0.85 + 0.55 * h(10),
        // Each bundle turns its own axis and shifts its middle.
        turn: (h(11) - 0.5) * 1.1,
        mid: (h(12) - 0.5) * 1.1,
      });
    }
    // Long loops and open fans: faint threads that climb out of the frame.
    for (let i = 0; i < 2; i++) {
      const h: (k: number) => number = k => hash(ri * 97 + i, k, 9);
      bundles.push({
        id: ri * 100 + 50 + i, rank: 0.2 + 0.7 * h(1),
        a: d.span[1] * (1.6 + 1.6 * h(2)), off: (h(3) - 0.5) * d.len, shear: (h(4) - 0.5) * 30,
        tilt: (h(5) < 0.5 ? -1 : 1) * (0.5 + 0.6 * h(9)), period: 40 + 30 * h(6), phase: h(7), lt: d.lt - 0.05,
        threads: 3, tall: 1.6 + 1.4 * h(8), faint: 0.2, turn: (h(10) - 0.5) * 1.2, mid: 0,
      });
    }
    // spot: where Activity opens this region's sunspots, 0 to 1.
    return { ...d, ri, c, e, f, bundles, lastFlare: -1e9, spot: hash(ri, 11, 5) };
  });
  return { regions, proms, flares: [] };
}

/* ---------- strands ---------- */
// One strand: footpoints A and B (unit vectors), apex height, tilt, width, light, flow phase,
// drain, twist radius, twist turns, twist phase, kind (0 loop, 1 ribbon on the surface, 2 rope).
function put(out: Float32Array, n: number, A: Vec3, h: number, B: Vec3, tilt: number, w: number, I: number, ph: number, drain: number, twR = 0, twN = 0, twP = 0, kind = 0) {
  if (n >= MAX_STRANDS || I < 1e-4) return n;
  const o = n * STRIDE;
  out[o] = A[0]; out[o + 1] = A[1]; out[o + 2] = A[2]; out[o + 3] = h;
  out[o + 4] = B[0]; out[o + 5] = B[1]; out[o + 6] = B[2]; out[o + 7] = tilt;
  out[o + 8] = w; out[o + 9] = I; out[o + 10] = ph; out[o + 11] = drain;
  out[o + 12] = twR; out[o + 13] = twN; out[o + 14] = twP; out[o + 15] = kind;
  return n + 1;
}
// A point on the surface: the region's centre, moved by e and f in Mm.
const foot = (rg: { c: Vec3; e: Vec3; f: Vec3 }, de: number, df: number) => norm(add(add(scale(rg.c, R), rg.e, de), rg.f, df));
// A foot on a bundle's own axis, turned by ang from the region's axis.
function footT(rg: { c: Vec3; e: Vec3; f: Vec3 }, ang: number, de: number, df: number) {
  const c = Math.cos(ang), s = Math.sin(ang);
  return foot(rg, de * c - df * s, de * s + df * c);
}

// The life of one ambient loop over its period: rise, shine, drain, fade.
function life(l: number) {
  const vis = sstep(0, 0.12, l) * (1 - sstep(0.84, 0.97, l));
  const drain = clamp((l - 0.56) / 0.3);
  return { vis, drain, rise: 0.8 + 0.2 * sstep(0, 0.35, l) };
}

// A flare's parts over its own clock t.
export const flareCurve: {
  sep: (t: number, rg: FlareSite) => number;
  ribbon: (t: number) => number;
  kernel: (t: number) => number;
  ropeH: (t: number, h0: number, sz?: number) => number;
  ambient: (t: number) => number;
  born: (j: number) => number;
} = {
  sep: (t, rg) => (0.12 + 0.5 * (1 - Math.exp(-t / 9))) * rg.span[1],
  ribbon: t => sstep(0, 0.1, t) * (0.3 + 0.7 * Math.exp(-t / 2.2)) * Math.exp(-t / 16) * (1 - sstep(30, 42, t)),
  kernel: t => sstep(0, 0.05, t) * Math.exp(-t / 1.5),
  // Slow and vast: the rope fills the frame over about six seconds.
  // sz: the tap site's scale; a larger site's rope climbs as fast in proportion.
  ropeH: (t, h0, sz = 1) => h0 + sz * (14 * t + 10 * t * t),
  // The region's own loops: a burst as they reconnect, gone, then back.
  ambient: t => (1 + 1.6 * Math.exp(-t / 0.45)) * (1 - 0.88 * sstep(0.4, 3, t)) + 0.88 * sstep(28, 44, t),
  // Arcade loop j forms at this time: low loops first, then higher.
  born: j => 0.45 + 0.62 * j + 0.012 * j * j,
};
export const ARCADE = 22;
// Plasma tubes that braid into the erupting rope.
const ROPE_TUBES = 3;
// The rope lies across the neutral line at a slant, so its arch shows side on.
const ROPE_TURN = 0.85;

// Light of the region's filament rope at rest: it forms again after a flare.
function ropeRest(rg: FlareSite, time: number) {
  return sstep(32, 52, time - rg.lastFlare);
}

/**
 * Writes every strand for the given clock into out.
 * @returns {number} The strand count.
 */
// The hand lights a region or prominence: lit runs from 0 to 1.
export const LIT_GAIN = 0.15;
const glow: (o: { lit?: number }) => number = o => 1 + LIT_GAIN * (o.lit || 0);
// spin: the pulsar's own clock, which an egg can speed up.
export function strands(sun: SunState, time: number, { star, activity, spin = time }: { star: string; activity: number; spin?: number }, out: Float32Array) {
  const B = STARS[star];
  let n = 0;
  const act = clamp(activity);
  for (const rg of sun.regions) {
    const fl = sun.flares.find(f => f.rg === rg);
    const amb = fl ? flareCurve.ambient(fl.t) : 1;
    for (const b of rg.bundles) {
      // Low activity leaves fewer loops alive and makes them dimmer.
      const alive = sstep(b.rank - 0.12, b.rank + 0.02, 0.3 + 0.75 * act);
      if (alive <= 0) continue;
      const per = b.period * (1.25 - 0.4 * act);
      const u = time / per + b.phase;
      const cyc = Math.floor(u), l = u - cyc;
      const L = life(l);
      if (L.vis <= 0) continue;
      // Each new cycle draws the loop with a new shape.
      const j: (k: number) => number = k => hash(b.id, cyc, k);
      const a = b.a * (0.82 + 0.36 * j(1));
      const off = b.off + (j(2) - 0.5) * 14;
      const sh = b.shear + (j(3) - 0.5) * 10;
      const tilt = b.tilt + (j(4) - 0.5) * 0.35;
      const lt = b.lt + (j(5) - 0.5) * 0.18;
      const I0 = resp(lt) * B.loop * L.vis * alive * amb * (0.55 + 0.45 * act) * (0.6 + 0.8 * j(6) * j(6)) * (b.faint || 1) * glow(rg);
      const h = a * rg.hk * b.tall * L.rise;
      for (let k = 0; k < b.threads; k++) {
        const q: (m: number) => number = m => hash(b.id * 7 + k, cyc, m + 10);
        // Threads of one bundle share their feet and part a little at the top.
        const da = (q(1) - 0.5) * 2.4, dof = (q(2) - 0.5) * 7;
        const m = b.mid * a + (j(7) - 0.5) * 8;
        const A = footT(rg, b.turn, m + a + da + (q(3) - 0.5) * 1.5, off + sh + dof);
        const Bf = footT(rg, b.turn, m - a - da + (q(4) - 0.5) * 1.5, off - sh + dof);
        const w = 0.45 + 1.1 * q(5) * q(5);
        const I = I0 * (0.3 + 0.7 * q(6)) * 0.36;
        n = put(out, n, A, h * (0.97 + 0.06 * q(7)), Bf, tilt + (q(8) - 0.5) * 0.14, w, I, q(9) * 7, L.drain);
      }
    }
    // The filament: a low twisted rope along the region's neutral line.
    const rest = fl ? 0 : ropeRest(rg, time);
    if (rest > 0) {
      const h0 = rg.span[1] * 0.42;
      const A = footT(rg, ROPE_TURN, 0, -rg.len * 0.55), Bf = footT(rg, ROPE_TURN, 0, rg.len * 0.55);
      for (let k = 0; k < 5; k++) n = put(out, n, A, h0, Bf, 0, 1.3, B.rope * 0.07 * rest, k, 0, 2.5, 1.3, k * 1.2566 + time * 0.05, 2);
    }
  }
  for (const p of sun.proms) n = promStrands(p, B, time, out, n);
  if (B.field) n = fieldStrands(spin, B, out, n);
  for (const fl of sun.flares) n = flareStrands(fl, B, out, n);
  return n;
}

// Dipole field lines: each leaves near one magnetic pole and returns near the other.
// Closed shells nest round the star; the outer ones reach the edge of the frame.
const FIELD_N = 56;
function fieldStrands(time: number, B: StarSpec, out: Float32Array, n: number) {
  const m = magAxis(time);
  const u = norm(cross(m, [0.3, 0.2, 0.93])), v = cross(m, u);
  for (let i = 0; i < FIELD_N; i++) {
    const q: (k: number) => number = k => hash(i, k, 41);
    const ph = (i / FIELD_N) * 2 * Math.PI + q(1) * 0.25;
    // Three shells: low and bright, middle, and tall and faint.
    // A twisted field stands taller, so its loops rise clear of the limb.
    const shell = i % 3;
    const th = (B.twist ? [0.6, 0.45, 0.35] : [0.95, 0.7, 0.5])[shell] + 0.12 * (q(2) - 0.5);
    const ring = add(scale(u, Math.cos(ph)), v, Math.sin(ph));
    const A = norm(add(scale(m, Math.cos(th)), ring, Math.sin(th)));
    // A twisted field: each line's far foot turns round the axis.
    const ringB = B.twist ? add(scale(u, Math.cos(ph + B.twist)), v, Math.sin(ph + B.twist)) : ring;
    const Bf = norm(add(scale(m, -Math.cos(th)), ringB, Math.sin(th)));
    // A dipole line from colatitude th rises to R over sin squared.
    const h = R * (1 / Math.sin(th) ** 2 - 1);
    const I = B.field * [0.16, 0.11, 0.07][shell] * (0.5 + 0.5 * q(4));
    n = put(out, n, A, h, Bf, 0, 0.8 + q(3), I, q(5) * 7, 0);
  }
  return n;
}

// The prominence's growth, light and kind over its eruption clock.
export function promPhase(p: Prominence) {
  const t = p.erupt;
  if (t < 0) return { grow: 0, fade: 1, kind: 3 };
  // It lifts with growing speed, fades as it leaves, then forms again.
  if (t < 17) return { grow: 0.05 * t + 0.012 * t * t, fade: 1 - sstep(10, 17, t), kind: p.type === 'arch' ? 4 : 3 };
  return { grow: 0, fade: sstep(24, PROM_END - 2, t), kind: 3 };
}

function promStrands(p: Prominence, B: StarSpec, time: number, out: Float32Array, n: number) {
  const { grow, fade, kind } = promPhase(p);
  if (fade <= 0.002) return n;
  const I0 = B.prom * fade * glow(p);
  const fp = (de: number, df: number) => foot(p, de, df);
  for (let i = 0; i < p.n; i++) {
    const q: (m: number) => number = m => hash(p.id * 131 + i, m, 5);
    if (p.type === 'hedge') {
      const u = (i / (p.n - 1) - 0.5) * p.len + (q(1) - 0.5) * 4;
      const prof = Math.pow(Math.max(0, 1 - (2 * u / p.len) ** 2), 0.6);
      if (prof <= 0.02) continue;
      const hgt = p.h * prof * (0.55 + 0.45 * q(2)) * (1 + 0.07 * Math.sin(time * 0.06 + i * 1.7)) * (1 + grow * (0.6 + 0.8 * q(3)));
      const half = 1.2 + 2.5 * q(4);
      const lean = (q(5) - 0.5) * 0.25 + grow * 0.15 * Math.sign(u);
      n = put(out, n, fp(u, -half), hgt, fp(u, half), lean, 0.7 + 1.6 * q(6) ** 2,
        I0 * (0.35 + 0.65 * q(7)) * 0.3 * Math.sqrt(prof), q(12) * 7, 0,
        1.5 + 3 * q(8), 1 + 2 * q(9), q(11) * 6.28 + time * 0.05 * (q(10) - 0.5), kind);
    } else {
      const A = fp(p.len / 2 + (q(1) - 0.5) * 24, (q(2) - 0.5) * 20);
      const Bf = fp(-p.len / 2 + (q(3) - 0.5) * 24, (q(4) - 0.5) * 20);
      const hgt = p.h * (0.85 + 0.3 * q(5)) * (1 + 0.04 * Math.sin(time * 0.05 + i)) * (1 + grow);
      n = put(out, n, A, hgt, Bf, 0.15 + (q(9) - 0.5) * 0.2, 1.2 + 3 * q(10) ** 2,
        I0 * (0.4 + 0.6 * q(11)) * 0.22, q(12) * 7, 0,
        (6 + 16 * q(6)) * (1 + grow * 1.5), 1.2 + 0.8 * q(7), q(8) * 6.28 + time * 0.025, kind);
    }
  }
  return n;
}

/* ---------- prominence eruptions ---------- */
export function startEruption(p: Prominence) { p.erupt = 0; }
export function stepProms(sun: SunState, dt: number) {
  for (const p of sun.proms) if (p.erupt >= 0) { p.erupt += dt; if (p.erupt >= PROM_END) p.erupt = -1; }
}
// The point a prominence shows to a tap: part way up its body.
export const promApex: (p: Prominence) => Vec3 = p => scale(p.c, R + p.h * 0.6);

function flareStrands(fl: Flare, B: StarSpec, out: Float32Array, n: number) {
  const { rg, t } = fl;
  const C = flareCurve;
  const sep = C.sep(t, rg);
  const len = rg.len * 0.9;
  // Two ribbons, one each side of the neutral line, parting as the flare runs.
  // Face-on, the ribbons stand against the bright disk, so they burn harder (Tom, 2026-11-24).
  const face = fl.face || 0;
  // A larger tap site is a larger flare: it burns brighter too.
  // The star's field sets how hard it burns.
  const big = Math.sqrt(rg.sz || 1) * B.flare;
  const rib = C.ribbon(t) * B.ribbon * fl.k * big * (1 + 2.5 * face);
  if (rib > 0.001) {
    for (const s of [-1, 1]) {
      // Each ribbon is a J: it runs along the neutral line and hooks in round the rope's foot.
      // The two hooks curl at opposite ends, as in real two-ribbon flares.
      // Each ribbon wanders at its own rate, starts at its own point and parts by its own amount.
      const fq = 5 + 4 * hash(fl.seed, s + 3, 23), ph = hash(fl.seed, s + 3, 17) * 6.3;
      const st0 = -len / 2 + len * 0.3 * hash(fl.seed, s + 3, 29), gap = sep * (0.8 + 0.4 * hash(fl.seed, s + 3, 37));
      const pt = (u: number, k: number): [number, number] => {
        const m = (Math.sin(u * fq + ph) + 0.5 * Math.sin(u * fq * 2.3 + ph * 1.7)) * 0.4 * gap * (1.1 - u);
        if (u < 0.74) return [s * (gap + 3 * k + m), s * (st0 + u / 0.74 * (len / 2 - st0))];
        // The hook: an arc of 160 degrees round a point inside the ribbon's end.
        const a = (u - 0.74) / 0.26 * 2.8, rr = 0.6 * gap + 2 * k;
        return [s * (0.4 * gap + rr * Math.cos(a) + m), s * (len / 2 + rr * Math.sin(a))];
      };
      // A bright core of short knotted pieces, and a dimmer ragged edge with no hook.
      for (let k = 0; k < 2; k++) {
        const N = k === 0 ? 7 : 4, end = k === 0 ? 1 : 0.7;
        for (let i = 0; i < N; i++) {
          const u0 = i / N * end, u1 = (i + 1.08) / N * end;
          const P0 = pt(u0, k), P1 = pt(Math.min(u1, end), k);
          // Bright knots and dim stretches, so no piece runs as an even line.
          const knot = 0.25 + 1.3 * Math.pow(hash(fl.seed, i + 11 * k, s + 21), 1.6);
          n = put(out, n, foot(rg, P0[0], P0[1]), 0.9, foot(rg, P1[0], P1[1]), 0, (4.5 + 3.5 * k) * (0.6 + 0.9 * hash(fl.seed, i, s + 31)),
            rib * (k === 0 ? 1.15 : 0.5) * knot, hash(fl.seed, i + k, s + 9) * 7, 0, 2 + 3 * hash(fl.seed, i, s + 41), 0, s * 1.5708, 7);
        }
      }
    }
  }
  // The rope lifts off with growing speed and leaves the frame.
  const h0 = rg.span[1] * 0.42;
  const sz = rg.sz || 1;
  const hr = C.ropeH(t, h0, sz);
  // It fades as it climbs, before its legs stretch into long straight lines.
  const ropeI = B.rope * (0.5 + 1.6 * Math.exp(-t / 1.5)) * sstep(0, 0.15, t) * (1 - sstep(100 * sz, 260 * sz, hr)) * fl.k * big;
  if (ropeI > 0.002) {
    // The rope is a few plasma tubes that braid round one axis and part as it lifts.
    const lift = hr - h0;
    const tube = 7 + 0.1 * lift, fray = sstep(20, 160, lift);
    const turn = rg.ropeTurn ?? ROPE_TURN;
    for (let k = 0; k < ROPE_TUBES; k++) {
      const q: (m: number) => number = m => hash(fl.seed * 17 + k, m, 91);
      const A = footT(rg, turn, (q(3) - 0.5) * 8, -rg.len * (0.5 + 0.1 * q(4)));
      const Bf = footT(rg, turn, (q(5) - 0.5) * 8, rg.len * (0.5 + 0.1 * q(6)));
      const I = ropeI * 0.5 * (0.7 + 0.6 * q(7)) * (1 - 0.4 * fray);
      const twR = tube * (0.4 + 0.5 * fray);
      n = put(out, n, A, hr * (0.94 + 0.12 * q(9)), Bf, (q(10) - 0.5) * 0.2, tube * (0.5 + 0.2 * q(11)), I, q(12) * 7 + k, 0, twR, 1.1 + 0.5 * q(13), k * 2.094 + q(14) + t * 0.35, 6);
    }
  }
  // The arcade: loops snap in over the ribbons, each born hot, then cooling.
  for (let j = 0; j < ARCADE; j++) {
    const tj = C.born(j);
    const tau = t - tj;
    if (tau <= 0) break;
    const q: (m: number) => number = m => hash(fl.seed * 31 + j, m, 77);
    const a = C.sep(tj, rg) * (0.95 + 0.15 * q(1));
    const lt = Math.log10(0.9e6 + 21e6 * Math.exp(-tau / 1.6));
    const em = sstep(0, 0.25, tau) * Math.exp(-tau / 30) * (1 - sstep(30, 40, tau));
    // Every band sees the snap; then each sees the loop at its own temperature.
    // A newborn loop glows hot and broad, as in 131 A, before it cools into a sharp 171 A loop.
    const hot = clamp((lt - 6.3) / 0.8);
    const I = (resp(lt) + 0.9 * hot + 1.2 * Math.exp(-tau / 0.45)) * em * 0.6 * fl.k * big * (1 + 1.5 * face);
    if (I < 0.003) continue;
    const off = (q(2) - 0.5) * len;
    // An arcade loop is one plasma tube; each has its own width, lean and shear.
    const tube = (3.5 + 0.12 * a) * (0.6 + 0.8 * q(15)) * (1 + 0.8 * hot);
    // Early loops lie sheared along the neutral line; later ones stand square to it.
    const sh = (q(16) - 0.5) * 36 * Math.exp(-j / 7);
    const A = foot(rg, a, off + sh), Bf = foot(rg, -a, off - sh);
    n = put(out, n, A, (a * 1.2 + 3) * (0.9 + 0.2 * q(5)), Bf, (q(11) - 0.5) * 0.5, tube, I * 0.5 * (0.6 + 0.8 * q(8)), q(14) * 7, clamp((tau - 12 - 8 * q(10)) / 13), 0, 0, 0, 5);
  }
  return n;
}

/* ---------- flares ---------- */
// A flare site where the hand taps the disk (Tom, 2026-11-24).
// It carries what a flare needs from a region: its frame, span and length.
// c is the tapped point in the star's frame; the bipole runs east to west.
// view: the direction to the eye in the star's frame; the arcade then faces the eye.
// sz: the site's scale; a tap at a far view makes a larger flare, so it reads there.
export function makeSite(c: Vec3, view: Vec3 | null = null, sz = 1): FlareSite {
  // Loops lie across e; with e square to the eye, they stand side-on at the limb.
  let e = view ? cross(view, c) : cross([0, 1, 0], c);
  if (Math.hypot(e[0], e[1], e[2]) < 0.05) e = cross([0, 1, 0], c);
  if (Math.hypot(e[0], e[1], e[2]) < 1e-3) e = [1, 0, 0];
  e = norm(e);
  // A tap's flare is large, so its arcade reads at the wide view: up to about 85 Mm tall at sz 1.
  // Its rope turns nearly square to the eye too, so it lifts as an arch, not as lines.
  return { c, e, f: cross(c, e), span: [20 * sz, 110 * sz], len: 140 * sz, sz, hk: 1, lastFlare: -1e9, site: true, ropeTurn: view ? 1.35 : ROPE_TURN };
}
// The flare's pace: slower on every star, and slower still on a large one.
// The sun runs at 0.75; a supergiant takes about four times as long.
export const flarePace: (B: StarSpec) => number = B => 0.75 / clamp(Math.pow(B.rsun, 0.18), 0.8, 3.5);
export function startFlare(sun: SunState, rg: FlareSite, time: number, k = 1): Flare | null {
  // A new flare never cuts a running one short; at the limit the tap does nothing.
  if (sun.flares.length >= MAX_FLARES) return null;
  const fl: Flare = { rg, t: 0, k, seed: Math.floor(Math.random() * 1e6) };
  sun.flares.push(fl);
  rg.lastFlare = time;
  return fl;
}
export function stepFlares(sun: SunState, dt: number) {
  for (const f of sun.flares) f.t += dt;
  sun.flares = sun.flares.filter(f => f.t < FLARE_END);
}

/**
 * Uniforms for the disk pass and the detector, per flare, in the sun frame.
 * bubble: centre height, radius, light.
 * kernel: the saturating core, at a point just above the surface.
 */
export function flareView(fl: Flare, star: string): { c: Vec3; bubble: Vec3; kernel: [number, number] } {
  const B = STARS[star], C = flareCurve, rg = fl.rg, t = fl.t;
  const h0 = rg.span[1] * 0.42;
  const hr = C.ropeH(t, h0, rg.sz || 1);
  return {
    c: rg.c,
    bubble: [0.75 * hr, 0.6 * hr + 14, B.bubble * sstep(0.2, 0.9, t) * Math.exp(-t / 4) * fl.k * B.flare],
    kernel: [rg.span[1] * 0.25, C.kernel(t) * B.sat * fl.k * B.flare],
  };
}
