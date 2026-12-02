// @ts-check
// Bar controls, settings and How to play editor inside the Feedback desk.
import { CONTROL_KINDS, CONTROL_LOCATIONS, CONTROL_SOURCES, blankControls } from '../control-schema.js';

const el = (/** @type {string} */ tag, cls = '', value = '') => {
  const n = document.createElement(tag);
  n.className = cls;
  if (value) n.textContent = value;
  return n;
};
const button = (/** @type {string} */ label, /** @type {() => void} */ fn, /** @type {boolean|null} */ pressed = null) => {
  const b = /** @type {HTMLButtonElement} */ (el('button', '', label));
  b.type = 'button';
  if (pressed !== null) b.setAttribute('aria-pressed', String(pressed));
  b.onclick = fn;
  return b;
};
const input = (/** @type {string|undefined} */ value, /** @type {string} */ hint, /** @type {(v: string) => void} */ set, label = hint) => {
  const t = /** @type {HTMLInputElement} */ (el('input'));
  t.type = 'text';
  t.value = value ?? '';
  t.placeholder = hint;
  t.setAttribute('aria-label', label);
  t.oninput = () => set(t.value);
  return t;
};
const select = (/** @type {string[]} */ words, /** @type {string} */ value, /** @type {(v: string) => void} */ set, /** @type {string} */ label, /** @type {Record<string, string>} */ names = {}) => {
  const s = /** @type {HTMLSelectElement} */ (el('select'));
  s.setAttribute('aria-label', label);
  s.append(...words.map(w => new Option(names[w] || w, w, false, w === value)));
  s.onchange = () => set(s.value);
  return s;
};
const row = (/** @type {string} */ label, /** @type {Node} */ control) => {
  const r = el('label', 'field');
  r.append(el('span', '', label), control);
  return r;
};
// Stacks a small slab-caps label above an individual control input.
const cell = (/** @type {string} */ label, /** @type {Node} */ control, cls = '') => {
  const wrap = el('label', `ctl-cell ${cls}`.trim());
  wrap.append(el('span', 'label', label), control);
  return wrap;
};
const optionsText = (/** @type {any[]|undefined} */ options) =>
  (options || []).map(o => [o.value, o.label, ...(o.key ? [o.key] : [])].join(' | ')).join('\n');
const parseOptions = (/** @type {string} */ text) => text.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
  const [value = '', label = '', key = ''] = line.split('|').map(x => x.trim());
  return { value, label, ...(key ? { key } : {}) };
});

const SOURCE_NAMES = /** @type {Record<string, string>} */ ({
  signal: 'Signal capture',
  manual: 'Manual entry',
  own: 'Own bar',
  none: 'No controls',
});
const TABS = ['bar', 'settings', 'help', 'all'];
const isUserControl = (/** @type {any} */ x) => x.location === 'bar' || x.location === 'canvas';
const isSettingControl = (/** @type {any} */ x) => x.location === 'settings' || x.location === 'system';

const matchesTab = (/** @type {string} */ tab, /** @type {any} */ x) =>
  tab === 'bar' ? isUserControl(x) : tab === 'settings' ? isSettingControl(x) : true;

const deleteButton = (/** @type {any} */ x, /** @type {string} */ label, /** @type {() => void} */ redraw) => {
  const b = button(x.delete ? 'Restore' : 'Mark for deletion', () => {
    x.delete = !x.delete;
    if (!x.delete) delete x.delete;
    redraw();
  }, !!x.delete);
  b.className = 'ctl-del';
  b.setAttribute('aria-label', `${x.delete ? 'Restore' : 'Mark for deletion'}: ${label}`);
  return b;
};

/**
 * Renders the bar controls, settings and How to play editor with a user controls menu.
 * @param {HTMLElement} host
 * @param {any} rec
 * @param {() => void} touch
 * @param {() => Promise<any> | any} capture
 * @param {{ onSummary?: () => void, tab?: string, setTab?: (t: string) => void }} [opts]
 */
export function renderControlPanel(host, rec, touch, capture, opts = {}) {
  const c = rec.controls, o = c.observed, e = c.edits;
  let activeTab = TABS.includes(opts.tab || '') ? /** @type {string} */ (opts.tab) : 'bar';
  const notify = () => { opts.onSummary?.(); touch(); };
  const redraw = (nextTab = activeTab) => {
    activeTab = nextTab;
    opts.setTab?.(activeTab);
    opts.onSummary?.();
    touch();
    renderControlPanel(host, rec, touch, capture, { ...opts, tab: activeTab });
  };
  const switchTab = (/** @type {string} */ nextTab) => {
    activeTab = nextTab;
    opts.setTab?.(activeTab);
    renderControlPanel(host, rec, touch, capture, { ...opts, tab: activeTab });
  };

  const manual = ['manual', 'own'].includes(o.source);
  const hasEdits = e.index !== null || e.panel.helpQuip !== null || e.panel.entries !== null;
  const activeIndex = e.index ?? o.index;
  const userCount = activeIndex.filter(isUserControl).length;
  const settingsCount = activeIndex.filter(isSettingControl).length;
  const helpEntries = e.panel.entries ?? o.panel.entries;
  const helpBase = rec.snapshot?.helpQuip ?? o.panel.helpQuip ?? '';
  const helpCurrent = e.panel.helpQuip ?? helpBase;
  const helpCount = helpEntries.length + (helpCurrent.trim() ? 1 : 0);

  const box = el('div', 'ctl');
  const status = el('p', 'status');
  status.setAttribute('role', 'status');

  // Top bar: user controls menu on the left, source & capture tools on the right.
  const nav = el('div', 'ctl-nav');
  const menu = el('div', 'seg ctl-menu');
  menu.setAttribute('role', 'tablist');
  menu.setAttribute('aria-label', 'User controls menu');
  const tabDefs = [
    ['bar', `User controls · ${userCount}`],
    ['settings', `Settings · ${settingsCount}`],
    ['help', `Help text · ${helpCount}`],
    ['all', `All · ${activeIndex.length}`],
  ];
  for (const [id, label] of tabDefs) {
    const b = button(label, () => switchTab(id), activeTab === id);
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(activeTab === id));
    menu.append(b);
  }

  const source = el('div', 'ctl-source');
  source.append(row('Source', select(CONTROL_SOURCES, o.source, v => { o.source = v; redraw(); }, 'Control source', SOURCE_NAMES)));
  if (!manual) {
    const cap = button('Capture from toy', async () => {
      cap.disabled = true; cap.textContent = 'Capturing…'; status.textContent = '';
      try {
        const data = await capture();
        rec.controls.observed = { source: 'signal', captured: new Date().toISOString().slice(0, 10), ...data };
        redraw();
      } catch (err) {
        cap.textContent = 'Capture from toy'; cap.disabled = false;
        status.textContent = String(/** @type {any} */ (err)?.message || err);
      }
    });
    source.append(cap);
  }
  const discardAll = button('Discard all edits', () => { rec.controls.edits = blankControls().edits; redraw(); });
  discardAll.disabled = !hasEdits;
  source.append(discardAll);

  nav.append(menu, source);
  box.append(nav, status);

  if (activeTab === 'help') {
    const panel = el('section', 'ctl-panel');
    const p1Head = el('div', 'ctl-secHead');
    const p1Title = el('span', 'label');
    const p1Mark = el('span', 'editMark', 'edited');
    const p1Changed = e.panel.helpQuip !== null && helpCurrent !== helpBase;
    p1Mark.hidden = !p1Changed;
    p1Title.append('How to play · pane 1 (helper text) ', p1Mark);
    const resetHelp = button('Reset helper', () => {
      e.panel.helpQuip = null;
      redraw('help');
    });
    resetHelp.disabled = e.panel.helpQuip === null;
    p1Head.append(p1Title, resetHelp);

    const quip = /** @type {HTMLTextAreaElement} */ (el('textarea', 'ctl-quip'));
    quip.id = 'ctl-helpQuip';
    quip.rows = 2;
    quip.value = helpCurrent;
    quip.placeholder = helpBase || 'Short player hint shown at the top of How to play…';
    quip.setAttribute('aria-label', 'How to play helper text');
    quip.dataset.changed = String(p1Changed);
    quip.oninput = () => {
      const next = quip.value;
      e.panel.helpQuip = next === helpBase ? null : next;
      const dirty = e.panel.helpQuip !== null && next !== helpBase;
      quip.dataset.changed = String(dirty);
      p1Mark.hidden = !dirty;
      resetHelp.disabled = e.panel.helpQuip === null;
      discardAll.disabled = !(e.index !== null || e.panel.helpQuip !== null || e.panel.entries !== null);
      notify();
    };
    panel.append(p1Head, quip);

    const manualEntries = manual && e.panel.entries === null;
    const entries = e.panel.entries ?? (manualEntries ? o.panel.entries : null);
    const p2Head = el('div', 'ctl-secHead ctl-p2');
    p2Head.append(el('span', 'label', 'How to play · pane 2 (keys & gestures)'));
    if (!manual) {
      p2Head.append(button(entries === null ? 'Change help rows' : 'Discard help-row edits', () => {
        e.panel.entries = entries === null ? structuredClone(o.panel.entries) : null;
        redraw('help');
      }, entries !== null));
    }
    if (entries !== null) {
      p2Head.append(button('+ Add help row', () => {
        entries.push({ input: '', label: '' });
        redraw('help');
      }));
    }
    panel.append(p2Head);

    const shown = entries ?? o.panel.entries;
    if (shown.length) {
      const hdr = el('div', `ctl-entry ctl-cols${entries === null ? ' ctl-readonly' : ''}`);
      hdr.append(el('span', 'label', 'Input / Key'), el('span', 'label', 'Instruction'));
      if (entries !== null) hdr.append(el('span', 'label', 'Move'), el('span', 'label', ''));
      hdr.append(el('span', 'label', 'Action'));
      panel.append(hdr);
    }
    shown.forEach((/** @type {any} */ x, /** @type {number} */ i) => {
      const item = el('div', `ctl-entry${entries === null ? ' ctl-readonly' : ''}${x.delete ? ' is-deleted' : ''}`);
      if (entries !== null) {
        const up = button('↑', () => { if (i) [entries[i - 1], entries[i]] = [x, entries[i - 1]]; redraw('help'); });
        const down = button('↓', () => { if (i < entries.length - 1) [entries[i + 1], entries[i]] = [x, entries[i + 1]]; redraw('help'); });
        up.setAttribute('aria-label', `Move help row ${i + 1} up`);
        down.setAttribute('aria-label', `Move help row ${i + 1} down`);
        up.disabled = i === 0;
        down.disabled = i === entries.length - 1;
        const rm = deleteButton(x, x.label || `help row ${i + 1}`, () => redraw('help'));
        rm.setAttribute('aria-label', `${x.delete ? 'Restore' : 'Mark for deletion'}: help row ${i + 1}`);
        item.append(
          input(x.input, 'Gesture or keycaps', v => { x.input = v; notify(); }, `Help row ${i + 1} input`),
          input(x.label, 'Instruction', v => { x.label = v; notify(); }, `Help row ${i + 1} instruction`),
          up, down, rm);
      } else {
        item.append(el('code', 'ctl-key', x.input), el('span', 'ctl-name', x.label));
        const mark = button('Mark for deletion', () => {
          e.panel.entries = structuredClone(o.panel.entries);
          e.panel.entries[i].delete = true;
          redraw('help');
        });
        mark.className = 'ctl-del';
        mark.setAttribute('aria-label', `Mark for deletion: ${x.label}`);
        item.append(mark);
      }
      panel.append(item);
    });
    if (!shown.length) panel.append(el('p', 'ctl-empty', 'No current help rows.'));
    box.append(panel);
    host.replaceChildren(box);
    return;
  }

  // Controls view: User controls (bar + canvas), Settings (settings + system), or All.
  const tabTitle = activeTab === 'bar' ? 'user controls' : activeTab === 'settings' ? 'settings' : 'controls';
  const observedPairs = o.index.map((/** @type {any} */ x, /** @type {number} */ i) => ({ x, i })).filter(({ x }) => matchesTab(activeTab, x));

  if (o.source === 'none' && !o.index.length && !o.panel.entries.length && e.index === null) {
    box.append(el('p', 'ctl-empty', 'Capture from the live bar above, or switch Source to Manual entry.'));
  }

  if (!manual && observedPairs.length) {
    const observed = el('section', 'ctl-observed');
    const obsHead = el('div', 'ctl-secHead');
    obsHead.append(
      el('span', 'label', `Observed ${tabTitle}${o.captured ? ` · ${o.captured}` : ''}`),
      button(e.index === null ? 'Change control list' : 'Discard list edits', () => {
        e.index = e.index === null ? structuredClone(o.index) : null;
        redraw();
      }, e.index !== null));
    observed.append(obsHead);
    const cols = el('div', 'ctl-line ctl-cols');
    cols.append(el('span', 'label', 'Where · Kind'), el('span', 'label', 'Label & display'), el('span', 'label', 'Key'), el('span', 'label', 'Action'));
    observed.append(cols);
    for (const { x, i } of observedPairs) {
      const edit = e.index?.[i];
      const line = el('div', `ctl-line${edit?.delete ? ' is-deleted' : ''}`);
      line.append(
        el('span', 'mono ctl-kind', `${x.location} · ${x.kind}`),
        el('span', 'ctl-name', `${x.label}${x.value && x.value !== x.label ? ` · ${x.value}` : ''}`),
        el('code', 'ctl-key', x.key || '–'));
      const mark = button(edit?.delete ? 'Restore' : 'Mark for deletion', () => {
        e.index ??= structuredClone(o.index);
        e.index[i].delete = !e.index[i].delete;
        if (!e.index[i].delete) delete e.index[i].delete;
        redraw();
      }, !!edit?.delete);
      mark.className = 'ctl-del';
      mark.setAttribute('aria-label', `${edit?.delete ? 'Restore' : 'Mark for deletion'}: ${x.label}`);
      line.append(mark);
      if (x.options?.length) line.title = x.options.map((/** @type {any} */ v) => v.label).join(', ');
      observed.append(line);
    }
    box.append(observed);
  } else if (!manual) {
    const bar = el('div', 'ctl-secHead');
    bar.append(
      el('span', 'label', o.index.length ? `No observed ${tabTitle} in this group` : `Observed ${tabTitle}`),
      button(e.index === null ? 'Change control list' : 'Discard list edits', () => {
        e.index = e.index === null ? structuredClone(o.index) : null;
        redraw();
      }, e.index !== null));
    box.append(bar);
  } else if (!o.index.length) {
    o.captured = new Date().toISOString().slice(0, 10);
  }

  const index = e.index ?? (manual ? o.index : null);
  if (index !== null) {
    const list = el('section', 'ctl-edit');
    const head = el('div', 'ctl-secHead');
    head.append(el('span', 'label', manual ? `Edit ${tabTitle}` : `Replacement ${tabTitle}`));
    const addControl = (/** @type {string} */ kind, /** @type {string} */ location, /** @type {string} */ prefix) => {
      index.push({ kind, id: `${prefix}-${index.length + 1}`, location, label: '' });
      redraw();
    };
    if (activeTab === 'bar') {
      head.append(
        button('+ Add bar control', () => addControl('action', 'bar', 'bar')),
        button('+ Add gesture', () => addControl('gesture', 'canvas', 'gesture')));
    } else if (activeTab === 'settings') {
      head.append(button('+ Add setting', () => addControl('setting', 'settings', 'setting')));
    } else {
      head.append(button('+ Add control', () => addControl('action', 'bar', 'control')));
    }
    list.append(head);

    const editablePairs = index.map((/** @type {any} */ x, /** @type {number} */ i) => ({ x, i })).filter(({ x }) => matchesTab(activeTab, x));
    if (!editablePairs.length) {
      list.append(el('p', 'ctl-empty', `No ${tabTitle} in this list yet.`));
    }
    for (const { x, i } of editablePairs) {
      const item = el('div', `ctl-control${x.delete ? ' is-deleted' : ''}`);
      const top = el('div', 'ctl-itemHead');
      top.append(
        el('span', 'mono ctl-idx', `#${i + 1}${x.value && x.value !== x.label ? ` · live: ${x.value}` : ''}`),
        deleteButton(x, x.label || `control ${i + 1}`, () => redraw()));
      const grid = el('div', 'ctl-grid');
      grid.append(
        cell('Kind', select(CONTROL_KINDS, x.kind, v => { x.kind = v; redraw(); }, `Control ${i + 1} kind`)),
        cell('Location', select(CONTROL_LOCATIONS, x.location, v => { x.location = v; redraw(); }, `Control ${i + 1} location`)),
        cell('ID', input(x.id, 'control-id', v => { x.id = v; notify(); }, `Control ${i + 1} id`)),
        cell('Visible label', input(x.label, 'Visible label', v => { x.label = v; notify(); }, `Control ${i + 1} visible label`), 'ctl-span2'),
        cell('Key', input(x.key || '', 'Key', v => { if (v) x.key = v; else delete x.key; notify(); }, `Control ${i + 1} key`)),
        cell('Group', input(x.group || '', 'Group', v => { if (v) x.group = v; else delete x.group; notify(); }, `Control ${i + 1} group`)));
      item.append(top, grid);
      if (x.options !== undefined || x.kind === 'choice') {
        const t = /** @type {HTMLTextAreaElement} */ (el('textarea'));
        t.rows = Math.min(8, Math.max(2, (x.options?.length || 0) + 1));
        t.value = optionsText(x.options);
        t.placeholder = 'value | label | optional key';
        t.setAttribute('aria-label', `Control ${i + 1} options`);
        t.oninput = () => {
          const parsed = parseOptions(t.value);
          if (parsed.length) x.options = parsed;
          else delete x.options;
          notify();
        };
        item.append(cell('Options (value | label | key)', t, 'ctl-full'));
      }
      list.append(item);
    }
    box.append(list);
  }

  host.replaceChildren(box);
}
