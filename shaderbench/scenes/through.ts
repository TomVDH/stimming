// The effects a scene card draws its scene through: Film with the lens, the grade, bokeh, and burnt-in titles.
// Each one takes the kit of card.ts and draws to the screen.
// On WebGL2, Film and the grade run their GLSL files on the scene's own GL context.
import * as GPU from 'three/webgpu';
import { HalfFloatType, NoToneMapping, Raycaster, RenderTarget, Vector3, type PerspectiveCamera, type WebGPURenderer } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { makeBokeh } from '../../shared/bokeh-tsl.js';
import { titlePlace, titleStrip, typing } from '../../shared/burnin.js';
import { makeBurnIn } from '../../shared/burnin-tsl.js';
import { makeConditions } from '../../shared/conditions.js';
import { dayAt } from '../../shared/daytime.js';
import { FILM, FILM_FX, filmClock, filmTrail } from '../../shared/film.js';
import { LENS_FX } from '../../shared/lens-fx.js';
import { makePicture } from '../../shared/system-picture.js';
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

// The grade's curve nearest to the scene's own tone mapping: ACES (Hill).
const ACES_HILL = 5;
// The sun's radius in radians.
const SUN_R = 0.00465;
// Night is full at civil dusk: the sine of 6 degrees under the horizon.
const DUSK = 0.1045;
// The id of each pass's switch on the card.
const SWITCH = { colour: 'gradeOn', film: 'filmOn', lens: 'lensOn' } as const;

/**
 * Picture chain on the scene's frame (shared/system-picture.ts).
 * The scene holds the hour and the weather; the system gives each joined pass its signals.
 * A pass joins when its switch is on: its files load then.
 */
export const throughPicture: MakeThrough = async ({ renderer, lab, camera, shoot, ask, read }) => {
  const weather = makeConditions({ storm: 0, fog: 0 });
  let v: Record<string, any> = { hour: 12 }, t = 0, gone = false, filmOn = false, ready: Promise<void> | null = null;
  // The bay turns the sun, so the key light is the scene's own. Cloud dims it once, in the system.
  const day = { at: () => {
    const d = dayAt(v.hour ?? 12), s = lab.lights().sun, night = Math.min(1, Math.max(0, -s.at[1] / DUSK));
    return { ...d, sun: s.at, key: s.at, light: s.colour, level: s.level > 0 ? 1 : 0, night, day: 1 - night };
  } };
  // The card's own recipe: more exposure at night.
  const pic = makePicture({ day: day as any, weather, camera, exposure: now => (v.nightEv ?? 0) * (now.night ?? 0) });
  const pipe = (node: unknown) => { const p = new (GPU as any).RenderPipeline(renderer, node); p.outputColorTransform = false; return p; };
  // With no grade, the renderer's tone mapping makes the display colour.
  const plain = pipe(TSL.renderOutput(TSL.texture(shoot.frame.texture)));
  const clock = filmClock(FILM.fps), ray = new Raycaster(), dir = new Vector3();
  let grade: any = null, graded: any = null, film: any = null, lens: object | null = null, flares: any = null;
  let loadingGrade = false, loadingFilm = false;
  const wait = () => { if (film.ready && film.ready !== ready) { ready = film.ready; film.ready.then(ask, (e: unknown) => console.error(e)); } };
  /** Joins and leaves the passes by their switches. */
  const sync = () => {
    const made = { colour: grade, film, lens };
    for (const id of ['colour', 'film', 'lens'] as const) {
      const on = !!v[SWITCH[id]] && !!made[id], joined = pic.joined.includes(id);
      if (on && !joined) pic.join({ [id]: made[id] });
      else if (!on && joined) { pic.leave(id); if (id === 'lens') film.setLight(null); }
    }
    if (film && filmOn !== !!v.filmOn) {
      filmOn = !!v.filmOn;
      film.set(filmOn ? FILM_FX.defaults : null);
      clock.fps = film.look.fps;
      wait();
    }
  };
  const loadGrade = async () => {
    loadingGrade = true;
    const g: any = (await import('../../shared/grade-tsl.js')).makeGrade(TSL as any, GPU as any, { changed: ask });
    if (gone) { g.dispose(); return; }
    g.set({ curve: ACES_HILL });
    grade = g;
    graded = pipe(g.node(TSL.texture(shoot.frame.texture)));
    sync();
    ask();
  };
  const loadFilm = async () => {
    loadingFilm = true;
    const [{ makeToyFilm }, { lensLights }] = await Promise.all([import('../../shared/film-tsl.js'), import('../../shared/lenslights.js')]);
    // glass: the lens draws its flares while Film is off too.
    const f: any = makeToyFilm(TSL as any, GPU as any, renderer, { camera, depth: TSL.texture(shoot.frame.depthTexture!), was: lab.was, look: null, glass: true } as any);
    f.setFinish(FILM_FX.defaults);
    f.setMedium(FILM_FX.defaults);
    f.setLens({ ...LENS_FX.defaults, ...LENS_FX.neutral });
    await f.ready;
    if (gone) { f.dispose?.(); return; }
    film = f;
    flares = lensLights(() => film, 'albedo');
    // The system names the key light; the scene says if a building hides it.
    lens = { put(name: string, at: { x: number; y: number; z: number }, o: Record<string, any>) {
      ray.set(camera.position, dir.set(at.x, at.y, at.z).normalize());
      flares.put(name, at, { ...o, cover: ray.intersectObject(lab.group, true).length ? 0 : 1, r: SUN_R / (2 * Math.tan(camera.fov * Math.PI / 360)) });
    } };
    sync();
    ask();
  };
  return {
    after: true,
    due: now => !filmOn || clock.due(now),
    reset: () => film?.reset(),
    set(next) {
      v = next;
      weather.set({ storm: next.storm ?? 0, fog: next.fog ?? 0 });
      if (next.gradeOn && !loadingGrade) loadGrade();
      if ((next.filmOn || next.lensOn) && !loadingFilm) loadFilm();
      sync();
    },
    tick(dt) { t += Math.min(0.05, dt); },
    show(now, cut) {
      pic.to(t);
      if (pic.joined.includes('lens')) flares.done(now);
      const to = film?.frame(now) ?? null;
      renderer.setRenderTarget(to);
      (pic.joined.includes('colour') ? graded : plain).render();
      renderer.setRenderTarget(null);
      if (to) film.render(now);
      leftOf(renderer, cut, () => shoot.show());
      const n = pic.now;
      read({ key: n.key ? (n.keyLevel ?? 0) * (n.sunShare ?? 1) : 0, ev: n.exposure ?? 0, filming: n.filming ?? 0, joined: pic.joined.length });
    },
    dispose() { gone = true; film?.dispose?.(); grade?.dispose(); graded?.dispose(); plain.dispose(); },
  };
};
