// GL: the sheets, the targets and the passes of one frame.
import { TRI_VS, program, linked, target, free, bind, to, tri } from '../../shared/gl.js';
import { bloomChain } from '../../shared/glow.js';
import { ELEMENTS, SURFACES, exitPupil } from './optics.ts';
import { bakeMoving, bakeFixed } from './barrel.ts';
import type { Sheet } from './barrel.ts';
import { sceneFS, CARD_FS, PICTURE_FS, LINE_VS, LINE_FS, MERGE_FS, FINAL_FS } from './shaders.ts';
import type { Pose } from './bird.ts';

export type Vec3 = [number, number, number];
export interface View { eye: Vec3; right: Vec3; up: Vec3; fwd: Vec3; tan: [number, number] }
export interface Look {
  satin: number; frost: number; key: number; fill: number; rim: number;
  line: number; width: number; scatter: number; bird: number; show: number;
}
export interface Post { threshold: number; cap: number; levels: number; strength: number; vig: number; vigIn: number; grain: number; exposure: number }
export interface Frame {
  view: View; look: Look; post: Post;
  shift: number; turn: number; stop: number; irisTurn: number; hot: [number, number];
  // The share of the full size to trace at, 0 to 1.
  part: number;
  bounce: number; steps: number; shadow: number;
  bird: Pose; flash: number;
  // The width of a point on the ground glass, in millimetres.
  blur: number;
  // True when the picture on the ground glass changes.
  fresh: boolean;
  // Samples to trace in this frame.
  passes: number;
}

// An even spread over the unit square, the same for every pixel of a frame.
const r2 = (i: number, a: number, b: number): [number, number] => [(0.5 + i * a) % 1, (0.5 + i * b) % 1];

export async function createRenderer(gl: WebGL2RenderingContext) {
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float targets');
  const moving = bakeMoving(), fixed = bakeFixed();
  const vao = gl.createVertexArray();
  const set = await linked(gl, {
    scene: program(gl, TRI_VS, sceneFS(moving, fixed)),
    card: program(gl, TRI_VS, CARD_FS),
    picture: program(gl, TRI_VS, PICTURE_FS),
    line: program(gl, LINE_VS, LINE_FS),
    merge: program(gl, TRI_VS, MERGE_FS),
    final: program(gl, TRI_VS, FINAL_FS),
  });
  const sheet = (s: Sheet) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, s.W, s.H);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, s.W, s.H, gl.RGBA, gl.FLOAT, s.data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return tex;
  };
  const tMoving = sheet(moving), tFixed = sheet(fixed);
  const bloom = bloomChain(gl, { max: 6 });
  const CW = 672, CH = 456, PW = 420, PH = 285, TAPS = 28;
  const card = target(gl, CW, CH, { mips: true }), picture = target(gl, PW, PH), pupil = exitPupil();

  // The light lines: one instance per leg.
  const lineVao = gl.createVertexArray(), lineBuf = gl.createBuffer();
  gl.bindVertexArray(lineVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
  for (const i of [0, 1]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);
  let legs = 0;

  let W = 0, H = 0;
  type Target = ReturnType<typeof target>;
  let scene: Target | null = null, light: Target | null = null, frame: Target | null = null;
  let n = 0;

  const eye = (u: Record<string, WebGLUniformLocation | null>, v: View) => {
    gl.uniform3f(u.uEye, ...v.eye);
    gl.uniform3f(u.uRight, ...v.right);
    gl.uniform3f(u.uUp, ...v.up);
    gl.uniform3f(u.uFwd, ...v.fwd);
    gl.uniform2f(u.uTan, ...v.tan);
  };

  // One sample joins the running mean.
  const sample = (u: Record<string, WebGLUniformLocation | null>, pw: number, ph: number) => {
    const px = r2(n, 0.7548777, 0.5698403), lamp = r2(n, 0.6180340, 0.8191725), sat = r2(n, 0.8191725, 0.7548777);
    const ang = sat[0] * Math.PI * 2, rad = Math.sqrt(sat[1]) * (n ? 1 : 0);
    gl.uniform2f(u.uPix, n ? (px[0] - 0.5) * 2 / pw : 0, n ? (px[1] - 0.5) * 2 / ph : 0);
    gl.uniform2f(u.uLampJ, lamp[0] * 2 - 1, lamp[1] * 2 - 1);
    gl.uniform2f(u.uSatinJ, Math.cos(ang) * rad, Math.sin(ang) * rad);
    if (n) {
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendColor(0, 0, 0, 1 / (n + 1));
      gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
    } else gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    n++;
  };
  // The GPU's own clock tells what one sample costs, in milliseconds.
  const tq = gl.getExtension('EXT_disjoint_timer_query_webgl2') as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  let query: WebGLQuery | null = null, queried = 1, cost = 0;
  const time = (run: () => void, passes: number) => {
    if (query && tq && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
      if (!gl.getParameter(tq.GPU_DISJOINT_EXT)) cost = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6 / queried;
      gl.deleteQuery(query);
      query = null;
    }
    const mine = tq && !query ? gl.createQuery() : null;
    if (mine && tq) gl.beginQuery(tq.TIME_ELAPSED_EXT, mine);
    run();
    if (mine && tq) { gl.endQuery(tq.TIME_ELAPSED_EXT); query = mine; queried = passes; }
  };

  type Uniforms = Record<string, WebGLUniformLocation | null>;
  const birdUniforms = (u: Uniforms, f: Frame) => {
    const b = f.bird;
    gl.uniform4f(u.uBird, b.x, b.y, b.yaw, b.sq);
    gl.uniform4f(u.uPose, b.pitch, b.roll, b.beak, b.wing);
    gl.uniform1f(u.uKeyTurn, b.key);
    gl.uniform1f(u.uFlash, f.flash);
    gl.uniform1f(u.uBirdLit, f.look.bird);
    gl.uniform1i(u.uBirdSteps, 44);
    gl.uniform1i(u.uFour, 4);
  };
  // The bird on its card, then the card through the glass.
  const expose = (f: Frame) => {
    const far = (f.shift + 30 - f.bird.x) / 50 * 1.25, fx = 18.6 * far, fy = 12.6 * far;
    gl.disable(gl.BLEND);
    let u: Uniforms = set.card.u;
    gl.useProgram(set.card.p);
    birdUniforms(u, f);
    gl.uniform2f(u.uField, fx, fy);
    gl.uniform1f(u.uFrom, f.shift + 22);
    tri(gl, card, vao);
    gl.bindTexture(gl.TEXTURE_2D, card.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    u = set.picture.u;
    gl.useProgram(set.picture.p);
    bind(gl, set.picture, 'uCard', 0, card);
    gl.uniform2f(u.uField, fx, fy);
    gl.uniform2f(u.uPupil, pupil.x, f.stop * pupil.scale * 1.03);
    gl.uniform1f(u.uShift, f.shift);
    gl.uniform1f(u.uStop, f.stop);
    gl.uniform1f(u.uBirdX, f.bird.x);
    // Wide blur reads a coarser card, so the taps never show.
    gl.uniform1f(u.uLod, Math.log2(Math.max(1, f.blur / 46.5 * CW / Math.sqrt(TAPS) * 1.2)));
    gl.uniform1i(u.uTaps, TAPS);
    gl.uniform1i(u.uSurfaces, SURFACES.length);
    gl.uniform1i(u.uThree, 3);
    tri(gl, picture, vao);
  };

  return {
    // Milliseconds of GPU time per sample; 0 is unknown.
    get cost() { return cost; },
    // Samples in the current picture.
    get samples() { return n; },
    reset() { n = 0; },
    size(w: number, h: number) {
      if (w === W && h === H) return;
      W = w; H = h; n = 0;
      free(gl, scene); free(gl, light); free(gl, frame);
      scene = target(gl, W, H, { check: true });
      light = target(gl, W, H);
      frame = target(gl, W, H);
    },
    // Each leg holds x0, y0, x1, y1, then red, green, blue and a spare.
    lines(data: Float32Array) {
      legs = data.length / 8;
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    },
    draw(f: Frame) {
      if (!scene || !light || !frame) return;
      const pw = Math.max(1, Math.round(W * f.part)), ph = Math.max(1, Math.round(H * f.part));
      gl.disable(gl.DEPTH_TEST);
      if (f.fresh) expose(f);
      let u = set.scene.u;
      gl.useProgram(set.scene.p);
      bind(gl, set.scene, 'uMoving', 0, tMoving);
      bind(gl, set.scene, 'uFixed', 1, tFixed);
      bind(gl, set.scene, 'uPicture', 2, picture);
      birdUniforms(u, f);
      gl.uniform1f(u.uShow, f.look.show);
      eye(u, f.view);
      gl.uniform1f(u.uShift, f.shift);
      gl.uniform1f(u.uTurn, f.turn);
      gl.uniform1f(u.uStop, f.stop);
      gl.uniform1f(u.uIrisTurn, f.irisTurn);
      gl.uniform1f(u.uSatin, f.look.satin);
      gl.uniform1f(u.uFrost, f.look.frost);
      gl.uniform1f(u.uKey, f.look.key);
      gl.uniform1f(u.uFill, f.look.fill);
      gl.uniform1f(u.uRim, f.look.rim);
      gl.uniform2f(u.uHot, ...f.hot);
      gl.uniform1i(u.uBounce, f.bounce);
      gl.uniform1i(u.uSteps, f.steps);
      gl.uniform1i(u.uShadow, f.shadow);
      gl.uniform1i(u.uElements, ELEMENTS.length);
      gl.uniform1i(u.uSurfaces, SURFACES.length);
      gl.bindVertexArray(vao);
      gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fb);
      gl.viewport(0, 0, pw, ph);
      time(() => { for (let i = 0; i < f.passes; i++) sample(u, pw, ph); }, f.passes);

      // The light adds up on black, then once more in the table.
      to(gl, light);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      u = set.line.u;
      gl.useProgram(set.line.p);
      eye(u, f.view);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform1f(u.uWidth, f.look.width);
      gl.bindVertexArray(lineVao);
      for (const [mirror, gain] of [[0, 1], [1, 0.26]]) {
        gl.uniform1f(u.uMirror, mirror);
        gl.uniform1f(u.uGain, gain);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, legs);
      }
      gl.disable(gl.BLEND);

      gl.useProgram(set.merge.p);
      bind(gl, set.merge, 'uScene', 0, scene);
      bind(gl, set.merge, 'uLight', 1, light);
      gl.uniform2f(set.merge.u.uPart, pw / W, ph / H);
      tri(gl, frame, vao);

      const glow = bloom.render(frame.tex, W, H, { threshold: f.post.threshold, cap: f.post.cap, levels: f.post.levels, knee: 0.5 });
      u = set.final.u;
      gl.useProgram(set.final.p);
      bind(gl, set.final, 'uFrame', 0, frame);
      bind(gl, set.final, 'uBloom', 1, glow);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform3f(u.uTint, 0, 0, 0);
      gl.uniform1f(u.uStrength, f.post.strength);
      gl.uniform1f(u.uScatter, f.look.scatter);
      gl.uniform1f(u.uVig, f.post.vig);
      gl.uniform1f(u.uVigIn, f.post.vigIn);
      gl.uniform1f(u.uGrain, f.post.grain);
      gl.uniform1f(u.uExposure, f.post.exposure);
      tri(gl, null, vao);
    },
  };
}
export type Renderer = Awaited<ReturnType<typeof createRenderer>>;
