// Cooling towers steam, method 5: lit puffs.
// Each puff keeps the wind it was born in and takes new wind slowly.
// Two passes per frame on the tower plane:
// a density map for the shadows, then the lit puffs, back to front.
import { program, uniforms, target } from '../../shared/gl.js';
import type { Prog, Target } from '../../shared/gl.js';
import { SMOKE, smConsts } from '../../shared/smoke.js';
import { SOURCES, LOOK, NOISE_GLSL, SUN_C, SKY_C, SUN_D } from './scene.ts';
import type { SteamMethod } from './scene.ts';

// The puffs live on 1.6 km across and 800 m up.
const ORIGIN = [-800, 0], DOMAIN = [1600, 800];
// Floats per puff in the instance buffer.
const STRIDE = 8;

/* ---------- shaders ---------- */
// One quad per puff; the corner comes from the vertex index.
const PUFF_VS = /* glsl */`#version 300 es
layout(location = 0) in vec4 aA;
layout(location = 1) in vec4 aB;
uniform vec2 uOrigin, uDom;
out vec2 vL, vP;
flat out vec4 vB;
flat out float vR;
void main() {
  vec2 c = vec2((gl_VertexID & 1) == 0 ? -1.0 : 1.0, (gl_VertexID & 2) == 0 ? -1.0 : 1.0);
  vL = c;
  vB = aB;
  vR = aA.z;
  vP = aA.xy + c * aA.z;
  gl_Position = vec4((vP - uOrigin) / uDom * 2.0 - 1.0, 0.0, 1.0);
}`;
// aA: x, y, radius, depth. aB: optical depth, seed, age, unused.

// The shadow map: each puff adds its depth through a soft ball.
const MAP_FS = /* glsl */`#version 300 es
precision highp float;
in vec2 vL, vP;
flat in vec4 vB;
flat in float vR;
out vec4 outC;
void main() {
  float l2 = dot(vL, vL);
  if (l2 >= 1.0) discard;
  outC = vec4(vB.x * pow(1.0 - l2, 0.8), 0.0, 0.0, 0.0);
}`;

// The lit puff: billows from noise, light through the map and the ball.
const LIT_FS = /* glsl */`#version 300 es
precision highp float;
in vec2 vL, vP;
flat in vec4 vB;
flat in float vR;
out vec4 outC;
uniform sampler2D tMap;
uniform vec2 uOrigin, uDom;
uniform vec3 uS, uSunC, uSkyC;
uniform float uTime;
${SMOKE}
${smConsts(LOOK)}
${NOISE_GLSL}
float mapAt(vec2 P) {
  vec2 q = (P - uOrigin) / uDom;
  return texture(tMap, q).r;
}
void main() {
  float l2 = dot(vL, vL);
  if (l2 >= 1.0) discard;
  float seed = vB.y, age = vB.z;
  // Billows in the puff's own frame; they roll slowly with age.
  float ang = seed * 6.2832 + age * 0.03 * (fract(seed * 7.0) - 0.5);
  mat2 rot = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
  vec2 lp = rot * vL;
  vec3 np = vec3(lp * 1.7 + seed * 31.0, age * 0.06 + seed * 5.0);
  float n = cvFbm(np);
  float nf = cvN(np * 3.7 + 11.0);
  // A ball, eaten at the edge by the noise: cauliflower lobes.
  float ball = sqrt(1.0 - l2);
  float dens = smoothstep(0.05, 0.7, ball + (n - 0.5) * 1.6 + (nf - 0.5) * 0.35);
  float tau = vB.x * dens * (0.75 + 0.5 * n);
  if (tau < 0.004) discard;
  float a = 1.0 - exp(-tau);
  // The bumped ball normal; the noise slope tilts it.
  vec2 g = vec2(dFdx(n), dFdy(n)) * vR * 0.9;
  vec3 nrm = normalize(vec3(vL * 0.85 - g, ball * 0.85 + 0.15));
  // Depth toward the sun: the other puffs on the map, then this ball.
  vec2 sd = normalize(uS.xy + vec2(1e-4));
  float toSun = 0.0;
  for (int k = 1; k <= 5; k++) {
    float s = float(k * k) * 7.0;
    toSun += mapAt(vP + sd * s) * float(2 * k - 1) * 7.0;
  }
  toSun = toSun / 700.0 + mapAt(vP) * 0.6 * abs(uS.z);
  toSun += min(tau, 2.0) * (0.55 - 0.45 * dot(nrm, uS));
  float L = smLight(toSun * smAbsorb, smMulti, smPowder, smAmbient);
  // Steam above shades the sky light; the bellies go grey-blue.
  float over = mapAt(vP + vec2(0.0, 40.0)) + mapAt(vP + vec2(0.0, 110.0));
  vec3 sky = uSkyC * 1.8 * exp(-over * 0.06) * (0.7 + 0.3 * nrm.y);
  vec3 col = uSunC * L * smPhase(uS.z, smG) * 12.56637 + sky;
  outC = vec4(col * a, a);
}`;

const STEAM_GLSL = /* glsl */`
uniform sampler2D tPuffs;
uniform vec2 uOrigin, uDom;
// The lit puffs at P, premultiplied.
vec4 steam(vec2 P, vec3 S, vec3 ro, vec3 rd) {
  vec2 q = (P - uOrigin) / uDom;
  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return vec4(0.0);
  vec4 c = texture(tPuffs, q);
  // Fine grain on the thin edges, finer than the puff target.
  float f = 0.75 + 0.5 * cvFbm(vec3(P / 9.0, uTime * 0.05));
  return c * mix(f, 1.0, c.a);
}
`;

/* ---------- the flow, on the CPU ---------- */
// A smooth swirl field: soft eddies that drift.
function swirl(x: number, y: number, t: number): [number, number] {
  const a = Math.sin(x * 0.011 + t * 0.21) * Math.cos(y * 0.013 - t * 0.17);
  const b = Math.sin(y * 0.027 + x * 0.019 + t * 0.33) * 0.6;
  const c = Math.cos(x * 0.031 - y * 0.023 - t * 0.29) * 0.4;
  return [a + c, b - a * 0.5];
}
// Plain value noise in 1D for the feed surge.
function hash(n: number) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
function noise1(x: number) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; }

export interface PuffSteamOptions {
  /** The most puffs alive at once. */
  count: number;
  /** Puffs born per second at each tower. */
  rate: number;
  /** The lit target size, in texels. */
  res: [number, number];
}

/** The puff steam. */
export function puffSteam({ count, rate, res }: PuffSteamOptions): SteamMethod {
  const N = count;
  // One field per puff, in flat arrays.
  const px = new Float32Array(N), py = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
  const pr = new Float32Array(N), pz = new Float32Array(N), age = new Float32Array(N), tau0 = new Float32Array(N);
  const seed = new Float32Array(N), pw = new Float32Array(N), mass = new Float32Array(N);
  // Each puff's start radius and heat, from its source.
  const r0 = new Float32Array(N), heat = new Float32Array(N);
  const order = new Uint32Array(N), inst = new Float32Array(N * STRIDE);
  let alive = 0, simT = 0;
  const debt = new Float32Array(SOURCES.length);
  let gl: WebGL2RenderingContext | null = null;
  let mapT: Target | null = null, litT: Target | null = null;
  let mapP: Prog | null = null, litP: Prog | null = null;
  let vao: WebGLVertexArrayObject | null = null, buf: WebGLBuffer | null = null;

  // The wind is weaker near the ground.
  const windAt = (w: number, y: number) => w * (0.45 + 0.55 * Math.min(1, Math.max(0, y / 350)));

  function spawn(i: number, w: number) {
    if (alive >= N) return;
    const k = alive++, q = SOURCES[i];
    px[k] = q.x + (Math.random() * 2 - 1) * q.mouth * 0.6;
    py[k] = q.top + Math.random() * 2;
    vx[k] = windAt(w, q.top) * 0.25;
    // The exit jet: a stack spews fast, a tower breathes slowly.
    vy[k] = q.speed * (0.85 + Math.random() * 0.3);
    // A puff starts at about the mouth width, never below 6 m.
    pr[k] = r0[k] = Math.max(6, q.mouth * (0.7 + Math.random() * 0.3));
    heat[k] = q.heat;
    pz[k] = (Math.random() - 0.5) * 50;
    age[k] = 0;
    tau0[k] = 0.5 + Math.random() * 0.3;
    seed[k] = Math.random();
    pw[k] = w;
    mass[k] = 1;
  }
  function kill(k: number) {
    const j = --alive;
    r0[k] = r0[j]; heat[k] = heat[j];
    px[k] = px[j]; py[k] = py[j]; vx[k] = vx[j]; vy[k] = vy[j]; pr[k] = pr[j]; pz[k] = pz[j];
    age[k] = age[j]; tau0[k] = tau0[j]; seed[k] = seed[j]; pw[k] = pw[j]; mass[k] = mass[j];
  }

  // One step of the puffs, with no drawing.
  function move(dt: number, w: number) {
    simT += dt;
    const gale = Math.abs(w) / 14;
    // A gale mixes in dry air sooner, so the steam goes faster.
    const evap = 0.011 + 0.03 * gale;
    for (let i = 0; i < SOURCES.length; i++) {
      // The feed surges, so the plume comes out in lumps.
      const surge = 0.35 + 1.3 * noise1(simT * 0.5 + i * 13.7);
      debt[i] += dt * rate * SOURCES[i].rate * surge;
      while (debt[i] >= 1) { debt[i] -= 1; spawn(i, w); }
    }
    for (let k = alive - 1; k >= 0; k--) {
      const a = age[k] += dt;
      // The puff's own wind follows the real wind; old puffs follow slowly.
      pw[k] += (w - pw[k]) * (1 - Math.exp(-dt * 0.35 / (1 + a * 0.12)));
      const target = windAt(pw[k], py[k]);
      const [sx, sy] = swirl(px[k], py[k], simT);
      const eddy = 0.6 + pr[k] * 0.02;
      vx[k] += (target + sx * eddy - vx[k]) * (1 - Math.exp(-dt * 0.5));
      // Heat lifts the young puff; a bent plume rises less.
      const lift = 5.5 * Math.sqrt(heat[k]) * Math.exp(-a / 40) / (1 + gale * 1.6) + 0.4;
      // A fast jet loses its push in a few seconds, then heat takes over.
      const grip = vy[k] > lift ? 0.9 : 0.6;
      vy[k] += (lift + sy * eddy * 0.7 - vy[k]) * (1 - Math.exp(-dt * grip));
      px[k] += vx[k] * dt;
      py[k] += vy[k] * dt;
      // Air mixes in: the puff grows, fast while young and in a gale.
      // A jet mixes in air faster than a slow breath.
      pr[k] += dt * (1.6 * Math.exp(-a / 25) + 0.3 + 0.25 * gale + 0.05 * Math.abs(vy[k]));
      mass[k] *= Math.exp(-dt * evap);
      // A puff dies once it is too thin to see.
      if (mass[k] * Math.pow(r0[k] / pr[k], 1.9) < 0.012 || a > 120 || px[k] < -900 || px[k] > 900 || py[k] > 880) kill(k);
    }
  }

  // Draws both passes into the plane targets.
  function render() {
    if (!gl || !mapT || !litT || !mapP || !litP || !vao || !buf) return;
    const g = gl;
    // Far puffs first.
    for (let k = 0; k < alive; k++) order[k] = k;
    const sub = order.subarray(0, alive);
    sub.sort((a, b) => pz[a] - pz[b]);
    for (let n = 0; n < alive; n++) {
      const k = sub[n], o = n * STRIDE;
      // Spread thins the puff fast: a ball's column falls near r squared.
      const thin = Math.pow(r0[k] / pr[k], 1.9);
      inst[o] = px[k]; inst[o + 1] = py[k]; inst[o + 2] = pr[k]; inst[o + 3] = pz[k];
      inst[o + 4] = tau0[k] * mass[k] * thin; inst[o + 5] = seed[k]; inst[o + 6] = age[k]; inst[o + 7] = 0;
    }
    g.bindBuffer(g.ARRAY_BUFFER, buf);
    g.bufferSubData(g.ARRAY_BUFFER, 0, inst, 0, alive * STRIDE);
    g.bindVertexArray(vao);
    g.enable(g.BLEND);
    g.disable(g.DEPTH_TEST);
    // Pass 1: the shadow map, added up.
    g.bindFramebuffer(g.FRAMEBUFFER, mapT.fb);
    g.viewport(0, 0, mapT.w, mapT.h);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT);
    g.blendFunc(g.ONE, g.ONE);
    g.useProgram(mapP.p);
    g.uniform2fv(mapP.u.uOrigin, ORIGIN);
    g.uniform2fv(mapP.u.uDom, DOMAIN);
    g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, alive);
    // Pass 2: the lit puffs, laid over, back to front.
    g.bindFramebuffer(g.FRAMEBUFFER, litT.fb);
    g.viewport(0, 0, litT.w, litT.h);
    g.clear(g.COLOR_BUFFER_BIT);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.useProgram(litP.p);
    g.uniform2fv(litP.u.uOrigin, ORIGIN);
    g.uniform2fv(litP.u.uDom, DOMAIN);
    g.uniform3fv(litP.u.uS, SUN_D);
    g.uniform3fv(litP.u.uSunC, SUN_C);
    g.uniform3fv(litP.u.uSkyC, SKY_C);
    g.uniform1f(litP.u.uTime, simT);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, mapT.tex);
    g.uniform1i(litP.u.tMap, 0);
    g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, alive);
    // Hand the context back as the runner expects it.
    g.disable(g.BLEND);
    g.bindVertexArray(null);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.bindTexture(g.TEXTURE_2D, null);
  }

  return {
    glsl: STEAM_GLSL,
    textures: { tPuffs: () => (litT ? litT.tex : null) },
    uniforms: { uOrigin: () => ORIGIN, uDom: () => DOMAIN },
    boot(context) {
      gl = context;
      if (!context.getExtension('EXT_color_buffer_float')) throw new Error('puffs: no float targets');
      mapT = target(context, res[0] >> 2, res[1] >> 2, { format: context.RGBA16F, check: true });
      litT = target(context, res[0], res[1], { format: context.RGBA16F, check: true });
      context.bindFramebuffer(context.FRAMEBUFFER, null);
      const mk = (fs: string) => {
        const p = program(context, PUFF_VS, fs);
        if (!context.getProgramParameter(p.p, context.LINK_STATUS)) throw new Error('puffs: ' + (context.getShaderInfoLog(p.f) || context.getShaderInfoLog(p.v) || 'link failed'));
        return uniforms(context, p);
      };
      mapP = mk(MAP_FS);
      litP = mk(LIT_FS);
      vao = context.createVertexArray();
      buf = context.createBuffer();
      context.bindVertexArray(vao);
      context.bindBuffer(context.ARRAY_BUFFER, buf);
      context.bufferData(context.ARRAY_BUFFER, inst.byteLength, context.DYNAMIC_DRAW);
      for (let a = 0; a < 2; a++) {
        context.enableVertexAttribArray(a);
        context.vertexAttribPointer(a, 4, context.FLOAT, false, STRIDE * 4, a * 16);
        context.vertexAttribDivisor(a, 1);
      }
      context.bindVertexArray(null);
    },
    step(dt, windMs) {
      move(dt, windMs);
      render();
    },
    // A fresh sky: two minutes of puffs at once.
    warm(windMs) {
      alive = 0;
      for (let t = 0; t < 120; t += 0.25) move(0.25, windMs);
      render();
    },
  };
}
