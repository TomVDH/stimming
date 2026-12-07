import type { TvKind } from '../kind.ts';
import { lowboy } from './lowboy.ts';
import { pocket } from './pocket.ts';
import { swivel } from './swivel.ts';
import { deck } from './deck.ts';
import { radio } from './radio.ts';
import { monitor } from './monitor.ts';
import { wedge } from './wedge.ts';
import { tower } from './tower.ts';
import { drum } from './drum.ts';
import { suitcase } from './suitcase.ts';

/* ---------- trial sets: only the viewer loads them ---------- */
// Tom picks which go on the tree; a pick moves into KINDS.
export const TRIALS: Record<string, TvKind> = { lowboy, pocket, swivel, deck, radio, monitor, wedge, tower, drum, suitcase };
