import { clamp } from './util.ts';
import { type Vec2 } from './types.ts';
import { game } from './state.ts';
import { setTheta } from './signal/space.ts';
import { fromStroke } from './signal/shapes.ts';
import { changed } from './signal/beam.ts';
import { before, canvas, lastBuild, strokeLen } from './main.ts';
import { poke } from './loop.ts';
import { paintHud, taught } from './hud.ts';
import { WARP } from './crt/phosphors.ts';
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
// The ratio picker splits the face into KG by KG cells, KC divisions wide.
// Horizontal scroll steps KG through KGRIDS.
export const KGRIDS = [5, 9, 12, 24];
// One wheel notch moves a volume by 5 %; a trackpad's small steps move it less.
export const wheelStep = (e: WheelEvent) => Math.sign(e.deltaY) * Math.min(0.05, Math.abs(e.deltaY) * (e.deltaMode ? 0.02 : 0.0005));

/* ---------- pointer ---------- */
// The pointer maps through the same bulge as the face.
export function toDiv(e: PointerEvent | WheelEvent): Vec2 {
  const r = canvas.getBoundingClientRect(), as = r.width / r.height;
  let x = ((e.clientX - r.left) / r.width - 0.5) * as, y = 0.5 - (e.clientY - r.top) / r.height;
  const f = 1 + WARP * (x * x + y * y);
  x = (x * f / as + 0.5) * r.width; y = (0.5 - y * f) * r.height;
  return [clamp((x - game.cssC[0]) / game.cssDiv, -5, 5), clamp((game.cssC[1] - y) / game.cssDiv, -5, 5)];
}
export function stepGrid(dir: number) {
  const i = clamp(KGRIDS.indexOf(game.KG) + dir, 0, KGRIDS.length - 1);
  if (KGRIDS[i] === game.KG) return;
  game.KG = KGRIDS[i]; game.KC = 10 / game.KG;
  paintHud(); poke();
}
// A ratio such as 4:2 ties the same knot as 2:1.
export function pick(p: Vec2) {
  const ca = 1 + clamp(Math.floor((p[0] + 5) / game.KC), 0, game.KG - 1), cb = 1 + clamp(Math.floor((p[1] + 5) / game.KC), 0, game.KG - 1);
  const g = gcd(ca, cb), a = ca / g, b = cb / g;
  taught.knot = true;
  if (game.pickCell[0] !== ca || game.pickCell[1] !== cb) { game.pickCell = [ca, cb]; paintHud(); }
  if (game.knot && game.knot.a === a && game.knot.b === b) return;
  game.knot = { a, b };
  changed();
}
export function lift() {
  if (game.picking) { game.picking = false; paintHud(); poke(); return; }
  if (!game.stroke) return;
  const s = game.stroke; game.stroke = null;
  if (strokeLen > 0.3 && s.length > 1) { taught.pen = true; game.pen = fromStroke(s); setTheta(0); changed(); }
  else { game.pen = before; if (lastBuild) changed(); }
  poke();
}
