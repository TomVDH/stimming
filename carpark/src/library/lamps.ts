// The lamps under the library: a tube over each cell, one over each lift at the street, and the library's own.
// Many real lights cost too much, so each pixel takes the two tubes nearest to it.
import { BoxGeometry, type BufferGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { type N, T } from '../gpu.ts';
import { fall, shine } from '../scene/glow.ts';
import { bounce, LIGHT, onLight, strip, WARM } from '../scene/light.ts';
import { box, painted, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { cellX, cellZ, COLS, HOUSE, LEVELS, levelY, LIFTS, ROWS, SIDE } from './dims.ts';
import { ALL, atDoor, DOORLAMP, doorTube, inHall, inHouse, lampLevel, ON, READ, readTube, TUBE, tubesBy } from './lampmap.ts';
import { lampAt, LAMPS, wanted } from './sensors.ts';

/** The library's light against a lamp of the hall, and a street tube at rest. */
export const HOUSELAMP = { light: 0.85, door: 0.35 };
const uStrip = T.uniform(strip), uBounce = T.uniform(bounce), uHouse = T.uniform(HOUSELAMP.light);
shine((p, add, builder) => {
  const { clamp, If, max, mix } = T, hall = inHall(p).toVar(), house = inHouse(p).toVar();
  builder.context.irradiance.addAssign(uBounce.mul(hall.mul(lampLevel(p)).add(house.mul(uHouse).mul(2))));
  // The housing keeps most light from going up.
  const lamp = (at: N, on: N, cut: number) => {
    const q = at.sub(p).toVar(), d = max(q.length(), 1e-4).toVar(), to = q.div(d).toVar();
    add(to, uStrip.mul(on).mul(mix(0.15, 1, clamp(to.y.mul(2).add(0.4), 0, 1))).mul(fall(d, cut, 1)).toVar());
  };
  If(hall.greaterThan(0), () => {
    for (const { at, on } of tubesBy(p)) If(on.greaterThan(0), () => lamp(at, on.mul(hall).mul(0.8), 7));
  });
  If(house.greaterThan(0), () => lamp(readTube(p), house.mul(uHouse), 9));
  const near = atDoor(p).toVar();
  If(near.greaterThan(0), () => { const { at, on } = doorTube(p); lamp(at, on.mul(near), 6); });
});

// The housings and the tubes. A thin rail carries each line of lamps.
const housing: BufferGeometry[] = [];
const tubes = new InstancedMesh(new BoxGeometry(2 * TUBE.half, 0.035, 0.055), new MeshBasicMaterial(), LAMPS);
for (let l = 0; l < LEVELS; l++) for (let r = 0; r < ROWS[l]; r++) {
  const y = levelY(l) + TUBE.high, z = cellZ(r);
  box(housing, 2 * SIDE, 0.05, 0.05, 0, y + 0.09, z);
  for (let c = 0; c < COLS; c++) {
    box(housing, 2 * TUBE.half + 0.1, 0.05, 0.1, cellX(c), y + 0.045, z);
    tubes.setMatrixAt(lampAt(l, r * COLS + c), new Matrix4().makeTranslation(cellX(c), y, z));
  }
}
const doors = new InstancedMesh(new BoxGeometry(2 * DOORLAMP.half, 0.04, 0.06), new MeshBasicMaterial(), LIFTS.length);
for (const [k, r] of LIFTS.entries()) {
  box(housing, 7.2, 0.12, 0.12, 0, DOORLAMP.high + 0.09, cellZ(r));
  doors.setMatrixAt(k, new Matrix4().makeTranslation(0, DOORLAMP.high, cellZ(r)));
}
weld(housing, painted);
// The library's tubes burn all night.
const reads: BufferGeometry[] = [], glow = new MeshBasicMaterial();
for (const s of [0, 1]) for (const i of [-1, 0, 1]) box(reads, 2 * READ.half, 0.04, 0.07, 0, HOUSE.y + (s + 1) * HOUSE.storey - READ.under, (HOUSE.back + HOUSE.front) / 2 + i * READ.step);
weld(reads, glow);
tubes.frustumCulled = doors.frustumCulled = false;
scene.add(tubes, doors);

// The tubes' light at full level, by the hour.
let full = 0;
const hue = new Color(), tone = (on: number) => hue.copy(WARM).multiplyScalar(0.12 + full * on);
function show() {
  for (let i = 0; i < LAMPS; i++) tubes.setColorAt(i, tone(ON[i]));
  for (const k of LIFTS.keys()) doors.setColorAt(k, tone(ON[LAMPS + k]));
  tubes.instanceColor!.needsUpdate = doors.instanceColor!.needsUpdate = true;
  glow.color.copy(tone(0.5 * HOUSELAMP.light));
}

const to = new Float32Array(ALL);
// busy: how far the tube over each lift goes on, 0 to 1.
function goals(now: number, lit: number[] | null, busy: boolean[]) {
  wanted(to, now, lit);
  for (const k of LIFTS.keys()) to[LAMPS + k] = busy[k] ? 1 : HOUSELAMP.door;
}
goals(0, null, []);
ON.set(to);
/** Fades the lamps by dt seconds, at the time now in seconds. lit: the lamps over the asked cars, or null at rest. Returns true while one still changes. */
export function stepLamps(dt: number, now: number, lit: number[] | null, busy: boolean[]): boolean {
  const step = dt / Math.max(LIGHT.fade, 1e-3);
  let moves = false;
  goals(now, lit, busy);
  for (let i = 0; i < ALL; i++) {
    const was = ON[i];
    if (was === to[i]) continue;
    ON[i] = to[i] > was ? Math.min(to[i], was + step) : Math.max(to[i], was - step);
    moves = true;
  }
  if (moves) show();
  return moves;
}
export const setHouse = () => { uHouse.value = HOUSELAMP.light; show(); };
onLight(level => { full = level; show(); });
