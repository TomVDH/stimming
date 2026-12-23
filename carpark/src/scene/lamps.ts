// The lamps: one strip lamp a bay on each floor of each row, at a beam beside the row.
// Hundreds of real lights cost too much, so each pixel takes the two strips nearest to it.
import { BoxGeometry, type BufferGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { dayAt } from '../../../shared/daytime.js';
import { B, F, R } from '../park.ts';
import { T } from '../gpu.ts';
import { BAY, bayX, floorY, rowZ, X0, zf } from './dims.ts';
import { fall, shine } from './glow.ts';
import { HUNG, inside, lampAt, lampLevel, LAMPS, ON, share, STRIP, stripZ } from './lampmap.ts';
import { box, painted, weld } from './steel.ts';
import { fill, key, rim, scene } from './world.ts';

/** The light's levels; the Dev sheet (?dev) edits them. */
export const LIGHT = { hour: 23, key: 4, fill: 1.4, lamp: 3.6, bounce: 0.22, fade: 0.5 };
const WARM = new Color(0xffecd2);
/** How far the car lamps are on at this hour, 0 to 1. */
export const night = () => share.value as number;

/** The strips' light, and the light that the walls and the pallets send back. */
export const strip = new Color(0);
const bounce = new Color(0), uStrip = T.uniform(strip), uBounce = T.uniform(bounce);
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

/**
 * Fades the strips by dt seconds. Returns true while one still changes.
 * With a car at bay x, floor y and row z, only its own box stays lit.
 */
export function stepLamps(dt: number, x = -1, y = -1, z = 0): boolean {
  const step = dt / Math.max(LIGHT.fade, 1e-3);
  let busy = false;
  for (let i = 0; i < LAMPS; i++) {
    // Between two boxes, both strips light the car.
    const near = Math.max(0, 1 - Math.abs(x - i % B)) * Math.max(0, 1 - Math.abs(y - Math.floor(i / B) % F)) * Math.max(0, 1 - Math.abs(z - Math.floor(i / (B * F))));
    const to = x < 0 ? 1 : Math.min(1, 1.6 * near), was = ON[i];
    ON[i] = to > was ? Math.min(to, was + step) : Math.max(to, was - step);
    // The array rounds to 32 bits, so a tiny gap counts as done.
    if (Math.abs(ON[i] - to) > 1e-4) busy = true;
  }
  showTubes();
  return busy;
}

/** Sets every light from the hour and the levels. */
export function setLight() {
  const d = dayAt(LIGHT.hour, { moon: 'high' });
  key.color.setRGB(d.light[0], d.light[1], d.light[2]);
  key.intensity = LIGHT.key * d.level;
  fill.intensity = LIGHT.fill * (0.12 + 0.88 * d.day);
  rim.intensity = 0.5 * (0.2 + 0.8 * d.day);
  strip.copy(WARM).multiplyScalar(LIGHT.lamp * d.lamps);
  bounce.copy(WARM).multiplyScalar(LIGHT.bounce * d.lamps);
  share.value = d.lamps;
  full = 5 * d.lamps * Math.min(1, LIGHT.lamp);
  showTubes();
}
setLight();
