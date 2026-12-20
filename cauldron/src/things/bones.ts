// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Fish bones, as sdBones: a beaded spine and thin ribs that curve back.
// A skull with eye holes and an open jaw sits at +x.
// A fan of tail rays sits at -x.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalNodeMaterial, SphereGeometry, Vector3 } from 'three/webgpu';
import { abs, clamp, float, fract, length, mix, mx_noise_float, positionLocal, vec3 } from 'three/tsl';
import { col3, latheX, lch, tube } from './lib.ts';
import type { ThingModule } from './types.ts';

const C = (L: number, c: number, h: number) => col3(lch(L, c, h));
const ss = (a: number, b: number, x) => { const t = clamp(x.sub(a).div(b - a), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const ssj = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

// Smooth max of two radii, as smin of two distances.
const smax = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };

// A path through points, straight between them; t runs 0 to 1.
const poly = (pts: Vector3[]) => (t: number) => {
  const f = Math.min(t, 0.9999) * (pts.length - 1), i = Math.floor(f);
  return pts[i].clone().lerp(pts[i + 1], f - i);
};

// Joins indexed geometries with positions and normals into one.
function merge(list: BufferGeometry[]): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (const g of list) {
    const base = pos.length / 3, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
    const ix = g.index!;
    for (let i = 0; i < ix.count; i++) idx.push(base + ix.getX(i));
    g.dispose();
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

// An ellipsoid of radii r at c.
function ellipsoid(c: Vector3, r: Vector3, w: number, h: number): SphereGeometry {
  const g = new SphereGeometry(1, w, h);
  g.deleteAttribute('uv');
  g.scale(r.x, r.y, r.z);
  g.translate(c.x, c.y, c.z);
  return g;
}

// Pushes the vertices inside a ball of radius rc at c in along their normals.
// The surface then follows the ball: a socket cut into the bone.
function dent(g: BufferGeometry, c: Vector3, rc: number) {
  const p = g.attributes.position, n = g.attributes.normal, v = new Vector3(), nv = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const w = v.clone().sub(c);
    if (w.length() >= rc) continue;
    nv.fromBufferAttribute(n, i);
    const b = w.dot(nv), t = b + Math.sqrt(Math.max(b * b - w.lengthSq() + rc * rc, 0));
    v.addScaledVector(nv, -t);
    p.setXYZ(i, v.x, v.y, v.z);
  }
}

export const thing: ThingModule = {
  id: 'bones',
  build() {
    const parts: BufferGeometry[] = [];

    // The spine: a rod of radius 0.0045 with a bead at each vertebra.
    const spineR = (x: number) => {
      const xc = Math.min(Math.max(x, -0.25), 0.16), rod = Math.sqrt(Math.max(0.0045 ** 2 - (x - xc) ** 2, 0));
      const k = Math.min(Math.max(Math.round(x / 0.021), -12), 7), dx = (x - k * 0.021) / 0.0075;
      const bead = dx * dx < 1 ? 0.0085 * Math.sqrt(1 - dx * dx) : 0;
      // Blend only where both parts are present, so the ends still close.
      return rod <= 0 ? bead : bead <= 0 ? rod : smax(rod, bead, 0.004);
    };
    const spine = latheX(spineR, -0.2595, 0.1645, 100, 6);
    spine.deleteAttribute('uv');
    parts.push(spine);

    // The ribs: longest mid-body, shorter toward the tail; each bends back.
    for (let k = -8; k <= 4; k++) {
      const len = (0.035 + 0.06 * ssj(-8, 1, k)) * (1 - 0.25 * ssj(2, 4, k));
      for (const sz of [1, -1]) {
        const o = V(k * 0.026, 0, 0);
        const path = poly([o, o.clone().add(V(-0.006, -0.004, sz * len * 0.55)), o.clone().add(V(-0.03, -0.01, sz * len))]);
        parts.push(tube(path, t => t < 0.5 ? 0.0034 - 0.0012 * t : 0.0028 - 0.0032 * (t - 0.5), 4, 5, false));
      }
    }

    // The tail: five thin rays in a fan.
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + (i - 2) * 0.32, o = V(-0.25, 0, 0);
      parts.push(tube(poly([o, o.clone().add(V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.1))]), t => 0.004 - 0.0025 * t, 3, 5));
    }

    // The skull: a crown with two eye sockets that open upward.
    const crown = ellipsoid(V(0.195, 0.004, 0), V(0.05, 0.03, 0.05), 24, 16);
    for (const sz of [1, -1]) dent(crown, V(0.222, 0.024, sz * 0.028), 0.015);
    parts.push(crown);

    // The snout: an upper jaw and a lower jaw, gaping at the front.
    parts.push(ellipsoid(V(0.255, 0.006, 0), V(0.055, 0.011, 0.028), 16, 8));
    const jaw = ellipsoid(V(0.25, -0.01, 0), V(0.05, 0.007, 0.024), 14, 6);
    jaw.rotateZ(-0.08);
    parts.push(jaw);

    // A ridge along the crown.
    parts.push(tube(poly([V(0.16, 0.03, 0), V(0.27, 0.012, 0)]), () => 0.004, 4, 5));

    // The gill cover: a thin upright arc behind the eye.
    const a0 = Math.acos(-0.2);
    const gill = tube(t => { const a = a0 + t * (2 * Math.PI - 2 * a0); return V(0.2 + 0.05 * Math.cos(a), 0, 0.05 * Math.sin(a)); }, () => 0.002, 12, 6);
    // The arc lies at y = 0, so a y scale makes its section 0.004 by 0.024.
    gill.scale(1, 6, 1);
    gill.computeVertexNormals();
    parts.push(gill);

    const geo = merge(parts);

    // Ivory, a little see-through, darker at the joints of the spine.
    const p = positionLocal;
    let c = C(0.92, 0.025, 85).mul(float(0.94).add(n3(p.mul(40)).mul(0.08)));
    const vb = abs(fract(p.x.div(0.021).add(0.5)).sub(0.5));
    c = c.mul(float(1).sub(ss(0.15, 0.3, vb).mul(ss(0.012, 0, length(p.yz))).mul(0.12)));
    // The skull is a warmer cream.
    c = mix(c, C(0.85, 0.04, 75), ss(0.14, 0.18, p.x));
    // The eye sockets are dark inside.
    c = c.mul(float(1).sub(ss(0.018, 0.01, length(vec3(p.x.sub(0.222), p.y.sub(0.024), abs(p.z).sub(0.028)))).mul(0.7)));

    const mat = new MeshPhysicalNodeMaterial({ metalness: 0, roughness: 0.28 });
    mat.colorNode = c;
    mat.emissiveNode = C(0.9, 0.03, 85).mul(0.04);

    const root = new Group();
    root.add(new Mesh(geo, mat));
    return {
      root,
      // Bones do not change as they cook.
      cook() {},
      animate(b, dt, w) {
        const drift = w.reduced ? 0 : Math.min(1, Math.hypot(b.vx, b.vz));
        root.rotation.x = drift * Math.sin(b.age * 4 + b.seed) * 0.48;
        root.position.y = -b.cook * 0.032;
      },
      dispose() { geo.dispose(); mat.dispose(); },
    };
  },
};
