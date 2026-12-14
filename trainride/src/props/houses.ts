// Load order: props/trees runs first.
import './trees.ts';
import * as THREE from 'three';
import { ROUTE } from '../route/load.ts';
import { NG, TILE, f8, rnd } from '../world/base.ts';
import { BEAMU, NB } from '../world/roads.ts';
import { HIDE, PW, joinParts, kind, placer, propMesh } from './kit.ts';

{
  // Houses from OSM footprints (tools/buildings.py): Zurich's blocks, the shore villages, the farms.
  // Each has its real place, footprint and heading; a share survive, so the land leads.
  // Each record's route metre counts in steps of bs metres (route.json); absent, 1.2 m.
  const B = ROUTE.bld, n0 = B.length / 8, places = ROUTE.meta.places.filter(p => p[2] !== 'c'), BS = ROUTE.meta.bs ?? 1.2;
  const n = n0 + places.length, d = new Float32Array(n * 4), at = new Float32Array(PW * Math.ceil(n / PW) * 4);
  // A city's extra blocks start at cityAt (route.json); they draw from their own stream.
  // So the shared rnd() takes the same draws as without them.
  const CITY_AT = Math.min(ROUTE.meta.cityAt ?? n0, n0), CITIES = ROUTE.meta.cities ?? [];
  const inCity = (s: number) => CITIES.some(([a, b]) => s >= a && s < b);
  let cs = 977;
  const own = () => (cs = (cs * 16807) % 2147483647) / 2147483647;
  // The kinds before the cities: churches pick among these, so their draws stay the same too.
  const kind0 = new Uint8Array(CITY_AT);
  for (let i = 0; i < n0; i++) {
    const r = i < CITY_AT ? rnd : own;
    const o = i * 8, s = (B[o] | B[o + 1] << 8) * BS, t = (B[o + 2] | B[o + 3] << 8) / 10;
    let w = B[o + 4] / 4, l = B[o + 5] / 4, yaw = B[o + 7] / 256 * Math.PI;
    const h = B[o + 6] / 4, area = w * l;
    // Kind 2 is a city block, 1 a barn or hall, 0 a house.
    const kind = (s < 5500 && (area > 160 || h > 11)) || h > 14 ? 2 : area > 450 && (h === 0 || h < 10) ? 1 : 0;
    // H is the eaves height. A mapped height counts the roof, so a house loses it.
    // Unknown heights: blocks three to five floors; houses one and a half or two.
    let H = h ? (kind === 2 ? h * 0.8 : Math.max(3.4, h * 0.8 - 2.5))
      : kind === 2 ? 2.9 * (3 + Math.floor(r() * 3)) + 0.6 : kind === 1 ? 4.6 + r() * 1.6 : area > 220 ? 7.0 : r() < 0.4 ? 3.4 + r() * 0.5 : 5.1 + r() * 0.5;
    // A third of the houses turn their ridge across, so eaves and gables both face the line.
    if (kind < 2 && r() < 0.33) { [w, l] = [l, w]; yaw += Math.PI / 2; }
    if (i < CITY_AT) kind0[i] = kind;
    // In a city along the line the bigger buildings stand as blocks.
    // Their floors come from the own stream.
    let k = kind;
    if (k < 2 && inCity(s) && (area > 160 || h > 11)) { k = 2; H = h ? h * 0.8 : 2.9 * (3 + Math.floor(own() * 3)) + 0.6; }
    d.set([s, -t, k, r()], i * 4);
    at.set([Math.min(w, 40), Math.min(H, 34), Math.min(l, 80), yaw], i * 4);
  }
  // Churches: each village's house nearest its centre becomes a nave (kind 3).
  // Its tower (kind 4) shares the nave's point and size, so both stand or fall together.
  let nc = 0;
  for (const [ps, pt] of places) {
    let best = -1, bd = 350 * 350;
    for (let i = 0; i < CITY_AT; i++) {
      // A house already turned nave stays out.
      if (kind0[i] !== 0 || d[i * 4 + 2] === 3) continue;
      const ds = d[i * 4] - ps, dt = -d[i * 4 + 1] - pt, dd = ds * ds + dt * dt;
      if (dd < bd) { bd = dd; best = i; }
    }
    if (best < 0) continue;
    const yaw = at[best * 4 + 3], r = rnd();
    d[best * 4 + 2] = 3;
    at.set([9.5 + 3 * r, 7.5 + 2 * rnd(), 20 + 9 * r, yaw], best * 4);
    const k = n0 + nc++;
    d.set([d[best * 4], d[best * 4 + 1], 4, rnd()], k * 4);
    at.set(at.subarray(best * 4, best * 4 + 4), k * 4);
  }
  const tAt = new THREE.DataTexture(at, PW, at.length / 4 / PW, THREE.RGBAFormat, THREE.FloatType);
  tAt.needsUpdate = true;
  const houses = placer(d, /* glsl */`
  vec4 place(vec4 a) {
    float x = uCamX + mod(a.x - uCamX + ${f8(TILE / 2)}, ${f8(TILE)}) - ${f8(TILE / 2)};
    vec2 xz = vec2(x, a.y);
    // No house within 40 m of the line, nor within 75 m of a platform: nothing cuts the station.
    if (a.w <= 0.0 || a.y > -40.0 || abs(x - uCamX) > 6000.0 || shore(xz) < 4.0 || inYard(xz, 25.0)) return vec4(0.0);
    if (uStn.y > 0.0 && abs(x - uStn.x) < uStn.y + 45.0 && a.y > -75.0) return vec4(0.0);
    // Steep ground would leave a wall floating or buried.
    if (slopeAt(xz, 6.0) > 0.32) return vec4(0.0);
    return vec4(x, land(xz), a.y, 1.0 + a.z * 10.0 + 0.9 * a.w);
  }`, 60);
  // One unit roof for every form: two slopes, an eaves plane and two end faces.
  // The ridge runs along z; the vertex shader shortens it, so a gable turns into a hip, a tent or a spire.
  const roof = (() => {
    const v = { L0: [-0.5, 0, -0.5], R0: [0.5, 0, -0.5], T0: [0, 1, -0.5], L1: [-0.5, 0, 0.5], R1: [0.5, 0, 0.5], T1: [0, 1, 0.5] };
    const tri = (...k: (keyof typeof v)[]) => k.flatMap(n => v[n]);
    const mk = (a: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g; };
    return {
      slopes: mk([...tri('L0', 'L1', 'T1'), ...tri('L0', 'T1', 'T0'), ...tri('R0', 'T0', 'T1'), ...tri('R0', 'T1', 'R1'), ...tri('L0', 'R0', 'R1'), ...tri('L0', 'R1', 'L1')]),
      gables: mk([...tri('L0', 'T0', 'R0'), ...tri('L1', 'R1', 'T1')]),
    };
  })();
  // The balcony in unit form: x out from the wall, z along it.
  // Its y is in metres.
  // Part 3 is the slab, 4 the front railing, 5 the end railings.
  const rail = () => new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
  // Part 6 is the chimney's stack, part 7 its cap.
  const geo = joinParts([[new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 0], [roof.slopes, 1], [roof.gables, 2],
    [new THREE.BoxGeometry(1.1, 0.2, 1).translate(0.45, -0.1, 0), 3], [rail().rotateY(Math.PI / 2).translate(1, 0, 0.5), 4],
    [rail().translate(0, 0, 0.5), 5], [rail().translate(0, 0, -0.5), 5],
    [new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 6], [new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 7]]);
  kind('house');
  propMesh(geo, houses, /* glsl */`
  uniform sampler2D tAt;
  varying vec3 vL;
  varying vec2 vB;
  // Flat: an interpolated seed drifts by a bit, and the window hash flips.
  flat varying vec3 vS;
  flat varying float vK, vV;
  flat varying vec4 vBl;
  void main() {
    vec4 q = inst();
    if (q.w <= 0.0) { ${HIDE} }
    float kind = floor(q.w / 10.0), v = floor((q.w - kind * 10.0 - 1.0) * 283.0 + 0.5) / 283.0;
    vec4 A = texelFetch(tAt, ivec2(GID % ${PW}, GID / ${PW}), 0);
    vec3 S = A.xyz;
    float zOff = 0.0, v2 = fract(v * 17.0);
    // A tower takes its size from its nave and stands at the nave's end.
    if (kind > 3.5) {
      float tw = max(4.4, S.x * 0.44);
      zOff = -(S.z * 0.5 + tw * 0.5 - 1.2);
      S = vec3(tw, S.y * 2.1 + 5.0 + 4.0 * v2, tw);
    }
    // rh is the roof's height; rk shortens the ridge: 1 a gable, less a hip, 0 a tent or a spire.
    float rh, rk = 1.0;
    if (kind < 0.5) {
      rh = min(0.26 * S.x, 3.6);
      rk = v2 < 0.55 ? 1.0 : v2 < 0.8 ? 0.78 : v2 < 0.93 ? 0.45 : 0.0;
      // A tent roof suits only a near-square house.
      if (rk < 0.1 && abs(S.x - S.z) > 0.35 * S.x) rk = 0.6;
      if (v2 > 0.3 && v2 < 0.42) rh = min(0.4 * S.x, 5.0);
    } else if (kind < 1.5) { rh = min(0.3 * S.x, 5.0); rk = v2 < 0.7 ? 1.0 : 0.8; }
    else if (kind < 2.5) {
      // City blocks: flat, hipped or mansard-like.
      bool flatR = S.x > 22.0 || v < 0.3;
      rh = flatR ? 0.4 : min(0.2 * S.x, 3.6);
      rk = flatR ? 1.0 : v2 < 0.5 ? 0.82 : 1.0;
    } else if (kind < 3.5) rh = min(0.5 * S.x, 6.5);
    // Towers: a saddle roof, a tall spire or a low tent.
    else if (v < 0.4) rh = 0.95 * S.x;
    else if (v < 0.85) { rh = 2.6 * S.x; rk = 0.0; }
    else { rh = 1.1 * S.x; rk = 0.0; }
    // Four in five two-floor chalets carry a balcony toward the line.
    // Local +x faces world (c, -s) in xz; +z faces (s, c).
    // The line lies toward +z.
    float bc = cos(A.w), bs = sin(A.w);
    bool bal = kind < 0.5 && fract(v * 13.0) <= 0.35 && S.y >= 4.6 && fract(v * 61.0) < 0.8;
    bool bx = abs(bs) > abs(bc);
    float bsg = bx ? -sign(bs) : sign(bc), bl = min((bx ? S.z : S.x) - 1.2, 12.0);
    vBl = vec4(bal ? 1.0 : 0.0, bx ? 1.0 : 0.0, bsg, bl);
    vec3 p = position, l;
    if (part > 5.5) {
      // Houses and pitched blocks carry one chimney near the ridge; barns none.
      if (!(kind < 0.5 || (kind > 1.5 && kind < 2.5 && rh > 0.5)) || fract(v * 71.0) > 0.85) { ${HIDE} }
      float cw = kind < 0.5 ? 0.7 : 0.9, cx = sign(fract(v * 89.0) - 0.5) * 0.16 * S.x;
      // A short ridge keeps the chimney near the middle, on a long slope.
      float cz = (fract(v * 97.0) - 0.5) * S.z * mix(0.25, 0.6, rk);
      // The foot sinks below the roof on the stack's low side.
      // The top clears the ridge.
      float yb = S.y + 0.1 + rh * (1.0 - (abs(cx) + cw * 0.5) / (0.57 * S.x)) - 0.3;
      float yt = S.y + 0.1 + rh + 0.3 + 0.4 * fract(v * 53.0);
      l = part < 6.5 ? vec3(cx + p.x * cw, mix(yb, yt, p.y), cz + p.z * cw) : vec3(cx + p.x * (cw + 0.16), yt + p.y * 0.08, cz + p.z * (cw + 0.16));
      vB = vec2(yt - l.y, 0.0);
    } else if (part > 2.5) {
      if (!bal) { ${HIDE} }
      // The slab's top is 2.7 m up, 1.2 m deep; the railing stands 1 m tall.
      float o = (bx ? S.x : S.z) * 0.5 + p.x * 1.2, a = p.z * bl;
      l = bx ? vec3(bsg * o, 2.7 + p.y, a) : vec3(a, 2.7 + p.y, bsg * o);
      vB = part < 3.5 ? vec2(a, p.x * 1.2) : part < 4.5 ? vec2(a, p.y) : vec2(p.x * 1.2, p.y);
    } else {
      if (p.y > 0.5 && part > 0.5) p.z *= rk;
      // Walls reach 4 m into the ground, so a slope never shows a gap.
      if (part < 0.5) l = vec3(p.x * S.x, p.y < 0.01 ? -4.0 : S.y, p.z * S.z);
      // The roof overhangs the walls; a hipped end face keeps to the roof's edge.
      else if (part < 1.5 || rk < 0.99) l = vec3(p.x * S.x * 1.14, S.y + 0.1 + p.y * rh, p.z * S.z * 1.12);
      else l = vec3(p.x * S.x, S.y + p.y * rh, p.z * S.z);
      vB = vec2(0.0);
    }
    vL = l;
    l.z += zOff;
    float yaw = A.w, c = cos(yaw), s = sin(yaw);
    vec3 w = vec3(c * l.x + s * l.z, l.y, -s * l.x + c * l.z);
    vP = q.xyz + w;
    vN = vec3(0.0, 1.0, 0.0);
    vS = S; vK = kind; vV = v;
    vPart = part;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
  }`, /* glsl */`
  varying vec3 vL;
  varying vec2 vB;
  flat varying vec3 vS;
  flat varying float vK, vV;
  flat varying vec4 vBl;
  uniform vec4 uCarP[${NB}];
  uniform float uCarK[${NB}];
  // The props' light, plus GGX from the sun and the moon, the sky mirrored by roughness,
  // and a glint from each town's light pool on a wet or glossy face.
  vec3 propLitPBR(vec3 P, vec3 N, vec3 alb, float ao, float rough, float f0) {
    vec3 V = normalize(cameraPosition - P), R = reflect(-V, N);
    // A rough face scatters most of its sheen away: tile and plaster keep their colour at a slant.
    float Fe = envF(N, V, rough, f0) * mix(1.0, 0.12, smoothstep(0.3, 0.75, rough));
    vec3 c = propLit(P, N, alb, ao, 0.0) * (1.0 - Fe);
    // A rough face mirrors only the sky's mean; a smooth one its picture. The ground fills below.
    vec3 sky = mix(skyCol(R), skyA(R.y), smoothstep(0.2, 0.7, rough));
    sky = mix(mix(vec3(0.004), skyA(0.0) * 0.25, uDay), sky, smoothstep(-0.15, 0.1, R.y));
    c += sky * Fe * mix(0.6, 1.0, ao);
    c += sunC() * uDay * ggxSpec(N, V, uSun, rough, f0);
    // A wet roof's glint stays under the glow's knee, so it never blooms into a blot.
    c += min(vec3(0.3, 0.34, 0.42) * 0.6 * (1.0 - uDay) * ggxSpec(N, V, uMoon, rough, f0), vec3(0.4));
    if (uDay < 0.99 && rough < 0.5) {
      vec3 g = vec3(0.0);
      for (int i = 0; i < ${NG}; i++) { vec3 L = uGP[i].xyz - P; float d2 = dot(L, L); g += uGC[i].rgb * uGP[i].w * 500.0 / (d2 + 2500.0) * ggxSpec(N, V, L * inversesqrt(d2), rough, f0); }
      c += min(g * (1.0 - uDay) * 2.0, vec3(0.6));
    }
    return c;
  }
  void main() {
    vec3 N = normalize(cross(dFdx(vP), dFdy(vP)));
    if (dot(N, cameraPosition - vP) < 0.0) N = -N;
    // The face's normal in the house's own frame tells a slope from a hipped end.
    vec3 nl = normalize(cross(dFdx(vL), dFdy(vL)));
    vec3 alb, glow = vec3(0.0);
    // The surface: roughness, reflectance, bump height in metres and its feature size,
    // how much rain darkens it, and where a wall's runs fall.
    float rough = 0.85, f0 = 0.04, hb = 0.0, bw = 0.05, porous = 0.8, uw = 0.0, runs = 0.0;
    bool wall = false;
    bool city = vK > 1.5 && vK < 2.5, church = vK > 2.5 && vK < 3.5, tower = vK > 3.5;
    // A modern block: a flat roof, pale concrete, and windows in long ribbons.
    bool modern = city && (vS.x > 22.0 || vV < 0.3) && fract(vV * 19.0) < 0.6;
    if (vPart > 5.5) {
      // A chimney: grey render, sooted toward its top, under a dark cap.
      alb = mix(vec3(0.62, 0.61, 0.58), vec3(0.72, 0.68, 0.6), fract(vV * 29.0)) * mix(0.45, 1.0, smoothstep(0.0, 0.9, vB.x));
      rough = 0.88; bw = 0.05; porous = 0.8;
      hb = gnoise(vL.xy * 22.0 + vL.zy * 19.0) * 0.0012;
      if (vPart > 6.5) { alb = vec3(0.16, 0.16, 0.17); rough = 0.6; hb = 0.0; }
    } else if (vPart > 2.5) {
      // The balcony: the house's timber, aged a little darker.
      alb = mix(vec3(0.28, 0.16, 0.08), vec3(0.36, 0.22, 0.12), fract(vV * 7.0)) * 0.82;
      rough = 0.75; bw = 0.14; porous = 1.0;
      // Gaps close with distance, so no slat flickers.
      float det = 1.0 - smoothstep(0.012, 0.035, length(fwidth(vB)));
      if (vPart < 3.5) {
        // Deck planks run along the wall; the underside sits in shade.
        hb = -0.005 * smoothstep(0.012, 0.0, abs(fract(vB.y / 0.14) - 0.5) * 0.14);
        if (N.y < -0.2) alb *= 0.45;
      } else {
        // Upright boards 0.12 m wide, 0.05 m gaps, between two rails.
        float f = fract(vB.x / 0.17) * 0.17;
        if (vB.y > 0.08 && vB.y < 0.88 && f > 0.17 - 0.05 * det) discard;
        hb = -0.004 * smoothstep(0.01, 0.0, min(f, 0.17 - f)) - 0.006 * smoothstep(0.012, 0.0, abs(vB.y - 0.88));
        alb *= mix(1.0, 0.86 + 0.28 * hash1(vec2(floor(vB.x / 0.17), vV * 43.0)), bumpFade(vP, 0.17));
      }
    // An end face is wall on a gable and roof on a hip.
    } else if (vPart > 0.5 && (vPart < 1.5 || abs(N.y) > 0.15)) {
      // Roofs: brown or red tile, dark shingle, slate or anthracite; flat tops in town.
      float rc = fract(vV * 23.0);
      alb = rc < 0.3 ? vec3(0.2, 0.1, 0.065) : rc < 0.5 ? vec3(0.3, 0.11, 0.07) : rc < 0.68 ? vec3(0.14, 0.09, 0.06) : rc < 0.86 ? vec3(0.17, 0.17, 0.19) : vec3(0.09, 0.095, 0.1);
      if (city) alb = vV < 0.6 ? vec3(0.24, 0.12, 0.08) : vV < 0.85 ? vec3(0.2, 0.2, 0.22) : vec3(0.3, 0.3, 0.29);
      if (modern) alb = vec3(0.3, 0.3, 0.29);
      if (church) alb = rc < 0.6 ? vec3(0.26, 0.11, 0.07) : vec3(0.15, 0.15, 0.17);
      // Spires: green copper or dark slate; a saddle roof keeps its tile.
      if (tower) alb = vV < 0.4 ? vec3(0.26, 0.11, 0.07) : rc < 0.55 ? vec3(0.2, 0.36, 0.3) : vec3(0.12, 0.12, 0.14);
      // The roof's cover: 0 clay tile, 1 slate or shingle, 2 copper, 3 a flat top.
      int rm = rc < 0.5 ? 0 : 1;
      if (city) rm = vV < 0.6 ? 0 : 1;
      if (church) rm = rc < 0.6 ? 0 : 1;
      if (tower) rm = vV < 0.4 ? 0 : rc < 0.55 ? 2 : 1;
      if (modern || (city && (vS.x > 22.0 || vV < 0.3))) rm = 3;
      // Courses run level; a along the course, cy up the slope.
      float a = abs(nl.z) > abs(nl.x) ? vL.x : vL.z, cy = vL.y;
      if (rm == 0) {
        // Clay tiles: barrels 0.25 m wide, courses 0.16 m apart, each lower edge proud.
        float ci = floor(cy / 0.16), ta = a / 0.25 + 0.5 * mod(ci, 2.0);
        hb = 0.02 * (1.0 - fract(cy / 0.16)) + 0.012 * sin(fract(ta) * 3.14159);
        alb *= mix(1.0, 0.86 + 0.28 * hash1(vec2(floor(ta), ci) + vV * 31.0), bumpFade(vP, 0.25));
        rough = 0.62; bw = 0.16; porous = 1.0;
      } else if (rm == 1) {
        // Slates: thin courses, each slate tipped its own way.
        float ci = floor(cy / 0.11), ta = a / 0.28 + 0.5 * mod(ci, 2.0), hs = hash1(vec2(floor(ta), ci) + vV * 17.0);
        hb = 0.008 * (1.0 - fract(cy / 0.11)) + (fract(ta) - 0.5) * 0.008 * (hs - 0.5);
        alb *= mix(1.0, 0.92 + 0.16 * hs, bumpFade(vP, 0.28));
        rough = 0.45; bw = 0.11; porous = 0.4;
      } else if (rm == 2) {
        // Copper sheet: standing seams up the slope every 0.45 m.
        hb = 0.012 * smoothstep(0.03, 0.0, abs(fract(a / 0.45) - 0.5) * 0.45);
        rough = 0.4; bw = 0.45; porous = 0.0;
      } else {
        // A flat top: gravel on felt.
        hb = gnoise(vL.xz * 9.0) * 0.004;
        rough = 0.8; bw = 0.1; porous = 0.7;
      }
      // The eaves' underside sits in shade.
      if (N.y < -0.2) { alb *= 0.4; hb = 0.0; }
    } else {
      wall = true;
      // Plaster in six tints, one per house; timber in two.
      float pc = fract(vV * 29.0);
      vec3 plaster = pc < 0.3 ? vec3(0.84, 0.81, 0.74) : pc < 0.5 ? vec3(0.8, 0.76, 0.66) : pc < 0.64 ? vec3(0.82, 0.74, 0.56) : pc < 0.76 ? vec3(0.8, 0.66, 0.58) : pc < 0.9 ? vec3(0.7, 0.71, 0.7) : vec3(0.68, 0.74, 0.64);
      vec3 wood = mix(vec3(0.28, 0.16, 0.08), vec3(0.36, 0.22, 0.12), fract(vV * 7.0));
      // A chalet: a plaster ground floor, timber above and in the gable.
      alb = (vL.y < 2.6 && vPart < 1.5) || fract(vV * 13.0) > 0.35 ? plaster : wood;
      if (vK > 0.5 && vK < 1.5) alb = vL.y < 0.8 ? plaster * 0.8 : mix(vec3(0.3, 0.22, 0.15), vec3(0.36, 0.27, 0.18), vV);
      // City plaster: cream, ochre, salmon, pale grey or sage, one per block.
      if (city) {
        float cc = fract(vV * 5.3);
        alb = cc < 0.3 ? vec3(0.8, 0.76, 0.66) : cc < 0.5 ? vec3(0.78, 0.62, 0.38) : cc < 0.65 ? vec3(0.8, 0.6, 0.5) : cc < 0.85 ? vec3(0.66, 0.66, 0.64) : vec3(0.62, 0.68, 0.58);
        if (modern) alb = cc < 0.4 ? vec3(0.82, 0.82, 0.8) : cc < 0.7 ? vec3(0.62, 0.63, 0.64) : vec3(0.74, 0.7, 0.62);
        // A darker ground floor: shops and doors.
        if (vL.y < 3.1 && fract(vV * 3.1) < 0.5) alb *= 0.55;
      }
      // Churches are white or pale stone; every wall stands on a darker plinth.
      if (church || tower) alb = mix(vec3(0.86, 0.85, 0.81), vec3(0.72, 0.7, 0.66), step(0.7, fract(vV * 11.0)));
      if (vL.y < 0.45 && vPart < 0.5) alb *= 0.72;
      bool xface = abs(abs(vL.x) - vS.x * 0.5) < 0.05;
      float u = xface ? vL.z : vL.x, half_ = (xface ? vS.z : vS.x) * 0.5;
      float fade = 1.0 - smoothstep(0.25, 0.6, length(fwidth(vec2(u, vL.y))) * 2.0);
      uw = u;
      bool timber = !city && !church && !tower && (vK > 0.5 && vK < 1.5 ? vL.y >= 0.8 : !((vL.y < 2.6 && vPart < 1.5) || fract(vV * 13.0) > 0.35));
      if (timber) {
        // Upright boards 0.2 m wide with dark gaps; the grain varies board by board.
        float gp = abs(fract(u / 0.2) - 0.5) * 0.2;
        hb = -0.006 * smoothstep(0.015, 0.0, gp);
        alb *= mix(1.0, 0.88 + 0.24 * hash1(vec2(floor(u / 0.2), vV * 41.0)), bumpFade(vP, 0.2));
        rough = 0.75; bw = 0.2; porous = 1.0;
      } else if (modern) {
        // Concrete panels: a joint at every floor and every bay.
        float jx = abs(fract(u / 3.6) - 0.5) * 3.6, jy = abs(fract(vL.y / 2.9) - 0.5) * 2.9;
        hb = -0.008 * max(smoothstep(0.02, 0.0, abs(jx - 1.8)), smoothstep(0.02, 0.0, abs(jy - 1.45))) + gnoise(vec2(u, vL.y) * 14.0) * 0.0008;
        rough = 0.8; bw = 0.3; porous = 0.5;
      } else {
        // Plaster: a soft trowelled wave and a fine grain.
        hb = gnoise(vec2(u, vL.y) * 2.5) * 0.006 + gnoise(vec2(u, vL.y) * 22.0) * 0.0012;
        rough = 0.88; bw = 0.05; porous = 0.8;
      }
      vec3 lamp = vec3(1.0, 0.72, 0.42) * 1.4 * (1.0 - uDay);
      if (tower) {
        // A clock on each face, lit at night, over two dark belfry slots.
        float cy = vS.y - 0.75 * vS.x, r = length(vec2(u, vL.y - cy)) / (0.3 * vS.x);
        if (r < 1.0) {
          alb = mix(alb, r > 0.82 ? vec3(0.1) : vec3(0.8, 0.78, 0.7), fade);
          glow = vec3(1.0, 0.86, 0.6) * 0.5 * step(r, 0.82) * (1.0 - uDay) * fade;
        }
        float by = vL.y - (vS.y - 1.75 * vS.x);
        if (abs(abs(u) - 0.2 * vS.x) < 0.11 * vS.x && by > 0.0 && by < 0.55 * vS.x) alb = mix(alb, vec3(0.05, 0.05, 0.06), fade);
      } else {
        // Windows in rows; houses differ in spacing, and two in three have shutters. Barns have none.
        float gap = city ? 2.4 + 0.8 * fract(vV * 9.7) : church ? 4.2 : 2.3 + 0.9 * fract(vV * 9.7);
        float ww = city ? 0.45 : church ? 0.6 : 0.42 + 0.14 * fract(vV * 3.3), fh = city ? 2.9 : church ? 30.0 : 2.5, wh = city ? 1.4 : church ? min(4.2, vS.y - 3.2) : 1.15;
        float y0 = city ? 3.6 : church ? 2.0 : 0.8;
        // A ribbon: each pane fills its bay but for a thin post.
        if (modern) { ww = gap * 0.5 - 0.11; wh = 1.55; }
        // sd is the house's own number, the same on every pixel; each wall adds its own.
        float sd = floor(vV * 283.0 + 0.5), face = xface ? (vL.x > 0.0 ? 1.0 : 2.0) : (vL.z > 0.0 ? 3.0 : 4.0);
        float col = floor(u / gap), cu = u / gap - col - 0.5;
        // A stairwell: one narrow column in a block, its panes half a floor up.
        bool stair = city && hash1(vec2(col, sd) + face) < 0.09;
        float wy = vL.y - y0 + (stair ? 0.5 * fh : 0.0), row = floor(wy / fh), cv = wy - row * fh;
        if (stair) ww *= 0.7;
        vec2 cell = vec2(col, row) + sd * 0.37 + face * 7.13;
        // Awake is the share of lit rooms: one house in eight sleeps; one in four is full of light.
        float hh = hash1(vec2(sd, 3.0)), awake = hh < 0.12 ? 0.0 : hh < 0.72 ? 0.25 + 0.3 * fract(hh * 9.0) : 0.75;
        // An office block is cool white: nearly dark, or with a late floor or two.
        bool office = city && fract(hh * 31.0) < 0.22;
        if (city) awake = hh < 0.1 ? 0.05 : office ? 0.08 + 0.3 * step(0.5, hash1(vec2(row, sd))) : 0.25 + 0.4 * fract(hh * 9.0);
        // Fine detail fades before the panes do, so no bar or fold flickers.
        float det = 1.0 - smoothstep(0.03, 0.09, length(fwidth(vec2(u, vL.y))));
        float night = 1.0 - uDay, nearK = smoothstep(600.0, 200.0, length(vP - cameraPosition));
        // At a slant the panes merge: a near wall keeps their mean glow, so none vanish.
        // Far houses go dark: the far lights are their own layer, and house glow there reads as strips.
        // A church is lit as a whole, or not at all.
        float litC = step(0.7, fract(vV * 3.7)) * 0.45;
        bool zone = (vK < 0.5 || city || church) && row >= 0.0 && vL.y < vS.y - 0.6 && abs(u) < half_ - 1.0 && vPart < 1.5;
        // The merged glow stays in the window rows: a band per floor, never the whole wall.
        float fwy = fwidth(vL.y) + 0.001;
        float band = mix(wh / fh, smoothstep(-fwy, fwy, cv) * smoothstep(wh + fwy, wh - fwy, cv), smoothstep(0.6, 0.25, fwy * 2.0));
        if (zone) glow = lamp * (church ? litC : (modern ? 0.4 : 0.6) * awake) * (2.0 * ww / gap) * band * (1.0 - fade) * nearK;
        if (zone && cv < wh) {
          float ax = abs(cu) * gap;
          // A church window ends in a round arch.
          bool pane = ax < ww && !(church && cv > wh - ww && length(vec2(ax, cv - (wh - ww))) > ww);
          // City windows sit in a pale frame.
          if (city && !modern && ax < ww + 0.08 && (ax > ww || cv < 0.08 || cv > wh - 0.08)) { alb = mix(alb, vec3(0.86, 0.85, 0.82), fade); }
          else if (pane && church) {
            alb = mix(alb, vec3(0.05, 0.06, 0.07), fade);
            glow += lamp * litC * fade;
          } else if (pane) {
            rough = mix(rough, 0.08, fade); hb *= 1.0 - fade; porous = 0.0;
            float h1 = hash1(cell), h2 = hash1(cell + 9.3), h3 = hash1(cell + 2.7);
            float lit = step(h1, awake);
            // A few rooms switch on and off, each at its own slow pace.
            if (h3 < 0.14 && awake > 0.0) lit = step(fract(uTime / (20.0 + 70.0 * h2) + h1), 0.5);
            // The room's light: a warm lamp, a dim amber one, a white kitchen, a screen, a hall.
            vec3 lc = h2 < 0.5 ? vec3(1.0, 0.72, 0.42) * 1.4 : h2 < 0.68 ? vec3(1.0, 0.56, 0.26) * 0.7 : h2 < 0.84 ? vec3(1.0, 0.9, 0.74) * 1.4
              : h2 < 0.94 ? vec3(0.42, 0.6, 1.0) * (0.4 + 0.7 * vnoise(vec2(uTime * 3.0, h1 * 91.0))) : vec3(1.0, 0.8, 0.55) * 0.3;
            if (office) lc = vec3(0.82, 0.92, 1.0) * 1.2;
            // A wide pane spreads the same lamp thinner.
            if (modern) lc *= 0.65;
            // The cover: none, two curtains, a blind from the top, or a sheer over all.
            float px = cu * gap / ww, py = cv / wh, ck = fract(h3 * 17.0), co = fract(h3 * 53.0), cur = 0.0, cov = 0.7 + 0.3 * py;
            if (stair) {
              // The stairwell burns on every floor, or on none.
              lit = step(hash1(vec2(sd, face)), 0.7);
              lc = vec3(0.8, 1.0, 0.84) * 0.5;
            } else if (ck < 0.3) {
              // An open pane shows the lamp as a soft spot.
              vec2 q = (vec2(px, py) - vec2(co * 1.2 - 0.6, 0.35 + 0.4 * fract(co * 7.0))) * vec2(ww, wh);
              cov += 0.5 * exp(-dot(q, q) * 9.0) * det;
            } else if (ck < 0.58) {
              cur = step(0.15 + 0.6 * co, abs(px));
              cov = mix(cov, 0.38 * (1.0 + 0.2 * sin(px * 26.0) * det), cur);
            } else if (ck < 0.82) {
              cur = step(0.85 * co, py);
              cov = mix(cov, 0.3 * (1.0 + 0.3 * (step(0.5, fract(cv * 9.0)) - 0.5) * det), cur);
            } else {
              cur = 1.0;
              cov = 0.5 * (1.0 + 0.14 * sin(px * 20.0 + co * 6.0) * det);
            }
            // By day a curtain shows pale behind the glass.
            alb = mix(alb, mix(vec3(0.05, 0.06, 0.07), vec3(0.3, 0.29, 0.26), cur * 0.8), fade);
            // A house pane has a centre bar; it stands dark against the light.
            if (!city) cov *= 1.0 - 0.85 * det * step(abs(px), 0.1);
            glow += lc * cov * lit * fade * night;
          } else if (vK < 0.5 && ax < ww + 0.42 && fract(vV * 5.1) < 0.66) {
            // Shutters: green, red, grey, blue or brown, one colour per house.
            float sc = fract(vV * 41.0);
            vec3 sh = sc < 0.3 ? vec3(0.08, 0.2, 0.1) : sc < 0.5 ? vec3(0.3, 0.07, 0.05) : sc < 0.7 ? vec3(0.5, 0.5, 0.48) : sc < 0.85 ? vec3(0.1, 0.16, 0.28) : vec3(0.2, 0.12, 0.07);
            alb = mix(alb, sh, fade);
            rough = mix(rough, 0.55, fade); hb *= 1.0 - fade;
          }
        }
        // Rain and soot leave a run under each window, from its sill down.
        if (zone && cv > wh && abs(cu) * gap < ww + 0.05) runs = exp(-(fh - cv) * 1.6) * (0.6 + 0.4 * gnoise(vec2(u * 9.0, sd)));
        // Shops: wide panes on a block's ground floor, a sign band over each; some stay lit.
        if (city && fract(vV * 3.1) < 0.5 && vPart < 0.5 && vL.y < 3.3 && abs(u) < half_ - 0.6) {
          float sg = gap * 2.0, si = floor(u / sg), sx = abs(u / sg - si - 0.5) * sg;
          float s1 = hash1(vec2(si, sd) + face * 3.3), s2 = fract(s1 * 31.0);
          if (sx < sg * 0.5 - 0.35) {
            if (vL.y > 0.5 && vL.y < 2.7) {
              // Thin bars split the shop front into panes.
              float bar = det * step(abs(fract(u / 1.7) - 0.5), 0.03);
              alb = mix(alb, mix(vec3(0.05, 0.06, 0.07), vec3(0.2), bar), fade);
              rough = mix(rough, 0.1, fade * (1.0 - bar)); hb *= 1.0 - fade; porous = 0.0;
              // The display light: warm or cool white, seldom a colour; a shut shop keeps a night light.
              vec3 sl = s2 < 0.55 ? vec3(1.0, 0.84, 0.62) : s2 < 0.88 ? vec3(0.8, 0.9, 1.0) : s2 < 0.94 ? vec3(0.9, 0.3, 0.5) : vec3(0.4, 0.9, 0.65);
              // Inside: a bright strip at the ceiling, dim air, and a dark floor.
              float yy = (vL.y - 0.5) / 2.2;
              float inner = 0.24 + 0.55 * smoothstep(0.72, 0.92, yy) - 0.14 * smoothstep(0.5, 0.15, yy);
              glow += sl * (s1 < 0.33 ? 0.85 : 0.06) * inner * (1.0 - bar) * fade * night * nearK;
            } else if (vL.y > 2.84 && vL.y < 3.24) {
              float sc = fract(s1 * 7.7);
              vec3 band = sc < 0.25 ? vec3(0.6, 0.08, 0.06) : sc < 0.45 ? vec3(0.08, 0.2, 0.5) : sc < 0.6 ? vec3(0.1, 0.36, 0.2) : sc < 0.75 ? vec3(0.75, 0.55, 0.1) : vec3(0.8, 0.8, 0.76);
              alb = mix(alb, band, fade);
              glow += band * 0.9 * step(fract(s1 * 13.0), 0.45) * fade * night * nearK;
            }
          }
        }
        // A barn has one tall door in a long side.
        if (vK > 0.5 && vK < 1.5 && xface && abs(u) < 1.7 && vL.y < 3.3 && vL.y > 0.0) alb = mix(alb, vec3(0.16, 0.1, 0.06), fade);
      }
    }
    float ao = smoothstep(-0.5, 2.0, vL.y);
    // The balcony shades the wall under its slab and above its deck.
    if (wall && vBl.x > 0.5) {
      bool bf = vBl.y > 0.5 ? abs(vL.x - vBl.z * vS.x * 0.5) < 0.05 : abs(vL.z - vBl.z * vS.z * 0.5) < 0.05;
      if (bf && abs(vBl.y > 0.5 ? vL.z : vL.x) < vBl.w * 0.5 + 0.3)
        ao *= vL.y < 2.5 ? 1.0 - 0.5 * smoothstep(1.4, 2.5, vL.y) : vL.y > 2.7 ? mix(0.7, 1.0, smoothstep(2.7, 3.4, vL.y)) : 1.0;
    }
    // Runs from the sills and a damp band under the eaves darken the wall a little even when dry.
    float eave = wall ? smoothstep(vS.y - 1.6, vS.y - 0.2, vL.y) * smoothstep(0.5, 0.75, vnoise(vec2(uw * 2.5, vV * 60.0))) : 0.0;
    alb *= 1.0 - 0.12 * clamp(runs + eave * 0.6, 0.0, 1.0);
    if (uWet > 0.0) {
      // A roof takes the rain whole; a wall only in streaks, under its eaves and its sills.
      float streak = wall ? clamp(smoothstep(0.42, 0.72, vnoise(vec2(uw * 3.0, vL.y * 0.2 + vV * 50.0))) * 0.6 + eave + runs, 0.0, 1.0) : smoothstep(0.1, 0.5, N.y);
      float wk = uWet * streak;
      alb *= 1.0 - 0.35 * wk * porous;
      rough = mix(rough, wall ? 0.3 : 0.1, wk * mix(0.5, 1.0, porous));
      // Water fills the joints, so the bump flattens.
      hb *= 1.0 - 0.5 * wk;
    }
    vec3 Nb = bumpN(N, vP, hb * bumpFade(vP, bw) * 1.5);
    vec3 c = propLitPBR(vP, Nb, alb, ao, rough, f0) + glow;
    // Headlights: a low cone that sweeps the walls a car points at.
    if (uDay < 0.6) {
      float beam = 0.0;
      for (int i = 0; i < ${NB}; i++) {
        if (uCarK[i] <= 0.0) continue;
        vec2 L = vP.xz - uCarP[i].xy;
        float d = length(L);
        vec2 l = L / max(d, 0.01);
        beam += uCarK[i] * smoothstep(0.9, 0.99, dot(l, uCarP[i].zw)) * max(dot(N.xz, -l), 0.0) * 40.0 / (d * d + 60.0);
      }
      c += alb * vec3(1.0, 0.92, 0.78) * beam * 1.2 * smoothstep(3.2, 0.6, vL.y);
    }
    gl_FragColor = vec4(mix(c, hazeCol(normalize(vP - cameraPosition), vP), hazeAmt(vP)), 1.0);
  }`, { side: THREE.DoubleSide, uniforms: { tAt: { value: tAt }, ...BEAMU } });
}
