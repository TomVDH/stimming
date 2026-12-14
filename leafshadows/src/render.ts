// Leaf shadows renderer: raw WebGL2, the gobo, three small programs, then bloom.
// shared/gobo.js draws the leaf masks and blurs them by the sun's disc.
// The wall pass lights the plaster through the masks and the caster.
import { TRI_VS, program, linked, target, free, bind, tri } from '../../shared/gl.js';
import { bloomChain } from '../../shared/glow.js';
import { goboRenderer, goboSun } from '../../shared/gobo.js';
import { BAKE_FS, wallFS, FINAL_FS } from './shaders.ts';

// caster: one entry of CASTERS.
type View = { x: number; y: number; w: number; h: number };
type FrameState = {
  br: Float32Array; pt: number; pf: number; frameNo: number; hand: number[]; splay: number;
  sun: ReturnType<typeof goboSun>; lean: number[]; tint: number[]; pool: number[];
  sunC: number[]; skyC: number[]; bounce: number[]; bump: number; only?: number;
  expo: number; bloomK: number; bloomLevels: number; taps: number;
};
export async function makeRenderer(gl: WebGL2RenderingContext, { tree, caster }: { tree: Parameters<typeof goboRenderer>[1]['tree']; caster: { glsl: string } }) {
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float targets');
  const gobo = await goboRenderer(gl, { tree });
  const P = await linked(gl, {
    bake: program(gl, TRI_VS, BAKE_FS),
    wall: program(gl, TRI_VS, wallFS(caster)),
    final: program(gl, TRI_VS, FINAL_FS),
  });
  const empty = gl.createVertexArray();
  const bloom = bloomChain(gl, { max: 6 });

  let W = 0, H = 0, view: View = null!, bake: ReturnType<typeof target> = null!, hdr: ReturnType<typeof target> = null!;
  // w, h: canvas pixels. v: the visible wall, { x, y, w, h } in metres from its lower-left corner.
  function resize(w: number, h: number, v: View) {
    W = Math.max(2, w); H = Math.max(2, h); view = v;
    gl.canvas.width = W; gl.canvas.height = H;
    [bake, hdr].forEach(t => free(gl, t));
    const pxM = v.w / W;
    gobo.resize(v, pxM);
    bake = target(gl, W, H, { filter: gl.NEAREST });
    hdr = target(gl, W, H);
    // The plaster bakes once per size.
    const b = P.bake;
    gl.useProgram(b.p);
    gl.uniform4f(b.u.uWall, v.x, v.y, v.w, v.h);
    gl.uniform1f(b.u.uPxM, pxM);
    gl.disable(gl.BLEND);
    tri(gl, bake, empty);
  }

  function frame(s: FrameState) {
    if (!hdr) return;
    const pxM = view.w / W;

    // The clean filter: no speckle in soft shadow (Tom, 2026-12-06).
    gobo.render({ filter: 'clean', ...s });

    // The wall.
    const w = P.wall;
    gl.useProgram(w.p);
    bind(gl, w, 'uBake', 0, bake);
    bind(gl, w, 'uT', 1, gobo.far);
    bind(gl, w, 'uNear', 2, gobo.near);
    gl.uniform4f(w.u.uWall, view.x, view.y, view.w, view.h);
    const r = gobo.rect;
    gl.uniform4f(w.u.uMask, r.x, r.y, r.w, r.h);
    gl.uniform3fv(w.u.uSun, s.sun.dir);
    gl.uniform3fv(w.u.uTint, s.tint);
    gl.uniform4fv(w.u.uPool, s.pool);
    gl.uniform3fv(w.u.uSunC, s.sunC);
    gl.uniform3fv(w.u.uSkyC, s.skyC);
    gl.uniform3fv(w.u.uBounce, s.bounce);
    gl.uniform1f(w.u.uPxM, pxM);
    gl.uniform1f(w.u.uBump, s.bump);
    gl.uniform4fv(w.u.uHand, s.hand);
    gl.uniform1f(w.u.uSplay, s.splay);
    // The caster stands 0.6 m from the wall.
    gl.uniform1f(w.u.uHandSoft, s.sun.discAt(0.6)[0] * 1.2 + pxM);
    tri(gl, hdr, empty);

    const bt = bloom.render(hdr.tex, W, H, { threshold: 1.6, cap: 20, levels: s.bloomLevels });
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

  return { resize, frame };
}
