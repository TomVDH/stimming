// The lamps of the field: shades on nine wires between masts, and a tube in each cabin.
// Many real lights cost too much, so each pixel takes the four lamps round it.
import { BoxGeometry, type BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, TubeGeometry, Vector3 } from 'three';
import { type N, T } from '../gpu.ts';
import { fall, shine } from '../scene/glow.ts';
import { bounce, LIGHT, onLight, strip, WARM } from '../scene/light.ts';
import { box, painted, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { CABINS, cellX, cellZ, COLS, STREET } from './dims.ts';
import { ALL, cabinTube, cone, HANG, inCabin, lampLevel, lampsBy, ON, onField, ROOM } from './lampmap.ts';
import { ACROSS, acrossOf, LAMPS, wanted, WIRES, wireOf } from './sensors.ts';

/** The field lamps against a lamp of the kit, and a cabin's tube at rest. */
export const FIELD = { light: 2.6, cabin: 0.4 };
const uStrip = T.uniform(strip), uBounce = T.uniform(bounce), uField = T.uniform(FIELD.light);
shine((p, add, builder) => {
  const { If, max } = T, room = inCabin(p).toVar(), field = onField(p).mul(room.oneMinus()).toVar();
  builder.context.irradiance.addAssign(uBounce.mul(lampLevel(p)).mul(field.mul(0.4).add(room)));
  If(field.greaterThan(0), () => {
    for (const { at, on } of lampsBy(p)) If(on.greaterThan(0), () => {
      const q = at.sub(p).toVar(), d = max(q.length(), 1e-4).toVar(), to = q.div(d).toVar();
      add(to, uStrip.mul(uField).mul(on).mul(field).mul(cone(to)).mul(fall(d, 12, 1)).toVar());
    });
  });
  If(room.greaterThan(0), () => {
    const { at, on } = cabinTube(p), q = at.sub(p).toVar(), d = max(q.length(), 1e-4).toVar();
    add(q.div(d).toVar(), uStrip.mul(on).mul(room).mul(fall(d, 6, 1)).toVar());
  });
});

// The wires sag a little. A rod holds each lamp level.
const steel: BufferGeometry[] = [], wires: BufferGeometry[] = [];
const END = cellX(1) - 2.95, TOP = HANG.y + 0.75, SAG = 0.42, wireY = (x: number) => TOP - SAG * (1 - (x / END) ** 2);
const shades = new InstancedMesh(new CylinderGeometry(0.1, 0.34, 0.2, 20), painted, LAMPS), bulbs = new InstancedMesh(new CylinderGeometry(0.29, 0.29, 0.02, 20), new MeshBasicMaterial(), LAMPS);
for (let w = 0; w < WIRES; w++) {
  const z = cellZ(2 * w), cabin = CABINS.includes(2 * w), low = cabin ? ROOM.high + 0.2 : STREET;
  wires.push(new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const x = END * (1 - i / 4); return new Vector3(x, wireY(x), z); })), 24, 0.014, 5));
  for (const s of [-1, 1]) {
    // Over a cabin the mast stands on the roof.
    const x = s * (cabin ? END - 0.6 : END);
    box(steel, 0.13, TOP + 0.25 - low, 0.13, x, (TOP + 0.25 + low) / 2, z);
    if (cabin) box(wires, 0.6, 0.02, 0.02, s * (END - 0.3), TOP, z); else box(steel, 0.36, 0.05, 0.36, x, STREET + 0.025, z);
  }
}
for (let n = 0; n < LAMPS; n++) {
  const x = cellX(1 + acrossOf(n)), z = cellZ(2 * wireOf(n)), y = wireY(x);
  box(wires, 0.022, y - HANG.y - 0.18, 0.022, x, (y + HANG.y + 0.18) / 2, z);
  shades.setMatrixAt(n, new Matrix4().makeTranslation(x, HANG.y + 0.1, z));
  bulbs.setMatrixAt(n, new Matrix4().makeTranslation(x, HANG.y, z));
}
weld(steel, painted);
// One part list needs the same attributes in each part.
weld(wires.map(g => (g.index ? g.toNonIndexed() : g)), painted);

const tubes = new InstancedMesh(new BoxGeometry(2 * ROOM.tube, 0.04, 0.07), new MeshBasicMaterial(), 2 * CABINS.length);
for (const s of [0, 1]) for (const [k, r] of CABINS.entries()) tubes.setMatrixAt(s * CABINS.length + k, new Matrix4().makeTranslation(cellX(s ? COLS - 1 : 0), ROOM.high - 0.12, cellZ(r)));
shades.frustumCulled = bulbs.frustumCulled = tubes.frustumCulled = false;
scene.add(shades, bulbs, tubes);

// The light of a full lamp, by the hour.
let full = 0;
const hue = new Color(), tone = (on: number) => hue.copy(WARM).multiplyScalar(0.1 + full * on);
function show() {
  for (let i = 0; i < LAMPS; i++) bulbs.setColorAt(i, tone(1.3 * ON[i]));
  for (let i = LAMPS; i < ALL; i++) tubes.setColorAt(i - LAMPS, tone(ON[i]));
  bulbs.instanceColor!.needsUpdate = tubes.instanceColor!.needsUpdate = true;
}

const to = new Float32Array(ALL);
// busy: true for each cabin at work, out and then in.
function goals(now: number, lit: number[] | null, busy: boolean[]) {
  wanted(to, now, lit);
  for (let i = LAMPS; i < ALL; i++) to[i] = busy[i - LAMPS] ? 1 : FIELD.cabin;
}
goals(0, null, []);
ON.set(to);
/** Fades the lamps by dt seconds, at the time now in seconds. lit: the lamps over the cars that move, or null at rest. Returns true while one still changes. */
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
export const setField = () => { uField.value = FIELD.light; };
onLight(level => { full = level; show(); });
