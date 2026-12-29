// The lamps: one strip lamp a bay on each floor of each row, at a beam beside the row.
// Hundreds of real lights cost too much, so each pixel takes the two strips nearest to it.
import { BoxGeometry, type BufferGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { T } from '../gpu.ts';
import { fall, shine } from '../scene/glow.ts';
import { bounce, LIGHT, onLight, strip, WARM } from '../scene/light.ts';
import { box, painted, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { B, BAY, bayX, F, floorY, R, X0, zf } from './dims.ts';
import { HUNG, inside, lampAt, lampLevel, LAMPS, ON, STRIP, stripZ } from './lampmap.ts';
import { wanted } from './sensors.ts';

const uStrip = T.uniform(strip), uBounce = T.uniform(bounce);
shine((p, add, builder) => {
  const { abs, clamp, floor, If, max, mix, smoothstep, step, vec3 } = T;
  const inn = inside(p).toVar(), z = stripZ(p.z).toVar();
  const f = clamp(floor(p.y.div(BAY.H)), 0, F - 1).toVar(), b = clamp(floor(p.x.sub(X0).div(BAY.L)), 0, B - 1).toVar();
  const s = step(b.add(0.5).mul(BAY.L).add(X0), p.x).mul(2).sub(1).toVar();
  builder.context.irradiance.addAssign(uBounce.mul(inn).mul(lampLevel(p)).mul(smoothstep(zf - 0.3, zf + 0.2, abs(p.z)).oneMinus()));
  // The strip of this bay, then the nearest strip beside it.
  for (const i of [0, 1]) {
    const bay = b.add(s.mul(i)).toVar(), c = bay.add(0.5).mul(BAY.L).add(X0).toVar();
    const on = step(0, bay).mul(step(bay, B - 1)).mul(lampAt(f.mul(B).add(clamp(bay, 0, B - 1)), p.z)).mul(inn).toVar();
    If(on.greaterThan(0), () => {
      // The nearest point of the strip stands for all of it.
      const q = vec3(clamp(p.x, c.sub(STRIP.half), c.add(STRIP.half)), f.mul(BAY.H).add(STRIP.high), z).sub(p).toVar();
      const d = max(q.length(), 1e-4).toVar(), to = q.div(d).toVar();
      // The housing keeps most light from going up.
      const down = mix(0.25, 1, clamp(to.y.mul(2).add(0.4), 0, 1));
      add(to, uStrip.mul(on).mul(down).mul(smoothstep(BAY.L * 0.6, BAY.L, abs(p.x.sub(c))).oneMinus()).mul(fall(d, 7, 1)).toVar());
    });
  }
});

// The housings and the tubes.
const housing: BufferGeometry[] = [];
const tubes = new InstancedMesh(new BoxGeometry(2 * STRIP.half, 0.035, 0.055), new MeshBasicMaterial(), LAMPS);
for (let r = 0; r < R; r++) for (let y = 0; y < F; y++) for (let b = 0; b < B; b++) {
  const x = bayX(b), z = HUNG[r].z, top = floorY(y) + HUNG[r].top;
  box(housing, 2 * STRIP.half + 0.1, 0.05, 0.1, x, top - 0.025, z);
  tubes.setMatrixAt((r * F + y) * B + b, new Matrix4().makeTranslation(x, top - 0.0675, z));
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
wanted(to, 0, []);
ON.set(to);
/**
 * Fades the strips by dt seconds, at the time now in seconds. Returns true while one still changes.
 * cars holds the bay, floor and row of each chosen car.
 */
export function stepLamps(dt: number, now: number, cars: { x: number; y: number; z: number }[]): boolean {
  const step = dt / Math.max(LIGHT.fade, 1e-3);
  let busy = false;
  wanted(to, now, cars);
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
