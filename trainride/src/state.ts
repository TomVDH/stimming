// Values that more than one module writes.
// Each module sets its own fields at load, in the old global order.
import type * as THREE from 'three';

export interface State {
  // The passenger display's last drawn text; '' forces a redraw.
  pidKey: string;
  // Bridge and curve motion: on a rail bridge, under a road deck, the cant, the sway and its speed.
  brK: number;
  ovK: number;
  cant: number;
  sway: number;
  swingV: number;
  // How far the window is inside a tunnel: 0 outside, 1 deep in.
  tunT: number;
  // Dev: the plan-view camera and its height.
  topCam: THREE.PerspectiveCamera | null;
  topH: number;
  // The cabin reflection bake: done once, and the daylight it was baked at.
  baked: boolean;
  bakedDay: number;
  // The slow-frame rung: 0 full detail, 1 stepped down.
  rung: number;
  // The frame loop: page visible, the pending frame, the last frame time, the first frame drawn.
  visible: boolean;
  raf: number;
  lastT: number;
  ready: boolean;
}
export const state = {} as State;
