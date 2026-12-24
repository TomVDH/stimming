import { reduced, stage as mark } from '../../../shared/stim.js';
import { TRAIL } from '../view/layout.ts';
import { clamp } from '../util.ts';
import { type Prog, type Target } from '../types.ts';
import { game } from '../state.ts';
import { beamVao, BLOOM_TAPS, canvas, FLOAT, gl, hudTex, instBuf, P, PHOS, quadVao } from '../main.ts';
import { drop } from './targets.ts';
import { inst } from './shaders.ts';
import { FRINGE, WARP } from './phosphors.ts';
export function paintGlass(W: number, H: number) {
  if (game.glass) drop(game.glass);
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST));
  const fb = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.viewport(0, 0, W, H);
  gl.useProgram(P.glass.p); gl.bindVertexArray(quadVao);
  gl.uniform1f(P.glass.u.uDpr, game.dpr);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  game.glass = { tex, fb };
}
export function decayPass(dt: number) {
  const ph = PHOS[game.phos], src = game.acc[game.ai], dst = game.acc[1 - game.ai];
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h);
  gl.useProgram(P.decay.p); gl.bindVertexArray(quadVao);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex);
  gl.uniform1i(P.decay.u.uSrc, 0);
  gl.uniform2f(P.decay.u.uDecay, Math.exp(-dt / ph.tf), Math.exp(-dt / (ph.ts * TRAIL)));
  gl.uniform1f(P.decay.u.uEps, FLOAT ? 0 : 0.6 / 255);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  game.ai = 1 - game.ai;
}
export function beamPass(count: number, wf: number, ws: number) {
  if (!count) return;
  const dst = game.acc[game.ai];
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h);
  gl.useProgram(P.beam.p); gl.bindVertexArray(beamVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, count * 5);
  gl.uniform2f(P.beam.u.uRes, dst.w, dst.h);
  gl.uniform1f(P.beam.u.uSigma, game.sigma);
  gl.uniform2f(P.beam.u.uW, wf, ws);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
  gl.disable(gl.BLEND);
}
export function quadPass(prog: Prog, dst: Target, src: Target, set: (u: Record<string, WebGLUniformLocation | null>) => void) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h);
  gl.useProgram(prog.p); gl.bindVertexArray(quadVao);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex);
  gl.uniform1i(prog.u.uSrc, 0);
  set(prog.u);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
export function present(t: number) {
  // The ghost pass keeps the brighter of now and the phosphor's share of the past.
  // Reduced motion skips the trail.
  const gNew = game.ghost[1 - game.gi];
  gl.bindFramebuffer(gl.FRAMEBUFFER, gNew.fb); gl.viewport(0, 0, gNew.w, gNew.h);
  gl.useProgram(P.ghost.p); gl.bindVertexArray(quadVao);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, game.acc[game.ai].tex);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, game.ghost[game.gi].tex);
  gl.uniform1i(P.ghost.u.uSrc, 0); gl.uniform1i(P.ghost.u.uOld, 1);
  gl.uniform1f(P.ghost.u.uK, reduced() ? 0 : PHOS[game.phos].ghost);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.activeTexture(gl.TEXTURE0);
  game.gi = 1 - game.gi;
  const src = gNew, ph = PHOS[game.phos];
  quadPass(P.down, game.blm[0], src, b => { gl.uniform2f(b.uTexel, 1 / src.w, 1 / src.h); gl.uniform2f(b.uGain, ph.gain[0], ph.gain[1]); });
  quadPass(P.blur, game.blm[1], game.blm[0], b => { gl.uniform2f(b.uDir, 1 / game.blm[0].w, 0); gl.uniform2fv(b['uTaps[0]'], BLOOM_TAPS); });
  quadPass(P.blur, game.blm[0], game.blm[1], b => { gl.uniform2f(b.uDir, 0, 1 / game.blm[0].h); gl.uniform2fv(b['uTaps[0]'], BLOOM_TAPS); });
  const u = P.screen.u;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
  gl.useProgram(P.screen.p); gl.bindVertexArray(quadVao);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, game.blm[0].tex);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, hudTex);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, game.glass!.tex);
  gl.uniform1i(u.uAccum, 0); gl.uniform1i(u.uBloom, 1); gl.uniform1i(u.uHud, 2); gl.uniform1i(u.uGlass, 3);
  gl.uniform2f(u.uRes, canvas.width, canvas.height);
  gl.uniform1f(u.uDpr, game.dpr); gl.uniform1f(u.uTime, t % 1000);
  gl.uniform1f(u.uWarp, WARP); gl.uniform1f(u.uFringe, FRINGE);
  gl.uniform1f(u.uPower, clamp((t - game.powerT0) / 0.9));
  gl.uniform3fv(u.uFlash, ph.flash); gl.uniform3fv(u.uGlow, ph.glow); gl.uniform3fv(u.uGain, ph.gain);
  // The HUD glows in a blend of the flash and glow colours.
  gl.uniform3fv(u.uTint, ph.flash.map((f, i) => (f * 0.45 + ph.glow[i] * 0.8) * 0.9));
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.activeTexture(gl.TEXTURE0);
  if (!game.drew) { game.drew = true; mark('first-frame'); }
}
