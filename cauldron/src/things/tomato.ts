// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Tomato: a ribbed, glossy globe with six curled sepals and a short, knuckled stem.
// It follows sdTomato and the k == 8 look in index.html.
import { BufferGeometry, Group, Mesh, MeshPhysicalNodeMaterial, SphereGeometry, Vector3 } from 'three/webgpu';
import { float, length, mix, mx_noise_float, positionLocal, smoothstep, step, uniform, vec3 } from 'three/tsl';
import { col3, lch, tube } from './lib.ts';
import type { ThingModule } from './types.ts';

const sstep = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

// TSL helpers: an OKLCH colour, a 0 to 1 noise, a smoothstep that runs either way.
const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
const n01 = (p) => mx_noise_float(p).mul(0.75).add(0.5).clamp(0, 1);
const ss = (a: number, b: number, x) => (a < b ? smoothstep(a, b, x) : float(1).sub(smoothstep(b, a, x)));
// Cooking deepens every thing a little toward brown, as shadeThing does.
const deepen = (c, t) => c.mul(mix(vec3(1, 1, 1), vec3(0.92, 0.84, 0.76), smoothstep(0, 1, t).mul(0.45)));

// lib.tube winds its faces inward; this turns them out.
function outward(g: BufferGeometry) {
  const ix = g.index.array;
  for (let i = 0; i < ix.length; i += 3) { const k = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = k; }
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

// The fruit at swell s: each vertex moves out along its direction to the surface.
function fruit(s: number) {
  const g = new SphereGeometry(1, 64, 44), p = g.attributes.position;
  for (let v = 0; v < p.count; v++) {
    const ux = p.getX(v), uy = p.getY(v), uz = p.getZ(v);
    const k = Math.hypot(ux, uy * 1.2, uz), a = Math.atan2(uz, ux);
    let l = 0.1;
    for (let it = 0; it < 4; it++) {
      const y = uy * l, q = (ux * ux + uz * uz) * l * l;
      // Soft ribs, strong at the shoulders and gone by the base.
      const rib = (Math.pow(Math.abs(Math.cos(3 * a + 0.4)), 0.7) - 0.6) * sstep(-0.04, 0.09, y);
      const r = 0.13 * (1 + 0.02 * Math.cos(5 * a)) + s + 0.012 * rib;
      // A dimple at the top where the stem sits, and a small scar at the base.
      const dent = (0.018 * Math.exp(-q / 0.0012) * (y > 0 ? 1 : 0) + 0.004 * Math.exp(-q / 0.0003) * (y < 0 ? 1 : 0)) / 0.82;
      l = (r - dent) / k;
    }
    p.setXYZ(v, ux * l, uy * l, uz * l);
  }
  g.computeVertexNormals();
  return g;
}

export const thing: ThingModule = {
  id: 'tomato',
  build() {
    const t = uniform(0);
    const group = new Group();
    const p = positionLocal;
    const blot = float(1).sub(t.mul(smoothstep(0.82, 0.92, n01(p.mul(25)))).mul(0.6));

    // Skin: glossy red, warming to orange round the stem, with fine pale specks.
    const skin = new MeshPhysicalNodeMaterial({ metalness: 0 });
    {
      let c = C(0.55, 0.21, 30).mul(float(0.95).add(n01(p.mul(40)).mul(0.06)));
      c = mix(c, C(0.66, 0.18, 55), smoothstep(0.05, 0.11, p.y).mul(0.55));
      c = mix(c, C(0.75, 0.12, 50), smoothstep(0.8, 0.88, n01(p.mul(140))).mul(0.35));
      // A tan star scar at the base.
      c = mix(c, C(0.55, 0.08, 70), ss(0.018, 0.008, length(p.xz)).mul(step(p.y, 0)));
      skin.colorNode = deepen(c.mul(blot), t);
      skin.roughnessNode = mix(float(0.08), float(0.25), t).mul(mix(float(1), float(0.7), t));
    }

    // Sepals and stem: green, a little downy, so dull.
    const green = new MeshPhysicalNodeMaterial({ metalness: 0 });
    green.colorNode = deepen(C(0.5, 0.13, 135).mul(float(0.85).add(n01(p.mul(40)).mul(0.25))).mul(blot), t);
    green.roughnessNode = mix(float(0.55), float(0.25), t).mul(mix(float(1), float(0.7), t));

    const body = fruit(0), done = fruit(0.012);
    const grow = cooker(body, done);
    done.dispose();
    group.add(new Mesh(body, skin));
    const geoms: BufferGeometry[] = [body];

    // Six thin sepals lie over the shoulders; each droops, then its tip lifts.
    for (let i = 0; i < 6; i++) {
      const b = i * 1.047 + 0.2 * Math.sin(i * 2.3);
      const g = new SphereGeometry(1, 16, 6);
      g.scale(0.038, 0.004, 0.011);
      g.translate(0.032, 0, 0);
      const sp = g.attributes.position;
      for (let v = 0; v < sp.count; v++) { const x = sp.getX(v); sp.setY(v, sp.getY(v) - x * x + 0.5 * Math.max(x - 0.05, 0)); }
      g.rotateY(b);
      g.translate(0, 0.1, 0);
      g.computeVertexNormals();
      group.add(new Mesh(g, green));
      geoms.push(g);
    }

    // A short, thick stem with a knuckle part way up.
    const s0 = new Vector3(0, 0.095, 0), s1 = new Vector3(0.006, 0.135, 0), s2 = new Vector3(0.03, 0.158, 0.005);
    const stem = outward(tube((u) => (u < 0.55 ? s0.clone().lerp(s1, u / 0.55) : s1.clone().lerp(s2, (u - 0.55) / 0.45)), (u) => (u < 0.55 ? 0.012 - 0.002 * u / 0.55 : 0.012 - 0.003 * (u - 0.55) / 0.45), 10, 10));
    group.add(new Mesh(stem, green));
    geoms.push(stem);

    let last = -1;
    return {
      root: group,
      cook(v: number) {
        t.value = v;
        if (Math.abs(v - last) > 0.002) { last = v; grow(v); }
      },
      dispose() {
        for (const g of geoms) g.dispose();
        skin.dispose(); green.dispose();
      },
    };
  },
};
