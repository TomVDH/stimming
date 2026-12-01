// Small maths helpers for the beer toy.
// Ported from beer/util.js at c1e9e727.
export const clamp = (x: number, a = 0, b = 1): number => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = (dt: number, tau: number): number => 1 - Math.exp(-dt / tau);
export const rnd = (): number => Math.random();
