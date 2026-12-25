// The five blasts. Each is a place, a time of day, a camera and a film, with the numbers of its burst.
// Names say what the picture shows.
import { cloudRadius, ease, shockOf } from './physics.js';
import { bare, layer } from './cloud.js';
import { DECK_GLSL } from '../../shared/clouddeck.js';
import { deckCut, deckTop } from '../../shared/clouddeck-fx.js';

/** The desert. onGround is GLSL that may change the ground's colour alb at p; onRock, the far slopes' colour rock. */
const desert = (onGround = '', onRock = '') => /* glsl */`
// Thin ice cloud, high enough to take the sun before the ground does.
vec3 skyAt(vec3 d) {
  d = normalize(vec3(d.x, max(d.y, 0.002), d.z));
  vec3 c = sbAt(d);
  vec2 w = d.xz / (d.y + 0.08);
  float ci = nsFbm2(vec2(w.x * 0.9 + w.y * 0.35, w.y * 0.28) + 3.0) * 0.7 + nsFbm2(vec2(w.x * 3.1 + w.y, w.y * 0.9) + 8.0) * 0.3;
  float streak = smoothstep(0.5, 0.8, ci) * smoothstep(0.012, 0.1, d.y);
  c += (uSunE * sbSun(9.0, uSunD.y) * 0.3183 * (0.3 + 1.6 * pow(max(dot(d, uSunD), 0.0), 6.0)) + uAmb * 0.4) * streak * 0.14;
  return c;
}
// The fireball lights the air itself, most of all low down and near it.
vec3 fireAir(vec3 d) {
  float near = max(dot(d, normalize(uFireAt - uCam)), 0.0);
  return uFireE / (uFar * uFar) * (0.02 + 0.1 * exp(-max(d.y, 0.0) * 9.0)) * (0.35 + 2.0 * pow(near, 60.0));
}
vec3 airlight(vec3 rd) { vec3 d = normalize(vec3(rd.x, 0.012, rd.z)); return sbAt(d) + fireAir(d); }
// Bare ranges beyond the plain, four deep; each stands paler in the air.
vec3 ranges(vec3 rd, vec3 col) {
  float az = atan(rd.x, -rd.z), px = uTan * 2.0 / uRes.y;
  for (int i = 3; i >= 0; i--) {
    float f = float(i), km = 21.0 + f * 13.0, x = az * (30.0 + f * 9.0) + f * 17.3;
    float ridge = 1.0 - abs(nsValue1(x * 0.33 + f * 3.1) * 2.0 - 1.0);
    float h = (0.004 + 0.015 * ridge * ridge * (3.0 - 2.0 * ridge) * (0.3 + nsValue1(x * 0.23 + 9.0)) + 0.004 * nsValue1(x * 1.9 + 4.0) + 0.0016 * nsValue1(x * 5.3) + 0.0006 * nsValue1(x * 14.0)) * (1.0 + 0.3 * f) - 0.004;
    float in1 = smoothstep(h + px, h - px, rd.y);
    if (in1 <= 0.0) continue;
    vec3 p = uCam + rd * (km * 1000.0);
    // Gullies run down the slopes and catch light on one side.
    float gul = nsValue2(vec2(x * 6.0 + rd.y * 300.0, rd.y * 520.0 + f * 7.0)) - 0.5;
    vec3 n = normalize(vec3(-rd.x + gul * 0.9 * rd.z, 0.5, -rd.z - gul * 0.9 * rd.x));
    vec3 rock = vec3(0.21, 0.16, 0.12) * (0.85 + 0.5 * gul);
    ${onRock}
    vec3 lit = rock * (uAmb * (0.7 + 0.5 * n.y) + (uSunE * sbSun(uEyeKm + 0.9, uSunD.y) * max(dot(n, uSunD), 0.0) + fireOn(p, n)) * 0.3183);
    vec3 thr = exp(-km * 1000.0 / uClear);
    col = mix(col, lit * thr + airlight(rd) * (1.0 - thr), in1);
  }
  return col;
}
vec3 backdrop(vec3 ro, vec3 rd, float tG) {
  if (tG > 1e8) return ranges(rd, skyAt(rd) + fireAir(rd));
  vec3 p = ro + rd * tG;
  // A dry lake bed: washes of pale clay, gravel, and low scrub. Detail melts where a pixel covers it.
  float px = tG * uTan * 2.0 / uRes.y / max(-rd.y, 0.01);
  float wash = nsFbm2(p.xz * 0.0004 + 5.0), mid = nsFbm2(p.xz * 0.003);
  vec3 alb = mix(vec3(0.33, 0.26, 0.185), vec3(0.5, 0.43, 0.33), smoothstep(0.4, 0.62, wash)) * (0.85 + 0.3 * mid);
  float bush = smoothstep(0.6, 0.74, nsValue2(p.xz * 0.11)) * smoothstep(0.3, 0.55, mid) * exp(-px * 0.02) * (1.0 - smoothstep(0.5, 0.62, wash));
  alb = mix(alb, vec3(0.07, 0.068, 0.045), bush * 0.8);
  // A graded road runs out to the tower.
  float road = smoothstep(7.0 + px * 0.2, 3.0, abs(p.x + 60.0 + 40.0 * sin(p.z * 0.0006))) * step(900.0, p.z);
  alb = mix(alb, vec3(0.46, 0.4, 0.31), road * 0.6);
  ${onGround}
  vec3 n = vec3(0.0, 1.0, 0.0);
  float shade = uSunD.y > 0.0 ? cloudShade(p) : 0.0;
  vec3 c = alb * (uAmb + (uSunE * sbSun(uEyeKm, uSunD.y) * max(uSunD.y, 0.0) * shade + fireOn(p, n)) * 0.3183);
  vec3 thr = exp(-tG / uClear);
  return c * thr + airlight(rd) * (1.0 - thr);
}`;
const DESERT = desert();
// Thrown earth lies dark round a crater, in rays.
const BURIED = /* glsl */`uniform float uEjecta;
` + desert(/* glsl */`{
    float r = length(p.xz), rays = 0.5 + nsValue1(atan(p.z, p.x) * 7.0) * nsValue1(atan(p.z, p.x) * 23.0 + 5.0) * 2.2;
    alb = mix(alb, vec3(0.12, 0.1, 0.085), 0.85 * smoothstep(uEjecta * rays, uEjecta * rays * 0.3, r) * (0.7 + 0.3 * mid));
  }`);



/** The air over the sea, for its picture and for its low clouds. */
const SEA_AIR = /* glsl */`const float RE = 6371000.0;
float altOf(vec3 p) { return length(p + vec3(0.0, RE, 0.0)) - RE; }
vec3 fireAir(vec3 d) {
  float near = max(dot(d, normalize(uFireAt - uCam)), 0.0);
  return uFireE / (uFar * uFar) * (0.03 + 0.08 * exp(-abs(d.y) * 8.0)) * (0.35 + 2.0 * pow(near, 40.0));
}
vec3 airlight(vec3 rd) { vec3 d = normalize(vec3(rd.x, 0.004, rd.z)); return sbAt(d) + fireAir(d); }
vec3 hazed(vec3 c, vec3 rd, float t) { vec3 thr = exp(-t / uClear); return c * thr + airlight(rd) * (1.0 - thr); }
// Where a ray meets the ball of radius R about the Earth's middle: near and far.
vec2 shellT(vec3 ro, vec3 rd, float R) {
  vec3 oc = ro + vec3(0.0, RE, 0.0);
  float b = dot(oc, rd), h = b * b - dot(oc, oc) + R * R;
  if (h < 0.0) return vec2(1e9, -1e9);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}
`;
/** Fair-weather cumulus seen from above: the shapes of the shared cloud deck, with a march that looks down. */
const SEA_CLOUDS = layer(/* glsl */`${SEA_AIR}
vec3 cdSky(vec3 d) { return sbAt(d); }
${DECK_GLSL.replace('uniform sampler3D uVol;', '')}
// The heat of the flash dries the clouds under the burst.
float dry(vec2 km) { return 1.0 - smoothstep(9.0, 4.0, length(km)) * smoothstep(0.5, 6.0, uAge); }
vec4 shapeAt(vec3 m, float edge, bool fine) { vec4 s = cdShape(vec3(m.x, altOf(m), m.z) * 0.001, edge, 0.0, fine); s.x *= dry(m.xz * 0.001); return s; }
layout(location = 0) out vec4 o;
layout(location = 1) out vec4 oB;
void main() {
  vec3 ro = uCam, rd = rayAt(gl_FragCoord.xy);
  o = vec4(0.0); oB = vec4(1.0);
  float tG = groundT(ro, rd);
  if (tG < 2.0e5) {
    // The clouds' shade on the sea: three looks up the sun's ray.
    vec3 g = ro + rd * tG;
    float od = 0.0;
    for (int i = 0; i < 3; i++) { float h = uCdBase + (uCdTop - uCdBase) * (0.12 + 0.25 * float(i)); od += shapeAt(g + uSunD * h * 1000.0 / max(uSunD.y, 0.1), 0.25, false).x; }
    oB.r = 0.25 + 0.75 * exp(-od * 1.6);
  }
  vec2 top = shellT(ro, rd, RE + uCdTop * 1000.0), foot = shellT(ro, rd, RE + uCdBase * 1000.0);
  if (top.y <= 0.0) return;
  float a = max(top.x, 0.0), b = foot.x > 0.0 && foot.x < 1e8 ? foot.x : top.y;
  if (b <= a || a > 2.3e5) return;
  // Far off the gaps close: the layer there is a deck, seen through haze.
  float deck = (1.0 - exp(-max(b - a - 16000.0, 0.0) / 60000.0)) * smoothstep(2.2e5, 1.0e5, a);
  b = min(b, a + 16000.0);
  float ds = (b - a) / 40.0, edge = 0.05 + a * 1.2e-6;
  float t = a + ds * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float tr = 1.0, dist = 0.0, seen = 0.0, k = 0.0, od = 0.0, overcast = -1.0;
  int near = 0, lit = 0;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 90; i++) {
    if (k >= 40.0 || t > b || tr < 0.03) break;
    // Near a cloud the steps are short, so its edge is sharp.
    float st = near > 0 ? ds * 0.3 : ds;
    vec3 p = ro + rd * t;
    vec4 s = shapeAt(p, edge, true);
    if (s.x > 0.002 && near == 0) { near = 5; t -= ds * 0.7; continue; }
    if (s.x > 0.002) {
      near = 5;
      vec3 q = vec3(p.x, altOf(p), p.z) * 0.001;
      // The light changes little from step to step, so every second step takes it again.
      if (lit++ % 2 == 0) od = cdDepth(q);
      if (overcast < 0.0) overcast = dot(p.xz, p.xz) < 1.6e9 ? cloudShade(p) : 1.0;
      float Tl = (exp(-od) + 0.5 * exp(-0.3 * od) + 0.16 * exp(-0.1 * od)) / 1.66;
      float up = clamp((q.y - uCdBase) / (uCdTop - uCdBase), 0.0, 1.0);
      // Crowns catch the sky; creases deep in a cloud do not.
      float open = exp(-max(s.w, 0.0) * 3.0) * clamp(0.7 - s.y * 1.4 / max(s.z, 0.05), 0.15, 1.2);
      vec3 L = uFireAt - p;
      vec3 S = uSunE * sbSun(q.y, uSunD.y) * 0.3183 * 1.15 * Tl * overcast;
      S += uAmb * 0.3183 * (0.3 + 0.5 * up + 0.5 * open) + uFireE / dot(L, L) * 0.3183 * (0.35 + 0.65 * min(open, 1.0));
      float w = tr * (1.0 - exp(-s.x * uCdDens * st * 0.001));
      col += S * w; dist += t * w; seen += w; tr -= w;
    } else if (near > 0) near--;
    t += st; k += st / ds;
  }
  float far = seen > 1e-3 ? dist / seen : b;
  o = vec4(hazed(col / max(seen, 1e-4), rd, far) * seen, seen);
  if (deck > 0.003) {
    float cover = 0.55 * deck * (1.0 - o.a);
    vec3 sun = uSunE * sbSun(1.5, uSunD.y) * 0.3183;
    o += vec4(hazed((sun * 0.6 + uAmb * 0.3183 + uFireE / (uFar * uFar) * 0.2) * 0.8, rd, b) * cover, cover);
  }
  oB.g = far * 1e-5;
}`);
const OCEAN = /* glsl */`
#define FRONT
// The height of the burst above the sea.
uniform float uBurst;
${SEA_AIR}uniform sampler2D uLayer, uLayerB;
// The low clouds here: their light with their cover in alpha. A tent hides the march's grain.
vec4 lowCloud() {
  vec2 uv = gl_FragCoord.xy / uRes, e = 0.75 / vec2(textureSize(uLayer, 0));
  return 0.25 * (texture(uLayer, uv + e) + texture(uLayer, uv - e) + texture(uLayer, uv + vec2(e.x, -e.y)) + texture(uLayer, uv + vec2(-e.x, e.y)));
}
// The sea's sunlight under them, then the way to them in units of 100 km.
vec2 lowCloudB() { return texture(uLayerB, gl_FragCoord.xy / uRes).rg; }
// The sea from high up: the sky in it, the deep blue under it, and the fireball's glitter.
vec3 glitter(vec3 E, vec3 L, vec3 rd, vec3 up, float cosV) {
  vec3 h = normalize(L - rd);
  float ch = max(dot(h, up), 1e-3), c2 = ch * ch, D = exp(-(1.0 - c2) / (c2 * 0.03)) / (3.14159 * 0.03 * c2 * c2);
  float F = 0.02 + 0.98 * pow(1.0 - max(dot(h, -rd), 0.0), 5.0);
  return E * F * D / (4.0 * cosV);
}
vec3 seaAt(vec3 ro, vec3 rd, float tG) {
  vec3 p = ro + rd * tG, up = normalize(p + vec3(0.0, RE, 0.0));
  float cosV = max(dot(-rd, up), 0.004);
  // Waves too small to see turn the mirror into a soft one. Wind lanes change its shine.
  float fr = min(0.02 + 0.98 * pow(1.0 - cosV, 5.0), 0.42) * (0.8 + 0.4 * nsFbm2(p.xz * vec2(0.00011, 0.0004) + 2.0));
  vec3 sky = sbAt(normalize(reflect(rd, up) + up * 0.07));
  vec3 sun = uSunE * sbSun(0.0, uSunD.y) * lowCloudB().r * cloudShade(p);
  vec3 L = uFireAt - p;
  float d2 = dot(L, L);
  vec3 fire = uFireE / d2, Lf = L * inversesqrt(d2);
  vec3 lit = (sun * max(uSunD.y, 0.0) + uAmb + fire * max(Lf.y, 0.0)) * 0.3183;
  vec3 c = sky * fr + vec3(0.008, 0.035, 0.08) * lit * (1.0 - fr);
  c += glitter(sun, uSunD, rd, up, cosV) + 0.02 * glitter(fire, Lf, rd, up, cosV);
  // The shock runs over the water: a pale ring of spray that fades as it grows.
  float Rs = sqrt(max(uFront.x * uFront.x - uBurst * uBurst, 0.0)), r = length(p.xz);
  float edge = r < Rs ? exp(-(Rs - r) / (500.0 + 0.12 * Rs)) * smoothstep(0.0, 400.0, Rs - r) : 0.0;
  c = mix(c, vec3(0.7) * lit, edge * 0.2 / (1.0 + pow(Rs / 14000.0, 2.0)));
  return hazed(c, rd, tG);
}
vec3 backdrop(vec3 ro, vec3 rd, float tG) {
  vec3 c = tG > 1e8 ? sbAt(rd) + fireAir(rd) : seaAt(ro, rd, tG);
  if (lowCloudB().g * 1e5 > uFar) { vec4 k = lowCloud(); c = c * (1.0 - k.a) + k.rgb; }
  return c;
}
// Damp air behind the shock turns to cloud for a few seconds: a white ring low over the sea.
// Over Bikini, 20 kt, it was gone 3 s after the burst (Glasstone and Dolan, 2.50). Its life grows as the cube root of the yield.
vec4 wilson(vec3 rd) {
  float R = uFront.x * 0.95, on = smoothstep(2400.0, 4400.0, R) * (1.0 - smoothstep(5000.0, 11000.0, R));
  if (on <= 0.0) return vec4(0.0);
  vec3 C = vec3(0.0, uBurst, 0.0), oc = uCam - C;
  float b = dot(oc, rd), h = b * b - dot(oc, oc) + R * R;
  if (h <= 0.0 || rd.y > -1e-4) return vec4(0.0);
  h = sqrt(h);
  // The damp air lies under 2600 m.
  float a = max(max(-b - h, 0.0), (2600.0 - uCam.y) / rd.y), e = min(-b + h, -uCam.y / rd.y);
  if (e <= a) return vec4(0.0);
  // It clears from the middle as the pressure comes back.
  float inner = 0.42 + 0.4 * smoothstep(5000.0, 17000.0, R), ds = (e - a) / 12.0, t = a + 0.5 * ds, tr = 1.0;
  vec3 col = vec3(0.0), sun = uSunE * sbSun(1.0, uSunD.y) * 0.3183;
  for (int i = 0; i < 12; i++) {
    vec3 p = uCam + rd * t;
    float x = length(p - C) / R;
    float d = smoothstep(inner, inner + 0.16, x) * smoothstep(0.99, 0.86, x) * smoothstep(60.0, 900.0, p.y);
    if (d > 0.0) {
      // Dry patches stay clear, and the top is not level.
      d *= smoothstep(0.38, 0.62, texture(uVol, vec3(p.xz / 21000.0, 0.5)).r);
      d *= 1.0 - smoothstep(1500.0, 2500.0, p.y + 900.0 * (texture(uVol, vec3(p.xz / 5200.0, 0.3)).g - 0.42));
      float al = 1.0 - exp(-d * on * 0.0022 * ds);
      vec3 L = uFireAt - p;
      vec3 light = sun * (0.35 + 0.65 * smoothstep(500.0, 2300.0, p.y)) + uAmb * 0.3183 + uFireE / dot(L, L) * 0.3183 * 0.5;
      col += tr * al * hazed(light * 0.95, rd, t);
      tr *= 1.0 - al;
    }
    t += ds;
  }
  return vec4(col, 1.0 - tr);
}
vec3 front(vec3 rd, vec3 c) {
  vec4 w = wilson(rd);
  c = c * (1.0 - w.a) + w.rgb * uExpo;
  if (lowCloudB().g * 1e5 <= uFar) { vec4 k = lowCloud(); c = c * (1.0 - k.a) + k.rgb * uExpo; }
  return c;
}`;

const NIGHT = /* glsl */`
#define FRONT
// The burst's height, the shore's place, how hot the air's own glow is, and the sensor's gain.
uniform float uBurst, uShore, uIon, uNoise;
// The march takes the sky's light as its brightness; a surface takes all of it.
#define NAMB (uAmb * 3.14159)
// The fireball lights the air, most of all low down and near it.
vec3 fireAir(vec3 d) {
  float near = max(dot(d, normalize(uFireAt - uCam)), 0.0);
  // Air scatters blue light most.
  return uFireE / (uFar * uFar) * vec3(0.55, 0.75, 1.1) * (0.02 + 0.07 * exp(-abs(d.y) * 7.0)) * (0.35 + 2.0 * pow(near, 30.0));
}
// One star in a few cells of the sky. Few are bright.
vec3 starsAt(vec3 d) {
  vec3 g = d * 230.0, id = floor(g);
  float h = nsHash13(id);
  if (h < 0.86) return vec3(0.0);
  float r = length(g - id - 0.5 - 0.3 * (nsHash33(id) - 0.5)), mag = pow((h - 0.86) / 0.14, 5.0);
  vec3 tint = mix(vec3(1.0, 0.8, 0.62), vec3(0.72, 0.84, 1.0), nsHash13(id + 7.0));
  return tint * (0.5 + 14.0 * mag) * (0.85 + 0.15 * sin(uTime * (2.0 + 6.0 * h) + h * 40.0)) * smoothstep(0.2, 0.02, r);
}
// The night sky with no cloud: its own faint glow, a band of far stars, and the stars.
vec3 nightSky(vec3 d) {
  float up = max(d.y, 0.0);
  vec3 c = vec3(0.7, 0.85, 1.25) * (0.55 + 0.8 * exp(-up * 6.0));
  float band = exp(-pow(dot(d, vec3(0.42, 0.5, 0.757)) * 3.4, 2.0));
  c += vec3(1.3, 1.25, 1.4) * band * (0.3 + 1.2 * nsFbm2(d.xz / (0.35 + up) * 5.0 + 3.0));
  return c * dot(NAMB, vec3(0.3333)) * 0.3183;
}
vec3 starLight(vec3 d) { return starsAt(d) * smoothstep(0.0, 0.12, d.y) * 9.0 * dot(NAMB, vec3(0.3333)) * 0.3183; }
// A broken deck of cloud at a height: its light, with its cover in alpha. size is its patches' size.
vec4 deckOf(vec3 ro, vec3 rd, float high, float size, float from) {
  if (rd.y < 0.004) return vec4(0.0);
  float t = (high - ro.y) / rd.y;
  if (t < from) return vec4(0.0);
  vec3 p = ro + rd * t;
  float n = nsFbm2(p.xz / size + 3.0) * 0.7 + nsFbm2(p.xz * 5.8 / size + 11.0) * 0.3;
  float cover = smoothstep(0.44, 0.66, n) * smoothstep(0.004, 0.03, rd.y) * smoothstep(from, from * 1.3 + 1.0, t) * 0.92;
  if (cover <= 0.0) return vec4(0.0);
  vec3 L = uFireAt - p;
  float d2 = dot(L, L);
  // Its thin parts let the light through; the fireball lights its base.
  vec3 light = uFireE / d2 * 0.3183 * (0.12 + 0.9 * max(-L.y * inversesqrt(d2), 0.0) + 0.5 * (1.0 - cover)) + NAMB * 0.3183 * 0.35;
  vec3 thr = exp(-t / uClear);
  return vec4((light * 0.85 * thr + fireAir(rd) * (1.0 - thr)) * cover, cover);
}
// The low deck starts behind the blast, so its cloud climbs clear; the high one is over it all.
vec4 deckAt(vec3 ro, vec3 rd) {
  vec4 a = deckOf(ro, rd, 2300.0, 5260.0, uFar * 1.02), b = deckOf(ro, rd, 6500.0, 14900.0, 0.0);
  return a + b * (1.0 - a.a);
}
// The sky as water mirrors it: the stars are too small to show there.
vec3 skyAt(vec3 d) {
  vec4 k = deckAt(uCam, d);
  return (nightSky(d) + fireAir(d)) * (1.0 - k.a) + k.rgb;
}
vec3 airlight(vec3 rd) { vec3 d = normalize(vec3(rd.x, 0.01, rd.z)); return nightSky(d) + fireAir(d); }
// A point of light in a wet surface whose small slopes spread it.
vec3 glint(vec3 p, vec3 n, vec3 rd, float rough) {
  vec3 L = uFireAt - p;
  float d2 = dot(L, L);
  vec3 h = normalize(L * inversesqrt(d2) - rd);
  float c2 = max(dot(n, h), 1e-3);
  c2 *= c2;
  float D = exp(-(1.0 - c2) / (c2 * rough)) / (3.14159 * rough * c2 * c2);
  return uFireE / d2 * (0.02 + 0.98 * pow(1.0 - max(dot(h, -rd), 0.0), 5.0)) * min(D / (4.0 * max(dot(-rd, n), 0.03)), 4000.0);
}
vec3 groundAt(vec3 ro, vec3 rd, float tG) {
  vec3 p = ro + rd * tG, L = uFireAt - p;
  float d2 = dot(L, L);
  vec3 fire = uFireE / d2, Lf = L * inversesqrt(d2);
  // The waterline wanders, and each small wave runs up the sand and back.
  float line = uShore + 7.0 * sin(p.x * 0.017) + 4.0 * nsValue2(vec2(p.x * 0.05, 3.0)) + 2.2 * sin(uTime * 0.45 + p.x * 0.012 + 2.0 * nsValue2(vec2(p.x * 0.02, 9.0)));
  float in0 = p.z - line;
  vec3 c;
  if (in0 > 0.0) {
    // Sand: dry and dull up the beach, wet and bright near the water.
    float wet = smoothstep(16.0, 1.0, in0), grain = 0.75 + 0.5 * nsFbm2(p.xz * vec2(0.35, 1.3));
    vec3 n = normalize(vec3(0.0, 1.0, 0.035 + 0.05 * (nsValue2(p.xz * vec2(0.2, 1.1)) - 0.5)));
    c = vec3(0.36, 0.31, 0.24) * grain * (1.0 - 0.55 * wet) * (NAMB + fire * (max(dot(n, Lf), 0.0) + 0.02)) * 0.3183;
    vec3 up = normalize(vec3(0.0, 1.0, 0.012));
    float F = 0.02 + 0.98 * pow(1.0 - max(dot(-rd, up), 0.0), 5.0);
    c += wet * (skyAt(reflect(rd, up)) * F + glint(p, up, rd, 0.0006 + 0.004 * (1.0 - wet)));
    // Foam at the water's edge.
    c += vec3(0.6) * (NAMB + fire) * 0.3183 * smoothstep(1.4, 0.0, in0) * (0.4 + 0.6 * nsValue2(p.xz * vec2(1.5, 4.0) + uTime * 0.3));
  } else {
    // Swell runs in to the shore; chop rides on it. Far waves are too small to see: they only blur the mirror.
    float near = 1.0 / (1.0 + tG / 350.0), ph = p.z * 0.085 + 2.5 * nsFbm2(p.xz * 0.006) + uTime * 0.8;
    vec2 slope = vec2(0.0, 0.085 * cos(ph)) * near;
    slope += (vec2(nsValue2(p.xz * vec2(0.5, 0.9) + uTime * 0.5), nsValue2(p.xz * vec2(0.5, 0.9) + 31.0 - uTime * 0.4)) - 0.5) * 0.3 * near * near;
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
    float cosV = max(dot(-rd, n), 0.02), F = 0.02 + 0.98 * pow(1.0 - cosV, 5.0);
    vec3 r = reflect(rd, n);
    r.y = abs(r.y) + 0.01;
    c = skyAt(normalize(r)) * F + vec3(0.008, 0.028, 0.05) * (NAMB + fire * max(Lf.y, 0.0)) * 0.3183;
    c += glint(p, n, rd, mix(0.0012, 0.02, smoothstep(40.0, 3000.0, tG)));
    // The shock runs over the water: a pale line of spray.
    float Rs = sqrt(max(uFront.x * uFront.x - uBurst * uBurst, 0.0)), rr = length(p.xz);
    float edge = rr < Rs ? exp(-(Rs - rr) / (60.0 + 0.03 * Rs)) : 0.0;
    c += vec3(0.5) * (NAMB + fire) * 0.3183 * edge / (1.0 + pow(Rs / 6000.0, 2.0));
    // Small waves break white on the sand.
    c += vec3(0.6) * (NAMB + fire) * 0.3183 * smoothstep(-3.0, 0.0, in0) * smoothstep(0.35, 0.75, nsValue2(p.xz * vec2(0.6, 2.0) + uTime * 0.4));
  }
  vec3 thr = exp(-tG / uClear);
  return c * thr + airlight(rd) * (1.0 - thr);
}
// The air round a new fireball glows by itself for a few seconds: violet.
vec3 ionAt(vec3 rd) {
  vec3 oc = uFireAt - uCam;
  float x = length(oc - rd * dot(oc, rd)) / max(uFireR, 1.0);
  return vec3(0.46, 0.3, 1.0) * uIon * dot(uFireE, vec3(0.3333)) / (3.14159 * uFireR * uFireR) * exp(-x * 1.3);
}
vec3 backdrop(vec3 ro, vec3 rd, float tG) {
  if (tG < 1e8) return groundAt(ro, rd, tG);
  vec4 k = deckAt(ro, rd);
  return (nightSky(rd) + starLight(rd) + fireAir(rd)) * (1.0 - k.a) + k.rgb + ionAt(rd);
}
// Damp sea air behind the shock turns to cloud for a few seconds: a dome that the fireball lights from inside.
vec4 wilson(vec3 rd) {
  float R = uFront.x * 0.95, on = smoothstep(700.0, 1300.0, R) * (1.0 - smoothstep(1800.0, 3300.0, R));
  if (on <= 0.0) return vec4(0.0);
  vec3 C = vec3(0.0, uBurst, 0.0), oc = uCam - C;
  float b = dot(oc, rd), h = b * b - dot(oc, oc) + R * R;
  if (h <= 0.0) return vec4(0.0);
  h = sqrt(h);
  float a = max(-b - h, 0.0), e = -b + h;
  if (rd.y < -1e-5) e = min(e, -uCam.y / rd.y);
  if (e <= a) return vec4(0.0);
  float inner = 0.45 + 0.4 * smoothstep(1200.0, 3600.0, R), ds = (e - a) / 12.0, t = a + 0.5 * ds, tr = 1.0;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 12; i++) {
    vec3 p = uCam + rd * t;
    float x = length(p - C) / R;
    // The air is dampest on the sea and drier above it; some patches stay clear.
    float d = smoothstep(inner, inner + 0.2, x) * smoothstep(0.99, 0.8, x) * smoothstep(0.0, 120.0, p.y) * exp(-p.y / 520.0);
    if (d > 0.0) {
      d *= 0.35 + 1.3 * texture(uVol, vec3(p / 2700.0 + 0.2)).r * texture(uVol, vec3(p / 900.0)).g;
      float al = 1.0 - exp(-d * on * 0.0034 * ds);
      vec3 L = uFireAt - p;
      col += tr * al * (NAMB * 0.3183 + uFireE / dot(L, L) * 0.3183 * 0.45) * exp(-t / uClear);
      tr *= 1.0 - al;
    }
    t += ds;
  }
  return vec4(col, 1.0 - tr);
}
vec3 front(vec3 rd, vec3 c) {
  vec4 w = wilson(rd);
  c = c * (1.0 - w.a) + w.rgb * uExpo;
  // An open sensor is noisy.
  vec3 n = nsHash33(vec3(gl_FragCoord.xy, fract(uTime * 7.31) * 100.0)) - 0.5;
  return max(c + (n * 0.6 + n.g * 0.8) * uNoise * (0.006 + 0.09 * sqrt(max(c, 0.0))), 0.0);
}`;

// A burst above the air makes no cloud. Its light, and the glow of the thin air, are the whole picture.
const DUSK = bare(/* glsl */`
// Where the burst stands in the sky, the camera's iris, the flash on the air, the fade, and the white light's share.
uniform vec3 uBurstD;
uniform float uIris, uVeil, uOut, uCalm;
// Thin air glows in three colours: oxygen green, oxygen red and nitrogen violet.
const vec3 GREEN = vec3(0.3, 1.0, 0.32), RED = vec3(1.0, 0.07, 0.045), VIOLET = vec3(0.42, 0.3, 1.0);
vec3 starsAt(vec3 d) {
  vec3 g = d * 210.0, id = floor(g);
  float h = nsHash13(id);
  if (h < 0.9) return vec3(0.0);
  float r = length(g - id - 0.5 - 0.3 * (nsHash33(id) - 0.5)), mag = pow((h - 0.9) / 0.1, 4.0);
  return mix(vec3(1.0, 0.82, 0.65), vec3(0.75, 0.86, 1.0), nsHash13(id + 7.0)) * mag * smoothstep(0.22, 0.03, r);
}
// The burst's light from the direction d, as the film takes it.
vec3 burst(vec3 d, float t) {
  float fwd = dot(d, uBurstD);
  if (t <= 0.0 || fwd < 0.2) return vec3(0.0);
  // The Earth's field runs through the burst; charged debris follows it.
  vec3 Fd = normalize(vec3(0.5, 0.8, -0.2));
  vec3 v = normalize(Fd - uBurstD * dot(Fd, uBurstD)), u = cross(v, uBurstD);
  vec2 a = vec2(dot(d, u), dot(d, v)) / fwd;
  float fan = a.x / (1.0 + 0.8 * a.y);
  // The ball of debris: fast at first, then the thin air stops it.
  float th = 0.03 + 0.1 * (1.0 - exp(-t / 1.6)) + 0.0011 * t;
  vec2 e = a / th;
  e.y /= 1.0 + 0.9 * smoothstep(2.0, 40.0, t);
  float x = length(e), mott = 0.45 + 1.1 * nsFbm2(e * 1.7 + 7.0 + t * 0.008) * nsFbm2(e * 5.0 + 2.0);
  // Its edge is sharp while it pushes the air, and soft when it stops.
  float old = smoothstep(4.0, 35.0, t);
  float disc = smoothstep(1.1 + 0.5 * old, 0.82 - 0.6 * old, x) * mix(0.3 + 0.7 * x * x * x * x, 0.75, old) * mott + 0.4 * exp(-max(x - 0.95, 0.0) * 3.2) * (1.0 - old);
  float w1 = exp(-t / 1.1), w2 = exp(-t / 7.0) * (1.0 - w1), w3 = (1.0 - exp(-t / 7.0)) * exp(-t / 75.0);
  vec3 c = (vec3(1.0, 1.0, 0.94) * 40.0 * w1 * uCalm + vec3(0.7, 1.0, 0.32) * 2.6 * w2 + RED * 0.6 * w3) * disc;
  // A jet of debris runs both ways along the field, in fine threads.
  float len = 0.1 + 0.8 * (1.0 - exp(-t / 14.0)), along = a.y > 0.0 ? a.y / len : -a.y / (len * 0.65);
  float wid = 0.01 + 0.028 * along + 0.0003 * t;
  float core = exp(-fan * fan / (wid * wid)) * smoothstep(1.0, 0.25, along) * smoothstep(0.3, 2.5, t);
  float thread = 0.5 + nsFbm2(vec2(fan * 240.0, a.y * 3.5 + 3.0));
  c += (VIOLET * 1.1 * exp(-t / 16.0) + vec3(1.0, 0.22, 0.3) * 0.3 * (1.0 - exp(-t / 10.0)) * exp(-t / 60.0)) * core * thread;
  // The air below glows where the debris comes down: red high up, green at its foot.
  float fold = nsFbm2(vec2(fan * 6.0 + 0.5 * nsValue2(vec2(a.y * 2.0, t * 0.012)), a.y * 0.9 - t * 0.003));
  float rays = smoothstep(0.4, 0.75, fold) * (0.6 + 0.4 * nsFbm2(vec2(fan * 60.0, a.y * 1.5 + 9.0)));
  float env = exp(-pow(fan / 0.3, 2.0) - pow((a.y - 0.08) / 0.5, 2.0));
  c += RED * 0.2 * env * (0.45 + rays) * smoothstep(4.0, 28.0, t) * exp(-max(t - 28.0, 0.0) / 55.0);
  float foot = smoothstep(0.36, 0.2, d.y) * smoothstep(0.05, 0.14, d.y);
  c += GREEN * 0.14 * foot * exp(-pow(fan / 0.32, 2.0)) * rays * smoothstep(8.0, 30.0, t) * exp(-max(t - 30.0, 0.0) / 42.0);
  // The whole high air glows green for a few seconds after the flash.
  c += vec3(0.4, 1.0, 0.5) * 0.22 * exp(-t / 4.0) * (1.0 - exp(-t / 0.5)) * (0.25 + 0.75 * pow(max(fwd, 0.0), 4.0));
  // Low down, more air stands in the way.
  return c * exp(-0.035 / max(d.y, 0.012));
}
// The sky in the direction d: dusk, stars, cloud on the horizon, an island, and the burst.
vec3 skyD(vec3 d) {
  d = normalize(vec3(d.x, max(d.y, 0.0005), d.z));
  vec3 c = sbAt(d) * uExpo * uIris;
  c += starsAt(d) * 0.7 * smoothstep(0.05, 0.4, d.y) * uIris * uOut;
  c += burst(d, uAge) * uIris * uOut;
  float az = atan(d.x, -d.z);
  // High islands, far off: dark against the last light.
  float top = 0.006 + 0.07 * smoothstep(0.4, 0.75, nsFbm2(vec2(az * 4.0, 1.0))) * (0.5 + nsFbm2(vec2(az * 21.0, 4.0)));
  vec3 cu = (sbAt(normalize(vec3(d.x, 0.7, d.z))) * 0.3 + sbAt(d) * 0.22) * uExpo * uIris;
  c = mix(c, cu, smoothstep(top, top - 0.005, d.y) * 0.94);
  // A low island with palms, to the left.
  float land = (0.002 + 0.009 * nsValue1(az * 150.0) * nsValue1(az * 41.0 + 2.0)) * smoothstep(-0.66, -0.6, az) * smoothstep(-0.2, -0.3, az);
  c = mix(c, sbAt(vec3(0.0, 1.0, 0.0)) * 0.03 * uExpo * uIris, smoothstep(land, land - 0.0006, d.y));
  // The flash lights all the air at once.
  return c + vec3(0.86, 0.93, 1.0) * uVeil * uIris * (0.45 + 0.55 * pow(max(dot(d, uBurstD), 0.0), 3.0));
}
vec3 picture(vec3 rd) {
  vec3 c;
  if (rd.y > 0.0) c = skyD(rd);
  else {
    // A calm lagoon. Its small waves stretch each light into a path.
    float tG = -uCam.y / min(rd.y, -1e-4), near = 1.0 / (1.0 + tG / 90.0);
    vec3 p = uCam + rd * tG;
    vec2 q = p.xz * vec2(0.5, 1.6);
    vec2 slope = (vec2(nsValue2(q + uTime * 0.3), nsValue2(q * 1.3 + 17.0 - uTime * 0.25)) - 0.5) * vec2(0.03, 0.09) * (0.3 + 0.7 * near);
    slope += (vec2(nsValue2(q * 2.7 - uTime * 0.5), nsValue2(q * 3.1 + 5.0 + uTime * 0.4)) - 0.5) * vec2(0.02, 0.05) * near;
    slope += (vec2(nsValue2(q * 0.09 + uTime * 0.03), nsValue2(q * 0.07 + 5.0)) - 0.5) * vec2(0.01, 0.03);
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
    vec3 r = reflect(rd, n);
    r.y = abs(r.y) + 0.002;
    float F = 0.02 + 0.98 * pow(1.0 - max(dot(-rd, n), 0.0), 5.0);
    c = skyD(normalize(r)) * (0.25 + 0.75 * F) * 0.85 + sbAt(vec3(0.0, 1.0, 0.0)) * vec3(0.02, 0.05, 0.07) * uExpo * uIris;
  }
  // An open sensor is a little noisy.
  vec3 g = nsHash33(vec3(gl_FragCoord.xy, fract(uTime * 5.13) * 97.0)) - 0.5;
  return max(c + (g * 0.5 + g.g) * uIris * (0.004 + 0.035 * sqrt(max(c, 0.0))), 0.0);
}`);

/** The picture fades out over the shot's last seconds. */
export const fadeOut = (length, over = 5) => t => 1 - ease(length - over, length - 0.5, t);

/** When the megaton's shock reaches the aircraft, and the shake it gives the camera, in metres at the blast. */
const seaHit = shockOf(1100).arrival(55800);
const jolt = t => (t < seaHit ? 0 : 260 * Math.exp(-(t - seaHit) / 1.1) * Math.sin((t - seaHit) * 21));
/** The megaton's smoke thins as its cloud grows: the march's gain keeps it in sight. */
const seaGain = t => 1 + (t / 13) ** 1.6;
/** A value read from a table of [time, value] pairs, on a curve with no kinks and no overshoot. */
export const along = (table, t) => {
  const n = table.length, slope = i => (table[i + 1][1] - table[i][1]) / (table[i + 1][0] - table[i][0]);
  if (t <= table[0][0]) return table[0][1];
  if (t >= table[n - 1][0]) return table[n - 1][1];
  let i = 0;
  while (table[i + 1][0] < t) i++;
  // The slope at a point is the harmonic mean of its two sides.
  const at = k => {
    if (k === 0) return slope(0);
    if (k === n - 1) return slope(n - 2);
    const a = slope(k - 1), b = slope(k);
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  };
  const [t0, v0] = table[i], [t1, v1] = table[i + 1], h = t1 - t0, x = (t - t0) / h, y = 1 - x;
  return v0 * y * y * (1 + 2 * x) + v1 * x * x * (1 + 2 * y) + h * x * y * (at(i) * y - at(i + 1) * x);
};
/**
 * Sizes the cloud so its top follows a real one's, and its cap the width that cloud has.
 * gas holds the top and radius the solver gives, and real the top to reach. low is where the cap starts below the top, in radii.
 * apart 0 is a ball that has no stem yet.
 */
export const follow = (U, t, gas, real, kt, burst, { low, stem, dome = 1, apart = 1 }) => {
  const top = along(gas.top, t), R = along(gas.cap, t), foot = top - low * R;
  const high = along(real, t), cap = cloudRadius(kt, burst, high), size = high / (foot + (top - foot) * dome);
  U.uCap.value.set(foot, low * 0.6 * R, U.uCap.value.z);
  const wide = cap / (size * R);
  U.uGirth.value.set(size, wide + (stem - wide) * apart, wide, dome);
  return cap;
};
/** The megaton cloud's gas. */
const SEA_GAS = {
  top: [[0, 3500], [10, 3700], [18, 4450], [30, 5950], [42, 7500], [66, 10150], [100, 13000], [150, 16650], [195, 18950]],
  cap: [[0, 750], [10, 750], [18, 850], [30, 1400], [42, 2100], [66, 2500], [100, 2900], [150, 3350], [195, 3800]],
};
/** A real megaton cloud's top over a burst 2.6 km up: Glasstone and Dolan, The Effects of Nuclear Weapons (1977), table 2.12. */
const SEA_REAL = [[0, 3500], [10, 4400], [18, 5800], [42, 9000], [66, 12300], [100, 15400], [150, 18700], [200, 20700]];
/** The dawn cloud's gas. */
const DAWN_GAS = {
  top: [[0, 300], [5, 406], [10, 714], [20, 1106], [40, 1890], [60, 2618], [80, 3220], [100, 3738], [140, 4564], [150, 4750]],
  cap: [[0, 150], [5, 154], [10, 224], [20, 308], [40, 406], [60, 448], [80, 490], [100, 518], [140, 546], [150, 550]],
};
/**
 * A real 22 kt cloud's top from a tower: the Tesla shot's, 7 kt from the same height, scaled by yield to the power 1/4.
 * Tesla's rise: Moresco, A Vorticity Description of the Nuclear Cloud, ORNL/TM-2021/2110 (2022), figure 10.
 */
const DAWN_REAL = [[0, 300], [5, 600], [10, 1000], [30, 2100], [60, 3500], [90, 4850], [120, 5900], [150, 6500]];

/** The night burst: when its shock reaches the beach, its smoke's gain, its top and its cap. */
const nightHit = shockOf(40).arrival(14000);
const nightJolt = t => (t < nightHit ? 0 : 55 * Math.exp(-(t - nightHit) / 0.9) * Math.sin((t - nightHit) * 23));
const nightGain = t => 1 + (t / 8.5) ** 1.55;
/** The night cloud's gas. */
export const NIGHT_GAS = {
  top: [[0, 850], [5, 992], [10, 1328], [18, 1984], [30, 2736], [45, 3680], [65, 4700], [83, 5500]],
  cap: [[0, 240], [5, 256], [10, 368], [18, 464], [30, 544], [45, 656], [65, 740], [83, 800]],
};
/** A real 40 kt cloud's top over a burst 600 m up: the Tesla shot's rise, scaled as for the dawn cloud. */
export const NIGHT_REAL = [[0, 850], [5, 1150], [10, 1700], [18, 2250], [30, 2950], [45, 3780], [60, 4560], [85, 5900]];

/** The buried shot shakes the camera twice: the ground's wave comes first, the air's after it. */
const buriedJolt = t => (t < 1.8 ? 0 : 22 * Math.exp(-(t - 1.8) / 0.5) * Math.sin((t - 1.8) * 31)) + (t < 16.5 ? 0 : 12 * Math.exp(-(t - 16.5) / 0.7) * Math.sin((t - 16.5) * 24));

/** The burst above the air: where it stands in the sky, and the shot's fade. */
const DUSK_EL = (21 * Math.PI) / 180;
const DUSK_AT = [0.07, Math.sin(DUSK_EL), -Math.cos(DUSK_EL)].map(x => x / Math.hypot(0.07, 1));
const duskOut = fadeOut(150, 12);

/** Every blast, the drafts too. */
export const ALL = [
  {
    id: 'dawn',
    name: 'Desert tower at dawn, old colour film',
    // 22 kilotons on a 90 m tower. The fireball touches the ground, so the stem is thick with dust.
    kt: 22, height: 90, length: 150, lead: 2.5,
    gas: { nr: 256, ny: 512, cell: 14 },
    life: 9,
    sources: { smoke: 1.6, heat: 2.2, swell: 8, kick: 1.2, push: 70, dustReach: 350, scour: 380, layer: 4, byWind: 0.7, steady: 0.08, feed: [25, 100] },
    // Six minutes before sunrise: the ground is in the Earth's shadow, and the cloud climbs into the sun.
    light: { sunDeg: -1.4, sunAz: 62, eyeKm: 1.0, air: { haze: 1 / 120, hazeKm: 0.8, smoke: 0.02 }, expo: 1.15, ground: [0.36, 0.3, 0.22] },
    camera: {
      yaw: 0, pitch: 0, dist: 12000, height: 140,
      // The operator holds the tower, then tilts up and widens as the cloud climbs.
      aim: t => [0, 330 + 2000 * ease(2, 98, t) + 500 * ease(90, 150, t), 0],
      fov: t => 9.5 + 23 * ease(2, 98, t) + 5 * ease(90, 150, t),
    },
    glow: 0.5, iris: { k: 0.5, p: 0.86, close: 0.06, open: 1.6 }, glare: [0.5, 0.012], shell: { k: 1, reach: 5000 },
    film: { look: { fps: 24, blend: 0.12, shutter: 0.5 }, medium: { body: 1, stock: 6, gauge: 1, weave: 1.1, flicker: 0.05, dust: 0.35, fade: 0.3, halo: 0.6, grainSize: 1.3 }, finish: { grain: 1.2, hal: 1.5 } },
    scene: DESERT,
    out: fadeOut(150),
    look(e, t) {
      const U = e.U;
      U.uGain.value = 1 + (t / 9.5) ** 1.55;
      U.uCap.value.z = 1.5;
      // Below 20 kt a stem is about half as wide as its cap (Glasstone and Dolan, 2.17).
      follow(U, t, DAWN_GAS, DAWN_REAL, 22, 90, { low: 1.6, stem: 1.1 + 0.6 * ease(5, 50, t), dome: 1 + 0.4 * ease(20, 90, t) });
      U.uSkirt.value.set(1.6 * ease(1, 14, t) + 0.8 * ease(20, 80, t), 160 + 80 * ease(20, 80, t));
      U.uLobe.value.set(110 + 150 * ease(3, 100, t), 0.85, 0.5, 0.25);
      U.uDens.value.set(0.035, 0.32, 0.1, 0.1);
      // The wind turns with height, so the stem bends.
      U.uLean.value.set(0.9 * t, 0.4 * t, 0.5 * t, -0.3 * t);
      U.uWarp.value.set(Math.min(260, 30 + 3.2 * t), 4200, 350);
      U.uBound.value.set(Math.min(4200, 700 + 520 * Math.sqrt(t)), Math.min(8400, 700 + 100 * t), 110);
      U.uHot.value.set(1.5, 0.4, 0.42 * ease(0.6, 6, t));
      U.uNitro.value = 0.85 * (1 - ease(12, 80, t));
      U.uTintSmoke.value.set(0.82, 0.78, 0.74);
      U.uTintDust.value.set(0.55, 0.44, 0.31);
    },
    drive(e, t) {
      const g = e.gas.u;
      g.uForce.value.set(1.0, 0.15, 0.004, 0.5);
      g.uLoad.value.set(0.015, 0.015, 0.05);
      g.uStrat.value.set(1.2e-5, 6e-5, 9000, 11000);
      g.uFade.value.set(0.0015, 0.002, 0, 0.004);
      g.uFall.value.set(2.5, 0);
      // Eddies grow with the cloud.
      g.uMix.value.set(0.03 + 0.07 * ease(20, 100, t), 0.15 + 0.35 * ease(20, 100, t));
      g.uCool.value = 1; g.uFoot.value.set(-0.3, 0.5, 1.6); g.uCold.value = 0;
    },
  },
  {
    id: 'sea',
    name: 'Megaton over the open sea, from an aircraft',
    // 1.1 megatons, 2.6 km up: the fireball never touches the water, so the cloud is white.
    kt: 1100, height: 2600, length: 200, lead: 3, step: 1 / 20, planet: true,
    gas: { nr: 256, ny: 512, cell: 50, memory: 400 },
    life: 22,
    sources: { smoke: 1.6, heat: 1.1, hold: 0.5, swell: 8, kick: 0, push: 60, dustReach: 6000, scour: 3500, byWind: 0, steady: 0, feed: [30, 160] },
    uniforms: { uBurst: 2600, uCdSun: { x: 0, y: 1, z: 0 }, uCdFrom: { x: 11, y: 4 }, uCdBase: 0.6, uCdTop: deckTop(0.3, 0.6, 2.6), uCdCut: deckCut(0.3), uCdDens: 14, uCdTime: 0 },
    light: { sunDeg: 38, sunAz: 75, eyeKm: 9.5, air: { haze: 1 / 160, hazeKm: 1.2, smoke: 0 }, expo: 0.44, ground: [0.05, 0.09, 0.14] },
    camera: {
      yaw: -8, pitch: 0, dist: 55000, height: 9500, floor: 500,
      // The aircraft flies on; its shake is the shock, which reaches it late.
      yawOf: t => 0.08 * t,
      aim: t => [0, 2600 + 5200 * ease(8, 110, t) + 1500 * ease(100, 200, t) + jolt(t), 0],
      fov: t => 13 + 10 * ease(8, 110, t) + 5 * ease(100, 200, t),
    },
    // The hot core climbs with the cloud, and its light with it.
    riseOf: t => along([[0, 0], [10, 900], [18, 1900], [42, 4600], [66, 7300]], t),
    glow: 0.5, iris: { k: 0.5, p: 0.86, close: 0.06, open: 2.5 }, glare: [0.5, 0.012], shell: { k: 1, reach: 9000 },
    scene: OCEAN,
    layer: SEA_CLOUDS,
    start(e) { e.extra.uCdSun.value = e.U.uSunD.value; },
    out: fadeOut(200),
    look(e, t) {
      const U = e.U, gain = seaGain(t);
      U.uGain.value = gain;
      U.uCap.value.z = 1.6;
      // A megaton's stem is a fifth to a tenth as wide as its cap (Glasstone and Dolan, 2.17).
      const cap = follow(U, t, SEA_GAS, SEA_REAL, 1100, 2600, { low: 1.35, stem: 1 + 0.4 * ease(10, 60, t), dome: 1 + 0.15 * ease(40, 150, t), apart: ease(18, 38, t) });
      U.uSkirt.value.set(0.4 * ease(20, 70, t) - 0.25 * ease(80, 160, t), 1100);
      U.uLobe.value.set(350 + 650 * ease(4, 150, t), 0.85, 0.5, 0.25);
      U.uDens.value.set(0.009, 0.32, 0.1, 0.1);
      U.uLean.value.set(1.2 * t, 0.5 * t, 0.6 * t, -0.4 * t);
      U.uWarp.value.set(Math.min(900, 100 + 7 * t), 15000, 1500);
      U.uBound.value.set(1.4 * cap + 3500, along(SEA_REAL, t) + 1800, 120);
      U.uHot.value.set(0.8, 0.4, 0.42 * ease(2, 20, t));
      U.uNitro.value = 0.6 * (1 - ease(35, 150, t));
      U.uTintSmoke.value.set(0.9, 0.86, 0.82);
      U.uTintMist.value.set(0.97, 0.97, 0.98);
      U.uClear.value.set(160000, 120000, 80000);
      U.uSm.value.set(3, 1, 0.59, 0.1);
      U.uSoft.value.set(0.35, 0.45);
    },
    drive(e, t) {
      const g = e.gas.u;
      g.uForce.value.set(1.0, 0.15, 0.002, 0.5);
      g.uLoad.value.set(0.01, 0, 0.01);
      // Over a warm sea the lid of the lower air is 16 km up: the cloud slows and spreads there.
      g.uStrat.value.set(3e-6, 6e-5, 14500, 17500); g.uCold.value = -2;
      g.uFade.value.set(0.0006, 0.0008, 0.002, 0.004);
      g.uFall.value.set(1, 0);
      g.uMix.value.set(0.3 + 0.9 * ease(10, 60, t), 0.3 + 0.9 * ease(10, 60, t));
      g.uCool.value = 0.3; g.uFoot.value.set(-1.2, -0.6, 2.4);
      // Damp air near the sea and thin ice air high up: lifted, both turn to mist.
      g.uMoistA.value.set(1500, 600, 1, 260);
      g.uMoistB.value.set(7500, 1100, 0.12, 500);
      // The march makes thin smoke easy to see; the mist must not grow with it.
      g.uMoistK.value.set(0.9 / seaGain(t), 0.5 / seaGain(t));
    },
  },
  {
    id: 'night',
    name: 'Night burst over the sea, from the shore',
    // 40 kilotons, 600 m over the water and 14 km off the beach. The fireball is the only light.
    kt: 40, height: 600, length: 85, lead: 4,
    gas: { nr: 256, ny: 512, cell: 16 },
    life: 9,
    sources: { smoke: 1.6, heat: 2.3, swell: 8, kick: 0, push: 60, dustReach: 1500, scour: 800, byWind: 0, steady: 0 },
    uniforms: { uBurst: 600, uShore: 13927, uIon: 0, uNoise: 1 },
    light: { sunDeg: -40, sunAz: 0, eyeKm: 0.02, night: { ambient: [1.6e-5, 2.0e-5, 3.0e-5] }, expo: 2200, ground: [0.03, 0.05, 0.07] },
    camera: {
      yaw: 0, pitch: 0, dist: 14000, height: 9, floor: 2,
      aim: t => [0, 560 + 2050 * ease(6, 70, t) + nightJolt(t), 0],
      fov: t => 21 + 11 * ease(10, 78, t),
    },
    // The hot core climbs with the cloud, and its light with it.
    riseOf: t => along([[0, 0], [5, 250], [10, 750], [18, 1200], [30, 1750]], t),
    glow: 0.5, iris: { k: 0.5, p: 0.86, close: 0.05, open: 3 }, glare: [0.5, 0.012], shell: { k: 0.6, reach: 3000 },
    scene: NIGHT,
    out: fadeOut(85),
    look(e, t) {
      const U = e.U, gain = nightGain(t);
      U.uGain.value = gain;
      U.uCap.value.z = 1.5;
      const cap = follow(U, t, NIGHT_GAS, NIGHT_REAL, 40, 600, { low: 1.6, stem: 1.1 + 0.4 * ease(8, 50, t), dome: 1 + 0.3 * ease(20, 80, t), apart: ease(8, 17, t) });
      U.uSkirt.value.set(0.9 * ease(12, 40, t), 300);
      U.uLobe.value.set(110 + 170 * ease(3, 80, t), 0.72, 0.42, 0.2);
      U.uDens.value.set(0.03, 0.24, 0.1, 0.08);
      // A moon stands beyond the blast, right of the picture: it edges the cloud with silver.
      U.uSunD.value.set(0.759, 0.38, -0.529); U.uSunE.value.set(5.2e-4, 6.6e-4, 9.6e-4);
      U.uAmb.value.set(1.1e-5, 1.4e-5, 2.2e-5);
      U.uLean.value.set(0.8 * t, 0.3 * t, 0.4 * t, -0.3 * t);
      U.uWarp.value.set(Math.min(260, 30 + 3.2 * t), 4200, 350);
      U.uBound.value.set(1.6 * cap + 900, along(NIGHT_REAL, t) + 700, 110);
      U.uHot.value.set(1.5, 0.4, 0.42 * ease(0.6, 6, t));
      U.uNitro.value = 0.8 * (1 - ease(10, 60, t));
      U.uTintSmoke.value.set(0.85, 0.83, 0.8);
      U.uSoft.value.set(0.4, 0.45);
      e.extra.uIon.value = 0.006 * Math.exp(-t / 3.5) * (t > 0 ? 1 : 0);
      // The sensor's gain follows the iris: wide open is noisy.
      e.extra.uNoise.value = Math.min(1, Math.max(0, (Math.log10(Math.max(U.uExpo.value, 1e-9)) + 0.5) / 3.84));
    },
    drive(e, t) {
      const g = e.gas.u;
      g.uForce.value.set(1.0, 0.15, 0.004, 0.5);
      g.uLoad.value.set(0.015, 0, 0.02);
      g.uStrat.value.set(1.2e-5, 6e-5, 9000, 11000); g.uCold.value = 0;
      g.uFade.value.set(0.0015, 0.002, 0.002, 0.004);
      g.uFall.value.set(2, 0);
      g.uMix.value.set(0.03 + 0.07 * ease(20, 100, t), 0.15 + 0.35 * ease(20, 100, t));
      g.uCool.value = 0.3; g.uFoot.value.set(-1.2, -0.6, 1.6);
      // Damp air on the sea makes the stem, from the water up to the cap. The young fireball is too hot for mist.
      g.uMoistA.value.set(350, 450, ease(6, 13, t), 60);
      g.uMoistK.value.set(0.9 / nightGain(t), 0.5 / nightGain(t));
    },
  },
  {
    id: 'buried',
    name: 'Buried desert shot, black-and-white film',
    // 100 kilotons, 190 m under the desert. No fireball shows: the ground domes, bursts and falls back.
    kt: 100, height: 40, length: 95, lead: 3,
    gas: { nr: 256, ny: 256, cell: 12 },
    life: 9,
    sources: { smoke: 0, heat: 0, swell: 0, kick: 0.5, push: 0, dustReach: 1300, scour: 2600, byWind: 0.8, steady: 0, feed: [45, 120] },
    uniforms: { uEjecta: 0 },
    light: { sunDeg: 36, sunAz: -68, eyeKm: 1.2, air: { haze: 1 / 150, hazeKm: 1.0, smoke: 0.01 }, expo: 0.6, ground: [0.36, 0.3, 0.22] },
    camera: {
      yaw: 0, pitch: 0, dist: 5600, height: 35,
      aim: t => [0, 90 + 360 * ease(3, 9, t) + 450 * ease(30, 80, t) + buriedJolt(t), 0],
      fov: t => 11 + 13 * ease(3, 8, t) + 8 * ease(10, 60, t),
    },
    // Hot gas shows for a moment where the dome bursts.
    glow: 0.0012, fade: t => ease(2.8, 3.4, t) * (1 - ease(4.5, 8, t)),
    iris: { k: 0.5, p: 0.5, close: 0.2, open: 1.5 }, glare: [0.1, 0.002], shell: { k: 0.25, reach: 1500 },
    film: {
      look: { fps: 24, blend: 0.12, shutter: 0.5 },
      medium: { body: 1, stock: 3, gauge: 1, weave: 1.2, flicker: 0.06, dust: 0.5, fade: 0, halo: 0.5, grainSize: 1.3 },
      finish: { grain: 1.3, hal: 1.2 },
    },
    // 16 mm film is soft; the cloud needs fewer pixels.
    sharp: 0.75,
    scene: BURIED,
    out: fadeOut(95),
    look(e, t) {
      const U = e.U;
      U.uGain.value = 1 + (t / 30) ** 1.5;
      U.uCap.value.set(0, 1, 1);
      U.uLobe.value.set(45 + 120 * ease(3, 70, t), 0.5, 0.3, 0.14);
      U.uDens.value.set(0.03, 0.55, 0.12, 0.1);
      U.uLean.value.set(1.5 * t, 0.5 * t, 0.4 * t, -0.3 * t);
      U.uWarp.value.set(Math.min(160, 6 * t), 2600, 200);
      U.uBound.value.set(Math.min(3050, 500 + 60 * Math.min(t, 12) + 12 * Math.max(0, t - 12)), Math.min(3050, 300 + 330 * Math.sqrt(t)), 64 - 20 * ease(25, 50, t));
      U.uHot.value.set(0.25, 0.5, 0.3);
      U.uNitro.value = 0;
      U.uTintSmoke.value.set(0.24, 0.22, 0.2);
      // Earth from deep down is damp and dark; the fine dust that stays up is pale.
      const pale = ease(8, 30, t);
      U.uTintDust.value.set(0.27 + 0.27 * pale, 0.24 + 0.24 * pale, 0.2 + 0.2 * pale);
      // The dome is smooth earth; the fountain is ragged, with jets that outrun it.
      U.uSoft.value.set(0.8, 0.95 - 0.7 * ease(2.8, 5, t));
      U.uSpike.value.set(0.9 * ease(3, 5, t) * (1 - ease(14, 40, t)), 15, 150);
      U.uHeave.value.set(1.1 * ease(22, 50, t), 650);
      U.uWide.value.set(1.6 * ease(22, 55, t), 220, 520);
      e.extra.uEjecta.value = 1500 * ease(7, 30, t);
    },
    drive(e, t) {
      const g = e.gas.u;
      g.uForce.value.set(1.0, 0.2, 0.004, 0.6);
      // Thrown earth flies like stones at first; then it weighs on the air and falls back.
      g.uLoad.value.set(0.02, 0, 0.03 + 0.3 * ease(7, 12, t) - 0.22 * ease(25, 55, t));
      g.uStrat.value.set(1.2e-5, 6e-5, 9000, 11000); g.uCold.value = 0;
      g.uFade.value.set(0.002, 0.004, 0, 0.003);
      g.uFall.value.set(6 + 26 * ease(7, 12, t) - 29 * ease(16, 30, t), 0);
      g.uMix.value.set(0.05 + 0.25 * ease(20, 50, t), 0.2 + 0.4 * ease(20, 50, t));
      g.uCool.value = 0.5;
      if (t < 3) {
        // The ground domes up: smooth, faster each moment.
        g.uJet.value.set(300, 16 + 11 * t * t, 20 * t, 0.12);
        g.uJetK.value.set(6, 0, 0, 1);
      } else if (t < 8.5) {
        // The dome bursts: a hollow fountain of earth, with the bomb's gas in it.
        const k = 1 - ease(3, 8.5, t);
        g.uJet.value.set(210, 420, 150 + 170 * k, 0.5);
        g.uJetK.value.set(9, 1.2, 0, 0.45);
      } else g.uJet.value.set(210, 420, 0, 0.5);
    },
  },
  {
    id: 'dusk',
    name: 'Burst above the air at dusk, from a lagoon',
    // 1.4 megatons, 400 km up and far over the sea. No fireball in air, no cloud: a flash, then light in the sky.
    kt: 1400, height: 0, length: 150, lead: 4,
    glow: 0,
    uniforms: { uBurstD: DUSK_AT, uIris: 1, uVeil: 0, uOut: 1, uCalm: 1 },
    light: { sunDeg: -7, sunAz: -62, eyeKm: 0.01, air: { haze: 1 / 120, hazeKm: 1.0, smoke: 0 }, expo: 0.55, ground: [0.03, 0.06, 0.09] },
    camera: {
      yaw: 0, pitch: 0, dist: 1000, height: 6, floor: 2,
      // The camera tips up from the horizon to the light, and stays.
      aim: t => [0, 6 + 1000 * Math.tan(((7 + 13 * ease(1.5, 9, t)) * Math.PI) / 180), 0],
      fov: () => 58,
    },
    scene: DUSK,
    out: duskOut,
    look(e, t) {
      const x = e.extra, age = e.age, still = e.calm < 1;
      // The iris shuts at the flash and opens over some seconds.
      x.uIris.value = age > 0 ? 1 - 0.97 * Math.exp(-age / 2.2) * (1 - Math.exp(-age / 0.05)) : 1;
      // Reduced motion: the flash is dim.
      x.uCalm.value = still ? 0.04 : 1;
      x.uVeil.value = age > 0 ? 55 * Math.exp(-age / 0.25) * (still ? 0.012 : 1) : 0;
      x.uOut.value = duskOut(age);
    },
  },
];

/** The finished blasts. */
export const SHOTS = ALL.filter(s => !s.draft);
