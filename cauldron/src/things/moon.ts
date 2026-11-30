// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A moon pebble: a small grey ball with craters.
// Each crater is a bowl with a raised rim.
// The big craters have a central peak.
// Crater 0 is young and rayed.
import { BufferGeometry, Group, Mesh, MeshPhysicalNodeMaterial, SphereGeometry, Vector3 } from 'three/webgpu';
import { Fn, float, vec2, vec3, sin, cos, atan, exp, fract, floor, dot, mix, clamp, step, positionGeometry } from 'three/tsl';
import { lch, col3 } from './lib.ts';
import type { ThingModule } from './types.ts';

// The craters: direction and size, as MOON_C in index.html.
const MOON_C: [number, number, number, number][] = [[0.35, 0.8, 0.49, 0.36], [-0.7, 0.45, 0.55, 0.5], [0.6, -0.2, -0.77, 0.42],
  [-0.3, -0.85, 0.43, 0.3], [0.9, 0.3, 0.3, 0.22], [-0.2, 0.3, -0.93, 0.26], [-0.85, -0.3, -0.43, 0.18]];
const CRATERS = MOON_C.map(([x, y, z, w]) => ({ c: new Vector3(x, y, z).normalize(), w }));

// CPU noise3 as in index.html: value noise, 0 to 1.
const fr = (x: number) => x - Math.floor(x);
function hash13c(x: number, y: number, z: number) {
  x = fr(x * 0.1031); y = fr(y * 0.1031); z = fr(z * 0.1031);
  const d = x * (z + 31.32) + y * (y + 31.32) + z * (x + 31.32);
  return fr((x + y + 2 * d) * (z + d));
}
function noise3c(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const h = (a: number, b: number, c: number) => hash13c(ix + a, iy + b, iz + c);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 1, 0), h(1, 1, 0), fx), fy), l(l(h(0, 0, 1), h(1, 0, 1), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
}
const ssc = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

// moonH on the CPU: the height of the ground in direction n.
function moonHc(n: Vector3) {
  let h = 0;
  for (const { c, w } of CRATERS) {
    const x = n.distanceTo(c) / w;
    const bowl = x < 1 ? x * x - 1 : 0;
    const rim = Math.exp(-(((x - 1) / 0.22) ** 2)) * 0.35;
    const peak = w > 0.35 ? Math.exp(-x * x / 0.02) * 0.4 : 0;
    h += (bowl + rim + peak) * w * 0.14;
  }
  // Small pits everywhere, and a slightly lumpy shape.
  h -= 0.012 * ssc(0.6, 0.74, noise3c(n.x * 9, n.y * 9, n.z * 9));
  h += 0.02 * (noise3c(n.x * 2.5, n.y * 2.5, n.z * 2.5) - 0.5);
  return h;
}
const sdMoon = (x: number, y: number, z: number) => {
  const n = new Vector3(x, y, z), l = n.length();
  return l - 0.065 * (1 + moonHc(n.divideScalar(l || 1)));
};

// Moves each vertex along its ray onto the surface.
// Normals come from the gradient of d.
function wrap(g: BufferGeometry, d: (x: number, y: number, z: number) => number, R: number) {
  const pos = g.attributes.position, nrm = g.attributes.normal, e = 1e-4;
  for (let i = 0; i < pos.count; i++) {
    const v = new Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
    let t = R;
    for (let j = 0; j < 96; j++) { const s = d(v.x * t, v.y * t, v.z * t); t -= s * 0.6; if (Math.abs(s) < 1e-6) break; }
    const x = v.x * t, y = v.y * t, z = v.z * t;
    pos.setXYZ(i, x, y, z);
    const n = new Vector3(d(x + e, y, z) - d(x - e, y, z), d(x, y + e, z) - d(x, y - e, z), d(x, y, z + e) - d(x, y, z - e)).normalize();
    nrm.setXYZ(i, n.x, n.y, n.z);
  }
  pos.needsUpdate = true; nrm.needsUpdate = true;
  g.computeBoundingSphere();
  return g;
}

// GPU noise3 and noise2 as in index.html.
const ss = (a, b, x) => { const t = clamp(float(x).sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const hash13 = (p) => { const q = fract(p.mul(0.1031)); const r = q.add(dot(q, q.zyx.add(31.32))); return fract(r.x.add(r.y).mul(r.z)); };
const noise3 = Fn(([p]) => {
  const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(f0.mul(-2).add(3));
  const h = (x, y, z) => hash13(i.add(vec3(x, y, z)));
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), f.x), mix(h(0, 1, 0), h(1, 1, 0), f.x), f.y),
    mix(mix(h(0, 0, 1), h(1, 0, 1), f.x), mix(h(0, 1, 1), h(1, 1, 1), f.x), f.y), f.z);
});
const hash12 = (p) => { const q = fract(vec3(p.x, p.y, p.x).mul(0.1031)); const r = q.add(dot(q, q.yzx.add(33.33))); return fract(r.x.add(r.y).mul(r.z)); };
const noise2 = Fn(([p]) => {
  const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(f0.mul(-2).add(3));
  const h = (x, y) => hash12(i.add(vec2(x, y)));
  return mix(mix(h(0, 0), h(1, 0), f.x), mix(h(0, 1), h(1, 1), f.x), f.y);
});
const v3 = (v: Vector3) => vec3(v.x, v.y, v.z);

// moonH on the GPU, for the colour.
function moonH(n) {
  let h = float(0);
  for (const { c, w } of CRATERS) {
    const x = n.sub(v3(c)).length().div(w), u = x.sub(1).div(0.22);
    const bowl = x.mul(x).sub(1).mul(step(x, 1));
    const rim = exp(u.mul(u).negate()).mul(0.35);
    const peak = w > 0.35 ? exp(x.mul(x).div(-0.02)).mul(0.4) : float(0);
    h = h.add(bowl.add(rim).add(peak).mul(w * 0.14));
  }
  h = h.sub(ss(0.6, 0.74, noise3(n.mul(9))).mul(0.012));
  return h.add(noise3(n.mul(2.5)).sub(0.5).mul(0.02));
}

export const thing: ThingModule = {
  id: 'moon',
  build() {
    const geo = wrap(new SphereGeometry(1, 96, 64), sdMoon, 0.09);
    const mat = new MeshPhysicalNodeMaterial({ roughness: 0.85, metalness: 0 });
    const c0 = CRATERS[0].c, t0 = new Vector3().crossVectors(c0, new Vector3(0, 0, 1)).normalize(), b0 = new Vector3().crossVectors(c0, t0);
    mat.colorNode = Fn(() => {
      const nn = positionGeometry.normalize();
      // Pale grey highlands, darker smooth seas.
      const sea = ss(0.5, 0.68, noise3(nn.mul(3).add(4)));
      let c = mix(col3(lch(0.8, 0.006, 80)), col3(lch(0.45, 0.008, 80)), sea);
      c = c.mul(noise3(nn.mul(30)).mul(0.12).add(0.9));
      // Crater floors sit a little darker; rims catch a little more light.
      c = c.mul(clamp(moonH(nn), -0.08, 0.04).mul(4).add(1));
      // Bright rays splash out from the young crater.
      const ang = atan(dot(nn, v3(b0)), dot(nn, v3(t0))), dist = nn.sub(v3(c0)).length();
      const nr = noise2(vec2(cos(ang), sin(ang)).mul(5).add(1.3));
      const ray = nr.mul(nr).mul(nr).mul(nr).mul(3).mul(ss(1.4, 0.4, dist)).mul(ss(0.3, 0.45, dist));
      return mix(c, col3(lch(0.93, 0.01, 250)), clamp(ray, 0, 0.8).add(ss(0.42, 0.3, dist).mul(0.5)));
    })();
    // A faint glow of its own.
    mat.emissiveNode = col3(lch(0.9, 0.02, 240)).mul(0.08);
    const root = new Group();
    root.add(new Mesh(geo, mat));
    return {
      root,
      // The moon pebble does not cook.
      cook() {},
      dispose() { geo.dispose(); mat.dispose(); },
    };
  },
};
