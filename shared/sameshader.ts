// Same shader: plain materials that differ only in which pictures they have share one shader. For WebGPURenderer and its WebGL2 backend.
// three.js writes a shader for each set of pictures: colour, glow, roughness. In a scene with many lights each one is long, and Windows needs seconds for it.
// A white picture of one pixel fills each empty place. White times the colour is the colour, so the image stays the same.
//
//   import { sameShader } from '../shared/sameshader.js';
//   sameShader(GPU, scene);   // once, when all parts stand and before the first compile
//
// Only MeshStandardMaterial takes part. A physical material, or one with a bump or its own nodes, keeps its shader.

type Any = any;
const PLACES = ['map', 'emissiveMap', 'roughnessMap'] as const;
let white: Record<string, Any> | null = null;

/** Fills the empty places of each plain material in the scene. Returns how many materials it changed. */
export function sameShader(G: Any, scene: Any): number {
  if (!white) {
    // K: three.js reads one picture once, however many places hold it. That is another shader, so each place has its own white.
    white = Object.fromEntries(PLACES.map(k => {
      const t = new G.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
      t.needsUpdate = true;
      return [k, t];
    }));
  }
  const seen = new Set<Any>();
  let changed = 0;
  scene.traverse((o: Any) => {
    if (!o.isMesh) return;
    for (const m of [o.material].flat()) {
      if (seen.has(m) || !m?.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isNodeMaterial) continue;
      seen.add(m);
      const empty = PLACES.filter(k => !m[k]);
      // A part with no texture coordinates has nowhere to read a picture.
      if (!empty.length || !o.geometry.attributes.uv) continue;
      for (const k of empty) m[k] = white![k];
      m.needsUpdate = true;
      changed++;
    }
  });
  return changed;
}
