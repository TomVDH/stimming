// Types that the FX styles and the particle views share.
import type * as THREE from 'three/webgpu';
import type { UniformNode } from 'three/webgpu';
import type { knobs } from '../knobs.ts';
import type { Effect } from '../fxplayer.ts';
import type { Triple } from '../slab.ts';
import type { Buf, C, F, UF, V2, V3 } from '../tsl.ts';

// A low and a high end.
export type Ends = [number, number];

// Puff and fire blob fields; BLOB in particles.ts holds the defaults.
export interface BlobShape {
  heat: number;
  heatCover: number;
  hotTime: number;
  coreLight: number;
  wobble: number;
  churn: number;
}

// One particle pool's settings.
export interface Preset extends Partial<BlobShape> {
  look: string;
  cap: number;
  life: Ends;
  speed: Ends;
  up: Ends;
  gravity: number;
  drag: number;
  lift: number;
  curl: number;
  size: Ends;
  grow: number;
  bounce: number;
  // Start, end and hot colours.
  a: string;
  b: string;
  hot?: string;
  glow?: number;
  windK?: number;
  amount?: number;
  // Water drops vanish into the surface.
  sink?: boolean;
  trail?: boolean;
  detail?: number;
  // Seconds that trail smoke takes to shrink away.
  fade?: number;
  // The `style:pool` whose look a new pool draws with.
  from?: string;
}

export type PoolColour = 'a' | 'b' | 'hot';
export type PoolNumber = keyof BlobShape | 'amount' | 'lifeLo' | 'lifeHi' | 'speedLo' | 'speedHi' | 'upLo' | 'upHi' | 'sizeLo' | 'sizeHi'
  | 'gravity' | 'drag' | 'lift' | 'curl' | 'grow' | 'bounce' | 'glow' | 'windK';
// Values that the CPU folds from the others.
type Derived = 'heatEdge' | 'hotIn';
export type PoolUniforms = Record<PoolNumber | Derived, UF> & Record<PoolColour, UniformNode<'color', THREE.Color>>;
// What a look reads: live uniforms or constants.
export type Tuned = Record<'grow' | 'glow' | 'heat' | 'coreLight' | 'wobble' | 'churn' | 'hotTime' | Derived, F> & Record<PoolColour, C>;

// One burst of particles.
export interface BurstOpts {
  x: number;
  y: number;
  z: number;
  n: number;
  radius?: number;
  inner?: number;
  power?: number;
  // The end of a segment to spread along.
  to?: Triple | null;
  scale?: number;
  up?: Ends;
  lifeMul?: number;
  lifeAdd?: number;
}
export type Burst = (name: string, o: BurstOpts) => void;

export type StyleKnobs = Record<string, UF>;

// Inputs that every style builder shares.
export interface FxContext {
  uTime: UF;
  uDt: UF;
  uWind: UniformNode<'vec3', THREE.Vector3>;
  uWindOn: UF;
  knobs: typeof knobs;
  styleKnobs: StyleKnobs;
  sun: { dir: V3; daylight: C; color: UniformNode<'color', THREE.Color> };
  fxLight: { pos: UniformNode<'vec3', THREE.Vector3>; color: UniformNode<'color', THREE.Color> };
  toy: FxStyle;
}

export interface LookContext extends FxContext {
  pos: Buf<'vec3'>;
  vel: Buf<'vec3'>;
  life: Buf<'vec4'>;
  // The buffers to draw: live, or copies held at the style's rate.
  draw: { pos: Buf<'vec3'>; life: Buf<'vec4'> };
  k: F;
  alive: F;
  pu?: PoolUniforms;
}

export type Drawn = THREE.Sprite | THREE.Mesh;
export type HeadContext = Pick<FxContext, 'styleKnobs' | 'knobs' | 'sun' | 'fxLight' | 'uTime'>;
export interface HeadState {
  k: number;
  t: number;
  dir?: THREE.Vector3 | Triple;
  r?: number;
}
export interface MeteorHead {
  parts: THREE.Object3D[];
  update(s: HeadState): void;
  dispose(): void;
}

// One stretch of a meteor's fall.
export interface TrailSegment {
  x: number;
  y: number;
  z: number;
  to: Triple;
  len: number;
  k: number;
  r?: number;
  left?: number;
}

export interface BlastAt {
  x: number;
  y: number;
  z: number;
  r: number;
  wet: boolean;
  surfaceY: number;
}

export interface RingNodes {
  band: F;
  breakup: F;
  puff: F;
  uA: UF;
  uR: UF;
  uH: UF;
  p: V3;
  styleKnobs: StyleKnobs;
}
export interface Shading {
  colorNode: C | V3;
  opacityNode: F;
}
export interface RingShading {
  ring?: Shading;
  skirt?: Shading;
}

export interface PostInputs {
  uv: V2;
  impactAge: UF;
  impactPos: V2;
  styleKnobs: StyleKnobs;
}
export type PostFn = (image: V3, inputs: PostInputs) => V3;

export interface StyleKnob {
  key: string;
  value: number;
}

// The places in the toy where an effect can play.
export type Slot = 'blast' | 'water' | 'trail' | 'impact' | 'splash';

// One style's part of src/config/fx.json.
export interface FxEntry {
  presets?: Record<string, Partial<Preset>>;
  pools?: Record<string, Partial<Preset> & { from: string }>;
  effects?: Record<string, Effect>;
  use?: Partial<Record<Slot, { effect: string; mode?: string }>>;
  knobs?: Record<string, number>;
  look?: Record<string, number | string>;
}
export type FxFile = Record<string, FxEntry | undefined>;

// A particle look. A field a style leaves out falls back to Toy.
export interface FxStyle {
  id: string;
  name: string;
  ready: boolean;
  look?: (name: string, P: Preset, ctx: LookContext) => Drawn | Drawn[];
  meteor?: (ctx: HeadContext) => MeteorHead;
  blast?: (e: BlastAt, burst: Burst, toy: FxStyle) => void;
  trail?: (seg: TrailSegment, burst: Burst, toy: FxStyle) => void;
  ring?: (nodes: RingNodes) => RingShading;
  presets?: Record<string, Partial<Preset>>;
  knobs?: StyleKnob[];
  shipped?: FxFile;
  // Redraws per second for a stepped look; 0 is every step.
  hold?: number;
  post?: PostFn;
}
