// Where the lamps of the Sky garage hang, how far each is on, and their light level at any point.
// Each car's room has a tube, each living room a round lamp, and each car lift its own lamp. The lobby is always lit.
import { Vector4 } from 'three';
import { type N, T } from '../gpu.ts';
import { BASE, FACE, FLATS, FLOORS, HIGH, LIFT, LIVING, ROOF, ROOM, WALL } from './dims.ts';
import { LAMPS } from './sensors.ts';

/** The height of a room's tube over the floor and half its length, the height of a living room's lamp and of a lift's, and the lobby's. */
export const TUBE = { high: 2.72, half: 2.1 }, BOWL = 2.2, CAB = 2.95, LOBBY = { y: 4.15, half: 13 };
/** How far each lamp is on, 0 to 1. */
export const ON = new Float32Array(LAMPS);
/** Each car lift: its height in x. */
export const cabs = [new Vector4(), new Vector4()];
const lampOn = T.uniformArray(ON, 'float'), cabAt = T.uniformArray(cabs, 'vec4');

const { abs, clamp, dot, floor, int, max, smoothstep, step, vec3 } = T;
const get = (i: N) => lampOn.element(int(i.add(0.5)));
/** From p to the lamps near it: the way, how far each is on, and 1 for the warm one of a living room. */
export function lampsBy(p: N): { to: N; on: N; warm: boolean }[] {
  const side = step(0, p.x).toVar(), x = abs(p.x).toVar(), l = clamp(floor(p.y.sub(BASE - 0.1).div(HIGH)), 0, FLOORS - 1).toVar(), n = l.mul(2).add(side).toVar();
  const y = l.mul(HIGH).add(BASE), up = step(BASE - 0.12, p.y), cab = cabAt.element(int(side.add(0.5))).x.toVar();
  // x counts from the middle here, so the sign comes back at the end.
  const s = side.mul(2).sub(1), way = (dx: N, dy: N, dz: N) => vec3(dx.mul(s), dy, dz).toVar();
  // The wall of the shaft stops the light of the rooms.
  const rooms = up.mul(step(x, WALL.room + 0.1)).toVar();
  return [
    { to: way(clamp(x, ROOM - TUBE.half, ROOM + TUBE.half).sub(x), y.add(TUBE.high).sub(p.y), p.z.negate()), on: get(n).mul(rooms).mul(step(WALL.core, x)).toVar(), warm: false },
    { to: way(T.float(LIVING).sub(x), y.add(BOWL).sub(p.y), p.z.negate()), on: get(n.add(FLATS)).mul(rooms).mul(step(WALL.core, x)).toVar(), warm: true },
    { to: way(T.float(LIFT).sub(x), cab.add(CAB).sub(p.y), p.z.negate()), on: get(side.add(2 * FLATS)).mul(step(WALL.room - 0.1, x)).mul(smoothstep(-1, 0, p.y.sub(cab))).toVar(), warm: false },
  ];
}
/** 1 in the tower. */
export const inside = T.Fn(([p]: N[]) => step(abs(p.x), WALL.side + 0.05).mul(step(abs(p.z), FACE + 0.02)).mul(step(-0.05, p.y)).mul(step(p.y, ROOF)));
/** 1 in the lobby. */
export const inLobby = T.Fn(([p]: N[]) => step(abs(p.x), WALL.room + 0.1).mul(step(abs(p.z), FACE + 0.02)).mul(step(-0.05, p.y)).mul(step(p.y, BASE - 0.12)));
/** The lamps' level at p, 0 to 1. */
export const lampLevel = T.Fn(([p]: N[]) => {
  const sum = inLobby(p).mul(0.5).toVar();
  for (const { to, on } of lampsBy(p)) sum.assign(max(sum, on.mul(smoothstep(2.4, 4.2, max(dot(to, to).sqrt(), 1e-3)).oneMinus())));
  return sum;
});
