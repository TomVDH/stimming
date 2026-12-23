// Lens styles: the flares of the Lens card, by name.
// No renderer. A toy names one for each of its lights (lenslights.ts).
// A style sets every flare part. Only optical profiles change the glass.
//
// Use:
//   lensStyle('coated-prime').values   // a FlareLook: every key in FLARE_KEYS
//   lensStyle('coated-prime').glass    // the lens, its aperture and its coating
import { FLARE_KEYS, LENS_NAMES, LENS_OFF, SPIKE_NAMES, type FlareLook, type LensLook } from './lens-fx.js';

/** The keys that an optical profile sets on the lens. */
export const GLASS_KEYS = ['lens', 'lensK', 'stop', 'blades', 'coat', 'coatNm', 'coatVar', 'coatSat'] as const satisfies readonly (keyof LensLook)[];
export type GlassLook = Pick<LensLook, (typeof GLASS_KEYS)[number]>;
export type LensStyle = { name: string; tip: string; values: FlareLook; glass?: GlassLook };

const plain = Object.fromEntries(FLARE_KEYS.map(k => [k, LENS_OFF[k]])) as FlareLook;
const clear = Object.fromEntries(GLASS_KEYS.map(k => [k, LENS_OFF[k]])) as GlassLook;
/** A style from its changes: the rest is off. */
export const flareStyle = (name: string, tip: string, patch: Partial<FlareLook>): LensStyle => ({ name, tip, values: { ...plain, flare: 1, ...patch } });
const style = flareStyle;
const cinema = (name: string, tip: string, patch: Partial<FlareLook>) => style(name, tip, { flare: 3, ghostBack: 0, ...patch });
/** Woven mesh: Moire veils' two layers. */
export const MESH = { spikes: 6, spikeTwist: 1.2, twistK: 1 } as const;
const mesh = MESH;
const profile = (name: string, tip: string, lens: (typeof LENS_NAMES)[number], optics: Partial<GlassLook>, flare: Partial<FlareLook>): LensStyle => ({
  ...style(name, `${tip} Loads ${lens} glass, aperture and coating.`, flare),
  glass: { ...clear, lens: LENS_NAMES.indexOf(lens), ...optics },
});

export const PROFILES: readonly LensStyle[] = [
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
  profile('Subtle scope', 'A fine line in the colour of the light.', 'Anamorphic',
    { lensK: 0.25, coat: 2, stop: 1 }, { flare: 3, veil: 0.28, streak: 0.16, streakW: 0.7, streakLen: 1.55, streakTint: 0, ghost: 0.55, ghostOval: 1.6, ghostSize: 0.8, ghostCa: 0.25 }),
  profile('Amber scope', 'A soft amber line with tall, warm reflections.', 'Anamorphic',
    { lensK: 0.45, coatNm: 255, coatVar: 20 }, { flare: 3, veil: 0.42, streak: 0.3, streakW: 1.15, streakLen: 2.4, streakTint: 0, warmth: 0.95, ghost: 1.45, ghostOval: 2.1, ghostSize: 1.5, ghostGap: 1.35, ghostCa: 0.6 }),
  profile('Blue scope', 'A long blue line with two faint parallel echoes.', 'Anamorphic',
    { lensK: 0.35, coatNm: 350, coatVar: 15 }, { flare: 3, veil: 0.36, streak: 0.45, streakW: 0.5, streakLen: 3, streakEcho: 0.28, ghost: 1.25, ghostSize: 1.5, ghostGap: 1.35, ghostOval: 2.15, ghostCa: 0.75 }),
];
export const ORIGINALS: Readonly<Record<string, readonly LensStyle[]>> = {
  'Photographic glass': [
    style('Terrace', 'Six fine rays, a pale blue line and small coated reflections.', { star: 1, veil: 0.48, streak: 0.18, streakTint: 0.9, ghost: 1, ghostSize: 0.7, ghostGap: 1.5, ghostCa: 0.6, ghostBack: 0.65 }),
    style('Sunstar', 'Long, clean rays from the aperture. Almost no scattered light.', { star: 1.7, spikeLen: 1.65, spikeW: 0.55, spikeCa: 0.28, spikeTurn: 15, veil: 0.18, ghost: 0.23, ghostSize: 0.45 }),
    style('Old prime', 'A warm wash with large, widely spaced reflections.', { flare: 2, veil: 0.72, size: 0.93, ghost: 0.94, ghostGap: 1.24, ghostSize: 1.38, ghostCa: 0.18 }),
    style('Soft focus', 'A broad pool of light with a short, soft star at its centre.', { star: 0.65, spikeW: 5, spikeLen: 0.44, veil: 1.7, size: 1.6, ghost: 0.3, ghostSize: 1.8 }),
  ],
  'Cinema anamorphic': [
    cinema('Cobalt', 'A thin blue line with two faint parallel reflections.', { veil: 0.44, streak: 0.7, streakLen: 3.15, streakW: 0.45, streakEcho: 0.35, ghost: 0.24, ghostSize: 0.55, ghostOval: 2 }),
    cinema('Tungsten', 'An amber streak with a thick core and tall oval ghosts.', { veil: 0.95, streak: 0.46, streakW: 1.45, streakLen: 1.85, streakTint: 0, warmth: 0.98, ghost: 0.66, ghostOval: 2.4, ghostSize: 0.7 }),
    cinema('Triplet', 'Three separated lines with a cool outer glow.', { veil: 0.22, streak: 0.55, streakW: 0.34, streakLen: 3.8, streakEcho: 1, streakTint: 0.62, warmth: -0.65 }),
    cinema('Silver screen', 'Cream highlights, a short streak and a trail of pastel reflections.', { veil: 0.75, streak: 0.28, streakW: 0.65, streakTint: 0.18, warmth: -0.9, ghost: 0.86, ghostOval: 1.55, ghostSize: 0.8, ghostCa: 0.72, star: 0.65, spikes: 1, spikeTurn: 30 }),
  ],
  'Optical filters': [
    style('Cross 4', 'Two sets of filter grooves split the light into four rays.', { spikes: 1, star: 1.4, spikeTurn: 26, spikeLen: 1.35, veil: 0.25 }),
    style('Snow 6', 'Six long coloured rays with small internal reflections.', { spikes: 2, star: 1.7, spikeLen: 1.5, spikeTurn: 10, veil: 0.32, ghost: 0.64, ghostSize: 0.5 }),
    style('Star 8', 'Eight points, slightly rotated, with a narrow glow.', { spikes: 3, star: 1.55, spikeCa: 0.55, spikeTurn: 12, veil: 0.6, size: 0.65 }),
    style('Silk', 'Two nearly aligned layers of fine mesh soften the cross.', { ...mesh, star: 1.05, spikeTurn: 35, spikeW: 2.2, spikeLen: 0.85, veil: 0.7, twistK: 0.6, twistGap: 1.16 }),
  ],
  'Expressive effects': [
    style('Prism', 'A spectrum ring and six bright rays from a segmented mirror.', { star: 1.55, spikes: 5, spikeLen: 1.35, veil: 0.38, ring: 1, size: 0.66, ghost: 1.25, ghostGap: 1.8, ghostCa: 1, ghostSize: 0.52 }),
    style('Double weave', 'Two bright diffraction crosses turned apart. Each has a different spacing.', { ...mesh, star: 1.7, spikeTurn: 16, spikeGap: 1.5, spikeTwist: 31, twistGap: 0.74, twistK: 1.2, twistLen: 0.69, veil: 0.23 }),
    cinema('Afterimage', 'Squashed rainbow reflections and a small ring around the source.', { ghost: 1.25, ghostSize: 1.2, ghostGap: 1.45, ghostBack: 0.8, ghostOval: 0.52, ghostCa: 1, ring: 0.95, size: 0.34, veil: 0.72, streak: 0.15, streakLen: 2.75 }),
    cinema('Polar arc', 'An icy horizontal streak cuts through a tilted four-point star.', { star: 1.8, spikes: 4, spikeLen: 1.6, spikeTurn: 45, streak: 0.6, streakLen: 3, streakW: 0.4, streakEcho: 0.55, ring: 0.7, size: 1.12, ghost: 0.56, ghostOval: 2.8, ghostSize: 0.45 }),
  ],
};
/** One plain style for each spike source, None first. */
export const RAYS: readonly LensStyle[] = ['None', ...SPIKE_NAMES].map((name, i) => style(name, '', { star: i ? 1 : 0, spikes: Math.max(0, i - 1) }));

/** Every named style by its id: the name in lower case, with dashes. */
export const LENS_STYLES: Readonly<Record<string, LensStyle>> = Object.fromEntries(
  [...PROFILES, ...Object.values(ORIGINALS).flat()].map(s => [s.name.toLowerCase().replace(/ /g, '-'), s]));
/** One style. An unknown id is an error, so a typing slip shows at once. */
export function lensStyle(id: string): LensStyle {
  const s = LENS_STYLES[id];
  if (!s) throw new Error(`No lens style "${id}"`);
  return s;
}
