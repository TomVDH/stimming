// Lens styles: the flares of the Lens card, by name.
// No renderer. A toy names one for each of its lights (lenslights.ts).
// A style sets every flare part and the camera glass.
//
// Use:
//   lensStyle('coated-prime').values   // a FlareLook: every key in FLARE_KEYS
//   lensStyle('coated-prime').glass    // the lens, its aperture and its coating
import { FLARE_KEYS, LENS_NAMES, LENS_OFF, SPIKE_NAMES, type FlareLook, type LensLook } from './lens-fx.js';

/** The keys that a style sets on the lens. */
export const GLASS_KEYS = ['lens', 'lensK', 'stop', 'blades', 'coat', 'coatNm', 'coatVar', 'coatSat'] as const satisfies readonly (keyof LensLook)[];
export type GlassLook = Pick<LensLook, (typeof GLASS_KEYS)[number]>;
export type LensStyle = { name: string; tip: string; values: FlareLook; glass: GlassLook };

const plain = Object.fromEntries(FLARE_KEYS.map(k => [k, LENS_OFF[k]])) as FlareLook;
const clear = Object.fromEntries(GLASS_KEYS.map(k => [k, LENS_OFF[k]])) as GlassLook;
/** No lens, as in the toys' formula flares. */
export const BARE: GlassLook = { ...clear, coatNm: 350 };
/** A style from its changes: the rest is off. */
export const flareStyle = (name: string, tip: string, patch: Partial<FlareLook>): LensStyle => ({ name, tip, values: { ...plain, flare: 1, ...patch }, glass: BARE });
const style = flareStyle;
/** Woven mesh: Moire veils' two layers. */
export const MESH = { spikes: 6, spikeTwist: 1.2, twistK: 1 } as const;
const mesh = MESH;
const profile = (name: string, tip: string, lens: (typeof LENS_NAMES)[number], optics: Partial<GlassLook>, flare: Partial<FlareLook>): LensStyle => ({
  ...style(name, `${tip} Loads ${lens} glass, aperture and coating.`, flare),
  glass: { ...clear, lens: LENS_NAMES.indexOf(lens), ...optics },
});

/** The named styles, by group. */
export const GROUPS: Readonly<Record<string, readonly LensStyle[]>> = {
  'Glass': [
    profile('Clean prime', 'Faint, compact reflections with little shadow lift.', 'Planar',
      { lensK: 0.2, coat: 2, stop: 1.5 }, { ghost: 0.55, ghostSize: 0.65, ghostCa: 0.15, veil: 0.14 }),
    profile('Coated prime', 'A trail of cool reflections from a single coating.', 'Planar',
      { lensK: 0.35, coatNm: 350, coatVar: 60, stop: 0.5 }, { ghost: 1.25, ghostSize: 0.95, ghostGap: 1.35, ghostCa: 0.8, veil: 0.23 }),
    profile('Vintage glass', 'Wide open, with overlapping reflections and soft corners.', 'Biotar',
      { lensK: 0.55, coatNm: 355, coatVar: 120 }, { ghost: 1.65, ghostSize: 1.45, ghostGap: 0.8, ghostCa: 0.75, veil: 0.54, size: 1.45 }),
    profile('Backlight', 'Bare glass spreads the light into the shadows.', 'Petzval',
      { lensK: 0.45, coat: 0 }, { ghost: 0.12, ghostSize: 1.7, ghostCa: 0.35, veil: 1.13, size: 2.2 }),
    profile('Stopped down', 'Six rays and small hexagonal reflections, three stops down.', 'Triplet',
      { lensK: 0.6, stop: 3 }, { ghost: 1.6, ghostSize: 1.05, ghostGap: 1.5, ghostCa: 0.55, veil: 0.18, star: 1.1, spikeW: 0.65, spikeLen: 0.67 }),
  ],
  'Rays': [
    profile('Sunstar', 'Long, clean rays from the aperture. Almost no scattered light.', 'Planar',
      { lensK: 0.2, coatNm: 350, stop: 2 }, { star: 1.7, spikeLen: 1.21, spikeW: 0.55, spikeCa: 0.28, spikeTurn: 15, veil: 0.18, ghost: 0.23, ghostSize: 0.45 }),
    profile('Cross 4', 'Two sets of filter grooves split the light into four rays.', 'Planar',
      { lensK: 0.2, coatNm: 350 }, { spikes: 1, star: 1.4, spikeTurn: 26, spikeLen: 1.35, veil: 0.25 }),
    profile('Silk', 'Two nearly aligned layers of fine mesh soften the cross.', 'Biotar',
      { lensK: 0.25, coatNm: 350 }, { ...mesh, star: 1.05, spikeTurn: 35, spikeW: 2.2, spikeLen: 0.85, veil: 0.7, twistK: 0.6, twistGap: 1.16 }),
    profile('Double weave', 'Two bright diffraction crosses turned apart. Each has a different spacing.', 'Planar',
      { lensK: 0.2, coatNm: 350 }, { ...mesh, star: 1.7, spikeTurn: 16, spikeGap: 1.5, spikeTwist: 31, twistGap: 0.74, twistK: 1.2, twistLen: 0.69, veil: 0.23 }),
    profile('Prism', 'A spectrum ring and six bright rays from a segmented mirror.', 'Planar',
      { lensK: 0.2, coatNm: 350 }, { star: 1.55, spikes: 5, spikeLen: 1.35, veil: 0.38, ring: 1, size: 0.66, ghost: 1.25, ghostGap: 1.8, ghostCa: 1, ghostSize: 0.52 }),
  ],
  'Cinema': [
    profile('Subtle scope', 'A fine line in the colour of the light.', 'Anamorphic',
      { lensK: 0.25, coat: 2, stop: 1 }, { flare: 3, veil: 0.28, streak: 0.16, streakW: 0.7, streakLen: 1.55, streakTint: 0, ghost: 0.55, ghostOval: 1.6, ghostSize: 0.8, ghostCa: 0.25 }),
    profile('Amber scope', 'A soft amber line with tall, warm reflections.', 'Anamorphic',
      { lensK: 0.45, coatNm: 255, coatVar: 20 }, { flare: 3, veil: 0.42, streak: 0.3, streakW: 1.15, streakLen: 2.4, streakTint: 0, warmth: 0.95, ghost: 1.45, ghostOval: 2.1, ghostSize: 1.5, ghostGap: 1.35, ghostCa: 0.6 }),
    profile('Blue scope', 'A long blue line with two faint parallel echoes.', 'Anamorphic',
      { lensK: 0.35, coatNm: 350, coatVar: 15 }, { flare: 3, veil: 0.36, streak: 0.45, streakW: 0.5, streakLen: 3, streakEcho: 0.28, ghost: 1.25, ghostSize: 1.5, ghostGap: 1.35, ghostOval: 2.15, ghostCa: 0.75 }),
    profile('Silver screen', 'Cream highlights, a short streak and a trail of pastel reflections.', 'Anamorphic',
      { lensK: 0.35, coatNm: 480, coatVar: 160, coatSat: 0.6 }, { flare: 3, veil: 0.75, streak: 0.28, streakW: 0.65, streakTint: 0.18, warmth: -0.9, ghost: 1.3, ghostGap: 1.35, ghostOval: 1.9, ghostSize: 1.4, ghostCa: 0.72, star: 0.65, spikes: 1, spikeTurn: 30 }),
  ],
};
/** One plain style for each spike source, None first. */
export const RAYS: readonly LensStyle[] = ['None', ...SPIKE_NAMES].map((name, i) => style(name, '', { star: i ? 1 : 0, spikes: Math.max(0, i - 1) }));

/** Every named style by its id: the name in lower case, with dashes. */
export const LENS_STYLES: Readonly<Record<string, LensStyle>> = Object.fromEntries(
  Object.values(GROUPS).flat().map(s => [s.name.toLowerCase().replace(/ /g, '-'), s]));
/** One style. An unknown id is an error, so a typing slip shows at once. */
export function lensStyle(id: string): LensStyle {
  const s = LENS_STYLES[id];
  if (!s) throw new Error(`No lens style "${id}"`);
  return s;
}
