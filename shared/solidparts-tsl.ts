// Solid parts: an opaque part leaves its colour out of each pass that draws no colour. For three 0.186.1 and up, WebGPURenderer and its WebGL2 backend.
// three.js works out a material's whole colour in the shadow pass to read its alpha. An opaque part does not need it.
// On Windows each such shader costs up to 4 s: an asphalt compiles its stones, cracks and patches again for a shadow.
// Screen light's first pass keeps normals and depth only, so the colour goes there too.
//   import { solidParts } from '../shared/solidparts-tsl.js';
//   solidParts(TSL, scene); // once, when all parts stand and before the first compile
// Give a material that cuts holes with Discard() in its colour userData.cuts = true: it keeps its colour in every pass.

type Any = any;

/** True when a part's shape comes from its geometry alone, so its colour says nothing about its shadow. */
export const isSolid = (m: Any): boolean => !m.transparent && !m.alphaTest && !m.alphaHash && !m.alphaMap && !m.map
  && !m.alphaTestNode && !m.maskNode && !m.maskShadowNode && !m.opacityNode && !m.castShadowNode && !m.userData.cuts;

/** Takes the colour out of the shadow and normal passes of each solid material in the scene. The picture stays the same. Returns how many it changed. */
export function solidParts(TSL: Any, scene: Any): number {
  const { Fn, vec4 } = TSL, done = new Set<Any>();
  scene.traverse((o: Any) => {
    if (!o.isMesh) return;
    for (const m of [o.material].flat()) {
      if (done.has(m) || !m?.colorNode?.isNode || m.userData.solidParts || !isSolid(m)) continue;
      done.add(m);
      const own = m.colorNode;
      m.colorNode = Fn((builder: Any) => (builder.material.isShadowPassMaterial || builder.renderer.lighting.shapeOnly ? vec4(0, 0, 0, 1) : vec4(own)))();
      m.userData.solidParts = true;
      m.needsUpdate = true;
    }
  });
  return done.size;
}
