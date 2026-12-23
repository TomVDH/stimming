import { clamp } from '../util.ts';
import { type Trace } from '../types.ts';
import { endTape } from '../tape/tape.ts';
import { game } from '../state.ts';
import { sync } from '../sound/sound.ts';
import { FADE } from './space.ts';
import { knotPerim } from './shapes.ts';
import { now, ui } from '../main.ts';
import { poke } from '../loop.ts';
import { paintHud } from '../hud.ts';
export const weight = (v: Trace, t: number) => clamp((t - v.born) / FADE) * (v.dieAt ? clamp(1 - (t - v.dieAt) / FADE) : 1);

// Every change of shape goes through here: the beam and the voice follow.
export function changed({ first = false } = {}) {
  endTape();
  const t = now();
  game.traces.forEach(v => { if (!v.dieAt) v.dieAt = t; });
  const born = first ? t - FADE : t;
  if (game.mode === 'pen' && game.pen) game.traces.push({ kind: 'pen', s: game.pen, perim: game.pen.perim, born, dieAt: 0 });
  if (game.mode === 'knot' && game.knot) game.traces.push({ kind: 'knot', a: game.knot.a, b: game.knot.b, perim: knotPerim(game.knot), born, dieAt: 0 });
  // Clear does nothing on an empty face.
  const clearBtn = ui.action('clear');
  if (clearBtn) clearBtn.disabled = game.mode === 'pen' ? !game.pen : !game.knot;
  paintHud();
  game.dirty = true; sync();
  poke();
}
