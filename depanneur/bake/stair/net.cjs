// Stands in for culori in Node: OKLCH to sRGB only.
const lin = ({ l = 0, c = 0, h = 0 }) => {
  const a = c * Math.cos((h || 0) * Math.PI / 180), b = c * Math.sin((h || 0) * Math.PI / 180);
  const L = (l + .3963377774 * a + .2158037573 * b) ** 3, M = (l - .1055613458 * a - .0638541728 * b) ** 3, S = (l - .0894841775 * a - 1.291485548 * b) ** 3;
  return { r: 4.0767416621 * L - 3.3077115913 * M + .2309699292 * S, g: -1.2684380046 * L + 2.6097574011 * M - .3413193965 * S, b: -.0041960863 * L - .7034186147 * M + 1.707614701 * S };
};
const g = v => v <= .0031308 ? 12.92 * v : 1.055 * Math.max(v, 0) ** (1 / 2.4) - .055;
const m = { toGamut: () => c => c, formatRgb: () => '#888', converter: to => c => { const o = lin(c); return to === 'lrgb' ? o : { r: g(o.r), g: g(o.g), b: g(o.b) }; } };
module.exports = new Proxy(m, { get: (t, k) => k === '__esModule' ? false : t[k] ?? __any(), has: () => true });
