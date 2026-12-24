// The lamps of the Autostacker: a tube over each bay, one over each street belt, and the tubes of the rooms.
// A small red lamp at the front of each cell blinks while a car is stuck there.
import { BoxGeometry, type BufferGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { type N, T } from '../gpu.ts';
import { fall, shine } from '../scene/glow.ts';
import { bounce, LIGHT, onLight, strip, WARM } from '../scene/light.ts';
import { box, painted, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { BASE, BAYS, cellX, colOf, COLS, floorOf, floorY, HIGH, HOUSE } from './dims.ts';
import { atBelts, FRONT, inRooms, lampLevel, ON, onFloors, ROOM, roomTube, TUBE, tubeBy } from './lampmap.ts';
import { LAMPS, wanted } from './sensors.ts';

/** The light in the rooms, against a lamp of the kit. */
export const ROOMS = { light: 0.6 };
const uStrip = T.uniform(strip), uBounce = T.uniform(bounce), uRooms = T.uniform(ROOMS.light);
shine((p, add, builder) => {
  const { clamp, If, max, mix } = T, floors = onFloors(p).toVar(), street = atBelts(p).toVar(), rooms = inRooms(p).toVar(), near = max(floors, street).toVar();
  // The pale walls pass some light on to the dark bays.
  builder.context.irradiance.addAssign(uBounce.mul(lampLevel(p).mul(floors.add(street.mul(0.5)).add(rooms.mul(uRooms))).add(floors.mul(0.3))));
  // The housing keeps most light from going up.
  const lamp = (at: N, on: N, cut: number) => {
    const q = at.sub(p).toVar(), d = max(q.length(), 1e-4).toVar(), to = q.div(d).toVar();
    add(to, uStrip.mul(on).mul(mix(0.12, 1, clamp(to.y.mul(2).add(0.4), 0, 1))).mul(fall(d, cut, 1)).toVar());
  };
  If(near.greaterThan(0), () => { const { at, on } = tubeBy(p); lamp(at, on.mul(near).mul(mix(1.5, 1, floors)), 8); });
  If(rooms.greaterThan(0), () => lamp(roomTube(p), rooms.mul(uRooms), 6));
});

const housing: BufferGeometry[] = [], at = new Matrix4();
const tubes = new InstancedMesh(new BoxGeometry(2 * TUBE.half, 0.035, 0.055), new MeshBasicMaterial(), LAMPS), signals = new InstancedMesh(new BoxGeometry(0.34, 0.12, 0.05), new MeshBasicMaterial(), LAMPS);
for (let n = 0; n < LAMPS; n++) {
  const up = n < BAYS, x = cellX(up ? colOf(n) : n - BAYS), y = up ? floorY(floorOf(n)) + TUBE.high : FRONT.y, z = up ? TUBE.z : FRONT.z;
  box(housing, 2 * TUBE.half + 0.1, 0.05, 0.1, x, y + 0.045, z);
  tubes.setMatrixAt(n, at.makeTranslation(x, y, z));
  signals.setMatrixAt(n, at.makeTranslation(x, up ? floorY(floorOf(n)) + HIGH - 0.2 : BASE - 0.2, HOUSE.cut + 0.03));
}
weld(housing, painted);
tubes.frustumCulled = signals.frustumCulled = false;
scene.add(tubes, signals);
const room: BufferGeometry[] = [], glow = new MeshBasicMaterial();
box(room, 2 * cellX(COLS - 1), 0.04, 0.07, 0, ROOM.y, ROOM.z);
weld(room, glow);

// The light of a full tube, by the hour.
let full = 0;
const hue = new Color(), tone = (on: number) => hue.copy(WARM).multiplyScalar(0.12 + full * on);
function show() {
  for (let i = 0; i < LAMPS; i++) tubes.setColorAt(i, tone(ON[i]));
  tubes.instanceColor!.needsUpdate = true;
  glow.color.copy(tone(0.6 * ROOMS.light));
}
const OFF = new Color(0.035, 0.006, 0.004), RED = new Color(3.2, 0.2, 0.08), stuckAt = new Set<number>();
for (let i = 0; i < LAMPS; i++) signals.setColorAt(i, OFF);
/** Lights the red lamps of these cells, and no others. */
export function setSignals(cells: number[]) {
  if (cells.length === stuckAt.size && cells.every(n => stuckAt.has(n))) return;
  for (const n of stuckAt) signals.setColorAt(n, OFF);
  stuckAt.clear();
  for (const n of cells) { stuckAt.add(n); signals.setColorAt(n, RED); }
  signals.instanceColor!.needsUpdate = true;
}

const to = new Float32Array(LAMPS);
wanted(to, 0, null);
ON.set(to);
/** Fades the lamps by dt seconds, at the time now in seconds. lit: the lamps over the cars that move, or null at rest. Returns true while one still changes. */
export function stepLamps(dt: number, now: number, lit: number[] | null): boolean {
  const step = dt / Math.max(LIGHT.fade, 1e-3);
  let moves = false;
  wanted(to, now, lit);
  for (let i = 0; i < LAMPS; i++) {
    const was = ON[i];
    if (was === to[i]) continue;
    ON[i] = to[i] > was ? Math.min(to[i], was + step) : Math.max(to[i], was - step);
    moves = true;
  }
  if (moves) show();
  return moves;
}
export const setRooms = () => { uRooms.value = ROOMS.light; show(); };
onLight(level => { full = level; show(); });
