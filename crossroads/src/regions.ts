// The regional lights: one spec per region, data only.
// Units are metres. Lens radius r: 0.1 for 200 mm, 0.15 for 300 mm.
import type { Glyph, Pattern } from './lens.ts';
import type { LampId, Region } from './signal.ts';

export interface Section { lamp: LampId; r: number; glyph?: Glyph }
// One head: its centre in the rig, its sections top to bottom or left to right.
export interface HeadSpec { x: number; y: number; sections: Section[]; horizontal?: boolean }
// Margin: across the head, then along it.
export interface Plate { color: number; border: number; borderW: number; margin: [number, number]; corner: number }
export interface Pole { color: number; metal: number; bands?: [number, number]; band?: number; base?: number }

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
  extra?: 'countdown' | 'waitRing';
}

const RED = { red: 0xff2008, ared: 0xff2008 };
const AMBER = { amber: 0xff7a00, aamber: 0xff8a00, afya: 0xff8a00 };
const GREEN = { green: 0x14ffb4, agreen: 0x14ffb4 };
const TINT_RED = { red: 0xff1a0c, ared: 0xff1a0c };
const TINT_AMBER = { amber: 0xff9208, aamber: 0xff9a10, afya: 0xff9a10 };
const TINT_GREEN = { green: 0x18ffc4, agreen: 0x18ffc4 };
const LIGHT = { ...RED, ...AMBER, ...GREEN };
const TINT = { ...TINT_RED, ...TINT_AMBER, ...TINT_GREEN };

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
    light: LIGHT, tint: TINT,
  },
  {
    id: 'nl', name: 'Dutch', about: 'Black LED heads; a ring of dots counts down the wait',
    mount: 'side', heads: [{ x: 0, y: 2.7, sections: col(0.1, RAG) }],
    source: 'led', pattern: 'ledHex', body: 'box', housing: 0x141516, rough: 0.45, depth: 0.2,
    visor: 'cut', visorLen: 0.14,
    plate: { color: 0x0c0d0e, border: 0xf2f2ec, borderW: 0.04, margin: [0.12, 0.1], corner: 0.04 },
    pole: { color: 0xeeeeea, metal: 0.15, bands: [0xeeeeea, 0x141516], band: 0.25 },
    light: LIGHT, tint: TINT, extra: 'waitRing',
  },
  {
    id: 'uk', name: 'British', about: 'Red and amber together before green',
    mount: 'side', heads: [{ x: 0, y: 2.75, sections: col(0.1, RAG) }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x17181a, rough: 0.4, depth: 0.2,
    visor: 'cut', visorLen: 0.16,
    plate: { color: 0x0c0d0e, border: 0xf4f4ee, borderW: 0.05, margin: [0.12, 0.1], corner: 0.03 },
    pole: { color: 0x2c2f31, metal: 0.3 },
    light: LIGHT, tint: TINT,
  },
  {
    id: 'van', name: 'Vancouver', about: 'Yellow heads on a mast arm; the green flashes for a crossing on a button',
    mount: 'arm', heads: [{ x: -2.1, y: 5.2, sections: [{ lamp: 'red', r: 0.15 }, { lamp: 'amber', r: 0.15 }, { lamp: 'green', r: 0.15 }] }],
    source: 'led', pattern: 'fresnel', body: 'box', housing: 0x151617, rough: 0.45, depth: 0.24,
    visor: 'tunnel', visorLen: 0.2,
    plate: { color: 0xe9b80e, border: 0xd9f23a, borderW: 0.076, margin: [0.13, 0.13], corner: 0.03 },
    pole: { color: 0x17181a, metal: 0.3 },
    light: LIGHT, tint: TINT, clear: true,
  },
  {
    id: 'jp', name: 'Japanese', about: 'A flat LED head across the road; the go lamp is blue-green',
    mount: 'arm', heads: [{ x: -2.1, y: 5.3, horizontal: true, sections: [{ lamp: 'green', r: 0.125 }, { lamp: 'amber', r: 0.125 }, { lamp: 'red', r: 0.125 }] }],
    source: 'led', pattern: 'cells', body: 'slim', housing: 0xb9bdc0, rough: 0.4, depth: 0.06,
    visor: 'none', visorLen: 0, plate: null,
    pole: { color: 0xb2b6b8, metal: 0.6 },
    light: { ...LIGHT, green: 0x00ffc8 }, tint: { ...TINT, green: 0x10e8d0 },
  },
  {
    id: 'tw', name: 'Taiwanese', about: 'Deep green heads; a countdown beside the red lamp',
    mount: 'arm', heads: [{ x: -2.1, y: 5.2, horizontal: true, sections: col(0.15, RAG) }],
    source: 'led', pattern: 'ledSquare', body: 'box', housing: 0x1d3a2b, rough: 0.5, depth: 0.22,
    visor: 'cut', visorLen: 0.16, plate: null,
    pole: { color: 0x9aa0a3, metal: 0.8 },
    light: LIGHT, tint: TINT, extra: 'countdown',
  },
  {
    id: 'tx', name: 'Texan', about: 'Yellow heads on a span wire; a flashing yellow arrow lets the left turn go',
    mount: 'span', heads: [
      { x: -2.1, y: 5.4, sections: col(0.15, RAG) },
      { x: -4.3, y: 5.2, sections: [{ lamp: 'ared', r: 0.15, glyph: 'left' }, { lamp: 'aamber', r: 0.15, glyph: 'left' }, { lamp: 'afya', r: 0.15, glyph: 'left' }, { lamp: 'agreen', r: 0.15, glyph: 'left' }] },
    ],
    source: 'led', pattern: 'ledRings', body: 'box', housing: 0xeab51c, rough: 0.5, depth: 0.24,
    visor: 'tunnel', visorLen: 0.2, plate: null,
    pole: { color: 0x9aa0a3, metal: 0.85 },
    light: LIGHT, tint: TINT,
  },
  {
    id: 'ru', name: 'Russian', about: 'The green flashes three times; a countdown beside the head',
    mount: 'side', heads: [{ x: 0, y: 2.8, sections: col(0.15, RAG) }],
    source: 'led', pattern: 'ledHex', body: 'box', housing: 0x2a2c2e, rough: 0.5, depth: 0.22,
    visor: 'cut', visorLen: 0.18, plate: null,
    pole: { color: 0xe8e8e2, metal: 0.1, bands: [0xe8e8e2, 0x141516], band: 0.25 },
    light: LIGHT, tint: TINT, extra: 'countdown',
  },
];

export const specOf = (id: Region) => SPECS.find(s => s.id === id) ?? SPECS[0];
