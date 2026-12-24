// The light of the field for the kit: on the asphalt, on the streets and in the haze.
import { type N, T } from '../gpu.ts';
import { setLook } from '../site.ts';
import { cellX, COLS, EDGE, FACE, STREET } from './dims.ts';
import { cone, HANG, inCabin, lampLevel, lampsBy, onField } from './lampmap.ts';

const { abs, If, length, max, smoothstep, vec3 } = T, WALL = cellX(0) - FACE, OUT = cellX(COLS - 1);
setLook({
  inside: (p: N) => max(onField(p), inCabin(p)),
  level: (p: N) => lampLevel(p),
  // The cabins stop the street lamps.
  outside: (p: N) => smoothstep(-0.12, 0.02, p.y).mul(smoothstep(OUT - 1, OUT + 2, abs(p.x))),
  air: {
    light: (p, d, { lamp, street }) => {
      const out = vec3(0).toVar();
      If(p.x.lessThan(WALL), () => { out.assign(street(p, d)); }).Else(() => {
        const sum = T.float(0).toVar();
        for (const { at, on } of lampsBy(p)) {
          const q = at.sub(p).toVar(), away = length(q).toVar();
          sum.addAssign(on.mul(cone(q.div(max(away, 1e-3)))).div(max(away, 0.6)));
        }
        out.assign(lamp.mul(sum).mul(onField(p)).mul(0.079577 * 2));
      });
      return out;
    },
    street: { lo: [WALL - 13, STREET, -14], hi: [WALL, 7, 14] },
    rooms: [{ lo: [-EDGE.x + 5, STREET, EDGE.back], hi: [EDGE.x - 5, HANG.y, EDGE.front], open: true }],
  },
});
