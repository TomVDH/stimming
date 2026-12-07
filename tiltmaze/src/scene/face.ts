// The printed face of the board: grain, route line and hole numbers.
import { BOARDS, HX, HZ, RAIL, type Board } from '../boards.ts';
import { HOLE_R, BALL_R, type Spot } from '../roll.ts';
import { grain, MAPLE, texture } from './wood.ts';

const W = HX + RAIL, D = HZ + RAIL;
// Pixels per scene unit.
const S = 620;
const canvas = document.createElement('canvas');
canvas.width = Math.round(W * 2 * S);
canvas.height = Math.round(D * 2 * S);
const g = canvas.getContext('2d')!;
const px = (x: number) => (x + W) * S;
const pz = (z: number) => (z + D) * S;

const INK = 'rgba(52, 24, 8, 0.82)';
const FONT = `700 ${Math.round(0.082 * S)}px "Iosevka Term Slab"`;
let layout: Board = BOARDS[0];

// The room round a point, away from walls and edges.
function room(x: number, z: number) {
  const edge = Math.min(HX - Math.abs(x), HZ - Math.abs(z));
  return Math.min(edge, ...layout.walls.map(w =>
    Math.hypot(x - Math.min(w.x1, Math.max(w.x0, x)), z - Math.min(w.z1, Math.max(w.z0, z)))));
}
// The distance from a point to the route line.
function offRoute(x: number, z: number) {
  const r = layout.route;
  let best = Infinity;
  for (let i = 1; i < r.length; i++) {
    const a = r[i - 1], dx = r[i].x - a.x, dz = r[i].z - a.z;
    const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
  }
  return best;
}
// A number sits on the side of its hole with the most room.
function labelAt(h: Spot): Spot {
  const r = HOLE_R + 0.062;
  // Side numbers sit high, clear of the walls in front.
  const sides = [[r, -0.022], [-r, -0.022], [0, r], [0, -r]].map(([dx, dz]) => ({ x: h.x + dx, z: h.z + dz }));
  const score = (p: Spot) => Math.min(room(p.x, p.z), offRoute(p.x, p.z), 0.09);
  return sides.reduce((a, b) => score(b) > score(a) + 0.005 ? b : a);
}

export const face = texture(canvas);
// The shape's UVs are scene units, so map them onto the canvas.
face.repeat.set(1 / (W * 2), 1 / (D * 2));
face.offset.set(0.5, 0.5);

function print() {
  grain(g, canvas.width, canvas.height, MAPLE, 3);
  g.strokeStyle = g.fillStyle = INK;
  g.lineJoin = g.lineCap = 'round';
  g.lineWidth = 0.014 * S;
  g.beginPath();
  for (const p of layout.route) g.lineTo(px(p.x), pz(p.z));
  g.stroke();
  g.lineWidth = 0.01 * S;
  for (const [spot, r] of [[layout.start, BALL_R + 0.03], ...layout.holes.map(h => [h, HOLE_R + 0.012])] as [Spot, number][]) {
    g.beginPath();
    g.arc(px(spot.x), pz(spot.z), r * S, 0, Math.PI * 2);
    g.stroke();
  }
  g.font = FONT;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  layout.holes.forEach((h, i) => {
    const p = labelAt(h);
    g.fillText(String(i + 1), px(p.x), pz(p.z));
  });
  face.needsUpdate = true;
}
// The first print waits for the font.
let typed = false;
export const printed = document.fonts.load(FONT).catch(() => []).then(() => { typed = true; print(); });
export function printFace(next: Board) {
  layout = next;
  if (typed) print();
}
