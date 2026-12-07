// The clay block: soft and plastic. It flows out flat like dough,
// its sides roll into a round lip, and the lip splits at the edge.
// Units: scene units (1 is 100 mm).

// Tuning, edited by the Dev sheet.
// w, h, d: block size. round: edge radius. yield: the load where it flows.
// end: the cake height at the press limit. bulge: the lip size.
export const CLAY = { w: 0.62, h: 0.5, d: 0.46, round: 0.07, yield: 0.04, end: 0.13, bulge: 0.28 };
const GIVE = 0.004;
// Clay sticks to the plates, so a thin cake grips hard.
const GRIP = 0.5;
// The block's plan shape: a superellipse, square at first.
const N0 = 10;

function flow(h: number) {
  const ratio = CLAY.h / h, r = Math.sqrt(CLAY.w * CLAY.d / Math.PI * ratio);
  return (1 + Math.log(ratio)) ** 0.15 * ratio * (1 + GRIP * 2 * r / (3 * h));
}
// Force against crush depth: soft all the way, then hard as a thin cake.
export function clayLoad(d: number) {
  if (d <= 0) return 0;
  if (d < GIVE) return CLAY.yield * d / GIVE;
  const p = Math.log(1 / CLAY.yield) / Math.log(flow(CLAY.end) / flow(CLAY.h));
  return CLAY.yield * (flow(CLAY.h - d + GIVE) / flow(CLAY.h)) ** p;
}

// The gamma function, Lanczos form.
const LG = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function gamma(x: number): number {
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x));
  x -= 1;
  let a = 0.99999999999980993;
  const t = x + 7.5;
  LG.forEach((c, i) => { a += c / (x + i + 1); });
  return Math.sqrt(2 * Math.PI) * t ** (x + 0.5) * Math.exp(-t) * a;
}
// The area of a superellipse with unit half axes.
export const superArea = (n: number) => 4 * gamma(1 + 1 / n) ** 2 / gamma(1 + 2 / n);
// The superellipse radius at angle t.
export const superR = (t: number, a: number, b: number, n: number) =>
  (Math.abs(Math.cos(t) / a) ** n + Math.abs(Math.sin(t) / b) ** n) ** (-1 / n);

// The cake at crush depth d. Volume stays: as it thins, it spreads,
// rounds off in plan, and the side swells into a lip.
export function clayShape(d: number) {
  const h = Math.max(0.02, CLAY.h - d), e = Math.log(CLAY.h / h);
  const n = 2.2 + (N0 - 2.2) * Math.exp(-1.5 * e);
  const aspect = 1 + (CLAY.w / CLAY.d - 1) * Math.exp(-e);
  const lip = CLAY.bulge * (1 - Math.exp(-2.5 * e));
  const barrel = 1 + 4 * lip / 3 + 8 * lip * lip / 15;
  const vol = superArea(N0) * CLAY.w / 2 * CLAY.d / 2 * CLAY.h;
  const b = Math.sqrt(vol / (h * barrel) / (superArea(n) * aspect));
  return { h, a: aspect * b, b, n, lip, e };
}
