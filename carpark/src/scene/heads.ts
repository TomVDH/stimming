// The lamps of the cars on the street: two headlight beams, and the lit lamps on the body.
// The cars behind the next one show their lit lamps only, for a beam costs time in every pixel.
import { Color, Vector3 } from 'three';
import type { Spot } from '../lane.ts';
import { T } from '../gpu.ts';
import { look, site } from '../site.ts';
import { lightCar, noseOfCar, swayOf } from './cars.ts';
import { fall, shine, WARM as LAMP } from './glow.ts';
import { night } from './light.ts';

/** The headlights' strength; the Dev sheet (?dev) edits it. */
export const HEADS = { light: 26 };
// At a turntable one car comes out and one goes in. With a line, the next one is there too.
const BEAMS = site.doors.reduce((n, { through }) => n + (through === 'out' ? 1 : through || !site.line ? 2 : 3), 0), WARM = new Color(LAMP);

// Each car's pair of beams: the middle of the nose, the way they point, and their light.
const beams = Array.from({ length: BEAMS }, () => {
  const at = new Vector3(), way = new Vector3(1, 0, 0), color = new Color(0);
  return { at, way, color, uAt: T.uniform(at), uWay: T.uniform(way), uColor: T.uniform(color) };
});
// The beams reach this far, in metres.
const REACH = 24;
shine((p, add) => {
  const { cross, dot, If, max, mix, smoothstep, vec3 } = T;
  const out = look.outside(p).toVar(), n = T.normalWorldGeometry.toVar();
  for (const { uAt, uWay, uColor } of beams) {
    const off = uAt.sub(p).toVar();
    // Most pixels lie behind the lamps or out of reach.
    If(out.mul(uColor.r).greaterThan(0).and(dot(off, uWay).lessThan(off.length().mul(-0.5))).and(dot(off, off).lessThan(REACH * REACH)), () => {
      const across = cross(uWay, vec3(0, 1, 0)).normalize().toVar();
      for (const s of [-0.6, 0.6]) {
        const q = off.add(across.mul(s)).toVar(), d = q.length().toVar(), to = q.div(d).toVar();
        // A dipped beam is dark above the lamp's own height.
        const fan = smoothstep(Math.cos(0.62), 0.99, dot(to, uWay).negate()).mul(mix(0.06, 1, smoothstep(-0.04, 0.03, to.y))).toVar();
        If(fan.greaterThan(0.004).and(dot(to, n).greaterThan(0)), () => {
          add(to, uColor.mul(out).mul(fan).mul(fall(max(d, 0.8), REACH, 1.6)).toVar());
        });
      }
    });
  }
});

/** A car on the street, its place, how far its lamps are on, and how far they light the street. turn: its indicator, 1 for left, -1 for right. */
export interface Lit { c: number; spot: Spot; y: number; level: number; beam: number; turn: number }
/** Lights the lamps of these cars. */
export function setHeads(list: Lit[]) {
  let used = 0;
  for (const l of beams) l.color.setScalar(0);
  for (const it of list) {
    const level = it.level * night(), l = it.beam ? beams[used++] : undefined;
    lightCar(it.c, level, it.turn);
    if (!level || !l) continue;
    l.color.copy(WARM).multiplyScalar(HEADS.light * level * it.beam);
    const { x, z, h } = it.spot, cos = Math.cos(h), sin = Math.sin(h), lamp = noseOfCar(it.c), nose = lamp.x + 0.05;
    l.at.set(x + cos * nose, it.y + lamp.y, z - sin * nose);
    // The beam looks down a little, and follows the nose.
    l.way.set(cos, swayOf(it.c).pitch - 0.05, -sin).normalize();
  }
}
