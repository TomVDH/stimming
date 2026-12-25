// The Ray traced model of the Shader bench's Scene GI card: shared/raygi.js on a WebGPU canvas.
// The room, the lights and the camera are probegibench.js's own, in WGSL.
// It draws while samples arrive, then holds still. Dragging the picture turns the camera.
import { makeRayGI } from '../shared/raygi.js';

const LAMP = [2.9, 1.9, -2.6];
// The probe grid makes no sky light, so a ray that leaves the room gives none here.
const SCENE = /* wgsl */`
struct Room { sun: vec4f, sunC: vec4f, lamp: vec4f, lampC: vec4f }
@group(1) @binding(0) var<uniform> room: Room;
fn box(p: vec3f, b: vec3f) -> f32 { let q = abs(p) - b; return length(max(q, vec3f(0.0))) + min(max(q.x, max(q.y, q.z)), 0.0); }
fn giMap(p: vec3f) -> f32 {
  let c = p - vec3f(0.0, 1.6, 0.0);
  var d = max(-box(c, vec3f(4.0, 1.6, 4.0)), box(c, vec3f(4.4, 2.0, 4.4)));
  d = max(d, -box(p - vec3f(-1.2, 3.4, -0.8), vec3f(0.8, 0.5, 1.1)));
  d = min(d, box(p - vec3f(1.6, 1.6, -1.6), vec3f(0.08, 1.6, 2.4)));
  d = min(d, box(p - vec3f(-2.6, 0.45, -2.4), vec3f(0.6, 0.45, 0.6)));
  d = min(d, box(p - vec3f(-0.4, 0.8, -3.0), vec3f(0.4, 0.8, 0.4)));
  return min(d, length(p - vec3f(-0.1, 0.5, 0.9)) - 0.5);
}
fn giAlbedo(p: vec3f, n: vec3f) -> vec3f {
  if (p.x < -3.98) { return vec3f(0.62, 0.06, 0.04); }
  if (p.x > 3.98) { return vec3f(0.08, 0.42, 0.1); }
  if (p.y < 0.01) { return vec3f(0.45, 0.42, 0.38); }
  return vec3f(0.72, 0.7, 0.66);
}
fn giSky(d: vec3f) -> vec3f { return vec3f(0.0); }
fn sunHits(p0: vec3f, n: vec3f) -> f32 {
  let k = max(dot(n, room.sun.xyz), 0.0);
  if (k <= 0.0) { return 0.0; }
  let p = p0 + n * 0.02;
  var t = 0.02;
  for (var i = 0; i < 56; i++) {
    let h = giMap(p + room.sun.xyz * t);
    if (h < 0.002) { return 0.0; }
    t += h;
    if (t > 12.0) { return k; }
  }
  return 0.0;
}
fn lampHits(p: vec3f, n: vec3f) -> f32 {
  let v = room.lamp.xyz - p;
  let d = length(v);
  let k = max(dot(n, v / d), 0.0) / (d * d + 0.06);
  if (k * room.lampC.x <= 0.0) { return 0.0; }
  var t = 0.03;
  for (var i = 0; i < 40; i++) {
    if (t > d - 0.1) { break; }
    let h = giMap(p + n * 0.02 + v / d * t);
    if (h < 0.002) { return 0.0; }
    t += h;
  }
  // A ray that runs out of steps grazes a surface: shade.
  return select(0.0, k, t > d - 0.1);
}
fn giLight(p: vec3f, n: vec3f) -> vec3f { return room.sunC.xyz * sunHits(p, n) + room.lampC.xyz * lampHits(p, n); }
`;
// The film curve, sRGB and dither are output.js's ouFilm() in WGSL.
const VIEW = gi => /* wgsl */`
${gi}${SCENE}
@group(0) @binding(3) var<uniform> only: u32;
struct V { @builtin(position) at: vec4f, @location(0) uv: vec2f }
@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let uv = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return V(vec4f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, 0.0, 1.0), uv);
}
fn film(c: vec3f, px: vec2f) -> vec3f {
  let a = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), vec3f(0.0), vec3f(1.0));
  let s = select(1.055 * pow(a, vec3f(1.0 / 2.4)) - 0.055, a * 12.92, a < vec3f(0.0031308));
  var q = fract(px.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return s + (fract((q.x + q.y) * q.z) - 0.5) / 255.0;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let rd = rgDir(v.uv);
  var t = 0.05;
  for (var i = 0; i < 140; i++) {
    let h = giMap(rg.eye.xyz + rd * t);
    if (h < 0.001 || t > 20.0) { break; }
    t += h;
  }
  if (t > 20.0) { return vec4f(film(vec3f(0.35, 0.5, 0.75), v.at.xy), 1.0); }
  let p = rg.eye.xyz + rd * t;
  let k = vec2f(1.0, -1.0);
  let e = 0.002;
  let n = normalize(k.xyy * giMap(p + k.xyy * e) + k.yyx * giMap(p + k.yyx * e) + k.yxy * giMap(p + k.yxy * e) + k.xxx * giMap(p + k.xxx * e));
  // The cache shows the light picture's own pixels, with no join at the edges.
  if (only == 2u) { return vec4f(film(textureLoad(rgLight, vec2u(v.uv * rg.size), 0).rgb * rg.gain, v.at.xy), 1.0); }
  let gi = giAt(p, n, v.uv);
  let c = select(giAlbedo(p, n) * (giLight(p, n) + gi), gi, only == 1u);
  return vec4f(film(c, v.at.xy), 1.0);
}`;

/**
 * Builds the model on the frame's canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {import('./frame.js').CardCtx} ctx Its view() takes the dragged camera; read() the samples and the GPU time.
 */
export async function make(canvas, ctx) {
  canvas.style.touchAction = 'none';
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null);
  const g = adapter && canvas.getContext('webgpu');
  if (!g) throw new Error('Ray traced needs WebGPU, and this browser has none. Pick Probes');
  const timed = adapter.features.has('timestamp-query');
  const device = await adapter.requestDevice({ requiredFeatures: timed ? ['timestamp-query'] : [] });
  device.addEventListener('uncapturederror', e => console.error(e.error.message));
  const format = navigator.gpu.getPreferredCanvasFormat();
  g.configure({ device, format, alphaMode: 'opaque' });

  const FRAG = GPUShaderStage.FRAGMENT, UNI = GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST;
  const layout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.COMPUTE | FRAG, buffer: {} }] });
  const roomBuf = device.createBuffer({ size: 64, usage: UNI }), modeBuf = device.createBuffer({ size: 16, usage: UNI });
  const room = device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: roomBuf } }] });
  const gi = await makeRayGI(device, { scene: SCENE, layout, far: 14 });
  const viewL = device.createBindGroupLayout({ entries: [...gi.layoutEntries(0, FRAG), { binding: 3, visibility: FRAG, buffer: {} }] });
  const module = device.createShaderModule({ code: VIEW(gi.wgsl(0, 0)) });
  const view = await device.createRenderPipelineAsync({
    layout: device.createPipelineLayout({ bindGroupLayouts: [viewL, layout] }),
    vertex: { module }, fragment: { module, targets: [{ format }] },
  });

  // The GPU's own clock times the light passes; one reading is out at a time.
  const clock = timed && {
    set: device.createQuerySet({ type: 'timestamp', count: 2 }),
    out: device.createBuffer({ size: 16, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC }),
    map: device.createBuffer({ size: 16, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }),
  };
  let busy = false, ms = 0;
  let vals = { call: 'lit', yaw: 0, sunAz: 80, sunEl: 50, sunK: 7, lampK: 0 }, lit = '', shown = false, raf = 0, bound = null, said = 0;

  function draw() {
    const rad = Math.PI / 180, az = vals.sunAz * rad, el = vals.sunEl * rad, a = vals.yaw * rad;
    const W = canvas.width, H = canvas.height, tan = Math.max(0.62, 0.8 * H / W);
    Object.keys(gi.values).forEach(k => { gi.values[k] = vals[k] ?? gi.values[k]; });
    if (gi.size(W, H) || !bound) bound = device.createBindGroup({ layout: viewL, entries: [...gi.entries(0), { binding: 3, resource: { buffer: modeBuf } }] });
    const lights = [
      Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el), 0,
      ...[1, 0.93, 0.82].map(c => c * vals.sunK), 0, ...LAMP, 0, ...[1, 0.62, 0.3].map(c => c * vals.lampK), 0,
    ];
    const key = lights.join();
    if (key !== lit) { lit = key; gi.reset(); device.queue.writeBuffer(roomBuf, 0, new Float32Array(lights)); }
    device.queue.writeBuffer(modeBuf, 0, new Uint32Array([{ gi: 1, probes: 2 }[vals.call] ?? 0]));
    const enc = device.createCommandEncoder(), was = gi.samples, time = clock && !busy;
    const more = gi.frame(enc, {
      eye: [Math.sin(a) * 3.7, 1.65, Math.cos(a) * 3.7], fwd: [-Math.sin(a), 0, -Math.cos(a)],
      right: [Math.cos(a) * tan * W / H, 0, -Math.sin(a) * tan * W / H], up: [0, tan, 0],
    }, room, time ? { querySet: clock.set, beginningOfPassWriteIndex: 0, endOfPassWriteIndex: 1 } : undefined);
    const ran = gi.samples !== was;
    if (time && ran) { enc.resolveQuerySet(clock.set, 0, 2, clock.out, 0); enc.copyBufferToBuffer(clock.out, 0, clock.map, 0, 16); }
    const pass = enc.beginRenderPass({ colorAttachments: [{ view: g.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' }] });
    pass.setPipeline(view);
    pass.setBindGroup(0, bound);
    pass.setBindGroup(1, room);
    pass.draw(3);
    pass.end();
    device.queue.submit([enc.finish()]);
    if (time && ran) {
      busy = true;
      clock.map.mapAsync(GPUMapMode.READ).then(() => {
        const [t0, t1] = new BigUint64Array(clock.map.getMappedRange());
        clock.map.unmap();
        const x = Number(t1 - t0) / 1e6;
        if (x > 0) ms = ms ? ms + (x - ms) * 0.1 : x;
        busy = false;
      }, () => {});
    }
    const now = performance.now();
    if (!more || now - said > 250) { said = now; ctx.read({ samples: gi.samples, ms }); }
    return more;
  }
  const step = () => { raf = 0; if (shown && draw()) kick(); };
  const kick = () => { if (shown && !raf) raf = requestAnimationFrame(step); };

  let held = false;
  canvas.addEventListener('pointerdown', e => { held = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    vals.yaw = Math.max(-40, Math.min(40, vals.yaw - e.movementX * 0.15));
    ctx.view({ yaw: vals.yaw });
    kick();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { held = false; });

  return {
    /** Sizes the canvas to w x h CSS pixels. */
    size(w, h) {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      kick();
    },
    /** Sets the knob values. */
    set(v) { vals = { ...vals, ...v }; kick(); },
    /** Shows or hides the model. */
    show(on) { shown = on; kick(); },
    /** Runs n frames at once: a still for reduced motion. */
    warm(n) { while (n-- > 0 && draw()); },
    dispose() { gi.dispose(); device.destroy(); },
  };
}
