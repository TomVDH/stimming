// The app: what every part of the toy shares, with its types.
import * as THREE from 'three/webgpu';
import { AQUA_DEFAULTS } from '../view/aqua/toylook.ts';
import type { TierName } from '../engine/quality.ts';
import type { Point } from '../sim/grid.ts';
import type { World } from '../sim/world.ts';
import type { Loader } from '../ui/toyloader.ts';
import type { Hud } from '../ui/hud.ts';
import type { SettingsStore } from '../ui/settings.ts';
import type { AquaLook, WaterMode } from '../view/aqua/toylook.ts';
import type { CropView } from '../view/crop.ts';
import type { knobs } from '../view/knobs.ts';
import type { LoopGate } from '../view/loopgate.ts';
import type { ParticleView } from '../view/particles.ts';
import type { Pipeline } from '../view/pipeline.ts';
import type { Rig } from '../view/rig.ts';
import type { Sky } from '../view/sky.ts';
import type { TerrainView } from '../view/terrain.ts';
import type { View } from '../view/view.ts';
import type { WaterView } from '../view/water.ts';

export type CameraMode = 'default' | 'tiltshift' | 'iso';
export type EdgeMode = 'slab' | 'fade';
export type WaterFinish = 'glass' | 'classic';

// The picks that no view or uniform holds by itself.
export interface Look {
  band: number;
  mode: CameraMode;
  crop: 'on' | 'off';
  cropSize: number;
  fluidCell: number;
  sea: string;
  waterLook: WaterFinish;
  resolution: 'auto' | number;
  shadowDepth: number;
  shadowColour: string;
  edge: EdgeMode;
  edgeWidth: number;
  fxStyle: string;
  water: WaterMode;
  seaState: string;
}

export interface Size { w: number; h: number }
export interface ViewOpts { keepCam?: boolean }
// Phase times in ms; inPlace marks a Reset without a rebuild.
export type ResetTimes = Record<string, number | boolean>;

export interface App {
  seed: string;
  tier: TierName;
  speed: number;
  simMs: number;
  look: Look;
  // The water mode the views are built with; look.water is the pick.
  waterActive: WaterMode | null;
  // The note under the Water row after a fallback.
  waterNote: string;
  // The Aqua rows by schema id; they outlive every water view.
  aqua: AquaLook;
  // Counts Aqua row changes.
  // A change makes the water tune its shapes again.
  aquaVersion: number;
  firstFrameMs: number | null;
  calls: Record<string, number>;
  errors: string[];
  size: Size;
  resScale: number;
  // A build runs, so the last frame stays on screen.
  busy: boolean;
  // The HUD, once the first world stands.
  ui: Hud | null;

  // Made at boot.
  loader: Loader;
  renderer: THREE.WebGPURenderer;
  timer: THREE.Timer;
  scene: THREE.Scene;
  // World content sits in a clipping group, so the iso crop can cut it.
  root: THREE.ClippingGroup;
  lights: { blast: THREE.PointLight; meteor: THREE.PointLight };
  camera: THREE.PerspectiveCamera;
  rig: Rig;
  settings: SettingsStore;
  loopGate: LoopGate;
  pipeline: Pipeline;
  sky: Sky;
  knobs: typeof knobs;
  readonly focus: number;

  // Made with each world.
  world: World;
  worldGroup: THREE.Group;
  views: View[];
  terrainView: TerrainView;
  waterView: WaterView;
  particles: ParticleView;
  crop: CropView;
  // View layers the hooks can hide one at a time.
  layers: Record<string, { group: THREE.Object3D } | undefined>;
  // World time with the part of a tick since the last one.
  renderTime?: number;
  warmMs?: object;
  lastWaterSwitch?: { mode: WaterMode; ms: number };
  lastReset?: ResetTimes;

  // look.ts
  setCam(name: string): void;
  setSea(name: string): void;
  setShadowDepth(v: number): void;
  setShadowColour(name: string): void;
  setEdge(v: EdgeMode): void;
  setEdgeWidth(v: number): void;
  setWaterLook(look: WaterFinish): void;
  setSeaState(name: string): Promise<void> | undefined;
  setAqua(id: string, v: number): void;
  setCameraMode(mode: CameraMode): void;
  // water.ts
  setWaterMode(mode: WaterMode): Promise<boolean>;
  // quality.ts
  setTier(tier: TierName): void;
  setResolution(v: 'auto' | number): void;
  // build.ts
  build(seed: string, opts?: ViewOpts): void;
  buildPhased(seed: string, from?: number, opts?: ViewOpts): Promise<void>;
  setFluidCell(cell: number): Promise<void>;
  reset(): boolean | Promise<boolean>;
  newWorld(seed?: string): Promise<string>;
  // frame.ts
  setSpeed(s: number): void;
  trigger(id: string, at: Point): unknown;
  renderFrame(): void;
  setSize(w: number, h: number): boolean;
  getSize(): Size;
  sleep(on: boolean): void;
  // hud.ts
  still(): boolean;
}

// The parts main.ts fills in before the first build reads them.
export function createState(seed: string, tier: TierName, errors: string[]): App {
  const start: Partial<App> = {
    seed, tier, errors,
    speed: 1,
    simMs: 0,
    look: { band: 0.15, mode: 'tiltshift', crop: 'on', cropSize: 320, fluidCell: 4, sea: 'channel', waterLook: 'glass', resolution: 'auto', shadowDepth: 0, shadowColour: 'neutral', edge: 'slab', edgeWidth: 90, fxStyle: 'toy', water: 'classic', seaState: 'regular' },
    waterActive: null,
    waterNote: '',
    aqua: { ...AQUA_DEFAULTS },
    aquaVersion: 0,
    firstFrameMs: null,
    calls: {},
    views: [],
    ui: null,
    busy: false,
    size: { w: 0, h: 0 },
    resScale: 1,
  };
  return start as App;
}
