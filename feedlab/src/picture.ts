// The picture: a toy's still, full height, fed in from the right edge.
// It arrives as dots: white, then the picture's colour, then the picture. At rest it draws nothing.
import { TRI_VS, program, linked, bind, onContextLoss } from '../../shared/gl.js';
import type { CRTClock } from '../../shared/menu/crt.js';

const FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uOld, uNew;
uniform vec2 uRes;
uniform float uCell, uFront, uEdge, uZoom, uFlash;

float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float wave(float y) { float i = floor(y), f = fract(y); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }

vec2 cover(vec2 p) { return (p - uRes * 0.5) / max(uRes.x, uRes.y) * uZoom + 0.5; }
// Nine weights in five reads keep a small still sharp at this size.
vec3 still(vec2 uv) {
  vec2 size = vec2(textureSize(uNew, 0)), at = uv * size, c = floor(at - 0.5) + 0.5, f = at - c;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), w12 = w1 + w2;
  vec2 a = (c - 1.0) / size, b = (c + w2 / w12) / size, d = (c + 2.0) / size;
  vec4 s = vec4(texture(uNew, vec2(b.x, a.y)).rgb, 1.0) * w12.x * w0.y + vec4(texture(uNew, vec2(a.x, b.y)).rgb, 1.0) * w0.x * w12.y
    + vec4(texture(uNew, b).rgb, 1.0) * w12.x * w12.y + vec4(texture(uNew, vec2(d.x, b.y)).rgb, 1.0) * w3.x * w12.y
    + vec4(texture(uNew, vec2(b.x, d.y)).rgb, 1.0) * w12.x * w3.y;
  return clamp(s.rgb / s.a, 0.0, 1.0);
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  // The dots stand on a grid turned by 45 degrees.
  const mat2 R = mat2(0.70710678, 0.70710678, -0.70710678, 0.70710678);
  vec2 c = (floor(R * p / uCell) + 0.5) * uCell * R;
  float far = distance(p, c), ramp = uCell * 26.0;
  // The front is ragged, as a torn edge of film.
  float ragged = (wave(c.y / uRes.y * 5.0) * 0.7 + wave(c.y / uRes.y * 17.0) * 0.3) * uRes.x * 0.3;
  float on = clamp((c.x + ragged - uFront) / ramp, 0.0, 1.0);
  float rest = mix(1.0, clamp(c.x / (uCell * 20.0), 0.0, 1.0), uEdge);
  float r = uCell * 0.75 * min(pow(on, 0.75), pow(rest, 0.8));
  float dot = (1.0 - smoothstep(r - 0.7, r + 0.7, far)) * smoothstep(0.1, 1.2, r);
  if (min(on, rest) >= 1.0) dot = 1.0;
  vec3 whole = still(cover(p)), flat_ = textureLod(uNew, cover(c), 3.0).rgb;
  vec3 col = mix(flat_, whole, smoothstep(0.55, 1.0, on));
  col = mix(col, vec3(1.0), uFlash * (1.0 - smoothstep(0.12, 0.5, on)));
  // The old picture leaves under the new one's dots.
  vec4 old = texture(uOld, vUv) * (1.0 - smoothstep(0.3, 1.0, on));
  o = mix(old, vec4(col, 1.0), dot);
}`;

// CSS pixels for a dot's cell.
const CELL = 8;

export type Picture = Awaited<ReturnType<typeof makePicture>>;

export async function makePicture(canvas: HTMLCanvasElement, clock: () => CRTClock, pace: () => number) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false })!;
  const prog = program(gl, TRI_VS, FS);
  await linked(gl, { prog });
  gl.bindVertexArray(gl.createVertexArray());
  const u = prog.u;
  let W = 0, H = 0, turn = 0, has = false;
  // way: 1 runs a picture in, -1 runs it out.
  let t = 1, long = 1, way = 1, flash = 1;

  const tex = () => {
    const x = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return x;
  };
  const old = tex(), now = tex();
  // On a phone the picture is as wide as the screen, with no dots at rest.
  const phone = matchMedia('(max-width: 860px)');

  function draw() {
    if (!W) return;
    const dpr = W / canvas.clientWidth, cell = CELL * dpr, ramp = cell * 26;
    const q = way > 0 ? 1 - (1 - t) ** 2.6 : t * t * (3 - 2 * t), at = way > 0 ? 1 - q : q;
    gl.viewport(0, 0, W, H);
    gl.useProgram(prog.p);
    bind(gl, prog, 'uOld', 0, old);
    bind(gl, prog, 'uNew', 1, now);
    gl.uniform2f(u.uRes, W, H);
    gl.uniform1f(u.uCell, cell);
    // The front runs from past the right edge to one ramp past the left edge.
    gl.uniform1f(u.uFront, has ? -ramp + (W * 1.3 + ramp) * at : W * 2);
    gl.uniform1f(u.uEdge, phone.matches ? 0 : 1);
    gl.uniform1f(u.uZoom, way > 0 ? 0.9 + 0.1 * q : 1);
    gl.uniform1f(u.uFlash, flash);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function step(_: number, dt: number): boolean {
    t = Math.min(1, t + dt * pace() / long);
    draw();
    if (t === 1 && way < 0) has = false;
    return t < 1;
  }
  /** Keeps the frame on show, so a new picture can cut in at any time. */
  function keep() {
    draw();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, old);
    gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, W, H, 0);
  }
  function wipe() {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, old);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }
  function run(dir: 1 | -1, secs: number) {
    way = dir;
    long = secs || 1;
    t = secs ? 0 : 1;
    if (secs) clock().add(step); else draw();
  }

  function size() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = canvas.width = Math.round(canvas.clientWidth * dpr);
    H = canvas.height = Math.round(canvas.clientHeight * dpr);
    wipe();
    t = 1;
    draw();
  }
  onContextLoss(canvas, { lost: () => { canvas.hidden = true; } });

  return {
    size,
    /** Runs a still in over secs; 0 shows it at once. */
    async show(url: string, secs: number, white: number) {
      const mine = ++turn;
      const img = new Image();
      img.src = url;
      await img.decode().catch(() => null);
      if (mine !== turn || !img.naturalWidth) return;
      if (!W) size(); else keep();
      flash = white;
      has = true;
      gl.activeTexture(gl.TEXTURE0 + 1);
      gl.bindTexture(gl.TEXTURE_2D, now);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      run(1, secs);
    },
    /** Runs the picture out to the right, back into dots. */
    clear(secs: number) {
      turn++;
      if (!has) return;
      wipe();
      run(-1, secs);
    },
  };
}
