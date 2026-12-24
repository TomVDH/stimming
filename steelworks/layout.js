// Steelworks layout: the cast house in metres.
// The cast floor is y = 0; x points right, z toward the eye.
import * as THREE from 'three';

const v2 = (x, z) => new THREE.Vector2(x, z);

// The furnace: hearth centre on the floor plan, and its radius.
export const FURNACE = { x: -5, z: -15, r: 6 };
// The taphole faces this way, along the trough and toward the eye.
export const TAP_DIR = v2(0.36, 1).normalize();
export const TAP = v2(FURNACE.x + TAP_DIR.x * FURNACE.r, FURNACE.z + TAP_DIR.y * FURNACE.r);
export const TAP_Y = 1.25;
// The cast floor ends at this z; the ladle track lies below it.
export const FRONT_Z = 5.5;
export const LOW_Y = -5.5;
export const ROOF_Y = 24;
export const HALL = { x0: -26, x1: 24, z0: -36, z1: 26 };
// Column lines, left and right.
export const COL_X = [-20, 19.5];

// A smooth path through the points, as a dense polyline.
const curve = pts => new THREE.SplineCurve(pts).getSpacedPoints(48);
// Channels: a polyline on the floor plan, a bed width, and bed heights.
// The trough runs from the taphole to the skimmer.
// The runner beds start high, so the trough keeps a deep pool.
const S = TAP.clone().addScaledVector(TAP_DIR, 8);
// Where the slag gate leaves the trough, in metres along it.
export const GATE_S = 6.7;
const J = TAP.clone().addScaledVector(TAP_DIR, GATE_S);
const OUT = FRONT_Z + 0.4;
export const SKIM = S;
export const CHANNELS = [
  { id: 'trough', pts: [TAP.clone(), S.clone()], w: 1.5, y0: -0.54, y1: -0.6 },
  { id: 'iron', pts: curve([S.clone(), v2(S.x + 1.0, S.y + 1.7), v2(S.x + 3.5, S.y + 3.5), v2(S.x + 5.4, S.y + 5.2), v2(S.x + 6.0, OUT)]), w: 1.1, y0: -0.3, y1: -0.54 },
  { id: 'slag', pts: curve([J.clone(), v2(J.x - 1.7, J.y + 1.3), v2(J.x - 3.6, J.y + 3.4), v2(J.x - 4.5, J.y + 5.8), v2(J.x - 4.7, OUT)]), w: 0.9, y0: -0.36, y1: -0.66 },
];
// The kerb's reach past a channel's bed on each side.
export const KERB = 0.5;
// The floor patch round the channels, and its cell size.
export const CARVE = { x0: -8, x1: 9, z0: -10.5, z1: FRONT_Z, cell: 0.16 };
// The ladle under the iron spout, on the low track.
export const LADLE = new THREE.Vector3(S.x + 6.05, LOW_Y, OUT + 1.35);
// The slag pot under the slag spout.
export const SLAG_PIT = new THREE.Vector3(J.x - 4.75, LOW_Y, OUT + 1.35);
// The rims of the two vessels.
export const LADLE_RIM = -1.15;
export const POT_RIM = -1.6;

// The eye and the aim, for a wide stage.
export const EYE = new THREE.Vector3(4.0, 9.4, 19.0);
export const AIM = new THREE.Vector3(-0.6, 0.5, -4);

// The yard lights shine in through the right wall's high windows.
// Light travels along SHAFT.
export const SHAFT = new THREE.Vector3(-0.62, -0.52, 0.22).normalize();
export const WIN = { x: HALL.x1, y0: 12.5, y1: 20.5, bay: 7.0, w: 4.6, z0: -34, z1: 15 };

// Distance from a floor point to a polyline, and the arc length there.
export function polyNear(pts, x, z) {
  let best = 1e9, bs = 0, acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dz = b.y - a.y, l2 = dx * dx + dz * dz, l = Math.sqrt(l2);
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.y) * dz) / l2));
    const d = Math.hypot(x - a.x - dx * t, z - a.y - dz * t);
    if (d < best) { best = d; bs = acc + t * l; }
    acc += l;
  }
  return [best, bs];
}

// Arc length along a polyline: the total and the point at s.
export function polyLength(pts) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += pts[i].distanceTo(pts[i - 1]);
  return L;
}
export function polyAt(pts, s, out = new THREE.Vector2(), dir = null) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = a.distanceTo(b);
    if (s <= l || i === pts.length - 1) {
      const t = Math.max(0, Math.min(1, s / l));
      out.copy(a).lerp(b, t);
      if (dir) dir.copy(b).sub(a).normalize();
      return out;
    }
    s -= l;
  }
  return out.copy(pts[pts.length - 1]);
}
