import { phoneBlock } from './mobile.js';
import type { TrayItem } from './signal-tray.js';
import type { ToyInfo } from './shell-types.js';
export interface InitOptions {
id: string;
silent?: boolean;
home?: string;
bar?: BarSpec | null;
}
export interface BarSpec {
choice?: ChoiceSpec;
actions?: ActionSpec[];
slider?: SliderSpec;
settings?: SettingRow[];
    // Rows that trade looks for speed: a collapsible Performance group in Settings (Tom, 2026-12-07).
    performance?: SettingRow[];
    // The switches of costly light: a collapsible Advanced graphics group in Settings. Make them with graphics.ts.
    graphics?: SettingRow[];
dev?: SettingRow[];
    // The Dev sheet draws its rows as a tree: system, module, section. A trial (stimming-xynf).
    devTree?: boolean;
keys?: KeyEntry[];
help?: KeyEntry[];
quality?: boolean;
reset?: () => void;
}
export interface ChoiceOption extends TrayItem {
value: string;
label: string;
icon?: string;
dot?: string;
key?: string;
group?: string;
}
export interface ChoiceSpec {
label: string;
options: ChoiceOption[];
value?: string;
display?: 'segments' | 'stepper' | 'tray';
onPick?: (value: string) => void;
ribbon?: boolean;
// The name over this control in the label rail; false hides it.
rail?: string | false;
closeKey?: string; onTrayOpen?: (on: boolean) => void; onTrayPick?: (value: string, tile: HTMLElement) => void;
}
export interface ActionSpec {
verb: string;
noun?: string;
// The name over this control in the label rail; false hides it.
rail?: string | false;
label?: string;
// SVG that stands in place of the word. The word stays the button's name.
icon?: string;
key?: string;
hold?: boolean;
// Places the action after the main slider.
afterSlider?: boolean;
tray?: {
    title?: string;
    hint?: string;
    touchHint?: string;
    options: ChoiceOption[];
    onOpen?: (on: boolean) => void; closeKey?: string; clear?: boolean;
    onPick: (value: string, tile?: HTMLElement) => void;
} & ({ ribbon: true; get: () => string } | { ribbon?: false; get?: () => string });
onPress?: () => void;
onDown?: () => void;
onUp?: () => void;
// A press of 500 ms; a plain action only.
onLong?: () => void;
}
export interface SliderSpec {
label: string;
min?: number;
max?: number;
step?: number;
value?: number;
onInput?: (value: number) => void;
}
export interface RowBase {
id: string;
label: string;
persist?: boolean;
group?: string;
hint?: string;
    // The value with no stored Dev row. The Dev tree marks a row that left it. Absent: value.
    // A function: the toy drives the row, so its start moves.
    start?: number | string | boolean | (() => number | string | boolean);
// A system exports its manual settings together. Skip its live readouts in Copy FX.
fxExport?: false | (() => Record<string, Record<string, number>>);
}
export type SliderRow = RowBase & {
    type: 'slider';
    value: number;
    min?: number;
    max?: number;
    step?: number;
    // Dev rows: value × scale, to the decimals, then the suffix.
    unit?: readonly [scale: number, suffix: string, decimals: number];
    auto?: { manual(): boolean; toggle(): void };
    onInput?: (value: number) => void;
};
export type ChoiceRow = RowBase & {
    type: 'choice';
    value: string;
    options: ChoiceOption[];
    display?: 'segments' | 'stepper';
    onPick?: (value: string) => void;
};
export type ToggleRow = RowBase & {
    type: 'toggle';
    value: boolean;
    onToggle?: (on: boolean) => void;
};
export type LinkRow = RowBase & {
    type: 'link';
    href: string;
    text?: string;
    title?: string;
};
export type ButtonRow = RowBase & {
    type: 'button';
    text?: string;
    onClick?: () => void;
};
export type ValueRow = SliderRow | ChoiceRow | ToggleRow;
export type SettingRow = ValueRow | LinkRow | ButtonRow;
export type KeyEntry = [
    word: string,
    verb: string,
    // The thing the input acts on, such as Piece or View.
    group?: string
];
export type BarUI = ReturnType<typeof barCore>['ui'];
export interface ControlHandle<T = unknown> {
value: T;
set(value: T, fire?: boolean): void;
disabled: boolean;
}
export type Quality = 'standard' | 'high';
export interface DprOptions {
maxDpr?: number;
budget?: number;
low?: boolean;
quality?: Quality;
}
// Stimmings shared page module.
// Toys import it as '../shared/stim.js'.
// Colour comes from culori; Tone.js loads only when a toy asks for it.
// Full URLs match the shared importmap, so each library loads once.
// The visitor's reduced motion choice applies before any other module reads motion.
import './motion.js';
// The wheel scrolls slower and heavier, across the whole project (Tom, 2026-11-30).
import './heavyscroll.js';
// The Signal Stim cursor is on trial across the project (Tom, 2026-12-14).
import './cursor.js';
// Every audio context the page makes is kept in a list, so the annex can silence the toy.
{
    const w =  window, AC = w.AudioContext;
    if (AC && !w.__stimAudio) {
        w.__stimAudio = new Set();
        w.AudioContext = class extends AC {
            constructor( ...a: ConstructorParameters<typeof AudioContext>) { super(...a); w.__stimAudio?.add(this); }
        };
    }
}
import { converter, toGamut, formatRgb } from 'https://cdn.jsdelivr.net/npm/culori@4.0.1/+esm';
// The intro shows the load; stage() reports it. A page imports the intro by this same address.
import { progress, loadNote, intro as playIntro, type IntroOptions } from './intro.js';
// Every toy page gets the S favicon.
import { toyFavicon } from './favicon.js';
// Signal Stim keeps the bar's state in its core; signal.js draws it.
import { barCore } from './signal-core.js';
const TONE_URL = 'https://cdn.jsdelivr.net/npm/tone@15.0.4/+esm';
/* ---------- storage ---------- */
// Storage is optional; private windows can refuse it.
const store = {
    get(k: string) { try {
        return localStorage.getItem(k);
    }
    catch (err) {
        return null;
    } },
    set(k: string, v: string) { try {
        localStorage.setItem(k, v);
    }
    catch (err) { /* storage is optional */ } },
};
/* ---------- toys.json ---------- */
// One request per page; intro.js reads the same promise.
// It always revalidates, so a cached copy cannot hide new names.
const toysData = () => (globalThis.__stimToys ||= fetch(new URL('../toys.json', import.meta.url), { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : null)).catch(() => null));
/* ---------- motion ---------- */
const RM = matchMedia('(prefers-reduced-motion: reduce)');
export const reduced = () => RM.matches;
export const onReducedChange = (fn: (reduced: boolean) => void) => RM.addEventListener?.('change', e => fn(e.matches));
export { calm, setCalm, onCalm } from './access.js';
/* ---------- sound toggle ---------- */
// The bar's Sound button is the one source of truth for sound.
const listeners = new Set<(on: boolean) => void>();
// Sound starts muted; a toy speaks only once its sound is switched on.
let soundKey: string | null = null;
let soundOn = false;
export const sound = {
    get on() { return soundOn; },
    set(v: boolean) {
        soundOn = !!v;
        if (soundKey)
            store.set(soundKey, soundOn ? '1' : '0');
        listeners.forEach(fn => fn(soundOn));
    },
    toggle() { this.set(!soundOn); },
    // The callback gets the new state; the return value unsubscribes.
    onChange(fn: (on: boolean) => void) { listeners.add(fn); return () => listeners.delete(fn); },
};
/* ---------- wordmark ---------- */
// The wordmark's letters live in shared/mark.js, so a page without the shell can use them.
export { markLetters } from './mark.js';
export const SOUND_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h2.5L8 3v10l-3.5-3H2z"/><path class="on" d="M10.8 6.2v3.6M13.6 4.2v7.6"/><path class="off" d="M10.8 6.4l3.2 3.2M14 6.4l-3.2 3.2"/></svg>';
/* ---------- fit: the stage fills the first screen ---------- */
// --chrome is everything above the stage, plus a margin under it.
function fitStage() {
    const stage = document.querySelector('.stage');
    if (!stage)
        return;
    const fit = () => {
        const s = stage.getBoundingClientRect();
        document.documentElement.style.setProperty('--chrome', `${Math.ceil(s.top + scrollY + 8)}px`);
    };
    const head = document.querySelector('header');
    if (head)
        new ResizeObserver(fit).observe(head);
    addEventListener('resize', fit);
    fit();
}
/**
 * Builds the shell for one toy page.
 * With a bar spec it returns every bar handle.
 * @overload
 * @param {InitOptions & { bar: BarSpec }} options
 * @returns {{ sound: typeof sound } & BarUI}
 */
/**
 * Without a bar spec it returns only the sound toggle.
 * @overload
 * @param {InitOptions} options
 * @returns {{ sound: typeof sound } & Partial<BarUI>}
 */
/** @param {InitOptions} options */
type Rows<S extends BarSpec> = (S extends { settings: infer R extends SettingRow[] } ? R[number] : never) | (S extends { dev: infer R extends SettingRow[] } ? R[number] : never);
type RowValue<R> = R extends SliderRow ? number : R extends ToggleRow ? boolean : R extends ChoiceRow ? R['options'][number]['value'] : R extends LinkRow ? string : null;
type MatchingRow<R, K extends string> = R extends { id: string } ? K extends R['id'] ? R : never : never;
type RowFor<S extends BarSpec, K extends string> = [Extract<Rows<S>, { id: K }>] extends [never] ? MatchingRow<Rows<S>, K> : Extract<Rows<S>, { id: K }>;
export type TypedBarUI<S extends BarSpec> = Omit<BarUI, 'setting' | 'action'> & {
  // Callers use action verbs declared in their bar spec.
  action(verb: string): NonNullable<ReturnType<BarUI['action']>>;
  setting<K extends string>(id: K): ControlHandle<RowValue<RowFor<S, K>>>;
};
export function initPage<const S extends BarSpec>(options: Omit<InitOptions, 'bar'> & { bar: S }): { sound: typeof sound } & TypedBarUI<S>;
export function initPage(options: InitOptions & { bar?: null }): { sound: typeof sound } & Partial<BarUI>;
export function initPage({ id, silent = false, home = '../index.html', bar = null }: InitOptions) {
    phoneBlock();
    const stage = bar && /** @type {HTMLElement | null} */ document.querySelector('.stage') as HTMLElement | null;
    const built = stage ? barCore(stage, bar, { id, silent, home }) : null;
    const ui = built?.ui ?? null;
    soundKey = `stimming.${id}.sound`;
    soundOn = store.get(soundKey) === '1';
    document.documentElement.dataset.toy = id;
    // A toy shows its own menu icon as the favicon.
    toyFavicon(new URL(`favicons/${id}.png`, import.meta.url).href);
    if (built) {
        // toys.json gives the name and the tags.
        toysData().then(toys => built.ui.applyToy(toys ? toys[id] : null));
        // Every toy page carries the annex under its stage (Tom, 2026-11-30).
        // ?toyonly shows the stage alone: no annex under it (the toy desk preview).
        const toyOnly = new URLSearchParams(location.search).has('toyonly');
        const about = /** @type {HTMLElement | null} */ document.querySelector('section.about') as HTMLElement | null;
        if (toyOnly && about)
            about.hidden = true;
        toysData().then(toys => {
            if (toyOnly || !toys?.[id] || !document.querySelector('section.about'))
                return;
            import(new URL('./annex.js', import.meta.url).href).then(m => m.mountAnnex(id, toys[id], home)).catch(() => { });
        });
        // ?qa hands the bar's handles to a test script.
        if (new URLSearchParams(location.search).has('qa')) 
            (globalThis).__stimUI = built.ui;
        // Signal Stim, is the bar of every toy (Tom, 2026-11-17).
        document.documentElement.classList.add('stim-signal');
        // The address is built here, so a strict TypeScript toy does not pull the module into its own check.
        import(new URL('./signal.js', import.meta.url).href).then(m => m.mountSignal(id, bar, built.ui, built.core))
            .catch(err => console.error('Signal Stim did not load.', err));
    }
    fitStage();
    return ui ? { sound, ...ui } : { sound };
}
/* ---------- the bar: Signal Stim ---------- */
// One bar at the foot of the stage; its state lives in shared/signal-core.js.
// Spec: docs/reference/bar.md.
/* types: the contract a toy writes by hand */











/* key words: How to play names each input */
const TOUCH_WORD: Record<string, string> = { 'right-drag': 'two-finger drag', 'right-click': 'long-press', 'double-click': 'double-tap', click: 'tap', scroll: 'pinch' };
// Mouse words swap to touch words on a touch screen.
export function keyWord(word: string, touch: boolean) {
    const w = touch ? word.replace(/right-drag|right-click|double-click|click|scroll/gi, m => TOUCH_WORD[m.toLowerCase()]) : word;
    return w.toUpperCase();
}
// A word that starts with a pointer verb stays on touch.
// Every other word is a keyboard key.
const POINTER_WORD = /^(right-drag|right-click|two-finger|long-press|double-click|double-tap|click|tap|drag|hold|release|scroll|pinch|press|swipe|circle|move)\b/i;
// A pointer word keeps its row on a touch screen.
export const onTouch = (word: string) => POINTER_WORD.test(word);
/* ---------- audio kit ---------- */
// One AudioContext per page, built on the first real gesture.
// The master gain feeds a compressor so stacked voices never clip.
/**
 * @param {object} [options]
 * @param {number} [options.gain] The master gain before the compressor.
 * @param {Set<string> | null} [options.keys] Only these keys wake audio; null lets every key wake it.
 * @param {number} [options.noiseSeconds] The shared white-noise buffer length; 0 skips it.
 * @param {number} [options.sleepMs] The idle time before rest() suspends the context.
 */
export function audioKit({ gain = 0.55, keys = null, noiseSeconds = 1, sleepMs = 1500 }: { gain?: number; keys?: Set<string> | null; noiseSeconds?: number; sleepMs?: number } = {}) {
    /** @type {AudioContext | null} */
    let ac: AudioContext | null = null;
    /** @type {GainNode | null} */
    let out: GainNode | null = null;
    /** @type {AudioBuffer | null} */
    let noise: AudioBuffer | null = null;
    let askedAt = -1e9, restT = 0;
    function wake() {
        if (!ac) {
            const AC = window.AudioContext ||  (window).webkitAudioContext;
            if (!AC)
                return null;
            try {
                ac = new AC();
            }
            catch (err) {
                return null;
            }
            const comp = ac.createDynamicsCompressor();
            comp.threshold.value = -12;
            comp.knee.value = 6;
            comp.ratio.value = 4;
            comp.attack.value = 0.002;
            comp.release.value = 0.12;
            out = ac.createGain();
            out.gain.value = gain;
            out.connect(comp);
            comp.connect(ac.destination);
            if (noiseSeconds > 0) {
                noise = ac.createBuffer(1, Math.round(ac.sampleRate * noiseSeconds), ac.sampleRate);
                const d = noise.getChannelData(0);
                for (let i = 0; i < d.length; i++)
                    d[i] = Math.random() * 2 - 1;
            }
        }
        if (ac.state !== 'running') {
            askedAt = performance.now();
            ac.resume()?.catch(() => { });
        }
        return ac;
    }
    // A context still waking accepts sounds for a quarter second.
    function live() {
        if (!soundOn || !ac || ac.state === 'closed')
            return null;
        return ac.state === 'running' || performance.now() - askedAt < 250 ? ac : null;
    }
    // Once the toy settles, the context sleeps until the next gesture.
    function rest(isIdle = () => true) {
        clearTimeout(restT);
        if (!ac || ac.state !== 'running')
            return;
        restT = setTimeout(() => { if (isIdle() && ac?.state === 'running')
            ac.suspend()?.catch(() => { }); }, sleepMs);
    }
    function unlock(e: Event) {
        if (!soundOn || (e.type === 'keydown' && keys && !keys.has((e as KeyboardEvent).key)))
            return;
        // A touch counts as a gesture only once the finger lifts.
        if (!ac && e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse')
            return;
        wake();
    }
    // Touchend is the gesture iOS needs.
    ['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(t => addEventListener(t, unlock, { capture: true, passive: true }));
    sound.onChange(on => { if (on)
        wake();
    else
        ac?.suspend()?.catch(() => { }); });
    return {
        get ac() { return ac; },
        get out() { return out; },
        get noise() { return noise; },
        wake, live, rest, tone,
    };
    // Tone.js runs on this kit's context, so mute, gesture start and sleep still hold.
    // Connect Tone nodes to kit.out; it returns null before the first gesture.
    /** @returns {Promise<typeof import('tone') | null>} */
    async function tone() {
        if (!ac)
            return null;
        toneMod ||= (import(TONE_URL) as Promise<typeof import('tone')>).then(T => {
            // Tone makes a spare context on import; true disposes it.
            T.setContext(new T.Context({ context: ac as AudioContext, lookAhead: 0, latencyHint: 'interactive' }), true);
            return T;
        });
        return toneMod;
    }
}
/** @type {Promise<typeof import('tone')> | null} */
let toneMod: Promise<typeof import('tone')> | null = null;
/* ---------- graphics quality ---------- */
// One site-wide choice: 'standard' keeps the caps, 'high' renders at full resolution.
const QUALITY_KEY = 'stimming.quality', QUALITY_EVENT = 'stim:quality';

/** @returns {Quality} */
export const quality = () => (store.get(QUALITY_KEY) === 'high' ? 'high' : 'standard');
/** @param {string} q Any value other than 'high' sets 'standard'. */
export function setQuality(q: string) {
    q = q === 'high' ? 'high' : 'standard';
    if (q === quality())
        return;
    store.set(QUALITY_KEY, q);
    dispatchEvent(new CustomEvent(QUALITY_EVENT, { detail: q }));
}
// The callback hears each change, from this page or from another tab.
/**
 * @param {(q: Quality) => void} fn
 * @returns {() => void} Unsubscribes.
 */
export function onQuality(fn: (q: Quality) => void) {
    const local = /** @param {CustomEvent<Quality>} e */ (/** @param {CustomEvent<Quality>} e */ e: CustomEvent<Quality>) => fn(e.detail);
    const other = (e: StorageEvent) => { if (e.key === QUALITY_KEY)
        fn(quality()); };
    addEventListener(QUALITY_EVENT, local);
    addEventListener('storage', other);
    return () => { removeEventListener(QUALITY_EVENT, local); removeEventListener('storage', other); };
}
// The pixel ratio for a w x h surface.
// High gives the screen's own ratio, up to 3, with no budget.
// Standard caps the ratio at maxDpr and keeps the pixel count under the budget.
// Low is the toy's slow-frame flag: Standard drops to 1, High drops to Standard.
// A toy with its own lower tier passes quality: 'standard' to keep the caps.

/**
 * @param {number} w CSS pixels.
 * @param {number} h CSS pixels.
 * @param {DprOptions} [options]
 * @returns {number}
 */
export function pixelRatio(w: number, h: number, { maxDpr = 2, budget = 1.4e6, low = false, quality: q = quality() }: DprOptions = {}) {
    const dev = window.devicePixelRatio || 1;
    if (q === 'high' && !low)
        return Math.min(dev, 3);
    if (q === 'high')
        low = false;
    return Math.min(dev, low ? 1 : maxDpr, Math.sqrt(budget / Math.max(1, w * h)));
}
/* ---------- settings icon ---------- */
export const SLIDERS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 5h5.8M12.2 5H14M2 11h1.8M8.2 11H14"/><path d="M10 2.6v4.8M6 8.6v4.8"/></svg>';
/** A camera, for an action that goes to the next view. */
export const CAMERA = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 4.8h3l1.3-2.1h4.4l1.3 2.1h3v8.4h-13z"/><circle cx="8" cy="8.8" r="2.4"/></svg>';
/* ---------- canvas sizing ---------- */
// The quality setting picks the pixel ratio; see pixelRatio.
/**
 * @param {HTMLCanvasElement} canvas
 * @param {DprOptions} [options]
 * @returns {{ w: number, h: number, dpr: number, W: number, H: number }} CSS size, ratio and backing size.
 */
export function fitCanvas(canvas: HTMLCanvasElement, { maxDpr = 2, budget = 1.4e6, low = false, quality: q = quality() }: DprOptions = {}) {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    const dpr = pixelRatio(w, h, { maxDpr, budget, low, quality: q });
    const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
    }
    return { w, h, dpr, W, H };
}
/* ---------- visibility ---------- */
// The callback hears true while the element is on screen and the tab shows.
export function whenVisible(el: Element, fn: (visible: boolean) => void) {
    let inView = true;
    const fire = () => fn(inView && !document.hidden);
    const io = new IntersectionObserver(es => { inView = es[es.length - 1].isIntersecting; fire(); });
    io.observe(el);
    document.addEventListener('visibilitychange', fire);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', fire); };
}
/* ---------- staged loading ---------- */
// A toy page loads in five stages: shell, libs, build, first-frame, extras.
// stage() marks each one for timing and sets html[data-stage].
// It also feeds the intro's load line: each stage starts at a fixed point of the line.
const STAGE_AT: Record<string, number> = { shell: 0.05, libs: 0.3, build: 0.5, 'first-frame': 0.95, extras: 1 };
const STAGE_NEXT: Record<string, string> = { shell: 'libs', libs: 'build', build: 'first-frame' };
let shown: () => void;
export const firstFrame = new Promise<void>(r => { shown = r; });
/**
 * @param {string} name shell, libs, build, first-frame or extras.
 * @param {number} [part] How much of this stage is done, 0 to 1. A toy with a long build
 *   calls stage('build', done / total) as it goes, so the load line shows real progress.
 */
export function stage(name: string, part: number = 0) {
    const root = document.documentElement;
    // A repeat call with a new part marks nothing.
    if (root.dataset.stage !== name) {
        performance.mark(`stim:${name}`);
        root.dataset.stage = name;
    }
    const from = STAGE_AT[name], to = STAGE_AT[STAGE_NEXT[name]] ?? from;
    if (from !== undefined)
        progress(from + (to - from) * Math.min(1, Math.max(0, part)));
    if (name === 'first-frame') {
        framed = true;
        shown();
    }
}
let framed = false;
/**
 * A build in n steps, for the intro's load line. Call the returned function once per finished step.
 * It returns its argument, so it fits a promise chain: bake().then(step).
 * With notes, the intro names each step above the line as it starts: 'Baking the haze   3 / 6'.
 * @param {number} n The steps from stage('build') to the first frame.
 * @param {string[]} [notes] Each step in plain words, in order; a toy without notes shows the line alone.
 */
export function buildSteps(n: number, notes: string[] = []) {
    let k = 0;
    const say = () => { if (notes[k])
        loadNote(notes[k], k + 1, n); };
    say();
    // A step that ends after the first frame reports nothing.
    function step(): undefined;
    function step<T>(value: T): T;
    function step<T>(value?: T) { if (!framed) {
        stage('build', Math.min(1, ++k / n));
        say();
    } return value; }
    return step;
}
// Resolves when the main thread is free, so a build step cannot stall the intro.
export const idle = (timeout = 800) => new Promise<void>(r => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout }) : setTimeout(r, 50)));
// The intro holds for this: page load, fonts and the first frame.
// The cap keeps a failed toy from holding the intro forever.
export function pageReady(cap = 6000) {
    const loaded = new Promise<void>(r => (document.readyState === 'complete' ? r() : addEventListener('load', () => r(), { once: true })));
    return Promise.all([loaded, document.fonts.ready, Promise.race([firstFrame, new Promise(r => setTimeout(r, cap))])]);
}
// Extras load after the first frame, in idle time: samples, spare maps, Tone.
export function later<T>(fn: () => T | PromiseLike<T>) {
    return firstFrame.then(() => idle(2000)).then(() => { stage('extras'); return fn(); });
}
/* ---------- one load call ---------- */
export interface ToyLoadOptions extends Omit<IntroOptions, 'ready'> {
    // Each build step in the toy's own plain words, in order.
    steps?: string[];
    // Visible ms without a finished step before the intro lifts on the fail line.
    stall?: number;
    // The stage that holds the canvas and the fail line.
    stageEl?: HTMLElement | null;
    // false leaves the intro to the toy.
    intro?: boolean;
}
export interface ToyLoad {
    step(): undefined;
    step<T>(value: T): T;
    breathe(): Promise<void>;
    ready(): void;
    fail(err?: unknown, text?: string): void;
    extras<T>(fn: () => T | PromiseLike<T>): Promise<T>;
    busy<T>(work: PromiseLike<T>): Promise<T>;
    // Resolves when the intro can lift: a picture, a failure or a stall.
    readonly released: Promise<void>;
    // Resolves when the intro has cleared.
    readonly intro: Promise<unknown>;
    readonly failed: boolean;
}
const STALL_MS = 10000;
/**
 * One call for a toy's whole load: the intro, the steps, the first picture, a failure, late work.
 * The toy calls ready() after one drawn frame with its shaders compiled.
 * @param {ToyLoadOptions} [opts] The intro's options, plus steps, stall and stageEl.
 * @returns {ToyLoad}
 */
export function toyLoad(opts: ToyLoadOptions = {}): ToyLoad {
    const { steps = [], stall = STALL_MS, stageEl = document.querySelector<HTMLElement>('.stage'), intro: play = true, ...introOpts } = opts;
    let release!: () => void;
    const released = new Promise<void>(r => { release = r; });
    let open = true;
    let failed = false;
    let line: HTMLElement | null = null;

    stage('libs');
    let build: ReturnType<typeof buildSteps> | null = null;
    // The first step call starts the build stage, after the libraries.
    const begin = () => build ??= (stage('build'), buildSteps(Math.max(1, steps.length), steps));
    if (steps.length)
        loadNote(steps[0], 1, steps.length);

    // The stall clock counts only time the visitor can see.
    let quiet = 0;
    let last = performance.now();
    const TICK = 250;
    const tick = setInterval(() => {
        const now = performance.now();
        // A long gap is a blocked thread or a sleeping tab, not a stall.
        if (!document.hidden)
            quiet += Math.min(now - last, TICK * 4);
        last = now;
        if (quiet >= stall)
            fail(new Error(`load: no step ended in ${stall} ms`));
    }, TICK);
    const moved = () => { quiet = 0; };

    // Until the picture shows, an uncaught error is a boot failure.
    const onError = (e: ErrorEvent) => { e.preventDefault(); fail(e.error ?? e.message); };
    const onRejection = (e: PromiseRejectionEvent) => { e.preventDefault(); fail(e.reason); };
    addEventListener('error', onError);
    addEventListener('unhandledrejection', onRejection);
    function close() {
        if (!open)
            return;
        open = false;
        clearInterval(tick);
        removeEventListener('error', onError);
        removeEventListener('unhandledrejection', onRejection);
        release();
    }

    function step(): undefined;
    function step<T>(value: T): T;
    function step<T>(value?: T) {
        moved();
        return begin()(value as T);
    }
    function ready() {
        // A picture after a stall takes the fail line away.
        if (line && failed) {
            line.hidden = true;
            failed = false;
            delete document.documentElement.dataset.load;
        }
        stage('first-frame');
        close();
    }
    function fail(err?: unknown, text?: string) {
        if (failed)
            return;
        failed = true;
        document.documentElement.dataset.load = 'failed';
        // A toy with no fail line gets one.
        line = stageEl?.querySelector<HTMLElement>('.fail') ?? null;
        if (!line && stageEl) {
            line = document.createElement('p');
            line.className = 'fail';
            line.textContent = 'This toy could not start.';
            stageEl.append(line);
        }
        if (line) {
            if (text)
                line.textContent = text;
            line.hidden = false;
        }
        if (err !== undefined)
            console.error(err);
        close();
    }
    // A build during play shows the progress cursor on the stage.
    let busyCount = 0;
    const held: [HTMLElement, string, string][] = [];
    function busy<T>(work: PromiseLike<T>): Promise<T> {
        if (busyCount++ === 0 && stageEl) {
            for (const el of [stageEl, ...stageEl.querySelectorAll<HTMLElement>('canvas')]) {
                held.push([el, el.style.getPropertyValue('cursor'), el.style.getPropertyPriority('cursor')]);
                el.style.setProperty('cursor', 'progress', 'important');
            }
            document.documentElement.dataset.busy = '';
        }
        const end = () => {
            if (--busyCount > 0)
                return;
            for (const [el, v, p] of held.splice(0))
                v ? el.style.setProperty('cursor', v, p) : el.style.removeProperty('cursor');
            delete document.documentElement.dataset.busy;
        };
        return Promise.resolve(work).then(v => { end(); return v; }, e => { end(); throw e; });
    }

    const loaded = new Promise<void>(r => (document.readyState === 'complete' ? r() : addEventListener('load', () => r(), { once: true })));
    const hold = Promise.all([loaded, document.fonts.ready, released]);
    const introDone = play ? playIntro({ ...introOpts, ready: hold }) : hold;
    return {
        step,
        breathe: () => { moved(); return idle(); },
        ready,
        fail,
        extras: later,
        busy,
        released,
        intro: introDone,
        get failed() { return failed; },
    };
}
/* ---------- colour ---------- */
// Colours are OKLCH, given as (L, C, h) or as one [L, C, h] array.
// culori maps any colour into sRGB by reducing chroma, as CSS Color 4 does.
const toLin = converter('lrgb'), toRgb = converter('rgb'), fit = toGamut('rgb', 'oklch');
/**
 * @param {number | number[]} L Lightness, or one [L, C, h] array.
 * @param {number} [C]
 * @param {number} [h] Hue in degrees.
 * @returns {import('culori').Oklch}
 */
const ok = (L: number | number[], C?: number, h?: number): import('culori').Oklch => (Array.isArray(L) ? { mode: 'oklch', l: L[0], c: L[1], h: L[2] } : { mode: 'oklch', l: L, c: C as number, h });
// OKLCH in, linear sRGB out, not clamped.
export function oklchLinear(L: number | number[], C?: number, h?: number) {
    const c = toLin(ok(L, C, h));
    return [c.r, c.g, c.b];
}
// OKLCH in, gamma-encoded sRGB out, 0 to 1, fitted into gamut.
export function oklchRgb(L: number | number[], C?: number, h?: number) {
    const c = toRgb(fit(ok(L, C, h)));
    return [c.r, c.g, c.b].map(v => Math.min(1, Math.max(0, v)));
}
// OKLCH in, linear sRGB out, fitted into gamut: ready for shaders.
export function linFit(L: number | number[], C?: number, h?: number) {
    const c = toLin(fit(ok(L, C, h)));
    return [c.r, c.g, c.b].map(v => Math.min(1, Math.max(0, v)));
}
// A CSS colour string for canvas and DOM, with optional alpha.
export function css(lch: number[], alpha = 1) {
    return formatRgb({ ...fit(ok(lch)), alpha });
}

export interface TrayHandle { open(on?: boolean): void; readonly isOpen: boolean; order?: string[]; }
