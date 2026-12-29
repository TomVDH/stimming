// Nudge: one quiet hint line that a toy shows once per visitor.
// It waits for the intro, shows one line at a time, in the bar's flash beats.
// It sets timers and listeners only: it does no per-frame work.
// Rules: DESIGN.md, Nudge. Bean: stimming-fbak.
import { keyboardSvg, NUDGE_ICONS, nudgeIconSvg } from './glyphs.js';
export { NUDGE_ICONS };
import { inputHTML } from './signal.js';
import { onTouch } from './stim.js';
import { UI_STEP } from './ui-motion.js';

export type NudgeWhen = 'start' | 'idle' | 'event';
export type NudgeBox = 'flash' | 'hold' | 'fade';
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
    /** flash: the box parts. hold: it stays. fade: no box, no beats. */
    box?: NudgeBox;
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
/** One toys.json nudge: the input word or an icon, and the line. */
export interface NudgeSpec {
    /** A How to play word ('drag', 'shift + drag', 'azerty') or an icon name (NUDGE_ICONS). */
    input: string;
    text: string;
    when?: NudgeWhen;
    box?: NudgeBox;
}

// The defaults, also the Dev rows' starting values.
export const NUDGE = { idleMs: 6000, holdMs: 4500, startMs: 800 };
// A toy carries at most four nudges.
export const NUDGE_MAX = 4;
// Matches the soft line's fade in nudge.css.
const SOFT_MS = 900;
// These words draw the whole keyboard, as the desk does.
const KEYBOARD = /^(keys|keyboard|azerty|type|a-z)$/i;
const COARSE = matchMedia('(pointer: coarse)');
const isIcon = (w: string) => Object.hasOwn(NUDGE_ICONS, w.trim().toLowerCase());
/** The glyph for an input word: the keyboard, or How to play keycaps and drawings. */
export function glyphHTML(input: string | null | undefined) {
    const w = (input || '').trim();
    if (!w)
        return '';
    if (w.startsWith('<'))
        return w;
    if (KEYBOARD.test(w))
        return keyboardSvg('', 'nudge-g');
    if (isIcon(w))
        return nudgeIconSvg(w);
    return `<span class="sg-input" aria-hidden="true">${inputHTML(w, COARSE.matches)}</span>`;
}
// Input that resets the idle timer and clears a shown line.
const INPUT = ['pointerdown', 'keydown', 'wheel'];
// The line moves in the bar's film frames.
const fr = (n = 1) => new Promise(r => setTimeout(r, n * UI_STEP));
interface Beat { split?: number; sx?: number; sy?: number; }
// Arrival is the bar's first beat: the flash fills, snaps to size, holds, then parts.
const ARRIVE: [Beat, number?][] = [[{ split: 0, sx: 1.3, sy: 1.3 }, 2], [{ split: 0, sx: 0.95, sy: 0.95 }], [{ split: 0, sx: 1.03, sy: 1.03 }], [{ split: 0 }, 3], [{ split: 14 }], [{ split: 32 }], [{}]];
// The exit is the bar's wipe: the box drops to a line, then the line closes.
// A held box flashes in the same way, then stays shut behind the words.
const ARRIVE_HOLD: [Beat, number?][] = [[{ split: 0, sx: 1.3, sy: 1.3 }, 2], [{ split: 0, sx: 0.95, sy: 0.95 }], [{ split: 0, sx: 1.03, sy: 1.03 }], [{ split: 0 }]];
const LEAVE: [Beat, number?][] = [[{ split: 0, sy: 0.3 }], [{ split: 0, sy: 0.08 }], [{ split: 0, sx: 0.4, sy: 0.08 }]];
// Relative luminance of an sRGB colour, 0 to 255 per channel.
const lum = (r: number, g: number, b: number) => {
    const c = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
};
// Above this luminance black text has more contrast than white.
export const NUDGE_LIGHT = 0.179;
// The page colour at a point: the first element with a solid background.
function pageLum(x: number, y: number) {
    for (const el of document.elementsFromPoint(x, y)) {
        const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
        if (m && (m[3] === undefined || Number(m[3]) > 0.5))
            return lum(+m[0], +m[1], +m[2]);
    }
    const m = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g);
    return m && (m[3] === undefined || Number(m[3]) > 0) ? lum(+m[0], +m[1], +m[2]) : 0;
}
// The topmost visible canvas under a point, or null.
function canvasAt(x: number, y: number) {
    const all = [...document.querySelectorAll('canvas')].filter(c => {
        const r = c.getBoundingClientRect();
        return r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && getComputedStyle(c).visibility !== 'hidden';
    });
    return all.pop() || null;
}
// One canvas pixel as RGBA, or null when the canvas cannot be read.
function pixel(c: HTMLCanvasElement, x: number, y: number): Uint8Array | Uint8ClampedArray | null {
    const r = c.getBoundingClientRect();
    const px = Math.floor((x - r.left) * c.width / r.width), py = Math.floor((y - r.top) * c.height / r.height);
    try {
        const ctx = c.getContext('2d');
        if (ctx)
            return ctx.getImageData(px, py, 1, 1).data;
        const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
        if (!gl)
            return null;
        // The read takes the screen buffer, then gives the toy its own back.
        const was = gl.getParameter(gl.FRAMEBUFFER_BINDING);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        const out = new Uint8Array(4);
        gl.readPixels(px, c.height - 1 - py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out);
        gl.bindFramebuffer(gl.FRAMEBUFFER, was);
        return out;
    }
    catch {
        return null;
    }
}
/** True when the light behind a line asks for black ink. */
export async function inkFor(line: HTMLElement) {
    // A WebGL buffer holds its frame only inside the frame that drew it.
    await new Promise(r => requestAnimationFrame(r));
    const box = line.getBoundingClientRect();
    let sum = 0, n = 0;
    for (let i = 0; i < 5; i++)
        for (let j = 0; j < 3; j++) {
            const x = box.left + box.width * (i + 0.5) / 5, y = box.top + box.height * (j + 0.5) / 3;
            const c = canvasAt(x, y), p = c && pixel(c, x, y);
            const behind = pageLum(x, y);
            // A clear pixel shows the page behind the canvas.
            const a = p ? p[3] / 255 : 0;
            sum += p ? a * lum(p[0], p[1], p[2]) + (1 - a) * behind : behind;
            n++;
        }
    return sum / n > NUDGE_LIGHT;
}
// Wrapped words keep their longest row's width, so no space trails.
function hug(words: HTMLElement) {
    const range = document.createRange();
    range.selectNodeContents(words);
    const rows = [...range.getClientRects()];
    if (rows.length > 1)
        words.style.width = `${Math.ceil(Math.max(...rows.map(r => r.width)))}px`;
}
/** Plays beats on a line; a still visitor gets none. */
async function beats(line: HTMLElement, list: [Beat, number?][]) {
    if (still())
        return;
    const box = line.querySelector<HTMLElement>('.sg-box');
    for (const [{ split = 50, sx = 1, sy = 1 }, hold = 1] of list) {
        box?.style.setProperty('--sg-split', `${split}%`);
        // Under the white box the words turn white, so the blend gives clean dark.
        line.classList.toggle('is-boxed', split < 50);
        line.style.transform = sx === 1 && sy === 1 ? '' : `scale(${sx}, ${sy})`;
        await fr(hold);
    }
}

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
// A line must wait for them: unstyled, its flash box fills the whole stage.
let styled: Promise<void> | null = null;
function style() {
    return (styled ||= Promise.all(['keycaps.css', 'nudge.css'].map(name => {
        const href = new URL(name, import.meta.url).href;
        let link = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].find(l => l.href === href);
        if (link?.sheet)
            return;
        if (!link)
            document.head.append(link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
        const tag = link;
        // A failed sheet still settles, so the queue never stalls.
        return new Promise<void>(done => { tag.addEventListener('load', () => done(), { once: true }); tag.addEventListener('error', () => done(), { once: true }); });
    })).then(() => { }));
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

/** A live line: the toy sets its words while it stands. */
export interface LiveNudge {
    /** Shows the line; it waits for a shown nudge to go. */
    show(): void;
    /** Sets the words; an equal text does no work. */
    set(text: string): void;
    /** Takes the line away in the leave beats. */
    hide(): void;
    /** True from show() until hide(). */
    readonly on: boolean;
}
/** How a live line differs from the plain one. */
export interface LiveOptions {
    /** Shows at once, with no wait for a shown nudge. */
    now?: boolean;
    /** A class for its own place, such as is-rail. */
    cls?: string;
    /** The line takes a press and readers hear it. */
    touch?: boolean;
}
/** Makes one live line. Its icon, if any, belongs to the caller. */
// It is never stored or counted: the toy shows it on each press.
export function nudgeLive(icon?: Element | null, opts: LiveOptions = {}): LiveNudge {
    let el: HTMLElement | null = null, words: HTMLElement | null = null, text = '', want = false;
    // The line that is in its leave beats.
    let old: HTMLElement | null = null;
    const hide = () => {
        want = false;
        if (!el)
            return;
        const line = el;
        el = words = null;
        old = line;
        beats(line, LEAVE).then(() => { line.remove(); if (old === line) old = null; });
    };
    const make = () => {
        // A new line replaces one that still leaves.
        old?.remove();
        old = null;
        const line = el = Object.assign(document.createElement('p'), { className: `stim-nudge sg-key-outline is-live${opts.cls ? ` ${opts.cls}` : ''}` });
        // Its words change each second: readers skip it.
        if (!opts.touch)
            line.setAttribute('aria-hidden', 'true');
        if (still())
            line.classList.add('is-still');
        words = Object.assign(document.createElement('span'), { textContent: text });
        if (icon)
            line.append(icon);
        line.append(words, Object.assign(document.createElement('i'), { className: 'sg-box' }));
        host().append(line);
        document.fonts.ready.then(() => inkFor(line)).then(light => {
            line.classList.toggle('is-light', light);
            line.classList.add('is-on');
            beats(line, ARRIVE);
        });
        return line;
    };
    const show = () => {
        // No line while a bar menu is open, as for a nudge.
        if (want || document.querySelector('.sg-sheet:not([hidden]):not(.sg-dev)'))
            return;
        want = true;
        if (opts.now) {
            style().then(() => { if (want && !el)
                make(); });
            return;
        }
        busy = busy.then(style).then(() => new Promise<void>(free => {
            if (!want)
                return free();
            const line = make();
            // The next line waits until this one has gone.
            const gone = new MutationObserver(() => {
                if (line.isConnected)
                    return;
                gone.disconnect();
                free();
            });
            gone.observe(line.parentElement || document.body, { childList: true });
        }));
    };
    return {
        show, hide,
        set(t: string) {
            text = t;
            // A menu that opens takes the line away.
            if (el && document.querySelector('.sg-sheet:not([hidden]):not(.sg-dev)'))
                return hide();
            if (words && words.textContent !== t)
                words.textContent = t;
        },
        get on() { return want; },
    };
}

/** Makes one nudge. It shows at most once. */
export function nudge(id: string, text: string, opts: NudgeOptions = {}): Nudge {
    const { glyph = null, when = 'start', once = true, learnt = [], learn = () => true, box = 'flash' } = opts;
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
        if (box === 'fade') {
            line.classList.remove('is-on');
            setTimeout(() => { line.remove(); end(); }, SOFT_MS);
            return;
        }
        beats(line, LEAVE).then(() => { line.remove(); end(); });
    };
    const show = () => {
        if (state !== 'wait')
            return;
        // A line waits while a bar menu is open (Tom, 2026-12-14).
        // Dev is not counted: its Show rows play a line.
        if (document.querySelector('.sg-sheet:not([hidden]):not(.sg-dev)')) {
            clearTimeout(timer);
            timer = window.setTimeout(show, when === 'idle' ? idleMs : 1000);
            return;
        }
        state = 'on';
        clearTimeout(timer);
        if (once)
            mark(id);
        busy = busy.then(style).then(() => new Promise<void>(free => {
            // The live region joins the page first, so readers announce the words.
            el = Object.assign(document.createElement('p'), { className: 'stim-nudge sg-key-outline' });
            el.setAttribute('role', 'status');
            el.setAttribute('aria-live', 'polite');
            if (still())
                el.classList.add('is-still');
            if (box === 'fade')
                el.classList.add('is-soft');
            host().append(el);
            const line = el;
            line.innerHTML = glyphHTML(glyph);
            const words = Object.assign(document.createElement('span'), { textContent: text });
            line.append(words, Object.assign(document.createElement('i'), { className: 'sg-box' }));
            // The ink is black or white, from the light behind the line.
            document.fonts.ready.then(() => { hug(words); return inkFor(line); }).then(light => {
                line.classList.toggle('is-light', light);
                line.classList.add('is-on');
                // A held box is shut from the start: a still visitor gets it with no beats.
                if (box === 'hold') {
                    line.querySelector<HTMLElement>('.sg-box')?.style.setProperty('--sg-split', '0%');
                    line.classList.add('is-boxed', 'is-held');
                }
                if (box !== 'fade')
                    beats(line, box === 'hold' ? ARRIVE_HOLD : ARRIVE);
                timer = window.setTimeout(hide, holdMs);
            });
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
    // An icon line is not about a control: only its hold or any input ends it.
    if (!w || isIcon(w))
        return {};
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
const fits = (input: string) => !COARSE.matches || !input.trim() || isIcon(input) || onTouch(input.replace(MOD, ''));

/** Runs a toy's toys.json nudges in turn: the next arms when one has gone. */
export async function nudgeToy(specs: NudgeSpec[] | null | undefined) {
    const list = (specs || []).slice(0, NUDGE_MAX);
    for (const [i, s] of list.entries()) {
        if (!s?.text || !fits(s.input || ''))
            continue;
        await nudge(`n${i + 1}`, s.text, { glyph: s.input, when: s.when ?? 'idle', box: s.box, ...learntBy(s.input || '') }).ended;
    }
}

/** Dev: shows one nudge now, past the stored mark and the wait. */
export function nudgeShow(s: NudgeSpec) {
    nudge(`dev-${Date.now()}`, s.text, { glyph: s.input, when: 'event', once: false, box: s.box }).show();
}
