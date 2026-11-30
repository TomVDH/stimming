// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Anti-gravity drop, as sdLift: a drop that falls up, round below, its point at +y.
// It glows green, unlit, with bright strands and specks rising through it.
// It wobbles as a liquid does; two small droplets trail beneath it.
import { Group, LatheGeometry, Mesh, MeshBasicNodeMaterial, SphereGeometry, Vector2 } from 'three/webgpu';
import { abs, float, length, mix, mx_noise_float, normalLocal, positionLocal, sin, smoothstep, time, vec3 } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';

// The drop's outline in (radius, height), as a 2D signed distance.
function sdRCone2(px: number, py: number, ay: number, by: number, r1: number, r2: number) {
  // sdRCone from index.html, with a along y and the point in the xy plane.
  const bay = by - ay, l2 = bay * bay, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pay = py - ay, y = pay * bay, z = y - l2;
  const x2 = (px * l2) ** 2 + (pay * l2 - bay * y) ** 2, y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const sd = (x: number, y: number) => smin(Math.hypot(x, y) - 0.04, sdRCone2(x, y, 0, 0.07, 0.03, 0.003), 0.02);

export const thing: ThingModule = {
  id: 'lift',
  build() {
    const root = new Group();

    // March out from a point inside along each angle to find the outline.
    const pts: Vector2[] = [];
    const cy = 0.012, n = 72;
    for (let i = 0; i <= n; i++) {
      // Angles bunch toward the top, where the point is sharp.
      const th = Math.PI * Math.pow(i / n, 0.8), dx = Math.sin(th), dy = -Math.cos(th);
      let lo = 0, hi = 0.1;
      for (let j = 0; j < 40; j++) { const m = (lo + hi) / 2; if (sd(dx * m, cy + dy * m) < 0) lo = m; else hi = m; }
      pts.push(new Vector2(i === 0 || i === n ? 0 : Math.max(dx * lo, 1e-4), cy + dy * lo));
    }
    const drop = new LatheGeometry(pts, 48);
    drop.computeVertexNormals();
    const dot1 = new SphereGeometry(0.006, 12, 8), dot2 = new SphereGeometry(0.0035, 10, 6);

    // The glow: brightest low down, with strands and specks that rise.
    const p = positionLocal;
    const st = smoothstep(0.16, 0, abs(mx_noise_float(p.mul(55).add(vec3(0, time.mul(-2.5), 0)))));
    const sp = smoothstep(0.45, 0.62, mx_noise_float(p.mul(140).add(vec3(0, time.mul(-4), 0))));
    const glow = mix(col3(lch(0.92, 0.14, 165)).mul(1.5), col3(lch(0.72, 0.15, 185)).mul(0.9), smoothstep(-0.02, 0.06, p.y));
    const colour = glow.mul(float(0.8).add(st.mul(0.5)).add(sp.mul(0.8)));
    const mat = new MeshBasicNodeMaterial();
    mat.colorNode = colour;
    // The wobble: the top and bottom swell while the waist draws in.
    const ct = p.y.div(length(p).max(1e-4));
    mat.positionNode = p.add(normalLocal.mul(sin(time.mul(8)).mul(0.003).mul(ct.mul(ct).mul(1.5).sub(0.5))));
    root.add(new Mesh(drop, mat));
    const still = new MeshBasicNodeMaterial();
    still.colorNode = colour;
    const d1 = new Mesh(dot1, still), d2 = new Mesh(dot2, still);
    d1.position.set(0.004, -0.054, 0);
    d2.position.set(-0.002, -0.068, 0.002);
    root.add(d1, d2);

    return {
      root,
      // The drop does not cook.
      cook() {},
      dispose() { drop.dispose(); dot1.dispose(); dot2.dispose(); mat.dispose(); still.dispose(); },
    };
  },
};
