// The Pencil towers' lamps: a tube along each place, and one on each lift that goes up and down with it.
import { BoxGeometry, type BufferGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { T } from '../gpu.ts';
import { fall, shine } from '../scene/glow.ts';
import { bounce, LIGHT, onLight, strip, WARM } from '../scene/light.ts';
import { box, painted, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { ALL, FIRST, levelOf, levelY, RACK, sideOf, towerX } from './dims.ts';
import { cabs, inside, lampLevel, lampsBy, ON, TUBE } from './lampmap.ts';
import { LAMPS, towerAt, wanted } from './sensors.ts';

const uStrip = T.uniform(strip), uBounce = T.uniform(bounce);
shine((p, add, builder) => {
  const { clamp, If, max, mix } = T, inn = inside(p).toVar();
  // The pale panels pass some light on to the dark floors.
  builder.context.irradiance.addAssign(uBounce.mul(inn).mul(lampLevel(p).add(0.4)));
  If(inn.greaterThan(0), () => {
    for (const { to, on } of lampsBy(p)) If(on.greaterThan(0), () => {
      const d = max(to.length(), 1e-4).toVar(), way = to.div(d).toVar();
      // The housing keeps most light from going up.
      add(way, uStrip.mul(on).mul(mix(0.12, 1, clamp(way.y.mul(2).add(0.4), 0, 1))).mul(fall(d, 4, 1)).toVar());
    });
  });
});

const at = new Matrix4(), housing: BufferGeometry[] = [];
const tubes = new InstancedMesh(new BoxGeometry(0.055, 0.035, 2 * TUBE.half), new MeshBasicMaterial(), LAMPS);
tubes.frustumCulled = false;
scene.add(tubes);
for (let n = 0; n < ALL; n++) {
  const t = towerAt(n), i = n - FIRST[t], x = towerX(t) + (sideOf(i) ? RACK : -RACK), y = levelY(levelOf(i)) + TUBE.high;
  box(housing, 0.1, 0.045, 2 * TUBE.half + 0.1, x, y + 0.04, 0);
  tubes.setMatrixAt(n, at.makeTranslation(x, y, 0));
}
weld(housing, painted);
/** Puts the lamp of lift t over its pallet at a height y. */
export function setCab(t: number, y: number) {
  if (cabs[t].x === y && tubes.userData[t]) return;
  tubes.userData[t] = true;
  cabs[t].x = y;
  tubes.setMatrixAt(ALL + t, at.makeTranslation(towerX(t), y + TUBE.high, 0));
  tubes.instanceMatrix.needsUpdate = true;
}

// The light of a full tube, by the hour.
let full = 0;
const hue = new Color(), to = new Float32Array(LAMPS);
function show() {
  for (let i = 0; i < LAMPS; i++) tubes.setColorAt(i, hue.copy(WARM).multiplyScalar(0.12 + full * ON[i]));
  tubes.instanceColor!.needsUpdate = true;
}
wanted(to, 0, () => null);
ON.set(to);
/** Fades the lamps by dt seconds, at the time now in seconds. lit: the lamps of the asked cars of a tower, or null at rest. Returns true while one still changes. */
export function stepLamps(dt: number, now: number, lit: (t: number) => number[] | null): boolean {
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
onLight(level => { full = level; show(); });
