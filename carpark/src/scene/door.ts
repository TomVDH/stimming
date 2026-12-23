// The exit doors: steel roller shutters on the outside of the wall, each with a signal.
import { type BufferGeometry, CircleGeometry, Color, CylinderGeometry, MeshBasicMaterial } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { type N, T } from '../gpu.ts';
import { DOORS } from '../lane.ts';
import { BAY, STREET } from './dims.ts';
import { box, coat, dress, painted, steel, weld } from './steel.ts';
import { roads } from './world.ts';

// The wall's outer face, the curtain's line, and the height of the drum's shaft.
const WALL = DOORS[0].wall - 0.3, LINE = WALL - 0.07, DRUM = BAY.H + 0.21;
/** The top of the drum box. */
export const DRUM_TOP = DRUM + 0.21;
// The curtain is this wide, and rises this far.
const WIDE = 2.52, RISE = 2.14;

const zinc = dress(new MeshStandardNodeMaterial({ color: new Color(0xa3a9ab), metalness: 0.5 }), steel);
// The raised part of the curtain is inside the drum box, so a mask cuts it there.
(zinc as N).maskNode = T.positionWorld.y.lessThan(DRUM);
const edge = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);

// The signal stands on the drum box: red over green, to the street.
const HEAD = { x: WALL - 0.21, y: DRUM_TOP + 0.3, z: -1.0 }, LENS = 0.09;
const RED = new Color(0xff2a14), GREEN = new Color(0x35d07a);
const black = new MeshStandardNodeMaterial({ color: 0x17181a, roughness: 0.7 });

const SLAT = 0.105, FOOT = 0.11, top = DRUM + 0.02, y0 = STREET + FOOT;
const doors = DOORS.map(({ z }, d) => {
  const road = roads[d];
  const slats: BufferGeometry[] = [];
  box(slats, 0.012, top - y0, WIDE, LINE, (top + y0) / 2, z);
  for (let y = y0 + SLAT / 2; y < top; y += SLAT) {
    // Each slat bows out to the street.
    slats.push(new CylinderGeometry(0.06, 0.06, WIDE, 6, 1, true, Math.PI * 1.16, Math.PI * 0.68).rotateX(Math.PI / 2).scale(0.55, 0.8, 1).translate(LINE, y, z));
  }
  const foot: BufferGeometry[] = [];
  box(foot, 0.05, FOOT, WIDE, LINE, STREET + FOOT / 2, z);

  // The guides, the drum box and its end plates.
  const fixed: BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    box(fixed, 0.13, BAY.H - STREET, 0.11, WALL - 0.065, (BAY.H + STREET) / 2, z + s * 1.29);
    box(fixed, 0.46, 0.46, 0.03, WALL - 0.23, DRUM, z + s * 1.36);
  }
  box(fixed, 0.42, 0.42, 2.7, WALL - 0.21, DRUM, z);
  weld(fixed, painted, road);

  const head: BufferGeometry[] = [];
  box(head, 0.16, 0.56, 0.28, HEAD.x, HEAD.y, z + HEAD.z);
  weld(head, black, road);
  const lens = (dy: number) => {
    const m = new MeshBasicMaterial();
    weld([new CircleGeometry(LENS, 24).rotateY(-Math.PI / 2).translate(HEAD.x - 0.085, HEAD.y + dy, z + HEAD.z)], m, road);
    return m.color;
  };
  return { curtain: weld(slats, zinc, road), bar: weld(foot, edge, road), red: lens(0.13), green: lens(-0.13) };
});

/** Sets how far door d is open, 0 to 1. */
export function setDoor(d: number, u: number) {
  const { curtain, bar } = doors[d];
  curtain.position.y = bar.position.y = RISE * u;
}
/** Shows green over door d while its next car may drive in, else red. */
export function setSignal(d: number, go: boolean) {
  const { red, green } = doors[d];
  red.copy(RED).multiplyScalar(go ? 0.05 : 1.1);
  green.copy(GREEN).multiplyScalar(go ? 1.6 : 0.05);
}
for (const d of doors.keys()) setSignal(d, false);
