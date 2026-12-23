// three.js for WebGPU, and its shader language, without types.
// The pinned types are 0.170; the runtime is 0.186.1.
import * as GPU from 'three/webgpu';
import * as TSL from 'three/tsl';

export const G = GPU as any;
export const T = TSL as any;
/** A shader node. */
export type N = any;
