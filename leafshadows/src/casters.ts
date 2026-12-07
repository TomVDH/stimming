// The casters: what throws a shadow under the pointer.
// The page picks one at random on each load (Tom, 2026-12-06).
// Each caster is a GLSL function: vec4 caster(vec2 p).
// x is the signed distance in life-size metres; yzw is the light let through inside.
// The arm runs down -y; the wall pass turns it toward the shoulder.
// Only the picked caster compiles, so the wall program stays small.

export const CASTER_COMMON = /* glsl */`
// The penumbra in caster metres; main() sets it before caster().
float S;
vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
// A capsule from a to b, radius ra at a and rb at b.
float cap(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float circ(vec2 p, vec2 c, float r) { return length(p - c) - r; }
// An ellipse, near enough for soft edges.
float ell(vec2 p, vec2 c, vec2 r) { return (length((p - c) / r) - 1.0) * min(r.x, r.y); }
float box(vec2 p, vec2 c, vec2 b, float r) { vec2 q = abs(p - c) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float ring(vec2 p, vec2 c, float r, float w) { return abs(length(p - c) - r) - w; }
// A trapezoid: half widths r1 at the foot, r2 at the top; half height he.
float trap(vec2 p, float r1, float r2, float he) {
  vec2 k1 = vec2(r2, he), k2 = vec2(r2 - r1, 2.0 * he);
  p.x = abs(p.x);
  vec2 ca = vec2(p.x - min(p.x, p.y < 0.0 ? r1 : r2), abs(p.y) - he);
  vec2 cb = p - k1 + k2 * clamp(dot(k1 - p, k2) / dot(k2, k2), 0.0, 1.0);
  float s = (cb.x < 0.0 && ca.y < 0.0) ? -1.0 : 1.0;
  return s * sqrt(min(dot(ca, ca), dot(cb, cb)));
}
// 1 inside, 0 outside, soft over the penumbra.
float inside(float d) { return 1.0 - smoothstep(-S, S, d); }
// Motion: 0 at rest, 1 in a fast sweep.
float mo() { return clamp((uSplay - 0.45) / 0.7, 0.0, 1.0); }
float hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnz(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
}
// The wrist narrows; the forearm widens to the elbow, then runs off the wall.
float arm(vec2 p) {
  float d = min(cap(p, vec2(0.0, -0.04), vec2(0.0, -0.11), 0.03, 0.0285), cap(p, vec2(0.0, -0.11), vec2(0.0, -0.42), 0.0285, 0.041));
  return min(d, cap(p, vec2(0.0, -0.42), vec2(0.0, -2.5), 0.041, 0.05));
}
// A finger of two tapered parts; the top part turns by bend.
float finger(vec2 p, vec2 a, float ang, float len, float r, float bend) {
  vec2 m = a + vec2(sin(ang), cos(ang)) * len * 0.56;
  vec2 t = m + vec2(sin(ang + bend), cos(ang + bend)) * len * 0.44;
  return min(cap(p, a, m, r, r * 0.9), cap(p, m, t, r * 0.9, r * 0.76));
}
// An open right hand, palm to the wall, fingers up; the thumb is at -x.
float openHand(vec2 p, float sp) {
  float d = trap(p, 0.025, 0.031, 0.034) - 0.011;
  d = smin(d, circ(p, vec2(-0.021, -0.02), 0.022), 0.012);
  d = smin(d, circ(p, vec2(0.019, -0.025), 0.019), 0.012);
  vec4 fx = vec4(-0.0305, -0.0102, 0.0103, 0.0298), fy = vec4(0.039, 0.045, 0.043, 0.033);
  vec4 fl = vec4(0.074, 0.083, 0.078, 0.061), fr = vec4(0.0094, 0.0097, 0.0091, 0.0081);
  vec4 fa = vec4(-0.05, -0.012, 0.022, 0.075) + vec4(-0.2, -0.06, 0.07, 0.21) * sp;
  // The top joint bends a little toward the middle finger.
  vec4 fc = vec4(0.06, 0.015, -0.03, -0.07);
  for (int i = 0; i < 4; i++) d = smin(d, finger(p, vec2(fx[i], fy[i]), fa[i], fl[i], fr[i], fc[i]), 0.006);
  float ta = 0.35 * sp - 0.12;
  vec2 t0 = vec2(-0.027, -0.028), t1 = t0 + rot(vec2(-0.025, 0.03), ta), t2 = t1 + rot(vec2(-0.012, 0.027), ta);
  return smin(d, min(cap(p, t0, t1, 0.0135, 0.0116), cap(p, t1, t2, 0.0116, 0.0094)), 0.012);
}
// A fist, knuckles up, the thumb at -x; k picks the curled knuckles shown.
float fist(vec2 p, vec4 k) {
  float d = box(p, vec2(0.0, -0.004), vec2(0.041, 0.034), 0.016);
  d = smin(d, circ(p, vec2(0.0, -0.03), 0.03), 0.01);
  vec4 kx = vec4(-0.029, -0.0095, 0.0095, 0.0275), ky = vec4(0.03, 0.034, 0.032, 0.026);
  for (int i = 0; i < 4; i++) if (k[i] > 0.5) d = smin(d, circ(p, vec2(kx[i], ky[i]), 0.0115), 0.006);
  return smin(d, cap(p, vec2(-0.038, -0.026), vec2(-0.046, 0.012), 0.0135, 0.0115), 0.01);
}
float fistArm(vec2 p, vec4 k) { return smin(fist(p, k), arm(p), 0.02); }
`;

const OPAQUE = 'vec3(0.0)';
/** @type {{ id: string, name: string, glsl: string }[]} */
export const CASTERS = [
  { id: 'open', name: 'Open hand', glsl: `
vec4 caster(vec2 p) { return vec4(smin(openHand(p, uSplay), arm(p), 0.02), ${OPAQUE}); }` },

  { id: 'fist', name: 'Fist', glsl: `
vec4 caster(vec2 p) { return vec4(fistArm(p, vec4(1.0)), ${OPAQUE}); }` },

  { id: 'point', name: 'Pointing finger', glsl: `
vec4 caster(vec2 p) {
  float d = fistArm(p, vec4(0.0, 1.0, 1.0, 1.0));
  // The index points up; the thumb lies along the middle finger.
  d = smin(d, finger(p, vec2(-0.029, 0.028), -0.06 - 0.08 * mo(), 0.08, 0.0094, 0.04), 0.007);
  return vec4(d, ${OPAQUE});
}` },

  { id: 'peace', name: 'Peace sign', glsl: `
vec4 caster(vec2 p) {
  float d = fistArm(p, vec4(0.0, 0.0, 1.0, 1.0));
  float v = 0.16 + 0.1 * mo();
  d = smin(d, finger(p, vec2(-0.029, 0.028), -0.02 - v, 0.078, 0.0094, 0.05), 0.007);
  d = smin(d, finger(p, vec2(-0.009, 0.032), -0.02 + v, 0.085, 0.0097, -0.03), 0.007);
  return vec4(d, ${OPAQUE});
}` },

  { id: 'rabbit', name: 'Rabbit', glsl: `
vec4 caster(vec2 p) {
  // The head is the fist; the snout is the thumb and the ring finger.
  float d = ell(p, vec2(0.0, 0.0), vec2(0.048, 0.036));
  d = smin(d, ell(p, vec2(-0.046, -0.008), vec2(0.024, 0.018)), 0.016);
  // The ears: index and middle, up; they twitch apart in a sweep.
  float e = 0.12 * mo();
  d = smin(d, cap(p, vec2(-0.012, 0.022), vec2(-0.03 - e * 0.2, 0.118), 0.0115, 0.0085), 0.008);
  d = smin(d, cap(p, vec2(0.012, 0.024), vec2(0.014 + e * 0.25, 0.122), 0.0115, 0.0085), 0.008);
  // The mouth: the gap between the thumb and the ring finger.
  d = max(d, -box(p, vec2(-0.058, -0.019), vec2(0.016, 0.0022), 0.0015));
  // The eye: light between two knuckles.
  d = max(d, -circ(p, vec2(-0.022, 0.008), 0.0048));
  d = smin(d, arm(p - vec2(0.01, 0.0)), 0.02);
  return vec4(d, ${OPAQUE});
}` },

  { id: 'bird', name: 'Bird', glsl: `
vec4 caster(vec2 p) {
  // Two hands, the thumbs linked as the head; the fingers are the wings.
  vec2 q = vec2(abs(p.x), p.y);
  float f = mo();
  float d = ell(q, vec2(0.04, 0.0), vec2(0.04, 0.028));
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float a = 1.32 - 0.55 * f + (fi - 1.5) * (0.12 + 0.08 * f);
    d = smin(d, finger(q, vec2(0.066, -0.012 + 0.009 * fi), a, 0.07 + 0.008 * (1.5 - abs(fi - 1.5)), 0.009, -0.08), 0.006);
  }
  // The arms: one each side, down in a V.
  d = smin(d, arm(rot(q - vec2(0.02, 0.0), -0.3)), 0.02);
  // The neck and head, the beak to the right.
  d = smin(d, cap(p, vec2(0.0, 0.0), vec2(0.004, 0.052), 0.014, 0.012), 0.01);
  d = smin(d, circ(p, vec2(0.008, 0.066), 0.015), 0.008);
  d = smin(d, cap(p, vec2(0.018, 0.07), vec2(0.046, 0.062), 0.0065, 0.0012), 0.004);
  return vec4(d, ${OPAQUE});
}` },

  { id: 'elbow', name: 'Bent arm', glsl: `
vec4 caster(vec2 p) {
  // A flat hand, fingers together; the forearm drops to the elbow.
  float d = openHand(p, 0.05 + 0.2 * mo());
  vec2 e = vec2(0.07, -0.3);
  float a = min(cap(p, vec2(0.0, -0.04), vec2(0.0, -0.11), 0.03, 0.0285), cap(p, vec2(0.0, -0.11), e, 0.0285, 0.042));
  // The elbow, then the upper arm, out to the shoulder.
  a = smin(a, circ(p, e, 0.044), 0.015);
  a = smin(a, cap(p, e, vec2(0.95, -0.62), 0.046, 0.062), 0.02);
  return vec4(smin(d, a, 0.02), ${OPAQUE});
}` },

  { id: 'foot', name: 'Leg and foot', glsl: `
vec4 caster(vec2 p) {
  // The ankle is at the pointer; the toes point down in a sweep.
  vec2 q = rot(p, 0.35 * mo());
  float d = ell(q, vec2(-0.03, -0.012), vec2(0.036, 0.03));
  d = smin(d, cap(q, vec2(-0.012, 0.012), vec2(0.165, -0.014), 0.034, 0.017), 0.02);
  d = smin(d, circ(q, vec2(0.172, -0.01), 0.019), 0.01);
  // The shin, the calf, the knee, and the thigh off the wall.
  d = smin(d, cap(p, vec2(0.0, 0.0), vec2(0.0, -0.42), 0.034, 0.045), 0.02);
  d = smin(d, ell(p, vec2(-0.014, -0.2), vec2(0.052, 0.12)), 0.03);
  d = smin(d, cap(p, vec2(0.0, -0.42), vec2(0.0, -2.5), 0.05, 0.08), 0.03);
  return vec4(d, ${OPAQUE});
}` },

  { id: 'paw', name: "Cat's paw", glsl: `
vec4 caster(vec2 p) {
  // A slim furred foreleg, the paw round, four toes on top.
  float d = cap(p, vec2(0.0, 0.0), vec2(0.0, -0.5), 0.02, 0.03);
  d = smin(d, ell(p, vec2(0.0, 0.008), vec2(0.026, 0.022)), 0.01);
  vec4 tx = vec4(-0.022, -0.008, 0.008, 0.022), ty = vec4(0.028, 0.035, 0.035, 0.028);
  for (int i = 0; i < 4; i++) {
    d = smin(d, circ(p, vec2(tx[i], ty[i]), 0.0088), 0.004);
    // The claws come out in a sweep.
    vec2 c = vec2(tx[i] * 1.15, ty[i] + 0.006);
    d = min(d, cap(p, c, c + vec2(tx[i] * 0.25, 0.014 * mo()), 0.0022, 0.0006));
  }
  // The fur breaks the edge.
  d -= 0.0018 * (vnz(p * 260.0) - 0.3);
  return vec4(d, ${OPAQUE});
}` },

  { id: 'wing', name: "Bird's wing", glsl: `
vec4 caster(vec2 p) {
  // The wrist of the wing is at the pointer; the arm bone runs down.
  float f = mo();
  float d = cap(p, vec2(0.0, -0.32), vec2(-0.01, 0.02), 0.03, 0.018);
  // The coverts: a full body over the feather roots.
  d = smin(d, ell(rot(p - vec2(-0.05, -0.13), 0.12), vec2(0.0), vec2(0.06, 0.17)), 0.02);
  // Eight primaries fan up and out; their tips part like fingers.
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    vec2 a = vec2(-0.006 * fi, 0.01 - 0.008 * fi);
    float ang = -0.12 - fi * (0.11 + 0.05 * f);
    float len = 0.2 - 0.009 * fi;
    d = smin(d, cap(p, a, a + vec2(sin(ang), cos(ang)) * len, 0.018, 0.008), 0.006);
  }
  // Nine secondaries along the arm, out to the left; they overlap.
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    vec2 a = vec2(-0.04, -0.04 - 0.028 * fi);
    float ang = -1.05 - 0.05 * fi - 0.12 * f;
    d = smin(d, cap(p, a, a + vec2(sin(ang), cos(ang)) * 0.075, 0.019, 0.0155), 0.004);
  }
  d = smin(d, cap(p, vec2(0.0, -0.32), vec2(0.06, -2.5), 0.045, 0.07), 0.03);
  return vec4(d, ${OPAQUE});
}` },

  { id: 'cup', name: 'Coffee cup', glsl: `
vec4 caster(vec2 p) {
  float d = fistArm(p, vec4(1.0));
  // The cup, a little wider at the rim; the handle through the fist.
  float c = trap(p - vec2(-0.135, 0.004), 0.033, 0.04, 0.045) - 0.006;
  c = min(c, ring(p, vec2(-0.08, 0.01), 0.018, 0.005));
  return vec4(min(d, c), ${OPAQUE});
}` },

  { id: 'wine', name: 'Wine glass', glsl: `
vec4 caster(vec2 p) {
  // The fist holds the stem; the bowl holds red wine.
  float hf = fistArm(p, vec4(1.0));
  float st = box(p, vec2(-0.002, 0.0), vec2(0.0035, 0.075), 0.0015);
  float ft = ell(p, vec2(-0.002, -0.076), vec2(0.04, 0.0045));
  float bw = max(ell(p, vec2(-0.002, 0.13), vec2(0.043, 0.056)), p.y - 0.168);
  bw = smin(bw, cap(p, vec2(-0.002, 0.07), vec2(-0.002, 0.085), 0.004, 0.012), 0.008);
  float wn = max(bw + 0.0025, p.y - 0.128);
  // Glass lets most light through; its walls show as a dark line.
  vec3 t = vec3(1.0);
  t = mix(t, vec3(0.45), inside(min(st, ft)));
  t = mix(t, vec3(0.2), inside(bw));
  t = mix(t, vec3(0.88), inside(bw + 0.0035));
  // The wine is red, and the bowl throws a bright red caustic.
  vec2 k = (p - vec2(-0.002, 0.1)) / vec2(0.016, 0.009);
  t = mix(t, vec3(0.42, 0.04, 0.06) + vec3(1.5, 0.28, 0.2) * exp(-dot(k, k)), inside(wn));
  t = mix(t, vec3(0.0), inside(hf));
  return vec4(min(min(hf, st), min(ft, bw)), t);
}` },

  { id: 'flower', name: 'Flower', glsl: `
vec4 caster(vec2 p) {
  float d = fistArm(p, vec4(1.0));
  // The stem bows a little; one leaf.
  float s = min(cap(p, vec2(-0.004, 0.02), vec2(-0.014, 0.13), 0.0032, 0.0028), cap(p, vec2(-0.014, 0.13), vec2(0.006, 0.24), 0.0028, 0.0026));
  vec2 l = rot(p - vec2(-0.036, 0.11), 0.95);
  s = min(s, ell(l, vec2(0.0), vec2(0.028, 0.0095)));
  // A daisy: fourteen petals round a full centre; it nods in a sweep.
  vec2 q = rot(p - vec2(0.006, 0.255), 0.3 * mo());
  float a = atan(q.y, q.x), n = 6.2831853 / 14.0;
  float b = (floor(a / n) + 0.5) * n;
  float pt = ell(rot(q, -b + 1.5707963), vec2(0.0, 0.031), vec2(0.0065, 0.021));
  float h = min(circ(q, vec2(0.0), 0.013), pt);
  return vec4(min(d, min(s, h)), ${OPAQUE});
}` },

  { id: 'scissors', name: 'Scissors', glsl: `
vec4 caster(vec2 p) {
  float d = fistArm(p, vec4(1.0));
  // The blades open in a sweep; light shows through the pivot.
  vec2 pv = vec2(-0.004, 0.075);
  float o = 0.06 + 0.22 * mo();
  vec2 u1 = vec2(sin(-o), cos(-o)), u2 = vec2(sin(o), cos(o));
  float b = min(cap(p, pv - u1 * 0.012, pv + u1 * 0.13, 0.008, 0.0012), cap(p, pv - u2 * 0.012, pv + u2 * 0.13, 0.008, 0.0012));
  b = min(b, min(cap(p, pv, vec2(-0.02, 0.02), 0.0055, 0.006), cap(p, pv, vec2(0.016, 0.02), 0.0055, 0.006)));
  b = max(b, -circ(p, pv, 0.0026));
  // The thumb ring shows at the side of the fist.
  b = min(b, ring(p, vec2(-0.056, 0.004), 0.016, 0.0045));
  return vec4(min(d, b), ${OPAQUE});
}` },

  { id: 'key', name: 'Key', glsl: `
vec4 caster(vec2 p) {
  float d = fistArm(p, vec4(1.0));
  // An old key: the bow in the fist, the shaft up, the bit at the top.
  float k = box(p, vec2(-0.008, 0.095), vec2(0.0045, 0.065), 0.002);
  k = min(k, box(p, vec2(-0.008, 0.062), vec2(0.009, 0.003), 0.0015));
  float bit = box(p, vec2(0.006, 0.142), vec2(0.012, 0.014), 0.0015);
  bit = max(bit, -box(p, vec2(0.012, 0.138), vec2(0.0045, 0.0035), 0.001));
  k = min(k, bit);
  // The bow's loop shows between the thumb and the first finger.
  float bw = ring(p, vec2(-0.056, 0.02), 0.017, 0.005);
  return vec4(min(d, min(k, bw)), ${OPAQUE});
}` },

  { id: 'butterfly', name: 'Butterfly', glsl: `
vec4 caster(vec2 p) {
  float h = fistArm(p, vec4(0.0, 1.0, 1.0, 1.0));
  vec2 tip = vec2(-0.033, 0.106);
  h = smin(h, finger(p, vec2(-0.029, 0.028), -0.05, 0.08, 0.0094, 0.0), 0.007);
  // It sits on the fingertip; the wings close in a sweep.
  vec2 c = tip + vec2(0.0, 0.03);
  // It draws a little large, so it reads at arm's length.
  vec2 q = (p - c) / 1.25;
  float w = 1.0 - 0.75 * mo();
  vec2 m = vec2(abs(q.x) / w, q.y);
  float fw = ell(rot(m - vec2(0.03, 0.016), -0.5), vec2(0.0), vec2(0.03, 0.02));
  float hw = ell(rot(m - vec2(0.022, -0.014), 0.5), vec2(0.0), vec2(0.02, 0.015));
  float wg = smin(fw, hw, 0.006) * w;
  float bd = ell(q, vec2(0.0), vec2(0.0045, 0.02));
  // The antennae, each with a knob.
  bd = min(bd, min(cap(m * vec2(w, 1.0), vec2(0.001, 0.018), vec2(0.012, 0.042), 0.0016, 0.0012), circ(m * vec2(w, 1.0), vec2(0.012, 0.043), 0.0032)));
  // The wings are thin: some light comes through, less at the veined border.
  float sp = ell(m, vec2(0.033, 0.02), vec2(0.007, 0.006)) * w;
  vec3 t = mix(vec3(1.0), vec3(0.06), inside(wg));
  t = mix(t, vec3(0.2), inside(wg + 0.004));
  t = mix(t, vec3(0.7), inside(sp));
  t = mix(t, vec3(0.0), inside(min(bd, h)));
  return vec4(min(h, min(wg, bd) * 1.25), t);
}` },
];
