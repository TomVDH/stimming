declare module 'three/addons/tsl/math/curlNoise.js' {
  import type { Node, NodeRepresentation, ShaderNodeObject } from 'three/tsl';
  export const snoiseVec3: (p: NodeRepresentation) => ShaderNodeObject<Node>;
}
