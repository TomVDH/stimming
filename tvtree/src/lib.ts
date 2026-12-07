// Load order: the chain starts here, before the shell builds the bar.
import { stage } from '../../shared/stim.js';

/* ---------- the channel library ---------- */
// The library contract: channels.js and channels-classic.js export this shape.
export interface Library {
  LIB: string;
  BIG: string;
  GROUP: number;
  GROUPS: string[];
  groupOf: (ch: number) => number;
  SNOW: number;
  NCH: number;
  NAMES: string[];
  CH_LIGHT: number[][];
  BIG_OF: number[];
}

stage('libs');
// The Programmes row picks the library before the tree builds.
let pick: 'new' | 'classic' = 'new';
try { if (localStorage.getItem('stimming.tvtree.programmes') === 'classic') pick = 'classic'; } catch { /* storage is optional */ }
export const PROGRAMMES = pick;
// Both paths are the same from src/ and from dist/.
const lib: Library = PROGRAMMES === 'classic' ? await import('../channels-classic.js') : await import('../channels.js');
export const { LIB, BIG, GROUPS, groupOf, SNOW, CH_LIGHT, BIG_OF, NCH } = lib;
// The eyes and the cat watch the pointer; the toy finds them by name.
// A missing name falls back to the channel it had before.
const named = (name: string, was: number) => { const i = lib.NAMES.indexOf(name); return i >= 0 ? i : was; };
export const EYE = named('Eye', 7), CAT = named('Cat', 34);
