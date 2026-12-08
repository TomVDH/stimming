// Camera cuts: each world's fixed shots, picked under Dev or stepped with C.
// A cut places the eye in the world's own frame: its axis, and a reference body.
import type { WorldId } from '../world/bodies.ts';

type V3 = [number, number, number];
// A place round the world: [azimuth, elevation, distance].
// Azimuth runs round the axis from the reference body, in degrees.
// 90 is over the dusk line, -90 over dawn, 180 behind the world.
// Elevation is over the equator plane, in degrees, north positive.
// Distance is from the centre, in the world's radii.
export type Spot = [number, number, number];

export type Cut = {
  id: string;
  label: string;
  // The reference body: 'sun' or a world in the scene.
  ref?: 'sun' | WorldId;
  eye: Spot;
  // The aim: a spot, 'ref' for the reference body, or the world's centre.
  at?: Spot | 'ref';
  // The vertical field of view, in degrees.
  lens: number;
  // Moves the aim right and up, in half-widths and half-heights.
  across?: number;
  up?: number;
  // On a locked moon: the spot that taking the cut turns to noon.
  // [latitude, east longitude] in degrees; the moon's clock runs ahead (main.ts).
  noon?: [number, number];
  // The near clip plane, in world radii, for an eye among small things.
  near?: number;
  // Shows the ice blocks round the eye (ringfield.ts).
  field?: true;
  // The eye's height over the ring layer, on the Sun's side, in metres.
  lift?: number;
  // The world's south pole stands up in the frame.
  flip?: true;
};

// A probe cut holds the world's intro photo: First light, held (firstlight.ts).
// FIRST gives its probe, band and pose, so it has no eye of its own.
export type ProbeCut = { id: string; label: string; probe: true };

// At least two cuts per world, after famous photographs.
export const CUTS: Partial<Record<WorldId, (Cut | ProbeCut)[]>> = {
  mercury: [
    // MESSENGER, 2008: the first fly-by, the dawn side in relief.
    { id: 'messenger', label: 'MESSENGER', eye: [-35, 10, 5.6], lens: 28 },
    // Toward the pole the Sun only grazes; crater floors there hold ice.
    { id: 'pole', label: 'Toward the pole', eye: [-30, 35, 2.6], at: [-80, 66, 1], lens: 24 },
  ],
  venus: [
    // Mariner 10, 1974: the first close look at the cloud deck, nearly full.
    { id: 'mariner', label: 'Mariner 10', eye: [25, 8, 6], lens: 26 },
    // Far behind it, the Sun just hidden: its air lights a ring all round.
    { id: 'crescent', label: 'Ring of light', eye: [179.4, 0.3, 30], lens: 6 },
  ],
  mars: [
    // Viking 1, 1976: the full disc on the way in, the Sun behind the camera.
    { id: 'approach', label: 'Viking approach', eye: [10, 5, 6.2], lens: 26 },
    // Long shadows on the dawn line: volcanoes and canyons in relief.
    { id: 'dawn', label: 'Dawn line', eye: [-75, 10, 2.4], at: [-90, 5, 1], lens: 22 },
  ],
  earth: [
    // Apollo 17, 7 December 1972 (AS17-148-22727): the intro's photo, held.
    { id: 'probe', label: 'Apollo 17', probe: true },
    // Apollo 17, 1972: the full disc, the Sun behind the camera.
    { id: 'marble', label: 'Blue Marble', eye: [0, -15, 5.6], lens: 30 },
    // A thin day crescent; the city lights fill the night side.
    { id: 'crescent', label: 'Night crescent', eye: [155, 8, 4], lens: 44 },
  ],
  moon: [
    // Long shadows on the dawn line.
    { id: 'terminator', label: 'Terminator', eye: [-75, 10, 2.4], at: [-90, 5, 1], lens: 22 },
    // Apollo 8, 1968: Earth over the limb, from 110 km up.
    { id: 'earthrise', label: 'Earthrise', ref: 'earth', eye: [108, 0, 1.063], at: 'ref', lens: 8, up: -0.3 },
  ],
  titan: [
    // Cassini, 2012: Titan before Saturn, the rings edge on behind it.
    { id: 'before', label: 'Before Saturn', ref: 'saturn', eye: [180, 0.8, 40], lens: 10 },
    // After Cassini's portraits: the full haze disc, the Sun behind the camera.
    { id: 'portrait', label: 'Cassini portrait', eye: [15, 10, 5.5], lens: 26 },
    // Cassini, 2014: the Sun's glint on Kraken Mare, at high phase, in the near infrared.
    // From behind the north pole, the glint falls at 71 degrees north on the Sun's meridian.
    // The elevation holds for Titan's season here: the Sun 4.7 degrees south.
    // The aim is the glint spot; the long lens fills the frame with the sea.
    // Taking the cut turns Titan till Kraken Mare's spot reaches noon.
    { id: 'glint', label: 'Sun glint', ref: 'sun', eye: [180, 44.47, 5], at: [0, 71, 1], lens: 12, noon: [71, 55] },
  ],
  phobos: [
    // Mars's frame holds Phobos's faces: azimuth is east longitude, 0 faces Mars.
    // HiRISE, 2008: from Mars's side, Stickney toward the limb.
    // The Sun stands over the leading apex, so Stickney's walls cast shade.
    { id: 'hirise', label: 'HiRISE', ref: 'mars', eye: [-25, 8, 7], lens: 22, noon: [0, -90] },
    // The far face before Mars's lit disc, the Sun behind the camera.
    { id: 'before', label: 'Before Mars', ref: 'mars', eye: [180, 4, 5], lens: 34, noon: [0, 155] },
  ],
  io: [
    // Jupiter's frame holds Io's faces: azimuth is east longitude, 0 faces Jupiter.
    // Galileo, 3 July 1999 (PIA02308): the disc at 0.3° N, 137.5° W, the Sun behind the camera.
    { id: 'portrait', label: 'Galileo portrait', ref: 'jupiter', eye: [-137.5, 0.3, 7], lens: 24, noon: [0.3, -137.5] },
    // Voyager 1, 1979: Io small before Jupiter's clouds.
    // The Sun stands near the camera, so both faces are lit.
    { id: 'before', label: 'Before Jupiter', ref: 'jupiter', eye: [180, 2, 60], lens: 14, noon: [0, 165] },
  ],
  europa: [
    // Jupiter's frame holds Europa's faces: azimuth is east longitude, 0 faces Jupiter.
    // Galileo, 7 September 1996 (PIA00502): the trailing face, 270° W, the Sun behind the camera.
    { id: 'portrait', label: 'Galileo portrait', ref: 'jupiter', eye: [90, 0, 7], lens: 24, noon: [0, 90] },
    // Voyager 2, 1979: Europa small before Jupiter's clouds.
    { id: 'before', label: 'Before Jupiter', ref: 'jupiter', eye: [180, 2, 60], lens: 14, noon: [0, 165] },
  ],
  ganymede: [
    // Jupiter's frame holds Ganymede's faces: azimuth is east longitude, 0 faces Jupiter.
    // Galileo, June 1996 (PIA00716): dark Galileo Regio upper right, about 170° W by eye, the Sun behind the camera.
    { id: 'portrait', label: 'Galileo portrait', ref: 'jupiter', eye: [-170, 15, 10], lens: 24, noon: [15, -170] },
    // Voyager, 1979: Ganymede small before Jupiter's clouds.
    { id: 'before', label: 'Before Jupiter', ref: 'jupiter', eye: [180, 2, 60], lens: 14, noon: [0, 165] },
  ],
  callisto: [
    // Jupiter's frame holds Callisto's faces: azimuth is east longitude, 0 faces Jupiter.
    // Voyager 2, 7 July 1979 (PIA00457): centred on 11° N, 171° W, the Sun behind the camera.
    { id: 'portrait', label: 'Voyager portrait', ref: 'jupiter', eye: [-171, 11, 10], lens: 24, noon: [11, -171] },
    // Voyager 1, 1979: Callisto small before Jupiter's clouds.
    { id: 'before', label: 'Before Jupiter', ref: 'jupiter', eye: [180, 2, 60], lens: 14, noon: [0, 165] },
  ],
  rhea: [
    // Saturn's frame holds Rhea's faces: azimuth is east longitude, 0 faces Saturn.
    // Cassini, 2013 (PIA17155): the disc near full, the Sun behind the camera.
    { id: 'portrait', label: 'Cassini portrait', ref: 'saturn', eye: [180, 5, 9], lens: 24, noon: [5, 180] },
    // Cassini: Rhea small before Saturn, the rings edge on behind it.
    { id: 'before', label: 'Before Saturn', ref: 'saturn', eye: [180, 0.8, 90], lens: 12, noon: [0, 165] },
  ],
  dione: [
    // Saturn's frame holds Dione's faces: azimuth is east longitude, 0 faces Saturn.
    // Cassini, 2010 (PIA12729): the trailing face, 270° W, the ice cliffs lit, the Sun behind the camera.
    { id: 'portrait', label: 'Cassini portrait', ref: 'saturn', eye: [90, 0, 9], lens: 24, noon: [0, 90] },
    // Cassini: Dione small before Saturn, the rings edge on behind it.
    { id: 'before', label: 'Before Saturn', ref: 'saturn', eye: [180, 0.8, 90], lens: 12, noon: [0, 165] },
  ],
  enceladus: [
    // Saturn's frame holds Enceladus's faces: azimuth is east longitude, 0 faces Saturn.
    // Cassini, 2005: the south pole's jets backlit, the Sun behind the moon.
    // The eye stands north of the ring plane, so the rings' edge-on line passes over the moon, clear of the jets.
    { id: 'plumes', label: 'Backlit plumes', ref: 'saturn', eye: [180, 14, 13], lens: 34, noon: [0, 0] },
    // Cassini: Enceladus small before Saturn, the rings edge on behind it.
    { id: 'before', label: 'Before Saturn', ref: 'saturn', eye: [180, 0.8, 120], lens: 12, noon: [0, 165] },
  ],
  charon: [
    // Pluto's frame holds Charon's faces: azimuth is east longitude, 0 faces Pluto.
    // New Horizons, July 2015: the Pluto-facing side, the Sun behind the camera.
    { id: 'portrait', label: 'New Horizons portrait', ref: 'pluto', eye: [-50, 10, 9], lens: 24, noon: [10, -50] },
    // New Horizons: Charon small beside Pluto, the pair in one frame.
    { id: 'before', label: 'Beside Pluto', ref: 'pluto', eye: [180, 5, 30], lens: 14, noon: [0, 165] },
  ],
  mimas: [
    // Saturn's frame holds Mimas's faces: azimuth is east longitude, 0 faces Saturn. Herschel stands near 112° W, 248° E.
    // Cassini, 2010 (PIA12570): Herschel near the limb, the Sun behind the camera.
    { id: 'portrait', label: 'Cassini portrait', ref: 'saturn', eye: [215, 0, 9], lens: 24, noon: [0, 215] },
    // Cassini: Mimas small before Saturn, the rings edge on behind it.
    { id: 'before', label: 'Before Saturn', ref: 'saturn', eye: [180, 0.8, 70], lens: 12, noon: [0, 165] },
  ],
  triton: [
    // Neptune's frame holds Triton's faces: azimuth is east longitude, 0 faces Neptune.
    // Voyager 2, August 1989 (PIA00317): the south, its pink cap high, the Sun behind the camera.
    { id: 'portrait', label: 'Voyager portrait', ref: 'neptune', eye: [0, -40, 7], lens: 24, noon: [-40, 0] },
    // Voyager 2, 1989: Triton a thin crescent below Neptune's crescent.
    { id: 'before', label: 'Before Neptune', ref: 'neptune', eye: [180, 2, 60], lens: 14, noon: [0, 165] },
  ],
  jupiter: [
    // Voyager 1, 9 January 1979 (PIA01509): the intro's photo, held.
    { id: 'probe', label: 'Voyager 1', probe: true },
    // Cassini, 2000: the full disc in daylight, the Sun behind the camera.
    { id: 'portrait', label: 'Cassini portrait', eye: [15, 0, 6], lens: 26 },
    // Juno, 2017: over the south pole, the terminator across the frame.
    { id: 'pole', label: 'Juno south pole', eye: [-40, -75, 3], lens: 46 },
  ],
  saturn: [
    // Cassini, 2013: in Saturn's shadow, the rings lit from behind.
    { id: 'eclipse', label: 'Eclipse', eye: [180, 4.7, 10], lens: 30 },
    // High over the lit face: the planet's shadow across the rings.
    { id: 'shadow', label: 'Ring shadow', eye: [100, -45, 8], lens: 32 },
    // In the A ring's middle, among its ice blocks, Saturn over them.
    // The distance is ringfield.ts FIELD_AT.
    { id: 'inside', label: 'Inside the A ring', eye: [-50, 0, 2.15], lens: 70, near: 1e-4, field: true },
    // Just over the A ring's lit face: the blocks below, the layer to the horizon.
    // The Sun is south of the rings, so the south stands up.
    { id: 'over', label: 'Over the A ring', eye: [-50, 0, 2.15], lens: 50, near: 1e-4, field: true, lift: 15, flip: true },
    // Cassini, 16 January 2017 (PIA21056): Daphnis in the Keeler gap, its waves on the edges.
    // 28,000 km off, 35 degrees over the lit face; a 1 degree field, three times the narrow-angle camera's.
    { id: 'daphnis', label: 'Daphnis', eye: [-53.9382, -5.9697, 2.562215], at: [-60, 0, 2.264983], lens: 1, flip: true },
  ],
  uranus: [
    // High over the summer pole: the bright cap in the middle of the disc.
    { id: 'pole', label: 'Pole on', eye: [0, 70, 6], lens: 26 },
    // Voyager 2, 1986: the crescent on the way out.
    { id: 'crescent', label: 'Departing crescent', eye: [160, 10, 5], lens: 36 },
  ],
  neptune: [
    // Voyager 2, 1989: the disc on the way in, from over the dark spot's latitude.
    { id: 'voyager', label: 'Voyager 2', eye: [20, -22, 6], lens: 26 },
    // Voyager 2's last look: a thin crescent from below the south.
    { id: 'farewell', label: 'Farewell crescent', eye: [155, -30, 9], lens: 24 },
  ],
  pluto: [
    // New Horizons, 2015: the lit disc on the way in, from the north.
    { id: 'approach', label: 'New Horizons', eye: [-20, 25, 5.5], lens: 28 },
    // New Horizons looking back: a thin crescent, the Sun behind Pluto.
    { id: 'lookback', label: 'Looking back', eye: [165, 5, 6], lens: 30 },
  ],
  kelt9b: [
    // The hot face head on, KELT-9 behind the camera.
    { id: 'day', label: 'Day side', eye: [10, 12, 4.2], lens: 32 },
    // Behind the world: its glowing night side against its star's disc.
    { id: 'eclipse', label: 'Before its star', eye: [180, 6, 14], lens: 44 },
  ],
  tres2b: [
    // The day side head on: its faint red heat, TrES-2 behind the camera.
    { id: 'day', label: 'Day side', eye: [10, 12, 4.2], lens: 32 },
    // Behind it, 6.4 degrees off its star, as its orbit's tilt to Earth: it grazes the star's edge.
    { id: 'graze', label: 'Grazing its star', eye: [180, 6.43, 14], lens: 44 },
  ],
  ltt9779b: [
    // The bright day side head on, LTT 9779 behind the camera.
    { id: 'day', label: 'Day side', eye: [10, 12, 4.2], lens: 32 },
    // Near its star's line: a bright crescent beside the star's wide disc.
    { id: 'crescent', label: 'Crescent by its star', eye: [150, 8, 5], lens: 36 },
  ],
  wasp12b: [
    // The hot day side head on, WASP-12 behind the camera.
    { id: 'day', label: 'Day side', eye: [10, 12, 4.2], lens: 32 },
    // Side on: the egg's long axis across the frame, WASP-12 off to the left.
    { id: 'side', label: 'Side on to its star', eye: [95, 6, 4.6], lens: 36 },
  ],
};

const DEG = Math.PI / 180;
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// The world's frame: r toward the reference body in the equator plane, d toward dusk.
export function frameOf(axis: V3, ref: V3): { n: V3; r: V3; d: V3 } {
  const n = unit(axis), k = dot(ref, n);
  let r: V3 = [ref[0] - k * n[0], ref[1] - k * n[1], ref[2] - k * n[2]];
  // A reference on the axis leaves no azimuth: any side will do.
  if (Math.hypot(...r) < 1e-6) r = Math.abs(n[0]) < 0.9 ? cross(n, [1, 0, 0]) : cross(n, [0, 0, 1]);
  r = unit(r);
  // A turn about n carries noon toward dusk: n x r.
  return { n, r, d: cross(n, r) };
}

// A spot as a point in the scene, the world at the origin.
export function spotAt(f: { n: V3; r: V3; d: V3 }, [az, el, dist]: Spot): V3 {
  const ca = Math.cos(az * DEG), sa = Math.sin(az * DEG), ce = Math.cos(el * DEG), se = Math.sin(el * DEG);
  return [0, 1, 2].map(i => dist * (ce * (ca * f.r[i] + sa * f.d[i]) + se * f.n[i])) as V3;
}

// The cut's eye and aim in the scene.
// axis: the world's axis; ref: the reference body's direction; refAt: its place, for 'ref'.
export function poseOf(cut: Cut, axis: V3, ref: V3, refAt: V3 = [0, 0, 0]): { eye: V3; at: V3 } {
  const f = frameOf(axis, unit(ref));
  const at = cut.at === 'ref' ? refAt : cut.at ? spotAt(f, cut.at) : [0, 0, 0] as V3;
  return { eye: spotAt(f, cut.eye), at };
}
