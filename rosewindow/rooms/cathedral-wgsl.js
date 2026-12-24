// The cathedral in WGSL, for the ray-traced light in rays.js.
// It repeats the distance field of cathedral.js: change both together.
// tests/rosewindow-rays.test.mjs compares their numbers.

export const SCENE = /* wgsl */`
const PX = 6.5;
const BAY = 6.5;
const ZG = -0.55;
const RW = 4.5;
const WA = RW * RW;
const W2 = vec2f(4.59);
const SPL = 0.45;
const YS = 8.5;
const WC = vec3f(0.0, 11.2, 0.0);

fn sdOct(q: vec2f, r: f32) -> f32 { let p = abs(q); return max(max(p.x, p.y), (p.x + p.y) * 0.7071) - r; }

fn sdPier(p: vec3f) -> f32 {
  let rr = length(p.xz);
  let a = abs(p.xz);
  var sh = min(rr - 0.62, min(length(a - vec2f(0.66, 0.0)), length(a - vec2f(0.0, 0.66))) - 0.19);
  sh = max(sh, abs(p.y - 4.2) - 3.6);
  let base = length(vec2f(max(rr - 0.8, 0.0), p.y - 0.47)) - 0.17;
  let plinth = max(sdOct(p.xz, 1.04), p.y - 0.3);
  let cap = max(rr - 0.76 - 0.42 * smoothstep(7.7, 8.3, p.y), abs(p.y - 8.0) - 0.32);
  let aba = max(sdOct(p.xz, 1.18), abs(p.y - 8.42) - 0.12);
  return min(min(sh, base), min(plinth, min(cap, aba)));
}
fn sdArcade(p: vec3f) -> f32 {
  let ax = abs(p.x - PX);
  var d = min(ax - 0.45, max(ax - 0.58, abs(p.y - 14.15) - 0.13));
  d = max(d, YS - 0.2 - p.y);
  let u = abs(p.z - 3.25 - BAY * floor((p.z - 3.25) / BAY + 0.5));
  let hs = BAY * 0.5 - 0.62;
  let v = p.y - YS;
  let open = select(u - hs, length(vec2f(u + hs, v)) - 2.0 * hs, v > 0.0);
  return max(d, -open);
}
fn sdWall(p: vec3f) -> f32 {
  let rr = length(p.xy - WC.xy);
  let hole = max(rr - RW - SPL * clamp((p.z - ZG) / -ZG, 0.0, 1.0), ZG - p.z);
  return max(p.z, -hole);
}
const PEWX = vec2f(3.1, 1.92);
const PEWZ = vec3f(13.0, 1.0, 10.0);
fn sdBox2(p: vec2f, b: vec2f) -> f32 { let d = abs(p) - b; return length(max(d, vec2f(0.0))) + min(max(d.x, d.y), 0.0); }
fn sdPew(p: vec3f) -> f32 {
  let ax = abs(p.x);
  let side = max(sdBox2(p.zy - vec2f(0.04, 0.5), vec2f(0.3, 0.52)), 0.44 - length(p.zy - vec2f(-0.27, 1.03)));
  let foot = sdBox2(p.zy - vec2f(0.0, 0.2), vec2f(0.2, 0.2));
  let ends = min(max(side, abs(ax - PEWX.y) - 0.035), max(foot, ax - 0.03));
  let lean = p.z - 0.2 - (p.y - 0.44) * 0.16;
  let back = sdBox2(vec2f(lean, p.y - 0.66), vec2f(0.014, 0.26));
  let rail = sdBox2(vec2f(lean, p.y - 0.93), vec2f(0.024, 0.026)) - 0.008;
  let ledge = sdBox2(vec2f(lean - 0.07, p.y - 0.74), vec2f(0.06, 0.01));
  let seat = sdBox2(p.zy - vec2f(-0.01, 0.44), vec2f(0.21, 0.016)) - 0.006;
  let run = max(min(min(back, rail), min(ledge, seat)), ax - PEWX.y);
  return min(ends, run);
}
fn sdPews(p: vec3f) -> f32 {
  var q = vec3f(abs(p.x) - PEWX.x, p.y, p.z - PEWZ.x);
  let mid = PEWZ.y * PEWZ.z * 0.5;
  let b = abs(q - vec3f(0.0, 0.5, mid)) - vec3f(PEWX.y + 0.1, 0.6, mid + 0.45);
  let far = max(b.x, max(b.y, b.z));
  if (far > 0.4) { return far; }
  q.z -= PEWZ.y * clamp(floor(q.z / PEWZ.y + 0.5), 0.0, PEWZ.z);
  return min(sdPew(q), max(0.66 - abs(q.z), 0.16));
}
const SCY = 2.65;
const SCG = 0.22;
fn sconceAt(p: vec3f) -> vec3f {
  let row = clamp(floor(p.z / BAY + 0.5), 1.0, 6.0);
  return vec3f(PX - 0.85 - abs(p.x), p.y - SCY, p.z - BAY * row);
}
fn candleTop(i: f32) -> f32 { return select(select(0.26, 0.2, i < 0.0), 0.33, i == 0.0); }
fn sdWax(s: vec3f) -> f32 {
  let i = clamp(floor(s.z / SCG + 0.5), -1.0, 1.0);
  let r = length(vec2f(s.x - 0.32, s.z - i * SCG));
  let top = candleTop(i);
  return max(r - 0.027, abs(s.y - 0.5 * top) - 0.5 * top);
}
fn sdIron(s: vec3f) -> f32 {
  let strap = max(sdBox2(s.xy - vec2f(0.0, -0.12), vec2f(0.022, 0.34)), abs(s.z) - 0.04);
  let bands = max(length(s.xz + vec2f(0.19, 0.0)) - 0.206, abs(abs(s.y + 0.12) - 0.24) - 0.022);
  let e = s.xy - vec2f(0.02, 0.0);
  let arm = max(length(vec2f(length(e) - 0.3, s.z)) - 0.014, max(-e.x, e.y));
  let bar = max(length(s.xy - vec2f(0.32, 0.0)) - 0.013, abs(s.z) - SCG);
  let i = clamp(floor(s.z / SCG + 0.5), -1.0, 1.0);
  let r = length(vec2f(s.x - 0.32, s.z - i * SCG));
  let top = candleTop(i);
  let pan = max(r - 0.066 - 0.4 * (s.y - 0.02), abs(s.y - 0.025) - 0.013);
  let wick = max(r - 0.005, abs(s.y - top) - 0.028);
  return min(min(min(strap, bands), min(arm, bar)), min(pan, wick));
}
fn sdSconces(p: vec3f) -> f32 {
  let s = sconceAt(p);
  let b = abs(s - vec3f(0.0, -0.05, 0.0)) - vec3f(0.45, 0.48, 0.34);
  let far = max(b.x, max(b.y, b.z));
  if (far > 0.25) { return far; }
  let gap = max(0.14 - abs(s.z - SCG * clamp(floor(s.z / SCG + 0.5), -1.0, 1.0)), 0.035);
  return min(min(sdIron(s), sdWax(s)), gap);
}
fn mapRoom(p: vec3f) -> f32 {
  let q = vec3f(abs(p.x), p.y, p.z);
  var d = min(p.y, sdWall(p));
  d = min(d, 44.0 - p.z);
  d = min(d, 13.5 - q.x);
  d = min(d, max(10.6 - p.y, PX + 0.45 - q.x));
  d = min(d, max(2.0 * PX - length(vec2f(q.x + PX, p.y - 19.0)), 19.0 - p.y));
  d = min(d, sdArcade(q));
  let l = vec3f(q.x - PX, p.y, p.z - BAY * clamp(floor(p.z / BAY + 0.5), 0.0, 6.0));
  return min(d, min(sdPier(l), sdPews(p)));
}
fn map(p: vec3f) -> f32 { return min(mapRoom(p), sdSconces(p)); }
fn glassEdge(xy: vec2f) -> f32 { return length(xy - WC.xy) - RW; }
`;

// The rays also meet the sconces, which the probes leave out.
export const ALBEDO = /* wgsl */`
fn giAlbedo(p: vec3f, n: vec3f) -> vec3f {
  let s = sconceAt(p);
  if (sdWax(s) < 0.01) { return vec3f(0.72, 0.64, 0.47); }
  if (sdIron(s) < 0.01) { return vec3f(0.08); }
  if (sdPews(p) < 0.03) { return vec3f(0.44, 0.29, 0.165); }
  if (p.y < 0.03) { return vec3f(0.31, 0.29, 0.255); }
  return vec3f(0.46, 0.425, 0.355) * mix(0.68, 1.0, smoothstep(0.0, 1.6, p.y));
}
`;

// Metres that the longest ray runs: the nave is 44 long and 25 high.
export const FAR = 60;
