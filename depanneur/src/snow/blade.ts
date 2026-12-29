// The snow shovel: a moulded scoop with a steel edge, an ash shaft and a D grip.
// The lip points to +z. The shaft climbs back to -z.
import { CatmullRomCurve3, CylinderGeometry, DoubleSide, Group, MeshStandardMaterial, TubeGeometry, Vector3 } from 'three/webgpu';
import { ok } from '../color.ts';
import { SHOVEL } from '../measures.ts';
import { bake, matte, put } from '../scene/kit.ts';
import { line, skin } from '../scene/loft.ts';

type P = [number, number, number];
const COLS = 72, ROWS = 14;
/** The section of the scoop: height and depth against the way from the lip to the top, 0 to 1. */
const RISE = line([[0, .004], [.2, .012], [.42, .062], [.62, .15], [.82, .255], [1, SHOVEL.high + .03]]);
const DEPTH = line([[0, .2], [.2, .118], [.42, .018], [.62, -.046], [.82, -.072], [1, -.06]]);

/** A place on the scoop. u runs across, -1 to 1; t runs from the lip to the top. */
function at(u: number, t: number): P {
  const a = Math.abs(u), corner = Math.max(0, (a - .84) / .16), up = t * (1 - .13 * corner * corner);
  // Seven ribs stiffen the back and fade at the lip and the top.
  const rib = .0045 * Math.cos(u * Math.PI * 7) * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - .12) / .8))) * (1 - corner);
  // The sides turn forward and hold the snow.
  return [u * SHOVEL.width / 2, RISE(up) + rib * .5, DEPTH(up) + rib + .045 * a ** 9 * Math.min(1, t * 2.4)];
}

const rod = (points: P[], r: number, closed = false) => new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p)), closed), closed ? 36 : 28, r, 10, closed);

export function shovel(): Group {
  const g = new Group();
  const plastic = new MeshStandardMaterial({ color: ok(.76, .16, 82), roughness: .42, side: DoubleSide });
  const steel = new MeshStandardMaterial({ color: ok(.72, .006, 250), roughness: .34, metalness: .55, side: DoubleSide });
  const ash = matte(.6, .07, 68, .55), black = matte(.2, .008, 260, .45);
  const across = Array.from({ length: COLS + 1 }, (_, i) => i / COLS * 2 - 1), along = Array.from({ length: ROWS + 1 }, (_, j) => j / ROWS);
  skin(g, across.map(u => along.map(t => at(u, t))), () => plastic);
  // The worn strip folds round the lip.
  skin(g, across.map(u => [[.075, .004], [0, .004], [-.02, 0], [0, -.003], [.075, -.003]].map(([t, off]): P => { const [x, y, z] = at(u, Math.max(0, t)); return [x * 1.004, y + off, z + (t < 0 ? .006 : 0)]; })), () => steel);
  // A rolled rim runs up one side, over the top and down the other.
  const rim = [...along.slice(1).map(t => at(-1, t)), ...across.slice(1, -1).filter((_, i) => i % 4 === 3).map(u => at(u, 1)), ...along.slice(1).reverse().map(t => at(1, t))];
  put(g, new TubeGeometry(new CatmullRomCurve3(rim.map(p => new Vector3(...p))), 120, .0065, 8), plastic);

  // The shaft leaves the back in a moulded socket. on() is a place along it, in metres.
  const foot = new Vector3(0, .235, -.075), way = new Vector3(0, .62, -.785).normalize();
  const on = (d: number, x = 0, sag = 0): P => [x, foot.y + way.y * d - sag, foot.z + way.z * d];
  const tilt = Math.atan2(way.z, way.y);
  const collar = (r1: number, r0: number, long: number, d: number, mat = plastic) => { const m = put(g, new CylinderGeometry(r1, r0, long, 18), mat, ...on(d)); m.rotation.x = tilt; };
  collar(.0225, .032, .16, .12);
  collar(.025, .025, .018, .2, black);
  // Two struts brace the socket behind the back: none shows through it.
  for (const side of [-1, 1]) {
    const [x, y, z] = at(side * .3, .72);
    put(g, rod([[x, y, z - .013], [side * .05, .262, -.102], on(.12, side * .012, .01)], .0085), plastic);
  }
  put(g, rod([on(.14), on(.45, 0, .012), on(.85, 0, .014), on(1.27)], .0165), ash);
  // The D grip: a neck, two arms and a bar.
  collar(.0165, .021, .085, 1.27, black);
  put(g, rod([[0, 1.3], [.042, 1.322], [.064, 1.36], [.062, 1.408], [0, 1.418], [-.062, 1.408], [-.064, 1.36], [-.042, 1.322]].map(([x, d]) => on(d, x)), .0125, true), black);
  return bake(g);
}
