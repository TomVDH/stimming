// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Pea: a near-round bead, finely dimpled, with a small scar on one side.
// It follows sdPea and the k == 5 look in index.html.
import { BufferGeometry, Mesh, MeshPhysicalNodeMaterial, SphereGeometry } from 'three/webgpu';
import { abs, float, length, mix, mx_noise_float, positionLocal, smoothstep, step, uniform, vec2, vec3 } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';
import { spikes } from '../spikes.ts';

// TSL helpers: an OKLCH colour, a 0 to 1 noise, a smoothstep that runs either way.
const ss = (a: number, b: number, x) => (a < b ? smoothstep(a, b, x) : float(1).sub(smoothstep(b, a, x)));
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
const n01 = (p) => mx_noise_float(p).mul(0.75).add(0.5).clamp(0, 1);
// Cooking deepens every thing a little toward brown, as shadeThing does.
const deepen = (c, t) => c.mul(mix(vec3(1, 1, 1), vec3(0.92, 0.84, 0.76), smoothstep(0, 1, t).mul(0.45)));

// The bead at swell s: each vertex moves out along its direction to the surface.
function bead(s: number) {
  const g = new SphereGeometry(1, 40, 28), p = g.attributes.position;
  for (let v = 0; v < p.count; v++) {
    const ux = p.getX(v), uy = p.getY(v), uz = p.getZ(v);
    const k = Math.hypot(ux, uy * 1.08, uz * 0.97);
    let l = 0.04;
    for (let it = 0; it < 3; it++) {
      const x = ux * l, y = uy * l, z = uz * l;
      // Fine dimples, and the scar pressed in on the +z side.
      const r = 0.04 + s - 0.0012 * Math.sin(x * 120 + 1.3) * Math.sin(z * 110 + y * 60) - 0.0025 * Math.exp(-(x * x + y * y) / 0.00006) * (z > 0 ? 1 : 0);
      l = r / k;
    }
    if (spikes.cook) {
      const fold = Math.sin(ux * 14 + 2 * Math.sin(uy * 5) + uz * 4);
      l -= s * 0.39 * Math.max(0, fold) ** 2;
    }
    p.setXYZ(v, ux * l, uy * l, uz * l);
  }
  g.computeVertexNormals();
  return g;
}
// Moves a geometry between its raw and cooked shapes.
function cooker(g: BufferGeometry, done: BufferGeometry) {
  const pa = g.attributes.position, na = g.attributes.normal;
  const p0 = Float32Array.from(pa.array), p1 = done.attributes.position.array;
  const n0 = Float32Array.from(na.array), n1 = done.attributes.normal.array;
  done.computeBoundingSphere();
  g.boundingSphere = done.boundingSphere;
  return (t: number) => {
    for (let i = 0; i < p0.length; i++) { pa.array[i] = p0[i] + (p1[i] - p0[i]) * t; na.array[i] = n0[i] + (n1[i] - n0[i]) * t; }
    pa.needsUpdate = true; na.needsUpdate = true;
  };
}

export const thing: ThingModule = {
  id: 'pea',
  build() {
    const t = uniform(0);
    const p = positionLocal;
    // A bright, glossy green, softly mottled, paler round the rim.
    const mat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    let c = C(0.7, 0.18, 135).mul(float(0.92).add(n01(p.mul(60)).mul(0.12)));
    c = mix(c, C(0.82, 0.14, 125), smoothstep(0.03, 0.04, length(p.xy)).mul(0.3));
    // The scar: a pale oval with a dark seam down it.
    const h = length(p.xy.div(vec2(1, 0.55))), front = step(0, p.z);
    c = mix(c, C(0.8, 0.08, 105), ss(0.009, 0.006, h).mul(front));
    c = c.mul(float(1).sub(ss(0.0025, 0, abs(p.x)).mul(step(h, 0.007)).mul(front).mul(0.4)));
    c = mix(c, C(0.6, 0.12, 118), t.mul(0.6));
    mat.colorNode = deepen(c, t);
    mat.roughnessNode = mix(float(0.16), float(0.3), t).mul(mix(float(1), float(0.7), t));

    const g = bead(0), done = bead(0.012);
    const grow = cooker(g, done);
    done.dispose();
    let last = -1;
    return {
      root: new Mesh(g, mat),
      cook(v: number) {
        t.value = v;
        if (Math.abs(v - last) > 0.002) { last = v; grow(v); }
      },
      dispose() { g.dispose(); mat.dispose(); },
    };
  },
};
