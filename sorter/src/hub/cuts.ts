// The hub's camera views. The frame logic is the hall's.
import { SHOTS, type Shot } from '../hall/cuts.ts';
import { FEED, LOOP, LOOPS, supplyX } from './flow.ts';

const X = LOOPS[1] + LOOP.r;
const HUB: Shot[] = [
  { id: 'wide', name: 'Whole hall', eye: [2, 27, 47], look: [2, 3, -46], drift: [8, 0, 0], lens: 56, fit: 44 },
  { id: 'induct', name: 'Induction', eye: [supplyX(1) + 9, 8, 21], look: [X + 1, 3.2, -6], drift: [-3, -1, -4], lens: 46, fit: 10 },
  { id: 'loop', name: 'Along the loop', eye: [X + 0.3, 5.4, -22], look: [X, 3.2, -70], drift: [0, 0, -24], lens: 50, fit: 6 },
  { id: 'chute', name: 'Chutes', eye: [X + 8.5, 4.4, -38], look: [X + 2.4, 1.9, -47], drift: [0, 0, -5], lens: 44, fit: 5 },
  { id: 'docks', name: 'Inbound docks', eye: [FEED[0].x + 4.5, 4.4, -26], look: [-80, 1.5, -47], drift: [0, 0, -12], lens: 50, fit: 10 },
  { id: 'scan', name: 'Scan tunnel', eye: [supplyX(1) + 4.6, 5.5, FEED[1].turn - 0.5], look: [supplyX(1), 3.7, FEED[1].turn - 6.4], drift: [0, 0, -3], lens: 46, fit: 6 },
  { id: 'cages', name: 'Cages', eye: [15.9, 2.5, -36], look: [13.6, 0.8, -50], drift: [0, 0, -6], lens: 42, fit: 6 },
  { id: 'yard', name: 'Staging', eye: [51.2, 3.3, -103], look: [61, 1.7, -117], drift: [0, 0, -4], lens: 48, fit: 14 },
  { id: 'drop', name: 'Line-haul drops', eye: [13.5, 5.2, -131], look: [12.9, -1.5, -146], drift: [0, 0, -5], lens: 44, fit: 6 },
  { id: 'vans', name: 'Van lane', eye: [77, 5.2, -92], look: [65, 0.9, -112], drift: [0, 0, -10], lens: 48, fit: 14 },
  { id: 'top', name: 'From above', eye: [2, 30, -16], look: [2, 0, -22], drift: [0, 0, -30], lens: 62, fit: 70 },
];
// The hub and the hall never run on one page, so the hub takes the list.
SHOTS.splice(0, SHOTS.length, ...HUB);
export * from '../hall/cuts.ts';
