// Load order: world/base runs first.
import './base.ts';
import * as THREE from 'three';
import { qs } from '../setup.ts';
import { ROUTE } from '../route/load.ts';
import { NG, NL, NT, SEG, TB, TILE, f8 } from './base.ts';
import type { Aerial } from '../route/types.ts';

// Real ground from the route map: heights relative to the eye, a lake flag, town density.
export const LAND = /* glsl */`
uniform sampler2D tH, tF, tS, tLk, tR, tN, tFd, tW;
vec2 rt(vec2 xz) {
  float t = clamp(-xz.y, -400.0, 18400.0);
  float j = (-8.0 + sqrt(64.0 + ${f8(4 * TB)} * (t + 400.0))) / ${f8(2 * TB)};
  return vec2(xz.x / ${f8(TILE)}, (j + 0.5) / ${NT}.0);
}
vec3 seg(float x) {
  float s = mod(x, ${f8(TILE)});
  float z = 1.0 - smoothstep(${f8(SEG[0])}, ${f8(SEG[1])}, s) + smoothstep(${f8(TILE - 3000)}, ${f8(TILE)}, s);
  float w = smoothstep(${f8(SEG[2])}, ${f8(SEG[3])}, s) * (1.0 - smoothstep(${f8(TILE - 3000)}, ${f8(TILE)}, s));
  return vec3(z, clamp(1.0 - z - w, 0.0, 1.0), w);
}
float wet(vec2 xz) { return textureLod(tF, rt(xz), 0.0).r; }
float town(vec2 xz) { return textureLod(tF, rt(xz), 0.0).g; }
// Distance outside the water in metres; negative on the water.
// Beside the line a distance map of the lake outlines gives the near shore to about a metre.
// Past 760 m, and on the far shore, the coarse lake flag stands in.
float shoreK(float t) { return ${ROUTE.sh ? 'smoothstep(0.0, 6.0, t) * (1.0 - smoothstep(690.0, 760.0, t))' : '0.0'}; }
float shoreN(vec2 xz) { return (textureLod(tS, vec2(xz.x / ${f8(TILE)}, -xz.y / 768.0), 0.0).r * 255.0 - 128.0) * 0.25; }
float shore(vec2 xz) {
  float k = shoreK(-xz.y);
  if (k >= 1.0) return shoreN(xz);
  float old = (0.5 - wet(xz)) * 30.0;
  return k <= 0.0 ? old : mix(old, shoreN(xz), k);
}
// oct above 4 adds relief finer than the 13 m elevation grid.
// Cubic B-spline height: four bilinear taps.
// Bilinear heights crease along the grid; the cubic keeps slopes smooth.
float hCubicT(sampler2D tx, vec2 uv, vec2 sz) {
  vec2 tc = uv * sz - 0.5, f = fract(tc);
  tc -= f;
  vec2 f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0, w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w2 = (1.0 + 3.0 * f + 3.0 * f2 - 3.0 * f3) / 6.0, w3 = f3 / 6.0;
  vec2 s0 = w0 + w1, s1 = w2 + w3;
  vec2 p0 = (tc - 0.5 + w1 / s0) / sz, p1 = (tc + 1.5 + w3 / s1) / sz;
  return s0.y * (s0.x * textureLod(tx, p0, 0.0).r + s1.x * textureLod(tx, vec2(p1.x, p0.y), 0.0).r)
       + s1.y * (s0.x * textureLod(tx, vec2(p0.x, p1.y), 0.0).r + s1.x * textureLod(tx, p1, 0.0).r);
}
float hCubic(vec2 uv) { return hCubicT(tH, uv, vec2(${ROUTE.w}.0, ${ROUTE.ht}.0)); }
// Bilinear height: cheap, for shadow and mirror marches.
float landC(vec2 xz) { return textureLod(tH, rt(xz), 0.0).r; }
// True inside a mapped tunnel, with 2 m to spare at each mouth.
bool inTunnel(float x) {
  float m = mod(x, ${f8(TILE)});
  ${(ROUTE.tun || []).map(([a, b]) => `if (m > ${f8(a - 2)} && m < ${f8(b + 2)}) return true;`).join(' ')}
  return false;
}
float landO(vec2 xz, int oct) {
  vec2 uv = rt(xz);
  float h = hCubic(uv);
  if (oct > 4) {
    float d = (1.0 - textureLod(tF, uv, 0.0).r) * smoothstep(20.0, 80.0, -xz.y);
    h += (gnoise(xz * 0.03) * 2.0 + gnoise(xz * 0.11) * 0.6) * d;
  }
  // Beside the line the fine map takes over: swissALTI3D at 2 m, baked by tools/near.py.
  // It fades in over the first 10 m and out from 690 m; the mirror's coarse march (oct 3) skips it.
  ${ROUTE.nr ? `float tn = -xz.y, kn = oct > 3 ? smoothstep(0.0, 10.0, tn) * (1.0 - smoothstep(690.0, 760.0, tn)) : 0.0;
  if (kn > 0.0) h = mix(h, hCubicT(tN, vec2(xz.x / ${f8(TILE)}, tn / 768.0), vec2(${ROUTE.nw}.0, ${ROUTE.nr.length / ROUTE.nw}.0)), kn);` : ''}
  // Zurich HB's track field: the land keeps below the deck, then climbs away behind it.
  float dY = mod(xz.x + ${f8(TILE / 2)}, ${f8(TILE)}) - ${f8(TILE / 2)};
  if (dY > -300.0 && dY < 2120.0) h = min(h, -3.2 + max(-xz.y - 90.0 + 62.0 * smoothstep(950.0, 2050.0, dY), 0.0) * 0.6);
  // Near shore: the lake lies flat inside its outline, and the bank rises gently from it.
  // The mirror's coarse march (oct 3) skips this.
  float k = oct > 3 ? shoreK(-xz.y) : 0.0;
  if (k > 0.0) {
    float sd = shoreN(xz);
    // The bank's floor fades out from 14 to 30 m: a hard edge left walls on the land.
    if (sd < 30.0) {
      float lk = textureLod(tLk, vec2(xz.x / ${f8(TILE)}, 0.5), 0.0).r;
      h = mix(h, mix(max(h, lk + clamp(sd, 0.0, 12.0) * 0.12), lk, smoothstep(2.0, 0.0, sd)), k * smoothstep(30.0, 14.0, sd));
    }
  }
  // Outside a tunnel nothing stands over the line: a cutting keeps the land under the bed.
  // Its walls rise 1:1 from the bed's edges, 4 m on our side and 10 m on the far side.
  // A mapped hill that crosses the line before its tunnel starts would otherwise cut through the train.
  if (xz.y > -40.0 && xz.y < 30.0 && !inTunnel(xz.x)) h = min(h, -2.7 + max(max(-10.0 - xz.y, xz.y - 4.0), 0.0));
  return h;
}
float land(vec2 xz) { return landO(xz, 7); }
// Metres to the edge of the nearest mapped road; below zero is on the road.
// The road map (tools/roads.py) covers the 500 m beside the line.
// Real woods (tools/woods.py): tree cover, conifer share, canopy height in metres.
// x is below zero when the map is missing.
vec3 woodsAt(vec2 xz) {
  ${ROUTE.wd ? '' : 'return vec3(-1.0);'}
  vec3 w = textureLod(tW, vec2(xz.x / ${f8(TILE)}, rt(xz).y), 0.0).rgb;
  return vec3(w.r, w.g, w.b * 51.0);
}
float roadD(vec2 xz) {
  float t = -xz.y;
  if (t < 0.0 || t > 500.0) return 20.0;
  return textureLod(tR, vec2(xz.x / ${f8(TILE)}, t / 512.0), 0.0).r * 25.5 - 4.0;
}`;
// A power line wanders beside the line on timber poles; roadZ and roadW place it.
export const ROAD = /* glsl */`
float roadZ(float x) { return -(68.0 + 24.0 * sin(x * 0.0011) + 9.0 * sin(x * 0.0047 + 1.3)); }
// The road runs in some 1300 m stretches; it narrows to nothing at each end.
float roadW(float x) {
  float f = fract(x / 1300.0);
  return step(0.45, hash1(vec2(floor(x / 1300.0), 3.0))) * smoothstep(0.0, 0.04, f) * smoothstep(1.0, 0.96, f);
}`;

// Cities along the line (ride.json cities), each eased in over 600 m.
const CITYK = (ROUTE.ride.cities ?? []).map(c => `smoothstep(${f8(c.from - 300)}, ${f8(c.from + 300)}, ax) * smoothstep(${f8(c.to + 300)}, ${f8(c.to - 300)}, ax)`).join(' + ') || '0.0';
// Land colour, normal, sky cover and shore distance at a ground point.
// Light and view change none of these, so the tiles bake them once per texel; no frame runs this.
export const LANDMAT = /* glsl */`
uniform vec2 uBG[${NG}];
// 1 inside a city along the line, 0 outside; ax is the route metre.
float cityAt(float ax) { return clamp(${CITYK}, 0.0, 1.0); }
uniform sampler2D tAerN, tAerF;
// The aerial maps: near rows, far rows, strength.
uniform vec3 uAer;
uniform vec3 uCell;
// Farm parcels from the federal map (tools/fields.py), 4 km out on the lake side.
// It paints the parcel's crop into alb and returns the map's cover.
float fieldMap(vec2 xz, float dist, inout vec3 alb) {
  ${ROUTE.fd ? '' : 'return 0.0;'}
  float t = -xz.y;
  if (t < 0.0 || t > 4090.0) return 0.0;
  vec2 sz = vec2(${ROUTE.fw || 1}.0, 512.0), uv = vec2(xz.x / ${f8(TILE)}, t / 4096.0);
  // Edge distance, bilinear: zero on a parcel's outline, 8 m and more inside.
  float d = textureLod(tFd, uv, 0.0).g * 63.75;
  // Near an edge the lookup steps inward, so the parcel's outline stays smooth.
  vec2 lu = uv;
  if (d < 6.0) {
    vec2 dx = vec2(1.0 / sz.x, 0.0), dy = vec2(0.0, 1.0 / sz.y);
    vec2 g = vec2((textureLod(tFd, uv + dx, 0.0).g - textureLod(tFd, uv - dx, 0.0).g) / ${f8(2 * TILE / 8192)},
                  (textureLod(tFd, uv + dy, 0.0).g - textureLod(tFd, uv - dy, 0.0).g) / 16.0);
    if (dot(g, g) > 1e-8) lu += normalize(g) * (6.0 - d) / vec2(${f8(TILE)}, 4096.0);
  }
  vec3 px = texelFetch(tFd, ivec2(mod(floor(lu.x * sz.x), sz.x), clamp(int(lu.y * sz.y), 0, 511)), 0).rgb * 255.0 + 0.5;
  float cls = floor(px.r / 16.0), sd = mod(floor(px.r), 16.0) / 16.0, a = floor(px.b) / 256.0 * 3.14159;
  float k = 1.0 - smoothstep(3600.0, 4000.0, t);
  if (cls < 0.5) return k;
  // The parcel's frame: q.x runs along its long side, q.y across it.
  vec2 dr = vec2(cos(a), -sin(a)), q = vec2(dot(xz, dr), dot(xz, vec2(dr.y, -dr.x)));
  // Rows fade before they reach a texel's width.
  float fr = 1.0 - smoothstep(0.25, 0.7, fwidth(q.y / 3.0));
  float row = abs(fract(q.y / 3.0) - 0.5) * 2.0;
  vec3 earth = vec3(0.13, 0.1, 0.065), c = alb;
  // Meadows: a third freshly mown and pale, the rest in tones by regrowth.
  if (cls < 1.5) c = sd < 0.3 ? vec3(0.21, 0.215, 0.1) * (1.0 - 0.06 * row * fr) : alb * (0.78 + 0.5 * sd);
  else if (cls < 2.5) c = mix(alb, vec3(0.19, 0.185, 0.09), 0.45 + 0.3 * sd);
  else if (cls < 3.5) c = alb * (0.84 + 0.12 * sd) * (0.94 + 0.12 * vnoise(xz * 0.06));
  else if (cls < 4.5) c = vec3(0.2, 0.165, 0.09) * (0.9 + 0.2 * sd);
  else if (cls < 5.5) c = vec3(0.065, 0.16, 0.035) * (1.0 - 0.12 * row * fr);
  else if (cls < 6.5) c = (sd < 0.55 ? vec3(0.25, 0.23, 0.09) : sd < 0.85 ? vec3(0.13, 0.17, 0.06) : vec3(0.21, 0.18, 0.095)) * (1.0 - 0.12 * row * fr);
  else if (cls < 7.5) c = sd < 0.3 ? vec3(0.3, 0.27, 0.05) : vec3(0.17, 0.19, 0.06);
  else if (cls < 8.5) c = mix(earth, vec3(0.08, 0.14, 0.04), (0.3 + 0.4 * sd) * mix(0.5, row, fr));
  else if (cls < 9.5) c = mix(vec3(0.09, 0.125, 0.035), vec3(0.12, 0.1, 0.065), mix(0.6, 0.4 + row * 0.4, fr));
  else if (cls < 10.5) {
    // Orchard trees stand in rows on grass.
    vec2 o = abs(fract(q / vec2(9.0, 8.0)) - 0.5) * 2.0;
    float tf = 1.0 - smoothstep(0.2, 0.6, length(fwidth(q / vec2(9.0, 8.0))));
    c = mix(alb, vec3(0.05, 0.08, 0.03), mix(0.3, step(length(o), 0.55), tf));
  }
  else if (cls < 11.5) c = mix(earth, vec3(0.07, 0.1, 0.04), mix(0.5, row, fr));
  else if (cls < 12.5) c = vec3(0.42, 0.43, 0.42) * (0.85 + 0.15 * mix(0.5, row, fr));
  else c = vec3(0.05, 0.085, 0.03);
  // A narrow grass margin parts neighbouring parcels.
  float fw = fwidth(t);
  c = mix(alb * 0.92, c, smoothstep(0.3, 1.6 + fw, d));
  alb = mix(alb, c, k * 0.85 * smoothstep(110.0, 300.0, dist));
  return k;
}
void landMat(vec2 xz, out vec3 albO, out vec3 NO, out float aoO, out float glowO, out float wdO) {
  float hY = land(xz);
  // The eye's distance when the point passes nearest: its offset from the line, and a little more.
  float dist = max(-xz.y, 4.0) * 1.08;
  float wd = shore(xz);
  // The coarse lake flag spills onto steep far shores and would paint the cliffs as bare bank.
  // Ground well above the lake is never that close to the water: height sets a floor.
  wd = max(wd, (hY - textureLod(tLk, vec2(xz.x / ${f8(TILE)}, 0.5), 0.0).r - 1.5) * 2.0);
  vec3 sg = seg(xz.x);
  // Height above the lakes, near enough.
  float hh = hY + 20.0;
  // Far triangles are wide; their interpolated normals give rock patches triangle edges.
  // Past 600 m the normal comes from the height map at this pixel instead.
  // The normal comes from the cubic height map at each pixel, so no triangle shows.
  float ne = clamp(dist * 0.004, 2.0, 40.0), nh0 = landO(xz, 4);
  vec3 N = normalize(vec3(nh0 - landO(xz + vec2(ne, 0.0), 4), ne, nh0 - landO(xz + vec2(0.0, ne), 4)));
  // Close land gets fine relief from noise.
  float near = smoothstep(1400.0, 250.0, dist);
  if (near > 0.0) N = normalize(N + vec3(gnoise(xz * 0.04), 0.0, gnoise(xz * 0.04 + 9.0)) * 0.15 * near);
  float slope = 1.0 - N.y;
  float n1 = fbm(xz * 0.002);
  // Meadow: lush in the valley, browner up high.
  // Pixar-lite: clean, saturated meadow greens in broad soft bands.
  // Soft sage to warm meadow, in wide calm bands.
  vec3 alb = mix(vec3(0.1, 0.165, 0.06), vec3(0.16, 0.19, 0.08), smoothstep(0.3, 0.7, fbm(xz * 0.0012 + 3.0)));
  alb = mix(alb, vec3(0.12, 0.115, 0.06), smoothstep(1100.0, 1500.0, hh + (n1 - 0.5) * 300.0));
  // Grass texture close by; it fades before it can shimmer.
  alb *= 0.95 + 0.1 * vnoise(xz * 0.02);
  // The bare meadow, before farms and towns: the aerial photo's grass takes it.
  vec3 alb0 = alb;
  // Mapped parcels first; the invented farms fill in only past the map.
  float fk = wd >= 4.0 ? fieldMap(xz, dist, alb) : 0.0;
  // Farms on the flat floor, in hives: each cluster of fields shares a heading, a tiling and its crops.
  float flatL = smoothstep(0.06, 0.015, slope) * smoothstep(90.0, 30.0, hh) * smoothstep(7000.0, 2500.0, dist) * step(4.0, wd) * (1.0 - fk);
  // A city has no farms.
  float city = cityAt(mod(xz.x, ${f8(TILE)}));
  flatL *= 1.0 - city;
  float rimH = 0.0;
  if (flatL > 0.0) {
    // Clusters: jittered cells some 480 m across. The nearest seed owns the point; the next one sets the rim.
    vec2 g = xz / 480.0, ic = floor(g), o1 = vec2(0.0), o2 = vec2(0.0), id = vec2(0.0);
    float d1 = 1e9, d2 = 1e9;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 c = ic + vec2(float(i), float(j));
      vec2 o = c + 0.5 + 0.76 * (vec2(hash1(c + 3.7), hash1(c + 8.1)) - 0.5);
      float d = length(g - o);
      if (d < d1) { d2 = d1; o2 = o1; d1 = d; o1 = o; id = c; } else if (d < d2) { d2 = d; o2 = o; }
    }
    // Metres to the cluster's edge: the line midway between the two seeds.
    float rim = dot(0.5 * (o1 + o2) - g, normalize(o2 - o1)) * 480.0;
    // Two clusters in five stay open pasture.
    if (hash1(id + 17.3) > 0.4) {
      // Heading: along the valley or across it, a few degrees off.
      float ang = (hash1(id + 5.5) < 0.6 ? 0.0 : 1.5708) + (hash1(id + 9.9) - 0.5) * 0.6;
      float ca = cos(ang), sa = sin(ang);
      vec2 q = mat2(ca, -sa, sa, ca) * (xz - o1 * 480.0);
      // Three common tilings: long strips, short strips, and staggered blocks.
      float tk = hash1(id + 2.2), h4 = hash1(id + 4.4);
      vec2 cell = tk < 0.45 ? vec2(170.0 + 110.0 * h4, 24.0 + 14.0 * h4) : tk < 0.75 ? vec2(110.0, 38.0 + 10.0 * h4) : vec2(96.0 + 30.0 * h4, 70.0 + 24.0 * h4);
      vec2 f = q / cell;
      f.x += floor(f.y) * (tk < 0.75 ? 0.37 : 0.5);
      vec2 ff = fract(f) - 0.5;
      // Crops, muted: ley, maize, wheat, stubble and bare earth. Each cluster leans to a few of them.
      float fh = fract(hash1(floor(f) + id * 7.3 + 1.0) * 0.6 + hash1(id + 12.1));
      vec3 crop = fh < 0.34 ? alb * (0.95 + 0.35 * fract(fh * 9.0)) : fh < 0.52 ? vec3(0.065, 0.16, 0.035) : fh < 0.7 ? vec3(0.25, 0.23, 0.09) : fh < 0.86 ? vec3(0.21, 0.18, 0.095) : vec3(0.13, 0.1, 0.065);
      // Drill lines run along each strip; they fade as they near a texel's width.
      float dl = abs(fract(q.y / 3.0) - 0.5) * 2.0 * (1.0 - smoothstep(0.25, 0.7, fwidth(q.y / 3.0)));
      crop *= 1.0 - 0.12 * dl * step(0.34, fh);
      // A grass baulk parts the fields; a belt of meadow rings the cluster.
      vec2 e = (0.5 - abs(ff)) * cell;
      float soft = smoothstep(0.5, 4.0, min(e.x, e.y)) * smoothstep(14.0, 30.0, rim);
      // The fields show plainly; right beside the line the ground stays meadow.
      alb = mix(alb, crop, flatL * 0.85 * soft * smoothstep(110.0, 300.0, dist));
      // Half the clusters keep a hedge on their rim.
      rimH = step(0.5, hash1(id + 6.1)) * smoothstep(16.0, 13.5, rim) * smoothstep(9.0, 11.5, rim);
    }
  }
  // Vineyards on the sunny slopes above Lake Zurich.
  float vine = sg.x * smoothstep(0.06, 0.12, slope) * smoothstep(0.45, 0.3, slope) * smoothstep(400.0, 150.0, hh) * step(12.0, hh) * smoothstep(0.15, 0.4, N.z);
  vine *= step(0.72, hash1(floor(xz / vec2(55.0, 30.0) + vec2(floor(xz.y / 30.0) * 0.41, 0.0)) + 11.0)) * step(3.0, wd) * (1.0 - fk);
  if (vine > 0.0) {
    float row = abs(fract(xz.x / 2.2) - 0.5) * 2.0 * (1.0 - smoothstep(0.3, 0.8, fwidth(xz.x / 2.2)));
    alb = mix(alb, mix(vec3(0.09, 0.125, 0.035), vec3(0.12, 0.1, 0.065), 0.4 + row * 0.4), vine);
  }
  // Towns from the map, densest on the Lake Zurich shore.
  // Each roof has a pale wall toward the train.
  float vm = min(town(xz) * 1.2, 1.0), house = 0.0;
  // Dense town ground: paving, yards and small lawns in place of meadow.
  // Central Zurich and the cities along the line: some paving among the lawns, on flat ground; villages stay green.
  float urb = smoothstep(0.5, 0.9, vm) * step(4.0, wd) * smoothstep(0.14, 0.06, slope) * smoothstep(5000.0, 3500.0, mod(xz.x, ${f8(TILE)}));
  urb = max(urb, city * step(4.0, wd) * smoothstep(0.14, 0.06, slope));
  if (urb > 0.0) {
    // A city has fewer lawns and more paving.
    float lawn = smoothstep(0.4 + 0.15 * city, 0.6 + 0.15 * city, vnoise(xz * 0.025) * 0.7 + vnoise(xz * 0.11) * 0.3);
    alb = mix(alb, mix(mix(vec3(0.17, 0.17, 0.155), vec3(0.12, 0.12, 0.11), city), alb, lawn), urb * (0.6 + 0.3 * city));
  }
  for (int i = 0; i < ${NG}; i++) vm = max(vm, smoothstep(170.0, 50.0, length(xz - uBG[i])));
  if (vm > 0.0 && wd > 6.0) {
    vec2 g = xz / vec2(17.0, 14.0), f = fract(g) - 0.5;
    float hs = hash1(floor(g) + 31.0);
    // Far roofs merge into a soft town tint; single pixels would speckle.
    float hf = 1.0 - smoothstep(0.12, 0.35, length(fwidth(g)));
    alb = mix(alb, vec3(0.2, 0.18, 0.15), vm * 0.45 * (1.0 - hf));
    // Roofs show from 200 m out; closer they would read as flat tiles.
    if (hf > 0.0 && hs < vm * 0.7 * smoothstep(200.0, 450.0, dist) && abs(f.x) < 0.33 && abs(f.y) < 0.3) {
      house = 1.0;
      vec3 hc = f.y > 0.2 ? vec3(0.42, 0.4, 0.36) : hs < 0.25 ? vec3(0.2, 0.1, 0.07) : hs < 0.5 ? vec3(0.14, 0.1, 0.08) : vec3(0.15, 0.15, 0.16);
      alb = mix(alb, hc, hf);
    }
  }
  // Forest: patches on the slopes, thick on the near bank, none above the treeline.
  // A fine noise frays the edges of each wood.
  float fm = fbm(xz * 0.0035 + 4.0) + slope * 0.9 - flatL * 0.3 + (vnoise(xz * 0.04) - 0.5) * 0.1;
  // Flat floors stay open; lone woods there read as dark holes.
  fm -= 0.3 * smoothstep(0.08, 0.02, slope);
  float forest = smoothstep(0.5, 0.7, fm);
  forest *= smoothstep(1450.0, 1200.0, hh + (n1 - 0.5) * 350.0) * (1.0 - vm * 0.8);
  // The real woods take over where the map exists; a fine noise frays their edges.
  vec3 wm = woodsAt(xz);
  if (wm.x >= 0.0) forest = smoothstep(0.3, 0.7, wm.x + (vnoise(xz * 0.04) - 0.5) * 0.2);
  forest *= (1.0 - house) * (1.0 - vine) * step(3.0, wd);
  // Crowns show up close; the pattern fades before it can shimmer.
  float crown = vnoise(xz * 0.45) * (1.0 - smoothstep(0.3, 0.8, length(fwidth(xz * 0.45))));
  // Dark spruce mixes with brighter beech.
  // Woods stay rich green, not black: deep spruce and bright beech.
  float bl = wm.x >= 0.0 ? 1.0 - wm.y : smoothstep(0.35, 0.65, fbm(xz * 0.003 + 7.0));
  vec3 wood = mix(vec3(0.06, 0.1, 0.05), vec3(0.09, 0.13, 0.055), bl);
  alb = mix(alb, wood * (0.92 + 0.16 * crown), forest);
  // Rock on steep faces and high crags; snow above the snow line.
  float rock = max(smoothstep(0.4 - 0.08 * sg.y, 0.6 - 0.08 * sg.y, slope), smoothstep(1550.0, 1800.0, hh + (n1 - 0.5) * 400.0) * 0.8) * step(3.0, wd) * (1.0 - house);
  // Cuttings and banks beside the line are grassed, not bare rock.
  rock *= smoothstep(40.0, 140.0, -xz.y);
  // Limestone: pale grey with bedding lines and dark water streaks.
  float strata = vnoise(vec2(xz.x * 0.004, hY * 0.12));
  float streak = vnoise(vec2(xz.x * 0.05, hY * 0.01)) * (1.0 - smoothstep(0.3, 0.8, fwidth(xz.x * 0.12)));
  vec3 lime = mix(vec3(0.11, 0.105, 0.1), vec3(0.2, 0.19, 0.17), sg.z) * (0.75 + 0.35 * strata) * (0.8 + 0.3 * streak);
  alb = mix(alb, lime, rock);
  // Spring snow lingers near the summits.
  float sl = mix(1450.0, 1080.0, sg.z);
  float snow = smoothstep(sl, sl + 200.0, hh + (n1 - 0.5) * 600.0) * smoothstep(0.65, 0.4, slope);
  alb = mix(alb, vec3(0.85, 0.88, 0.93), snow);
  // Hedges ring some clusters; they fade where a texel is wider than a hedge.
  alb = mix(alb, vec3(0.03, 0.05, 0.02), rimH * flatL * 0.6 * smoothstep(150.0, 400.0, dist) * (1.0 - smoothstep(3.0, 7.0, fwidth(xz.x))));
  // Valleys and the feet of slopes see less sky.
  float ao = 0.7 + 0.3 * smoothstep(-0.25, 0.25, n1 - 0.5 + (1.0 - slope) * 0.2);
  // The aerial photo (tools/sat.py) says what lies where; the toy's own colours paint it.
  // It skips the water, the line's own bank, steep faces, rock and snow.
  // A photo taken from above smears down a steep face.
  float st = -xz.y, aK = uAer.z * smoothstep(2.0, 5.0, wd) * smoothstep(12.0, 30.0, st) * smoothstep(6900.0, 6000.0, st) * (1.0 - rock) * (1.0 - snow) * (1.0 - smoothstep(0.18, 0.32, slope));
  // Over the loop's last 3 km the land eases to the start's; the photo fades out there.
  // A city keeps it: its paving must not turn to meadow.
  float ax = mod(xz.x, ${f8(TILE)});
  aK *= 1.0 - smoothstep(${f8(TILE - 3000)}, ${f8(TILE - 600)}, ax) * (1.0 - city);
  if (aK > 0.0) {
    // Near the line the fine map serves; past 1 km, and in coarse tiles, the far one.
    float nf = uCell.y > 4.0 ? 1.0 : smoothstep(1000.0, 1150.0, st);
    vec3 ph = vec3(0.0);
    if (nf < 1.0) ph += (1.0 - nf) * textureLod(tAerN, vec2(ax / ${f8(TILE)}, (st + 400.0) / (uAer.x * 4.0)), max(log2(uCell.y / 4.0), 0.0)).rgb;
    if (nf > 0.0) ph += nf * textureLod(tAerF, vec2(ax / ${f8(TILE)}, (st + 400.0) / (uAer.y * 10.0)), max(log2(uCell.y / 10.0), 0.0)).rgb;
    // The photo is sRGB; the bake works in linear light.
    ph = pow(ph, vec3(2.2));
    float L = dot(ph, vec3(0.2126, 0.7152, 0.0722)) + 0.004;
    // Grey: roofs, roads and paving, where blue keeps up with red and green.
    // Out of town only flat ground counts: grey on a slope is scree or shade.
    // Close to the line the photo's yards would read as flat slabs.
    // In a city the paving comes right up to the line.
    float grey = (1.0 - smoothstep(0.12, 0.32, (max(ph.r, ph.g) - ph.b) / L)) * max(smoothstep(0.1, 0.4, vm), smoothstep(0.12, 0.05, slope)) * max(smoothstep(40.0, 200.0, st), city * smoothstep(20.0, 40.0, st));
    // Red-brown: roof tile in a town, bare earth in the fields.
    float tile = smoothstep(0.1, 0.3, (ph.r - ph.g) / L) * (1.0 - grey);
    // The rest is grass and crops: the bare meadow, with the photo's light and dark patches.
    vec3 pc = alb0 * clamp(L / 0.12, 0.72, 1.3);
    // Pale walls and paving show in towns; out of town grey is a lane or a yard.
    // A city's paving is duller: its pale roofs stand up as buildings instead.
    pc = mix(pc, mix(vec3(0.15, 0.15, 0.155), mix(vec3(0.42, 0.4, 0.36), vec3(0.16, 0.155, 0.145), city), smoothstep(0.18, 0.35, L) * smoothstep(0.1, 0.4, vm)) * clamp(L / 0.15, 0.6, mix(1.3, 0.9, city)), grey);
    vec3 roofC = mix(vec3(0.2, 0.1, 0.07), vec3(0.14, 0.1, 0.08), smoothstep(0.08, 0.16, L));
    pc = mix(pc, mix(vec3(0.13, 0.1, 0.065) * clamp(L / 0.1, 0.8, 1.25), roofC, smoothstep(0.15, 0.45, vm)), tile);
    // In a city, ground that is not plainly green is ballast, gravel or a yard.
    float veg = smoothstep(0.15, 0.35, (ph.g - ph.r) / L);
    pc = mix(pc, vec3(0.1, 0.095, 0.085) * clamp(L / 0.12, 0.8, 1.2), city * (1.0 - veg) * (1.0 - grey) * (1.0 - tile));
    // The mapped woods keep their own colour.
    pc = mix(pc, wood * (0.92 + 0.16 * crown), forest * (1.0 - grey));
    alb = mix(alb, pc, aK);
  }
  // Mapped roads: grey asphalt with pale verges, on dry ground beside the line.
  // They go on after the photo, which would paint them over.
  float rD = roadD(xz);
  if (rD < 2.0 && wd > 2.0) {
    float fr = fwidth(rD) + 0.05, rw = smoothstep(500.0, 430.0, -xz.y) * (1.0 - snow);
    // The map rounds a narrow lane's middle, so the edge sits a little out.
    float verge = 1.0 - smoothstep(1.2 - fr, 1.2 + fr, rD);
    float road = 1.0 - smoothstep(0.5 - fr, 0.5 + fr, rD);
    alb = mix(alb, vec3(0.3, 0.29, 0.25), verge * rw);
    alb = mix(alb, vec3(0.17, 0.17, 0.17), road * rw);
  }
  albO = alb; NO = N; aoO = ao; wdO = wd;
  // How much the ground glows against the sun: grass and leaves do, rock does not.
  glowO = 0.12 * (1.0 - rock) + 0.2 * forest;
}`;

// The route map: half-float heights, and a lake flag with town density.
const tH = new THREE.DataTexture(ROUTE.h, ROUTE.w, ROUTE.ht, THREE.RedFormat, THREE.HalfFloatType);
const tF = new THREE.DataTexture(ROUTE.f, ROUTE.w, ROUTE.ht, THREE.RGFormat, THREE.UnsignedByteType);
// The near shore's distance map, and each column's lake level.
const tS = new THREE.DataTexture(ROUTE.sh || new Uint8Array([255]), ROUTE.sh ? ROUTE.sw : 1, ROUTE.sh ? ROUTE.sh.length / ROUTE.sw : 1, THREE.RedFormat, THREE.UnsignedByteType);
// The fine height map for the band beside the line.
const tN = new THREE.DataTexture(ROUTE.nr || new Uint16Array(1), ROUTE.nr ? ROUTE.nw : 1, ROUTE.nr ? ROUTE.nr.length / ROUTE.nw : 1, THREE.RedFormat, THREE.HalfFloatType);
// Mapped roads beside the line: a distance map; 255 means no road near.
const tR = new THREE.DataTexture(ROUTE.rd || new Uint8Array([255]), ROUTE.rd ? ROUTE.rw : 1, ROUTE.rd ? ROUTE.rd.length / ROUTE.rw : 1, THREE.RedFormat, THREE.UnsignedByteType);
const tLk = new THREE.DataTexture(ROUTE.lk, ROUTE.w, 1, THREE.RedFormat, THREE.HalfFloatType);
// Farm parcels: class and seed, edge distance, heading.
const tFd = new THREE.DataTexture(ROUTE.fd || new Uint8Array(4), ROUTE.fd ? ROUTE.fw : 1, ROUTE.fd ? ROUTE.fd.length / 4 / ROUTE.fw : 1, THREE.RGBAFormat, THREE.UnsignedByteType);
// Real woods on the route map's rows: cover, conifer share, canopy height.
const tW = new THREE.DataTexture(ROUTE.wd || new Uint8Array(4), ROUTE.wd ? ROUTE.ww : 1, ROUTE.wd ? ROUTE.wd.length / 4 / ROUTE.ww : 1, THREE.RGBAFormat, THREE.UnsignedByteType);
for (const t of [tH, tF, tS, tLk, tR, tN, tFd, tW]) { t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
// The aerial photo, near and far (tools/sat.py): sRGB colour, mipped for the coarse tiles.
const aerTex = (a: Aerial | null) => {
  const t = new THREE.DataTexture(a ? a.px : new Uint8Array(4), a ? a.w : 1, a ? a.h : 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
};
const tAerN = aerTex(ROUTE.aerN), tAerF = aerTex(ROUTE.aerF);
// An underground hall reaches UGX metres either side of its station.
// It reaches out to world z UGZ.
export const UGX = 175, UGZ = -45;
// The hall's rows of tubes, in platform z.
// Two hang over each island, one over the far tracks.
export const UGL = [-3.6, -8.4, -21.4, -26.2, -32.6];
export const OUTU = {
  tH: { value: tH },
  tF: { value: tF },
  tS: { value: tS },
  tLk: { value: tLk },
  tR: { value: tR },
  tN: { value: tN },
  // Crow flocks: the field point (x, z), the take-off time, and which way they fly off.
  uCrow: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
  // The plane: where it starts and when; its velocity and how long it flies.
  uPlane: { value: new THREE.Vector4() },
  uPlaneV: { value: new THREE.Vector4(1, 0, 0, 0) },
  // 1 for a high plane that draws a contrail; 0 for a near one on its way down.
  uPlaneK: { value: 0 },
  tFd: { value: tFd },
  tW: { value: tW },
  tAerN: { value: tAerN },
  tAerF: { value: tAerF },
  // The aerial maps' row counts, and the photo's strength: 0 without the maps.
  uAer: { value: new THREE.Vector3(ROUTE.aerN ? ROUTE.aerN.h : 1, ROUTE.aerF ? ROUTE.aerF.h : 1, ROUTE.aerN && ROUTE.aerF && !qs.has('noaerial') ? 1 : 0) },
  uTime: { value: 0 },
  uMoon: { value: new THREE.Vector3(0.3, 0.2, -0.93).normalize() },
  // The sun stands beyond the window, low on the left, so it shines into the cabin.
  uSun: { value: new THREE.Vector3(-0.6, 0.36, -0.72).normalize() },
  // The hour: the sun's colour, the horizon's colour and how strongly it shows.
  uSunTint: { value: new THREE.Vector3(1, 0.95, 0.86) },
  uSkyLow: { value: new THREE.Vector3(1, 0.8, 0.6) },
  uDusk: { value: 0 },
  // How still the lakes lie, 0 breezy to 1 a mirror.
  uCalm: { value: 0 },
  // Mist on the lakes and low cloud on the slopes, 0 to 1; the lake's height near the eye; the banks' drift clock.
  uMist: { value: 0 },
  uCloud: { value: 0 },
  uLakeY: { value: -12 },
  uMistT: { value: 0 },
  uWet: { value: 0 },
  uDay: { value: 0 },
  uGP: { value: Array.from({ length: NG }, () => new THREE.Vector4()) },
  uGC: { value: Array.from({ length: NG }, () => new THREE.Vector4()) },
  uLP: { value: Array.from({ length: NL }, () => new THREE.Vector4()) },
  uCamX: { value: 0 },
  uScale: { value: 1 },
  uSmear: { value: 0 },
  uRain: { value: 1 },
  // uPour is the rain in the air; above 1 it thickens the streaks.
  uPour: { value: 1 },
  uSpeed: { value: 0 },
  uView: { value: new THREE.Vector2(1, 1) },
  // x is the nearest platform's centre; y is its half length, 0 when none is near.
  uStn: { value: new THREE.Vector2() },
  tSign: { value: null as THREE.Texture | null },
  tSect: { value: null as THREE.Texture | null },
  // uHall is 1 under the Zurich HB hall; uIsl is 1 where an island platform stands behind.
  uHall: { value: 0 },
  // uUnder is 1 at an underground station.
  uUnder: { value: 0 },
  // The nearest city along the line: from and to as x from the eye, and its glow.
  uCity: { value: new THREE.Vector4() },
  // The near tunnel's two mouths, in world x.
  uTun: { value: new THREE.Vector2(-1e9, -1e9) },
  // The two rail bridges nearest the eye, as world x from and to; and what each crosses.
  uBr: { value: new THREE.Vector4(-1e9, -1e9, -1e9, -1e9) },
  uBrK: { value: new THREE.Vector2() },
  // The two road decks nearest the eye, over the line: centre x and half width, twice.
  uOv: { value: new THREE.Vector4(-1e9, 0, -1e9, 0) },
  uPz: { value: 0 },
  // The station clock's hands, in radians: hours, minutes, seconds.
  uClock: { value: new THREE.Vector3() },
  // The platform in use: canopy half length, slab half length, mast spacing, mast phase.
  uPlat: { value: new THREE.Vector4(70, 160, 24, 0.5) },
  uIsl: { value: 0 },
  // uOpp: the oncoming train's front x, its length, 1 while it runs, its smear in metres.
  uOpp: { value: new THREE.Vector4(0, 200, 0, 0) },
  // The outside camera's view-projection, for culling the props.
  uCullVP: { value: new THREE.Matrix4() },
  // x of Zurich HB nearest the eye: the track field before it sits there.
  uYard: { value: 0 },
};
