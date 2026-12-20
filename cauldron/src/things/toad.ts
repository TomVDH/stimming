// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Toadstool, as sdToad, upright: a red dome studded with raised white warts,
// cream gills under it, a slim stem with a hanging skirt, and a bulb at the base.
// Cooking swells the cap.
import { Group, LatheGeometry, Mesh, MeshStandardNodeMaterial, Quaternion, SphereGeometry, Vector2, Vector3 } from 'three/webgpu';
import { abs, atan, clamp, float, length, mix, mx_noise_float, positionLocal, sin, uniform, vec3 } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';

// Smoothstep that also runs downhill when e0 > e1, as GLSL does.
const sst = (e0, e1, x) => { const t = clamp(float(x).sub(e0).div(e1 - e0), 0, 1); return t.mul(t).mul(float(3).sub(t.mul(2))); };

// A small seeded random, so the warts sit the same each build.
function rand(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// A smooth maximum of two radii: the blend of two solids of revolution.
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
const ss = (e0, e1, x) => { const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1); return t * t * (3 - 2 * t); };

// The cap's cut edge sits at y 0.018: the cap swells from there.
const CUT = 0.018;

// The cap, underside to crown: the underside, the rim's curl, then the dome.
function capGeo() {
  const pts = [];
  for (let i = 0; i <= 6; i++) pts.push(new Vector2(0.03 + 0.07 * i / 6, 0.016 - 0.002 * i / 6));
  // The rim curls under, round a tube of radius 0.016 at r 0.115.
  for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 - 0.9 + (Math.PI / 2 + 1.4) * i / 14; pts.push(new Vector2(0.115 + 0.016 * Math.cos(a), 0.024 + 0.016 * Math.sin(a))); }
  // The dome: an ellipse of 0.135 by 0.075 about y 0.02.
  for (let i = 0; i <= 28; i++) {
    const y = 0.036 + (0.095 - 0.036) * Math.sin(Math.PI / 2 * i / 28);
    pts.push(new Vector2(Math.max(0.135 * Math.sqrt(Math.max(1 - ((y - 0.02) / 0.075) ** 2, 0)), 1e-4), y));
  }
  const g = new LatheGeometry(pts, 64);
  // The rim is not quite even: it rises and swells round its turn.
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), r = Math.hypot(x, z);
    const w = ss(0.095, 0.11, r) * ss(0.06, 0.035, y);
    if (w <= 0) continue;
    const a = Math.atan2(z, x), k = (r + 0.004 * Math.sin(a * 5 + 1) * w) / r;
    pos.setXYZ(i, x * k, y + 0.003 * Math.sin(a * 3) * w, z * k);
  }
  g.computeVertexNormals();
  return g.translate(0, -CUT, 0);
}

// The gills: a ring of thin radial blades under the cap, facing down.
function gillGeo() {
  const pts = [];
  for (let i = 0; i <= 6; i++) pts.push(new Vector2(0.028 + 0.082 * i / 6, 0.012 - 0.003 * i / 6));
  const g = new LatheGeometry(pts, 200);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, pos.getY(i) + 0.0022 * Math.abs(Math.sin(Math.atan2(z, x) * 40)));
  }
  g.computeVertexNormals();
  return g;
}

// Stem and bulb as one lathe: a slim stem, wider toward the base, blended into the bulb.
function stemGeo() {
  const pts = [];
  // The bulb's lower half: an ellipse of 0.05 by 0.035 about y -0.095.
  for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + Math.PI / 2 * i / 10; pts.push(new Vector2(Math.max(0.05 * Math.cos(a), 1e-4), -0.095 + 0.035 * Math.sin(a))); }
  for (let i = 1; i <= 30; i++) {
    const y = -0.095 + 0.113 * i / 30;
    const rb = 0.05 * Math.sqrt(Math.max(1 - ((y + 0.095) / 0.035) ** 2, 0));
    const rs = 0.036 + (0.026 - 0.036) * Math.min(Math.max((y + 0.085) / 0.1, 0), 1);
    pts.push(new Vector2(smax(rb, rs, 0.02), y));
  }
  pts.push(new Vector2(1e-4, 0.018));
  return new LatheGeometry(pts, 40);
}

// The skirt: a thin sleeve that flares out as it hangs below the cap.
function skirtGeo() {
  const pts = [];
  // The inside runs down, the hem turns, the outside runs back up.
  for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new Vector2(0.026 + 0.014 * t * t, -0.003 - 0.028 * t)); }
  for (let i = 1; i < 6; i++) { const a = Math.PI + Math.PI * i / 6; pts.push(new Vector2(0.044 + 0.004 * Math.cos(a), -0.031 + 0.004 * Math.sin(a))); }
  for (let i = 8; i >= 0; i--) { const t = i / 8; pts.push(new Vector2(0.034 + 0.014 * t * t, -0.003 - 0.028 * t)); }
  return new LatheGeometry(pts, 40);
}

const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);

export const thing: ThingModule = {
  id: 'toad',
  build() {
    const geos = [];
    const keep = (g) => { geos.push(g); return g; };
    const ck = uniform(0);
    const tint = mix(vec3(1, 1, 1), vec3(0.92, 0.84, 0.76), ck.mul(0.45));
    const gloss = mix(float(1), float(0.7), ck);
    const p = positionLocal, wob = n3(p.mul(40));

    // A glossy red cap, orange toward the rim.
    const red = new MeshStandardNodeMaterial({ metalness: 0 });
    red.colorNode = mix(col3(lch(0.5, 0.21, 27)), col3(lch(0.64, 0.19, 50)), sst(0.5, 1, length(p.xz).div(0.135))).mul(float(0.94).add(wob.mul(0.1))).mul(tint);
    red.roughnessNode = float(0.22).mul(gloss);
    // Raised white warts, dull.
    const wart = new MeshStandardNodeMaterial({ metalness: 0 });
    wart.colorNode = col3(lch(0.96, 0.02, 90)).mul(float(0.95).add(wob.mul(0.08))).mul(tint);
    wart.roughnessNode = float(0.6).mul(gloss);
    // Gills: cream, a little darker in the gaps.
    const gill = new MeshStandardNodeMaterial({ metalness: 0 });
    gill.colorNode = col3(lch(0.88, 0.04, 85)).mul(float(0.85).add(abs(sin(atan(p.z, p.x).mul(40))).mul(0.15))).mul(tint);
    gill.roughnessNode = float(0.55).mul(gloss);
    // Stem, skirt and bulb: white, the bulb a little dirty.
    const stem = new MeshStandardNodeMaterial({ metalness: 0 });
    stem.colorNode = mix(col3(lch(0.93, 0.025, 88)).mul(float(0.95).add(wob.mul(0.06))), col3(lch(0.72, 0.04, 75)), sst(-0.08, -0.12, p.y).mul(0.6)).mul(tint);
    stem.roughnessNode = float(0.5).mul(gloss);

    // The cap hangs from its cut edge, so it can swell from there.
    const cap = new Group();
    cap.position.y = CUT;
    cap.add(new Mesh(keep(capGeo()), red));
    // The warts: flat white pads spread over the dome, each lying on its surface.
    const rnd = rand(31), up = new Vector3(0, 1, 0), wartGeo = keep(new SphereGeometry(1, 14, 8));
    for (let i = 0; i < 15; i++) {
      const phi = i * 2.39996 + rnd() * 0.4, th = Math.acos(1 - 0.82 * (i + 0.5) / 15) + (rnd() - 0.5) * 0.12;
      const st = Math.sin(th), ct = Math.cos(th);
      const at = new Vector3(0.135 * st * Math.cos(phi), 0.02 + 0.075 * ct - CUT, 0.135 * st * Math.sin(phi));
      const nrm = new Vector3(st * Math.cos(phi) / 0.135, ct / 0.075, st * Math.sin(phi) / 0.135).normalize();
      const size = 0.01 + 0.009 * rnd();
      const m = new Mesh(wartGeo, wart);
      m.position.copy(at).addScaledVector(nrm, -0.0015);
      m.quaternion.copy(new Quaternion().setFromUnitVectors(up, nrm));
      m.scale.set(size, 0.0055, size * (0.8 + 0.3 * rnd()));
      cap.add(m);
    }

    const root = new Group();
    root.add(cap);
    root.add(new Mesh(keep(gillGeo()), gill));
    root.add(new Mesh(keep(stemGeo()), stem));
    root.add(new Mesh(keep(skirtGeo()), stem));

    return {
      root,
      animate(b, dt, w) {
        const ripe = Math.max(0, (b.cook - 0.66) / 0.34);
        const pulse = w.reduced ? 0 : 0.06 * ripe * Math.sin(16 * b.age);
        cap.scale.y *= 1 + pulse;
        cap.scale.x *= 1 - pulse * 0.5;
        cap.scale.z = cap.scale.x;
        if (b.gone) cap.scale.y *= 1 - 0.8 * b.gone;
      },
      cook(t) {
        const e = Math.min(Math.max(t, 0), 1);
        ck.value = e * e * (3 - 2 * e);
        // s, up to 0.012, adds 1.5 s to each radius of the cap.
        const s = 0.012 * e;
        cap.scale.set(1 + 1.5 * s / 0.135, 1 + 1.5 * s / 0.075, 1 + 1.5 * s / 0.135);
      },
      dispose() { for (const g of geos) g.dispose(); red.dispose(); wart.dispose(); gill.dispose(); stem.dispose(); },
    };
  },
};
