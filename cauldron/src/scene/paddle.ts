// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The paddle: a carved wooden blade on a long, tapered shaft.
// It dips into the soup where the hand stirs and lifts away after.
// The same pose as spoonWorld in index.html.
import { float, vec2, vec3, positionLocal, mix, smoothstep, mx_noise_float, exp, pow } from 'three/tsl';
import { CylinderGeometry, ExtrudeGeometry, Group, Matrix4, Mesh, MeshStandardNodeMaterial, Shape, Vector3 } from 'three/webgpu';
import { POT } from './stage.ts';
import { lch, col3 } from '../things/lib.ts';

const norm = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export function createPaddle() {
  // The wood: long grain up the handle; darker and wet where the soup reaches.
  const wood = new MeshStandardNodeMaterial({ roughness: 0.45, metalness: 0 });
  const y = positionLocal.y;
  const grain = mx_noise_float(vec3(y.mul(6), positionLocal.x.mul(30), positionLocal.z.mul(30))).mul(0.15).add(0.85);
  const wet = smoothstep(0.3, 0.1, y);
  const base = col3(lch(0.62, 0.075, 68)).mul(grain);
  const tide = float(1).sub(exp(pow(y.sub(0.31).div(0.012), 2).negate()).mul(0.35));
  wood.colorNode = mix(base, base.mul(0.5).add(col3(lch(0.5, 0.09, 70)).mul(0.28)), wet).mul(tide);
  wood.roughnessNode = mix(float(0.5), float(0.12), wet);

  // The blade: round at the tip, narrowing into the neck, 41 cm long, 17 cm wide.
  const s = new Shape();
  const w = 0.085, L0 = -0.12, L1 = 0.29;
  s.moveTo(-w * 0.55, L1);
  s.quadraticCurveTo(-w, L1 - 0.12, -w, L0 + 0.08);
  s.quadraticCurveTo(-w, L0, 0, L0);
  s.quadraticCurveTo(w, L0, w, L0 + 0.08);
  s.quadraticCurveTo(w, L1 - 0.12, w * 0.55, L1);
  s.lineTo(-w * 0.55, L1);
  const blade = new ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 16 });
  blade.translate(0, 0, -0.006);
  const shaftLen = 2.73;
  const shaft = new CylinderGeometry(0.025, 0.033, shaftLen, 12);
  shaft.translate(0, 0.27 + shaftLen / 2, 0);
  const group = new Group();
  group.add(new Mesh(blade, wood), new Mesh(shaft, wood));
  group.visible = false;
  const m = new Matrix4(), A = new Vector3(), U = new Vector3(), S = new Vector3(), F = new Vector3(), H = new Vector3(), P = new Vector3();

  return {
    group,
    // spoon: soup units and lift (0 in the soup, 1 away); surfY in world units.
    update(sp: { x: number; z: number; lift: number; lean: number }, rs: number, surfY: (x: number, z: number) => number) {
      group.visible = sp.lift < 0.999;
      if (!group.visible) return;
      const x = sp.x * rs, z = sp.z * rs, by = surfY(x, z) - 0.05 + smooth(sp.lift) * 0.9;
      // The handle leans out and away, then stands up until it clears the rim.
      // At rest the handle leans out over the rim, away from the middle.
      const r0 = Math.hypot(sp.x, sp.z) || 1, k = sp.lean;
      let lean = norm([lerp(sp.x * 0.7 + 0.22, sp.x / r0 * 1.1, k), lerp(1, 0.85, k), lerp(-0.32 - sp.z * 0.25, sp.z / r0 * 1.1, k)]);
      const rimD = (px: number, py: number, pz: number) => Math.hypot(Math.hypot(px, pz) - POT.RR, py - POT.RY) - POT.RT;
      for (let i = 0; i < 16; i++) {
        const h = Math.hypot(lean[0], lean[2]);
        if (h < 1e-3) break;
        const ox = x + lean[0] / h * 0.1, oz = z + lean[2] / h * 0.1;
        let near = 9;
        for (let t = 0; t < 0.8; t += 0.02) near = Math.min(near, rimD(ox + lean[0] * t, by + lean[1] * t, oz + lean[2] * t));
        if (near > 0.05) break;
        lean = norm([lean[0] * 0.85, lean[1], lean[2] * 0.85]);
      }
      // The blade's frame: up the handle, across it level, and its face.
      A.set(x, by, z);
      U.set(lean[0], lean[1], lean[2]);
      S.set(0, 1, 0).cross(H.set(U.x, 0, U.z).normalize().addScalar(1e-6)).normalize();
      F.crossVectors(U, S).normalize();
      m.makeBasis(S, U, F).setPosition(A);
      group.matrixAutoUpdate = false;
      group.matrix.copy(m);
    },
    // How far a screen point lies from the ladle, in CSS pixels; Infinity while it is away.
    // project: a world point to CSS pixels.
    hit(px: number, py: number, project: (v: Vector3) => [number, number]): number {
      if (!group.visible) return Infinity;
      let best = Infinity;
      for (let t = 0; t <= 1.6; t += 0.08) {
        const [sx, sy] = project(P.copy(A).addScaledVector(U, t + 0.05));
        best = Math.min(best, Math.hypot(sx - px, sy - py));
      }
      return best;
    },
  };
}
