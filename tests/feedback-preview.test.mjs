import test from 'node:test';
import assert from 'node:assert/strict';
import { blankControls } from '../accesslab/control-schema.js';
import { buildPreviewSpec, computeAccentVars, createPreviewEye, syncPreviewEyes } from '../accesslab/feedback-preview.js';

test('computeAccentVars keeps light accents on dark ink and falls back for dark gradients', () => {
  const solid = computeAccentVars('oklch(0.84 0.14 90)');
  assert.equal(solid.ink, 'oklch(0.84 0.14 90)');
  assert.equal(solid.on, 'var(--bg)');
  assert.match(solid.img, /^linear-gradient\(/);

  const darkGrad = computeAccentVars('linear-gradient(135deg, oklch(0.32 0.12 260), oklch(0.82 0.12 90))');
  assert.equal(darkGrad.ink, 'oklch(0.32 0.12 260)');
  assert.equal(darkGrad.fill, 'linear-gradient(oklch(0.82 0.12 90), oklch(0.82 0.12 90))');
  assert.equal(darkGrad.on, 'var(--bg)');

  const allDark = computeAccentVars('oklch(0.28 0.08 260)');
  assert.equal(allDark.on, 'var(--fg)');
});

test('buildPreviewSpec merges copy, accent, explicit empty helpQuip, and filtered help rows', () => {
  const controls = blankControls();
  controls.observed = {
    source: 'signal',
    captured: '2026-12-02',
    index: [
      { kind: 'choice', id: 'choice', location: 'bar', label: 'Mode', options: [{ value: 'a', label: 'Alpha' }] },
      { kind: 'action', id: 'fire', location: 'bar', label: 'Fire' },
      { kind: 'slider', id: 'main', location: 'settings', label: 'Speed' },
      { kind: 'setting', id: 'glow', location: 'settings', label: 'Glow' },
      { kind: 'system', id: 'quality', location: 'system', label: 'Quality' },
      { kind: 'system', id: 'reset', location: 'system', label: 'Reset' },
    ],
    panel: {
      helpQuip: 'Original helper.',
      entries: [
        { input: 'drag', label: 'Aim' },
        { input: 'space', label: 'Fire' },
      ],
    },
  };
  controls.edits.index = [
    { kind: 'choice', id: 'choice', location: 'bar', label: 'Lens', options: [{ value: 'a', label: 'Wide' }] },
    { kind: 'action', id: 'fire', location: 'bar', label: 'Launch', delete: true },
    { kind: 'slider', id: 'main', location: 'settings', label: 'Velocity' },
    { kind: 'setting', id: 'glow', location: 'settings', label: 'Bloom' },
    { kind: 'system', id: 'quality', location: 'system', label: 'Quality' },
    { kind: 'system', id: 'reset', location: 'system', label: 'Clear' },
    { kind: 'setting', id: 'setting-7', location: 'settings', label: 'Grain' },
  ];
  controls.edits.panel.helpQuip = '';
  controls.edits.panel.entries = [
    { input: 'drag', label: 'Orbit', delete: true },
    { input: 'space', label: 'Launch' },
  ];

  const rec = {
    meta: { name: 'Railgun v2', nl: 'Spoorgeweer', ipa: 'spoːr', tag: 'Fast.', tagNl: 'Snel.', accent: 'oklch(0.8 0.14 210)' },
    controls,
  };
  const spec = buildPreviewSpec(rec, { name: 'Railgun', helpQuip: 'Fallback.' });

  assert.equal(spec.info.name, 'Railgun v2');
  assert.equal(spec.info.helpQuip, '');
  assert.equal(spec.help.quipEdited, true);
  assert.equal(spec.help.entriesEdited, true);
  assert.deepEqual(spec.help.entries, [{ input: 'space', label: 'Launch' }]);
  assert.equal(spec.controls.choice?.cur.label, 'Lens');
  assert.equal(spec.controls.actions[0].cur.delete, true);
  assert.equal(spec.controls.slider?.cur.label, 'Velocity');
  assert.equal(spec.controls.settings[0].cur.label, 'Bloom');
  assert.equal(spec.controls.reset?.cur.label, 'Clear');
  assert.equal(spec.controls.addedSettings.length, 1);
  assert.equal(spec.controls.addedSettings[0].label, 'Grain');
});

test('createPreviewEye uses the SVG namespace and syncPreviewEyes toggles live state', () => {
  const created = [];
  const makeNode = (ns, tag) => {
    const classes = new Set();
    const attrs = {};
    const children = [];
    return {
      namespaceURI: ns,
      tagName: tag,
      textContent: '',
      children,
      attrs,
      classList: {
        add: c => classes.add(c),
        toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)),
        contains: c => classes.has(c),
      },
      setAttribute: (k, v) => { attrs[k] = v; },
      append: (...nodes) => children.push(...nodes),
      querySelector: sel => children.find(c => c.tagName === sel) || null,
    };
  };
  const fakeDoc = {
    createElementNS(ns, tag) {
      const node = makeNode(ns, tag);
      created.push(node);
      return node;
    },
  };

  const eye = createPreviewEye(false, /** @type {any} */ (fakeDoc));
  assert.equal(eye.namespaceURI, 'http://www.w3.org/2000/svg');
  assert.equal(eye.attrs.viewBox, '0 0 24 24');
  assert.equal(eye.classList.contains('ctl-previewEye'), true);
  assert.equal(eye.classList.contains('is-live'), false);
  assert.equal(eye.querySelector('title').textContent, 'Reflected in toy preview');
  assert.equal(created.every(n => n.namespaceURI === 'http://www.w3.org/2000/svg'), true);

  const root = { querySelectorAll: () => [eye] };
  syncPreviewEyes(/** @type {any} */ (root), true);
  assert.equal(eye.classList.contains('is-live'), true);
  assert.equal(eye.querySelector('title').textContent, 'Active in toy preview');
});
