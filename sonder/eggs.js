// @ts-check
// Sonder: the easter eggs.
// Two act on the whole tower: the last one awake, and a power cut.
// Three live behind one window: a house party, a moving day, an impossible room.
import { BufferGeometry, BufferAttribute, Mesh, Points, PlaneGeometry, ShaderMaterial, AdditiveBlending, Vector2 } from 'three';
import { baysAt } from '../shared/megacity/vancouver.js';
import { FOLK, FOLK_GLSL } from '../shared/megacity/near/folk.js';

/** The kinds of room behind one window. */
export const ROOMS = ['moving', 'hole', 'star', 'cauldron'];
/** One visit in this many has an impossible room. */
export const ODDS = 8;

const VS = /* glsl */`
varying vec3 vP, vD;
void main() {
  vP = position;
  vD = position - (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
// The glass is the plane z = 0; the room lies behind it, to -DEEP.
const COMMON = /* glsl */`
uniform float uT, uK;
uniform vec2 uWH;
varying vec3 vP, vD;
const float DEEP = 4.5;
float hash(vec3 p) { return fract(sin(dot(p, vec3(41.3, 289.1, 113.7))) * 15731.743); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { return noise(p) * 0.55 + noise(p * 2.1 + 5.0) * 0.3 + noise(p * 4.3 + 9.0) * 0.15; }
// Where a ray leaves the room, and the wall it meets.
float wall(vec3 p, vec3 d, out vec3 n) {
  vec3 hi = vec3(uWH, 0.0), lo = vec3(0.0, 0.0, -DEEP), t = (mix(lo, hi, step(0.0, d)) - p) / (d + vec3(1e-6));
  if (t.x < t.y && t.x < t.z) { n = vec3(-sign(d.x), 0.0, 0.0); return t.x; }
  if (t.y < t.z) { n = vec3(0.0, -sign(d.y), 0.0); return t.y; }
  n = vec3(0.0, 0.0, 1.0); return t.z;
}
// Light from a point on the room's walls.
vec3 spill(vec3 p, vec3 d, vec3 C, vec3 col) {
  vec3 n; float t = wall(p, d, n); vec3 l = C - (p + d * t); float r2 = dot(l, l);
  return col * max(dot(n, l) / sqrt(r2), 0.0) / (r2 + 0.3);
}
`;
const BODY = {
  // An empty flat: cardboard boxes, a bare bulb, someone with a box.
  moving: /* glsl */`
${FOLK_GLSL}
vec4 room(vec3 p, vec3 d) {
  vec3 n, L = vec3(uWH.x * 0.5, uWH.y - 0.55, -2.1), alb;
  float t = wall(p, d, n), ao = 1.0;
  vec3 q = p + d * t;
  if (n.y > 0.5) { float b = floor(q.z / 0.16); alb = vec3(0.34, 0.2, 0.1) * (0.75 + 0.4 * hash(vec3(b, floor((q.x + hash(vec3(b, 1.0, 2.0)) * 2.0) / 1.4), 3.0))); }
  else if (n.y < -0.5) alb = vec3(0.62);
  else alb = vec3(0.64, 0.61, 0.55) * (n.z > 0.5 && q.y < 0.1 ? 1.25 : 1.0);
  // Pale patches where pictures hung.
  if (n.z > 0.5 && abs(q.x - uWH.x * 0.36) < 0.36 && abs(q.y - 1.55) < 0.26) alb *= 1.14;
  for (int i = 0; i < 9; i++) {
    float k = float(i), h1 = hash(vec3(k, 2.0, 7.0)), h2 = hash(vec3(k, 5.0, 1.0)), up = step(5.5, k);
    float base = up > 0.5 ? k - 6.0 : k;
    float b1 = hash(vec3(base, 2.0, 7.0)), b2 = hash(vec3(base, 5.0, 1.0));
    vec3 s0 = vec3(0.22 + 0.1 * b1, 0.17 + 0.1 * b2, 0.2 + 0.06 * b1), s = up > 0.5 ? s0 * (0.72 + 0.15 * h1) : s0;
    // Three stand high on others; the rest stand along the room.
    vec3 c = vec3(uWH.x * (0.12 + 0.76 * fract(base * 0.39 + 0.13)), s0.y, -1.0 - 2.4 * b2);
    if (up > 0.5) c.y = s0.y * 2.0 + s.y;
    vec3 m = 1.0 / (d + vec3(1e-6)), a = m * (p - c), e = abs(m) * s, t1 = -a - e, t2 = -a + e;
    float tn = max(max(t1.x, t1.y), t1.z), tf = min(min(t2.x, t2.y), t2.z);
    if (tn > tf || tn < 0.0 || tn >= t) continue;
    t = tn; q = p + d * t;
    n = -sign(d) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz);
    vec3 f = (q - c) / s;
    alb = vec3(0.42, 0.27, 0.14) * (0.85 + 0.3 * h1);
    // Tape down the middle, and a seam under it.
    float x = abs(n.x) > 0.5 ? f.z : f.x;
    if (abs(x) < 0.14 && (n.y > 0.5 || f.y > 0.45)) alb = vec3(0.55, 0.42, 0.26);
    if (n.y > 0.5 && abs(x) < 0.015) alb *= 0.4;
    ao = 0.6 + 0.4 * smoothstep(-1.0, -0.4, f.y);
  }
  vec3 l = L - q; float r2 = dot(l, l);
  vec3 warm = vec3(1.0, 0.6, 0.3);
  vec3 c = alb * ao * warm * (max(dot(n, l) / sqrt(r2), 0.0) * 2.1 / (r2 + 0.7) + 0.13);
  // The helper, between the boxes and the glass.
  float tz = (-1.15 - p.z) / d.z; vec2 at = (p + d * tz).xy - vec2(uWH.x * 0.6, 0.02);
  if (tz > 0.0) { vec2 w = rmFolk(${FOLK.moving}.0, at, max(length(fwidth(at)) * 0.5, 0.0015)); c = mix(c, vec3(0.012, 0.01, 0.01) + warm * 0.1 * smoothstep(-0.03, -0.004, w.x), smoothstep(0.004, -0.004, w.x)); }
  float b = length(cross(d, L - p));
  c += warm * (6.0 * smoothstep(0.045, 0.03, b) + 0.02 / (b * b + 0.02));
  if (abs((p + d * ((L.z - p.z) / d.z)).x - L.x) < 0.006 && (p + d * ((L.z - p.z) / d.z)).y > L.y) c *= 0.2;
  return vec4(c, 1.0);
}`,
  // A black hole: each ray bends past it, so the ring behind shows above.
  hole: /* glsl */`
vec4 room(vec3 p, vec3 d) {
  const float RS = 0.15;
  vec3 C = vec3(uWH.x * 0.5, 1.4 + 0.03 * sin(uT * 0.5), -1.5), N = normalize(vec3(0.22, 1.0, 0.2));
  vec3 fire = vec3(1.0, 0.5, 0.18);
  vec4 o = vec4(spill(p, d, C, fire) * 0.22, 0.0);
  float b = length(cross(d, C - p));
  if (b > RS * 6.5) return o;
  vec3 x = (p + d * (dot(C - p, d) - RS * 7.0) - C) / RS, v = d, cx = cross(x, v);
  float h2 = dot(cx, cx), seen = 1.0;
  for (int i = 0; i < 90; i++) {
    float r = length(x), dt = clamp(r * 0.11, 0.06, 0.5);
    if (r < 1.02) { o.a += seen; seen = 0.0; break; }
    if (r > 8.0 && dot(x, v) > 0.0) break;
    vec3 was = x;
    v += -1.5 * h2 * x / pow(r, 5.0) * dt;
    x += v * dt;
    float s0 = dot(was, N), s1 = dot(x, N);
    if (s0 * s1 < 0.0) {
      vec3 q = mix(was, x, s0 / (s0 - s1)); float R = length(q);
      if (R > 2.2 && R < 5.6) {
        vec3 e = normalize(cross(N, vec3(0.0, 0.0, 1.0))), g = cross(N, e);
        float a = atan(dot(q, g), dot(q, e)), sp = uT * 1.5 / pow(R, 1.5) * 3.0;
        float st = noise(vec3(R * 5.0, cos(a + sp) * 2.2, sin(a + sp) * 2.2)), edge = smoothstep(2.2, 2.6, R) * smoothstep(5.6, 3.6, R);
        // The side that turns toward the eye burns brighter.
        float dop = pow(1.0 + 0.5 * dot(normalize(cross(N, q)), -normalize(v)), 3.0);
        vec3 hot = mix(vec3(1.0, 0.3, 0.07), vec3(1.0, 0.82, 0.6), smoothstep(5.0, 2.3, R));
        float op = edge * (0.35 + 0.65 * st);
        o.rgb += seen * hot * op * dop * 2.6 * pow(2.4 / R, 1.6); o.a += seen * op * 0.75; seen *= 1.0 - op * 0.75;
      }
    }
  }
  o.rgb += fire * 0.05 * exp(-pow(max(b / RS - 2.6, 0.0), 2.0) * 0.3);
  return o;
}`,
  // A small star: slow cells of light, a corona, and the room lit by it.
  star: /* glsl */`
vec4 room(vec3 p, vec3 d) {
  const float R = 0.27;
  vec3 C = vec3(uWH.x * 0.5, 1.42 + 0.03 * sin(uT * 0.4), -1.6), sun = vec3(1.0, 0.62, 0.28), oc = p - C;
  vec4 o = vec4(spill(p, d, C, sun) * 1.1, 0.0);
  float b = length(cross(d, oc)), bb = dot(oc, d), q = bb * bb - dot(oc, oc) + R * R;
  vec3 at = oc - d * bb; float an = atan(at.y, at.x);
  float ray = noise(vec3(cos(an) * 3.0, sin(an) * 3.0, uT * 0.12));
  o.rgb += sun * (0.5 * exp(-(b - R) * 9.0) + 0.35 * exp(-(b - R) * (4.0 + 7.0 * ray))) * step(R, b);
  if (q > 0.0) {
    vec3 n = (oc + d * (-bb - sqrt(q))) / R; float mu = dot(n, -d), s = uT * 0.07;
    vec3 m = vec3(n.x * cos(s) + n.z * sin(s), n.y, n.z * cos(s) - n.x * sin(s));
    float g = fbm(m * 7.0 + vec3(0.0, 0.0, uT * 0.1)), spot = smoothstep(0.33, 0.2, fbm(m * 2.3 + 4.0));
    vec3 c = mix(vec3(1.0, 0.36, 0.08), vec3(1.0, 0.86, 0.6), smoothstep(0.28, 0.72, g)) * (1.6 + 2.6 * g);
    float e = smoothstep(0.0, 0.16, mu);
    o = mix(o, vec4(c * (0.35 + 0.65 * mu) * (1.0 - 0.75 * spot), 1.0), e);
  }
  return o;
}`,
  // The soup cauldron on its fire, with steam.
  cauldron: /* glsl */`
float seg(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, e = b - a; return length(q - e * clamp(dot(q, e) / dot(e, e), 0.0, 1.0)) - r; }
float pot(vec3 p) {
  float r = length(p.xz), s = length(vec3(p.x, (p.y - 0.62) * 1.12, p.z)) - 0.46;
  s = max(max(s, -(s + 0.04)), p.y - 0.88);
  s = min(s, length(vec2(r - 0.385, p.y - 0.9)) - 0.035);
  for (int i = 0; i < 3; i++) { float a = float(i) * 2.094 + 0.5; vec2 u = vec2(cos(a), sin(a)); s = min(s, seg(p, vec3(u.x * 0.26, 0.3, u.y * 0.26), vec3(u.x * 0.36, 0.02, u.y * 0.36), 0.035)); }
  // A ring handle on each side.
  vec3 k = vec3(abs(p.x) - 0.5, p.y - 0.72, p.z);
  return min(s, length(vec2(length(k.xy) - 0.075, k.z)) - 0.014);
}
vec4 room(vec3 p, vec3 d) {
  vec3 C = vec3(uWH.x * 0.5, 0.0, -1.7), soup = vec3(1.0, 0.42, 0.1), ember = vec3(1.0, 0.28, 0.06);
  float fl = 0.8 + 0.2 * noise(vec3(uT * 5.0, 1.0, 2.0));
  vec4 o = vec4(spill(p, d, C + vec3(0.0, 1.1, 0.0), soup) * 0.5 + spill(p, d, C + vec3(0.0, 0.16, 0.0), ember) * 0.3 * fl, 0.0);
  vec3 x = p - C; float t = max(0.0, dot(-x, d) - 0.95), end = t + 1.9, hit = -1.0;
  if (length(cross(d, C + vec3(0.0, 0.5, 0.0) - p)) < 0.75) for (int i = 0; i < 56; i++) { float s = pot(x + d * t); if (s < 0.002) { hit = t; break; } t += s * 0.85; if (t > end) break; }
  // The soup's surface shows over the rim.
  float ts = (0.84 - x.y) / d.y; vec3 q = x + d * ts;
  bool top = ts > 0.0 && length(q.xz) < 0.36 && (hit < 0.0 || ts < hit);
  if (top) {
    vec2 c = floor(q.xz * 9.0), f = fract(q.xz * 9.0) - 0.5; float h = hash(vec3(c, 4.0)), g = fract(uT * 0.35 + h);
    float bub = smoothstep(0.06, 0.0, abs(length(f) - g * 0.4)) * (1.0 - g) * step(0.4, h);
    o = vec4(soup * (0.9 + 0.8 * fbm(vec3(q.xz * 6.0, uT * 0.2)) + 1.4 * bub), 1.0);
  } else if (hit > 0.0) {
    q = x + d * hit; vec2 e = vec2(0.003, 0.0);
    vec3 n = normalize(vec3(pot(q + e.xyy) - pot(q - e.xyy), pot(q + e.yxy) - pot(q - e.yxy), pot(q + e.yyx) - pot(q - e.yyx)));
    vec3 iron = vec3(0.035, 0.033, 0.034);
    float under = smoothstep(0.7, 0.1, q.y), rim = smoothstep(0.8, 0.92, q.y);
    vec3 c = iron * vec3(0.9, 0.7, 0.5) * (0.6 + 0.6 * max(dot(n, normalize(vec3(0.4, 0.8, 0.6))), 0.0));
    c += ember * under * max(-n.y * 0.7 + 0.35, 0.0) * 0.55 * fl + soup * rim * 0.35 * max(n.y, 0.0);
    c += vec3(1.0, 0.75, 0.5) * 0.25 * pow(max(dot(reflect(d, n), normalize(vec3(-0.3, 0.8, 0.5))), 0.0), 24.0);
    o = vec4(c, 1.0);
  }
  vec3 z = x + d * ((-x.z) / d.z);
  // Flames lick under the pot.
  float fy = z.y / 0.34, fw = abs(z.x) / 0.34, tongue = fbm(vec3(z.x * 9.0, z.y * 5.0 - uT * 2.2, 3.0));
  float flame = smoothstep(0.1, 0.55, tongue * 1.25 - fy * 0.75 - fw * fw * 0.45 + 0.12) * step(0.0, z.y) * step(fw, 1.5);
  if (o.a < 0.5 || z.y < 0.2) o.rgb += mix(ember, vec3(1.0, 0.7, 0.25), tongue) * flame * 2.2;
  // Steam curls up, lit from the soup.
  float sy = z.y - 0.9; if (sy > 0.0) {
    float sw = 0.22 + sy * 0.28, sx = z.x + 0.14 * (noise(vec3(sy * 2.2 - uT * 0.35, 4.0, 1.0)) - 0.5) * (1.0 + sy * 2.0);
    float st = smoothstep(0.35, 0.8, fbm(vec3(sx * 5.0, sy * 3.0 - uT * 0.55, uT * 0.12))) * exp(-sx * sx / (sw * sw)) * smoothstep(0.0, 0.15, sy) * exp(-sy * 1.1);
    o.rgb = o.rgb * (1.0 - st * 0.3) + mix(vec3(0.4, 0.38, 0.36), soup, exp(-sy * 1.6)) * st * 0.5;
  }
  return o;
}`,
};
const END = /* glsl */`
void main() { vec4 c = room(vP, normalize(vD)); gl_FragColor = vec4(c.rgb, clamp(c.a, 0.0, 1.0)) * uK; }`;

const FLAME_VS = /* glsl */`
attribute vec2 aSeed;
uniform float uT, uK, uH;
varying float vK;
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  // Each candle is lit in its turn, and goes out in its turn.
  float f = 0.82 + 0.12 * sin(uT * 7.3 + aSeed.y * 40.0) + 0.06 * sin(uT * 17.1 + aSeed.y * 90.0);
  vK = smoothstep(aSeed.x, aSeed.x + 0.05, uK) * f;
  gl_PointSize = clamp(1.1 * uH * 0.5 * projectionMatrix[1][1] / gl_Position.w, 3.0, 420.0);
}`;
const FLAME_FS = /* glsl */`
varying float vK;
void main() {
  vec2 p = gl_PointCoord - vec2(0.5, 0.52); float r = length(p);
  // A flame 4 cm tall, and its soft light.
  float y = -p.y, w = 0.011 * smoothstep(0.036, -0.012, y), flame = smoothstep(w, w * 0.3, abs(p.x)) * smoothstep(-0.02, -0.01, y) * step(y, 0.036);
  vec3 c = vec3(1.0, 0.45, 0.14) * (0.16 * exp(-r * r * 26.0) + 0.5 * exp(-r * 24.0)) * smoothstep(0.5, 0.3, r) + vec3(1.0, 0.74, 0.4) * 3.0 * flame;
  gl_FragColor = vec4(c * vK, 1.0);
}`;

/**
 * @param {{ tower: any, life: any, book: any, folk: { value: any }, keep: (o: any) => any, rng: () => number,
 *   storage?: Pick<Storage, 'getItem' | 'setItem'> | null, force?: string | null, seen: () => { slot: any, floor: number, col: number } | null,
 *   calm: () => boolean }} o
 *   force: an egg's name opens it on this visit. seen: a window in the picture. calm: true when an event may start.
 */
export function makeEggs({ tower, life, book, folk, keep, rng, storage = null, force = null, seen, calm }) {
  const { slot, group } = tower, uT = { value: 0 }, FLOOR = tower.faces[0].floorH;
  const quiet = o => { o.raycast = () => {}; group.add(o); return o; };
  const owner = (f, c) => book.planOwner(slot.x0 + c, slot.y0 + f);

  // Every room with a balcony or a wide window, on the tower's main faces.
  const rooms = [];
  for (const face of tower.faces) {
    if (face.podium || face.nook || face.bend || (face.lone ? !face.flat : face.width < 6)) continue;
    for (let f = 4; f < face.floors - 3; f++) for (let c = 0; c < face.cols.length;) {
      const who = owner(f, face.col0 + c); let n = 1;
      while (c + n < face.cols.length && owner(f, face.col0 + c + n) === who) n++;
      let solid = false;
      for (let k = c; k < c + n; k++) solid ||= baysAt(face, f)[k].kind !== 'glass';
      if (!solid && n * face.pitch >= 2.6 && n * face.pitch < 8) rooms.push({ face, floor: f, col: face.col0 + c, n });
      c += n;
    }
  }
  // A painted room fills a whole bay; the model's windows are smaller.
  const whole = rooms.filter(r => !r.face.lone);
  const high = r => r.face.origin.y + r.floor * r.face.floorH;
  // The front faces come first: a visit starts on them.
  const pick = (list, v) => list[Math.min(list.length - 1, Math.floor(v * list.length))] ?? null;
  const used = new Set(), take = r => { if (r) used.add(r); return r; };

  /* ---------- rooms behind one window ---------- */
  const panes = [];
  const pane = (kind, r) => {
    if (!r) return null;
    const { face, floor, col, n } = r, w = n * face.pitch, h = face.floorH - 0.25;
    const geo = keep(new PlaneGeometry(w, h));
    geo.translate(w / 2, h / 2, 0);
    const mat = keep(new ShaderMaterial({ vertexShader: VS, fragmentShader: COMMON + BODY[kind] + END, transparent: true, premultipliedAlpha: true, depthWrite: false,
      uniforms: { uT, uK: { value: 0 }, uWH: { value: new Vector2(w, h) }, tFolk: folk } }));
    const m = quiet(new Mesh(geo, mat));
    m.name = 'egg';
    m.position.copy(face.origin).addScaledVector(face.tangent, (col - face.col0) * face.pitch).addScaledVector(face.normal, 0.012);
    m.position.y += floor * face.floorH + 0.13;
    m.rotation.y = face.rotY;
    const p = { kind, room: r, mat, k: 0 };
    panes.push(p);
    life.keep(slot, floor, col);
    return p;
  };

  // Moving day: the first visit to a tower finds one flat empty; later it is furnished.
  let moved = [];
  try { moved = JSON.parse(storage?.getItem('stimming.sonder.moved') ?? '[]'); } catch { /* a broken list starts again */ }
  if (!Array.isArray(moved)) moved = [];
  const home = take(pick(whole.filter(r => high(r) > 30 && high(r) < 70), 0.37));
  if (force === 'moving' || !moved.includes(tower.kind)) {
    pane('moving', home);
    try { storage?.setItem('stimming.sonder.moved', JSON.stringify([...new Set([...moved, tower.kind])])); } catch { /* storage is off */ }
  }
  // An impossible room, rarely.
  const odd = ROOMS.slice(1).includes(force ?? '') ? force : rng() < 1 / ODDS ? pick(ROOMS.slice(1), rng()) : null;
  const strange = odd && pane(odd, take(pick(whole.filter(r => !used.has(r) && high(r) > 25), rng())));

  /* ---------- the party on the 16th floor ---------- */
  const at16 = tower.balconies.filter(b => b.face >= 0 && Math.round((b.at.y - 0.13) / FLOOR) === 15 && b.width > 3);
  const open = at16.filter(b => life.bare(slot, b.floor, b.col0 + b.col));
  const deck = (open.length ? open : at16).sort((a, b) => b.normal.z - a.normal.z)[0] ?? null;
  const party = { x: -1, y: -1, k: 0 };
  let den = null;
  if (deck) {
    const col = deck.col0 + deck.col + Math.floor(deck.n / 2);
    den = { floor: deck.floor, col };
    party.x = owner(deck.floor, col); party.y = slot.y0 + deck.floor; party.k = 1;
    life.keep(slot, deck.floor, col);
    const cards = group.getObjectByName('folk');
    if (cards) {
      // One smokes at the rail; three talk by the door.
      const A = { pos: [], off: [], cell: [], idx: [] }, n = deck.normal;
      [['smoke', -0.36, 0.35], ['drink', 0.1, -0.1], ['drink', 0.28, 0.2], ['party', -0.1, -0.3]].forEach(([who, u, o], j) => {
        const x = deck.at.x + n.z * u * deck.width * 0.8 + n.x * o, z = deck.at.z - n.x * u * deck.width * 0.8 + n.z * o, i = j * 4;
        for (const [a, b] of [[-1.15, -0.1], [1.15, -0.1], [1.15, 2.2], [-1.15, 2.2]]) A.pos.push(x, deck.at.y, z), A.off.push(a, b), A.cell.push(FOLK[who], j & 1 ? 1 : -1, 0.8);
        A.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
      });
      const g = keep(new BufferGeometry());
      for (const [name, v, size] of /** @type {[string, number[], number][]} */ ([['position', A.pos, 3], ['aOff', A.off, 2], ['aCell', A.cell, 3]])) g.setAttribute(name, new BufferAttribute(new Float32Array(v), size));
      g.setIndex(A.idx);
      const m = quiet(new Mesh(g, cards.material));
      m.name = 'egg';
      m.frustumCulled = false;
    }
  }

  /* ---------- candles for the power cut ---------- */
  const lit = [];
  for (let i = 0; i < 70 && rooms.length; i++) lit.push(rooms[Math.floor(rng() * rooms.length)]);
  const fg = keep(new BufferGeometry()), fp = [], fs = [];
  lit.forEach((r, i) => {
    const u = (r.col - r.face.col0 + 0.3 + rng() * (r.n - 0.6)) * r.face.pitch;
    fp.push(r.face.origin.x + r.face.tangent.x * u + r.face.normal.x * 0.05, high(r) + 0.95, r.face.origin.z + r.face.tangent.z * u + r.face.normal.z * 0.05);
    fs.push(i / lit.length * 0.95, rng());
  });
  fg.setAttribute('position', new BufferAttribute(new Float32Array(fp), 3));
  fg.setAttribute('aSeed', new BufferAttribute(new Float32Array(fs), 2));
  const flames = quiet(new Points(fg, keep(new ShaderMaterial({ vertexShader: FLAME_VS, fragmentShader: FLAME_FS, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uT, uK: { value: 0 }, uH: { value: 1000 } } }))));
  flames.name = 'egg';
  flames.visible = false;
  const S = new Vector2();
  flames.onBeforeRender = r => { flames.material.uniforms.uH.value = r.getRenderTarget()?.height ?? r.getDrawingBufferSize(S).y; };

  /* ---------- events on the whole tower ---------- */
  let now = null, t = 0, due = 75 + rng() * 75, next = rng() < 0.5 ? 'cut' : 'last', mains = 1;
  const lamps = ['bulbs', 'halos', 'lamps'].map(n => group.getObjectByName(n)).filter(Boolean);
  // The building's own current: 0 in a power cut.
  const power = v => {
    if (mains === v) return;
    mains = v;
    tower.mains.value = v;
    for (const o of lamps) o.layers.mask = v ? 1 : 0;
  };
  const start = name => {
    if (now) return false;
    now = { name, undo: null, step: 0 }; t = 0;
    if (name === 'last') {
      const w = seen();
      const one = w && w.slot === slot ? w : den;
      now.one = one && owner(one.floor, one.col);
      now.undo = life.stage(slot, (on, f, c) => one && f === one.floor && owner(f, c) === now.one ? 1 : 0, { spread: 38, hold: 130 });
    } else {
      now.undo = life.stage(slot, () => 0, { spread: 0.15, hold: 90 });
      power(0);
    }
    return true;
  };
  const finish = () => {
    now = null; next = next === 'cut' ? 'last' : 'cut'; due = 240 + rng() * 240;
    for (const p of panes) life.keep(slot, p.room.floor, p.room.col);
    if (den) life.keep(slot, den.floor, den.col);
  };

  return {
    start, party, den,
    /** A rare room for slow TV, or null. */
    rare: strange ? { floor: strange.room.floor, col: strange.room.col + Math.floor(strange.room.n / 2) } : null,
    panes: panes.map(p => ({ kind: p.kind, floor: p.room.floor, col: p.room.col + Math.floor(p.room.n / 2) })),
    get on() { return now?.name ?? null; },
    /** @param {number} dt @param {number} clock */
    tick(dt, clock) {
      uT.value = clock;
      for (const p of panes) {
        // Its shutters hide it; a power cut leaves only what burns on its own.
        const to = life.shut(slot, p.room.floor, p.room.col) || (p.kind === 'moving' && life.state(slot, p.room.floor, p.room.col) === 'dark') ? 0 : 1;
        p.k += Math.max(-dt * 1.5, Math.min(dt * 1.5, to - p.k));
        p.mat.uniforms.uK.value = p.k;
      }
      if (!now) {
        if ((due -= dt) <= 0) { if (calm()) start(next); else due = 6; }
      } else {
        t += dt;
        if (now.name === 'last') {
          if (!now.step && t > 72) { now.step = 1; life.unstage(slot, now.undo, { spread: 34, hold: 45 }); }
          if (t > 112) finish();
        } else {
          // Candles from 3 s; the current is back at 26 s, floor by floor.
          flames.material.uniforms.uK.value = t < 26 ? Math.min(1, Math.max(0, (t - 3) / 12)) : Math.max(0, 1 - (t - 27) / 8);
          if (!now.step && t > 26) { now.step = 1; power(1); life.unstage(slot, now.undo, { pace: 0.2, hold: 20 }); }
          if (t > 40) { flames.material.uniforms.uK.value = 0; finish(); }
        }
      }
      flames.visible = flames.material.uniforms.uK.value > 0;
      const to = den && life.state(slot, den.floor, den.col) === 'lit' ? 1 : 0;
      party.k += Math.max(-dt * 3, Math.min(dt, to - party.k));
    },
  };
}
