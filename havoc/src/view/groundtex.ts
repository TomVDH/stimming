// Ground atlas textures: two RGBA8 layers of damage marks for terrain and crops.
import * as THREE from 'three/webgpu';
import { uniform, texture, positionWorld, mx_noise_float, smoothstep, mix, color, float } from 'three/tsl';
import { FINE, HALF } from '../sim/grid.ts';
import { onlyWhere } from './onlywhere.ts';
import type { V3, V4 } from './tsl.ts';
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

// Scorch, ash and wet marks over a surface colour.
// The land, the gardens and the roads share it, so a burn crosses all three.
// a and b are the two atlas layers at the surface point.
export function groundMarks(c: V3, a: V4, b: V4) {
  // Noise ragged-edges the scorch; ash dusts it grey.
  // Unburnt land skips the noise.
  const burn = onlyWhere(a.x.greaterThan(0), () => {
    const ragged = mx_noise_float(positionWorld.mul(0.09)).mul(0.25);
    return smoothstep(ragged.add(0.15), ragged.add(0.55), a.x);
  });
  let out = mix(c, color('#2A2420'), burn.mul(0.93));
  out = mix(out, color('#9A948C'), b.w.mul(0.8));
  // Wet ground darkens.
  out = out.mul(float(1).sub(a.y.mul(0.4)));
  return { colour: out, burn };
}

// The same marks for a mesh draped on the land.
export function drapedMarks(c: V3, ground: GroundView | null) {
  if (!ground) return c;
  const uv = positionWorld.xz.add(HALF).div(2 * HALF);
  return groundMarks(c, texture(ground.a).sample(uv), texture(ground.b).sample(uv)).colour;
}

export type GroundView = ReturnType<typeof createGroundView>;
