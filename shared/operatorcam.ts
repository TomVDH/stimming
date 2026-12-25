// Shared JS: a camera operator, from Ten seconds (launch/). It has no renderer.
// The hand sways, the zoom snaps past its mark, the pan comes late, the focus hunts.
//
//   const op = makeOperator({ still: reduced });
//   op.set({ sway: 1.5 });                        // any of OPERATOR_FX's keys
//   op.snap(true);                                // in; false goes back out
//   op.update(dt, aimAt(forward, toSubject), { fov }); // the subject from the rest view, or null
//   op.refocus();                                 // the focus hunts again, for a new subject
//   op.out.yaw, op.out.pitch, op.out.roll         // radians, on top of the rest view
//   op.out.zoom                                   // a factor on the field of view
//   op.out.focus                                  // 1 / metres; 0 is infinity
//   op.out.hunt                                   // 0 to 1: how far the focus is off
// update() returns false at rest: a page with no hand can stop drawing.
import type { FxSpec } from './fx-spec.js';

const D = { sway: 1, rate: 1, bank: 1, zoom: 2, snap: 1.15, over: 0.16, fix: 0.12, lag: 0.4, swing: 0.15, high: 0.3, pull: 0.4, miss: 0.15 };

export const OPERATOR_FX = {
  id: 'operatorcam', group: 'Operator camera', defaults: D,
  neutral: { sway: 0, bank: 0, zoom: 1, over: 0, fix: 0, swing: 0, high: 0, miss: 0 },
  units: { zoom: [1, '\u00d7', 1], snap: [1, ' s', 2], lag: [1, ' s', 2], pull: [1, ' s', 2], miss: [1, ' /m', 2] },
  rows: [
    ['sway', 'Sway', 0, 6, 0.05, D.sway, 'How far the hand moves the camera; 1 is a steady hand.'],
    ['rate', 'Sway speed', 0.2, 3, 0.05, D.rate, 'How fast the hand moves; high is nervous.'],
    ['bank', 'Roll', 0, 4, 0.05, D.bank, 'How much of the sway tilts the horizon.'],
    ['zoom', 'Zoom factor', 1, 8, 0.1, D.zoom, 'The zoom that a snap lands on.'],
    ['snap', 'Snap time', 0.3, 3, 0.05, D.snap, 'The whole snap: the push and both corrections.'],
    ['over', 'Overshoot', 0, 0.5, 0.01, D.over, 'How far the push goes past the mark.'],
    ['fix', 'Correction', 0, 0.4, 0.01, D.fix, 'How far the first correction comes back past the mark.'],
    ['lag', 'Pan lag', 0, 2, 0.01, D.lag, 'How late the camera follows the subject.'],
    ['swing', 'Pan overshoot', 0, 0.5, 0.01, D.swing, 'How far a pan swings past the subject before it settles.'],
    ['high', 'Subject height', -0.8, 0.8, 0.01, D.high, 'Where the subject sits: 0 is the centre, 1 the top edge.'],
    ['pull', 'Focus time', 0, 2, 0.01, D.pull, 'How late the focus follows the subject.'],
    ['miss', 'Focus miss', 0, 1, 0.01, D.miss, 'How far the focus hunts off the subject in a snap.'],
  ],
  sections: [['Hand', ['sway', 'rate', 'bank']], ['Snap zoom', ['zoom', 'snap', 'over', 'fix']], ['Follow', ['lag', 'swing', 'high']], ['Focus', ['pull', 'miss']]],
} as const satisfies FxSpec;

export type OperatorValues = Record<keyof typeof D, number>;
/** What the operator films: angles in radians from the rest view, distance in metres. */
export type Subject = { yaw: number; pitch: number; dist: number; /** Its height in the frame, in place of the knob: 0 is the centre. */ high?: number };
/** hand: false holds the sway still. fov: the frame's vertical field of view at zoom 1, in radians. */
export type UpdateOpts = { hand?: boolean; fov?: number };

type V3 = readonly [number, number, number];
/**
 * A subject from two directions, y up: the rest view's forward, and the way from the eye to the subject.
 * To key in on a point of the frame, unproject it and pass its ray; dist is Infinity for the sky.
 */
export function aimAt(forward: V3, to: V3, dist = Math.hypot(...to)): Subject {
  const up = (d: V3) => Math.asin(Math.max(-1, Math.min(1, d[1] / Math.hypot(...d))));
  const turn = Math.atan2(-to[0], -to[2]) - Math.atan2(-forward[0], -forward[2]);
  return { yaw: turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI)), pitch: up(to) - up(forward), dist };
}

type Key = [t0: number, t1: number, to: number, ease: (x: number) => number];
const out4 = (x: number) => 1 - (1 - x) ** 4, out2 = (x: number) => 1 - (1 - x) ** 2;
const inOut3 = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
/** Walks a list of eased moves from a start value; a gap holds. */
function along(keys: Key[], from: number, t: number) {
  let v = from;
  for (const [a, b, to, ease] of keys) {
    if (t <= a) break;
    v = t >= b ? to : v + (to - v) * ease((t - a) / (b - a));
  }
  return v;
}
// The snap's length in its own time, in seconds; the hunt ends later.
const SNAP = 1.15, END = 1.3;
const HUNT: Key[] = [[0.05, 0.25, 1, out2], [0.3, 0.6, 0.3, out2], [0.65, 0.85, 0.6, out2], [0.9, END, 0, out2]];
// The longest step that the pan's spring takes.
const STEP = 1 / 240;

export function makeOperator({ still = false }: { still?: boolean } = {}) {
  const v: OperatorValues = { ...D }, out = { yaw: 0, pitch: 0, roll: 0, zoom: 1, focus: 0, hunt: 0 };
  let t = 0, tele = false, at = END, off = END, from = 1, focus = 0;
  // The pan's two springs: place and speed.
  const yaw = { x: 0, s: 0 }, pitch = { x: 0, s: 0 };
  const spring = (p: typeof yaw, to: number, dt: number, w: number, z: number) => {
    const n = Math.ceil(dt / STEP), h = dt / n;
    for (let i = 0; i < n; i++) { p.s += (w * w * (to - p.x) - 2 * z * w * p.s) * h; p.x += p.s * h; }
  };
  const zoomAt = (s: number) => {
    const z = tele ? 1 / v.zoom : 1;
    // The way out swings less, as in Ten seconds.
    const a = tele ? z * (1 - v.over) : 1 + v.over * 0.625, b = tele ? z * (1 + v.fix) : 1 - v.fix / 3;
    return along([[0, 0.45, a, out4], [0.5, 0.8, b, inOut3], [0.85, SNAP, z, inOut3]], from, s);
  };
  return {
    out,
    set(next: Partial<Record<string, number>>) { for (const k of Object.keys(D) as (keyof typeof D)[]) if (next[k] !== undefined) v[k] = next[k] as number; },
    /** Snaps the zoom in or out. The same call twice does nothing. */
    snap(on: boolean) { if (on !== tele) { from = out.zoom; tele = on; at = off = 0; } },
    /** The focus hunts again, with no zoom. */
    refocus() { off = 0; },
    update(dt: number, subject: Subject | null, { hand = true, fov = 0.7 }: UpdateOpts = {}): boolean {
      const z = tele ? 1 / v.zoom : 1, k = v.snap / SNAP;
      at = still ? END : Math.min(END, at + dt / k);
      out.zoom = at >= END ? z : zoomAt(at);
      off = still ? END : Math.min(END, off + dt / k);
      out.hunt = along(HUNT, 0, off);
      const tall = Math.atan((subject?.high ?? v.high) * Math.tan(fov * out.zoom / 2));
      const ty = subject?.yaw ?? 0, tp = subject ? subject.pitch - tall : 0, tf = subject ? 1 / subject.dist : 0;
      if (still || v.lag < 0.01) { yaw.x = ty; pitch.x = tp; yaw.s = pitch.s = 0; } else if (dt > 0) {
        // The damping that swings past by the knob's share.
        const ln = Math.log(Math.max(v.swing, 1e-4)), zeta = v.swing > 0.001 ? -ln / Math.hypot(Math.PI, ln) : 1;
        spring(yaw, ty, dt, 2 / v.lag, zeta);
        spring(pitch, tp, dt, 2 / v.lag, zeta);
      }
      focus = still || v.pull < 0.01 ? tf : focus + (tf - focus) * (1 - Math.exp(-dt / v.pull));
      const rest = Math.abs(yaw.x - ty) + Math.abs(pitch.x - tp) + Math.abs(yaw.s) + Math.abs(pitch.s) < 1e-4 && Math.abs(focus - tf) < 1e-5;
      if (rest) focus = tf;
      out.focus = focus + v.miss * out.hunt;
      if (hand) t += dt * v.rate;
      const w = still ? 0 : v.sway, s = Math.sin;
      out.yaw = yaw.x + w * (0.0026 * s(t * 0.61) + 0.0012 * s(t * 1.73 + 1.3) + 0.0005 * s(t * 4.9 + 0.3));
      out.pitch = pitch.x + w * (0.002 * s(t * 0.83 + 0.4) + 0.001 * s(t * 2.11) + 0.0005 * s(t * 6.3 + 2.1));
      out.roll = w * v.bank * (0.0014 * s(t * 0.47 + 2) + 0.0004 * s(t * 3.7));
      return at < END || off < END || !rest || (hand && w > 0);
    },
  };
}
