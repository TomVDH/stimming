// The Paternoster's lamps: one tube under the roof beam of each cabin. It rides with the cabin.
// Many real lights cost too much, so each pixel takes the two cabins nearest to it.
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { T } from '../gpu.ts';
import { fall, shine } from '../scene/glow.ts';
import { bounce, LIGHT, onLight, strip, WARM } from '../scene/light.ts';
import { scene } from '../scene/world.ts';
import { cabins, cabinsBy, inside, lampLevel, toTube, TUBE } from './lampmap.ts';
import { LAMPS, wanted } from './sensors.ts';

const uStrip = T.uniform(strip), uBounce = T.uniform(bounce);
shine((p, add, builder) => {
  const { clamp, If, max, mix } = T, inn = inside(p).toVar();
  builder.context.irradiance.addAssign(uBounce.mul(inn).mul(lampLevel(p)));
  If(inn.greaterThan(0), () => {
    for (const c of cabinsBy(p)) If(c.z.greaterThan(0), () => {
      // The nearest point of the tube stands for all of it.
      const l = toTube(p, c).toVar(), d = max(l.length(), 1e-4).toVar(), way = l.div(d).toVar();
      // The housing keeps most light from going up.
      const down = mix(0.12, 1, clamp(way.y.mul(2).add(0.4), 0, 1));
      add(way, uStrip.mul(c.z).mul(down).mul(fall(d, 3.4, 1)).mul(0.8).toVar());
    });
  });
});

const tubes = new InstancedMesh(new BoxGeometry(0.055, 0.035, 2 * TUBE.half), new MeshBasicMaterial(), LAMPS);
tubes.frustumCulled = false;
scene.add(tubes);
const at = new Matrix4();
/** Puts the lamp of cabin i over its pallet. */
export function setLamp(i: number, x: number, y: number) {
  cabins[i].x = x;
  cabins[i].y = y;
  tubes.setMatrixAt(i, at.makeTranslation(x, y + TUBE.high, 0));
}
export const sendLamps = () => { tubes.instanceMatrix.needsUpdate = true; };

/** How far each tube is on, 0 to 1. */
const ON = new Float32Array(LAMPS), to = new Float32Array(LAMPS);
// The tubes' light at full level, by the hour.
let full = 0;
const hue = new Color();
function show() {
  for (let i = 0; i < LAMPS; i++) {
    cabins[i].z = ON[i];
    tubes.setColorAt(i, hue.copy(WARM).multiplyScalar(0.12 + full * ON[i]));
  }
  tubes.instanceColor!.needsUpdate = true;
}
wanted(to, 0, () => null);
ON.set(to);
/** Fades the tubes by dt seconds, at the time now in seconds. lit gives the asked pallets of a loop, or null at rest. Returns true while one still changes. */
export function stepLamps(dt: number, now: number, lit: (g: number) => number[] | null): boolean {
  const step = dt / Math.max(LIGHT.fade, 1e-3);
  wanted(to, now, lit);
  let moves = false;
  for (let i = 0; i < LAMPS; i++) if (ON[i] !== to[i]) { ON[i] = to[i] > ON[i] ? Math.min(to[i], ON[i] + step) : Math.max(to[i], ON[i] - step); moves = true; }
  if (moves) show();
  return moves;
}
onLight(level => { full = level; show(); });
