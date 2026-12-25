// The picture of a blast: the gas plane turned into a cloud, lit, and laid over a scene.
// Shared parts: smoke.js lights the smoke, atmosphere-gl.ts is the sky and the sun by height, output.js is the tone curve.
// Light is in the sky bake's units: the sun's irradiance above the air is 20.
import { SMOKE } from '../../shared/smoke.js';
import { VOL_MEAN } from '../../shared/billows-fx.js';
import { OUTPUT } from '../../shared/output.js';
import { NOISE_HASH, NOISE_VALUE } from '../../shared/noise.js';
import { SKYBAKE_GLSL } from '../../shared/atmosphere-gl.js';

const MEAN = VOL_MEAN.toFixed(4);

const VIEW = /* glsl */`
uniform vec2 uRes;
uniform vec3 uCam;
uniform mat3 uBasis;
uniform float uTan;
vec3 rayAt(vec2 px) { return normalize(uBasis * vec3((px * 2.0 - uRes) / uRes.y * uTan, -1.0)); }
// uPlanet 1: the ground is a ball of the Earth's size, level at the blast.
uniform float uPlanet;
float groundT(vec3 ro, vec3 rd) {
  if (uPlanet > 0.5) {
    vec3 oc = ro + vec3(0.0, 6371000.0, 0.0);
    float b = dot(oc, rd), h = b * b - dot(oc, oc) + 6371000.0 * 6371000.0;
    if (h < 0.0) return 1e9;
    float t = -b - sqrt(h);
    return t > 0.0 ? t : 1e9;
  }
  return rd.y < -1e-5 ? -ro.y / rd.y : 1e9;
}`;

const GAS = /* glsl */`
precision highp sampler3D;
uniform sampler2D uDye, uOffA, uOffB;
uniform sampler3D uVol;
uniform vec2 uGasN, uPhase;
uniform float uGasCell;
// A cloud that has spread is thin gas over a long path: this keeps it as easy to see.
uniform float uGain;
// Lobe size in metres, the depth of the creases, then two finer sizes.
uniform vec4 uLobe;
// The wind's lean in metres per km of height, then a swing with height in metres.
uniform vec4 uLean;
// Large eddies: metres of push, their size, and the height where the push is whole.
uniform vec3 uWarp;
// The height where the cap begins, the depth of the change below it, and how much finer the stem's lobes are.
uniform vec3 uCap;
// A fountain is not round, and some of its jets climb higher: how much, how many, and the height where they part.
uniform vec3 uSpike;
// How much a low cloud heaves, and the size of its heaps.
uniform vec2 uHeave;
// How much wider the cloud is above a height: the share, and the heights where it starts and is whole.
uniform vec3 uWide;
// The cloud's size against its gas, how much wider the stem and the cap are, and how much taller the cap is.
uniform vec4 uGirth;
// The skirt at the stem's foot: how much wider, and its height.
uniform vec2 uSkirt;
// A world point's place in the round gas. Wind and large eddies break the roundness.
vec3 toGas(vec3 p) {
  float km = max(p.y, 0.0) * 0.001;
  p.xz -= uLean.xy * km + uLean.zw * sin(km * 1.9 + 0.7);
  vec3 w = (texture(uVol, p / uWarp.y + 0.13).rgb - vec3(0.56, 0.42, 0.42)) * uWarp.x * smoothstep(0.0, uWarp.z, p.y);
  p += vec3(w.x, w.z * 0.5, w.y);
  if (uSpike.x > 0.0) {
    float jets = smoothstep(0.42, 0.85, texture(uVol, vec3(normalize(p.xz + 1e-3) * uSpike.y * 0.04, 0.37)).b);
    p.y /= 1.0 + uSpike.x * jets * smoothstep(0.0, uSpike.z, p.y);
  }
  // A low cloud heaves: some of its parts stand higher.
  if (uHeave.x > 0.0) p.y /= 1.0 + uHeave.x * smoothstep(0.6, 0.92, texture(uVol, vec3(p.xz / uHeave.y, 0.61)).r);
  // The round gas draws in little air, so its cap and stem stay thin.
  p /= uGirth.x;
  p.y -= max(p.y - uCap.x, 0.0) * (1.0 - 1.0 / uGirth.w);
  p.xz /= mix(uGirth.y, uGirth.z, smoothstep(uCap.x - uCap.y * 0.6, uCap.x + uCap.y * 0.3, p.y)) * (1.0 + uSkirt.x * exp(-max(p.y, 0.0) / uSkirt.y));
  // The round gas makes a thin middle column; real ones are wide.
  if (uWide.x > 0.0) p.xz /= 1.0 + uWide.x * smoothstep(uWide.y, uWide.z, p.y);
  return p;
}
vec4 dyeAt(vec3 q) {
  vec2 uv = vec2(length(q.xz), q.y) / (uGasN * uGasCell);
  if (uv.x >= 1.0 || uv.y >= 1.0 || q.y < 0.0) return vec4(0.0);
  return texture(uDye, uv) * uGain;
}
float bodyOf(vec4 s) { return s.r + s.b + s.a; }
float bodyAt(vec3 q) { return min(bodyOf(dyeAt(q)), 3.0); }
// Joins the two noise sets. The squares of uPhase add up to 1.
float twoSets(vec2 ab) { return ${MEAN} + dot(uPhase, ab - ${MEAN}); }
// Round lobes that ride the gas: 0 in a crease, 1 on a crown.
float lobesAt(vec3 q, bool fine) {
  float r = length(q.xz);
  vec2 c = vec2(r, q.y) / uGasCell, uv = c / uGasN, dir = q.xz / max(r, 1e-3);
  vec2 a = c + texture(uOffA, uv).xy, b = c + texture(uOffB, uv).xy;
  // The noise has four cells a side: one cell is one lobe.
  float k = uGasCell / (uLobe.x * 4.0);
  vec3 pa = vec3(dir.x * a.x, a.y, dir.y * a.x) * k, pb = vec3(dir.x * b.x, b.y, dir.y * b.x) * k + 0.37;
  // The sum round the mean keeps its spread, so the smoke holds one fullness.
  float n = twoSets(vec2(texture(uVol, pa).b, texture(uVol, pb).b));
  // A stem is thin: its lobes are smaller than the cap's.
  float cap = smoothstep(uCap.x - uCap.y, uCap.x, q.y);
  if (cap < 1.0) n = mix(twoSets(vec2(texture(uVol, pa * uCap.z).b, texture(uVol, pb * uCap.z).b)), n, cap);
  if (fine) {
    n += uLobe.z * (twoSets(vec2(texture(uVol, pa * 3.7).g, texture(uVol, pb * 3.7).g)) - ${MEAN});
    n += uLobe.w * (twoSets(vec2(texture(uVol, pa * 9.1).g, texture(uVol, pb * 9.1).g)) - ${MEAN});
  }
  return n;
}
// Extinction per metre, the body's knee, the edge's softness, and the share of the body that is too thin to see.
uniform vec4 uDens;
// The share of their creases that mist and dust lose: both are smoother than smoke.
uniform vec2 uSoft;
// Over 0 is cloud.
float surf(vec4 s, float n) {
  float b = bodyOf(s);
  return b / (b + uDens.y) - uDens.w - uLobe.y * (1.0 - n) * (1.0 - (uSoft.x * s.b + uSoft.y * s.a) / max(b, 1e-4));
}
float openAt(vec3 q) { return 1.0 - smoothstep(-0.25, 0.4, surf(dyeAt(q), lobesAt(q, false))); }
`;

// hc / (lambda k) for 610, 550 and 465 nm; 1 at the sun's 5800 K. The JS twin is planck() in physics.js.
const PLANCK = /* glsl */`
vec3 planck(float T) {
  const vec3 B = vec3(23585.0, 26160.0, 30941.0);
  return (exp(B / 5800.0) - 1.0) / (exp(min(B / max(T, 300.0), 80.0)) - 1.0);
}`;

/** The cloud's march: light with cover in alpha, already exposed. */
export const MARCH = /* glsl */`precision highp float;
precision highp sampler2D;
${VIEW}${GAS}${SMOKE}${PLANCK}${SKYBAKE_GLSL}
// Absorption, multi-scatter, powder and the ambient floor; then the phase.
uniform vec4 uSm;
uniform float uSmG;
// The sun above the air and its place; the sky's light; the ground's light from below.
uniform vec3 uSunE, uSunD, uAmb, uBounce;
uniform float uEyeKm;
// The fireball: its place, its light as intensity, its radius, its heat and the gain of its glow.
uniform vec3 uFireAt, uFireE;
uniform float uFireR, uTemp, uGlow;
// Heat that counts as pure fireball, the heat share of cooler gas, and how much the crowns have cooled.
uniform vec3 uHot;
uniform vec3 uTintSmoke, uTintDust, uTintMist;
uniform float uNitro, uExpo;
// The cloud's bounds: radius, top, and the steps through them.
uniform vec3 uBound;
out vec4 o;
void main() {
  vec3 ro = uCam, rd = rayAt(gl_FragCoord.xy);
  float t0 = 0.0, t1 = groundT(ro, rd);
  o = vec4(0.0);
  if (abs(rd.y) > 1e-5) {
    float a = -ro.y / rd.y, b = (uBound.y - ro.y) / rd.y;
    t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b));
  } else if (ro.y < 0.0 || ro.y > uBound.y) return;
  float A = dot(rd.xz, rd.xz), B = dot(ro.xz, rd.xz), C = dot(ro.xz, ro.xz) - uBound.x * uBound.x, D = B * B - A * C;
  if (A < 1e-9 || D <= 0.0) return;
  float sq = sqrt(D);
  t0 = max(t0, (-B - sq) / A); t1 = min(t1, (-B + sq) / A);
  if (t1 <= t0) return;
  int N = int(uBound.z * 1.8);
  float ds = (t1 - t0) / uBound.z, st = ds * 0.5, L0 = uLobe.x;
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float tr = 1.0, t = t0 + jit * ds;
  bool inside = false;
  vec3 col = vec3(0.0);
  for (int i = 0; i < N; i++) {
    if (tr < 0.012 || t > t1) break;
    vec3 p = ro + rd * t, q = toGas(p);
    vec4 s = dyeAt(q);
    float body = min(bodyOf(s), 3.0);
    if (body < 0.004) { t += ds; inside = false; continue; }
    float n = lobesAt(q, true), f = surf(s, n);
    if (f > 0.0 && !inside) {
      // On entry, step back to the surface: each lobe gets a crisp edge.
      float a0 = max(t - st, t0), b0 = t;
      for (int k = 0; k < 3; k++) {
        float m = 0.5 * (a0 + b0);
        vec3 qm = toGas(ro + rd * m);
        if (surf(dyeAt(qm), lobesAt(qm, true)) > 0.0) b0 = m; else a0 = m;
      }
      t = b0; p = ro + rd * t; q = toGas(p);
      s = dyeAt(q); body = min(bodyOf(s), 3.0);
      n = lobesAt(q, true); f = surf(s, n);
    }
    inside = f > 0.0;
    float den = smoothstep(0.0, uDens.z, f) * (0.5 + body);
    if (den < 0.002) { t += st; continue; }
    float al = 1.0 - exp(-den * uDens.x * st), crease = smoothstep(0.2, 0.65, n), soft = s.b / max(bodyOf(s), 1e-4);
    crease = mix(crease, 0.85, soft * uSoft.x);
    // The sun: four taps through the cloud, and a near one for the lobe's own shade.
    float tau = bodyAt(q + uSunD * L0 * 1.4) * 0.6 + bodyAt(q + uSunD * L0 * 3.5) * 1.0 + bodyAt(q + uSunD * L0 * 8.0) * 1.6 + bodyAt(q + uSunD * L0 * 18.0) * 2.4;
    vec3 sun = uSunE * sbSun(uEyeKm + p.y * 0.001, uSunD.y);
    vec3 Li = sun * 0.3183 * smLight(tau * uSm.x, uSm.y, uSm.z, uSm.w) * (0.1 + 1.15 * openAt(q + uSunD * L0 * 0.55)) * (0.4 + 0.6 * crease) * smPhase(dot(rd, uSunD), uSmG) * 12.566;
    // The sky lights the crowns; the ground lights the undersides.
    float above = exp(-bodyAt(q + vec3(0.0, L0 * 3.0, 0.0)) * 1.4), openU = openAt(q + vec3(0.0, L0 * 0.55, 0.0));
    Li += uAmb * (0.08 + 0.27 * above + 0.65 * openU) * (0.2 + 0.8 * crease);
    Li += uBounce * openAt(q - vec3(0.0, L0 * 0.55, 0.0)) * crease / (1.0 + p.y * p.y / 4.0e6);
    // The fireball lights the smoke round it.
    vec3 Lv = uFireAt - p;
    float d2 = dot(Lv, Lv);
    vec3 Lf = Lv * inversesqrt(max(d2, 1.0));
    if (uFireE.r > 0.0) {
      float tf = bodyAt(q + Lf * L0 * 1.3) * 0.5 + bodyAt(q + Lf * L0 * 3.2) * 0.8 + bodyAt(q + Lf * L0 * 7.0) * 1.2;
      Li += uFireE / (d2 + uFireR * uFireR) * 0.3183 * smLight(tf * uSm.x, uSm.y, uSm.z, uSm.w) * (0.25 + 1.2 * openAt(q + Lf * L0 * 0.55)) * smPhase(dot(rd, Lf), uSmG) * 12.566;
    }
    // Dust is the ground's colour, mist is white, and the bomb's own cloud is brown with burnt air while it is hot.
    vec3 tint = (uTintSmoke * s.r + uTintDust * s.a + uTintMist * s.b) / max(bodyOf(s), 1e-4);
    tint *= mix(vec3(1.0), vec3(0.8, 0.47, 0.28), uNitro * clamp(s.r * 1.3, 0.0, 1.0) * (1.0 - soft));
    // Hot gas glows as a black body. Thin smoke and the crowns cool first, so the creases glow longest.
    float pure = clamp(s.g / uHot.x, 0.0, 1.0);
    float T = uTemp * mix(uHot.y, 1.0, pure) * (1.0 - uHot.z * smoothstep(0.3, 0.75, n));
    vec3 Le = planck(T) * uGlow * s.r / max(bodyOf(s), 1e-4);
    col += tr * al * (Li * tint + Le);
    tr *= 1.0 - al;
    t += st;
  }
  o = vec4(min(col * uExpo, vec3(6.0e4)), 1.0 - tr);
}`;

const SHADE = /* glsl */`// The cloud's shade on a point on the ground.
float cloudShade(vec3 p) {
  float sh = 0.0;
  for (int i = 1; i < 12; i++) sh += bodyAt(toGas(p + uSunD * float(i) * uLobe.x * 2.2));
  return exp(-sh * 0.9);
}`;

/**
 * The final picture. A scene's GLSL defines:
 *   vec3 backdrop(vec3 ro, vec3 rd, float tG)   the light behind the cloud; tG is the way to the ground
 *   vec3 airlight(vec3 rd)                      the colour of the air between the eye and the blast
 *   vec3 front(vec3 rd, vec3 c)                 optional, with #define FRONT: what stands before the blast, laid over the exposed picture c
 */
export const show = scene => /* glsl */`precision highp float;
precision highp sampler2D;
${VIEW}${GAS}${PLANCK}${SKYBAKE_GLSL}${NOISE_HASH}${NOISE_VALUE}${OUTPUT}
uniform sampler2D uCloud;
uniform vec3 uSunE, uSunD, uAmb;
uniform float uEyeKm, uSkyK;
uniform vec3 uFireAt, uFireE;
uniform float uFireR, uTemp, uExpo, uAge, uTime;
// The glare of the fireball in the lens: its light at the eye, and a veil over the whole frame.
uniform vec2 uGlare;
// The shock: its radius, the shell's strength, and the dust it lifts.
uniform vec3 uFront;
// How far light goes through the air before a third is left, in metres, and the way to the blast.
uniform vec3 uClear;
uniform float uFar;
out vec4 o;
${SHADE}
// The fireball's light on a surface at p that faces n.
vec3 fireOn(vec3 p, vec3 n) {
  vec3 L = uFireAt - p;
  float d2 = dot(L, L);
  return uFireE / (d2 + uFireR * uFireR) * max(dot(n, L * inversesqrt(d2)), 0.0);
}
${scene}
void main() {
  vec3 rd = rayAt(gl_FragCoord.xy);
  // The shell of pressed air bends the view behind it.
  vec3 m = uCam - uFireAt * vec3(1.0, 0.0, 1.0);
  vec3 perp = m - rd * dot(m, rd);
  float b = length(perp), wid = uFront.x * 0.012 + 10.0, dd = (b - uFront.x) / wid;
  float shell = uFront.y * (dd > 0.0 ? exp(-dd * dd * 3.0) : exp(dd * 0.6)) * step(uFront.x * uFront.x, dot(m, m)) * smoothstep(0.0, uFront.x * 0.05, perp.y);
  vec3 dir = normalize(rd - perp / max(b, 1.0) * shell * 0.01);
  float tG = groundT(uCam, dir);
  vec3 bg = backdrop(uCam, dir, tG) * (1.0 + 0.1 * shell);
  vec2 uv = gl_FragCoord.xy / uRes, e = 1.0 / vec2(textureSize(uCloud, 0));
  // A small tent filter softens the march's grain.
  vec4 s = texture(uCloud, uv) * 0.4 + 0.15 * (texture(uCloud, uv + vec2(e.x, 0.0)) + texture(uCloud, uv - vec2(e.x, 0.0)) + texture(uCloud, uv + vec2(0.0, e.y)) + texture(uCloud, uv - vec2(0.0, e.y)));
  // The cloud stands in the same air as the land behind it.
  vec3 through = exp(-uFar / uClear);
  vec3 c = s.rgb * through + (airlight(rd) * s.a * (1.0 - through) + bg * (1.0 - s.a)) * uExpo;
  // A scene may lay its own air over the blast: mist, or clouds nearer than it.
  #ifdef FRONT
  c = front(rd, c);
  #endif
  // Glare: the lens spreads the fireball's light, most of all near it.
  vec3 toFire = uFireAt - uCam;
  float ang = acos(clamp(dot(rd, normalize(toFire)), -1.0, 1.0)), size = uFireR / length(toFire) + 0.004;
  float x = ang / size;
  c += planck(max(uTemp, 1000.0)) / max(planck(max(uTemp, 1000.0)).g, 1e-6) * (uGlare.x * (1.0 / (1.0 + x * x * x) + 0.05 / (1.0 + x * 0.35)) + uGlare.y);
  o = vec4(ouFilmAces(c, 1.0, gl_FragCoord.xy), 1.0);
}`;

/** A picture with no gas: the scene gives picture(rd), the light for the film. */
export const bare = scene => /* glsl */`precision highp float;
precision highp sampler2D;
${VIEW}${PLANCK}${SKYBAKE_GLSL}${NOISE_HASH}${NOISE_VALUE}${OUTPUT}
uniform vec3 uSunE, uSunD, uAmb;
uniform float uEyeKm, uExpo, uAge, uTime;
out vec4 o;
${scene}
void main() { o = vec4(ouFilmAces(picture(rayAt(gl_FragCoord.xy)), 1.0, gl_FragCoord.xy), 1.0); }`;

/** A layer of cloud a scene draws for itself, at part size. body holds main() with two outputs: the light with its cover, then the scene's own numbers. */
export const layer = body => /* glsl */`precision highp float;
precision highp sampler2D;
${VIEW}${GAS}${SKYBAKE_GLSL}
uniform vec3 uSunE, uSunD, uAmb, uFireAt, uFireE, uClear;
uniform float uEyeKm, uFireR, uAge, uFar;
${SHADE}
${body}`;
