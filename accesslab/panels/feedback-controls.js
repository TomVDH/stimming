// @ts-check
// Controls and How to play editor inside the Feedback desk.
import { CONTROL_KINDS, CONTROL_LOCATIONS, CONTROL_SOURCES, blankControls } from '../control-schema.js';

const el = (tag, cls = '', value = '') => {
  const n = document.createElement(tag);
  n.className = cls;
  if (value) n.textContent = value;
  return n;
};
const button = (label, fn, pressed = null) => {
  const b = el('button', '', label); b.type = 'button';
  if (pressed !== null) b.setAttribute('aria-pressed', String(pressed));
  b.onclick = fn;
  return b;
};
const input = (value, hint, set, label = hint) => {
  const t = el('input'); t.type = 'text'; t.value = value ?? ''; t.placeholder = hint;
  t.setAttribute('aria-label', label);
  t.oninput = () => set(t.value);
  return t;
};
const select = (words, value, set, label, names = {}) => {
  const s = el('select'); s.setAttribute('aria-label', label);
  s.append(...words.map(w => new Option(names[w] || w, w, false, w === value)));
  s.onchange = () => set(s.value);
  return s;
};
const row = (label, control) => {
  const r = el('label', 'field'); r.append(el('span', '', label), control); return r;
};
// Stacks a small slab-caps label above an individual control input.
const cell = (label, control, cls = '') => {
  const wrap = el('label', `ctl-cell ${cls}`.trim());
  wrap.append(el('span', 'label', label), control);
  return wrap;
};
const optionsText = options => (options || []).map(o => [o.value, o.label, ...(o.key ? [o.key] : [])].join(' | ')).join('\n');
const parseOptions = text => text.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
  const [value = '', label = '', key = ''] = line.split('|').map(x => x.trim());
  return { value, label, ...(key ? { key } : {}) };
});
const SOURCE_NAMES = { signal: 'Signal capture', manual: 'Manual entry', own: 'Own bar', none: 'No controls' };

const deleteButton = (x, label, redraw) => {
  const b = button(x.delete ? 'Restore' : 'Mark for deletion', () => {
    x.delete = !x.delete;
    if (!x.delete) delete x.delete;
    redraw();
  }, !!x.delete);
  b.className = 'ctl-del';
  b.setAttribute('aria-label', `${x.delete ? 'Restore' : 'Mark for deletion'}: ${label}`);
  return b;
};

export function renderControlPanel(host, rec, touch, capture) {
  const c = rec.controls, o = c.observed, e = c.edits;
  const redraw = () => { touch(); renderControlPanel(host, rec, touch, capture); };
  const manual = ['manual', 'own'].includes(o.source);
  const hasEdits = e.index !== null || e.panel.helpQuip !== null || e.panel.entries !== null;
  const box = el('div', 'ctl');
  const status = el('p', 'status'); status.setAttribute('role', 'status');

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
        status.textContent = String(err?.message || err);
      }
    });
    source.append(cap);
  }
  const discardAll = button('Discard all edits', () => { rec.controls.edits = blankControls().edits; redraw(); });
  discardAll.disabled = !hasEdits;
  source.append(discardAll);
  box.append(source, status);

  if (o.source === 'none' && !o.index.length && !o.panel.entries.length) {
    box.append(el('p', 'ctl-empty', 'Capture a running Signal toy, or switch Source to Manual entry.'));
  }

  if (!manual && o.index.length) {
    const observed = el('section', 'ctl-observed');
    const obsHead = el('div', 'ctl-secHead');
    obsHead.append(
      el('span', 'label', `Current controls${o.captured ? ` · ${o.captured}` : ''}`),
      button(e.index === null ? 'Change control list' : 'Discard list edits', () => {
        e.index = e.index === null ? structuredClone(o.index) : null; redraw();
      }, e.index !== null));
    observed.append(obsHead);
    const cols = el('div', 'ctl-line ctl-cols');
    cols.append(el('span', 'label', 'Where · Kind'), el('span', 'label', 'Label & display'), el('span', 'label', 'Key'), el('span', 'label', 'Action'));
    observed.append(cols);
    o.index.forEach((x, i) => {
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
      if (x.options?.length) line.title = x.options.map(v => v.label).join(', ');
      observed.append(line);
    });
    box.append(observed);
  } else if (!manual) {
    const bar = el('div', 'ctl-secHead');
    bar.append(
      el('span', 'label', 'Control list'),
      button(e.index === null ? 'Change control list' : 'Discard list edits', () => {
        e.index = e.index === null ? structuredClone(o.index) : null; redraw();
      }, e.index !== null));
    box.append(bar);
  } else if (!o.index.length) {
    o.captured = new Date().toISOString().slice(0, 10);
  }

  const index = e.index ?? (manual ? o.index : null);
  if (index !== null) {
    const list = el('section', 'ctl-edit');
    const head = el('div', 'ctl-secHead');
    head.append(
      el('span', 'label', manual ? 'Current controls' : 'Replacement controls'),
      button('+ Add control', () => {
        index.push({ kind: 'gesture', id: `gesture-${index.length + 1}`, location: 'canvas', label: '' }); redraw();
      }));
    list.append(head);
    index.forEach((x, i) => {
      const item = el('div', `ctl-control${x.delete ? ' is-deleted' : ''}`);
      const top = el('div', 'ctl-itemHead');
      top.append(
        el('span', 'mono ctl-idx', `#${i + 1}${x.value && x.value !== x.label ? ` · live: ${x.value}` : ''}`),
        deleteButton(x, x.label || `control ${i + 1}`, redraw));
      const grid = el('div', 'ctl-grid');
      grid.append(
        cell('Kind', select(CONTROL_KINDS, x.kind, v => { x.kind = v; touch(); }, `Control ${i + 1} kind`)),
        cell('Location', select(CONTROL_LOCATIONS, x.location, v => { x.location = v; touch(); }, `Control ${i + 1} location`)),
        cell('ID', input(x.id, 'control-id', v => { x.id = v; touch(); }, `Control ${i + 1} id`)),
        cell('Visible label', input(x.label, 'Visible label', v => { x.label = v; touch(); }, `Control ${i + 1} visible label`), 'ctl-span2'),
        cell('Key', input(x.key || '', 'Key', v => { if (v) x.key = v; else delete x.key; touch(); }, `Control ${i + 1} key`)),
        cell('Group', input(x.group || '', 'Group', v => { if (v) x.group = v; else delete x.group; touch(); }, `Control ${i + 1} group`)));
      item.append(top, grid);
      if (x.options !== undefined) {
        const t = el('textarea'); t.rows = Math.min(8, Math.max(2, (x.options?.length || 0) + 1)); t.value = optionsText(x.options);
        t.placeholder = 'value | label | optional key'; t.setAttribute('aria-label', `Control ${i + 1} options`);
        t.oninput = () => { x.options = parseOptions(t.value); touch(); };
        item.append(cell('Options (value | label | key)', t, 'ctl-full'));
      }
      list.append(item);
    });
    box.append(list);
  }

  const panel = el('section', 'ctl-panel');
  const p1Head = el('div', 'ctl-secHead');
  p1Head.append(
    el('span', 'label', 'How to play · pane 1'),
    button('Edit in Toy copy', () => {
      const copyBox = /** @type {HTMLDetailsElement|null} */ (document.getElementById('copyBox'));
      if (copyBox) copyBox.open = true;
      const target = document.getElementById('copy-helpQuip');
      target?.scrollIntoView({ block: 'center' });
      target?.focus();
    }));
  panel.append(p1Head, el('p', 'ctl-current', e.panel.helpQuip ?? o.panel.helpQuip ?? 'No helper text'));

  const manualEntries = manual && e.panel.entries === null;
  const entries = e.panel.entries ?? (manualEntries ? o.panel.entries : null);
  const p2Head = el('div', 'ctl-secHead ctl-p2');
  p2Head.append(el('span', 'label', 'How to play · pane 2'));
  if (!manual) {
    p2Head.append(button(entries === null ? 'Change help rows' : 'Discard help-row edits', () => {
      e.panel.entries = entries === null ? structuredClone(o.panel.entries) : null; redraw();
    }, entries !== null));
  }
  if (entries !== null) {
    p2Head.append(button('+ Add help row', () => { entries.push({ input: '', label: '' }); redraw(); }));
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
  shown.forEach((x, i) => {
    const item = el('div', `ctl-entry${entries === null ? ' ctl-readonly' : ''}${x.delete ? ' is-deleted' : ''}`);
    if (entries !== null) {
      const up = button('↑', () => { if (i) [entries[i - 1], entries[i]] = [x, entries[i - 1]]; redraw(); });
      const down = button('↓', () => { if (i < entries.length - 1) [entries[i + 1], entries[i]] = [x, entries[i + 1]]; redraw(); });
      up.setAttribute('aria-label', `Move help row ${i + 1} up`);
      down.setAttribute('aria-label', `Move help row ${i + 1} down`);
      up.disabled = i === 0;
      down.disabled = i === entries.length - 1;
      const rm = deleteButton(x, x.label || `help row ${i + 1}`, redraw);
      rm.setAttribute('aria-label', `${x.delete ? 'Restore' : 'Mark for deletion'}: help row ${i + 1}`);
      item.append(
        input(x.input, 'Gesture or keycaps', v => { x.input = v; touch(); }, `Help row ${i + 1} input`),
        input(x.label, 'Instruction', v => { x.label = v; touch(); }, `Help row ${i + 1} instruction`),
        up, down, rm);
    } else {
      item.append(el('code', 'ctl-key', x.input), el('span', 'ctl-name', x.label));
      const mark = button('Mark for deletion', () => {
        e.panel.entries = structuredClone(o.panel.entries);
        e.panel.entries[i].delete = true;
        redraw();
      });
      mark.className = 'ctl-del';
      mark.setAttribute('aria-label', `Mark for deletion: ${x.label}`);
      item.append(mark);
    }
    panel.append(item);
  });
  if (!shown.length) panel.append(el('p', 'status', 'No current help rows.'));
  box.append(panel);
  host.replaceChildren(box);
}
