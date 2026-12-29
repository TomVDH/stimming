// The silo's lamps: a tube in each cell, and one on the lift.
// Many real lights cost too much, so each pixel takes the tubes nearest to it.
import { BoxGeometry, type BufferGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { type N, T } from '../gpu.ts';
import { fall, shine } from '../scene/glow.ts';
import { bounce, LIGHT, onLight, strip, WARM } from '../scene/light.ts';
import { box, painted, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { DOOR_BAY, levelY, RING, STEP } from './dims.ts';
import { bayAt, floorOf, inside, lampAt, lampLevel, lift, nextRow, ON, reaches, ring, rowAt, toLift, TUBE, wayOf } from './lampmap.ts';
import { glowHead } from './mast.ts';
import { LAMPS, stands, wanted } from './sensors.ts';

const uStrip = T.uniform(strip), uBounce = T.uniform(bounce);
/** The lift's tube against a cell's tube, and its level at rest. */
export const HEADLAMP = { light: 2.2, rest: 0.3 };
const uHead = T.uniform(HEADLAMP.light);
shine((p, add, builder) => {
  const { abs, clamp, dot, float, If, max, mix, step, vec3 } = T;
  const inn = inside(p).toVar(), r = rowAt(p.y).toVar(), { k, beside, share } = bayAt(p);
  builder.context.irradiance.addAssign(uBounce.mul(inn).mul(lampLevel(p)));
  // The housing keeps most light from going up.
  const down = (to: N) => mix(0.2, 1, clamp(to.y.mul(2).add(0.4), 0, 1));
  If(inn.greaterThan(0), () => {
    const next = nextRow(r, p.y).toVar(), well = ring(p).mul(inn).toVar();
    for (const [row, own] of [[r, float(1)], [next, step(0.5, abs(next.sub(r)))]] as N[][]) for (const [bay, part] of [[k, float(1)], [beside, share]] as N[][]) {
      const on = lampAt(row, bay).mul(part).mul(reaches(row, p.y)).mul(own).mul(well).toVar();
      If(on.greaterThan(0), () => {
        // The nearest point of the tube stands for all of it.
        const way = wayOf(bay).toVar(), t = clamp(dot(p.xz, way), TUBE.from, TUBE.to).toVar();
        const q = vec3(way.x.mul(t), floorOf(row).add(TUBE.high), way.y.mul(t)).sub(p).toVar(), d = max(q.length(), 1e-4).toVar(), to = q.div(d).toVar();
        add(to, uStrip.mul(on).mul(down(to)).mul(fall(d, 9, 1)).mul(0.8).toVar());
      });
    }
    If(lift.on.greaterThan(0), () => {
      const q = toLift(p).toVar(), d = max(q.length(), 1e-4).toVar(), to = q.div(d).toVar();
      add(to, uStrip.mul(uHead).mul(lift.on).mul(inn).mul(down(to)).mul(fall(d, 17, 1)).toVar());
    });
  });
});

// The housings and the tubes.
const housing: BufferGeometry[] = [], long = TUBE.to - TUBE.from, mid = (TUBE.to + TUBE.from) / 2;
const tubes = new InstancedMesh(new BoxGeometry(0.055, 0.035, long).translate(0, 0, mid), new MeshBasicMaterial(), LAMPS);
const doors = DOOR_BAY.map(k => [k, false] as [number, boolean]), has = (i: number) => stands(i) || DOOR_BAY.includes(i);
for (let i = 0; i < LAMPS; i++) {
  const a = i % RING * STEP, y = levelY(Math.floor(i / RING) - 1) + TUBE.high;
  tubes.setMatrixAt(i, has(i) ? new Matrix4().makeRotationY(a).setPosition(0, y, 0) : new Matrix4().makeScale(0, 0, 0));
  if (!has(i)) continue;
  box(housing, 0.1, 0.05, long + 0.1, 0, y + 0.045, mid);
  housing[housing.length - 1].rotateY(a);
}
weld(housing, painted);
tubes.frustumCulled = false;
scene.add(tubes);

// The tubes' light at full level, by the hour.
let full = 0;
const hue = new Color();
const tone = (on: number) => hue.copy(WARM).multiplyScalar(0.12 + full * on);
function showTubes() {
  for (let i = 0; i < LAMPS; i++) tubes.setColorAt(i, tone(ON[i]));
  tubes.instanceColor!.needsUpdate = true;
  glowHead(tone(lift.on.value));
}

const to = new Float32Array(LAMPS);
wanted(to, 0, null, doors);
ON.set(to);
lift.on.value = HEADLAMP.rest;
const near = (was: number, goal: number, step: number) => (goal > was ? Math.min(goal, was + step) : Math.max(goal, was - step));
/** Fades the tubes by dt seconds, at the time now in seconds. cells: the lamps of a trip, or null at rest. busy: the doors at work. Returns true while one still changes. */
export function stepLamps(dt: number, now: number, cells: number[] | null, busy: boolean[]): boolean {
  const step = dt / Math.max(LIGHT.fade, 1e-3), head = lift.on.value as number, goal = cells ? 1 : HEADLAMP.rest;
  for (const [d, o] of doors.entries()) o[1] = busy[d];
  wanted(to, now, cells, doors);
  let moves = head !== goal;
  lift.on.value = near(head, goal, step);
  for (let i = 0; i < LAMPS; i++) if (ON[i] !== to[i]) { ON[i] = near(ON[i], to[i], step); moves = true; }
  if (moves) showTubes();
  return moves;
}
export const setHead = () => { uHead.value = HEADLAMP.light; };
onLight(level => { full = level; showTubes(); });
