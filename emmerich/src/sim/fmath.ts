// Bit-stable maths for the simulation.
// Only + - * / and exact Math helpers are used, so every engine agrees.

const PI = 3.141592653589793;
const HALF_PI = 1.5707963267948966;
const LN2 = 0.6931471805599453;
const SQRT1_2 = 0.7071067811865476;

function sinPoly(r: number) {
  const r2 = r * r;
  return r * (1 - r2 / 6 * (1 - r2 / 20 * (1 - r2 / 42 * (1 - r2 / 72 * (1 - r2 / 110 * (1 - r2 / 156))))));
}

function cosPoly(r: number) {
  const r2 = r * r;
  return 1 - r2 / 2 * (1 - r2 / 12 * (1 - r2 / 30 * (1 - r2 / 56 * (1 - r2 / 90 * (1 - r2 / 132 * (1 - r2 / 182))))));
}

// Reduce x to [-pi/4, pi/4] plus a quadrant.
function reduce(x: number) {
  const k = Math.round(x / HALF_PI);
  return [x - k * HALF_PI, ((k % 4) + 4) % 4];
}

export function fsin(x: number) {
  const [r, q] = reduce(x);
  if (q === 0) return sinPoly(r);
  if (q === 1) return cosPoly(r);
  if (q === 2) return -sinPoly(r);
  return -cosPoly(r);
}

export function fcos(x: number) {
  const [r, q] = reduce(x);
  if (q === 0) return cosPoly(r);
  if (q === 1) return -sinPoly(r);
  if (q === 2) return -cosPoly(r);
  return sinPoly(r);
}

function pow2(k: number) {
  let p = 1;
  const base = k < 0 ? 0.5 : 2;
  for (let i = Math.abs(k); i > 0; i--) p *= base;
  return p;
}

export function fexp(x: number) {
  if (x > 709) return Infinity;
  if (x < -745) return 0;
  const k = Math.round(x / LN2);
  const r = x - k * LN2;
  // Taylor series in Horner form; |r| <= ln2 / 2.
  let s = 1;
  for (let n = 14; n >= 1; n--) s = 1 + (r / n) * s;
  return s * pow2(k);
}

export function flog(x: number) {
  if (!(x > 0)) return x === 0 ? -Infinity : NaN;
  let m = x;
  let e = 0;
  while (m > 2) { m /= 2; e++; }
  while (m < 1) { m *= 2; e--; }
  // Centre the mantissa on 1 so the series converges fast.
  if (m > 1 / SQRT1_2) { m /= 2; e++; }
  const s = (m - 1) / (m + 1);
  const s2 = s * s;
  let sum = 0;
  for (let n = 21; n >= 1; n -= 2) sum = 1 / n + s2 * sum;
  return 2 * s * sum + e * LN2;
}

export function fpow(a: number, b: number) {
  if (b === 0) return 1;
  if (a === 0) return 0;
  return fexp(b * flog(a));
}

const TAN_PI_12 = 0.2679491924311227;
const INV_SQRT3 = 0.5773502691896257;

// Returns atan(t) / t = 1 - t2/3 + t2^2/5 - ...
function seriesAtan(t2: number) {
  let s = 0;
  for (let n = 25; n >= 1; n -= 2) s = 1 / n - t2 * s;
  return s;
}

function fatan(t: number) {
  const neg = t < 0;
  let a = neg ? -t : t;
  let base = 0;
  if (a > 1) { a = 1 / a; base = -1; }
  let off = 0;
  // Shift by pi/6 to keep the series argument under tan(pi/12).
  if (a > TAN_PI_12) { a = (a - INV_SQRT3) / (1 + a * INV_SQRT3); off = PI / 6; }
  let r = off + a * seriesAtan(a * a);
  if (base === -1) r = HALF_PI - r;
  return neg ? -r : r;
}

export function fatan2(y: number, x: number) {
  if (x === 0 && y === 0) return 0;
  if (x === 0) return y > 0 ? HALF_PI : -HALF_PI;
  const a = fatan(y / x);
  if (x > 0) return a;
  return y >= 0 ? a + PI : a - PI;
}
