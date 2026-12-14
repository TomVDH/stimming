// Dew web renderer: raw WebGL2.
// The backdrop bakes once per size; silk and drops draw instanced over it, then bloom.
import { TRI_VS, program, linked, target, free, bind, tri, to } from '../../shared/gl.js';
import { bloomChain } from '../../shared/glow.js';
import { BG_FS, COPY_FS, SILK_VS, SILK_FS, DROP_VS, DROP_FS, FINAL_FS } from './shaders.ts';
import { BRANCHES, type Vec2 } from './web.ts';

// The branches, packed for the backdrop's uniform arrays.
const BR = new Float32Array(BRANCHES.flatMap(b => [...b.a, ...b.b]));
const BW = new Float32Array(BRANCHES.flatMap(b => [b.wa, b.wb]));

export interface FrameState {
  sun: Vec2;
  // The sun's strength, and the day's light from 0 (first light) to 1.
  sunK: number;
  day: number;
  focus: number;
  tilt: Vec2;
  coc: number;
  lens: number;
  bloomK: number;
  bloomLevels: number;
}

// Silk pieces carry 6 floats each; drops carry 4.
export async function makeRenderer(gl: WebGL2RenderingContext, maxThreads: number, maxDrops: number) {
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float targets');
  const P = await linked(gl, {
    bg: program(gl, TRI_VS, BG_FS),
    copy: program(gl, TRI_VS, COPY_FS),
    silk: program(gl, SILK_VS, SILK_FS),
    drop: program(gl, DROP_VS, DROP_FS),
    final: program(gl, TRI_VS, FINAL_FS),
  });
  const empty = gl.createVertexArray();
  const bloom = bloomChain(gl, { max: 6 });

  // Silk: one instance per piece, six vertices each.
  const silkVao = gl.createVertexArray(), silkBuf = gl.createBuffer();
  gl.bindVertexArray(silkVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, silkBuf);
  gl.bufferData(gl.ARRAY_BUFFER, maxThreads * 24, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0);
  gl.vertexAttribDivisor(0, 1);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
  gl.vertexAttribDivisor(1, 1);

  // Drops: one instance per drop.
  const dropVao = gl.createVertexArray(), dropBuf = gl.createBuffer();
  gl.bindVertexArray(dropVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, dropBuf);
  gl.bufferData(gl.ARRAY_BUFFER, maxDrops * 16, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
  gl.vertexAttribDivisor(0, 1);
  gl.bindVertexArray(null);

  let W = 0, H = 0, hdr: ReturnType<typeof target> | null = null, bg: ReturnType<typeof target> | null = null, bgKey = '';
  function resize(w: number, h: number) {
    W = Math.max(2, w); H = Math.max(2, h);
    gl.canvas.width = W; gl.canvas.height = H;
    free(gl, hdr); free(gl, bg);
    hdr = target(gl, W, H);
    // The backdrop is soft, so half size is enough; mips feed the lens.
    // A size in steps of 8 keeps every mip level aligned: odd sizes leave a seam.
    const half = (v: number) => Math.max(8, Math.ceil(v / 16) * 8);
    bg = target(gl, half(W), half(H), { mips: true });
    bgKey = '';
  }

  // Depth of field and lens values, the same in every program.
  function common(p: { u: Record<string, WebGLUniformLocation | null> }, s: FrameState) {
    gl.uniform2fv(p.u.uTilt ?? null, s.tilt);
    gl.uniform1f(p.u.uFocus ?? null, s.focus);
    gl.uniform1f(p.u.uCoc ?? null, s.coc);
    gl.uniform2fv(p.u.uSun ?? null, s.sun);
    gl.uniform1f(p.u.uSunK ?? null, s.sunK);
    gl.uniform1f(p.u.uDay ?? null, s.day);
  }

  // World to clip: the height spans 2 units; a tall stage shows 1.5 across.
  function view(): [number, number] {
    const asp = W / H, k = Math.max(1, 0.75 / asp);
    return [1 / (asp * k), 1 / k];
  }

  function bake(s: FrameState) {
    if (!bg) return;
    // The sun moves slowly; a small step keeps the old bake.
    const key = [s.sun.map(v => Math.round(v * 200)), Math.round(s.day * 200), s.focus, s.tilt, s.coc].join();
    if (key === bgKey) return;
    bgKey = key;
    const p = P.bg;
    gl.useProgram(p.p);
    common(p, s);
    gl.uniform2fv(p.u.uScale, view());
    gl.uniform4fv(p.u.uBr, BR);
    gl.uniform2fv(p.u.uBw, BW);
    gl.disable(gl.BLEND);
    tri(gl, bg, empty);
    gl.bindTexture(gl.TEXTURE_2D, bg.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  function frame(s: FrameState, threads: Float32Array, nT: number, drops: Float32Array, nD: number) {
    if (!hdr || !bg) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, silkBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, threads, 0, nT * 6);
    gl.bindBuffer(gl.ARRAY_BUFFER, dropBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, drops, 0, nD * 4);
    bake(s);
    const asp = W / H, scale = view(), pxU = H / 2 * scale[1];

    gl.disable(gl.BLEND);
    gl.useProgram(P.copy.p);
    bind(gl, P.copy, 'uBg', 0, bg);
    tri(gl, hdr, empty);

    // Premultiplied light over the backdrop.
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    to(gl, hdr);
    const sp = P.silk;
    gl.useProgram(sp.p);
    common(sp, s);
    gl.uniform2fv(sp.u.uScale, scale);
    gl.uniform1f(sp.u.uPx, pxU);
    gl.bindVertexArray(silkVao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, nT);

    const dp = P.drop;
    gl.useProgram(dp.p);
    common(dp, s);
    bind(gl, dp, 'uBg', 0, bg);
    gl.uniform2fv(dp.u.uScale, scale);
    gl.uniform1f(dp.u.uPx, pxU);
    gl.uniform1f(dp.u.uAsp, asp);
    gl.uniform1f(dp.u.uLens, s.lens);
    gl.bindVertexArray(dropVao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, nD);
    gl.disable(gl.BLEND);

    const bt = bloom.render(hdr.tex, W, H, { threshold: 1.2, cap: 20, levels: s.bloomLevels });
    const o = P.final;
    gl.useProgram(o.p);
    gl.bindVertexArray(empty);
    bind(gl, o, 'uHdr', 0, hdr);
    bind(gl, o, 'uBloom', 1, bt);
    gl.uniform1f(o.u.uBloomK, s.bloomK);
    gl.uniform1f(o.u.uAsp, asp);
    tri(gl, null, empty);
  }

  return { resize, frame };
}
