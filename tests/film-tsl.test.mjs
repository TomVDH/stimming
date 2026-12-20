// Tests for makeToyFilm in shared/film-tsl.ts on a stub TSL. Run `npm run build` first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeToyFilm } from '../shared/film-tsl.js';
import { FILM, filmClock } from '../shared/film.js';
import { filmRows } from '../shared/film-dev.js';
import { FX_PRESETS } from '../shared/fx-presets.js';

// A node that takes any property read or call, and keeps what is set on it.
function node(value) {
  const own = { value };
  const p = new Proxy(function () {}, {
    get: (_, k) => (k in own ? own[k] : k === Symbol.toPrimitive ? () => 0 : p),
    set: (_, k, v) => { own[k] = v; return true; },
    apply: () => node(),
  });
  return p;
}
const T = new Proxy({ Fn: f => () => { f(); return node(); }, uniform: v => node(v) }, { get: (t, k) => t[k] ?? node() });

function stub() {
  const log = { targets: [], quads: 0, pipes: 0 };
  class Vec { constructor(...v) { this.v = v; } set(...v) { this.v = v; return this; } copy() { return this; } }
  class Size { x = 0; y = 0; set() { return this; } copy() { return this; } }
  const G = {
    Vector2: class extends Size { constructor(x = 0, y = 0) { super(); this.x = x; this.y = y; } set(x, y) { this.x = x; this.y = y; return this; } },
    Vector3: Vec, Matrix4: Vec,
    RenderTarget: class { width = 1; height = 1; texture = {}; constructor(w, h, o) { this.options = o; } setSize(w, h) { this.width = w; this.height = h; } dispose() {} },
    RenderPipeline: class { render() { log.pipes++; } dispose() {} },
    NodeMaterial: class { dispose() {} },
    QuadMesh: class { render() { log.quads++; } },
  };
  const renderer = {
    setRenderTarget: t => log.targets.push(t),
    getDrawingBufferSize: v => { v.x = 320; v.y = 180; return v; },
    getPixelRatio: () => 2,
  };
  const camera = { matrixWorld: {}, matrixWorldInverse: {}, projectionMatrix: { elements: [] }, projectionMatrixInverse: {} };
  return { log, G, renderer, camera };
}
const make = (opts = {}) => { const s = stub(); return { ...s, film: makeToyFilm(T, s.G, s.renderer, { camera: s.camera, reduced: true, ...opts }) }; };

test('it starts from the toy’s presets', () => {
  FX_PRESETS.__tsl = { film: { fps: 24, grain: 0.5 } };
  const { film } = make({ toy: '__tsl' });
  delete FX_PRESETS.__tsl;
  assert.deepEqual(film.look, { ...FILM, fps: 24 });
  assert.equal(film.finish.grain, 0.5);
  assert.equal(film.fx.grain.value, 0.5);
  assert.equal(film.on, true);
  assert.equal(filmClock(film.look.fps).fps, 24);
});

test('off, it gives the screen and does no work', () => {
  const { film, log } = make({ look: null });
  assert.equal(film.on, false);
  assert.equal(film.frame(10), null);
  film.render(10);
  assert.equal(log.pipes + log.quads, 0);
  assert.equal(film.drawn, 0);
});

test('on, it gives a target at the drawing size and counts the frame', () => {
  const { film, log } = make();
  const t = film.frame(10);
  assert.deepEqual([t.width, t.height], [320, 180]);
  film.render(10);
  // The dirt bakes once; the shutter and the show pass both draw.
  film.frame(43);
  film.render(43);
  assert.equal(log.quads, 1);
  assert.equal(log.pipes, 4);
  assert.equal(film.drawn, 2);
});

test('set, tune and setFinish change values and keep their clamps', () => {
  const { film } = make({ look: null });
  film.tune({ blend: 2 });
  assert.equal(film.look.blend, 0.9);
  assert.equal(film.on, false);
  film.set({ shutter: 1 });
  assert.equal(film.on, true);
  film.set(null);
  assert.equal(film.on, false);
  film.setFinish({ hal: 9 });
  assert.equal(film.fx.hal.value, 4);
});

test('a finish in the toy’s frame prepares with Film off', () => {
  const { film, log } = make({ look: null, finishIn: 'frame' });
  assert.equal(film.frame(10), null);
  assert.equal(log.quads, 1);
  assert.ok(film.finishNode(() => node()));
});

test('setLight flips y for TSL and null turns the dirt off', () => {
  const { film } = make();
  film.setLight({ at: [0.25, 0.75], k: 2 });
  assert.deepEqual([film.fx.sunAt.value.x, film.fx.sunAt.value.y, film.fx.sunK.value], [0.25, 0.25, 2]);
  film.setLight(null);
  assert.equal(film.fx.sunK.value, 0);
});

test('a disc light sets its radius, falloff and halation share; setHalation sets the tint', () => {
  const { film } = make();
  film.setLight({ at: [0.5, 0.5], k: 1, r: 0.2, fall: 0.3, halOut: 0.1 });
  assert.deepEqual([film.fx.sunR.value, film.fx.fall.value, film.fx.halOut.value], [0.2, 0.3, 0.1]);
  film.setLight({ at: [0.5, 0.5], k: 1, halOut: 0.1 });
  assert.equal(film.fx.halOut.value, 1);
  film.setHalation([1, 0.3, 0.12]);
  assert.deepEqual(film.fx.halTint.value.v, [1, 0.3, 0.12]);
});

test('filmRows drives the Film', () => {
  const { film } = make();
  const rows = filmRows(film, '__none');
  const row = id => rows.find(r => r.id === `film.${id}`);
  row('shutter').onInput(0.2);
  row('grain').onInput(2);
  assert.equal(film.look.shutter, 0.2);
  assert.equal(film.finish.grain, 2);
});

test('a lens and a medium start from the toy’s presets; the setters and filmRows change them', () => {
  FX_PRESETS.__tsl = { film: { stock: 2, weave: 0.5 }, lens: { coat: 0 } };
  const { film } = make({ toy: '__tsl' });
  delete FX_PRESETS.__tsl;
  assert.deepEqual([film.medium.body, film.medium.stock, film.medium.weave, film.lens.coat], [0, 2, 0.5, 0]);
  film.setMedium({ stock: 99 });
  film.setLens({ blades: 99 });
  assert.deepEqual([film.medium.stock, film.lens.blades], [10, 12]);
  const rows = filmRows(film, '__none'), row = k => rows.find(r => r.id === `film.${k}` || r.id === `lens.${k}`);
  row('bulb').onInput(3);
  row('coat').onPick('2');
  assert.deepEqual([film.medium.bulb, film.lens.coat], [3, 2]);
});
