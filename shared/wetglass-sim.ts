// Shared: the Wet pane effect, Simulated model.
// It runs drops that land, merge and run down a pane of glass.
// It also keeps a fog that wipes clear and mists back over time.
// Running drops leave a water film; big ones pour streams.
// The host gives a WebGL2 context, two street views, colours and rates.
// The host reads drips and wipe speeds through two callbacks, for sound.
// Reference toy: Rain on glass.
// The Analytic model is wetglass.js.
// A grip map steers and pins running drops, after Kaneda et al.
// Kaneda, Kagawa, Yamashita: Animation of Water Droplets on a Glass Plate.
// Computer Animation 1993.
//
// Use:
//   const pane = createWetGlassSim({ haze, onDrip, onWipe });
//   pane.layout(cssW, cssH);          // size of the pane, in CSS pixels
//   const linking = pane.init(gl);    // wait for the link, then pane.finish()
//   pane.setPixelRatio(cw / cssW);    // then pane.alloc(cw, ch) for the targets
//   pane.advance(dt, { rain, mist, wind, reduce });
//   pane.render(sharpTex, softTex, dt);   // draws to the canvas
//   pane.render(sharpTex, softTex, dt, { fb, w, h });   // draws to a target
/*
 * The rainfall and the drop bitmap follow Radiant's Rain on Glass.
 * Source: https://github.com/pbakaus/radiant (static/rain-on-glass.html)
 * Radiant rewrites RainEffect by Lucas Bebber, on Codrops.
 * Source: https://github.com/codrops/RainEffect
 *
 * Radiant's licence applies to the parts that derive from it:
 *
 * MIT License
 *
 * Copyright (c) 2025 Paul Bakaus
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

const TAU = Math.PI * 2;
// Follow the short arc across the upward heading.
const shortTurn = (a: number) => a - TAU * Math.round(a / TAU);
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const sstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash2 = (x: number, y: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function vnoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash2(ix, iy), hash2(ix + 1, iy), sx), lerp(hash2(ix, iy + 1), hash2(ix + 1, iy + 1), sx), sy);
}

const TRI = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
// Drops and spray stamp a water map; erasers wipe it away.
const DROP_VS = `#version 300 es
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aA;
layout(location = 2) in vec2 aB;
uniform vec2 uRes;
out vec2 vOff;
flat out vec3 vR;
flat out vec2 vTurn;
void main() {
  vec2 off = vec2(aCorner.x * aA.z, aCorner.y < 0.0 ? -aB.x : aB.y) + sign(aCorner) * 0.75;
  vOff = off;
  vR = vec3(aA.z, aB.x, aB.y);
  // The fourth value turns the sprite, in radians.
  vTurn = vec2(cos(aA.w), sin(aA.w));
  vec2 p = aA.xy + vec2(vTurn.x * off.x - vTurn.y * off.y, vTurn.y * off.x + vTurn.x * off.y);
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}`;
const DROP_FS = `#version 300 es
precision highp float;
uniform sampler2D uDrop;
uniform int uMode;
uniform float uAmt;
in vec2 vOff;
flat in vec3 vR;
flat in vec2 vTurn;
out vec4 o;
void main() {
  vec2 q = vec2(vOff.x / vR.x, vOff.y / (vOff.y < 0.0 ? vR.y : vR.z));
  // Mode 0 stamps the drop bitmap's middle, already premultiplied.
  if (uMode == 0) {
    // A long tail above means a fast drop; it narrows to a teardrop.
    float tear = clamp((vR.y / vR.z - 1.0) * 0.9, 0.0, 1.0);
    // Le Grand et al. 2005: a fast drop's rear forms a corner.
    // Faster still, the corner sharpens to a cusp (Podgorski et al. 2001).
    // u runs from the centre (0) to the tail tip (1).
    float u = clamp(-q.y / 0.87, 0.0, 0.999), cusp = smoothstep(0.55, 1.0, tear);
    // The scale cancels the round mask, so sides run straight or concave.
    float side = pow(1.0 - u, mix(1.0, 2.2, cusp) - 0.5) / sqrt(1.0 + u);
    // The head stays round; the shape changes behind it.
    q.x /= q.y < 0.0 ? max(0.04, mix(1.0, side, tear * smoothstep(0.0, 0.3, u))) : 1.0;
    vec4 t = texture(uDrop, 0.5 + q * 0.26);
    // The lens offset turns too: green holds x, red holds y.
    vec2 f = t.gr - 0.5 * t.a;
    vec2 g = vec2(vTurn.x * f.x - vTurn.y * f.y, vTurn.y * f.x + vTurn.x * f.y);
    o = vec4(g.y + 0.5 * t.a, g.x + 0.5 * t.a, t.b, t.a);
    return;
  }
  if (uMode == 2) { o = vec4(0.0, 0.0, 0.0, uAmt); return; }
  // Mode 3 is a soft capsule; vR.y is its half length.
  if (uMode == 3) {
    float cap = vR.y - vR.x;
    vec2 c = vec2(vOff.x, vOff.y - clamp(vOff.y, -cap, cap)) / vR.x;
    o = vec4(uAmt * smoothstep(1.0, 0.05, length(c)));
    return;
  }
  // Mode 4 is a flat sheet, to dry the film.
  if (uMode == 4) { o = vec4(uAmt); return; }
  o = vec4(0.0, 0.0, 0.0, smoothstep(1.0, 0.5, dot(q, q)));
}`;
const COMP_FS = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uSharp, uSoft, uWet, uMist, uFog, uFilm;
uniform float uTime;
uniform vec2 uRes;
uniform float uPull, uPr, uLin;
uniform vec3 uHaze;
out vec4 o;
float hash(vec2 p) {
  vec3 q = fract(p.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 knee(vec3 c) { return mix(c, 0.8 + 0.2 * (1.0 - exp(-(c - 0.8) * 5.0)), step(0.8, c)); }
vec3 srgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
// Red holds smears; green holds the live streams.
float film(vec2 uv) { vec2 t = texture(uFilm, uv).rg; return max(t.r, t.g); }
void main() {
  vec2 fc = gl_FragCoord.xy, uv = fc / uRes, cp = fc / uPr;
  ivec2 ip = ivec2(fc);
  // Condensation is uneven: broad patches and a fine grain.
  float f = texture(uFog, vec2(uv.x, 1.0 - uv.y)).r;
  float patchy = 0.6 * vnoise(cp * 0.011) + 0.4 * vnoise(cp * 0.045);
  float fd = clamp(f * (0.84 + 0.26 * patchy), 0.0, 1.0);
  // Water film clears the fog; it is clear water, not a coat.
  float th = film(uv);
  fd *= 1.0 - 0.85 * smoothstep(0.03, 0.5, th);
  // Film edges bend the view; slow waves scroll down it.
  vec2 e = vec2(4.0 * uPr) / uRes;
  vec2 grad = vec2(film(uv + vec2(e.x, 0.0)) - film(uv - vec2(e.x, 0.0)), film(uv + vec2(0.0, e.y)) - film(uv - vec2(0.0, e.y)));
  vec2 wp = cp * vec2(0.075, 0.03) + vec2(0.0, uTime * 1.1);
  vec2 wave = vec2(vnoise(wp) - 0.5, vnoise(wp * 1.3 + 17.0) - 0.5);
  vec2 ruv = uv + (wave * 26.0 * smoothstep(0.02, 0.7, th) - grad * 12.0) * uPr / uRes;
  vec3 sharp = textureLod(uSharp, ruv, 0.0).rgb, soft = texture(uSoft, ruv).rgb;
  vec3 col = mix(sharp, soft, smoothstep(0.0, 0.5, fd));
  // Fog lifts the darks toward a pale haze.
  col = mix(col, col * 0.62 + uHaze * (0.94 + 0.12 * hash(floor(cp * 0.8))), 0.85 * smoothstep(0.05, 1.0, fd));
  // Drops lie over the spray; both layers are premultiplied.
  vec4 dw = texelFetch(uWet, ip, 0), w = dw + texelFetch(uMist, ip, 0) * (1.0 - dw.a);
  vec3 wv = w.rgb / max(w.a, 1e-3);
  // G and R hold the offset from the drop's centre.
  // B holds the drop's depth.
  vec2 off = (vec2(wv.g, wv.r) - 0.5) * 2.0 * step(0.004, w.a);
  // A drop is a small ball lens: a fisheye of the scene.
  // Halimeh and Roser 2009: its image is upside down and mirrored.
  vec2 dl = vec2(-off.x, off.y) * uPull * (1.0 + wv.b) / uRes, luv = uv + dl;
  // Red bends less than blue, so edges show a faint fringe.
  vec3 lens = vec3(texture(uSharp, uv + dl * 0.97).r, texture(uSharp, luv).g, texture(uSharp, uv + dl * 1.03).b);
  // We look from inside: the street lights each drop from behind.
  lens = mix(lens, texture(uSoft, luv).rgb, 0.05) * 1.3;
  // The pane's haze veils the drop too, so none turns black.
  lens += uHaze * 0.25 * smoothstep(0.0, 0.6, fd);
  // In drop coordinates the rim sits near one.
  vec2 q = vec2(off.x, -off.y) * 5.0;
  float rho = length(q);
  // The lens gathers light low down; the rim stays thin.
  lens *= 1.0 + 0.5 * smoothstep(0.1, 0.85, -q.y) * (1.0 - smoothstep(0.8, 1.0, rho));
  // A thin dark rim: edge light reflects away inside the drop.
  lens *= 1.0 - 0.75 * smoothstep(0.8, 0.96, rho);
  // A small hard glint near the top makes the drop read as glass-clear.
  lens += 0.6 * smoothstep(0.11, 0.03, length(q - vec2(-0.28, 0.46)));
  // The edge is crisp; only the top melts into the glass.
  float cover = smoothstep(0.03, 0.22, w.a);
  cover *= 1.0 - 0.1 * smoothstep(0.9, 1.05, rho) - 0.12 * smoothstep(0.0, 0.9, q.y);
  col = mix(col, lens, clamp(cover, 0.0, 1.0));
  vec2 v = uv - 0.5;
  col *= 1.0 - 0.35 * dot(v, v);
  o = uLin > 0.5 ? vec4(knee(col), 1.0) : vec4(srgb(knee(col)) + (hash(fc + 7.0) - 0.5) / 255.0, 1.0);
}`;

// The drop bitmap: offset in R and G, depth in B.
// Its alpha is the drop's mask.
function dropBitmap() {
  const N = 256, c = N / 2, px = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = (x + 0.5 - c) / c;
      let dy = (y + 0.5 - c) / c;
      // A resting drop sags: fuller below, flatter on top.
      dy *= 1 - dy * 0.12;
      const d = Math.hypot(dx, dy);
      if (d > 1) continue;
      const a = Math.max(0, 1 - (d / 0.45) ** 6), i = (y * N + x) * 4;
      // Stored premultiplied, so mipmaps and blending stay clean.
      px[i] = Math.round((dy * 60 + 128) * a);
      px[i + 1] = Math.round((dx * 60 + 128) * a);
      px[i + 2] = Math.round(Math.sqrt(1 - d * d) * 255 * a);
      px[i + 3] = Math.round(a * 255);
    }
  }
  return px;
}

// The speed map for Film's object blur: each moving drop as a capsule over its path.
// RG is the drop's screen motion in UV per second, y up.
const SPEED_VS = `#version 300 es
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aSeg;
layout(location = 2) in vec3 aRv;
uniform vec2 uRes;
out vec2 vLocal;
flat out vec3 vShape;
flat out vec2 vVel;
void main() {
  vec2 d = aSeg.zw - aSeg.xy;
  float len = length(d), r = aRv.x;
  vec2 dir = len > 1e-3 ? d / len : vec2(1.0, 0.0);
  vec2 local = aCorner * vec2(0.5 * len + r, r);
  vLocal = local;
  vShape = vec3(0.5 * len, r, 0.0);
  vVel = aRv.yz;
  vec2 p = 0.5 * (aSeg.xy + aSeg.zw) + dir * local.x + vec2(-dir.y, dir.x) * local.y;
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}`;
const SPEED_FS = `#version 300 es
precision highp float;
in vec2 vLocal;
flat in vec3 vShape;
flat in vec2 vVel;
out vec4 o;
void main() {
  vec2 c = vec2(vLocal.x - clamp(vLocal.x, -vShape.x, vShape.x), vLocal.y);
  if (dot(c, c) > vShape.y * vShape.y) discard;
  o = vec4(vVel, 0.0, 1.0);
}`;

export interface WetProgram {
  p: WebGLProgram;
  v: WebGLShader;
  f: WebGLShader;
  u: Record<string, WebGLUniformLocation | null>;
}
// Per frame: drop and mist rates per second, the wind goal, reduced motion.
// A target to draw into; w and h match the size given to alloc.
// With linear set, the pane writes linear light, with no sRGB curve or dither.
export interface WetOut { fb: WebGLFramebuffer | null; w: number; h: number; linear?: boolean }
// fog, 0 to 1, caps the fog; a warm carriage pane stays clear.
// side: 1 blows drops right, -1 left; a train's run picks it.
// windDir replaces side: radians clockwise from right, negative points up.
export interface WetDrive { rain: number; mist: number; wind: number; reduce: boolean; fog?: number; side?: number; windDir?: number }

export interface WetOptions {
  // Linear sRGB haze colour that fog lifts the darks toward.
  haze: number[];
  // A drop ran or merged: x across the pane (0 to 1) and size (0 to 1).
  onDrip?: (x: number, size: number) => void;
  // A wipe stroke moved: speed in CSS pixels per second.
  onWipe?: (speed: number) => void;
}

export function createWetGlassSim(opts: WetOptions) {
  /* ---------- the glass: drops in CSS pixels, fog on a coarse grid ---------- */
  // The host hears drips and squeaks through its callbacks.
  const drip = (x: number, size: number) => opts.onDrip?.(x, size);
  const squeak = (speed: number) => opts.onWipe?.(speed);
  // A drop's radius is half its bitmap's size.
  // Water fills the middle 0.43 of that radius.
  const MAX_DROPS = 1600, REF = 1160 * 652, VIS = 0.43;
  // The rainfall follows a reference model with its own radius unit.
  // RK turns one of its radius pixels into ours; speeds stay in pixels.
  let W = 0, H = 0, S = 1, RK = 0.73, R_MIN = 15, R_MAX = 36, G = 42, area = 1, pr = 1, cw = 1, ch = 1;
  interface Drop {
    x: number; y: number; r: number; sx: number; sy: number;
    m: number; mx: number; last: number; next: number; parent: Drop | null;
    dead: boolean; shrink: number; ran: boolean; fresh: boolean;
    leg: number; jag: number; bias: number; rot: number; lean: number;
    ha: number; brk: number; fly: boolean;
    aim: number; halt: boolean; free: number;
  }
  let drops: Drop[] = [], born: Drop[] = [], rainAcc = 0, mistAcc = 0;
  // Wind runs from still air to a side window at speed.
  // At full wind the path tilts 1.28 radians, nearly level.
  const WIND_TILT = 1.28, UPWIND = 0.35;
  let wind = 0, windT = 0, side = 1, windX = 0, windY = 0;
  // The airflow bends across the glass and shifts, so paths arc.
  const flowAt = (x: number, y: number) => wind * side * (WIND_TILT + 0.55 * (2 * vnoise(x / (260 * S), y / (260 * S) + windT * 0.22) - 1));
  // Each drop has its own top speed: size, wind and a per-drop spread.
  // No shared ceiling, so no two drops glide in step.
  // The ceiling climbs steeply with the wind and breathes with each gust.
  let gustNow = 0;
  const topSpeed = (d: Drop) => {
    const fat = clamp((d.r / RK - 25) / 30);
    const push = wind * fat * (0.8 + 2.4 * wind) + 1.6 * gustNow * gustNow * (0.3 + 0.7 * fat);
    return (22 + 45 * fat + 9 * d.bias) * (1 + push - 0.35 * wind * (1 - fat)) * S;
  };
  // A drop's tail length, in head lengths; render and shedding share it.
  const tailOf = (d: Drop) => (d.fly ? 0.6 : Math.min(1.3, d.m / (14 * S))) + 0.8 * d.lean;
  /* ---------- the grip map: how the glass holds water, per cell ---------- */
  // Affinity is high on clean glass, low on grease and dirt.
  // Each wet cell stores the time of the last pass.
  const AC = 7, DRY_TIME = 30, seedX = rand(0, 500), seedY = rand(0, 500);
  let AW = 0, AH = 0, aff = new Float32Array(0), wetAt = new Float32Array(0);
  function buildAff() {
    AW = Math.ceil(W / AC) + 1;
    AH = Math.ceil(H / AC) + 1;
    aff = new Float32Array(AW * AH);
    wetAt = new Float32Array(AW * AH).fill(-1e9);
    for (let j = 0; j < AH; j++) {
      for (let i = 0; i < AW; i++) {
        const x = i * AC + seedX, y = j * AC + seedY;
        const clean = 0.6 * vnoise(x / 80, y / 80) + 0.4 * vnoise(x / 23, y / 23);
        // Greasy smears lie slantwise, longer than they are wide.
        const grease = sstep(0.52, 0.72, vnoise((x + 0.5 * y) / 36, (y - 0.5 * x) / 110));
        const speck = hash2(i + (seedX | 0), j + (seedY | 0)) > 0.95 ? 0.35 : 0;
        aff[j * AW + i] = clamp(0.2 + 0.85 * clean - 0.45 * grease - speck);
      }
    }
  }
  const cellAt = (x: number, y: number) => clamp(Math.floor(y / AC), 0, AH - 1) * AW + clamp(Math.floor(x / AC), 0, AW - 1);
  const wetOf = (k: number) => clamp(1 - (windT - wetAt[k]) / DRY_TIME);
  function soak(x: number, y: number, rad: number) {
    for (let dx = -rad; dx <= rad; dx += AC) wetAt[cellAt(x + dx, y)] = windT;
  }
  // The drop looks at three cells ahead, about one radius out.
  // It returns the turn from its heading, in radians.
  const TURN = 0.6, odds = [0, 0, 0];
  function pickTurn(d: Drop, heading: number, best: boolean) {
    const far = Math.max(1.5 * AC, 0.75 * d.r);
    let sum = 0, top = 0;
    for (let i = 0; i < 3; i++) {
      const a = heading + (i - 1) * TURN, k = cellAt(d.x + Math.sin(a) * far, d.y + Math.cos(a) * far);
      odds[i] = (0.08 + aff[k] + 0.7 * wetOf(k)) ** 4 * (i === 1 ? 1.5 : 1);
      sum += odds[i];
      if (odds[i] > odds[top]) top = i;
    }
    if (!best) {
      let u = Math.random() * sum;
      for (top = 0; top < 2 && u >= odds[top]; top++) u -= odds[top];
    }
    return (top - 1) * TURN;
  }
  // Queued instances, six floats each, in device pixels.
  const mistQ: number[] = [], eraseQ: number[] = [];
  // Film capsules queue the same way: smears, pours, wipes.
  const thinQ: number[] = [], thickQ: number[] = [], flowQ: number[] = [], dryQ: number[] = [];
  function capsule(q: number[], x0: number, y0: number, x1: number, y1: number, w: number) {
    if (q.length > 24000) q.splice(0, 6000);
    const dx = x1 - x0, dy = y1 - y0, h = (Math.hypot(dx, dy) / 2 + w) * pr;
    q.push(((x0 + x1) / 2) * pr, ((y0 + y1) / 2) * pr, w * pr, -Math.atan2(dx, dy), h, h);
  }
  // A stream is the channel behind a big, fast drop.
  // It flows for a few seconds, and drains from its tail.
  const MAX_STREAMS = 10, POUR_LIFE = 5;
  interface Stream { lead: Drop; w: number; phase: number; pts: { x: number; y: number; at: number }[] }
  let streams: Stream[] = [], filmT = 0;
  function pourStep() {
    flowQ.length = 0;
    for (const s of streams) {
      const d = s.lead, last = s.pts[s.pts.length - 1];
      if (!d.dead && d.m > S) {
        s.w = VIS * d.r;
        if (!last || Math.hypot(d.x - last.x, d.y - last.y) > 9 * S) s.pts.push({ x: d.x, y: d.y, at: windT });
      }
      while (s.pts.length && windT - s.pts[0].at > POUR_LIFE) s.pts.shift();
      let arc = 0;
      for (let i = s.pts.length - 1; i > 0; i--) {
        const a = s.pts[i], b = s.pts[i - 1];
        arc += Math.hypot(a.x - b.x, a.y - b.y);
        // Width bumps travel down; the head is thicker.
        const left = 1 - (windT - a.at) / POUR_LIFE, head = 1 + 0.45 * clamp(1 - arc / (40 * S));
        const wob = 1 + 0.28 * Math.sin(arc / (9 * S) + filmT * 7 + s.phase);
        capsule(flowQ, b.x, b.y, a.x, a.y, s.w * (0.35 + 0.5 * left) * head * wob);
      }
    }
    streams = streams.filter(s => s.pts.length > 1 || (!s.lead.dead && s.lead.m > S));
  }
  // A new drop checks once for drops it lands on.
  function makeDrop(o: Partial<Drop>): Drop | null {
    if (drops.length + born.length >= MAX_DROPS) return null;
    return Object.assign({ x: 0, y: 0, r: R_MIN, sx: 0, sy: 0, m: 0, mx: 0, last: 0, next: 0, parent: null, dead: false, shrink: 0, ran: false, fresh: true, leg: 0, jag: 0, bias: rand(-1, 1), rot: 0, lean: 0, ha: NaN, brk: 0, fly: false, aim: 0, halt: false, free: 0 }, o);
  }
  // Sprite quads cover the bitmap's middle, where the water is.
  function stamp(q: number[], x: number, y: number, r: number, sx = 0, sy = 0) {
    const h = 0.78 * r * (1 + sy) * pr;
    q.push(x * pr, y * pr, 0.52 * r * (1 + sx) * pr, 0, h, h);
  }
  const sprayR = () => 1.8 + 2.4 * Math.random() ** 2;
  function burst(n: number) {
    for (let i = 0; i < n; i++) stamp(mistQ, Math.random() * W, Math.random() * H, sprayR());
  }

  // Collisions look up neighbours on a coarse grid.
  let gcols = 0, grows = 0;
  const grid: Drop[][] = [];
  const gx = (x: number) => clamp(Math.floor(x / G) + 1, 0, gcols - 1), gy = (y: number) => clamp(Math.floor(y / G) + 1, 0, grows - 1);
  function buildGrid() {
    gcols = Math.ceil(W / G) + 3;
    grows = Math.ceil(H / G) + 3;
    const n = gcols * grows;
    while (grid.length < n) grid.push([]);
    for (let i = 0; i < n; i++) grid[i].length = 0;
    for (const d of drops) if (!d.dead) grid[gy(d.y) * gcols + gx(d.x)].push(d);
  }
  // The larger drop takes most of the other's water and its speed.
  function merge(a: Drop, b: Drop) {
    const moving = a.m > S || b.m > S;
    a.r = Math.min(R_MAX, Math.sqrt(a.r * a.r + 0.8 * b.r * b.r));
    // It jogs toward the drop it swallows, and speeds up.
    a.mx += (b.x - a.x) * 0.1;
    a.sx = a.sy = 0;
    a.m = Math.max(b.m, Math.min(topSpeed(a), a.m + (a.r / RK) * 0.05 * S + S));
    b.dead = true;
    if (moving && a.r > R_MAX * 0.5 && Math.random() < 0.3) drip(a.x / W, (a.r - R_MIN) / (R_MAX - R_MIN));
  }
  function collide(d: Drop) {
    const cx = gx(d.x), cy = gy(d.y);
    for (let j = Math.max(0, cy - 1); j <= Math.min(grows - 1, cy + 1); j++) {
      for (let i = Math.max(0, cx - 1); i <= Math.min(gcols - 1, cx + 1); i++) {
        for (const o of grid[j * gcols + i]) {
          if (o === d || o.dead || o.parent === d || d.parent === o) continue;
          const dx = o.x - d.x, dy = o.y - d.y, lim = (d.r + o.r) * 0.45;
          if (dx * dx + dy * dy >= lim * lim) continue;
          if (d.r >= o.r) merge(d, o);
          else { merge(o, d); return; }
        }
      }
    }
  }
  // One step of the rain, in sixtieths of a second.
  // Speeds are pixels per sixtieth; d.r / RK is a model radius.
  function step(dt: number, rt: WetDrive) {
    const ts = dt * 60, slow = rt.reduce ? 0.55 : 1;
    // The slider's wind arrives gradually, and gusts come and go.
    windT += dt;
    const dir = rt.windDir, directed = dir !== undefined;
    if (directed) {
      // Ease the components through a reversal, not the compass angle.
      const k = 1 - Math.exp(-dt / 0.14);
      windX += (rt.wind * Math.cos(dir) - windX) * k;
      windY += (rt.wind * Math.sin(dir) - windY) * k;
      wind = Math.hypot(windX, windY);
      side = wind > 0 ? windX / wind : 0;
    } else {
      wind += (rt.wind - wind) * (1 - 0.97 ** ts);
      side = rt.side ?? 1;
      windX = wind * side;
      windY = 0;
    }
    const gust = wind * (0.7 + 0.6 * vnoise(windT * 0.4, 3.7)), loose = 20 - 11 * wind;
    gustNow = gust;
    born.length = 0;
    // Rain also lands upwind, so the near edge stays wet.
    const reach = UPWIND * (directed ? Math.abs(windX) : wind);
    const rises = windY < -0.25;
    rainAcc += rt.rain * area * (1 + reach) * dt;
    while (rainAcc >= 1) {
      rainAcc--;
      // Fresh drops land a little splayed and already sliding.
      // The impact spread lasts milliseconds, so a frame shows little of it.
      const r = R_MIN + (R_MAX - R_MIN) * Math.random() ** 3;
      const d = makeDrop({ x: W * (side > 0 ? rand(-reach, 1) : rand(0, 1 + reach)), y: H * (rises ? rand(0.05, 1.1) : rand(-0.1, 0.95)), r, m: S * (1 + (r / RK - 20) * 0.1 + rand(0, 2)), sx: 0.25, sy: 0.15 });
      if (d) born.push(d);
    }
    mistAcc += rt.mist * area * dt;
    while (mistAcc >= 1) {
      // Most spray lands in tight clusters of four to eight specks.
      if (mistAcc >= 4 && Math.random() < 0.8) {
        const n = Math.min(Math.floor(mistAcc), 4 + Math.floor(Math.random() * 5));
        const cx = Math.random() * W, cy = Math.random() * H, spread = (4 + Math.random() * 8) * S;
        for (let i = 0; i < n; i++) {
          const a = Math.random() * TAU, s = Math.random() * spread;
          stamp(mistQ, cx + Math.cos(a) * s, cy + Math.sin(a) * s, sprayR());
        }
        mistAcc -= n;
      } else {
        mistAcc--;
        stamp(mistQ, Math.random() * W, Math.random() * H, sprayR());
      }
    }
    buildGrid();
    for (const d of drops) {
      if (d.dead) continue;
      const rr = d.r / RK, fat = clamp((rr - 25) / 30);
      // High wind strips small drops off the glass; thick ones stay.
      if (!d.fly && rr < 16 && gust > 0.45 && Math.random() < (gust - 0.45) * (1 - rr / 16) * 0.08 * ts) {
        d.fly = true;
        d.m = topSpeed(d) * rand(0.6, 1.3);
        d.ha = NaN;
      }
      // Bigger drops break loose more often, and harder; wind frees smaller ones.
      if (rr > loose && Math.random() < (rr - loose) * (0.1 / 30) * ts * (1 + 2.5 * gust)) d.m = Math.max(d.m, Math.min(topSpeed(d), d.m + rand(0, (rr / 50) * 4) * S * (1 + 1.2 * gust)));
      // Small drops sometimes start to dry up, sooner in the wind.
      if (rr <= 20 && Math.random() < 0.05 * ts * (1 + 2 * wind)) d.shrink += 0.01 * RK;
      d.r -= d.shrink * ts;
      if (d.r < 1.5) { d.dead = true; continue; }
      // A sliding drop sheds a smaller one, more often as it speeds up.
      d.last += d.m * ts;
      if (d.m > 0 && d.last > d.next) {
        // A cusped drop sheds small pearls from its tail tip.
        const cusp = sstep(0.55, 1, Math.min(1, tailOf(d) * 0.9)), back = cusp * 0.83 * 0.78 * d.r * (1 + d.sy) * (1 + tailOf(d));
        const t = makeDrop({ x: d.x + rand(-1, 1) * d.r * 0.1 + Math.sin(d.rot) * back, y: d.y - d.r * 0.01 - Math.cos(d.rot) * back, r: d.r * lerp(rand(0.18, 0.28), rand(0.12, 0.18), cusp), sy: Math.min(0.5, (d.m / S) * 0.1), parent: d, rot: d.rot });
        if (t) {
          born.push(t);
          d.r *= 0.97 ** ts;
          d.last = 0;
          // Pearls come in quicker succession than plain beads.
          d.next = (2 * S * (rand(20, 50) + 50 - d.r / RK) - 2 * d.m) * (1 - 0.45 * cusp);
        }
      }
      d.sx *= 0.4 ** ts;
      d.sy *= 0.7 ** ts;
      if (d.m > 0) {
        let a = 0;
        if (wind > 0.002) {
          // Fast drops ride the wind; slow ones sag, so paths arc.
          const ride = 0.5 + 0.5 * Math.min(1, d.m / (9 * S));
          a = (flowAt(d.x, d.y) + d.bias * 0.2 * wind * side) * ride;
          // Vertical drag can overcome gravity, first on the faster runs.
          if (directed) a = Math.atan2(Math.sin(a), Math.cos(a) + windY * (3 + 2 * ride + d.bias * 0.5));
        }
        if (d.fly) a = directed ? Math.atan2(windX, windY) : WIND_TILT * 1.15 * side;
        // A running drop holds its old track after the wind turns.
        // It breaks into the new course at a random moment.
        if (Number.isNaN(d.ha) || d.fly) d.ha = a;
        else {
          const diff = directed ? shortTurn(a - d.ha) : a - d.ha;
          if (directed && Math.abs(diff) > 1.5) {
            // A reversing run loses momentum before it changes course.
            d.m *= 0.45;
            d.ha = a;
          } else if (d.brk > 0) {
            d.brk -= ts;
            d.ha += diff * (1 - 0.85 ** ts);
          } else if (Math.abs(diff) > 0.2) {
            if (Math.random() < Math.abs(diff) * 0.03 * ts * (1 + gust)) d.brk = rand(20, 50);
            d.ha += diff * (1 - 0.997 ** ts);
          } else d.ha += diff * (1 - 0.9 ** ts);
          a = d.ha;
        }
        // The drop takes the path of least resistance.
        let cell = -1;
        if (!d.fly) {
          const base = a;
          // A freed drop takes the best way out, often a new angle.
          if (d.halt) {
            d.jag = d.aim = pickTurn(d, base, true);
            d.free = 1.5 * d.r;
            d.halt = false;
          }
          d.leg -= d.m * ts;
          if (d.leg <= 0) {
            d.leg = d.r * rand(0.3, 0.8);
            // Gravity pulls the turn back toward downhill.
            d.aim = clamp(0.55 * d.jag + pickTurn(d, base + d.jag, false), -0.8, 0.8);
          }
          d.jag += (d.aim - d.jag) * (1 - 0.82 ** ts);
          a = base + d.jag / (1 + d.m / (30 * S));
          if (!directed) a = clamp(a, -1.45, Math.max(1.45, base));
          cell = cellAt(d.x, d.y);
        }
        // Grease and dirt drag water out of a dry-running drop.
        const grip = cell < 0 || wetOf(cell) > 0.15 ? 0 : clamp((0.4 - aff[cell]) / 0.4);
        d.free = Math.max(0, d.free - d.m * ts);
        if (grip > 0 && d.free <= 0) {
          d.last += 2 * d.m * ts * grip;
          d.r *= (1 - 0.006 * grip) ** ts;
          // Furmidge: grip grows with width, so small drops stop.
          if (d.r / RK < 18 + 26 * grip - 10 * wind && Math.random() < 0.2 * grip * ts) {
            d.m = 0;
            continue;
          }
        }
        const ds = d.m * ts * slow, sa = Math.sin(a), ca = Math.cos(a), dx = ds * sa + d.mx * ts * slow, dy = ds * ca;
        // The drop turns its head along the path and grows a tail.
        d.rot = lerp(d.rot, directed ? d.rot + shortTurn(-a - d.rot) : -a, 1 - 0.7 ** ts);
        d.lean = lerp(d.lean, wind * Math.min(1, d.m / (10 * S)), 1 - 0.8 ** ts);
        const fromX = d.x, fromY = d.y;
        // Fast drops hop in short steps, and meet all in their path.
        const n = Math.max(1, Math.ceil(ds / Math.max(2, VIS * d.r)));
        for (let k = 0; k < n && !d.dead; k++) {
          d.y += dy / n;
          d.x += dx / n;
          // Its lane is cleared of spray and fog.
          const v = VIS * d.r;
          if (!d.fly) soak(d.x, d.y, v * 0.7);
          eraseQ.push(d.x * pr, d.y * pr, v * 0.85 * pr, d.rot, v * 1.4 * pr, v * 0.9 * pr);
          if (d.m > S) fogCut(d.x - sa * v * 0.4, d.y - ca * v * 0.4, v * 1.1, Math.min(0.4, (0.045 * d.m) / S) * ts);
          collide(d);
        }
        if (d.dead) continue;
        // The run paints a smear as wide as the drop.
        if (!d.fly && d.m > 0.4 * S) {
          const big = d.r > R_MAX * 0.62;
          capsule(big ? thickQ : thinQ, fromX, fromY, d.x, d.y, VIS * d.r * (big ? 1.1 : 0.95));
          if (big && d.m > 2.5 * S && streams.length < MAX_STREAMS && !streams.some(s => s.lead === d)) streams.push({ lead: d, w: VIS * d.r, phase: rand(0, TAU), pts: [{ x: fromX, y: fromY, at: windT }] });
        }
        // Drops upwind of the glass may still blow onto it.
        const up = W * UPWIND;
        const offY = rises ? d.y < -d.r || d.y > 1.2 * H : d.y > H + d.r || d.y < -0.2 * H;
        if (offY || d.x < (side > 0 ? -up : 0) - d.r || d.x > W + (side > 0 ? 0 : up) + d.r) { d.dead = true; continue; }
        if (!d.ran && d.m > 2.5 * S && d.r > R_MAX * 0.55) {
          d.ran = true;
          if (Math.random() < 0.35) drip(clamp(d.x / W), (d.r - R_MIN) / (R_MAX - R_MIN));
        }
      } else {
        d.ran = false;
        d.ha = NaN;
        d.halt = true;
        // A resting drop leans a little with the wind.
        d.rot = lerp(d.rot, -0.3 * WIND_TILT * wind * side, 1 - 0.9 ** ts);
        d.lean = lerp(d.lean, 0, 1 - 0.9 ** ts);
        if (d.fresh) collide(d);
      }
      d.fresh = false;
      // Momentum bleeds away, fastest while the drop is slow.
      // Wind brakes a fast drop harder, so it stops and starts.
      // Thick drops gain speed in the wind; the brake spares them.
      const brake = d.fly ? 0.15 : 1 / (1 + 3 * wind * fat);
      d.m = Math.max(0, d.m - S * Math.max(1 + 1.5 * wind, 10 - d.m / S) * 0.1 * ts * brake);
      // The push grows with each gust, so hard wind keeps speeding drops up.
      if (d.m > 0 && fat > 0) d.m = Math.min(topSpeed(d), d.m + S * (0.18 + 0.6 * gust) * wind * fat * ts);
      // A strong gust shoves a running drop: it lurches, then settles.
      if (d.m > S && !d.fly && gust > 0.6 && Math.random() < (gust - 0.6) * 0.05 * ts) d.m = Math.min(1.3 * topSpeed(d), d.m + rand(2, 7) * S * (0.4 + fat));
      // Grit catches a running drop now and then; it stalls, then lurches on.
      if (d.m > 2 * S && !d.fly && Math.random() < 0.012 * ts * (1 - 0.6 * fat)) d.m *= rand(0.15, 0.55);
      d.mx *= 0.7 ** ts;
    }
    let n = 0;
    for (const d of drops) if (!d.dead) drops[n++] = d;
    drops.length = n;
    for (const d of born) drops.push(d);
    pourStep();
  }

  /* ---------- fog: one value per cell, misting back over time ---------- */
  const FC = 4, FOG_TIME = 28;
  let FW = 0, FH = 0, fog = new Float32Array(0), fogRate = new Float32Array(0), fogBytes = new Uint8Array(0);
  let fogLive = true, fogDirty = true;
  function regridFog(w: number, h: number) {
    const ow = FW, oh = FH, old = fog;
    FW = Math.max(8, Math.round(w / FC));
    FH = Math.max(8, Math.round(h / FC));
    fog = new Float32Array(FW * FH);
    fogRate = new Float32Array(FW * FH);
    fogBytes = new Uint8Array(FW * FH);
    for (let j = 0; j < FH; j++) {
      for (let i = 0; i < FW; i++) {
        const k = j * FW + i;
        // Fog returns in patches, not as one even sheet.
        fogRate[k] = 0.62 + 0.76 * vnoise(((i + 0.5) * w) / FW / 70, ((j + 0.5) * h) / FH / 70);
        if (!ow) { fog[k] = 1; continue; }
        const x = clamp(((i + 0.5) / FW) * ow - 0.5, 0, ow - 1), y = clamp(((j + 0.5) / FH) * oh - 0.5, 0, oh - 1);
        const x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(ow - 1, x0 + 1), y1 = Math.min(oh - 1, y0 + 1);
        fog[k] = lerp(lerp(old[y0 * ow + x0], old[y0 * ow + x1], x - x0), lerp(old[y1 * ow + x0], old[y1 * ow + x1], x - x0), y - y0);
      }
    }
    fogLive = fogDirty = true;
    if (fogTex) {
      gl.bindTexture(gl.TEXTURE_2D, fogTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, FW, FH, 0, gl.RED, gl.UNSIGNED_BYTE, null);
    }
  }
  // Thins the fog under a soft round brush, in CSS pixels.
  function fogCut(x: number, y: number, rad: number, k: number) {
    if (!FW) return;
    k = Math.min(k, 0.95);
    const cw = W / FW, ch = H / FH, gx = x / cw - 0.5, gy = y / ch - 0.5, rx = rad / cw, ry = rad / ch;
    const x0 = Math.max(0, Math.ceil(gx - rx)), x1 = Math.min(FW - 1, Math.floor(gx + rx));
    const y0 = Math.max(0, Math.ceil(gy - ry)), y1 = Math.min(FH - 1, Math.floor(gy + ry));
    for (let j = y0; j <= y1; j++) {
      const dy = (j - gy) / ry;
      for (let i = x0; i <= x1; i++) {
        const dx = (i - gx) / rx, d2 = dx * dx + dy * dy;
        if (d2 >= 1) continue;
        fog[j * FW + i] *= 1 - k * (1 - sstep(0.45, 1, Math.sqrt(d2)));
      }
    }
    fogLive = true;
  }
  let fogCap = 1;
  function fogStep(dt: number, cap = 1) {
    if (cap !== fogCap) { fogCap = cap; fogLive = true; }
    if (!fogLive) return;
    const k = dt / FOG_TIME;
    let open = false;
    for (let i = 0; i < fog.length; i++) {
      let f = fog[i];
      // Fog over the cap clears four times as fast as it grows.
      if (f > cap) { f = Math.max(cap, f - 4 * k); fog[i] = f; open = true; }
      else if (f < cap) { f = Math.min(cap, f + k * fogRate[i]); fog[i] = f; open = true; }
      fogBytes[i] = f * 255 + 0.5;
    }
    fogLive = open;
    fogDirty = true;
  }

  /* ---------- wiping ---------- */
  const brush = (type = '') => clamp(Math.sqrt(W * H) * 0.036, 20, 36) * (type === 'touch' ? 1.2 : 1);
  function wipeAt(x: number, y: number, R: number) {
    fogCut(x, y, R, 0.55);
    eraseQ.push(x * pr, y * pr, R * pr, 0, R * pr, R * pr);
    dryQ.push(x * pr, y * pr, R * pr, 0, R * pr, R * pr);
    for (const s of streams) s.pts = s.pts.filter(p => Math.hypot(p.x - x, p.y - y) > R);
    for (const d of drops) {
      if (d.dead) continue;
      const v = VIS * d.r, dx = d.x - x, dy = d.y - y, dist = Math.hypot(dx, dy), edge = R + v * 0.6;
      if (dist >= edge) continue;
      if (dist < R * 0.75 || v < 2) { d.dead = true; continue; }
      // Water at the stroke's edge is shoved aside and may pool.
      const k = edge / (dist || 1);
      d.x = x + dx * k;
      d.y = y + dy * k;
      d.fresh = true;
    }
  }
  function wipeSeg(x0: number, y0: number, x1: number, y1: number, R: number) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (R * 0.3)));
    for (let k = 1; k <= n; k++) wipeAt(lerp(x0, x1, k / n), lerp(y0, y1, k / n), R);
  }
  // Arrow keys sweep stripes outward from the middle.
  interface Sweep {
    horiz: boolean; dir: number; lane: number; R: number;
    t: number; dur: number; bow: number; px: number | null; py: number | null;
  }
  const sweeps: Sweep[] = [], lanes = { h: 0, v: 0 };
  function laneAt(n: number, span: number, R: number) {
    const gap = 1.7 * R, most = Math.max(0, Math.floor((span / 2 - R * 0.6) / gap)), i = n % (2 * most + 1);
    return span / 2 + (i === 0 ? 0 : i % 2 ? (i + 1) / 2 : -i / 2) * gap;
  }
  function sweep(key: string) {
    if (!W) return;
    const R = brush() * 1.15, horiz = key === 'ArrowLeft' || key === 'ArrowRight';
    const dir = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
    const lane = horiz ? laneAt(lanes.h++, H, R) : laneAt(lanes.v++, W, R);
    sweeps.push({ horiz, dir, lane, R, t: 0, dur: 0.6, bow: rand(-0.35, 0.35) * R, px: null, py: null });
  }
  function stepSweeps(dt: number) {
    for (let i = sweeps.length - 1; i >= 0; i--) {
      const s = sweeps[i];
      s.t = Math.min(1, s.t + dt / s.dur);
      const e = s.t < 0.5 ? 2 * s.t * s.t : 1 - (2 - 2 * s.t) ** 2 / 2;
      const span = s.horiz ? W : H, a = -s.R + (span + 2 * s.R) * (s.dir > 0 ? e : 1 - e);
      // A hand's stroke bows a little.
      const b = s.lane + Math.sin(e * Math.PI) * s.bow;
      const x = s.horiz ? a : b, y = s.horiz ? b : a;
      if (s.px != null && s.py != null) {
        wipeSeg(s.px, s.py, x, y, s.R);
        squeak(Math.hypot(x - s.px, y - s.py) / Math.max(dt, 1e-3));
      }
      s.px = x;
      s.py = y;
      if (s.t >= 1) sweeps.splice(i, 1);
    }
  }

  /* ---------- layout ---------- */
  function layoutGlass(w: number, h: number) {
    const oW = W, oH = H, oS = S;
    W = w;
    H = h;
    S = clamp(Math.sqrt(w * h) / 870, 0.62, 1.2);
    // Our drop shows 0.41 of its radius; the model's shows 0.3.
    RK = 0.73 * S;
    R_MIN = 20 * RK;
    R_MAX = 50 * RK;
    G = 1.1 * R_MAX + 2;
    area = (w * h) / REF;
    // Drops keep their place on the glass, in proportion.
    streams = [];
    if (oW) for (const d of drops) { d.x *= w / oW; d.y *= h / oH; d.r *= S / oS; }
    regridFog(w, h);
    buildAff();
  }
  function seedGlass(rt: WetDrive) {
    drops = [];
    streams = [];
    for (let n = Math.round(240 * area), i = 0; i < n; i++) {
      const r = R_MIN * 0.5 + (R_MAX * 0.75 - R_MIN * 0.5) * Math.random() ** 3;
      const d = makeDrop({ x: Math.random() * W, y: Math.random() * H, r });
      if (d) drops.push(d);
    }
    // A few seconds of rain have already run.
    for (let k = 0; k < 150; k++) step(1 / 60, rt);
  }

  /* ---------- WebGL ---------- */
  interface Programs { drop: WetProgram; comp: WetProgram }
  interface Target {
    tex: WebGLTexture | null;
    fb: WebGLFramebuffer | null;
    w: number;
    h: number;
  }
  let gl: WebGL2RenderingContext, P: Programs;
  let emptyVao: WebGLVertexArrayObject | null = null, dropVao: WebGLVertexArrayObject | null = null;
  let quadBuf: WebGLBuffer | null = null, instBuf: WebGLBuffer | null = null, instCap = 0;
  let fogTex: WebGLTexture | null = null, dropTex: WebGLTexture | null = null;
  let mist: Target, wet: Target, films: Target;
  let inst = new Float32Array(6 * 4096);
  // Film's speed map: off until the host asks for it.
  let speedOn = false, speedT: Target | null = null, speedP: WetProgram | null = null;
  let speedVao: WebGLVertexArrayObject | null = null, speedBuf: WebGLBuffer | null = null;
  let speedInst = new Float32Array(8 * 1024);
  const speedWas = new WeakMap<Drop, [number, number]>();

  function compile(vs: string, fs: string): WetProgram {
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type) as WebGLShader;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const p = gl.createProgram() as WebGLProgram, v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.linkProgram(p);
    return { p, v, f, u: {} };
  }
  function uni(prog: WetProgram, names: string[]) {
    for (const n of names) prog.u[n] = gl.getUniformLocation(prog.p, n);
  }
  function texParams(min: number) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, min === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function target(w: number, h: number, fmt: number, filter: number, mips = false): Target {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, fmt, w, h);
    texParams(filter);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fb, w, h };
  }
  function freeTarget(t: Target | undefined) {
    if (!t) return;
    gl.deleteTexture(t.tex);
    gl.deleteFramebuffer(t.fb);
  }

  // Compiles the pane's programs; the host waits for the link, then calls finish.
  function init(g: WebGL2RenderingContext): WetProgram[] {
    gl = g;
    // A new context drops the old speed objects with the rest.
    speedP = speedT = speedVao = speedBuf = null;
    P = { drop: compile(DROP_VS, DROP_FS), comp: compile(TRI, COMP_FS) };
    return [P.drop, P.comp];
  }
  // Sets uniforms, the drop bitmap, the vertex arrays and the fog texture.
  function finish() {
    uni(P.drop, ['uRes', 'uMode', 'uAmt', 'uDrop']);
    uni(P.comp, ['uSharp', 'uSoft', 'uWet', 'uMist', 'uFog', 'uFilm', 'uTime', 'uRes', 'uPull', 'uPr', 'uHaze', 'uLin']);
    gl.useProgram(P.comp.p);
    ['uSharp', 'uSoft', 'uWet', 'uMist', 'uFog'].forEach((n, i) => gl.uniform1i(P.comp.u[n], i));
    gl.uniform3fv(P.comp.u.uHaze, opts.haze);
    gl.uniform1i(P.comp.u.uFilm, 6);
    gl.useProgram(P.drop.p);
    gl.uniform1i(P.drop.u.uDrop, 5);
    dropTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, dropTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, dropBitmap());
    gl.generateMipmap(gl.TEXTURE_2D);
    texParams(gl.LINEAR_MIPMAP_LINEAR);
    gl.activeTexture(gl.TEXTURE0);

    emptyVao = gl.createVertexArray();
    quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const corner = () => {
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    };
    dropVao = gl.createVertexArray();
    gl.bindVertexArray(dropVao);
    corner();
    instBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    instCap = inst.length;
    gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
    [[1, 4, 0], [2, 2, 16]].forEach(([loc, n, off]) => {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 24, off);
      gl.vertexAttribDivisor(loc, 1);
    });
    gl.bindVertexArray(null);

    fogTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, fogTex);
    texParams(gl.LINEAR);
    if (FW) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, FW, FH, 0, gl.RED, gl.UNSIGNED_BYTE, null);
    fogDirty = true;
    if (speedOn) speedInit();
  }
  // A fresh canvas gets fresh targets and a fresh mist.
  function alloc(w: number, h: number) {
    [mist, wet, films].forEach(freeTarget);
    cw = w;
    ch = h;
    mist = target(cw, ch, gl.RGBA8, gl.NEAREST);
    wet = target(cw, ch, gl.RGBA8, gl.NEAREST);
    films = target(cw, ch, gl.RG8, gl.LINEAR);
    speedAlloc();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    mistQ.length = 0;
    burst(Math.round(6000 * area));
  }

  function dropAttribs(base: number) {
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, base * 24);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 24, base * 24 + 16);
  }
  function drawRange(mode: number, base: number, n: number) {
    if (!n) return;
    gl.uniform1i(P.drop.u.uMode, mode);
    dropAttribs(base);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }
  let decayAcc = 0, dryAcc = 0;

  // The speed map is half size and needs a float colour target.
  function speedAlloc() {
    freeTarget(speedT ?? undefined);
    speedT = null;
    if (!speedOn || !gl.getExtension('EXT_color_buffer_float')) return;
    const t = target(Math.max(1, cw >> 1), Math.max(1, ch >> 1), gl.RG16F, gl.LINEAR);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) speedT = t;
    else freeTarget(t);
  }
  function speedInit() {
    speedP = compile(SPEED_VS, SPEED_FS);
    uni(speedP, ['uRes']);
    speedVao = gl.createVertexArray();
    gl.bindVertexArray(speedVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    speedBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, speedBuf);
    gl.bufferData(gl.ARRAY_BUFFER, speedInst.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 32, 16);
    gl.vertexAttribDivisor(2, 1);
    gl.bindVertexArray(null);
  }
  // Each moving drop covers the path it ran since the last frame.
  function drawSpeed(dt: number) {
    if (!speedT || !speedP) return;
    let n = 0;
    for (const d of drops) {
      if (d.dead) continue;
      const was = speedWas.get(d);
      speedWas.set(d, [d.x, d.y]);
      if (!was || dt <= 0) continue;
      const dx = d.x - was[0], dy = d.y - was[1];
      if (dx * dx + dy * dy < 0.01) continue;
      if (speedInst.length < (n + 1) * 8) { const grown = new Float32Array(speedInst.length * 2); grown.set(speedInst); speedInst = grown; }
      const q = n++ * 8;
      speedInst.set([was[0] * pr, was[1] * pr, d.x * pr, d.y * pr, 0.6 * d.r * pr, (dx * pr) / cw / dt, (-dy * pr) / ch / dt, 0], q);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, speedT.fb);
    gl.viewport(0, 0, speedT.w, speedT.h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!n) return;
    gl.useProgram(speedP.p);
    gl.uniform2f(speedP.u.uRes, cw, ch);
    gl.bindVertexArray(speedVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, speedBuf);
    if (speedInst.byteLength > (gl.getBufferParameter(gl.ARRAY_BUFFER, gl.BUFFER_SIZE) as number)) gl.bufferData(gl.ARRAY_BUFFER, speedInst.byteLength, gl.DYNAMIC_DRAW);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, speedInst, 0, n * 8);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }

  // Draws drops, mist and fog over the host's two street views.
  function render(sharpTex: WebGLTexture | null, softTex: WebGLTexture | null, dt = 0, out?: WetOut) {
    // One buffer holds mist, erasers, sheets, film and drops.
    const nm = mistQ.length / 6, ne = eraseQ.length / 6;
    const film = [thinQ, thickQ, flowQ, dryQ], nf = film.map(q => q.length / 6);
    const need = (nm + ne + nf[0] + nf[1] + nf[2] + nf[3] + drops.length + 1) * 6;
    if (inst.length < need) inst = new Float32Array(Math.ceil(need * 1.5));
    inst.set(mistQ, 0);
    inst.set(eraseQ, nm * 6);
    let o = (nm + ne) * 6;
    decayAcc += dt;
    // Old mist slowly dries, so the glass never saturates.
    const decay = decayAcc >= 0.5;
    if (decay) decayAcc = 0;
    inst.set([cw / 2, ch / 2, cw, 0, ch, ch], o);
    o += 6;
    // The film's parts follow, each from its own base.
    const base = film.map(q => { const at = o / 6; inst.set(q, o); o += q.length; return at; });
    const db = o / 6;
    for (const d of drops) {
      if (d.dead) continue;
      // Spread widens a drop, and stretches it taller.
      const h = 0.78 * d.r * (1 + d.sy) * pr;
      inst[o++] = d.x * pr;
      inst[o++] = d.y * pr;
      inst[o++] = 0.52 * d.r * (1 + d.sx) * pr;
      inst[o++] = d.rot;
      // Speed and wind draw a tail; a fast drop turns teardrop.
      inst[o++] = h * (1 + tailOf(d));
      inst[o++] = h;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    if (inst.length > instCap) { instCap = inst.length; gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW); }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, o);
    const nd = o / 6 - db;
    mistQ.length = 0;
    eraseQ.length = 0;
    thinQ.length = thickQ.length = dryQ.length = 0;

    // A host that shares the context may have used unit 5.
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, dropTex);
    gl.activeTexture(gl.TEXTURE0);
    gl.useProgram(P.drop.p);
    gl.uniform2f(P.drop.u.uRes, cw, ch);
    gl.bindVertexArray(dropVao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, mist.fb);
    gl.viewport(0, 0, cw, ch);
    // Spray lands over the mist; moving drops cut it away.
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    drawRange(0, 0, nm);
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    drawRange(1, nm, ne);
    if (decay) { gl.uniform1f(P.drop.u.uAmt, 0.016); drawRange(2, nm + ne, 1); }
    // Drops are stamped fresh each frame.
    gl.bindFramebuffer(gl.FRAMEBUFFER, wet.fb);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    drawRange(0, db, nd);
    // The film keeps its water; streams draw fresh each frame.
    gl.bindFramebuffer(gl.FRAMEBUFFER, films.fb);
    gl.colorMask(false, true, false, false);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.blendEquation(gl.MAX);
    gl.uniform1f(P.drop.u.uAmt, 0.85 - 0.35 * wind);
    drawRange(3, base[2], nf[2]);
    gl.colorMask(true, false, false, false);
    gl.uniform1f(P.drop.u.uAmt, 0.45 * (1 - 0.6 * wind));
    drawRange(3, base[0], nf[0]);
    gl.uniform1f(P.drop.u.uAmt, 0.75 * (1 - 0.55 * wind));
    drawRange(3, base[1], nf[1]);
    // Still air: smears last 11 to 19 s. Wind dries them sooner.
    dryAcc += dt;
    if (dryAcc >= 0.1 / (1 + 4 * wind)) {
      dryAcc = 0;
      gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform1f(P.drop.u.uAmt, 1 / 255);
      drawRange(4, nm + ne, 1);
    }
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    drawRange(1, base[3], nf[3]);
    gl.colorMask(true, true, true, true);
    gl.disable(gl.BLEND);
    drawSpeed(dt);

    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, films.tex);
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, fogTex);
    if (fogDirty) {
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, FW, FH, gl.RED, gl.UNSIGNED_BYTE, fogBytes);
      // The host's own uploads expect the default row alignment.
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      fogDirty = false;
    }
    [sharpTex, softTex, wet.tex, mist.tex].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null);
    gl.viewport(0, 0, out ? out.w : cw, out ? out.h : ch);
    gl.useProgram(P.comp.p);
    gl.uniform2f(P.comp.u.uRes, cw, ch);
    gl.uniform1f(P.comp.u.uPull, 0.2 * cw);
    gl.uniform1f(P.comp.u.uPr, pr);
    gl.uniform1f(P.comp.u.uLin, out?.linear ? 1 : 0);
    gl.uniform1f(P.comp.u.uTime, filmT);
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return {
    get width() { return W; },
    get height() { return H; },
    brush,
    layout: layoutGlass,
    setPixelRatio(p: number) { pr = p; eraseQ.length = thinQ.length = thickQ.length = flowQ.length = dryQ.length = 0; },
    init, finish, alloc, render,
    // Sets the haze colour, in linear sRGB; the host's view picks it.
    setHaze(rgb: number[]) {
      opts.haze = rgb;
      if (!P) return;
      gl.useProgram(P.comp.p);
      gl.uniform3fv(P.comp.u.uHaze, rgb);
    },
    seed: seedGlass,
    advance(dt: number, rt: WetDrive) {
      // Reduced motion stops the film's scroll and wobble.
      if (!rt.reduce) filmT = (filmT + dt) % 1000;
      step(dt, rt);
      stepSweeps(dt);
      fogStep(dt, rt.fog ?? 1);
    },
    wipe: wipeAt,
    stroke: wipeSeg,
    sweep,
    // Film's speed map, or null: off, or no float target.
    get speed() { return speedT?.tex ?? null; },
    // Turns the speed map on or off; call it after finish().
    trackSpeed(on: boolean) {
      if (on === speedOn) return;
      speedOn = on;
      if (on && !speedP) speedInit();
      if (cw > 1) speedAlloc();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    dispose() {
      [mist, wet, films].forEach(freeTarget);
      freeTarget(speedT ?? undefined);
      if (speedP) gl.deleteProgram(speedP.p);
      gl.deleteBuffer(speedBuf);
      gl.deleteVertexArray(speedVao);
      gl.deleteTexture(fogTex);
      gl.deleteTexture(dropTex);
      gl.deleteBuffer(quadBuf);
      gl.deleteBuffer(instBuf);
      gl.deleteVertexArray(emptyVao);
      gl.deleteVertexArray(dropVao);
      gl.deleteProgram(P.drop.p);
      gl.deleteProgram(P.comp.p);
    },
  };
}
