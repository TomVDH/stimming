// Targeting reticle: a ring that hugs the terrain under the pointer.
import * as THREE from 'three/webgpu';
import { texture, positionGeometry, vec2, vec3, uniform, color, float, max, select } from 'three/tsl';
import { HALF } from '../sim/grid.ts';
import { heightAt } from '../sim/terrain.ts';
import { depthAt } from '../sim/water.ts';
import { marchHeightfield } from '../view/rigmath.ts';
import { NO_AO_LAYER } from '../view/pipeline.ts';
import type { App } from '../app/state.ts';
import type { Point } from '../sim/grid.ts';
import type { F } from '../view/tsl.ts';

// The toy's accent, so the ring reads as part of the bar.
const INK = '#FF8452';

export function createReticle(app: App) {
  const uC = uniform(new THREE.Vector2()), uR = uniform(60);
  const heightNode = texture(app.terrainView.heightTexture());
  // The sea stands at 0, so the ring floats on it.
  const groundY = (x: F, z: F) => heightNode.sample(vec2(x.add(HALF).div(2 * HALF), z.add(HALF).div(2 * HALF))).x;
  const make = (inner: number, opacity: number) => {
    const geo = new THREE.RingGeometry(inner, 1, 160, 1);
    geo.rotateX(-Math.PI / 2);
    const p = positionGeometry;
    const x = uC.x.add(p.x.mul(uR)), z = uC.y.add(p.z.mul(uR));
    const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
    mat.positionNode = vec3(x, groundY(x, z).max(0).add(1.5), z);
    mat.colorNode = color(INK);
    // The slab ends at its edge, and so does the ring.
    mat.opacityNode = float(opacity).mul(select(max(x.abs(), z.abs()).lessThan(HALF), float(1), float(0)));
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.renderOrder = 10;
    m.layers.set(NO_AO_LAYER);
    m.visible = false;
    app.scene.add(m);
    return m;
  };
  // A rim and a faint disc.
  const meshes = [make(0.95, 0.95), make(0.0, 0.14)];
  // The aim stops at the water, not at the bed below it.
  const surface = (x: number, z: number) => heightAt(app.world.terrain, x, z) + Math.max(0, depthAt(app.world.fluid, x, z));
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();

  return {
    // Returns the ground point under a client position, or null off the slab.
    pick(clientX: number, clientY: number): Point | null {
      const rect = app.renderer.domElement.getBoundingClientRect();
      ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ndc, app.camera);
      const o = ray.ray.origin, d = ray.ray.direction;
      const dist = marchHeightfield(surface, [o.x, o.y, o.z], [d.x, d.y, d.z], 6000, 4);
      if (!dist || !(dist > 0)) return null;
      const x = o.x + d.x * dist, z = o.z + d.z * dist;
      return Math.abs(x) < HALF && Math.abs(z) < HALF ? { x, z } : null;
    },
    show(at: Point | null, r = 60) {
      for (const m of meshes) m.visible = Boolean(at);
      if (!at) return;
      heightNode.value = app.terrainView.heightTexture();
      uC.value.set(at.x, at.z);
      uR.value = r;
    },
  };
}

export type Reticle = ReturnType<typeof createReticle>;
