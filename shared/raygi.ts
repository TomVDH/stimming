// Ray-traced GI: bounced light by path tracing, on WebGPU compute (stimming-v2hp).
// Browsers give WebGPU no ray tracing hardware, so rays march the host's distance field.
// Each frame adds light paths to every pixel; the mean converges while the scene holds still.
// A camera move keeps the light that still shows. A light change starts again.
// At the sample limit the effect stops and costs nothing.
// The denoiser is an a-trous filter (Dammertz and others 2010) that fades as samples arrive.
// probegi.ts gives the same light, softer and on raw WebGL2. Knobs: RAYGI_FX in raygi-fx.ts.
//
// The host writes WGSL for the scene, with the same three functions as Probe GI:
//   fn giMap(p: vec3f) -> f32                    the distance field, in metres
//   fn giAlbedo(p: vec3f, n: vec3f) -> vec3f     the surface colour, linear
//   fn giLight(p: vec3f, n: vec3f) -> vec3f      the direct light on p, with its shadow
//   fn giSky(d: vec3f) -> vec3f                  the light from a ray that leaves the scene
// giLight may call rgRandom(), 0 to 1, to pick one lamp of many.
// The surface shows albedo times that light, so 1 is a white surface at white.
// A scene with flat mirrors gives spec.mirrors and three functions more:
//   fn giFold(p: vec3f) -> vec3f                 a point in a mirror's image, moved into the scene
//   fn giTurn(p: vec3f, v: vec3f) -> vec3f       a direction at p, from the image to the scene or back
//   fn giPass(p: vec3f, d: vec3f) -> f32         metres along d through the mirror at p; 0 is no mirror
// A ray then runs straight on into the image, so the giAt() point and normal are the image's too.
// A scene in fog or water gives spec.fade and one function more:
//   fn giFade(t: f32) -> vec3f                   the share of the light left after t metres
// A host with spec.place lights a map of surfaces, not a view. The camera then counts for nothing:
//   fn giPlace(uv: vec2f) -> mat2x3f             the point and the normal at uv on the map
// It reads the picture by its own uv, and never calls giAt(). A new shape needs reset().
// The host's own uniforms and textures stand in bind group 1.
// raygi-gl.ts brings the picture to a WebGL2 toy.
//
// Use:
//   const gi = await makeRayGI(device, { scene, layout });
//   gi.size(width, height);
//   const more = gi.frame(encoder, camera, group);   true while samples still arrive
// A receiving shader pastes gi.wgsl(group, binding) and calls giAt(p, n, uv).
//   Its bind group takes gi.entries(binding): three bindings.
import { RAYGI_FX } from './raygi-fx.js';

type Vec3 = ArrayLike<number>;
export type RayGIValues = { -readonly [K in keyof typeof RAYGI_FX.defaults]: number };

/** The view. right and up carry the tangent of half the field of view; fwd has length 1. */
export interface RayGICamera { eye: Vec3; right: Vec3; up: Vec3; fwd: Vec3 }

export interface RayGISpec {
  /** WGSL with giMap(), giAlbedo(), giLight() and giSky(). */
  scene: string;
  /** The layout of the host's bind group 1, when its WGSL declares one. */
  layout?: GPUBindGroupLayout;
  /** The longest ray, in metres. Default 60. */
  far?: number;
  /** Flat mirrors: the most that one ray passes, and the share of the light that each one keeps. */
  mirrors?: { count: number; keep: number };
  /** How near a bounced ray must come to a surface, per metre it runs. More is faster and less exact. */
  near?: number;
  /** The scene has giFade(): light dims on its way. */
  fade?: boolean;
  /** The scene has giPlace(): the picture is a map of surfaces. */
  place?: boolean;
  values?: Partial<RayGIValues>;
}

/** Samples a pixel keeps through a camera move. */
const KEEP = 64;
const PASSES = 4;
const STILL: RayGICamera = { eye: [0, 0, 0], right: [1, 0, 0], up: [0, 1, 0], fwd: [0, 0, -1] };
const BYTES = 176;

const HEAD = /* wgsl */`
struct RayGI {
  eye: vec4f, right: vec4f, up: vec4f, fwd: vec4f,
  eye0: vec4f, right0: vec4f, up0: vec4f, fwd0: vec4f,
  size: vec2f, frame: u32, rays: u32,
  gain: f32, bleed: f32, bounces: u32, limit: f32,
  soft: f32, cap: f32, pad0: f32, pad1: f32,
}
`;
const RAY = /* wgsl */`
fn rgDir(uv: vec2f) -> vec3f {
  let s = vec2f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
  return normalize(rg.fwd.xyz + s.x * rg.right.xyz + s.y * rg.up.xyz);
}
`;
const f = (x: number) => (Number.isInteger(x) ? `${x}.0` : String(x));
type Mirrors = RayGISpec['mirrors'];
const MARCH = (far: number, mirrors: Mirrors) => /* wgsl */`${mirrors ? `
// The share of the light that the mirrors on the way keep.
var<private> rgKeep: f32 = 1.0;` : `
fn giFold(p: vec3f) -> vec3f { return p; }
fn giTurn(p: vec3f, v: vec3f) -> vec3f { return v; }
const rgKeep = 1.0;`}
// The distance to the first surface, or -1. near: the slack per metre.
fn rgMarch(o: vec3f, d: vec3f, near: f32) -> f32 {
  var t = 0.0;${mirrors ? `
  var left = ${mirrors.count};
  rgKeep = 1.0;` : ''}
  for (var i = 0; i < 120; i++) {
    let h = giMap(giFold(o + d * t));
    if (h < 0.002 + near * t) {${mirrors ? `
      let on = giPass(o + d * t, d);
      if (left > 0 && on > 0.0) { left--; rgKeep *= ${f(mirrors.keep)}; t += on; continue; }` : ''}
      return t;
    }
    t += h * 0.95;
    if (t > ${f(far)}) { return -1.0; }
  }
  return t;
}
fn rgNormal(p: vec3f) -> vec3f {
  let k = vec2f(1.0, -1.0);
  let e = 0.003;
  return normalize(k.xyy * giMap(p + k.xyy * e) + k.yyx * giMap(p + k.yyx * e) + k.yxy * giMap(p + k.yxy * e) + k.xxx * giMap(p + k.xxx * e));
}
`;

const RANDOM = /* wgsl */`
var<private> rgSeed: u32;
fn rgRandom() -> f32 {
  rgSeed = rgSeed * 747796405u + 2891336453u;
  let w = ((rgSeed >> ((rgSeed >> 28u) + 4u)) ^ rgSeed) * 277803737u;
  return f32((w >> 22u) ^ w) / 4294967296.0;
}
`;

// The view's surfaces: the normal, and the distance. -1 is no surface.
const SURFACE = (scene: string, far: number, mirrors: Mirrors, place: boolean) => `${HEAD}
@group(0) @binding(0) var<uniform> rg: RayGI;
@group(0) @binding(1) var gOut: texture_storage_2d<rgba32float, write>;
${scene}${RAY}${MARCH(far, mirrors)}${RANDOM}
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (any(vec2f(id.xy) >= rg.size)) { return; }${place ? `
  textureStore(gOut, id.xy, vec4f(giPlace((vec2f(id.xy) + 0.5) / rg.size)[1], 1.0));` : `
  let d = rgDir((vec2f(id.xy) + 0.5) / rg.size);
  let t = rgMarch(rg.eye.xyz, d, 0.0005);
  var n = vec3f(0.0);
  let p = rg.eye.xyz + d * t;
  if (t > 0.0) { n = giTurn(p, rgNormal(giFold(p))); }
  textureStore(gOut, id.xy, vec4f(n, t));`}
}`;

// After a camera move, each pixel takes the light of the same place in the last view.
const MOVE = `${HEAD}
@group(0) @binding(0) var<uniform> rg: RayGI;
@group(0) @binding(1) var gNow: texture_2d<f32>;
@group(0) @binding(2) var gOld: texture_2d<f32>;
@group(0) @binding(3) var<storage, read_write> acc: array<vec4f>;
@group(0) @binding(4) var<storage, read> old: array<vec4f>;
${RAY}
fn dirOld(uv: vec2f) -> vec3f {
  let s = vec2f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
  return normalize(rg.fwd0.xyz + s.x * rg.right0.xyz + s.y * rg.up0.xyz);
}
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (any(vec2f(id.xy) >= rg.size)) { return; }
  let at = id.x + id.y * u32(rg.size.x);
  let g = textureLoad(gNow, id.xy, 0);
  acc[at] = vec4f(0.0);
  if (g.w <= 0.0) { return; }
  let p = rg.eye.xyz + rgDir((vec2f(id.xy) + 0.5) / rg.size) * g.w;
  let v = p - rg.eye0.xyz;
  let z = dot(v, rg.fwd0.xyz);
  if (z <= 0.0) { return; }
  let s = vec2f(dot(v, rg.right0.xyz) / dot(rg.right0.xyz, rg.right0.xyz), dot(v, rg.up0.xyz) / dot(rg.up0.xyz, rg.up0.xyz)) / z;
  let q = vec2f(s.x * 0.5 + 0.5, 0.5 - s.y * 0.5) * rg.size - 0.5;
  let b = floor(q);
  let fr = q - b;
  var sum = vec4f(0.0);
  var all = 0.0;
  for (var i = 0; i < 4; i++) {
    let o = vec2f(f32(i & 1), f32(i >> 1));
    let c = b + o;
    if (any(c < vec2f(0.0)) || any(c >= rg.size)) { continue; }
    let h = textureLoad(gOld, vec2u(c), 0);
    if (h.w <= 0.0 || dot(h.xyz, g.xyz) < 0.9) { continue; }
    let was = rg.eye0.xyz + dirOld((c + 0.5) / rg.size) * h.w;
    if (abs(dot(was - p, g.xyz)) > 0.01 + 0.005 * g.w) { continue; }
    let k = mix(1.0 - fr, fr, o);
    let w = k.x * k.y + 1e-4;
    sum += old[u32(c.x) + u32(c.y) * u32(rg.size.x)] * w;
    all += w;
  }
  if (all > 0.01) { sum /= all; acc[at] = vec4f(sum.rgb, min(sum.a, ${f(KEEP)})); }
}`;

const TRACE = (scene: string, far: number, { mirrors, near = 0.0005, fade, place }: RayGISpec) => `${HEAD}
@group(0) @binding(0) var<uniform> rg: RayGI;
@group(0) @binding(1) var gNow: texture_2d<f32>;
@group(0) @binding(2) var<storage, read_write> acc: array<vec4f>;
@group(0) @binding(3) var out: texture_storage_2d<rgba16float, write>;
${scene}${RAY}${MARCH(far, mirrors)}${RANDOM}
// A direction round n; more of them where the surface takes more light.
fn around(n: vec3f, u: vec2f) -> vec3f {
  let z = 1.0 - 2.0 * u.x;
  let a = 6.2831853 * u.y;
  let r = sqrt(max(1.0 - z * z, 0.0));
  return normalize(n * 1.0001 + vec3f(r * cos(a), r * sin(a), z));
}
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (any(vec2f(id.xy) >= rg.size)) { return; }
  let at = id.x + id.y * u32(rg.size.x);
  let g = textureLoad(gNow, id.xy, 0);
  if (g.w <= 0.0) { textureStore(out, id.xy, vec4f(0.0)); return; }
  // Each pixel shifts one even sequence by its own amount.
  rgSeed = at * 1973u + 9277u;
  let shift = vec2f(rgRandom(), rgRandom());
  rgSeed += rg.frame * 26699u;
  let seen = ${place ? 'giPlace((vec2f(id.xy) + 0.5) / rg.size)[0]' : 'rg.eye.xyz + rgDir((vec2f(id.xy) + 0.5) / rg.size) * g.w'};
  let p0 = giFold(seen);
  let n0 = giTurn(seen, g.xyz);
  var sum = vec3f(0.0);
  for (var s = 0u; s < rg.rays; s++) {
    var u = fract(shift + f32((rg.frame * rg.rays + s) % 8192u) * vec2f(0.75487767, 0.56984029));
    var p = p0;
    var n = n0;
    var through = vec3f(1.0);
    for (var b = 0u; b < rg.bounces; b++) {
      let d = around(n, u);
      let o = p + n * 0.02;
      let t = rgMarch(o, d, ${f(near)});
      through *= rgKeep;
      if (t < 0.0) { sum += through * giSky(d); break; }
${fade ? '      through *= giFade(t);\n' : ''}      p = giFold(o + d * t);
      n = rgNormal(p);
      let c = giAlbedo(p, n);
      through *= max(mix(vec3f(dot(c, vec3f(0.2126, 0.7152, 0.0722))), c, rg.bleed), vec3f(0.0));
      sum += through * giLight(p, n);
      u = vec2f(rgRandom(), rgRandom());
    }
  }
  let was = acc[at];
  let fresh = f32(rg.rays);
  let n = min(was.a, min(rg.cap, max(rg.limit - fresh, 0.0))) + fresh;
  let now = vec4f(mix(was.rgb, sum / fresh, fresh / n), n);
  acc[at] = now;
  textureStore(out, id.xy, now);
}`;

// One filter pass. Neighbours count less as a pixel's own samples arrive.
const SMOOTH = (place: boolean) => `${HEAD}
@group(0) @binding(0) var<uniform> rg: RayGI;
@group(0) @binding(1) var gNow: texture_2d<f32>;
@group(0) @binding(2) var src: texture_2d<f32>;
@group(0) @binding(3) var out: texture_storage_2d<rgba16float, write>;
override STEP: i32 = 1;
${RAY}
fn at(px: vec2i, t: f32) -> vec3f { return rg.eye.xyz + rgDir((vec2f(px) + 0.5) / rg.size) * t; }
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (any(vec2f(id.xy) >= rg.size)) { return; }
  let px = vec2i(id.xy);
  let c = textureLoad(src, px, 0);
  let g = textureLoad(gNow, px, 0);
  let own = clamp(rg.soft * 256.0 / (max(c.a, 1.0) * f32(STEP)), 0.0, 1.0);
  if (g.w <= 0.0 || own < 0.004) { textureStore(out, px, c); return; }
  let p = at(px, g.w);
  let k = array<f32, 3>(1.0, 0.6667, 0.1667);
  var sum = c.rgb;
  var all = 1.0;
  for (var y = -2; y <= 2; y++) {
    for (var x = -2; x <= 2; x++) {
      let q = px + vec2i(x, y) * STEP;
      if ((x == 0 && y == 0) || any(q < vec2i(0)) || any(vec2f(q) >= rg.size)) { continue; }
      let h = textureLoad(gNow, q, 0);
      if (h.w <= 0.0) { continue; }
      let off = ${place ? '0.0' : 'abs(dot(at(q, h.w) - p, g.xyz)) / (0.01 + 0.002 * g.w)'};
      let w = own * k[abs(x)] * k[abs(y)] * pow(max(dot(g.xyz, h.xyz), 0.0), 32.0) * exp(-off);
      sum += textureLoad(src, q, 0).rgb * w;
      all += w;
    }
  }
  textureStore(out, px, vec4f(sum / all, c.a));
}`;

/** What a receiver pastes: giAt(p, n, uv) is the bounced light on p, seen at uv. */
const readWGSL = (group: number, at: number) => `${HEAD}
@group(${group}) @binding(${at}) var<uniform> rg: RayGI;
@group(${group}) @binding(${at + 1}) var rgSurface: texture_2d<f32>;
@group(${group}) @binding(${at + 2}) var rgLight: texture_2d<f32>;
${RAY}
// The light picture may be smaller than the frame, so edges join by surface.
fn giAt(p: vec3f, n: vec3f, uv: vec2f) -> vec3f {
  let q = uv * rg.size - 0.5;
  let b = floor(q);
  let fr = q - b;
  let reach = 0.02 + 0.01 * distance(p, rg.eye.xyz);
  var sum = vec3f(0.0);
  var all = 0.0;
  for (var i = 0; i < 16; i++) {
    let o = vec2f(f32(i & 3), f32(i >> 2)) - 1.0;
    let c = b + o;
    if (any(c < vec2f(0.0)) || any(c >= rg.size)) { continue; }
    let h = textureLoad(rgSurface, vec2u(c), 0);
    if (h.w <= 0.0) { continue; }
    let was = rg.eye.xyz + rgDir((c + 0.5) / rg.size) * h.w;
    // The outer ring counts only where the inner four miss the surface.
    let k = max(1.0 - abs(o - fr), vec2f(0.01));
    let w = k.x * k.y * pow(max(dot(h.xyz, n), 0.0), 16.0) * exp(-abs(dot(was - p, n)) / reach) + 1e-7;
    sum += textureLoad(rgLight, vec2u(c), 0).rgb * w;
    all += w;
  }
  return select(vec3f(0.0), sum / max(all, 1e-9) * rg.gain, all > 0.0);
}
`;

export async function makeRayGI(device: GPUDevice, spec: RayGISpec) {
  const values: RayGIValues = { ...RAYGI_FX.defaults, ...spec.values };
  const far = spec.far ?? 60, place = !!spec.place, C = GPUShaderStage.COMPUTE;
  const uni: GPUBindGroupLayoutEntry = { binding: 0, visibility: C, buffer: {} };
  const read = (binding: number): GPUBindGroupLayoutEntry => ({ binding, visibility: C, texture: { sampleType: 'unfilterable-float' } });
  const write = (binding: number, format: GPUTextureFormat): GPUBindGroupLayoutEntry => ({ binding, visibility: C, storageTexture: { format } });
  const store = (binding: number, type: GPUBufferBindingType): GPUBindGroupLayoutEntry => ({ binding, visibility: C, buffer: { type } });

  async function pipe(label: string, code: string, entries: GPUBindGroupLayoutEntry[], host: boolean, constants?: Record<string, number>) {
    const own = device.createBindGroupLayout({ label, entries });
    const pipeline = await device.createComputePipelineAsync({
      label,
      layout: device.createPipelineLayout({ bindGroupLayouts: host && spec.layout ? [own, spec.layout] : [own] }),
      compute: { module: device.createShaderModule({ label, code }), ...(constants && { constants }) },
    });
    return { own, pipeline };
  }
  const [surface, move, trace, ...smooth] = await Promise.all([
    pipe('Ray GI surface', SURFACE(spec.scene, far, spec.mirrors, place), [uni, write(1, 'rgba32float')], true),
    pipe('Ray GI move', MOVE, [uni, read(1), read(2), store(3, 'storage'), store(4, 'read-only-storage')], false),
    pipe('Ray GI trace', TRACE(spec.scene, far, spec), [uni, read(1), store(2, 'storage'), write(3, 'rgba16float')], true),
    ...Array.from({ length: PASSES }, (_, i) => pipe(`Ray GI smooth ${i}`, SMOOTH(place), [uni, read(1), read(2), write(3, 'rgba16float')], false, { STEP: 1 << i })),
  ]);

  const U = device.createBuffer({ label: 'Ray GI', size: BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const data = new ArrayBuffer(BYTES), fl = new Float32Array(data), un = new Uint32Array(data);
  let W = 0, H = 0, full: [number, number] = [0, 0], res = 0;
  let made: ReturnType<typeof build> | null = null;
  // done counts the frames since the last change; tick never repeats.
  let done = 0, tick = 0, clear = true, cap = Infinity, mark = '';
  /** The view that the surface picture shows. */
  let last: number[] | null = null;

  function build() {
    const usage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST;
    const tex = (label: string, format: GPUTextureFormat) => device.createTexture({ label, size: [W, H], format, usage });
    const buf = (label: string) => device.createBuffer({ label, size: W * H * 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST });
    const g = tex('Ray GI surface', 'rgba32float'), gOld = tex('Ray GI last surface', 'rgba32float');
    // The passes swap a and b, and end in a.
    const a = tex('Ray GI light', 'rgba16float'), b = tex('Ray GI light 2', 'rgba16float');
    const acc = buf('Ray GI samples'), old = buf('Ray GI last samples');
    const group = (p: { own: GPUBindGroupLayout }, ...r: (GPUTexture | GPUBuffer)[]) => device.createBindGroup({
      layout: p.own, entries: [U, ...r].map((x, binding) => ({ binding, resource: 'createView' in x ? x.createView() : { buffer: x } })),
    });
    return {
      g, gOld, a, acc, old, all: [g, gOld, a, b, acc, old],
      surface: group(surface!, g), move: group(move!, g, gOld, acc, old), trace: group(trace!, g, acc, a),
      smooth: smooth.map((p, i) => group(p, g, i % 2 ? b : a, i % 2 ? a : b)),
    };
  }
  const drop = () => { made?.all.forEach(x => x.destroy()); made = null; };
  /** Sizes the light picture when the frame or the Resolution knob changed. */
  function fit() {
    const w = Math.max(8, Math.round(full[0] * values.res)), h = Math.max(8, Math.round(full[1] * values.res));
    if (made && w === W && h === H && res === values.res) return false;
    drop();
    [W, H, res] = [w, h, values.res];
    made = build();
    last = null;
    clear = true;
    return true;
  }

  return {
    values,
    /** WGSL with giAt(p, n, uv), for a shader of the host. */
    wgsl: readWGSL,
    /** The three bindings that wgsl() declares. Read them again when frame() changed the size. */
    entries: (at: number): GPUBindGroupEntry[] => [
      { binding: at, resource: { buffer: U } },
      { binding: at + 1, resource: made!.g.createView() },
      { binding: at + 2, resource: made!.a.createView() },
    ],
    /** The layout entries of those bindings. rgba32float takes no filter. */
    layoutEntries: (at: number, visibility: GPUShaderStageFlags): GPUBindGroupLayoutEntry[] => [
      { binding: at, visibility, buffer: {} },
      ...[1, 2].map(i => ({ binding: at + i, visibility, texture: { sampleType: 'unfilterable-float' as const } })),
    ],
    /** Sets the frame's size in pixels, and makes the textures. True when entries() changed. */
    size(w: number, h: number) { full = [w, h]; return fit(); },
    /**
     * Forgets the light. Call it when a light or a surface changes, never for a camera move.
     * @param keep  Samples of the old light that stay, for a light that moves slowly. They fade as new ones arrive.
     */
    reset(keep = 0) { if (keep > 0) cap = Math.min(cap, keep); else clear = true; },
    /** Samples per pixel so far, since the last change. */
    get samples() { return Math.min(done * Math.round(values.rays), values.samples); },
    /**
     * Adds one frame of light paths. Call size() first, and again after a change of Resolution.
     * @param cam    The view. With spec.place, leave it out.
     * @param group  The host's bind group 1.
     * @param time   Where to write the pass's timestamps, for a bench.
     * @returns true while samples still arrive; draw again then.
     */
    frame(enc: GPUCommandEncoder, cam: RayGICamera = STILL, group?: GPUBindGroup, time?: GPUComputePassTimestampWrites): boolean {
      const m = made;
      if (!m) throw new Error('Ray GI: call size() first');
      const view = [cam.eye, cam.right, cam.up, cam.fwd].flatMap(v => [v[0]!, v[1]!, v[2]!, 0]);
      const from = last, moved = !from || view.some((x, i) => x !== from[i]);
      // A change of these changes the light itself.
      const key = [values.bleed, values.bounces].join();
      if (key !== mark) { mark = key; clear = true; }
      const rays = Math.max(1, Math.round(values.rays));
      done = moved || clear ? 0 : Math.min(done, Math.floor(cap / rays));
      const wait = values.gain > 0 && done * rays < values.samples;
      fl.set(view, 0);
      fl.set(from ?? view, 16);
      fl.set([W, H], 32);
      un.set([tick, rays], 34);
      fl.set([values.gain, values.bleed], 36);
      un[38] = Math.max(1, Math.round(values.bounces));
      fl.set([Math.max(values.samples, rays), values.soft, Math.min(cap, values.samples)], 39);
      device.queue.writeBuffer(U, 0, data);
      if (!wait) return false;
      const keep = moved && !!from && !clear;
      if (clear) enc.clearBuffer(m.acc);
      if (keep) {
        enc.copyTextureToTexture({ texture: m.g }, { texture: m.gOld }, [W, H]);
        enc.copyBufferToBuffer(m.acc, 0, m.old, 0, m.acc.size);
      }
      const pass = enc.beginComputePass({ label: 'Ray GI', ...(time && { timestampWrites: time }) });
      const run = (p: { pipeline: GPUComputePipeline }, g: GPUBindGroup, host = false) => {
        pass.setPipeline(p.pipeline);
        pass.setBindGroup(0, g);
        if (host && group) pass.setBindGroup(1, group);
        pass.dispatchWorkgroups(Math.ceil(W / 8), Math.ceil(H / 8));
      };
      if (moved || (place && clear)) run(surface!, m.surface, true);
      if (keep) run(move!, m.move);
      run(trace!, m.trace, true);
      if (values.soft > 0) smooth.forEach((p, i) => run(p, m.smooth[i]!));
      pass.end();
      last = view;
      clear = false;
      cap = Infinity;
      done++;
      tick++;
      return done * rays < values.samples;
    },
    dispose() { drop(); U.destroy(); },
  };
}
export type RayGI = Awaited<ReturnType<typeof makeRayGI>>;
