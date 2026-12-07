import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SPRITE,
  CATEGORY,
  WORD,
  flags,
  flagsHTML,
  shouldGate,
  gateItems,
  gateHTML,
  calm,
  setCalm,
  setSessionCalm,
  onCalm,
  gateChoice,
  rememberGate,
} from '../shared/access.js';

function withBrowserGlobals(fn, { reduced = false, local = {}, session = {} } = {}) {
  const keys = ['localStorage', 'sessionStorage', 'matchMedia', 'addEventListener', 'removeEventListener', 'dispatchEvent', 'CustomEvent'];
  const saved = Object.fromEntries(keys.map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  const listeners = new Map();
  const rmListeners = new Set();

  const makeStore = seed => {
    const map = new Map(Object.entries(seed));
    return {
      getItem: k => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: k => map.delete(k),
    };
  };

  Object.defineProperty(globalThis, 'localStorage', { value: makeStore(local), configurable: true });
  Object.defineProperty(globalThis, 'sessionStorage', { value: makeStore(session), configurable: true });
  Object.defineProperty(globalThis, 'CustomEvent', {
    value: class CustomEventPoly { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } },
    configurable: true,
  });
  Object.defineProperty(globalThis, 'addEventListener', {
    value: (t, cb) => { if (!listeners.has(t)) listeners.set(t, new Set()); listeners.get(t).add(cb); },
    configurable: true,
  });
  Object.defineProperty(globalThis, 'removeEventListener', {
    value: (t, cb) => listeners.get(t)?.delete(cb),
    configurable: true,
  });
  Object.defineProperty(globalThis, 'dispatchEvent', {
    value: ev => { for (const cb of listeners.get(ev.type) || []) cb(ev); return true; },
    configurable: true,
  });
  Object.defineProperty(globalThis, 'matchMedia', {
    value: q => ({
      matches: /prefers-reduced-motion:\s*reduce/.test(q) ? reduced : false,
      addEventListener: (_t, cb) => rmListeners.add(cb),
      removeEventListener: (_t, cb) => rmListeners.delete(cb),
    }),
    configurable: true,
  });

  try {
    setSessionCalm(null);
    return fn({ setReduced(v) { reduced = v; for (const cb of rmListeners) cb({ matches: v }); } });
  } finally {
    setSessionCalm(null);
    for (const k of keys) {
      if (saved[k]) Object.defineProperty(globalThis, k, saved[k]);
      else delete globalThis[k];
    }
  }
}

test('shared/access gives five categories in two tiers', () => {
  for (const k of ['light', 'motion', 'hands', 'colour', 'sound']) {
    assert.ok(WORD[k], `missing word ${k}`);
    assert.match(SPRITE, new RegExp(`id="g-${CATEGORY[k].glyph}"`), `missing glyph for ${k}`);
  }
  const f = flags({ flash: 'strobe', motor: ['hold', 'drag'], colour: 'needed', motion: 'strong', sound: 'needed' });
  assert.deepEqual(f, ['light', 'motion', 'hands', 'colour', 'sound']);
  assert.deepEqual(flags({ flash: 'soft', motor: [], colour: 'hint', motion: 'calm', sound: 'extra' }), []);
  const html = flagsHTML({ motor: ['keys'] });
  assert.match(html, /#g-hold/);
  assert.match(html, />Hands</);
});

test('shouldGate, gateItems, and gateHTML gate on the warn tier only', () => {
  assert.equal(shouldGate(null), false);
  assert.equal(shouldGate({ gate: 'off', flash: 'strobe' }), false);
  assert.equal(shouldGate({ gate: 'on', flash: 'none' }), true);
  assert.equal(shouldGate({ gate: 'auto', flash: 'strobe' }), true);
  assert.equal(shouldGate({ gate: 'auto', motion: 'strong' }), true);
  assert.equal(shouldGate({ gate: 'auto', motor: ['drag'], colour: 'needed', sound: 'needed' }), false);

  const strobeHtml = gateHTML({ flash: 'strobe', flashOn: 'input', calm: true, motor: ['hold'] });
  assert.match(strobeHtml, /Fast flashing light/);
  assert.match(strobeHtml, /#g-flash/);
  assert.match(strobeHtml, /intro-gate-notes.*>Hands</);
  assert.doesNotMatch(strobeHtml, /Calm/);
  assert.match(gateHTML({ gate: 'on' }), /Before you play/);

  const multi = gateItems({ flash: 'strobe', motion: 'strong', motor: ['drag'] });
  assert.equal(multi.filter(i => i.severity === 'warn').length, 2);
  assert.equal(multi[2].detail, 'Drag or aim with care');
  const multiHtml = gateHTML({ flash: 'strobe', motion: 'strong' });
  assert.match(multiHtml, /Fast flashing light.*Strong motion/);
  assert.doesNotMatch(multiHtml, /intro-gate-notes/);
});

test('calm, setCalm, setSessionCalm, onCalm, and session gate memory behave cleanly', () => {
  withBrowserGlobals(() => {
    assert.equal(calm(), false);
    const seen = [];
    const off = onCalm(v => seen.push(v));
    setCalm(true);
    assert.equal(calm(), true);
    assert.equal(globalThis.localStorage.getItem('stimming.calm'), '1');
    setCalm(false);
    assert.equal(calm(), false);
    assert.equal(globalThis.localStorage.getItem('stimming.calm'), '0');
    setSessionCalm(true);
    assert.equal(calm(), true);
    assert.equal(globalThis.localStorage.getItem('stimming.calm'), '0');
    off();
    setCalm(false);
    assert.deepEqual(seen, [true, false, true]);

    rememberGate('fireworks', 'made');
    assert.equal(gateChoice('fireworks'), 'made');
  });

  withBrowserGlobals(({ setReduced }) => {
    assert.equal(calm(), true);
    const seen = [];
    onCalm(v => seen.push(v));
    setReduced(false);
    assert.equal(calm(), false);
    assert.deepEqual(seen, [false]);
  }, { reduced: true });
});

test('shell files wire calm(), Settings > Site > Calm, and pre-play intro gate', () => {
  const stim = readFileSync('shared/stim.ts', 'utf8');
  assert.match(stim, /export\s*\{\s*calm,\s*setCalm,\s*onCalm\s*\}\s*from\s*'\.\/access\.js'/);

  const signal = readFileSync('shared/signal.ts', 'utf8');
  assert.match(signal, /text\('div',\s*'sg-group',\s*'Site'\)/);
  assert.match(signal, /text\('span',\s*'',\s*'Calm'\)/);
  assert.match(signal, /onCalm\(\(\)\s*=>\s*sync\(\)\)/);

  const core = readFileSync('shared/signal-core.ts', 'utf8');
  assert.match(core, /\.intro\.is-gated/);

  const intro = readFileSync('shared/intro.ts', 'utf8');
  assert.match(intro, /askGate\(/);
  assert.match(intro, /RM\.matches\s*\|\|\s*\(access\s*&&\s*calm\(\)\)/);
});
