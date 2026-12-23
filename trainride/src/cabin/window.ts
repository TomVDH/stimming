// Load order: world/rain runs first.
import '../world/rain.ts';
import * as THREE from 'three';
import { TOY } from '../setup.ts';
import { GLASS_RAIN } from '../../../shared/glassrain.js';
import { NOISE, outRT } from '../world/base.ts';
import { OUTU } from '../world/land.ts';
import { PBRL } from '../sky/haze.ts';

/* ---------- inside: the window, its frame and the glass ---------- */
export const scene = new THREE.Scene();
export const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
// The window's depths and widths, shared by the shader and the click test.
const slim = TOY === 'trainride';
export const WIN = { REVEAL: slim ? 0.102 : 0.13, ZF: 0.7, FB: slim ? 0.029 : 0.04, BAR: slim ? 0.01 : 0.015 };
export const W = {
  tOut: { value: outRT.texture },
  // The hopper's opening, eased: 0 shut, 1 tipped fully in.
  uHop: { value: 0 },
  uRes: { value: new THREE.Vector2(1, 1) },
  uTime: { value: 0 },
  uTan: { value: new THREE.Vector2(1, 1) },
  uYaw: { value: 0 },
  uEye: { value: new THREE.Vector3(0, 0, 1) },
  uC0: { value: new THREE.Vector2(0, 0.035) },
  uHalf: { value: new THREE.Vector2(0.6, 0.33) },
  uRad: { value: 0.08 },
  uRain: { value: 1 },
  // 1 takes the glass from the shared Simulated pane, in tWet.
  uSim: { value: 0 },
  tWet: { value: null as THREE.Texture | null },
  uFog: { value: 0 },
  uPatch: { value: 0 },
  uDay: { value: 0 },
  uReading: { value: 0 },
  uTable: { value: 0 },
  tRoom: { value: null as THREE.Texture | null },
  // Dev: 1 shows the outside render alone, for the top-down view.
  uTop: { value: 0 },
  uSpeed: { value: 0 },
  uRunM: { value: new THREE.Vector2(0, -1) },
  uFlow: { value: 0 },
  uLamp: { value: Array.from({ length: 3 }, () => new THREE.Vector3()) },
  tPid: { value: null as THREE.Texture | null },
  tStamp: { value: null as THREE.Texture | null },
  // The seat-number plate's lettering.
  tSeat: { value: null as THREE.Texture | null },
  // tBok is the outside, gathered into bokeh discs at half resolution.
  tBok: { value: null as THREE.Texture | null },
  uStnK: { value: 0 },
  // The light a passing train's saloon throws into our cabin.
  uOppL: { value: 0 },
  // uPost: the nearest posts in wall units, with the sun strength in z.
  uPost: { value: Array.from({ length: 3 }, () => new THREE.Vector3()) },
  uSunW: { value: new THREE.Vector3(-0.6, 0.36, -0.72).normalize() },
  // The sun's colour for the hour, shared with the outside.
  uSunTint: OUTU.uSunTint,
  // uPh is the stop line's half size on the wall.
  uPh: { value: new THREE.Vector2(0.42, 0.033) },
};
export const glass = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: W, depthTest: false, depthWrite: false,
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: /* glsl */`
  uniform sampler2D tOut;
  uniform vec2 uRes;
  uniform float uTime, uRad, uRain, uFog, uSpeed, uPatch, uDay, uHop, uReading, uTable;
  uniform vec2 uRunM;
  uniform float uFlow;
  uniform samplerCube tRoom;
  uniform float uTop;
  uniform vec2 uTan, uC0;
  uniform float uYaw;
  uniform vec3 uEye;
  uniform vec2 uHalf;
  uniform vec3 uLamp[3];
  uniform sampler2D tPid, tStamp, tBok, tSeat, tWet;
  uniform float uSim;
  uniform float uStnK, uOppL;
  uniform vec3 uPost[3], uSunW, uSunTint;
  uniform vec2 uPh;
  varying vec2 vUv;
  const vec3 STNC = vec3(0.84, 0.92, 1.0);
  // The cabin's night light: warm and low, so the eye adapts to the dark outside.
  // The baked cabin (the mirror image) uses the same level.
  const vec3 CABN = vec3(0.6, 0.49, 0.37);
  // The glass sits back in a reveal; a rubber seal holds it.
  // The carriage wall is 13 cm deep, so the sun's slant shows on the reveal.
  const float REVEAL = ${WIN.REVEAL}, SEAL = 0.004, BAR = ${WIN.BAR};
  // The frame: its face stands ZF of the reveal's depth back, a ring FB wide round the glass.
  const float ZF = ${WIN.ZF}, FB = ${WIN.FB};
  // The hopper's sash: rails TS wide round its glass; it tips in up to HOPA radians.
  const float TS = ${slim ? 0.012 : 0.018}, HOPA = 0.45;
  const bool slim = ${slim};
  // One ceiling wash and reading pool across the wall, lining and metal.
  vec3 cabinFill(vec2 at) {
    vec2 q = (at - uC0) / uHalf;
    vec2 book = (at - vec2(-0.08, -0.45)) * vec2(3.4, 5.0);
    float strip = exp(-3.8 * (q.y - 1.03) * (q.y - 1.03)) / (1.0 + 1.8 * q.x * q.x);
    return vec3(1.0, 0.72, 0.45) * (0.105 * strip * (1.0 - uDay) + 0.21 * uReading * exp(-dot(book, book)));
  }
  ${NOISE}
  ${PBRL}
  float sdRR(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  ${GLASS_RAIN}
  // Fine scratches on the pane, after Window seat. p is in pane units.
  // A scratch glints when it lies across the line to a bright source, so glints ring each source.
  vec3 scratches(vec2 p, float roomG, vec3 warm) {
    vec3 s = vec3(0.0);
    float fw = max(fwidth(p.x), 1e-6);
    // Every scratch catches the cabin light, or the daylight, a little.
    // Away from a light, scratches stay all but invisible.
    vec3 amb = (mix(warm * 0.02 * roomG, vec3(0.05), uDay) + STNC * uStnK * 0.03) * 0.25;
    for (int l = 0; l < 3; l++) {
      float cs = l == 0 ? 0.005 : l == 1 ? 0.009 : 0.019;
      vec2 g = p / cs + float(l) * 17.3;
      vec2 id = floor(g), f = fract(g) - 0.5;
      if (hash1(id + 3.1) > (l == 2 ? 0.1 : 0.3)) continue;
      float a = hash1(id) * 3.14159;
      vec2 t = vec2(cos(a), sin(a));
      float along = dot(f, t), across = dot(f, vec2(-t.y, t.x));
      // Long scratches bow a little.
      across += along * along * (hash1(id + 7.7) - 0.5) * 0.5;
      float w = fw / cs * (l == 2 ? 1.5 : 1.1);
      float line = smoothstep(w, 0.0, abs(across)) * smoothstep(0.5, 0.2, abs(along)) * (0.35 + 0.65 * hash1(id + 1.3));
      if (line <= 0.0) continue;
      s += amb * line * (l == 2 ? 0.55 : 0.3);
      // Each passing lamp glints along the scratches that lie across its line.
      for (int i = 0; i < 3; i++) {
        vec3 L = uLamp[i];
        if (L.z <= 0.0) continue;
        vec2 r = p - L.xy;
        float dist = length(r), al = dot(r / max(dist, 1e-4), t);
        s += vec3(1.0, 0.82, 0.6) * L.z * line * exp(-al * al * 90.0) * exp(-dist / 0.12) * 0.5;
      }
    }
    // Cleaning swirls: broken arcs round one centre, left by a cloth.
    vec2 sc = p - uC0 - vec2(0.05, -0.06);
    float rr = length(sc), ring = floor(rr / 0.005);
    float seg = floor((atan(sc.y, sc.x) + 3.14159) * 5.0 + hash1(vec2(ring, 2.0)) * 9.0);
    if (hash1(vec2(ring, seg)) < 0.16) {
      float arc = smoothstep(fw / 0.005 * 1.2, 0.0, abs(fract(rr / 0.005) - 0.5));
      s += amb * arc * 0.18 * smoothstep(0.22, 0.02, rr);
    }
    return s;
  }
  // Sun through our window: its strength at wall point x, cut by passing post shadows.
  // The sun's strength with thin cloud drifting over it, and no post shadows.
  // Bounced light uses this: a post's shadow falls only where the sun lands.
  float sunK() { return max(uPost[0].z, 0.0) * (0.8 + 0.2 * sin(uTime * 0.13) * sin(uTime * 0.071 + 1.0)); }
  float sunAt(float x) {
    float k = uPost[0].z;
    if (k <= 0.0) return 0.0;
    float s = 1.0;
    // Each post's shadow is a soft band, offset by the sun's slant.
    for (int i = 0; i < 3; i++) s *= 1.0 - 0.75 * exp(-pow((x - uPost[i].x + uSunW.x * 0.25) / 0.035, 2.0));
    // Thin cloud drifts over the sun now and then.
    return k * s * (0.8 + 0.2 * sin(uTime * 0.13) * sin(uTime * 0.071 + 1.0));
  }
  // Metres per wall unit: p is in units of the view's height at the wall.
  float wu() { return 2.0 * uTan.y; }
  // The screen point that looks out along direction D; the outside is far, so the head's place drops out.
  vec2 viewPx(vec3 D) {
    float cy = cos(uYaw), sy = sin(uYaw);
    vec3 d = vec3(cy * D.x - sy * D.z, D.y, sy * D.x + cy * D.z);
    return d.xy / max(-d.z, 0.05) / uTan * 0.5 + vec2(0.5, 0.5 + 0.5 * uTable);
  }
  // What a glossy face at P (metres) mirrors along R: the view through the opening, or the far reveal.
  // r spreads the image; T is the brush line.
  // Grooves tilt the face about T, so brushed metal smears the image across T.
  // an is the spread along T against across it: 1 for laminate, small for brushed metal.
  vec3 seeOut(vec3 P, vec3 R, float r, vec3 T, float an, vec3 lining) {
    float t = (-REVEAL - P.z) / min(R.z, -1e-3);
    float open = smoothstep(0.004, -0.004, sdRR((P.xy + R.xy * t) / wu() - uC0, uHalf, uRad));
    vec2 c = viewPx(R), a = viewPx(normalize(R + normalize(cross(T, R)) * r)) - c, b = viewPx(normalize(R + T * r * an)) - c;
    vec3 v = vec3(0.0);
    // Twelve taps on a rotated grid: a soft disc stretched across the brush.
    for (int i = 0; i < 12; i++) {
      float ang = float(i) * 2.3998, rad = sqrt((float(i) + 0.5) / 12.0);
      v += texture2D(tOut, clamp(c + (a * cos(ang) + b * sin(ang)) * rad, 0.001, 0.999)).rgb;
    }
    v *= 5.0 / 12.0;
    // The pane's green tint and its loss sit between the face and the view.
    return mix(lining, v * 0.2 * vec3(0.8, 0.84, 0.81), open);
  }
  // Random smudges on the pane, m in metres: ovals of many sizes and strengths, at any angle.
  // Two grids, palm size and fingertip size; about half the cells hold one.
  float blobs(vec2 m) {
    float s = 0.0;
    for (int o = 0; o < 2; o++) {
      vec2 c = m * (o == 0 ? 4.0 : 11.0), ci = floor(c);
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 n = ci + vec2(i, j) + float(o) * 17.3;
        if (hash1(n) > 0.5) continue;
        vec2 d = c - (ci + vec2(i, j) + 0.5 + (vec2(hash1(n + 3.1), hash1(n + 5.7)) - 0.5) * 0.8);
        float a = hash1(n + 1.3) * 6.283, ca = cos(a), sa = sin(a);
        d = vec2(ca * d.x - sa * d.y, sa * d.x + ca * d.y) * vec2(0.6 + 0.8 * hash1(n + 7.7), 1.0);
        s = max(s, smoothstep(1.0, 0.3, length(d) / (0.25 + 0.45 * hash1(n + 9.2))) * (0.3 + 0.7 * hash1(n + 2.2)));
      }
    }
    return s;
  }
  // Height of the wall's laminate: a fine orange peel, in metres.
  float peel(vec2 m) { return (gnoise(m * 260.0) + 0.5 * gnoise(m * 610.0 + 3.1)) * 0.00004; }
  // The hopper's outlines in window units, the window's centre at 0; below zero is inside.
  // The sash stands on the seam in the cross bar; its glass starts at the bar's top.
  float hYb() { return (uHalf.y - FB) * 0.6 - BAR; }
  float sdO(vec2 q) { return max(sdRR(q, uHalf - FB, max(uRad - FB, 0.01)), hYb() + 0.12 * BAR - q.y); }
  float sdI(vec2 q) { return max(sdRR(q, uHalf - FB - TS, max(uRad - FB - TS, 0.004)), hYb() + BAR - q.y); }
  // The main pane's glazing rail under the cross bar: the sash's profile, fixed in the frame.
  float sdOL(vec2 q) { return max(sdRR(q, uHalf - FB, max(uRad - FB, 0.01)), q.y - hYb() + BAR); }
  float sdIL(vec2 q) { return max(sdRR(q, uHalf - FB - TS, max(uRad - FB - TS, 0.004)), q.y - hYb() + BAR); }
  // Satin anodised metal at P (metres, z toward the cabin), facing N, brushed along T.
  // sun is the share of the sun that reaches the face.
  vec3 satin(vec3 P, vec3 N, vec3 T, float sun) {
    vec3 V = normalize(uEye - P), B = cross(N, T);
    // Fine grooves along T; finer than a pixel, they fade to their mean.
    vec2 gb = vec2(dot(P, T) * 6.0, dot(P, B) * 4000.0);
    float brush = (gnoise(gb) + 0.6 * gnoise(gb * vec2(0.5, 2.3) + 5.1)) * 0.6 * (1.0 - smoothstep(0.4, 1.0, fwidth(gb.y)));
    vec3 alb = vec3(0.64, 0.65, 0.67) * (0.95 + 0.05 * brush);
    float rough = clamp(0.46 + brush * 0.12, 0.1, 0.9), f0 = 0.35;
    // Night: the lamp above lights faces that look up. Day: soft cabin light, and the sun where it reaches.
    vec3 night = CABN * 0.1 * (0.78 + 0.22 * N.y);
    vec3 day = vec3(1.0, 0.97, 0.92) * 0.07 + uSunTint * vec3(1.0, 0.94, 0.86) * 2.6 * max(dot(N, uSunW), 0.0) * sun;
    vec3 col = alb * mix(night, day, uDay);
    // Toward the cabin it mirrors the room; toward the outside, the view.
    vec3 R = reflect(-V, N);
    vec3 view = seeOut(P, R, 1.1 * (1.0 + brush), T, 0.1, alb * mix(CABN * 0.08, vec3(0.06), uDay));
    view = mix(view * 0.5 + CABN * 0.012, view, uDay);
    vec3 env = mix(view, textureLod(tRoom, vec3(R.xy, -R.z), 4.5).rgb * 0.35, smoothstep(-0.1, 0.1, R.z));
    float Fe = envF(N, V, rough, f0);
    col = col * (1.0 - Fe * 0.3) + env * Fe * alb * 0.6 * (1.0 + brush * 1.1);
    col += uSunTint * vec3(1.0, 0.94, 0.86) * 2.6 * uDay * sun * ggxSpec(N, V, uSunW, rough, f0) * alb;
    // The night lamp above the window glints on faces that turn up to it.
    vec3 Ll = vec3(uC0.x * wu(), (uC0.y + uHalf.y) * wu() + 0.3, 0.4) - P;
    col += CABN * (1.0 - uDay) * 0.25 * ggxSpec(N, V, normalize(Ll), rough, f0) / (1.0 + dot(Ll, Ll) * 2.0) * alb;
    return col + alb * (STNC * uStnK * 0.25 + vec3(1.0, 0.86, 0.68) * uOppL * 0.2);
  }
  // A point in the hopper sash's frame (metres), put back where it sits when shut, in window units.
  vec2 sashQ(vec3 a) { return vec2(a.x / wu() - uC0.x, hYb() + 0.12 * BAR + a.y / wu()); }
  void main() {
    vec2 px = gl_FragCoord.xy / uRes;
    if (uTop > 0.5) { gl_FragColor = vec4(texture2D(tOut, px).rgb, 1.0); return; }
    float asp = uRes.x / uRes.y;
    // The head leans inside the cabin; the window stays fixed in the wall.
    // Each pixel's ray meets the wall plane; p is the point it hits.
    // uEye holds the head offset and its distance to the wall.
    vec3 dir = vec3((px * 2.0 - 1.0) * uTan, -1.0);
    dir.y -= uTable * uTan.y;
    float cy = cos(uYaw), sy = sin(uYaw);
    dir = vec3(cy * dir.x + sy * dir.z, dir.y, -sy * dir.x + cy * dir.z);
    // p is where the ray meets the wall face; pg is where it meets the glass.
    float k0 = 1.0 / max(-dir.z, 0.05);
    vec2 p = (uEye.xy + dir.xy * uEye.z * k0) / (2.0 * uTan.y);
    vec2 pg = (uEye.xy + dir.xy * (uEye.z + REVEAL) * k0) / (2.0 * uTan.y);
    float dW = sdRR(p - uC0, uHalf, uRad);
    // pf is where the ray meets the frame's face; the glass sits inside the frame's inner edge.
    vec2 pf = (uEye.xy + dir.xy * (uEye.z + REVEAL * ZF) * k0) / (2.0 * uTan.y), qf = pf - uC0;
    vec2 H2 = uHalf - FB;
    float R2 = max(uRad - FB, 0.01), d1f = sdRR(qf, uHalf, uRad), d2f = sdRR(qf, H2, R2);
    vec2 q = pg - uC0;
    float d = sdRR(q, H2, R2);
    // The cross bar leaves the top fifth of the glass to the hopper; dg is the distance to any edge.
    float yb = H2.y * 0.6 - BAR;
    float dg = max(d, BAR + 0.0015 - abs(q.y - yb));
    /* ---- the hopper: a sash hung on the seam; its top tips in toward the cabin ---- */
    // Its frame: x across, v up from the hinge, w back from its face, in metres.
    // eV and eW are those axes in the world, where z points to the cabin.
    float th = uHop * HOPA, cT = cos(th), sT = sin(th), wm = wu();
    float yH = yb + 0.12 * BAR, yP = yb + BAR, dS = REVEAL * (1.0 - ZF);
    vec3 hO = vec3(0.0, (uC0.y + yH) * wm, -REVEAL * ZF), eV = vec3(0.0, cT, sT), eW = vec3(0.0, sT, -cT);
    vec3 rel = uEye - hO, Lo = vec3(rel.x, dot(rel, eV), dot(rel, eW)), Ld = vec3(dir.x, dot(dir, eV), dot(dir, eW));
    // sk names the part the ray meets: 0 none, 1 a rail's face, 2 a rail's inner side,
    // 3 the glass, 4 the top end, 5 the bottom rail's face, which the cross bar draws.
    int sk = 0;
    vec3 sL = vec3(0.0);
    vec2 sq = vec2(0.0), sn = vec2(0.0, 1.0);
    float sf = 0.0, e0 = 0.0015;
    // The sash lies between the wall face and the glass, never below the seam.
    if (max(p.y - uC0.y, q.y) > yH - 0.01) {
      vec3 a0 = Lo + Ld * (-Lo.z / Ld.z), a1 = Lo + Ld * ((dS - Lo.z) / Ld.z);
      vec2 q0 = sashQ(a0), q1 = sashQ(a1);
      if (sdO(q0) < 0.0) {
        if (q0.y < yP) { sk = 5; sL = a0; sq = q0; }
        else if (sdI(q0) >= 0.0) { sk = 1; sL = a0; sq = q0; }
        else if (sdI(q1) < 0.0) { sk = 3; sL = a1; sq = q1; }
        else {
          // The ray leaves the glass's edge before the glass: it meets a rail's inner side.
          float ta = 0.0, tb = 1.0;
          for (int i = 0; i < 7; i++) { float m = 0.5 * (ta + tb); if (sdI(sashQ(mix(a0, a1, m))) < 0.0) ta = m; else tb = m; }
          sk = 2; sf = 0.5 * (ta + tb); sL = mix(a0, a1, sf); sq = sashQ(sL);
          sn = -normalize(vec2(sdI(sq + vec2(e0, 0.0)) - sdI(sq - vec2(e0, 0.0)), sdI(sq + vec2(0.0, e0)) - sdI(sq - vec2(0.0, e0))) + 1e-6);
        }
      } else if (q0.y > yP && sdO(q1) < 0.0) {
        // Tipped in, the sash shows its top end over the frame's lip.
        float ta = 0.0, tb = 1.0;
        for (int i = 0; i < 7; i++) { float m = 0.5 * (ta + tb); if (sdO(sashQ(mix(a0, a1, m))) < 0.0) tb = m; else ta = m; }
        sk = 4; sf = 0.5 * (ta + tb); sL = mix(a0, a1, sf); sq = sashQ(sL);
        sn = normalize(vec2(sdO(sq + vec2(e0, 0.0)) - sdO(sq - vec2(e0, 0.0)), sdO(sq + vec2(0.0, e0)) - sdO(sq - vec2(0.0, e0))) + 1e-6);
      }
    }
    // The main pane under the bar: the same rails, fixed, so both panes' edges line up.
    // low marks a hit on it; hV and hW are the axes of whichever part was hit.
    bool low = false;
    vec3 hV = eV, hW = eW;
    if (sk == 0 && min(qf.y, q.y) < yb - BAR + 0.01) {
      vec3 Lf = vec3(rel.x, rel.y, -rel.z), Df = vec3(dir.x, dir.y, -dir.z);
      vec3 a0 = Lf + Df * (-Lf.z / Df.z), a1 = Lf + Df * ((dS - Lf.z) / Df.z);
      vec2 q0 = sashQ(a0), q1 = sashQ(a1);
      if (sdOL(q0) < 0.0) {
        low = true; hV = vec3(0.0, 1.0, 0.0); hW = vec3(0.0, 0.0, -1.0);
        if (sdIL(q0) >= 0.0) { sk = 1; sL = a0; sq = q0; }
        else if (sdIL(q1) < 0.0) { sk = 3; sL = a1; sq = q1; }
        else {
          // Its rails' inner sides; the cross bar's underside is the top one.
          float ta = 0.0, tb = 1.0;
          for (int i = 0; i < 7; i++) { float m = 0.5 * (ta + tb); if (sdIL(sashQ(mix(a0, a1, m))) < 0.0) ta = m; else tb = m; }
          sk = 2; sf = 0.5 * (ta + tb); sL = mix(a0, a1, sf); sq = sashQ(sL);
          sn = -normalize(vec2(sdIL(sq + vec2(e0, 0.0)) - sdIL(sq - vec2(e0, 0.0)), sdIL(sq + vec2(0.0, e0)) - sdIL(sq - vec2(0.0, e0))) + 1e-6);
        }
      }
    }
    // The hit in the world, in metres.
    vec3 sP = hO + vec3(sL.x, 0.0, 0.0) + hV * sL.y + hW * sL.z;
    // The glass the ray meets: the main pane, or the hopper's, which tips with its sash.
    vec2 gq = q, gH = H2;
    float gd = d, gdg = dg, gR = R2;
    vec3 gG = vec3(pg * wm, -0.99);
    if (sk == 3) { gq = sq; gH = H2 - TS; gR = max(R2 - TS, 0.004); gd = low ? sdIL(sq) : sdI(sq); gdg = gd; gG = vec3(sP.xy, -0.99 + sP.z + REVEAL); }
    float e = 0.0015;
    vec2 g = normalize(vec2(sdRR(q + vec2(e, 0.0), H2, R2) - sdRR(q - vec2(e, 0.0), H2, R2), sdRR(q + vec2(0.0, e), H2, R2) - sdRR(q - vec2(0.0, e), H2, R2)) + 1e-6);
    // The carriage glow: a warm source above and behind the viewer.
    vec3 warm = mix(vec3(0.6, 0.5, 0.41), vec3(1.0, 0.88, 0.76), uDay);
    float roomG = 0.35 + 0.65 * smoothstep(-0.6, 0.6, p.y + 0.3 * p.x);
    vec3 col;
    // A roller-blind cassette spans the top of the opening; its pull tab hangs in the middle.
    vec2 cr = vec2(p.x - uC0.x, uC0.y + uHalf.y - p.y);
    bool cas = false;
    bool tab = false && abs(cr.x) < 0.026 && cr.y >= 0.034 && cr.y < 0.052 && length(max(abs(vec2(cr.x, cr.y - 0.043)) - vec2(0.018, 0.001), 0.0)) < 0.008;
    if (cas || tab) {
      float v = cr.y / 0.034;
      // Brushed aluminium: a lit shoulder up top, a curved lip and a dark slot below.
      vec3 alb = vec3(0.52, 0.53, 0.55) * (0.94 + 0.06 * vnoise(vec2(p.x * 900.0, v * 3.0)));
      float face = 0.55 + 0.45 * (1.0 - smoothstep(0.55, 1.0, v)) + 0.6 * exp(-pow((v - 0.22) / 0.07, 2.0));
      col = alb * mix(warm * 0.06, vec3(0.32), uDay) * face;
      col *= 1.0 - 0.8 * smoothstep(0.1, 0.0, v) - 0.85 * smoothstep(0.88, 0.97, v);
      col += alb * STNC * uStnK * 0.3 * smoothstep(0.4, 0.9, v);
      for (int i = 0; i < 3; i++) col += vec3(1.0, 0.82, 0.6) * uLamp[i].z * 0.25 * smoothstep(0.4, 0.9, v) * exp(-abs(uLamp[i].x - p.x) * 6.0);
      if (tab) {
        // The tab: dark plastic with a lit top edge.
        float tv = (cr.y - 0.034) / 0.018;
        col = mix(vec3(0.01), vec3(0.05), uDay) + mix(warm * 0.02, vec3(0.08), uDay) * smoothstep(0.4, 0.0, tv) + STNC * uStnK * 0.02;
      }
    } else if (sk == 1 || sk == 2 || sk == 4) {
      /* ---- the hopper's sash: satin rails round its glass ---- */
      // A rail's face looks to the cabin; a side or the top end faces out of the outline.
      vec3 N = sk == 1 ? -hW : vec3(sn.x, 0.0, 0.0) + hV * sn.y;
      vec2 gr = low ? normalize(vec2(sdOL(sq + vec2(e0, 0.0)) - sdOL(sq - vec2(e0, 0.0)), sdOL(sq + vec2(0.0, e0)) - sdOL(sq - vec2(0.0, e0))) + 1e-6)
                    : normalize(vec2(sdO(sq + vec2(e0, 0.0)) - sdO(sq - vec2(e0, 0.0)), sdO(sq + vec2(0.0, e0)) - sdO(sq - vec2(0.0, e0))) + 1e-6);
      vec2 tl = sk == 1 ? vec2(-gr.y, gr.x) : vec2(-sn.y, sn.x);
      // The brush runs along each rail.
      vec3 T = vec3(tl.x, 0.0, 0.0) + hV * tl.y;
      // The sun reaches a rail's inner side through the glass, and the top end over the frame's lip.
      float sun = sk == 4 ? sunAt(sP.x / wm) : 0.0;
      if (sk == 2) {
        vec3 Sl = vec3(uSunW.x, dot(uSunW, hV), dot(uSunW, hW));
        vec2 sg = sashQ(sL + Sl * (dS - sL.z) / max(Sl.z, 0.01));
        if (Sl.z > 0.01) sun = smoothstep(0.002, -0.002, low ? sdIL(sg) : sdI(sg)) * sunAt(sP.x / wm);
      }
      col = satin(sP, N, T, sun);
      if (slim) col = col * 0.65 + 0.22 * cabinFill(sP.xy / wm);
      if (sk == 1) {
        // u runs across the rail: 0 at its seam with the frame, 1 where it turns to its glass.
        float u = clamp(-(low ? sdOL(sq) : sdO(sq)) / TS, 0.0, 1.0);
        col *= 1.0 - 0.6 * smoothstep(0.18, 0.0, u);
        col += vec3(0.64, 0.65, 0.67) * mix(CABN * 0.06, vec3(0.16), uDay) * smoothstep(0.8, 1.0, u);
      } else if (sk == 2) {
        // The side dims toward the glass and meets it at a hairline seal.
        col *= (1.0 - 0.25 * sf) * (1.0 - 0.7 * smoothstep(0.9, 1.0, sf));
      } else {
        // The top end catches a lit edge where it turns from the rail's face.
        col += vec3(0.64, 0.65, 0.67) * mix(CABN * 0.08, vec3(0.18), uDay) * smoothstep(0.15, 0.0, sf);
      }
      for (int i = 0; i < 3; i++) col += vec3(1.0, 0.82, 0.6) * uLamp[i].z * 0.2 * exp(-length(uLamp[i].xy - (sq + uC0)) * 8.0);
    } else if (sk == 3 && gd > -SEAL) {
      /* ---- the rubber seal round the hopper's glass ---- */
      float r = 1.0 - abs(gd / SEAL * 2.0 + 1.0);
      col = mix(vec3(0.014), vec3(0.04), uDay) + mix(warm * 0.02 * roomG, vec3(0.06), uDay) * r * r;
    } else if (sk == 0 && dW < 0.0 && d1f < 0.0 && d2f >= 0.0) {
      /* ---- the frame's face: a brushed ring round the glass, toward the cabin ---- */
      // u runs across the ring: 0 where the lining meets it, 1 at its inner lip.
      float u = clamp(-d1f / FB, 0.0, 1.0);
      vec2 gf = normalize(vec2(sdRR(qf + vec2(e, 0.0), uHalf, uRad) - sdRR(qf - vec2(e, 0.0), uHalf, uRad), sdRR(qf + vec2(0.0, e), uHalf, uRad) - sdRR(qf - vec2(0.0, e), uHalf, uRad)) + 1e-6);
      // Brushed along the ring.
      vec3 alb = vec3(0.64, 0.65, 0.67) * (0.95 + 0.05 * vnoise(vec2(dot(qf, vec2(-gf.y, gf.x)) * 700.0, u * 3.0)));
      // Night: the lamp above lights the ring's top most. Day: soft cabin light; the view lights its inner lip.
      vec3 night = CABN * 0.11 * (0.7 + 0.3 * smoothstep(-1.0, 1.0, qf.y / uHalf.y));
      vec3 day = vec3(1.0, 0.97, 0.92) * 0.09 + vec3(0.95, 0.97, 1.0) * 0.12 * smoothstep(0.7, 1.0, u);
      col = alb * mix(night, day, uDay);
      // The face mirrors the cabin softly.
      vec3 Vf = normalize(dir), Nf = vec3(0.0, 0.0, 1.0), Rf = reflect(Vf, Nf);
      col += textureLod(tRoom, vec3(Rf.xy, -Rf.z), 4.5).rgb * alb * envF(Nf, -Vf, 0.4, 0.7) * 0.35;
      if (slim) col = col * 0.66 + alb * cabinFill(pf) * 0.5;
      // A dark joint at the lining; a lit lip where the ring turns back to the glass.
      col *= 1.0 - 0.5 * smoothstep(0.12, 0.0, u);
      col += alb * mix(CABN * 0.06, vec3(0.16), uDay) * smoothstep(0.82, 1.0, u);
      col += alb * STNC * uStnK * 0.25;
      for (int i = 0; i < 3; i++) col += vec3(1.0, 0.82, 0.6) * uLamp[i].z * 0.2 * exp(-length(uLamp[i].xy - pf) * 8.0);
      // The hopper's latch, on the ring's top in the middle: a pull handle on a plate, in metres.
      // The grip stands 1.5 cm proud of the face, so it shifts against the ring as the head moves.
      {
        vec2 lc = vec2(uC0.x, uC0.y + uHalf.y - FB * 0.5) * wm, lp = pf * wm - lc;
        vec2 lh = uEye.xy + dir.xy * (uEye.z + REVEAL * ZF - 0.015) * k0 - lc;
        float fwl = max(fwidth(lp.x), 1e-6);
        float dPl = sdRR(lp, vec2(0.038, 0.0095), 0.004), dGr = sdRR(lh - vec2(0.0, -0.001), vec2(0.03, 0.0045), 0.0045);
        if (dPl < fwl) {
          // The plate: the ring's own satin, a shade darker.
          // Raised a little: its top edge lit, its bottom edge in shade.
          float ed = smoothstep(-0.0015, 0.0, dPl) * clamp(lp.y / 0.0095, -1.0, 1.0);
          vec3 pc = col * 0.92 * (1.0 + 0.5 * ed);
          col = mix(col, pc, smoothstep(fwl, -fwl, dPl));
        }
        // The lamp above throws the grip's soft shadow a little below it.
        col *= 1.0 - 0.35 * smoothstep(0.004, -0.003, sdRR(lp - vec2(0.0, -0.007), vec2(0.03, 0.0045), 0.0045));
        if (dGr < fwl) {
          // The grip: a round bar, lit along its top.
          float v = clamp((lh.y + 0.001) / 0.0045, -1.0, 1.0);
          vec3 gc = satin(vec3(lc + lh, -REVEAL * ZF + 0.015), normalize(vec3(0.0, v, sqrt(1.0 - v * v) + 0.15)), vec3(1.0, 0.0, 0.0), 0.0) * 1.7;
          // A bright line along its top; its underside turns from the light.
          gc += vec3(0.95, 0.94, 0.9) * mix(0.05, 0.2, uDay) * smoothstep(0.25, 0.85, v) * (1.0 - smoothstep(0.85, 1.0, v));
          gc *= 0.55 + 0.45 * smoothstep(-1.0, 0.1, v);
          col = mix(col, gc, smoothstep(fwl, -fwl, dGr));
        }
      }
    } else if (sk == 5 || (sk == 0 && dW < 0.0 && d2f < 0.0 && abs(qf.y - yb) < BAR && qf.y < yH)) {
      /* ---- cross bar between the hopper and the main pane ---- */
      // The transom, and the hopper's sash resting on it, in the frame's satin finish.
      // Hairline seals each side; a seam a little above the middle splits sash from transom.
      // By day it stands against the bright view, dark but for a sunlit top edge.
      // At night the cabin lamp above lights its top face.
      // Its face stands flush with the frame's.
      // Above the seam the bar is the hopper's bottom rail, and tips with it.
      float by = ((sk == 5 ? sq.y : qf.y) - yb) / BAR;
      float edge = smoothstep(1.0, 1.0 + SEAL / BAR, abs(by));
      vec3 alb = vec3(0.62, 0.63, 0.65) * (0.96 + 0.04 * vnoise(vec2(qf.x * 500.0, by)));
      vec3 nightB = CABN * 0.1 * (0.55 + 0.45 * smoothstep(-1.0, 1.0, by));
      // Backlit: the bright view sits behind it, so its cabin face is in its own shadow.
      // Light wraps round its top and bottom edges from the glass; the sun lights the top lip.
      float wrapE = smoothstep(0.55, 0.98, abs(by));
      vec3 viewL = texture2D(tOut, px + vec2(0.0, BAR * 2.5 * sign(by) / uEye.z)).rgb;
      vec3 dayB = vec3(1.0, 0.97, 0.92) * 0.035 + viewL * 0.45 * wrapE + uSunTint * vec3(1.0, 0.94, 0.86) * 1.2 * smoothstep(0.6, 0.97, by) * max(uSunW.y, 0.0) * sunAt(pg.x);
      col = alb * mix(nightB, dayB, uDay);
      // A soft shade falls across its middle, deepest at its centre line.
      col *= 1.0 - 0.35 * uDay * (1.0 - wrapE);
      col += alb * STNC * uStnK * 0.25;
      {
        // Its face is rounded: the normal tips up and down across it.
        vec3 Vb = normalize(dir), Nb = normalize(vec3(0.0, clamp(by, -1.0, 1.0) * 0.7, 1.0));
        if (sk == 5) Nb = vec3(0.0, Nb.y * cT - Nb.z * sT, Nb.y * sT + Nb.z * cT);
        vec3 Rb = reflect(Vb, Nb);
        Rb = vec3(Rb.xy, -Rb.z);
        vec3 cab = (textureLod(tRoom, Rb + vec3(0.12, 0.0, 0.0), 4.0).rgb + textureLod(tRoom, Rb, 4.0).rgb + textureLod(tRoom, Rb - vec3(0.12, 0.0, 0.0), 4.0).rgb) / 3.0;
        col += cab * alb * envF(Nb, -Vb, 0.32, 0.7) * 0.35 * (1.0 - edge);
        if (slim) col *= 0.65;
      }
      col *= 1.0 - 0.6 * smoothstep(0.09, 0.0, abs(by - 0.12)) * (1.0 - edge);
      // The hopper's hinges: two small barrels let into the bar on the seam, in the bar's own finish.
      float hx = abs(qf.x) - H2.x * 0.7, hy = (by - 0.12) / 0.4;
      // A soft shade beneath each barrel seats it on the bar.
      col *= 1.0 - 0.3 * smoothstep(0.026, 0.02, abs(hx)) * smoothstep(-2.2, -1.0, hy) * step(hy, -1.0);
      if (abs(hx) < 0.02 && abs(hy) < 1.0) {
        // Round, its axis along the bar: lit from above, its underside dark.
        vec3 Nh = vec3(0.0, hy, sqrt(1.0 - hy * hy)), Rh = reflect(normalize(dir), Nh);
        float lam = 0.2 + 0.8 * max(dot(Nh, normalize(vec3(0.0, 0.8, 0.6))), 0.0);
        vec3 hc = alb * lam * mix(nightB * 1.8, vec3(0.3, 0.3, 0.32) + uSunTint * 0.3 * max(uSunW.y, 0.0) * sunAt(pg.x), uDay);
        // A soft sheen along its top.
        hc += vec3(1.0, 0.97, 0.92) * pow(max(dot(Rh, normalize(vec3(0.0, 0.7, -0.7))), 0.0), 12.0) * mix(0.06, 0.22, uDay);
        // A fine join splits the sash's knuckle from the bar's two; its ends round off.
        hc *= 1.0 - 0.6 * smoothstep(0.0011, 0.0003, abs(abs(hx) - 0.0067));
        hc *= 1.0 - 0.6 * smoothstep(0.016, 0.02, abs(hx));
        col = hc + alb * STNC * uStnK * 0.25;
      }
      for (int i = 0; i < 3; i++) col += vec3(1.0, 0.82, 0.6) * uLamp[i].z * 0.25 * exp(-length(uLamp[i].xy - pg) * 8.0);
      col = mix(col, col * 0.35, edge);
    } else if (sk == 0 && dW < 0.0 && d2f < 0.0 && d < 0.0 && ((qf.y - yb) * (q.y - yb) < 0.0 || abs(q.y - yb) < BAR)) {
      /* ---- the cross bar's top or bottom face, between its front and the glass ---- */
      bool top = qf.y > yb;
      // t is where along its depth the ray meets it: 0 at its front, 1 at the glass.
      float t = clamp((yb + (top ? BAR : -BAR) - qf.y) / (q.y - qf.y + 1e-5), 0.0, 1.0);
      vec3 alb = vec3(0.62, 0.63, 0.65);
      // Satin metal, as the frame and the sash: each face mirrors the live view, the sky above or the land below.
      vec3 P = vec3((mix(qf, q, t) + uC0) * wm, -REVEAL * (ZF + (1.0 - ZF) * t));
      col = satin(P, vec3(0.0, top ? 1.0 : -1.0, 0.0), vec3(1.0, 0.0, 0.0), top ? sunAt(P.x / wm) : 0.0);
      // The rounded front edge catches the cabin light; the face dims toward the glass.
      col += alb * mix(CABN * 0.08, vec3(0.14), uDay) * smoothstep(0.18, 0.0, t);
      col *= 1.0 - 0.25 * t;
      // A hairline seal where it meets the glass.
      col *= 1.0 - 0.7 * smoothstep(0.9, 1.0, t);
    } else if (sk == 0 && dW < 0.0 && d2f < 0.0 && d < -SEAL && q.y > yb) {
      /* ---- the open hopper: the view comes in unglazed over the tipped sash ---- */
      col = texture2D(tOut, px).rgb;
      // The frame's rebate, where the sash closes, darkens the opening's edge.
      col *= 1.0 - 0.5 * smoothstep(0.012, 0.0, -d);
    } else if (sk == 3 || (sk == 0 && dW < 0.0 && d2f < 0.0 && d < -SEAL)) {
      /* ---- glass ---- */
      // Drops and fog live on the glass, so they use its plane; the hopper's pane tips with its sash.
      p = gq + uC0;
      vec2 off = vec2(0.0);
      float cover = 0.0, rim = 0.0, spec = 0.0, clear = 0.0;
      // Shared pane rain: the wind strips the larger beads at speed.
      // The shared drops are sized for a pane 0.44 m away; this one is 1 m.
      vec3 Ls = vec3(0.28, 0.5, 0.82);
      vec2 pr = p * 0.45;
      // Fewer, calmer beads: the pane must not read as speckle.
      if (uSim < 0.5) grBeads(pr, uRain, 1.0 - 0.5 * smoothstep(5.0, 40.0, uSpeed), 0.4, Ls, off, rim, spec, cover);
      // Runs slant with the train's speed; trails stretch as it rises.
      // Slow or still, drops hold and slip; by 18 m/s the air drives them freely.
      if (uSim < 0.5) grRuns(pr, uRunM, uFlow, uRain, 1.0 + uSpeed / 18.0, 1.0 - smoothstep(4.0, 18.0, uSpeed), Ls, off, rim, spec, cover, clear);
      off /= 0.45;
      // The Simulated pane brings its own drops and fog.
      float fog = uSim > 0.5 ? 0.0 : grFog(p, uFog, gdg, uPatch);
      // The deep frame shades the glass right next to it.
      float contact = smoothstep(-0.035, 0.0, gdg);
      fog = clamp(fog * (1.0 - clear * 0.95) * (1.0 - cover * 0.8), 0.0, 1.0);
      // Close to the glass, each drop covers more of the view.
      vec2 uv = px + off / vec2(asp, 1.0) / uEye.z;
      vec3 sharp = uSim > 0.5 ? texture2D(tWet, gq / H2 * 0.5 + 0.5).rgb : texture2D(tOut, uv).rgb;
      // Fog scatters the view into bokeh discs; light fog only softens it.
      vec3 blur = sharp;
      if (fog > 0.02) blur = mix(sharp, texture2D(tBok, uv).rgb, smoothstep(0.02, 0.45, fog));
      col = mix(sharp, blur, smoothstep(0.05, 0.55, fog));
      // Train glass is faintly green and passes about four fifths of the light.
      col *= vec3(0.8, 0.84, 0.81);
      col *= 1.0 - 0.45 * contact;
      // Fog scatters light into a milky veil, warm from the room.
      // The carriage reflects in the pane; R points back into the cabin.
      vec3 V = normalize(dir);
      vec3 R = vec3(V.xy, -V.z);
      // The top hopper pane tilts in a little, so its reflection shifts.
      if (sk == 3 && !low) R = normalize(reflect(V, -eW) + vec3(0.0, 0.035, 0.0));
      // Float glass is not quite flat: long, low waves from the draw bend the mirrored cabin.
      vec2 pm = p * wm;
      R = normalize(R + vec3(gnoise(pm * vec2(1.6, 7.0)), gnoise(pm * vec2(1.6, 7.0) + 5.3), 0.0) * 0.012);
      // Smudges and wipe marks make the glass rougher in patches; a hand's height gets the most.
      float smudge = smoothstep(0.5, 0.8, fbm(pm * 9.0 + 11.0)) * (0.5 + 0.5 * smoothstep(0.2, -0.3, pm.y)) + smoothstep(0.62, 0.85, fbm(pm * 30.0)) * 0.35;
      float F = 0.04 + 0.96 * pow(1.0 - max(-V.z, 0.0), 5.0);
      // The mirror ray starts at the pane and ends on the cabin's walls.
      // That end point aims the cube map, so the cabin shifts as the head moves.
      vec3 G = gG;
      vec3 Rs = R + (1.0 - abs(sign(R))) * 1e-5;
      vec3 rb = (mix(vec3(-30.0, -1.1, -1.0), vec3(30.0, 1.2, 1.8), step(0.0, Rs)) - G) / Rs;
      R = G + Rs * min(min(rb.x, rb.y), rb.z);
      // Near its edges the pane mirrors the reveal, not the cabin.
      float rv = smoothstep(0.0, 0.006, sdRR(gq + Rs.xy / max(Rs.z, 0.05) * REVEAL * (1.0 - ZF) / (2.0 * uTan.y), gH, gR));
      // The cabin shows only faintly and out of focus; the reveal's image stays sharp and always lies over it.
      vec3 room = textureLod(tRoom, R, mix(2.6, 5.0, smudge)).rgb * 0.06 * (1.0 - rv);
      // Fog scatters the room light, so its reflection blurs and grows.
      vec3 roomSoft = textureLod(tRoom, R, 5.5).rgb * (1.0 - rv);
      vec3 veil = warm * 0.02 * roomG * (1.0 - uDay) + roomSoft * 0.12 + blur * 1.1 + vec3(0.006, 0.007, 0.009);
      col = col * (1.0 - 0.8 * fog) + veil * fog * 0.9;
      // By day the sunlit cabin shows a little more in the pane.
      col += room * F * mix(0.5, 1.1, uDay) * (1.0 - fog);
      // At night the lit cabin shows plainly wherever the view behind is dark.
      float darkV = 1.0 - smoothstep(0.0, 0.08, dot(col, vec3(0.2126, 0.7152, 0.0722)));
      col += room * 0.09 * darkV * (1.0 - uDay) * (1.0 - fog);
      // The reveal's pale lining, as the pane mirrors it: faint, strongest at a slant.
      col += vec3(0.82, 0.81, 0.78) * mix(CABN * 0.085, vec3(0.16), uDay) * rv * (F + 0.03) * (1.0 - fog);
      // The inner pane of the double glazing adds a faint second image.
      col += textureLod(tRoom, R + vec3(0.03, -0.045, 0.0), 3.6).rgb * F * 0.02 * (1.0 - fog) * (1.0 - rv);
      // The glass reflects the lit carriage as a soft warm gradient.
      float rg = smoothstep(-0.7, 0.4, -p.y * 0.8 + p.x * 0.35) * 0.7 + 0.3 * smoothstep(0.1, 0.5, p.y);
      col += warm * 0.012 * rg * (1.0 - 0.5 * fog) * (1.0 - uDay);
      // Station light washes the drops and the fog at a platform.
      col += STNC * uStnK * (fog * 0.05 + cover * 0.08 + rim * 0.1);
      // Drops: a dark rim and a warm highlight from the room.
      // In fog the runs are clear channels, not dark lines.
      col *= 1.0 - 0.5 * rim * (1.0 - 0.8 * fog);
      // By day the bright far windows of the cabin make the highlight.
      col += mix(warm * 0.35 * roomG, vec3(0.6, 0.63, 0.66), uDay) * spec;
      // Dried tracks of old rain: grime that only a lamp shows.
      vec2 m0 = normalize(vec2(-3.0, -1.0));
      float grime = smoothstep(0.52, 0.8, fbm(vec2(dot(p, vec2(-m0.y, m0.x)) * 70.0, dot(p, m0) * 3.0)));
      grime = max(grime * 0.7, smoothstep(0.62, 0.9, fbm(p * 22.0 + 4.0)) * 0.5);
      col += warm * 0.003 * grime * roomG * (1.0 - uDay);
      // By day the outside light backlights the grime and the smudges.
      col += blur * (grime * 0.06 + smudge * 0.025) * uDay;
      col += warm * 0.002 * smudge * roomG * (1.0 - uDay);
      // The sun near the view lights the dirt on the glass: dust, smudges, old rain, drops.
      // Forward scatter: a wide glow round the sun, and a bright core close to it.
      float cs = max(dot(V, uSunW), 0.0), sunG = sunAt(p.x) * uDay;
      if (sunG > 0.0 && cs > 0.0) {
        float fwd = pow(cs, 5.0) * 0.5 + pow(cs, 40.0) * 2.5;
        // Random smudges lead; the regular rain tracks only follow.
        float bl = blobs(pm) * (0.6 + 0.8 * fbm(pm * 25.0 + 2.0));
        float dirt = 0.12 + smudge * 0.6 + bl * 1.3 + grime * 0.35 + (cover + rim) * 1.5;
        vec3 sunL = uSunTint * vec3(1.0, 0.92, 0.8) * sunG;
        col += sunL * fwd * dirt * 0.18 * (1.0 - 0.5 * fog);
        // The lit veil lowers the view's contrast close to the sun.
        col = mix(col, col * 0.8 + sunL * 0.06, clamp(fwd * 0.4, 0.0, 0.5));
      }
      // Scratches, after Window seat: short hairlines that glint across the line to a light.
      vec3 scr = scratches(p, roomG, warm);
      col += scr;
      // Frosted marks scatter the view, a pale haze by day, the cabin light by night, and station light.
      vec3 etL = vec3(0.018, 0.0165, 0.015) * (1.0 - uDay) + (blur * 0.28 + 0.03) * uDay + STNC * uStnK * 0.1;
      // The maker's etching in the low corner.
      // The glass edge stands FB and the rail TS inside the opening.
      vec2 st = (gq - vec2(-uHalf.x + FB + TS + 0.03, -uHalf.y + FB + TS + 0.02)) / vec2(0.15, 0.03);
      if (st.x > 0.0 && st.x < 1.0 && st.y > 0.0 && st.y < 1.0) col += texture2D(tStamp, vec2(st.x, 0.5 + st.y * 0.5)).r * etL;
      // The railway's mark, etched in the other low corner.
      vec2 st2 = (gq - vec2(uHalf.x - FB - TS - 0.18, -uHalf.y + FB + TS + 0.02)) / vec2(0.15, 0.03);
      if (st2.x > 0.0 && st2.x < 1.0 && st2.y > 0.0 && st2.y < 1.0) col += texture2D(tStamp, vec2(st2.x, st2.y * 0.5)).r * etL;
      // The glass edge shows green where it meets the seal.
      float ge = smoothstep(-SEAL - 0.004, -SEAL - 0.001, gdg);
      col = mix(col, col * vec3(0.6, 0.8, 0.7) + vec3(0.002, 0.005, 0.004) * (1.0 + 6.0 * uStnK), ge * 0.5);
      for (int i = 0; i < 3; i++) {
        float k = uLamp[i].z;
        if (k <= 0.0) continue;
        // A passing lamp lights the fog, the drops and the grime on the pane.
        float near = length(p - uLamp[i].xy);
        col += vec3(1.0, 0.75, 0.45) * k * fog * 0.6 * exp(-near * 5.0);
        col += vec3(1.0, 0.8, 0.55) * k * (cover * 0.5 + rim * 0.9) * exp(-near * 7.0);
        col += vec3(1.0, 0.78, 0.5) * k * grime * 0.02 * exp(-near * 4.0);
      }
    } else if (dW < 0.0) {
      /* ---- seal and reveal ---- */
      vec3 lit = vec3(0.0);
      if (d2f < 0.0 && d < 0.0) {
        // The rubber seal: near black, with a soft sheen on its round edge.
        float r = 1.0 - abs(d / SEAL * 2.0 + 1.0);
        // A fine grain breaks its sheen.
        float grain = 0.75 + 0.5 * (gnoise(pg * wu() * 900.0) + 0.5) * (1.0 - smoothstep(0.0006, 0.0015, length(fwidth(pg * wu()))));
        col = mix(vec3(0.014), vec3(0.04), uDay) + mix(warm * 0.02 * roomG, vec3(0.06), uDay) * r * r * grain;
      } else {
        // The ray strikes the lining between the wall face and the frame's face,
        // or the frame's inner side between its face and the glass.
        bool lin = d1f >= 0.0;
        vec2 HH = lin ? uHalf : H2;
        float RR = lin ? uRad : R2, a = lin ? 0.0 : ZF, b = lin ? ZF : 1.0;
        for (int i = 0; i < 6; i++) { float m = 0.5 * (a + b); if (sdRR(mix(p, pg, m) - uC0, HH, RR) < 0.0) a = m; else b = m; }
        float f = 0.5 * (a + b);
        vec2 h2 = mix(p, pg, f) - uC0;
        vec2 n2 = -normalize(vec2(sdRR(h2 + vec2(e, 0.0), HH, RR) - sdRR(h2 - vec2(e, 0.0), HH, RR), sdRR(h2 + vec2(0.0, e), HH, RR) - sdRR(h2 - vec2(0.0, e), HH, RR)) + 1e-6);
        // A pale lining; the sill at the bottom is a slightly darker moulding.
        vec3 alb = mix(vec3(0.84, 0.83, 0.8), vec3(0.74, 0.74, 0.72), smoothstep(0.6, 0.8, n2.y));
        // The last part toward the glass is the anodised window frame.
        float al = smoothstep(0.7, 0.72, f);
        alb = mix(alb, vec3(0.64, 0.65, 0.67) * (0.94 + 0.06 * vnoise(vec2(dot(h2, n2.yx * vec2(1.0, -1.0)) * 900.0, f))), al);
        // A dark joint where the lining meets the frame.
        alb *= 1.0 - 0.45 * smoothstep(0.02, 0.0, abs(f - 0.71));
        // Night: the cabin light falls from above, so the sill is brightest.
        vec3 night = CABN * 0.1 * (0.78 + 0.22 * n2.y) * (1.0 - 0.3 * f);
        // The lamp sits above the middle of the window, so the reveal dims toward the sides.
        night *= 0.55 + 0.45 * exp(-0.81 * h2.x * h2.x);
        // The rounded outer edge of the lining catches a soft line of light.
        night *= 1.0 + 0.35 * smoothstep(0.12, 0.0, f);
        night *= 1.0 - 0.45 * smoothstep(0.2, 1.0, f);
        // The recess: cabin light reaches the lip, and the depth falls into shade.
        vec3 day = vec3(1.0, 0.97, 0.92) * 0.07 * (1.0 - 0.6 * smoothstep(0.0, 0.9, f));
        // True shadow: from this point, step toward the sun to the glass plane.
        // The point is lit only if that ray passes through the opening.
        vec2 lat = uSunW.xy / max(-uSunW.z, 0.05) * (1.0 - f) * REVEAL / (2.0 * uTan.y);
        float penumbra = slim ? 0.003 + 0.012 * (1.0 - f) : 0.002;
        float through = 1.0 - smoothstep(-penumbra, penumbra, sdRR(h2 + lat, H2, R2));
        if (slim) through *= 0.48;
        // The transom blocks the sun too: its shadow crosses the lit jamb.
        through *= smoothstep(BAR * 0.8, BAR * 1.4, abs(h2.y + lat.y - yb));
        // Lambert: the face's normal lies in the wall plane.
        float face = max(dot(n2, uSunW.xy), 0.0);
        day += uSunTint * vec3(1.0, 0.94, 0.86) * 2.6 * face * through * sunAt(h2.x + uC0.x);
        col = alb * mix(night, day, uDay);
        if (slim) {
          // Soft skylight on the sill fades into the gasket's contact shadow.
          float sillLight = 0.5 + 0.5 * n2.y;
          col += alb * (cabinFill(h2 + uC0) * (1.0 - f) +
            vec3(0.78, 0.87, 1.0) * uDay * (0.02 + 0.08 * sillLight) * f);
          col *= 1.0 - 0.4 * smoothstep(0.82, 1.0, f);
        }
        // A rounded bevel where the recess turns onto the wall catches a thin line of light.
        col += alb * mix(CABN * 0.05, vec3(0.12), uDay) * smoothstep(0.05, 0.0, f) * (0.5 + 0.5 * max(n2.y, 0.0));
        // The frame's lower rail catches the ceiling light as a bright line.
        col += al * mix(warm * 0.05, vec3(0.5), uDay) * pow(max(n2.y, 0.0), 6.0) * smoothstep(0.8, 0.95, f);
        {
          // The face in metres; its normal lies in the wall plane.
          vec3 P = vec3((h2 + uC0) * wu(), -f * REVEAL), N = vec3(n2, 0.0), T = vec3(-n2.y, n2.x, 0.0);
          vec3 V = normalize(vec3(uEye.xy, uEye.z) - P);
          float sill = smoothstep(0.6, 0.8, n2.y) * (1.0 - al);
          // The sill: smoother laminate, polished where a hand rests, dulled by fingerprints.
          float wear = sill * smoothstep(0.35, 0.05, f) * exp(-2.56 * h2.x * h2.x);
          float prints = sill * smoothstep(0.58, 0.78, fbm(h2 * 70.0 + 2.0));
          float rough = mix(mix(0.6, 0.38, sill) - 0.18 * wear + 0.25 * prints, 0.46, al);
          // Brushed lines on the frame: fine grooves along each member.
          // Across a member the face runs in depth, so the grooves step with f.
          vec2 gb = vec2(dot(h2 * wu(), T.xy) * 6.0, f * REVEAL * 4000.0);
          // Grooves finer than a pixel fade to their mean, so none crawl.
          float brush = al * (gnoise(gb) + 0.6 * gnoise(gb * vec2(0.5, 2.3) + 5.1)) * 0.6 * (1.0 - smoothstep(0.4, 1.0, fwidth(gb.y)));
          rough = clamp(rough + brush * 0.12, 0.1, 0.9);
          // The frame is satin anodised: a soft, weak mirror, not a polished one.
          float f0 = mix(0.04, 0.35, al);
          vec3 R = reflect(-V, N);
          vec3 lining = alb * mix(CABN * 0.08, vec3(0.06), uDay);
          // Brushed metal throws a long smear across the grooves and a thin one along them.
          vec3 env = seeOut(P, R, mix(rough * rough * 1.4, 1.1 * (1.0 + brush), al), T, mix(1.0, 0.1, al), lining);
          // At night the dark view mirrors dimmer; the cabin's warm light lifts it a little.
          env = mix(env * 0.5 + CABN * 0.012, env, uDay);
          float Fe = envF(N, V, rough, f0);
          // Metal tints its image and loses its own shade; the laminate keeps its colour under a faint mirror.
          col = col * (1.0 - Fe * 0.3 * al) + env * Fe * mix(vec3(0.45), alb * 0.6, al) * (1.0 + brush * 1.1);
          // The sun's highlight where it reaches the face.
          col += uSunTint * vec3(1.0, 0.94, 0.86) * 2.6 * uDay * through * sunAt(h2.x + uC0.x) * ggxSpec(N, V, normalize(uSunW), rough, f0) * mix(vec3(1.0), alb, al);
          // The night lamp above the window glints on the sill and the frame's lower rail.
          vec3 Ll = vec3(uC0.x * wu(), (uC0.y + uHalf.y) * wu() + 0.3, 0.4) - P;
          col += CABN * (1.0 - uDay) * 0.25 * ggxSpec(N, V, normalize(Ll), rough, f0) / (1.0 + dot(Ll, Ll) * 2.0) * mix(vec3(1.0), alb, al);
        }
        col += alb * STNC * uStnK * 0.25 * (0.4 + 0.6 * f);
        col += alb * vec3(1.0, 0.86, 0.68) * uOppL * 0.2 * (0.4 + 0.6 * f);
        for (int i = 0; i < 3; i++) {
          float k = uLamp[i].z;
          if (k <= 0.0) continue;
          vec2 Lp = uLamp[i].xy - (h2 + uC0);
          // Lamps flash along the metal frame as they pass.
          col += al * vec3(1.0, 0.82, 0.6) * k * 0.6 * exp(-length(Lp) * 10.0);
          col += alb * vec3(1.0, 0.76, 0.48) * k * 0.5 * (0.3 + 0.7 * max(dot(n2, normalize(Lp)), 0.0)) / (1.0 + dot(Lp, Lp) * 25.0) * (0.4 + 0.6 * f);
        }
      }
    } else {
      /* ---- wall and passenger display ---- */
      // A bright, clean wall: one smooth pale panel, so the eye goes to the window.
      vec3 alb = vec3(0.9, 0.89, 0.86) * (0.992 + 0.016 * vnoise(p * 40.0));
      float up = smoothstep(-0.8, 0.8, p.y);
      // Night: one dimmed lamp above the window; its pool is wide and shallow, with no hard spot.
      vec2 lp = (p - vec2(uC0.x, 0.78)) * vec2(0.45, 1.0);
      float pool = 0.5 + 0.55 * exp(-dot(lp, lp) * 1.2);
      vec3 light = mix(CABN * 0.115 * pool, vec3(1.0, 0.98, 0.95) * 0.05 * (0.8 + 0.25 * up), uDay);
      if (slim) light += cabinFill(p) + vec3(0.028, 0.03, 0.034) * uDay;

      // A groove where the lining meets the wall, and a soft shadow round it.
      alb *= 1.0 - 0.3 * smoothstep(0.005, 0.0, abs(dW - 0.004));
      alb *= 0.9 + 0.1 * smoothstep(0.0, 0.05, dW);
      // Panel seams: the window's moulded panel meets a pier panel each side and the lower panel under the sill.
      // Each seam is a fine V-groove; its lower or outer lip catches the lamp above.
      {
        vec2 q2 = p - uC0;
        float fw = max(fwidth(p.x), 1e-5), gw = 0.0011;
        float ax = abs(q2.x) - (uHalf.x + 0.09), ay = q2.y + uHalf.y + 0.07;
        float gv = (1.0 - smoothstep(gw - fw * 0.5, gw + fw, abs(ax))) * step(0.0, ay);
        float gh = 1.0 - smoothstep(gw - fw * 0.5, gw + fw, abs(ay));
        float lipV = (1.0 - smoothstep(0.0, fw * 1.5, abs(ax - gw - fw))) * step(0.0, ay);
        float lipH = 1.0 - smoothstep(0.0, fw * 1.5, abs(ay + gw + fw));
        // The pier panels sit a shade darker than the window's panel.
        alb *= ax > 0.0 && ay > 0.0 ? 0.985 : 1.0;
        alb *= 1.0 - 0.45 * max(gv, gh);
        alb *= 1.0 + 0.12 * max(lipV, lipH);
      }
      col = alb * light;
      // Fake bounce: the sunlit faces of the recess spill warm light onto the wall beside them,
      // and the sunlit floor below fills the lower wall.
      {
        float e2 = 0.002;
        vec2 gO = normalize(vec2(sdRR(p - uC0 + vec2(e2, 0.0), uHalf, uRad) - sdRR(p - uC0 - vec2(e2, 0.0), uHalf, uRad), sdRR(p - uC0 + vec2(0.0, e2), uHalf, uRad) - sdRR(p - uC0 - vec2(0.0, e2), uHalf, uRad)) + 1e-6);
        float faceW = max(dot(-gO, uSunW.xy), 0.0);
        // The wall takes only bounced sun, so no post shadow crosses it.
        float sk = sunK();
        col += alb * uSunTint * vec3(1.0, 0.88, 0.7) * uDay * sk * (0.55 * faceW * exp(-max(dW, 0.0) * 4.5) + 0.09 * (1.0 - up));
      }
      {
        // The laminate's sheen: the peel tilts the normal; it fades before it can shimmer.
        vec2 m = p * wu();
        float hd = 0.0006, fade = 1.0 - smoothstep(0.0008, 0.002, length(fwidth(m)));
        vec2 gr = vec2(peel(m + vec2(hd, 0.0)) - peel(m - vec2(hd, 0.0)), peel(m + vec2(0.0, hd)) - peel(m - vec2(0.0, hd))) / (2.0 * hd);
        vec3 N = normalize(vec3(-gr * 6.0 * fade, 1.0));
        vec3 P = vec3(m, 0.0), V = normalize(vec3(uEye.xy, uEye.z) - P);
        // The night lamp hangs above the window, a little out from the wall.
        vec3 Ll = vec3(uC0.x * wu(), (uC0.y + uHalf.y) * wu() + 0.3, 0.4) - P;
        float sp = ggxSpec(N, V, normalize(Ll), 0.42, 0.04) / (1.0 + dot(Ll, Ll) * 2.0);
        // By day the ceiling and the far windows light it from above and in front.
        float sd = ggxSpec(N, V, normalize(vec3(0.0, 0.7, 1.0)), 0.5, 0.04);
        col += mix(CABN * 0.06 * sp, vec3(1.0, 0.98, 0.95) * 0.012 * sd + uSunTint * vec3(1.0, 0.88, 0.7) * sunK() * 0.02 * sd, uDay);
      }
      col += alb * STNC * uStnK * 0.06 * exp(-max(dW, 0.0) * 6.0);
      // A passing train's lit saloon washes the wall round the window.
      col += alb * vec3(1.0, 0.86, 0.68) * uOppL * (0.02 + 0.07 * exp(-max(dW, 0.0) * 3.0));
      // Spill: a little lamp light reaches the wall beside the window.
      for (int i = 0; i < 3; i++) col += vec3(1.0, 0.72, 0.42) * uLamp[i].z * 0.012 * exp(-dW * 18.0) * exp(-length(uLamp[i].xy - p) * 3.0);
      // A coat hook on the left pier: a satin plate, a short peg out from the wall, a round knob.
      // Sizes are in metres; the knob stands 3.2 cm out, so it shifts as the head moves.
      {
        vec2 pw = p * wm, hc = vec2(uC0.x - uHalf.x - 0.125, uC0.y + uHalf.y - 0.08) * wm;
        const float HZ = 0.032, RK = 0.0095, RP = 0.0045;
        // Where this ray crosses the knob's plane, and the peg from the plate up and out to the knob.
        vec2 pk = uEye.xy + dir.xy * (uEye.z - HZ) * k0, ka = hc - vec2(0.0, 0.006), kc = hc + vec2(0.0, 0.005);
        vec2 fa = pw - ka, fb = pk - kc;
        float tp = clamp(-dot(fa, fb - fa) / max(dot(fb - fa, fb - fa), 1e-12), 0.0, 1.0);
        vec2 fp = mix(fa, fb, tp);
        float dk = length(fb) - RK, dpg = length(fp) - RP;
        float dpl = sdRR(pw - hc, vec2(0.011, 0.022), 0.006);
        float fwm = max(fwidth(pw.x), 1e-6);
        // The lamp above throws the peg and the knob down onto the wall as a soft shadow.
        vec2 so = pw - (kc - vec2(0.0, HZ * 0.8));
        col *= 1.0 - 0.3 * exp(-dot(so * vec2(1.0, 0.6), so * vec2(1.0, 0.6)) / (0.011 * 0.011));
        vec3 hk = vec3(-1.0);
        if (dk < fwm) {
          // The knob: a dome facing the cabin.
          vec2 o = fb / RK;
          hk = satin(vec3(pk, HZ), normalize(vec3(o, sqrt(max(1.0 - dot(o, o), 0.0)) + 0.2)), vec3(0.0, 1.0, 0.0), 0.0);
          hk = mix(col, hk, smoothstep(fwm, -fwm, dk));
        } else if (dpg < fwm) {
          // The peg: a round rod, lit on the side that faces the lamp.
          hk = satin(vec3(mix(ka, kc, tp), HZ * tp), normalize(vec3(fp / RP, 0.25)), vec3(0.0, 0.0, 1.0), 0.0) * 0.85;
          hk = mix(col, hk, smoothstep(fwm, -fwm, dpg));
        } else if (dpl < fwm) {
          // The plate: flat, with a rounded edge that turns away from the eye.
          float rim = smoothstep(-0.003, 0.0, dpl);
          hk = satin(vec3(pw, 0.002), normalize(vec3(0.0, 0.0, 1.0) + vec3(normalize(pw - hc + 1e-6), 0.0) * rim * 0.8), vec3(0.0, 1.0, 0.0), 0.0);
          hk *= 1.0 - 0.3 * smoothstep(-0.0015, 0.0, dpl);
          hk = mix(col, hk, smoothstep(fwm, -fwm, dpl));
        }
        if (hk.x >= 0.0) col = hk;
      }
      // The seat-number plate beside the window's top corner: dark anodised, white numerals.
      {
        vec2 pw = p * wm, sc = vec2(uC0.x - uHalf.x - 0.047, uC0.y + uHalf.y - 0.1) * wm;
        float ds = sdRR(pw - sc, vec2(0.022, 0.011), 0.002), fws = max(fwidth(pw.x), 1e-6);
        // A soft contact shadow under its lower edge.
        col *= 1.0 - 0.25 * smoothstep(0.004, 0.0, sdRR(pw - sc + vec2(0.0, 0.0015), vec2(0.022, 0.011), 0.002));
        if (ds < fws) {
          vec3 pl = vec3(0.16, 0.165, 0.17) * light * 1.2;
          // Its edge is bevelled: the top lip catches the light, the bottom one falls away.
          float bev = smoothstep(-0.0012, 0.0, ds);
          pl *= 1.0 + 0.6 * bev * clamp((pw.y - sc.y) / 0.011, -1.0, 1.0);
          float ink = texture2D(tSeat, (pw - sc) / vec2(0.044, 0.022) + 0.5).a;
          pl = mix(pl, vec3(0.88, 0.88, 0.86) * light, ink * (1.0 - bev));
          col = mix(col, pl, smoothstep(fws, -fws, ds));
        }
      }
      // The stop line: flat type straight on the wall over the window, no screen.
      float top = uC0.y + uHalf.y;
      vec2 ph = uPh, pc = vec2(uC0.x, top + 0.02 + ph.y);
      vec2 su = (p - pc) / ph * 0.5 + 0.5;
      if (su.x > 0.0 && su.x < 1.0 && su.y > 0.0 && su.y < 1.0) {
        vec4 ink = texture2D(tPid, su);
        col = mix(col, ink.rgb * light, ink.a);
      }
    }
    gl_FragColor = vec4(col, 1.0);
  }`,
}));
glass.frustumCulled = false;
