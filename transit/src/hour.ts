// The hour that the viewer chose. The streets and the light both open at it.
import { HOURS } from './busy.ts';
import type { Hour } from './busy.ts';
import { TOY } from './setup.ts';

let first: Hour = 'afternoon';
try { const v = localStorage.getItem(`stimming.${TOY}.hour`); if (v && v in HOURS) first = v as Hour; } catch { /* storage is off */ }
export const chosen = () => first;
