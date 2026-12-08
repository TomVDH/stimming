declare module 'three/addons/tsl/math/curlNoise.js' {
  import type { Node, ShaderNodeObject } from 'three/tsl';
  type TSLNode = ShaderNodeObject<Node>;
  export function snoise(p: TSLNode): TSLNode;
  export function snoiseVec3(p: TSLNode): TSLNode;
}
