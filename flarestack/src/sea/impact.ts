// Rogue impact: spray up the rig's legs and over its cellar deck.
import type { WebGLRenderer } from 'three';
import { emit, makeSpray, sprayMesh, stepSpray } from '../../../shared/spray.js';
import { DECK } from '../scene/rig.ts';
import { legsOnSea, rogueStrike, seaHeight, seaU, wx } from './sea.ts';
import { SEA_WIND } from '../../../shared/weather.js';

const MAX = 6000;
const S = makeSpray(MAX);
const draw = sprayMesh(MAX);
export const impactMesh = draw.mesh, impactU = draw.U;

// The wind and the rogue run down this line; PX, PZ is across it.
const { x: DX, z: DZ } = SEA_WIND, PX = -DZ, PZ = DX;
// The cellar deck is a slab: its beams below, its plate on top.
// Spray passes the upper decks; the rig hides it there.
const UNDER = DECK.y[0] - 1, TOP = DECK.y[0] + 0.15;
const BOXES = new Float32Array([-DECK.x, DECK.x, -DECK.z, DECK.z, UNDER, TOP]);
// Points along the two deck edges that face the sea, SPAN metres apart.
// Each holds x, z, how square it faces the sea, and the edge's line.
const SPAN = 6.5;
const EDGE: [number, number, number, number, number][] = [];
for (let i = 0; i <= 10; i++) EDGE.push([-DECK.x, -DECK.z + i * DECK.z / 5, DX, 0, 1]);
for (let i = 1; i <= 10; i++) EDGE.push([-DECK.x + i * DECK.x / 5, -DECK.z, DZ, 1, 0]);
// Each source keeps its fraction of a particle to the next frame.
const carry = new Float32Array(3 * (4 + EDGE.length));
let lastT = -1, seed = 3;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function count(slot: number, rate: number) {
  carry[slot] += rate;
  const n = Math.floor(carry[slot]);
  carry[slot] -= n;
  return n;
}

// Throws the spray for this frame, moves it and uploads it; call it after runSea.
export function stepImpact(renderer: WebGLRenderer) {
  const t = seaU.uTime.value, dt = lastT < 0 ? 0 : Math.max(0, Math.min(0.1, t - lastT));
  lastT = t;
  impactU.uRes.value.set(renderer.domElement.width, renderer.domElement.height);
  if (dt === 0) return;
  // The rogue's water runs at about 14 m/s through the rig.
  const run = 0.57 * seaU.uRogue.value.y;
  const { xz, r } = legsOnSea();
  xz.forEach(([lx, lz], i) => {
    // Once the water reaches the deck, the deck takes the hit, not the leg.
    const h = seaHeight(lx - DX * r, lz - DZ * r), f = rogueStrike(lx, lz) * Math.min(1, Math.max(0, (UNDER - 1 - h) / 4));
    if (f <= 0) { carry[3 * i] = carry[3 * i + 1] = 0; return; }
    // Water splits round the leg's sea side and climbs it.
    const sheet = (n: number, kind: 0 | 1) => {
      for (let k = 0; k < n; k++) {
        const th = (rnd() - 0.5) * Math.PI, c = Math.cos(th), s = Math.sin(th);
        const nx = -DX * c + PX * s, nz = -DZ * c + PZ * s, out = 3 + 5 * Math.abs(s);
        const x = lx + nx * r * 1.05, z = lz + nz * r * 1.05;
        const vy = (12 + 18 * f) * (0.6 + 0.4 * c);
        if (kind) emit(S, 1, x, h, z, nx * out + DX * 0.4 * run, vy, nz * out + DZ * 0.4 * run, 3, 1, 2 + 2 * f);
        else emit(S, 1, x, h, z, nx * out * 1.4 + DX * 0.5 * run, vy * 1.15, nz * out * 1.4 + DZ * 0.5 * run, 5, 0, 0.3);
      }
    };
    sheet(count(3 * i, 160 * f * dt), 1);
    sheet(count(3 * i + 1, 100 * f * dt), 0);
  });
  // The face strikes the deck's sea edges: spray explodes up their outside.
  // Green water runs over the cellar deck behind it.
  EDGE.forEach(([x, z, w, ex, ez], j) => {
    const slot = 3 * (4 + j);
    const h = seaHeight(x, z), g = rogueStrike(x, z) * Math.min(1, Math.max(0, (h - UNDER + 6) / 6));
    if (g <= 0) { carry[slot] = carry[slot + 1] = carry[slot + 2] = 0; return; }
    const n1 = count(slot, 900 * g * w * dt), n = n1 + count(slot + 1, 400 * g * w * dt), up = 28 + 30 * g;
    for (let k = 0; k < n; k++) {
      // Each point covers its stretch of the edge.
      const s = (rnd() - 0.5) * SPAN, ox = x - DX * 2 + ex * s, oz = z - DZ * 2 + ez * s, y = Math.min(h, UNDER);
      if (k < n1) emit(S, 1, ox, y, oz, DX * 0.15 * run, up, DZ * 0.15 * run, 4, 1, 4 + 4 * g);
      else emit(S, 1, ox, y, oz, DX * 0.2 * run, up * 1.15, DZ * 0.2 * run, 6, 0, 0.3);
    }
    if (h > TOP) emit(S, count(slot + 2, 90 * g * w * dt), x + DX, TOP + 0.5, z + DZ, DX * run, 2 + 3 * g, DZ * run, 2, 1, 2 + 2 * g);
  });
  const breeze = wx.steady();
  stepSpray(S, dt, breeze.x, breeze.z, BOXES);
  draw.upload(S);
}
