// Load order: run/lights runs first.
import './run/lights.ts';
import { skyAt } from '../../shared/sky.js';
import { precipDetail } from '../../shared/precip.js';
import { glowDetail } from '../../shared/glow.js';
import { state } from './state.ts';
import { mix, smooth } from './util.ts';
import { val, LOOK, GLASS } from './bar.ts';
import { renderRain } from './glass/rain.ts';
import { gl, bindTex, run } from './gl.ts';
import type { Prog, Target } from './gl.ts';
import { A } from './place.ts';
import { sims, vao, sceneE, sceneF, sceneD, sceneT, sceneO, sceneP, sceneL, sceneM, sceneN, rtSeg, rtScene, downP, rt4, rt8, rt32, rt128, bokP, rtBokS, rtBokL, paneP, rtPane, kneeP, rtKnee, bloom, finalP } from './gpu.ts';
import { dialTex, signTex } from './signs.ts';
import { ARCH_C, archU, scale, ARCH_K, mistU, zoneU, dyeU, clothU, PAL, sudsU } from './run/colour.ts';
import { car, bob, seed } from './run/car.ts';
import { F, HZ, asp, shot, cam, camera, shotCam } from './view/camera.ts';
import { U, bokehAt, focus, motion, air } from './run/stations.ts';
import { wip, passenger } from './run/wipers.ts';
import { odd } from './run/strange.ts';
import { W, H, D, simW, simH } from './view/size.ts';
import { lamps, moths } from './run/lights.ts';

// The desert's sky: a clear night at half past one, a little darker than the shared palette.
const sky = skyAt(1.5);
for (const k of ['zen', 'mid', 'band', 'anti'] as const) sky[k] = sky[k].map(x => x * 1.0);
const noon = skyAt(12.5);
// The night eased toward noon by k.
function skyMix(k: number) {
  const m = (key: 'zen' | 'mid' | 'band' | 'anti' | 'sun') => sky[key].map((v, i) => mix(v, noon[key][i], k));
  return { zen: m('zen'), mid: m('mid'), band: m('band'), anti: m('anti'), sun: m('sun'), stars: mix(sky.stars, noon.stars, k), day: mix(sky.day, noon.day, k) };
}
// The scene's uniforms, on one pass's program.
function sceneU(P: Prog, shotOn: boolean) {
  gl.useProgram(P);
  const u = P.u;
  gl.uniform2f(u('uRes'), W, H);
  gl.uniform1f(u('uTime'), state.time); gl.uniform1f(u('uS'), car.s); gl.uniform1f(u('uF'), F); gl.uniform1f(u('uHZ'), HZ);
  gl.uniform1f(u('uAsp'), asp); gl.uniform1f(u('uPix'), 1 / ((shotOn ? shot.F : F) * H)); gl.uniform1f(u('uRun'), car.mode === 'rolling' ? 1 : 0);
  gl.uniform1f(u('uLevel'), D.level); gl.uniform1f(u('uAirN'), precipDetail(D.level).rain);
  gl.uniform2f(u('uBob'), bob.p, bob.h);
  gl.uniform3fv(u('uEye'), cam.eye); gl.uniformMatrix3fv(u('uRot'), false, cam.rot);
  gl.uniform1f(u('uShot'), shotOn ? 1 : 0); gl.uniform1f(u('uShotF'), shot.F);
  gl.uniform3fv(u('uShotP'), shot.pos); gl.uniformMatrix3fv(u('uShotR'), false, shot.rot);
  gl.uniform4fv(u('uTop'), U.top); gl.uniform4fv(u('uWrap'), U.wrapU); gl.uniform4fv(u('uMit'), U.mitS);
  gl.uniform4fv(u('uBlow'), U.blow); gl.uniform4fv(u('uSpray'), U.spray);
  gl.uniform4fv(u('uOn'), U.on); gl.uniform1f(u('uOnSpot'), U.onSpot);
  gl.uniform3fv(u('uPaint'), state.paint); gl.uniform1f(u('uGloss'), state.gloss);
  ARCH_C.forEach((c, i) => archU.set(scale(c, ARCH_K[i] * lamps.arch[i]), i * 3));
  gl.uniform3fv(u('uArchC'), archU); gl.uniform1fv(u('uArchM'), mistU);
  gl.uniform3fv(u('uZone'), odd.light < 1 ? zoneU.map(x => x * odd.light) : zoneU); gl.uniform3fv(u('uDye'), dyeU); gl.uniform3fv(u('uCloth'), clothU);
  gl.uniform3fv(u('uSod'), PAL.sod);
  gl.uniform4fv(u('uOut'), lamps.out); gl.uniform4fv(u('uNeon'), lamps.neon); gl.uniform1f(u('uChase'), lamps.chase);
  // Strange: past the exit it may be noon.
  const sk = odd.world[1] > 0 ? skyMix(odd.world[1]) : sky;
  gl.uniform3fv(u('uZen'), sk.zen); gl.uniform3fv(u('uMid'), sk.mid); gl.uniform3fv(u('uBand'), sk.band); gl.uniform3fv(u('uAnti'), sk.anti); gl.uniform3fv(u('uSunD'), sk.sun);
  gl.uniform1f(u('uStars'), sk.stars); gl.uniform1f(u('uDay'), sk.day);
  gl.uniform2f(u('uFlash'), lamps.flash, lamps.flashAz);
  gl.uniform3fv(u('uMoth'), moths);
  gl.uniform4fv(u('uWorld'), odd.world); gl.uniform4fv(u('uFig'), odd.fig); gl.uniform1f(u('uExtra'), shotOn ? 0 : odd.extra);
  gl.uniform1f(u('uHead'), shotOn ? 1 : state.head);
  gl.uniform2f(u('uSig'), car.mode === 'parked' ? 1 : 0, smooth(A.end - 8, A.end - 5, car.s));
  gl.uniform1i(u('tSign'), 7);
  gl.uniform1i(u('tSeg'), 6);
}
export function draw() {
  if (!sims[0].w) return;
  const shotOn = state.phase === 'shot';
  gl.bindVertexArray(vao);
  gl.disable(gl.BLEND);
  // The world, deepest part first; each pass reads the one before.
  camera();
  shotCam();
  bindTex(7, signTex);
  const parts = [...(odd.world[3] > 0.5 ? [sceneE, sceneF] : [sceneD]), sceneT, sceneO, sceneP, sceneL, sceneM, sceneN];
  parts.forEach((P, i) => {
    sceneU(P, shotOn);
    // Two buffers take turns: a pass reads the one it does not write.
    bindTex(6, i ? rtSeg[(i - 1) % 2].tex : null);
    run(P, P === sceneN ? rtScene : rtSeg[i % 2]);
  });
  // The shot has no glass: it skips the lens and the pane's work.
  let u: Prog['u'];
  if (!shotOn) {
    // bokeh.js: two box steps down to an eighth, then the disc gather.
    gl.useProgram(downP);
    u = downP.u;
    gl.uniform1i(u('tSrc'), 0);
    bindTex(0, rtScene.tex); gl.uniform2f(u('uTx'), 1 / W, 1 / H); gl.uniform2f(u('uDst'), rt4.w, rt4.h);
    run(downP, rt4);
    bindTex(0, rt4.tex); gl.uniform2f(u('uTx'), 1 / rt4.w, 1 / rt4.h); gl.uniform2f(u('uDst'), rt8.w, rt8.h);
    run(downP, rt8);
    // Two more steps give the broad light that soaks through foam.
    bindTex(0, rt8.tex); gl.uniform2f(u('uTx'), 1 / rt8.w, 1 / rt8.h); gl.uniform2f(u('uDst'), rt32.w, rt32.h);
    run(downP, rt32);
    bindTex(0, rt32.tex); gl.uniform2f(u('uTx'), 1 / rt32.w, 1 / rt32.h); gl.uniform2f(u('uDst'), rt128.w, rt128.h);
    run(downP, rt128);
    // bokeh.js: the lens. The eye focuses on the glass, 0.75 m off; the tunnel opens into discs.
    gl.useProgram(bokP);
    u = bokP.u;
    bindTex(0, rt4.tex);
    gl.uniform1i(u('tSrc'), 0);
    gl.uniform1f(u('uFocus'), 0.75);
    const lensR = bokehAt(car.s);
    lensR[0] = mix(0.0035, lensR[0], focus.k);
    for (const [rt, k, rim] of [[rtBokS, 0.45, 0.25], [rtBokL, 1, lensR[1]]] satisfies [Target, number, number][]) {
      gl.uniform2f(u('uRad'), lensR[0] * k * H / W, lensR[0] * k);
      gl.uniform2f(u('uDst'), rt.w, rt.h);
      gl.uniform1f(u('uRim'), rim);
      run(bokP, rt);
    }
  }
  // The pane.
  const rain = shotOn ? null : renderRain();
  gl.useProgram(paneP);
  u = paneP.u;
  bindTex(0, rtScene.tex); bindTex(1, rtBokS.tex); bindTex(2, rt8.tex);
  bindTex(3, sims[state.si].texs[0]); bindTex(4, sims[state.si].texs[1]); bindTex(5, rt32.tex); bindTex(6, rt128.tex); bindTex(7, rtBokL.tex);
  gl.uniform1i(u('tScene'), 0); gl.uniform1i(u('tBokS'), 1); gl.uniform1i(u('tWide'), 2); gl.uniform1i(u('tS0'), 3); gl.uniform1i(u('tS1'), 4);
  gl.uniform1i(u('tFar'), 5); gl.uniform1i(u('tFar2'), 6); gl.uniform1i(u('tBokL'), 7);
  bindTex(8, dialTex);
  gl.uniform1i(u('tDial'), 8);
  bindTex(9, rain ?? rtScene.tex);
  gl.uniform1i(u('tRain'), 9);
  gl.uniform1f(u('uSimRain'), rain ? 1 : 0);
  gl.uniform1f(u('uWet'), val('glass.wet', GLASS.wet));
  gl.uniform1f(u('uMph'), car.v * 2.237);
  gl.uniform1f(u('uShot'), shotOn ? 1 : 0); gl.uniform1f(u('uMirror'), shotOn ? 0 : odd.mirror);
  gl.uniform1f(u('uShift'), motion.shift); gl.uniform1f(u('uShiver'), air);
  gl.uniform2f(u('uRes'), W, H); gl.uniform2f(u('uSimRes'), simW, simH); gl.uniform2fv(u('uM'), motion.m);
  gl.uniform1f(u('uAsp'), asp); gl.uniform1f(u('uTime'), state.time); gl.uniform1f(u('uF'), F); gl.uniform1f(u('uHZ'), HZ);
  gl.uniform1f(u('uFlow'), motion.flow); gl.uniform1f(u('uWind'), motion.wind); gl.uniform1f(u('uSheetT'), motion.sheetT);
  gl.uniform1f(u('uFog'), val('glass.fog', GLASS.fog));
  gl.uniform2f(u('uWipA'), wip.a, passenger(wip.a));
  gl.uniform3f(u('uKnife'), U.knife[1], U.knife[2], 0);
  gl.uniform3fv(u('uKnifeC'), ARCH_C[8]);
  // The dash is painted metal, the body's colour, in the dark.
  gl.uniform3fv(u('uDash'), state.paint); gl.uniform3fv(u('uSuds'), sudsU);
  gl.uniform3fv(u('uAmb'), U.amb);
  gl.uniform2fv(u('uGlint'), U.glint); gl.uniform1f(u('uCarS'), car.s);
  gl.uniform3fv(u('uEye'), cam.eye); gl.uniformMatrix3fv(u('uRot'), false, cam.rot);
  run(paneP, rtPane);
  // A soft knee picks the glow at half size; glow.js spreads it, with no threshold of its own.
  gl.useProgram(kneeP);
  u = kneeP.u;
  bindTex(0, rtPane.tex);
  gl.uniform1i(u('tSrc'), 0);
  gl.uniform2f(u('uTx'), 1 / W, 1 / H); gl.uniform2f(u('uDst'), rtKnee.w, rtKnee.h);
  gl.uniform1f(u('uThr'), 1.7); gl.uniform1f(u('uKnee'), 0.5);
  run(kneeP, rtKnee);
  const glow = bloom.render(rtKnee.tex, rtKnee.w, rtKnee.h, { threshold: 0, levels: glowDetail(D.level).levels });
  gl.useProgram(finalP);
  u = finalP.u;
  bindTex(1, glow); bindTex(0, rtPane.tex);
  gl.uniform1i(u('tPane'), 0); gl.uniform1i(u('tBloom'), 1);
  gl.uniform2f(u('uRes'), W, H);
  gl.uniform3f(u('uTint'), 0.0006, 0.0005, 0.0011);
  gl.uniform1f(u('uBloomK'), val('bloom', LOOK.bloom)); gl.uniform1f(u('uVig'), 0.55); gl.uniform1f(u('uGrain'), val('grain', LOOK.grain));
  gl.uniform1f(u('uSeed'), seed); gl.uniform1f(u('uExpo'), val('expo', LOOK.expo)); gl.uniform1f(u('uFade'), state.fade);
  gl.bindVertexArray(vao);
  run(finalP, null, W, H);
}
