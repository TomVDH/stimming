// The FX lab's scenes. A scene loads on its first pick.
import type { MakeScene } from './types.js';

/** Each scene: its name, the cards it suits, and its file. */
export const SCENES: Record<string, { name: string; cards: readonly string[]; load: () => Promise<MakeScene> }> = {
  plain: { name: 'Plain', cards: [], load: async () => (await import('./plain.js')).makePlain },
};
export { makeCamera, MOVES } from './camera.js';
export { makeShoot } from './shoot.js';
