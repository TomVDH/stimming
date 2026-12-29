// Lens lights: one call for each light of a toy that flares.
// No renderer. Film draws the flares (film-gl.ts, film-tsl.ts); this file names the lights to it.
// It places each light on the frame, fades it at the edge, eases its cover and keeps the brightest.
// Each light takes a style from lens-styles.ts by name.
// The styles and values of a toy stand in FX_PRESETS[toy].flares, one entry for each light.
//
// Use:
//   const film = makeFilm(gl, { toy: 'flarestack', glass: true });   // glass: flares with Film off too
//   const flares = lensLights(() => film, 'flarestack');
//   flares.put('pilot', flame.pos, { camera, k: 0.5, col: [1, 0.6, 0.3], cover });   // each frame
//   flares.done();                                                    // after the last put()
// The glass is one for the camera: FX_PRESETS[toy].lens.
// A light with cover reads the toy's own scene: 1 is in full view, 0 is hidden.
import { flareAt, flareEdge } from './flare.js';
import { fxFlare, fxStoredFlare } from './fx-presets.js';
import { LENS_LIGHTS, LENS_RANGE, type FlareLook, type LensLight } from './lens-fx.js';
import { LENS_STYLES, lensStyle } from './lens-styles.js';

/** The parts of a flare that one light sets over its style. */
export const FLARE_PARTS = ['star', 'veil', 'streak', 'ghost', 'ring', 'wash'] as const;
export type FlarePart = (typeof FLARE_PARTS)[number];
/** One light's values. size multiplies the whole flare. */
export type LightFlare = { style: string; size: number } & Record<FlarePart, number>;
/** The style of a light that names none. */
export const FIRST_STYLE = 'coated-prime';

/** A camera as three.js holds it: column-major matrices. */
export type LightCamera = { projectionMatrix: { elements: ArrayLike<number> }; matrixWorldInverse: { elements: ArrayLike<number> } };
export type LightPut = {
  /** The camera for a point in the world. Without one, the point is a frame place: x and y, 0 to 1, y up. */
  camera?: LightCamera | null;
  /** The light's strength, 0 off. */
  k: number;
  /** Its colour, linear. */
  col?: ArrayLike<number>;
  /** The radius of a disc light, in frame heights. */
  r?: number;
  /** How much of the light shows, 0 to 1. It eases, so a flare never pops. */
  cover?: number;
  /** Multiplies the light's own size, for a flare that grows. */
  size?: number;
};
export type LightPoint = { x: number; y: number; z?: number };
type Host = { setLight(lights: readonly LensLight[] | null): void };

export type LensLights = {
  /** One light for this frame. Name it the same each frame. */
  put(name: string, at: LightPoint, o: LightPut): void;
  /** Gives the frame's lights to Film. now is in ms. */
  done(now?: number): void;
  /** True while a cover eases: a toy that sleeps draws on until it is false. */
  readonly easing: boolean;
  /** One light's values now. */
  values(name: string): Readonly<LightFlare>;
  /** Changes one light's values. A new style brings its own parts. The Dev rows use it. */
  tune(name: string, next: Partial<LightFlare>): Readonly<LightFlare>;
};

/** Seconds for a cover to move most of its way. */
const EASE = 0.12;
/** A light this much brighter than the first one left out shows in full. */
const ROOM = 1.25;
const clamp = (x: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, x));

/** A style's own values for the parts. */
const partsOf = (style: string) => Object.fromEntries(FLARE_PARTS.map(k => [k, lensStyle(style).values[k]])) as Record<FlarePart, number>;
/** Lays changes over values, in range. A new style replaces the parts first. */
function over(v: LightFlare, next: Partial<LightFlare>): LightFlare {
  const style = next.style && LENS_STYLES[next.style] ? next.style : v.style;
  const out = style === v.style ? { ...v } : { ...partsOf(style), style, size: v.size };
  for (const k of ['size', ...FLARE_PARTS] as const) { const x = next[k]; if (Number.isFinite(x)) out[k] = clamp(x as number, LENS_RANGE[k]); }
  return out;
}
/** One light's values: its style, then FX_PRESETS, then the stored Dev rows. */
export function lightFlare(toy: string, name: string): LightFlare {
  const first = { style: FIRST_STYLE, size: 1, ...partsOf(FIRST_STYLE) };
  return over(over(first, fxFlare(toy, name)), fxStoredFlare(toy, name, ['size', ...FLARE_PARTS]));
}
/** What Film takes: every flare key, frozen, so one object is one look. */
const lookOf = (v: LightFlare): Readonly<FlareLook> => {
  const out = { ...lensStyle(v.style).values };
  for (const k of FLARE_PARTS) out[k] = v[k];
  return Object.freeze(out);
};

type Held = { v: LightFlare; light: LensLight & { col: [number, number, number] }; cover: number; aim: number; k: number; bright: number; on: boolean };

/** The lights of one toy. film is the Film, or a getter for a toy that makes it late. */
export function lensLights(film: Host | null | (() => Host | null), toy: string): LensLights {
  const all = new Map<string, Held>(), mvp = new Float64Array(16), uv: [number, number] = [0, 0];
  let last = 0, easing = false;
  const hold = (name: string): Held => {
    let h = all.get(name);
    if (!h) {
      const v = lightFlare(toy, name);
      h = { v, light: { at: [0, 0], k: 0, col: [1, 1, 1], look: lookOf(v) }, cover: -1, aim: 1, k: 0, bright: 0, on: false };
      all.set(name, h);
    }
    return h;
  };
  const place = (at: LightPoint, camera: LightCamera | null | undefined): boolean => {
    if (!camera) { uv[0] = at.x; uv[1] = at.y; return true; }
    const p = camera.projectionMatrix.elements, w = camera.matrixWorldInverse.elements;
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      mvp[c * 4 + r] = p[r] * w[c * 4] + p[r + 4] * w[c * 4 + 1] + p[r + 8] * w[c * 4 + 2] + p[r + 12] * w[c * 4 + 3];
    }
    // flareEdge() reaches 10 % past the frame.
    return flareAt(mvp, at.x, at.y, at.z ?? 0, uv, 0.1);
  };
  return {
    put(name, at, o) {
      const h = hold(name), l = h.light, seen = place(at, o.camera), c = o.col;
      h.on = true;
      h.aim = clamp(o.cover ?? 1, [0, 1]);
      h.k = seen && o.k > 0 ? o.k * flareEdge(uv[0], uv[1]) : 0;
      if (seen) { l.at[0] = uv[0]; l.at[1] = uv[1]; }
      for (let i = 0; i < 3; i++) l.col[i] = c ? c[i] : 1;
      l.r = o.r ?? 0;
      l.size = h.v.size * (o.size ?? 1);
    },
    done(now = performance.now()) {
      // A long gap counts as one slow frame.
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)), step = 1 - Math.exp(-dt / EASE);
      last = now;
      easing = false;
      const lit: Held[] = [];
      for (const h of all.values()) {
        if (!h.on) continue;
        h.on = false;
        // The first frame has nothing to ease from.
        if (h.cover < 0 || Math.abs(h.aim - h.cover) < 0.004) h.cover = h.aim;
        else { h.cover += (h.aim - h.cover) * step; easing = true; }
        h.light.k = h.k * h.cover;
        h.bright = h.light.k * Math.max(...h.light.col);
        if (h.bright > 0) lit.push(h);
      }
      lit.sort((a, b) => b.bright - a.bright);
      // The last place fades out as another light reaches it, so none pops.
      const next = lit[LENS_LIGHTS]?.bright ?? 0;
      lit.length = Math.min(lit.length, LENS_LIGHTS);
      if (next > 0) for (const h of lit) h.light.k *= Math.min(1, (h.bright / next - 1) / (ROOM - 1));
      (typeof film === 'function' ? film() : film)?.setLight(lit.map(h => h.light));
    },
    get easing() { return easing; },
    values: name => hold(name).v,
    tune(name, next) {
      const h = hold(name);
      h.v = over(h.v, next);
      h.light.look = lookOf(h.v);
      return h.v;
    },
  };
}
