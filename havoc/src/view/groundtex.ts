// Ground atlas textures: two RGBA8 layers of damage marks for terrain and crops.
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { FINE } from '../sim/grid.ts';
import type { World } from '../sim/world.ts';

function atlasTexture(arr: Uint8Array) {
  // The texture wraps the sim array, so an upload needs no copy.
  const t = new THREE.DataTexture(arr, FINE.n, FINE.n, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

export function createGroundView(world: World) {
  const g = world.ground;
  const a = atlasTexture(g.a), b = atlasTexture(g.b);
  return {
    a,
    b,
    // Scorch glows while a blast is recent; the blast view sets this.
    uEmber: uniform(0),
    // Reset restored the atlas arrays; upload them again.
    reset() { g.dirty = true; },
    sync() {
      if (!g.dirty) return;
      a.needsUpdate = true;
      b.needsUpdate = true;
      g.dirty = false;
    },
    dispose() { a.dispose(); b.dispose(); },
  };
}

export type GroundView = ReturnType<typeof createGroundView>;
