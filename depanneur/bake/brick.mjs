// Run with node depanneur/bake/brick.mjs and ImageMagick.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Eight stretchers by 22 courses at two millimetres per texel.
const w = 860, h = 825;
const clay = new Uint8ClampedArray(w * h * 3), buff = clay.slice(), normal = clay.slice(), pores = clay.slice();
const height = new Float32Array(w * h);
const wrap = (x, n) => (x % n + n) % n;
const smooth = x => (x = Math.min(1, Math.max(0, x)), x * x * (3 - 2 * x));
const mix = (a, b, t) => a + (b - a) * t;
let seed = 251;
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;

// All grain scales wrap across the joint at the tile edge.
function field(nx, ny = nx) {
  const values = Float32Array.from({ length: nx * ny }, rand);
  const at = (x, y) => values[wrap(y, ny) * nx + wrap(x, nx)];
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
    return mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), v);
  };
}
const fired = field(8, 22), depth = field(8, 22), hue = field(8, 22);
const stain = field(9, 6), grit = field(153, 211), chip = field(79, 81), crease = field(45, 173);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const u = (x + .5) / w, v = (y + .5) / h, k = y * w + x;
  const fine = grit(u * 153, v * 211), pit = chip(u * 79, v * 81), grain = rand();
  const b = v * 22 + (.8 * pit + .65 * fine + .3 * grain) / 75, j = Math.floor(b);
  const a = u * 8 + (j & 1) * .5 + (2 * fine + pit) / 215, i = Math.floor(a);
  const dx = (Math.abs(a - i - .5) - .5) * 215 + 9, dy = (Math.abs(b - j - .5) - .5) * 75 + 9;
  const edge = 4 - Math.min(0, Math.max(dx, dy)) - Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const broken = smooth((pit - .22) * 1.6) * 5;
  const face = smooth((edge - broken + 1.5) / 3), bevel = smooth((edge - broken + 2) / 9);
  const rough = crease(u * 45, v * 173), dirt = stain(u * 9, v * 6), burn = fired(i, j);
  const gritLevel = fine * .54 + rough * .55 + grain * .32;
  height[k] = bevel * (5.6 + 1.55 * depth(i, j)) + gritLevel + .62 * pit;
  const shade = 1 + burn * .18 + dirt * .072 + gritLevel * .127 + .046 * pit;
  const mortar = 139 + grain * 13 + fine * 12 + dirt * 9, rust = hue(i, j) * 9;
  const red = [121 + rust, 68 - rust * .38, 53 - rust * .46], tan = [135, 101 + rust, 78 + rust];
  for (let c = 0; c < 3; c++) {
    const joint = mortar - c * 4;
    clay[k * 3 + c] = mix(joint, red[c] * shade, face);
    buff[k * 3 + c] = mix(joint, tan[c] * shade, face);
  }
  pores[k * 3] = 158 + 90 * bevel + gritLevel * 12;
  pores[k * 3 + 1] = mix(238, 194 + 23 * burn + 21 * rough, face) + grain * 9;
}
const at = (x, y) => height[wrap(y, h) * w + wrap(x, w)];
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  // Image rows run down. The normal's green axis runs up.
  const dx = at(x - 1, y) - at(x + 1, y), dy = at(x, y + 1) - at(x, y - 1);
  const s = 127 / Math.hypot(dx, dy, 4);
  normal.set([128 + dx * s, 128 + dy * s, 128 + 4 * s], 3 * (y * w + x));
}
for (const [name, data, quality] of [['clay', clay, 82], ['buff', buff, 82], ['normal', normal, 91], ['pores', pores, 77]]) {
  const dest = fileURLToPath(new URL(`../brick-${name}.webp`, import.meta.url));
  execFileSync('magick', ['-size', `${w}x${h}`, '-depth', '8', 'rgb:-', '-quality', String(quality), dest], { input: data });
}
