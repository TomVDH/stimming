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
import { arch } from './arch.ts';
import { tripod } from './tripod.ts';
import { cart } from './cart.ts';
import { pill } from './pill.ts';
import { terminal } from './terminal.ts';
import { clamshell } from './clamshell.ts';
import { hex } from './hex.ts';
import { ringed } from './ringed.ts';
import { boombox } from './boombox.ts';
import { doors } from './doors.ts';

/* ---------- trial sets: only the viewer loads them ---------- */
// Tom picks which go on the tree; a pick moves into KINDS.
export const TRIALS: Record<string, TvKind> = { lowboy, pocket, swivel, deck, radio, monitor, wedge, tower, drum, suitcase,
  arch, tripod, cart, pill, terminal, clamshell, hex, ringed, boombox, doors };
