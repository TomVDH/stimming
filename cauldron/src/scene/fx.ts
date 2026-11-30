// Short-lived effects: flashes of light and droplets that fall back into the soup.
import { Color, InstancedMesh, Matrix4, MeshStandardNodeMaterial, PointLight, SphereGeometry, type Scene } from 'three/webgpu';
import type { Imp } from './ripples.ts';

type Flash = { light: PointLight; t: number; dur: number; k: number };
type Drop = { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number };

export function createFx(scene: Scene) {
  // Four lights take turns, so flashes cost no new shaders.
  const flashes: Flash[] = [0, 1, 2, 3].map(() => {
    const light = new PointLight(0xffffff, 0, 3, 2);
    scene.add(light);
    return { light, t: 1, dur: 1, k: 0 };
  });
  let fi = 0;
  const MAXD = 64, drops: Drop[] = [];
  const mesh = new InstancedMesh(new SphereGeometry(1, 8, 6), new MeshStandardNodeMaterial({ color: 0x8a5a2a, roughness: 0.15 }), MAXD);
  mesh.count = 0;
  mesh.frustumCulled = false;
  scene.add(mesh);
  const m = new Matrix4();
  return {
    // A short light at a world point; col is linear sRGB.
    flash(x: number, y: number, z: number, w: number, col: [number, number, number], dur: number, reach: number) {
      const f = flashes[fi = (fi + 1) % flashes.length];
      f.light.position.set(x, y, z);
      f.light.color.setRGB(col[0], col[1], col[2]);
      f.light.distance = reach * 3;
      f.t = 0; f.dur = dur; f.k = w * 6;
    },
    // A droplet at a world point, falling under gravity.
    drop(x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number) {
      if (drops.length < MAXD) drops.push({ x, y, z, vx, vy, vz, r });
    },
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
        // A drop that meets the soup rings it and is gone.
        if (d.y < soupY && d.vy < 0) {
          const [sx, sz] = toSoup(d.x, d.z);
          if (Math.hypot(sx, sz) < 0.97) imps.push([sx, sz, 0.03 + d.r, -0.004 - d.r * 0.1]);
          drops.splice(i, 1);
        }
      }
      mesh.count = drops.length;
      drops.forEach((d, i) => mesh.setMatrixAt(i, m.makeScale(d.r, d.r, d.r).setPosition(d.x, d.y, d.z)));
      mesh.instanceMatrix.needsUpdate = true;
      (mesh.material as MeshStandardNodeMaterial).color.copy(tint);
    },
  };
}
