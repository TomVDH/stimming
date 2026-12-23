// The scene: the festival bay, a lonesome winter island, or a harbour city.
// The bay and the city ship (Tom, 2026-12-13); ?scene= still opens the island for work.
import { game } from './state.ts';
export const SCENES = ['bay', 'island', 'city'];
// The city's dimming: 0 all lights on, 1 at the height of a show.
export const cityDim = { value: 0 };
// Layer 1 holds what the water mirrors.
export const LIGHT = 1;
export const SHORE_Z = -1500;
// The toy starts small and grows after clean frames.
export const GROW = [{ budget: 0.45e6, maxDpr: 1 }, { budget: 1.0e6, maxDpr: 1.25 }, { budget: 1.6e6, maxDpr: 1.5 }];

export const rnd = () => (game.seed = (game.seed * 16807) % 2147483647) / 2147483647;
