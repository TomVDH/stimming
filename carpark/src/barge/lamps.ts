// The barge's lamps: a tube in each bay on each level, and one in the double bottom.
// Many real lights cost too much, so each pixel takes the four tubes nearest to it.
import { BoxGeometry, type BufferGeometry, Color, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial } from 'three';
import { type N, T } from '../gpu.ts';
import { fall, shine } from '../scene/glow.ts';
import { bounce, LIGHT, onLight, strip, WARM } from '../scene/light.ts';
import { box, painted, weld } from '../scene/steel.ts';
import { BAYS, bayX, FLOOR, LEVELS, levelY } from './dims.ts';
import { hull, toHull } from './hull.ts';
import { bilge, BILGE, lampAt, lampLevel, lampsBy, ON, toBilge, toTube, TUBE, within } from './lampmap.ts';
import { LAMPS, wanted } from './sensors.ts';

/** The tube of the double bottom: its light against a bay's tube, and its level while the pumps rest. */
export const BILGELAMP = { light: 0.65, rest: 0.45 };
const uStrip = T.uniform(strip), uBounce = T.uniform(bounce), uBilge = T.uniform(BILGELAMP.light);
shine((p, add, builder) => {
  const { clamp, If, max, mix, step } = T;
  const q = toHull(p).toVar(), inn = within(q).toVar();
  builder.context.irradiance.addAssign(uBounce.mul(inn).mul(lampLevel(p)));
  // The housing keeps most light from going up.
  const down = (to: N) => mix(0.2, 1, clamp(to.y.mul(2).add(0.4), 0, 1));
  If(inn.greaterThan(0), () => {
    const hold = step(FLOOR - 0.05, q.y).toVar();
    for (const { b, l, k } of lampsBy(q)) {
      const on = lampAt(b, l).mul(k).mul(hold).mul(inn).toVar();
      If(on.greaterThan(0), () => {
        // The nearest point of the tube stands for all of it.
        const to = toTube(q, b, l).toVar(), d = max(to.length(), 1e-4).toVar(), way = to.div(d).toVar();
        add(way, uStrip.mul(on).mul(down(way)).mul(fall(d, 9, 1)).mul(0.8).toVar());
      });
    }
    If(bilge.greaterThan(0).and(q.y.lessThan(FLOOR - 0.1)), () => {
      const to = toBilge(q).toVar(), d = max(to.length(), 1e-4).toVar();
      add(to.div(d), uStrip.mul(uBilge).mul(bilge).mul(inn).mul(fall(max(d, 0.3), 9, 1)).mul(0.6).toVar());
    });
  });
});

// The housings and the tubes.
const housing: BufferGeometry[] = [], long = TUBE.to - TUBE.from, mid = (TUBE.to + TUBE.from) / 2;
const tubes = new InstancedMesh(new BoxGeometry(0.055, 0.035, long), new MeshBasicMaterial(), LAMPS);
for (let l = 0; l < LEVELS; l++) for (let b = 0; b < BAYS; b++) {
  const x = bayX(b), y = levelY(l) + TUBE.high;
  tubes.setMatrixAt(l * BAYS + b, new Matrix4().makeTranslation(x, y, mid));
  box(housing, 0.1, 0.05, long + 0.4, x, y + 0.042, mid);
}
weld(housing, painted, hull);
hull.add(tubes);
const hot = new MeshBasicMaterial();
hull.add(new Mesh(new BoxGeometry(2 * BILGE.half, 0.03, 0.045).translate(0, BILGE.y, BILGE.z), hot));

// The tubes' light at full level, by the hour.
let full = 0;
const hue = new Color();
const tone = (on: number) => hue.copy(WARM).multiplyScalar(0.12 + full * on);
function showTubes() {
  for (let i = 0; i < LAMPS; i++) tubes.setColorAt(i, tone(ON[i]));
  tubes.instanceColor!.needsUpdate = true;
  hot.color.copy(tone(bilge.value as number * 0.6));
}

const to = new Float32Array(LAMPS);
wanted(to, 0, null);
ON.set(to);
bilge.value = BILGELAMP.rest;
const near = (was: number, goal: number, by: number) => (goal > was ? Math.min(goal, was + by) : Math.max(goal, was - by));
/** Fades the tubes by dt seconds, at the time now in seconds. pumps: the pumps run. Returns true while one still changes. */
export function stepLamps(dt: number, now: number, works: { b: number; l: number }[] | null, pumps: boolean): boolean {
  const by = dt / Math.max(LIGHT.fade, 1e-3), was = bilge.value as number, goal = pumps ? 1 : BILGELAMP.rest;
  wanted(to, now, works);
  let moves = was !== goal;
  bilge.value = near(was, goal, by);
  for (let i = 0; i < LAMPS; i++) if (ON[i] !== to[i]) { ON[i] = near(ON[i], to[i], by); moves = true; }
  if (moves) showTubes();
  return moves;
}
export const setBilge = () => { uBilge.value = BILGELAMP.light; };
onLight(level => { full = level; showTubes(); });
