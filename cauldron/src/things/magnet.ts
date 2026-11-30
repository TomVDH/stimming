// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Magnet, as sdMagnet: a red horseshoe in the xz plane, its tips at +x.
// The tips are bare steel; a tuft of dark iron filings bristles over each tip face.
import { ConeGeometry, ExtrudeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, Shape, SphereGeometry, Vector3 } from 'three/webgpu';
import { abs, float, length, max, mix, mx_noise_float, positionLocal, select, sin, smoothstep, step, vec3 } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';

// Value noise, 0 to 1, as noise3 in index.html.
const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);

// A small seeded random, so the filings are the same each build.
function rand(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const thing: ThingModule = {
  id: 'magnet',
  build() {
    const root = new Group();

    // The U outline, inset by the edge round: the bevel grows it back out.
    const b = 0.009, ro = 0.082 - b, ri = 0.038 + b, xe = 0.085 - b;
    const s = new Shape();
    s.moveTo(xe, ro);
    s.lineTo(0, ro);
    s.absarc(0, 0, ro, Math.PI / 2, Math.PI * 1.5, false);
    s.lineTo(xe, -ro);
    s.lineTo(xe, -ri);
    s.lineTo(0, -ri);
    s.absarc(0, 0, ri, Math.PI * 1.5, Math.PI / 2, true);
    s.lineTo(xe, ri);
    s.closePath();
    const body = new ExtrudeGeometry(s, { depth: 2 * (0.02 - b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 28 });
    // The slab is 0.04 thick; centre it, then stand it so its thickness runs along y.
    body.translate(0, 0, -(0.02 - b));
    body.rotateX(-Math.PI / 2);
    body.computeVertexNormals();

    // The paint: glossy red, worn pale on its faces, chipped to bare steel.
    const p = positionLocal;
    const q = p.xz;
    const u2 = max(select(q.x.lessThan(0), abs(length(q).sub(0.06)).sub(0.022), abs(abs(q.y).sub(0.06)).sub(0.022)), q.x.sub(0.085));
    const edge = smoothstep(-0.004, 0, max(u2, abs(p.y).sub(0.02)));
    const chip = smoothstep(0.68, 0.72, n3(p.mul(45)));
    let paint = col3(lch(0.5, 0.19, 27)).mul(float(0.94).add(n3(p.mul(90)).mul(0.08)));
    paint = mix(paint, col3(lch(0.62, 0.15, 32)), edge.mul(0.6));
    paint = mix(paint, col3(lch(0.6, 0.01, 250)), chip);
    // The tips: bare steel, brushed across, a white band on the north pole.
    const tip = step(0.055, p.x);
    let steel = col3(lch(0.82, 0.01, 250)).mul(float(0.92).add(sin(p.y.mul(900)).mul(0.08)));
    steel = mix(steel, col3(lch(0.95, 0.01, 90)), step(0, p.z).mul(step(0.058, p.x)).mul(step(p.x, 0.068)));
    const mat = new MeshStandardNodeMaterial({ metalness: 0 });
    mat.colorNode = mix(paint, steel, tip);
    mat.roughnessNode = mix(mix(float(0.22), float(0.35), chip), float(0.16), tip);
    root.add(new Mesh(body, mat));

    // The filings: a dark lump on each tip face, bristling with short spikes.
    const iron = new MeshStandardNodeMaterial({ metalness: 0 });
    iron.colorNode = col3(lch(0.28, 0.005, 250)).mul(float(0.7).add(step(0.62, n3(p.mul(300))).mul(0.6)));
    iron.roughnessNode = float(0.6);
    const lump = new SphereGeometry(1, 20, 12);
    const spike = new ConeGeometry(0.0013, 1, 4, 1);
    // The cone's base sits at its origin; it points along +y.
    spike.translate(0, 0.5, 0);
    const rnd = rand(44);
    const R = new Vector3(0.008, 0.019, 0.021), N = 90;
    const spikes = new InstancedMesh(spike, iron, N * 2);
    const m4 = new Matrix4(), qu = new Quaternion(), up = new Vector3(0, 1, 0);
    let k = 0;
    for (const side of [1, -1]) {
      const c = new Vector3(0.088, 0, 0.06 * side);
      const l = new Mesh(lump, iron);
      l.position.copy(c);
      l.scale.copy(R);
      root.add(l);
      for (let i = 0; i < N; i++) {
        // A direction on the outer half of the lump, toward the tip face.
        let d: Vector3;
        do { d = new Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); } while (d.lengthSq() > 1 || d.lengthSq() < 0.05 || d.x < -0.2);
        d.normalize();
        const at = c.clone().add(d.clone().multiply(R));
        const nrm = d.clone().divide(R).normalize();
        qu.setFromUnitVectors(up, nrm);
        const len = 0.004 + 0.008 * rnd();
        m4.compose(at, qu, new Vector3(1, len, 1));
        spikes.setMatrixAt(k++, m4);
      }
    }
    spikes.instanceMatrix.needsUpdate = true;
    root.add(spikes);

    return {
      root,
      // A magnet does not cook.
      cook() {},
      dispose() {
        body.dispose(); lump.dispose(); spike.dispose();
        mat.dispose(); iron.dispose();
        spikes.dispose();
      },
    };
  },
};
