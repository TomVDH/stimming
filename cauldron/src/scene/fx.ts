// Short-lived effects: flashes of light and droplets that fall back into the soup.
import { Color, InstancedMesh, Matrix4, MeshStandardNodeMaterial, PointLight, SphereGeometry, type Scene } from 'three/webgpu';
import type { Imp } from './ripples.ts';
import { POT } from './stage.ts';

type Flash = { light: PointLight; t: number; dur: number; k: number };
type Drop = { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; col: Color | null };
// A drop that lands on the rim: the landing point on the iron, its radius and colour.
export type RimHook = (x: number, y: number, z: number, r: number, col: Color | null) => void;

export function createFx(scene: Scene) {
  // Four lights take turns, so flashes cost no new shaders.
  const flashes: Flash[] = [0, 1, 2, 3].map(() => {
    const light = new PointLight(0xffffff, 0, 3, 2);
    scene.add(light);
    return { light, t: 1, dur: 1, k: 0 };
  });
  let fi = 0;
  const MAXD = 64, drops: Drop[] = [];
  const mesh = new InstancedMesh(new SphereGeometry(1, 8, 6), new MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.15 }), MAXD);
  // Each drop takes its own colour.
  mesh.setColorAt(0, new Color(1, 1, 1));
  mesh.count = 0;
  mesh.frustumCulled = false;
  scene.add(mesh);
  const m = new Matrix4();
  const api = {
    // Called when a drop lands on the rim; null lets the drop go.
    onRim: null as RimHook | null,
    // A short light at a world point; col is linear sRGB.
    flash(x: number, y: number, z: number, w: number, col: [number, number, number], dur: number, reach: number) {
      const f = flashes[fi = (fi + 1) % flashes.length];
      f.light.position.set(x, y, z);
      f.light.color.setRGB(col[0], col[1], col[2]);
      f.light.distance = reach * 3;
      f.t = 0; f.dur = dur; f.k = w * 6;
    },
    // A droplet at a world point, falling under gravity; col is its own colour, or null for the soup's.
    // A full pool lets the oldest drop go.
    drop(x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number, col: Color | null = null) {
      if (drops.length >= MAXD) drops.shift();
      drops.push({ x, y, z, vx, vy, vz, r, col });
    },
    clear() { drops.length = 0; },
    get busy() { return drops.length > 0 || flashes.some(f => f.t < 1); },
    // soupY: the soup's height; toSoup: world xz to soup units; imps: where drops land.
    step(dt: number, soupY: number, toSoup: (x: number, z: number) => [number, number], imps: Imp[], tint: Color) {
      for (const f of flashes) {
        f.t += dt / f.dur;
        f.light.intensity = f.t < 1 ? f.k * (1 - f.t) * (1 - f.t) : 0;
      }
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.vy -= 9.8 * dt;
        d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
        // A falling drop inside the rim's tube stops on its top.
        const rh = Math.hypot(d.x, d.z), dr = rh - POT.RR;
        if (d.vy < 0 && Math.abs(dr) < POT.RT) {
          const top = POT.RY + Math.sqrt(POT.RT * POT.RT - dr * dr);
          if (d.y < top) {
            api.onRim?.(d.x, top, d.z, d.r, d.col);
            drops.splice(i, 1);
            continue;
          }
        }
        // A drop that meets the soup rings it and is gone.
        if (d.y < soupY && d.vy < 0) {
          const [sx, sz] = toSoup(d.x, d.z);
          if (Math.hypot(sx, sz) < 0.97) imps.push([sx, sz, 0.03 + d.r, -0.004 - d.r * 0.1]);
          drops.splice(i, 1);
        }
      }
      mesh.count = drops.length;
      drops.forEach((d, i) => { mesh.setMatrixAt(i, m.makeScale(d.r, d.r, d.r).setPosition(d.x, d.y, d.z)); mesh.setColorAt(i, d.col ?? tint); });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
  return api;
}
