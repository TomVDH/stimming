// The effects a scene card draws its scene through: Film with the lens, the grade, bokeh, and burnt-in titles.
// Each one takes the kit of card.ts and draws to the screen.
// On WebGL2, Film and the grade run their GLSL files on the scene's own GL context.
import * as GPU from 'three/webgpu';
import { HalfFloatType, NoToneMapping, RenderTarget, type PerspectiveCamera, type WebGPURenderer } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { makeBokeh } from '../../shared/bokeh-tsl.js';
import { titlePlace, titleStrip, typing } from '../../shared/burnin.js';
import { makeBurnIn } from '../../shared/burnin-tsl.js';
import { FILM, FILM_FX, filmClock, filmTrail } from '../../shared/film.js';
import { LENS_FX } from '../../shared/lens-fx.js';
import { makeLights } from './lights.js';
import type { makeShoot } from './shoot.js';
import type { LabScene, View } from './types.js';

export type Kit = {
  renderer: WebGPURenderer; lab: LabScene; camera: PerspectiveCamera; shoot: ReturnType<typeof makeShoot>;
  /** The GL context, on a card that asked for WebGL2. */
  raw: WebGL2RenderingContext | null;
  /** The open view, before a hand or a move turns the camera. */
  view(): View;
  /** Asks for a new picture. */
  ask(): void;
  read(r: Record<string, any>): void;
};
export type Through = {
  /** True when the effect draws the scene itself. */
  own?: boolean;
  /** True when a knob of the effect needs no new frame of the scene. */
  after?: boolean;
  /** The left sides the effect draws itself; 'off' when left out. */
  splits?: string[];
  /** Frames that lead up to a still, and the time between them in seconds. */
  lead?(): { n: number; dt: number };
  due?(now: number): boolean;
  reset?(): void;
  /** left: another set of values for the left share of the picture. */
  set(v: Record<string, any>, left?: Record<string, any> | null, split?: number): void;
  /** Moves the effect's own clock while Play runs. */
  tick?(dt: number): void;
  /** True when the effect takes the pointer's drag. */
  grabs?(): boolean;
  /** Runs after each new frame of the scene. */
  fresh?(): void;
  /** Draws; the share `cut` from the left shows the scene with no effect. */
  show(now: number, cut: number): void;
  dispose(): void;
};
export type MakeThrough = (kit: Kit) => Promise<Through>;

/** Runs draw on the left share of the screen only. */
function leftOf(renderer: WebGPURenderer, cut: number, draw: () => void) {
  if (!cut) return;
  const w = renderer.domElement.width / renderer.getPixelRatio(), h = renderer.domElement.height / renderer.getPixelRatio();
  // A scissored clear would still empty the whole canvas.
  const clear = renderer.autoClear;
  renderer.autoClear = false;
  renderer.setScissorTest(true);
  renderer.setScissor(0, 0, w * cut, h);
  draw();
  renderer.setScissorTest(false);
  renderer.autoClear = clear;
}

// What a card does not set: Film and Lens at neutral.
const NEUTRAL = { ...FILM_FX.defaults, ...FILM_FX.neutral, fps: 60, ...LENS_FX.defaults, ...LENS_FX.neutral };
// Enough frames for the blend, few enough to draw at once.
const RUN_IN = 24;

/** Film and Lens: film-gl.ts on WebGL2, film-tsl.ts on WebGPU. */
export const throughFilm: MakeThrough = async ({ renderer, lab, camera, shoot, raw, ask }) => {
  const film: any = raw ? (await import('../../shared/film-gl.js')).makeFilm(raw, { look: FILM })
    : (await import('../../shared/film-tsl.js')).makeToyFilm(TSL as any, GPU as any, renderer, { camera, depth: TSL.texture(shoot.frame.depthTexture!), was: lab.was, look: FILM } as any);
  // Film's frame takes display colour, and only a pipeline puts it into a target.
  const pipe = new (GPU as any).RenderPipeline(renderer, TSL.renderOutput(TSL.texture(shoot.frame.texture)));
  pipe.outputColorTransform = false;
  const lights = makeLights(lab, camera), clock = filmClock(FILM.fps);
  let lamp = 1, ready: Promise<void> | null = null;
  const wait = () => { if (film.ready && film.ready !== ready) { ready = film.ready; film.ready.then(ask, (e: unknown) => console.error(e)); } };
  await film.ready;
  return {
    lead: () => ({ n: Math.min(RUN_IN, filmTrail(film.look.blend) + 2 + (film.medium.bulb > 0 ? RUN_IN : 0)), dt: 1 / film.look.fps }),
    due: now => clock.due(now),
    reset: () => film.reset(),
    set(next) {
      const v: any = { ...NEUTRAL, ...next };
      film.tune(v);
      film.setFinish(v);
      film.setLens(v);
      film.setMedium(v);
      clock.fps = film.look.fps;
      lamp = v.lamp ?? 1;
      wait();
    },
    show(now, cut) {
      const lit = lamp > 0 ? lights().map(l => ({ ...l, k: l.k * lamp })) : [];
      film.setLight(lit.length ? lit : null);
      if (raw) {
        shoot.show();
        film.render(now, {
          proj: camera.projectionMatrix.elements, projInv: camera.projectionMatrixInverse.elements,
          view: camera.matrixWorldInverse.elements, world: camera.matrixWorld.elements, depth: shoot.handles()?.depth ?? null,
        });
        shoot.reset();
      } else {
        renderer.setRenderTarget(film.frame(now));
        pipe.render();
        renderer.setRenderTarget(null);
        film.render(now);
      }
      leftOf(renderer, cut, () => shoot.show());
    },
    dispose() { film.dispose?.(); pipe.dispose(); },
  };
};

/** The scopes' copy of the picture, in pixels. */
const SCOPE_W = 256, SCOPE_H = 144;

/** The grade: grade-gl.ts on WebGL2, grade-tsl.ts on WebGPU. */
export const throughGrade: MakeThrough = async ({ renderer, shoot, raw, ask, read }) => {
  // The grade holds the tone curve and sRGB.
  renderer.toneMapping = NoToneMapping;
  const side = async () => {
    if (raw) {
      const g: any = (await import('../../shared/grade-gl.js')).makeGrade(raw, { changed: ask });
      return { set: g.set, pixels: g.pixels, draw() { const h = shoot.handles(); if (h) g.render(h.color, null); shoot.reset(); }, dispose: g.dispose };
    }
    const g: any = (await import('../../shared/grade-tsl.js')).makeGrade(TSL as any, GPU as any, { changed: ask });
    const pipe = new (GPU as any).RenderPipeline(renderer, g.node(TSL.texture(shoot.frame.texture)));
    pipe.outputColorTransform = false;
    return { set: g.set, pixels: g.pixels, draw() { pipe.render(); }, dispose() { pipe.dispose(); g.dispose(); } };
  };
  const right = await side(), left = await side();
  let small: RenderTarget | null = null, seen: Uint16Array | null = null, shot = 0, dead = false, scope = 0;
  const tell = () => {
    if (!(scope > 0) || !seen) { read({}); return; }
    const light = seen;
    let px: Float32Array | undefined;
    // The first scope that asks pays for the pixels.
    read({ scope: { w: SCOPE_W, px: () => px ??= right.pixels(light) } });
  };
  const measure = () => {
    small ??= new RenderTarget(SCOPE_W, SCOPE_H, { type: HalfFloatType });
    shoot.copy(small);
    const mine = ++shot;
    renderer.readRenderTargetPixelsAsync(small, 0, 0, SCOPE_W, SCOPE_H).then((px: any) => { if (!dead && mine === shot) { seen = px; tell(); } }, (e: unknown) => console.error('Scopes:', e));
  };
  return {
    after: true,
    set(v) { right.set(v); const was = scope; scope = v.scope ?? 0; if (scope > 0 && !(was > 0)) seen = null; },
    fresh() { seen = null; },
    show(_now, cut) {
      right.draw();
      // An opaque side covers the other, so a cut needs no clear.
      leftOf(renderer, cut, () => left.draw());
      if (scope > 0 && !seen) measure();
      else tell();
    },
    dispose() { dead = true; right.dispose(); left.dispose(); small?.dispose(); },
  };
};

/** The card's title, and the seconds it stands once typed. */
const TITLE = ['WE KEPT THE LAMP ON', 'UNTIL THE BOATS CAME IN.'], STAND = 3;

/** Burnt-in titles: burnin-tsl.ts puts one title and one year into the finished picture. */
export const throughTitles: MakeThrough = async ({ renderer, shoot, ask }) => {
  const titles = makeBurnIn(TSL, GPU, renderer, { layers: 2 });
  const pipe = new (GPU as any).RenderPipeline(renderer, TSL.renderOutput(TSL.texture(shoot.frame.texture)));
  pipe.outputColorTransform = false;
  const face = { face: '"Iosevka Charon"', weight: 500, track: 0.08 }, { secs } = typing(TITLE);
  const line = titleStrip(GPU, TITLE, face), year = titleStrip(GPU, ['1961'], { ...face, w: 256, h: 112, pad: 28 });
  document.fonts.load('500 64px "Iosevka Charon"').then(() => ask(), () => {});
  let clock = secs + 1;
  return {
    after: true,
    set(v) { titles.set(v); },
    tick(dt) { clock = (clock + dt) % (secs + STAND); },
    show(now, cut) {
      const { width: w, height: h } = renderer.domElement, asp = w / h;
      titles.size(w, h);
      renderer.setRenderTarget(titles.input);
      pipe.render();
      titles.layer(0, line, titlePlace(line, 0.045, -0.62, -0.42, asp), 1, clock / secs, 0.25 / secs);
      titles.layer(1, year, titlePlace(year, 0.045, 0.9, -0.81, asp, true), 1, 9, 1, 0.5);
      titles.render(null, now / 1000);
      leftOf(renderer, cut, () => shoot.show());
    },
    dispose() { titles.dispose(); pipe.dispose(); line.map.dispose(); year.map.dispose(); },
  };
};

/** Bokeh: bokeh-tsl.ts draws the scene itself, on both backends. */
export const throughBokeh: MakeThrough = async ({ renderer, lab, camera, shoot }) => {
  const bk = makeBokeh(TSL, GPU, renderer, shoot.scene, camera);
  let next: Record<string, any> = {};
  return {
    own: true,
    set(v) { next = v; },
    show(_now, cut) {
      const map = renderer.toneMapping;
      renderer.toneMapping = NoToneMapping;
      lab.prepare(renderer, camera, renderer.domElement.width, renderer.domElement.height);
      renderer.setRenderTarget(null);
      renderer.toneMapping = map;
      bk.aspect(camera.aspect);
      bk.set({ ...next, cut });
      bk.render();
    },
    dispose() { bk.dispose(); },
  };
};
