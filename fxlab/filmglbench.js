// FX lab's Film WebGL card: shared/film-gl.js on its own WebGL2 canvas.
// Thin bright posts, bars and a floor grid round a slow orbit camera.
// The scene draws to the screen, then one Film call filters it in place.
// A second, depth-only pass feeds the blur.
// It draws on change; Play only runs while the card is open.
import { program, uniforms, free } from '../shared/gl.js';
import { makeFilm } from '../shared/film-gl.js';
import { filmDue, filmTrail } from '../shared/film.js';

const VS = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aCol;
uniform mat4 uViewProj;
out vec3 vCol;
void main() { vCol = aCol; gl_Position = uViewProj * vec4(aPos, 1.0); }`;
const FS = `#version 300 es
precision mediump float;
in vec3 vCol;
out vec4 o;
void main() { o = vec4(vCol, 1.0); }`;

const FOV = 0.75, NEAR = 0.1, FAR = 200;
// The orbit: its radius, height, turn speed and target.
const DIST = 9, EYE_Y = 3.2, SPEED = 0.35, AT = [0, 1.2, 0];

/** The triangles of the test scene: position and colour, six numbers a vertex. */
function scene() {
  const out = [];
  // Each face takes its own shade, so edges read.
  const FACES = [[[1, 3, 7, 5], 0.8], [[0, 4, 6, 2], 0.6], [[2, 6, 7, 3], 1], [[0, 1, 5, 4], 0.4], [[4, 5, 7, 6], 0.9], [[0, 2, 3, 1], 0.7]];
  const box = (x, y, z, w, h, d, col, turn = 0) => {
    const c = Math.cos(turn), s = Math.sin(turn);
    const at = i => {
      const a = (i & 1 ? w : -w) / 2, b = (i & 2 ? h : -h) / 2, e = (i & 4 ? d : -d) / 2;
      return [x + a * c + e * s, y + b, z - a * s + e * c];
    };
    for (const [q, k] of FACES) for (const i of [q[0], q[1], q[2], q[0], q[2], q[3]]) out.push(...at(i), col[0] * k, col[1] * k, col[2] * k);
  };
  const WHITE = [0.95, 0.96, 1], AMBER = [1, 0.72, 0.2], CYAN = [0.2, 0.85, 1], RED = [1, 0.25, 0.2], GRID = [0.45, 0.5, 0.62];
  for (let i = -12; i <= 12; i += 2) { box(i, 0, 0, 0.025, 0.01, 24, GRID); box(0, 0, i, 24, 0.01, 0.025, GRID); }
  // A near fence of thin posts, and a far one.
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2;
    box(Math.cos(a) * 4.5, 0.9, Math.sin(a) * 4.5, 0.05, 1.8, 0.05, i % 4 ? WHITE : AMBER, -a);
    box(Math.cos(a + 0.11) * 14, 2, Math.sin(a + 0.11) * 14, 0.1, 4, 0.1, i % 2 ? CYAN : WHITE, -a);
  }
  // The subject at the orbit's target: a striped block and two thin rails.
  for (let i = -3; i <= 3; i++) box(i * 0.26, AT[1], 0, 0.13, 1.4, 0.6, i % 2 ? WHITE : RED);
  box(0, AT[1] + 0.95, 0, 2.6, 0.04, 0.04, CYAN);
  box(0, AT[1] - 0.95, 0, 2.6, 0.04, 0.04, AMBER);
  return new Float32Array(out);
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** a times b, column-major. */
const mul = (a, b) => Float32Array.from({ length: 16 }, (_, i) => a[i % 4] * b[i - i % 4] + a[4 + i % 4] * b[i - i % 4 + 1] + a[8 + i % 4] * b[i - i % 4 + 2] + a[12 + i % 4] * b[i - i % 4 + 3]);

/** The camera at time t: the matrices Film reads, and their product. */
function camera(t, aspect) {
  const eye = [Math.sin(t * SPEED) * DIST, EYE_Y, Math.cos(t * SPEED) * DIST];
  const back = unit(sub(eye, AT)), right = unit(cross([0, 1, 0], back)), up = cross(back, right);
  const world = new Float32Array([...right, 0, ...up, 0, ...back, 0, ...eye, 1]);
  const view = new Float32Array([right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0, -dot(right, eye), -dot(up, eye), -dot(back, eye), 1]);
  const f = 1 / Math.tan(FOV / 2), a = (FAR + NEAR) / (NEAR - FAR), b = 2 * FAR * NEAR / (NEAR - FAR);
  const proj = new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, a, -1, 0, 0, b, 0]);
  const projInv = new Float32Array([aspect / f, 0, 0, 0, 0, 1 / f, 0, 0, 0, 0, 0, 1 / b, 0, 0, -1, a / b]);
  return { proj, projInv, view, world, viewProj: mul(proj, view) };
}

/**
 * Builds the Film WebGL card on a new canvas, placed after the bench canvas.
 * @param {HTMLElement} after
 */
export function filmGlBench(after) {
  const canvas = document.createElement('canvas');
  canvas.style.display = 'none';
  after.after(canvas);
  // Antialias stays on: Film must copy a multisampled screen too.
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  const film = makeFilm(gl);
  // The scene has no sun to show: one light in the upper right lights the dirt.
  film.setLight({ at: [0.72, 0.62], k: 1, col: [1, 0.9, 0.75] });
  const prog = program(gl, VS, FS);
  const verts = scene(), count = verts.length / 6;
  const vao = gl.createVertexArray(), vbo = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  gl.bindVertexArray(null);
  /** @type {{ tex: WebGLTexture, fb: WebGLFramebuffer, depth: null, w: number, h: number } | null} */
  let deep = null;
  const depthTarget = () => {
    if (deep && deep.w === canvas.width && deep.h === canvas.height) return deep;
    free(gl, deep);
    const tex = gl.createTexture(), fb = gl.createFramebuffer(), w = canvas.width, h = canvas.height;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
    deep = { tex, fb, depth: null, w, h };
    return deep;
  };

  let shown = false, playing = false, linkedUp = false, raf = 0, last = 0, clock = 2;
  let vals = { ...film.look }, clean = false, split = 0.5;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const paint = (fb, cam) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.015, 0.018, 0.035, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog.p);
    gl.uniformMatrix4fv(prog.u.uViewProj, false, cam.viewProj);
    gl.bindVertexArray(vao);
    gl.enable(gl.DEPTH_TEST);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  };
  /** Draws the scene at time t; now is Film's clock in ms. */
  function draw(t, now) {
    if (!linkedUp || !canvas.width) return;
    const cam = camera(t, canvas.width / canvas.height), d = depthTarget();
    paint(d.fb, cam);
    paint(null, cam);
    film.render(now, { ...cam, depth: d.tex });
    if (!clean) return;
    // The clean side draws over the filtered frame, left of the split.
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, Math.round(split * canvas.width), canvas.height);
    paint(null, cam);
    gl.disable(gl.SCISSOR_TEST);
  }
  // A held frame shows the blend and the blur: a short run leads up to it.
  function still() {
    if (!shown || playing) return;
    const fps = film.look.fps, n = Math.min(30, filmTrail(film.look.blend) + 2), end = performance.now();
    film.reset();
    for (let i = n - 1; i >= 0; i--) draw(clock - i / fps, end - i * 1000 / fps);
  }
  function frame(now) {
    raf = 0;
    if (!shown || !playing || document.hidden) { last = 0; return; }
    raf = requestAnimationFrame(frame);
    if (!filmDue(now, last, film.look.fps)) return;
    clock += last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    draw(clock, now);
  }
  const tick = () => { if (!raf && shown && playing && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };

  film.ready.then(() => {
    if (!gl.getProgramParameter(prog.p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog.p) ?? 'link failed');
    uniforms(gl, prog);
    linkedUp = true;
    still();
  });
  return {
    canvas,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      still();
    },
    /**
     * Sets the knobs; clean shows the frame with no Film left of the split.
     * @param {{ fps: number, shutter: number, blend: number, grain: number, split: number, hal: number, dirt: number, roll: number }} v
     * @param {boolean} off
     * @param {number} at
     */
    set(v, off, at) {
      vals = { fps: v.fps, shutter: v.shutter, blend: v.blend };
      film.set(vals);
      film.setFinish({ grain: v.grain, split: v.split, hal: v.hal, dirt: v.dirt, roll: v.roll });
      clean = off; split = at;
      still();
    },
    /** Shows or hides the card; the loop only runs while it is open. */
    show(on) {
      const was = shown;
      shown = on;
      canvas.style.display = on ? '' : 'none';
      if (on && !was) still();
      if (on) tick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    /** Starts or stops the camera. */
    play(on) {
      playing = on;
      if (on) tick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; }
    },
    get playing() { return playing; },
    reduced,
  };
}
