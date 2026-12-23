import { type BreakMode, type GlassKind } from './types.ts';
import { game } from './state.ts';
export const KINDS: GlassKind[] = ['annealed', 'tempered', 'laminated', 'armored', 'reeded', 'dichroic', 'shuttle', 'stained', 'rice', 'ice', 'obsidian', 'mirror', 'molten', 'crystal', 'gold'];
// Each glass breaks like one of five; several share annealed or armored breaks.
export const MODE: Record<GlassKind, BreakMode> = {
  ice: 'tempered', obsidian: 'annealed', mirror: 'annealed', molten: 'annealed', crystal: 'annealed', gold: 'annealed',
  annealed: 'annealed', tempered: 'tempered', laminated: 'laminated', armored: 'armored', reeded: 'annealed',
  dichroic: 'annealed', shuttle: 'armored', stained: 'annealed', rice: 'rice',
};

export const mode = () => MODE[game.glass];
