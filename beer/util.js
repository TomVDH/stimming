// @ts-check
// Small maths helpers for the beer toy.
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = (dt, tau) => 1 - Math.exp(-dt / tau);
export const rnd = () => Math.random();
