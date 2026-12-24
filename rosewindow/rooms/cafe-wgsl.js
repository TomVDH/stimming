// The café in WGSL, for the ray-traced light in rays.js.
// It repeats the distance field of cafe.js: change both together.
// tests/rosewindow-rays.test.mjs compares their numbers.

export const SCENE = /* wgsl */`
const ZG = -0.12;
const WC = vec3f(0.0, 2.35, 0.0);
const W2 = vec2f(4.4, 2.2);
const WA = 10.0;
const SIDE = 4.74;
const TOP = 5.25;
const BACK = 13.0;
const MX = 4.8;
const PITCH = 2.6;
const MZ = 1.95;
const COL = vec2f(2.6, 5.4);

// smoothstep() with its edges the other way round.
fn fall(hi: f32, lo: f32, x: f32) -> f32 { return 1.0 - smoothstep(lo, hi, x); }
fn sdBox2(p: vec2f, b: vec2f) -> f32 { let d = abs(p) - b; return length(max(d, vec2f(0.0))) + min(max(d.x, d.y), 0.0); }
fn glassEdge(xy: vec2f) -> f32 {
  let q = vec2f(abs(xy.x), xy.y - 2.35);
  let b = vec2f(4.2, 2.05);
  let r = select(0.03, 1.1, q.y > 0.0);
  let d = abs(q) - b + r;
  return length(max(d, vec2f(0.0))) + min(max(d.x, d.y), 0.0) - r;
}
fn mirrorEdge(zy: vec2f) -> f32 {
  let k = clamp(floor((zy.x - MZ) / PITCH + 0.5), 0.0, 3.0);
  let q = vec2f(zy.x - MZ - k * PITCH, zy.y - 2.3);
  let b = vec2f(0.98, 1.1);
  let r = select(0.03, 0.5, q.y > 0.0);
  let d = abs(q) - b + r;
  return length(max(d, vec2f(0.0))) + min(max(d.x, d.y), 0.0) - r;
}
fn sdFront(p: vec3f) -> f32 {
  let ax = abs(p.x);
  let z = p.z + 0.05;
  let post = min(abs(ax - 0.95), abs(ax - 2.6)) - 0.05;
  let bars = min(post, abs(p.y - 2.36) - 0.045);
  let low = select(p.y - 0.5, p.y - 0.72, ax > 0.95);
  var d = max(min(bars, low), abs(z) - 0.09);
  let leaf = vec2f(ax - 0.475, p.y - 1.4);
  let door = max(abs(sdBox2(leaf, vec2f(0.415, 0.94))) - 0.055, abs(z + 0.01) - 0.045);
  let pull = max(length(vec2f(ax - 0.09, z - 0.09)) - 0.013, abs(p.y - 1.25) - 0.24);
  d = min(d, min(door, pull));
  let pan = vec2f(select(ax - 1.775, ax - 3.4, ax > 2.6), p.y - 0.36);
  let bead = length(vec2f(abs(sdBox2(pan, vec2f(0.62, 0.2))), z - 0.09)) - 0.016;
  return min(d, max(bead, 0.95 - ax));
}
fn sdEnd(p: vec3f) -> f32 {
  let hole = max(glassEdge(p.xy), ZG - p.z);
  let wall = max(p.z, -hole);
  let trim = sdBox2(vec2f(glassEdge(p.xy) - 0.09, p.z - 0.02), vec2f(0.075, 0.03)) - 0.012;
  return min(min(wall, trim), sdFront(p));
}
fn sdSide(p: vec3f) -> f32 {
  let ax = abs(p.x);
  let m = mirrorEdge(p.zy);
  var d = min(MX - ax, max(SIDE - ax, -m));
  d = min(d, sdBox2(vec2f(m - 0.045, ax - SIDE), vec2f(0.045, 0.035)) - 0.006);
  d = min(d, length(vec2f(m - 0.05, ax - 4.695)) - 0.022);
  let u = p.z - MZ - PITCH * clamp(floor((p.z - MZ) / PITCH + 0.5), -1.0, 4.0);
  let inset = 0.02 * (fall(0.012, -0.012, sdBox2(vec2f(abs(u) - 0.55, p.y - 0.6), vec2f(0.42, 0.3))));
  d = min(d, max(p.y - 1.02, SIDE - 0.05 + inset - ax) * 0.8);
  d = min(d, sdBox2(vec2f(ax - 4.68, p.y - 1.04), vec2f(0.05, 0.02)) - 0.012);
  d = min(d, max(p.y - 0.16, 4.66 - ax));
  let pz = abs(abs(u) - 0.5 * PITCH);
  d = min(d, max(sdBox2(vec2f(pz, ax - SIDE), vec2f(0.13, 0.05)) - 0.006, abs(p.y - 2.3) - 1.3));
  d = min(d, sdBox2(vec2f(max(pz - 0.13, 0.0), ax - SIDE), vec2f(0.03, 0.09)) + max(0.0, abs(p.y - 3.62) - 0.07));
  return d;
}
fn sdColumn(p: vec3f) -> f32 {
  let q = vec2f(abs(p.x) - COL.x, p.z - COL.y);
  let r = length(q);
  if (r > 0.7) { return r - 0.45; }
  let a = atan2(q.y, q.x);
  var d = r - 0.058 - 0.014 * (fall(1.3, 1.24, p.y)) - 0.003 * cos(a * 12.0) * step(p.y, 1.2);
  d = min(d, length(vec2f(max(r - 0.068, 0.0), p.y - 1.28)) - 0.024);
  d = min(d, length(vec2f(max(r - 0.075, 0.0), p.y - 0.27)) - 0.026);
  d = min(d, length(vec2f(max(r - 0.1, 0.0), p.y - 0.17)) - 0.036);
  d = min(d, max(r - 0.15, p.y - 0.13));
  let low = smoothstep(4.02, 4.2, p.y);
  let high = smoothstep(4.2, 4.42, p.y);
  let bell = select(0.07 + 0.12 * high * high * (1.0 + 0.35 * cos(a * 8.0 + 3.14)), 0.06 + 0.05 * low * low * (1.0 + 0.5 * cos(a * 8.0)), p.y < 4.2);
  d = min(d, max(r - bell, abs(p.y - 4.22) - 0.22) * 0.6);
  d = min(d, length(vec2f(max(r - 0.062, 0.0), p.y - 3.98)) - 0.022);
  return min(d, max(max(abs(q.x), abs(q.y)) - 0.19, abs(p.y - 4.47) - 0.035) - 0.008);
}
fn sdCeiling(p: vec3f) -> f32 {
  let ax = abs(p.x);
  let beam = max(abs(ax - COL.x) - 0.12, max(4.5 - p.y, 0.3 - p.z));
  let g = vec2f(abs(p.x - 1.3 * floor(p.x / 1.3 + 0.5)), abs(p.z - 0.2 - 1.3 * floor((p.z - 0.2) / 1.3 + 0.5)));
  let cof = 0.65 - max(g.x, g.y);
  let rib = max(cof - 0.07, 5.12 - p.y);
  let bead = length(vec2f(cof - 0.15, p.y - TOP)) - 0.035;
  var d = min(TOP - p.y, min(beam, min(rib, bead)));
  let wall = min(SIDE - ax, min(p.z, BACK - p.z));
  d = min(d, sdBox2(vec2f(wall, p.y - 4.8), vec2f(0.1, 0.05)) - 0.02);
  d = min(d, sdBox2(vec2f(wall, p.y - 4.97), vec2f(0.17, 0.07)) - 0.03);
  return min(d, sdBox2(vec2f(SIDE - ax, p.y - 3.78), vec2f(0.035, 0.03)) - 0.01);
}
fn sdRod(p: vec3f, a: vec3f, b: vec3f) -> f32 {
  let v = p - a;
  let w = b - a;
  return length(v - w * clamp(dot(v, w) / dot(w, w), 0.0, 1.0));
}
fn hoop(q: vec2f, r: f32, h: f32) -> f32 { return abs(select(length(vec2f(q.x, q.y - h)), q.x, q.y < h) - r); }
fn sdChair(c: vec3f) -> vec2f {
  let a = vec3f(c.xy, abs(c.z));
  let r = length(c.xz);
  var d = sdBox2(vec2f(r, c.y - 0.455), vec2f(0.19, 0.006)) - 0.014;
  d = max(d, 0.155 - r);
  d = min(d, sdRod(a, vec3f(-0.13, 0.45, 0.135), vec3f(-0.175, 0.0, 0.17)) - 0.014);
  d = min(d, sdRod(a, vec3f(0.15, 0.45, 0.15), vec3f(0.225, 0.0, 0.175)) - 0.015);
  d = min(d, length(vec2f(r - 0.205, c.y - 0.25)) - 0.009);
  let b = vec2f(a.z, c.y - 0.45);
  let lean = (c.x - 0.16 - 0.24 * b.y) * 0.97;
  let back = min(length(vec2f(hoop(b, 0.18, 0.28), lean)) - 0.0135, length(vec2f(hoop(b, 0.105, 0.2), lean)) - 0.0105);
  return vec2f(min(d, max(back, -b.y)), sdBox2(vec2f(r, c.y - 0.462), vec2f(0.158, 0.004)) - 0.002);
}
fn sdTable(q: vec3f) -> vec2f {
  let r = length(q.xz);
  let top = sdBox2(vec2f(r, q.y - 0.736), vec2f(0.322, 0.009)) - 0.005;
  let rim = sdBox2(vec2f(r - 0.332, q.y - 0.735), vec2f(0.003, 0.016)) - 0.003;
  let post = max(r - 0.022 - 0.014 * (fall(0.03, 0.0, abs(q.y - 0.42))) - 0.02 * (fall(0.4, 0.2, q.y)), abs(q.y - 0.44) - 0.28);
  let plate = sdBox2(vec2f(r, q.y - 0.717), vec2f(0.13, 0.004)) - 0.003;
  let g = abs(q.xz);
  let f = select(g.yx, g, g.x > g.y);
  let e = vec2f(f.x - 0.25, q.y - 0.25);
  var foot = max(length(vec2f(length(e) - 0.225, f.y)) - 0.015, max(e.x, e.y));
  foot = min(foot, length(vec3f(e.x, q.y - 0.022, f.y)) - 0.024);
  return vec2f(top, min(min(rim, plate), min(post, foot)));
}
fn sdSetting(p: vec3f, at: vec2f, cs: vec2f, kick: vec2f) -> vec4f {
  let s = vec3f(p.x - at.x, p.y, p.z - at.y);
  let far = max(length(s.xz) - 1.15, p.y - 0.98);
  if (far > 0.3) { return vec4f(far); }
  let q = vec3f(cs.x * s.x + cs.y * s.z, s.y, cs.x * s.z - cs.y * s.x);
  let k = select(kick.x, kick.y, q.x < 0.0);
  let c = vec3f(abs(q.x) - 0.6 - 0.3 * abs(k), q.y, q.z);
  let t = vec2f(c.x + k * c.z, c.z - k * c.x) / sqrt(1.0 + k * k);
  return vec4f(sdTable(q), sdChair(vec3f(t.x, c.y, t.y)));
}
fn sdSettings(p: vec3f) -> vec4f {
  let w = vec3f(p.xy, p.z - 2.6 * clamp(floor((p.z - 2.3) / 2.6 + 0.5), 0.0, 2.0));
  var d = sdSetting(w, vec2f(-3.95, 2.3), vec2f(0.0, 1.0), vec2f(0.1, -0.16));
  d = min(d, sdSetting(p, vec2f(-1.75, 3.0), vec2f(0.906, 0.423), vec2f(0.3, -0.12)));
  d = min(d, sdSetting(p, vec2f(1.45, 2.75), vec2f(0.866, -0.5), vec2f(-0.1, 0.25)));
  return min(d, sdSetting(p, vec2f(1.3, 6.2), vec2f(0.94, 0.342), vec2f(-0.28, 0.14)));
}
const BAR = vec3f(3.68, 0.0, 5.2);
fn sdBox3(p: vec3f, b: vec3f) -> f32 { let d = abs(p) - b; return length(max(d, vec3f(0.0))) + min(max(d.x, max(d.y, d.z)), 0.0); }
fn sdBar(p: vec3f) -> vec3f {
  let q = p - BAR;
  let far = max(abs(q.x) - 0.52, max(p.y - 1.12, abs(q.z) - 3.18));
  if (far > 0.3) { return vec3f(far); }
  let zinc = sdBox3(q - vec3f(0.0, 1.055, 0.0), vec3f(0.355, 0.014, 3.12)) - 0.024;
  let u = q.z - 0.87 * clamp(floor(q.z / 0.87 + 0.5), -3.0, 3.0);
  let pan = sdBox2(vec2f(u, q.y - 0.57), vec2f(0.33, 0.31));
  var wood = sdBox3(q - vec3f(0.0, 0.51, 0.0), vec3f(0.28 - 0.02 * (fall(0.012, -0.012, pan)), 0.51, 3.04));
  wood = min(wood, length(vec2f(abs(pan + 0.03), q.x + 0.262)) - 0.012);
  wood = min(wood, sdBox3(q - vec3f(0.0, 0.06, 0.0), vec3f(0.3, 0.06, 3.06)) - 0.006);
  wood = min(wood, sdBox3(q - vec3f(0.0, 0.99, 0.0), vec3f(0.305, 0.018, 3.065)) - 0.01);
  let v = q.z - 1.74 * clamp(floor(q.z / 1.74 + 0.5), -1.0, 1.0);
  var rail = max(length(vec2f(q.x + 0.45, q.y - 0.19)) - 0.02, abs(q.z) - 3.0);
  rail = min(rail, max(length(vec2f(q.y - 0.19, v)) - 0.013, abs(q.x + 0.36) - 0.09));
  return vec3f(zinc, wood * 0.9, rail);
}
fn sdFurniture(p: vec3f) -> f32 {
  let s = sdSettings(p);
  let b = sdBar(p);
  return min(min(min(s.x, s.y), min(s.z, s.w)), min(b.x, min(b.y, b.z)));
}
fn mapRoom(p: vec3f) -> f32 {
  var d = min(p.y, BACK - p.z);
  d = min(d, min(sdEnd(p), sdSide(p)));
  d = min(d, min(sdColumn(p), sdCeiling(p)));
  return min(d, sdFurniture(p));
}
const HANG = vec3f(1.3, 3.85, 2.8);
const ARM = vec3f(4.444, 2.49, 3.25);
fn sdHanging(p: vec3f) -> vec2f {
  let q = vec3f(abs(p.x) - HANG.x, p.y - HANG.y, p.z - HANG.z - PITCH * clamp(floor((p.z - HANG.z) / PITCH + 0.5), 0.0, 2.0));
  let r = length(q.xz);
  let far = max(r - 0.17, -0.17 - q.y);
  if (far > 0.2) { return vec2f(far); }
  let rod = max(r - 0.009, 0.15 - q.y);
  let cup = max(r - 0.066 + 0.35 * max(q.y - 0.15, 0.0), abs(q.y - 0.165) - 0.03);
  let ball = length(vec2f(r, q.y - 0.27)) - 0.02;
  let rose = max(r - 0.075 + 0.6 * max(5.22 - p.y, 0.0), 5.14 - p.y);
  return vec2f(length(q) - 0.15, min(min(rod, cup * 0.9), min(ball, rose * 0.8)));
}
fn sdArms(p: vec3f) -> vec2f {
  let s = vec3f(4.684 - abs(p.x), p.y - ARM.y, p.z - ARM.z - PITCH * clamp(floor((p.z - ARM.z) / PITCH + 0.5), 0.0, 2.0));
  let far = max(abs(s.z) - 0.14, max(abs(s.y + 0.08) - 0.24, s.x - 0.38));
  if (far > 0.2) { return vec2f(far); }
  let plate = length(vec3f(s.x * 2.6, (s.y + 0.12) * 0.62, s.z)) - 0.055;
  let e = s.xy - vec2f(0.12, -0.14);
  let arm = length(vec2f(select(abs(abs(e.x) - 0.12) + max(e.y - 0.03, 0.0), length(e) - 0.12, e.y < 0.0), s.z)) - 0.01;
  let g = vec3f(s.x - 0.24, s.y, s.z);
  let r = length(g.xz);
  let cup = max(r - 0.062 + 0.5 * max(-0.1 - g.y, 0.0), abs(g.y + 0.115) - 0.022);
  let tip = length(vec2f(r, g.y - 0.135)) - 0.014;
  return vec2f(length(g) - 0.125, min(min(plate * 0.38, arm), min(cup * 0.85, tip)));
}
fn sdLamps(p: vec3f) -> vec2f { return min(sdHanging(p), sdArms(p)); }
fn map(p: vec3f) -> f32 { let l = sdLamps(p); return min(mapRoom(p), min(l.x, l.y)); }
`;

// The rays also meet the lamps, which the probes leave out.
export const ALBEDO = /* wgsl */`
fn giAlbedo(p: vec3f, n: vec3f) -> vec3f {
  let l = sdLamps(p);
  if (l.x < 0.01) { return vec3f(0.8, 0.78, 0.73); }
  if (l.y < 0.01) { return vec3f(0.66, 0.45, 0.17); }
  if (p.y < 0.05) { return vec3f(0.46, 0.41, 0.33); }
  if (p.x > 3.2 && p.x < 4.1 && abs(p.z - BAR.z) < 3.2 && p.y < 1.12) { return select(vec3f(0.19, 0.07, 0.03), vec3f(0.36, 0.38, 0.4), p.y > 1.04); }
  if (p.y < 1.0 && abs(p.x) < 4.6 && p.z > 0.2 && sdSettings(p).x < 0.03) { return vec3f(0.68); }
  if (p.y < 1.0 && abs(p.x) < 4.6 && p.z > 0.2 && p.z < BACK - 0.1) { return vec3f(0.2, 0.09, 0.04); }
  if (abs(p.x) > 4.6 && p.y < 1.08) { return vec3f(0.21, 0.08, 0.035); }
  if (abs(p.x) > MX - 0.03) { return vec3f(0.62); }
  return mix(vec3f(0.62, 0.52, 0.37), vec3f(0.52, 0.4, 0.25), smoothstep(3.2, 4.9, p.y));
}
`;

// map() for the rays: a part far away gives only a short, safe distance.
export const QUICK = /* wgsl */`
fn quickRoom(p: vec3f) -> f32 {
  let ax = abs(p.x);
  var d = min(p.y, BACK - p.z);
  if (p.z < 0.5) { d = min(d, sdEnd(p)); } else { d = min(d, p.z - 0.15); }
  if (ax > 4.3) { d = min(d, sdSide(p)); } else { d = min(d, 4.6 - ax); }
  if (p.y > 4.2 || ax > 4.3 || p.z < 0.5) { d = min(d, sdCeiling(p)); } else { d = min(d, 4.48 - p.y); }
  d = min(d, sdColumn(p));
  if (p.y < 1.4) { return min(d, sdFurniture(p)); }
  return min(d, p.y - 1.13);
}
fn quickMap(p: vec3f) -> f32 {
  let d = quickRoom(p);
  if (p.y < 1.9) { return min(d, 2.2 - p.y); }
  let l = sdLamps(p);
  return min(d, min(l.x, l.y));
}
`;

// The mirrors on the planes x = +-MX. A ray goes straight on into the image of the room.
export const MIRROR = /* wgsl */`
fn image(p: vec3f) -> f32 { return floor((p.x + MX) / (2.0 * MX)); }
fn odd(k: f32) -> bool { return fract(k * 0.5) > 0.25; }
fn giFold(p: vec3f) -> vec3f {
  let k = image(p);
  return vec3f(select(p.x - 2.0 * MX * k, 2.0 * MX * k - p.x, odd(k)), p.yz);
}
fn giTurn(p: vec3f, v: vec3f) -> vec3f { return vec3f(select(v.x, -v.x, odd(image(p))), v.yz); }
fn giPass(p: vec3f, d: vec3f) -> f32 {
  let q = giFold(p);
  let away = q.x * giTurn(p, d).x <= 0.0;
  if (away || abs(q.x) < MX - 0.06 || mirrorEdge(q.zy) > 0.0) { return 0.0; }
  return (MX - abs(q.x) + 0.03) / max(abs(d.x), 0.02);
}
`;
export const MIRRORS = { count: 3, keep: 0.82 };

// Metres that the longest ray runs: the room is 13 long, and the mirrors show it again.
export const FAR = 45;
// The slack of a bounced ray per metre: the café has many thin parts.
export const NEAR = 0.003;
