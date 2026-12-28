// The light of the Autostacker for the kit: on the floors, on the streets and in the haze.
import { type N, T } from '../gpu.ts';
import { setLook } from '../site.ts';
import { BASE, BELT, cellX, FACE, HOUSE, STREET } from './dims.ts';
import { atBelts, inRooms, lampLevel, onFloors, tubeBy } from './lampmap.ts';

const { abs, clamp, If, length, max, mix, smoothstep, vec3 } = T, WALL = cellX(0) - FACE;
setLook({
  inside: (p: N) => max(max(onFloors(p), inRooms(p)), atBelts(p)),
  level: (p: N) => lampLevel(p),
  // The end walls stop the street lamps.
  outside: (p: N) => smoothstep(-0.12, 0.02, p.y).mul(smoothstep(-WALL - 1.6, -WALL - 0.2, abs(p.x))),
  air: {
    light: (p, d, { lamp, street }) => {
      const out = vec3(0).toVar();
      If(p.x.lessThan(WALL), () => { out.assign(street(p, d)); }).Else(() => {
        const { at, on } = tubeBy(p), q = at.sub(p).toVar(), away = length(q).toVar();
        out.assign(lamp.mul(on).mul(mix(0.2, 1, clamp(q.y.div(away).mul(2).add(0.4), 0, 1))).div(max(away, 0.4)).mul(max(onFloors(p), atBelts(p))).mul(0.079577));
      });
      return out;
    },
    street: { lo: [WALL - 13, STREET, BELT - 4], hi: [WALL, 7, BELT + 4] },
    rooms: [{ lo: [-HOUSE.x, STREET, HOUSE.back], hi: [HOUSE.x, HOUSE.top, HOUSE.cut], open: true }, { lo: [-HOUSE.x, STREET, HOUSE.cut], hi: [HOUSE.x, BASE - 0.4, 7], open: true }],
  },
});
