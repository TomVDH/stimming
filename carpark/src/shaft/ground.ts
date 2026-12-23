// The ground: the soil in its layers, the round concrete walls, the pavement and the street.
// Each merged mesh has its points in world metres.
import { BufferAttribute, type BufferGeometry, ExtrudeGeometry, Shape, Vector2 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { type N, T } from '../gpu.ts';
import { cast } from '../scene/cast.ts';
import { box, concrete, matt, skin, weld } from '../scene/steel.ts';
import type { Surface } from '../scene/steel.ts';
import { CUT, DEEP, INNER, LEVELS, levelY, MID, OUTER, SOIL, STREET } from './dims.ts';

// The pavement's lower face, and the bottom plate's thickness.
const CAP = -0.3, PLATE = 0.5, GAP = 0.025;

// The part of a circle behind the cut, from left to right, in plan.
const arc = (mid: number, r: number, n = 56): Vector2[] => {
  const end = Math.PI - Math.acos(CUT / r);
  return Array.from({ length: n + 1 }, (_, i) => { const a = end * (2 * i / n - 1); return new Vector2(mid + r * Math.sin(a), r * Math.cos(a)); });
};
// A plan becomes a block between two heights. The plan's y is -z.
function rise(points: Vector2[], low: number, high: number): BufferGeometry {
  const g = new ExtrudeGeometry(new Shape(points), { depth: high - low, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, low, 0);
  // The surface shader reads uv as a shift, and the ground has none.
  g.setAttribute('uv', new BufferAttribute(new Float32Array(g.attributes.uv.count * 2), 2));
  return g;
}

// The layers: brown fill, ochre clay, grey gravel, stiff grey clay, then dark rock.
const LAYERS: [number, number][] = [[0, 0x6b563e], [-2.6, 0x9c7c58], [-9.5, 0x96908a], [-15.5, 0x7a766a], [-26, 0x625d58]];
const layers = T.Fn(() => {
  const { color, mix, mx_noise_float, mx_worley_noise_float, smoothstep, vec2, vec3 } = T, p = T.positionWorld;
  const along = p.x.add(p.z).toVar();
  // Each border waves, and the deep ones slope.
  const y = p.y.add(mx_noise_float(vec2(along.mul(0.11), 3)).mul(1.1)).add(mx_noise_float(vec2(along.mul(0.7), 9)).mul(0.16)).toVar();
  const slope = y.add(along.mul(0.09)).toVar();
  let c: N = color(LAYERS[0][1]);
  for (const [i, [top, hex]] of LAYERS.entries()) if (i) c = mix(c, color(hex), smoothstep(top + 0.12, top - 0.12, i > 2 ? slope : y));
  c = vec3(c).toVar();
  // Thin beds inside the layers.
  c.mulAssign(mx_noise_float(vec2(along.mul(0.05), slope.mul(2.6))).mul(0.22).add(1));
  // Pale stones lie in the gravel, and a few in the fill.
  const cell = mx_worley_noise_float(vec3(p.x, p.y.mul(1.6), p.z).mul(3.4)).toVar();
  const gravel = smoothstep(-9.3, -9.7, y).mul(smoothstep(-15.7, -15.3, slope)).add(smoothstep(-2.8, -2.4, y).mul(0.3));
  c.assign(mix(c, c.mul(1.7), smoothstep(0.33, 0.27, cell).mul(gravel).mul(0.8)));
  return c;
});
const earth: Surface = a => matt(concrete(0.7, 2.2, T.float(0.75)))({ ...a, color: layers() });
const soil = skin(new MeshStandardNodeMaterial(), earth);

const f = CUT, b = -SOIL.back, h = SOIL.half;
weld([
  rise([new Vector2(-h, -f), ...MID.flatMap(m => arc(m, OUTER)), new Vector2(h, -f), new Vector2(h, b), new Vector2(-h, b)], DEEP - PLATE, CAP),
  rise([new Vector2(-h, -f), new Vector2(h, -f), new Vector2(h, b), new Vector2(-h, b)], SOIL.low, DEEP - PLATE),
], soil);

// The walls, the bottom plates, and a ledge at each level.
const ring = (m: number, r: number, low: number, high: number) => rise([...arc(m, OUTER), ...arc(m, r).reverse()], low, high);
weld(MID.flatMap(m => [
  ring(m, INNER, DEEP, CAP),
  rise(arc(m, OUTER), DEEP - PLATE, DEEP),
  ...Array.from({ length: LEVELS }, (_, l) => ring(m, INNER - 0.09, levelY(l) - 0.24, levelY(l) - 0.06)),
]), cast);

// The pavement has a hole over each lift. Behind it, the street runs into the distance.
const slab: BufferGeometry[] = [], HOLE = 1.5, BACK = -3.0, SLAB = 6, ROAD = 66;
const pave = (x0: number, x1: number, z0: number, z1: number) => box(slab, x1 - x0 - GAP, STREET - CAP, z1 - z0 - GAP, (x0 + x1) / 2, (STREET + CAP) / 2, (z0 + z1) / 2);
const edges = [-h, ...MID.flatMap(m => [m - HOLE, m + HOLE]), h];
for (let i = 0; i < edges.length; i += 2) pave(edges[i], edges[i + 1], BACK, CUT);
pave(-h, 0, SOIL.back, BACK);
pave(0, h, SOIL.back, BACK);
for (let i = 0; i < ROAD / SLAB; i++) box(slab, 2 * h, 0.4, SLAB - GAP, 0, STREET - 0.2, SOIL.back - (i + 0.5) * SLAB);
weld(slab, cast);
