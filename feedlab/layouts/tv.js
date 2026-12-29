// The moving picture: a toy's still, then its loop, drawn sharp and bright at any size.
// The change between two toys is the menu tube's own: rows slip, colours part, 0.38 s.
// A trial for a full-size shape of shared/menu/crt.ts; nothing else may use it.
import { TRI_VS, program, uniforms } from '../../shared/gl.js';
import { at, calm } from './base.js';

const FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uA, uB;
uniform vec2 uRes, uA0, uB0, uFocus;
uniform float uMix, uTime, uPx, uMove;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// Cover fit: the picture fills the box, cut at its long side.
vec2 cover(vec2 uv, vec2 img) { float a = uRes.x / uRes.y, b = img.x / img.y; vec2 s = a > b ? vec2(1.0, b / a) : vec2(a / b, 1.0); return uv * s + (1.0 - s) * uFocus; }
// Catmull-Rom in five reads, so a small loop stays crisp when it is large.
vec3 cubic(sampler2D t, vec2 uv, vec2 size) {
  vec2 p = uv * size, c = floor(p - 0.5) + 0.5, f = p - c;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2, a = (c - 1.0) / size, b = (c + w2 / w12) / size, d = (c + 2.0) / size;
  vec4 r = vec4(textureLod(t, vec2(b.x, a.y), 0.0).rgb, 1.0) * w12.x * w0.y + vec4(textureLod(t, vec2(a.x, b.y), 0.0).rgb, 1.0) * w0.x * w12.y + vec4(textureLod(t, b, 0.0).rgb, 1.0) * w12.x * w12.y + vec4(textureLod(t, vec2(d.x, b.y), 0.0).rgb, 1.0) * w3.x * w12.y + vec4(textureLod(t, vec2(b.x, d.y), 0.0).rgb, 1.0) * w12.x * w3.y;
  return max(r.rgb / r.a, 0.0);
}
vec3 pic(sampler2D t, vec2 uv, vec2 img, float part) {
  vec2 s = cover(uv, img), e = 1.0 / img;
  vec3 c = cubic(t, s, img);
  vec3 soft = (textureLod(t, s + vec2(e.x, 0.0), 0.0).rgb + textureLod(t, s - vec2(e.x, 0.0), 0.0).rgb + textureLod(t, s + vec2(0.0, e.y), 0.0).rgb + textureLod(t, s - vec2(0.0, e.y), 0.0).rgb) * 0.25;
  c = max(c + (c - soft) * 0.55, 0.0);
  if (part > 0.0) { c.r = textureLod(t, s + vec2(part, 0.0), 0.0).r; c.b = textureLod(t, s - vec2(part, 0.0), 0.0).b; }
  return c;
}
void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float row = floor(gl_FragCoord.y / (3.0 * uPx)), kick = pow(max(0.0, 1.0 - uMix / 0.36), 2.0) * step(uMix, 0.999), g = 1.0 - pow(1.0 - uMix, 4.0);
  uv.x += kick * 0.05 * (hash(vec2(floor(row / 3.0), floor(uTime * 30.0) + 5.0)) - 0.5);
  vec3 c = mix(pic(uA, uv, uA0, 0.006 * kick), pic(uB, uv, uB0, 0.006 * kick), g);
  // Fine rows and grain live only while the picture moves.
  float sy = fract(gl_FragCoord.y / (3.0 * uPx)) - 0.5;
  c *= 1.0 - uMove * 0.13 * smoothstep(0.1, 0.5, abs(sy));
  c += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * (0.045 * uMove + 0.16 * kick);
  o = vec4(c * (1.0 + 0.25 * kick), 1.0);
}`;

let LOOPS = new Set();
const listed = fetch(at('shared/loops/index.json')).then((r) => r.json()).then((l) => { LOOPS = new Set(l); }, () => {});
// Files go through memory, so the canvas may always read them.
const kept = new Map();
const blob = (url) => { if (!kept.has(url)) kept.set(url, fetch(url).then((r) => { if (!r.ok) throw Error(url); return r.blob(); })); return kept.get(url); };
const still = async (id) => createImageBitmap(await blob(at(`shared/stills/${id}.webp`)));

export function makeTv() {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const P = program(gl, TRI_VS, FS); uniforms(gl, P);
  const vao = gl.createVertexArray(), vid = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true });
  const tex = [0, 1].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([10, 11, 16, 255])); return t; });
  let size = [[1, 1], [1, 1]], mix = 1, move = 0, time = 0, last = 0, raf = 0, id = '', shown = -1, focus = [0.5, 0.5], asleep = false, dwell = 0, url = '', paint = null;
  const load = (slot, src, w, h) => { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, tex[slot]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); size[slot] = [w, h]; };
  const draw = () => {
    gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(P.p); gl.bindVertexArray(vao);
    tex.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.uniform1i(P.u.uA, 0); gl.uniform1i(P.u.uB, 1);
    gl.uniform2f(P.u.uRes, canvas.width, canvas.height); gl.uniform2f(P.u.uA0, ...size[0]); gl.uniform2f(P.u.uB0, ...size[1]); gl.uniform2f(P.u.uFocus, ...focus);
    gl.uniform1f(P.u.uMix, mix); gl.uniform1f(P.u.uTime, time); gl.uniform1f(P.u.uPx, Math.max(1, Math.round(canvas.width / (canvas.cssW || canvas.width)))); gl.uniform1f(P.u.uMove, move);
    gl.drawArrays(gl.TRIANGLES, 0, 3); paint?.(canvas);
  };
  const playing = () => !vid.paused && vid.readyState >= 2;
  const tick = (now) => {
    raf = 0; const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.033;
    if (last && now - last < 31) { raf = requestAnimationFrame(tick); return; }
    last = now; time += dt; let dirty = mix < 1; if (mix < 1) mix = Math.min(1, mix + dt / 0.38);
    if (playing()) { move = Math.min(1, move + dt * 3); if (vid.currentTime !== shown) { shown = vid.currentTime; load(1, vid, vid.videoWidth, vid.videoHeight); } dirty = true; }
    if (dirty) draw();
    if (mix < 1 || !vid.paused) raf = requestAnimationFrame(tick); else last = 0;
  };
  const wake = () => { raf ||= requestAnimationFrame(tick); };
  const start = async (want) => {
    await listed; if (!LOOPS.has(want) || calm()) return;
    const b = await blob(at(`shared/loops/${want}.mp4`)).catch(() => null); if (!b || want !== id || asleep) return;
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); vid.src = url; vid.play().then(wake, () => {});
  };
  const tv = {
    canvas,
    // Shows a toy at w x h px. onPaint(canvas) runs after each new frame.
    async show(next, w, h, { x = 0.5, y = 0.5, onPaint = null } = {}) {
      const d = Math.min(devicePixelRatio || 1, 1.5, 1920 / w), W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d)), same = next === id;
      paint = onPaint; focus = [x, y]; canvas.cssW = w; if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; if (id) draw(); }
      if (same) { if (id) draw(); return; }
      id = next; asleep = false; clearTimeout(dwell); vid.pause();
      const im = await still(next).catch(() => null); if (!im || next !== id) return;
      // What stands on the screen now is the old picture.
      if (mix >= 1 || mix > 0.4) { tex.reverse(); size.reverse(); }
      load(1, im, im.width, im.height); mix = calm() || !tv.used ? 1 : 0; move = 0; shown = -1; tv.used = true; draw(); wake();
      dwell = setTimeout(() => start(next), 180);
    },
    // No input for a while: the picture holds its last frame.
    sleep(on) { if (on === asleep) return; asleep = on; if (on) vid.pause(); else if (id && !calm()) { if (vid.src) vid.play().then(wake, () => {}); else start(id); } },
    stop() { clearTimeout(dwell); vid.pause(); paint = null; id = ''; },
    get id() { return id; }, get busy() { return raf !== 0; },
  };
  return tv;
}
