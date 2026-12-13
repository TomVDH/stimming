// Tests for shared/film-gl.ts on a recording stub context. Run `npm run build` first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeFilm } from '../shared/film-gl.js';
import { FILM, FILM_GAP, FILM_TAPS, filmNdcZ } from '../shared/film.js';

// A context that records calls and answers the few queries Film makes.
function stub({ alpha = true, width = 320, height = 180, enabled = [] } = {}) {
  const calls = [], uniforms = {}, sources = [], live = new Set(), on = new Set(enabled);
  let ids = 0;
  const own = {
    calls, uniforms, sources, live, on, drawingBufferWidth: width, drawingBufferHeight: height, canvas: { width, height }, TEXTURE0: 0,
    getContextAttributes: () => ({ alpha }),
    getExtension: () => null,
    isContextLost: () => false,
    isEnabled: c => on.has(c),
    enable: c => { on.add(c); calls.push(['enable', c]); },
    disable: c => { on.delete(c); calls.push(['disable', c]); },
    checkFramebufferStatus: () => 'FRAMEBUFFER_COMPLETE',
    shaderSource: (_, src) => sources.push(src),
    // Every uniform named in any shader counts as active.
    getProgramParameter: (_, what) => (what === 'ACTIVE_UNIFORMS' ? names().length : true),
    getActiveUniform: (_, i) => ({ name: names()[i] }),
    getUniformLocation: (_, name) => name,
    uniform1f: (name, v) => { uniforms[name] = v; },
    uniform1i: (name, v) => { uniforms[name] = v; },
    uniformMatrix4fv: (name, _, v) => { uniforms[name] = Array.from(v); },
  };
  const names = () => [...new Set(sources.flatMap(s => [...s.matchAll(/^uniform \w+ ([^;]+);/gm)].flatMap(m => m[1].split(',').map(n => n.trim()))))];
  return new Proxy(own, {
    get(t, k) {
      if (k in t) return t[k];
      // A constant is its own name.
      if (/^[A-Z0-9_]+$/.test(k)) return k;
      return (...args) => {
        calls.push([k, ...args]);
        if (k.startsWith('create')) { const o = { kind: k.slice(6), id: ++ids }; live.add(o); return o; }
        if (k.startsWith('delete')) live.delete(args[0]);
      };
    },
  });
}
const named = (gl, name) => gl.calls.filter(c => c[0] === name);
const film = async (opts, look) => {
  const gl = stub(opts), f = makeFilm(gl, look);
  await f.ready;
  return { gl, f };
};
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const moved = x => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1];
const cam = (x = 0, more = {}) => ({ proj: I, projInv: I, view: moved(-x), world: moved(x), ...more });

test('the shader takes its taps from film.ts', async () => {
  const { gl } = await film();
  assert.ok(gl.sources.some(s => s.includes(`const int TAPS = ${FILM_TAPS};`)));
});

test('render does nothing before the programs link', () => {
  const gl = stub(), f = makeFilm(gl), n = gl.calls.length;
  f.render(1000);
  assert.equal(gl.calls.length, n);
});

test('the first frame has no blend; later frames take the look', async () => {
  const { gl, f } = await film();
  assert.deepEqual(f.look, { ...FILM });
  f.render(1000);
  assert.equal(gl.uniforms.uBlend, 0);
  assert.equal(gl.uniforms.uShutter, 0);
  f.render(1033);
  assert.equal(gl.uniforms.uBlend, FILM.blend);
  assert.equal(named(gl, 'copyTexSubImage2D').length, 2);
  assert.equal(named(gl, 'drawArrays').length, 4);
});

test('a long gap and reset() both drop the last frame', async () => {
  const { gl, f } = await film();
  f.render(1000, cam());
  f.render(1033, cam(1));
  f.render(1033 + FILM_GAP + 1, cam(2));
  assert.equal(gl.uniforms.uBlend, 0);
  assert.equal(gl.uniforms.uShutter, 0);
  f.render(1400, cam(3));
  assert.equal(gl.uniforms.uBlend, FILM.blend);
  f.reset();
  f.render(1433, cam(4));
  assert.equal(gl.uniforms.uBlend, 0);
  assert.equal(gl.uniforms.uShutter, 0);
});

test('motion blurs from the last camera, and needs one frame with a camera first', async () => {
  const { gl, f } = await film();
  f.render(1000);
  f.render(1033, cam(1));
  assert.equal(gl.uniforms.uShutter, 0);
  f.render(1066, cam(2));
  assert.equal(gl.uniforms.uShutter, FILM.shutter);
  assert.deepEqual(gl.uniforms.uPrevView, moved(-1));
  assert.deepEqual(gl.uniforms.uWorld, moved(2));
  f.render(1100);
  assert.equal(gl.uniforms.uShutter, 0);
  assert.equal(gl.uniforms.uBlend, FILM.blend);
});

test('depth wins over distance; with neither the pixels sit at the far plane', async () => {
  const { gl, f } = await film();
  f.render(1000, cam());
  f.render(1033, cam(1));
  assert.equal(gl.uniforms.uZ, 1);
  assert.equal(gl.uniforms.uHasDepth, 0);
  f.render(1066, cam(2, { dist: 4 }));
  assert.equal(gl.uniforms.uZ, filmNdcZ(I, 4));
  const depth = { kind: 'depth' };
  f.render(1100, cam(3, { depth }));
  assert.equal(gl.uniforms.uHasDepth, 1);
  assert.ok(named(gl, 'bindTexture').some(c => c[2] === depth));
});

test('a resize allocates new buffers and drops the last frame', async () => {
  const { gl, f } = await film();
  f.render(1000);
  f.render(1033);
  assert.equal(named(gl, 'texStorage2D').length, 4);
  gl.drawingBufferWidth = 640;
  f.render(1066);
  assert.equal(named(gl, 'texStorage2D').length, 7);
  assert.equal(named(gl, 'texStorage2D').at(-1)[4], 640);
  assert.equal(gl.uniforms.uBlend, 0);
});

test('the input keeps the canvas format: no alpha without a canvas alpha', async () => {
  for (const [alpha, format] of [[false, 'RGB8'], [true, 'RGBA8']]) {
    const { gl, f } = await film({ alpha });
    const before = named(gl, 'texStorage2D').length;
    f.render(1000);
    assert.equal(named(gl, 'texStorage2D')[before][3], format);
  }
});

test('render puts the capability switches back', async () => {
  const { gl, f } = await film({ enabled: ['DEPTH_TEST', 'CULL_FACE'] });
  f.render(1000);
  assert.deepEqual([...gl.on].sort(), ['CULL_FACE', 'DEPTH_TEST']);
  assert.ok(named(gl, 'disable').some(c => c[1] === 'DEPTH_TEST'));
});

test('set(null) turns Film off; a look turns it on with a clean start', async () => {
  const { gl, f } = await film();
  f.render(1000);
  f.set(null);
  const n = gl.calls.length;
  f.render(1033);
  assert.equal(f.on, false);
  assert.equal(gl.calls.length, n);
  f.set({ blend: 0.5, fps: 500 });
  assert.equal(f.on, true);
  assert.deepEqual(f.look, { fps: 60, blend: 0.5, shutter: FILM.shutter });
  f.render(1066);
  assert.equal(gl.uniforms.uBlend, 0);
});

test('opts.look null starts Film off', async () => {
  const { f } = await film({}, { look: null });
  assert.equal(f.on, false);
});

test('dispose frees every object, before and after the link', async () => {
  const { gl, f } = await film();
  f.render(1000);
  f.dispose();
  assert.deepEqual([...gl.live], []);
  const early = stub(), g = makeFilm(early);
  g.dispose();
  await g.ready;
  assert.deepEqual([...early.live], []);
});
