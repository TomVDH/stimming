// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// The disk pass's star features: one file each, plugged in by hooks.
// Each star's shader holds only its own features: D3D chokes on all of them.
// K: ../../render.ts SKY_FEATURES and SKY.

// The pass's state while a hook runs. TSL vars: assign to change them.
export interface SkyCtx {
  THREE: any;
  TSL: any;
  // The shared uniforms and noise: K, ../render.ts.
  U: Record<string, any>;
  N: { vn: any; fbm: any; cells: any; h13: any };
  R: number;
  // The optic: 0 off, 1 white light, 2 and up a filter.
  mode: number;
  // The view plane point; pre hooks warp it.
  P: any;
  r: any;
  hot: any;
  cool: any;
  shade: any;
  opt: any;
  tb: any;
  // On the disk: mu, the surface normal n and its star-frame point q, and the texture.
  mu?: any; n?: any; q?: any; tex?: any;
  // Off the disk: the height h, the star-frame direction u and point sp.
  h?: any; u?: any; sp?: any;
}

export interface SkyFeature {
  // The feature's uniform in SKY_FEATURES: K, ../../render.ts.
  id: string;
  // Sets this feature's uniforms from the frame.
  frame(v: any): void;
  // Warps the view plane before the radius: heave, beat, tides.
  pre?(c: SkyCtx): void;
  // Replaces the surface normal on the disk.
  normal?(c: SkyCtx): void;
  // Changes the surface texture before the limb darkening.
  tex?(c: SkyCtx): void;
  // Adds to the disk after the spots.
  disk?(c: SkyCtx): void;
  // Adds off the disk after the corona.
  limb?(c: SkyCtx): void;
  // Adds everywhere before the bubbles and the off weight.
  post?(c: SkyCtx): void;
  // Adds everywhere after the off weight, before the spots' shade.
  late?(c: SkyCtx): void;
  // Draws in front, after the spots' shade.
  front?(c: SkyCtx): void;
  // Scales the light last.
  out?(c: SkyCtx): void;
  // Replaces the whole pass: hot, cool, and two channels of its own.
  whole?(c: SkyCtx): any;
}

// A feature's maker: it builds its uniforms once.
// X holds the shared bakes: K, ../bakes.ts.
export type SkyFeatureMaker = (THREE: any, TSL: any, N: SkyCtx['N'], X: { bakes: any }) => SkyFeature;
