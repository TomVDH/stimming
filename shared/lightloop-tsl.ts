// @ts-nocheck: the TSL types are 0.170; the runtime is 0.187.0.
// Light loop: a scene with several lamps and cascaded shadows, in short shaders. For WebGPURenderer and its WebGL2 backend.
// three.js writes the code of each lamp and each shadow sample out in full, in every material. Windows compiles all of it, for each shader.
//
//   renderer.lighting = loopLights(GPU, { most: 6 });      // before the first draw: plain lamps go through one loop
//   material.lightsNode = lampLoop([sun, ...lamps], 6);    // the same for a material with lights of its own
//   softTaps(TSL, sun.shadow, lamp.shadow);                // the same soft edge, with one turn for all five samples
//
// Lamps with a shadow or a picture keep their own code. The light is the same.
// A shadow must be told before its light's first draw. Clones for cascades keep the filter.
import { min } from 'three/tsl';
import DynamicLightsNode from 'three/addons/tsl/lighting/DynamicLightsNode.js';

/** K: a loop with no fixed limit runs on without end when its count is read wrong, and Windows then stops the graphics card. */
function limit(node) {
  for (const data of node._dataNodes.values()) {
    if (!data.countNode || Object.hasOwn(data, 'setup')) continue;
    const { setup, maxCount } = data;
    data.setup = builder => {
      const count = data.countNode;
      data.countNode = min(count, maxCount);
      try { return setup.call(data, builder); } finally { data.countNode = count; }
    };
  }
  return node;
}
class LimitedLights extends DynamicLightsNode {
  setLights(lights) { return limit(super.setLights(lights)); }
}

/** A lights node with a loop over its plain lamps, most at a time. */
export function lampLoop(lights = [], most = 6) {
  const node = new LimitedLights({ maxDirectionalLights: 1, maxPointLights: most, maxSpotLights: most, maxHemisphereLights: 1 });
  return node.setLights(lights);
}

/** The renderer's lighting, with that node for each scene. */
export function loopLights(G, { most = 6 } = {}) {
  const lighting = new G.Lighting();
  lighting.createNode = (lights = []) => lampLoop(lights, most);
  return lighting;
}

const TAPS = 5, GOLDEN = 2.399963229728653;

/**
 * three.js's own soft shadow: five samples on a disc, turned by chance in each pixel.
 * K: it takes a sine and a cosine for each sample. One turn for the whole disc gives the same places.
 */
export function softTaps(T, ...shadows) {
  const { Fn, cos, interleavedGradientNoise, reference, renderGroup, screenCoordinate, sin, texture, vec2 } = T;
  const known = new WeakMap(), sizes = shadow => {
    if (!known.has(shadow)) known.set(shadow, reference('radius', 'float', shadow).setGroup(renderGroup).div(reference('mapSize', 'vec2', shadow).setGroup(renderGroup)));
    return known.get(shadow);
  };
  const filter = Fn(({ depthTexture, shadowCoord, shadow, depthLayer }) => {
    const turn = interleavedGradientNoise(screenCoordinate.xy).mul(Math.PI * 2).toVar(), c = cos(turn).toVar(), s = sin(turn).toVar(), wide = sizes(shadow).toVar();
    let sum = null;
    for (let i = 0; i < TAPS; i++) {
      const r = Math.sqrt((i + 0.5) / TAPS), x = Math.cos(i * GOLDEN) * r, y = Math.sin(i * GOLDEN) * r;
      let tap = texture(depthTexture, shadowCoord.xy.add(vec2(c.mul(x).sub(s.mul(y)), s.mul(x).add(c.mul(y))).mul(wide)));
      if (depthTexture.isArrayTexture) tap = tap.depth(depthLayer);
      tap = tap.compare(shadowCoord.z);
      sum = sum ? sum.add(tap) : tap;
    }
    return sum.mul(1 / TAPS);
  });
  const mark = shadow => {
    const { clone } = shadow;
    shadow.filterNode = filter;
    shadow.clone = function() { return mark(clone.call(this)); };
    return shadow;
  };
  shadows.forEach(mark);
}
