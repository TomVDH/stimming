// The Shader bench's scenes. A scene loads on its first pick.
import type { MakeScene } from './types.js';

/** Each scene: its name, the cards it suits, and its file. */
export const SCENES: Record<string, { name: string; cards: readonly string[]; load: () => Promise<MakeScene> }> = {
  albedo: {
    name: 'Albedo',
    cards: ['daytime', 'sky', 'clouds', 'weather', 'grade', 'tonemap', 'film', 'lens', 'burnin', 'bokeh', 'operator', 'glow', 'post3', 'smoke', 'glass', 'precip', 'skyweather', 'picture', 'wetpane'],
    load: async () => (await import('./albedo.js')).makeAlbedo,
  },
  plain: { name: 'Plain', cards: [], load: async () => (await import('./plain.js')).makePlain },
};
export { makeCamera, MOVES } from './camera.js';
export { makeShoot } from './shoot.js';
