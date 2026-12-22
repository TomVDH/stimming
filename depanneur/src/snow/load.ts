// The snow off the ground, as meshes: the heap on the blade, and the lumps in the air.
import { DynamicDrawUsage, Euler, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, PlaneGeometry, Vector3, type BufferAttribute } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { ok } from '../color.ts';
import { noise } from './grid.ts';
import type { SnowLook } from './look.ts';
import { heapOf, type Toss } from './toss.ts';

// The TSL types lag the runtime: nodes pass through as any.
const { cameraViewMatrix, float, modelWorldMatrix, normalGeometry, normalViewGeometry, positionGeometry, uniform, vec2, vec4 } = TSL as unknown as Record<string, any>;

// Vertices across the blade, and from the blade to the heap's front.
const ACROSS = 30, ALONG = 18;
/** The heap starts this far behind the blade's middle: in the scoop's hollow. */
const BACK = 0.05;

/** The heap on the blade. Its lumps roll on as the blade goes. */
export function createHeap(look: SnowLook) {
  const geo = new PlaneGeometry(1, 1, ACROSS, ALONG), p = geo.attributes.position as BufferAttribute, roll = uniform(0);
  p.setUsage(DynamicDrawUsage);
  const up = modelWorldMatrix.mul(vec4(normalGeometry, 0)).xyz.normalize().toVar();
  const at = vec2(positionGeometry.x, positionGeometry.z.sub(roll));
  const mesh = new Mesh(geo, look({ depth: float(1), around: float(1), loose: float(1), slope: up.xz.div(up.y.max(0.15)).negate(), at }));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.visible = false;
  let volume = 0, distance = 0;
  return {
    mesh,
    /** Shapes the heap for cubic metres, after the blade has gone this far. */
    set(cubic: number, gone: number) {
      mesh.visible = cubic > 2e-4;
      if (!mesh.visible || (volume === cubic && distance === gone)) return;
      volume = cubic;
      distance = gone;
      const { wide, deep, high } = heapOf(cubic), rough = Math.min(1, high / 0.15);
      for (let j = 0, k = 0; j <= ALONG; j++) for (let i = 0; i <= ACROSS; i++, k++) {
        const u = i / ACROSS * 2 - 1, v = j / ALONG, side = (1 - Math.abs(u) ** 3.2) ** 0.7, back = Math.sin(Math.PI * v ** 0.66) ** 0.75, full = side * back;
        const x = u * wide, z = v * (deep + BACK) - BACK;
        // Round clods with creases between them, then smaller ones.
        const clod = (f: number, seed: number) => Math.abs(noise(x * f, (z - gone) * f, seed) * 2 - 1);
        const lumps = (clod(8, 3) - 0.4) * 0.13 + (clod(19, 4) - 0.4) * 0.05;
        p.setXYZ(k, x * (1 + lumps * 0.5 * rough), high * full + lumps * rough * Math.sqrt(full) - 0.03 * (1 - full), z + lumps * 0.6 * rough * v);
      }
      p.needsUpdate = true;
      geo.computeVertexNormals();
      roll.value = gone % 100;
    },
  };
}

/** The lumps and crumbs in the air: one instanced mesh. */
export function createPieces(toss: Toss) {
  const geo = new IcosahedronGeometry(1, 1), p = geo.attributes.position as BufferAttribute;
  // A broken clod: corners at one place move together.
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k), r = 0.55 + 0.95 * noise(x * 2.3 + y + 9, z * 2.3 - y + 9, 8);
    p.setXYZ(k, x * r * 1.15, y * r * 0.8, z * r);
  }
  geo.computeVertexNormals();
  // Half of each facet's edge goes: snow, not rock.
  const n = geo.attributes.normal as BufferAttribute, v = new Vector3(), w = new Vector3();
  for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(n, k).add(w.fromBufferAttribute(p, k).normalize().multiplyScalar(1.3)).normalize(); n.setXYZ(k, v.x, v.y, v.z); }
  const mat = new MeshStandardNodeMaterial({ color: ok(0.96, 0.006, 250), roughness: 0.95, metalness: 0 });
  // Light soaks through a small lump: its shade side stays bright.
  mat.normalNode = normalViewGeometry.add(cameraViewMatrix.mul(vec4(0, 0.9, 0, 0)).xyz).normalize();
  const mesh = new InstancedMesh(geo, mat, toss.n);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.visible = false;
  const m = new Matrix4(), e = new Euler(), scale = new Vector3();
  // Warm the material with one hidden piece.
  mesh.count = 1;
  mesh.setMatrixAt(0, m.makeScale(0, 0, 0));
  return {
    mesh,
    set() {
      mesh.visible = toss.seen;
      if (!mesh.visible) return;
      // Pack live pieces together. Empty slots cost vertices in every pass.
      let count = 0;
      for (let k = 0; k < toss.n; k++) {
        const r = toss.size[k];
        if (!r) continue;
        m.makeRotationFromEuler(e.set(toss.turn[k * 2], toss.turn[k * 2 + 1], 0)).scale(scale.setScalar(r)).setPosition(toss.at[k * 3], toss.at[k * 3 + 1], toss.at[k * 3 + 2]);
        mesh.setMatrixAt(count++, m);
      }
      mesh.count = count;
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, count * 16);
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
