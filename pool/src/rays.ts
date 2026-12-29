// Caustic pool's bounced light, from shared/raygi.ts on WebGPU. The rest of the toy stays on WebGL2.
// Rays start from the tiles, so a ripple or a turn of the camera needs no new light.
// The rays see calm water: ripples move light about, but add none.
// The map holds the floor on top and the walls, unrolled round the centre, below it.
import { makeRayGI } from '../../shared/raygi.js';
import type { RayGIValues } from '../../shared/raygi.js';
import { rayDevice, makeRayPicture } from '../../shared/raygi-gl.js';

type RGB = ArrayLike<number>;
/** What lights the pool now, in the toy's own units and linear colours. */
export interface PoolLight {
  /** Half the pool's size, its depth, and its shape: 0 lap, 1 round, 2 bean. */
  px: number; pz: number; depth: number; shape: number;
  tile: number; lampZ: readonly [number, number];
  /** The light's way down through calm water. */
  calm: RGB;
  sun: RGB; sky: RGB; lamp: RGB;
  tileA: RGB; tileB: RGB; grout: RGB;
  /** The thrown things, packed as in the view's shader. */
  count: number; at: Float32Array; kind: Float32Array; turn: Float32Array;
}

/** Metres per unit of the toy: the module's ray steps suit a real pool. */
const S = 5;
/** The floor's share of the map, and the overlap where the wall strip closes. */
const FLOOR = 0.75, LAP = 0.03;
/** The map's size in texels at Resolution 1. */
const MAP = [384, 256] as const;
const THINGS = 10, FLOATS = 36 + THINGS * 20;
/** Samples of the old light that stay while something moves. */
const KEEP = 24;
/** The first picture gathers this many frames of light at once. */
const BURST = 8;

const SCENE = (absorb: RGB) => /* wgsl */`
struct Pool {
  size: vec4f,          // half width, half length, depth, shape
  misc: vec4f,          // tile, lamp, lamp, things
  calm: vec4f, sun: vec4f, sky: vec4f, lamp: vec4f,
  tileA: vec4f, tileB: vec4f, grout: vec4f,
  at: array<vec4f, ${THINGS}>, kind: array<vec4f, ${THINGS}>, turn: array<vec4f, ${THINGS * 3}>,
}
@group(1) @binding(0) var<uniform> pool: Pool;
const SIG = vec3f(${Array.from(absorb).join(', ')});
fn smin(a: f32, b: f32, k: f32) -> f32 {
  let h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
fn poolSd(p: vec2f) -> f32 {
  if (pool.size.w < 0.5) {
    let d = abs(p) - pool.size.xy;
    return length(max(d, vec2f(0.0))) + min(max(d.x, d.y), 0.0);
  }
  if (pool.size.w < 1.5) { return length(p) - pool.size.x; }
  let q = p / pool.size.x;
  let d = smin(length(q - vec2f(-0.42, -0.08)) - 0.58, length(q - vec2f(0.5, 0.12)) - 0.48, 0.3);
  return -smin(-d, length(q - vec2f(0.0, 0.85)) - 0.42, 0.2) * pool.size.x;
}
fn poolOut(p: vec2f) -> vec2f {
  let e = vec2f(0.002, 0.0);
  return normalize(vec2f(poolSd(p + e) - poolSd(p - e), poolSd(p + e.yx) - poolSd(p - e.yx)) + 1e-7);
}
fn sdBox(p: vec3f, b: vec3f) -> f32 {
  let q = abs(p) - b;
  return length(max(q, vec3f(0.0))) + min(max(q.x, max(q.y, q.z)), 0.0);
}
// The view's anvil and bell with no small parts: no ray can show them.
fn sdAnvil(p: vec3f) -> f32 {
  let foot = sdBox(p - vec3f(0.0, -0.046, 0.0), vec3f(0.06, 0.01, 0.042));
  let waist = sdBox(p - vec3f(0.0, -0.012, 0.0), vec3f(0.034, 0.026, 0.022));
  let face = sdBox(p - vec3f(0.024, 0.031, 0.0), vec3f(0.098, 0.017, 0.03));
  return min(min(foot, waist), face);
}
fn sdBell(p: vec3f) -> f32 {
  let q = p - vec3f(0.0, 0.05, 0.0);
  return min(max(length(p) - 0.05, -p.y - 0.04), length(vec2f(length(q.xy) - 0.034, q.z)) - 0.0085);
}
fn thingAt(i: i32, p: vec3f) -> vec3f {
  let v = p - pool.at[i].xyz;
  return vec3f(dot(v, pool.turn[i * 3].xyz), dot(v, pool.turn[i * 3 + 1].xyz), dot(v, pool.turn[i * 3 + 2].xyz)) / pool.at[i].w;
}
// Far from a thing, its bound sphere is enough.
fn thingSd(i: i32, p: vec3f) -> f32 {
  let s = pool.at[i].w;
  let far = length(p - pool.at[i].xyz) - pool.kind[i].y * s;
  if (far > 0.02 || s < 0.01) { return max(far, 0.02); }
  let q = thingAt(i, p);
  if (pool.kind[i].x < 0.5) { return (length(q) - 0.058) * s; }
  if (pool.kind[i].x < 1.5) { return sdAnvil(q) * s; }
  return sdBell(q) * s;
}
fn things(p: vec3f) -> f32 {
  var d = 1e3;
  for (var i = 0; i < i32(pool.misc.w); i++) { d = min(d, thingSd(i, p)); }
  return d;
}
fn solid(p: vec3f) -> f32 { return min(min(-poolSd(p.xz), p.y + pool.size.z), things(p)); }
// The water's surface closes the pool. The bean's field is not exact, so a ray takes shorter steps.
fn giMap(p: vec3f) -> f32 {
  let q = p / ${S}.0;
  return min(solid(q), -q.y) * ${S * 0.9};
}
// Calm water is a mirror from below, for light that comes in flatter than 48.6 degrees.
fn giFold(p: vec3f) -> vec3f { return vec3f(p.x, -abs(p.y), p.z); }
fn giTurn(p: vec3f, v: vec3f) -> vec3f { return select(v, vec3f(v.x, -v.y, v.z), p.y > 0.0); }
fn giPass(p: vec3f, d: vec3f) -> f32 {
  if (p.y > 0.0 || d.y <= 0.0 || d.y > 0.6614 || solid(p / ${S}.0) * ${S}.0 < -p.y) { return 0.0; }
  return (0.02 - p.y) / max(d.y, 0.02);
}
fn giFade(t: f32) -> vec3f { return exp(-SIG * t / ${S}.0); }
fn giSky(d: vec3f) -> vec3f { return vec3f(0.0); }
fn onWater(p: vec3f, n: vec3f) -> bool { return p.y > -0.05 && n.y < -0.7 && solid(p / ${S}.0) * ${S}.0 > -p.y; }

fn giPlace(uv: vec2f) -> mat2x3f {
  let D = pool.size.z;
  if (uv.y < ${FLOOR}) {
    // A place under the deck takes the light of the nearest edge.
    var p = (vec2f(uv.x, uv.y / ${FLOOR}) * 2.0 - 1.0) * pool.size.xy;
    for (var i = 0; i < 4; i++) { p -= poolOut(p) * max(poolSd(p) + 0.004, 0.0); }
    return mat2x3f(vec3f(p.x, -D, p.y) * ${S}.0, vec3f(0.0, 1.0, 0.0));
  }
  let a = ((uv.x - ${LAP}) / ${1 - 2 * LAP} - 0.5) * 6.2831853;
  let d = vec2f(cos(a), sin(a));
  var t = 0.0;
  for (var i = 0; i < 64; i++) { t += max(-poolSd(d * t), 0.0) * 0.95; }
  let n = poolOut(d * t);
  return mat2x3f(vec3f(d.x * t, -D * (1.0 - uv.y) / ${1 - FLOOR}, d.y * t) * ${S}.0, vec3f(-n.x, 0.0, -n.y));
}

// The mean colour of the tiles here, as tiles() in the view's shader.
fn tileAt(q: vec3f, n: vec3f) -> vec3f {
  let D = pool.size.z;
  let T = pool.misc.x;
  var dark = 0.0;
  if (n.y > 0.7) {
    let hs = pool.size.xy;
    let id = floor((q.xz + hs) / T);
    let cen = (id + 0.5) * T;
    let cc = cen - hs;
    dark = step(-poolSd(cc), 0.1);
    if (pool.size.w > 1.5) { dark = max(dark, abs(id.x + id.y - 2.0 * floor((id.x + id.y) * 0.5))); }
    else if (pool.size.w > 0.5) { dark = max(dark, max(step(abs(length(cc) - 0.5 * hs.x), T * 0.5), step(length(cc), T * 0.8))); }
    else {
      let lx = hs.x >= hs.y;
      let side = select(hs.x, hs.y, lx);
      let ia = select(id.x, id.y, lx);
      let reach = select(hs.y - abs(cc.y), hs.x - abs(cc.x), lx);
      let lane = min(abs(ia - floor(side * 0.5 / T)), abs(ia - floor(side * 1.5 / T)));
      dark = max(dark, max(step(lane, 0.5) * step(3.0 * T, reach), step(lane, 1.5) * step(abs(reach - 3.5 * T), T * 0.5)));
    }
  } else {
    let y = (floor((q.y + D) / T) + 0.5) * T;
    dark = max(step(y, 0.1), step(D - 0.075, y));
  }
  return mix(mix(pool.tileA.rgb, pool.tileB.rgb, dark), pool.grout.rgb, 0.17);
}
fn thingColour(i: i32, p: vec3f) -> vec3f {
  let q = thingAt(i, p);
  if (pool.kind[i].x < 0.5) {
    // The beach ball: six gores and two white caps.
    let id = floor((atan2(q.z, q.x) / 6.2831853 + 0.5) * 6.0);
    if (abs(q.y) > 0.052 || id == 1.0 || id == 4.0) { return BAW; }
    if (id < 1.0) { return BAR; }
    if (id < 3.0) { return BAB; }
    return select(BAT, BAY, id < 4.0);
  }
  if (pool.kind[i].x < 1.5) { return IRON; }
  return select(BELL, IRON, q.y > 0.05);
}
fn giAlbedo(p: vec3f, n: vec3f) -> vec3f {
  if (onWater(p, n)) { return vec3f(0.0); }
  let q = p / ${S}.0;
  for (var i = 0; i < i32(pool.misc.w); i++) { if (thingSd(i, q) < 0.004) { return thingColour(i, q); } }
  return tileAt(q, n);
}

fn shade(q: vec3f, l: vec3f, far: f32) -> f32 {
  if (pool.misc.w < 0.5) { return 1.0; }
  var t = 0.008;
  for (var i = 0; i < 24; i++) {
    if (t > far) { break; }
    let d = things(q + l * t);
    if (d < 0.001) { return 0.0; }
    t += d;
  }
  return 1.0;
}
fn lampFall(q: vec3f, sz: f32) -> vec4f {
  let v = vec3f(0.0, -0.19, select(pool.misc.z, pool.misc.y, sz < 0.0)) - q;
  let d = length(v);
  let r = 0.16 + 0.24 * max(pool.size.x, pool.size.y);
  return vec4f(v / max(d, 1e-4), smoothstep(-0.1, 0.65, sz * v.z / max(d, 1e-4)) / (1.0 + d * d / (r * r)) * select(0.55, 1.0, sz < 0.0));
}
// The view's sun, sky and lamps, under calm water.
fn giLight(p: vec3f, n: vec3f) -> vec3f {
  if (onWater(p, n)) { return vec3f(0.0); }
  let q = p / ${S}.0;
  let depth = max(-q.y, 0.0);
  let up = -pool.calm.xyz;
  let edge = -poolSd(q.xz + up.xz / up.y * depth) / 0.012;
  let face = max(dot(n, up), 0.0);
  var c = vec3f(0.0);
  if (edge > 0.0 && face > 0.0) { c = pool.sun.rgb * face * min(edge, 1.0) * exp(-SIG * depth / up.y) * shade(q, up, depth / up.y); }
  let near = select(smoothstep(0.0, 0.3, q.y + pool.size.z) * 0.5 + 0.5, smoothstep(0.0, 0.3, -poolSd(q.xz)) * 0.58 + 0.42, n.y > 0.7);
  c += pool.sky.rgb * 0.6 * near * exp(-SIG * (depth * 1.2 + 0.1));
  if (pool.lamp.r > 0.0) {
    let a = lampFall(q, -1.0);
    let b = lampFall(q, 1.0);
    var k = vec2f(a.w * (0.2 + 0.8 * max(dot(n, a.xyz), 0.0)), b.w * (0.2 + 0.8 * max(dot(n, b.xyz), 0.0)));
    if (a.w >= b.w) { k.x *= shade(q, a.xyz, distance(q, vec3f(0.0, -0.19, pool.misc.y)) - 0.06); }
    else { k.y *= shade(q, b.xyz, distance(q, vec3f(0.0, -0.19, pool.misc.z)) - 0.06); }
    c += pool.lamp.rgb * (k.x + k.y);
  }
  return c;
}
`;

/** What the view's shader pastes. poolGi(P, wall) is the bounced light on a tile at P. */
export const GI_GLSL = /* glsl */`
uniform sampler2D uGi;
uniform float uGiOn;
vec3 poolGi(vec3 P, float wall) {
  if (uGiOn <= 0.0) return vec3(0.0);
  vec2 px = 0.5 / vec2(textureSize(uGi, 0)), uv;
  if (wall < 0.5) uv = vec2(P.x, P.z) / uPool.xy * 0.5 + 0.5;
  else uv = vec2(${LAP} + ${1 - 2 * LAP} * (atan(P.z, P.x) / 6.2831853 + 0.5), 1.0 + P.y / uPool.z);
  // The two parts of the map do not blend.
  uv = wall < 0.5 ? vec2(uv.x, min(uv.y * ${FLOOR}, ${FLOOR} - px.y)) : vec2(uv.x, max(${FLOOR} + uv.y * ${1 - FLOOR}, ${FLOOR} + px.y));
  return texture(uGi, uv).rgb * uGiOn;
}`;

/**
 * The bounced light on its own WebGPU device. Null when the browser has none.
 * @param absorb  How much light the water takes per unit, by colour.
 * @param paint   The colours of the thrown things, by the names in the view's shader.
 * @param lost    Runs when the browser takes the device away.
 */
export async function makePoolRays(gl: WebGL2RenderingContext, { values, absorb, paint, lost }: { values: RayGIValues; absorb: RGB; paint: Record<string, RGB>; lost: () => void }) {
  let gone = false;
  const device = await rayDevice(() => { if (!gone) { gone = true; lost(); } });
  if (!device) return null;
  const C = GPUShaderStage.COMPUTE;
  const layout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: C, buffer: {} }] });
  const buf = device.createBuffer({ label: 'Pool', size: FLOATS * 4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const host = device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: buf } }] });
  const names = ['BAR', 'BAW', 'BAB', 'BAY', 'BAT', 'IRON', 'BELL'];
  const scene = names.map(k => `const ${k} = vec3f(${Array.from(paint[k]!).join(', ')});`).join('\n') + SCENE(absorb);
  const gi = await makeRayGI(device, { scene, layout, far: 60, mirrors: { count: 1, keep: 1 }, fade: true, place: true, values });
  const pic = await makeRayPicture(gl, device, gi);
  if (!pic || gone) { gone = true; device.destroy(); return null; }

  const now = new Float32Array(FLOATS), was = new Float32Array(FLOATS);
  let first = true, burst = BURST, gain = -1;
  /** Sends the light that changed. A new pool starts the light again. */
  function light(l: PoolLight) {
    now.fill(0);
    now.set([l.px, l.pz, l.depth, l.shape, l.tile, l.lampZ[0], l.lampZ[1], l.count]);
    [l.calm, l.sun, l.sky, l.lamp, l.tileA, l.tileB, l.grout].forEach((c, i) => now.set(Array.from(c).slice(0, 3), 8 + i * 4));
    now.set(l.at.subarray(0, l.count * 4), 36);
    now.set(l.kind.subarray(0, l.count * 4), 36 + THINGS * 4);
    for (let i = 0; i < l.count * 3; i++) now.set(l.turn.subarray(i * 3, i * 3 + 3), 36 + THINGS * 8 + i * 4);
    let d = 0;
    for (let i = 0; i < FLOATS; i++) d = Math.max(d, Math.abs(now[i]! - was[i]!));
    if (!first && d < 2e-3) return;
    const other = first || [0, 1, 2, 3].some(i => now[i] !== was[i]);
    gi.reset(other ? 0 : KEEP);
    if (other) burst = BURST;
    first = false;
    was.set(now);
    device!.queue.writeBuffer(buf, 0, now);
  }

  return {
    /** The picture: rgb is the bounced light. */
    get map() { return pic.target; },
    get samples() { return gi.samples; },
    tune(key: keyof RayGIValues, v: number) { gi.values[key] = v; if (key === 'soft') gi.reset(KEEP); },
    /** Adds light paths. Returns true while more are to come. It takes texture unit 0. */
    frame(l: PoolLight): boolean {
      if (gone) return false;
      if (pic.size(...MAP)) burst = BURST;
      light(l);
      const before = gi.samples;
      let more = false, drew = false;
      for (let i = 0; i < burst; i++) {
        const enc = device.createCommandEncoder();
        more = gi.frame(enc, undefined, host);
        drew ||= more || gi.samples !== before;
        const last = i === burst - 1;
        if (last && gi.values.gain !== gain) drew = true;
        if (!drew) break;
        if (last) pic.pack(enc);
        device.queue.submit([enc.finish()]);
      }
      burst = 1;
      gain = gi.values.gain;
      if (!drew) return more;
      pic.take();
      return more;
    },
    drop() { gone = true; pic.dispose(); gi.dispose(); device.destroy(); },
  };
}
export type PoolRays = NonNullable<Awaited<ReturnType<typeof makePoolRays>>>;
