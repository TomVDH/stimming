// Film on raw WebGL2: a drop-in filter over the frame on the screen.
// The values and the maths live in film.ts.
// It never imports three.js. A three.js host uses it on the renderer's own context.
//
// Use:
//   const film = makeFilm(gl);
//   film.set(filmOn ? FILM : null);                  // on or off, from the toy's setting
//   if (film.on && !filmDue(now, last, film.look.fps)) return;  // the toy holds the frame cap
//   last = now;
//   draw();                                          // to the screen, exactly as without Film
//   film.render(now, motion);                        // in the same task as draw()
//
// A skipped frame must not clear or draw the canvas.
// motion is optional. Without it, Film blends and does not blur.
// The blur follows the camera only; a thing that moves alone does not blur.
// With motion.depth, each pixel blurs by its own distance.
// With motion.dist, every pixel counts as that far along the view axis.
// Give an orbit camera the distance to its target.
// With neither, every pixel sits at the far plane: only camera turns blur.
//
// render() leaves the blend, depth, cull, scissor and stencil switches as it found them.
// It changes the program, the vertex array, the framebuffer and the viewport.
// It leaves texture units 0 to 2 empty.
// A raw host sets these again each frame.
// A three.js host calls renderer.resetState() after render().
// A lost context kills the Film: dispose it and make a new one.
import { FILM_TAPS, filmLook, filmNdcZ, filmStale, type FilmLook } from './film.js';
import { TRI_VS, free, linked, program, renderable, target, tri } from './gl.js';

/** The camera for the blur. Matrices are column-major, as GL and three.js hold them. */
export type FilmMotion = {
  proj: Float32Array | number[];
  projInv: Float32Array | number[];
  /** World to view. */
  view: Float32Array | number[];
  /** View to world. */
  world: Float32Array | number[];
  /** The frame's depth, 0 to 1, with NEAREST filtering and no compare mode. */
  depth?: WebGLTexture | null;
  /** The view distance of the subject, for a host with no depth texture. */
  dist?: number;
};

export type FilmGl = {
  /** The look now set. */
  readonly look: FilmLook;
  /** False while Film is off: render() then does nothing. */
  readonly on: boolean;
  /** A look turns Film on; missing values come from FILM. null turns it off. */
  set(look: Partial<FilmLook> | null): void;
  /** Resolves when the programs link. Before that, render() does nothing. */
  readonly ready: Promise<void>;
  /** Filters the frame on the screen, in place. now is in ms. */
  render(now: number, motion?: FilmMotion | null): void;
  /** Drops the last frame: the next one has no blend and no blur. */
  reset(): void;
  dispose(): void;
};

const FILM_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc, uLast, uDepth;
uniform mat4 uProjInv, uWorld, uPrevView, uPrevProj;
uniform float uBlend, uShutter, uZ;
uniform bool uHasDepth;
const int TAPS = ${FILM_TAPS};
void main() {
  vec2 move = vec2(0.0);
  if (uShutter > 0.0) {
    float z = uHasDepth ? texture(uDepth, vUv).r * 2.0 - 1.0 : uZ;
    // No divide before the last step, so an endless far plane stays finite.
    vec4 was = uPrevProj * (uPrevView * (uWorld * (uProjInv * vec4(vUv * 2.0 - 1.0, z, 1.0))));
    if (was.w > 0.0) move = (vUv - (was.xy / was.w * 0.5 + 0.5)) * uShutter;
  }
  vec4 c;
  if (move == vec2(0.0)) c = texture(uSrc, vUv);
  else {
    // Interleaved gradient noise offsets each pixel's taps, so no ghost copies show.
    float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    c = vec4(0.0);
    for (int k = 0; k < TAPS; k++) c += texture(uSrc, vUv - move * ((j + float(k)) / float(TAPS)));
    c /= float(TAPS);
  }
  o = mix(c, texture(uLast, vUv), uBlend);
}`;

const SHOW_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc;
void main() { o = texture(uSrc, vUv); }`;

/** Makes a Film on a WebGL2 context. Film starts on; opts.look null starts it off. */
export function makeFilm(gl: WebGL2RenderingContext, opts: { look?: Partial<FilmLook> | null } = {}): FilmGl {
  let look = filmLook(opts.look ?? {}), on = opts.look !== null;
  // A canvas with no alpha gives no alpha to copy.
  const inputFormat = gl.getContextAttributes()?.alpha === false ? gl.RGB8 : gl.RGBA8;
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('EXT_color_buffer_half_float');
  const histFormat = renderable(gl, gl.RGBA16F) ? gl.RGBA16F : gl.RGBA8;
  const P = { film: program(gl, TRI_VS, FILM_FS), show: program(gl, TRI_VS, SHOW_FS) };
  const vao = gl.createVertexArray();
  type Target = ReturnType<typeof target>;
  let buf: { input: Target; hist: [Target, Target] } | null = null;
  let k = 0, at = 0, had = false, seen = false, live = false, dead = false;
  const prevView = new Float32Array(16), prevProj = new Float32Array(16);
  const drop = () => { had = seen = false; at = 0; };
  const freeBuffers = () => {
    if (!buf) return;
    for (const t of [buf.input, ...buf.hist]) free(gl, t);
    buf = null;
  };
  const freePrograms = () => {
    for (const q of [P.film, P.show]) { gl.deleteProgram(q.p); gl.deleteShader(q.v); gl.deleteShader(q.f); }
  };
  // A dispose before the link ends waits here: a deleted program never reports done.
  const ready = linked(gl, P).then(
    () => { if (dead) freePrograms(); else live = true; },
    (err: unknown) => { if (dead) freePrograms(); else throw err; },
  );
  const size = (w: number, h: number) => {
    if (buf && buf.input.w === w && buf.input.h === h) return buf;
    freeBuffers();
    drop();
    gl.activeTexture(gl.TEXTURE0);
    const hist = () => target(gl, w, h, { format: histFormat });
    buf = { input: target(gl, w, h, { format: inputFormat }), hist: [hist(), hist()] };
    return buf;
  };
  const put = (unit: number, tex: WebGLTexture | null) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
  };

  return {
    get look() { return look; },
    get on() { return on; },
    ready,
    set(next) {
      if (next === null) { on = false; drop(); return; }
      look = filmLook(next);
      on = true;
    },
    render(now, motion) {
      if (!live || dead || !on || gl.isContextLost()) return;
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      if (!w || !h) return;
      const caps = [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST].filter(c => gl.isEnabled(c));
      for (const c of caps) gl.disable(c);
      const { input, hist } = size(w, h);
      // A held frame must not trail into the next one.
      if (filmStale(now, at)) had = seen = false;
      at = now;
      // Copy the frame on the screen.
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      put(0, input.tex);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);

      const u = P.film.u, m = motion ?? null, depth = m?.depth ?? null;
      gl.useProgram(P.film.p);
      put(1, hist[k ^ 1].tex);
      // The depth sampler must hold some texture, even when unread.
      put(2, depth ?? input.tex);
      gl.uniform1i(u.uSrc, 0);
      gl.uniform1i(u.uLast, 1);
      gl.uniform1i(u.uDepth, 2);
      gl.uniform1i(u.uHasDepth, depth ? 1 : 0);
      gl.uniform1f(u.uBlend, had ? look.blend : 0);
      // The first frame has no last camera: no blur.
      const blur = !!m && seen;
      gl.uniform1f(u.uShutter, blur ? look.shutter : 0);
      gl.uniform1f(u.uZ, m?.dist && m.dist > 0 ? filmNdcZ(m.proj, m.dist) : 1);
      if (m && blur) {
        gl.uniformMatrix4fv(u.uProjInv, false, m.projInv);
        gl.uniformMatrix4fv(u.uWorld, false, m.world);
        gl.uniformMatrix4fv(u.uPrevView, false, prevView);
        gl.uniformMatrix4fv(u.uPrevProj, false, prevProj);
      }
      gl.bindVertexArray(vao);
      tri(gl, hist[k]);

      // Show the new history.
      gl.useProgram(P.show.p);
      put(0, hist[k].tex);
      gl.uniform1i(P.show.u.uSrc, 0);
      tri(gl, null);

      for (const unit of [2, 1, 0]) put(unit, null);
      gl.bindVertexArray(null);
      for (const c of caps) gl.enable(c);
      k ^= 1;
      had = true;
      seen = !!m;
      if (m) { prevView.set(m.view); prevProj.set(m.proj); }
    },
    reset: drop,
    dispose() {
      if (dead) return;
      dead = true;
      freeBuffers();
      gl.deleteVertexArray(vao);
      if (live) freePrograms();
    },
  };
}
