// The lamps of the cars on the street: two headlight beams, lit lenses and red tail lamps.
// The cars behind the next one show their lit glass only, for a beam costs time in every pixel.
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial, Vector3 } from 'three';
import type { Spot } from '../lane.ts';
import { T } from '../gpu.ts';
import { look, site } from '../site.ts';
import { swayMatrix } from './carkit.js';
import { lampsOf, swayOf } from './cars.ts';
import { fall, shine } from './glow.ts';
import { night } from './light.ts';
import { scene } from './world.ts';

/** The headlights' strength; the Dev sheet (?dev) edits it. */
export const HEADS = { light: 26 };
// At a turntable one car comes out and one goes in. With a line, the next one is there too.
const BEAMS = site.doors.reduce((n, { through }) => n + (through === 'out' ? 1 : through || !site.line ? 2 : 3), 0), CARS = site.doors.length * (3 + (site.line ?? 0)), WARM = new Color(0xffe9c8), RED = new Color(0xff2a14);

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

// The lit glass lies on the front of each lamp.
const glass = (n: number) => {
  const o = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial(), n);
  o.frustumCulled = false;
  // The colours exist from the start, so no shader compiles during a run.
  for (let i = 0; i < n; i++) o.setColorAt(i, WARM);
  o.count = 0;
  scene.add(o);
  return o;
};
const fronts = glass(2 * CARS), rears = glass(2 * CARS);
const at = new Matrix4(), lean = new Matrix4(), part = new Matrix4(), mid = new Vector3(), size = new Vector3(), hue = new Color();

/** A car on the street, its place, how far its lamps are on, and how far they light the street. */
export interface Lit { c: number; spot: Spot; y: number; level: number; beam: number }
/** Lights the lamps of these cars. */
export function setHeads(list: Lit[]) {
  let n = 0, used = 0;
  for (const l of beams) l.color.setScalar(0);
  for (const it of list) {
    const level = it.level * night(), l = it.beam ? beams[used++] : undefined;
    if (!level) continue;
    l?.color.copy(WARM).multiplyScalar(HEADS.light * level * it.beam);
    const { x, z, h } = it.spot, ground = it.y, cos = Math.cos(h), sin = Math.sin(h), { head, tail } = lampsOf(it.c);
    const nose = head.max.x + 0.05, y = ground + (head.min.y + head.max.y) / 2;
    l?.at.set(x + cos * nose, y, z - sin * nose);
    // The beam looks down a little, and follows the nose.
    const sway = swayOf(it.c);
    l?.way.set(cos, sway.pitch - 0.05, -sin).normalize();
    at.makeRotationY(h).setPosition(x, ground, z).multiply(swayMatrix(lean, sway));
    for (const s of [-1, 1]) {
      for (const [o, box, dx, tint, power] of [[fronts, head, 0.012, WARM, 5], [rears, tail, -0.012, RED, 0.9]] as const) {
        box.getCenter(mid);
        box.getSize(size);
        part.makeScale(size.x, size.y * 0.8, size.z * 0.9).setPosition(mid.x + dx, mid.y, s * mid.z);
        o.setMatrixAt(n, part.premultiply(at));
        o.setColorAt(n, hue.copy(tint).multiplyScalar(power * level));
      }
      n++;
    }
  }
  for (const o of [fronts, rears]) {
    o.count = n;
    o.instanceMatrix.needsUpdate = true;
    if (o.instanceColor) o.instanceColor.needsUpdate = true;
  }
}
