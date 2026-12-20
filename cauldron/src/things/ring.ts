// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Onion ring, as sdRing: two flat bands, one inside the other.
// Each band is not quite round.
// The inner band sits a little off-centre.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial } from 'three/webgpu';
import { abs, atan, clamp, float, mix, mx_noise_float, positionLocal, sin, uniform } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
const ss = (a: number, b: number, x) => { const t = clamp(x.sub(a).div(b - a), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);

// One band, as ringBand: a rounded section swept round a wobbly circle.
// The section is 0.009 wide, 0.022 high, with 0.003 round corners.
function band(R: number, ph: number, ox: number, oz: number): BufferGeometry {
  const A = 56, rr = 0.003, cx = 0.0045 - rr, cy = 0.011 - rr;
  // The section runs counter-clockwise in (radius, y).
  const sec: [number, number][] = [];
  for (const [sx, sy, a0] of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]) {
    for (let k = 0; k < 3; k++) {
      const a = (a0 + k * 45) * Math.PI / 180;
      sec.push([sx * cx + rr * Math.cos(a), sy * cy + rr * Math.sin(a)]);
    }
  }
  const P = sec.length, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i < A; i++) {
    const a = i / A * Math.PI * 2;
    const r = R * (1 + 0.05 * Math.sin(a * 2 + ph) + 0.02 * Math.sin(a * 5 + ph * 2));
    for (const [dr, y] of sec) pos.push((r + dr) * Math.cos(a) + ox, y, (r + dr) * Math.sin(a) + oz);
  }
  // This order puts the normals outward.
  for (let i = 0; i < A; i++) for (let j = 0; j < P; j++) {
    const v00 = i * P + j, v01 = i * P + (j + 1) % P, v10 = ((i + 1) % A) * P + j, v11 = ((i + 1) % A) * P + (j + 1) % P;
    idx.push(v00, v01, v10, v10, v01, v11);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export const thing: ThingModule = {
  id: 'ring',
  build() {
    const outer = band(0.1, 0.3, 0, 0), inner = band(0.078, 2.1, 0.008, -0.005);

    const ck = uniform(0);
    const p = positionLocal, a = atan(p.z, p.x);
    // Pale cream with fine fibres across the band.
    let c = C(0.9, 0.035, 95).mul(float(0.94).add(sin(a.mul(90).add(n3(p.mul(40)).mul(3))).mul(0.06)));
    // The cut faces are brighter.
    c = mix(c, C(0.95, 0.02, 95), ss(0.006, 0.01, abs(p.y)));
    // Cooked, it turns golden, glossy and lit from within.
    c = mix(c, C(0.78, 0.09, 80), ck.mul(0.7));

    const mat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    mat.colorNode = c;
    mat.roughnessNode = mix(float(0.22), float(0.06), ck);
    mat.emissiveNode = C(0.85, 0.06, 85).mul(ck.mul(0.06));
    if (spikes.cook) {
      mat.transparent = true;
      mat.opacityNode = mix(float(0.86), float(0.58), ck);
      mat.depthWrite = false;
    }

    const root = new Group();
    root.add(new Mesh(outer, mat), new Mesh(inner, mat));
    return {
      root,
      cook(t: number) {
        ck.value = t;
        if (spikes.cook) {
          root.children[1].position.x = 0.09 * t * t;
          root.children[1].rotation.z = Math.sin(t * Math.PI) * 0.32;
        }
      },
      dispose() { outer.dispose(); inner.dispose(); mat.dispose(); },
    };
  },
};
