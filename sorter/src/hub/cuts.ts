// The hub's camera views. The frame logic is the hall's.
import { SHOTS, type Shot } from '../hall/cuts.ts';
import { FEED, LOOP, LOOPS, supplyX } from './flow.ts';

const X = LOOPS[1] + LOOP.r;
const HUB: Shot[] = [
  { id: 'wide', name: 'Whole hall', eye: [2, 31, 49], look: [2, 25, -51], drift: [10, 0, 0], lens: 66, fit: 58 },
  { id: 'abyss', name: 'From deck nine', eye: [-101, 128, -40], look: [20, 20, -190], drift: [0, 0, -30], lens: 58, fit: 90 },
  { id: 'core', name: 'The core', eye: [40, 58, -270], look: [2, 78, -470], drift: [-40, 10, 0], lens: 62, fit: 80 },
  { id: 'works', name: 'The works', eye: [-33, 9.5, -8], look: [-46, 2.5, -30], drift: [0, 0, -24], lens: 54, fit: 14 },
  { id: 'field', name: 'Furnace field', eye: [34, 34, -300], look: [-18, 4, -384], drift: [-20, 0, 0], lens: 58, fit: 44 },
  { id: 'tiers', name: 'Upper tiers', eye: [-22, 26, 30], look: [-50, 11, -24], drift: [0, 0, -8], lens: 56, fit: 24 },
  { id: 'spiral', name: 'Spiral tower', eye: [-37, 21.5, -6], look: [-48, 12, -24], drift: [0, 0, -3], lens: 54, fit: 8 },
  { id: 'lifts', name: 'Spiral lifts', eye: [-45, 17.5, -3], look: [-59.5, 10.5, 12], drift: [0, 0, -2], lens: 52, fit: 9 },
  { id: 'bridge', name: 'High bridge', eye: [30, 25, -34], look: [49, 14, -66], drift: [-4, 0, 0], lens: 54, fit: 14 },
  { id: 'induct', name: 'Induction', eye: [supplyX(1) + 9, 8, 21], look: [X + 1, 3.2, -6], drift: [-3, -1, -4], lens: 46, fit: 10 },
  { id: 'loop', name: 'Along the loop', eye: [X - 1.1, 5.5, -22], look: [X, 3.2, -70], drift: [0, 0, -24], lens: 50, fit: 6 },
  { id: 'chute', name: 'Chutes', eye: [X + 8.5, 4.4, -38], look: [X + 2.4, 1.9, -47], drift: [0, 0, -5], lens: 44, fit: 5 },
  { id: 'docks', name: 'Inbound docks', eye: [-56.6, 6.4, -20], look: [-78, 1.5, -44], drift: [0, 0, -12], lens: 50, fit: 10 },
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
