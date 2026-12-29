// The hour that the viewer chose for this place. The light opens at it.
import { hourOf, savedHour } from '../hours.ts';
import type { Choice } from '../hours.ts';
import { TOY } from './setup.ts';

let chosen: string | null = null;
try { chosen = localStorage.getItem(`stimming.${TOY}.hour`); } catch { /* storage is off */ }
/** The grey strip opens in a still afternoon. */
export const FIRST_HOUR: Choice = chosen ? savedHour(TOY) : 'afternoon';
export const OPENS = hourOf(FIRST_HOUR);
