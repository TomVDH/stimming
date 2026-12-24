// Rose window's bounced light on WebGPU, from shared/raygi.ts.
// The rest of the toy stays on WebGL2: this file gives it one light picture.
// The picture crosses over on an 8-bit canvas, 16 bits a channel in two halves.
// Tiles, left to right: high bytes of the light, low bytes, and the depth.
import { TRI_VS, program, linked, target, free, tri } from '../shared/gl.js';
import { makeRayGI } from '../shared/raygi.js';
import { HEAD } from './shaders.js';

// The brightest light and the farthest stone that the canvas can hold.
const TOP = 16, DEEP = 64;
const LAMPS = 12;
const BYTES = 80 + LAMPS * 16;
// Samples of the old light that stay while the sun or a flame moves.
const KEEP = 16;
// A clock moves the sun too little to see, so half the samples stay.
const CLOCK_STEP = 0.006, CLOCK_FAR = 0.05;
// A new view gathers this many frames of light at once.
const BURST = 8;

const NAVE = /* wgsl */`
struct Nave {
  sun: vec3f, texel: f32,
  sunC: vec3f, lamps: f32,
  win: vec3f, pale: f32,
  flame: vec3f, pad: f32,
  size: vec2f, pad2: vec2f,
  lamp: array<vec4f, ${LAMPS}>,
}
`;
const LIGHT = quick => /* wgsl */`
${NAVE}
@group(1) @binding(0) var<uniform> nave: Nave;
@group(1) @binding(1) var sunMap: texture_2d<f32>;
@group(1) @binding(2) var smooth_: sampler;
// The field is not exact, so a ray takes shorter steps.
fn giMap(p: vec3f) -> f32 { return ${quick ? 'quickMap' : 'map'}(p) * 0.85; }
fn giSky(d: vec3f) -> vec3f { return vec3f(0.0); }
// The sun through the glass, as sunWide() in shaders.js. A wide foot keeps the noise low.
fn sunAt(p: vec3f) -> vec3f {
  let lam = (ZG - p.z) / min(nave.sun.z, -1e-3);
  let uv = ((p + nave.sun * lam).xy - WC.xy) / (2.0 * W2) + 0.5;
  if (nave.sun.z > -0.02 || lam < 0.0 || any(uv < vec2f(0.0)) || any(uv > vec2f(1.0))) { return vec3f(0.0); }
  let lod = log2(max((lam * 0.0065 + 0.262) / nave.texel, 1.0));
  let depth = textureSampleLevel(sunMap, smooth_, uv, 0.0).a;
  return textureSampleLevel(sunMap, smooth_, uv, lod).rgb * smoothstep(-0.2, 0.0, depth - lam);
}
fn windowAt(p: vec3f, n: vec3f) -> vec3f {
  let wv = vec3f(WC.xy, ZG) - p;
  let wd = length(wv);
  return nave.win * WA / (wd * wd + WA) * max(dot(n, wv / wd), 0.0) * max(-wv.z / wd, 0.0);
}
// One lamp stands for all, picked by its share of the light, so one shadow ray does.
fn lampAt(p: vec3f, n: vec3f) -> vec3f {
  var all = 0.0;
  var at = vec3f(0.0);
  for (var i = 0; i < i32(nave.lamps); i++) {
    let v = nave.lamp[i].xyz - p;
    let d = length(v);
    let k = max(dot(n, v / d), 0.0) / (d * d + 0.06);
    if (k < 2e-4) { continue; }
    all += k * nave.lamp[i].w;
    if (rgRandom() * all < k * nave.lamp[i].w) { at = v; }
  }
  if (all <= 0.0) { return vec3f(0.0); }
  // A lamp's own holder casts no shadow: it would hide the flame.
  let d = length(at);
  var t = 0.05;
  for (var i = 0; i < 40; i++) {
    if (t > d - 0.1) { break; }
    let h = ${quick ? 'quickRoom' : 'mapRoom'}(p + at / d * t);
    if (h < 0.004) { return vec3f(0.0); }
    t += clamp(h, 0.03, 4.0);
  }
  return nave.flame * all;
}
fn giLight(p: vec3f, n: vec3f) -> vec3f {
  return sunAt(p + n * 0.05) * nave.sunC * max(dot(n, nave.sun), 0.0) + windowAt(p, n) + lampAt(p + n * 0.03, n);
}
`;
// The light map, as LIGHT_FS in shaders.js at half its size.
const SUN = scene => `${scene}${NAVE}
@group(0) @binding(0) var<uniform> nave: Nave;
@group(0) @binding(1) var glass: texture_2d<f32>;
@group(0) @binding(2) var out: texture_storage_2d<rgba16float, write>;
fn glassAt(uv: vec2f) -> vec4f { return textureLoad(glass, vec2i(clamp(uv * nave.size, vec2f(0.0), nave.size - 1.0)), 0); }
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (any(vec2f(id.xy) >= nave.size)) { return; }
  let uv = (vec2f(id.xy) + 0.5) / nave.size;
  let q = WC.xy + (uv * 2.0 - 1.0) * W2;
  let s = nave.sun;
  if (glassEdge(q) > 0.01 || s.z > -0.02) { textureStore(out, id.xy, vec4f(0.0)); return; }
  let off = s.xy / -s.z;
  let du = off * 0.12 / (2.0 * W2);
  let clear = (1.0 - smoothstep(-0.03, 0.05, glassEdge(q + off * 0.45))) * (1.0 - max(glassAt(uv + du).a, glassAt(uv - du).a));
  let p0 = vec3f(q, ZG + 0.01);
  var t = 0.02;
  for (var i = 0; i < 140; i++) {
    let d = map(p0 - s * t);
    if (d < 0.003) { break; }
    t += d * 0.8;
    if (t > 110.0) { break; }
  }
  let c = glassAt(uv).rgb;
  textureStore(out, id.xy, vec4f(mix(c, vec3f(dot(c, vec3f(0.3, 0.45, 0.25))), nave.pale) * clear, t));
}`;
const HALVE = /* wgsl */`
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var out: texture_storage_2d<rgba16float, write>;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (any(id.xy >= textureDimensions(out))) { return; }
  let p = id.xy * 2u;
  let m = textureDimensions(src) - 1u;
  textureStore(out, id.xy, 0.25 * (textureLoad(src, min(p, m), 0) + textureLoad(src, min(p + vec2u(1, 0), m), 0)
    + textureLoad(src, min(p + vec2u(0, 1), m), 0) + textureLoad(src, min(p + vec2u(1, 1), m), 0)));
}`;
const PACK = gi => `${gi}
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0);
}
@fragment fn fs(@builtin(position) at: vec4f) -> @location(0) vec4f {
  let w = i32(rg.size.x);
  let x = i32(at.x);
  let px = vec2i(x % w, i32(at.y));
  // The root gives the dark stone more steps.
  var v = sqrt(clamp(textureLoad(rgLight, px, 0).rgb * rg.gain / ${TOP}.0, vec3f(0.0), vec3f(1.0)));
  if (x >= 2 * w) { v = vec3f(clamp(textureLoad(rgSurface, px, 0).w / ${DEEP}.0, 0.0, 1.0)); }
  let q = floor(v * 65535.0 + 0.5);
  let hi = floor(q / 256.0);
  let lo = q - hi * 256.0;
  if (x < w) { return vec4f(hi / 255.0, 1.0); }
  if (x < 2 * w) { return vec4f(lo / 255.0, 1.0); }
  return vec4f(hi.x / 255.0, lo.x / 255.0, 0.0, 1.0);
}`;
// The canvas's first row is the top; WebGL's is the bottom.
const UNPACK_FS = `${HEAD}
out vec4 o;
uniform sampler2D uPic;
void main() {
  ivec2 size = textureSize(uPic, 0), px = ivec2(gl_FragCoord.xy);
  int w = size.x / 3;
  px.y = size.y - 1 - px.y;
  vec3 hi = texelFetch(uPic, px, 0).rgb, lo = texelFetch(uPic, px + ivec2(w, 0), 0).rgb;
  vec2 d = texelFetch(uPic, px + ivec2(2 * w, 0), 0).rg;
  vec3 v = floor(vec3(hi * 255.0 + 0.5)) * 256.0 + floor(lo * 255.0 + 0.5);
  v /= 65535.0;
  o = vec4(v * v * ${TOP}.0, dot(floor(d * 255.0 + 0.5), vec2(256.0, 1.0)) / 65535.0 * ${DEEP}.0);
}`;

// How far the light moved: the largest change of the sun's place, a colour, or a lamp.
function change(a, b) {
  if (!b) return Infinity;
  let d = Math.hypot(...a.sun.map((v, i) => v - b.sun[i]));
  for (const k of ['sunC', 'win']) for (let i = 0; i < 3; i++) d = Math.max(d, Math.abs(a[k][i] - b[k][i]) / (0.02 + Math.max(a[k][i], b[k][i])));
  for (let i = 0; i < a.level.length; i++) d = Math.max(d, Math.abs(a.level[i] - b.level[i]));
  return Math.max(d, Math.abs(a.pale - b.pale));
}

/**
 * Builds the light on its own WebGPU device. Null when the browser has none.
 * @param gl      The toy's WebGL2 context, which takes the picture.
 * @param room    One of rooms/*.js, with its WGSL file in room.wgsl.
 * @param values  The Ray-traced GI numbers, from the presets and the Dev sheet.
 * @param lost    Runs when the browser takes the device away.
 */
export async function makeRays(gl, room, { values, flame, lost }) {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null);
  if (!adapter) return null;
  const { SCENE, ALBEDO, FAR, QUICK = '', MIRROR = '', MIRRORS, NEAR } = await room.wgsl();
  const device = await adapter.requestDevice();
  let gone = false;
  device.lost.then(() => { if (!gone) { gone = true; lost(); } });
  device.addEventListener('uncapturederror', e => console.error(e.error.message));
  const canvas = document.createElement('canvas'), g = canvas.getContext('webgpu');
  if (!g) { gone = true; device.destroy(); return null; }
  const format = navigator.gpu.getPreferredCanvasFormat();
  g.configure({ device, format, alphaMode: 'opaque' });

  const [LW, LH] = room.lightSize.map(n => n / 2), mips = Math.floor(Math.log2(Math.max(LW, LH))) + 1;
  const C = GPUShaderStage.COMPUTE, F = GPUShaderStage.FRAGMENT;
  const nave = device.createBuffer({ label: 'Nave', size: BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const glass = device.createTexture({ label: 'Glass', size: [LW, LH], format: 'rgba32float', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
  const sunMap = device.createTexture({ label: 'Sun map', size: [LW, LH], mipLevelCount: mips, format: 'rgba16float', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING });
  const level = i => sunMap.createView({ baseMipLevel: i, mipLevelCount: 1 });
  const layout = device.createBindGroupLayout({ entries: [
    { binding: 0, visibility: C, buffer: {} }, { binding: 1, visibility: C, texture: {} }, { binding: 2, visibility: C, sampler: {} },
  ] });
  const sunL = device.createBindGroupLayout({ entries: [
    { binding: 0, visibility: C, buffer: {} }, { binding: 1, visibility: C, texture: { sampleType: 'unfilterable-float' } },
    { binding: 2, visibility: C, storageTexture: { format: 'rgba16float' } },
  ] });
  const halveL = device.createBindGroupLayout({ entries: [
    { binding: 0, visibility: C, texture: {} }, { binding: 1, visibility: C, storageTexture: { format: 'rgba16float' } },
  ] });
  const compute = (code, own) => device.createComputePipelineAsync({
    layout: device.createPipelineLayout({ bindGroupLayouts: [own] }), compute: { module: device.createShaderModule({ code }) },
  });
  const [gi, sunP, halveP, U] = await Promise.all([
    makeRayGI(device, { scene: SCENE + QUICK + ALBEDO + MIRROR + LIGHT(QUICK), layout, far: FAR, mirrors: MIRRORS, near: NEAR, values }),
    compute(SUN(SCENE), sunL), compute(HALVE, halveL),
    linked(gl, { unpack: program(gl, TRI_VS, UNPACK_FS) }),
  ]);
  const packL = device.createBindGroupLayout({ entries: gi.layoutEntries(0, F) });
  const packM = device.createShaderModule({ code: PACK(gi.wgsl(0, 0)) });
  const packP = await device.createRenderPipelineAsync({
    layout: device.createPipelineLayout({ bindGroupLayouts: [packL] }), vertex: { module: packM }, fragment: { module: packM, targets: [{ format }] },
  });

  const host = device.createBindGroup({ layout, entries: [
    { binding: 0, resource: { buffer: nave } }, { binding: 1, resource: sunMap.createView() },
    { binding: 2, resource: device.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' }) },
  ] });
  const sunG = device.createBindGroup({ layout: sunL, entries: [
    { binding: 0, resource: { buffer: nave } }, { binding: 1, resource: glass.createView() }, { binding: 2, resource: level(0) },
  ] });
  const halveG = Array.from({ length: mips - 1 }, (_, i) => device.createBindGroup({ layout: halveL, entries: [
    { binding: 0, resource: level(i) }, { binding: 1, resource: level(i + 1) },
  ] }));

  const pic = gl.createTexture(), vao = gl.createVertexArray();
  gl.bindTexture(gl.TEXTURE_2D, pic);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  let half = null, packG = null, cam = null, was = null, burst = BURST, full = [2, 2], gain = -1;

  function fit() {
    if (!gi.size(...full) && packG) return;
    const w = Math.max(8, Math.round(full[0] * gi.values.res)), h = Math.max(8, Math.round(full[1] * gi.values.res));
    [canvas.width, canvas.height] = [w * 3, h];
    packG = device.createBindGroup({ layout: packL, entries: gi.entries(0) });
    free(gl, half);
    half = target(gl, w, h);
    burst = BURST;
  }
  function light(s) {
    const now = { sun: [...s.sun], sunC: [...s.sunC], win: [...s.win], pale: s.pale, level: [...s.candles.level] };
    const d = change(now, was);
    if (d === 0 || (s.clock && d < CLOCK_STEP)) return null;
    const turned = !was || now.pale !== was.pale || now.sun.some((v, i) => v !== was.sun[i]);
    gi.reset(!was ? 0 : s.clock && d < CLOCK_FAR ? gi.values.samples / 2 : KEEP);
    was = now;
    const u = new Float32Array(BYTES / 4), lit = now.level.flatMap((k, i) => (k > 0 ? [[...room.lamps[i], k]] : []));
    u.set([...now.sun, room.glassWidth / LW, ...now.sunC, lit.length, ...now.win, now.pale, ...flame, 0, LW, LH]);
    lit.forEach((l, i) => u.set(l, 20 + i * 4));
    device.queue.writeBuffer(nave, 0, u);
    return turned;
  }
  function relight(enc) {
    const pass = enc.beginComputePass();
    const run = (p, group, w, h) => { pass.setPipeline(p); pass.setBindGroup(0, group); pass.dispatchWorkgroups(Math.ceil(w / 8), Math.ceil(h / 8)); };
    run(sunP, sunG, LW, LH);
    halveG.forEach((group, i) => run(halveP, group, Math.max(1, LW >> i + 1), Math.max(1, LH >> i + 1)));
    pass.end();
  }

  if (gone) return null;
  return {
    // A full picture does not show a new softness, so some light gathers again.
    tune(key, v) { gi.values[key] = v; if (key === 'soft') gi.reset(KEEP); },
    get samples() { return gi.samples; },
    get picture() { return half; },
    // The glass, from the toy's own bake: one mip, read back once.
    glass(map) {
      const px = new Float32Array(LW * LH * 4), fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map.tex, Math.log2(room.glassSize[0] / LW));
      gl.readPixels(0, 0, LW, LH, gl.RGBA, gl.FLOAT, px);
      gl.deleteFramebuffer(fb);
      device.queue.writeTexture({ texture: glass }, px, { bytesPerRow: LW * 16 }, [LW, LH]);
    },
    // w, h: canvas pixels. c: the toy's camera.
    size(w, h, c) {
      full = [w, h];
      cam = { eye: c.pos, right: c.R.map(v => v * c.tanX), up: c.U.map(v => v * c.tanY), fwd: c.F };
      burst = BURST;
      fit();
    },
    // Adds light paths. Returns true while more are to come.
    frame(s) {
      if (gone || !cam) return false;
      fit();
      const turned = light(s), before = gi.samples;
      let more = false, drew = false;
      for (let i = 0; i < burst; i++) {
        const enc = device.createCommandEncoder();
        if (turned && i === 0) relight(enc);
        more = gi.frame(enc, cam, host);
        drew ||= more || gi.samples !== before;
        if (i === burst - 1 && (drew || gi.values.gain !== gain)) {
          const pass = enc.beginRenderPass({ colorAttachments: [{ view: g.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' }] });
          pass.setPipeline(packP);
          pass.setBindGroup(0, packG);
          pass.draw(3);
          pass.end();
          drew = true;
        }
        // A still room sends the GPU nothing.
        if (!drew && !turned) break;
        device.queue.submit([enc.finish()]);
      }
      burst = 1;
      gain = gi.values.gain;
      if (!drew) return more;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pic);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      gl.useProgram(U.unpack.p);
      gl.uniform1i(U.unpack.u.uPic, 0);
      gl.disable(gl.BLEND);
      tri(gl, half, vao);
      return more;
    },
    drop() { gone = true; gi.dispose(); device.destroy(); },
  };
}
