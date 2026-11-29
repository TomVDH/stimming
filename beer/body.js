// Shaders for the beer body, the head and the fizz.
import { NOISE, ROOM, PROF } from './room.js';

/* ---------- the beer ---------- */
// The beer is a lathe of the glass's inner wall, from the floor to the level, closed on top.
// Each pixel follows its ray through the beer: refract in, cross the beer, refract out.
// Beer-Lambert colours it by the true path; haze scatters the lamp forward.
export const BEER_VS = PROF + `
attribute vec2 aTS;    // height fraction, radial fraction (1 on the wall)
uniform float uLevel;
varying vec3 vW, vN;
void main() {
  vec2 dir = normalize(position.xz + 1e-6);
  // The top is one flat plane; its edge sits where that plane meets the wall.
  vec2 wh = wallHit(dir, uLevel);
  vec3 pos, n;
  if (aTS.x > 0.999) {
    vec2 xz = dir * wh.x * aTS.y;
    pos = vec3(xz.x, clamp(LEV(xz), uGYb + 0.05, uGH), xz.y);
    n = aTS.y < 0.999 ? normalize(vec3(-uSlope.x, 1.0, -uSlope.y)) : normalize(vec3(dir.x, -gp(pos.y).w, dir.y));
  } else {
    float y = mix(uGYb + 0.05, max(wh.y, uGYb + 0.05), aTS.x);
    vec4 P = gp(y);
    pos = vec3(dir.x * P.y, y, dir.y * P.y);
    n = normalize(vec3(dir.x, -P.w, dir.y));
  }
  vW = pos; vN = n;
  gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
}`;
export const BEER_FS = NOISE + ROOM + PROF + `
uniform sampler2D uBehind;
uniform mat4 projectionMatrix;
uniform vec3 uSigma, uKey;
uniform float uLevel, uHaze, uSurge, uClear, uDepthK;
uniform vec4 uLiq;     // dev: backlight, shimmer, creamy band, side darkening (1 each)
uniform sampler2D uCloud;   // probe 2: the bubble cloud in the slice
uniform vec4 uCloudK;       // half span in x, floor y, height, on
float cloudAt(vec3 p) { return texture2D(uCloud, vec2(p.x / (2.0 * uCloudK.x) + 0.5, (p.y - uCloudK.y) / uCloudK.z)).r; }
varying vec3 vW, vN;
bool inBeer(vec3 p) { return p.y > uGYb && p.y < LEV(p.xz) && length(p.xz) < gp(p.y).y; }
void main() {
  vec3 v = normalize(cameraPosition - vW), n = normalize(vN);
  float c = max(dot(n, v), 0.0);
  float F = 0.02 + 0.98 * pow(1.0 - c, 5.0);
  // Against the glass, beer reflects almost nothing: only the open top is a mirror.
  if (vW.y < LEV(vW.xz) - 0.03) F *= 0.04;
  vec3 d = refract(-v, n, 1.0 / 1.333);
  // March out of the beer, then bisect to the wall, the floor or the surface.
  // A ray that meets the surface from below too steeply reflects: the silver underside.
  float t = 0.0, st = 0.4;
  vec3 X = vW, P0 = vW, dd = d, d2 = d, nx = n;
  for (int bnc = 0; bnc < 2; bnc++) {
    float tt = 0.0;
    for (int i = 0; i < 36; i++) { if (!inBeer(P0 + dd * (tt + st))) break; tt += st; }
    float a = tt, b = tt + st;
    for (int k = 0; k < 8; k++) { float m = 0.5 * (a + b); if (inBeer(P0 + dd * m)) a = m; else b = m; }
    t += b;
    X = P0 + dd * b;
    vec4 P = gp(X.y);
    // The surface's normal at the top; the wall's or the floor's below it.
    if (X.y >= LEV(X.xz) - 0.03) nx = normalize(vec3(-uSlope.x, 1.0, -uSlope.y));
    else nx = X.y <= uGYb + 0.02 ? vec3(0.0, -1.0, 0.0) : normalize(vec3(X.x, -P.w * length(X.xz), X.z));
    d2 = refract(dd, -nx, 1.333);
    if (dot(d2, d2) > 1e-4) break;
    dd = reflect(dd, -nx);
    d2 = dd;
    P0 = X - nx * 0.03;
  }
  // The room behind, seen along the exit ray.
  vec4 clip = projectionMatrix * viewMatrix * vec4(X + d2 * 40.0, 1.0);
  vec2 uv = clamp(clip.xy / clip.w * 0.5 + 0.5, 0.001, 0.999);
  vec3 behind = texture2D(uBehind, uv).rgb;
  // A broad light panel stands behind the glass, as in a product shot.
  // Rays the glass bends away from it read dark, so the edges deepen.
  vec3 Ld = normalize(vec3(LAMP.x * 0.4, LAMP.y + 4.0, BACK_Z) - toW(X));
  float k = max(dot(dirW(normalize(d2)), Ld), 0.0);
  float panel = (pow(k, 8.0) * 0.22 + pow(k, 24.0) * 1.2 + pow(k, 80.0) * 1.4) * uLiq.x;
  // The panel is brighter at its top; the beer is brightest high and darkens toward the floor.
  float lift = smoothstep(uGYb, LEV(X.xz) + 1.0, X.y);
  vec3 light = behind + uLamp * panel * (0.4 + 0.8 * lift);
  // The curved beer gathers light into soft moving streaks: a caustic shimmer.
  // A cylinder bends light into near-vertical bands.
  float sh = noise(vec2(atan(X.x, X.z) * 4.0 + uTime * 0.1, X.y * 0.18 - uTime * 0.04)) * noise(vec2(atan(X.x, X.z) * 7.0 - uTime * 0.07, X.y * 0.3));
  // Sharpened: bright streaks and darker gaps give the body depth.
  light *= mix(1.0, 0.78 + 0.85 * smoothstep(0.12, 0.45, sh), uLiq.y);
  // Beer-Lambert along the true path gives the gold its depth.
  // Pale beers take a depth gain: thin edges stay straw, the thick middle runs gold.
  vec3 T = exp(-uSigma * t * uDepthK);
  vec3 col = light * T;
  // Haze and the surge scatter a little light forward, tinted by the beer.
  // The bubble cloud clears from the floor up.
  float sg = uSurge * smoothstep(uClear - 1.0, uClear + 1.0, 0.5 * (vW.y + X.y));
  // With the solver, the cloud's shape comes from its flow.
  if (uCloudK.w > 0.5) sg = 0.9 * min(max(cloudAt(vW) + cloudAt(0.5 * (vW + X)) + cloudAt(X) - 0.21, 0.0), 1.2) / 3.0;
  float ext = (uHaze * 0.5 + sg * 0.12) * t;
  col = col * exp(-ext) + uLamp * 0.45 * exp(-uSigma * (0.8 + 0.6 * t)) * (1.0 - exp(-ext));
  // Subsurface: haze and fine bubbles scatter the lamp through the body.
  // Thick paths glow deeper gold; thin ones stay pale.
  float ss = (0.045 + uHaze * 1.5 + sg * 0.3) * (1.0 - exp(-0.35 * t));
  col += uLamp * exp(-uSigma * (0.5 + 0.7 * t)) * ss * (0.8 + 0.4 * lift);
  // Just under the head the beer is full of fine bubbles: a bright, creamy band.
  col += uLamp * exp(-uSigma * 1.2) * 0.35 * uLiq.z * smoothstep(LEV(vW.xz) - 0.7, LEV(vW.xz) - 0.02, vW.y);
  // Toward the sides the bowl bends the view off the backlight: deeper, darker gold.
  float sideK = vW.y < LEV(vW.xz) - 0.05 ? smoothstep(0.1, 0.92, c) : 1.0;
  col *= mix(vec3(1.0), mix(vec3(0.52, 0.42, 0.24), vec3(1.0), sideK), uLiq.w);
  col = col * (1.0 - F) + studio(vW, reflect(-v, n)) * F;
  gl_FragColor = vec4(safe(col), 1.0);
}`;

/* ---------- the head ---------- */
export const FOAM_VS = PROF + `
attribute vec2 aTS;
uniform float uLevel, uTop, uDome, uRock, uTime, uMound;
uniform vec2 uSwirl;   // the swirl's share of the surface slope
uniform vec3 uHit;     // jet landing x, z; strength 0..1
varying vec3 vW, vN;
varying float vS, vHit, vHang;
${NOISE}
void main() {
  vec2 dir = normalize(position.xz + 1e-6);
  // The head's foot sits on the beer's plane, edge to edge with it.
  vec2 wb = wallHit(dir, uLevel);
  float Rw = max(wb.x, 0.5), t0 = max(uTop - uLevel, 0.0);
  // A young head is a mound where the jet lands; it spreads as it grows.
  // Foam is stiff: its top follows a swirl far less than the beer under it.
  #define TH(q) max(t0 * mix(1.0, 1.8 * exp(-dot((q) - uHit.xy, (q) - uHit.xy) / (Rw * Rw * 0.55)), uMound) - 0.65 * dot(uSwirl, (q)), 0.02)
  float thw = TH(dir * wb.x);
  vHang = 0.3;
  vec3 pos;
  if (aTS.x > 0.999) {
    float rT = gp(min(wb.y + thw, uGH - 0.05)).y;
    vec2 xz = dir * rT * aTS.y;
    float k4 = aTS.y * aTS.y; k4 *= k4;
    pos = vec3(xz.x, mix(LEV(xz) + TH(xz), wb.y + thw, k4), xz.y);
  } else {
    // The foot hangs into the beer, unevenly round the glass.
    float hang = 0.1 + 0.3 * fbm(vec2(atan(dir.y, dir.x) * 2.5, 1.7));
    vHang = hang;
    float y = wb.y - 0.05 - hang + aTS.x * (thw + 0.05 + hang);
    float r = gp(min(y, uGH - 0.05)).y;
    pos = vec3(dir.x * r, y, dir.y * r);
  }
  vec3 n = normalize(vec3(dir.x, 0.0, dir.y));
  if (aTS.x > 0.999) {
    // The top domes and stands in soft peaks.
    float k = aTS.y;
    pos.y += uDome * (1.0 - k * k) + uRock * (fbm(pos.xz * 0.9 + 3.7) - 0.45) * (1.0 - 0.5 * k * k);
    // The jet digs a crater and throws up a churning ring.
    vec2 dh = pos.xz - uHit.xy;
    float d = length(dh), a = atan(dh.y, dh.x);
    float crater = exp(-d * d / 0.7), ring = exp(-(d - 1.3) * (d - 1.3) / 0.5);
    float churn = 0.5 + 0.5 * sin(uTime * 9.0 + a * 5.0 + d * 3.0) * fbm(pos.xz * 1.7 + uTime * 0.8);
    pos.y += uHit.z * (-1.4 * crater + 0.5 * ring * churn);
    vHit = uHit.z * exp(-d * d / 2.2);
    n = vec3(0.0, 1.0, 0.0);
  } else vHit = 0.0;
  vW = pos; vN = n; vS = aTS.x;
  gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
}`;
export const FOAM_FS = NOISE + ROOM + PROF + `
uniform vec3 uFoamCol, uSigma, uKey;
uniform float uLevel, uTop, uCell, uCoarse, uDome;
uniform vec2 uSwirl;
varying vec3 vW, vN;
varying float vS, vHit, vHang;
// The head as a volume: foam extinction is high; bubble cells vary it.
float foamD(vec3 p) {
  float lev = LEV(p.xz), R = max(gp(clamp(p.y, uGYb, uGH)).y, 0.1);
  float rr = length(p.xz) / R;
  float top = uTop + dot(uSlope - 0.65 * uSwirl, p.xz) + uDome * (1.0 - rr * rr);
  if (p.y < lev || p.y > top || rr > 1.0) return 0.0;
  return 2.6 * (0.6 + 0.8 * vn(p * 5.0));
}
/* ---------- K3 lighting: Fire's smoke shading (shared/fire.js, volume()) ---------- */
// The cloudbottle/scene.js template: Beer, a multiple-scatter lobe, powder, an ambient floor.
const float ABSORB = 2.0, AMBIENT = 0.5, POWDER = 0.59, MULTI = 1.0, G_HG = 0.55;
float lightT(vec3 p, vec3 Lg) {
  // Three taps toward the light; the far tap stands for the rest of the head.
  float sum = foamD(p + Lg * 0.25) * 0.25 + foamD(p + Lg * 0.7) * 0.45 + foamD(p + Lg * 1.6) * 0.9;
  float tau = sum * ABSORB * 0.5;
  float beer = exp(-tau);
  float ms = exp(-tau * 0.25) * 0.5;
  float base = mix(beer, beer + ms, MULTI);
  float powder = 1.0 - exp(-tau * 2.0);
  return clamp(mix(base, base * powder, POWDER) + AMBIENT, 0.0, 1.0);
}
/* ---------- end K3 lighting ---------- */
void main() {
  vec3 v = normalize(cameraPosition - vW);
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
  if (dot(n, v) < 0.0) n = -n;
  float sf = clamp((vW.y - LEV(vW.xz)) / max(uTop - uLevel, 0.05), 0.0, 1.0);
  float r = length(vW.xz);
  bool isTop = vS > 0.999;
  // Wrap light from the key: foam scatters, so no face goes dark.
  float key = clamp((dot(n, normalize(KEY_DIR)) + 0.6) / 1.6, 0.0, 1.0);
  float side = isTop ? 1.0 : 0.62 + 0.38 * pow(max(dot(normalize(vec3(vW.x, 0.0, vW.z)), v), 0.0), 0.8);
  vec2 q = isTop ? vW.xz : vec2(atan(vW.x, vW.z) * max(r, 1.0), vW.y);
  // Bubbles grow with height and age; the jet's churn makes them loose and big.
  // The cell size must not vary with height, or the grid stretches.
  float cs = uCell * 1.9 * (1.0 + uCoarse) * (1.0 + 2.5 * vHit);
  vec4 F = voro(q / cs);
  vec4 F2 = voro(q / (cs * 0.45) + 7.3);
  float wall = 1.0 - smoothstep(0.03, 0.12, F.y - F.x);
  float dome = clamp(0.5 + 1.3 * dot(F.zw, vec2(0.6, -0.5)), 0.0, 1.0);
  float id = hash(floor(q / cs + F.zw)), id2 = hash(floor(q / (cs * 0.45) + 7.3 + F2.zw));
  // Pressed on the glass, a bubble is a round grey face with a bright rim.
  // Light from the key lights its lower inner edge, as a lens does.
  float tex;
  if (isTop) tex = 0.8 + 0.14 * dome + 0.1 * wall;
  else {
    float r1 = 0.3 + 0.2 * id, r2 = 0.3 + 0.2 * id2;
    float in1 = smoothstep(r1, r1 - 0.07, F.x) * step(0.3 - 0.2 * sf, id);
    float in2 = smoothstep(r2, r2 - 0.07, F2.x) * step(0.25, id2);
    // A square, not pow(): pow() of a negative base is undefined, and some GPUs return NaN.
    // That NaN drew every bubble face black.
    float rq = (F.x - r1 + 0.04) / 0.035;
    float rim1 = exp(-rq * rq);
    // A small key glint sits up left in each face.
    float spot = exp(-dot(F.zw - vec2(0.12, -0.12) * r1 * 2.0, F.zw - vec2(0.12, -0.12) * r1 * 2.0) / (r1 * r1 * 0.04));
    // Faces sit well under the white between them, so the bubbles read at a glance.
    float face1 = 0.56 + 0.1 * smoothstep(0.0, r1, F.x) + 0.3 * spot;
    tex = mix(0.97, face1, in1 * (0.7 + 0.3 * sf));
    tex = mix(tex, 0.8, in2 * (1.0 - in1) * 0.7);
    tex += 0.16 * rim1 * step(0.35 - 0.25 * sf, id);
    tex *= 0.95 + 0.06 * id;
    // Fine foam reads as cream: the smaller the bubbles, the gentler their pattern.
    tex = mix(mix(0.94, 1.0, tex), tex, smoothstep(0.03, 0.14, uCell));
  }
  // Kept under white, so the bubbles survive the film curve.
  vec3 col = uFoamCol * (0.3 + 0.56 * key) * side * tex * mix(0.86, 1.0, sf);
  // The glass shades the head where they meet: round the top's edge, and just under it on the side.
  float wallR = max(gp(clamp(vW.y, uGYb, uGH)).y, 0.1);
  float occ = isTop ? smoothstep(wallR * 0.72, wallR, r) : smoothstep(0.82, 1.0, sf);
  col *= 1.0 - 0.22 * occ;
  // Each cell catches a small glint of the key on its dome.
  float gl = exp(-dot(F.zw - vec2(-0.18, 0.2), F.zw - vec2(-0.18, 0.2)) * 60.0) * step(0.45, id);
  col += uKey * 0.28 * gl * key * (isTop ? 0.5 : 1.0);
  // The lamp behind, through the head: Fire's smoke shading along the view.
  vec3 lampW = vec3(LAMP.x * 0.4, LAMP.y + 4.0, BACK_Z);
  vec3 Lw = normalize(lampW - toW(vW));
  vec3 Lg = transpose(mat3(uG2W)) * Lw;
  float ph = hgPhase(-dot(dirW(v), Lw), G_HG) * 12.566;
  float lit = 0.0, Tv = 1.0;
  for (int i = 0; i < 3; i++) {
    vec3 pp = vW - v * (0.05 + 0.2 * float(i));
    float d = foamD(pp);
    float al = 1.0 - exp(-d * 0.2);
    lit += Tv * al * lightT(pp, Lg);
    Tv *= 1.0 - al;
  }
  // Thin foam at the rim of the silhouette lets the most light through.
  float thin = pow(1.0 - abs(dot(n, v)), 2.0);
  vec3 through = uLamp * mix(exp(-uSigma * 1.6), vec3(1.0), 0.35 + 0.65 * sf) * lit * ph;
  // The lamp through the head stays under white, or it washes the bubbles out.
  // Lit from behind, the translucent head glows.
  col += min(through, vec3(1.6)) * uFoamCol * (0.1 + 0.3 * thin);
  // The head's foot: wet, dense and golden, blending softly into the beer.
  vec3 wet = uLamp * exp(-uSigma * 2.2) * 0.6 + uFoamCol * 0.24;
  col = mix(col, wet, pow(1.0 - smoothstep(0.0, 0.28, sf), 1.6) * 0.8);
  // Warm cream low, cool white high.
  col *= mix(vec3(1.0, 0.93, 0.84), vec3(1.0, 1.0, 1.02), sf);
  // In the crater, golden beer shows between loose bubbles.
  col = mix(col, uLamp * exp(-uSigma * 1.5) * 0.7 * (0.7 + 0.6 * wall), smoothstep(0.25, 0.9, vHit) * 0.75);
  // Under the beer's level the foot thins: solid, then a net of bubble walls, then beer.
  float alpha = 1.0, dl = LEV(vW.xz) - vW.y;
  if (!isTop && dl > 0.0) {
    float k = clamp(dl / max(vHang, 0.05), 0.0, 1.0);
    alpha = max(1.0 - 1.3 * k, wall * (1.0 - k) * 0.9);
    col = mix(col, uLamp * exp(-uSigma * 1.4) * 0.6 + uFoamCol * 0.2, 0.5 * k);
  }
  gl_FragColor = vec4(safe(col), alpha);
}`;

/* ---------- fizz ---------- */
// Every bubble is a sprite placed by its kind, from time alone.
// 0 train: from a nucleation site; radius grows linearly, so height grows as age cubed.
// 1 wall: clings to the glass after the pour, grows, lets go and rises.
// 2 surge: fine bubbles that roll up in a slow vortex after the pour.
// 3 pop: a sparkle where a bubble bursts; 4 spray: a droplet thrown up by a burst.
export const FIZZ_VS = PROF + `
attribute vec4 aA;     // kind, seed, index, spare
attribute vec4 aB;     // per-kind data
uniform float uTime, uLevel, uSurge, uWall, uWallT, uFizz, uFocus, uCoc, uPx, uOn;
uniform vec4 uSplash;   // landing point, strength
uniform sampler2D uCloud;   // the plume's gas, in the jet's plane
uniform vec4 uCloudK;       // half span in x, floor y, height, on
uniform float uPlumeZ;      // the plume plane's z
varying vec2 vQ;
varying float vA, vKind, vR;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void main() {
  float kind = aA.x, seed = aA.y, k = aA.z;
  vec3 c = vec3(0.0);
  float R = 0.0, alpha = 0.0;
  float depth = uLevel - uGYb;
  if (uOn > 0.5 && depth > 0.3) {
    if (kind < 0.5) {
      // A train: bubbles leave the site at a steady rate and reach the top at the end of their life.
      // Each site fires at its own pace, and no two gaps are quite equal.
      float life = 1.9 + 1.6 * h1(seed * 3.7), n = 40.0;
      float age = fract((uTime / life) + (k + 0.45 * (h1(seed * 11.0 + k * 0.731) - 0.5)) / n + seed) * life;
      float y0 = max(aB.y, uGYb + 0.15);
      float A = (uLevel - y0) / (life * life * life);
      c = vec3(aB.x, y0 + A * age * age * age, aB.z);
      // Trains rise near straight; the big bubbles at the top sway a little.
      c.xz += 0.006 * age * age * vec2(sin(age * 9.0 + seed * 40.0), cos(age * 7.0 + seed * 20.0));
      // A centre site twists: its train winds round the axis as it climbs.
      float tw = 1.0 - smoothstep(0.25, 0.35, length(aB.xz));
      c.xz += tw * min(0.05 + 0.16 * age, 0.4) * vec2(sin(age * 2.4 + seed * 31.0), cos(age * 2.4 + seed * 31.0));
      R = (0.008 + 0.04 * age / life) * (0.8 + 0.4 * uFizz);
      alpha = step(fract(seed * 7.3), 0.25 + 0.75 * uFizz);
    } else if (kind < 1.5) {
      // A wall bubble: grow in place, then rise.
      float P = 6.0 + 8.0 * h1(seed * 3.1);
      float tau = mod(uWallT + seed * P, P);
      float ang = aB.x, y = mix(uGYb + 0.4, uLevel - 0.3, aB.y);
      float rmax = aB.z;
      float grow = clamp(tau / (0.7 * P), 0.0, 1.0);
      R = 0.004 + rmax * 0.55 * grow;
      float rise = max(tau - 0.7 * P, 0.0);
      y += 4.0 * rise * rise + 2.0 * rise;
      float rr = gp(y).y - R * 0.9;
      c = vec3(sin(ang) * rr, y, cos(ang) * rr);
      alpha = step(h1(seed * 5.7), uWall);
    } else if (kind < 2.5) {
      // The surge: a cloud that rolls up and around.
      float f = fract(aB.w + uTime * (0.05 + 0.04 * aB.y));
      float y = uGYb + 0.2 + f * (depth - 0.3);
      float ang = aB.x + uTime * (0.25 + 0.35 * (1.0 - aB.z));
      float rr = aB.z * (gp(y).y - 0.15);
      c = vec3(sin(ang) * rr, y, cos(ang) * rr);
      R = 0.005 + 0.009 * aB.y;
      // The cloud shows only where the plume has gas, near the jet's plane (Tom, 2026-11-29).
      // So it is a column that billows with the flow, not a fill of the whole body.
      float lg = clamp(texture2D(uCloud, vec2(c.x / (2.0 * uCloudK.x) + 0.5, (c.y - uCloudK.y) / uCloudK.z)).r * 1.7, 0.0, 1.0);
      float dzp = (c.z - uPlumeZ) / 1.3;
      lg *= exp(-dzp * dzp);
      alpha = 0.45 * lg * smoothstep(0.0, 0.15, f) * smoothstep(1.0, 0.8, f) * step(h1(seed * 9.1), lg * 1.2);
    } else {
      // A burst at the top: a sparkle, then droplets thrown up.
      float rate = 0.6 + 1.2 * uFizz;
      float t = fract(uTime * rate * (0.5 + h1(seed)) + seed);
      float ang = aB.x, rr = sqrt(aB.y) * (gp(uLevel).y - 0.2);
      c = vec3(sin(ang) * rr, 0.0, cos(ang) * rr);
      c.y = LEV(c.xz) + 0.02;
      // On a tilted surface, keep the pop inside the wall at its height.
      float rw = max(gp(c.y).y - 0.25, 0.0);
      c.xz *= min(1.0, rw / max(rr, 1e-3));
      c.y = LEV(c.xz) + 0.02;
      if (kind < 3.5) { R = 0.06 * (1.0 - t / 0.05); alpha = step(t, 0.05); }
      else {
        float tt = t * 0.6 / max(rate, 0.1);
        float vy = 18.0 + 22.0 * h1(seed * 2.3), vx = (h1(seed * 4.1) - 0.5) * 10.0;
        c += vec3(vx * tt, vy * tt - 490.0 * tt * tt, (h1(seed * 6.7) - 0.5) * 10.0 * tt);
        R = 0.012;
        alpha = step(t, 0.12) * step(LEV(c.xz), c.y);
      }
      alpha *= step(0.15, uFizz);
    }
    if (c.y > LEV(c.xz) - R * 0.6 && kind < 2.5) alpha = 0.0;
  }
  // Splash: while the jet lands, spray droplets leap from where it hits.
  if (kind > 3.5 && uSplash.w > 0.05 && h1(seed * 8.3) < 0.7) {
    float t = fract(uTime * 2.2 * (0.6 + h1(seed * 1.7)) + seed * 3.1);
    float an = h1(seed * 2.9) * 6.2832, sp = 6.0 + 16.0 * h1(seed * 5.3);
    vec3 vel = vec3(cos(an) * sp, 22.0 + 30.0 * h1(seed * 7.1), sin(an) * sp);
    float tt = t * 0.22;
    c = uSplash.xyz + vel * tt + vec3(0.0, -490.0 * tt * tt, 0.0);
    // Droplets stay inside the glass and end at the surface.
    float rw = max(gp(clamp(c.y, uGYb, uGH)).y - 0.2, 0.0);
    c.xz *= min(1.0, rw / max(length(c.xz), 1e-3));
    R = 0.012 + 0.014 * h1(seed * 9.7);
    alpha = step(t, 0.9) * uSplash.w * step(uGYb, c.y) * step(c.y, uGH);
  }
  // Out of focus, a bubble spreads into a soft disc and dims.
  vec4 view = viewMatrix * vec4(c, 1.0);
  float dz = -view.z;
  float coc = abs(dz - uFocus) / dz * uCoc;
  float Rd = max(max(R, coc), uPx * dz);
  vA = alpha * clamp((R * R) / (Rd * Rd) * 1.6, 0.0, 1.0);
  if (vA < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vQ = position.xy; vKind = kind; vR = Rd;
  view.xy += position.xy * Rd;
  gl_Position = projectionMatrix * view;
}`;
export const FIZZ_FS = `
uniform vec3 uLamp, uKey, uSigma;
varying vec2 vQ;
varying float vA, vKind, vR;
void main() {
  float d = length(vQ);
  if (d > 1.0) discard;
  vec3 lit = uLamp * exp(-uSigma * 2.0);
  vec3 col; float a;
  if (vKind > 2.5 && vKind < 3.5) {
    // A burst: a tiny star.
    float star = exp(-d * d * 14.0) + 0.3 * exp(-abs(vQ.x) * 34.0) * exp(-abs(vQ.y) * 4.0) + 0.3 * exp(-abs(vQ.y) * 34.0) * exp(-abs(vQ.x) * 4.0);
    col = (uKey * 1.6 + lit) * star; a = 0.0;
  } else {
    // A bubble is a gas lens in the beer, after the shared drop lens (grLens).
    // Its edge reflects the dark room, so it reads as a dark ring.
    // Its middle passes the lamp, a little flipped: bright low, dim high.
    float ring = smoothstep(0.5, 0.9, d) * smoothstep(1.0, 0.92, d);
    float core = smoothstep(0.62, 0.15, length(vQ - vec2(0.05, -0.12)));
    float glint = exp(-dot(vQ - vec2(-0.32, 0.38), vQ - vec2(-0.32, 0.38)) * 70.0);
    float lq = (d - 0.78) / 0.07;
    float lip = exp(-lq * lq) * smoothstep(-0.2, -0.7, vQ.y);
    col = lit * (1.1 * core + 0.6 * lip) + uKey * 2.4 * glint;
    a = 0.55 * ring * smoothstep(1.0, 0.85, d) + 0.08 * (1.0 - ring);
    if (vKind > 3.5) { col = (uKey * 0.6 + lit) * exp(-d * d * 5.0); a = 0.0; }
  }
  gl_FragColor = vec4(col * vA, a * vA);
}`;

// Probe 2: a card in the jet's plane shows the pour under the surface.
// The solver's cloud gives the plume; cells of bubbles rise through it.
export const PLUME_VS = `
varying vec3 vW;
varying vec2 vP;
uniform float uCardY;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  // The card's own plane maps to the slice: x across, y up.
  vP = vec2(position.x, position.y + uCardY);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const PLUME_FS = NOISE + `
uniform float uLevel;
` + PROF + `
uniform sampler2D uCloud;
uniform vec4 uCloudK;
uniform vec3 uLamp, uSigma;
uniform float uTime;
varying vec3 vW;
varying vec2 vP;
float cloudAt(vec2 p) { return texture2D(uCloud, vec2(p.x / (2.0 * uCloudK.x) + 0.5, (p.y - uCloudK.y) / uCloudK.z)).r; }
/* ---------- K3 lighting: Fire's smoke shading (shared/fire.js, volume()), in the card's plane ---------- */
const float ABSORB = 2.0, AMBIENT = 0.5, POWDER = 0.59, MULTI = 1.0;
float smokeT(vec2 p, vec2 Lg) {
  // Three taps toward the lamp; the far tap stands for the rest of the cloud.
  float sum = cloudAt(p + Lg * 0.2) * 0.2 + cloudAt(p + Lg * 0.55) * 0.35 + cloudAt(p + Lg * 1.2) * 0.65;
  float tau = sum * ABSORB * 2.2;
  float beer = exp(-tau);
  float ms = exp(-tau * 0.25) * 0.5;
  float base = mix(beer, beer + ms, MULTI);
  float powder = 1.0 - exp(-tau * 2.0);
  return clamp(mix(base, base * powder, POWDER) + AMBIENT, 0.0, 1.0);
}
/* ---------- end K3 lighting ---------- */
void main() {
  float wall = gp(vW.y).y, rr = length(vW.xz);
  if (vW.y > LEV(vW.xz) - 0.03 || rr > wall - 0.05) discard;
  // The billows come from the grid fluid; a small waver hides its cells.
  vec2 wv = vec2(noise(vP * 2.3 + vec2(0.0, -uTime * 0.8)), noise(vP * 2.3 + vec2(5.2, -uTime * 0.6))) - 0.5;
  vec2 p = vP + wv * 0.12;
  // Golden smoke (Tom, 2026-11-29): the gas reads as a lit cloud, with no bubble cells.
  // Fine wisps break the cloud's body.
  // Thin gas does not draw, so the cloud stays a plume and does not veil the whole body.
  float g = max(cloudAt(p) - 0.04, 0.0) * (0.7 + 0.6 * fbm(vP * 2.6 + vec2(0.0, -uTime * 0.35)));
  // Thick gas draws like thin gas (Tom, 2026-11-29): the settling haze is the look.
  // The cloud never goes opaque, so the beer's gold always shows through it.
  float dens = 0.34 * (1.0 - exp(-min(g, 0.45) * 2.2) ) / (1.0 - exp(-0.45 * 2.2));
  // The lamp stands behind and above, a little left.
  float lit = smokeT(p, normalize(vec2(-0.45, 0.9)));
  // The beer's own colour, deepened: the smoke is gold, not white.
  vec3 gold = uLamp * exp(-uSigma * 3.2);
  vec3 col = gold * (0.26 + 0.78 * lit);
  float edge = 1.0 - smoothstep(wall * 0.85, wall - 0.05, rr);
  float a = dens * edge;
  // A soft glow round the cloud: light the gas scatters into the beer near it.
  float halo = 0.25 * (cloudAt(p + vec2(0.4, 0.0)) + cloudAt(p - vec2(0.4, 0.0)) + cloudAt(p + vec2(0.0, 0.4)) + cloudAt(p - vec2(0.0, 0.4)));
  vec3 glow = gold * 0.2 * (1.0 - exp(-halo * 2.5)) * edge;
  gl_FragColor = vec4(col * a + glow, a * 0.8);
}`;

