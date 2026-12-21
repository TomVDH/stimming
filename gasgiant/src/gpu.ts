/// <reference types="@webgpu/types" />
// WebGPU draws the same passes as the GL fallback.
import { forceGL, visibleDeadline } from '../../shared/backend.js';
import { CARD_H, CARD_W, CARD_NF, CARD_NV, CARD_OD, WALL_W, WALL_H, WALL_N } from '../twisters.js';
import { lightTable, LUT_N } from './world.js';
import { BELT_WIDTH } from './orbit.js';
import { BANK_SIZE } from './ammonia.js';
import { SHELF_SIZE } from './shelves.js';
import { gpuPort, type RainFrame } from './port.js';
import { cabinTransfer, GI_W, GI_H } from './bulkhead.js';
import { PORT_W, PORT_H } from './cabin.js';
import { ZONES, type Zone } from './clouds.js';

export type Values = Record<string, number | number[] | Float32Array>;
interface Shader {
  size: number;
  slots: Record<string, number>;
  textures: Record<string, number>;
  code: string;
}
type Pass = Shader & { pipeline: GPURenderPipeline };
type Maps = Record<string, GPUTextureView>;
export interface Strip { face: number; y: number; height: number; weight: number; clear: boolean; values: Values }
export interface Frame {
  zone: Zone; updateMap: boolean; moving: boolean; levels: number; baked: boolean;
  march: Values; portView?: Values; aftView?: Values; history: Values; cabin: Values; final: Values;
  rain: RainFrame;
  strips: Strip[]; swap: boolean;
}

// Intermediate textures keep the simulation's south-to-north row order.
const vertex = (screen = false) => /* wgsl */`
struct V { @builtin(position) p: vec4f, @location(0) uv: vec2f }
@vertex fn quad(@builtin(vertex_index) i: u32) -> V {
  let uv = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return V(vec4f(uv * vec2f(2,-2) + vec2f(-1,1), 0, 1), ${screen ? 'vec2f(uv.x, 1 - uv.y)' : 'uv'});
}`;
const mip: Shader = {
  size: 0, slots: {}, textures: { uSrc: 1 },
  code: `@group(0) @binding(1) var t: texture_2d<f32>;
    @group(0) @binding(2) var s: sampler;
    @fragment fn main(@location(0) uv: vec2f) -> @location(0) vec4f {
      return textureSampleLevel(t, s, uv, 0);
    }`,
};
const hdr = 'rgba16float';
const byte = 'rgba8unorm';
const arrayView = (texture: GPUTexture, layer: number, level = 0) => texture.createView({
  dimension: '2d', baseArrayLayer: layer, arrayLayerCount: 1, baseMipLevel: level, mipLevelCount: 1,
});

export async function startGPU(canvas: HTMLCanvasElement, skip: boolean) {
  const forced = new URLSearchParams(location.search).has('gpu');
  if (skip || forceGL(location.search, navigator.userAgent) || (!navigator.gpu && !forced)) return null;
  const timer = visibleDeadline(8000, cb => requestAnimationFrame(cb));
  let device: GPUDevice | undefined;
  let cancelled = false;
  const init = async () => {
    const context = canvas.getContext('webgpu');
    if (!context) throw Error('No WebGPU canvas');
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) throw Error('WebGPU adapter unavailable');
    device = await adapter.requestDevice();
    if (cancelled) { device.destroy(); throw Error('WebGPU start cancelled'); }
    const renderer = new DiveGPU(device);
    await renderer.prepare();
    if (cancelled) throw Error('WebGPU start cancelled');
    renderer.attach(context);
    return renderer;
  };
  try { return await Promise.race([init(), timer.promise]); }
  catch (error) {
    cancelled = true;
    device?.destroy();
    if (forced) throw error;
    console.warn('Gas giant: WebGPU unavailable, starting WebGL2', error);
    return null;
  } finally { timer.stop(); }
}

class DiveGPU {
  private ctx!: GPUCanvasContext;
  private format = navigator.gpu.getPreferredCanvasFormat();
  private passes: Record<string, Pass> = {};
  private samplers: Record<string, GPUSampler>;
  private pool: GPUTexture[] = [];
  private targets: Maps = {};
  private fixed: Maps = {};
  private cubes: { colour: GPUTexture; depth: GPUTexture; view: GPUTextureView; dist: GPUTextureView }[] = [];
  private dummy!: GPUTextureView;
  private w = 1;
  private h = 1;
  private buffer: GPUBuffer;
  private params = new Float32Array(65536);
  private used = 0;
  private cmd!: GPUCommandEncoder;
  private port: ReturnType<typeof gpuPort>;
  constructor(readonly device: GPUDevice) {
    this.port = gpuPort(device);
    const linear: GPUSamplerDescriptor = { minFilter: 'linear', magFilter: 'linear', mipmapFilter: 'linear' };
    const wrap = { ...linear, addressModeU: 'repeat' as const, addressModeV: 'repeat' as const };
    const repeat = device.createSampler(wrap);
    this.samplers = {
      clamp: device.createSampler(linear), uFunnel: repeat, uSwirl: repeat,
      uWall: device.createSampler({ ...linear, addressModeU: 'repeat' }),
      uBelts: device.createSampler({ ...linear, addressModeU: 'repeat' }),
      uVol: device.createSampler({ ...wrap, addressModeW: 'repeat' }),
    };
    this.buffer = device.createBuffer({ size: this.params.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  }
  attach(ctx: GPUCanvasContext) {
    this.ctx = ctx;
    ctx.configure({ device: this.device, format: this.format, alphaMode: 'opaque' });
  }
  private async link(name: string, format: GPUTextureFormat, vs: GPUShaderModule, source?: Shader) {
    const load = async (): Promise<Shader> => {
      const response = await fetch(`./gpu/${name}.json`);
      if (!response.ok) throw Error(`Missing WebGPU pass: ${name}`);
      return response.json();
    };
    const shader = source ?? await load();
    const module = this.device.createShaderModule({ label: name, code: shader.code });
    const targets: GPUColorTargetState[] = [{ format }];
    if (name in ZONES) {
      const blend: GPUBlendComponent = { srcFactor: 'constant', dstFactor: 'one' };
      targets.push({ format: 'r16float' });
      for (const t of targets) t.blend = { color: blend, alpha: blend };
    }
    const pipeline = await this.device.createRenderPipelineAsync({
      label: name, layout: 'auto', vertex: { module: vs }, fragment: { module, targets },
    });
    this.passes[name] = { ...shader, pipeline };
  }
  private texture(width: number, height: number, format: GPUTextureFormat = hdr, layers = 1, mips = false, volume = false) {
    return this.device.createTexture({
      size: [width, height, layers], format, dimension: volume ? '3d' : '2d',
      mipLevelCount: mips ? Math.floor(Math.log2(Math.max(width, height))) + 1 : 1,
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
    });
  }
  private begin() {
    this.cmd = this.device.createCommandEncoder();
    this.used = 0;
  }
  private submit() {
    this.device.queue.writeBuffer(this.buffer, 0, this.params, 0, this.used);
    this.device.queue.submit([this.cmd.finish()]);
  }
  private draw(name: string, dest: GPUTextureView, uniforms: Values, maps: Maps = {}, depth?: GPUTextureView, strip?: Strip, slice?: number) {
    const { slots, size, textures, pipeline } = this.passes[name];
    const entries: GPUBindGroupEntry[] = [];
    if (size) {
      const offset = this.used;
      this.used += Math.ceil(size / 16) * 64;
      this.params.fill(0, offset, this.used);
      for (const [key, at] of Object.entries(slots)) {
        const value = uniforms[key];
        if (value == null) continue;
        if (typeof value === 'number') this.params[offset + at] = value;
        else if (key === 'uLook') {
          for (let i = 0; i < 9; i++) this.params[offset + at + i + Math.floor(i / 3)] = value[i];
        } else this.params.set(value, offset + at);
      }
      entries.push({ binding: 0, resource: { buffer: this.buffer, offset: offset * 4, size: size * 16 } });
    }
    for (const [key, binding] of Object.entries(textures)) {
      entries.push({ binding, resource: maps[key] ?? this.fixed[key] },
        { binding: binding + 1, resource: this.samplers[key] ?? this.samplers.clamp });
    }
    const group = this.device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries });
    const attachment = (view: GPUTextureView): GPURenderPassColorAttachment => ({
      view, depthSlice: slice, loadOp: strip && !strip.clear ? 'load' : 'clear', storeOp: 'store',
    });
    const pass = this.cmd.beginRenderPass({ label: name, colorAttachments: depth ? [attachment(dest), attachment(depth)] : [attachment(dest)] });
    if (depth) {
      const k = strip?.weight ?? 1;
      pass.setBlendConstant([k, k, k, k]);
      if (strip) pass.setScissorRect(0, strip.y, this.cubes[1].colour.width, strip.height);
    }
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, group);
    pass.draw(3);
    pass.end();
  }
  private mips(name: string, t: GPUTexture, layer: number) {
    for (let i = 1; i < t.mipLevelCount; i++) this.draw(name, arrayView(t, layer, i), {}, { uSrc: arrayView(t, layer, i - 1) });
  }
  async prepare() {
    const vs = this.device.createShaderModule({ code: vertex() });
    const screen = this.device.createShaderModule({ code: vertex(true) });
    await Promise.all([
      ...['bake', 'bank', 'shelf', 'funnel', 'swirl', 'wall', 'belts'].map(name => this.link(name, byte, vs)),
      this.link('port', this.format, vs),
      ...['map', 'hist', 'comp', 'bok', 'down', 'up', 'light', 'cabin', ...Object.keys(ZONES)].map(name => this.link(name, hdr, vs)),
      this.link('fin', this.format, screen),
      this.link('mip', byte, vs, mip), this.link('cardMip', 'rg8unorm', vs, mip),
    ]);
    this.port.finish();
    this.fixed.uPane = this.port.view;
    this.fixed.uSlitMask = await this.port.slit();
    const transfer = this.texture(GI_W, GI_H, byte);
    this.device.queue.writeTexture({ texture: transfer }, cabinTransfer(), { bytesPerRow: GI_W * 4 }, [GI_W, GI_H]);
    this.fixed.uBounceMap = transfer.createView();
    this.device.pushErrorScope('validation');
    this.begin();
    const volume = (name: string, w: number, h: number, n: number) => {
      const view = this.texture(w, h, byte, n, false, true).createView();
      for (let i = 0; i < n; i++) this.draw(name, view, { uZ: (i + 0.5) / n }, {}, undefined, undefined, i);
      return view;
    };
    this.fixed.uVol = volume('bake', 64, 64, 64);
    this.fixed.uBank = volume('bank', ...BANK_SIZE);
    this.fixed.uShelf = volume('shelf', ...SHELF_SIZE);
    const belts = this.texture(BELT_WIDTH, BELT_WIDTH / 2, byte, 1, true);
    this.draw('belts', arrayView(belts, 0), {});
    this.mips('mip', belts, 0);
    this.fixed.uBelts = belts.createView();
    this.fixed.uFunnel = volume('funnel', 384, 160, 24);
    const swirl = this.texture(1024, 1024, byte, 1, true);
    this.draw('swirl', arrayView(swirl, 0), {});
    this.mips('mip', swirl, 0);
    this.fixed.uSwirl = swirl.createView();
    const wall = this.texture(WALL_W, WALL_H, byte, WALL_N);
    for (let i = 0; i < WALL_N; i++) this.draw('wall', arrayView(wall, i), { uV: i });
    this.fixed.uWall = this.fixed.uBook = wall.createView({ dimension: '2d-array' });
    const lut = this.texture(LUT_N, 1);
    const table = lightTable();
    const half = new Uint16Array(table.length);
    // Light table values are nonnegative and at most one.
    const bits = new Uint32Array(table.buffer);
    for (let i = 0; i < table.length; i++) half[i] = table[i] < 2 ** -14
      ? Math.round(table[i] * 2 ** 24) : (bits[i] + 4096 - 0x38000000) >>> 13;
    this.device.queue.writeTexture({ texture: lut }, half, {}, [LUT_N, 1]);
    this.fixed.uLut = lut.createView();
    this.fixed.uMap = this.texture(1024, 1024).createView();
    this.dummy = this.texture(1, 1, hdr, 6).createView({ dimension: 'cube' });
    this.submit();
    const error = await this.device.popErrorScope();
    if (error) throw Error(error.message);
  }
  async cards(data: Uint8Array<ArrayBuffer> | null) {
    const start = performance.now(), layers = CARD_NF * CARD_NV;
    const book = this.texture(CARD_W, CARD_H, 'rg8unorm', layers, true);
    if (data) {
      this.device.queue.writeTexture({ texture: book }, data, { bytesPerRow: CARD_W * 2, rowsPerImage: CARD_H },
        [CARD_W, CARD_H, layers]);
    } else {
      await this.link('cards', 'rg8unorm', this.device.createShaderModule({ code: vertex() }));
    }
    // Keep mip generation in small batches on the first descent.
    const batch = data ? 6 : 1;
    for (let i = 0; i < layers; i += batch) {
      if (i || !data) await new Promise(requestAnimationFrame);
      this.begin();
      if (!data) this.draw('cards', arrayView(book, i), { uV: Math.floor(i / CARD_NF), uT: (i % CARD_NF) / CARD_NF, uOd: CARD_OD });
      for (let k = i; k < Math.min(i + batch, layers); k++) this.mips('cardMip', book, k);
      this.submit();
    }
    this.fixed.uBook = book.createView({ dimension: '2d-array' });
    return { fmt: 'RG8', mb: CARD_W * CARD_H * layers * 8 / 3 / 1048576, bakeMs: performance.now() - start, encMs: 0 };
  }
  resize(w: number, h: number, mw: number, mh: number, travelScale: number, levels: number) {
    this.w = w; this.h = h;
    for (const t of this.pool) t.destroy();
    this.pool = [];
    const alloc = (x = w, y = h, format: GPUTextureFormat = hdr) => {
      const t = this.texture(Math.max(1, x), Math.max(1, y), format);
      this.pool.push(t);
      return t.createView();
    };
    const t = this.targets;
    for (const key of ['scene', 'cabin', 'cur', 'prev']) t[key] = alloc();
    t.bok = alloc(w >> 1, h >> 1);
    t.portMarch = alloc(PORT_W, PORT_H);
    t.portDepth = alloc(PORT_W, PORT_H, 'r16float');
    t.portView = alloc(PORT_W, PORT_H);
    t.portLight = alloc(2, 1);
    t.aftLight = alloc(2, 1);
    for (const suffix of ['', 'S']) {
      const k = suffix ? travelScale : 1;
      const x = Math.round(mw * k), y = Math.round(mh * k);
      t['march' + suffix] = alloc(x, y);
      t['depth' + suffix] = alloc(x, y, 'r16float');
    }
    for (let i = 0; i < levels; i++) {
      t['d' + i] = alloc(w >> (i + 1), h >> (i + 1));
      if (i + 1 < levels) t['u' + i] = alloc(w >> (i + 1), h >> (i + 1));
    }
  }
  private far(n: number) {
    const colour = this.texture(n, n, hdr, 6), depth = this.texture(n, n, 'r16float', 6);
    return { colour, depth, view: colour.createView({ dimension: 'cube' }), dist: depth.createView({ dimension: 'cube' }) };
  }
  render(f: Frame, n: number) {
    this.begin();
    const t = this.targets;
    const m = f.march;
    if (f.updateMap) this.draw('map', this.fixed.uMap, { uT: m.uTMap, uSun: m.uSun });
    if (m.uGlobe === 1) {
      this.draw('comp', t.scene, m, { uClouds: t.prev });
      this.draw('fin', this.ctx.getCurrentTexture().createView(), f.final, { uScene: t.scene });
      this.submit();
      return;
    }
    if (f.strips.length && !this.cubes.length) this.cubes = [this.far(n), this.far(n)];
    const far = (active: boolean) => ({
      uFar: active ? this.cubes[0].view : this.dummy, uFarD: active ? this.cubes[0].dist : this.dummy,
      uFarO: active ? this.cubes[1].view : this.dummy, uFarDO: active ? this.cubes[1].dist : this.dummy,
    });
    const suffix = f.moving ? 'S' : '';
    const march = t['march' + suffix];
    this.draw(f.zone, march, m, far(f.baked), t['depth' + suffix]);
    for (const view of [f.portView, f.aftView]) {
      if (!view) continue;
      const aft = view === f.aftView;
      this.draw(f.zone, t.portMarch, view, far(false), t.portDepth);
      this.draw('comp', t.portView, view, { uClouds: t.portMarch });
      this.draw('light', aft ? t.aftLight : t.portLight, { uAft: aft ? 1 : 0 }, { uPortView: t.portView });
    }
    for (const s of f.strips) {
      const back = this.cubes[1];
      this.draw(f.zone, arrayView(back.colour, s.face), { ...m, ...s.values }, far(false), arrayView(back.depth, s.face), s);
    }
    if (f.swap) this.cubes.reverse();
    this.draw('hist', t.cur, f.history, { uCur: march, uPrev: t.prev });
    [t.cur, t.prev] = [t.prev, t.cur];
    this.draw('comp', t.scene, m, { uClouds: t.prev });
    this.draw('bok', t.bok, { uRad: [0.012 * this.h / this.w, 0.012] }, { uScene: t.scene });
    const texel = (i: number) => [1 / Math.max(1, this.w >> i), 1 / Math.max(1, this.h >> i)];
    let src = t.scene;
    for (let i = 0; i < f.levels; i++) {
      this.draw('down', t['d' + i], { uTex: texel(i), uCap: 8, uThr: i ? 0 : 1.1 }, { uSrc: src });
      src = t['d' + i];
    }
    for (let i = f.levels - 2; i >= 0; i--) {
      this.draw('up', t['u' + i], { uTex: texel(i + 2), uGain: 1, uW: 1 }, { uSrc: src, uAdd: t['d' + i] });
      src = t['u' + i];
    }
    if (f.rain.active) {
      this.draw('port', this.port.ctx.getCurrentTexture().createView(), f.cabin, { uScene: t.scene });
      this.submit();
      this.port.draw(f.rain);
      this.begin();
    }
    this.draw('cabin', t.cabin, f.cabin, { uScene: t.scene, uBloom: src, uBok: t.bok, uPortLight: t.portLight, uAftLight: t.aftLight });
    this.draw('fin', this.ctx.getCurrentTexture().createView(), f.final, { uScene: t.cabin });
    this.submit();
  }
}
