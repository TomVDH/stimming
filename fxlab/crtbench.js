// FX lab's CRT card: shared/crtscreen.ts on its own WebGL2 canvas.
// A test picture goes into a float target: flash in red, glow in green.
// The card's knobs are DEV_ROWS.crt, and the call picks the toy's phosphor.
// It draws on change, and Play runs the sweep while the card is open.
import { TRI_VS, program, uniforms, target, free, tri } from '../shared/gl.js';
import { CRT, CRT_VS, CRT_DECAY, CRT_GHOST, CRT_GLASS, CRT_SCREEN, setCrt } from '../shared/crtscreen.js';
import { linFit, oklchLinear } from '../shared/stim.js';

// The Oscilloscope's P2 teal and tube colours (scope/src/main.ts).
const lin = c => oklchLinear(...c).map(x => Math.max(0, x));
const TEAL = { flash: lin([0.9, 0.14, 175]), glow: lin([0.65, 0.13, 170]) };
// Sonar's red phosphor and tube colours (sonar/index.html, PHOS and TUBE).
const RED = { flash: linFit(0.66, 0.24, 27), glow: linFit(0.56, 0.22, 26), dark: linFit(0.13, 0.012, 30) };
const tint = p => p.flash.map((f, i) => (f * 0.45 + p.glow[i] * 0.8) * 0.9);
// decay holds the fast and slow fade times, in seconds.
const TOY = {
  scope: {
    decay: [0.06, 0.72], text: ['CH1 0.5 V', '1 ms', 'P2 TEAL'],
    tube: { ...TEAL, gain: [1, 0.9, 0.34], tint: tint(TEAL), hot: [0.9, 0.95, 1], dark: [0.010, 0.013, 0.012], smudge: [0.006, 0.007, 0.007], dust: [0.9, 0.9, 0.85] },
  },
  sonar: {
    decay: [0.08, 1.2], text: ['RNG 2.0 km', 'BRG 090', 'ACTIVE'],
    tube: { ...RED, gain: [1.2, 1.4, 0.5], tint: tint(RED), hot: linFit(0.88, 0.1, 28), smudge: RED.dark.map(v => v * 0.5), dust: [0.9, 0.82, 0.8] },
  },
};

// The test picture: a sweep line, four echo dots and a circle.
// The pass adds one step of light.
const PICTURE = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes, uSweep;
uniform float uDpr, uDt;
const float TAU = 6.2831853;
void main() {
  vec2 p = gl_FragCoord.xy - uRes * 0.5;
  float R = 0.4 * min(uRes.x, uRes.y), r = length(p);
  // The angle runs clockwise from the top.
  float behind = mod(uSweep.y - atan(p.x, p.y), TAU);
  float wedge = step(behind, uSweep.y - uSweep.x) * step(r, R);
  vec2 dir = vec2(sin(uSweep.y), cos(uSweep.y));
  float line = 1.0 - smoothstep(0.8 * uDpr, 2.2 * uDpr, length(p - dir * clamp(dot(p, dir), 0.0, R)));
  float dots = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 d = i == 0 ? vec4(0.7, 0.9, 6.0, 0.0) : i == 1 ? vec4(0.45, 2.4, 4.0, 0.0) : i == 2 ? vec4(0.82, 3.7, 8.0, 0.0) : vec4(0.3, 5.3, 3.0, 0.0);
    float q = length(p - R * d.x * vec2(sin(d.y), cos(d.y)));
    dots = max(dots, 1.0 - smoothstep(0.5 * d.z * uDpr, d.z * uDpr, q));
  }
  float ring = 1.0 - smoothstep(0.5 * uDpr, 1.8 * uDpr, abs(r - R));
  float hit = dots * wedge;
  float steady = ring * uDt * 30.0;
  o = vec4(line * 0.7 + hit * 3.0 + steady * 0.25, wedge * 0.09 + hit * 4.0 + steady * 0.025, 0.0, 1.0);
}`;

// A four-tap copy to a half-size target; two of them feed the bloom input.
const HALF = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc;
void main() {
  vec2 t = 1.0 / vec2(textureSize(uSrc, 0));
  o = 0.25 * (texture(uSrc, vUv + t * vec2(-1.0, -1.0)) + texture(uSrc, vUv + t * vec2(1.0, -1.0))
    + texture(uSrc, vUv + t * vec2(-1.0, 1.0)) + texture(uSrc, vUv + t * vec2(1.0, 1.0)));
}`;

// The sweep turns once in four seconds.
const RATE = Math.PI / 2;
// The steps that rebuild the trails before a still frame.
const WARM = 45, STEP = 1 / 30;

/**
 * Builds the CRT card on a new canvas, placed after the bench canvas.
 * @param {HTMLElement} after
 */
export function crtBench(after) {
  const canvas = document.createElement('canvas');
  canvas.style.display = 'none';
  after.after(canvas);
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) { canvas.remove(); return null; }
  const make = (vs, fs, attrs) => {
    const p = program(gl, vs, fs, attrs);
    if (!gl.getProgramParameter(p.p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p.p), gl.getShaderInfoLog(p.f));
    return uniforms(gl, p);
  };
  const P = {
    picture: make(TRI_VS, PICTURE), decay: make(TRI_VS, CRT_DECAY), ghost: make(TRI_VS, CRT_GHOST), half: make(TRI_VS, HALF),
    screen: make(CRT_VS, CRT_SCREEN, ['aPos']), glass: make(CRT_VS, CRT_GLASS, ['aPos']),
  };
  // One triangle serves both vertex shaders: CRT_VS reads aPos.
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const hud = document.createElement('canvas'), ctx = hud.getContext('2d');
  const hudTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, hudTex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shown = false, playing = false, raf = 0, last = 0, t = 1.2, dpr = 1;
  let toy = 'scope', look = { ...CRT }, dirty = true;
  /** @type {Record<string, any> | null} */
  let T = null;

  function build() {
    for (const x of T ? Object.values(T) : []) free(gl, x);
    const w = canvas.width, h = canvas.height;
    const at = (s, o) => target(gl, Math.max(1, Math.round(w / s)), Math.max(1, Math.round(h / s)), { clear: true, ...o });
    T = { a0: at(1), a1: at(1), g0: at(1), g1: at(1), half: at(2), bloom: at(4), glass: at(1, { format: gl.RGBA8 }) };
    gl.useProgram(P.glass.p);
    gl.uniform1f(P.glass.u.uDpr, dpr);
    tri(gl, T.glass, vao);
    paint();
    dirty = true;
  }
  // The HUD: a few grey labels, in CSS pixels.
  function paint() {
    const w = canvas.width / dpr, h = canvas.height / dpr, r = 0.4 * Math.min(w, h);
    hud.width = canvas.width; hud.height = canvas.height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#999';
    ctx.font = '12px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [s, x, y] of [['000', 0, -r - 14], ['090', r + 22, 0], ['180', 0, r + 14], ['270', -r - 22, 0]]) ctx.fillText(s, w / 2 + x, h / 2 + y);
    ctx.textAlign = 'left';
    const [a, b, c] = TOY[toy].text;
    ctx.fillText(a, 18, 22); ctx.fillText(b, 18, 40);
    ctx.textAlign = 'right';
    ctx.fillText(c, w - 18, h - 22);
    gl.bindTexture(gl.TEXTURE_2D, hudTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, hud);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  function pass(prog, dst, ...src) {
    gl.useProgram(prog.p);
    src.forEach(([name, x], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, x);
      gl.uniform1i(prog.u[name], i);
    });
    tri(gl, dst, vao);
  }
  // One step of time: fade, add the new light, then keep the ghost.
  function step(dt) {
    const [tf, ts] = TOY[toy].decay;
    gl.useProgram(P.decay.p);
    gl.uniform2f(P.decay.u.uDecay, Math.exp(-dt / tf), Math.exp(-dt / ts));
    gl.uniform1f(P.decay.u.uEps, 0);
    pass(P.decay, T.a1, ['uSrc', T.a0.tex]);
    [T.a0, T.a1] = [T.a1, T.a0];
    gl.useProgram(P.picture.p);
    gl.uniform2f(P.picture.u.uRes, canvas.width, canvas.height);
    gl.uniform1f(P.picture.u.uDpr, dpr);
    gl.uniform1f(P.picture.u.uDt, dt);
    gl.uniform2f(P.picture.u.uSweep, t * RATE, (t + dt) * RATE);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    pass(P.picture, T.a0);
    gl.disable(gl.BLEND);
    t += dt;
    gl.useProgram(P.ghost.p);
    gl.uniform1f(P.ghost.u.uK, reduced ? 0 : look.ghost);
    pass(P.ghost, T.g1, ['uSrc', T.a0.tex], ['uOld', T.g0.tex]);
    [T.g0, T.g1] = [T.g1, T.g0];
  }
  function screen() {
    pass(P.half, T.half, ['uSrc', T.g0.tex]);
    pass(P.half, T.bloom, ['uSrc', T.half.tex]);
    gl.useProgram(P.screen.p);
    setCrt(gl, P.screen.u, look, TOY[toy].tube, { w: canvas.width, h: canvas.height, dpr, time: t % 1000, power: 1, motion: reduced ? 0 : 1 });
    pass(P.screen, null, ['uAccum', T.g0.tex], ['uBloom', T.bloom.tex], ['uHud', hudTex], ['uGlass', T.glass.tex]);
  }
  // A still frame: rebuild the trails up to now when they are stale.
  function draw() {
    if (!T) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (dirty) {
      for (const x of [T.a0, T.a1, T.g0, T.g1]) { gl.bindFramebuffer(gl.FRAMEBUFFER, x.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
      t -= WARM * STEP;
      for (let i = 0; i < WARM; i++) step(STEP);
      dirty = false;
    }
    screen();
  }
  function frame(now) {
    raf = 0;
    if (!shown || !playing || document.hidden) return;
    if (last && T) { step(Math.min((now - last) / 1000, 0.1)); screen(); }
    last = now;
    raf = requestAnimationFrame(frame);
  }
  function tick() {
    if (!raf && shown && playing && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else tick(); });

  return {
    canvas,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      build();
      if (shown) draw();
    },
    /** Sets the toy and the look: v holds the DEV_ROWS.crt values. */
    set(v) {
      const next = { ...CRT };
      for (const k of Object.keys(CRT)) if (k in v) next[k] = v[k];
      if (next.ghost !== look.ghost) dirty = true;
      look = next;
      if (v.call && v.call !== toy) { toy = v.call; dirty = true; if (T) paint(); }
      if (shown) draw();
    },
    /** Shows or hides the card; the loop only runs while it is open. */
    show(on) {
      shown = on;
      canvas.style.display = on ? '' : 'none';
      if (on) { draw(); tick(); } else stop();
    },
    /** Starts or stops the sweep. */
    play(on) {
      playing = on;
      if (on) tick(); else stop();
    },
    get playing() { return playing; },
    reduced,
  };
}
