// The FX stack for one style: particles, blast and meteor.
// The toy and the VFX bench both build it here.
import { createParticleView } from './particles.js';
import { createBlastView } from './blast.js';
import { createMeteorView } from './meteor.js';
import { getStyle, knobUniforms } from './fxstyles/index.js';
import { createFxPlayer } from './fxplayer.js';

// `lights` is the app.lights pair.
// The views never add a light.
export function makeFxViews(scene, { world, renderer, terrainView, water, ground, pipeline, camera, shake, sky, lights, now, style = getStyle('toy') }) {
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
