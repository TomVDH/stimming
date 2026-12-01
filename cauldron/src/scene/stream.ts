// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The tip's pour: a thick sheet of soup over the front lip, falling to the fire.
// It narrows as it falls and wobbles; it is rebuilt each frame from its path.
import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Mesh, MeshPhysicalNodeMaterial } from 'three/webgpu';
import { POT } from './stage.ts';

const RINGS = 28, SIDES = 12;
// Fall speed: a little under true gravity, so the pour reads heavy and slow.
const G = 7.5;

export function createStream() {
  const pos = new Float32Array((RINGS + 1) * SIDES * 3);
  const idx: number[] = [];
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SIDES; j++) {
    const a = i * SIDES + j, b = i * SIDES + (j + 1) % SIDES;
    idx.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
  }
  const geo = new BufferGeometry();
  const aPos = new BufferAttribute(pos, 3);
  aPos.setUsage(DynamicDrawUsage);
  geo.setAttribute('position', aPos);
  geo.setIndex(idx);
  const mat = new MeshPhysicalNodeMaterial({ roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 });
  mat.color = new Color(0.3, 0.15, 0.05);
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  let end: [number, number, number] = [0, 0, 0];
  return {
    mesh,
    // Where the stream meets the ground, for the splash and the steam.
    get end() { return end; },
    // lip: the front lip in world units; k: the stream's strength, 0 to 1; col: the soup, linear.
    update(lip: [number, number, number], k: number, time: number, col: [number, number, number]) {
      mesh.visible = k > 0.02;
      if (!mesh.visible) return;
      mat.color.setRGB(col[0], col[1], col[2]);
      const vz = 0.7 + 0.5 * k, vy = 0.25;
      // The time it takes to fall from the lip to the coals.
      const drop = lip[1] - (POT.GROUND + 0.05), tEnd = (vy + Math.sqrt(vy * vy + 2 * G * drop)) / G;
      for (let i = 0; i <= RINGS; i++) {
        const u = i / RINGS, t = u * tEnd;
        const cx = Math.sin(time * 7 + u * 9) * 0.015 * u, cy = lip[1] + vy * t - 0.5 * G * t * t, cz = lip[2] + vz * t;
        // A wide sheet at the lip that necks into a rope as it falls.
        const w = (0.05 + 0.2 * (1 - u) ** 2) * Math.sqrt(k) * (1 + 0.08 * Math.sin(time * 11 - u * 20));
        const th = (0.02 + 0.03 * u) * Math.sqrt(k);
        for (let j = 0; j < SIDES; j++) {
          const a = j / SIDES * Math.PI * 2, o = (i * SIDES + j) * 3;
          pos[o] = cx + Math.cos(a) * w;
          // The sheet's thin side faces along the fall.
          pos[o + 1] = cy + Math.sin(a) * th * 0.7;
          pos[o + 2] = cz + Math.sin(a) * th;
        }
        if (i === RINGS) end = [cx, cy, cz];
      }
      aPos.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}
