// Load order: view/size runs first.
import '../view/size.ts';
import { reduced } from '../../../shared/stim.js';
import { createWetGlassSim } from '../../../shared/wetglass-sim.js';
import { val, GLASS } from '../bar.ts';
import { gl, program, target, bindTex, run } from '../gl.ts';
import { vao, rtScene, rtBokL } from '../gpu.ts';
import { BLADES, CONSTS, GLASS_GL, GMAP } from '../place.ts';
import { U } from '../run/stations.ts';
import { cam, F, HZ, asp } from '../view/camera.ts';
import { simH } from '../view/size.ts';

// The pane stays fixed to the bowed glass as the driver leans.
const project = program(`#version 300 es
precision highp float;
uniform sampler2D tSharp, tSoft;
uniform vec3 uEye;
uniform mat3 uRot;
uniform vec2 uSize;
uniform float uF, uHZ, uAsp;
layout(location = 0) out vec4 sharp;
layout(location = 1) out vec4 soft;
${CONSTS}
${GLASS_GL}
void main() {
  vec2 g = GM.xy + GM.zw * gl_FragCoord.xy / uSize;
  vec3 p = G0 + vec3(g.x, 0.0, 0.0) + GR * g.y + GN * glassBow(g.x);
  vec3 ray = transpose(uRot) * (p - uEye);
  vec2 at = vec2(0.5, uHZ) + ray.xy * uF / max(-ray.z, 0.01) / vec2(uAsp, 1.0);
  sharp = texture(tSharp, at);
  soft = texture(tSoft, at);
}`, 'Wet pane view');

const pane = createWetGlassSim({ haze: [0.035, 0.04, 0.045] });
const source = target(2), result = target();
const ppm = 1400;
let ready = false, active = false, elapsed = 0;

export function resetRain() {
  elapsed = 0;
  if (active) pane.wipe(pane.width / 2, pane.height / 2, pane.width * 2);
}

// The shared pane measures down from the top in logical pixels.
function blade(x: number, y: number, inner: number, outer: number, start: number, end: number) {
  const steps = Math.ceil(Math.abs(end - start) * outer / 0.028);
  for (let i = 1; i <= steps; i++) {
    const a = start + (end - start) * i / steps;
    for (let r = inner; r <= outer; r += 0.022) {
      pane.wipe((x + r * Math.cos(a) - GMAP[0]) * ppm,
        (GMAP[1] + GMAP[3] - y - r * Math.sin(a)) * ppm, 0.025 * ppm);
    }
  }
}

export function stepRain(dt: number) {
  elapsed += dt;
  if (!active) return;
  const [a, b, c, d] = U.wip;
  blade(...BLADES[0], a, b);
  blade(...BLADES[1], c, d);
}

export function renderRain() {
  // Dev jumps skip the intervening frames. Bound the catch-up work.
  const dt = Math.min(elapsed, 0.6);
  elapsed = 0;
  if (val('paneModel', 'sim') !== 'sim') {
    resetRain();
    active = false;
    return null;
  }
  active = true;
  if (!ready) {
    pane.init(gl);
    pane.finish();
    pane.layout(GMAP[2] * ppm, GMAP[3] * ppm);
    ready = true;
  }
  const h = simH * 3, w = Math.round(h * GMAP[2] / GMAP[3]);
  if (source.size(w, h)) {
    result.size(w, h);
    pane.setPixelRatio(h / pane.height);
    pane.alloc(w, h);
  }
  const spray = Math.max(...U.mist, ...U.spray);
  const wind = val('simWind', 0);
  const drive = { rain: 30 * val('simRain', 1) * spray, mist: 260 * val('simMist', 1) * spray,
    wind: Math.abs(wind), side: Math.sign(wind) || 1, fog: val('glass.fog', GLASS.fog), reduce: reduced() };
  const steps = Math.max(1, Math.ceil(dt * 30));
  for (let i = 0; i < steps; i++) pane.advance(dt / steps, drive);
  gl.bindVertexArray(vao);
  gl.useProgram(project);
  bindTex(0, rtScene.tex); bindTex(1, rtBokL.tex);
  const u = project.u;
  gl.uniform1i(u('tSharp'), 0); gl.uniform1i(u('tSoft'), 1);
  gl.uniform2f(u('uSize'), w, h);
  gl.uniform3fv(u('uEye'), cam.eye); gl.uniformMatrix3fv(u('uRot'), false, cam.rot);
  gl.uniform1f(u('uF'), F); gl.uniform1f(u('uHZ'), HZ); gl.uniform1f(u('uAsp'), asp);
  run(project, source);
  pane.render(source.tex, source.texs[1], dt, { fb: result.fb, w, h, linear: true });
  gl.bindVertexArray(vao);
  return result.tex;
}
