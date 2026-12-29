// Ant farm renderer: raw WebGL2. The scene to a float target, sprites on top, then bloom and the film curve.
import { TRI_VS, program, linked, target, free, bind, tri, to } from '../shared/gl.js';
import { bloomChain } from '../shared/glow.js';
import { SCENE_FS, SPRITE_VS, SPRITE_FS, FINAL_FS } from './shaders.js';
import { W, H } from './farm.js';

export const MAX_SPRITES = 1400;
// Floats per sprite: three vec4.
export const SPRITE_FLOATS = 12;

export async function makeRenderer(gl) {
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float targets');
  const P = await linked(gl, {
    scene: program(gl, TRI_VS, SCENE_FS),
    sprite: program(gl, SPRITE_VS, SPRITE_FS),
    final: program(gl, TRI_VS, FINAL_FS),
  });
  const empty = gl.createVertexArray();
  const bloom = bloomChain(gl, { max: 5 });

  // The dig grid: two bytes a cell, filtered.
  const grid = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, grid);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, W, H, 0, gl.RG, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const gridT = { tex: grid };

  const vao = gl.createVertexArray(), buf = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, MAX_SPRITES * SPRITE_FLOATS * 4, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, SPRITE_FLOATS * 4, i * 16);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);

  let hdr = null, Wp = 0, Hp = 0;
  function resize(w, h) {
    Wp = Math.max(2, w); Hp = Math.max(2, h);
    gl.canvas.width = Wp; gl.canvas.height = Hp;
    free(gl, hdr);
    hdr = target(gl, Wp, Hp, { check: true });
  }
  function setGrid(data) {
    gl.bindTexture(gl.TEXTURE_2D, grid);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RG, gl.UNSIGNED_BYTE, data);
  }
  const light = (p, s) => { gl.uniform3fv(p.u.uSun, s.sun); gl.uniform3fv(p.u.uSky, s.sky); };

  // s: the frame state from main.js. sprites: a Float32Array, n of them.
  function frame(s, sprites, n) {
    if (!hdr) return;
    gl.disable(gl.BLEND);
    const view = [s.ox, s.oy, s.scale];
    const c = P.scene;
    gl.useProgram(c.p);
    bind(gl, c, 'uGrid', 0, gridT);
    gl.uniform2f(c.u.uRes, Wp, Hp);
    gl.uniform3fv(c.u.uView, view);
    gl.uniform1f(c.u.uT, s.t);
    gl.uniform1f(c.u.uMound, s.mound);
    gl.uniform1f(c.u.uNight, s.night);
    light(c, s);
    gl.uniform4fv(c.u.uCh, s.ch);
    gl.uniform4fv(c.u.uChK, s.chK);
    gl.uniform1i(c.u.uNch, s.nch);
    gl.uniform4fv(c.u.uBeat, s.beats);
    tri(gl, hdr, empty);

    if (n > 0) {
      to(gl, hdr);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const q = P.sprite;
      gl.useProgram(q.p);
      gl.uniform2f(q.u.uRes, Wp, Hp);
      gl.uniform3fv(q.u.uView, view);
      gl.uniform1f(q.u.uT, s.t);
      gl.uniform1f(q.u.uNight, s.night);
      light(q, s);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, sprites, 0, n * SPRITE_FLOATS);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);
    }

    const bt = bloom.render(hdr.tex, Wp, Hp, { threshold: 0.55, cap: 6, levels: s.bloomLevels });
    const f = P.final;
    gl.useProgram(f.p);
    bind(gl, f, 'uHdr', 0, hdr);
    bind(gl, f, 'uBloom', 1, bt);
    gl.uniform2f(f.u.uRes, Wp, Hp);
    gl.uniform3fv(f.u.uView, view);
    gl.uniform1f(f.u.uBloomK, s.bloomK);
    gl.uniform1f(f.u.uExpo, s.expo);
    gl.uniform1f(f.u.uFrame, s.frameNo % 64);
    gl.uniform1f(f.u.uLamp, s.lamp);
    tri(gl, null, empty);
  }
  return { resize, frame, setGrid };
}
