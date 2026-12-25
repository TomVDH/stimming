// What the app asks of every view.
import type * as THREE from 'three/webgpu';

export interface View {
  // Draws the world's current state.
  sync(): void;
  // Clears effects after the world rewinds.
  reset?(): void;
  dispose(): void;
  // Cut faces that the Edge setting hides.
  walls?: THREE.Object3D;
}
