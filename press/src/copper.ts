// The copper slug: a short solid cylinder. It never breaks: it yields,
// barrels out and flattens to a disc, harder and harder to press.
// Units: scene units (1 is 100 mm).

// Tuning, edited by the Dev sheet.
// r, h: slug radius and height. yield: the load where it starts to flow.
// end: the disc height where the press reaches its limit. bulge: barrel size.
export const SLUG = { r: 0.28, h: 0.6, yield: 0.15, end: 0.14, bulge: 0.2 };
// The elastic depth before it flows.
const GIVE = 0.003;
// Friction at the plates: a thin, wide disc grips harder.
const GRIP = 0.2;

// Hardened flow stress times contact area times plate friction, at height h.
function flow(h: number) {
  const ratio = SLUG.h / h, r = SLUG.r * Math.sqrt(ratio);
  return (1 + Math.log(ratio)) ** 0.25 * ratio * (1 + GRIP * 2 * r / (3 * h));
}

// Force against crush depth, scaled so the yield and the end land where set.
export function slugLoad(d: number) {
  if (d <= 0) return 0;
  if (d < GIVE) return SLUG.yield * d / GIVE;
  const p = Math.log(1 / SLUG.yield) / Math.log(flow(SLUG.end) / flow(SLUG.h));
  return SLUG.yield * (flow(SLUG.h - d + GIVE) / flow(SLUG.h)) ** p;
}

// The slug at crush depth d: its height, its middle radius, its bulge.
// Volume stays: the barrel middle swells as the faces grip the plates.
export function slugShape(d: number) {
  const h = Math.max(0.02, SLUG.h - d), ratio = SLUG.h / h;
  const b = SLUG.bulge * (1 - Math.exp(-3 * Math.log(ratio)));
  const rm = SLUG.r * Math.sqrt(ratio) / Math.sqrt(1 + 4 * b / 3 + 8 * b * b / 15);
  return { h, rc: rm, b };
}
// The radius at s, from -1 at the bed to 1 at the ram face.
export const slugRadius = (rc: number, b: number, s: number) => rc * (1 + b * (1 - s * s));
