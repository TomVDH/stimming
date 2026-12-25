// The hour that the viewer chose. The streets and the light both open at it.
import { HOURS } from './busy.ts';
import type { Hour } from './busy.ts';
import { TOY } from './setup.ts';

/** An hour that stands still, or the day that runs by itself. */
export type Choice = Hour | 'day';
let first: Choice = 'day';
try { const v = localStorage.getItem(`stimming.${TOY}.hour`); if (v && v in HOURS) first = v as Hour; } catch { /* storage is off */ }
export const chosen = () => first;
/** The hour on the clock when the page opens. The running day begins in the afternoon. */
export const opensAt = () => HOURS[first === 'day' ? 'afternoon' : first];
