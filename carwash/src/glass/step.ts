// Load order: glass/rain runs first.
import { resetRain, stepRain } from './rain.ts';
import { state } from '../state.ts';
import { gl, bindTex, run } from '../gl.ts';
import { sims, simP, vao } from '../gpu.ts';
import { U } from '../run/stations.ts';
import { odd } from '../run/strange.ts';
import { simW, simH } from '../view/size.ts';

let initNext = true;
export function initGlass() { initNext = true; simStep(0); }
export function simStep(dt: number) {
  if (initNext) resetRain();
  else stepRain(dt);
  const src = sims[state.si], dst = sims[1 - state.si];
  gl.useProgram(simP);
  gl.bindVertexArray(vao);
  gl.disable(gl.BLEND);
  bindTex(0, src.texs[0]); bindTex(1, src.texs[1]);
  const u = simP.u;
  gl.uniform1i(u('tS0'), 0); gl.uniform1i(u('tS1'), 1);
  gl.uniform2f(u('uSimRes'), simW, simH);
  gl.uniform1f(u('uDt'), dt); gl.uniform1f(u('uTime'), state.time); gl.uniform1f(u('uInit'), initNext ? 1 : 0);
  gl.uniform4fv(u('uC1'), U.c1); gl.uniform4fv(u('uC2'), U.c2); gl.uniform4fv(u('uKnife'), U.knife);
  gl.uniform4fv(u('uBrush'), U.brush); gl.uniform4fv(u('uMit'), U.mit); gl.uniform4fv(u('uWip'), U.wip); gl.uniform4fv(u('uMist'), U.mist);
  gl.uniform4fv(u('uHand'), odd.hand); gl.uniform4fv(u('uTap'), odd.tap); gl.uniform1f(u('uGrav'), odd.grav);
  run(simP, dst);
  state.si = 1 - state.si;
  initNext = false;
}
