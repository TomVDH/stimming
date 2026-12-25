// Volcano clouds: one raymarched pass for the cloud sea, the collar and the cap.
// After Railgun's cloud pass (railgun/src/clouds/pass.ts, layer.glsl): a half-size march, then a composite with true depth.
// The vent, the flash, the bolts and the hot bombs light the clouds from inside and below.
import * as THREE from 'three';
import { EYE } from './terrain.js';
import { MAX_BOMB_LIGHTS } from './scene.js';
import { volTex } from '../shared/volnoise.js';
import { UMBRELLA_GLSL } from './umbrella.js';
import { SHOCK_GLSL, SLOPE_GLSL } from '../shared/explosion.js';
import { GROUND_GLSL, RINGS_GLSL } from './rings.js';
import { DUST_GLSL, SLIDE_GLSL } from './slide.js';
import { ASHCLOUD_GLSL } from './ashcloud.js';

// The cloud bodies, in metres.
// A collar round the summit, a cap on the twin, and a deck high overhead.
const SHAPE = /* glsl */`
precision highp sampler3D;
uniform sampler3D uVol;
uniform float uT;
${UMBRELLA_GLSL}
// How far the wind has carried the deck, in metres, and how far a storm has closed it, 0 to 1.
uniform vec2 uGo;
uniform float uShared, uDeckB, uClosed, uCollar, uBare;
const float VOL_LO = 850.0, VOL_HI = 5000.0;
// The summit collar's band of height.
const float COL_LO = 950.0, COL_HI = 1400.0;
const vec3 CAP = vec3(-8200.0, 2470.0, -7000.0);
// Extinction per metre at full density.
const float SIG = 0.011;
${RINGS_GLSL}${GROUND_GLSL}${DUST_GLSL}
float gSh = 0.0, gA = 1.0, gFb = 0.0, gAsh = 0.0;
// The cone's mean radius at height y, after profile() in land.js; it stands 70 m up on the plain.
float coneR(float y) {
  y -= 70.0;
  // The collar sits a little into the slope, so ribs and gullies break it.
  return (y > 1000.0 ? 150.0 + max(2050.0 - y, 0.0) / 0.74 : 1569.0 + log(1000.0 / max(y, 1.0)) / 0.00074) - 230.0;
}
// A layer of domes, after Railgun's heap layer: cover, cells, round crowns, a flat base.
// Returns the depth inside in km; A is the billow size.
float domes(vec2 w, float hk, float base, float cut, float tall, float scale, float seed, out float A) {
  vec2 a = mat2(0.825, -0.565, 0.565, 0.825) * w / (scale * 5.0), b = mat2(-0.32, -0.947, 0.947, -0.32) * w / (scale * 1.9);
  float cv = texture(uVol, vec3(a, seed)).r * 0.65 + texture(uVol, vec3(b, seed + 0.31)).r * 0.35;
  float c = smoothstep(cut - 0.1, cut + 0.14, cv);
  float cell = texture(uVol, vec3(w / scale, seed + 0.58)).b;
  float loc = clamp((cell - (1.0 - c) * 0.6) / max(c * 0.42, 0.05), 0.0, 1.0);
  float top = base - 0.06 + tall * (0.3 + 0.7 * c) * sqrt(1.0 - (1.0 - loc) * (1.0 - loc));
  A = (0.05 + 0.2 * loc) * tall * 2.0;
  return min(top - hk, (hk - base) * 1.5) - (1.0 - c) * 0.2;
}
float dens(vec3 p, float lod, bool fine) {
  vec2 w = (p.xz - uGo) / 1000.0;
  float hk = p.y / 1000.0;
  float sh = -9.0, A = 0.1, thin = 1.0, Ai;
  // The deck overhead: broken altocumulus, 3.9 to 4.7 km.
  // The shared deck replaces it when uShared is 1.
  if (hk > 3.7 && uShared < 0.5) { float s2 = domes(w * 0.8 + 3.1, hk, 3.9, 0.74 - 0.42 * uClosed, 0.55 + 0.45 * uClosed, 1.3, 0.47, Ai); if (s2 > sh) { sh = s2; A = Ai * 0.8; } }
  // The umbrella: the eruption's ash joins the deck and melts into it.
  gAsh = 0.0;
  if (hk > 3.2 && uShared < 0.5) {
    float u, ash, su = umbrella(p.xz, hk, u, ash);
    if (u > 0.01) {
      float near = clamp(0.5 + (su - sh) / 0.5, 0.0, 1.0);
      gAsh = ash * smoothstep(0.0, 0.5, near);
      A = mix(A, 0.12 + 0.24 * u, near);
      sh = mix(sh, su, near) + 0.25 * near * (1.0 - near);
    }
  }
  // The shock opens the deck and leaves rings in it.
  if (hk > 3.2 && uFronts[0].y > 0.0) sh += deckRings(p);
  // A giant column tears the deck open, uBare metres out.
  if (uBare > 0.0 && hk > 3.2) sh -= smoothstep(uBare + 1400.0, uBare - 900.0, length(p.xz)) * 0.9;
  // The collar: domes in a band round the summit, broken round the cone.
  // Ring coordinates tile a whole number of times round, so the noise has no seam.
  float r = length(p.xz), ang = atan(p.z, p.x) / 6.2832;
  float out1 = (r - coneR(p.y)) / 1000.0;
  if (out1 < 1.4 && hk > COL_LO / 1000.0 - 0.1 && hk < COL_HI / 1000.0 + 0.4) {
    float cv2 = texture(uVol, vec3(ang * 3.0 + uT * 0.00008, 0.31, 0.57)).r * 0.7 + texture(uVol, vec3(ang * 7.0, 0.62, 0.21)).r * 0.3;
    float cc = smoothstep(0.43, 0.65, cv2);
    float cell2 = texture(uVol, vec3(ang * 11.0, out1 / 1.1, 0.29)).b;
    float loc2 = clamp((cell2 - (1.0 - cc) * 0.6) / max(cc * 0.42, 0.05), 0.0, 1.0);
    float topc = COL_LO / 1000.0 + 0.06 + (0.1 + 0.26 * cc) * sqrt(1.0 - (1.0 - loc2) * (1.0 - loc2));
    float shc = min(min(topc - hk, (hk - COL_LO / 1000.0) * 1.5), (0.1 + 0.45 * cc * loc2 - out1) * 0.7);
    // uCollar 0 clears the summit cloud away.
    shc -= (1.0 - cc) * 0.25 + (1.0 - uCollar) * 0.6;
    if (shc > sh) { sh = shc; A = 0.08 + 0.18 * loc2; }
  }
  if (uMist.y > 0.0 && hk < 2.1) { float m = mistRing(p, hk); if (m > sh) { sh = m; A = 0.2; thin = 0.16; } }
  // The slide's dust.
  float boil = 0.0025;
  if (uBank.w > 0.0 && hk < 1.9) { float b = bank(p); if (b > sh) { sh = b; A = 0.34; gAsh = 0.4; boil = 0.016; } }
  // The cap: stacked lenses over the twin's summit.
  vec3 q = (p - CAP) / vec3(1350.0, 190.0, 1150.0);
  float shp = (1.0 - length(q)) * 0.16 - 0.025 * (0.5 + 0.5 * cos(q.y * 9.4));
  if (shp > sh) { sh = shp; A = 0.06; }
  gSh = sh; gA = A; gFb = sh - A;
  if (sh < -A * 0.55) return 0.0;
  // Billows rise slowly, so the tops boil.
  vec3 qb = vec3(w.x * 0.8 - w.y * 0.6, hk - uT * boil, w.x * 0.6 + w.y * 0.8);
  vec4 m = texture(uVol, qb / 1.1);
  float fb = sh + A * (m.r * 0.6 + m.b * 0.4 - 0.5);
  if (fine) fb += A * 0.4 * (texture(uVol, qb / 0.32 + 3.7).g - 0.5);
  gSh = sh; gA = A; gFb = fb;
  return thin * smoothstep(0.0, 0.035 * (1.0 + 1.5 * lod), fb);
}
`;

// The ash cloud on the ground stands in the broken mountain's passes alone.
const marchSrc = (plume, flows) => /* glsl */`
uniform vec4 uBombs[${MAX_BOMB_LIGHTS}];
uniform sampler2D tDist;
uniform mat4 uInv;
uniform vec3 uGlowD, uCSky, uCGlow;
uniform float uWound;
uniform float uDay;
uniform sampler2D uCdNow;
in vec2 vN;
layout(location = 1) out highp vec4 gDistOut;
// Optical depth toward a light, in growing steps.
float tapOD(vec3 p, vec3 L, float st, int n, float lod) {
  float od = 0.0;
  for (int j = 0; j < 4; j++) {
    if (j >= n) break;
    p += L * st;
    od += dens(p, lod + 1.0, false) * st;
    st *= 1.9;
  }
  return od;
}
// Henyey-Greenstein, as in Fire's smoke.
float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / pow(1.0 + g2 - 2.0 * g * c, 1.5) * 0.0796; }
${plume}${SHOCK_GLSL}${SLOPE_GLSL}${flows ? ASHCLOUD_GLSL : ''}
// Two layers joined front to back; ta gets the nearer distance.
vec4 join(vec4 a, inout float ta, vec4 b, float tb) {
  if (b.a <= 0.0) return a;
  vec4 o = ta < tb ? a + (1.0 - a.a) * b : b + (1.0 - b.a) * a;
  ta = min(ta, tb);
  return o;
}
void main() {
  vec4 w = uInv * vec4(vN, 1.0, 1.0);
  vec3 ro = cameraPosition, rd = normalize(w.xyz / w.w - ro);
  float tEnd = texture(tDist, vN * 0.5 + 0.5).r * 1000.0;
  // The ash cloud on the ground hides all that stands behind it.
  float ts = 1e9;
  vec4 sg = vec4(0.0);
${flows ? `  sg = sgMarch(ro, rd, tEnd, ts);
  if (sg.a < 0.002) { sg = vec4(0.0); ts = 1e9; } else sg.rgb = haze(sg.rgb / sg.a, ro + rd * ts) * sg.a;
  if (sg.a > 0.98) tEnd = min(tEnd, ts + 40.0);` : ''}
  // The volume's slab; the eye stands under it.
  float t0 = rd.y > 0.0 ? max(((uBank.w > 0.0 ? 120.0 : VOL_LO) - ro.y) / rd.y, 0.0) : 1e9, t1 = min(tEnd, 60000.0);
  if (rd.y > 0.0) t1 = min(t1, ((uShared < 0.5 ? VOL_HI : 2900.0) - ro.y) / rd.y);
  gDistOut = vec4(0.0);
  // The shock's dust on the slopes, in the sky's light and the fire's.
  float td = 1e9;
  vec4 du = vec4(0.0);
  if (uExFrontK.y > 0.0) {
    vec3 away = ro + rd * tEnd - uLight;
    vec3 lit = vec3(0.52, 0.42, 0.33) * (uCSky * 2.2 + uCGlow * 0.9 + FIRE * (uHeat * 0.9 + uFlash * 3.0) * 4.0e6 / (dot(away, away) + 4.0e6));
    du = exDustOver(ro, rd, tEnd, lit, td);
    if (du.a < 0.002) { du = vec4(0.0); td = 1e9; } else du.rgb = haze(du.rgb / du.a, ro + rd * td) * du.a;
  }
  if (t1 <= t0) { du = join(du, td, sg, ts); gl_FragColor = du; if (du.a > 0.0) gDistOut = vec4(td / 1000.0, 0.0, 0.0, 1.0); return; }
  const int N = 96;
  float ds = 120.0;
  float grow = clamp(pow(max((t1 - t0) / (ds * float(N)), 1.0), 1.6 / float(N)), 1.0, 1.2);
  float t = t0 + ds * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  vec3 col = vec3(0.0);
  float T = 1.0, tHit = -1.0, shV = -1.0;
  bool inside = false;
  float was = ds;
  // Light that bounces inside a cloud comes back to the eye when the sun stands behind it.
  float toG = dot(rd, uGlowD), phG = hg(toG, 0.45) * 12.566 + uDay * 1.65 * smoothstep(0.45, -0.7, toG);
  for (int i = 0; i < N; i++) {
    if (t > t1) break;
    vec3 p = ro + rd * t;
    float lod = clamp(log2(t / 5000.0 + 1.0), 0.0, 4.0);
    float dn = dens(p, lod, lod < 2.0);
    if (dn > 0.002 && !inside) {
      // On entry, bisect back to the surface, so the silhouette is exact.
      float a0 = max(t - was, t0), b0 = t;
      for (int k = 0; k < 5; k++) {
        float m = 0.5 * (a0 + b0);
        if (dens(ro + rd * m, lod, lod < 2.0) > 0.002) b0 = m; else a0 = m;
      }
      t = b0; p = ro + rd * t;
      dn = dens(p, lod, lod < 2.0);
    }
    inside = dn > 0.002;
    float dSh = gSh, dA = gA, dFb = gFb, dAsh = gAsh;
    if (!inside) {
      // Far from any cloud, skip ahead.
      float gap = -dSh - dA * 0.6;
      was = gap > 0.0 ? clamp(gap * 700.0, ds, 700.0) : ds;
      t += was;
      ds *= grow;
      continue;
    }
    if (tHit < 0.0) tHit = t;
    float powder = 1.0 - exp(-SIG * dn * 500.0);
    float crease = clamp(0.7 - 1.4 * dSh / max(dA, 0.05), 0.15, 1.2);
    float open = exp(-3.0 * max(dFb, 0.0)) * crease;
    // Sky light from above; the tops catch it, the undersides stay dark.
    float up = clamp((p.y - 900.0) / 3000.0, 0.0, 1.0);
    vec3 Lc = uCSky * (0.25 + 0.75 * up) * (0.3 + 0.9 * open);
    // The sun, or its glow from under the horizon, through the cloud.
    float od = tapOD(p, uGlowD, 120.0, 2, lod);
    float Tl = max(exp(-SIG * od), 0.5 * exp(-SIG * od * 0.2));
    Lc += uCGlow * Tl * phG * mix(1.0, powder, 0.5) * (0.4 + 0.6 * up);
    // The vent: one shade tap per ray, at its first cloud.
    vec3 Lv = uLight - p;
    float dv2 = dot(Lv, Lv);
    vec3 Ld = Lv * inversesqrt(dv2);
    if (shV < 0.0) shV = exp(-SIG * tapOD(p, Ld, 150.0, 3, lod) * 0.8);
    float back = pow(max(dot(rd, Ld), 0.0), 4.0);
    float thin = 1.0 - powder;
    float rf = 1.6e6 / (dv2 + 1.6e6), rfF = 4.5e6 / (dv2 + 4.5e6);
    float vent = uHeat * 0.5 * rf + uFlash * 2.2 * rfF;
    Lc += FIRE * vent * ((0.06 + 0.94 * shV) * (0.3 + 0.7 * powder) + 0.6 * thin * back);
    // A strained mountain lights the clouds red from below, far out.
    if (uWound > 0.003) Lc += vec3(1.0, 0.07, 0.022) * uWound * 0.5 * 2.2e7 / (dv2 + 2.2e7) * (0.6 + 0.4 * shV) * (0.25 + 0.9 * open);
    // A bolt lights the cloud round it, with no shadow.
    vec3 bq = uBoltPos - p;
    float bd2 = dot(bq, bq);
    Lc += BOLT * uBolt * (1.8 * exp(-bd2 / 1.4e6) + 0.5 * exp(-sqrt(bd2) / 2600.0)) * (0.4 + 0.6 * dn);
    // Hot bombs in the cloud light it from within.
    for (int j = 0; j < ${MAX_BOMB_LIGHTS}; j++) {
      vec4 bb = uBombs[j];
      if (bb.w <= 0.0) continue;
      vec3 q3 = bb.xyz - p;
      Lc += FIRE * bb.w * 0.9 / (1.0 + dot(q3, q3) / 22000.0);
    }
    // Fresh ash is darker than cloud.
    Lc *= mix(vec3(1.0), vec3(0.32, 0.26, 0.24), dAsh);
    float di = clamp(ds, 50.0, 40.0 + t * 0.008);
    float a = 1.0 - exp(-SIG * dn * di);
    col += T * Lc * a;
    T *= 1.0 - a;
    if (T < 0.02) break;
    t += di;
  }
  // Two segments, the clouds and the plume, joined front to back by distance.
  float al = 1.0 - T;
  vec4 cl = vec4(0.0);
  float tc = 1e9;
  if (al >= 0.002) { cl = vec4(haze(col / al, ro + rd * tHit) * al, al); tc = tHit; }
  if (du.a > 0.0) { cl = td < tc ? du + (1.0 - du.a) * cl : cl + (1.0 - cl.a) * du; tc = min(tc, td); }
  cl = join(cl, tc, sg, ts);
  float tp;
  vec4 pm = exMarch(ro, rd, tEnd, tp);
  // The plume takes the same air: it fades toward the horizon colour.
  float fh = 1.0 - exp(-tp * hazeK());
  vec4 pl = vec4(mix(pm.rgb, fogColour(rd) * pm.a, fh), pm.a);
  // The shared deck hides the column above its base.
  if (uShared > 0.5) {
    float over = mix(1.0, textureLod(uCdNow, vN * 0.5 + 0.5, 0.0).a, smoothstep(uDeckB - 150.0, uDeckB + 250.0, ro.y + rd.y * tp));
    pl *= over; pm *= over;
  }
  bool lit = pm.a > 0.002 || max(pm.r, max(pm.g, pm.b)) > 0.0005;
  vec4 o = tp < tc ? pl + (1.0 - pl.a) * cl : cl + (1.0 - cl.a) * pl;
  float dep = !lit ? tc : (tc > 1e8 ? tp : (tp < tc ? (pl.a > 0.3 ? tp : tc) : (cl.a > 0.3 ? tc : tp)));
  if (dep > 1e8) { gl_FragColor = vec4(0.0); return; }
  gl_FragColor = o;
  gDistOut = vec4(dep / 1000.0, 0.0, 0.0, 1.0);
}
`;
export function makeClouds(renderer, scene, U, terrainMesh, bombs, HAZE, plume, rings) {
  // Volume noise: R holds billows, G fine Worley for erosion, B cells.
  const vol = volTex(THREE, renderer, 96);
  // The terrain's distance from the eye, in km, at the march's size.
  const distRT = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType });
  distRT.texture.minFilter = distRT.texture.magFilter = THREE.NearestFilter;
  const distScene = new THREE.Scene();
  const distMat = new THREE.ShaderMaterial({
    uniforms: { uBroken: U.uBroken, uWay: U.uWay, uSlide: U.uSlide, uCut: terrainMesh.material.uniforms.uCut, uGrid: terrainMesh.material.uniforms.uGrid },
    vertexShader: /* glsl */`attribute float aFall; uniform float uBroken; uniform sampler2D uCut; uniform vec4 uGrid; ${SLIDE_GLSL} varying vec3 vW; void main() { float rest; vW = position; vW.y += slideBy(position, aFall, rest); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: /* glsl */`varying vec3 vW; void main() { gl_FragColor = vec4(length(vW - cameraPosition) / 1000.0, 0.0, 0.0, 1.0); }`,
  });
  distScene.add(new THREE.Mesh(terrainMesh.geometry, distMat));
  distScene.children[0].frustumCulled = false;
  // Two targets: light with cover in alpha, and the first cloud's distance in km.
  const rt = new THREE.WebGLRenderTarget(2, 2, { count: 2, type: THREE.HalfFloatType, depthBuffer: false });
  rt.textures[1].minFilter = rt.textures[1].magFilter = THREE.NearestFilter;
  const CU = {
    uVol: { value: vol }, uT: { value: 0 }, uGo: { value: new THREE.Vector2() }, uClosed: { value: 0 }, uCollar: { value: 1 }, uBare: { value: 0 }, uBank: { value: new THREE.Vector4() },
    tDist: { value: distRT.texture }, uInv: { value: new THREE.Matrix4() }, uBombs: { value: bombs },
  };
  const passFor = (plume, flows) => new THREE.ShaderMaterial({
    uniforms: { ...U, ...CU, ...plume.MU, ...rings.U, ...flows?.uniforms }, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */`out vec2 vN; void main() { vN = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
    fragmentShader: `${SHAPE}\n${HAZE}\n${marchSrc(plume.glsl, !!flows)}`,
  });
  const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const passScene = new THREE.Scene();
  const made = new Map([[plume, passFor(plume)]]), passMat = made.get(plume);
  const passMesh = new THREE.Mesh(tri, passMat);
  passMesh.frustumCulled = false;
  passScene.add(passMesh);

  // The composite: the light over the scene, at each cloud's own depth.
  const COMP = { tCol: { value: rt.textures[0] }, tDep: { value: rt.textures[1] }, uInv: CU.uInv, uVPc: { value: new THREE.Matrix4() } };
  const fs = depthOnly => /* glsl */`uniform sampler2D tCol, tDep; uniform mat4 uInv, uVPc; varying vec2 vUv;
  void main() {
    // A small tent filter softens the march's grain at half size.
    vec2 px = 1.0 / vec2(textureSize(tCol, 0));
    vec4 c0 = texture2D(tCol, vUv);
    vec4 c = (texture2D(tCol, vUv + vec2(px.x, 0.0)) + texture2D(tCol, vUv - vec2(px.x, 0.0)) + texture2D(tCol, vUv + vec2(0.0, px.y)) + texture2D(tCol, vUv - vec2(0.0, px.y))) * 0.25;
    c = c0 * 0.4 + c * 0.6;
    if (${depthOnly ? 'c.a < 0.5' : 'c.a < 0.004 && max(c.r, max(c.g, c.b)) < 0.0005'}) discard;
    // The farthest of five taps keeps an empty edge texel from pulling depth to the eye.
    float dep = max(texture2D(tDep, vUv).r, max(max(texture2D(tDep, vUv + vec2(px.x, 0.0)).r, texture2D(tDep, vUv - vec2(px.x, 0.0)).r), max(texture2D(tDep, vUv + vec2(0.0, px.y)).r, texture2D(tDep, vUv - vec2(0.0, px.y)).r)));
    if (dep <= 0.0) discard;
    vec4 w = uInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
    vec3 rd = normalize(w.xyz / w.w - cameraPosition);
    vec4 cp = uVPc * vec4(cameraPosition + rd * dep * 1000.0, 1.0);
    gl_FragDepth = clamp(cp.z / cp.w * 0.5 + 0.5, 0.0, 1.0);
    gl_FragColor = c;
  }`;
  const vs = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const comp = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: COMP, vertexShader: vs, fragmentShader: fs(false),
    transparent: true, depthWrite: false, depthTest: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  }));
  const compDepth = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: COMP, vertexShader: vs, fragmentShader: fs(true),
    transparent: true, colorWrite: false, depthWrite: true, depthTest: true,
  }));
  for (const [m, o] of [[comp, 1.5], [compDepth, 1.501]]) { m.frustumCulled = false; m.renderOrder = o; scene.add(m); }

  const vp = new THREE.Matrix4(), clear = new THREE.Color();
  let res = 0.5;
  // Runs once a frame, before the composer.
  function draw(camera, wx) {
    const w = Math.max(1, Math.round(renderer.domElement.width * res)), h = Math.max(1, Math.round(renderer.domElement.height * res));
    if (rt.width !== w || rt.height !== h) { rt.setSize(w, h); distRT.setSize(w, h); }
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    CU.uInv.value.copy(vp).invert();
    COMP.uVPc.value.copy(vp);
    CU.uT.value = wx.time;
    CU.uGo.value.set(wx.travel.low.x, wx.travel.low.z);
    CU.uClosed.value = wx.air.closed;
    const ca = renderer.getClearAlpha();
    renderer.getClearColor(clear);
    renderer.setClearColor(new THREE.Color(1000, 0, 0), 1);
    renderer.setRenderTarget(distRT);
    renderer.clear();
    renderer.render(distScene, camera);
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(passScene, camera);
    renderer.setRenderTarget(null);
    renderer.setClearColor(clear, ca);
  }
  return {
    /** Builds the pass for another plume before it is needed. flows is the ash cloud on the ground. */
    async ready(p, camera, flows) {
      const m = passFor(p, flows), mesh = new THREE.Mesh(tri, m), scene2 = new THREE.Scene();
      mesh.frustumCulled = false; scene2.add(mesh);
      made.set(p, m);
      await renderer.compileAsync(scene2, camera);
    },
    /** Draws with this plume from now on. */
    use(p) { passMesh.material = made.get(p); },
    draw, setRes: r => { res = r; }, U: CU, passMat, distMat,
  };
}
