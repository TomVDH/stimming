// Shared parts for the Star Chart kind icons: tones, light, haze and motion.

export const f = n => +n.toFixed(2);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const DEG = Math.PI / 180;

// An object colour "oklch(L C H)" as numbers.
export const parse = s => s.match(/oklch\(([\d.]+) ([\d.]+) ([\d.]+)/).slice(1, 4).map(Number);
// A shade of colour c: lightness moves by dl, chroma scales by kc, hue turns by dh.
export const tone = (c, dl = 0, kc = 1, dh = 0) => `oklch(${f(clamp(c[0] + dl, 0.02, 0.99))} ${f(c[1] * kc)} ${f(c[2] + dh)})`;

const stops = s => s.map(([o, c, op = 1]) => `<stop offset="${o}" style="stop-color: ${c}; stop-opacity: ${op}"/>`).join('');
export const lg = (id, s, a = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${a}>${stops(s)}</linearGradient>`;
export const rg = (id, s, a = 'cx="0.5" cy="0.5" r="0.5"') => `<radialGradient id="${id}" ${a}>${stops(s)}</radialGradient>`;

// The menu's shared light: a rim and a soft top-left glint.
export const light = (u, lit = 0.38) => lg(`${u}rim`, [[0, '#fff', 0.62], [0.5, '#fff', 0]], 'x1="0" y1="0" x2="1" y2="1"')
  + rg(`${u}lit`, [[0, '#fff', lit], [1, '#fff', 0]], 'cx="0.32" cy="0.26" r="0.7"');
// A self-lit sphere: a hot middle, the body colour, a dark limb.
export const sphere = (id, c) => rg(id, [[0, tone(c, 0.16, 0.4)], [0.5, tone(c)], [0.85, tone(c, -0.18, 0.9)], [1, tone(c, -0.32, 0.8)]], 'cx="0.42" cy="0.4" r="0.62"');
// Haze in the body colour, open in the middle and gone at the edge.
export const haze = (id, c, op = 0.5) => rg(id, [[0, tone(c, 0.05), op], [0.5, tone(c, -0.1), op * 0.4], [1, tone(c, -0.25), 0]]);
export const soft = (id, s) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${s}"/></filter>`;
// A body in the menu's language: gradient, then lit, then a rim 2 wide.
export const ball = (u, x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${u}${fill})"/>`
  + `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${u}lit)"/>`
  + `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="url(#${u}rim)" stroke-width="2"/>`;

// Slow tweens on one state object; each repaints the icon.
export const mover = (gsap, st, paint) => (to, duration, ease = 'power2.out', more = {}) =>
  gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint, ...more });
// Angle t, moved by whole periods to the nearest side of angle a.
export const near = (t, a, period = 360) => {
  while (t - a > period / 2) t -= period;
  while (t - a < -period / 2) t += period;
  return t;
};
export const still = { enter() {}, move() {}, leave() {} };
