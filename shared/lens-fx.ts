// Lens: what the glass in front of the film does to a picture. The front (LENS_FX) and no renderer.
// lens.ts holds the traced lenses and the maths. flare.js holds the formula flares.
// Film draws all of it: filmcam-gl.ts on raw WebGL2, filmcam-tsl.ts on WebGPURenderer.
// They load only when lensOn() says a knob needs them.
//
// Flare has five types (FLARE_NAMES):
//   Highlights     every highlight in the picture flares through the traced lens
//   Key light      only the lights the toy names flare through the traced lens
//   Spherical      flFlare() at those lights: a veil, a cool streak, orange ghosts
//   Anamorphic     flBuoy() core and streak. Anamorphic glass supplies traced ghosts.
//   Moiré          Moire veils' flare at those lights: woven mesh draws the spikes, a cross for each layer
//
// Use:
//   film.setLens({ flare: 3, veil: 0.5, streak: 0.6, ghost: 0.4 });
//   film.setLight({ at: [u, v], k: cover, col: [1, 0.8, 0.5] });   // or up to LENS_LIGHTS of them
import type { FxSpec } from './fx-spec.js';

/** A light the toy names. at runs 0 to 1 from the bottom left of the screen. */
export type LensLight = {
  at: [number, number];
  /** Its strength, 0 off: the toy's own test of what hides it belongs here. */
  k: number;
  /** Its colour, linear. */
  col?: [number, number, number];
  /** The radius of a disc, and how far its light falls on the dirt; both in frame heights. */
  r?: number; fall?: number;
  /** The halation's share outside the disc. */
  halOut?: number;
  /** Multiplies the flare's size. */
  size?: number;
  /** A strip light: its half length in frame heights, and its angle in radians. */
  len?: number; turn?: number;
  /** Its own flare, over the lens's. A change needs a new object: its shot is kept by this one. */
  look?: Readonly<Partial<FlareLook>>;
};
/** As many lights flare at once. The first one also lights the dirt and the halation. */
export const LENS_LIGHTS = 4;

/** The lens and the dirt on it. At LENS_OFF it changes nothing. */
export type LensLook = {
  /** A place in LENS_NAMES; 0 is none. */
  lens: number;
  /** How strongly the lens shows its own faults: 1 is as traced. */
  lensK: number;
  /** Stops the aperture is closed, and its blades; under 3 is the lens's own. */
  stop: number; blades: number;
  /** Straight lines bow out above 0 and in below it. */
  bend: number;
  /** Each adds to the lens's own, 0 to 1. */
  vig: number; swirl: number;
  /** What flares, and how: a place in FLARE_NAMES. */
  flare: number;
  /** The flare's parts: veiling glare, streak, spectral ring and ghosts. */
  veil: number; streak: number; ring: number; ghost: number;
  /** A wide glow that lifts the whole frame round a named light. */
  wash: number;
  /** The size of the veil, the ring and the wash; Spherical scales with it as a whole. */
  size: number;
  /** The streak's length and width, its anamorphic blue, and Anamorphic's warmth. */
  streakLen: number; streakW: number; streakTint: number; warmth: number;
  /** Anamorphic glass: a pair of secondary lines and the height of its reflections. */
  streakEcho: number; ghostOval: number;
  /** 0 bare glass, 1 a single coat, 2 many coats. */
  coat: number;
  /** The coat's thickness in nm, 0 for the lens's own; its spread from surface to surface; its colour. */
  coatNm: number; coatVar: number; coatSat: number;
  /** The ghosts' size, spacing, dispersion, and the share of those beyond the light. */
  ghostSize: number; ghostGap: number; ghostCa: number; ghostBack: number;
  /** The starburst, and what draws it: a place in SPIKE_NAMES. */
  star: number; spikes: number;
  /** Its length, width, turn in degrees and dispersion. */
  spikeLen: number; spikeW: number; spikeTurn: number; spikeCa: number;
  /** Woven mesh: the distance between its orders, and the degrees to its second layer. */
  spikeGap: number; spikeTwist: number;
  /** The second layer's own light, length, dispersion and order distance. */
  twistK: number; twistLen: number; twistCa: number; twistGap: number;
  /** The diffusion filter. */
  mist: number;
  /** Dirt that every highlight lights: its amount, scale, reach, blur and contrast. */
  smudge: number; dirtScale: number; dirtArea: number; dirtSoft: number; dirtCut: number;
};
/** The keys that one light may hold for itself. The rest belong to the glass. */
export const FLARE_KEYS = [
  'flare', 'star', 'spikes', 'spikeLen', 'spikeW', 'spikeTurn', 'spikeCa', 'spikeGap', 'spikeTwist', 'twistK', 'twistLen', 'twistCa', 'twistGap',
  'streak', 'streakLen', 'streakW', 'streakTint', 'streakEcho', 'warmth', 'veil', 'ghost', 'ghostSize', 'ghostOval', 'ghostGap', 'ghostCa', 'ghostBack', 'ring', 'wash', 'size',
] as const satisfies readonly (keyof LensLook)[];
export type FlareLook = Pick<LensLook, (typeof FLARE_KEYS)[number]>;
export const LENS_OFF: Readonly<LensLook> = {
  lens: 0, lensK: 1, stop: 0, blades: 0, bend: 0, vig: 0, swirl: 0,
  flare: 0, veil: 0, streak: 0, ring: 0, ghost: 0, wash: 0, size: 1, streakLen: 1, streakW: 1, streakTint: 1, warmth: 0,
  coat: 1, coatNm: 0, coatVar: 60, coatSat: 1, ghostSize: 1, ghostGap: 1, ghostCa: 0, ghostBack: 1, streakEcho: 0, ghostOval: 1,
  star: 0, spikes: 0, spikeLen: 1, spikeW: 1, spikeTurn: 0, spikeCa: 1, spikeGap: 1, spikeTwist: 1.2, twistK: 1, twistLen: 1, twistCa: 1, twistGap: 1,
  mist: 0, smudge: 0, dirtScale: 1, dirtArea: 1, dirtSoft: 0, dirtCut: 1,
};
/** The lenses, as lens.ts lists them from 1. */
export const LENS_NAMES = ['None', 'Biotar', 'Petzval', 'Triplet', 'Planar', 'Anamorphic', 'Fisheye'] as const;
/** Anamorphic glass supplies its own reflections under the cinema streak. */
export const formulaGhosts = (v: Pick<LensLook, 'flare' | 'lens'>) =>
  v.flare === 2 || v.flare === 3 && LENS_NAMES[Math.round(v.lens)] !== 'Anamorphic';
export const FLARE_NAMES = ['Highlights', 'Key light', 'Spherical', 'Anamorphic', 'Moiré'] as const;
export const COAT_NAMES = ['None', 'Single', 'Multi'] as const;
/** What gives a highlight its spikes; the first one takes the aperture's blades. */
export const SPIKE_NAMES = ['Aperture', 'Cross-screen 4', 'Cross-screen 6', 'Cross-screen 8', 'Mirror spider', 'Hexagonal mirror', 'Woven mesh'] as const;

/** The range of each value, low then high. */
export const LENS_RANGE: Readonly<Record<keyof LensLook, readonly [number, number]>> = {
  lens: [0, LENS_NAMES.length - 1], lensK: [0, 3], stop: [0, 7], blades: [0, 12], bend: [-1, 1], vig: [0, 1], swirl: [0, 1],
  flare: [0, FLARE_NAMES.length - 1], veil: [0, 3], streak: [0, 2], ring: [0, 1], ghost: [0, 2], wash: [0, 3], size: [0.1, 3],
  streakLen: [0.2, 4], streakW: [0.3, 4], streakTint: [0, 1], warmth: [-1, 1],
  streakEcho: [0, 1], ghostOval: [0.5, 3],
  coat: [0, COAT_NAMES.length - 1], coatNm: [0, 600], coatVar: [0, 300], coatSat: [0, 1],
  ghostSize: [0.2, 3], ghostGap: [0, 2.5], ghostCa: [0, 1], ghostBack: [0, 1],
  star: [0, 2], spikes: [0, SPIKE_NAMES.length - 1], spikeLen: [0.2, 3], spikeW: [0.3, 6], spikeTurn: [-90, 90], spikeCa: [0, 1], spikeGap: [0.2, 3], spikeTwist: [-45, 45], twistK: [0, 2], twistLen: [0.2, 3], twistCa: [0, 1], twistGap: [0.2, 3],
  mist: [0, 1], smudge: [0, 1], dirtScale: [0.5, 3], dirtArea: [0.25, 3], dirtSoft: [0, 1], dirtCut: [0.4, 3],
};
/** Star Chart's finish gives the lens two amounts, each 1 at its look. The range is FINISH_RANGE's. */
export const LENS_FINISH = { split: 1, dirt: 1 } as const;
const AMOUNT = [0, 4] as const;

/** Fills the missing values from LENS_OFF and clamps each to its range. */
export function lensLook(o: Partial<LensLook> = {}): LensLook {
  const out = { ...LENS_OFF };
  for (const k of Object.keys(out) as (keyof LensLook)[]) {
    const [lo, hi] = LENS_RANGE[k], x = o[k];
    if (Number.isFinite(x)) out[k] = Math.min(hi, Math.max(lo, x as number));
  }
  for (const k of ['lens', 'flare', 'coat', 'blades', 'spikes'] as const) out[k] = Math.round(out[k]);
  return out;
}
/** True when a lens knob changes the picture: only then do the lens files load. */
export const lensOn = (v: LensLook) => v.lens > 0 && v.lensK > 0 || v.bend !== 0 || v.vig > 0 || v.swirl > 0
  || v.veil > 0 || v.streak > 0 || v.ghost > 0 || v.flare > 0 && (v.ring > 0 || v.wash > 0) || v.star > 0 || v.mist > 0 || v.smudge > 0;

/** True for a knob that does nothing at these values, so a panel can hide it. */
export function lensIdle(k: string, v: Record<string, number>): boolean {
  const glass = v.lens > 0, named = v.flare > 0, formula = formulaGhosts({ flare: v.flare, lens: v.lens }), ghosts = v.ghost > 0;
  const rays = v.star > 0, cloth = rays && (v.flare === 4 || v.spikes === 6), blades = rays && !cloth && !v.spikes;
  switch (k) {
    case 'lensK': return !glass;
    // With no lens, aperture, coating and blades shape only the light in the glass.
    case 'stop': return !(glass || v.ghost > 0 && !formula || blades);
    case 'blades': return !(glass || v.ghost > 0 || blades);
    case 'coat': return !(ghosts || v.veil > 0);
    case 'coatNm': return formula || !ghosts || !(v.coat > 0);
    case 'coatVar': case 'coatSat': return lensIdle('coatNm', v) || !(v.coatNm > 0);
    case 'ghostSize': case 'ghostGap': case 'ghostCa': case 'ghostBack': return !ghosts;
    case 'ring': case 'wash': return !named;
    // Anamorphic sizes its core alone.
    case 'size': return !named || !(v.veil > 0 || v.ring > 0 || v.wash > 0 || v.flare === 2 && (v.streak > 0 || v.ghost > 0));
    case 'warmth': return v.flare !== 3 || !(v.streak > 0 || formula && ghosts);
    case 'streakEcho': return v.flare !== 3 || !(v.streak > 0);
    case 'ghostOval': return v.flare !== 3 || !ghosts;
    case 'streakLen': case 'streakTint': return !(v.streak > 0);
    // A highlight draws its own width.
    case 'streakW': return !named || !(v.streak > 0);
    // Moiré is woven mesh by definition.
    case 'spikes': return !rays || v.flare === 4;
    case 'spikeLen': case 'spikeTurn': case 'spikeCa': return !rays;
    case 'spikeW': return !rays || !named;
    case 'spikeGap': case 'twistK': return !cloth;
    case 'spikeTwist': case 'twistLen': case 'twistCa': case 'twistGap': return !cloth || !(v.twistK > 0);
    case 'dirtScale': case 'dirtArea': case 'dirtSoft': case 'dirtCut': return !(v.smudge > 0);
    default: return false;
  }
}

const D = { ...LENS_OFF, ...LENS_FINISH };
const r = (k: keyof LensLook) => [LENS_RANGE[k][0], LENS_RANGE[k][1]] as const;
/** Lens's front: both backends take these keys. The rows follow the light through the glass. */
export const LENS_FX = {
  id: 'lens', role: 'part', needs: ['film'],
  takes: { key: "lensLights().put('key', at, o)", keyColour: 'o.col', keyLevel: 'o.k', sunShare: 'o.k' },
  group: 'Lens',
  defaults: D,
  neutral: { split: 0, dirt: 0 },
  // Film held these two before Lens had a front.
  was: { split: 'film', dirt: 'film' },
  units: { lensK: [1, '×', 2], size: [1, '×', 2], streakLen: [1, '×', 2], streakW: [1, '×', 2], streakTint: [100, ' %', 0], ghostSize: [1, '×', 2], ghostGap: [1, '×', 2], ghostCa: [100, ' %', 0], ghostBack: [100, ' %', 0], coatVar: [1, ' nm', 0], coatSat: [100, ' %', 0], spikeLen: [1, '×', 2], spikeTurn: [1, '°', 0], spikeCa: [100, ' %', 0], spikeTwist: [1, '°', 1], spikeW: [1, '×', 2], spikeGap: [1, '×', 2], twistLen: [1, '×', 2], twistGap: [1, '×', 2], twistCa: [100, ' %', 0], dirtScale: [1, '×', 2], dirtArea: [1, '×', 2] },
  rows: [
    ['lens', 'Lens', ...r('lens'), 1, D.lens, 'A lens ray-traced from its patent. None is rectilinear and free of aberrations.'],
    ['lensK', 'Aberrations', ...r('lensK'), 0.05, D.lensK, 'Scales distortion, vignetting, lateral colour and astigmatism. 0 keeps the reflections.'],
    ['stop', 'Aperture', ...r('stop'), 0.5, D.stop, 'Stops closed from wide open. Less vignetting and smaller ghosts; stronger diffraction spikes.'],
    ['blades', 'Aperture blades', ...r('blades'), 1, D.blades, 'Blade count: ghost shape and number of diffraction spikes. Under 3 uses the lens\u2019s own.'],
    ['bend', 'Distortion', ...r('bend'), 0.01, D.bend, 'Positive is barrel, negative is pincushion.'],
    ['vig', 'Vignetting', ...r('vig'), 0.01, D.vig, 'Corner falloff, added to the lens\u2019s own.'],
    ['swirl', 'Astigmatism', ...r('swirl'), 0.01, D.swirl, 'Tangential blur toward the corners: swirl. Added to the lens\u2019s own.'],
    ['split', 'Lateral colour', ...AMOUNT, 0.01, D.split, 'Lateral chromatic aberration: red and blue separate toward the frame edge. 1 is Star Chart\u2019s.'],
    ['flare', 'Flare type', ...r('flare'), 1, D.flare, 'What flares, and by which model.'],
    ['star', 'Diffraction spikes', ...r('star'), 0.01, D.star, 'Starburst round the source: light that bends at a straight edge in its path.'],
    ['spikes', 'Spike source', ...r('spikes'), 1, D.spikes, 'The edges that diffract the light into spikes.'],
    ['spikeLen', 'Spike length', ...r('spikeLen'), 0.05, D.spikeLen, '1 is the source\u2019s own.'],
    ['spikeW', 'Spike width', ...r('spikeW'), 0.05, D.spikeW, 'Width of one spike at the source.'],
    ['spikeTurn', 'Spike rotation', ...r('spikeTurn'), 1, D.spikeTurn, 'In degrees.'],
    ['spikeCa', 'Spike dispersion', ...r('spikeCa'), 0.01, D.spikeCa, 'Spectral separation along the spike: red diffracts further than blue.'],
    ['spikeGap', 'Order spacing', ...r('spikeGap'), 0.05, D.spikeGap, 'Distance between diffraction orders. A finer mesh spreads them further.'],
    ['twistK', 'Second layer', ...r('twistK'), 0.01, D.twistK, 'Intensity of the second mesh layer\u2019s cross.'],
    ['spikeTwist', 'Layer twist', ...r('spikeTwist'), 0.1, D.spikeTwist, 'Angle of the second layer to the first, in degrees.'],
    ['twistLen', 'Layer length', ...r('twistLen'), 0.05, D.twistLen, 'Spike length of the second layer.'],
    ['twistCa', 'Layer dispersion', ...r('twistCa'), 0.01, D.twistCa, 'Spectral separation of the second layer.'],
    ['twistGap', 'Layer order spacing', ...r('twistGap'), 0.05, D.twistGap, 'Distance between the second layer\u2019s diffraction orders.'],
    ['streak', 'Streak', ...r('streak'), 0.01, D.streak, 'Horizontal flare through the source.'],
    ['streakLen', 'Streak length', ...r('streakLen'), 0.05, D.streakLen, '1 is the flare type\u2019s own.'],
    ['streakW', 'Streak width', ...r('streakW'), 0.05, D.streakW, '1 is the flare type\u2019s own.'],
    ['streakTint', 'Anamorphic tint', ...r('streakTint'), 0.01, D.streakTint, 'Tints the streak from the light\u2019s colour to anamorphic blue.'],
    ['streakEcho', 'Streak echoes', ...r('streakEcho'), 0.01, D.streakEcho, 'Two fainter reflections above and below the main streak.'],
    ['warmth', 'Temperature', ...r('warmth'), 0.01, D.warmth, 'Positive warms the streak to orange. Negative pulls it to cream. Also tints formula reflections.'],
    ['veil', 'Veiling glare', ...r('veil'), 0.01, D.veil, 'Scattered light round the source. Anamorphic draws it as a bright core.'],
    ['ghost', 'Ghosting', ...r('ghost'), 0.01, D.ghost, 'Internal reflections between lens surfaces.'],
    ['ghostSize', 'Ghost size', ...r('ghostSize'), 0.05, D.ghostSize, 'Scale of each ghost.'],
    ['ghostOval', 'Ghost aspect', ...r('ghostOval'), 0.05, D.ghostOval, 'Height relative to width. At 1 the reflections are round.'],
    ['ghostGap', 'Ghost spacing', ...r('ghostGap'), 0.05, D.ghostGap, 'Distance of the ghosts from the source along the line through the frame centre.'],
    ['ghostCa', 'Ghost dispersion', ...r('ghostCa'), 0.01, D.ghostCa, 'Spectral separation of the ghosts along that line.'],
    ['ghostBack', 'Rear ghosts', ...r('ghostBack'), 0.05, D.ghostBack, 'Intensity of the ghosts beyond the source, away from the frame centre.'],
    ['coat', 'Coating', ...r('coat'), 1, D.coat, 'Anti-reflection coating of the elements. Sets ghost intensity and veiling glare.'],
    ['coatNm', 'Coating thickness', ...r('coatNm'), 5, D.coatNm, 'Thickness of the coating layer. It sets the colour of the reflections. 0 uses the lens colours.'],
    ['coatVar', 'Thickness spread', ...r('coatVar'), 5, D.coatVar, 'Variation of the thickness from surface to surface, in nm.'],
    ['coatSat', 'Coating saturation', ...r('coatSat'), 0.01, D.coatSat, 'Saturation of the interference colours.'],
    ['ring', 'Spectral ring', ...r('ring'), 0.01, D.ring, 'Circular rainbow round the source, red outside.'],
    ['wash', 'Frame wash', ...r('wash'), 0.01, D.wash, 'Wide glow that lifts the whole frame, as in a big blast.'],
    ['size', 'Flare size', ...r('size'), 0.01, D.size, 'Scale of the veiling glare, the spectral ring and the frame wash. Spherical scales as a whole.'],
    ['mist', 'Diffusion filter', ...r('mist'), 0.01, D.mist, 'Highlight bloom and lifted blacks.'],
    ['smudge', 'Lens dirt', ...r('smudge'), 0.01, D.smudge, 'Smudges and dust on the front element, lit by every highlight in the frame.'],
    ['dirtScale', 'Dirt scale', ...r('dirtScale'), 0.05, D.dirtScale, 'Size of the marks.'],
    ['dirtArea', 'Dirt radius', ...r('dirtArea'), 0.05, D.dirtArea, 'Radius round a highlight in which the dirt shows.'],
    ['dirtSoft', 'Dirt blur', ...r('dirtSoft'), 0.01, D.dirtSoft, 'Defocus of the marks.'],
    ['dirtCut', 'Dirt contrast', ...r('dirtCut'), 0.05, D.dirtCut, 'Contrast of the marks: high leaves only the densest.'],
    ['dirt', 'Dirt, key light', ...AMOUNT, 0.01, D.dirt, 'Smudges lit only by the light the toy names. 1 is Star Chart\u2019s.'],
  ],
  sections: [
    ['Lens flare', [
      'flare', 'star', 'spikes', 'spikeLen', 'spikeW', 'spikeTurn', 'spikeCa', 'spikeGap', 'twistK', 'spikeTwist', 'twistLen', 'twistCa', 'twistGap',
      'streak', 'streakLen', 'streakW', 'streakTint', 'streakEcho', 'warmth', 'veil', 'ghost', 'ghostSize', 'ghostOval', 'ghostGap', 'ghostCa', 'ghostBack', 'coat', 'coatNm', 'coatVar', 'coatSat', 'ring', 'wash', 'size',
    ]],
    ['Glass', ['lens', 'lensK', 'stop', 'blades', 'bend', 'vig', 'swirl', 'split']],
    ['Diffusion and dirt', ['mist', 'smudge', 'dirtScale', 'dirtArea', 'dirtSoft', 'dirtCut', 'dirt']],
  ],
  // Each amount stays in view; its own settings stand under it.
  parts: {
    star: ['spikes', 'spikeLen', 'spikeW', 'spikeTurn', 'spikeCa', 'spikeGap', 'twistK', 'spikeTwist', 'twistLen', 'twistCa', 'twistGap'],
    streak: ['streakLen', 'streakW', 'streakTint', 'streakEcho', 'warmth'],
    ghost: ['ghostSize', 'ghostOval', 'ghostGap', 'ghostCa', 'ghostBack'],
    coat: ['coatNm', 'coatVar', 'coatSat'],
    smudge: ['dirtScale', 'dirtArea', 'dirtSoft', 'dirtCut'],
    lens: ['lensK', 'stop', 'blades'],
  },
  names: { lens: LENS_NAMES, flare: FLARE_NAMES, coat: COAT_NAMES, spikes: SPIKE_NAMES },
  nameTips: {
    flare: ['Every highlight flares through the traced lens.', 'Only the lights the toy names flare through the traced lens.', 'A veil, a cool streak and orange ghosts at those lights.', 'A bright core and a long streak at those lights.', 'Woven mesh spikes at those lights, a cross for each layer.'],
    coat: ['Bare glass: the strongest reflections.', 'One layer: weaker reflections.', 'Many layers: the faintest reflections.'],
    spikes: ['The aperture\u2019s blades. An odd count gives two spikes a blade.', 'Filter with two sets of grooves: 4 points.', 'Filter with three sets of grooves: 6 points.', 'Filter with four sets of grooves: 8 points.', 'The vanes of a reflecting telescope: 4 points.', 'Segmented hexagonal mirror: 6 long points and 2 short.', 'Two layers of sheer cloth: a cross for each, in spectral orders.'],
  },
  backends: { webgl2: 'film-gl.js', webgpu: 'film-tsl.js' },
} satisfies FxSpec;
