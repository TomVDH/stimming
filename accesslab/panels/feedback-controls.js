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
const input = (value, hint, set) => {
    const t = el('input'); t.type = 'text'; t.value = value ?? ''; t.placeholder = hint;
    t.oninput = () => set(t.value);
    return t;
};
const select = (words, value, set) => {
    const s = el('select');
    s.append(...words.map(w => new Option(w, w, false, w === value)));
    s.onchange = () => set(s.value);
    return s;
};
const row = (label, control) => {
    const r = el('label', 'field'); r.append(el('span', '', label), control); return r;
};
const optionsText = options => (options || []).map(o => [o.value, o.label, o.key || ''].join(' | ')).join('\n');
const parseOptions = text => text.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
    const [value = '', label = '', key = ''] = line.split('|').map(x => x.trim());
    return { value, label, ...(key ? { key } : {}) };
});

export function renderControlPanel(host, rec, touch, capture) {
    const c = rec.controls, o = c.observed, e = c.edits;
    const redraw = () => { touch(); renderControlPanel(host, rec, touch, capture); };
    const box = el('div', 'ctl');
    const actions = el('div', 'ctl-actions');
    const cap = button('Capture controls', async () => {
        cap.disabled = true; cap.textContent = 'Capturing…';
        try {
            const data = await capture();
            rec.controls.observed = { source: 'signal', captured: new Date().toISOString().slice(0, 10), ...data };
            redraw();
        } catch (err) {
            cap.textContent = String(err?.message || err);
            cap.disabled = false;
        }
    });
    actions.append(cap,
        select(CONTROL_SOURCES, o.source, v => { o.source = v; redraw(); }),
        button(e.index === null ? 'Edit index' : 'Clear index edits', () => {
            e.index = e.index === null ? structuredClone(o.index) : null; redraw();
        }, e.index !== null),
        button('Clear all edits', () => { rec.controls.edits = blankControls().edits; redraw(); }));
    box.append(actions);

    const observed = el('div', 'ctl-observed');
    observed.append(el('span', 'label', `Observed · ${o.source}${o.captured ? ` · ${o.captured}` : ''}`));
    if (!o.index.length && !o.panel.entries.length) observed.append(el('p', 'status', 'Play the toy and capture its controls, or enter them manually.'));
    for (const x of o.index) {
        const line = el('div', 'ctl-line');
        line.append(el('span', 'mono', `${x.location} · ${x.kind}`), el('span', '', x.label), el('code', '', x.key || ''));
        if (x.options?.length) line.title = x.options.map(v => v.label).join(', ');
        observed.append(line);
    }
    const manual = e.index === null && ['manual', 'own'].includes(o.source);
    if (!manual) box.append(observed);
    const index = e.index ?? (manual ? o.index : null);
    if (index !== null) {
        const list = el('div', 'ctl-edit');
        list.append(el('span', 'label', manual ? 'Manual observed control index' : 'Replacement control index · complete ordered list'));
        index.forEach((x, i) => {
            const item = el('div', 'ctl-control');
            const head = el('div', 'ctl-grid');
            head.append(select(CONTROL_KINDS, x.kind, v => { x.kind = v; touch(); }),
                select(CONTROL_LOCATIONS, x.location, v => { x.location = v; touch(); }),
                input(x.id, 'id', v => { x.id = v; touch(); }),
                input(x.label, 'Visible label', v => { x.label = v; touch(); }),
                input(x.key || '', 'Key', v => { if (v) x.key = v; else delete x.key; touch(); }),
                input(x.group || '', 'Group', v => { if (v) x.group = v; else delete x.group; touch(); }),
                button('×', () => { index.splice(i, 1); redraw(); }));
            item.append(head);
            if (x.options !== undefined) {
                const t = el('textarea'); t.rows = 2; t.value = optionsText(x.options);
                t.placeholder = 'value | label | optional key';
                t.oninput = () => { x.options = parseOptions(t.value); touch(); };
                item.append(t);
            }
            list.append(item);
        });
        list.append(button('+ control', () => {
            index.push({ kind: 'gesture', id: `gesture-${index.length + 1}`, location: 'canvas', label: '' }); redraw();
        }));
        box.append(list);
    } else box.append(button('+ manual control', () => {
        o.source = 'manual';
        o.index.push({ kind: 'gesture', id: `gesture-${o.index.length + 1}`, location: 'canvas', label: '' }); redraw();
    }));

    const panel = el('div', 'ctl-panel');
    panel.append(el('span', 'label', 'How to play · pane 1'));
    panel.append(el('p', 'status', o.panel.helpQuip || 'No helper text'));
    panel.append(row('Helper edit', input(e.panel.helpQuip ?? '', o.panel.helpQuip || 'Empty removes pane 1', v => {
        e.panel.helpQuip = v; touch();
    })));
    panel.append(button('Clear helper edit', () => { e.panel.helpQuip = null; redraw(); }));
    panel.append(el('span', 'label', 'How to play · pane 2'));
    const currentEntries = e.panel.entries ?? o.panel.entries;
    if (e.panel.entries === null) panel.append(button('Edit entries', () => { e.panel.entries = structuredClone(o.panel.entries); redraw(); }));
    else panel.append(button('Clear entry edits', () => { e.panel.entries = null; redraw(); }));
    currentEntries.forEach((x, i) => {
        const item = el('div', 'ctl-entry');
        if (e.panel.entries !== null) {
            item.append(input(x.input, 'Gesture or keycaps', v => { x.input = v; touch(); }),
                input(x.label, 'Instruction', v => { x.label = v; touch(); }),
                button('↑', () => { if (i) [e.panel.entries[i - 1], e.panel.entries[i]] = [x, e.panel.entries[i - 1]]; redraw(); }),
                button('↓', () => { if (i < e.panel.entries.length - 1) [e.panel.entries[i + 1], e.panel.entries[i]] = [x, e.panel.entries[i + 1]]; redraw(); }),
                button('×', () => { e.panel.entries.splice(i, 1); redraw(); }));
        } else item.append(el('code', '', x.input), el('span', '', x.label));
        panel.append(item);
    });
    if (e.panel.entries !== null) panel.append(button('+ entry', () => { e.panel.entries.push({ input: '', label: '' }); redraw(); }));
    box.append(panel);
    host.replaceChildren(box);
}
