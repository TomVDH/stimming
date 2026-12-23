// Thirty ways for a new loaf to arrive at its mark on the counter.
// Each is short, plays in the wide shot, and ends with the loaf at rest.

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const out = (v: number) => 1 - Math.pow(1 - v, 3);
export const inn = (v: number) => v * v * v;
export const io = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
// Past the end and back: a small overshoot.
export const back = (v: number) => 1 + 2.7 * Math.pow(v - 1, 3) + 1.7 * Math.pow(v - 1, 2);
// A ball that bounces three times and stops.
const bounce = (v: number) => {
  const n = 7.5625, d = 2.75;
  if (v < 1 / d) return n * v * v;
  if (v < 2 / d) return n * (v -= 1.5 / d) * v + 0.75;
  if (v < 2.5 / d) return n * (v -= 2.25 / d) * v + 0.9375;
  return n * (v -= 2.625 / d) * v + 0.984375;
};
// A fixed scatter for slice i: the same order on every run.
const scatter = (i: number) => { const q = Math.sin(i * 12.9898) * 43758.5453; return q - Math.floor(q); };
const PI = Math.PI;

export interface ArrivalStage {
  at: (dx: number, dy: number, dz: number) => void;
  rx: (a: number) => void; ry: (a: number) => void; rz: (a: number) => void;
  size: (s: number) => void; stretch: (sx: number, sy: number, sz: number) => void;
  show: (on: boolean) => void;
  slices: (fn: (i: number) => [number, number]) => void;
  once: (t: number, fn: () => void) => void;
  puff: (n: number, kick: number) => void;
  twinkle: (dy: number) => void;
  jolt: (v: number) => void;
  crumbs: (n: number) => void;
}

/**
 * One arrival: [name, seconds, run].
 * run(k, c) poses the loaf for time k, 0 to 1. c is the stage hand:
 *   c.at(dx, dy, dz)  the loaf's place, from its mark
 *   c.rx(a), c.ry(a), c.rz(a)  a turn about the loaf's own centre
 *   c.size(s), c.stretch(sx, sy, sz)  its scale
 *   c.show(on)  seen or not
 *   c.slices(fn)  an offset [dy, dz] for each slice, by index
 *   c.once(t, fn)  runs fn one time, when k passes t
 *   c.puff(n, kick), c.twinkle(dy), c.jolt(v), c.crumbs(n)  effects
 */
export const ARRIVALS: [string, number, (k: number, c: ArrivalStage) => void][] = [
  ['Slide in', 0.7, (k, c) => c.at(3 * (1 - out(k)), 0, 0)],
  ['Drop', 1.0, (k, c) => { c.at(0, 2.2 * (1 - bounce(k)), 0); c.once(0.36, () => { c.jolt(0.5); c.crumbs(14); }); }],
  ['Pop', 0.45, (k, c) => { c.size(Math.max(0.02, back(k))); c.once(0, () => c.twinkle(0.15)); }],
  ['Roll in', 1.1, (k, c) => { c.at(0, 0, 2.4 * (1 - out(k))); c.rx(-14 * (1 - out(k))); }],
  ['Spin down', 1.0, (k, c) => { const f = 1 - out(k); c.at(0, 0.7 * f, 0); c.ry(22 * f); c.size(1 + 1.6 * f); }],
  ['Rise through', 1.1, (k, c) => { c.at(0, -0.32 * (1 - out(k)), 0); c.once(0, () => c.puff(26, 1)); }],
  ['Flour puff', 0.8, (k, c) => { c.show(k > 0.25); c.size(k < 0.25 ? 0.02 : Math.max(0.02, out((k - 0.25) / 0.75))); c.once(0.25, () => { c.puff(60, 1.5); c.jolt(0.3); }); }],
  ['Falling star', 0.9, (k, c) => { c.once(0, () => c.twinkle(1.6)); c.show(k > 0.3); const u = clamp01((k - 0.3) / 0.7); c.at(0.5 * (1 - u), 2.4 * (1 - u * u), 0); c.once(0.985, () => { c.jolt(0.55); c.crumbs(16); }); }],
  ['Skid', 1.0, (k, c) => { c.at(-2.8 * (1 - back(k)), 0, 0); c.ry(Math.sin(k * 9) * (1 - k) * 0.5); }],
  ['Three hops', 1.2, (k, c) => { c.at(0, Math.abs(Math.sin(k * PI * 3)) * 0.38 * (1 - 0.4 * k), 1.9 * (1 - k)); c.once(0.34, () => c.jolt(0.2)); c.once(0.67, () => c.jolt(0.2)); c.once(0.99, () => c.jolt(0.3)); }],
  ['Tumble', 1.2, (k, c) => { const f = 1 - out(k); c.at(2.8 * f, Math.abs(Math.sin(k * PI * 3)) * 0.28 * (1 - k), 0); c.rz(-12 * f); }],
  ['Proof', 1.7, (k, c) => { const f = out(k); c.stretch(1.1 - 0.1 * f, 0.06 + 0.94 * f, 1.1 - 0.1 * f); }],
  ['Slice by slice', 1.4, (k, c) => c.slices(i => [1.5 * (1 - bounce(clamp01(k * 1.7 - (i / 14) * 0.7))), 0])],
  ['Zipper', 1.2, (k, c) => c.slices(i => [0, (i % 2 ? 1.7 : -1.7) * (1 - out(clamp01(k * 1.7 - (i / 14) * 0.7)))])],
  ['Swing in', 1.4, (k, c) => { const a = 1.3 * (1 - out(k)) * Math.cos(k * 7); c.at(Math.sin(a) * 2.2, 2.2 - Math.cos(a) * 2.2, 0); c.rz(a); }],
  ['Boomerang', 1.3, (k, c) => { c.at(3 * Math.cos(k * PI * 1.5) * (1 - k), 0.5 * Math.sin(k * PI), 0); c.ry(k * PI * 4); }],
  ['Belly flop', 0.9, (k, c) => { c.at(0, 2.0 * (1 - k * k), 0); c.rx(2 * PI * (1 - k)); c.once(0.985, () => { c.jolt(0.7); c.crumbs(20); }); }],
  ['Corkscrew', 1.3, (k, c) => { const a = 11 * (1 - k), r = 0.9 * (1 - k); c.at(Math.cos(a) * r, 1.7 * (1 - out(k)), Math.sin(a) * r); c.ry(a); }],
  ['Jelly', 1.1, (k, c) => { const w = Math.cos(k * 19) * (1 - k); c.stretch(1 - 0.2 * w, 1 + 0.36 * w, 1 - 0.2 * w); c.once(0, () => c.puff(18, 0.9)); }],
  ['Blink in', 0.9, (k, c) => c.show(k > 0.85 || Math.floor(k * 9) % 2 === 1)],
  ['Snap', 0.5, (k, c) => c.stretch(1 + 2.6 * (1 - back(k)), 1, 1)],
  ['Pancake flip', 0.9, (k, c) => { c.at(0, 0.55 * Math.sin(k * PI), 0); c.rx(PI * (1 - out(k))); }],
  ['Conveyor', 1.3, (k, c) => { const q = Math.floor(k * 7) / 7, u = k * 7 - Math.floor(k * 7); c.at(2.5 * (1 - Math.min(1, q + 1 / 7 * out(clamp01(u * 2)))), 0, 0); }],
  ['Slingshot', 1.3, (k, c) => { if (k < 0.5) { c.at(0, 0, 2.0 + 0.7 * io(k / 0.5)); c.stretch(1, 1, 1 - 0.25 * (k / 0.5)); } else { const u = (k - 0.5) / 0.5; c.at(0, 0, 2.7 * (1 - out(u))); c.stretch(1, 1, 1 + 0.5 * (1 - u)); } c.once(0.9, () => c.jolt(0.35)); }],
  ['Orbit in', 1.5, (k, c) => { const a = k * PI * 4, r = 1.3 * (1 - out(k)); c.at(Math.cos(a) * r, 0.02, Math.sin(a) * r * 0.6); c.ry(-a); }],
  ['On end, then over', 1.5, (k, c) => {
    // It lands standing, sways, and tips flat.
    const stand = k < 0.6 ? 1 : 1 - inn((k - 0.6) / 0.4);
    c.at(0, (k < 0.35 ? 2.0 * (1 - bounce(k / 0.35)) : 0) + 0.2 * stand, 0);
    c.rz(PI / 2 * stand + (k > 0.35 && k < 0.6 ? Math.sin(k * 40) * 0.05 : 0));
    c.once(0.13, () => c.jolt(0.35)); c.once(0.99, () => { c.jolt(0.6); c.crumbs(14); });
  }],
  ['Slice rain', 1.5, (k, c) => c.slices(i => { const u = clamp01(k * 1.9 - scatter(i) * 0.9); return [1.7 * (1 - u * u), 0]; })],
  ['From a crumb', 1.2, (k, c) => { c.size(Math.max(0.02, out(k) * out(k))); c.ry(9 * (1 - k)); c.once(0, () => c.twinkle(0.1)); }],
  ['Lift down', 1.8, (k, c) => { c.at(0, 2.1 * (1 - io(k)), 0); c.rz(Math.sin(k * 8) * 0.09 * (1 - k)); }],
  ['Flour burst', 0.9, (k, c) => { c.once(0, () => { c.puff(70, 1.6); c.jolt(0.3); }); c.size(Math.min(1, Math.max(0.02, k * 4))); c.at(0, 0.75 * Math.sin(k * PI), 0); c.once(0.985, () => c.jolt(0.4)); }],
];
