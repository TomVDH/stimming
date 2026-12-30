// Three.js WebGPU frame graph. The WebGL2 fallback shares the shader sources.
import type { RenderTarget, Texture } from 'three/webgpu';
import type { FilmCamera } from '../../shared/film-gl.js';
import { visibleDeadline } from '../../shared/backend.js';
import { CARD_H, CARD_W, CARD_NF, CARD_NV, CARD_OD, WALL_W, WALL_H, WALL_N } from '../twisters.js';
import { lightTable, LUT_N } from './world.js';
import { BELT_WIDTH } from './orbit.js';
import { BANK_SIZE } from './ammonia.js';
import { SHELF_SIZE } from './shelves.js';
import type { RainFrame } from './port.js';
import type { BriefShot } from './brief.js';
import type { Scope } from './scope.js';
import { openThree } from './three.js';
import { cabinTransfer, GI_W, GI_H } from './bulkhead.js';
import { PORT_W, PORT_H } from './cabin.js';
import { ZONES, type Zone } from './clouds.js';

export type Values = Record<string, number | number[] | Float32Array>;
export interface Shader {
  size: number;
  slots: Record<string, number>;
  textures: Record<string, number>;
  code: string;
}
export interface Strip { face: number; y: number; height: number; weight: number; clear: boolean; values: Values }
export interface Frame {
  zone: Zone; updateMap: boolean; moving: boolean; levels: number; baked: boolean; globeOnly: boolean;
  march: Values; portView?: Values; aftView?: Values; history: Values; cabin: Values; final: Values;
  rain: RainFrame;
  strips: Strip[]; swap: boolean;
  brief?: BriefShot;
  // The briefing's flare: veil, streak, ghosts, spikes. Then its text's light.
  flare?: number[];
  // The telescope that takes this frame.
  scope?: Scope; still?: boolean;
}
type Three = Awaited<ReturnType<typeof openThree>>;
async function load(name: string): Promise<Shader> {
  const response = await fetch(`./gpu/${name}.json`);
  if (!response.ok) throw Error(`Missing WebGPU pass: ${name}`);
  return response.json();
}

export async function startGPU(canvas: HTMLCanvasElement, skip: boolean) {
  const flags = new URLSearchParams(location.search);
  const forced = flags.has('gpu');
  // Try WebGPU on every browser. Keep explicit GL checks and recovery.
  if (skip || (!forced && (flags.has('gl') || !navigator.gpu))) return null;
  const timer = visibleDeadline(8000, cb => requestAnimationFrame(cb));
  let host: Three | undefined;
  let cancelled = false;
  const init = async () => {
    host = await openThree(canvas);
    if (cancelled) { host.dispose(); throw Error('WebGPU start cancelled'); }
    const renderer = new DiveGPU(host);
    await renderer.prepare();
    if (cancelled) throw Error('WebGPU start cancelled');
    return renderer;
  };
  try { return await Promise.race([init(), timer.promise]); }
  catch (error) {
    cancelled = true;
    host?.dispose();
    if (forced) throw error;
    console.warn('Gas giant: WebGPU unavailable, starting WebGL2', error);
    return null;
  } finally { timer.stop(); }
}

class DiveGPU {
  get film() { return this.host.film; }
  readonly device: GPUDevice;
  private targets: Record<string, RenderTarget> = {};
  private images: Record<string, Texture> = {};
  private cubes: RenderTarget[] = [];
  private dummy: RenderTarget[] = [];
  private map!: RenderTarget;
  private w = 1;
  private h = 1;
  constructor(private host: Three) {
    this.device = host.device;
  }
  dispose() {
    for (const image of new Set(Object.values(this.images))) if (!image.isRenderTargetTexture) image.dispose();
    this.host.dispose();
  }
  async prepare() {
    const { draw, target, shaders } = this.host;
    const names = ['bake', 'bank', 'shelf', 'funnel', 'swirl', 'wall', 'belts', 'map', 'hist',
      'comp', 'bok', 'down', 'up', 'light', 'cabin', 'port', 'fin', ...Object.keys(ZONES)];
    const images = this.images;
    await Promise.all([
      ...names.map(async name => shaders.set(name, await load(name))),
      this.host.slit().then(tex => { images.uSlitMask = tex; }),
    ]);
    images.uBounceMap = this.host.data(cabinTransfer(), GI_W, GI_H);
    images.uPane = this.host.wet.texture;
    images.uLut = this.host.lut(lightTable(), LUT_N);
    this.device.pushErrorScope('validation');
    const volume = (name: string, w: number, h: number, n: number) => {
      const rt = target(w, h, 'volume', n);
      for (let i = 0; i < n; i++) draw(name, rt, { uZ: (i + 0.5) / n }, images, i);
      return rt.texture;
    };
    images.uVol = volume('bake', 64, 64, 64);
    images.uBank = volume('bank', ...BANK_SIZE);
    images.uShelf = volume('shelf', ...SHELF_SIZE);
    images.uFunnel = volume('funnel', 384, 160, 24);
    const belts = target(BELT_WIDTH, BELT_WIDTH / 2, 'belts');
    draw('belts', belts, {}, images);
    images.uBelts = belts.texture;
    const swirl = target(1024, 1024, 'swirl');
    draw('swirl', swirl, {}, images);
    images.uSwirl = swirl.texture;
    const wall = target(WALL_W, WALL_H, 'wall', WALL_N);
    for (let i = 0; i < WALL_N; i++) draw('wall', wall, { uV: i }, images, i);
    images.uWall = wall.texture;
    // Independent placeholders keep Three from merging bindings before the
    // first card upload and the first completed pair of distant cloud maps.
    images.uBook = target(1, 1, 'wall', 2).texture;
    this.map = target(1024, 1024);
    images.uMap = this.map.texture;
    this.dummy = [target(1, 1, 'cube'), target(1, 1, 'cube')];
    await this.host.warm(Object.keys(ZONES), this.dummy[0], this.far(false));
    const error = await this.device.popErrorScope();
    if (error) throw Error(error.message);
  }
  async cards(data: Uint8Array<ArrayBuffer> | null) {
    const start = performance.now(), layers = CARD_NF * CARD_NV;
    if (data) {
      this.images.uBook = this.host.cards(data, CARD_W, CARD_H, layers);
    } else {
      this.host.shaders.set('cards', await load('cards'));
      const book = this.host.target(CARD_W, CARD_H, 'cards', layers);
      for (let i = 0; i < layers; i++) {
        await new Promise(requestAnimationFrame);
        this.host.draw('cards', book, { uV: Math.floor(i / CARD_NF), uT: (i % CARD_NF) / CARD_NF, uOd: CARD_OD }, {}, i);
      }
      this.images.uBook = book.texture;
    }
    return { fmt: 'RG8', mb: CARD_W * CARD_H * layers * 8 / 3 / 1048576, bakeMs: performance.now() - start, encMs: 0 };
  }
  resize(w: number, h: number, mw: number, mh: number, travelScale: number, levels: number) {
    this.w = w; this.h = h;
    this.host.resize(w, h);
    for (const rt of Object.values(this.targets)) this.host.free(rt);
    this.targets = {};
    const alloc = (x = w, y = h) => this.host.target(Math.max(1, x), Math.max(1, y));
    const t = this.targets;
    for (const key of ['scene', 'cabin', 'cur', 'prev']) t[key] = alloc();
    t.bok = alloc(w >> 1, h >> 1);
    t.portMarch = this.host.target(PORT_W, PORT_H, 'march');
    t.portView = alloc(PORT_W, PORT_H);
    t.portLight = alloc(2, 1);
    t.aftLight = alloc(2, 1);
    for (const suffix of ['', 'S']) {
      const k = suffix ? travelScale : 1;
      t['march' + suffix] = this.host.target(Math.max(1, Math.round(mw * k)), Math.max(1, Math.round(mh * k)), 'march');
    }
    for (let i = 0; i < levels; i++) {
      t['d' + i] = alloc(w >> (i + 1), h >> (i + 1));
      if (i + 1 < levels) t['u' + i] = alloc(w >> (i + 1), h >> (i + 1));
    }
  }
  private primed = false;
  private far(active: boolean) {
    const [front, back] = active ? this.cubes : this.dummy;
    return { ...this.images, uFar: front.texture, uFarD: front.textures[1], uFarO: back.texture, uFarDO: back.textures[1] };
  }
  render(f: Frame, n: number, camera?: FilmCamera) {
    const { draw, target } = this.host;
    const t = this.targets, m = f.march;
    const march = f.moving ? t.marchS : t.march;
    const comp = (to: RenderTarget, view: Values, clouds: RenderTarget, depth = march) =>
      draw('comp', to, view, { ...this.images, uClouds: clouds.texture, uCover: depth.textures[1] });
    if (f.updateMap) draw('map', this.map, { uT: m.uTMap, uSun: m.uSun, uShut: m.uShut, uPlain: m.uPlain, uArchive: m.uArchive }, this.images);
    if (f.globeOnly) {
      const photo = f.brief?.photo, look = f.brief?.look, still = !!f.still;
      // The bad link's state goes with the camera.
      if (f.scope) f.scope.gate = look?.gate;
      if (f.scope && this.host.held(f.scope, this.w, this.h, still, f.brief && camera, photo, look)) return;
      // An old photograph needs no planet.
      if (photo) return this.host.print(photo, look!, still, camera);
      comp(t.scene, m, t.prev);
      let scene = t.scene;
      if (f.brief) {
        scene = t.cabin;
        if (f.brief.ship || f.brief.pods) this.host.ship().draw(t.scene, f.brief);
        this.host.title().draw(t.scene.texture, scene, f.brief, Number(f.final.uExp), f.flare ?? [0, 0, 0, 0]);
        // The first shot also builds the photographs' and the papers' passes, so their cuts do not stall.
        if (!this.primed && f.scope) {
          const plain = { kind: 0 as const, n: 0, shift: 0, home: 0, glow: 0 };
          this.host.develop({ ...plain, page: { id: 0, k: 0, how: 0 } });
          this.host.develop(plain);
        }
        this.primed = true;
      }
      if (f.scope) this.host.shoot(f.final, scene.texture, still, f.brief && camera, look);
      if (!f.scope || !f.brief) this.host.finish(f.final, scene.texture, still, camera, look);
      return;
    }
    if (f.strips.length && !this.cubes.length) this.cubes = [target(n, n, 'cube'), target(n, n, 'cube')];
    const near = this.far(false);
    draw(f.zone, march, m, f.baked ? this.far(true) : near);
    for (const view of [f.portView, f.aftView]) {
      if (!view) continue;
      const aft = view === f.aftView;
      draw(f.zone, t.portMarch, view, near);
      comp(t.portView, view, t.portMarch, t.portMarch);
      draw('light', aft ? t.aftLight : t.portLight, { uAft: aft ? 1 : 0 }, { uPortView: t.portView.texture });
    }
    for (const s of f.strips) draw(f.zone, this.cubes[1], { ...m, ...s.values }, near, s.face, s);
    if (f.swap) this.cubes.reverse();
    draw('hist', t.cur, f.history, { uCur: march.texture, uPrev: t.prev.texture });
    [t.cur, t.prev] = [t.prev, t.cur];
    comp(t.scene, m, t.prev);
    if (f.cabin.uFrame && (f.cabin.uFog || (f.cabin.uLoad as number[])[0])) {
      draw('bok', t.bok, { uRad: [0.012 * this.h / this.w, 0.012] }, { uScene: t.scene.texture });
    }
    const texel = (i: number) => [1 / Math.max(1, this.w >> i), 1 / Math.max(1, this.h >> i)];
    let src = t.scene;
    for (let i = 0; i < f.levels; i++) {
      draw('down', t['d' + i], { uTex: texel(i), uCap: 8, uThr: i ? 0 : 1.1 }, { uSrc: src.texture });
      src = t['d' + i];
    }
    for (let i = f.levels - 2; i >= 0; i--) {
      draw('up', t['u' + i], { uTex: texel(i + 2), uGain: 1, uW: 1 }, { uSrc: src.texture, uAdd: t['d' + i].texture });
      src = t['u' + i];
    }
    if (f.rain.active) this.host.pane(f.rain, f.cabin, t.scene.texture);
    draw('cabin', t.cabin, f.cabin, { ...this.images, uScene: t.scene.texture, uBloom: src.texture,
      uBok: t.bok.texture, uPortLight: t.portLight.texture, uAftLight: t.aftLight.texture });
    this.host.finish(f.final, t.cabin.texture, !!f.still, camera);
  }
}
