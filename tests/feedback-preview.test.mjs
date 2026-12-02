import test from 'node:test';
import assert from 'node:assert/strict';
import { blankControls } from '../accesslab/control-schema.js';
import { buildPreviewSpec, computeAccentVars, createPreviewEye, patchIntroDOM, syncPreviewEyes } from '../accesslab/feedback-preview.js';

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

test('patchIntroDOM deduplicates intro-nl and keeps Dutch+IPA directly after the title', () => {
  const mkEl = (tag, cls = '') => {
    const node = {
      tagName: tag.toUpperCase(),
      className: cls,
      attrs: {},
      children: [],
      parentNode: null,
      text: '',
      style: { setProperty() {} },
      get classList() {
        return { contains: c => node.className.split(/\s+/).includes(c) };
      },
      get textContent() {
        return node.children.length ? node.children.map(c => c.textContent).join('') : node.text;
      },
      set textContent(v) {
        node.children = [];
        node.text = String(v ?? '');
      },
      get nextElementSibling() {
        if (!node.parentNode) return null;
        const sibs = node.parentNode.children.filter(c => c.tagName);
        return sibs[sibs.indexOf(node) + 1] || null;
      },
      setAttribute(k, v) { node.attrs[k] = v; },
      append(...items) {
        for (const item of items) {
          item.parentNode = node;
          node.children.push(item);
        }
      },
      replaceChildren(...items) {
        for (const c of node.children) c.parentNode = null;
        node.children = [];
        node.text = '';
        node.append(...items);
      },
      after(...items) {
        if (!node.parentNode) return;
        const list = node.parentNode.children;
        for (const item of items) {
          if (item.parentNode) {
            const oldIdx = item.parentNode.children.indexOf(item);
            if (oldIdx >= 0) item.parentNode.children.splice(oldIdx, 1);
          }
          item.parentNode = node.parentNode;
        }
        const idx = list.indexOf(node);
        list.splice(idx + 1, 0, ...items);
      },
      remove() {
        if (!node.parentNode) return;
        const idx = node.parentNode.children.indexOf(node);
        if (idx >= 0) node.parentNode.children.splice(idx, 1);
        node.parentNode = null;
      },
      matches(sel) {
        const parts = sel.split(':not(');
        const base = parts[0].slice(1);
        const hasBase = node.className.split(/\s+/).includes(base);
        if (!hasBase) return false;
        if (parts[1]) {
          const notCls = parts[1].slice(1, -1);
          return !node.className.split(/\s+/).includes(notCls);
        }
        return true;
      },
      querySelector(sel) { return node.querySelectorAll(sel)[0] || null; },
      querySelectorAll(sel) {
        const out = [];
        const walk = cur => {
          if (!cur.children) return;
          for (const c of cur.children) {
            if (c.tagName && c.matches(sel)) out.push(c);
            walk(c);
          }
        };
        walk(node);
        return out;
      },
    };
    return node;
  };
  const fakeDoc = {
    createElement: tag => mkEl(tag),
    createTextNode: text => ({ textContent: text, parentNode: null }),
  };

  const intro = mkEl('div', 'intro');
  const text = mkEl('div', 'intro-text');
  const name = mkEl('span', 'intro-name');
  const nl1 = mkEl('span', 'intro-nl');
  const tagEn = mkEl('span', 'intro-tag');
  const tagNl = mkEl('span', 'intro-tag intro-tag--nl');
  const nl2 = mkEl('span', 'intro-nl');
  text.append(name, nl1, tagEn, tagNl, nl2);
  intro.append(text);
  const doc = {
    ...fakeDoc,
    querySelector: sel => (sel === '.intro' ? intro : null),
  };

  patchIntroDOM(/** @type {any} */ (doc), {
    name: 'Morpher',
    nl: 'Vloeivorm',
    ipa: "'vlui,vɔrm",
    tag: 'Having a bit of a shape crisis.',
    tagNl: 'We beginnen allemaal ergens...',
  });

  const classes = text.children.map(c => c.className);
  assert.deepEqual(classes, ['intro-name', 'intro-nl', 'intro-tag', 'intro-tag intro-tag--nl']);
  assert.equal(text.querySelectorAll('.intro-nl').length, 1);
  assert.equal(text.children[1].textContent, "Vloeivorm /'vlui,vɔrm/");
});
