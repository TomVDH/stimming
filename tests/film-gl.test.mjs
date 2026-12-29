// Tests for shared/film-gl.ts on a recording stub context. Run `npm run build` first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeFilm } from '../shared/film-gl.js';
import { FILM, FILM_GAP, FILM_TAPS, FINISH, filmNdcZ } from '../shared/film.js';
import { lensStyle } from '../shared/lens-styles.js';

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
    uniform2f: (name, ...v) => { uniforms[name] = v; },
    uniform3f: (name, ...v) => { uniforms[name] = v; },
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

test('the film pass reads level 0 of the new frame, which has no mips yet', () => {
  const gl = stub();
  makeFilm(gl);
  const pass = gl.sources.find(s => s.includes('uShutter'));
  assert.equal([...pass.matchAll(/textureLod\(uSrc, .*, 0\.0\)/g)].length, 2);
  assert.ok(!/texture\(uSrc/.test(pass));
});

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
  // One dirt bake, then the film and show passes of each frame.
  assert.equal(named(gl, 'drawArrays').length, 5);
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

test('a speed map blurs objects with no camera, over the frame time', async () => {
  const { gl, f } = await film();
  const speed = { kind: 'Texture', id: 'speed' };
  f.render(1000, { speed });
  // The first frame has no frame time: no object blur.
  assert.equal(gl.uniforms.uSpeedK, 0);
  f.render(1033, { speed, speedScale: 2 });
  assert.ok(Math.abs(gl.uniforms.uSpeedK - 2 * 0.033 * FILM.shutter) < 1e-9);
  assert.equal(gl.uniforms.uShutter, 0);
  assert.equal(gl.uniforms.uSpeed, 3);
  assert.ok(named(gl, 'bindTexture').some(c => c[2] === speed));
  f.render(1066);
  assert.equal(gl.uniforms.uSpeedK, 0);
});

test('a speed map adds to the camera blur', async () => {
  const { gl, f } = await film();
  const speed = { kind: 'Texture', id: 'speed' };
  f.render(1000, cam());
  f.render(1033, cam(1, { speed }));
  assert.equal(gl.uniforms.uShutter, FILM.shutter);
  assert.ok(gl.uniforms.uSpeedK > 0);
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
  const n = named(gl, 'texStorage2D').length;
  gl.drawingBufferWidth = 640;
  f.render(1066);
  assert.equal(named(gl, 'texStorage2D').length, n + 3);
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

const mul = { grain: 1, split: 1, hal: 1, dirt: 1, roll: 1 };

test('the finish starts at Star Chart: every amount 1, the values from film.ts', async () => {
  const { gl, f } = await film();
  assert.deepEqual(f.finish, mul);
  const show = gl.sources.find(s => s.includes('uGrain'));
  assert.ok(show.includes(`* ${FINISH.grain.toFixed(7)} * uGrain`));
  assert.ok(show.includes(`${FINISH.split.toFixed(7)} * uSplit`));
  assert.ok(show.includes('pcg3') && show.includes('cos(6.2831853'));
  f.render(1000);
  for (const [name, v] of Object.entries({ uGrain: 1, uSplit: 1, uHal: 1, uDirtK: 1, uRoll: 1 })) assert.equal(gl.uniforms[name], v, name);
  assert.deepEqual(gl.uniforms.uTint, [...FINISH.halTint]);
  // A plain light has no disc.
  assert.equal(gl.uniforms.uSunR, 0);
  assert.equal(gl.uniforms.uKnee, FINISH.halKnee);
  assert.equal(gl.uniforms.uFall, FINISH.dirtFall);
});

test('the multipliers come from the preset, setFinish and clamp', async () => {
  const { gl, f } = await film({}, { finish: { grain: 0.5, dirt: 0 } });
  assert.deepEqual(f.finish, { ...mul, grain: 0.5, dirt: 0 });
  f.render(1000);
  assert.equal(gl.uniforms.uGrain, 0.5);
  assert.equal(gl.uniforms.uDirtK, 0);
  f.setFinish({ hal: 2, roll: 99 });
  assert.deepEqual(f.finish, { ...mul, grain: 0.5, dirt: 0, hal: 2, roll: 4 });
  f.render(1033);
  assert.equal(gl.uniforms.uHal, 2);
  assert.equal(gl.uniforms.uGrain, 0.5);
});

test('the dirt is off without a light and lit by one', async () => {
  const { gl, f } = await film();
  f.render(1000);
  assert.equal(gl.uniforms.uSunK, 0);
  f.setLight({ at: [0.7, 0.4], k: 1.5, col: [1, 0.5, 0.25] });
  f.render(1033);
  assert.equal(gl.uniforms.uSunK, 1.5);
  assert.deepEqual(gl.uniforms.uSunAt, [0.7, 0.4]);
  assert.deepEqual(gl.uniforms.uSunCol, [1, 0.5, 0.25]);
  f.setLight(null);
  f.render(1066);
  assert.equal(gl.uniforms.uSunK, 0);
});

test('the grain moves with the clock and holds still for reduced motion', async () => {
  const { gl, f } = await film();
  f.render(2500);
  assert.equal(gl.uniforms.uTime, 2.5);
  const still = await film({}, { reduced: true });
  still.f.render(2500);
  assert.equal(still.gl.uniforms.uTime, 0);
});

test('a grain is one CSS pixel: the dpr is given or read', async () => {
  const given = await film({}, { dpr: 2 });
  given.f.render(1000);
  assert.equal(given.gl.uniforms.uDpr, 2);
  const { gl, f } = await film();
  gl.canvas.clientWidth = 160;
  f.render(1000);
  assert.equal(gl.uniforms.uDpr, 2);
  assert.equal(gl.uniforms.uAsp, 320 / 180);
});

test('the finish draws in the show pass only, and the history gets none', async () => {
  const { gl, f } = await film();
  const src = gl.sources.find(s => s.includes('uSrc, uLast'));
  for (const word of ['uGrain', 'uSplit', 'uHal', 'uDirt', 'uRoll', 'pcg3']) assert.ok(!src.includes(word), word);
  f.render(1000);
  // The mips build once per shown frame, after the film pass and before the show pass.
  const order = gl.calls.filter(c => ['drawArrays', 'generateMipmap'].includes(c[0])).map(c => c[0]);
  assert.deepEqual(order, ['drawArrays', 'drawArrays', 'generateMipmap', 'drawArrays']);
});

test('the dirt bakes once and its target is freed with the rest', async () => {
  const { gl, f } = await film();
  f.render(1000);
  f.render(1033);
  f.render(1066);
  assert.equal(named(gl, 'drawArrays').length, 7);
  f.dispose();
  assert.deepEqual([...gl.live], []);
});

test('setHalation colours the halation; a light can be a disc with its own falloff', async () => {
  const { gl, f } = await film();
  f.setHalation([0.5, 0.25, 1], 0.2);
  f.setLight({ at: [0.5, 0.5], k: 1, r: 0.2, fall: 0.3 });
  f.render(1000);
  assert.deepEqual(gl.uniforms.uTint, [0.5, 0.25, 1]);
  assert.equal(gl.uniforms.uSunR, 0.2);
  assert.equal(gl.uniforms.uKnee, 0.2);
  // The halation keeps its full share outside the disc by default.
  assert.equal(gl.uniforms.uHalOut, 1);
  f.setLight({ at: [0.5, 0.5], k: 1, r: 0.2, fall: 0.3, halOut: 0.1 });
  f.render(1010);
  assert.equal(gl.uniforms.uHalOut, 0.1);
  assert.equal(gl.uniforms.uFall, 0.3);
  f.setHalation(null);
  f.render(1033);
  assert.deepEqual(gl.uniforms.uTint, [...FINISH.halTint]);
});

test('with no blend and no shutter the finish draws straight from the frame', async () => {
  const { gl, f } = await film({}, { look: { blend: 0, shutter: 0 } });
  f.render(1000);
  f.render(1033);
  // One dirt bake, then one show pass a frame: no film pass.
  assert.equal(named(gl, 'drawArrays').length, 3);
  // The first frame after the blend returns has no history.
  f.tune({ blend: 0.3 });
  f.render(1066);
  assert.equal(gl.uniforms.uBlend, 0);
});

test('a Film with no lens and no medium builds three programs and sends zeros', async () => {
  const { gl, f } = await film();
  f.render(1000);
  f.render(1033);
  assert.equal(named(gl, 'createProgram').length, 3);
  const { uKeep, uLean, uLeanK } = gl.uniforms;
  assert.deepEqual([uKeep, uLean, uLeanK], [0, 0, 0]);
});

test('a medium loads the stage, which then draws the finish; taking it off gives the core finish back', async () => {
  const { gl, f } = await film({}, { medium: { body: 1, stock: 3, weave: 1 }, finish: { grain: 2 } });
  assert.ok(named(gl, 'createProgram').length > 3);
  f.render(1000);
  // Double-X is black and white.
  assert.deepEqual([gl.uniforms.uFilm, gl.uniforms.uDigital, gl.uniforms.uMono], [1, 0, 1]);
  const grain = gl.uniforms.uGrain;
  f.setFinish({ grain: 4 });
  f.render(1033);
  assert.ok(Math.abs(gl.uniforms.uGrain / grain - 2) < 1e-9);
  f.setMedium({ body: 0 });
  f.render(1066);
  assert.equal(gl.uniforms.uGrain, 4);
  assert.equal(f.medium.weave, 1);
});

test('a light trail alone still runs the film pass', async () => {
  const { gl, f } = await film({}, { look: { blend: 0, shutter: 0 }, medium: { bulb: 1 } });
  f.render(1000);
  f.render(1033);
  assert.ok(gl.uniforms.uKeep > 0.8);
});

// The lens alone: opts.glass draws a named light's flare while Film is off.
const flaring = { at: [0.6, 0.4], k: 1, look: { ...lensStyle('coated-prime').values } };
const until = async ok => { for (let i = 0; i < 50 && !ok(); i++) await new Promise(r => setTimeout(r, 5)); };

test('with Film off, a flaring light draws nothing unless glass is set', async () => {
  const { gl, f } = await film({}, { look: null });
  f.setLight([flaring]);
  await new Promise(r => setTimeout(r, 50));
  const n = gl.calls.length;
  f.render(1000);
  assert.equal(gl.calls.length, n);
  assert.deepEqual([f.on, f.live], [false, false]);
});

test('glass draws the lens with Film off, and no work with no lit light', async () => {
  const { gl, f } = await film({}, { look: null, glass: true });
  f.render(1000);
  assert.equal(named(gl, 'copyTexSubImage2D').length, 0);
  f.setLight([flaring]);
  await until(() => f.live);
  assert.deepEqual([f.on, f.live], [false, true]);
  const mips = named(gl, 'generateMipmap').length;
  f.render(1033);
  assert.equal(named(gl, 'copyTexSubImage2D').length, 1);
  // Named lights read no blurred frame, and no finish draws.
  assert.equal(named(gl, 'generateMipmap').length, mips);
  assert.equal(f.drawn, 0);
  const n = gl.calls.length;
  f.setLight([{ ...flaring, k: 0 }]);
  f.render(1066);
  assert.equal(gl.calls.length, n);
  assert.equal(f.live, false);
});
