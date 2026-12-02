// @ts-check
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
    b.setAttribute('aria-label', `${x.delete ? 'Restore' : 'Mark for deletion'}: ${label}`);
    return b;
};

const previewGroup = (title, list) => {
    const group = el('section', 'ctl-previewGroup');
    group.append(el('span', 'label', title));
    if (!list.length) group.append(el('p', 'status', 'Nothing shown.'));
    for (const x of list) group.append(el('span', 'ctl-previewItem', `${x.label}${x.value && x.value !== x.label ? ` · ${x.value}` : ''}${x.key ? ` [${x.key}]` : ''}`));
    return group;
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
    if (hasEdits) source.append(button('Discard all edits', () => { rec.controls.edits = blankControls().edits; redraw(); }));
    box.append(source, status);

    if (o.source === 'none' && !o.index.length && !o.panel.entries.length) {
        box.append(el('p', 'ctl-empty', 'Capture a Signal toy, or choose Manual entry to describe an own-bar toy or canvas gestures.'));
    }

    if (!manual && o.index.length) {
        const observed = el('div', 'ctl-observed');
        observed.append(el('span', 'label', `Current controls${o.captured ? ` · ${o.captured}` : ''}`));
        o.index.forEach((x, i) => {
            const edit = e.index?.[i];
            const line = el('div', `ctl-line${edit?.delete ? ' is-deleted' : ''}`);
            line.append(el('span', 'mono', `${x.location} · ${x.kind}`), el('span', '', `${x.label}${x.value && x.value !== x.label ? ` · ${x.value}` : ''}`), el('code', '', x.key || ''));
            const mark = button(edit?.delete ? 'Restore' : 'Mark for deletion', () => {
                e.index ??= structuredClone(o.index);
                e.index[i].delete = !e.index[i].delete;
                if (!e.index[i].delete) delete e.index[i].delete;
                redraw();
            }, !!edit?.delete);
            mark.setAttribute('aria-label', `${edit?.delete ? 'Restore' : 'Mark for deletion'}: ${x.label}`);
            line.append(mark);
            if (x.options?.length) line.title = x.options.map(v => v.label).join(', ');
            observed.append(line);
        });
        box.append(observed);
    }

    if (!manual) {
        box.append(button(e.index === null ? 'Change control list' : 'Discard control-list edits', () => {
            e.index = e.index === null ? structuredClone(o.index) : null; redraw();
        }, e.index !== null));
    } else if (!o.index.length) {
        o.captured = new Date().toISOString().slice(0, 10);
    }
    const index = e.index ?? (manual ? o.index : null);
    if (index !== null) {
        const list = el('section', 'ctl-edit');
        list.append(el('span', 'label', manual ? 'Current controls' : 'Replacement controls'));
        if (!manual) list.append(el('p', 'status', 'This ordered list replaces the current control index.'));
        index.forEach((x, i) => {
            const item = el('div', `ctl-control${x.delete ? ' is-deleted' : ''}`);
            const head = el('div', 'ctl-grid');
            head.append(select(CONTROL_KINDS, x.kind, v => { x.kind = v; touch(); }, `Control ${i + 1} kind`),
                select(CONTROL_LOCATIONS, x.location, v => { x.location = v; touch(); }, `Control ${i + 1} location`),
                input(x.id, 'id', v => { x.id = v; touch(); }, `Control ${i + 1} id`),
                input(x.label, 'Visible label', v => { x.label = v; touch(); }, `Control ${i + 1} visible label`),
                input(x.key || '', 'Key', v => { if (v) x.key = v; else delete x.key; touch(); }, `Control ${i + 1} key`),
                input(x.group || '', 'Group', v => { if (v) x.group = v; else delete x.group; touch(); }, `Control ${i + 1} group`),
                deleteButton(x, x.label || `control ${i + 1}`, redraw));
            item.append(head);
            if (x.value && x.value !== x.label) item.append(el('p', 'status', `Current display: ${x.value}`));
            if (x.options !== undefined) {
                const t = el('textarea'); t.rows = Math.min(8, Math.max(2, (x.options?.length || 0) + 1)); t.value = optionsText(x.options);
                t.placeholder = 'One per line: value | label | optional key'; t.setAttribute('aria-label', `Control ${i + 1} options`);
                t.oninput = () => { x.options = parseOptions(t.value); touch(); };
                item.append(t);
            }
            list.append(item);
        });
        list.append(button('+ Add control', () => {
            index.push({ kind: 'gesture', id: `gesture-${index.length + 1}`, location: 'canvas', label: '' }); redraw();
        }));
        box.append(list);
    }

    const effective = (e.index ?? o.index).filter(x => !x.delete);
    const preview = el('section', 'ctl-preview');
    preview.append(el('span', 'label', 'Control preview · reflects edits and deletion marks'));
    const previewRow = el('div', 'ctl-previewRow');
    previewRow.append(previewGroup('Bar', effective.filter(x => x.location === 'bar')),
        previewGroup('Settings', effective.filter(x => x.location === 'settings')),
        previewGroup('Canvas & system', effective.filter(x => ['canvas', 'system'].includes(x.location))));
    preview.append(previewRow);
    box.append(preview);

    const panel = el('section', 'ctl-panel');
    panel.append(el('span', 'label', 'How to play · pane 1'));
    panel.append(el('p', 'ctl-current', e.panel.helpQuip ?? o.panel.helpQuip ?? 'No helper text'));
    panel.append(button('Edit helper in Toy copy', () => document.getElementById('copy-helpQuip')?.focus()));

    panel.append(el('span', 'label', 'How to play · pane 2'));
    const manualEntries = manual && e.panel.entries === null;
    const entries = e.panel.entries ?? (manualEntries ? o.panel.entries : null);
    if (!manual && entries === null) panel.append(button('Change help rows', () => { e.panel.entries = structuredClone(o.panel.entries); redraw(); }));
    else if (!manual) panel.append(button('Discard help-row edits', () => { e.panel.entries = null; redraw(); }));
    const shown = entries ?? o.panel.entries;
    shown.forEach((x, i) => {
        const item = el('div', `ctl-entry${x.delete ? ' is-deleted' : ''}`);
        if (entries !== null) {
            item.append(input(x.input, 'Gesture or keycaps', v => { x.input = v; touch(); }, `Help row ${i + 1} input`),
                input(x.label, 'Instruction', v => { x.label = v; touch(); }, `Help row ${i + 1} instruction`),
                button('↑', () => { if (i) [entries[i - 1], entries[i]] = [x, entries[i - 1]]; redraw(); }),
                button('↓', () => { if (i < entries.length - 1) [entries[i + 1], entries[i]] = [x, entries[i + 1]]; redraw(); }),
                deleteButton(x, x.label || `help row ${i + 1}`, redraw));
            item.children[2].setAttribute('aria-label', `Move help row ${i + 1} up`);
            item.children[3].setAttribute('aria-label', `Move help row ${i + 1} down`);
            item.children[4].setAttribute('aria-label', `${x.delete ? 'Restore' : 'Mark for deletion'}: help row ${i + 1}`);
            item.children[2].disabled = i === 0;
            item.children[3].disabled = i === entries.length - 1;
        } else {
            item.append(el('code', '', x.input), el('span', '', x.label));
            const mark = button('Mark for deletion', () => {
                e.panel.entries = structuredClone(o.panel.entries);
                e.panel.entries[i].delete = true;
                redraw();
            });
            mark.setAttribute('aria-label', `Mark for deletion: ${x.label}`);
            item.append(mark);
        }
        panel.append(item);
    });
    if (entries !== null) panel.append(button('+ Add help row', () => { entries.push({ input: '', label: '' }); redraw(); }));
    else if (!shown.length) panel.append(el('p', 'status', 'No current help rows.'));
    box.append(panel);
    host.replaceChildren(box);
}
