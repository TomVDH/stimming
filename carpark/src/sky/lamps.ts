// The Sky garage's lamps: a tube in each car's room, a round lamp in each living room, one on each car lift, and the lobby's line of light.
import { BoxGeometry, type BufferGeometry, Color, CylinderGeometry, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { T } from '../gpu.ts';
import { fall, shine } from '../scene/glow.ts';
import { bounce, LIGHT, onLight, strip, WARM } from '../scene/light.ts';
import { box, weld } from '../scene/steel.ts';
import { scene } from '../scene/world.ts';
import { FLATS, levelOf, levelY, LIFT, LIVING, ROOM, sideOf, signOf } from './dims.ts';
import { BOWL, CAB, cabs, inLobby, inside, lampLevel, lampsBy, LOBBY, ON, TUBE } from './lampmap.ts';
import { LAMPS, wanted } from './sensors.ts';

/** The light of the living rooms and of the lobby, against a lamp of the kit. */
export const HOME = { rooms: 0.8, lobby: 0.45 };
const AMBER = new Color(1, 0.66, 0.36);
const uStrip = T.uniform(strip), uBounce = T.uniform(bounce), uRooms = T.uniform(HOME.rooms), uLobby = T.uniform(HOME.lobby), uAmber = T.uniform(AMBER);
shine((p, add, builder) => {
  const { clamp, If, max, mix, vec3 } = T, inn = inside(p).toVar(), lobby = inLobby(p).toVar();
  builder.context.irradiance.addAssign(uBounce.mul(inn).mul(lampLevel(p).add(0.12)));
  If(inn.greaterThan(0), () => {
    for (const { to, on, warm } of lampsBy(p)) If(on.greaterThan(0), () => {
      const d = max(to.length(), 1e-4).toVar(), way = to.div(d).toVar();
      // A tube's housing keeps most light from going up. A round lamp shines all round.
      const down = warm ? T.float(1) : mix(0.15, 1, clamp(way.y.mul(2).add(0.4), 0, 1));
      const light = warm ? uStrip.mul(uAmber).mul(uRooms) : uStrip;
      add(way, light.mul(on).mul(down).mul(fall(d, warm ? 6.5 : 6, 1)).mul(1.15).toVar());
    });
  });
  If(lobby.greaterThan(0), () => {
    const to = vec3(clamp(p.x, -LOBBY.half, LOBBY.half).sub(p.x), T.float(LOBBY.y).sub(p.y), p.z.negate()).toVar(), d = max(to.length(), 1e-4).toVar();
    add(to.div(d).toVar(), uStrip.mul(uLobby).mul(lobby).mul(fall(d, 8, 1)).mul(1.6).toVar());
  });
});

const at = new Matrix4();
const tubes = new InstancedMesh(new BoxGeometry(2 * TUBE.half, 0.03, 0.06), new MeshBasicMaterial(), FLATS), bowls = new InstancedMesh(new CylinderGeometry(0.3, 0.3, 0.16, 24), new MeshBasicMaterial(), FLATS), rings = new InstancedMesh(new BoxGeometry(1.6, 0.04, 0.12), new MeshBasicMaterial(), 2);
for (let p = 0; p < FLATS; p++) {
  const s = signOf(sideOf(p)), y = levelY(levelOf(p));
  tubes.setMatrixAt(p, at.makeTranslation(s * ROOM, y + TUBE.high, 0));
  bowls.setMatrixAt(p, at.makeTranslation(s * LIVING, y + BOWL, 0));
}
tubes.frustumCulled = bowls.frustumCulled = rings.frustumCulled = false;
scene.add(tubes, bowls, rings);
/** Puts the lamp of the lift on a side over its deck at a height y. */
export function setCab(side: number, y: number) {
  cabs[side].x = y;
  rings.setMatrixAt(side, at.makeTranslation(signOf(side) * LIFT, y + CAB, 0));
  rings.instanceMatrix.needsUpdate = true;
}
const line: BufferGeometry[] = [], glow = new MeshBasicMaterial();
box(line, 2 * LOBBY.half, 0.04, 0.08, 0, LOBBY.y, 0);
weld(line, glow);

// The light of a full lamp, by the hour.
let full = 0;
const hue = new Color(), to = new Float32Array(LAMPS), tone = (on: number) => hue.copy(WARM).multiplyScalar(0.1 + full * on);
function show() {
  for (let p = 0; p < FLATS; p++) { tubes.setColorAt(p, tone(ON[p])); bowls.setColorAt(p, tone(0.55 * ON[FLATS + p]).multiply(AMBER)); }
  for (const s of [0, 1]) rings.setColorAt(s, tone(ON[2 * FLATS + s]));
  tubes.instanceColor!.needsUpdate = bowls.instanceColor!.needsUpdate = rings.instanceColor!.needsUpdate = true;
  glow.color.copy(tone(HOME.lobby));
}
/** Fades the lamps by dt seconds, at the time now in seconds. lit: the flats that a side works for, or null at rest. home: 1 while an owner is there. Returns true while one still changes. */
export function stepLamps(dt: number, now: number, lit: (side: number) => number[] | null, home: ArrayLike<number>): boolean {
  const step = dt / Math.max(LIGHT.fade, 1e-3);
  let moves = false;
  wanted(to, now, lit, home);
  for (let i = 0; i < LAMPS; i++) {
    const was = ON[i];
    if (was === to[i]) continue;
    ON[i] = to[i] > was ? Math.min(to[i], was + step) : Math.max(to[i], was - step);
    moves = true;
  }
  if (moves) show();
  return moves;
}
/** Sets every lamp at once, for a new tower. */
export const jump = (home: ArrayLike<number>) => { wanted(to, 0, () => null, home); ON.set(to); show(); };
export const setHome = () => { uRooms.value = HOME.rooms; uLobby.value = HOME.lobby; show(); };
onLight(level => { full = level; show(); });
