// The sponge cake: two sponges with cream and jam between, a domed top.
// It squashes a long way, stays half flat, and only half springs back.
// Units: scene units (1 is 100 mm).

// Tuning, edited by the Dev sheet.
// r: radius. h: full height. dome: the top's rise. fill: the cream layer.
// plateau: the load while the crumb collapses. dense: the strain where it locks.
export const CAKE = { r: 0.5, h: 0.6, dome: 0.05, fill: 0.05, plateau: 0.07, dense: 0.85 };
// The crumb gives at this strain, and packs from this strain.
const SOFT = 0.05, PACK = 0.6;

// Force against crush depth, as foam: a short stiff part, a long soft
// plateau while the cells collapse, then a steep climb as it packs.
export function cakeLoad(d: number) {
  if (d <= 0) return 0;
  const e = d / CAKE.h, p = CAKE.plateau;
  if (e < SOFT) return p * e / SOFT;
  const top = p * 1.6;
  if (e < PACK) return p + (top - p) * (e - SOFT) / (PACK - SOFT);
  return top * Math.exp(Math.log(1 / top) * (e - PACK) / (CAKE.dense - PACK));
}
// Half the crush comes back when the ram lifts.
export const cakeBack = (dmax: number) => dmax / 2;

// Heights at crush depth d: the dome flattens first, then the sponges.
// The cream does not squash.
export function cakeLayers(d: number) {
  const dome = Math.max(0, CAKE.dome - d), rest = Math.max(0, d - CAKE.dome);
  const sponge0 = (CAKE.h - CAKE.dome - CAKE.fill) / 2;
  const sponge = Math.max(0.005, sponge0 - rest / 2);
  return { sponge, dome, squeeze: 1 - sponge / sponge0 };
}
