// Cooling towers steam, spike: an analytic plume, marched through a noise volume.
// The CPU keeps the wind of the last five minutes.
// Each parcel of steam drifts with the wind it met on its way up.
// So the plume's centreline is a smooth curve by age, rebuilt each frame.
// The shader finds the nearest point on that curve and marches a soft tube.
// Billows come from shared volume noise, baked once into a 2D atlas.
// They ride the plume on a two-phase flow map.
import { TRI_VS, program } from '../../shared/gl.js';
import { VOL_NOISE } from '../../shared/volnoise.js';
import { SOURCES } from './scene.ts';
import type { SteamMethod } from './scene.ts';

/** Points on each centreline, from the mouth to the oldest steam. */
const NC = 48;
/** The oldest steam on the curve, in seconds. */
const MAX_AGE = 240;
/** The dawn inversion: the plume levels out under it. */
const CAP = 560;
/** The wind log: one sample each 0.25 s, five minutes long. */
const HDT = 0.25, HN = 1200;
/** The noise atlas: 64 slices of 64 x 64, each with a one-texel wrap border. */
const VN = 64, VT = VN + 2, VA = VT * 8;

/** Plumes: one curve per source, towers and stacks. */
const NS = SOURCES.length;

const AGES = Array.from({ length: NC }, (_, k) => MAX_AGE * Math.pow(k / (NC - 1), 1.7));

// The bake: each atlas texel takes the volume noise at its voxel.
const BAKE_FS = `#version 300 es
precision highp float;
out vec4 outC;
${VOL_NOISE}
void main() {
  vec2 tile = floor(gl_FragCoord.xy / ${VT.toFixed(1)});
  vec2 loc = gl_FragCoord.xy - tile * ${VT.toFixed(1)};
  float slice = tile.x + 8.0 * tile.y;
  outC = volAt(vec3((loc - 1.0) / ${VN.toFixed(1)}, (slice + 0.5) / ${VN.toFixed(1)}));
}`;

const STEAM_GLSL = /* glsl */`
uniform highp sampler2D tCurve;
uniform highp sampler2D tVol;
uniform vec4 uBox[${NS}];
const int NC = ${NC};
// The noise volume, read from its atlas with linear steps between slices.
vec4 vol(vec3 p) {
  p = fract(p);
  float z = p.z * ${VN.toFixed(1)} - 0.5, z0 = floor(z), f = z - z0;
  float s0 = mod(z0, ${VN.toFixed(1)}), s1 = mod(z0 + 1.0, ${VN.toFixed(1)});
  vec2 inT = 1.0 + p.xy * ${VN.toFixed(1)};
  vec2 t0 = vec2(mod(s0, 8.0), floor(s0 / 8.0)) * ${VT.toFixed(1)};
  vec2 t1 = vec2(mod(s1, 8.0), floor(s1 / 8.0)) * ${VT.toFixed(1)};
  return mix(texture(tVol, (t0 + inT) / ${VA.toFixed(1)}), texture(tVol, (t1 + inT) / ${VA.toFixed(1)}), f);
}
// Row 2i: x, y, radius, density. Row 2i+1: age, level, arc length, speed.
vec4 cA(int i, int k) { return texelFetch(tCurve, ivec2(k, i * 2), 0); }
vec4 cB(int i, int k) { return texelFetch(tCurve, ivec2(k, i * 2 + 1), 0); }

struct Hit { bool ok; float u, al, r, dens, lev, s, v, end; vec2 t, n; };

// The nearest stretch of tower i's curve to p.
// Near segments blend by distance, so a bend has no seam.
Hit nearest(int i, vec2 p) {
  Hit h; h.ok = false;
  int kb = 0; float db = 1e20;
  for (int k = 0; k < NC; k += 2) { vec2 c = cA(i, k).xy - p; float dd = dot(c, c); if (dd < db) { db = dd; kb = k; } }
  int k0 = clamp(kb - 3, 0, NC - 7);
  float ws = 0.0, dmin = 1e20;
  vec4 accA = vec4(0.0), accB = vec4(0.0);
  vec2 accT = vec2(0.0);
  float accU = 0.0, accAl = 0.0, accE = 0.0;
  for (int j = 0; j < 6; j++) {
    int k = k0 + j;
    vec4 a0 = cA(i, k), a1 = cA(i, k + 1);
    vec2 sg = a1.xy - a0.xy;
    float L2 = max(dot(sg, sg), 1e-6);
    float fr = dot(p - a0.xy, sg) / L2;
    float fc = clamp(fr, 0.0, 1.0);
    vec2 c = a0.xy + sg * fc, t = sg * inversesqrt(L2), n = vec2(-t.y, t.x);
    vec4 A = mix(a0, a1, fc), B = mix(cB(i, k), cB(i, k + 1), fc);
    vec2 q = p - c;
    float d = length(q), al = 0.0, e = 0.0;
    // Only the two ends of the curve are open.
    if (k == 0 && fr < 0.0) { al = dot(q, t); e = -1.0; }
    if (k == NC - 2 && fr > 1.0) { al = dot(q, t); e = 1.0; }
    float u = e != 0.0 ? dot(q, n) : sign(dot(q, n)) * d;
    float w = exp(-d / (0.12 * A.z));
    dmin = min(dmin, d);
    ws += w; accA += A * w; accB += B * w; accT += t * w; accU += u * w; accAl += al * w; accE += e * w;
  }
  if (ws < 1e-30) return h;
  vec4 A = accA / ws, B = accB / ws;
  h.ok = true;
  h.r = A.z; h.dens = A.w; h.lev = B.y; h.s = B.z; h.v = B.w;
  h.t = normalize(accT + 1e-6); h.n = vec2(-h.t.y, h.t.x);
  h.u = accU / ws; h.al = accAl / ws; h.end = accE / ws;
  return h;
}

// Steam density per metre in tower i's tube.
// dP moves the point across the plane; w is its depth from the tower plane.
float tube(Hit h, int i, vec2 dP, float w, bool hi) {
  if (!h.ok || h.dens < 1e-5) return 0.0;
  float u = h.u + dot(dP, h.n), al = h.al + dot(dP, h.t);
  float ra = h.r * mix(1.0, 0.55, h.lev), rz = h.r * mix(1.0, 1.9, h.lev);
  float rr = length(vec2(u / ra, w / rz));
  if (rr > 1.7) return 0.0;
  // The mouth end fades into the tower; the old end has no steam left.
  float ef = abs(h.end) > 0.01 ? (h.end < 0.0 ? smoothstep(-0.7 * ra, 0.0, al) : 1.0 - smoothstep(0.0, ra, al)) : 1.0;
  if (ef <= 0.0) return 0.0;
  float sc = 2.4 * h.r;
  vec3 off = vec3(0.0, float(i) * 0.37, float(i) * 0.61);
  float n;
  if (hi) {
    // Two flow phases: each slides the noise at the steam's speed, then resets unseen.
    float ph = uSim / 7.0;
    n = 0.0;
    for (int k = 0; k < 2; k++) {
      float p = fract(ph + float(k) * 0.5), wt = 1.0 - abs(2.0 * p - 1.0);
      float A = (h.s - h.v * p * 7.0) / sc;
      vec3 q = vec3(A + al / sc, u / sc, w / sc) + off + float(k) * vec3(0.31, 0.17, 0.53);
      // A slow warp rolls the billows over.
      q += (vol(q * 0.45 + vec3(0.0, 0.0, uSim * 0.003)).rgb - 0.5) * 0.45;
      float nk = 0.55 * vol(q).r + 0.3 * vol(q * 2.13).g + 0.15 * vol(q * 4.7).g;
      n += nk * wt;
    }
  } else {
    float A = (h.s - h.v * fract(uSim / 7.0) * 7.0) / sc;
    n = vol(vec3(A + al / sc, u / sc, w / sc) + off).r;
  }
  // Round billows bite the edge; the core stays solid.
  float d = smoothstep(1.0, 0.5, rr + (0.5 - n) * 1.5);
  return h.dens * d * ef;
}

// Is the point inside a tower's solid shell, or under the ground?
bool inShell(vec2 p) {
  if (p.y < 3.0) return true;
  for (int i = 0; i < NSRC; i++) { float r = srcShell(i, p.y); if (r > 0.0 && abs(p.x - SRC[i].x) < r) return true; }
  return false;
}
bool inBox(vec2 p, int i) { vec4 b = uBox[i]; return p.x > b.x && p.x < b.z && p.y > b.y && p.y < b.w; }

float sHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

vec4 steam(vec2 P, vec3 S, vec3 ro, vec3 rd) {
  Hit H[${NS}];
  bool any = false;
  float wmax = 0.0;
  for (int i = 0; i < ${NS}; i++) {
    H[i].ok = false;
    if (!inBox(P, i)) continue;
    H[i] = nearest(i, P);
    if (!H[i].ok) continue;
    float ra = H[i].r * mix(1.0, 0.55, H[i].lev), rz = H[i].r * mix(1.0, 1.9, H[i].lev);
    if (abs(H[i].u) > 2.2 * ra) { H[i].ok = false; continue; }
    any = true;
    wmax = max(wmax, 1.75 * rz);
  }
  if (!any) return vec4(0.0);
  // Other plumes between this point and the sun: three long taps.
  float tauO = 0.0;
  for (int k = 0; k < 3; k++) {
    float s = k == 0 ? 90.0 : (k == 1 ? 190.0 : 330.0), ds = k == 0 ? 95.0 : (k == 1 ? 120.0 : 160.0);
    vec2 q = P + S.xy * s;
    for (int j = 0; j < ${NS}; j++) {
      // The plume this point sits in shades itself with its own taps.
      if (H[j].ok && abs(H[j].u) < H[j].r) continue;
      if (!inBox(q, j)) continue;
      Hit g = nearest(j, q);
      tauO += tube(g, j, vec2(0.0), S.z * s, false) * ds;
    }
  }
  float ph = smPhase(dot(-rd, S), smG) * 12.56637;
  vec2 slope = rd.xy / rd.z;
  const int N = 48;
  float dw = 2.0 * wmax / float(N), jit = sHash(gl_FragCoord.xy + fract(uTime) * 61.0);
  float T = 1.0;
  vec3 Lc = vec3(0.0);
  for (int m = 0; m < N; m++) {
    float w = wmax - (float(m) + jit) * dw;
    vec2 dP = slope * w;
    if (inShell(P + dP)) continue;
    float sig = 0.0, bs = 0.0;
    int b = 0;
    for (int i = 0; i < ${NS}; i++) {
      float si = tube(H[i], i, dP, w, true);
      sig += si;
      if (si > bs) { bs = si; b = i; }
    }
    if (sig < 1e-5) continue;
    Hit h = H[b];
    // Self shade toward the sun, in the tube's own frame.
    float tauS = 0.0;
    for (int k = 0; k < 4; k++) {
      float f = k == 0 ? 0.2 : (k == 1 ? 0.5 : (k == 2 ? 0.95 : 1.6)), s = f * h.r;
      tauS += tube(h, b, dP + S.xy * s, w + S.z * s, false) * (k == 0 ? 0.3 : (k == 1 ? 0.38 : (k == 2 ? 0.52 : 0.75))) * h.r;
    }
    // Steam overhead shades the sky light.
    float over = (tube(h, b, dP + vec2(0.0, 0.45 * h.r), w, false) + tube(h, b, dP + vec2(0.0, 1.0 * h.r), w, false)) * 0.5 * h.r;
    float L = smLight((tauS + tauO) * smAbsorb, smMulti, smPowder, smAmbient);
    vec3 col = uSunC * L * ph + uSkyC * 1.7 * (0.3 + 0.7 * exp(-over * 0.6));
    float a = 1.0 - exp(-sig * dw);
    Lc += T * a * col;
    T *= 1.0 - a;
    if (T < 0.01) break;
  }
  return vec4(Lc, 1.0 - T);
}
`;

const smooth = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

/** The analytic plume steam. */
export function analyticSteam(): SteamMethod {
  let gl: WebGL2RenderingContext | null = null, vol: WebGLTexture | null = null, curveTex: WebGLTexture | null = null;
  const hist = new Float32Array(HN);
  let head = 0, tHead = 0, simT = 0, wEase = 0, started = false;
  const curve = new Float32Array(NC * 4 * NS * 2);
  const box = new Array<number>(NS * 4).fill(0);

  // The logged wind at time t; before the log it holds the oldest value.
  const windAt = (t: number) => {
    if (t >= tHead) return wEase;
    const back = Math.min((tHead - t) / HDT, HN - 2);
    const j = Math.floor(back), f = back - j;
    const a = hist[(head - j + HN) % HN], b = hist[(head - j - 1 + HN) % HN];
    return a + (b - a) * f;
  };
  // Each source meets its own gusts.
  const gust = (i: number, t: number) => 0.7 * (Math.sin(t * 0.071 + i * 1.3) * 0.6 + Math.sin(t * 0.029 + i * 2.9) * 0.4);
  // The feed surges, so the plume leaves in puffs.
  const surge = (i: number, t: number) => 0.8 + 0.2 * Math.sin(t * 0.21 + i * 4.1) + 0.15 * Math.sin(t * 0.53 + i * 1.7);

  function build() {
    const gale = Math.min(1, Math.abs(wEase) / 14);
    const life = 95 / (1 + 1.5 * gale);
    for (let i = 0; i < NS; i++) {
      const q = SOURCES[i], xc = q.x;
      // Buoyancy flux grows with steam and heat; rise goes with its cube root.
      const fb = 16 * Math.cbrt(q.rate * q.heat);
      // A fast jet coasts up on its momentum, then the wind bends it over.
      const lm = q.mouth * q.speed / 2.5;
      const mom = (tau: number, ub: number) => lm * (1 - Math.exp(-q.speed * tau / lm)) * q.speed / (q.speed + ub);
      const buoy = (tau: number, ub: number) => fb * Math.pow(tau, 2 / 3) * Math.pow(ub, -1 / 3);
      // More steam lasts longer before it dries out.
      const lifeQ = life * Math.pow(q.rate, 0.3);
      let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9, sArc = 0, px = xc, py = q.top;
      for (let k = 0; k < NC; k++) {
        const a = AGES[k], tb = simT - a;
        // The parcel drifts with the wind it met; higher air moves faster.
        const n = Math.max(1, Math.ceil(a / 1.2)), dt = a / n;
        let x = 0, path = 0, uSum = 0, y = q.top;
        for (let j = 0; j < n; j++) {
          const tau = (j + 0.5) * dt;
          const w = windAt(tb + tau) + gust(i, tb + tau);
          uSum += Math.abs(w) * dt;
          const ub = Math.max(uSum / tau, 1);
          y = q.top + buoy(tau, ub) + mom(tau, ub);
          const dx = w * (0.5 + 0.5 * smooth(0, 350, y)) * dt;
          x += dx;
          path += Math.abs(dx);
        }
        // Buoyant rise after Briggs: a stronger wind gives a lower plume.
        const ub = a > 0 ? Math.max(uSum / a, 1) : 1;
        const rb = buoy(a, ub), rm = mom(a, ub), raw = q.top + rb + rm;
        const yc = -60 * Math.log(Math.exp(-raw / 60) + Math.exp(-CAP / 60));
        const lev = smooth(CAP - 200, CAP + 100, raw);
        // The plume starts at the mouth; a jet widens faster than a warm column.
        const r = Math.min(260, q.mouth + 0.42 * rb + 0.25 * rm + 0.05 * path);
        // A thin jet stays dense, but its density has a ceiling.
        const dens = Math.min(0.8, 0.13 * q.rate * Math.pow(26 / Math.max(r, 12), 1.1)) * Math.exp(-a / lifeQ) * surge(i, tb) * (1 - smooth(170, 235, a));
        const X = xc + x;
        if (k > 0) sArc += Math.hypot(X - px, yc - py);
        px = X; py = yc;
        const o = (i * 2 * NC + k) * 4, ob = ((i * 2 + 1) * NC + k) * 4;
        curve[o] = X; curve[o + 1] = yc; curve[o + 2] = r; curve[o + 3] = dens;
        curve[ob] = a; curve[ob + 1] = lev; curve[ob + 2] = sArc;
        if (dens > 0.0005) {
          const m = 1.9 * r;
          bx0 = Math.min(bx0, X - m); bx1 = Math.max(bx1, X + m);
          by0 = Math.min(by0, yc - m); by1 = Math.max(by1, yc + m);
        }
      }
      // The steam's speed along the curve: the flow map slides the noise at it.
      for (let k = 0; k < NC; k++) {
        const k0 = Math.max(0, k - 1), k1 = Math.min(NC - 1, k + 1);
        const s0 = curve[((i * 2 + 1) * NC + k0) * 4 + 2], s1 = curve[((i * 2 + 1) * NC + k1) * 4 + 2];
        curve[((i * 2 + 1) * NC + k) * 4 + 3] = (s1 - s0) / Math.max(AGES[k1] - AGES[k0], 1e-3);
      }
      box[i * 4] = bx0; box[i * 4 + 1] = by0; box[i * 4 + 2] = bx1; box[i * 4 + 3] = by1;
    }
    if (gl && curveTex) {
      gl.bindTexture(gl.TEXTURE_2D, curveTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NC, NS * 2, gl.RGBA, gl.FLOAT, curve);
    }
  }

  function step(dt: number, windMs: number) {
    simT += dt;
    // The real wind turns over seconds, not at once.
    wEase += (windMs - wEase) * (1 - Math.exp(-dt / 3));
    while (simT - tHead >= HDT) { tHead += HDT; head = (head + 1) % HN; hist[head] = wEase; }
    build();
  }

  return {
    glsl: STEAM_GLSL,
    textures: { tCurve: () => curveTex, tVol: () => vol },
    uniforms: { uBox: () => box },
    boot(context) {
      gl = context;
      const g = context;
      // The curve table: float texels, read one by one.
      curveTex = g.createTexture();
      g.bindTexture(g.TEXTURE_2D, curveTex);
      g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, NC, NS * 2);
      for (const p of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, p, g.NEAREST);
      // The noise atlas: baked once on the GPU.
      vol = g.createTexture();
      g.bindTexture(g.TEXTURE_2D, vol);
      g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, VA, VA);
      for (const p of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, p, g.LINEAR);
      for (const p of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, p, g.CLAMP_TO_EDGE);
      const fb = g.createFramebuffer();
      g.bindFramebuffer(g.FRAMEBUFFER, fb);
      g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, vol, 0);
      const bake = program(g, TRI_VS, BAKE_FS);
      if (!g.getProgramParameter(bake.p, g.LINK_STATUS)) throw new Error(g.getShaderInfoLog(bake.f) || 'bake link failed');
      const vp = g.getParameter(g.VIEWPORT) as Int32Array;
      g.viewport(0, 0, VA, VA);
      g.disable(g.BLEND);
      g.useProgram(bake.p);
      g.bindVertexArray(null);
      g.drawArrays(g.TRIANGLES, 0, 3);
      g.bindFramebuffer(g.FRAMEBUFFER, null);
      g.deleteFramebuffer(fb);
      g.deleteProgram(bake.p);
      g.viewport(vp[0], vp[1], vp[2], vp[3]);
    },
    step,
    // A settled plume: the log holds this wind for the whole five minutes.
    warm(windMs) {
      wEase = windMs;
      hist.fill(windMs);
      if (!started) { simT = MAX_AGE; tHead = simT; started = true; }
      build();
    },
  };
}
