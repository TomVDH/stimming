// @ts-check
// OKLCH accents stay editable as CSS, including gradients.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const turn = h => (h % 360 + 360) % 360;
const fixed = v => Number(v.toFixed(3));
const colour = (l, c, h) => `oklch(${fixed(l)} ${fixed(c)} ${fixed(turn(h))})`;
const gamma = v => v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const byte = v => Math.round(clamp(gamma(v), 0, 1) * 255).toString(16).padStart(2, '0');

export function parseOklch(value) {
    const m = String(value || '').match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.-]+)/i);
    return m ? { l: Number(m[1]), c: Number(m[2]), h: Number(m[3]) } : null;
}

export function randomColour(random = Math.random) {
    return colour(0.68 + random() * 0.18, 0.09 + random() * 0.09, random() * 360);
}

export function randomGradient(random = Math.random) {
    const h = random() * 360, spread = 35 + random() * 105, direction = random() < 0.5 ? -1 : 1;
    return `linear-gradient(135deg, ${colour(0.58 + random() * 0.12, 0.1 + random() * 0.08, h)}, ${colour(0.72 + random() * 0.1, 0.1 + random() * 0.08, h + direction * spread * 0.55)} 52%, ${colour(0.78 + random() * 0.12, 0.08 + random() * 0.08, h + direction * spread)})`;
}

export function gradientFromAccent(accent, random = Math.random) {
    const base = parseOklch(accent) || parseOklch(randomColour(random));
    const direction = random() < 0.5 ? -1 : 1;
    return `linear-gradient(135deg, ${colour(clamp(base.l - 0.12, 0.48, 0.82), clamp(base.c * 1.08, 0.06, 0.2), base.h - direction * 18)}, ${colour(base.l, base.c, base.h)} 52%, ${colour(clamp(base.l + 0.1, 0.58, 0.92), clamp(base.c * 0.82, 0.05, 0.18), base.h + direction * 32)})`;
}

export const GRADIENT_SCHEMES = {
    accent: 'Soft accent',
    monochrome: 'Monochrome',
    shades: 'Tints & shades',
    analogous: 'Analogous',
    complementary: 'Complementary',
    split: 'Split complementary',
    triadic: 'Triadic',
    tetradic: 'Tetradic',
    square: 'Square',
    warm: 'Warm',
    cool: 'Cool',
    pastel: 'Pastel',
    vivid: 'Vivid',
    neutral: 'Neutral',
    negative: 'Negative',
};

const gradient = stops => `linear-gradient(135deg, ${stops.map((c, i) => `${c} ${Math.round(i / (stops.length - 1) * 100)}%`).join(', ')})`;

export function schemeGradient(accent, scheme, random = Math.random) {
    const p = parseOklch(accent) || parseOklch(randomColour(random));
    const at = (l = p.l, c = p.c, h = p.h) => colour(clamp(l, 0.18, 0.96), clamp(c, 0, 0.3), h);
    const stopSet = {
        accent: [at(p.l - 0.1, p.c * 1.05, p.h - 18), at(), at(p.l + 0.1, p.c * 0.82, p.h + 32)],
        monochrome: [at(p.l - 0.18, p.c * 0.72), at(), at(p.l + 0.16, p.c * 0.6)],
        shades: [at(0.32, p.c * 1.05), at(0.62, p.c), at(0.9, p.c * 0.42)],
        analogous: [at(p.l, p.c, p.h - 36), at(p.l + 0.06, p.c * 0.9, p.h), at(p.l - 0.02, p.c, p.h + 36)],
        complementary: [at(), at(p.l, p.c, p.h + 180)],
        split: [at(), at(p.l + 0.08, p.c * 0.9, p.h + 150), at(p.l - 0.04, p.c, p.h + 210)],
        triadic: [at(), at(p.l, p.c, p.h + 120), at(p.l, p.c, p.h + 240)],
        tetradic: [at(), at(p.l, p.c, p.h + 60), at(p.l, p.c, p.h + 180), at(p.l, p.c, p.h + 240)],
        square: [at(), at(p.l, p.c, p.h + 90), at(p.l, p.c, p.h + 180), at(p.l, p.c, p.h + 270)],
        warm: [at(p.l - 0.08, p.c, 10), at(p.l + 0.06, p.c, 45), at(p.l + 0.12, p.c * 0.8, 80)],
        cool: [at(p.l - 0.06, p.c, 200), at(p.l + 0.05, p.c, 240), at(p.l + 0.1, p.c * 0.8, 280)],
        pastel: [at(0.84, Math.min(p.c, 0.07), p.h - 24), at(0.92, Math.min(p.c, 0.055), p.h), at(0.86, Math.min(p.c, 0.07), p.h + 24)],
        vivid: [at(0.56, Math.max(p.c, 0.22), p.h - 30), at(0.7, Math.max(p.c, 0.24), p.h), at(0.6, Math.max(p.c, 0.22), p.h + 30)],
        neutral: [at(0.3, 0.018), at(0.62, 0.012), at(0.9, 0.008)],
        negative: [at(1 - p.l, p.c, p.h + 180), at(0.5 + (0.5 - p.l) * 0.5, p.c * 0.8, p.h + 180), at(p.l, p.c, p.h)],
    };
    if (scheme === 'random') {
        const names = Object.keys(GRADIENT_SCHEMES);
        scheme = names[Math.floor(random() * names.length)];
    }
    return gradient(stopSet[scheme] || stopSet.accent);
}

export function hexToOklch(hex) {
    const m = String(hex).match(/^#([\da-f]{6})$/i);
    if (!m) return null;
    const [r, g, b] = [0, 2, 4].map(i => linear(parseInt(m[1].slice(i, i + 2), 16) / 255));
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m2 = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m2 - 0.0040720468 * s;
    const a = 1.9779984951 * l - 2.428592205 * m2 + 0.4505937099 * s;
    const b2 = 0.0259040371 * l + 0.7827717662 * m2 - 0.808675766 * s;
    return colour(L, Math.hypot(a, b2), Math.atan2(b2, a) * 180 / Math.PI);
}

export function accentToHex(accent) {
    const p = parseOklch(accent);
    if (!p) return '#ffffff';
    const a = p.c * Math.cos(p.h * Math.PI / 180), b = p.c * Math.sin(p.h * Math.PI / 180);
    const l = (p.l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (p.l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (p.l - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return `#${byte(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)}${byte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)}${byte(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)}`;
}
