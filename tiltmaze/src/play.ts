// A turn: the ball rolls, drops into a hole or the goal, then returns.
import { BOARD, RAILS } from './boards.ts';
import { BALL_R, capture, roll, STEP, type Ball, type Spot } from './roll.ts';
import { ball } from './scene/ball.ts';
import { tilt } from './tilt.ts';

const walls = [...BOARD.walls, ...RAILS];
const traps = [...BOARD.holes, BOARD.goal];
const body: Ball = { x: 0, z: 0, vx: 0, vz: 0 };

// Seconds: the fall, the wait below, and the drop back in.
const FALL = 0.22, GONE = 0.55, WON = 1.6, LAND = 0.2;
// How deep a lost ball goes, and how deep the goal cup is.
const PIT = 0.3, CUP = 0.07;
// The height the ball returns from.
const HIGH = 0.3;

type Turn =
  | { at: 'roll' }
  | { at: 'drop', t: number, hole: Spot, from: Spot, won: boolean }
  | { at: 'land', t: number };
let turn: Turn = { at: 'roll' };
// Seconds the ball has stood still.
let still = 0;

function put(x: number, y: number, z: number) { ball.position.set(x, y, z); }
function toStart(t = 0) {
  Object.assign(body, { x: BOARD.start.x, z: BOARD.start.z, vx: 0, vz: 0 });
  turn = { at: 'land', t };
  ball.visible = true;
  put(body.x, BALL_R + HIGH, body.z);
}
export function restart() {
  toStart();
  turn = { at: 'roll' };
  still = 0;
  put(body.x, BALL_R, body.z);
}
restart();

// Returns true while the ball moves.
export function stepPlay(dt: number): boolean {
  if (turn.at === 'roll') {
    for (let left = dt; left > 1e-6; left -= STEP) {
      const h = Math.min(STEP, left);
      roll(body, tilt.x, tilt.z, walls, h);
      const hole = capture(body, traps);
      if (hole) {
        turn = { at: 'drop', t: 0, hole, from: { x: body.x, z: body.z }, won: hole === BOARD.goal };
        break;
      }
    }
    put(body.x, BALL_R, body.z);
    still = Math.hypot(body.vx, body.vz) < 0.01 ? still + dt : 0;
    return turn.at !== 'roll' || still < 0.3;
  }
  turn.t += dt;
  if (turn.at === 'drop') {
    const { t, hole, from, won } = turn;
    // The ball slides to the middle of the hole as it falls.
    const k = Math.min(1, t / FALL);
    const depth = won ? CUP : PIT;
    put(from.x + (hole.x - from.x) * k, BALL_R - depth * k * k, from.z + (hole.z - from.z) * k);
    ball.visible = won || k < 1;
    if (t >= FALL + (won ? WON : GONE)) toStart();
    return true;
  }
  const k = Math.min(1, turn.t / LAND);
  put(body.x, BALL_R + HIGH * (1 - k * k), body.z);
  if (k === 1) { turn = { at: 'roll' }; still = 0; }
  return true;
}
