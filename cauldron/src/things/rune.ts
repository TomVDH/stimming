// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Rune stone, as sdRune: a flat, worn slate pebble.
// A rune cuts into its top face: a stave with two arms raised from its middle.
import { Group, Mesh, MeshStandardNodeMaterial, SphereGeometry } from 'three/webgpu';
import { clamp, dot, float, length, min, mix, mx_noise_float, positionLocal, sin, smoothstep, step, time, uniform, vec2 } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';

const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);

// Distance to a segment in 2D, in JS.
function seg(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const pax = px - ax, pay = py - ay, bax = bx - ax, bay = by - ay;
  const h = Math.min(1, Math.max(0, (pax * bax + pay * bay) / (bax * bax + bay * bay)));
  return Math.hypot(pax - bax * h, pay - bay * h);
}
// The rune's distance in the xz plane, as runeD in index.html.
const runeJS = (x: number, z: number) => Math.min(seg(x, z, 0, -0.034, 0, 0.034), seg(x, z, 0, 0, -0.026, 0.03), seg(x, z, 0, 0, 0.026, 0.03));

// The same distance in TSL.
const segT = (q, a, b) => {
  const pa = q.sub(a), ba = b.sub(a);
  return length(pa.sub(ba.mul(clamp(dot(pa, ba).div(dot(ba, ba)), 0, 1))));
};
const runeT = (q) => min(segT(q, vec2(0, -0.034), vec2(0, 0.034)), min(segT(q, vec2(0, 0), vec2(-0.026, 0.03)), segT(q, vec2(0, 0), vec2(0.026, 0.03))));

// Value noise, 0 to 1, for the worn surface.
function hash(x: number, y: number, z: number) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
function vnoise(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const f = (v: number) => v * v * (3 - 2 * v), fx = f(x - ix), fy = f(y - iy), fz = f(z - iz);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash(ix + dx, iy + dy, iz + dz);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), fx), l(c(0, 1, 0), c(1, 1, 0), fx), fy), l(l(c(0, 0, 1), c(1, 0, 1), fx), l(c(0, 1, 1), c(1, 1, 1), fx), fy), fz);
}
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const thing: ThingModule = {
  id: 'rune',
  build() {
    const root = new Group();
    const g = new SphereGeometry(1, 128, 72);
    const pos = g.attributes.position;
    const rx = 0.07, ry = 0.024, rz = 0.056;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) * rx, y = pos.getY(i) * ry, z = pos.getZ(i) * rz;
      // A slight, uneven wear moves the surface in or out by a millimetre.
      const d = 0.002 * vnoise(x * 30, y * 30, z * 30) - 0.001;
      const nx = x / (rx * rx), ny = y / (ry * ry), nz = z / (rz * rz), nl = Math.hypot(nx, ny, nz) || 1;
      x -= nx / nl * d; y -= ny / nl * d; z -= nz / nl * d;
      // The cut: its floor lies at y 0.013, its walls a little soft.
      if (y > 0.013) y = y + (0.013 - y) * sstep(0.005, 0.0028, runeJS(x, z));
      pos.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();

    const p = positionLocal;
    // Dark slate with pale lichen low down.
    let c = col3(lch(0.36, 0.015, 250)).mul(float(0.85).add(n3(p.mul(40)).mul(0.25)));
    c = mix(c, col3(lch(0.7, 0.07, 110)), smoothstep(0.66, 0.74, n3(p.mul(25).add(4))).mul(step(p.y, 0.01)).mul(0.8));
    // The cut rune glows amber and breathes slowly.
    const gl = smoothstep(0.006, 0.002, runeT(p.xz)).mul(smoothstep(0.004, 0.012, p.y));
    c = mix(c, col3(lch(0.3, 0.06, 60)), gl);
    const mat = new MeshStandardNodeMaterial({ metalness: 0 });
    mat.colorNode = c;
    // The top is worn smooth.
    mat.roughnessNode = mix(float(0.7), float(0.4), smoothstep(0, 0.02, p.y));
    const charge = uniform(0);
    mat.emissiveNode = col3(lch(0.8, 0.17, 68)).mul(gl).mul(float(1.4).add(sin(time.mul(2)).mul(0.8)).add(charge));
    root.add(new Mesh(g, mat));

    return {
      root,
      // A rune stone does not cook.
      cook() {},
      animate(b, dt, w) {
        charge.value = w.reduced ? 0 : Math.max(0, 1 - (b.rt ?? 1) * 1.8) ** 2 * 4;
      },
      dispose() { g.dispose(); mat.dispose(); },
    };
  },
};
