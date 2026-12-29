import type { BarSpec, BarUI, ChoiceOption, ActionSpec, SettingRow, SliderSpec, ControlHandle } from './stim.js';
import { autoMode } from './signal-core.js';
interface Sheet { el: HTMLDivElement & { _run?: number }; anchor: HTMLElement; flash: HTMLElement; pop: boolean; open(on: boolean): void; }
type SheetPart = (cls: string, title: string, anchor: HTMLElement, pop?: boolean) => Sheet;
type Option<T> = Omit<ChoiceOption, 'value'> & { value: T };
type Beat = { split?: number; sx?: number; sy?: number; off?: boolean };
import type { ToyInfo } from './shell-types.js';

import { UI_STEP } from './ui-motion.js';
// Signal Stim: one bar at the foot of the stage, no boxes, in the intro's beats.
// Spec: docs/reference/bar.md.
// It is the bar of every toy with a bar spec; no toy sets a flag (Tom, 2026-11-17).
// It draws from the bar spec and acts through the core's handles (signal-core.js).
// So the spec, the keys, the stored values and the toy's code stay as they are.
// Tom's decisions, with dates: docs/decisions.md (Look and UI).
import { sound, quality, setQuality, calm, setCalm, onCalm, keyWord, onTouch, SOUND_SVG, SLIDERS } from './stim.js';
import { wayBack } from './wayback.js';
import { ACCESS_GLYPH, motionChosen, setAccess } from './motion.js';
import { makeTray } from './signal-tray.js';
import { forgetRows } from './signal-core.js';
import { keycapHTML, keysHTML } from './keycaps.js';
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const COARSE = matchMedia('(pointer: coarse)');
// The bar moves in film frames at 30 fps, as the intro does.
const FRAME = UI_STEP;
const fr = (n = 1) => new Promise(r => setTimeout(r, n * FRAME));
const CARET = '<i class="sg-caret" aria-hidden="true"></i>';
// Performance: a gauge, in the Access glyph's 16 px hairline idiom.
const LIGHT_GLYPH = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="2.8"/><path d="M8 1.6v1.8M8 12.6v1.8M1.6 8h1.8M12.6 8h1.8M3.5 3.5l1.2 1.2M11.3 11.3l1.2 1.2M12.5 3.5l-1.2 1.2M4.7 11.3l-1.2 1.2"/></svg>';
const PERF_GLYPH = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 11.5a5.5 5.5 0 1 1 11 0"/><path d="M8 11.5l3-4"/><circle cx="8" cy="11.5" r="1" fill="currentColor" stroke="none"/></svg>';
const DEV_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.8 4.6 1.8 8l3 3.4M11.2 4.6l3 3.4-3 3.4M9.3 3 6.7 13"/></svg>';
const HOW_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.8 5.6V4l1.5-1.5h3.4L11.2 4v2.2L8 8.6v1.8M8 13.3v.01"/></svg>';
const SWAP_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 5h11M10 2l3 3-3 3M14 11H3M6 8l-3 3 3 3"/></svg>';
// An open book: the way down to the annex.
const BOOK_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 4.5C6.6 3.4 4.6 3 2.5 3.2v8.6c2.1-.2 4.1.2 5.5 1.3 1.4-1.1 3.4-1.5 5.5-1.3V3.2C11.4 3 9.4 3.4 8 4.5zM8 4.5v8.6"/></svg>';
const CLOSE_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
const RESET_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.5-3.6L3 6"/><path d="M3 2.5V6h3.5"/></svg>';
const RESET = `${RESET_SVG}Reset`;
// Reset looks the same on every toy: the arrow, then the word.
// A toy's own arrow gives way to it.
const resetHTML = (html: string) => (html.replace(/<svg[\s\S]*?<\/svg>|<[^>]+>/g, '').trim() === 'Reset' ? RESET : html);
// An accent is one colour or a gradient; a fill needs an image, line work one colour.
// Text on a held pick must reach 4.5:1 (measured on all 112 accents, 2026-11-17).
// A gradient with a stop too dark for dark text gives way to its lightest stop.
const LIGHT = (c: string) => Number(c.match(/oklch\(([\d.]+)/)?.[1] ?? 0.94);
const onDark = (L: number) => (L ** 3 + 0.05) / 0.0541;
/**
 * @param {HTMLElement} el
 * @param {string | null | undefined} acc
 */
export function setAcc(el: HTMLElement, acc: string | null | undefined) {
    const a = acc || 'var(--fg)';
    const stops = acc?.match(/oklch\([^)]*\)/g) || [];
    const img = a.includes('gradient(') ? a : `linear-gradient(${a}, ${a})`;
    let fill = img, on = 'var(--bg)';
    if (stops.length && Math.min(...stops.map(c => onDark(LIGHT(c)))) < 4.5) {
        const best = stops.reduce((p, c) => (LIGHT(c) > LIGHT(p) ? c : p));
        fill = `linear-gradient(${best}, ${best})`;
        if (onDark(LIGHT(best)) < 4.5)
            on = 'var(--fg)';
    }
    el.style.setProperty('--acc-ink', stops[0] && a.includes('gradient(') ? stops[0] : a);
    el.style.setProperty('--acc-img', img);
    el.style.setProperty('--acc-fill', fill);
    el.style.setProperty('--acc-on', on);
}
// How to play draws each gesture as a small line icon: a mouse, or touch points on a touch screen.
// One icon per kind of input, so the same gesture looks the same on every toy.
const MOUSE = 'M3 6.5a3.5 3.5 0 0 1 7 0v3a3.5 3.5 0 0 1-7 0z';
const LEFT = `<path d="${MOUSE}M3 7h7M6.5 3v4"/><path class="solid" d="M6.5 3A3.5 3.5 0 0 0 3 6.5V7h3.5z"/>`;
const RIGHT = `<path d="${MOUSE}M3 7h7M6.5 3v4"/><path class="solid" d="M6.5 3a3.5 3.5 0 0 1 3.5 3.5V7H6.5z"/>`;
// Touch: a fingertip is a dot in a ring, the mouse's size.
const POINT = '<circle class="solid" cx="6.5" cy="8" r="2"/><circle cx="6.5" cy="8" r="4.5"/>';
// Two or three fingers: dots of one size in the mouse's footprint.
const TWO = '<circle class="solid" cx="4.5" cy="5.5" r="2"/><circle class="solid" cx="8.5" cy="10.5" r="2"/>';
const THREE = '<circle class="solid" cx="3.5" cy="5.5" r="1.8"/><circle class="solid" cx="9.5" cy="5.5" r="1.8"/><circle class="solid" cx="6.5" cy="11" r="1.8"/>';
// Pinch: two fingers on one line; the arrows show where they go.
const PINCH_OUT = '<circle class="solid" cx="9" cy="8" r="2"/><circle class="solid" cx="15" cy="8" r="2"/><path d="M6 8H2.5M4 6.5 2.5 8 4 9.5M18 8h3.5M20 6.5 21.5 8 20 9.5"/>';
const PINCH_IN = '<circle class="solid" cx="3.5" cy="8" r="2"/><circle class="solid" cx="20.5" cy="8" r="2"/><path d="M7 8h4M9.5 6.5 11 8 9.5 9.5M17 8h-4M14.5 6.5 13 8 14.5 9.5"/>';
const MOVE = '<path d="M13 8h8M15 6l-2 2 2 2M19 6l2 2-2 2"/>';
// A hold: a dot where the press starts, a line to the release (Tom, 2026-12-13).
const STAY = '<circle class="solid" cx="14" cy="8" r="1.5"/><path d="M14 8h6.5M20.5 5.5v5"/>';
const STAY_MOVE = '<circle class="solid" cx="14" cy="8" r="1.5"/><path d="M14 8h7M19 6l2 2-2 2"/>';
// A circle: one turn round, the arrow at its end.
const ROUND = '<path d="M17 4a4 4 0 1 1-3.46 2M11.47 6.75 13.54 6l.38 2.17"/>';
const GESTURE: Record<string, string> = {
    click: LEFT, 'right-click': RIGHT, 'double-click': LEFT,
    drag: LEFT + MOVE, 'right-drag': RIGHT + MOVE, hold: LEFT + STAY, 'hold + drag': LEFT + STAY_MOVE,
    circle: LEFT + ROUND, 'touch-circle': POINT + ROUND,
    // A move: the pointer moves and no button is down.
    move: `<path d="${MOUSE}M3 7h7M6.5 3v4"/>` + MOVE,
    // A release: no button is down, and an arrow leaves the mouse.
    release: `<path d="${MOUSE}M3 7h7M6.5 3v4"/><path d="M17 11V5M14.5 7.5 17 5l2.5 2.5"/>`,
    'touch-release': '<circle cx="6.5" cy="8" r="4.5"/><path d="M17 11V5M14.5 7.5 17 5l2.5 2.5"/>',
    scroll: `<path d="${MOUSE}"/><rect class="solid" x="5.75" y="4.5" width="1.5" height="3.2" rx="0.75"/><path d="M15 6.5l2-2 2 2M15 9.5l2 2 2-2"/>`,
    tap: POINT, 'double-tap': POINT, 'long-press': POINT + STAY, 'touch-drag': POINT + MOVE, 'touch-hold-drag': POINT + STAY_MOVE,
    'two-finger tap': TWO, 'two-finger drag': TWO + MOVE, 'three-finger drag': THREE + MOVE,
    pinch: PINCH_IN, 'pinch out': PINCH_OUT, 'pinch in': PINCH_IN,
};
// On a touch screen each mouse gesture has one touch gesture, as in keyWord.
const TOUCH: Record<string, string> = { release: 'touch-release', click: 'tap', 'double-click': 'double-tap', 'right-click': 'long-press', drag: 'touch-drag', 'right-drag': 'two-finger drag', hold: 'long-press', 'hold + drag': 'touch-hold-drag', scroll: 'pinch', circle: 'touch-circle', move: 'touch-drag' };
const KINDS = ['release', 'hold + drag', 'right-drag', 'right-click', 'double-click', 'two-finger tap', 'two-finger drag', 'three-finger drag', 'pinch out', 'pinch in', 'long-press', 'double-tap', 'click', 'tap', 'drag', 'hold', 'scroll', 'pinch', 'circle', 'move'];
// Old key strip words: the arrow keys, typing, a hover, a swipe, a press.
const OLD_WORDS: Record<string, string> = { arrows: '← → ↑ ↓', type: 'a-z', hover: 'move', swipe: 'drag', press: 'click' };
/**
 * The icon for one How to play entry: a gesture drawing, or keycaps for a key.
 * @param {string} word The spec's word, such as 'drag', 'drag a thing' or 'T'.
 * @param {boolean} touch
 */
export function inputHTML(word: string, touch: boolean): string {
    let w = word.toLowerCase().trim();
    // A modifier with a gesture: its keycap, then the drawing.
    const mod = w.match(/^(shift|ctrl|control|alt|cmd|command|option|opt)\s*\+\s*(.+)$/);
    if (mod && KINDS.some(k => mod[2].startsWith(k)))
        return keycapHTML(mod[1]) + inputHTML(mod[2], touch);
    // The words of the old key strip that have no drawing of their own.
    w = w.replace(/^(arrows|type|hover|swipe|press)\b/, m => OLD_WORDS[m]);
    let kind = KINDS.find(k => w.startsWith(k));
    // No gesture: the word is keys (shared/keycaps.js).
    if (!kind)
        return keysHTML(w);
    // A word after the gesture says what you do it on.
    const rest = w.slice(kind.length).trim();
    const twice = kind.startsWith('double') ? '<small>2×</small>' : '';
    if (touch && TOUCH[kind])
        kind = TOUCH[kind];
    return `<svg viewBox="0 0 24 16" aria-hidden="true">${GESTURE[kind ?? '']}</svg>${twice}${rest ? `<small>${rest}</small>` : ''}`;
}

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html: string | null = null) => {
    const el = document.createElement(tag);
    if (cls)
        el.className = cls;
    if (html != null)
        el.innerHTML = html;
    return el;
};
const text = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, str: string) => { const el = h(tag, cls); el.textContent = str; return el; };
const btn = (cls: string, html: string, label = '') => {
    const b = h('button', `sg-btn ${cls}`.trim(), html);
    b.type = 'button';
    if (label)
        b.setAttribute('aria-label', label);
    return b;
};
const box = (cls: string, ...kids: (Node | null | (Node | null)[])[]) => { const el = h('div', cls); el.append(...kids.flat().filter((kid): kid is Node => !!kid)); return el; };
// An icon with its own fills is art: it keeps its colours (Tom, 2026-11-17).
// A toy may hold the same icon elsewhere, and a hidden gradient paints nothing.
// So each copy here gets its own ids.
const isArt = (icon: string) => /url\(#|Gradient|fill="(?!none)/.test(icon);
let artSeq = 0;
const ownIds = (icon: string) => {
    const n = ++artSeq;
    return icon.replace(/\bid="([^"]+)"/g, (m, id) => `id="sg${n}-${id}"`).replace(/url\(#([^)]+)\)/g, (m, id) => `url(#sg${n}-${id})`);
};
// An option may carry a colour dot; the dot keeps its colour.
const optHTML = <T>(o: Option<T>) => `${o.dot ? `<i class="sg-dot" style="background: ${o.dot}"></i>` : ''}${o.icon ? (isArt(o.icon) ? ownIds(o.icon).replace('<svg', '<svg class="sg-art"') : o.icon) : ''}<span>${o.label}</span>`;
const actLabel = (a: ActionSpec) => a.label || (a.verb === 'add' ? `+ ${a.noun ?? 'One'}` : a.verb.charAt(0).toUpperCase() + a.verb.slice(1));
const plain = (html: string) => html.replace(/<[^>]+>/g, '').trim();

export function mountSignal(id: string, spec: BarSpec, ui: BarUI, core: ReturnType<typeof import('./signal-core.js').barCore>['core']) {
    const { frame, stage } = core;
    const css = h('link');
    css.rel = 'stylesheet';
    css.href = new URL('signal.css', import.meta.url).href;
    document.head.append(css);
    // The keycap and nudge sheets load with the bar, before any nudge shows.
    for (const name of ['keycaps.css', 'nudge.css'])
        document.head.append(Object.assign(h('link'), { rel: 'stylesheet', href: new URL(name, import.meta.url).href }));
    document.documentElement.classList.add('stim-signal');
    const layer = h('div', 'sg-ui');
    // Bar v5: signal.css keys its rules on this mark.
    layer.dataset.v5 = '';
    const barParams = new URLSearchParams(location.search);
    layer.toggleAttribute('data-hover-entry', barParams.has('hoverentry'));
    if (barParams.has('diamond') || barParams.get('barshape') === 'diamond')
        layer.dataset.barShape = 'diamond';
    frame.append(layer);
    
    let toy: ToyInfo = { name: id };
    /** @type {(() => void)[]} */
    let syncers: (() => void)[] = [];
    
    let open: Sheet | null = null;
    let run = 0;
    // Ribbon trays by action verb; each is built once.
    /** @type {Map<string, ReturnType<typeof makeTray>>} */
    const ribbons: Map<string, ReturnType<typeof makeTray>> = new Map();
    const sync = () => syncers.forEach(fn => fn());
    const touch = () => COARSE.matches;
    const options = spec.choice?.options?.length ? spec.choice.options : [];
    const cur = () => options.find(o => o.value === ui.choice?.value) || options[0];
    /* ---------- parts ---------- */
    // One row of options; the pick wears the toy's ink.
    const segPart = <T>(opts: Option<T>[], get: () => unknown, set: (value: T) => void, cls = '') => {
        const el = h('div', `sg-seg ${cls}`.trim());
        el.setAttribute('role', 'group');
        const all = opts.map(o => {
            const b = btn('', optHTML(o));
            b.addEventListener('click', () => { set(o.value); sync(); });
            el.append(b);
            return [b, o] as const;
        });
        syncers.push(() => all.forEach(([b, o]) => b.setAttribute('aria-pressed', String(o.value === get()))));
        return el;
    };
    // A long choice steps one name at a time, so its row never overflows.
    const stepPart = <T>(opts: Option<T>[], get: () => unknown, set: (value: T) => void) => {
        const at = () => Math.max(0, opts.findIndex(o => String(o.value) === String(get())));
        const name = text('span', 'sg-step-now', '');
        const arrow = (d: number, glyph: string, label: string) => {
            const b = btn('sg-ico', glyph, label);
            b.addEventListener('click', () => { set(opts[(at() + d + opts.length) % opts.length].value); sync(); });
            return b;
        };
        syncers.push(() => { name.textContent = opts[at()].label; });
        return box('sg-step', arrow(-1, '‹', 'Previous'), name, arrow(1, '›', 'Next'));
    };
    const choiceRow = <T>(opts: Option<T>[], get: () => unknown, set: (value: T) => void) => (opts.length <= 4 && opts.reduce((n, o) => n + String(o.label).length, 0) <= 24
        ? segPart(opts, get, set) : stepPart(opts, get, set));
    // Every option as a tile; a new group name puts a heading across the grid.
    const gridPart = (done: () => void) => {
        const el = h('div', 'sg-grid');
        let group: string | undefined;
        const all = options.map(o => {
            if (o.group && o.group !== group)
                el.append(text('div', 'sg-group', o.group));
            group = o.group;
            const b = btn('sg-opt', optHTML(o));
            // The picked row holds two frames in the toy's ink, then its list leaves.
            b.addEventListener('click', async () => { ui.choice?.set(o.value, true); sync(); if (!RM.matches)
                await fr(2); done(); });
            el.append(b);
            return [b, o] as const;
        });
        syncers.push(() => all.forEach(([b, o]) => b.setAttribute('aria-pressed', String(o.value === ui.choice?.value))));
        return el;
    };
    const rangePart = (label: string, { min = 0, max = 1, step = 0.01 }: SliderSpec, handle: ControlHandle, cls = '') => {
        const el = h('label', `sg-slider ${cls}`.trim());
        const input = h('input');
        Object.assign(input, { type: 'range', min, max, step });
        el.append(text('span', '', label), input);
        input.addEventListener('input', () => { handle.set(Number(input.value), true); sync(); });
        syncers.push(() => {
            input.value = String(handle.value);
            input.disabled = !!handle.disabled;
            el.toggleAttribute('data-disabled', !!handle.disabled);
            el.style.setProperty('--v', `${((Number(input.value) - min) / (max - min || 1)) * 100}%`);
        });
        return el;
    };
    // A ribbon tray outlives a draw, so its scroll and its open state hold.
    // Each draw hands it the new button.
    const ribbonPart = (/** @type {string} */ key: string, /** @type {HTMLElement} */ b: HTMLElement,  make: () => Omit<Parameters<typeof makeTray>[0], 'layer' | 'focusBack'>) => {
        let tray = ribbons.get(key);
        if (!tray) {
            tray = makeTray({ layer, focusBack: stage, ...make() });
            ribbons.set(key, tray);
        }
        tray.attach(b);
        // The door carries its tray; signal-doors.js swaps trays through it.
        Object.assign(b, { sgTray: tray });
        b.addEventListener('click', () => tray.toggle());
        return tray;
    };
    const actionParts = (sheetPart: SheetPart) => (spec.actions || []).map(a => {
        // A chevron shows that the action opens a tray.
        const b = btn('sg-act', `${a.icon ?? `<span>${resetHTML(actLabel(a))}</span>`}${a.tray ? CARET : ''}`, a.icon ? plain(actLabel(a)) : '');
        const handle = ui.action(a.verb);
        const traySpec = a.tray;
        if (traySpec?.ribbon) {
            const tray = ribbonPart(`act:${a.verb}`, b, () => ({ title: traySpec.title || actLabel(a).replace(/<[^>]+>/g, '').trim(),
                items: traySpec.options, get: traySpec.get, onPick: traySpec.onPick, onOpen: traySpec.onOpen, closeKey: traySpec.closeKey, clear: traySpec.clear }));
            if (handle)
                handle.tray = tray;
        }
        else if (traySpec) {
            // A tray action opens its options in a sheet; a pick goes to the toy.
            const sheet = sheetPart('sg-sheet--pick sg-tray', traySpec.title || actLabel(a), b);
            const hint = touch() ? traySpec.touchHint || traySpec.hint : traySpec.hint;
            if (hint)
                sheet.el.querySelector<HTMLElement>('.sg-sheet-hd')!.append(text('em', '', hint));
            const grid = h('div', 'sg-grid');
            for (const o of traySpec.options) {
                const t = btn('sg-opt', optHTML(o));
                // The value lets the toy start a drag from the option.
                t.dataset.value = o.value;
                t.addEventListener('click', async () => { traySpec.onPick(o.value); if (!RM.matches)
                    await fr(2); sheet.open(false); });
                grid.append(t);
            }
            sheet.el.append(grid);
            // The toy opens and closes the sheet through the action's handle; no value toggles it.
            if (handle)
                handle.tray = {
                    open(on = !!sheet.el.hidden) { if (on !== !sheet.el.hidden)
                        sheet.open(on); },
                    get isOpen() { return !sheet.el.hidden; },
                };
        }
        else if (a.hold) {
            // A held action runs from press to release.
            const up = () => { if (b.classList.contains('is-on')) {
                b.classList.remove('is-on');
                a.onUp?.();
            } };
            b.addEventListener('pointerdown', e => {
                if (e.button !== 0 || handle?.disabled)
                    return;
                try {
                    b.setPointerCapture(e.pointerId);
                }
                catch { }
                b.classList.add('is-on');
                a.onDown?.();
            });
            ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(t => b.addEventListener(t, up));
            b.addEventListener('contextmenu', e => e.preventDefault());
        }
        else {
            // A press of 500 ms runs the long verb; its click then does nothing.
            let timer = 0, long = false;
            const stop = () => { clearTimeout(timer); timer = 0; };
            if (a.onLong) {
                b.addEventListener('pointerdown', e => {
                    if (e.button !== 0 || handle?.disabled)
                        return;
                    long = false;
                    stop();
                    timer = window.setTimeout(() => { timer = 0; long = true; a.onLong!(); sync(); }, 500);
                });
                ['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach(t => b.addEventListener(t, stop));
                b.addEventListener('contextmenu', e => e.preventDefault());
            }
            b.addEventListener('click', () => { if (long) {
                long = false;
                return;
            } handle?.set(null, true); sync(); });
        }
        // A toy may hide an action until it has a use.
        // Railgun shows Reset only after a kill.
        let shown: string | null = null;
        syncers.push(() => {
            b.toggleAttribute('data-disabled', !!handle?.disabled);
            // A toggle action shows its state; a toy may change the label, such as a glyph.
            const lab = handle?.label;
            if (lab != null && lab !== shown) {
                shown = lab;
                if (a.icon)
                    b.setAttribute('aria-label', plain(lab));
                else
                    b.firstElementChild!.innerHTML = resetHTML(lab);
            }
            const on = a.hold ? null : handle?.pressed;
            if (on == null)
                b.removeAttribute('aria-pressed');
            else
                b.setAttribute('aria-pressed', String(on));
            const gone = !!handle?.hidden;
            if (gone === b.hidden)
                return;
            b.hidden = gone;
            relayout();
        });
        return b;
    });
    const rowPart = (row: SettingRow) => {
        const handle = ui.setting(row.id);
        if (!handle)
            return null;
        if (row.type === 'slider') {
            const sl = rangePart(row.label, row, handle, 'sg-row');
            if (row.hint)
                sl.title = row.hint;
            return sl;
        }
        const el = box('sg-row', text('span', '', row.label));
        if (row.hint)
            el.title = row.hint;
        // A row that the toy switches off shows so and takes no input.
        syncers.push(() => { el.toggleAttribute('data-disabled', !!handle.disabled); el.inert = !!handle.disabled; });
        if (row.type === 'toggle')
            el.append(segPart([{ value: false, label: 'Off' }, { value: true, label: 'On' }], () => handle.value, v => handle.set(v, true)));
        else if (row.type === 'choice')
            el.append(choiceRow(row.options, () => handle.value, v => handle.set(v, true)));
        else if (row.type === 'button') {
            const b = btn('sg-word', row.text ?? 'Go');
            b.addEventListener('click', () => row.onClick?.());
            el.append(b);
        }
        else if (row.type === 'link') {
            const a = text('a', 'sg-btn sg-word', row.text ?? 'Open');
            a.href = row.href;
            el.append(a);
        }
        return el;
    };
    // The Dev tree marks a row that left its start value. A tap on its label sets it back.
    // Each marked row's way back to its start value.
    const backs = new WeakMap<HTMLElement, () => void>();
    const markChanged = (el: HTMLElement, row: import('./stim.js').ValueRow, handle: ControlHandle) => {
        if (!spec.devTree)
            return;
        const lb = el.firstElementChild as HTMLElement;
        const start = () => typeof row.start === 'function' ? row.start() : row.start ?? row.value;
        const left = () => row.type === 'slider' ? Math.abs(Number(handle.value) - Number(start())) > (row.step ?? 0.01) / 2 : String(handle.value) !== String(start());
        const back = () => { if (left()) { handle.set(start() as never, true); sync(); } };
        backs.set(el, back);
        lb.addEventListener('click', back);
        lb.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); back(); } });
        syncers.push(() => {
            const on = left();
            el.toggleAttribute('data-changed', on);
            // The label is a button only while it can set the row back.
            if (on) { lb.tabIndex = 0; lb.setAttribute('role', 'button'); lb.setAttribute('aria-label', `${row.label}: set back`); }
            else { lb.removeAttribute('tabindex'); lb.removeAttribute('role'); lb.removeAttribute('aria-label'); }
        });
    };
    // A Reset in the Dev sheet. The second press confirms: the first must not lose tuned values.
    const resetPart = (run: () => void) => {
        const b = btn('sg-word sg-dev-wide', RESET);
        let sure: ReturnType<typeof setTimeout> | undefined;
        b.addEventListener('click', () => {
            const armed = sure != null;
            clearTimeout(sure);
            sure = undefined;
            if (armed) {
                b.innerHTML = RESET;
                run();
                return;
            }
            b.textContent = 'Press again';
            sure = setTimeout(() => { sure = undefined; b.innerHTML = RESET; }, 3000);
        });
        return b;
    };
    // A Dev row: label, control, value. Every toy gets the same three columns.
    const devRowPart = (row: SettingRow) => {
        const handle = ui.setting(row.id);
        if (!handle)
            return null;
        const el = box('sg-dev-row', text('span', 'sg-dev-lb', row.label));
        // The tooltip says what the row does when the toy gives a hint; else it repeats the label.
        el.title = row.hint ? `${row.label}: ${row.hint}` : row.label;
        syncers.push(() => { el.toggleAttribute('data-disabled', !!handle.disabled); el.inert = !!handle.disabled; });
        if (row.type === 'slider') {
            const { min = 0, max = 1, step = 0.01 } = row;
            const input = h('input');
            Object.assign(input, { type: 'range', min, max, step });
            input.setAttribute('aria-label', row.label);
            // The value shows as many decimals as the step has.
            const dp = (String(step).split('.')[1] || '').length;
            const v = text('span', 'sg-dev-v', '');
            input.addEventListener('input', () => { handle.set(Number(input.value), true); sync(); });
            syncers.push(() => {
                input.value = String(handle.value);
                v.textContent = row.unit ? (Number(handle.value) * row.unit[0]).toFixed(row.unit[2]) + row.unit[1] : Number(handle.value).toFixed(dp);
                input.style.setProperty('--v', `${((Number(input.value) - min) / (max - min || 1)) * 100}%`);
            });
            el.append(input, v);
            markChanged(el, row, handle);
            if (row.auto) syncers.push(autoMode(el, row.label, row.auto));
            return el;
        }
        
        let ctl: HTMLElement | null = null;
        if (row.type === 'toggle')
            ctl = segPart([{ value: false, label: 'Off' }, { value: true, label: 'On' }], () => handle.value, v => handle.set(v, true));
        else if (row.type === 'choice')
            ctl = choiceRow(row.options, () => handle.value, v => handle.set(v, true));
        else if (row.type === 'button') {
            ctl = btn('sg-word', row.text ?? 'Go');
            ctl.addEventListener('click', () => row.onClick?.());
        }
        else if (row.type === 'link') {
            ctl = text('a', 'sg-btn sg-word', row.text ?? 'Open');
            (ctl as HTMLAnchorElement).href = row.href;
        }
        if (!ctl)
            return null;
        ctl.classList.add('sg-dev-wide');
        el.append(ctl);
        if (row.type !== 'button' && row.type !== 'link')
            markChanged(el, row, handle);
        return el;
    };
    // A new row group opens a labelled section.
    const addRows = (el: HTMLElement, rows?: SettingRow[]) => {
        let group: string | undefined;
        (rows || []).forEach(row => {
            const r = rowPart(row);
            if (!r)
                return;
            if (row.group && row.group !== group)
                el.append(text('div', 'sg-group', row.group));
            group = row.group;
            el.append(r);
        });
    };
    /* ---------- one draw: the notch, the bar, its sheets ---------- */
    const draw = () => {
        syncers = [];
        open = null;
        run++;
        layer.replaceChildren();
        setAcc(layer, toy.accent);
        // A sheet opens from its button; only one is open at a time.
        const sheets: Sheet[] = [];
        // A popover (Dev) lays no glass and leaves the stage live behind it.
        const sheetPart: SheetPart = (cls, title, anchor, pop = false) => {
            const el = h('div', `sg-sheet ${cls}`);
            el.hidden = true;
            const flash = h('i', 'sg-box sg-box--sheet');
            el.append(text('div', 'sg-sheet-hd', title), flash);
            const api: Sheet = {
                el, anchor, flash, pop,
                open(on: boolean) {
                    if (on && open && open !== api)
                        open.open(false);
                    // Focus that was in the sheet returns to its button; a key press opens into the sheet.
                    const inside = el.contains(document.activeElement), byKey = anchor.matches(':focus-visible');
                    el.hidden = !on;
                    if (!on && inside)
                        (byKeys ? anchor : stage).focus({ preventScroll: true });
                    if (on && byKey)
                        el.querySelector<HTMLElement>('button, a, input')?.focus({ preventScroll: true });
                    anchor.setAttribute('aria-expanded', String(on));
                    if (on)
                        open = api;
                    else if (open === api)
                        open = null;
                    land(api, on);
                },
            };
            anchor.setAttribute('aria-expanded', 'false');
            anchor.addEventListener('click', () => api.open(!!el.hidden));
            sheets.push(api);
            return api;
        };
        /* the bar's three groups: play, the main slider, the system */
        const play: (HTMLElement | null)[] = [];
        if (options.length && spec.choice && ui.choice) {
            const choiceSpec = spec.choice;
            const choiceHandle = ui.choice;
            // Four options or fewer show in a row; a narrow stage folds them into the list.
            const seg = options.length <= 4 ? segPart(options, () => choiceHandle.value, v => choiceHandle.set(v, true), 'sg-wide') : null;
            const pick = btn(seg ? 'sg-pick sg-narrow' : 'sg-pick', '', choiceSpec.label);
            // choice.ribbon opens the shared ribbon tray in place of the grid.
            if (choiceSpec.ribbon) {
                // onTrayPick takes the pick in place of the choice, with its tile; onTrayOpen hears open and close.
                const tray = ribbonPart('choice', pick, () => ({ title: choiceSpec.label || 'Pick', items: options, closeKey: choiceSpec.closeKey,
                    get: () => choiceHandle.value, onOpen: choiceSpec.onTrayOpen,
                    onPick: (v, tile) => { if (choiceSpec.onTrayPick)
                        choiceSpec.onTrayPick(v, tile);
                    else
                        choiceHandle.set(v, true); sync(); } }));
                syncers.push(() => { if (tray.isOpen)
                    tray.sync(); });
            }
            else {
                const sheet = sheetPart('sg-sheet--pick', choiceSpec.label || 'Pick', pick);
                sheet.el.append(gridPart(() => sheet.open(false)));
            }
            let last: ChoiceOption | undefined;
            syncers.push(() => {
                const o = cur();
                if (o !== last) {
                    last = o;
                    pick.innerHTML = optHTML(o) + CARET;
                }
                pick.toggleAttribute('data-disabled', !!choiceHandle.disabled);
                seg?.toggleAttribute('data-disabled', !!choiceHandle.disabled);
            });
            play.push(seg, pick);
        }
        // An afterSlider action leaves the play group.
        const tail: HTMLElement[] = [];
        actionParts(sheetPart).forEach((b, i) => (spec.actions![i].afterSlider ? tail : play).push(b));
        const slider = spec.slider && ui.slider ? rangePart(spec.slider.label, spec.slider, ui.slider) : null;
        const sys = [];
        if (!ui.soundButton.hidden) {
            const snd = btn('sg-ico sg-snd', SOUND_SVG, 'Sound');
            snd.addEventListener('click', () => sound.toggle());
            syncers.push(() => snd.setAttribute('aria-pressed', String(sound.on)));
            sys.push(snd);
        }
        // Settings: slider on narrow stage, toy rows, Reset, then Site choices.
        const settingsBtn = btn('sg-ico', SLIDERS, 'Settings');
        const sheet = sheetPart('sg-sheet--rows', 'Settings', settingsBtn);
        const rows = h('div', 'sg-rows');
        if (slider && spec.slider && ui.slider)
            rows.append(rangePart(spec.slider.label, spec.slider, ui.slider, 'sg-row sg-row--main'));
        addRows(rows, spec.settings);
        if (spec.reset) {
            const reset = btn('sg-word', `<span>${RESET}</span>`);
            reset.addEventListener('click', () => { spec.reset?.(); sync(); sheet.open(false); });
            rows.append(box('sg-row', reset));
        }
        const qualityRow = () => box('sg-row', text('span', '', 'Quality'), segPart([{ value: 'standard', label: 'Standard' }, { value: 'high', label: 'High' }], quality, setQuality));
        // A head that opens its rows. It starts shut.
        const fold = (glyph: string, name: string, own: HTMLElement[]) => {
            const head = btn('sg-dev-gh sg-group--access sg-group--perf', `${glyph}<span>${name}</span>${CARET}`);
            const open = (on: boolean) => { head.setAttribute('aria-expanded', String(on)); own.forEach(r => { r.hidden = !on; }); };
            open(false);
            head.addEventListener('click', () => open(head.getAttribute('aria-expanded') !== 'true'));
            rows.append(head, ...own);
        };
        const partsOf = (list: SettingRow[]) => { const holder = h('div', 'sg-perf'); addRows(holder, list); return [...holder.children] as HTMLElement[]; };
        // Advanced graphics: the switches of costly light, the same in every toy that has them.
        // Tom, 2026-12-27: 'ensure that RTX / GI / SSAO are separate settings under advanced graphics'.
        if (spec.graphics?.length)
            fold(LIGHT_GLYPH, 'Advanced graphics', partsOf(spec.graphics));
        // Performance: the toy's rows that trade looks for speed, and the site's Quality, under one collapsible head.
        // Tom, 2026-12-07: 'similar to the access options -- can we put a Performance expandable there too'.
        const perf = spec.performance?.length ? spec.performance : null;
        if (perf)
            fold(PERF_GLYPH, 'Performance', [...partsOf(perf), ...(spec.quality ? [qualityRow()] : [])]);
        // Site heads its Quality row; with no row under it, it stays out.
        if (spec.quality && !perf)
            rows.append(text('div', 'sg-group', 'Site'), qualityRow());
        // Access stands apart from Site, under the access figure (Tom, 2026-12-07).
        // It starts collapsed; its head opens it (Tom, 2026-12-07).
        // toys.json "a11y": full shows here, partial goes to Dev.
        const a11y = toy.a11y ?? 'none';
        const accParts = () => [
            box('sg-row', text('span', '', 'Access'), segPart([{ value: false, label: 'Off' }, { value: true, label: 'On' }], motionChosen, setAccess)),
            box('sg-row', text('span', '', 'Calm'), segPart([{ value: false, label: 'Off' }, { value: true, label: 'On' }], calm, setCalm)),
        ];
        if (a11y === 'full') {
            const accHead = btn('sg-dev-gh sg-group--access', `${ACCESS_GLYPH}<span>Accessibility</span>${CARET}`);
            const accRows = accParts();
            const accOpen = (on: boolean) => { accHead.setAttribute('aria-expanded', String(on)); accRows.forEach(r => { r.hidden = !on; }); };
            accOpen(false);
            accHead.addEventListener('click', () => accOpen(accHead.getAttribute('aria-expanded') !== 'true'));
            rows.append(accHead, ...accRows);
        }
        sheet.el.append(rows);
        sys.push(settingsBtn);
        // Dev rows show only with ?dev.
        // Dev is a popover at one side of the stage (Tom, 2026-11-23: the full sheet hid the toy).
        // A toy's toys.json nudges also open Dev, for the Show rows.
        const nudges = Array.isArray(toy.nudge) ? toy.nudge as import('./nudge.js').NudgeSpec[] : [];
        if ((spec.dev?.length || nudges.length || a11y === 'partial') && new URLSearchParams(location.search).has('dev')) {
            const dev = btn('sg-ico', DEV_SVG, 'Dev');
            const sheet = sheetPart('sg-dev', 'Dev', dev, true);
            const el = sheet.el;
            el.setAttribute('role', 'dialog');
            el.setAttribute('aria-label', 'Dev');
            // The side and the open group stay for the next load.
            const DOCK = 'stimming.devdock', GRP = `stimming.${id}.devgroup`;
            const store = (k: string, v: string | null) => { try {
                if (v == null)
                    localStorage.removeItem(k);
                else
                    localStorage.setItem(k, v);
            }
            catch { } };
            const stored = (k: string) => { try {
                return localStorage.getItem(k);
            }
            catch {
                return null;
            } };
            el.dataset.dock = stored(DOCK) === 'left' ? 'left' : 'right';
            const swap = btn('sg-ico sg-dev-dock', SWAP_SVG, 'Other side');
            swap.addEventListener('click', () => { el.dataset.dock = el.dataset.dock === 'left' ? 'right' : 'left'; store(DOCK, el.dataset.dock); });
            const close = btn('sg-ico', CLOSE_SVG, 'Close');
            close.addEventListener('click', () => sheet.open(false));
            el.querySelector<HTMLElement>('.sg-sheet-hd')!.append(swap, close);
            const body = h('div', 'sg-dev-body');
            el.append(body);
            // Rows group in order of their first row; rows with no group come first.
            /** @type {Map<string, HTMLElement[]>} */
            const groups: Map<string, HTMLElement[]> = new Map();
            const parts: Map<SettingRow, HTMLElement> = new Map();
            for (const row of spec.dev ?? []) {
                const r = devRowPart(row);
                if (!r)
                    continue;
                parts.set(row, r);
                const g = row.group || '';
                if (!groups.has(g))
                    groups.set(g, []);
                groups.get(g)?.push(r);
            }
            // Nudge: one Show row per line; a tap shows it now.
            if (nudges.length) {
                groups.set('Nudge', nudges.slice(0, 4).map((n, i) => {
                    const go = btn('sg-word', 'Show');
                    go.addEventListener('click', () => import('./nudge.js').then(m => m.nudgeShow(n)));
                    const r = box('sg-dev-row', text('span', 'sg-dev-lb', `${i + 1}. ${n.text}`), go);
                    r.title = n.input;
                    return r;
                }));
            }
            if (a11y === 'partial')
                groups.set('Accessibility', accParts());
            const named = [...groups.keys()].filter(Boolean);
            if (spec.devTree) {
                // The tree: system, module, section (docs/plans/dev-sheet-tree.md).
                // The slot keeps the tree's place above the last rows.
                const slot = h('div', 'sg-dev-tree');
                body.append(slot);
                const OPEN = `stimming.${id}.devopen`;
                import('./devtree.js').then(({ devTree, devFind }) => {
                    const tree = devTree([...parts.keys()]);
                    // One line is open at each level; the path holds their ids.
                    let path: string[] = [];
                    try { const p: unknown = JSON.parse(stored(OPEN) ?? '[]'); if (Array.isArray(p)) path = p.map(String); }
                    catch { }
                    const lines: [number, string, HTMLElement, HTMLElement][] = [];
                    // Each line's own rows and the rows of the lines under it.
                    const under: Map<HTMLElement, HTMLElement[]> = new Map();
                    const line = (depth: number, nid: string, name: string, count: number, inner: HTMLElement[]) => {
                        const head = btn('sg-dev-gh', `<span>${name}</span><small>${count}</small>${CARET}`);
                        const rows = box('sg-dev-rows', inner);
                        head.dataset.level = String(depth);
                        rows.id = `sg-dev-${id}-${lines.length}`;
                        head.setAttribute('aria-controls', rows.id);
                        head.addEventListener('click', () => {
                            path = path[depth] === nid ? path.slice(0, depth) : [...path.slice(0, depth), nid];
                            store(OPEN, JSON.stringify(path));
                            show();
                        });
                        lines.push([depth, nid, head, rows]);
                        return [head, rows];
                    };
                    type Node = (typeof tree.nodes)[number];
                    const flat = (n: Node): HTMLElement[] => [...n.rows.flatMap(r => parts.get(r) ?? []), ...n.children.flatMap(flat)];
                    const every = (n: Node): Node['rows'] => [...n.rows, ...n.children.flatMap(every)];
                    // Reset for one module: its changed rows go back at once, and the page stays.
                    const resetRow = (name: string, list: Node['rows']): HTMLElement[] => {
                        const own = list.filter(r => { const e = parts.get(r); return e && backs.has(e); }), els = own.map(r => parts.get(r)!);
                        if (!els.length)
                            return [];
                        const b = resetPart(() => {
                            els.forEach(e => backs.get(e)?.());
                            // A stored value would hold a row that the toy drives.
                            forgetRows(id, own);
                        });
                        b.setAttribute('aria-label', `Reset ${name}`);
                        const able = () => { b.disabled = !els.some(e => e.hasAttribute('data-changed')); };
                        syncers.push(able);
                        able();
                        const r = box('sg-dev-row sg-dev-reset', text('span', 'sg-dev-lb', name), b);
                        r.title = `${name}: back to its start values.`;
                        return [r];
                    };
                    const draw = (n: Node, depth: number): HTMLElement[] => {
                        // A system's own rows are its drivers', so their Reset names the drivers.
                        const drivers = [...new Set(n.rows.map(r => (r.group ?? '').split(': ')[0]))].join(', ');
                        const [head, rows] = line(depth, n.id, n.name, n.count, [
                            ...n.rows.flatMap(r => parts.get(r) ?? []), ...(n.kind === 'system' ? resetRow(drivers, n.rows) : []),
                            ...n.children.flatMap(c => draw(c, depth + 1)), ...(n.kind === 'module' ? resetRow(n.name, every(n)) : []),
                        ]);
                        under.set(head, flat(n));
                        return [head, rows];
                    };
                    // Only the deepest open line keeps the white box.
                    const show = () => lines.forEach(([depth, nid, head, rows]) => {
                        const on = path[depth] === nid;
                        head.setAttribute('aria-expanded', String(on));
                        head.classList.toggle('is-above', on && lines.some(([d, n]) => d === depth + 1 && path[d] === n));
                        // With Changed or a search on, every line stands open.
                        rows.hidden = !on && !slot.hasAttribute('data-only');
                    });
                    slot.append(...tree.loose.flatMap(r => parts.get(r) ?? []), ...tree.nodes.flatMap(n => draw(n, 0)),
                        // The shell's own groups follow the toy's tree.
                        ...['Nudge', 'Accessibility'].flatMap(g => groups.has(g) ? line(0, `shell/${g}`, g, groups.get(g)!.length, groups.get(g)!) : []));
                    show();
                    // Changed: the switch shows only the rows that left their start value.
                    const chg = btn('sg-word sg-dev-chg', 'Changed');
                    chg.setAttribute('aria-pressed', 'false');
                    chg.title = 'Changed: shows only the rows that differ from their start value.';
                    // Search: the rows whose label, module or section holds the text.
                    const find = Object.assign(h('input', 'sg-dev-find'), { type: 'search', placeholder: 'Search', autocomplete: 'off', spellcheck: false });
                    find.setAttribute('aria-label', 'Search the Dev rows');
                    const none = text('p', 'sg-dev-none', '');
                    none.setAttribute('role', 'status');
                    slot.before(none);
                    swap.before(find, chg);
                    const isChanged = (e: HTMLElement) => e.hasAttribute('data-changed');
                    const count = () => {
                        const all = [...parts.values()].filter(isChanged).length;
                        chg.textContent = `Changed ${all}`;
                        // The switch stays on with no row left, so it can go off.
                        chg.disabled = !all && !kept;
                        for (const [head, els] of under) {
                            const n = els.filter(isChanged).length;
                            head.querySelector('small')!.textContent = n ? `${els.length} · ${n} changed` : String(els.length);
                        }
                    };
                    // The rows that Changed and the search each let through; null is every row.
                    let kept: Set<HTMLElement> | null = null, found: Set<HTMLElement> | null = null;
                    const filter = () => {
                        const on = !!(kept || found), keep = (e: HTMLElement) => on && (!kept || kept.has(e)) && (!found || found.has(e));
                        slot.toggleAttribute('data-only', on);
                        for (const e of parts.values()) e.toggleAttribute('data-keep', keep(e));
                        for (const [head, els] of under) head.toggleAttribute('data-keep', els.some(keep));
                        none.textContent = found && ![...found].some(keep) ? 'No row found' : '';
                        show();
                        count();
                    };
                    chg.addEventListener('click', () => {
                        // The shown rows stay while the switch is on: a row set back does not jump away.
                        kept = kept ? null : new Set([...parts.values()].filter(isChanged));
                        chg.setAttribute('aria-pressed', String(!!kept));
                        chg.classList.toggle('is-on', !!kept);
                        filter();
                    });
                    find.addEventListener('input', () => {
                        const rows = devFind([...parts.keys()], find.value);
                        found = rows && new Set(rows.flatMap(r => parts.get(r) ?? []));
                        filter();
                    });
                    syncers.push(count);
                    count();
                });
            }
            else {
            body.append(...(groups.get('') || []));
            if (named.length === 1) {
                // One group needs no list: its name heads its rows.
                body.append(text('div', 'sg-group', named[0]), ...(groups.get(named[0]) ?? []));
            }
            else if (named.length) {
                // Many groups: one line each; a line opens its rows below it, one group at a time.
                let at = named.includes(stored(GRP) ?? '') ? stored(GRP) : null;
                const heads = named.map(g => {
                    const head = btn('sg-dev-gh', `<span>${g}</span><small>${(groups.get(g) ?? []).length}</small>${CARET}`);
                    const rows = box('sg-dev-rows', groups.get(g) ?? []);
                    rows.id = `sg-dev-${id}-${named.indexOf(g)}`;
                    head.setAttribute('aria-controls', rows.id);
                    head.addEventListener('click', () => { at = at === g ? null : g; store(GRP, at); show(); });
                    body.append(head, rows);
                    return [g, head, rows] as const;
                });
                const show = () => heads.forEach(([g, head, rows]) => { head.setAttribute('aria-expanded', String(g === at)); rows.hidden = g !== at; });
                show();
            }
            }
            // A row with id <module>.<key> belongs to a shared module. Its values make the toy's FX_PRESETS entry.
            if (spec.dev?.some(r => r.id.includes('.'))) {
                const fxText = async () => {
                    const [{ fxJson }, { DEV_ROWS }] = await Promise.all([import('./fx-presets.js'), import('./devrows.js')]);
                    const rows = spec.dev!.filter(r => r.fxExport === undefined).map(r => ({ id: r.id, value: ui.setting(r.id)?.value, step: (r as { step?: number }).step }));
                    const systems = spec.dev!.flatMap(r => r.fxExport ? [r.fxExport()] : []);
                    return fxJson(id, rows, Object.keys(DEV_ROWS), systems);
                };
                const flash = (b: HTMLElement, word: string, was: string) => { b.textContent = word; setTimeout(() => { b.textContent = was; }, 1200); };
                const copy = btn('sg-word', 'Copy FX');
                copy.addEventListener('click', async () => {
                    const t = await fxText();
                    try { await navigator.clipboard.writeText(t); flash(copy, 'Copied', 'Copy FX'); }
                    catch {
                        // No clipboard permission: select a hidden field and copy it.
                        const ta = Object.assign(h('textarea'), { value: t });
                        document.body.append(ta);
                        ta.select();
                        flash(copy, document.execCommand('copy') ? 'Copied' : 'Failed', 'Copy FX');
                        ta.remove();
                    }
                });
                const save = btn('sg-word', 'Save');
                save.addEventListener('click', async () => {
                    const a = Object.assign(h('a'), { href: URL.createObjectURL(new Blob([await fxText()], { type: 'application/json' })), download: `${id}-fx.json` });
                    a.click();
                    URL.revokeObjectURL(a.href);
                });
                const pair = box('sg-dev-wide', copy, save);
                pair.style.display = 'flex';
                pair.style.gap = '6px';
                body.append(box('sg-dev-row', text('span', 'sg-dev-lb', 'FX values'), pair));
            }
            // Every Dev sheet resets all its values (Tom, 2026-12-19). Settings stay.
            const tuned = (spec.dev ?? []).filter(r => r.type !== 'button' && r.type !== 'link');
            if (tuned.length) {
                const reset = resetPart(() => {
                    const forget = () => forgetRows(id, tuned);
                    forget();
                    // A toy can save a row again before the page leaves.
                    addEventListener('pagehide', forget);
                    location.reload();
                });
                const r = box('sg-dev-row', text('span', 'sg-dev-lb', 'All Dev values'), reset);
                r.title = 'All Dev values: back to the toy\'s own defaults. The page reloads.';
                body.append(r);
            }
            const exitDev = btn('sg-word', 'Exit dev');
            exitDev.classList.add('sg-dev-wide');
            exitDev.addEventListener('click', () => {
                const u = new URL(location.href);
                u.searchParams.delete('dev');
                u.hash = '';
                location.assign(u.href);
            });
            body.append(box('sg-dev-row', text('span', 'sg-dev-lb', 'Dev mode'), exitDev));
            sys.push(dev);
        }
        // (i) opens How to play: every gesture and every key. Keycaps show nowhere else.
        if (spec.help?.length || spec.keys?.length) {
            // How to play is a keycap with a question mark.
            const info = btn('sg-ico', HOW_SVG, 'How to play');
            const sheet = sheetPart('sg-sheet--rows sg-sheet--how', 'How to play', info);
            const how = h('div', 'sg-how');
            // One row: the drawing of the input, then what it does. The words name it for a screen reader.
            // Pointer and touch rows list first; the rows of keycaps alone follow, after a gap (Tom, 2026-12-08).
            const gestures: HTMLElement[] = [], keycaps: HTMLElement[] = [];
            const row = (word: string, verb: string, group?: string) => {
                const html = inputHTML(word, touch());
                const input = h('span', 'sg-input', html);
                input.setAttribute('role', 'img');
                input.setAttribute('aria-label', keyWord(word, touch()).toLowerCase());
                const el = box('sg-how-row', input, text('span', '', verb));
                // A toy may name the thing a row acts on; a bar style can group by it.
                if (group)
                    el.dataset.group = group;
                (html.includes('<svg') ? gestures : keycaps).push(el);
            };
            // A toy may give help rows: one instruction per row, as many as it needs.
            // Without them the key strip's entries and the action keys make the list.
            // A key row leaves on a touch screen; a touch-only gesture shows there alone.
            const fits = (word: string) => (touch() ? onTouch(word) : !/^(pinch|tap|double-tap|long-press|two-finger|three-finger|swipe)\b/i.test(word));
            (spec.help || spec.keys || []).forEach(([word, verb, group]) => { if (fits(word))
                row(word, verb, group); });
            if (!touch() && !spec.help) {
                // An action's label may hold an icon; the row shows its words. No key shows twice.
                const listed = new Set((spec.keys || []).map(([word]) => String(word).toLowerCase()));
                (spec.actions || []).forEach(a => { if (a.key && !listed.has(String(a.key).toLowerCase()))
                    row(String(a.key), actLabel(a).replace(/<[^>]+>/g, '').trim().toLowerCase()); });
                options.forEach(o => { if (o.key)
                    row(String(o.key), String(o.label).toLowerCase()); });
            }
            // The gap spans the grid, so the keycaps start on a new line.
            const gap = gestures.length && keycaps.length ? h('span', 'sg-how-gap') : null;
            gap?.setAttribute('aria-hidden', 'true');
            how.append(...gestures, ...(gap ? [gap] : []), ...keycaps);
            sheet.el.append(how);
            // Two taps (Tom, 2026-11-30): the first opens on the toy's help quip, the second lands the controls, the third closes.
            // The help quip is the toy's `helpQuip` in toys.json; a toy with none opens on its controls.
            const quip = text('p', 'sg-quip', '');
            sheet.el.insertBefore(quip, how);
            const pips = h('span', 'sg-pips', '<i></i><i></i>');
            pips.setAttribute('aria-hidden', 'true');
            sheet.el.querySelector<HTMLElement>('.sg-sheet-hd')?.append(pips);
            info.addEventListener('click', e => {
                if (sheet.el.hidden) {
                    quip.textContent = toy.helpQuip || '';
                    sheet.el.dataset.step = quip.textContent ? '1' : '2';
                    sheet.el.toggleAttribute('data-two', !!quip.textContent);
                    return;
                }
                if (sheet.el.dataset.step !== '1')
                    return;
                // The sheet's own click would close it; this tap turns the page instead.
                e.stopImmediatePropagation();
                sheet.el.dataset.step = '2';
                land(sheet, true);
            }, { capture: true });
            sys.push(info);
        }
        // About takes the visitor down to the annex under the stage (Tom, 2026-11-28).
        // Drag, wheel and scroll toys catch the scroll, so the bar shows the way in.
        // Every page with an about section has the annex (shared/annex.js).
        const annex = /** @type {HTMLElement | null} */ document.querySelector<HTMLElement>('section.about') as HTMLElement | null;
        const hasAnnex = !!annex;
        const toAnnex = () => {
            annex?.scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth', block: 'start' });
            // Focus lands on the annex heading, so a reader starts there.
            const head = /** @type {HTMLElement | null} */ annex?.querySelector<HTMLElement>('h1, h2') as HTMLElement | null;
            if (head) {
                head.tabIndex = -1;
                head.focus({ preventScroll: true });
            }
        };
        const aboutPart = (cls: string, html: string, label = '') => {
            const b = btn(`sg-about ${cls}`.trim(), html, label);
            b.addEventListener('click', toAnnex);
            return b;
        };
        // The way back at the stage's top (shared/wayback.js; Tom, 2026-11-30).
        // Musings is the annex under the stage; a toy with no annex shows only the menu link.
        // Musings takes the About key's hook, so the annex walks down at the same pace.
        const notch = wayBack({ parts: [
                { text: '< MAIN MENU', href: core.home, label: `${toy.name}. Back to the main menu` },
                ...(hasAnnex ? [{ text: 'MUSINGS ↓', label: `Musings: about ${toy.name}, below the stage`, cls: 'sg-about', onClick: toAnnex }] : []),
            ] });
        // About is a book in a filled keycap, in its own group at the bar's end (Tom, 2026-11-30).
        // Hidden for now: the way back's glyph covers the annex (Tom, 2026-11-30). True brings the book back.
        const SHOW_ABOUT = false;
        const about = hasAnnex && SHOW_ABOUT ? aboutPart('sg-ico', BOOK_SVG, 'About') : null;
        // The order of the main controls (Tom, 2026-11-30): How to play, Settings, Dev, Sound.
        const RANK = ['How to play', 'Settings', 'Dev', 'Sound'];
        sys.sort((a, b) => RANK.indexOf(a.getAttribute('aria-label') ?? '') - RANK.indexOf(b.getAttribute('aria-label') ?? ''));
        const grp = (cls: string, kids: (HTMLElement | null)[]) => { const k = kids.filter(Boolean); return k.length ? box(`sg-grp ${cls}`.trim(), k) : null; };
        const flash = h('i', 'sg-box');
        const bar = box('sg-bar', grp('', play), grp('sg-main', [slider]), grp('', tail), grp('sg-sys', sys), grp('sg-read', [about]), flash);
        // Clone bar icon shapes into a dark casing layer matching bar text stroke.
        const caseBarIcons = (root: HTMLElement) => {
            root.querySelectorAll<SVGSVGElement>(':scope > .sg-grp:not(.sg-read) .sg-btn svg:not(.sg-art)').forEach(svg => {
                if (svg.querySelector('.sg-case'))
                    return;
                const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
                g.setAttribute('class', 'sg-case');
                g.setAttribute('aria-hidden', 'true');
                for (const child of [...svg.children])
                    g.append(child.cloneNode(true));
                svg.prepend(g);
            });
        };
        caseBarIcons(bar);
        const glass = h('div', 'sg-glass');
        layer.append(notch, glass, bar, ...sheets.map(s => s.el));
        /* ---------- the bar's beats ---------- */
        let shown = false, idleTimer = 0;
        // One frame of the bar: its box, its size and whether it shows.
        const set = ({ split = 50, sx = 1, sy = 1, off = false }) => {
            flash.style.setProperty('--sg-split', `${split}%`);
            // While the box is on, the ink turns white, so the blend gives clean dark.
            bar.classList.toggle('is-boxed', split < 50);
            bar.style.transform = sx === 1 && sy === 1 ? '' : `scale(${sx}, ${sy})`;
            bar.toggleAttribute('data-off', off);
            // The way back leaves and returns with the bar (Tom, 2026-11-30).
            notch.toggleAttribute('data-off', off);
            // The glyph takes the same beat in its own box.
             (notch as unknown as HTMLElement & { beat(split: number, sx: number, sy: number): void }).beat(split, sx, sy);
            notch.inert = off;
            bar.inert = off;
        };
        // A newer sequence stops the one in flight.
        const seq = async (list: [Beat, number?][]) => {
            const me = ++run;
            for (const [frame, hold = 1] of list) {
                if (me !== run)
                    return false;
                set(frame);
                await fr(hold);
            }
            return me === run;
        };
        // The first arrival is the intro's beat: the flash fills, snaps to size, holds, then parts.
        const arrive = async (first: boolean) => {
            shown = true;
            if (!RM.matches) {
                const landing: [Beat, number?][] = first
                    ? [[{ split: 0, sx: 1.3, sy: 1.3 }, 2], [{ split: 0, sx: 0.95, sy: 0.95 }], [{ split: 0, sx: 1.03, sy: 1.03 }], [{ split: 0 }, 3]]
                    : [[{ split: 0, sy: 0.08 }], [{ split: 0 }]];
                if (!await seq([...landing, [{ split: 14 }], [{ split: 32 }]]))
                    return;
            }
            set({});
            arm();
        };
        // The exit is the intro's wipe: the box drops to a line, then the line closes.
        const leave = async () => {
            shown = false;
            if (RM.matches || await seq([[{ split: 0, sy: 0.3 }], [{ split: 0, sy: 0.08 }], [{ split: 0, sx: 0.4, sy: 0.08 }]]))
                set({ off: true });
        };
        // The bar stays while you play. It leaves after 8 s with no input.
        // It never leaves under the pointer, under focus, or with a sheet or tray open.
        // A mouse click also leaves focus on a button; only keyboard focus counts.
        const busy = () => !!open || !!layer.querySelector('.sgt-tray:not([hidden])') || bar.matches(':hover') || notch.matches(':hover') || !!layer.querySelector<HTMLElement>(':focus-visible');
        const arm = () => {
            clearTimeout(idleTimer);
            idleTimer = setTimeout(() => { if (busy())
                return arm(); if (shown)
                leave(); }, 8000);
        };
        // Input counts only once the bar has landed: the intro owns the screen before that.
        let landed = false;
        poke = () => { if (!landed)
            return; if (!shown)
            arrive(false);
        else
            arm(); };
        stop = () => clearTimeout(idleTimer);
        // A sheet is one object: its box lands from the bar up and parts over its rows.
        // It grows from its own button; on the way out it drops to a line.
        /** @type {ResizeObserver | null} */
        let glassFit: ResizeObserver | null = null;
        const land = async (api: Sheet, on: boolean) => {
            const el = api.el;
            const me = el._run = (el._run || 0) + 1;
            const frame = (split: number, sy: number) => {
                api.flash.style.setProperty('--sg-split', `${split}%`);
                el.classList.toggle('is-boxed', split < 50);
                el.style.transform = sy === 1 ? '' : `scaleY(${sy})`;
            };
            el.classList.remove('is-closing');
            // A popover grows from its own edge, as its style sets.
            glass.toggleAttribute('data-on', on && !api.pop);
            if (on && !api.pop) {
                el.scrollTop = 0;
                // The glass follows the open sheet's height, so a sheet that changes its rows keeps its blur fitted.
                const fitGlass = () => { if (open === api)
                    glass.style.height = `${el.offsetHeight + bar.offsetHeight + 130}px`; };
                fitGlass();
                glassFit?.disconnect();
                glassFit = new ResizeObserver(fitGlass);
                glassFit.observe(el);
                const a = api.anchor.getBoundingClientRect(), b = el.getBoundingClientRect();
                el.style.transformOrigin = `${Math.round(a.left + a.width / 2 - b.left)}px 100%`;
            }
            if (on) {
                if (!RM.matches)
                    for (const [split, sy] of [[0, 0.06], [0, 1], [0, 1], [16, 1], [34, 1]]) {
                        if (me !== el._run)
                            return;
                        frame(split, sy);
                        await fr();
                    }
                if (me === el._run)
                    frame(50, 1);
                return;
            }
            arm();
            if (RM.matches)
                return;
            el.classList.add('is-closing');
            for (const [split, sy] of [[0, 0.4], [0, 0.06]]) {
                if (me !== el._run)
                    return;
                frame(split, sy);
                await fr();
            }
            if (me === el._run) {
                el.classList.remove('is-closing');
                frame(50, 1);
            }
        };
        glass.addEventListener('pointerdown', () => open?.open(false));
        // Feedback belongs to the press: the white box lands oversize on pointer down.
        // It holds at size while the pointer is down and parts on release.
        // A key press shows no box: its result is there at once.
        let held: HTMLElement | null = null;
        release = () => { if (!held)
            return; held.classList.remove('is-cut'); held.style.removeProperty('--sg-k'); held = null; };
        const press = async (e: PointerEvent) => {
            const b = (e.target as Element).closest<HTMLElement>('.sg-btn');
            if (!b || e.button > 0 || b.matches('[aria-pressed="true"]:not(.sg-snd)'))
                return;
            release();
            held = b;
            b.classList.add('is-cut');
            if (RM.matches)
                return;
            b.style.setProperty('--sg-k', '1.25');
            await fr();
            if (held === b)
                b.style.removeProperty('--sg-k');
        };
        [bar, ...sheets.map(s => s.el)].forEach(el => el.addEventListener('pointerdown', press));
        // A mouse or touch press on the bar hands focus back to the stage, so the toy's keys act.
        // A press that opens a sheet keeps focus.
        bar.addEventListener('click', e => { if (!byKeys && (!open || open.pop) && (e.target as Element).closest<HTMLElement>('.sg-btn:not(.sg-about)'))
            stage.focus({ preventScroll: true }); });
        // An icon button names itself: after a pause on the first, at once on its neighbours.
        const tip = text('span', 'sg-tip', '');
        tip.hidden = true;
        layer.append(tip);
        let tipTimer = 0, tipAt = -1e9;
        const showTip = (b: HTMLElement) => {
            tip.textContent = b.getAttribute('aria-label') || '';
            const r = b.getBoundingClientRect(), l = layer.getBoundingClientRect();
            tip.style.left = `${Math.round(r.left + r.width / 2 - l.left)}px`;
            tip.hidden = false;
        };
        const hideTip = () => { clearTimeout(tipTimer); if (!tip.hidden)
            tipAt = performance.now(); tip.hidden = true; };
        bar.querySelectorAll<HTMLElement>('.sg-ico').forEach(b => {
            b.addEventListener('pointerenter', e => {
                if (e.pointerType !== 'mouse')
                    return;
                clearTimeout(tipTimer);
                if (performance.now() - tipAt < 400)
                    showTip(b);
                else
                    tipTimer = setTimeout(() => showTip(b), 450);
            });
            b.addEventListener('pointerleave', hideTip);
            b.addEventListener('pointerdown', hideTip);
            b.addEventListener('focus', () => { if (b.matches(':focus-visible'))
                showTip(b); });
            b.addEventListener('blur', hideTip);
        });
        // The sheets stand on the bar, however many rows it takes; a bar on two rows drops its slashes.
        relayout = () => {
            bar.classList.remove('is-wrapped');
            // One shown part gives the row height: a group may wrap by itself.
            // A narrow stage hides the row of options, so the first button can measure 0.
            const row = /** @type {HTMLElement[]} */ ([...bar.querySelectorAll<HTMLElement>('.sg-btn')] as HTMLElement[]).find(b => b.offsetHeight)?.offsetHeight || bar.offsetHeight;
            bar.classList.toggle('is-wrapped', bar.offsetHeight > 1.5 * row);
            layer.style.setProperty('--barh', `${bar.offsetHeight}px`);
            // A toy that keeps its picture clear of the bar reads ui.cover() again.
            frame.dispatchEvent(new Event('stim:bar'));
        };
        relayout();
        sync();
        // The name rail stands over the bar (stimming-bifv).
        import('./signal-row2.js').then(m => m.row2(layer, bar, spec));
        // The doors: trays as one tray, group doors, sheet columns (stimming-gvm4).
        import('./signal-doors.js').then(m => { m.doorsBar(layer, bar); relayout(); });
        // A new label after a pick can change the bar's width, so the bar measures itself again.
        barRO?.disconnect();
        barRO = new ResizeObserver(() => relayout());
        barRO.observe(bar);
        // A toy that failed before this draw keeps only the way back.
        layer.toggleAttribute('data-bare', core.bare);
        set({ off: true });
        // The bar lands when the intro has gone, on the intro's own beat.
        const first = () => { landed = true; arrive(true); };
        if (!document.querySelector<HTMLElement>('.intro'))
            first();
        else {
            const go = () => { mo.disconnect(); clearTimeout(cap); first(); };
            const me = run;
            const mo = new MutationObserver(() => { if (me !== run)
                mo.disconnect();
            else if (!document.querySelector<HTMLElement>('.intro'))
                go(); });
            mo.observe(document.body, { childList: true, subtree: true });
            const cap = setTimeout(() => { if (me === run)
                go(); }, 12000);
        }
    };
    /* ---------- wiring that outlives a draw ---------- */
    let poke = () => { }, stop = () => { }, release = () => { }, relayout = () => { };
    /** @type {ResizeObserver | null} */
    let barRO: ResizeObserver | null = null;
    // The last input: a key, or the pointer.
    let byKeys = false;
    addEventListener('keydown', () => { byKeys = true; }, true);
    addEventListener('pointerdown', () => { byKeys = false; }, true);
    // Any input brings the bar back and starts the 8 s again.
    for (const t of ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel'])
        addEventListener(t, () => poke(), { passive: true, capture: true });
    for (const t of ['pointerup', 'pointercancel', 'blur'])
        addEventListener(t, () => release(), true);
    // Play on the stage closes a sheet; a popover stays open while you play.
    stage.addEventListener('pointerdown', () => { if (!open?.pop)
        open?.open(false); });
    // While a sheet is open a key is the sheet's: the toy's own keys wait.
    // Escape closes the sheet and does nothing else. A control's own key action still runs.
    // A popover takes keys only while focus is in it; Escape still closes it.
    addEventListener('keydown', e => {
        if (!open)
            return;
        if (open.pop && e.key !== 'Escape' && !open.el.contains(document.activeElement))
            return;
        if (e.key === 'Escape') {
            e.preventDefault();
            // In a search field with text, Escape clears the text first.
            const at = document.activeElement;
            if (at instanceof HTMLInputElement && at.type === 'search' && at.value) {
                at.value = '';
                at.dispatchEvent(new Event('input'));
            }
            else
                open.open(false);
        }
        e.stopPropagation();
    }, true);
    new ResizeObserver(() => relayout()).observe(frame);
    document.fonts?.ready.then(() => relayout());
    // The core tells the bar when a key, a stored value or the toy sets a control.
    // So no timer polls an idle page.
    core.onChange(() => { sync(); layer.toggleAttribute('data-bare', core.bare); });
    sound.onChange(() => sync());
    onCalm(() => sync());
    // toys.json gives the name, the accent and the emblem.
    Promise.resolve(globalThis.__stimToys).catch(() => null).then(toys => {
        if (toys?.[id])
            toy = toys[id];
        // The toy's nudges run once the bar knows them.
        if (Array.isArray(toy.nudge) && toy.nudge.length)
            import('./nudge.js').then(m => m.nudgeToy(toy.nudge as import('./nudge.js').NudgeSpec[])).catch(err => console.error(err));
        stop();
        draw();
    }).catch(err => console.error(err));
}
