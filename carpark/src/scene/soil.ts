// The soil under a garage, and the round holes that a cut opens.
import { Vector2 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { type N, T } from '../gpu.ts';
import { concrete, matt, skin } from './steel.ts';
import type { Surface } from './steel.ts';

/** The part of a circle behind the plane z = cut, from left to right, in plan. The plan's y is -z. */
export function behind(r: number, cut: number, mid = 0, n = 56): Vector2[] {
  const end = Math.PI - Math.acos(cut / r);
  return Array.from({ length: n + 1 }, (_, i) => { const a = end * (2 * i / n - 1); return new Vector2(mid + r * Math.sin(a), r * Math.cos(a)); });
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
/** Earth in layers, by its depth. */
export const soil = skin(new MeshStandardNodeMaterial(), earth);
