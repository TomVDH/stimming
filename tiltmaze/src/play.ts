// A turn: the ball rolls, drops into a hole or the goal, then returns.
import { reduced } from '../../shared/stim.js';
import { BOARDS, RAILS, type Board } from './boards.ts';
import { BALL_R, capture, HOLE_R, roll, STEP, type Ball, type Box, type Spot } from './roll.ts';
import { beats, clock, parseBest } from './score.ts';
import { TOY } from './setup.ts';
import { ball } from './scene/ball.ts';
import { glow } from './scene/board.ts';
import { tilt } from './tilt.ts';
import { call, hush, showBest, showTime } from './ui/hud.ts';

let layout: Board = BOARDS[0];
let walls: Box[] = [];
let traps: Spot[] = [];
let bestKey = '';
let best: number | null = null;
const body: Ball = { x: 0, z: 0, vx: 0, vz: 0 };

// Seconds: the fall, the wait below, the goal's hold and the drop back.
const FALL = 0.22, GONE = 0.55, WON = 1.8, LAND = 0.2;
// The ball hops once, then waits, so the hand can find level.
const HOP = 0.16, REST = 0.35;
// How deep a lost ball goes, and how deep the goal cup is.
const PIT = 0.3, CUP = 0.07;
// The height the ball returns from, and of its hop.
const HIGH = 0.3, BOUNCE = 0.028;
// How far a fast ball sags as it skips a hole.
const SAG = 0.02;

type Turn =
  | { at: 'roll' }
  | { at: 'drop', t: number, hole: Spot, from: Spot, won: boolean }
  | { at: 'land', t: number };
let turn: Turn = { at: 'roll' };
// Seconds the ball has stood still.
let still = 0;
// The clock starts when the ball first moves.
let timing = false;
let time = 0;

const put = (x: number, y: number, z: number) => ball.position.set(x, y, z);
function home() {
  Object.assign(body, { x: layout.start.x, z: layout.start.z, vx: 0, vz: 0 });
  ball.visible = true;
  still = 0;
  glow(0);
}
function zero() {
  timing = false;
  time = 0;
  showTime(0);
}
// Puts the ball on the start and clears the clock.
export function restart() {
  home();
  zero();
  hush();
  turn = { at: 'roll' };
  put(body.x, BALL_R, body.z);
}
export function setLayout(n: number) {
  layout = BOARDS[n];
  walls = [...layout.walls, ...RAILS];
  traps = [...layout.holes, layout.goal];
  bestKey = `stimming.${TOY}.best.${n + 1}`;
  best = parseBest((() => { try { return localStorage.getItem(bestKey); } catch { return null; } })());
  showBest(best);
  restart();
}
// The clock runs: the loop stays awake for it.
export const running = () => timing;

function enter(hole: Spot) {
  const won = hole === layout.goal;
  turn = { at: 'drop', t: 0, hole, from: { x: body.x, z: body.z }, won };
  timing = false;
  if (!won) { call(`Hole ${layout.holes.indexOf(hole) + 1}`); return; }
  const fresh = beats(time, best);
  call(fresh ? `New best ${clock(time)}` : `Goal ${clock(time)}`);
  if (!fresh) return;
  best = time;
  showBest(best);
  try { localStorage.setItem(bestKey, best.toFixed(2)); } catch { /* storage is optional */ }
}

// How far the ball sags over a hole it is too fast for.
function sag() {
  let deep = 0;
  for (const h of traps) deep = Math.max(deep, 1 - Math.hypot(body.x - h.x, body.z - h.z) / HOLE_R);
  return SAG * Math.sqrt(Math.max(0, deep));
}

// Returns true while the ball moves.
export function stepPlay(dt: number): boolean {
  if (turn.at === 'roll') {
    for (let left = dt; left > 1e-6; left -= STEP) {
      const h = Math.min(STEP, left);
      roll(body, tilt.x, tilt.z, walls, h);
      if (!timing && Math.hypot(body.vx, body.vz) > 0.05) timing = true;
      if (timing) time += h;
      const hole = capture(body, traps);
      if (hole) { enter(hole); break; }
    }
    showTime(time);
    put(body.x, BALL_R - sag(), body.z);
    still = Math.hypot(body.vx, body.vz) < 0.01 ? still + dt : 0;
    return turn.at !== 'roll' || still < 0.3;
  }
  turn.t += dt;
  if (turn.at === 'drop') {
    const { t, hole, from, won } = turn;
    // The ball slides to the middle of the hole as it falls.
    const k = Math.min(1, t / FALL);
    put(from.x + (hole.x - from.x) * k, BALL_R - (won ? CUP : PIT) * k * k, from.z + (hole.z - from.z) * k);
    ball.visible = won || k < 1;
    // The brass collar warms once as the ball settles.
    if (won) glow(reduced() ? 0.6 : Math.sin(Math.PI * Math.min(1, t / WON)));
    if (t >= FALL + (won ? WON : GONE)) { home(); zero(); turn = { at: 'land', t: 0 }; put(body.x, BALL_R + HIGH, body.z); }
    return true;
  }
  const { t } = turn;
  const hop = reduced() ? 0 : BOUNCE * Math.max(0, Math.sin(Math.PI * (t - LAND) / HOP)) * +(t < LAND + HOP);
  const fall = Math.min(1, t / LAND);
  put(body.x, BALL_R + HIGH * (1 - fall * fall) + hop, body.z);
  if (t >= LAND + HOP + REST) turn = { at: 'roll' };
  return true;
}

// QA reads and places the ball (qa.ts).
export const peek = () => ({ ...body, time, timing, at: turn.at, best });
export function place(x: number, z: number) { Object.assign(body, { x, z, vx: 0, vz: 0 }); still = 0; }
