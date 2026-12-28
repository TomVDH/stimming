// The shadows of a diorama's people as rays: a ray to the sun meets the flat figure of figures.ts that turns to the light.
import { DataTexture, FloatType, NearestFilter, RGBAFormat, RedFormat, UnsignedByteType, Vector2, Vector3 } from 'three';
import { FIG_GLSL } from '../figures.js';

// The light's plane has cells of a metre. A cell lists the people over it.
// Each list holds rows of the same number of people, so a byte pair is one person.
// The table of people holds ROW of them in a row.
const ROW = 8, MOST = 8, WIDE = 240, TALL = 150, PAD = 0.15;

const table = (t: DataTexture) => { t.minFilter = t.magFilter = NearestFilter; t.unpackAlignment = 1; return t; };
// three.js has its own PI.
/** GLSL: how much of the sun gets past the people. l is the way to the sun, and wide its width as a slope. */
export const FOLK_GLSL = /* glsl */`
uniform highp sampler2D uFolk, uFolkCells;
uniform vec3 uFolkX, uFolkY;
uniform vec2 uFolkLo;
uniform float uFolkT;
${FIG_GLSL.replace(/const float PI = [\d.]+;/, '')}
// How much of a light gets past person n. side is the level way across l, and far the way to the light.
float folkOne(int n, vec3 p, vec3 l, vec3 side, float wide, float far) {
  ivec2 row = ivec2(3 * (n % ${ROW}), n / ${ROW});
  vec4 a = texelFetch(uFolk, row, 0);
  // The figure stands upright and faces the light.
  vec3 o = p - a.xyz;
  float t = -dot(o.xz, l.xz) / max(dot(l.xz, l.xz), 1e-5);
  vec3 q = o + l * t;
  float x = dot(q, side);
  if (t < 0.02 || t > far || q.y < -0.1 || q.y > 2.0 * a.w || abs(x) > 0.5 * a.w) return 1.0;
  vec4 b = texelFetch(uFolk, row + ivec2(1, 0), 0), w = texelFetch(uFolk, row + ivec2(2, 0), 0);
  vec2 hand;
  float d = a.w * (w.y < -0.5 ? rider(vec2(x, q.y) / a.w, w.x, hand) : walker(vec2(x, q.y) / a.w, w.x, w.y, 0.0, -1.0, b.x, b.y, uFolkT, b.z, hand)), e = wide * t + 0.008;
  return smoothstep(-e, e, d);
}
float folkShade(vec3 p, vec3 l, float wide) {
  ivec2 c = ivec2(floor(vec2(dot(p, uFolkX), dot(p, uFolkY)) - uFolkLo));
  if (c.x < 0 || c.y < 0 || c.x >= ${WIDE} || c.y >= ${TALL}) return 1.0;
  float open = 1.0;
  for (int i = 0; i < ${MOST}; i++) {
    ivec2 at = ivec2((c.x * ${MOST} + i) * 2, c.y);
    int n = int(texelFetch(uFolkCells, at, 0).r * 255.0 + 0.5) + 256 * int(texelFetch(uFolkCells, at + ivec2(1, 0), 0).r * 255.0 + 0.5) - 1;
    if (n < 0) break;
    open *= folkOne(n, p, l, uFolkX, wide, 1e4);
  }
  return open;
}
`;
/** Makes the tables of the people. floor is the height under which nobody gets sun. For each frame: start(), put() for each person, done(). */
export function makeFolk({ floor = -3 } = {}) {
  const list = new Uint8Array(WIDE * MOST * 2 * TALL), cells = new DataTexture(list, WIDE * MOST * 2, TALL, RedFormat, UnsignedByteType);
  let data = new Float32Array(0), folk: DataTexture | null = null;
  // The people of this frame, by number.
  const here: number[] = [];
  table(cells);
  const uniforms = { uFolk: { value: folk as DataTexture | null }, uFolkCells: { value: cells }, uFolkLo: { value: new Vector2() }, uFolkX: { value: new Vector3(1, 0, 0) }, uFolkY: { value: new Vector3(0, 1, 0) }, uFolkT: { value: 0 } };

  /** Lays the cells. x and y are the sides of the light's plane, and mid is a point in the middle of the block. */
  function sun(x: Vector3, y: Vector3, mid: Vector3) {
    uniforms.uFolkX.value.copy(x);
    uniforms.uFolkY.value.copy(y);
    uniforms.uFolkLo.value.set(mid.dot(x) - WIDE / 2, mid.dot(y) - TALL / 2);
  }
  /** Starts a frame for at most count people. */
  function start(count: number) {
    if (data.length < count * 12) {
      folk?.dispose();
      const rows = Math.ceil(count / ROW);
      data = new Float32Array(rows * ROW * 12);
      folk = uniforms.uFolk.value = table(new DataTexture(data, 3 * ROW, rows, RGBAFormat, FloatType));
    }
    list.fill(0);
    here.length = 0;
  }
  /** Puts person n, with the numbers of its card. */
  function put(n: number, x: number, y: number, z: number, size: number, build: number, pose: number, seed: number, ph: number, gait: number) {
    data.set([x, y, z, size, build, pose, seed, 0, ph, gait, 0, 0], n * 12);
    here.push(n);
    // Nobody under the street gets sun.
    if (y < floor) return;
    const X = uniforms.uFolkX.value, Y = uniforms.uFolkY.value, { x: ox, y: oy } = uniforms.uFolkLo.value;
    const u = x * X.x + y * X.y + z * X.z - ox, v = x * Y.x + y * Y.y + z * Y.z - oy, half = 0.6 * size + PAD;
    for (let r = Math.max(0, Math.floor(v - PAD)); r <= Math.min(TALL - 1, Math.floor(v + 2 * size * Y.y + PAD)); r++) for (let q = Math.max(0, Math.floor(u - half)); q <= Math.min(WIDE - 1, Math.floor(u + half)); q++) {
      const at = (r * WIDE + q) * MOST * 2;
      for (let k = at; k < at + MOST * 2; k += 2) if (!list[k] && !list[k + 1]) { list[k] = (n + 1) & 255; list[k + 1] = (n + 1) >> 8; break; }
    }
  }
  function done(t: number) {
    uniforms.uFolkT.value = t;
    cells.needsUpdate = true;
    if (folk) folk.needsUpdate = true;
  }
  /** Calls fn for each person of this frame: the number, the table, and where the person's place and size stand in it. */
  const each = (fn: (n: number, table: Float32Array, at: number) => void) => { for (const n of here) fn(n, data, n * 12); };
  return { uniforms, sun, start, put, done, each };
}
export type Folk = ReturnType<typeof makeFolk>;
