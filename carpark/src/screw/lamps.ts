// The screw's lamps: a tube in each cell, one round the nut, and one round the foot of the thread.
// Many real lights cost too much, so each pixel takes the tubes nearest to it.
import { BoxGeometry, type BufferGeometry, Color, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, TorusGeometry } from 'three';
import { type N, T } from '../gpu.ts';
import { fall, shine } from '../scene/glow.ts';
import { bounce, LIGHT, onLight, strip, WARM } from '../scene/light.ts';
import { painted, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { COIL, CORE, STEP } from './dims.ts';
import { band, cellAt, cellsBy, coilAt, COLLAR, BASE, collar, foot, inside, lampAt, lampLevel, ON, over, reaches, toCollar, toFoot, toTube, TUBE, wayOf } from './lampmap.ts';
import { LAMPS, wanted } from './sensors.ts';
import { at, tower } from './tower.ts';
import { bayOf, heightOf } from './turn.ts';

const uStrip = T.uniform(strip), uBounce = T.uniform(bounce);
/** The round tubes against a cell's tube, and their level at rest. */
export const NUTLAMP = { light: 1, rest: 0.3 };
const uNut = T.uniform(NUTLAMP.light);
shine((p, add, builder) => {
  const { clamp, float, If, max, mix, step } = T;
  const inn = inside(p).toVar(), { a, c } = coilAt(p), high = over(p, a, c).toVar();
  builder.context.irradiance.addAssign(uBounce.mul(inn).mul(lampLevel(p)));
  // The housing keeps most light from going up.
  const down = (to: N) => mix(0.2, 1, clamp(to.y.mul(2).add(0.4), 0, 1));
  If(inn.greaterThan(0), () => {
    const to = step(COIL / 2, high).mul(2).sub(1).toVar(), well = band(p).mul(inn).toVar();
    for (const [coil, up] of [[c, high], [c.add(to).toVar(), high.sub(to.mul(COIL))]] as N[][]) {
      const q = cellAt(a, coil).toVar(), { n, beside, share } = cellsBy(q), level = reaches(up).mul(well).toVar();
      for (const [cell, part] of [[n, float(1)], [beside, share]] as N[][]) {
        const on = lampAt(coil, cell).mul(part).mul(level).toVar();
        If(on.greaterThan(0), () => {
          // The nearest point of the tube stands for all of it.
          const l = toTube(p, wayOf(a, q, cell), cell).toVar(), d = max(l.length(), 1e-4).toVar(), way = l.div(d).toVar();
          add(way, uStrip.mul(on).mul(down(way)).mul(fall(d, 9, 1)).mul(0.8).toVar());
        });
      }
    }
    If(collar.greaterThan(0), () => {
      const l = toCollar(p).toVar(), d = max(l.length(), 1e-4).toVar(), way = l.div(d).toVar();
      add(way, uStrip.mul(uNut).mul(collar).mul(inn).mul(fall(d, 9, 1)).toVar());
    });
    // The foot's tube has no housing, so it lights the thread from under it.
    If(foot.greaterThan(0), () => {
      const l = toFoot(p).toVar(), d = max(l.length(), 1e-4).toVar();
      add(l.div(d), uStrip.mul(uNut).mul(foot).mul(inn).mul(fall(d, 16, 1)).mul(0.9).toVar());
    });
  });
});

// The housings and the tubes. A housing reaches back to the core, which holds it.
const housing: BufferGeometry[] = [], long = TUBE.to - TUBE.from, mid = (TUBE.to + TUBE.from) / 2;
const tubes = new InstancedMesh(new BoxGeometry(0.055, 0.035, long).translate(0, 0, mid), new MeshBasicMaterial(), LAMPS);
for (let i = 0; i < LAMPS; i++) {
  const k = bayOf(i, 0), y = heightOf(i, 0) + TUBE.high;
  tubes.setMatrixAt(i, new Matrix4().makeRotationY(k * STEP).setPosition(0, y, 0));
  at(housing, k, 0.1, 0.05, TUBE.to + 0.05 - CORE, 0, y + 0.045, (TUBE.to + 0.05 + CORE) / 2);
}
weld(housing, painted, tower);
tubes.frustumCulled = false;
tower.add(tubes);
const hot = new MeshBasicMaterial();
for (const { r, y } of [COLLAR, BASE]) scene.add(new Mesh(new TorusGeometry(r, 0.025, 8, 128).rotateX(Math.PI / 2).translate(0, y, 0), hot));

// The tubes' light at full level, by the hour.
let full = 0;
const hue = new Color();
const tone = (on: number) => hue.copy(WARM).multiplyScalar(0.12 + full * on);
function showTubes() {
  for (let i = 0; i < LAMPS; i++) tubes.setColorAt(i, tone(ON[i]));
  tubes.instanceColor!.needsUpdate = true;
  hot.color.copy(tone(collar.value as number * 0.6));
}

const to = new Float32Array(LAMPS);
wanted(to, 0, null);
ON.set(to);
collar.value = foot.value = NUTLAMP.rest;
const near = (was: number, goal: number, step: number) => (goal > was ? Math.min(goal, was + step) : Math.max(goal, was - step));
/** Fades the tubes by dt seconds, at the time now in seconds. cells: the asked pallets, or null at rest. Returns true while one still changes. */
export function stepLamps(dt: number, now: number, cells: number[] | null): boolean {
  const step = dt / Math.max(LIGHT.fade, 1e-3), nut = collar.value as number, goal = cells ? 1 : NUTLAMP.rest;
  wanted(to, now, cells);
  let moves = nut !== goal;
  collar.value = foot.value = near(nut, goal, step);
  for (let i = 0; i < LAMPS; i++) if (ON[i] !== to[i]) { ON[i] = near(ON[i], to[i], step); moves = true; }
  if (moves) showTubes();
  return moves;
}
export const setNut = () => { uNut.value = NUTLAMP.light; };
onLight(level => { full = level; showTubes(); });
