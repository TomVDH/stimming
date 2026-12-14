// Opal turn renderer: raw WebGL2, two programs, then bloom.
// SCENE ray-casts the tray; FINAL tones it. The domains live in two data textures.
import { TRI_VS, program, linked, target, free, bind, tri } from '../../shared/gl.js';
import { bloomChain } from '../../shared/glow.js';
import { SCENE_FS, FINAL_FS } from './shaders.ts';
import { opalGL, type OpalDomains, type OpalLook } from '../../shared/opal.js';
import type { Cut } from './cuts.ts';
import type { Vec3 } from './domains.ts';

export interface FrameState {
  R: Float32Array;
  cam: { pos: Vec3; r: Vec3; u: Vec3; f: Vec3; tanH: number };
  light: { d: Vec3; x: Vec3; y: Vec3 };
  key: number;
  frameNo: number;
  expo: number;
  bloomK: number;
  bloomLevels: number;
  look: OpalLook;
  cut: Cut;
  // QA multipliers on the stone's play and pinfire.
  play?: number;
  pin?: number;
  glint?: number;
}

export async function makeRenderer(gl: WebGL2RenderingContext, { domains }: { domains: OpalDomains }) {
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float targets');
  const P = await linked(gl, {
    scene: program(gl, TRI_VS, SCENE_FS),
    final: program(gl, TRI_VS, FINAL_FS),
  });
  const empty = gl.createVertexArray();
  const bloom = bloomChain(gl, { max: 6 });

  // The domains live in the shared part's data textures.
  const opal = opalGL(gl);
  opal.upload(domains);

  let W = 0, H = 0, hdr: ReturnType<typeof target> | null = null;
  function resize(w: number, h: number) {
    W = Math.max(2, w); H = Math.max(2, h);
    gl.canvas.width = W; gl.canvas.height = H;
    free(gl, hdr);
    hdr = target(gl, W, H);
  }

  // s: the frame's state from main.js.
  function frame(s: FrameState) {
    if (!hdr) return;
    const p = P.scene;
    gl.useProgram(p.p);
    gl.disable(gl.BLEND);
    opal.bind(p, { ...s.look, play: s.look.play * (s.play ?? 1), pin: s.look.pin * (s.pin ?? 1) });
    gl.uniformMatrix3fv(p.u.uRinv, false, s.R);
    gl.uniform3fv(p.u.uCam, s.cam.pos);
    gl.uniform3fv(p.u.uCamR, s.cam.r);
    gl.uniform3fv(p.u.uCamU, s.cam.u);
    gl.uniform3fv(p.u.uCamF, s.cam.f);
    gl.uniform1f(p.u.uTanH, s.cam.tanH);
    gl.uniform1f(p.u.uAsp, W / H);
    gl.uniform1f(p.u.uPix, s.cam.tanH * 2 / H);
    gl.uniform3fv(p.u.uL, s.light.d);
    gl.uniform3fv(p.u.uLx, s.light.x);
    gl.uniform3fv(p.u.uLy, s.light.y);
    gl.uniform2f(p.u.uBox, 0.21, 0.13);
    gl.uniform1f(p.u.uKey, s.key);
    gl.uniform1f(p.u.uGlint, s.glint ?? 1);
    const [A, B] = s.cut.lobes;
    gl.uniform3fv(p.u.uAx0, A.ax);
    gl.uniform2fv(p.u.uC0, A.c);
    gl.uniform3fv(p.u.uAx1, (B ?? A).ax);
    gl.uniform2fv(p.u.uC1, (B ?? A).c);
    gl.uniform1i(p.u.uLobes, s.cut.lobes.length);
    tri(gl, hdr, empty);

    const bt = bloom.render(hdr.tex, W, H, { threshold: 1.1, cap: 14, levels: s.bloomLevels });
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
  }

  // A new stone or cut builds a new table.
  const setDomains = (d: OpalDomains) => opal.upload(d);
  return { resize, frame, setDomains };
}
