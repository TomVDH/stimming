// Rose window renderer: raw WebGL2, ten small programs, the shared bounced light, then bloom.
// On demand, per view and size: the light of each burning sconce.
// Once: the glass bake. Per view and size: the G-buffer. Per sun move: the light map.
// Per light change: the bounced light, from WebGPU rays (rays.js) or the shared probes.
// Each frame: haze at half size, shade, motes, bloom, grade.
import { TRI_VS, program, linked, target, free, bind, tri, to } from '../shared/gl.js';
import { bloomChain } from '../shared/glow.js';
import { makeProbeGI } from '../shared/probegi.js';
import { makeRays } from './rays.js';
import { shadersFor } from './shaders.js';
import { SCONCES } from './candles.js';

const NOISE_N = 32;
// Tileable value noise, two octaves, in a 32-cube.
function noiseCube() {
  const N = NOISE_N, out = new Uint8Array(N * N * N);
  const lat = (P, seed) => { const a = new Float32Array(P * P * P); let s = seed; for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647; } return a; };
  const oct = [[8, lat(8, 91), 0.62], [16, lat(16, 517), 0.38]];
  const sm = t => t * t * (3 - 2 * t);
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0;
    for (const [P, L, w] of oct) {
      const f = P / N, fx = x * f, fy = y * f, fz = z * f;
      const ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz);
      const tx = sm(fx - ix), ty = sm(fy - iy), tz = sm(fz - iz);
      const g = (a, b, c) => L[((c % P) * P + (b % P)) * P + (a % P)];
      const l = (a, b, t) => a + (b - a) * t;
      v += w * l(
        l(l(g(ix, iy, iz), g(ix + 1, iy, iz), tx), l(g(ix, iy + 1, iz), g(ix + 1, iy + 1, iz), tx), ty),
        l(l(g(ix, iy, iz + 1), g(ix + 1, iy, iz + 1), tx), l(g(ix, iy + 1, iz + 1), g(ix + 1, iy + 1, iz + 1), tx), ty), tz);
    }
    out[(z * N + y) * N + x] = Math.round(v * 255);
  }
  return out;
}

// Two float targets on one framebuffer: normal and depth, albedo and occlusion.
function gTarget(gl, w, h) {
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  const tex = [0, 1].map(i => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
    return t;
  });
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  return { fb, tex, w, h };
}
function freeG(gl, g) { if (!g) return; g.tex.forEach(t => gl.deleteTexture(t)); gl.deleteFramebuffer(g.fb); }

// room: one of rooms/*.js.
// giValues, rayValues: each GI model's numbers, from the presets and the Dev sheet.
// model: 'rays' or 'probes'. onModel: hears the model that runs.
export async function makeRenderer(gl, room, { giValues, rayValues, model, onModel }) {
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float targets');
  const { GLASS_FS, GBUF_FS, LIGHT_FS, GI_SCENE, GI_LIGHT, bounceFS, CANDLE_FS, HAZE_FS, SHADE_FS, MOTE_VS, MOTE_FS, FLAME_VS, FLAME_FS, FINAL_FS } = shadersFor(room);
  const flameAt = i => room.lamps[i];
  const FLAME = room.glow.color;
  // The preset doubles the sun's bounce; this half keeps the lamps' bounce true.
  const FLAME_BOUNCE = FLAME.map(c => c * 0.5);
  // The light map spans the glass map.
  const LIGHT_TEXEL = room.glassWidth / room.lightSize[0];
  // One model of the bounced light runs at a time; each one builds at its first use.
  let probes = null, rays = null, active = '';
  async function buildProbes() {
    const gi = makeProbeGI(gl, { ...room.probes, scene: GI_SCENE, light: GI_LIGHT, lamps: room.lamps, values: giValues });
    const { bounce } = await linked(gl, { bounce: program(gl, TRI_VS, bounceFS(gi.glsl)), ...gi.programs });
    probes = { gi, bounce };
  }
  async function buildRays() {
    if (!room.wgsl) return;
    rays = await makeRays(gl, room, { values: rayValues, flame: FLAME_BOUNCE, lost: () => use('probes').then(() => { rays = null; }) })
      .catch(err => { console.warn('Rose window: no ray-traced light.', err); return null; });
  }
  // Picks the model. The rays give way to the probes when WebGPU is missing.
  async function use(want) {
    if (want === 'rays' && !rays) {
      await buildRays();
      if (rays) { rays.glass(glass); if (cam) rays.size(W, H, cam); }
    }
    const next = want === 'rays' && rays ? 'rays' : 'probes';
    if (next === 'probes' && !probes) await buildProbes();
    if (next === active) return;
    active = next;
    lightStale = viewStale = true;
    onModel?.(next);
  }
  const base = linked(gl, {
    glass: program(gl, TRI_VS, GLASS_FS),
    gbuf: program(gl, TRI_VS, GBUF_FS),
    light: program(gl, TRI_VS, LIGHT_FS),
    candle: program(gl, TRI_VS, CANDLE_FS),
    haze: program(gl, TRI_VS, HAZE_FS),
    shade: program(gl, TRI_VS, SHADE_FS),
    mote: program(gl, MOTE_VS, MOTE_FS),
    flame: program(gl, FLAME_VS, FLAME_FS),
    final: program(gl, TRI_VS, FINAL_FS),
  });
  const [P] = await Promise.all([base, model === 'rays' ? buildRays() : buildProbes()]);
  const empty = gl.createVertexArray();
  const bloom = bloomChain(gl, { max: 6 });

  const noise = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, noise);
  gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R8, NOISE_N, NOISE_N, NOISE_N);
  gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, NOISE_N, NOISE_N, NOISE_N, gl.RED, gl.UNSIGNED_BYTE, noiseCube());
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const bindNoise = (prog, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_3D, noise);
    gl.uniform1i(prog.u.uNoise, unit);
  };

  // The window bakes once, with mips for the blur by distance.
  const glass = target(gl, ...room.glassSize, { mips: true });
  gl.useProgram(P.glass.p);
  gl.disable(gl.BLEND);
  tri(gl, glass, empty);
  gl.bindTexture(gl.TEXTURE_2D, glass.tex);
  gl.generateMipmap(gl.TEXTURE_2D);
  rays?.glass(glass);
  const light = target(gl, ...room.lightSize, { mips: true });

  let W = 0, H = 0, cam = null, G = null, hdr = null, haze = null, half = null;
  // The probes light again on a light change; the view reads them again then, or after a cut.
  let lightStale = true, viewStale = true;
  const seen = new Float32Array(SCONCES);
  const camU = (prog) => {
    gl.uniform3fv(prog.u.uCam, cam.pos);
    gl.uniform3fv(prog.u.uR, cam.R);
    gl.uniform3fv(prog.u.uU, cam.U);
    gl.uniform3fv(prog.u.uF, cam.F);
    gl.uniform2f(prog.u.uTan, cam.tanX, cam.tanY);
  };

  // Three maps of four channels: one channel holds one sconce's light on the view.
  // They stay off the GPU until the first candle burns.
  const dark = target(gl, 1, 1, { filter: gl.NEAREST, clear: true });
  let cand = null;
  const baked = new Uint8Array(SCONCES);
  const lamps = new Float32Array(SCONCES * 4);
  const dropCandles = () => { cand?.forEach(t => free(gl, t)); cand = null; baked.fill(0); };
  function bakeCandles(level) {
    const c = P.candle;
    let ready = false;
    for (let i = 0; i < SCONCES; i++) {
      if (baked[i] || level[i] <= 0) continue;
      cand ??= [0, 1, 2].map(() => target(gl, W, H, { filter: gl.NEAREST, clear: true }));
      if (!ready) {
        ready = true;
        gl.useProgram(c.p);
        camU(c);
        gl.uniform1i(c.u.uZero, 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, G.tex[0]);
        gl.uniform1i(c.u.uG0, 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, G.tex[1]);
        gl.uniform1i(c.u.uG1, 1);
      }
      gl.uniform3fv(c.u.uFlameP, flameAt(i));
      gl.colorMask(i % 4 === 0, i % 4 === 1, i % 4 === 2, i % 4 === 3);
      tri(gl, cand[i >> 2]);
      baked[i] = 1;
    }
    gl.colorMask(true, true, true, true);
  }
  // Packs the burning sconces for the haze. Returns their count.
  function packLamps({ glow }) {
    let n = 0;
    for (let i = 0; i < SCONCES; i++) if (glow[i] > 0) lamps.set([...flameAt(i), glow[i]], 4 * n++);
    return n;
  }
  // The distance from the eye to the stone at one canvas pixel, y up.
  function depthAt(x, y) {
    if (!G || x < 0 || y < 0 || x >= W || y >= H) return 0;
    const px = new Float32Array(4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.fb);
    gl.readPixels(Math.floor(x), Math.floor(y), 1, 1, gl.RGBA, gl.FLOAT, px);
    return px[3];
  }

  // w, h: canvas pixels. c: the camera. Marches the stone once.
  function resize(w, h, c) {
    W = Math.max(2, w); H = Math.max(2, h); cam = c;
    gl.canvas.width = W; gl.canvas.height = H;
    freeG(gl, G); free(gl, hdr); free(gl, haze); free(gl, half); dropCandles();
    G = gTarget(gl, W, H);
    hdr = target(gl, W, H);
    haze = target(gl, Math.max(1, W >> 1), Math.max(1, H >> 1));
    half = target(gl, haze.w, haze.h);
    viewStale = true;
    rays?.size(W, H, cam);
    const g = P.gbuf;
    gl.useProgram(g.p);
    camU(g);
    gl.uniform1i(g.u.uZero, 0);
    bindNoise(g, 0);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.fb);
    gl.viewport(0, 0, W, H);
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // The light map: run when the sun or the moon moves. pale: 0 to 1, less colour.
  function relight(sun, pale = 0) {
    const l = P.light;
    gl.useProgram(l.p);
    gl.uniform1i(l.u.uZero, 0);
    gl.uniform3fv(l.u.uSun, sun);
    gl.uniform1f(l.u.uPale, pale);
    lightStale = true;
    bind(gl, l, 'uGlass', 0, glass);
    gl.disable(gl.BLEND);
    tri(gl, light, empty);
    gl.bindTexture(gl.TEXTURE_2D, light.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  const sunU = (prog, s, unit) => {
    gl.uniform3fv(prog.u.uSun, s.sun);
    gl.uniform1f(prog.u.uTexel, LIGHT_TEXEL);
    bind(gl, prog, 'uLight', unit, light);
  };

  // The bounce follows the candles' levels, not their flicker, so a steady room costs nothing.
  // Returns true while rays still gather light.
  function bounce(s) {
    if (active === 'rays') return rays.frame(s);
    const { level } = s.candles;
    if (level.some((k, i) => k !== seen[i])) { seen.set(level); lightStale = true; }
    if (lightStale) {
      probes.gi.light(prog => {
        sunU(prog, s, 6);
        gl.uniform3fv(prog.u.uSunC, s.sunC);
        gl.uniform3fv(prog.u.uWin, s.win);
      }, { level, color: FLAME_BOUNCE });
      lightStale = false;
      viewStale = true;
    }
    if (!viewStale) return false;
    viewStale = false;
    const { gi, bounce: b } = probes;
    gl.useProgram(b.p);
    camU(b);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, G.tex[0]);
    gl.uniform1i(b.u.uG0, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, G.tex[1]);
    gl.uniform1i(b.u.uG1, 1);
    gi.bind(b, 2);
    tri(gl, half, empty);
    return false;
  }
  function tuneGI(key, v) { giValues[key] = v; if (probes) probes.gi.values[key] = v; lightStale = true; }
  function tuneRays(key, v) { rayValues[key] = v; rays?.tune(key, v); }

  function frame(s) {
    if (!hdr) return false;
    gl.disable(gl.BLEND);
    gl.bindVertexArray(empty);
    const burning = packLamps(s.candles);
    if (burning) bakeCandles(s.candles.level);
    const more = bounce(s);
    gl.bindVertexArray(empty);

    // Haze, at half size.
    const z = P.haze;
    gl.useProgram(z.p);
    camU(z);
    sunU(z, s, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, G.tex[0]);
    gl.uniform1i(z.u.uG0, 1);
    bindNoise(z, 2);
    gl.uniform1i(z.u.uZero, 0);
    gl.uniform1i(z.u.uSteps, s.steps);
    gl.uniform3fv(z.u.uSunC, s.sunC);
    gl.uniform3fv(z.u.uWin, s.win);
    gl.uniform3fv(z.u.uAmb, s.amb);
    gl.uniform3fv(z.u.uDrift, s.drift);
    gl.uniform1f(z.u.uDens, s.dens);
    gl.uniform4fv(z.u.uStir, s.stir);
    gl.uniform1i(z.u.uLamps, burning);
    gl.uniform4fv(z.u.uLamp, lamps);
    gl.uniform3fv(z.u.uFlame, FLAME);
    tri(gl, haze);

    // Shade the stone and the glass.
    const h = P.shade;
    gl.useProgram(h.p);
    camU(h);
    sunU(h, s, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, G.tex[0]);
    gl.uniform1i(h.u.uG0, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, G.tex[1]);
    gl.uniform1i(h.u.uG1, 2);
    bind(gl, h, 'uGlass', 3, glass);
    bind(gl, h, 'uHaze', 4, haze);
    bindNoise(h, 5);
    gl.uniform3fv(h.u.uSunC, s.sunC);
    gl.uniform3fv(h.u.uSky, s.sky);
    gl.uniform1f(h.u.uPale, s.glassPale);
    gl.uniform4fv(h.u.uInner, s.inner);
    gl.uniform3fv(h.u.uAmb, s.amb);
    gl.uniform3fv(h.u.uWin, s.win);
    bind(gl, h, 'uBounce', 9, active === 'rays' ? rays.picture : half);
    gl.uniform2f(h.u.uHazeTexel, 1 / haze.w, 1 / haze.h);
    ['uCandA', 'uCandB', 'uCandC'].forEach((name, i) => bind(gl, h, name, 6 + i, cand?.[i] ?? dark));
    gl.uniform4fv(h.u.uGlow, s.candles.glow);
    gl.uniform3fv(h.u.uFlame, FLAME);
    gl.uniform1i(h.u.uLamps, burning);
    if (h.u.uLamp) gl.uniform4fv(h.u.uLamp, lamps);
    tri(gl, hdr);

    // Motes, added on top; each tests its depth against the G-buffer.
    if (s.motes > 0) {
      const m = P.mote;
      gl.useProgram(m.p);
      camU(m);
      sunU(m, s, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, G.tex[0]);
      gl.uniform1i(m.u.uG0, 1);
      gl.uniform1f(m.u.uTime, s.time);
      gl.uniform1f(m.u.uPx, H / (2 * cam.tanY));
      gl.uniform1f(m.u.uDpr, s.dpr);
      gl.uniform4fv(m.u.uStir, s.stir);
      gl.uniform3fv(m.u.uSunC, s.sunC);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      to(gl, hdr);
      gl.drawArrays(gl.POINTS, 0, s.motes);
      gl.disable(gl.BLEND);
    }

    if (burning && room.wick) {
      const f = P.flame;
      gl.useProgram(f.p);
      gl.bindVertexArray(empty);
      camU(f);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, G.tex[0]);
      gl.uniform1i(f.u.uG0, 0);
      gl.uniform4fv(f.u.uLevel, s.candles.level);
      gl.uniform4fv(f.u.uGlow, s.candles.glow);
      gl.uniform1f(f.u.uTime, s.time);
      gl.uniform1f(f.u.uSway, s.sway);
      gl.uniform1f(f.u.uPx, H / (2 * cam.tanY));
      gl.uniform1f(f.u.uDpr, s.dpr);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      to(gl, hdr);
      gl.drawArrays(gl.TRIANGLES, 0, SCONCES * 3 * 6);
      gl.disable(gl.BLEND);
    }

    const bt = bloom.render(hdr.tex, W, H, { threshold: 1.1, cap: 24, levels: s.bloomLevels });
    const o = P.final;
    gl.useProgram(o.p);
    gl.bindVertexArray(empty);
    bind(gl, o, 'uHdr', 0, hdr);
    bind(gl, o, 'uBloom', 1, bt);
    gl.uniform1f(o.u.uBloomK, s.bloomK);
    gl.uniform1f(o.u.uExpo, s.expo);
    gl.uniform1f(o.u.uAsp, W / H);
    gl.uniform1f(o.u.uFrame, s.frameNo % 64);
    tri(gl, null, empty);
    return more;
  }

  await use(model === 'rays' && rays ? 'rays' : 'probes');
  return {
    resize, relight, frame, depthAt, tuneGI, tuneRays, use,
    get model() { return active; },
    get samples() { return active === 'rays' ? rays.samples : 0; },
    drop() { rays?.drop(); },
  };
}
