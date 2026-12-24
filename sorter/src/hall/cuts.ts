// The camera cuts: set views of the bus and the hall, with a slow drift.
import { Vector3, type PerspectiveCamera } from 'three';
import { BUS, stationZ } from './flow.ts';

type V = [number, number, number];
// The area is the floor that the hub's shadow map covers: x from and to, then z.
export interface Shot { id: string, name: string, eye: V, look: V, drift: V, lens: number, fit: number, area?: [number, number, number, number] }

// The chute and pits of station one, the first full one in view.
const OUT = stationZ(1) + BUS.diag;
const PIT_X = BUS.edge + BUS.branch + 0.62;

export const SHOTS: Shot[] = [
  { id: 'wide', name: 'Whole hall', eye: [0, 23, 34], look: [0, 4, -48], drift: [7, 0, 0], lens: 54, fit: 26 },
  { id: 'bus', name: 'Down the bus', eye: [0, 3.9, 14], look: [0, 1.7, -34], drift: [0, 0, -14], lens: 52, fit: 6 },
  { id: 'sorter', name: 'Wheel sorter', eye: [9.5, 7.5, stationZ(2) + 9], look: [0.5, 1.2, stationZ(2) - 1], drift: [-2, -1, -3], lens: 46, fit: 7 },
  { id: 'pit', name: 'Into the pit', eye: [PIT_X + 2.7, 4.6, OUT + 3.8], look: [PIT_X, -0.7, OUT], drift: [-1.2, -0.4, -1], lens: 42, fit: 2.4 },
  { id: 'top', name: 'From above', eye: [0, 19, stationZ(3) + 7], look: [0, 0, stationZ(3) + 3], drift: [0, -2, -7], lens: 52, fit: 10 },
  { id: 'loop', name: 'Loop sorter', eye: [16, 14.5, 12], look: [5, 10, -28], drift: [-1, -1, -14], lens: 50, fit: 9 },
  { id: 'decks', name: 'The decks', eye: [21, 17, 4], look: [48, 7, -46], drift: [0, -2, -16], lens: 55, fit: 14 },
];
export type CutId = 'auto' | string;
// Seconds one cut holds while the cuts run by themselves.
export const HOLD = 11;

// The Dev sheet (?dev) nudges the view that is up.
export const NUDGE = { x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, lens: 0 };

export const cut = { pick: 'auto' as CutId, at: 0, t: 0 };

export function pickCut(id: CutId) {
  cut.pick = id;
  const at = SHOTS.findIndex(s => s.id === id);
  if (at >= 0) cut.at = at;
  cut.t = 0;
}
export function nextCut(): CutId {
  pickCut(SHOTS[(cut.at + 1) % SHOTS.length].id);
  return cut.pick;
}

const look = new Vector3();
// A ride moved the camera, so the next frame counts as a new cut.
export const recut = () => { shown = -1; };
// Sets the camera, and says if a different cut is now up.
let shown = -1;
export function frame(camera: PerspectiveCamera, dt: number, calm: boolean): boolean {
  cut.t += dt;
  if (cut.pick === 'auto' && !calm && cut.t > HOLD) { cut.at = (cut.at + 1) % SHOTS.length; cut.t = 0; }
  const s = SHOTS[cut.at];
  // A held view swings slowly there and back; a running cut moves one way.
  const k = calm ? 0 : cut.pick === 'auto' ? cut.t / HOLD - 0.5 : Math.sin(cut.t * 0.12) * 0.5;
  camera.position.set(s.eye[0] + s.drift[0] * k + NUDGE.x, s.eye[1] + s.drift[1] * k + NUDGE.y, s.eye[2] + s.drift[2] * k + NUDGE.z);
  camera.lookAt(look.set(s.look[0] + NUDGE.lx, s.look[1] + NUDGE.ly, s.look[2] + s.drift[2] * k + NUDGE.lz));
  // A narrow stage widens the lens until the fit width shows.
  const far = Math.hypot(s.eye[0] - s.look[0], s.eye[1] - s.look[1], s.eye[2] - s.look[2]);
  const tall = 2 * Math.atan(s.fit / far / camera.aspect) * 180 / Math.PI;
  const lens = Math.max(s.lens + NUDGE.lens, Math.min(80, tall));
  // A near view needs a near clip plane.
  const near = s.eye[1] < 10 ? 0.4 : 1;
  if (camera.fov !== lens || camera.near !== near) { camera.fov = lens; camera.near = near; camera.updateProjectionMatrix(); }
  if (shown === cut.at) return false;
  shown = cut.at;
  return true;
}
