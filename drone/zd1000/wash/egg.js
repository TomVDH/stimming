// The easter egg: a face cut-out stands behind one pane, hidden by the dirt.
// Its eyes turn to follow the pointer across the wall.
import { TextureLoader, SRGBColorSpace, Vector2, Vector3 } from 'three/webgpu';
import { texture, uniform, vec2, vec3, float, floor, hash, smoothstep, length, normalize, mix, min, select } from 'three/tsl';
import { WALL, partAt } from './layout.js';

const F = WALL.floor, BAY = WALL.bay, SILL = WALL.sill;
// The cut-out in metres, and its depth behind the glass.
const H = 1.7, W = H * 342 / 422, DEPTH = 0.35;
// Eye centres in the image's UV, v up, and the white's radius as a share of its height.
const EYES = [[0.1257, 0.4917, 0.0889], [0.4649, 0.4893, 0.0972]];
const IRIS = vec3(0.16, 0.07, 0.025), PUPIL = vec3(0.01), GLINT = vec3(0.95);

/**
 * @param {{ near?: number, every?: boolean }} [o]
 *   near: a height in metres; the face's pane is within two floors of it.
 *   every: a face behind every pane, for a look check.
 */
export function createEgg({ near = WALL.h / 2, every = false } = {}) {
  const tex = new TextureLoader().load(new URL('./egg.webp', import.meta.url).href);
  tex.colorSpace = SRGBColorSpace;
  const U = {
    blink: uniform(0),
    hit: uniform(new Vector3()),
    // The wall point the eyes look at, in metres.
    look: uniform(new Vector2(WALL.w / 2, WALL.h / 2)),
    // The one pane on this visit: bay, floor, and 1 for every pane.
    pane: uniform(new Vector3(
      Math.floor(Math.random() * Math.round(WALL.w / BAY)),
      Math.floor(near / F) - 2 + Math.floor(Math.random() * 4),
      every ? 1 : 0))
  };
  const t = texture(tex);
  let nextBlink = 2 + Math.random() * 3;
  function update(dt, pointer, pose, shot, still, idle) {
    const eye = U.look.value, hit = U.hit.value;
    const ease = 1 - Math.exp(-6 * dt);
    eye.x += ((pointer?.[0] ?? pose.x) - eye.x) * ease;
    eye.y += ((pointer?.[1] ?? pose.y) - eye.y) * ease;
    if (still) { U.blink.value = hit.z = 0; return; }
    const onGlass = shot && partAt(...shot.hit) === 'glass';
    if (onGlass) {
      hit.x = Math.floor(shot.hit[0] / BAY);
      hit.y = Math.floor(shot.hit[1] / F);
    }
    hit.z += ((onGlass ? 0.72 : 0) - hit.z) * (1 - Math.exp(-(onGlass ? 18 : 6) * dt));
    // Leave the eyes open when the frame loop sleeps.
    nextBlink -= dt;
    if (nextBlink < -0.14) nextBlink = 2.5 + Math.random() * 4;
    U.blink.value = idle > 28 ? 0 : Math.max(0, 1 - Math.abs(nextBlink) / 0.14);
  }

  /**
   * The room light with the face over it, where a pane holds one.
   * @param {any} p pane point in wall metres
   * @param {any} d view ray into the wall
   * @param {any} c the room's light
   */
  function over(p, d, c) {
    const bx = floor(p.x.div(BAY)), k = floor(p.y.div(F));
    const id = bx.mul(17.31).add(k.mul(61.7));
    // Only the washable wall holds faces.
    const one = bx.equal(U.pane.x).and(k.equal(U.pane.y)).or(U.pane.z.greaterThan(0.5));
    const pick = one.and(p.x.greaterThanEqual(0)).and(p.x.lessThan(WALL.w));
    const squint = select(bx.equal(U.hit.x).and(k.equal(U.hit.y)), U.hit.z, float(0));
    const open = U.blink.max(squint).oneMinus();
    // The view ray meets the cut-out's plane behind the glass.
    const q = p.add(d.xy.mul(float(DEPTH).div(d.z.negate().max(0.2))));
    // Each face stands at its own spot in its pane.
    const o = vec2(bx.mul(BAY).add(0.3).add(hash(id.add(3.1)).mul(BAY - 0.6 - W)), k.mul(F).add(SILL + 0.3).add(hash(id.add(7.7)).mul(0.5)));
    const m = q.sub(o), uv = m.div(vec2(W, H));
    const inside = uv.x.greaterThan(0).and(uv.x.lessThan(1)).and(uv.y.greaterThan(0)).and(uv.y.lessThan(1));
    const s = t.sample(uv.clamp(0, 1));
    let col = s.rgb;
    for (const [ex, ey, er] of EYES) {
      const r = er * H, ce = vec2(ex * W, ey * H);
      // The pupil swings toward the look point, further as it is further off.
      const to = U.look.sub(o.add(ce)).add(vec2(1e-4, 0));
      const off = normalize(to).mul(min(length(to).div(2.5), 1)).mul(r * 0.42);
      const e = m.sub(ce), dp = length(e.sub(off));
      // Pupils stay inside the white.
      const inWhite = float(1).sub(smoothstep(r * 0.86, r * 0.9, length(e)));
      const iris = float(1).sub(smoothstep(r * 0.46, r * 0.5, dp));
      const pupil = float(1).sub(smoothstep(r * 0.24, r * 0.27, dp));
      const glint = float(1).sub(smoothstep(r * 0.08, r * 0.11, length(e.sub(off).sub(vec2(r * 0.16, r * 0.18)))));
      col = mix(col, IRIS, iris.mul(inWhite));
      col = mix(col, PUPIL, pupil.mul(inWhite));
      col = mix(col, GLINT, glint.mul(inWhite));
      // The lids meet along a curved ink line.
      const u = e.div(r);
      const seam = u.y.sub(u.x.mul(u.x).mul(0.16)).add(0.08).abs();
      const edge = seam.sub(open.mul(1.28));
      const lid = smoothstep(-0.05, 0.02, edge).mul(smoothstep(0.9, 1.04, length(u)).oneMinus());
      col = mix(col, mix(PUPIL, vec3(0.44, 0.19, 0.11), smoothstep(0.04, 0.12, edge)), lid);
    }
    const a = select(pick.and(inside), s.a, float(0));
    // The cut-out stands close to the glass, in daylight: brighter than the dim room.
    return mix(c, col.mul(2.4), a);
  }

  return { U, update, over, dispose: () => tex.dispose() };
}
