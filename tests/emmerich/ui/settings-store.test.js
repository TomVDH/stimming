import { test } from 'node:test';
import assert from 'node:assert/strict';
import defaults from '../../../emmerich/src/config/defaults.json' with { type: 'json' };
import { createSettings, migrateWaterMode, modeKeyOf, byKey } from '../../../emmerich/src/ui/settings.js';

// A Map behind the localStorage calls the settings use.
function memStore(init = {}) {
  const m = new Map(Object.entries(init));
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
// Any path on the stub app reads as a callable stub; look holds the real picks.
function stubApp(look) {
  const deep = () => new Proxy(function () {}, { get: (t, k) => (k === 'then' ? undefined : k === Symbol.toPrimitive ? () => 0 : deep()), apply: () => deep() });
  return new Proxy({ look }, { get: (t, k) => (k in t ? t[k] : deep()) });
}
const KEY = 'havoc.settings';

test('each page keeps its own water mode', () => {
  const store = memStore();
  const aqua = createSettings(stubApp({ water: 'lite' }), defaults, { page: 'new', store });
  aqua.set('camera.band', 0.2);
  assert.equal(store.getItem(modeKeyOf(KEY, 'new')), '"lite"');
  // The shared key holds no water mode.
  assert.equal('water.mode' in JSON.parse(store.getItem(KEY)), false);
  // index.html boots Classic after toy-aqua saved New Lite.
  const index = createSettings(stubApp({ water: 'classic' }), defaults, { page: 'classic', store });
  assert.equal(index.peek('water.mode'), 'classic');
  assert.equal(createSettings(stubApp({}), defaults, { page: 'new', store }).peek('water.mode'), 'lite');
});

test('a page at its own default mode stores no mode', () => {
  const store = memStore({ [modeKeyOf(KEY, 'new')]: '"classic"' });
  createSettings(stubApp({ water: 'new' }), defaults, { page: 'new', store }).set('camera.band', 0.2);
  assert.equal(store.getItem(modeKeyOf(KEY, 'new')), null);
});

test('an old shared water mode moves to the New page only', () => {
  const store = memStore({ [KEY]: JSON.stringify({ 'water.mode': 'lite', 'camera.band': 0.3 }) });
  const index = createSettings(stubApp({}), defaults, { page: 'classic', store });
  assert.equal(index.peek('water.mode'), 'classic');
  assert.equal(index.peek('camera.band'), 0.3);
  assert.deepEqual(JSON.parse(store.getItem(KEY)), { 'camera.band': 0.3 });
  assert.equal(createSettings(stubApp({}), defaults, { page: 'new', store }).peek('water.mode'), 'lite');
});

test('the move never overwrites a mode the New page already saved', () => {
  const store = memStore({ [KEY]: JSON.stringify({ 'water.mode': 'classic' }), [modeKeyOf(KEY, 'new')]: '"lite"' });
  migrateWaterMode(store, KEY);
  assert.equal(store.getItem(modeKeyOf(KEY, 'new')), '"lite"');
  assert.deepEqual(JSON.parse(store.getItem(KEY)), {});
});

test('blocked storage leaves the defaults', () => {
  const boom = () => { throw new Error('blocked'); };
  const s = createSettings(stubApp({}), defaults, { page: 'new', store: { getItem: boom, setItem: boom, removeItem: boom } });
  assert.equal(s.peek('water.mode'), 'new');
  s.set('camera.band', 0.2);
  assert.equal(createSettings(stubApp({}), defaults, { page: 'new', store: null }).peek('water.mode'), 'new');
});

test('a failed sea state load logs and never rejects unhandled', async () => {
  const err = console.error, logged = [];
  console.error = (...a) => logged.push(a);
  let unhandled = 0;
  const on = () => unhandled++;
  process.on('unhandledRejection', on);
  try {
    const app = { ui: {}, setSeaState: () => Promise.reject(new Error('no bake')) };
    byKey['water.seaState'].apply(app, 'stormy');
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(unhandled, 0);
    assert.equal(logged.length, 1);
  } finally {
    console.error = err;
    process.off('unhandledRejection', on);
  }
});
