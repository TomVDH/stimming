// The views: one corner, seen as a film cuts it.
// Each lens keeps the shop off the middle and lets a street run away.
import type { Shot } from './view.ts';

const near = 0.3, far = 90;

/** In the order that V takes. The first one opens the toy. */
export const SHOTS: Shot[] = [
  // One floor up, across the crossing.
  { id: 'crossing', label: 'Crossing', pos: [8.4, 4.3, 15.4], aim: [-1.5, 3.25, -1.6], fov: 38, width: 10.5, near, far },
  // Square to the wall and dead level: the sign sits right, the block runs left.
  { id: 'opposite', label: 'Opposite', pos: [-7.8, 1.7, 19.5], aim: [-7.8, 3.1, 0], fov: 38, width: 17, loose: 0.4, near, far },
  // The front street from its middle: a dark figure against the glass.
  { id: 'front', label: 'Front street', pos: [15.5, 1.6, 7.2], aim: [-2.2, 2.9, 3.4], fov: 25, width: 11.5, loose: 0.5, near, far },
  // A long lens down the side street: the cars and the lamps stack up.
  { id: 'side', label: 'Side street', pos: [6.3, 1.7, 20], aim: [3.1, 2.6, -4], fov: 26, width: 14, loose: 0.6, near, far },
  // From a roof: tracks, cars and one small person.
  { id: 'roof', label: 'Roof', pos: [10.5, 12.5, 8], aim: [1.5, 0, -2.8], fov: 42, width: 17, near, far },
  // The lens lies on the road.
  { id: 'kerb', label: 'Kerb', pos: [5.4, 0.45, 9.8], aim: [0.5, 2.4, -3], fov: 46, width: 16, loose: 0.4, near, far },
  // At the shoulder of the person who waits outside.
  { id: 'door', label: 'Door', pos: [3.2, 1.55, 6.2], aim: [1.5, 2, -3.5], fov: 44, width: 9.5, loose: 0.25, near, far },
  // Low by the counter: past the backs of the posters to the lamp, the snow and the red car.
  { id: 'inside', label: 'Inside', pos: [-1.65, 1, -2], aim: [2.7, 1.95, -4.75], fov: 53, width: 3.4, loose: 0.08, near, far, fixed: true },
];

/** The article's view: the shop on the left, the dark side street under the text. */
export const NOTE: Shot = { id: 'note', label: '', pos: [8.4, 4.3, 15.4], aim: [2.6, 3.6, -1.2], fov: 38, width: 19, loose: .5, near, far };
