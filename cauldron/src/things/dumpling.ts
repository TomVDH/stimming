// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A dumpling: a half-moon whose sides pinch up into a pleated seam on top.
// Its spine bends into a crescent; cooking puffs it a little.
// As sdDumpling (drawn at 1.3 times) and thingLook k 54 in index.html.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial } from 'three/webgpu';
import { float, vec2, mix, smoothstep, length, clamp, uniform, positionLocal, mx_noise_float } from 'three/tsl';
import { lch, col3 } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

type P = [number, number, number];
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
// Perlin noise, shifted toward the 0-to-1 range of noise3.
const nz = (p) => clamp(mx_noise_float(p).mul(0.75).add(0.5), 0, 1);
const ss = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const K = 1.3;

// Rings of points become a closed mesh with two poles.
// The winding turns outward by the volume sign.
function skin(rings: P[][], p0: P, p1: P): BufferGeometry {
  const n = rings[0].length, R = rings.length, pos: number[] = [...p0], idx: number[] = [];
  for (const r of rings) for (const v of r) pos.push(...v);
  pos.push(...p1);
  const last = pos.length / 3 - 1;
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < n; j++) {
    const j2 = (j + 1) % n, a = 1 + i * n + j, b = 1 + i * n + j2, c = a + n, d = b + n;
    idx.push(a, c, b, b, c, d);
  }
  for (let j = 0; j < n; j++) {
    const j2 = (j + 1) % n;
    idx.push(0, 1 + j, 1 + j2, 1 + (R - 1) * n + j, last, 1 + (R - 1) * n + j2);
  }
  let v = 0;
  for (let k = 0; k < idx.length; k += 3) {
    const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3;
    v += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
  }
  if (v < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A point on the ellipsoid becomes a point on the dumpling.
// al is the polar angle from +x; ps turns round x.
function at(al: number, ps: number): P {
  const rx = 0.052 * Math.cos(al), ry = 0.032 * Math.sin(al) * Math.cos(ps), rz = 0.036 * Math.sin(al) * Math.sin(ps);
  const y = ry + 0.004, h = Math.min(Math.max(y / 0.034, 0), 1), h3 = h * h * h;
  // Higher up, the sides squeeze in to a thin, pleated seam.
  const z = rz / (1 + 2.6 * h3) + 0.0035 * Math.sin(rx * 430) * h3;
  // The spine bends into a crescent; the bottom is cut flat.
  const bx = Math.min(Math.max(rx, -0.06), 0.06);
  return [rx * K, Math.max(y, -0.01) * K, (z - 7 * bx * bx) * K];
}

function geo(): BufferGeometry {
  const N = 96, S = 64, rings: P[][] = [];
  for (let i = 1; i < N; i++) rings.push(Array.from({ length: S }, (_, j) => at(Math.PI * i / N, j / S * Math.PI * 2)));
  return skin(rings, at(0, 0), at(Math.PI, 0));
}

export const thing: ThingModule = {
  id: 'dumpling',
  build() {
    const ck = uniform(0), p = positionLocal;
    // The filling: a dark core under the skin, in the bent frame.
    const q = p.div(K), bx = clamp(q.x, -0.06, 0.06), qz = q.z.add(bx.mul(bx).mul(7));
    const fill = smoothstep(0.028, 0.008, length(vec2(q.x, qz.div(0.75)))).mul(smoothstep(0.026, 0.01, q.y));
    const fleck = smoothstep(0.62, 0.72, nz(p.mul(220))).mul(fill);
    // Raw: matte, floury dough.
    const raw = C(0.94, 0.018, 85).mul(nz(p.mul(300)).mul(0.08).add(0.94));
    // Cooked: glossy, the filling and chive flecks dark beneath the skin.
    let done = mix(C(0.88, 0.03, 88), C(0.66, 0.06, 45), fill.mul(0.45));
    done = mix(done, C(0.5, 0.1, 140), fleck.mul(0.6));
    const c = mix(raw, done, ck);
    const mat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    mat.colorNode = c;
    mat.roughnessNode = mix(float(0.55), float(0.16), ck);
    // Light passes through thin dough, so its shaded side stays warm.
    mat.emissiveNode = c.mul(C(0.8, 0.05, 70)).mul(mix(float(0.07), float(0.1), ck));
    const g = geo(), mesh = new Mesh(g, mat), root = new Group();
    root.add(mesh);
    return {
      root,
      cook(t: number) {
        t = Math.min(Math.max(t, 0), 1);
        // Cooking puffs it by 5 per cent.
        mesh.scale.setScalar(1 + 0.05 * t);
        if (spikes.cook) {
          const steam = ss(0.25, 0.64, t) - 0.68 * ss(0.72, 1, t);
          mesh.scale.set(1 + t * 0.06, 1 + steam * 0.35, 1 + steam * 0.18);
        }
        ck.value = ss(0, 0.8, t);
      },
      dispose() {
        g.dispose();
        mat.dispose();
      },
    };
  },
};
