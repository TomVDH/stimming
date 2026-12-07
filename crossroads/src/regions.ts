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
];

export const specOf = (id: Region) => SPECS.find(s => s.id === id) ?? SPECS[0];
