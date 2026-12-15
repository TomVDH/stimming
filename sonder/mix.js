// @ts-check
// Sonder: how loud each recording is at a height. No page code, so tests load it.
const hill = (x, at, wide) => Math.exp(-((x - at) ** 2) / (wide * wide));
/**
 * How loud each layer is at a height, before its own level.
 * @param {number} h The view's height: 0 the street, 1 the roof.
 * @param {number} late 0 at dusk, 1 at 3 a.m.: the traffic thins out.
 */
export const levelsAt = (h, late) => ({
  street: hill(h, 0, 0.42) * (1 - 0.65 * late),
  road: (0.25 + 0.75 * hill(h, 0.3, 0.35)) * (1 - 0.45 * late),
  night: 0.35 + 0.65 * hill(h, 0.6, 0.4),
  roof: 0.2 + 0.8 * Math.min(1, Math.max(0, h * 1.3)),
});
