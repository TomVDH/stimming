// The one contract for a Shader bench scene (docs/plans/fxlab-scenes.md).
// A scene gives linear light with no tone mapping.
// It runs on three 0.186.1's WebGPURenderer, on WebGPU and on its WebGL2 backend.
import type { Group, Node, PerspectiveCamera, Texture, WebGPURenderer } from 'three/webgpu';

export type V3 = readonly [number, number, number];

/** One framed view, and how far a hand may leave it. */
export type View = {
  eye: V3;
  target: V3;
  /** Vertical field of view in degrees, at 16 to 9. */
  fov: number;
  /** Look limits to each side, in degrees. */
  yaw: number;
  pitch: number;
  /** The least and most zoom; 1 is the view's own. */
  zoom: readonly [number, number];
};

/** A light an effect may name, such as a flare. */
export type NamedLight = {
  at: V3;
  /** True when `at` is a direction: the sun, a star. */
  far?: boolean;
  /** Linear colour, 1 at its strongest channel. */
  colour: V3;
  /** 0 is off; 1 is the scene's own strength. */
  level: number;
  /** The disc's radius in metres, or in radians for a far light. */
  radius: number;
};

/** A lab knob: key, label, low, high, step, default, hint. */
export type Knob = readonly [key: string, label: string, lo: number, hi: number, step: number, def: number, hint?: string];
export type Values = Record<string, number>;

export type LabScene = {
  /** Optional weather layers made by the scene, under the same clock as the foreground. */
  joinWeather?(env: import('../../shared/system-skyweather.js').SkyWeather, sea: import('../../shared/system-seastate.js').SeaSystem): void;
  readonly id: string;
  readonly group: Group;
  /** Draws behind the group; a far layer, or a plain colour. */
  readonly background: Node | null;
  readonly environment: Texture | null;
  readonly near: number;
  readonly far: number;
  readonly knobs: readonly Knob[];
  readonly views: { wide: View; medium: View; close: View };
  /** Named sets of knob values. */
  readonly looks?: Record<string, Values>;
  /** Values that follow a choice until edited. */
  readonly loads?: Record<string, Values[]>;
  /** The lights now, by name. */
  lights(): Record<string, NamedLight>;
  /** Things an operator may film, by name; far when `at` is a direction. */
  subjects?(): Record<string, { at: V3; far?: boolean }>;
  /** TSL: where a pixel's point stood one frame ago. p is its place in the frame, at its point in the world. */
  was?(p: any, at: any): any;
  set(v: Values): void;
  /** Moves the scene's own clock by dt seconds; the mover's speed is a knob. */
  update(dt: number): void;
  /** Draws what the frame reads: the far layer, a mirror, the clouds. */
  prepare(renderer: WebGPURenderer, camera: PerspectiveCamera, width: number, height: number): void;
  /** False while more frames would still improve the picture. */
  settled?(): boolean;
  readonly ready: Promise<void>;
  dispose(): void;
};

export type MakeScene = (renderer: WebGPURenderer) => LabScene;
