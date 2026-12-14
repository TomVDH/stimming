// Nudge: one quiet hint line that a toy shows once per visitor.
// It waits for the intro, shows one line at a time, then fades.
// It sets timers and listeners only: it does no per-frame work.
// Rules: DESIGN.md, Nudge. Bean: stimming-fbak.
import { keyboardSvg } from './glyphs.js';
import { inputHTML } from './signal.js';
import { onTouch } from './stim.js';

export type NudgeWhen = 'start' | 'idle' | 'event';
export interface NudgeOptions {
    /** A glyph name ('keys') or an SVG string; none shows text only. */
    glyph?: string | null;
    /** start: after the intro. idle: after quiet. event: on show(). */
    when?: NudgeWhen;
    /** Idle: ms of quiet first. Start: ms after the intro. */
    idleMs?: number;
    /** ms the line stays before it fades. */
    holdMs?: number;
    /** true: once per visitor. false: once per page load. */
    once?: boolean;
    /** Events that mark the nudge as learnt, so it never shows. */
    learnt?: string[];
    /** A learnt event counts only when this returns true. */
    learn?: (e: Event) => boolean;
}
export interface Nudge {
    /** Shows the line now, if it has not shown. */
    show(): void;
    /** Fades the line out. */
    hide(): void;
    /** Marks the nudge as learnt: it never shows. */
    done(): void;
    /** Settles when the nudge has shown and gone, or never will show. */
    ended: Promise<void>;
}
/** One toys.json nudge: the input word and the line. */
export interface NudgeSpec {
    /** A How to play word, such as 'drag', 'space', 'shift + drag' or 'azerty'. */
    input: string;
    text: string;
    when?: NudgeWhen;
}

// The defaults, also the Dev rows' starting values.
export const NUDGE = { idleMs: 6000, holdMs: 4500, startMs: 800 };
// A toy carries at most four nudges.
export const NUDGE_MAX = 4;
// These words draw the whole keyboard, as the desk does.
const KEYBOARD = /^(keys|keyboard|azerty|type|a-z)$/i;
const COARSE = matchMedia('(pointer: coarse)');
/** The glyph for an input word: the keyboard, or How to play keycaps and drawings. */
export function glyphHTML(input: string | null | undefined) {
    const w = (input || '').trim();
    if (!w)
        return '';
    if (w.startsWith('<'))
        return w;
    if (KEYBOARD.test(w))
        return keyboardSvg('', 'nudge-g');
    return `<span class="sg-input" aria-hidden="true">${inputHTML(w, COARSE.matches)}</span>`;
}
// Input that resets the idle timer and clears a shown line.
const INPUT = ['pointerdown', 'keydown', 'wheel'];
const FADE = 450;

// The toy's folder name, read from the page address, as the intro does.
function toyId() {
    const parts = location.pathname.split('/').filter(Boolean);
    if (parts.length && parts[parts.length - 1].endsWith('.html'))
        parts.pop();
    return parts[parts.length - 1] || 'menu';
}
const key = (id: string) => `stimming.nudge.${toyId()}.${id}`;
// Dev mode ignores the stored mark: the nudge shows on every load.
const dev = () => new URLSearchParams(location.search).has('dev');
function seen(id: string) {
    if (dev())
        return false;
    try { return localStorage.getItem(key(id)) === '1'; } catch { return false; }
}
function mark(id: string) {
    try { localStorage.setItem(key(id), '1'); } catch { /* private mode keeps no mark */ }
}
// motion.js wraps matchMedia, so the visitor's own choice counts here too.
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// The sheets load once, the first time a toy asks for a nudge.
let styled = false;
function style() {
    if (styled)
        return;
    styled = true;
    for (const name of ['type.css', 'nudge.css']) {
        const href = new URL(name, import.meta.url).href;
        if ([...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].some(l => l.href === href))
            continue;
        document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
    }
}

// The intro is clear when its root leaves the page.
let cleared: Promise<void> | null = null;
function introClear() {
    return (cleared ||= new Promise<void>(done => {
        const root = document.querySelector('.intro');
        if (!root)
            return done();
        const watch = new MutationObserver(() => {
            if (root.isConnected)
                return;
            watch.disconnect();
            done();
        });
        watch.observe(document.body, { childList: true, subtree: true });
    }));
}

// One line at a time: a later nudge waits its turn.
let busy: Promise<void> = Promise.resolve();

// The bar's stage holds the line, above the bar.
function host() {
    return document.querySelector('.sg-bar')?.parentElement || document.body;
}

/** Makes one nudge. It shows at most once. */
export function nudge(id: string, text: string, opts: NudgeOptions = {}): Nudge {
    const { glyph = null, when = 'start', once = true, learnt = [], learn = () => true } = opts;
    const idleMs = opts.idleMs ?? (when === 'start' ? NUDGE.startMs : NUDGE.idleMs);
    const holdMs = opts.holdMs ?? NUDGE.holdMs;
    let state: 'wait' | 'on' | 'gone' = seen(id) ? 'gone' : 'wait';
    let el: HTMLElement | null = null, timer = 0, armed = false;
    let end = () => { };
    const ended = new Promise<void>(r => { end = r; });
    if (state === 'gone')
        end();

    const off = () => {
        clearTimeout(timer);
        INPUT.forEach(t => removeEventListener(t, onInput, true));
        learnt.forEach(t => removeEventListener(t, onLearnt, true));
    };
    const hide = () => {
        if (state !== 'on' || !el)
            return;
        state = 'gone';
        off();
        const line = el;
        line.classList.remove('is-on');
        setTimeout(() => { line.remove(); end(); }, still() ? 0 : FADE);
    };
    const show = () => {
        if (state !== 'wait')
            return;
        state = 'on';
        clearTimeout(timer);
        if (once)
            mark(id);
        busy = busy.then(() => new Promise<void>(free => {
            style();
            // The live region joins the page first, so readers announce the words.
            el = Object.assign(document.createElement('p'), { className: 'stim-nudge tx tx-hint' });
            el.setAttribute('role', 'status');
            el.setAttribute('aria-live', 'polite');
            if (still())
                el.classList.add('is-still');
            host().append(el);
            const line = el;
            requestAnimationFrame(() => {
                line.innerHTML = glyphHTML(glyph);
                line.append(Object.assign(document.createElement('span'), { textContent: text }));
                line.classList.add('is-on');
            });
            timer = window.setTimeout(hide, holdMs);
            // The next nudge waits until this line has gone.
            const gone = new MutationObserver(() => {
                if (line.isConnected)
                    return;
                gone.disconnect();
                free();
            });
            gone.observe(line.parentElement || document.body, { childList: true });
        }));
    };
    const done = () => {
        if (state === 'on')
            return hide();
        state = 'gone';
        off();
        mark(id);
        end();
    };
    // Input restarts the idle wait and clears a shown line.
    function onInput(e: Event) {
        if (state === 'on' && e.isTrusted)
            return hide();
        if (state === 'wait' && armed && when === 'idle') {
            clearTimeout(timer);
            timer = window.setTimeout(show, idleMs);
        }
    }
    function onLearnt(e: Event) {
        if (e.isTrusted && learn(e))
            done();
    }

    if (state === 'wait') {
        learnt.forEach(t => addEventListener(t, onLearnt, true));
        INPUT.forEach(t => addEventListener(t, onInput, { capture: true, passive: true }));
        introClear().then(() => {
            if (state !== 'wait')
                return;
            armed = true;
            if (when !== 'event')
                timer = window.setTimeout(show, idleMs);
        });
    }
    return { show, hide, done, ended };
}

// A pointer on the bar or a sheet is not play.
const onToy = (e: Event) => !(e.target instanceof Element && e.target.closest('.sg-bar, .sg-sheet'));
const MOD = /^(shift|ctrl|control|alt|cmd|command|option|opt)\s*\+\s*/;
const HELD: Record<string, 'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey'> = { shift: 'shiftKey', ctrl: 'ctrlKey', control: 'ctrlKey', alt: 'altKey', option: 'altKey', opt: 'altKey', cmd: 'metaKey', command: 'metaKey' };
/** The events that show a visitor knows an input, and their test. */
function learntBy(input: string): Pick<NudgeOptions, 'learnt' | 'learn'> {
    const w = input.toLowerCase().trim();
    const m = w.match(MOD)?.[1];
    const flag = m ? HELD[m] : null;
    const held = (e: Event) => !flag || (e as MouseEvent)[flag];
    const g = w.replace(MOD, '');
    const key = (test: (k: string) => boolean) => ({ learnt: ['keydown'], learn: (e: Event) => { const k = e as KeyboardEvent; return !k.ctrlKey && !k.metaKey && test(k.key); } });
    if (KEYBOARD.test(g))
        return key(k => k.length === 1);
    if (/^(arrows|arrow keys|cursor keys)$/.test(g) || /^[←→↑↓ ]+$/.test(g))
        return key(k => k.startsWith('Arrow'));
    if (/^(space|spacebar)$/.test(g))
        return key(k => k === ' ');
    if (/^(drag|swipe|hold \+ drag|right-drag|two-finger|touch-drag)/.test(g))
        return { learnt: ['pointermove'], learn: e => onToy(e) && (e as PointerEvent).buttons > 0 && held(e) };
    if (/^(move|hover|circle)/.test(g))
        return { learnt: ['pointermove'], learn: e => onToy(e) && held(e) };
    if (/^(scroll|pinch|wheel)/.test(g))
        return { learnt: ['wheel'], learn: e => onToy(e) && held(e) };
    if (/^release/.test(g))
        return { learnt: ['pointerup'], learn: e => onToy(e) && held(e) };
    if (/^right-click/.test(g))
        return { learnt: ['pointerdown'], learn: e => onToy(e) && (e as PointerEvent).button === 2 };
    if (onTouch(g))
        return { learnt: ['pointerdown'], learn: e => onToy(e) && held(e) };
    // Any other word is one or more keys.
    const keys = g.split(/[\s/+]+/).filter(Boolean);
    return key(k => keys.includes(k.toLowerCase()));
}
// A key nudge leaves on a touch screen: there is no keyboard to press.
const fits = (input: string) => !COARSE.matches || onTouch(input.replace(MOD, ''));

/** Runs a toy's toys.json nudges in turn: the next arms when one has gone. */
export async function nudgeToy(specs: NudgeSpec[] | null | undefined) {
    const list = (specs || []).slice(0, NUDGE_MAX);
    for (const [i, s] of list.entries()) {
        if (!s?.text || !fits(s.input || ''))
            continue;
        await nudge(`n${i + 1}`, s.text, { glyph: s.input, when: s.when ?? 'idle', ...learntBy(s.input || '') }).ended;
    }
}

/** Dev: shows one nudge now, past the stored mark and the wait. */
export function nudgeShow(s: NudgeSpec) {
    nudge(`dev-${Date.now()}`, s.text, { glyph: s.input, when: 'event', once: false }).show();
}
