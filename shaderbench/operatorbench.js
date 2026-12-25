// The Shader bench's Operator camera card: shared/operatorcam.ts on the Albedo scene (scenes/operate.ts).
// Both backends run the same file. A click on the picture keys the operator in on that point.
import { makeSceneCard } from './scenes/card.js';

/** @param {HTMLCanvasElement} canvas @param {import('./frame.js').CardCtx} ctx */
export function make(canvas, ctx) {
  // Off is a tripod: the same zoom, subject, lens and film, with no hand, no swing and no hunt.
  // The operator, the lens and the film own the other keys: the clouds have a `high` of their own.
  return makeSceneCard(canvas, ctx, { scene: 'albedo', off: { sway: 0, over: 0, fix: 0, swing: 0, miss: 0 }, operator: true, sceneKeys: ['plane', 'hour', 'rail'] });
}
