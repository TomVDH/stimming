// Load order: the chain starts here, before the shell builds the bar.
import { stage } from '../../shared/stim.js';

/* ---------- the channel library ---------- */
// The library contract: channels.js exports this shape.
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
// The toy runs only the new programmes (Tom, 2026-12-06).
// The path is the same from src/ and from dist/.
const lib: Library = await import('../channels.js');
export const { LIB, BIG, GROUPS, groupOf, SNOW, CH_LIGHT, BIG_OF, NCH } = lib;
// The eyes and the cat watch the pointer; the toy finds them by name.
// A missing name falls back to the channel it had before.
const named = (name: string, was: number) => { const i = lib.NAMES.indexOf(name); return i >= 0 ? i : was; };
export const EYE = named('Eye', 7), CAT = named('Cat', 34);
// The sign-off egg tunes every set to the test card; -1 turns the egg off.
export const TESTCARD = named('Test card', -1);
