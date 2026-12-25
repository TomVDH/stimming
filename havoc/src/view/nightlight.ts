// Night light texture: lamp and window pools that terrain and roads add at night.
import * as THREE from 'three/webgpu';
import { texture, color, float } from 'three/tsl';
import { nightLightData, LIT_KINDS, LIGHT } from './nightlightmath.ts';
import { knobs } from './knobs.ts';
import type { World } from '../sim/world.ts';
import type { Sky } from './sky.ts';
import type { V2, V3 } from './tsl.ts';

// Milliseconds between light map rebuilds while lights go out.
const REBUILD_GAP = 500;

export function createNightLightView(world: World, { sky }: { sky: Sky | null }) {
  const S = world.structures;
  const data = nightLightData(world.layout.lamps, S);
  const tex = new THREE.DataTexture(data, LIGHT.n, LIGHT.n, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  const night = sky ? sky.uNight : float(0);

  // The bake reruns only when a lit building goes dark.
  const litCount = () => { let n = 0; for (let i = 0; i < S.count; i++) if (LIT_KINDS.has(S.list[i].kind) && S.hp[i] >= 30) n++; return n; };
  let lit = litCount(), lastBuild = -Infinity;

  return {
    tex,
    // Light that lands on a surface of colour albedo; uv spans the slab.
    light(albedo: V3, uvNode: V2) {
      const t = texture(tex).sample(uvNode);
      // Street lamps run cool white; windows spill warm amber.
      const l = color('#D8E4FF').mul(t.x.mul(0.3).mul(knobs.lampLight)).add(color('#FF9440').mul(t.y.mul(0.24).mul(knobs.windowLight)));
      // Mostly the surface colour, plus a little of the light itself.
      return albedo.mul(0.85).add(0.06).mul(l).mul(night);
    },
    // Reset brings lights back; the next sync rebakes at once.
    reset() { lit = -1; lastBuild = -Infinity; },
    sync() {
      const n = litCount();
      if (n === lit) return;
      // A rebuild costs about 13 ms; during damage it runs at most twice a second.
      const now = performance.now();
      if (now - lastBuild < REBUILD_GAP) return;
      lastBuild = now;
      lit = n;
      nightLightData(world.layout.lamps, S, data);
      tex.needsUpdate = true;
    },
    dispose() { tex.dispose(); },
  };
}

export type NightLight = ReturnType<typeof createNightLightView>;
