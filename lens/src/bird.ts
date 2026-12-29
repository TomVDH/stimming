// The brass birdie: its shape for the shaders and its clockwork.
// It stands on the bench, far enough off for the lens to focus on it.

export interface Pose {
  // Place on the axis, hop height, heading, stretch.
  x: number; y: number; yaw: number; sq: number;
  // Head pitch and roll, beak, wings, the key's turn.
  pitch: number; roll: number; beak: number; wing: number; key: number;
}
export const NEAR = -455, FAR = -900;
// Turns of the key last this many moves.
const WOUND = 46;
type Move = 'rest' | 'hop' | 'turn' | 'look' | 'chirp' | 'stopped';

export function makeBird(still = false) {
  const p: Pose = { x: still ? -520 : -680, y: 0, yaw: 0, sq: 1, pitch: 0, roll: 0, beak: 0, wing: 0, key: 0.4 };
  let move: Move = 'rest', t = 0, dur = 0.9, spring = WOUND, dir = 1;
  let from = { ...p }, to = { ...p };
  // Moves that wait their turn.
  let queue: Move[] = [];
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const begin = (m: Move) => {
    move = m; t = 0; from = { ...p }; to = { ...p };
    // A spent spring turns slowly.
    const slow = spring < 8 ? 1 + (8 - spring) * 0.12 : 1;
    if (m !== 'rest' && m !== 'stopped') spring--;
    if (m === 'rest') dur = rnd(0.25, 1.1);
    else if (m === 'hop') {
      dur = 0.36 * slow;
      const end = dir > 0 ? NEAR : FAR, left = Math.abs(end - p.x);
      to.x = p.x + dir * Math.min(left, rnd(55, 95));
      to.roll = 0; to.pitch = 0;
    } else if (m === 'turn') { dur = 0.46 * slow; dir = -dir; to.yaw = p.yaw + Math.PI; to.roll = 0; to.pitch = 0; }
    else if (m === 'look') { dur = 0.13 * slow; to.roll = (p.roll > 0 ? -1 : 1) * rnd(0.25, 0.5); to.pitch = rnd(-0.15, 0.2); }
    else if (m === 'chirp') dur = 0.5 * slow;
    else { dur = 0.9; to.pitch = -0.55; to.roll = 0.12; to.sq = 0.95; }
  };
  const next = () => {
    if (spring <= 0) return begin('stopped');
    if (move !== 'rest') return begin('rest');
    const q = queue.shift();
    if (q) return begin(q);
    if (Math.abs((dir > 0 ? NEAR : FAR) - p.x) < 1) {
      // At the near end it peers into the lens, then goes back.
      queue = dir > 0 ? ['look', 'chirp', 'look', 'turn'] : ['turn'];
      return begin('look');
    }
    const r = Math.random();
    begin(r < 0.62 ? 'hop' : r < 0.86 ? 'look' : 'chirp');
  };
  return {
    pose: p,
    get asleep() { return still || (move === 'stopped' && t >= dur); },
    // Any touch winds the key.
    wind() { const was = move === 'stopped'; spring = WOUND; if (was && !still) { begin('look'); to.sq = 1; } },
    // True while a part moves.
    step(dt: number) {
      if (still || (move === 'stopped' && t >= dur)) return false;
      t = Math.min(dur, t + dt);
      const k = dur ? t / dur : 1, e = k * k * (3 - 2 * k), arc = 4 * k * (1 - k);
      if (move !== 'rest') {
        for (const key of ['yaw', 'pitch', 'roll'] as const) p[key] = from[key] + (to[key] - from[key]) * e;
        p.x = from.x + (to.x - from.x) * k;
        if (move === 'hop' || move === 'turn') {
          p.y = arc * (move === 'hop' ? 24 : 15);
          // It crouches, stretches in the air and squashes as it lands.
          p.sq = k < 0.14 ? 1 - 0.13 * k / 0.14 : k < 0.3 ? 0.87 + 0.21 * (k - 0.14) / 0.16 : k < 0.84 ? 1.08 - 0.06 * (k - 0.3) / 0.54 : 1.02 - 0.13 * Math.sin((k - 0.84) / 0.16 * Math.PI) - 0.02 * (k - 0.84) / 0.16;
          p.wing = Math.sin(k * Math.PI) * 0.9;
        } else if (move === 'chirp') {
          p.beak = Math.abs(Math.sin(k * Math.PI * 2));
          p.wing = p.beak * 0.35;
          p.sq = 1 + 0.03 * p.beak;
        } else p.sq = from.sq + (to.sq - from.sq) * e;
        p.key += dt * (spring < 8 ? 2.5 : 5);
      }
      const moved = move !== 'rest';
      if (t >= dur) {
        if (move === 'hop' || move === 'turn' || move === 'chirp') { p.y = 0; p.sq = 1; p.wing = 0; p.beak = 0; }
        if (move !== 'stopped') next();
      }
      return moved;
    },
  };
}

// The shape, in millimetres: x forward, y up from the bench.
export const BIRD = `
// Place, hop height, heading, stretch.
uniform vec4 uBird;
// Head pitch, head roll, beak, wings.
uniform vec4 uPose;
uniform float uKeyTurn, uFlash, uBirdLit;
uniform int uBirdSteps;
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float egg(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.0) / max(b, 1e-5); }
float stick(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
float blend(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
vec3 toBird(vec3 p) {
  vec3 q = p - vec3(uBird.x, TY + uBird.y, 0.0);
  q.xz = vec2(q.x * cos(uBird.z) + q.z * sin(uBird.z), q.z * cos(uBird.z) - q.x * sin(uBird.z));
  q.y /= uBird.w;
  q.xz *= sqrt(uBird.w);
  return q;
}
// x: distance. y: 0 brass, 1 eye, 2 beak, 3 key, 4 wing.
vec2 bird(vec3 q) {
  vec3 a = vec3(q.xy, abs(q.z));
  vec3 b = q - vec3(-2.0, 44.0, 0.0);
  b.xy = rot(-0.32) * b.xy;
  float d = egg(b, vec3(34.0, 27.0, 26.0));
  // The head turns on the neck.
  vec3 h = q - vec3(14.0, 60.0, 0.0);
  h.xy = rot(-uPose.x) * h.xy;
  h.yz = rot(uPose.y) * h.yz;
  vec3 ha = vec3(h.xy, abs(h.z));
  d = blend(d, length(h - vec3(5.0, 11.0, 0.0)) - 20.5, 20.0);
  vec3 t = q - vec3(-43.0, 55.0, 0.0);
  t.xy = rot(0.42) * t.xy;
  d = blend(d, egg(t, vec3(21.0, 3.4, clamp(8.0 - 0.12 * t.x, 5.0, 11.0))), 6.0);
  d = min(d, length(ha - vec3(16.0, 16.5, 12.8)) - 5.6);
  float legs = min(stick(a, vec3(2.0, 26.0, 8.0), vec3(0.0, 3.0, 9.0), 2.0, 1.6), min(stick(a, vec3(-8.0, 1.7, 9.0), vec3(14.0, 1.7, 9.0), 1.5, 1.7), stick(a, vec3(0.0, 1.7, 9.0), vec3(10.0, 1.7, 16.0), 1.7, 1.5)));
  vec2 r = vec2(min(d, legs), 0.0);
  float eye = length(ha - vec3(17.8, 17.4, 15.2)) - 4.1;
  if (eye < r.x) r = vec2(eye, 1.0);
  vec3 up = h - vec3(22.0, 11.5, 0.0), lo = up;
  up.xy = rot(-0.42 * uPose.z) * up.xy;
  lo.xy = rot(0.55 * uPose.z) * lo.xy;
  up.z *= 0.72; lo.z *= 0.72;
  float bk = min(stick(up, vec3(0.0, 1.0, 0.0), vec3(19.0, 0.6, 0.0), 5.0, 0.9), stick(lo, vec3(0.0, -1.4, 0.0), vec3(15.0, -1.2, 0.0), 4.2, 0.8));
  if (bk < r.x) r = vec2(bk, 2.0);
  // The wings hinge at the shoulder.
  vec3 w = a - vec3(8.0, 56.0, 20.5);
  w.yz = rot(uPose.w) * w.yz;
  w.xy = rot(-0.24) * w.xy;
  float wg = egg(w - vec3(-17.0, -10.0, 3.0), vec3(27.0, 14.5, 5.0));
  if (wg < r.x) r = vec2(wg, 4.0);
  // The key stands on the back: a stem and two loops.
  vec3 k = q - vec3(-17.0, 63.0, 0.0);
  k.xy = rot(0.5) * k.xy;
  k.xz = rot(uKeyTurn) * k.xz;
  float ring = length(vec2(abs(k.x) - 6.6, k.y - 19.0));
  float key = min(stick(k, vec3(0.0), vec3(0.0, 15.0, 0.0), 1.9, 1.9), length(vec2(ring - 5.2, k.z)) - 1.9);
  if (key < r.x) r = vec2(key, 3.0);
  return r;
}
// The near hit of a ray, or -1.
float birdHit(vec3 p, vec3 d, float far) {
  vec3 c = p - vec3(uBird.x, TY + uBird.y + 50.0, 0.0);
  float b = dot(c, d), h = b * b - dot(c, c) + 78.0 * 78.0;
  if (h < 0.0) return -1.0;
  h = sqrt(h);
  float t = max(-b - h, 0.0), end = min(-b + h, far);
  for (int i = 0; i < uBirdSteps; i++) {
    if (t > end) return -1.0;
    float s = bird(toBird(p + d * t)).x;
    if (s < 0.12) return t;
    t += s * 0.82;
  }
  return -1.0;
}
// A round lamp over the bird, a strip behind it, and the flash from the lens.
vec3 birdLight(vec3 p, vec3 d) {
  vec3 n = vec3(0.0), q = toBird(p);
  for (int i = 0; i < uFour; i++) {
    vec3 e = vec3(ivec3((i + 3) & 2, (i << 1) & 2, i & 2) - 1);
    n += e * bird(toBird(p + e * 0.25)).x;
  }
  n = normalize(n);
  float m = bird(q).y;
  if (m > 3.5) {
    // Engraved feathers: rows of scallops.
    vec2 f = vec2(q.x * 0.17 + 0.5 * mod(floor(q.y * 0.19), 2.0), q.y * 0.19);
    float s = length(fract(f) - vec2(0.5, 0.15));
    n = normalize(n + 0.35 * (smoothstep(0.42, 0.50, s) - smoothstep(0.50, 0.60, s)) * vec3(0.0, -1.0, 0.0));
  }
  const vec3 K = vec3(0.50, 0.74, 0.45), B = vec3(-0.80, 0.42, -0.43);
  vec3 r = reflect(d, n);
  vec3 base = m < 0.5 ? vec3(0.86, 0.60, 0.25) : m < 1.5 ? vec3(0.02) : m < 2.5 ? vec3(0.92, 0.50, 0.22) : m < 3.5 ? vec3(0.80, 0.79, 0.76) : vec3(0.80, 0.53, 0.20);
  // Low parts see less of the lamps.
  float ao = mix(0.45, 1.0, smoothstep(0.0, 46.0, q.y));
  float kd = max(dot(n, K), 0.0), bd = max(dot(n, B), 0.0), fd = max(n.x, 0.0);
  vec3 lit = vec3(1.0, 0.93, 0.82) * (1.15 * kd) + vec3(0.50, 0.66, 1.0) * (0.7 * bd) + vec3(0.07, 0.08, 0.10) * (0.6 + 0.4 * n.y) + vec3(1.0) * (3.0 * uFlash * fd);
  vec3 sky = vec3(0.05, 0.055, 0.07) * (0.6 + 0.5 * r.y)
    + vec3(1.0, 0.95, 0.86) * 3.2 * smoothstep(0.80, 0.97, dot(r, K))
    + vec3(0.60, 0.74, 1.0) * 1.9 * smoothstep(0.84, 0.97, dot(r, B))
    + vec3(1.0, 0.90, 0.75) * 0.5 * smoothstep(0.35, 0.0, abs(r.y - 0.12)) * step(0.0, r.x)
    + vec3(1.0) * 9.0 * uFlash * smoothstep(0.93, 0.995, r.x);
  if (m > 0.5 && m < 1.5) return uBirdLit * (base * lit + sky * (0.05 + 0.9 * pow(1.0 - max(-dot(d, n), 0.0), 5.0)) + 2.2 * smoothstep(0.985, 0.995, dot(r, K)));
  return uBirdLit * ao * base * (0.42 * lit + 0.62 * sky);
}
// The room past the bench: a dim wall with a pool of light behind the bird.
vec3 backdrop(vec3 d) {
  float a = atan(d.z, -d.x), h = d.y - 0.05;
  return vec3(0.030, 0.034, 0.046) * exp(-a * a * 3.2 - h * h * 9.0) * (1.0 + 2.0 * uFlash) + vec3(0.0016, 0.0018, 0.0024);
}
`;
