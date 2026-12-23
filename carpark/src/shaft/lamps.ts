// The shaft lamps: two tubes a level, beside the lift, and two in each cabin.
// Many real lights cost too much, so each pixel takes the four tubes nearest to it.
import { BoxGeometry, type BufferGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { type N, T } from '../gpu.ts';
import { fall, shine } from '../scene/glow.ts';
import { bounce, LIGHT, onLight, strip, WARM } from '../scene/light.ts';
import { box, painted, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { BAY, CUT, LEVELS, levelY, MID } from './dims.ts';
import { floorOf, inside, lampAt, lampLevel, lampOf, LAMPS, midAt, ON, reaches, rowAt, ROWS, shaftAt, TUBE } from './lampmap.ts';
import { wanted } from './sensors.ts';
import type { Work } from './sensors.ts';

const uStrip = T.uniform(strip), uBounce = T.uniform(bounce);
shine((p, add, builder) => {
  const { abs, clamp, float, If, max, mix, smoothstep, step, vec3 } = T;
  const s = shaftAt(p).toVar(), c = midAt(p).toVar(), r = rowAt(p.y).toVar();
  const inn = max(inside(p), step(0, p.y)).toVar();
  builder.context.irradiance.addAssign(uBounce.mul(inside(p)).mul(lampLevel(p)));
  const next = clamp(r.add(step(floorOf(r).add(BAY.H / 2), p.y).mul(-2).add(1)), 0, LEVELS).toVar();
  // The face of the cut is ground, not shaft.
  const open = smoothstep(CUT - 0.06, CUT - 0.01, p.z).oneMinus().toVar();
  for (const [row, own] of [[r, float(1)], [next, step(0.5, abs(next.sub(r)))]] as N[][]) {
    const to0 = reaches(row, p.y).mul(own).mul(inn).mul(open).toVar();
    for (const e of [0, 1]) {
      const on = lampAt(s, row, float(e)).mul(to0).toVar();
      If(on.greaterThan(0), () => {
        // The nearest point of the tube stands for all of it.
        const q = vec3(c.add((2 * e - 1) * TUBE.out), floorOf(row).add(TUBE.high), clamp(p.z, -TUBE.half, TUBE.half)).sub(p).toVar();
        const d = max(q.length(), 1e-4).toVar(), to = q.div(d).toVar();
        // The housing keeps most light from going up.
        const down = mix(0.2, 1, clamp(to.y.mul(2).add(0.4), 0, 1));
        add(to, uStrip.mul(on).mul(down).mul(fall(d, 9, 1)).mul(0.8).toVar());
      });
    }
  }
});

// The housings and the tubes.
const housing: BufferGeometry[] = [];
const tubes = new InstancedMesh(new BoxGeometry(0.055, 0.035, 2 * TUBE.half), new MeshBasicMaterial(), LAMPS);
for (const [s, mid] of MID.entries()) for (let r = 0; r < ROWS; r++) for (const e of [0, 1]) {
  const x = mid + (2 * e - 1) * TUBE.out, y = levelY(r - 1) + TUBE.high;
  box(housing, 0.1, 0.05, 2 * TUBE.half + 0.1, x, y + 0.045, 0);
  tubes.setMatrixAt(lampOf(s, r, e), new Matrix4().makeTranslation(x, y, 0));
}
weld(housing, painted);
scene.add(tubes);

// The tubes' light at full level, by the hour.
let full = 0;
const hue = new Color();
function showTubes() {
  for (let i = 0; i < LAMPS; i++) tubes.setColorAt(i, hue.copy(WARM).multiplyScalar(0.12 + full * ON[i]));
  tubes.instanceColor!.needsUpdate = true;
}

const to = new Float32Array(LAMPS);
wanted(to, 0, [null, null]);
ON.set(to);
/** Fades the tubes by dt seconds, at the time now in seconds. Returns true while one still changes. */
export function stepLamps(dt: number, now: number, works: (Work | null)[]): boolean {
  const step = dt / Math.max(LIGHT.fade, 1e-3);
  let busy = false;
  wanted(to, now, works);
  for (let i = 0; i < LAMPS; i++) {
    const was = ON[i];
    if (was === to[i]) continue;
    ON[i] = to[i] > was ? Math.min(to[i], was + step) : Math.max(to[i], was - step);
    busy = true;
  }
  if (busy) showTubes();
  return busy;
}
onLight(level => { full = level; showTubes(); });
