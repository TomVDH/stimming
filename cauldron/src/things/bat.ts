// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Bat wing, as sdBat, lying flat: a forearm on the leading edge, a hooked thumb
// at the wrist, four long fingers fanning out, and a thin scalloped membrane.
import { ExtrudeGeometry, Group, Mesh, MeshStandardNodeMaterial, Quaternion, Shape, SphereGeometry, Vector2, Vector3 } from 'three/webgpu';
import { abs, clamp, dot, float, mix, mx_noise_float, positionLocal, sin, uniform, vec2, vec3 } from 'three/tsl';
import { col3, latheX, lch } from './lib.ts';
import type { ThingModule } from './types.ts';

// Smoothstep that also runs downhill when e0 > e1, as GLSL does.
const sst = (e0, e1, x) => { const t = clamp(float(x).sub(e0).div(e1 - e0), 0, 1); return t.mul(t).mul(float(3).sub(t.mul(2))); };

// A rounded cone from a to b, radii r1 to r2, as a lathe along the segment.
function rconeGeo(a, b, r1, r2, rings = 20, sides = 14) {
  const A = new Vector3(...a), B = new Vector3(...b), L = A.distanceTo(B);
  const r = (x) => x < 0 ? Math.sqrt(Math.max(r1 * r1 - x * x, 0)) : x > L ? Math.sqrt(Math.max(r2 * r2 - (x - L) ** 2, 0)) : r1 + (r2 - r1) * x / L;
  const g = latheX(r, -r1, L + r2, rings, sides);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), B.clone().sub(A).normalize()));
  g.translate(A.x, A.y, A.z);
  return g;
}

// The membrane's corners in plan, (x, z): the forearm, the wrist, then the four finger tips.
const V = [[0.18, 0.035], [-0.02, 0.075], [-0.205, 0.055], [-0.19, -0.07], [-0.095, -0.13], [0.015, -0.135], [0.18, -0.045]];
const WRIST = [-0.02, 0.075];
// The knuckle on each finger, in plan.
const KNUCK = [[-0.11, 0.07], [-0.1, 0.005], [-0.06, -0.05], [-0.01, -0.06]];

// The outline: a polygon through the finger tips, scalloped between them.
function outline() {
  const s = new Shape();
  s.moveTo(V[0][0], V[0][1]);
  s.lineTo(V[1][0], V[1][1]);
  s.lineTo(V[2][0], V[2][1]);
  for (let i = 2; i < 6; i++) {
    const a = V[i], b = V[i + 1], h = i === 5 ? 0.03 : 0.024;
    // Each scallop is a circle arc through a and b that bites h into the skin.
    const tx = b[0] - a[0], tz = b[1] - a[1], hl = Math.hypot(tx, tz) / 2;
    const nx = tz / (2 * hl), nz = -tx / (2 * hl), R = (hl * hl + h * h) / (2 * h);
    const cx = (a[0] + b[0]) / 2 + nx * (R - h), cz = (a[1] + b[1]) / 2 + nz * (R - h);
    const a0 = Math.atan2(a[1] - cz, a[0] - cx);
    let da = Math.atan2(b[1] - cz, b[0] - cx) - a0;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    for (let k = 1; k <= 12; k++) { const t = a0 + da * k / 12; s.lineTo(cx + R * Math.cos(t), cz + R * Math.sin(t)); }
  }
  s.closePath();
  return s;
}

const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);

export const thing: ThingModule = {
  id: 'bat',
  build() {
    // The skin is 0.0044 thick: a thin slab with a rounded edge.
    const skin = new ExtrudeGeometry(outline(), { depth: 0.002, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 2, curveSegments: 4 });
    // The slab's thickness runs along z; stand it along y and centre it.
    skin.rotateX(Math.PI / 2);
    skin.translate(0, 0.001, 0);
    skin.computeVertexNormals();

    const P = (v, y = 0) => [v[0], y, v[1]];
    const bones = [rconeGeo([0.18, 0, 0.035], P(WRIST), 0.011, 0.007, 24, 14)];
    const knobs = [new SphereGeometry(0.011, 14, 10).translate(WRIST[0], 0.002, WRIST[1])];
    for (let i = 0; i < 4; i++) {
      bones.push(rconeGeo(P(WRIST), P(KNUCK[i]), 0.006, 0.004, 16, 10), rconeGeo(P(KNUCK[i]), P(V[i + 2]), 0.004, 0.0015, 24, 8));
      knobs.push(new SphereGeometry(0.0055, 10, 8).translate(KNUCK[i][0], 0, KNUCK[i][1]));
    }
    // The thumb: a short digit at the wrist with a hooked claw.
    bones.push(rconeGeo([WRIST[0], 0.002, WRIST[1]], [-0.04, 0.004, 0.093], 0.005, 0.0035, 12, 10));
    const claw = rconeGeo([-0.04, 0.004, 0.093], [-0.052, 0, 0.1], 0.0032, 0.0008, 12, 8);

    const p = positionLocal, ck = uniform(0);
    const tint = mix(vec3(1, 1, 1), vec3(0.92, 0.84, 0.76), ck.mul(0.45));
    const gloss = mix(float(1), float(0.7), ck);

    // A dusky violet-brown membrane with fine creases and faint veins.
    const vn = sst(0.08, 0, abs(n3(p.mul(vec3(30, 4, 30))).sub(0.5)));
    let c = col3(lch(0.24, 0.045, 320)).mul(float(0.85).add(n3(p.mul(50)).mul(0.2)));
    c = c.mul(float(0.9).add(sin(dot(p.xz, vec2(0.6, 0.8)).mul(260)).mul(0.1)));
    c = mix(c, col3(lch(0.3, 0.07, 10)), vn.mul(0.5));
    const membrane = new MeshStandardNodeMaterial({ metalness: 0 });
    membrane.colorNode = c.mul(tint);
    membrane.roughnessNode = float(0.6).mul(gloss);
    // Bones under the skin are a little paler; the knuckles paler still.
    const bone = new MeshStandardNodeMaterial({ metalness: 0 });
    bone.colorNode = col3(lch(0.3, 0.04, 320)).mul(tint);
    bone.roughnessNode = float(0.45).mul(gloss);
    const knuckle = new MeshStandardNodeMaterial({ metalness: 0 });
    knuckle.colorNode = col3(lch(0.42, 0.04, 330)).mul(tint);
    knuckle.roughnessNode = float(0.45).mul(gloss);
    // The claw: dark horn, glossy.
    const horn = new MeshStandardNodeMaterial({ metalness: 0 });
    horn.colorNode = col3(lch(0.14, 0.02, 60)).mul(tint);
    horn.roughnessNode = float(0.25).mul(gloss);

    const root = new Group();
    root.add(new Mesh(skin, membrane));
    for (const g of bones) root.add(new Mesh(g, bone));
    for (const g of knobs) root.add(new Mesh(g, knuckle));
    root.add(new Mesh(claw, horn));
    const geos = [skin, ...bones, ...knobs, claw];
    return {
      root,
      animate(b, dt, w) {
        const flap = w.reduced ? 0 : Math.min(1, Math.abs(b.vy));
        root.scale.z = 1 - 0.35 * flap - 0.19 * b.cook;
        root.rotation.x = -0.48 * flap;
        root.scale.y = 1 + flap * 0.36;
      },
      cook(t) { const s = Math.min(Math.max(t, 0), 1); ck.value = s * s * (3 - 2 * s); },
      dispose() { for (const g of geos) g.dispose(); membrane.dispose(); bone.dispose(); knuckle.dispose(); horn.dispose(); },
    };
  },
};
