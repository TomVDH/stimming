// Printed ink: the glyph atlas, the labels on the boxes and the code boards.
// goods.ts packs each code into one number; the shader unpacks it.
import {
  CanvasTexture, Color, InstancedBufferAttribute, NoColorSpace, PlaneGeometry, Vector3,
  type BufferGeometry, type MeshStandardMaterial,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BOX } from '../hall/parts.ts';
import { KRAFT } from '../hall/lanes.ts';
import { HAUL_INKS, HUBS, KINDS, NO_BAND, ZONES, type Route } from './goods.ts';

// --- The glyphs ---
const INK = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-', COLS = 8, ROWS = 5, CELL = { w: 96, h: 128 };
// The shader reads 0.76 of a cell, so M and W squeeze to fit.
const WIDE = 72;
const FONT = '800 138px "Iosevka Charon"';
const sheet = document.createElement('canvas');
sheet.width = COLS * CELL.w; sheet.height = ROWS * CELL.h;
const glyphs = new CanvasTexture(sheet);
glyphs.colorSpace = NoColorSpace;
glyphs.anisotropy = 8;
function drawGlyphs() {
  const g = sheet.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, sheet.width, sheet.height);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `${FONT}, monospace`;
  [...INK].forEach((ch, i) => g.fillText(ch, (i % COLS + 0.5) * CELL.w, (Math.floor(i / COLS) + 1) * CELL.h - 14, WIDE));
  glyphs.needsUpdate = true;
}
drawGlyphs();
// The font can arrive after the first frame.
document.fonts?.load(FONT, INK).then(drawGlyphs).catch(() => {});

// The first and the second ink of each band.
const PAIRS = [...ZONES.map(z => z.inks), HAUL_INKS, [0x16181c, 0x16181c], ...HUBS.map(h => h.inks)];
const BANDS = [0, 1].flatMap(i => PAIRS.map(p => new Color(p[i])));
const uniforms = {
  uGlyphs: { value: glyphs },
  uBands: { value: BANDS },
  uSize: { value: KINDS.map(k => new Vector3(k.w, k.h, k.d)) },
  uCard: { value: KRAFT.map(hex => new Color(hex)) },
};

const WORD_GLSL = /* glsl */`
uniform sampler2D uGlyphs;
uniform vec3 uBands[${BANDS.length}];
// Character i of a code: a letter, two digits, a dash, two digits.
float charOf(float code, float i) {
  if (code < 0.5 || (i > 2.5 && i < 3.5)) return 36.0;
  if (i < 0.5) return 10.0 + floor((code + 0.5) / 10000.0);
  float by = i < 1.5 ? 1000.0 : i < 2.5 ? 100.0 : i < 4.5 ? 10.0 : 1.0;
  return mod(floor((code + 0.5) / by), 10.0);
}
vec3 inkOne(float band) { return uBands[int(band + 0.5)]; }
vec3 inkTwo(float band) { return uBands[int(band + 0.5) + ${PAIRS.length}]; }
// The ink of some characters over a unit box; d holds the slopes of p.
float word(vec2 p, vec4 d, float code, float first, float count) {
  if (p.x <= 0.0 || p.x >= 1.0 || p.y <= 0.0 || p.y >= 1.0) return 0.0;
  float x = p.x * count, ch = charOf(code, first + floor(x));
  vec2 k = vec2(count * 0.76 / ${COLS}.0, 1.0 / ${ROWS}.0);
  vec2 at = vec2(mod(ch, ${COLS}.0) + 0.5 + (fract(x) - 0.5) * 0.76, ${ROWS - 1}.0 - floor(ch / ${COLS}.0) + p.y);
  return textureGrad(uGlyphs, at / vec2(${COLS}.0, ${ROWS}.0), d.xy * k, d.zw * k).r;
}
`;

// --- Labels on boxes ---
const TAG_VERT = /* glsl */`
attribute vec2 aBox;
uniform vec3 uSize[${KINDS.length}];
// The code, the band, the kind and the seed.
flat varying vec4 vTag;
flat varying vec3 vHalf;
varying vec3 vIn;
varying vec3 vUp;
vec3 boxSize;
void boxTag() {
  float whole = floor(aBox.y);
  vTag = vec4(aBox.x, floor(whole / 8.0), mod(whole, 8.0), aBox.y - whole);
  boxSize = uSize[int(vTag.z + 0.5)];
  vHalf = 0.5 * boxSize; vIn = position * boxSize; vUp = normal;
}
`;
const TAG_FRAG = /* glsl */`
uniform vec3 uCard[3];
flat varying vec4 vTag;
flat varying vec3 vHalf;
varying vec3 vIn;
varying vec3 vUp;
float boxRough;
// A thermal label: the code, the chute in a black block, bars, and the zone's band.
vec3 labelAt(vec2 p, vec4 d, float code, float band, float seed) {
  if (p.y < 0.13) return inkOne(band);
  vec2 big = vec2(0.6, 0.46), block = vec2(0.28, 0.4);
  float ink = word((p - vec2(0.05, 0.5)) / big, d / big.xyxy, code, 0.0, 3.0);
  vec2 q = (p - vec2(0.68, 0.53)) / block;
  if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) ink = 1.0 - word((q - 0.08) / 0.84, d / block.xyxy / 0.84, code, 4.0, 2.0);
  if (p.y > 0.19 && p.y < 0.45 && p.x > 0.05 && p.x < 0.95) {
    // Far bars blend to grey, so they do not flicker.
    float bar = step(0.48, fract(sin(floor(p.x * 58.0) * 12.9898 + seed * 78.233) * 43758.5453));
    ink = mix(bar, 0.5, smoothstep(0.35, 1.0, length(d.xz) * 58.0));
  }
  return mix(vec3(0.8, 0.8, 0.77), vec3(0.018), ink);
}
// A hard edge at zero, one pixel soft.
float edge(float v, float px) { return clamp(v / px + 0.5, 0.0, 1.0); }
// How much of the second ink a print shows at q, in metres on its face.
float printAt(float style, vec2 q, float px) {
  // Far prints blend to an even mix, so they do not flicker.
  float far = smoothstep(0.03, 0.07, px);
  if (style < 1.5) return mix(edge(0.17 * (abs(fract((q.x + q.y) / 0.17) - 0.5) - 0.25), px * 1.4), 0.5, far);
  vec2 k = q / 0.12;
  k.x += 0.5 * mod(floor(k.y), 2.0);
  return mix(edge(0.036 - 0.12 * length(fract(k) - 0.5), px), 0.28, far);
}
void boxInk(inout vec3 card, bool bag) {
  float seed = vTag.w;
  bool top = bag || vUp.y > 0.5, end = !top && abs(vUp.x) > 0.5;
  vec3 one = inkOne(vTag.y), two = inkTwo(vTag.y);
  // Each label lies a little askew, and half of them lie the other way round.
  float wide = clamp(1.3 * vHalf.x, 0.23, 0.3), a = (fract(seed * 71.0) - 0.5) * 0.16;
  vec2 size = vec2(wide, wide * 0.66), room = max(vec2(0.0), 2.0 * vHalf.xz - size - 0.05);
  vec2 p = vec2(vIn.x, -vIn.z) * (fract(seed * 5.0) < 0.5 ? 1.0 : -1.0);
  p -= (vec2(fract(seed * 17.0), fract(seed * 43.0)) - 0.5) * room;
  p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
  if (end) { size = vec2(0.2, 0.132); p = vec2(-vIn.z * sign(vUp.x), vIn.y + 0.01); }
  p = p / size + 0.5;
  vec4 d = vec4(dFdx(p), dFdy(p));
  float soft = fwidth(vIn.z) + 1e-5;
  vec3 slope = fwidth(vIn);
  float px = max(max(slope.x, slope.y), slope.z) + 1e-5;
  bool plain = false;
  if (bag) {
    boxRough = 0.42;
    // Large mailers are plain; half of the small ones have dots.
    card = vTag.z < 4.5 ? one : mix(two, one, printAt(2.0, vIn.xz, px) * step(0.5, fract(seed * 13.0)));
    // A welded seam at each end.
    card *= 1.0 - 0.25 * smoothstep(vHalf.x - 0.022, vHalf.x - 0.014, abs(vIn.x));
  } else {
    boxRough = 0.86;
    float tone = fract(seed * 29.0), pick = fract(seed * 13.0);
    vec2 q = top ? vIn.xz : end ? vIn.zy : vIn.xy;
    vec3 tape = vec3(0.72, 0.64, 0.5);
    // Only a tall box is plain card: its ends have room for the label.
    plain = vHalf.y > 0.14 && pick < 0.6;
    if (plain) {
      card *= uCard[tone < 0.4 ? 0 : tone < 0.7 ? 1 : 2];
      // The icon's sticker: one square on the lid, cut in two inks.
      vec2 s = vIn.xz / (0.74 * min(vHalf.x, vHalf.z));
      if (top) {
        float on = edge(1.0 - max(abs(s.x), abs(s.y)), px * 6.0);
        card = mix(card, mix(two, one, edge(s.x + s.y, px * 8.0)), on);
        boxRough = mix(boxRough, 0.45, on);
      }
    } else {
      float style = vHalf.y > 0.14 ? floor((pick - 0.6) * 10.0) : floor(pick * 4.0);
      // Plain ink, stripes, dots, or a ribbon both ways.
      if (style < 0.5) { card *= one; tape = two; }
      else if (style < 2.5) card *= mix(one, two, printAt(style, q, px));
      else {
        float ribbon = edge(0.042 - abs(q.x), px);
        if (top) ribbon = max(ribbon, edge(0.042 - abs(q.y), px));
        card *= mix(one, two, ribbon);
        tape = card;
      }
      boxRough = 0.62;
    }
    // One strip of tape closes the lid and runs down both ends.
    float strip = 1.0 - smoothstep(0.024 - soft, 0.024 + soft, abs(vIn.z));
    if (!top) strip *= end ? step(vHalf.y - 0.07, vIn.y) : 0.0;
    if (plain && top) strip *= step(0.74 * min(vHalf.x, vHalf.z), abs(vIn.x));
    card = mix(card, tape, strip);
    boxRough = mix(boxRough, 0.28, strip);
  }
  bool room2 = (top && !plain) || (end && vHalf.y > 0.14);
  if (room2 && p.x > 0.0 && p.x < 1.0 && p.y > 0.0 && p.y < 1.0) {
    card = labelAt(p, d, vTag.x, vTag.y, seed);
    boxRough = 0.55;
  }
}
`;
// Gives a box its size, its card and its label. Call it after the path patch.
export function boxSkin(mat: MeshStandardMaterial, bag: boolean) {
  const base = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    base.call(mat, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${TAG_VERT}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nboxTag();\nobjectNormal = normalize(objectNormal / boxSize);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= boxSize;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${WORD_GLSL}${TAG_FRAG}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\nboxInk(diffuseColor.rgb, ${bag});`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = boxRough;');
  };
  mat.customProgramCacheKey = () => `${key}-box-${bag}`;
  return mat;
}
// The two numbers of a box: its code, then its band, kind and seed.
export const boxTag = (r: Route, kind: number, seed: number) => [r.code, r.band * 8 + kind + Math.min(seed, 0.999)];
export const cartonShape = () => BOX.clone();
// A full mailer: one sheet, high in the middle and thin at its edge.
export function bagShape(): BufferGeometry {
  const g = new PlaneGeometry(1, 1, 8, 6).rotateX(-Math.PI / 2), at = g.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const x = 2 * at.getX(i), z = 2 * at.getZ(i);
    const swell = Math.sqrt(Math.max(0, (1 - x ** 4) * (1 - z ** 4)));
    at.setY(i, -0.5 + swell * (0.9 + 0.1 * Math.sin(x * 5 + z * 3)));
  }
  g.computeVertexNormals();
  return g;
}

// --- Code boards ---
// A dark board with pale letters and a thin band in the zone's colour.
// Without a fixed size, each copy's own scale gives the size.
export function boardSkin(mat: MeshStandardMaterial, letters: 3 | 6, fixed?: [number, number]) {
  const base = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  const size = fixed ? `vec2(${fixed.map(v => v.toFixed(3))})` : 'vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz))';
  mat.onBeforeCompile = (shader, renderer) => {
    base.call(mat, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aCode;\nflat varying vec2 vCode;\nflat varying vec2 vWide;\nvarying vec2 vFace;')
      // Only the two broad faces take ink.
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvCode = aCode; vWide = ${size};\nvFace = ${fixed ? '(uv - 0.5) * vWide' : 'abs(normal.z) > 0.5 ? (uv - 0.5) * vWide : vec2(99.0)'};`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${WORD_GLSL}flat varying vec2 vCode;\nflat varying vec2 vWide;\nvarying vec2 vFace;\nvec3 boardInk;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
{
  float tall = 0.7 * vWide.y;
  vec2 room = vec2(${letters}.0 * 0.56 * tall, tall), p = (vFace - vec2(0.0, 0.06 * vWide.y)) / room + 0.5;
  float ink = word(p, vec4(dFdx(p), dFdy(p)), vCode.x, 0.0, ${letters}.0);
  boardInk = vec3(0.86, 0.85, 0.8) * ink * (vCode.x < 0.5 ? 0.25 : 1.0);
  if (abs(vFace.x) < 0.5 * vWide.x && vFace.y < -0.39 * vWide.y && abs(vCode.y - ${NO_BAND}.0) > 0.5) boardInk = inkOne(vCode.y);
  diffuseColor.rgb += boardInk;
}`)
      // The ink stays readable at night.
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += boardInk * 0.22;');
  };
  mat.customProgramCacheKey = () => `${key}-board-${letters}-${fixed}`;
  return mat;
}
export const codeAttribute = (routes: Route[]) => new InstancedBufferAttribute(new Float32Array(routes.flatMap(r => [r.code, r.band])), 2);

// Two cards on a cage: one on its back and one on a side. Both faces show the code.
export const CARD: [number, number] = [0.52, 0.23];
export function cardShape(): BufferGeometry {
  const list: BufferGeometry[] = [];
  for (const [x, z, ry] of [[0.545, 0, Math.PI / 2], [0, 0.545, 0]]) {
    for (const rear of [0, Math.PI]) list.push(new PlaneGeometry(...CARD).rotateY(ry + rear).translate(x, 1.47, z));
  }
  return mergeGeometries(list);
}
