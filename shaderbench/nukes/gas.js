// A gas on a round grid: one half-plane of radius and height, turned about the blast's axis.
// A blast is round at its large scale, so the grid spends every cell on the roll of the cap.
// Lengths are metres, times are seconds, and heat is buoyancy as a share of g.
// The dye holds: r smoke, g heat, b mist, a dust.
// The march (cloud.js) turns the plane into a volume and breaks its symmetry.

import { billowTurn } from '../../shared/billows-fx.js';

const VS = /* glsl */`in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Full-screen passes on three's renderer. */
export function makePasses(THREE, renderer) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new THREE.Mesh(geo);
  mesh.frustumCulled = false;
  const cam = new THREE.Camera();
  return {
    material: (fragmentShader, uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false }),
    draw(material, target) { mesh.material = material; renderer.setRenderTarget(target); renderer.render(mesh, cam); },
    /** Builds the materials' programs off the main thread, where the browser can. */
    compile: materials => Promise.all(materials.map(m => { mesh.material = m; return renderer.compileAsync(mesh, cam); })),
    renderer,
    dispose() { geo.dispose(); },
  };
}

const HEAD = /* glsl */`precision highp float;
precision highp sampler2D;
uniform vec2 uN;
uniform float uCell, uDt, uTime;
// The grid is staggered, so the pressure can make the flow exactly free of sources.
// A cell keeps its speed out on its inner face and its speed up on its floor.
// The axis and the ground are walls: the flow mirrors there.
vec2 velAt(sampler2D t, vec2 p) {
  vec2 s = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
  p = abs(p);
  return vec2(texture(t, (p + vec2(0.5, 0.0)) / uN).x, texture(t, (p + vec2(0.0, 0.5)) / uN).y) * s;
}
vec2 faces(sampler2D t, ivec2 c) { return texelFetch(t, clamp(c, ivec2(0), ivec2(uN) - 1), 0).xy; }
// The rim and the roof are open: the last ring and the top row hold the pressure at 0.
bool isOpen(ivec2 c) { return c.x >= int(uN.x) - 1 || c.y >= int(uN.y) - 1; }
float prsAt(sampler2D t, ivec2 c) { return isOpen(c) ? 0.0 : texelFetch(t, max(c, ivec2(0)), 0).x; }
// Where the gas at p came from, by a half step and a whole one. sx is -1 when the path crossed the axis.
vec2 backFrom(sampler2D vel, vec2 p, out float sx) {
  vec2 k = vec2(uDt / uCell), mid = p - 0.5 * velAt(vel, p) * k;
  vec2 b = p - velAt(vel, mid) * k;
  sx = b.x < 0.0 ? -1.0 : 1.0;
  return vec2(abs(b.x), max(b.y, 0.0));
}
// Eddies too small for the grid still mix the gas: they spread it by how fast it moves.
// uMix is their size in cells times their share of the flow's speed: for the flow itself, then for what it carries.
uniform vec2 uMix;
float mixRate(vec2 v, float k) { return min(k * length(v) * uDt / uCell, 0.2); }
// The spread of t round a point, on rings: the outer face of a ring is the wider one.
vec4 spread(sampler2D t, vec2 at) {
  float i = floor(at.x), aE = (i + 1.0) / (i + 0.5), aW = i / (i + 0.5);
  return aE * texture(t, (at + vec2(1.0, 0.0)) / uN) + aW * texture(t, vec2(abs(at.x - 1.0), at.y) / uN) + texture(t, (at + vec2(0.0, 1.0)) / uN) + texture(t, vec2(at.x, max(at.y - 1.0, 0.5)) / uN) - 4.0 * texture(t, at / uN);
}
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn2(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + 1.0), u.x), u.y);
}
// The sources of a blast.
// uBall: the fireball's height and radius, its smoke and its heat. uBallOn switches it.
uniform vec4 uBall;
uniform float uBallOn, uSwell;
// uShock: the front's radius and width on the ground, the dust it lifts, and its push in m/s.
uniform vec4 uShock;
// uScour: the radius where wind lifts dust, the layer's depth, the rate by wind, and a steady rate.
uniform vec4 uScour;
// uJet: a fountain. Its radius, its top, its speed up and its spread.
uniform vec4 uJet;
// uJetK: the dust, the smoke and the heat it carries each second, and its wall's width as a share of its radius.
uniform vec4 uJetK;
float inBall(vec2 P) { return uBallOn * smoothstep(uBall.y, uBall.y * 0.72, length(P - vec2(0.0, uBall.x))); }
// A hollow cone of earth: thick at its wall, thin in its middle.
float inJet(vec2 P) {
  if (uJet.z <= 0.0) return 0.0;
  float R = uJet.x * (1.0 + uJet.w * P.y / max(uJet.y, 1.0)), w = max(uJetK.w, 0.05);
  // A filled one is a mound: highest at its middle.
  if (uJetK.w >= 1.0) { float top = uJet.y * (1.0 - P.x * P.x / (R * R)); return top > 0.0 ? smoothstep(top, top * 0.6, P.y) : 0.0; }
  return smoothstep(R, R * (1.0 - 0.35 * w), P.x) * mix(1.0, smoothstep(R * (1.0 - 2.2 * w), R * (1.0 - w), P.x), 0.7) * smoothstep(uJet.y, uJet.y * 0.6, P.y);
}
`;

const VEL = /* glsl */`${HEAD}
uniform sampler2D tVel, tDye;
// Lift, curl kept, drag a second, and the churn.
uniform vec4 uForce;
// The weight of smoke, mist and dust.
uniform vec3 uLoad;
out vec4 o;
float curl(vec2 p) {
  return (velAt(tVel, p + vec2(1.0, 0.0)).y - velAt(tVel, p - vec2(1.0, 0.0)).y - velAt(tVel, p + vec2(0.0, 1.0)).x + velAt(tVel, p - vec2(0.0, 1.0)).x) * 0.5 / uCell;
}
// The speed at a point after this step's flow and forces.
vec2 next(vec2 p) {
  vec2 P = p * uCell;
  float sx;
  vec2 v = velAt(tVel, backFrom(tVel, p, sx));
  v.x *= sx;
  vec4 d = texture(tDye, p / uN);
  float body = d.r + d.a + d.b;
  v.y += uDt * 9.81 * (d.g * uForce.x - dot(vec3(d.r, d.b, d.a), uLoad));
  // The grid smooths small eddies away; this gives their spin back.
  if (uForce.y > 0.0) {
    float w = curl(p);
    vec2 g = vec2(abs(curl(p + vec2(1.0, 0.0))) - abs(curl(p - vec2(1.0, 0.0))), abs(curl(p + vec2(0.0, 1.0))) - abs(curl(p - vec2(0.0, 1.0))));
    float gl = length(g);
    if (gl > 1e-7) v += uDt * uForce.y * uCell * vec2(g.y, -g.x) / gl * w;
  }
  // Churn: eddies the round grid cannot make, only where there is gas.
  vec2 q = P / (uCell * 9.0);
  float e = 0.35, t = uTime * 0.21;
  vec2 churn = vec2(vn2(q + vec2(0.0, e) + t) - vn2(q - vec2(0.0, e) + t), vn2(q - vec2(e, 0.0) + t) - vn2(q + vec2(e, 0.0) + t));
  v += uDt * uForce.w * churn * min(body, 1.0) * (0.3 + length(v));
  v *= 1.0 - uForce.z * uDt;
  // The shock drags the air near the ground outward for a moment.
  v.x += uDt * uShock.w * exp(-pow((P.x - uShock.x) / max(uShock.y, 1.0), 2.0)) * smoothstep(uScour.y * 2.5, 0.0, P.y);
  // The fountain throws its earth up and out.
  float j = inJet(P);
  if (j > 0.0) v = mix(v, vec2(uJet.z * uJet.w * P.x / max(uJet.x, 1.0), uJet.z * (1.15 - 0.4 * P.x / max(uJet.x, 1.0))), j * 0.85);
  return v;
}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec2 pc = gl_FragCoord.xy;
  vec2 v = vec2(next(pc - vec2(0.5, 0.0)).x, next(pc - vec2(0.0, 0.5)).y);
  vec2 was = faces(tVel, c);
  v += mixRate(was, uMix.x) * (faces(tVel, c + ivec2(1, 0)) + faces(tVel, c - ivec2(1, 0)) + faces(tVel, c + ivec2(0, 1)) + faces(tVel, c - ivec2(0, 1)) - 4.0 * was);
  // The ground rubs.
  if (c.y == 0) v.x *= 1.0 - min(1.0, 0.8 * uDt);
  // The rim and the roof swallow what reaches them.
  vec2 edge = uN - pc;
  v *= 1.0 - 0.25 * (1.0 - smoothstep(1.0, 10.0, min(edge.x, edge.y)));
  // No gas crosses the axis or the ground.
  if (c.x == 0) v.x = 0.0;
  if (c.y == 0) v.y = 0.0;
  o = vec4(v, 0.0, 0.0);
}`;

const DIV = /* glsl */`${HEAD}
uniform sampler2D tVel;
out vec4 o;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec2 v = texelFetch(tVel, c, 0).xy, P = gl_FragCoord.xy * uCell;
  float i = float(c.x);
  float uE = faces(tVel, c + ivec2(1, 0)).x, vN = faces(tVel, c + ivec2(0, 1)).y;
  // A ring of cells is wider at its outer face than at its inner one.
  float d = (((i + 1.0) * uE - i * v.x) / (i + 0.5) + vN - v.y) / uCell;
  o = vec4(d - uSwell * inBall(P), 0.0, 0.0, 0.0);
}`;

const JACOBI = /* glsl */`${HEAD}
uniform sampler2D tPrs, tDiv;
out vec4 o;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  float i = float(c.x), aE = (i + 1.0) / (i + 0.5), aW = i / (i + 0.5);
  float p = aE * prsAt(tPrs, c + ivec2(1, 0)) + aW * prsAt(tPrs, c - ivec2(1, 0)) + prsAt(tPrs, c + ivec2(0, 1)) + prsAt(tPrs, c - ivec2(0, 1));
  // A sweep that goes four fifths of the way smooths every ripple.
  o = vec4(isOpen(c) ? 0.0 : mix(texelFetch(tPrs, c, 0).x, (p - uCell * uCell * texelFetch(tDiv, c, 0).x) * 0.25, 0.8), 0.0, 0.0, 0.0);
}`;

// What the pressure of a grid has not yet settled, for the grid below.
const RESID = /* glsl */`${HEAD}
uniform sampler2D tPrs, tDiv;
out vec4 o;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  float i = float(c.x), aE = (i + 1.0) / (i + 0.5), aW = i / (i + 0.5);
  float p = aE * prsAt(tPrs, c + ivec2(1, 0)) + aW * prsAt(tPrs, c - ivec2(1, 0)) + prsAt(tPrs, c + ivec2(0, 1)) + prsAt(tPrs, c - ivec2(0, 1)) - 4.0 * texelFetch(tPrs, c, 0).x;
  o = vec4(isOpen(c) ? 0.0 : texelFetch(tDiv, c, 0).x - p / (uCell * uCell), 0.0, 0.0, 0.0);
}`;

// The sources of a coarser grid: the mean of four cells, each by its ring's size.
const RESTRICT = /* glsl */`${HEAD}
uniform sampler2D tDiv;
out vec4 o;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy) * 2;
  float a = float(c.x) + 0.5, b = a + 1.0;
  float d = a * (texelFetch(tDiv, c, 0).x + texelFetch(tDiv, c + ivec2(0, 1), 0).x) + b * (texelFetch(tDiv, c + ivec2(1, 0), 0).x + texelFetch(tDiv, c + ivec2(1, 1), 0).x);
  o = vec4(d / (2.0 * (a + b)), 0.0, 0.0, 0.0);
}`;

// A coarse answer corrects the grid one level finer.
const PROLONG = /* glsl */`${HEAD}
uniform sampler2D tPrs, tFine;
out vec4 o;
void main() { ivec2 c = ivec2(gl_FragCoord.xy); o = vec4(isOpen(c) ? 0.0 : texelFetch(tFine, c, 0).x + texture(tPrs, gl_FragCoord.xy / uN).x, 0.0, 0.0, 0.0); }`;

const PROJECT = /* glsl */`${HEAD}
uniform sampler2D tVel, tPrs;
out vec4 o;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  float p = prsAt(tPrs, c);
  vec2 v = texelFetch(tVel, c, 0).xy - vec2(p - prsAt(tPrs, c - ivec2(1, 0)), p - prsAt(tPrs, c - ivec2(0, 1))) / uCell;
  if (c.x == 0) v.x = 0.0;
  if (c.y == 0) v.y = 0.0;
  o = vec4(v, 0.0, 0.0);
}`;

const DYE = /* glsl */`${HEAD}
uniform sampler2D tVel, tDye, tLift;
// The air's layering: heat lost per metre climbed below and above the lid, then the lid's foot and top.
uniform vec4 uStrat;
// What fades each second: smoke, heat, mist and dust.
uniform vec4 uFade;
// Dust falls at this speed; then the heat of lifted dust.
uniform vec2 uFall;
// The share of its heat the lowest air loses each second.
uniform float uCool;
// Where the fireball's heat starts and is whole, in radii above its middle; then the warm ball's size in fireballs.
uniform vec3 uFoot;
// The coldest the air may be against its own level. At 0, air that climbs is never heavy.
uniform float uCold;
// Damp layers: each has a height and a depth. uMoistK: how much mist, and the smoke that takes its place.
uniform vec4 uMoistA, uMoistB;
uniform vec2 uMoistK;
out vec4 o;
void main() {
  vec2 pc = gl_FragCoord.xy, P = pc * uCell;
  float sx;
  vec2 back = backFrom(tVel, pc, sx), v = velAt(tVel, pc);
  vec4 d = texture(tDye, back / uN);
  vec4 mixed = mixRate(v, uMix.y) * spread(tDye, back);
  d += mixed;
  // Dust is heavy grains: it falls through the air that carries it.
  d.a = texture(tDye, (back + vec2(0.0, uFall.x * uDt / uCell)) / uN).a + mixed.a;
  float smoke = d.r * max(1.0 - uFade.x * uDt, 0.0), heat = d.g * max(1.0 - uFade.y * uDt, 0.0), dust = d.a * max(1.0 - uFade.w * uDt, 0.0);
  // Air that climbs into warmer air is no longer light: the cloud stops at the lid and spreads.
  heat -= mix(uStrat.x, uStrat.y, smoothstep(uStrat.z, uStrat.w, P.y)) * v.y * uDt;
  float ball = inBall(P);
  smoke = max(smoke, uBall.z * ball);
  // The fireball's foot is full of earth: it is cooler than its crown.
  // The air round the fireball is hot too: the warm ball is wider than the bright one.
  float warm = uBallOn * smoothstep(uBall.y * uFoot.z, uBall.y * uFoot.z * 0.6, length(P - vec2(0.0, uBall.x)));
  float hot = uBall.w * warm * smoothstep(uFoot.x, uFoot.y, (P.y - uBall.x) / (uBall.y * uFoot.z));
  heat = max(heat, hot > 0.0 ? hot : uCold);
  // The ground takes the heat of the air that stays on it.
  float cool = min(uCool * uDt, 1.0) * smoothstep(uScour.y * 3.0, 0.0, P.y);
  heat -= max(heat, 0.0) * cool;
  // Smoke that stays on the ground is earth by now.
  dust += smoke * cool * 0.5;
  smoke -= smoke * cool;
  // The shock lifts a skirt of dust; the wind that feeds the stem lifts more.
  float low = smoothstep(uScour.y, 0.0, P.y), gust = 0.45 + 1.1 * vn2(vec2(P.x / (uCell * 5.0), uTime * 0.7));
  float front = exp(-pow((P.x - uShock.x) / max(uShock.y, 1.0), 2.0));
  float lifted = low * gust * (uShock.z * front + smoothstep(uScour.x, uScour.x * 0.55, P.x) * (uScour.w + uScour.z * smoothstep(4.0, 45.0, abs(v.x)))) * uDt;
  dust += lifted;
  heat += lifted * uFall.y;
  // A fountain carries earth from its foot; a filled one, a dome, is earth all through.
  float j = inJet(P) * smoothstep(uJet.y * (uJetK.w >= 1.0 ? 1.0 : 0.5), 0.0, P.y) * (0.5 + vn2(vec2(P.x / (uCell * 3.0), uTime * 2.0))) * uDt;
  dust += j * uJetK.x; smoke += j * uJetK.y; heat += j * uJetK.z;
  // Damp air that the cloud lifts past its dew point turns to mist, and clears when it sinks again.
  float mist = 0.0;
  if (uMoistK.x > 0.0) {
    float lift = -texture(tLift, pc / uN).y * uCell, home = P.y - lift;
    vec2 at = (vec2(home) - vec2(uMoistA.x, uMoistB.x)) / vec2(uMoistA.y, uMoistB.y);
    vec2 on = exp(-at * at) * vec2(uMoistA.z, uMoistB.z);
    float damp = max(on.x * smoothstep(uMoistA.w * 0.4, uMoistA.w, lift), on.y * smoothstep(uMoistB.w * 0.4, uMoistB.w, lift));
    mist = uMoistK.x * damp * (uMoistK.y > 0.0 ? smoothstep(uMoistK.y, uMoistK.y * 0.3, smoke) : 1.0) * smoothstep(0.5, 0.12, max(heat, 0.0)) * (0.55 + 0.9 * vn2(vec2(P.x / (uCell * 14.0), home / (uCell * 3.0))));
  }
  mist = mix(d.b, mist, 1.0 - exp(-uDt * (mist > d.b ? 3.0 : 0.6))) * max(1.0 - uFade.z * uDt, 0.0);
  vec2 edge = uN - pc;
  float keep = smoothstep(0.0, 8.0, min(edge.x, edge.y));
  o = vec4(clamp(smoke, 0.0, 8.0), clamp(heat, -2.0, 8.0), clamp(mist, 0.0, 4.0), clamp(dust, 0.0, 8.0)) * keep;
}`;

// Each cell keeps the way back to where its gas stood when its set began, in cells.
const CARRY = /* glsl */`${HEAD}
uniform sampler2D tVel, tOff;
uniform float uKeep;
out vec4 o;
void main() {
  vec2 pc = gl_FragCoord.xy;
  float sx;
  vec2 back = backFrom(tVel, pc, sx);
  vec2 was = texture(tOff, back / uN).xy;
  o = vec4((was + back - pc) * uKeep, 0.0, 0.0);
}`;

/**
 * Makes the gas. nr and ny are cells out and up; cell is a cell's side in metres.
 * memory is how long air keeps the height it came from, in seconds.
 * @param {typeof import('three')} THREE
 * @param {ReturnType<typeof makePasses>} P
 */
export function makeGas(THREE, P, { nr = 256, ny = 512, cell = 14, levels = 5, sweeps = 3, cycles = 2, memory = 90 } = {}) {
  // Half floats round a slow fade down to a fast one, so the gas wants whole floats.
  const ext = P.renderer.extensions, type = ext.has('EXT_color_buffer_float') && ext.has('OES_texture_float_linear') ? THREE.FloatType : THREE.HalfFloatType;
  const target = (filter, level = 0) => {
    const t = new THREE.WebGLRenderTarget(nr >> level, ny >> level, { type, minFilter: filter, magFilter: filter, depthBuffer: false });
    t.texture.generateMipmaps = false;
    return t;
  };
  const soft = () => [target(THREE.LinearFilter), target(THREE.LinearFilter)];
  const vel = soft(), dye = soft(), offA = soft(), offB = soft(), lift = soft();
  // The pressure is solved on a ladder of grids: a coarse grid settles the large flow in a few sweeps.
  const prs = [], div = [], res = [];
  for (let l = 0; l <= levels; l++) { prs.push([target(THREE.LinearFilter, l), target(THREE.LinearFilter, l)]); div.push(target(THREE.NearestFilter, l)); res.push(target(THREE.NearestFilter, l)); }
  const v4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) });
  /** Every value the passes read. A blast's timeline writes the sources here. */
  const u = {
    uN: { value: new THREE.Vector2(nr, ny) }, uCell: { value: cell }, uDt: { value: 1 / 30 }, uTime: { value: 0 },
    tVel: { value: null }, tDye: { value: null }, tPrs: { value: null }, tFine: { value: null }, tDiv: { value: null }, tOff: { value: null }, tLift: { value: null }, uKeep: { value: 1 },
    uBall: v4(0, 1, 0, 0), uBallOn: { value: 0 }, uSwell: { value: 0 }, uShock: v4(0, 1, 0, 0), uScour: v4(1, cell * 2, 0, 0), uJet: v4(1, 1, 0, 0), uJetK: v4(0, 0, 0, 0.3),
    uMix: { value: new THREE.Vector2(0.1, 0.1) }, uForce: v4(1, 0.25, 0.004, 0.5), uLoad: { value: new THREE.Vector3(0.02, 0.02, 0.05) },
    uStrat: v4(1e-5, 5e-5, 9000, 11000), uFade: v4(0, 0.01, 0, 0.004), uFall: { value: new THREE.Vector2(2, 0.4) }, uCool: { value: 0.25 }, uCold: { value: 0 }, uFoot: { value: new THREE.Vector3(-0.9, 0.2, 1) },
    uMoistA: v4(1500, 300, 0, 200), uMoistB: v4(4000, 400, 0, 300), uMoistK: { value: new THREE.Vector2(0, 0) },
  };
  const m = Object.fromEntries(Object.entries({ VEL, DIV, RESID, RESTRICT, PROLONG, JACOBI, PROJECT, DYE, CARRY }).map(([k, src]) => [k, P.material(src, u)]));
  const swap = pair => { pair.reverse(); };
  const all = () => [...vel, ...dye, ...prs.flat(), ...div, ...res, ...offA, ...offB, ...lift];
  let time = 0;
  const turn = billowTurn(), weights = [0, 1];
  const grid = l => { u.uN.value.set(nr >> l, ny >> l); u.uCell.value = cell * 2 ** l; };
  const zero = t => { const r = P.renderer; r.setRenderTarget(t); r.clear(); };
  const smooth = (l, n) => {
    grid(l); u.tDiv.value = div[l].texture;
    for (let i = 0; i < n; i++) { u.tPrs.value = prs[l][0].texture; P.draw(m.JACOBI, prs[l][1]); swap(prs[l]); }
  };
  /** One trip down the ladder and up again. The finest grid keeps its last answer as its first guess. */
  function cycle() {
    for (let l = 0; l < levels; l++) {
      smooth(l, sweeps);
      u.tPrs.value = prs[l][0].texture; P.draw(m.RESID, res[l]);
      grid(l + 1); u.tDiv.value = res[l].texture; P.draw(m.RESTRICT, div[l + 1]);
      zero(prs[l + 1][0]);
    }
    smooth(levels, 24);
    for (let l = levels - 1; l >= 0; l--) {
      grid(l); u.tPrs.value = prs[l + 1][0].texture; u.tFine.value = prs[l][0].texture;
      P.draw(m.PROLONG, prs[l][1]); swap(prs[l]);
      smooth(l, sweeps);
    }
  }

  /** One step of dt seconds; life is how long a set of lobes lasts. */
  function step(dt, life = 9) {
    time += dt;
    u.uDt.value = dt; u.uTime.value = time;
    u.tVel.value = vel[0].texture; u.tDye.value = dye[0].texture;
    P.draw(m.VEL, vel[1]); swap(vel);
    u.tVel.value = vel[0].texture;
    P.draw(m.DIV, div[0]);
    for (let i = 0; i < cycles; i++) cycle();
    u.tPrs.value = prs[0][0].texture;
    P.draw(m.PROJECT, vel[1]); swap(vel);
    u.tVel.value = vel[0].texture;
    // The lobes ride the gas. Two sets take turns, and a set starts afresh while it is hidden.
    const sets = turn.next(dt, life);
    [offA, offB].forEach((pair, i) => {
      u.uKeep.value = sets[i].keep;
      u.tOff.value = pair[0].texture;
      P.draw(m.CARRY, pair[1]); swap(pair);
      weights[i] = sets[i].weight;
    });
    // How far each cell's air has climbed, for the mist.
    u.uKeep.value = Math.exp(-dt / memory);
    u.tOff.value = lift[0].texture;
    P.draw(m.CARRY, lift[1]); swap(lift);
    u.tLift.value = lift[0].texture;
    P.draw(m.DYE, dye[1]); swap(dye);
  }

  function clear() {
    time = 0; turn.clear(); weights[0] = 0; weights[1] = 1;
    const renderer = P.renderer, was = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    for (const t of all()) { renderer.setRenderTarget(t); renderer.clear(); }
    renderer.setRenderTarget(null);
    renderer.setClearAlpha(was);
  }

  return {
    u, nr, ny, cell, step, clear, materials: Object.values(m),
    /** The live grids, for a test's readback. */
    grids: () => ({ vel: vel[0], dye: dye[0], prs: prs[0][0], div: div[0] }),
    /** Writes the flow's sources now into the div grid, for a test. They are near 0 after a step. */
    residual() { grid(0); u.tVel.value = vel[0].texture; P.draw(m.DIV, div[0]); },
    get dye() { return dye[0].texture; }, get vel() { return vel[0].texture; },
    get offA() { return offA[0].texture; }, get offB() { return offB[0].texture; },
    /** The two sets' weights. Their squares add up to 1. */
    get phase() { return weights; },
    dispose() {
      for (const t of all()) t.dispose();
      for (const k of Object.keys(m)) m[k].dispose();
    },
  };
}
