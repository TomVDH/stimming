// The screw's light for the kit: on the ramps, on the street and in the haze.
import { type N, T } from '../gpu.ts';
import { setLook } from '../site.ts';
import { HEAD, HOLE, PIT } from './dims.ts';
import { band, cellAt, coilAt, collar, foot, inside, lampAt, lampLevel, toCollar, toFoot, toTube, wayOf } from './lampmap.ts';

const { clamp, If, length, max, mix, round, smoothstep, vec3 } = T;
setLook({
  inside: (p: N) => inside(p),
  level: (p: N) => lampLevel(p),
  // The plaza keeps the street lamps out of the pit.
  outside: (p: N) => smoothstep(-0.12, 0.02, p.y),
  air: {
    light: (p, d, { lamp, street }) => {
      const out = vec3(0).toVar(), far = length(p.xz).toVar();
      If(far.greaterThan(HOLE), () => { out.assign(street(p, d)); }).Else(() => {
        const down = (q: N, away: N) => mix(0.25, 1, clamp(q.y.div(away).mul(2).add(0.4), 0, 1));
        // The tube of this cell. Its light dies out at the edge of the room.
        const { a, c } = coilAt(p), at = cellAt(a, c).toVar(), n = round(at).toVar(), q = toTube(p, wayOf(a, at, n), n).toVar(), away = length(q).toVar();
        const cell = lampAt(c, n).mul(band(p)).mul(down(q, away)).div(max(away, 0.3));
        // The tube at the nut.
        const l = toCollar(p).toVar(), gap = length(l).toVar();
        const nut = collar.mul(0.5).div(max(gap, 0.3)).mul(smoothstep(2, 6, gap).oneMinus());
        const low = toFoot(p).length().toVar(), base = foot.mul(0.6).div(max(low, 0.4)).mul(smoothstep(3, 9, low).oneMinus());
        out.assign(lamp.mul(cell.add(nut).add(base)).mul(smoothstep(HOLE - 1, HOLE, far).oneMinus()).mul(0.079577));
      });
      return out;
    },
    street: { lo: [-HOLE - 11, 0.14, -9], hi: [-HOLE - 0.02, 7, 9] },
    rooms: [{ lo: [-HOLE, PIT, -HOLE], hi: [HOLE, HEAD, HOLE], round: true, open: true }],
  },
});
