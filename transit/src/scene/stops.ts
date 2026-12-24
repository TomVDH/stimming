// The square's six bus stops: the marks on the road, the shelters and the poles.
import { BAYS, FLOOR, SHELTER, shelterOf, SQUARE } from '../dims.ts';
import type { Bay } from '../dims.ts';
import { box, into } from './grey.ts';

const Y = FLOOR.pavement, LINE = 0.06;
/** True where a stop has its own line on the road, for x from a to b. */
export const inBay = (near: boolean, a: number, b: number) => BAYS[near ? 'near' : 'far'].some(({ front, long }) => {
  const rear = near ? front - long : front + long;
  return Math.max(a, b) > Math.min(front, rear) - 1 && Math.min(a, b) < Math.max(front, rear) + 1;
});

/** One stop. out points from the kerb to the people, in z. dir is the way of the bus. */
function stop(kerb: number, lane: number, out: 1 | -1, dir: 1 | -1, bay: Bay) {
  const { front, long } = bay;
  const a = front + dir * 0.6, b = front - dir * (long + 0.6), at = (d: number) => kerb + out * d;
  // A line on three sides marks the bay.
  box('paint', a, b, 0, 0.02, lane - LINE, lane + LINE);
  for (const x of [a, b]) box('paint', x - LINE, x + LINE, 0, 0.02, lane, at(-0.1));
  // A pale strip warns at the edge.
  box('paint', a, b, Y, Y + 0.015, at(0.45), at(0.85));
  // The pole stands at the front door, with a flag across the way.
  const p = front - dir * 0.3;
  box('steel', p - 0.04, p + 0.04, Y, 2.9, at(0.95), at(1.03));
  box('sign', p - 0.03, p + 0.03, 2.35, 2.9, at(1.03), at(1.5));
  // The shelter: posts, a glass back, one side, a flat roof and a bench.
  const [x0, x1] = shelterOf(bay, dir), mid = (x0 + x1) / 2, { roof, back, bench } = SHELTER;
  box('steel', x0 - 0.2, x1 + 0.2, 2.5, 2.62, at(roof), at(back + 0.15));
  for (let x = x0; x < x1 + 0.1; x += 2.4) box('steel', x - 0.04, x + 0.04, Y, 2.5, at(back - 0.04), at(back + 0.04));
  into('pane', () => box('glass', x0 + 0.06, x1 - 0.06, 0.45, 2.3, at(back - 0.015), at(back + 0.015)));
  box('steel', mid - 1.1, mid + 1.1, Y + 0.42, Y + 0.48, at(back - bench), at(back - 0.2));
  for (const x of [mid - 0.9, mid + 0.9]) box('steel', x - 0.04, x + 0.04, Y, Y + 0.42, at(back - 0.45), at(back - 0.35));
}
/** Adds the stops to the square. */
export function stops() {
  const { busOut, busIn } = SQUARE;
  for (const b of BAYS.near) stop(busOut[0], (busOut[0] + busOut[1]) / 2, 1, 1, b);
  for (const b of BAYS.far) stop(busIn[1], (busIn[0] + busIn[1]) / 2, -1, -1, b);
}
