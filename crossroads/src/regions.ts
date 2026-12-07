// The regional lights: one spec per region, data only.
// Units are metres. Lens radius r: 0.1 for 200 mm, 0.15 for 300 mm.
import type { Glyph, Pattern } from './lens.ts';
import type { LampId, Region } from './signal.ts';

export interface Section { lamp: LampId; r: number; glyph?: Glyph }
// One head: its centre in the rig, its sections top to bottom or left to right.
export interface HeadSpec { x: number; y: number; sections: Section[]; horizontal?: boolean }
// Margin: across the head, then along it.
export interface Plate { color: number; border: number; borderW: number; margin: [number, number]; corner: number }
// Bands run from bandFrom to bandTo; a foot colour below, the pole colour above.
export interface Pole { color: number; metal: number; bands?: [number, number]; band?: number; bandFrom?: number; bandTo?: number; foot?: number }

export interface Spec {
  id: Region;
  name: string;
  about: string;
  // Side of a pole, the end of a mast arm, or under a span wire.
  mount: 'side' | 'arm' | 'span';
  heads: HeadSpec[];
  // Filament lamps with reflectors, or LED boards.
  source: 'bulb' | 'led';
  pattern: Pattern;
  // One box per section, or one slim flat case per head.
  body: 'box' | 'slim';
  housing: number;
  rough: number;
  depth: number;
  visor: 'hood' | 'tunnel' | 'cut' | 'none';
  visorLen: number;
  plate: Plate | null;
  pole: Pole;
  // The light each lamp gives, and its glass tint when dark.
  light: Partial<Record<LampId, number>>;
  tint: Partial<Record<LampId, number>>;
  // Clear lenses: the LEDs give the colour; dark lamps look silver.
  clear?: boolean;
  // Smoked lenses: dark lamps look near black.
  smoked?: boolean;
  // A second colour for the back of the housing.
  back?: number;
  // Twin pipes clamp the head's top and bottom, as in Japan.
  bracket?: 'twin';
  // An ID plate on the pole at eye height: lines of text, plate and ink colours.
  tag?: { lines: string[]; bg: number; fg: number; w: number; h: number };
  extra?: 'countdown' | 'waitRing';
  // The countdown sits left of the first head, or right of the last.
  counter?: 'left' | 'right';
  // The countdown box size; 1 is 360 by 300 mm.
  counterScale?: number;
  // A fixed sign beside the head.
  sign?: 'greenArrow';
  // A yellow push-button box for people on foot, on the pole.
  callBox?: boolean;
}

const RED = { red: 0xff2008, ared: 0xff2008 };
const AMBER = { amber: 0xff7a00, aamber: 0xff8a00, afya: 0xff8a00 };
const GREEN = { green: 0x14ffb4, agreen: 0x14ffb4 };
const TINT_RED = { red: 0xff1a0c, ared: 0xff1a0c };
const TINT_AMBER = { amber: 0xff9208, aamber: 0xff9a10, afya: 0xff9a10 };
const TINT_GREEN = { green: 0x18ffc4, agreen: 0x18ffc4 };
// Tram aspects are white.
const WHITE = { tstop: 0xfff2dc, tprep: 0xfff2dc, tgo: 0xfff2dc };
const LIGHT = { ...RED, ...AMBER, ...GREEN, ...WHITE };
const TINT = { ...TINT_RED, ...TINT_AMBER, ...TINT_GREEN, ...WHITE };

const col = (r: number, lamps: LampId[], glyph?: Glyph): Section[] => lamps.map(lamp => ({ lamp, r, glyph }));
const RAG: LampId[] = ['red', 'amber', 'green'];

export const SPECS: Spec[] = [
  {
    id: 'be', name: 'Belgian', about: 'Flemish polder, filament lamps behind prism glass',
    mount: 'side', heads: [{ x: 0, y: 2.65, sections: col(0.1, RAG) }],
    source: 'bulb', pattern: 'prism', body: 'box', housing: 0x24282b, rough: 0.62, depth: 0.26,
    visor: 'hood', visorLen: 0.2,
    plate: { color: 0x0c0d0e, border: 0xf2b800, borderW: 0.05, margin: [0.18, 0.11], corner: 0.05 },
    pole: { color: 0xf2b800, metal: 0.15, bands: [0xf2b800, 0x121314], band: 0.3 },
    light: LIGHT, tint: TINT, tag: { lines: ['K 214'], bg: 0xe8b70e, fg: 0x1a1a1a, w: 0.1, h: 0.05 },
  },
  {
    id: 'nl', name: 'Dutch', about: 'Smoked LED lenses; a ring of dots counts down the wait',
    mount: 'side', heads: [{ x: 0, y: 2.7, sections: col(0.1, RAG) }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x181a1c, back: 0xc3c6c2, rough: 0.47, depth: 0.2,
    visor: 'cut', visorLen: 0.14,
    plate: { color: 0x17191b, border: 0xe8eae6, borderW: 0.04, margin: [0.12, 0.1], corner: 0.04 },
    pole: { color: 0xc5c7c4, metal: 0.05, bands: [0xeae8e0, 0x1a1c1e], band: 0.15, bandFrom: 0.6, bandTo: 2.1, foot: 0x1a1c1e },
    light: LIGHT, tint: TINT, smoked: true, extra: 'waitRing', tag: { lines: ['VRI 102', '02'], bg: 0xf0f0ec, fg: 0x141414, w: 0.08, h: 0.06 },
  },
  {
    id: 'uk', name: 'British', about: 'Red and amber together before green',
    mount: 'side', heads: [{ x: 0, y: 2.75, sections: col(0.1, RAG) }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x191b1d, rough: 0.45, depth: 0.2,
    visor: 'cut', visorLen: 0.16,
    plate: { color: 0x0c0d0e, border: 0xf4f4ee, borderW: 0.05, margin: [0.12, 0.1], corner: 0.03 },
    pole: { color: 0x4e5559, metal: 0.05 },
    light: LIGHT, tint: TINT, tag: { lines: ['J 1734', 'P3'], bg: 0xf2c400, fg: 0x111111, w: 0.09, h: 0.07 },
  },
  {
    id: 'van', name: 'Vancouver', about: 'Black heads, a fluorescent border; the green flashes for a crossing on a button',
    mount: 'arm', heads: [{ x: -2.1, y: 5.2, sections: [{ lamp: 'red', r: 0.15 }, { lamp: 'amber', r: 0.15 }, { lamp: 'green', r: 0.15 }] }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x1b1d1f, rough: 0.5, depth: 0.24,
    visor: 'tunnel', visorLen: 0.2,
    plate: { color: 0x1a1c1e, border: 0xede01e, borderW: 0.075, margin: [0.13, 0.13], corner: 0.03 },
    pole: { color: 0x9da3a8, metal: 0.7 },
    light: LIGHT, tint: TINT, clear: true,
  },
  {
    id: 'jp', name: 'Japanese', about: 'A flat LED head across the road; the go lamp is the bluest green the rules allow',
    mount: 'arm', heads: [{ x: -2.1, y: 5.3, horizontal: true, sections: [{ lamp: 'green', r: 0.125 }, { lamp: 'amber', r: 0.125 }, { lamp: 'red', r: 0.125 }] }],
    source: 'led', pattern: 'cells', body: 'slim', housing: 0xa2a4a2, rough: 0.48, depth: 0.06,
    visor: 'none', visorLen: 0, plate: null, bracket: 'twin',
    pole: { color: 0xa4a9ad, metal: 0.7 },
    // Japan's green is legally green but as blue as allowed; people call it ao.
    light: { ...LIGHT, green: 0x00d4f0 }, tint: { ...TINT, green: 0x14cfe8 }, smoked: true,
  },
  {
    id: 'tw', name: 'Taiwanese', about: 'Deep green heads; a countdown beside the red lamp',
    mount: 'arm', heads: [{ x: -2.1, y: 5.2, horizontal: true, sections: col(0.15, RAG) }],
    source: 'led', pattern: 'ledSquare', body: 'box', housing: 0x23382a, rough: 0.52, depth: 0.22,
    visor: 'cut', visorLen: 0.16, plate: null,
    pole: { color: 0x9ea4a9, metal: 0.7 },
    light: LIGHT, tint: TINT, smoked: true, extra: 'countdown',
  },
  {
    id: 'tx', name: 'Texan', about: 'Yellow heads on a span wire; a flashing yellow arrow lets the left turn go',
    mount: 'span', heads: [
      { x: -2.1, y: 5.4, sections: col(0.15, RAG) },
      { x: -2.85, y: 5.2, sections: [{ lamp: 'ared', r: 0.15, glyph: 'left' }, { lamp: 'aamber', r: 0.15, glyph: 'left' }, { lamp: 'afya', r: 0.15, glyph: 'left' }, { lamp: 'agreen', r: 0.15, glyph: 'left' }] },
    ],
    source: 'led', pattern: 'ledRings', body: 'box', housing: 0xeba700, rough: 0.4, depth: 0.24,
    visor: 'tunnel', visorLen: 0.2, plate: null,
    pole: { color: 0x9aa0a3, metal: 0.85 },
    light: LIGHT, tint: TINT,
  },
  {
    id: 'ru', name: 'Russian', about: 'A white screen; the green flashes three times; a countdown beside the head',
    mount: 'side', heads: [{ x: 0, y: 2.8, sections: col(0.15, RAG) }],
    source: 'led', pattern: 'ledHex', body: 'box', housing: 0x1a1c1e, rough: 0.55, depth: 0.22,
    visor: 'cut', visorLen: 0.18,
    plate: { color: 0xe6e7e2, border: 0x1a1c1e, borderW: 0.012, margin: [0.12, 0.12], corner: 0.04 },
    pole: { color: 0x9ba0a5, metal: 0.65 }, tag: { lines: ['№ 47'], bg: 0x9ba0a5, fg: 0xf2f2ee, w: 0.1, h: 0.05 },
    light: LIGHT, tint: TINT, extra: 'countdown',
  },
  {
    id: 'cn', name: 'Chinese', about: 'A left arrow head beside the through head; the green flashes three times; a countdown',
    mount: 'arm', heads: [
      { x: -3.25, y: 5.3, horizontal: true, sections: col(0.15, ['ared', 'aamber', 'agreen'], 'left') },
      { x: -1.95, y: 5.3, horizontal: true, sections: col(0.15, RAG) },
    ],
    source: 'led', pattern: 'ledHex', body: 'box', housing: 0x1c1e20, rough: 0.5, depth: 0.2,
    visor: 'cut', visorLen: 0.14, plate: null,
    pole: { color: 0xc4c8ca, metal: 0.1 },
    light: LIGHT, tint: TINT, smoked: true, extra: 'countdown', counter: 'right',
  },
  {
    id: 'kr', name: 'Korean', about: 'One head of four lamps across the road: red, amber, a left arrow, green',
    mount: 'arm', heads: [{ x: -2.4, y: 5.3, horizontal: true, sections: [{ lamp: 'red', r: 0.15 }, { lamp: 'amber', r: 0.15 }, { lamp: 'agreen', r: 0.15, glyph: 'left' }, { lamp: 'green', r: 0.15 }] }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x1b1d1f, rough: 0.5, depth: 0.22,
    visor: 'hood', visorLen: 0.16, plate: null,
    pole: { color: 0xa0a5a9, metal: 0.7 },
    light: LIGHT, tint: TINT, smoked: true,
  },
  {
    id: 'de', name: 'German', about: 'Red and amber for one second; a green arrow plate lets you turn right on red',
    mount: 'side', heads: [{ x: 0, y: 2.6, sections: col(0.1, RAG) }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x1e2022, rough: 0.5, depth: 0.2,
    visor: 'cut', visorLen: 0.15, plate: null,
    pole: { color: 0x9aa0a3, metal: 0.7 },
    light: LIGHT, tint: TINT, smoked: true, sign: 'greenArrow',
  },
  {
    id: 'fr', name: 'French', about: 'A small repeater at eye level shows the driver at the line',
    mount: 'side', heads: [{ x: 0, y: 2.7, sections: col(0.1, RAG) }, { x: 0, y: 1.45, sections: col(0.045, RAG) }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x1d1f21, rough: 0.55, depth: 0.2,
    visor: 'hood', visorLen: 0.15, plate: null,
    pole: { color: 0x3a4044, metal: 0.1 },
    light: LIGHT, tint: TINT,
  },
  {
    id: 'at', name: 'Austrian', about: 'The green flashes four times before amber; red and amber before green',
    mount: 'side', heads: [{ x: 0, y: 2.65, sections: col(0.1, RAG) }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x111213, rough: 0.5, depth: 0.2,
    visor: 'hood', visorLen: 0.15,
    plate: { color: 0x0c0d0e, border: 0xf2f2ee, borderW: 0.02, margin: [0.1, 0.1], corner: 0.03 },
    pole: { color: 0x383e42, metal: 0.1 },
    light: LIGHT, tint: TINT, smoked: true,
  },
  {
    id: 'ch', name: 'Swiss', about: 'Red and amber before green; tunnel visors; amber blinks at night',
    mount: 'side', heads: [{ x: 0, y: 2.7, sections: col(0.1, RAG) }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x161718, rough: 0.48, depth: 0.2,
    visor: 'tunnel', visorLen: 0.16,
    plate: { color: 0x141516, border: 0xf2c200, borderW: 0.02, margin: [0.1, 0.1], corner: 0.03 },
    pole: { color: 0x9ea3a8, metal: 0.7 },
    light: LIGHT, tint: TINT, smoked: true,
  },
  {
    id: 'ie', name: 'Irish', about: 'British in look, but red goes straight to green',
    mount: 'side', heads: [{ x: 0, y: 2.7, sections: col(0.1, RAG) }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x141414, rough: 0.48, depth: 0.2,
    visor: 'cut', visorLen: 0.15,
    plate: { color: 0x0c0d0e, border: 0xf4f4ee, borderW: 0.05, margin: [0.12, 0.1], corner: 0.03 },
    pole: { color: 0x1a1a1a, metal: 0.05 },
    light: LIGHT, tint: TINT,
  },
  {
    id: 'hk', name: 'Hong Kong', about: 'Red and amber before green; a yellow push-button box on the pole',
    mount: 'side', heads: [{ x: 0, y: 2.75, sections: col(0.1, RAG) }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x141414, rough: 0.46, depth: 0.2,
    visor: 'cut', visorLen: 0.16,
    plate: { color: 0x0c0d0e, border: 0xf4f4ee, borderW: 0.05, margin: [0.12, 0.1], corner: 0.03 },
    pole: { color: 0x8e9398, metal: 0.7 },
    light: LIGHT, tint: TINT, callBox: true,
  },
  {
    id: 'mx', name: 'Mexico City', about: 'A black head on a mast arm with a plain black board; amber blinks late at night',
    mount: 'arm', heads: [{ x: -2.1, y: 5.4, sections: col(0.15, RAG) }],
    source: 'led', pattern: 'ledSquare', body: 'box', housing: 0x141414, rough: 0.52, depth: 0.22,
    visor: 'cut', visorLen: 0.16,
    plate: { color: 0x141414, border: 0x141414, borderW: 0, margin: [0.11, 0.11], corner: 0.02 },
    pole: { color: 0x8e9398, metal: 0.7 },
    light: LIGHT, tint: TINT,
  },
  {
    id: 'on', name: 'Toronto', about: 'Yellow heads, a yellow-edged board; a flashing green opens the left turn',
    mount: 'arm', heads: [{ x: -2.1, y: 5.2, sections: col(0.15, RAG) }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0xf2a900, rough: 0.42, depth: 0.24,
    visor: 'tunnel', visorLen: 0.2,
    plate: { color: 0x141414, border: 0xffd100, borderW: 0.05, margin: [0.115, 0.115], corner: 0.03 },
    pole: { color: 0x969b9f, metal: 0.7 },
    light: LIGHT, tint: TINT,
  },
  {
    id: 'qc', name: 'Quebec', about: 'A level head shaped for colour-blind drivers: square red, diamond amber, round green, square red',
    mount: 'arm', heads: [{ x: -2.4, y: 5.3, horizontal: true, sections: [
      { lamp: 'red', r: 0.15, glyph: 'square' }, { lamp: 'amber', r: 0.15, glyph: 'diamond' }, { lamp: 'green', r: 0.15 }, { lamp: 'red', r: 0.15, glyph: 'square' },
    ] }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x141414, rough: 0.5, depth: 0.22,
    visor: 'cut', visorLen: 0.16,
    plate: { color: 0x141414, border: 0x141414, borderW: 0, margin: [0.11, 0.11], corner: 0.02 },
    pole: { color: 0x969b9f, metal: 0.7 },
    light: LIGHT, tint: TINT,
  },
  {
    id: 'is', name: 'Akureyri', about: 'An Icelandic town where the red lamps are hearts, since 2008',
    mount: 'side', heads: [{ x: 0, y: 2.7, sections: [{ lamp: 'red', r: 0.1, glyph: 'heart' }, { lamp: 'amber', r: 0.1 }, { lamp: 'green', r: 0.1 }] }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x1a1a1a, rough: 0.5, depth: 0.2,
    visor: 'hood', visorLen: 0.15, plate: null,
    pole: { color: 0x8c9296, metal: 0.6 },
    light: LIGHT, tint: TINT,
  },
  {
    id: 'au', name: 'Sydney', about: 'A right-turn arrow head beside the main head; a red arrow bans the turn',
    mount: 'arm', heads: [
      { x: -2.75, y: 5.3, sections: col(0.15, ['ared', 'aamber', 'agreen'], 'right') },
      { x: -2.0, y: 5.3, sections: col(0.15, RAG) },
    ],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x141414, rough: 0.5, depth: 0.22,
    visor: 'tunnel', visorLen: 0.18,
    plate: { color: 0x141414, border: 0xf4f4ee, borderW: 0.04, margin: [0.11, 0.11], corner: 0.03 },
    pole: { color: 0x9ea3a8, metal: 0.7 },
    light: LIGHT, tint: TINT,
  },
  {
    id: 'es', name: 'Spanish', about: 'A small repeater lower on the pole; red goes straight to green',
    mount: 'side', heads: [{ x: 0, y: 2.7, sections: col(0.1, RAG) }, { x: 0, y: 1.55, sections: col(0.05, RAG) }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x36393c, rough: 0.5, depth: 0.2,
    visor: 'cut', visorLen: 0.14,
    plate: { color: 0x141414, border: 0x141414, borderW: 0, margin: [0.09, 0.09], corner: 0.03 },
    pole: { color: 0x3e4246, metal: 0.1 },
    light: LIGHT, tint: TINT,
  },
  {
    id: 'vn', name: 'Hanoi', about: 'Rings of LED dots; a big countdown in red, then in green',
    mount: 'side', heads: [{ x: 0, y: 2.8, sections: col(0.15, RAG) }],
    source: 'led', pattern: 'ledRings', body: 'box', housing: 0x141414, rough: 0.55, depth: 0.22,
    visor: 'cut', visorLen: 0.15, plate: null,
    pole: { color: 0x969b9f, metal: 0.6 },
    light: LIGHT, tint: TINT, extra: 'countdown', counterScale: 1.4,
  },
  {
    id: 'in', name: 'Delhi', about: 'A yellow board, a black and yellow pole, a large countdown timer',
    mount: 'side', heads: [{ x: 0, y: 2.7, sections: col(0.1, RAG) }],
    source: 'led', pattern: 'ledHex', body: 'box', housing: 0x141414, rough: 0.55, depth: 0.2,
    visor: 'hood', visorLen: 0.15,
    plate: { color: 0xf2c300, border: 0xf2c300, borderW: 0, margin: [0.11, 0.1], corner: 0.03 },
    pole: { color: 0x141414, metal: 0.1, bands: [0xf2c300, 0x141414], band: 0.25, bandFrom: 0, bandTo: 2.25 },
    light: LIGHT, tint: TINT, extra: 'countdown', counterScale: 1.6,
  },
  {
    id: 'tram', name: 'Brussels tram', about: 'White bars for trams: an upright bar goes, the dot prepares, a level bar stops',
    mount: 'side', heads: [{ x: 0, y: 2.6, sections: [{ lamp: 'tstop', r: 0.1, glyph: 'barH' }, { lamp: 'tprep', r: 0.1, glyph: 'dot' }, { lamp: 'tgo', r: 0.1, glyph: 'barV' }] }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x141414, rough: 0.5, depth: 0.2,
    visor: 'cut', visorLen: 0.12, plate: null,
    pole: { color: 0x9ea3a8, metal: 0.7 },
    light: LIGHT, tint: TINT, smoked: true,
  },
];

export const specOf = (id: Region) => SPECS.find(s => s.id === id) ?? SPECS[0];
