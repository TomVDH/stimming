// Load order: run/strange runs first.
import '../run/strange.ts';
import { detail } from '../../../shared/detail.js';
import { wetGlassDetail } from '../../../shared/wetglass.js';
import { state } from '../state.ts';
import { stage } from '../bar.ts';
import { canvas, target, gl, bindTex } from '../gl.ts';
import { GMAP } from '../place.ts';
import { rtScene, rtSeg, rt4, rt8, rt32, rt128, rtBokS, rtBokL, rtKnee, rtPane, sims, copyP } from '../gpu.ts';
import { lens } from './camera.ts';
import { initGlass } from '../glass/step.ts';
import { draw } from '../draw.ts';

// Before the links finish, the start's resize() picks up a new level.
export const D = detail({ maxDpr: 2, budget: 2.2e6, onChange: () => { if (!state.ready) return; resize(); draw(); } });
export let W = 1, H = 1, simW = 1, simH = 1;
export function resize() {
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, r.width), h = Math.max(1, r.height);
  const dpr = D.dpr(w, h);
  W = Math.max(1, Math.round(w * dpr));
  H = Math.max(1, Math.round(h * dpr));
  canvas.width = W;
  canvas.height = H;
  lens();
  const gq = wetGlassDetail(D.level);
  rtScene.size(W, H);
  rtSeg.forEach(t => t.size(W, H));
  rt4.size(Math.ceil(W / 4), Math.ceil(H / 4));
  rt8.size(Math.ceil(W / 8), Math.ceil(H / 8));
  rt32.size(Math.ceil(W / 32), Math.ceil(H / 32));
  rt128.size(Math.ceil(W / 128), Math.ceil(H / 128));
  rtBokS.size(Math.ceil(W * gq.bokehScale), Math.ceil(H * gq.bokehScale));
  rtBokL.size(Math.ceil(W * gq.bokehScale), Math.ceil(H * gq.bokehScale));
  rtKnee.size(Math.ceil(W / 2), Math.ceil(H / 2));
  rtPane.size(W, H);
  // The glass map lies on the glass itself: about 3 to 5 mm a texel, whatever the frame.
  const sw = [300, 400, 480][D.level], sh = Math.round(sw * GMAP[3] / GMAP[2]);
  if (sw !== simW || sh !== simH) {
    const had = sims[0].w > 0;
    const old = sims[state.si];
    const fresh = [target(2), target(2)];
    fresh.forEach(t => t.size(sw, sh));
    if (had) {
      gl.useProgram(copyP);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fresh[0].fb);
      gl.viewport(0, 0, sw, sh);
      bindTex(0, old.texs[0]); bindTex(1, old.texs[1]);
      gl.uniform1i(copyP.u('tA'), 0); gl.uniform1i(copyP.u('tB'), 1);
      gl.uniform2f(copyP.u('uDst'), sw, sh);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    for (const t of sims) { gl.deleteFramebuffer(t.fb); t.texs.forEach(x => gl.deleteTexture(x)); }
    sims[0] = fresh[0]; sims[1] = fresh[1];
    state.si = 0;
    simW = sw; simH = sh;
    if (!had) initGlass();
  }
}
