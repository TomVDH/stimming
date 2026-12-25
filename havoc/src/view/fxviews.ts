// The FX stack for one style: particles, blast and meteor.
// The toy and the VFX bench both build it here.
import { createParticleView } from './particles.ts';
import { createBlastView } from './blast.ts';
import { createMeteorView } from './meteor.ts';
import { getStyle, knobUniforms } from './fxstyles/index.ts';
import { createFxPlayer } from './fxplayer.ts';
import type * as THREE from 'three/webgpu';
import type { World } from '../sim/world.ts';
import type { TerrainView } from './terrain.ts';
import type { WaterView } from './water.ts';
import type { GroundView } from './groundtex.ts';
import type { Pipeline } from './pipeline.ts';
import type { Sky } from './sky.ts';
import type { FxStyle } from './fxstyles/types.ts';

export interface FxLights {
  blast: THREE.PointLight;
  meteor: THREE.PointLight;
  carriers?: THREE.PointLight[];
}

interface FxViewOpts {
  world: World;
  renderer: THREE.WebGPURenderer;
  terrainView: TerrainView;
  water: WaterView;
  ground: GroundView;
  pipeline: Pipeline;
  camera: THREE.PerspectiveCamera;
  shake: (amount: number) => void;
  sky: Sky;
  lights: FxLights;
  now: () => number;
  style?: FxStyle;
}

// `lights` is the app.lights pair.
// The views never add a light.
export function makeFxViews(scene: THREE.Object3D, { world, renderer, terrainView, water, ground, pipeline, camera, shake, sky, lights, now, style = getStyle('toy') }: FxViewOpts) {
  // Style shaders read the blast light as their FX light.
  const particles = createParticleView(scene, world, { renderer, terrainView, water, camera, now, style, sky, fxLight: lights.blast });
  // One player plays fx.json effects for every slot, in particle time.
  const player = createFxPlayer((name, o) => particles.burst(name, o), now ?? (() => world.time));
  // The bench adds fire carriers to the pair; the toy has none.
  const blast = createBlastView(scene, world, { terrainView, water, ground, pipeline, camera, shake, particles, light: lights.blast, carriers: lights.carriers ?? [], now, style, player });
  const meteor = createMeteorView(scene, world, { particles, light: lights.meteor, now, style, sky, fxLight: lights.blast, player });
  // Without a post node the pipeline keeps its plain chain.
  pipeline.setPost(style.post ?? null, knobUniforms(style));
  // The blast view holds the player, so the bench can fire effects.
  return { particles, blast, meteor };
}
