// One ingredient or piece: a module that builds its model.
//
// The frame is the same as its signed distance in index.html (sdKind):
// world units at scale 1, origin at the thing's centre, +x along its length
// (the heading), +y up. The thing floats in that pose; the soup covers what lies low.
import type { Object3D } from 'three/webgpu';
import type { Body, World } from '../sim/bodies.ts';

export type Ladle = { on: boolean; x: number; z: number; vx: number; vz: number };

export type Model = {
  root: Object3D;
  // t: 0 raw, 1 cooked through. The model changes shape and colour with it.
  cook(t: number): void;
  animate?(body: Body, dt: number, world: World, spoon: Ladle): void;
  dispose(): void;
};

export type ThingModule = { id: string; build(): Model };
