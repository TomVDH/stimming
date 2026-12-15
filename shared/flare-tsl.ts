// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Shared TSL: lens flare, FLARE in flare.js word for word, for WebGPURenderer.
// K: flare.js FLARE. The names drop the fl prefix: flOrb is orb.
// Each part is a plain function over nodes; call it inside Fn().
// uv and src are 0 to 1 on the frame, with y up as in GLSL.
//   const F = makeFlare(TSL);
//   const d = F.offset(uv, src, asp, 1);
//   c = c.add(col.mul(F.orb(d, 20)));

/** The flare's parts as TSL. T is the three/tsl namespace. */
export function makeFlare(T) {
  const { vec2, vec3, vec4, float, length, exp, abs, dot, max, min, mix, clamp, select } = T;
  const VEIL = vec3(0.025, 0.08, 0.4), ORANGE = vec3(1, 0.42, 0.1), CREAM = vec3(1, 0.93, 0.8), COOL = vec3(0.85, 0.8, 1);
  // Buoy Business: streak thinness, streak length, orb fall, ghost spread.
  const BB = [209, 0.22, 20, 1];
  const BB_STREAK = 5.6, BB_GHOST = 3.3;
  const offset = (uv, src, asp, size) => {
    const d = uv.sub(src).div(size);
    return vec2(d.x.mul(asp), d.y);
  };
  const veil = (d, amp = VEIL) => {
    const r = length(vec2(d.x.mul(0.6), d.y));
    return amp.x.mul(exp(r.mul(-1.5))).add(amp.y.mul(exp(r.mul(-5)))).add(amp.z.mul(exp(r.mul(-22))));
  };
  const streak = (d, amp, fall, len) => {
    const ay = abs(d.y);
    const line = amp.x.mul(exp(ay.mul(fall.x).negate())).add(amp.y.mul(exp(ay.mul(fall.y).negate()))).add(amp.z.mul(exp(ay.mul(fall.z).negate())));
    return line.mul(exp(abs(d.x).negate().div(len)));
  };
  const ghost = (uv, at, asp, r) => {
    const g = uv.sub(at).mul(vec2(asp, 1));
    return exp(dot(g, g).negate().div(float(r).mul(r)));
  };
  const ghosts = (uv, src, asp, size, spread, back) => {
    const toC = vec2(0.5).sub(src).mul(spread);
    return ghost(uv, src.add(toC.mul(0.7)), asp, float(size).mul(0.05)).mul(0.9)
      .add(ghost(uv, src.add(toC.mul(1.4)), asp, float(size).mul(0.09)).mul(0.6))
      .add(ghost(uv, src.add(toC.mul(2.2)), asp, float(size).mul(0.15)).mul(0.4))
      .add(ghost(uv, src.sub(toC.mul(0.45)), asp, float(size).mul(0.03)).mul(float(back).mul(0.5)));
  };
  // Warmth above 0 pulls to deep orange; below 0, to cream.
  const warm = (col, warmth) => {
    const w = float(warmth);
    const t = max(mix(col, select(w.greaterThan(0), ORANGE, CREAM), clamp(abs(w), 0, 1)), 0);
    const g = min(t.y, t.x);
    return vec3(t.x, g, min(t.z, g));
  };
  const screen = (base, add) => float(1).sub(float(1).sub(base).mul(float(1).sub(min(add, 1))));
  const flare = (uv, src, asp, col, size, k) => {
    const d = offset(uv, src, asp, size);
    return col.mul(veil(d)).mul(k.x)
      .add(mix(col, COOL, 0.25).mul(streak(d, vec3(0.9, 0.3, 0.07), vec3(34, 9, 2.6), 1.4)).mul(k.y))
      .add(mix(col, col.mul(ORANGE), 0.4).mul(ghosts(uv, src, asp, size, 1, 1)).mul(0.12).mul(k.z));
  };
  const orb = (d, fall) => exp(length(vec2(d.x.mul(0.6), d.y)).mul(fall).negate());
  const line = (d, thin, len) => {
    const ay = abs(d.y);
    return exp(ay.mul(thin).negate()).add(exp(ay.mul(float(thin).mul(0.08)).negate()).mul(0.3)).mul(exp(abs(d.x).negate().div(len)));
  };
  const buoy = (uv, src, asp, col, size, k, look = vec4(...BB), warmth = 0) => {
    const d = offset(uv, src, asp, 1);
    const w = warm(col, warmth);
    return col.mul(orb(d, look.z.div(max(size, 1e-3)))).mul(k.x)
      .add(w.mul(line(d, look.x, look.y)).mul(BB_STREAK).mul(k.y))
      .add(w.mul(ghosts(uv, src, asp, 1, look.w, 0)).mul(BB_GHOST).mul(k.z));
  };
  return { VEIL, ORANGE, CREAM, COOL, BB, BB_STREAK, BB_GHOST, offset, veil, streak, ghost, ghosts, warm, screen, flare, orb, line, buoy };
}
