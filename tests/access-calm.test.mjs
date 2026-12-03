import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SPRITE,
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

test('shared/access sprite and flags cover expanded sensory and motor categories', () => {
  for (const id of ['g-flash', 'g-taps', 'g-hold', 'g-drag', 'g-colour', 'g-sound', 'g-motion', 'g-pattern', 'g-contrast', 'g-pace', 'g-tilt', 'g-soundRisk']) {
    assert.match(SPRITE, new RegExp(`id="${id}"`), `missing glyph ${id}`);
  }
  const f = flags({
    flash: 'strobe',
    pattern: 'strong',
    motor: ['hold', 'multi', 'tilt'],
    colour: 'needed',
    motion: 'strong',
    soundRisk: ['sudden'],
    contrast: 'glare',
    pace: 'fast',
  });
  assert.deepEqual(f, ['flash', 'pattern', 'hold', 'multi', 'tilt', 'colour', 'motion', 'sudden', 'contrast', 'pace']);
  const html = flagsHTML({ motor: ['multi', 'keys', 'tilt'], soundRisk: ['sudden'] });
  assert.match(html, /#g-taps/);
  assert.match(html, /#g-hold/);
  assert.match(html, /#g-tilt/);
  assert.match(html, /#g-soundRisk/);
  assert.ok(WORD.tilt);
});

test('shouldGate, gateItems, and gateHTML handle strobe-only vs multi-warning toys', () => {
  assert.equal(shouldGate(null), false);
  assert.equal(shouldGate({ gate: 'off', flash: 'strobe' }), false);
  assert.equal(shouldGate({ gate: 'on', flash: 'none' }), true);
  assert.equal(shouldGate({ gate: 'auto', flash: 'strobe' }), true);
  assert.equal(shouldGate({ gate: 'auto', motion: 'strong' }), true);
  assert.equal(shouldGate({ gate: 'auto', pattern: 'strong' }), true);
  assert.equal(shouldGate({ gate: 'auto', soundRisk: ['sudden'] }), true);
  assert.equal(shouldGate({ gate: 'auto', flash: 'soft', motion: 'calm', pattern: 'none', soundRisk: [] }), false);

  const strobeHtml = gateHTML({ flash: 'strobe', flashOn: 'input', calm: true });
  assert.match(strobeHtml, /Fast flashing light/);
  assert.match(strobeHtml, /#g-flash/);
  assert.match(strobeHtml, /Calm softens flashes/);

  const multi = gateItems({ flash: 'strobe', motion: 'strong', pattern: 'strong', motor: ['drag'] });
  assert.equal(multi.filter(i => i.severity === 'warn').length, 3);
  const multiHtml = gateHTML({ flash: 'strobe', motion: 'strong' });
  assert.match(multiHtml, /Accessibility check/);
  assert.match(multiHtml, /Strong motion/);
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
