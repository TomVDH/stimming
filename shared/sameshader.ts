// Same shader: plain materials that differ only in which pictures they have share one shader. For WebGPURenderer and its WebGL2 backend.
// three.js writes a shader for each set of pictures: colour, glow, roughness. In a scene with many lights each one is long, and Windows needs seconds for it.
// A white picture of one pixel fills each empty place. White times the colour is the colour, so the image stays the same.
// A picture that holds two places gets a twin for the second. Parts seen from one side and from both turn their normal in the same words.
//
//   import { sameShader } from '../shared/sameshader.js';
//   sameShader(GPU, TSL, scene);   // once, when all parts stand and before the first compile
//   sameShader(GPU, TSL, scene, { clear: true });   // opaque and see-through parts share too
//
// Only MeshStandardMaterial takes part. A physical material, or one with a bump or its own nodes, keeps its shader.

type Any = any;
const PLACES = ['map', 'emissiveMap', 'roughnessMap'] as const;
let white: Record<string, Any> | null = null, turned: Any = null;
const twins = new WeakMap<object, Any>();

/** The same picture as another Texture. It follows the first: a new print on one shows on both. */
function twin(map: Any): Any {
  let t = twins.get(map);
  if (!t) {
    twins.set(map, t = map.clone());
    Object.defineProperty(t, 'version', { get: () => map.version, set() {} });
  }
  return t;
}

/**
 * Fills the empty places of each plain material in the scene. Returns how many materials it changed.
 * clear: an opaque part leaves its picture's alpha in the frame, and no longer writes 1. Use it where nothing reads the frame's alpha.
 */
export function sameShader(G: Any, TSL: Any, scene: Any, { clear = false }: { clear?: boolean } = {}): number {
  if (!white) {
    // K: three.js reads one picture once, however many places hold it. That is another shader, so each place has its own white.
    white = Object.fromEntries(PLACES.map(k => {
      const t = new G.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
      // K: WebGPU reads a picture with no filter in other words.
      t.minFilter = t.magFilter = G.LinearFilter;
      t.needsUpdate = true;
      return [k, t];
    }));
  }
  turned ??= TSL.normalViewGeometry.mul(TSL.faceDirection);
  const seen = new Set<Any>();
  let changed = 0;
  scene.traverse((o: Any) => {
    if (!o.isMesh) return;
    for (const m of [o.material].flat()) {
      if (seen.has(m) || !m?.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isNodeMaterial) continue;
      seen.add(m);
      const empty = PLACES.filter(k => !m[k]);
      // A part with no texture coordinates has nowhere to read a picture.
      if (!o.geometry.attributes.uv) continue;
      for (const k of empty) m[k] = white![k];
      if (m.map === m.emissiveMap) m.emissiveMap = twin(m.map);
      if (!m.bumpMap && !m.normalMap && !m.flatShading && !m.normalNode) m.normalNode = turned;
      // K: three.js writes alpha 1 for an opaque part with normal blending. That line is another shader.
      if (clear && !m.transparent && m.blending === G.NormalBlending) m.blending = G.NoBlending;
      m.needsUpdate = true;
      changed++;
    }
  });
  return changed;
}
