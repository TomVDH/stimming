import type { ToyInfo } from './shell-types.js';
import { inspectBar } from './control-inspect.js';

// Signal Stim core: the state of every bar control, with no markup.
// initPage builds it and hands its handles to the toy.
// shared/signal.js draws the bar from the same spec and acts through these handles.
// Spec: docs/reference/bar.md. The handles came from Bar v2; their names stay.
// Storage is optional; private windows can refuse it.
const store = {
    /** @param {string} k */
    get(k: string) { try {
        return localStorage.getItem(k);
    }
    catch {
        return null;
    } },
    /** @param {string} k @param {string} v */
    set(k: string, v: string) { try {
        localStorage.setItem(k, v);
    }
    catch { /* storage is optional */ } },
};
/* ---------- shortcut keys: one listener per bar ---------- */
// Keys skip modified presses, text fields and open sheets.
// A key name reads like e.key in lower case.
/** @param {string} k */
const keyName = (k: string) => { k = String(k).toLowerCase(); return k === 'space' || k === 'spacebar' ? ' ' : k; };
function keyBinder() {
    /** @type {Map<string, () => void>} */
    const map: Map<string, () => void> = new Map();
    document.addEventListener('keydown', e => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.defaultPrevented)
            return;
        if ((e.target as Element).closest?.('input, textarea, select, [contenteditable], .sg-sheet, .intro-gate') || document.querySelector?.('.intro.is-gated'))
            return;
        const fn = map.get(e.key.toLowerCase());
        if (!fn)
            return;
        e.preventDefault();
        fn();
    });
    // A held key lets go on its keyup, wherever focus went.
    /** @type {Map<string, () => void>} */
    const ups: Map<string, () => void> = new Map();
    document.addEventListener('keyup', e => ups.get(e.key.toLowerCase())?.());
    /** @param {string} key @param {() => void} fn @param {() => void} [up] */
    return (key: string, fn: () => void, up?: () => void) => {
        map.set(keyName(key), fn);
        if (up)
            ups.set(keyName(key), up);
    };
}
// A range input that is never shown snaps a value as the slider did.
// It clamps to min and max and rounds to the step.
/** @param {{ min?: number, max?: number, step?: number }} r */
function snapper({ min = 0, max = 1, step = 0.01 }: {
    min?: number;
    max?: number;
    step?: number;
}) {
    const input = document.createElement('input');
    Object.assign(input, { type: 'range', min, max, step });
    
    return (v: unknown) => { input.value = String(v); return Number(input.value); };
}
/**
 * The main slider: a value, a disabled flag and onInput.
 * @param {import('./stim.js').SliderSpec} spec
 * @param {() => void} changed
 */
function makeSlider(spec: import('./stim.js').SliderSpec, changed: () => void) {
    const { min = 0, value = min, onInput } = spec;
    const snap = snapper(spec);
    let v = snap(value), disabled = false;
    return {
        get value() { return v; },
        /** @param {number} next @param {boolean} [fire] */
        set(next: number, fire: boolean = false) { v = snap(next); changed(); if (fire)
            onInput?.(v); },
        get disabled() { return disabled; },
        set disabled(d) { disabled = !!d; changed(); },
    };
}
/**
 * One action: press, or hold from press to release.
 * @param {import('./stim.js').ActionSpec} a
 * @param {(key: string, fn: () => void, up?: () => void) => void} bindKey
 * @param {() => void} changed
 */
function makeAction(a: import('./stim.js').ActionSpec, bindKey: (key: string, fn: () => void, up?: () => void) => void, changed: () => void) {
    let disabled = false, held = false, hidden = false;
    /** @type {boolean | null} */
    let pressed: boolean | null = null;
    let label = a.label || (a.verb === 'add' ? `+ ${a.noun ?? 'One'}` : a.verb.charAt(0).toUpperCase() + a.verb.slice(1));
    const press = () => { if (!disabled)
        a.onPress?.(); };
    // A held action runs onDown on press and onUp on release.
    const down = () => {
        if (disabled || held)
            return;
        held = true;
        a.onDown?.();
    };
    const up = () => {
        if (!held)
            return;
        held = false;
        a.onUp?.();
    };
    if (a.hold)
        addEventListener('blur', up);
    if (a.key) {
        if (a.hold)
            bindKey(a.key, down, up);
        else
            bindKey(a.key, press);
    }
    return {
        get value() { return a.verb; },
        
        set(v: unknown, fire: boolean = false) { if (fire)
            press(); },
        get held() { return held; },
        get disabled() { return disabled; },
        set disabled(d) { disabled = !!d; if (disabled)
            up(); changed(); },
        // The label is HTML: a toy may rename the action or put a glyph in it.
        get label() { return label; },
        set label(html) { if (label === html)
            return; label = html; changed(); },
        // A toggle action shows its state; null means the action is no toggle.
        /** @type {boolean | null} */
        get pressed() { return pressed; },
        set pressed(on) { const v = on == null ? null : !!on; if (v === pressed)
            return; pressed = v; changed(); },
        // A hidden action leaves the bar until the toy shows it again.
        get hidden() { return hidden; },
        set hidden(h) { if (hidden === !!h)
            return; hidden = !!h; changed(); },
        
        tray: null as import('./stim.js').TrayHandle | null,
    };
}
/* ---------- settings rows: slider, choice, toggle, link or button ---------- */
/** The storage key of a row's value. */
const rowKey = (id: string, rowId: string) => `stimming.${id}.${rowId}`;
/**
 * Removes the stored values of these rows; each row starts from its default at the next load.
 * Film rows read storage first, so only a reload shows the defaults.
 */
export function forgetRows(id: string, rows: { id: string }[]) {
    for (const row of rows) {
        try { localStorage.removeItem(rowKey(id, row.id)); }
        catch { /* storage is optional */ }
    }
}
// A stored value restores only when it is valid for its row.
/**
 * @param {import('./stim.js').ValueRow} row
 * @param {string} key
 */
function restore(row: import('./stim.js').ValueRow, key: string) {
    const raw = row.persist ? store.get(key) : null;
    if (raw == null || raw === '')
        return row.value;
    if (row.type === 'slider') {
        const n = Number(raw), min = row.min ?? 0, max = row.max ?? 1;
        return Number.isFinite(n) && n >= min && n <= max ? n : row.value;
    }
    if (row.type === 'toggle')
        return raw === '1' ? true : raw === '0' ? false : row.value;
    return row.options.some(o => o.value === raw) ? raw : row.value;
}
/**
 * @param {import('./stim.js').SettingRow} row
 * @param {string} key The storage key: stimming.<toy>.<id>.
 * @param {() => void} changed
 * @returns {import('./stim.js').ControlHandle}
 */
function makeRow(row: import('./stim.js').SettingRow, key: string, changed: () => void) {
    
    const save = (v: unknown) => { if (row.persist)
        store.set(key, row.type === 'toggle' ? (v ? '1' : '0') : String(v)); };
    // A link row opens another page; it holds no value.
    if (row.type === 'link')
        return { value: row.href, set() { }, get disabled() { return false; }, set disabled(d) { } };
    // A button row runs an action; it holds no value.
    if (row.type === 'button') {
        let disabled = false;
        return { value: null, set() { }, get disabled() { return disabled; }, set disabled(d) { disabled = !!d; changed(); } };
    }
    const value = restore(row, key);
    if (row.type === 'slider') {
        const sl = makeSlider({ ...row, value: value as number, onInput: v => { save(v); row.onInput?.(v); } }, changed);
        const set = sl.set;
        // A set from code stores the value as given.
        sl.set = (v, fire = false) => { set(v, fire); save(v); };
        return sl;
    }
    const toggle = row.type === 'toggle';
    /** @type {{ value: string }[]} */
    const options: {
        value: string;
    }[] = toggle ? [{ value: 'off' }, { value: 'on' }] : row.options;
    /** @param {string} v */
    const out = (v: string) => (toggle ? v === 'on' : v);
    let state = toggle ? (value ? 'on' : 'off') : /** @type {string} */ value as string, disabled = false;
    /** @param {string} v @param {boolean} fire */
    const pick = (v: string, fire: boolean) => {
        if (!options.some(o => o.value === v))
            return;
        state = v;
        save(out(v));
        changed();
        // The row type determines the callback value.
        if (fire) { if (row.type === 'toggle') row.onToggle?.(v === 'on'); else row.onPick?.(v); }
    };
    return {
        get value() { return out(state); },
        set(v: unknown, fire = false) { pick(toggle ? (v ? 'on' : 'off') : v as string, fire); },
        get disabled() { return disabled; },
        set disabled(d) { disabled = !!d; changed(); },
    };
}
/**
 * Builds the bar's core over a stage; initPage calls it when a toy passes a bar spec.
 * The frame wraps the stage, so the bar draws over it.
 * @param {HTMLElement} stage
 * @param {import('./stim.js').BarSpec} spec
 * @param {{ id: string, silent?: boolean, home?: string }} options
 */
export function barCore(stage: HTMLElement, spec: import('./stim.js').BarSpec, { id, silent = false, home = '../index.html' }: {
    id: string;
    silent?: boolean;
    home?: string;
}) {
    document.documentElement.classList.add('stim-bar');
    const frame = document.createElement('div');
    frame.className = 'stim-frame';
    stage.before(frame);
    frame.append(stage);
    const bindKey = keyBinder();
    // Every change tells the bar once, after the current task.
    /** @type {Set<() => void>} */
    const listeners: Set<() => void> = new Set();
    let queued = false;
    const changed = () => {
        if (queued)
            return;
        queued = true;
        queueMicrotask(() => { queued = false; listeners.forEach(fn => fn()); });
    };
    /* the choice: one group */
    let choice = null;
    if (spec.choice?.options?.length) {
        const c = spec.choice;
        let value = c.value ?? c.options[0].value, disabled = false;
        // The shell calls onPick only for user input, or for set(v, true).
        /** @param {string} v @param {boolean} fire @param {boolean} [user] */
        const pick = (v: string, fire: boolean, user: boolean = false) => {
            if (user && disabled)
                return;
            if (!c.options.some(o => o.value === v))
                return;
            value = v;
            changed();
            if (fire)
                c.onPick?.(v);
        };
        c.options.forEach(o => { if (o.key)
            bindKey(o.key, () => pick(o.value, true, true)); });
        choice = {
            get value() { return value; },
            /** @param {string} v @param {boolean} [fire] */
            set(v: string, fire: boolean = false) { pick(v, fire); },
            get disabled() { return disabled; },
            set disabled(d) { disabled = !!d; changed(); },
        };
    }
    /* actions and the main slider */
    /** @type {Map<string, ReturnType<typeof makeAction>>} */
    const actions: Map<string, ReturnType<typeof makeAction>> = new Map();
    (spec.actions || []).forEach(a => actions.set(a.verb, makeAction(a, bindKey, changed)));
    const slider = spec.slider ? makeSlider(spec.slider, changed) : null;
    /* settings and dev rows */
    // Dev rows always exist, so the toy reads their values without ?dev.
    /** @type {Map<string, import('./stim.js').ControlHandle>} */
    const settings: Map<string, import('./stim.js').ControlHandle> = new Map();
    for (const row of [...(spec.settings || []), ...(spec.performance || []), ...(spec.graphics || []), ...(spec.dev || [])])
        settings.set(row.id, makeRow(row, rowKey(id, row.id), changed));
    /* cover: where the bar stands on the stage, for a toy that keeps its picture clear */
    const coverParts = () => {
        const parts = frame.querySelectorAll(':scope > .sg-ui > :is(.sg-home, .sg-bar)');
        return /** @type {HTMLElement[]} */ ([...parts] as HTMLElement[]).filter(el => el.offsetWidth && el.offsetHeight);
    };
    /**
     * The boxes of the stage that the bar covers, in stage pixels.
     * `top` and `bottom` are the two strips that hold every box.
     * Offsets give the layout box, so a bar that is mid-beat or has left still counts.
     * @returns {{ top: number, bottom: number, rects: { x0: number, y0: number, x1: number, y1: number }[] }}
     */
    const cover = () => {
        const s = stage.getBoundingClientRect();
        let top = 0, bottom = 0;
        const rects = coverParts().map(el => {
            const o = /** @type {HTMLElement} */ (el.offsetParent || frame as HTMLElement).getBoundingClientRect();
            const x0 = o.left - s.left + el.offsetLeft, y0 = o.top - s.top + el.offsetTop;
            const r = { x0, y0, x1: x0 + el.offsetWidth, y1: y0 + el.offsetHeight };
            if ((r.y0 + r.y1) / 2 < s.height / 2)
                top = Math.max(top, r.y1);
            else
                bottom = Math.max(bottom, s.height - r.y0);
            return r;
        });
        return { top: Math.max(0, top), bottom: Math.max(0, bottom), rects };
    };
    /** @type {Set<() => void>} */
    const coverFns: Set<() => void> = new Set();
    /** @type {ResizeObserver | null} */
    let coverRO: ResizeObserver | null = null;
    const coverTell = () => coverFns.forEach(fn => fn());
    const coverWatch = () => {
        coverRO?.disconnect();
        coverRO = new ResizeObserver(coverTell);
        for (const el of [stage, ...coverParts()])
            coverRO.observe(el);
    };
    // Signal Stim mounts after a toy's first fit; it says so when it has drawn or changed size.
    frame.addEventListener('stim:bar', () => { if (!coverFns.size)
        return; coverWatch(); coverTell(); });
    /**
     * Runs fn each time the covered boxes change: a resize, a bar that wraps, the bar's arrival.
     * @param {() => void} fn
     * @returns {() => void} Stops the calls.
     */
    const onCover = (fn: () => void) => {
        coverFns.add(fn);
        if (!coverRO)
            coverWatch();
        return () => { coverFns.delete(fn); };
    };
    
    let toy: ToyInfo | null = null;
    let bare = false;
    const ui = {
        choice,
        slider,
        cover,
        onCover,
        // Unknown control ids return null.
        
        action: (verb: string) => actions.get(verb) ?? null,
        
        setting: (sid: string) => settings.get(sid) ?? null,
        // The key strip is gone: How to play lists the keys.
        keys: { show() { }, hide() { }, shown: false },
        // Signal Stim draws the sound button unless the page is silent.
        soundButton: { hidden: silent },
        // toys.json gives the name, the accent and the tags.
        
        applyToy(info: ToyInfo | null) { toy = info ?? null; changed(); },
        inspect() { return inspectBar(spec, verb => actions.get(verb)?.label, toy?.helpQuip ?? null, !silent); },
        // Only the way back stays, for a toy that cannot run.
        hideControls() { bare = true; changed(); },
        // The controls come back, for a toy that recovers.
        showControls() { bare = false; changed(); },
    };
    // Signal Stim reads the bar's state here.
    const core = {
        frame, stage, home,
        get toy() { return toy; },
        get bare() { return bare; },
        /** @param {() => void} fn */
        onChange(fn: () => void) { listeners.add(fn); },
    };
    return { ui, core };
}
/** Bind a Dev slider to a live signal. The button names the current mode. */
export function autoMode(row: HTMLElement, label: string, mode: { manual(): boolean; toggle(): void }) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sg-btn sg-auto';
    const show = () => {
        const manual = mode.manual();
        b.textContent = manual ? 'Manual' : 'Auto';
        b.title = manual ? `Let the weather set ${label}` : `Hold ${label} at this value`;
        b.setAttribute('aria-label', `${label}: ${b.textContent}`);
        b.setAttribute('aria-pressed', String(manual));
    };
    b.addEventListener('click', () => { mode.toggle(); show(); });
    row.firstElementChild!.after(b);
    row.classList.add('sg-driven');
    show();
    return show;
}
