// Look knobs shared by every view. They outlive a world rebuild.
// Each is a multiplier; 1 is the tuned default.
import { uniform } from 'three/tsl';

export const knobs = {
  lampLight: uniform(1),
  windowLight: uniform(1),
  windowGlow: uniform(1),
  lampGlow: uniform(1),
  fxGlow: uniform(1),
  fxSmoke: uniform(1),
  fxSize: uniform(1),
  // Read on the CPU when a burst spawns.
  fxAmount: uniform(1),
  // Spawn share the quality tier allows; read on the CPU.
  fxBudget: uniform(1),
  // Quality tier for FX styles, to cap costly loops.
  // 0 is low, 1 medium, 2 high, 3 max, 4 xp.
  fxTier: uniform(2),
  swell: uniform(1),
  // 0 keeps the regular swell; 1 breaks it into sets with bent, short crests.
  swellScatter: uniform(0.7),
  ripple: uniform(1),
  foam: uniform(1),
  // How much the broad cloud mask thins open-sea foam.
  foamBreakup: uniform(0.7),
  // Higher clarity shows the seabed through deeper water.
  clarity: uniform(1),
  // How strongly the water colours what lies under it.
  waterTint: uniform(1),
  waterGlow: uniform(1),
  // Brightest sun glint on the water, as a share of the roll-off ceiling.
  glint: uniform(1),
  // How far waves bend the seabed seen through the water (XP tier).
  refract: uniform(1),
  // Light that scatters out through the glass cut faces, and their caustics.
  glassGlow: uniform(1),
  // Cut faces: 1 looks into the water volume (ray march), 0 shows lit glass.
  volumeOn: uniform(0),
  // Volume light rays: how bright the few rays are, and how deep they reach (1 = 25 m).
  causticPatch: uniform(0.4),
  causticDepth: uniform(1),
  // How much of the unlit volume behind a cut face fades to nothing.
  volumeFade: uniform(0.6),
  caustics: uniform(1),
  cloud: uniform(1),
  spray: uniform(1),
  // Particle steps per second; 0 steps once per drawn frame.
  fxRate: uniform(0),
  // Impact wash and the soft glow on the impact point.
  wash: uniform(1),
  impactGlow: uniform(1),
};
