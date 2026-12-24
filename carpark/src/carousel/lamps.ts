// The Carousel's lamps: an arc over each part of a ring, and one tube on the lift.
// Many real lights cost too much, so each pixel takes the two arcs nearest to it.
import { type BufferGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { T } from '../gpu.ts';
import { fall, shine } from '../scene/glow.ts';
import { bounce, LIGHT, onLight, strip, WARM } from '../scene/light.ts';
import { painted, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { LEVELS, levelY, MID } from './dims.ts';
import { ARC, arcsBy, inside, lampLevel, lift, ON, toLift } from './lampmap.ts';
import { glowHead } from './lift.ts';
import { arcsOf, firstOf, LAMPS, LEVEL, wanted } from './sensors.ts';
import { band } from './shapes.ts';

const uStrip = T.uniform(strip), uBounce = T.uniform(bounce);
/** The lift's tube against an arc, and its level at rest. */
export const HEADLAMP = { light: 1.5, rest: 0.3 };
const uHead = T.uniform(HEADLAMP.light);
shine((p, add, builder) => {
  const { clamp, If, max, mix } = T, inn = inside(p).toVar();
  builder.context.irradiance.addAssign(uBounce.mul(inn).mul(lampLevel(p)));
  // The housing keeps most light from going up.
  const down = (to: any) => mix(0.15, 1, clamp(to.y.mul(2).add(0.4), 0, 1));
  If(inn.greaterThan(0), () => {
    for (const { at, on } of arcsBy(p)) If(on.greaterThan(0), () => {
      const q = at.sub(p).toVar(), d = max(q.length(), 1e-4).toVar(), to = q.div(d).toVar();
      add(to, uStrip.mul(on).mul(inn).mul(down(to)).mul(fall(d, 7, 1)).toVar());
    });
    If(lift.on.greaterThan(0), () => {
      const q = toLift(p).toVar(), d = max(q.length(), 1e-4).toVar(), to = q.div(d).toVar();
      add(to, uStrip.mul(uHead).mul(lift.on).mul(inn).mul(down(to)).mul(fall(d, 9, 1)).toVar());
    });
  });
});

// The housings and the arcs. Each ring has its own bend.
const housing: BufferGeometry[] = [], turn = new Matrix4();
const sets = MID.map((r, i) => {
  const n = arcsOf(i), half = Math.PI / n - 0.09 / r, tubes = new InstancedMesh(band(r - 0.03, r + 0.03, -half, half, ARC - 0.02, ARC + 0.02), new MeshBasicMaterial(), LEVELS * n);
  for (let l = 0; l < LEVELS; l++) for (let k = 0; k < n; k++) {
    const a = 2 * Math.PI * k / n;
    tubes.setMatrixAt(l * n + k, turn.makeRotationY(a).setPosition(0, levelY(l), 0));
    housing.push(band(r - 0.06, r + 0.06, a - half - 0.02 / r, a + half + 0.02 / r, levelY(l) + ARC + 0.02, levelY(l) + ARC + 0.08));
  }
  tubes.frustumCulled = false;
  scene.add(tubes);
  return tubes;
});
weld(housing, painted);

// The tubes' light at full level, by the hour.
let full = 0;
const hue = new Color(), tone = (on: number) => hue.copy(WARM).multiplyScalar(0.12 + full * on);
function show() {
  for (const [i, tubes] of sets.entries()) {
    const n = arcsOf(i);
    for (let l = 0; l < LEVELS; l++) for (let k = 0; k < n; k++) tubes.setColorAt(l * n + k, tone(ON[l * LEVEL + firstOf(i) + k]));
    tubes.instanceColor!.needsUpdate = true;
  }
  glowHead(tone(lift.on.value));
}

const to = new Float32Array(LAMPS);
wanted(to, 0, null);
ON.set(to);
lift.on.value = HEADLAMP.rest;
const near = (was: number, goal: number, step: number) => (goal > was ? Math.min(goal, was + step) : Math.max(goal, was - step));
/** Fades the lamps by dt seconds, at the time now in seconds. lit: the arcs over the asked cars, or null at rest. Returns true while one still changes. */
export function stepLamps(dt: number, now: number, lit: number[] | null): boolean {
  const step = dt / Math.max(LIGHT.fade, 1e-3), head = lift.on.value as number, goal = lit ? 1 : HEADLAMP.rest;
  wanted(to, now, lit);
  let moves = head !== goal;
  lift.on.value = near(head, goal, step);
  for (let i = 0; i < LAMPS; i++) if (ON[i] !== to[i]) { ON[i] = near(ON[i], to[i], step); moves = true; }
  if (moves) show();
  return moves;
}
export const setHead = () => { uHead.value = HEADLAMP.light; };
onLight(level => { full = level; show(); });
