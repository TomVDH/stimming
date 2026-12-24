// Night catapult: the camera cuts.
// Some frames show the jet, more show the ship.
// Each cut is a locked-off frame: a fixed eye, a long hold, a slow push in.
// Ship space: metres, the bow toward +x, starboard toward +z; the jet starts at x 80, z 1.5.

/** follow: the share of the jet's travel that the look point takes. push: metres a second toward the look point. */
// key: the gain on the moon and the sky for this frame, as a longer exposure gives.
export type Cut = { name: string, eye: [number, number, number], look: [number, number, number], fov: number, follow: number, push: number, key?: number };
export type View = { x: number, y: number, z: number, lx: number, ly: number, lz: number, fov: number, key: number };
export type Beat = { phase: 'wait' | 'shot' | 'gap', t: number, holding: boolean, x: number, y: number };

export const CUTS: Record<string, Cut> = {
  side: { name: 'Side, low', eye: [62, 2.2, 18], look: [82, 2.4, 0], fov: 55, follow: 0, push: 0.04 },
  nozzles: { name: 'Nozzles, long lens', eye: [60, 2.1, -16], look: [71.6, 2.2, 1.5], fov: 20, follow: 0, push: 0.05 },
  nose: { name: 'Head on, long lens', eye: [150, 1.95, 2.1], look: [90, 2.7, 1.5], fov: 12, follow: 0, push: 0 },
  cockpit: { name: 'Cockpit', eye: [93, 3.9, 10.5], look: [84.5, 3.3, 1.5], fov: 28, follow: 0, push: 0.03 },
  // The eye stands a little to starboard, so the sway does not roll the frame.
  top: { name: 'Straight down', eye: [86, 78, 8], look: [86, 0, 1.5], fov: 22, follow: 0, push: 0.25 },
  island: { name: 'From the island', eye: [-26, 27, 30], look: [100, 2, 1.5], fov: 14, follow: 0.6, push: 0, key: 2 },
  // The ship's frames. The sea stands about 17.6 m under the deck.
  // The moon stands off the port bow, so the far frames look at the port side.
  abeam: { name: 'The ship, abeam', eye: [20, -12, -520], look: [-5, 8, 0], fov: 24, follow: 0, push: 0.6, key: 6 },
  bow: { name: 'The bow, from the sea', eye: [262, -14.5, -34], look: [150, 6, 0], fov: 30, follow: 0, push: 0.25, key: 6 },
  tower: { name: 'The island, from the deck', eye: [2, 2.6, 4], look: [-42, 27, 26], fov: 38, follow: 0, push: 0.05, key: 4 },
  quarter: { name: 'The stern quarter', eye: [-430, 4, -150], look: [-40, 14, -5], fov: 20, follow: 0, push: 0.5, key: 6 },
  high: { name: 'The ship, from high', eye: [40, 210, -230], look: [-8, 0, 0], fov: 44, follow: 0, push: 0.4, key: 5 },
  pass: { name: 'The pass', eye: [126, 2.4, 9.5], look: [84, 3, 1.5], fov: 40, follow: 1, push: 0 },
};

// With the jet at rest the cuts turn in this order; each holds for its seconds.
const REST: [keyof typeof CUTS, number][] = [['side', 12], ['abeam', 11], ['tower', 9], ['nose', 10], ['bow', 11], ['top', 8],
  ['quarter', 11], ['cockpit', 8], ['high', 11], ['island', 10]];
// A long hold on the engines moves from the nozzles to the head-on frame.
const HOLD_NOSE = 3.5;
// The shot: head on, then the pass, then the long frame from the island.
const SHOT_PASS = 1.5, SHOT_FAR = 4.5;

export function makeCuts() {
  let key = 'side', since = 0, rest = 0, restT = 0, held = 0, wasRest = true;
  // Returns true when the frame changes to a new cut.
  function pick(b: Beat, dt: number) {
    let want = key;
    const resting = b.phase === 'wait' && !b.holding;
    if (b.phase === 'shot') want = b.t < SHOT_PASS ? 'nose' : b.t < SHOT_FAR ? 'pass' : 'island';
    else if (b.phase === 'gap') want = 'top';
    else if (b.holding) { held += dt; want = held < HOLD_NOSE ? 'nozzles' : 'nose'; }
    else {
      // After a shot or a hold the rest order starts again from the side frame.
      if (!wasRest) { rest = 0; restT = 0; }
      held = 0; restT += dt;
      if (restT > REST[rest][1]) { rest = (rest + 1) % REST.length; restT = 0; }
      want = REST[rest][0];
    }
    wasRest = resting;
    since += dt;
    if (want === key) return false;
    key = want; since = 0;
    return true;
  }
  return {
    get name() { return CUTS[key].name; },
    /** Steps the rest order by hand. */
    next() { rest = (rest + 1) % REST.length; restT = 0; },
    /** Writes the cut's view; drift 0 stops the push in. */
    update(b: Beat, dt: number, drift: number, out: View) {
      const cut = pick(b, dt);
      const c = CUTS[key];
      const lx = c.look[0] + b.x * c.follow, ly = c.look[1] + b.y * c.follow, lz = c.look[2];
      const dx = lx - c.eye[0], dy = ly - c.eye[1], dz = lz - c.eye[2];
      // The push in stops at a fifth of the way to the look point.
      const d = Math.hypot(dx, dy, dz), k = Math.min(since * c.push * drift, d * 0.2) / d;
      out.x = c.eye[0] + dx * k; out.y = c.eye[1] + dy * k; out.z = c.eye[2] + dz * k;
      out.lx = lx; out.ly = ly; out.lz = lz; out.fov = c.fov; out.key = c.key ?? 1;
      return cut;
    },
  };
}
