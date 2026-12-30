type Timing = typeof TIMING & Record<string, number>;
interface Variety { label: string; group: string; timing?: Partial<Timing>; style?: Partial<Timing>; look?: string; layout?: string; exit?: string; read?: boolean; stack?: boolean; ink?: boolean; fonts?: Record<string, string>; flash?: string; reveal?: string; land?: string; cut?: string; }
interface Reveal { shut: {clipPath: string; transform?: string}; open(el: HTMLElement, timing: Timing): Promise<unknown>; }
import type { ToyInfo } from './shell-types.js';
export interface IntroOptions {
ready?: Promise<unknown>;
min?: number;
timing?: Record<string, number>;
id?: string;
gate?: (phase: string) => unknown;
soundNote?: typeof SOUND_NOTE;
variety?: string;
nameFlash?: boolean;
textFlash?: boolean;
fill?: Record<string, string> | null;
access?: boolean;
}
import { UI_FPS } from './ui-motion.js';
// Stimmings intro: emblem in a flash box, the name unfurls, hold until ready, clear.
// It is also the preloader: a toy that loads for longer gets a load line at the foot of the flash box.
// Toy pages retain the shared/intro.js import URL.
// The visitor's reduced motion choice applies before the intro reads motion.
import './motion.js';
import { injectSprite, shownFlagsHTML, flagsText, techHTML, inkOf, glyph, calm, setCalm, setSessionCalm, shouldGate, gatesOn, gateHTML, gateChoice, rememberGate } from './access.js';
// The root toys.json holds each toy's name, subtitle, emblem, accent and Dutch name.
// The page's own intro text stays when toys.json cannot load.
const TOYS = new URL('../toys.json', import.meta.url);
// The toy's folder name, read from the page address.
function toyId(path = location.pathname) {
    const parts = path.split('/').filter(Boolean);
    if (parts.length && parts[parts.length - 1].endsWith('.html'))
        parts.pop();
    return parts[parts.length - 1] || '';
}
// One fetch that always revalidates; a file slower than 5 s or missing gives null.
// The revalidation keeps a cached copy from hiding new names and icons.
// stim.js reads the same promise, so the page asks once.
const allToys = () => (globalThis.__stimToys ||= fetch(TOYS, { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null));
// The fetch starts at import, ahead of the toy's own module requests.
allToys();
async function entry(id = toyId()) {
    try {
        // A cold load of a heavy toy can take longer than 1.5 s.
        const toys = await Promise.race([allToys(), new Promise<null>(r => setTimeout(r, 5000, null))]);
        return toys?.[id] || null;
    }
    catch (err) {
        return null;
    }
}
const RM = matchMedia('(prefers-reduced-motion: reduce)');
/* ---------- 30 fps timing ---------- */
// Every transition steps at 30 fps.
const FPS = UI_FPS;
const frames = (ms: number) => Math.max(1, Math.round((ms / 1000) * FPS));
// ?introslow=<n> plays the intro n times slower, for checks.
const SLOW = Math.max(1, Number(new URLSearchParams(location.search).get('introslow')) || 1);
const wait = (n: number) => new Promise(r => setTimeout(r, (n * 1000 * SLOW) / FPS));
// A CSS cubic-bezier as a function of progress.
const bezier = (x1: number, y1: number, x2: number, y2: number) => (t: number) => {
    const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
    let lo = 0, hi = 1, s = t;
    for (let i = 0; i < 20; i++) {
        s = (lo + hi) / 2;
        if (at(x1, x2, s) < t)
            lo = s;
        else
            hi = s;
    }
    return at(y1, y2, s);
};
const linear = (t: number) => t;
const accel = bezier(0.7, 0, 0.84, 0);
const settle = bezier(0.16, 1, 0.3, 1);
// frame(p) gives the style at eased progress p; one keyframe per film frame.
const play = (el: Element, frame: (progress: number) => Keyframe, ms: number, ease = linear) => {
    const n = frames(ms);
    const keys = Array.from({ length: n + 1 }, (_, k) => ({ ...frame(ease(k / n)), offset: k / n }));
    return el.animate(keys, { duration: (n * 1000 * SLOW) / FPS, easing: `steps(${n}, jump-end)`, fill: 'forwards' }).finished;
};
// Discrete keyframes, one per film frame; the last one holds.
const keys = (el: Element, list: Keyframe[]) => {
    const n = list.length - 1;
    return el.animate(list.map((k, i) => ({ ...k, offset: i / n })), { duration: (n * 1000 * SLOW) / FPS, easing: `steps(${n}, jump-end)`, fill: 'forwards' }).finished;
};
const pct = (v: number) => `${(100 * v).toFixed(2)}%`;
/* ---------- load progress ---------- */
// How far the toy's load is, 0 to 1. It never goes back.
let loadAt = 0;
/**
 * A toy reports its load here; the intro shows it while it holds for `ready`.
 * The shell's stage() calls it for every toy, so most toys never call it themselves.
 * @param {number} part 0 at the start, 1 when the toy is ready.
 */
export function progress(part: number) {
    loadAt = Math.min(1, Math.max(loadAt, Number(part) || 0));
}
// The step the toy works on now, in words; empty when the toy names none.
let note = { text: '', k: 0, n: 0 };
/**
 * Names the load step that starts now; the intro shows it above the load line.
 * A toy that never calls it shows the line alone, as before.
 * @param {string} text The step in plain words, for example 'Baking the haze'.
 * @param {number} [k] This step's number, from 1.
 * @param {number} [n] The number of steps.
 */
export function loadNote(text: string, k: number = 0, n: number = 0) {
    note = { text: String(text || ''), k, n };
}
// A note stays at least this long, so a fast step never flickers.
const NOTE_HOLD = 400;
// The titles open, then the toy gets this many frames more before the load line shows.
const LOAD_GRACE = 10;
// The line creeps this far past the last report, so a long step still moves.
const LOAD_CREEP = 0.14;
// The load line: a hairline that fills with the toy's progress.
// still: reduced motion; the line then shows reports only and never creeps.
function loadLine(root: HTMLElement, host: HTMLElement, still = false) {
    const el = document.createElement('i');
    el.className = 'intro-load';
    el.setAttribute('role', 'progressbar');
    el.setAttribute('aria-label', 'Loading');
    el.setAttribute('aria-valuemin', '0');
    el.setAttribute('aria-valuemax', '100');
    host.append(el);
    // The caption above the line: the step in words, and its count.
    const cap = document.createElement('span');
    cap.className = 'intro-note';
    cap.setAttribute('role', 'status');
    const capT = document.createElement('span'), capN = document.createElement('span');
    capN.className = 'intro-note-n';
    cap.append(capT, capN);
    // Reduced motion: the words replace the still word Loading.
    const word = still ? [...host.childNodes].find(c => c.nodeType === Node.TEXT_NODE) : null;
    if (!still)
        host.append(cap);
    let at = 0, timer = 0, shown = '', since = 0;
    const set = (v: number) => {
        at = v;
        el.style.setProperty('--load', v.toFixed(4));
        el.setAttribute('aria-valuenow', String(Math.round(100 * v)));
    };
    // Swaps in the newest note once the last one has held.
    const say = () => {
        const key = `${note.text}|${note.k}`;
        if (!note.text || key === shown || performance.now() - since < NOTE_HOLD)
            return;
        shown = key;
        since = performance.now();
        const count = note.n ? `${note.k} / ${note.n}` : '';
        el.setAttribute('aria-valuetext', note.text);
        if (word) {
            word.nodeValue = count ? `${note.text} · ${count}` : note.text;
            return;
        }
        capT.dataset.t = note.text;
        capN.dataset.t = count;
        cap.dataset.on = '';
        // Each new step wipes on, as the titles do.
        cap.classList.remove('is-new');
        void cap.offsetWidth;
        cap.classList.add('is-new');
    };
    const tick = () => {
        say();
        if (still)
            return set(loadAt);
        // The line runs to the reported point, then creeps on, slower and slower.
        const far = Math.min(0.97, loadAt + LOAD_CREEP);
        set(at < loadAt ? at + Math.max(0.004, (loadAt - at) * 0.22) : at + Math.max(0, far - at) * 0.006);
    };
    return {
        show() {
            root.dataset.loading = '';
            tick();
            timer = setInterval(tick, 1000 / FPS);
        },
        // The line fills, holds a few frames, then goes with the titles.
        async fill() {
            clearInterval(timer);
            if (!still) {
                const from = at;
                for (let k = 1; k <= 6; k++) {
                    set(from + (1 - from) * settle(k / 6));
                    await wait(1);
                }
                await wait(4);
            }
            set(1);
            delete root.dataset.loading;
        },
    };
}
// The lines, in order: main title, translation, subtitle, subtitle translation, audio notice.
// Lab toys also carry a lab tag under the translation.
// The base beats of every intro, in frames at 30 fps or in milliseconds.
// The intro lab at /introlab/ edits a copy of this table live.
export const TIMING = {
    lead: 2, // frames of glass before the flash
    pop: 2, // frames the flash fills the eye
    popScale: 3.4, // how far the blown-up flash fills the eye
    flash: 9, // frames the box holds at size after the pop
    unfurl: 240, // ms each line takes to open
    nlLag: 3, // frames between the name and the Dutch line
    subLag: 3, // frames before the subtitle opens
    tagLag: 3, // frames from the subtitle to the motto
    tagNlLag: 3, // frames from the motto to its Dutch line
    sndLag: 3, // frames from the line above to the audio notice
    logoK: 1, // logo size, times its responsive size
    nameK: 1, // main title size, times its responsive size
    nlK: 1, // translation size, times the copy size
    tagK: 1, // subtitle size, times the copy size
    tagNlK: 1, // subtitle translation size, times the copy size
    sndK: 1, // audio notice size, times the copy size
    gapK: 1, // vertical space between the lines, times its responsive size
    padK: 1, // flash box padding, times its responsive size
    blur: 36, // px the glass blurs the page
    dim: 0.45, // brightness the glass leaves of the page
    nameY: 0, // vh the main title moves down
    nlY: 0, // vh the translation moves down
    tagY: -14, // vh the subtitle moves down
    tagNlY: -14, // vh the subtitle translation moves down
    sndY: 0, // vh the audio notice moves down
    hold: 2300, // ms from the start before a fixed-hold variety clears
    readBase: 350, // ms of reading time after the last line opens
    readPer: 12, // ms more reading time per motto character
    readCap: 1300, // ms of reading time at most
    wipe: 250, // ms the column takes to leave
    fade: 380, // ms the glass fades away
};
// The sound notice for toys with sound: a headphones glyph and three words.
// glyph and words make the quiet line at the foot; nudge pulses the speaker.
export const SOUND_NOTE = { glyph: true, words: 'Best with sound', nudge: false };
// Signal ships for now (Tom, 2026-11-09). The others stay in the intro lab for later.
// Each variety may change the timing, the flash, how the box leaves, how lines open and the exit.
// read: true holds for reading time; false holds to T.hold from the start.
export const DEFAULT_VARIETY = 'signal';
// An S tier toy plays Punch; every other toy plays Signal (Tom, 2026-11-30).
export const S_TIER_VARIETY = 'punch';
// ?intro=<variety> forces one, for checks.
/** @param {string | null | undefined} tier */
function pickVariety(tier: string | null | undefined) {
    const q = new URLSearchParams(location.search).get('intro');
    if (q && VARIETIES[q])
        return q;
    // S tier plays Signal while the layout roll runs.
    return tier === 'S' && Date.now() >= ROLL_UNTIL ? S_TIER_VARIETY : DEFAULT_VARIETY;
}
// Classic's beats; the restyle looks share this one table.
const CLASSIC = { lead: 4, pop: 9, flash: 16, unfurl: 400, nlLag: 5, subLag: 5, tagLag: 5, tagNlLag: 5, sndLag: 5, readBase: 1000, readPer: 15, readCap: 2200, wipe: 400, fade: 600 };
// A look restyles Classic: look names its CSS block, style holds sizes and places.
// stack keeps the subtitles under the translation; fonts fill the lab's four slots.
const SLAB = 'Iosevka Charon';
const look = (key: string, label: string, style: Partial<Timing>, more: Partial<Variety> = {}) => ({ label, group: 'Restyle', timing: CLASSIC, look: key, style, exit: 'wipe', read: true, ...more });
export const VARIETIES: Record<string, Variety> = {
    brut: look('brut', 'Brut: one stack, slab caps, hard shadow', { tagY: 0, tagNlY: 0, blur: 18, dim: 0.32 }, { stack: true, fonts: { fd: SLAB, fn: 'B612', fs: 'B612', fsn: 'B612' } }),
    label: look('label', 'Label: lines hang left of the logo box', { nameK: 0.8, padK: 0.6, tagY: 0, tagNlY: 0 }, { fonts: { fd: 'B612', fn: SLAB, fs: SLAB, fsn: SLAB } }),
    poster: look('poster', 'Poster: the title leads, near-black glass', { nameK: 1.45, logoK: 0.85, padK: 1.35, blur: 48, dim: 0.28 }, { fonts: { fd: 'B612', fn: SLAB, fs: SLAB, fsn: SLAB } }),
    plate: look('plate', 'Plate: the title sits on a white plate', { nameK: 0.8, blur: 30, dim: 0.38 }, { fonts: { fd: 'B612', fn: SLAB, fs: SLAB, fsn: SLAB } }),
    signal: look('signal', 'Signal: white flash, then the logo takes the toy’s accent', { tagY: 0, tagNlY: 0, blur: 60, dim: 0.3 }, { stack: true, ink: true, reveal: 'arrive', fonts: { fd: SLAB, fn: 'B612', fs: 'B612', fsn: 'B612' } }),
    readout: look('readout', 'Readout: the title rides above the logo, all slab caps', { nameK: 0.6, logoK: 0.9, padK: 0.8, blur: 24, dim: 0.4 }, { fonts: { fd: SLAB, fn: SLAB, fs: SLAB, fsn: SLAB } }),
    // Strobe keeps Classic's style; its blinks and cuts fit inside Classic's beats.
    strobe: { label: 'Strobe: the box blinks, lines cut in hard', group: 'Restyle', timing: CLASSIC, flash: 'strobe', reveal: 'cut', exit: 'cut', read: true },
    // Snap runs 20% longer than the base table, every beat in proportion.
    snap: {
        label: 'Snap', group: 'Earlier', read: true,
        timing: { lead: 3, pop: 3, flash: 11, unfurl: 290, nlLag: 4, subLag: 4, tagLag: 4, tagNlLag: 4, sndLag: 4, readBase: 420, readPer: 15, readCap: 1560, wipe: 300, fade: 460 },
    },
    stamp: {
        label: 'Stamp: the box lands hard, lines stamp in', group: 'New',
        timing: { flash: 10 }, land: 'stamp', reveal: 'stamp', exit: 'blow', read: true,
    },
    flap: {
        label: 'Flap: the box splits, lines flip down', group: 'New',
        timing: { unfurl: 270 }, cut: 'split', reveal: 'flap', exit: 'fold', read: true,
    },
    scan: {
        label: 'Scan: a bar draws each line, then sweeps up', group: 'New',
        timing: { unfurl: 260, wipe: 300 }, cut: 'bar', reveal: 'scan', exit: 'scan', read: true,
    },
    glitch: {
        label: 'Glitch: bands slip, then lock', group: 'New',
        timing: { flash: 10 }, flash: 'jitter', reveal: 'glitch', exit: 'glitch', read: true,
    },
    // Punch: its own motion in Signal's look; every S tier toy plays it (Tom, 2026-11-30).
    punch: look('signal', 'Punch: rings close in, lines zoom out of blur, in Signal’s look', { tagY: 0, tagNlY: 0, blur: 60, dim: 0.3 }, { group: 'Shipped', stack: true, ink: true, fonts: { fd: SLAB, fn: 'B612', fs: 'B612', fsn: 'B612' }, timing: { ...CLASSIC, unfurl: 260, wipe: 280 }, flash: 'rings', reveal: 'punch', exit: 'punch' }),
    squad: {
        label: 'Squad: the emblem stands left, lines type in beside it, a bar sweeps it off', group: 'New',
        timing: { flash: 8, nlLag: 2, subLag: 2, tagLag: 2, tagNlLag: 2, sndLag: 2, wipe: 300 },
        layout: 'side', cut: 'bar', reveal: 'type', exit: 'scan', read: true,
    },
    classic: {
        label: 'Classic', group: 'Default',
        timing: CLASSIC, exit: 'wipe', read: true,
    },
    type: {
        label: 'Type: lines are typed, then erased', group: 'Earlier',
        timing: { lead: 3, flash: 10, nlLag: 2, subLag: 2, tagLag: 2, tagNlLag: 2, sndLag: 2, wipe: 260, fade: 420, readBase: 400 },
        reveal: 'type', exit: 'erase', read: true,
    },
    lift: {
        label: 'Lift: lines rise in, then sink away', group: 'Earlier',
        timing: { lead: 3, flash: 11, unfurl: 300, wipe: 280, fade: 450, readBase: 400 },
        reveal: 'lift', exit: 'drop', read: true,
    },
    shutter: {
        label: 'Shutter: slits open, a tube switches off', group: 'Earlier',
        timing: { lead: 3, flash: 11, unfurl: 280, wipe: 300, fade: 380, readBase: 400 },
        reveal: 'slit', exit: 'crt', read: true,
    },
};
// A look's style can never change a beat; these keys are dropped from it.
const BEAT = /^(lead|pop|flash|unfurl|hold|wipe|fade|read\w+|\w+Lag)$/;
// A variety's full table: the base, its timing, then its style.
export function tableOf(variety: string) {
    const V = VARIETIES[variety] || VARIETIES[DEFAULT_VARIETY];
    const style = Object.fromEntries(Object.entries(V.style || {}).filter(([k]) => !BEAT.test(k)));
    return { ...TIMING, ...(V.timing || {}), ...style };
}
// The phases the intro lab can pause on, in order.
export const PHASES = ['glass', 'pop', 'flash', 'lines', 'hold', 'wipe'];
// A white bar rides the open edge of a scan.
const scanBar = (el: HTMLElement) => {
    el.style.position = 'relative';
    const bar = document.createElement('i');
    bar.className = 'intro-scan';
    el.append(bar);
    return bar;
};
// The bar's first arrival, one entry a frame: scale, box split, frames held.
const ARRIVE: [number, number, number][] = [[1.3, 0, 2], [0.95, 0, 1], [1.03, 0, 1], [1, 0, 3], [1, 14, 1], [1, 32, 1]];
const ARRIVE_FRAMES = ARRIVE.reduce((n, a) => n + a[2], 0);
// How each line starts hidden, and how it opens.
const REVEAL: Record<string, Reveal> = {
    unfurl: {
        // The clip opens sideways only; its overhang keeps every glyph whole.
        shut: { clipPath: 'inset(-0.4em 50% -0.4em 50%)' },
        open: (el, T) => play(el, p => ({ clipPath: `inset(-0.4em calc(${pct((1 - p) / 2)} - 0.2em) -0.4em calc(${pct((1 - p) / 2)} - 0.2em))` }), T.unfurl, settle),
    },
    type: {
        shut: { clipPath: 'inset(0 100% 0 0)' },
        // Typing steps one frame per character, up to two thirds of a second.
        open: el => play(el, p => ({ clipPath: `inset(0 ${pct(1 - p)} 0 0)` }), (Math.min(20, Math.max(4, (el.textContent ?? '').length)) * 1000) / FPS),
    },
    lift: {
        shut: { clipPath: 'inset(0 0 100% 0)', transform: 'translateY(0.6em)' },
        open: (el, T) => play(el, p => ({ clipPath: `inset(0 0 ${pct(1 - p)} 0)`, transform: `translateY(${(0.6 * (1 - p)).toFixed(3)}em)` }), T.unfurl, settle),
    },
    slit: {
        shut: { clipPath: 'inset(50% 0 50% 0)' },
        open: (el, T) => play(el, p => ({ clipPath: `inset(${pct((1 - p) / 2)} 0 ${pct((1 - p) / 2)} 0)` }), T.unfurl, settle),
    },
    cut: {
        shut: { clipPath: 'inset(0 0 100% 0)' },
        // A hard cut: the line shows inverted for one frame, then settles.
        // The promise lasts as long as an unfurl, so the beat keeps its length.
        open: (el, T) => {
            Object.assign(el.style, { clipPath: 'none', background: '#fff', color: 'var(--intro-bg)' });
            return wait(1).then(() => { el.style.background = ''; el.style.color = ''; }).then(() => wait(frames(T.unfurl) - 1));
        },
    },
    stamp: {
        shut: { clipPath: 'inset(0 0 100% 0)' },
        open: el => {
            el.style.clipPath = 'none';
            return keys(el, [{ transform: 'scale(1.4) rotate(-3deg)' }, { transform: 'scale(0.93) rotate(1deg)' }, { transform: 'scale(1.03)' }, { transform: 'none' }]);
        },
    },
    flap: {
        shut: { clipPath: 'inset(0 0 100% 0)' },
        // The line hangs from its top edge and flips down into place.
        open: (el, T) => {
            el.style.clipPath = 'none';
            return play(el, p => ({ transformOrigin: '50% 0', transform: `perspective(30em) rotateX(${(-90 * (1 - p)).toFixed(2)}deg)` }), T.unfurl, settle);
        },
    },
    scan: {
        shut: { clipPath: 'inset(0 0 100% 0)' },
        open: async (el, T) => {
            const bar = scanBar(el);
            await Promise.all([
                play(el, p => ({ clipPath: `inset(0 0 ${pct(1 - p)} 0)` }), T.unfurl),
                play(bar, p => ({ top: `calc(${pct(p)} - 0.14em)` }), T.unfurl),
            ]);
            bar.remove();
        },
    },
    glitch: {
        shut: { clipPath: 'inset(0 0 100% 0)' },
        // Three bands of the line show out of place, then the line locks.
        open: el => keys(el, [
            { clipPath: 'inset(0 0 62% 0)', transform: 'translateX(-0.3em)' },
            { clipPath: 'inset(36% 0 22% 0)', transform: 'translateX(0.22em)' },
            { clipPath: 'inset(68% 0 0 0)', transform: 'translateX(-0.12em)' },
            { clipPath: 'inset(0 0 0 0)', transform: 'translateX(0.05em)' },
            { clipPath: 'none', transform: 'none' },
        ]),
    },
    // Arrive: each line lands as the bar first lands, one frame an entry.
    // Scale 1.3, 0.95, 1.03, hold at size, then the box parts.
    arrive: {
        shut: { clipPath: 'inset(0 0 100% 0)' },
        open: async (el, T) => {
            el.style.clipPath = 'none';
            el.classList.add('is-arriving');
            for (const [k, split, n] of ARRIVE) {
                el.style.transform = k === 1 ? '' : `scale(${k})`;
                el.style.setProperty('--split', `${split}%`);
                await wait(n);
            }
            el.classList.remove('is-arriving');
            await wait(Math.max(0, frames(T.unfurl) - ARRIVE_FRAMES));
        },
    },
    // The five below match the trial entry flashes, name for name.
    // A line shows as a white box with dark text while it lands.
    slam: {
        shut: { clipPath: 'inset(0 0 100% 0)' },
        // The line drops from above and lands still.
        open: async el => {
            el.style.clipPath = 'none';
            el.classList.add('is-wipe');
            await keys(el, [{ transform: 'translateY(-0.5em) scale(1.35)' }, { transform: 'translateY(-0.2em) scale(1.14)' }, { transform: 'none' }, { transform: 'none' }, { transform: 'none' }, { transform: 'none' }]);
            el.classList.remove('is-wipe');
        },
    },
    shutter: {
        shut: { clipPath: 'inset(0 0 100% 0)' },
        // A white band, as wide as the screen, shuts to the line's box.
        open: async el => {
            el.classList.add('is-wipe', 'is-band');
            await play(el, p => ({ clipPath: `inset(-0.18em calc(${(-100 * (1 - p)).toFixed(1)}cqw - 0.18em))` }), fr(6), accel);
            el.classList.replace('is-band', 'is-ink');
            await wait(2);
            el.classList.remove('is-wipe', 'is-ink');
        },
    },
    strobe: {
        shut: { clipPath: 'inset(0 0 100% 0)' },
        // The line blinks white and ink as it closes in.
        open: async el => {
            el.style.clipPath = 'none';
            const beats: [string, number][] = [['is-wipe', 1.25], ['', 0], ['is-wipe is-ink', 1.12], ['', 0], ['is-wipe', 1.04], ['is-wipe is-ink', 1]];
            for (const [cls, k] of beats) {
                el.classList.remove('is-wipe', 'is-ink');
                el.style.visibility = cls ? '' : 'hidden';
                if (cls)
                    el.classList.add(...cls.split(' '));
                if (k)
                    el.style.transform = k === 1 ? '' : `scale(${k})`;
                await wait(1);
            }
            el.classList.remove('is-wipe', 'is-ink');
        },
    },
    slats: {
        shut: { clipPath: 'inset(0 0 100% 0)' },
        // Lines run in as bars, from the left and the right in turn.
        open: async el => {
            const k = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0, from = k % 2 ? 100 : -100;
            el.style.clipPath = 'none';
            el.classList.add('is-wipe');
            await play(el, p => ({ transform: `translateX(${(from * (1 - p)).toFixed(2)}cqw)` }), fr(5), settle);
            el.classList.add('is-ink');
            await wait(1);
            el.classList.remove('is-wipe', 'is-ink');
        },
    },
    burst: {
        shut: { clipPath: 'inset(0 0 100% 0)' },
        // The line grows from a point to size; a white outline leaves it.
        open: async el => {
            el.style.clipPath = 'none';
            el.classList.add('is-wipe');
            const ring = (off: number, on = true) => ({ outline: `0.1em solid ${on ? '#fff' : 'transparent'}`, outlineOffset: `${off}em` });
            await keys(el, [{ transform: 'scale(0.3)', ...ring(0) }, { transform: 'scale(0.75)', ...ring(0.3) }, { transform: 'none', ...ring(0.7) }, { transform: 'none', ...ring(1) }, { transform: 'none', ...ring(1.3) }, { transform: 'none', ...ring(1.3, false) }]);
            el.classList.remove('is-wipe');
        },
    },
    punch: {
        shut: { clipPath: 'inset(0 0 100% 0)' },
        open: (el, T) => {
            el.style.clipPath = 'none';
            return play(el, p => ({ transform: `scale(${(1.6 - 0.6 * p).toFixed(3)})`, filter: `blur(${(0.3 * (1 - p)).toFixed(3)}em)` }), T.unfurl, settle);
        },
    },
};
// The largest flash scale that leaves a margin around the box.
export function popFit(root: HTMLElement, box: HTMLElement, want: number) {
    const r = root.getBoundingClientRect(), b = box.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
    const cy = b.top + b.height / 2 - r.top, margin = 0.06 * r.height;
    return Math.min(want, (2 * (cy - margin)) / h, (r.width - 2 * margin) / w).toFixed(3);
}
// The size knobs, as the CSS variables they set.
const SIZES = { logoK: '--logo-k', nameK: '--name-k', nlK: '--nl-k', tagK: '--tag-k', tagNlK: '--tagnl-k', sndK: '--snd-k', gapK: '--gap-k', padK: '--pad-k', blur: '--blur', dim: '--dim' };
// Sets the sizes, then shrinks the copy until every line fits on screen.
export function fitIntro(root: HTMLElement, T: Timing) {
    const text = root.querySelector<HTMLElement>('.intro-text');
    if (!text)
        return;
    for (const [k, name] of Object.entries(SIZES))
        root.style.setProperty(name, String(T[k] ?? 1));
    text.style.removeProperty('--copy-k');
    const badge = root.dataset.layout ? null : text.querySelector<HTMLElement>('.intro-badge');
    const foot = text.querySelector<HTMLElement>('.intro-foot');
    // A refit can land in the pop; the fit measures the box at rest.
    // No paint comes before the restore, so nothing shows.
    const posed = [text, badge].filter((el): el is HTMLElement => !!el?.style.transform), held = posed.map(el => el.style.transform);
    posed.forEach(el => { el.style.transform = ''; });
    let k = 1;
    try {
        for (let i = 0; i < 4; i++) {
            const r = root.getBoundingClientRect(), t = text.getBoundingClientRect();
            const top = badge ? badge.getBoundingClientRect().bottom : t.top;
            const last = foot ? foot.previousElementSibling : text.lastElementChild;
            // The subtitle's Y knob can lift it above the foot, so it sets the limit.
            const lifted = foot?.querySelector<HTMLElement>('.intro-tag') || foot;
            const limit = foot ? Math.min(foot.getBoundingClientRect().top, lifted!.getBoundingClientRect().top) - 16 : r.bottom - 24;
            const tall = Math.max(0.1, limit - top) / Math.max(1, last!.getBoundingClientRect().bottom - top);
            // A word wider than its box overflows; the title then shrinks too.
            const wide = Math.min(1, ...[...text.children, ...(foot?.children || [])].map(el => el.clientWidth && el.scrollWidth > el.clientWidth ? el.clientWidth / el.scrollWidth : 1));
            if (tall >= 1 && wide >= 1)
                break;
            k = Math.max(0.4, k * Math.min(tall, wide));
            text.style.setProperty('--copy-k', k.toFixed(3));
        }
    }
    finally {
        posed.forEach((el, i) => { el.style.transform = held[i]; });
    }
}
// The block's box at rest, in the intro's pixels: every line but the foot.
// Text lines count by their glyphs, so a wide empty box adds nothing.
function blockBox(text: HTMLElement, R: DOMRect) {
    let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
    for (const el of Array.from(text.children) as HTMLElement[]) {
        if (el.matches('.intro-foot') || !el.offsetHeight)
            continue;
        const rg = document.createRange();
        rg.selectNodeContents(el);
        const g = el.matches('.intro-badge') ? el.getBoundingClientRect() : rg.getBoundingClientRect(), e = el.getBoundingClientRect();
        if (!g.width)
            continue;
        l = Math.min(l, g.left);
        r = Math.max(r, g.right);
        t = Math.min(t, e.top, g.top);
        b = Math.max(b, e.bottom, g.bottom);
    }
    return { l: l - R.left, r: r - R.left, t: t - R.top, b: b - R.top };
}
// Places the logo, the lines and the access row as one block.
// Its middle sits at 47 % of the height, its box centred, clear of the foot.
// It runs before the flash, so the logo holds its point through every beat.
// The copy starts at full size and shrinks only when the block cannot fit.
// The layouts that wrap the lines in one column; INNER keeps the logo inside it.
const WRAPS = ['row', 'plate', 'band', 'bleed', 'spine', 'frame', 'split', 'seal', 'bookends', 'foot', 'masthead', 'crash', 'flood', 'brick', 'eave', 'straddle', 'counter', 'letterhead', 'flag', 'pillars', 'coin', 'starboard', 'horizon', 'spread', 'tab', 'flip', 'quad', 'tape', 'teletype'], INNER = ['plate', 'spine', 'frame', 'bookends', 'foot', 'masthead', 'flood', 'eave', 'flag', 'coin', 'starboard', 'spread', 'tab', 'tape', 'teletype'];
// ROLL is the one public rotation; a new layout joins it only on Tom's word.
// One layout a day, in this order, from 14 December, local time; every toy shows the same one.
// The keepers (Tom, 2026-12-14): "plate is a favourite", "archive the rest for now".
const ROLL = ['plate', 'bleed', 'foot', 'monument', 'crash', 'eave', 'counter', 'starboard', 'seal'];
// The tester steps the keepers only; its menu lists the archive apart.
const KEEP = ['stack', ...ROLL];
// Off for now (Tom, 2026-12-14): out of the rotation, apart from the archive in the tester.
const OFF = ['flood'];
const ROLL_START = Date.UTC(2026, 11, 14);
// The day's layout: the visitor's own date picks it.
const dayLayout = (d = new Date()) => {
    const days = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - ROLL_START) / 864e5);
    return ROLL[((days % ROLL.length) + ROLL.length) % ROLL.length];
};
// The shortlists for the flash and the background (Tom, 2026-12-14).
const FX_SHORT = ['shutter'], BG_SHORT = ['none', 'wash', 'corner'], BG_RARE = ['steps'];
// The background roll: none, wash or corner alike; steps one load in ten.
const rollBg = () => (Math.random() < 0.1 ? 'steps' : ['', 'wash', 'corner'][Math.floor(Math.random() * 3)]);
// The rotation has no end date; a date here brings the old column back after it.
const ROLL_UNTIL = Infinity;
// The layout groups (Tom, 2026-12-14); a highlight layout also sits in one of the other two.
const GROUPS: Record<string, string[]> = {
    highlight: ['band', 'bleed', 'split', 'seal', 'spine', 'masthead', 'crash', 'flood', 'eave', 'straddle', 'letterhead', 'flag', 'pillars', 'board', 'horizon', 'tab', 'tape', 'quad'],
    off: ['plate', 'bleed', 'spine', 'frame', 'split', 'foot', 'masthead', 'flood', 'eave', 'straddle', 'counter', 'letterhead', 'starboard', 'tab', 'quad'],
    centre: ['band', 'seal', 'bookends', 'crest', 'monument', 'echo', 'crash', 'signoff', 'watermark', 'twin', 'brick', 'flag', 'pillars', 'pattern', 'coin', 'podium', 'overlap', 'swap', 'board', 'horizon', 'spread', 'tape', 'flip', 'raster'],
    // Trad: the centred column, refreshed.
    trad: ['signoff', 'watermark', 'twin', 'podium', 'overlap', 'swap'],
    // Fabled: free readings of Signal Stim.
    fabled: ['echo', 'crash', 'flood', 'flag', 'pillars', 'pattern', 'coin', 'tape', 'flip', 'quad', 'raster', 'live', 'flap', 'lens', 'scanner', 'slice', 'teletype', 'trail'],
};
const FREE = ['split', 'bleed', 'seal', 'spine', 'frame', 'bookends', 'foot', 'masthead', 'crash', 'flood', 'eave', 'straddle', 'counter', 'letterhead', 'flag', 'pillars', 'brick', 'starboard', 'horizon', 'spread', 'tab', 'quad', 'teletype'];
// Splits a line's own text into letter boxes, one group a word.
function letters(el: HTMLElement) {
    const node = [...el.childNodes].find(n => n.nodeType === 3 && (n.textContent || '').trim());
    if (!node)
        return;
    const frag = document.createDocumentFragment();
    for (const word of (node.textContent || '').trim().split(/\s+/)) {
        const w = Object.assign(document.createElement('span'), { className: 'intro-w' });
        for (const ch of word)
            w.append(Object.assign(document.createElement('span'), { className: 'intro-ch', textContent: ch }));
        frag.append(w);
    }
    node.replaceWith(frag);
}
// The menu's icon modules and Flap read the pinned GSAP global.
const GSAP_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/';
const script = (src: string) => new Promise<void>((ok, no) => {
    document.head.append(Object.assign(document.createElement('script'), { src, onload: () => ok(), onerror: () => no(new Error(src)) }));
});
let gsapUp: Promise<any> | null = null;
const loadGsap = () => (gsapUp ||= ((globalThis as any).gsap ? Promise.resolve() : script(GSAP_CDN + 'gsap.min.js'))
    .then(() => script(GSAP_CDN + 'MorphSVGPlugin.min.js').catch(() => { })).then(() => (globalThis as any).gsap));
const snap = (v: number, s: number) => Math.round(v / s) * s;
// The exit calls liveOff, so no ticker outlives the intro.
let liveOff: (() => void) | null = null;
// Live: the toy's menu icon plays in full colour; the pointer drives it.
async function live(root: HTMLElement, id: string) {
    try {
        const [m] = await Promise.all([import(new URL(`./menu/icons/${id}.js`, import.meta.url).href), loadGsap()]);
        const badge = root.querySelector<HTMLElement>('.intro-badge');
        if (!badge || !root.isConnected)
            return;
        const host = Object.assign(document.createElement('span'), { className: 'toy intro-live', id });
        host.innerHTML = '<span class="obj"><svg aria-hidden="true"></svg></span>';
        const svg = host.querySelector('svg')!;
        for (const [k, v] of Object.entries(m.attrs || { viewBox: '0 0 128 128' }))
            svg.setAttribute(k, String(v));
        svg.innerHTML = m.markup || '';
        // The menu frames an icon to its data-box.
        const box = svg.dataset.box?.split(' ').map(Number);
        if (box) {
            const side = Math.max(box[2], box[3]) * 128 / 110;
            svg.setAttribute('viewBox', `${box[0] + box[2] / 2 - side / 2} ${box[1] + box[3] / 2 - side / 2} ${side} ${side}`);
        }
        badge.append(host);
        const toy = m.draw?.(svg) || {};
        svg.classList.add('live');
        root.classList.add('has-live');
        // The whole screen maps onto the icon's box.
        const at = (e: PointerEvent) => {
            const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal, c = (t: number) => Math.min(1, Math.max(0, t));
            return [v.x + c((e.clientX - r.left) / r.width) * v.width, v.y + c((e.clientY - r.top) / r.height) * v.height];
        };
        const loop = toy.enter ? null : toy.play?.();
        toy.enter?.(null);
        const move = (e: PointerEvent) => toy.move?.(at(e));
        // The intro lets the pointer through, so the window hears it.
        addEventListener('pointermove', move);
        liveOff = () => {
            removeEventListener('pointermove', move);
            toy.leave?.();
            loop?.kill();
            toy.rest?.();
        };
    }
    catch (err) {
        // The mask emblem stays when the icon cannot load.
        console.warn('intro live icon', err);
    }
}
// Flap: each letter box runs through glyphs, 15 a second, then lands.
async function flap(name: HTMLElement) {
    const gsap = await loadGsap().catch(() => null);
    if (!gsap)
        return;
    const GL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const spin = (ch: HTMLElement, turns: number, delay = 0) => {
        if (ch.classList.contains('is-spin'))
            return;
        const end = (ch.dataset.c ||= ch.textContent || ''), o = { k: 0 };
        let last = -1;
        ch.classList.add('is-spin');
        gsap.to(o, {
            k: turns, duration: turns / 15, delay, ease: `steps(${turns})`,
            onUpdate: () => {
                if (o.k === last)
                    return;
                last = o.k;
                ch.textContent = GL[Math.floor(Math.random() * GL.length)];
            },
            onComplete: () => {
                ch.textContent = end;
                ch.classList.remove('is-spin');
            },
        });
    };
    name.querySelectorAll<HTMLElement>('.intro-ch').forEach((ch, i) => {
        spin(ch, 8 + 3 * i, 0.4);
        ch.addEventListener('pointerenter', () => spin(ch, 7));
    });
}
// Stacked copies of the name; --k numbers them from the top copy.
function copies(name: HTMLElement, n: number) {
    const t = name.textContent || '';
    name.setAttribute('aria-label', t);
    for (let k = 0; k < n; k++) {
        const c = Object.assign(document.createElement('span'), { className: 'intro-cut', textContent: t });
        c.setAttribute('aria-hidden', 'true');
        c.style.setProperty('--k', String(k));
        name.append(c);
    }
}
// The animated layouts: each one moves in steps, or on the pointer only.
// Dress: the letters and copies an animated layout needs; nothing moves yet.
function dress(root: HTMLElement, layout: string, name: HTMLElement) {
    if (layout === 'flap' || layout === 'teletype') {
        name.setAttribute('aria-label', name.textContent || '');
        letters(name);
        name.querySelectorAll<HTMLElement>('.intro-ch').forEach((ch, i, all) => {
            ch.style.setProperty('--i', String(i));
            root.style.setProperty('--n', String(all.length));
        });
    }
    if (layout === 'teletype')
        name.parentElement?.querySelectorAll<HTMLElement>(':scope > :not(.intro-name, .intro-badge)').forEach((el, k) => el.style.setProperty('--k', String(k)));
    if (layout === 'slice')
        copies(name, 3);
    if (layout === 'trail')
        copies(name, 5);
}
function animate(root: HTMLElement, layout: string, name: HTMLElement, id: string) {
    dress(root, layout, name);
    const still = RM.matches;
    // The intro lets the pointer through, so the window hears it.
    const on = (fn: (e: PointerEvent, R: DOMRect) => void, leave = () => { }) => {
        const off = () => {
            removeEventListener('pointermove', move);
            document.documentElement.removeEventListener('pointerleave', leave);
        };
        const move = (e: PointerEvent) => (root.isConnected ? fn(e, root.getBoundingClientRect()) : off());
        addEventListener('pointermove', move);
        document.documentElement.addEventListener('pointerleave', leave);
    };
    if (still)
        return;
    if (layout === 'live')
        void live(root, id);
    if (layout === 'flap')
        void flap(name);
    // Lens: the white box leaves the logo and follows the pointer on a grid.
    if (layout === 'lens') {
        const lens = Object.assign(document.createElement('i'), { className: 'intro-lens' });
        root.append(lens);
        on((e, R) => {
            const c = lens.offsetWidth / 2;
            root.classList.add('is-lens');
            lens.style.translate = `${snap(e.clientX - R.left - c, c)}px ${snap(e.clientY - R.top - c, c)}px`;
        }, () => root.classList.remove('is-lens'));
    }
    // Scanner: a white bar steps down the screen; the pointer takes it over.
    if (layout === 'scanner') {
        const bar = Object.assign(document.createElement('i'), { className: 'intro-sweep' });
        root.append(bar);
        on((e, R) => {
            const h = bar.offsetHeight;
            bar.style.animation = 'none';
            bar.style.translate = `0 ${snap(e.clientY - R.top - h / 2, h / 2)}px`;
        }, () => {
            bar.style.animation = '';
            bar.style.translate = '';
        });
    }
    // Slice: the pointer's x sets how far the three cuts stand apart.
    if (layout === 'slice')
        on((e, R) => name.style.setProperty('--sx', `${snap(((e.clientX - R.left) / R.width - 0.5) * 0.8, 0.1).toFixed(2)}em`));
    // Trail: the copies fan out away from the pointer, in 2 px steps.
    if (layout === 'trail')
        on(e => {
            const r = name.getBoundingClientRect(), q = (v: number) => snap(Math.max(-16, Math.min(16, v / 30)), 2);
            name.style.setProperty('--ex', `${-q(e.clientX - r.left - r.width / 2)}px`);
            name.style.setProperty('--ey', `${-q(e.clientY - r.top - r.height / 2)}px`);
        });
}
// The test strip (?introlayout): steps the toy and the layout, strips the Dutch lines.
// It holds the intro until Start; H hides the strip.
// Shape: the DOM a layout needs, built from the plain lines.
function shape(text: HTMLElement, layout: string, info: any, bare: boolean) {
    const nameEl = text.querySelector<HTMLElement>('.intro-name'), nl = text.querySelector<HTMLElement>('.intro-nl');
    // A wrapped layout holds its lines in one column.
    if (WRAPS.includes(layout)) {
        const col = Object.assign(document.createElement('div'), { className: 'intro-lines' });
        col.append(...Array.from(text.children).filter(el => INNER.includes(layout) || !el.matches('.intro-emblem, .intro-badge')));
        text.append(col);
    }
    if (!nameEl || !info)
        return;
    if (layout === 'coin')
        coin(nameEl, info.name, (!bare && info.nl) || info.name);
    if (layout === 'board' || layout === 'spread')
        letters(nameEl);
    if (nl && layout === 'spread')
        letters(nl);
    if (layout === 'tape') {
        tape(nameEl, info.name);
        if (nl && info.nl)
            tape(nl, info.nl);
    }
}
interface ThumbKit { snap: HTMLElement; T: Timing; info: any; bare: boolean; }
let thumbKit: ThumbKit | null = null;
// A thumb is the intro at 960 by 600, built and fitted, then drawn at an eighth.
function thumb(kit: ThumbKit, real: HTMLElement, layout: string, view: HTMLElement, bg = real.dataset.bg || '') {
    const mini = Object.assign(document.createElement('div'), { className: 'intro is-live intro-thumb' });
    mini.style.cssText = real.style.cssText;
    for (const k of ['look', 'variety'])
        if (real.dataset[k])
            mini.dataset[k] = real.dataset[k];
    if (layout)
        mini.dataset.layout = layout;
    if (bg && bg !== 'none')
        mini.dataset.bg = bg;
    const text = kit.snap.cloneNode(true) as HTMLElement, name = text.querySelector<HTMLElement>('.intro-name'), emb = text.querySelector<HTMLElement>('.intro-emblem');
    mini.append(text);
    view.append(mini);
    shape(text, layout, kit.info, kit.bare);
    if (name && kit.info)
        dress(mini, layout, name);
    if (emb) {
        const badge = Object.assign(document.createElement('span'), { className: 'intro-badge' });
        emb.before(badge);
        badge.append(emb);
    }
    text.querySelector<HTMLElement>('.intro-lines')?.append(...text.querySelectorAll<HTMLElement>(':scope > .acc, :scope > .intro-snd'));
    text.style.opacity = '1';
    text.classList.add('is-lines');
    // The fit measures the full-size box; the scale comes after it.
    fitIntro(mini, kit.T);
    placeBlock(mini);
    mini.style.transform = 'scale(0.125)';
}
// ?introflash=<name or number> plays a trial entry flash; no public page plays one.
const FLASHES = ['slam', 'shutter', 'strobe', 'slats', 'burst'];
// The backgrounds: the toy's ink behind the lines. ?introbg=<name or number> picks one.
const BGS = ['wash', 'floor', 'spot', 'corner', 'steps'];
// The base: what a page plays when its address names nothing.
// flash: '' is Pop, the box that blows up and snaps. text: '' follows the flash. bg: '' is none.
// Shutter is the base flash (Tom, 2026-12-14).
const BASE = { flash: 'shutter', text: '', bg: '' };
const named = (list: string[], q: string) => (list.includes(q) ? q : list[Number(q) - 1] || '');
function entryFlash() {
    const q = new URLSearchParams(location.search).get('introflash') || '';
    return q === 'pop' ? null : named(FLASHES, q) || named(FLASHES, BASE.flash) || null;
}
// A negative name shows in black and white only (Tom, 2026-12-14: "not monotone, b/w").
// Grey copies on top do it, only where the letters are.
// The first takes the colour out; burn and dodge pairs then push each tone to black or white.
function mono(name: HTMLElement) {
    const cs = getComputedStyle(name);
    if (cs.mixBlendMode !== 'difference' || name.nextElementSibling?.classList.contains('intro-mono'))
        return;
    // A name in the flow keeps its place; the copies sit on it.
    const place = cs.position === 'absolute' ? {} : { position: 'absolute', left: `${name.offsetLeft}px`, top: `${name.offsetTop}px`, width: `${name.offsetWidth + 1}px`, margin: '0', boxSizing: 'border-box' };
    let after = name;
    for (const kind of ['sat', 'burn', 'dodge', 'burn', 'dodge']) {
        const copy = name.cloneNode(true) as HTMLElement;
        copy.classList.add('intro-mono', `is-${kind}`);
        copy.classList.remove('is-wipe', 'is-band', 'is-ink', 'is-arriving');
        copy.setAttribute('aria-hidden', 'true');
        copy.removeAttribute('id');
        // The copy shows whole, whatever the reveal left on the name.
        Object.assign(copy.style, { clipPath: 'none', transform: '', visibility: '' }, place);
        after.after(copy);
        after = copy;
    }
}
// Film trial (?introfilm): motion blur on Shutter's bars.
const introFilm = () => new URLSearchParams(location.search).has('introfilm');
// Grain trial (?intrograin): still grain in the background's ink.
const introGrain = () => new URLSearchParams(location.search).has('intrograin');
function introBg() {
    const q = new URLSearchParams(location.search).get('introbg') || '';
    return q === 'none' ? '' : named(BGS, q) || named(BGS, BASE.bg);
}
// ?introtext=<name> picks the lines' flash; base keeps the variety's own.
// With ?introflash alone, the lines match the icon flash.
function textFlashName() {
    const q = new URLSearchParams(location.search).get('introtext') || '';
    return q === 'base' ? null : named(FLASHES, q) || named(FLASHES, BASE.text) || entryFlash();
}
interface Entry { root: HTMLElement; badge: HTMLElement; box: (on: boolean) => void; T: Timing; }
interface Spot { x: number; y: number; w: number; h: number; W: number; H: number; }
// The logo box, in the intro's own pixels.
const spot = (root: HTMLElement, badge: HTMLElement): Spot => {
    const a = root.getBoundingClientRect(), b = badge.getBoundingClientRect();
    return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height, W: a.width, H: a.height };
};
// A flash part sits under the lines; r places it over the logo box.
const fxPart = (root: HTMLElement, cls: string, r?: { x: number; y: number; w: number; h: number }) => {
    const el = Object.assign(document.createElement('i'), { className: `intro-fx ${cls}` });
    if (r)
        Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
    root.append(el);
    return el;
};
const fr = (n: number) => (n * 1000) / FPS;
// Outlines in the toy's ink leave the box and grow.
const echo = (root: HTMLElement, r: Spot, sizes: number[], n: number) => sizes.forEach((to, k) => {
    const el = fxPart(root, 'intro-fx-ring', r);
    play(el, p => ({ transform: `scale(${(1 + (to - 1) * p).toFixed(3)})`, opacity: p < 1 ? 1 : 0 }), fr(n + 2 * k), settle).then(() => el.remove());
});
// Each flash ends with the white box on, at size, with no transform.
const ENTRY: Record<string, (c: Entry) => Promise<void>> = {
    // Slam: the glass goes white, the box drops in three sizes and lands.
    async slam({ root, badge, box, T }) {
        const s = Number(popFit(root, badge, T.popScale)), r = spot(root, badge), glass = fxPart(root, 'intro-fx-glass');
        box(true);
        badge.style.transform = `scale(${s})`;
        await wait(1);
        glass.remove();
        await wait(2);
        for (const k of [0.66, 0.33]) {
            badge.style.transform = `scale(${(s ** k).toFixed(3)})`;
            await wait(1);
        }
        badge.classList.add('is-stamp');
        echo(root, r, [1.7, 2.6], 6);
        // The box lands at size and stays still (Tom, 2026-12-14).
        badge.style.transform = '';
    },
    // Shutter: a white screen shuts to a band, then to the box; ink trails it.
    async shutter({ root, badge, box }) {
        const r = spot(root, badge), b = r.H - r.y - r.h, right = r.W - r.x - r.w;
        const ink = fxPart(root, 'intro-fx-glass is-ink'), white = fxPart(root, 'intro-fx-glass');
        // Film: a holder blurs both bars, down the screen, then across it.
        const blur = introFilm() ? fxPart(root, 'intro-fx-blur') : null;
        if (blur) {
            blur.style.filter = 'url(#intro-blur-y)';
            blur.append(ink, white);
        }
        box(true);
        const shut = async (el: HTMLElement, lag: number) => {
            await wait(2 + lag);
            await play(el, p => ({ clipPath: `inset(${(r.y * p).toFixed(1)}px 0 ${(b * p).toFixed(1)}px 0)` }), fr(5), accel);
            await wait(1);
            if (blur && !lag)
                blur.style.filter = 'url(#intro-blur-x)';
            await play(el, p => ({ clipPath: `inset(${r.y}px ${(right * p).toFixed(1)}px ${b}px ${(r.x * p).toFixed(1)}px)` }), fr(5), accel);
            el.remove();
        };
        await Promise.all([shut(white, 0), shut(ink, 2)]);
        blur?.remove();
    },
    // Strobe: the box blinks white and ink as it closes in.
    async strobe({ root, badge, box, T }) {
        const s = Number(popFit(root, badge, T.popScale));
        box(true);
        const beats: [number, string][] = [[s, 'w'], [0, ''], [s ** 0.6, 'i'], [0, ''], [s ** 0.3, 'w'], [0, ''], [1, 'i'], [1, 'i']];
        for (const [k, ink] of beats) {
            badge.style.visibility = ink ? '' : 'hidden';
            badge.classList.toggle('is-inkbox', ink === 'i');
            if (k)
                badge.style.transform = `scale(${k.toFixed(3)})`;
            await wait(1);
        }
        badge.classList.remove('is-inkbox');
        badge.style.transform = '';
    },
    // Slats: six bars run in from both sides and stack into the box.
    async slats({ root, badge, box }) {
        const r = spot(root, badge), n = 6, h = r.h / n;
        // The emblem stays dark, so the bars cut it out as they land.
        badge.classList.add('is-flash');
        const bars = Array.from({ length: n }, (_, k) => {
            const el = fxPart(root, `intro-fx-slat${k % 3 === 1 ? ' is-ink' : ''}`, { x: r.x, y: r.y + k * h, w: r.w, h: h + 0.5 });
            const from = (k % 2 ? 1 : -1) * r.W;
            el.style.transform = `translateX(${from}px)`;
            return { el, run: wait(k).then(() => play(el, p => ({ transform: `translateX(${(from * (1 - p)).toFixed(1)}px)` }), fr(5), settle)) };
        });
        await Promise.all(bars.map(b => b.run));
        await wait(2);
        box(true);
        bars.forEach(b => b.el.remove());
    },
    // Burst: the box pops from a point; ink outlines and white rays fly out.
    async burst({ root, badge, box }) {
        const r = spot(root, badge), cx = r.x + r.w / 2, cy = r.y + r.h / 2, len = r.w * 0.5;
        box(true);
        badge.style.transform = 'scale(0.3)';
        await wait(1);
        echo(root, r, [1.9, 3, 4.4], 7);
        for (let k = 0; k < 8; k++) {
            const el = fxPart(root, 'intro-fx-ray', { x: cx, y: cy - r.w * 0.03, w: len, h: r.w * 0.06 });
            play(el, p => ({ transform: `rotate(${k * 45 + 22.5}deg) translateX(${(r.w * (0.8 + 1.6 * p)).toFixed(1)}px) scaleX(${(1 - p).toFixed(3)})` }), fr(8), settle).then(() => el.remove());
        }
        badge.style.transform = '';
    },
};
function testStrip(root: HTMLElement, id: string, layout: string, bare: boolean) {
    const fab = GROUPS.fabled, order = ['stack', ...new Set([...GROUPS.trad, ...GROUPS.centre.filter(n => !fab.includes(n)), ...GROUPS.off.filter(n => !fab.includes(n)), ...fab])].filter(n => KEEP.includes(n));
    const group = OFF.includes(layout) ? 'off for now' : !KEEP.includes(layout || 'stack') ? 'archive' : fab.includes(layout) ? 'fabled' : GROUPS.trad.includes(layout) ? 'trad' : GROUPS.off.includes(layout) ? 'off centre' : GROUPS.centre.includes(layout) ? 'centre' : 'old column';
    const bar = Object.assign(document.createElement('div'), { className: 'intro-test' });
    bar.innerHTML = '<span><button data-t="-1" aria-label="Previous toy">&#9666;</button><b data-toy></b><button data-t="1" aria-label="Next toy">&#9656;</button></span>'
        + '<button data-pick aria-expanded="false" aria-label="Pick a layout"><span data-lay></span> <i></i> &#9662;</button>'
        + '<button data-fxpick aria-label="Pick a flash"><span data-fx></span> &#9662;</button><button data-bgpick aria-label="Pick a background"><span data-bg></span> &#9662;</button>'
        + '<button data-text>Text</button><button data-cut>Cut</button><button data-cuts>Copy cuts</button><button data-bare>Bare</button><button data-grain>Grain</button><button data-film>Film</button><button data-again>Replay</button><button data-start>Start</button>';
    // The layout name comes from the address, so it goes in as text.
    const put = (sel: string, t: string) => { bar.querySelector(sel)!.textContent = t; };
    put('[data-toy]', id);
    put('[data-lay]', layout || 'stack');
    // Cuts: layouts Tom marks for the archive. X cuts this one and moves on; the steps skip a cut layout.
    const CUT = 'intro-test-cut';
    let cuts: string[] = [];
    try {
        cuts = JSON.parse(localStorage.getItem(CUT) || '[]');
    } catch { /* No storage: the cuts last for this page only. */ }
    const isCut = cuts.includes(layout || 'stack');
    const kept = () => order.filter(n => !cuts.includes(n) || n === (layout || 'stack'));
    bar.querySelector('[data-cut]')!.setAttribute('aria-pressed', String(isCut));
    put('i', group);
    const fx = entryFlash() || 'pop', fxs = ['pop', ...FLASHES];
    put('[data-fx]', `flash ${fx}`);
    const bgNow = introBg() || 'none', bgs = [...BG_SHORT, ...BG_RARE, ...BGS.filter(n => !BG_SHORT.includes(n) && !BG_RARE.includes(n))];
    put('[data-bg]', `bg ${bgNow}`);
    // Text: the lines match the icon flash.
    const matched = new URLSearchParams(location.search).get('introtext') !== 'base';
    bar.querySelector('[data-text]')!.setAttribute('aria-pressed', String(matched));
    bar.querySelector('[data-bare]')!.setAttribute('aria-pressed', String(bare));
    bar.querySelector('[data-film]')!.setAttribute('aria-pressed', String(introFilm()));
    bar.querySelector('[data-grain]')!.setAttribute('aria-pressed', String(introGrain()));
    root.append(bar);
    // Only a toy with every line is a test toy.
    let ids: string[] = [];
    void allToys().then(toys => {
        ids = Object.entries(toys || {}).filter(([, t]: [string, any]) => t && t.nl && t.ipa && t.tag && t.tagNl && t.emblem && t.version && !t.archive).map(([k]) => k);
        const b = bar.querySelector('[data-toy]');
        if (b && toys?.[id]?.name)
            b.textContent = toys[id].name;
    });
    const go = (toy: string, lay: string, b: boolean, f = fx, m = matched, g = bgNow) => {
        const u = new URL(`../${toy}/`, location.href), q = new URLSearchParams(location.search);
        q.set('introlayout', lay);
        if (m)
            q.delete('introtext');
        else
            q.set('introtext', 'base');
        q.set('introflash', f);
        q.set('introbg', g);
        if (b)
            q.set('introbare', '1');
        else
            q.delete('introbare');
        u.search = q.toString();
        location.href = u.href;
    };
    const step = (list: string[], cur: string, d: number) => list[(Math.max(list.indexOf(cur), d > 0 ? -1 : 0) + d + list.length) % list.length] || cur;
    // The picker: every layout as a thumb, by group; it sits outside the intro.
    // A thumb is an intro of its own, so the page's layout rules must not reach it.
    // Each menu shows Tom's shortlist first, then the archive.
    const archive = (all: string[], ...lists: string[][]) => [...new Set(all)].filter(n => !lists.flat().includes(n));
    const menus: Record<string, [string, string[]][]> = {
        lay: [['Shortlist', KEEP], ['Off for now', OFF], ['Archive', archive([...GROUPS.trad, ...GROUPS.centre, ...GROUPS.off, ...fab], KEEP, OFF)]],
        fx: [['Shortlist', FX_SHORT], ['Archive', archive(fxs, FX_SHORT)]],
        bg: [['Shortlist', BG_SHORT], ['Rare, one load in ten', BG_RARE], ['Archive', archive(bgs, BG_SHORT, BG_RARE)]],
    };
    let panel: HTMLElement | null = null, kind = '';
    const pickBtn = bar.querySelector<HTMLElement>('[data-pick]')!;
    // lay: layouts as thumbs. bg: this layout on each background. fx: names only.
    const pick = (want: string) => {
        const open = want !== '' && !(panel && kind === want);
        panel?.remove();
        panel = null;
        kind = open ? want : '';
        pickBtn.setAttribute('aria-expanded', String(kind === 'lay'));
        if (!open)
            return;
        const sets = menus[want];
        const cur = want === 'lay' ? layout || 'stack' : want === 'fx' ? fx : bgNow;
        const box = panel = Object.assign(document.createElement('div'), { className: 'intro-pick' });
        const todo: [string, HTMLElement][] = [];
        for (const [label, names] of sets) {
            box.append(Object.assign(document.createElement('h6'), { textContent: label }));
            const grid = Object.assign(document.createElement('div'), { className: 'intro-pick-grid' });
            for (const n of names) {
                const cell = Object.assign(document.createElement('button'), { className: 'intro-pick-cell' }), view = document.createElement('span');
                cell.dataset.lay = n;
                if (want === 'fx')
                    cell.classList.add('is-plain');
                if (want === 'lay' && cuts.includes(n))
                    cell.classList.add('is-cut');
                if (n === cur)
                    cell.setAttribute('aria-current', 'true');
                cell.append(view, Object.assign(document.createElement('b'), { textContent: n }));
                grid.append(cell);
                todo.push([n, view]);
            }
            box.append(grid);
        }
        box.addEventListener('click', e => {
            const cell = (e.target as HTMLElement).closest<HTMLElement>('[data-lay]');
            const n = cell?.dataset.lay || '';
            if (n && want === 'lay')
                go(id, n, bare);
            if (n && want === 'fx')
                go(id, layout || 'stack', bare, n);
            if (n && want === 'bg')
                go(id, layout || 'stack', bare, fx, matched, n);
        });
        document.body.append(box);
        box.querySelector<HTMLElement>('[aria-current]')?.scrollIntoView({ block: 'center' });
        // Four thumbs a frame keep the panel quick to open.
        const draw = () => {
            if (panel !== box || !thumbKit)
                return;
            for (const [n, view] of todo.splice(0, 4))
                if (want === 'lay')
                    thumb(thumbKit, root, n === 'stack' ? '' : n, view);
                else if (want === 'bg')
                    thumb(thumbKit, root, layout, view, n);
            if (todo.length)
                requestAnimationFrame(draw);
        };
        requestAnimationFrame(draw);
    };
    let start = () => { };
    const held = new Promise<void>(r => { start = r; });
    // The chosen control: the menu opened last. L steps it, Shift+L steps back, P opens it.
    const SEL = 'intro-test-sel', kinds: Record<string, string> = { pick: 'lay', fxpick: 'fx', bgpick: 'bg' };
    let sel = 'lay';
    try {
        sel = sessionStorage.getItem(SEL) || 'lay';
    } catch { /* A page with no storage keeps the layout. */ }
    const mark = () => {
        for (const [attr, kind] of [['pick', 'lay'], ['fxpick', 'fx'], ['bgpick', 'bg']])
            bar.querySelector(`[data-${attr}]`)?.classList.toggle('is-sel', kind === sel);
    };
    mark();
    const act = (k: string) => {
        if (k === 'open')
            k = sel === 'fx' ? 'fxpick' : sel === 'bg' ? 'bgpick' : 'pick';
        if (kinds[k]) {
            sel = kinds[k];
            try {
                sessionStorage.setItem(SEL, sel);
            } catch { /* The choice then lasts for this page only. */ }
            mark();
        }
        if (k === 'next' || k === 'prev') {
            const d = k === 'next' ? 1 : -1;
            if (sel === 'fx')
                go(id, layout || 'stack', bare, step(fxs, fx, d));
            else if (sel === 'bg')
                go(id, layout || 'stack', bare, fx, matched, step(bgs, bgNow, d));
            else
                go(id, step(kept(), layout || 'stack', d), bare);
        }
        if (k === 'cut') {
            const cur = layout || 'stack';
            cuts = isCut ? cuts.filter(n => n !== cur) : [...cuts, cur];
            try {
                localStorage.setItem(CUT, JSON.stringify(cuts));
            } catch { /* See above. */ }
            // A new cut moves on to the next layout; an undone cut shows this one again.
            const rest = order.filter(n => !cuts.includes(n) || n === cur);
            go(id, isCut ? cur : step(rest, cur, 1), bare);
        }
        if (k === 'cuts')
            void navigator.clipboard?.writeText(cuts.join(', ')).then(() => put('[data-cuts]', 'Copied'));
        if (k === 'pick' || k === 'fxpick' || k === 'bgpick' || k === 'shut')
            pick(k === 'pick' ? 'lay' : k === 'fxpick' ? 'fx' : k === 'bgpick' ? 'bg' : '');
        if (k === 't-1' || k === 't1')
            go(step(ids, id, k === 't1' ? 1 : -1), layout || 'stack', bare);
        if (k === 'l-1' || k === 'l1')
            go(id, step(kept(), layout || 'stack', k === 'l1' ? 1 : -1), bare);
        if (k === 'film' || k === 'grain') {
            const u = new URL(location.href), p = `intro${k}`;
            if (u.searchParams.has(p))
                u.searchParams.delete(p);
            else
                u.searchParams.set(p, '1');
            location.href = u.href;
        }
        if (k === 'bare')
            go(id, layout || 'stack', !bare);
        if (k === 'f-1' || k === 'f1')
            go(id, layout || 'stack', bare, step(fxs, fx, k === 'f1' ? 1 : -1));
        if (k === 'again')
            location.reload();
        if (k === 'text')
            go(id, layout || 'stack', bare, fx, !matched);
        if (k === 'start') {
            removeEventListener('keydown', key, true);
            pick('');
            bar.remove();
            start();
        }
        if (k === 'hide')
            bar.hidden = !bar.hidden;
    };
    const KEYS: Record<string, string> = { ArrowUp: 't-1', ArrowDown: 't1', ArrowLeft: 'l-1', ArrowRight: 'l1', b: 'bare', B: 'bare', m: 'film', M: 'film', n: 'grain', N: 'grain', Enter: 'start', h: 'hide', H: 'hide', f: 'f1', F: 'f-1', r: 'again', R: 'again', t: 'text', T: 'text', l: 'next', L: 'prev', p: 'open', P: 'open', x: 'cut', X: 'cut', g: 'bgpick', G: 'bgpick', Escape: 'shut' };
    // The capture phase keeps these keys from the toy.
    const key = (e: KeyboardEvent) => {
        if (!KEYS[e.key] || e.ctrlKey || e.metaKey || e.altKey)
            return;
        e.preventDefault();
        e.stopPropagation();
        act(KEYS[e.key]);
    };
    addEventListener('keydown', key, true);
    for (const type of ['click', 'pointerdown', 'pointerup'])
        bar.addEventListener(type, e => {
            e.stopPropagation();
            const b = type === 'click' ? (e.target as HTMLElement).closest('button') : null;
            if (b)
                act(b.dataset.t ? `t${b.dataset.t}` : b.dataset.l ? `l${b.dataset.l}` : 'bare' in b.dataset ? 'bare' : 'cut' in b.dataset ? 'cut' : 'cuts' in b.dataset ? 'cuts' : 'film' in b.dataset ? 'film' : 'grain' in b.dataset ? 'grain' : 'again' in b.dataset ? 'again' : 'text' in b.dataset ? 'text' : 'pick' in b.dataset ? 'pick' : 'fxpick' in b.dataset ? 'fxpick' : 'bgpick' in b.dataset ? 'bgpick' : 'start');
        });
    return held;
}
// Tape: the line repeats as one long row; --n is one repeat, in percent of the row.
function tape(el: HTMLElement, s: string) {
    const unit = `${s.toUpperCase()} * `;
    const times = Math.ceil(240 / unit.length) + 1;
    el.dataset.tape = unit.repeat(times);
    el.style.setProperty('--n', String(100 / times));
}
// Coin: the name runs round the logo's top; the Dutch name runs round its foot.
function coin(name: HTMLElement, top: string, foot: string) {
    const n = Math.max(top.length, foot.length), fs = Math.min(150, Math.max(56, 1870 / n)), r = 390, rb = r + 0.7 * fs;
    const arc = (id: string, q: number, sweep: number) => `<path id="${id}" d="M ${500 - q},500 A ${q},${q} 0 0 ${sweep} ${500 + q},500"/>`;
    const run = (id: string, s: string, gap: string) => `<text text-anchor="middle" style="font-size:${fs.toFixed(0)}px;letter-spacing:${gap}"><textPath href="#${id}" startOffset="50%">${s.toUpperCase().replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`)}</textPath></text>`;
    // A small square marks each side, between the two names.
    const mark = (x: number) => `<rect x="${(x - 12).toFixed(0)}" y="488" width="24" height="24"/>`;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 1000 1000');
    svg.innerHTML = `<defs>${arc('coin-top', r, 1)}${arc('coin-foot', rb, 0)}</defs>${run('coin-top', top, '0.02em')}${run('coin-foot', foot, '0.08em')}${mark(500 - r - 0.35 * fs)}${mark(500 + r + 0.35 * fs)}`;
    name.append(svg);
}
// A layout's own sizes, measured from the lines.
function sizeLayout(root: HTMLElement) {
    const text = root.querySelector<HTMLElement>('.intro-text'), L = root.dataset.layout || '';
    if (!text)
        return;
    text.style.removeProperty('--row-logo');
    text.style.removeProperty('--name-k');
    const col = text.querySelector<HTMLElement>('.intro-lines'), name = text.querySelector<HTMLElement>('.intro-name');
    if (!name)
        return;
    const px = (v: number) => `${v.toFixed(1)}px`;
    // The name's glyph width at its plain size.
    const nameW = () => { const rg = document.createRange(); rg.selectNodeContents(name); return rg.getBoundingClientRect().width; };
    const fitName = (target: number, lo: number, hi: number) => { const w = nameW(); if (w) text.style.setProperty('--name-k', Math.min(hi, Math.max(lo, target / w)).toFixed(3)); };
    // Monument: the name is as wide as the logo. Bookends: as wide as the screen.
    if (L === 'monument')
        fitName((text.querySelector<HTMLElement>('.intro-badge') || text.querySelector<HTMLElement>('.intro-emblem'))?.offsetWidth || 0, 0.4, 3);
    // Crash: the name runs past both edges.
    if (L === 'crash')
        fitName(1.3 * root.clientWidth, 0.5, 6);
    if (L === 'bookends')
        fitName(0.9 * root.clientWidth, 0.5, 4);
    if (!col)
        return;
    const H = root.clientHeight, W = root.clientWidth, fs0 = parseFloat(getComputedStyle(name).fontSize) || 1;
    // Eave: the name spans the screen and hangs off the top edge.
    if (L === 'eave')
        fitName(0.9 * W, 0.5, 0.42 * H / fs0);
    // Straddle: the name ends inside the right edge.
    if (L === 'straddle')
        fitName(0.95 * W - col.offsetLeft - name.offsetLeft, 0.4, 1.6);
    // Quad: the name fills the room beside the four logos.
    if (L === 'quad')
        fitName(col.clientWidth, 0.4, 1.3);
    // Pillars: the name spans the screen, then stretches to 58 % of its height.
    text.style.removeProperty('--stretch');
    if (L === 'pillars') {
        fitName(0.94 * W, 0.3, Math.min(6, 0.58 * H / (0.74 * fs0)));
        if (name.offsetHeight)
            text.style.setProperty('--stretch', Math.max(1, 0.58 * H / name.offsetHeight).toFixed(3));
    }
    // Brick: each line is as wide as the name.
    if (L === 'brick') {
        fitName(Math.min(0.72 * W, 1.1 * H), 0.3, 0.24 * H / fs0);
        const wide = nameW();
        col.style.setProperty('--brick', px(wide));
        for (const el of col.querySelectorAll<HTMLElement>('.intro-nl, .intro-tag')) {
            el.style.fontSize = '';
            const rg = document.createRange();
            rg.selectNodeContents(el);
            const w = rg.getBoundingClientRect().width, f = parseFloat(getComputedStyle(el).fontSize);
            if (w)
                el.style.fontSize = px(Math.min(0.2 * H, Math.max(10, f * wide / w)));
        }
    }
    // Row: the logo is as tall as the lines. Its width changes their wrap, so the fit repeats.
    if (L === 'row')
        for (let i = 0; i < 3; i++)
            text.style.setProperty('--row-logo', px(Math.min(col.offsetHeight, 0.34 * root.clientWidth)));
    // Plate: the logo's box is as tall as the name's plate.
    if (L === 'plate')
        text.style.setProperty('--row-logo', px(name.offsetHeight / 1.28));
    // Spine: the name runs the column's full height.
    if (L === 'spine' && name.offsetHeight)
        text.style.setProperty('--name-k', Math.min(3.2, Math.max(0.5, col.clientHeight / name.offsetHeight)).toFixed(3));
}
export function placeBlock(root: HTMLElement) {
    sizeLayout(root);
    const text = root.querySelector<HTMLElement>('.intro-text');
    const big = text?.querySelector<HTMLElement>('.intro-badge') || text?.querySelector<HTMLElement>('.intro-name');
    if (!text || !big)
        return;
    for (const p of ['--origin', '--origin-x', '--dx'])
        root.style.removeProperty(p);
    const posed = [text, big].filter(el => el.style.transform), held = posed.map(el => el.style.transform);
    posed.forEach(el => { el.style.transform = ''; });
    try {
        const R = root.getBoundingClientRect(), H = R.height, W = R.width, gap = Math.min(30, Math.max(16, 0.028 * H));
        // A hidden probe resolves --origin to pixels.
        let probe = root.querySelector<HTMLElement>('.intro-probe');
        if (!probe) {
            probe = Object.assign(document.createElement('i'), { className: 'intro-probe' });
            root.append(probe);
        }
        const origin = probe.offsetHeight;
        // The foot: the highest of the tech tags, the loader, the foot's lines and the number.
        const foots = [...root.querySelectorAll<HTMLElement>('.intro-tech, .intro-stage, .intro-loader, .intro-foot .intro-tag, .intro-foot .intro-num, .intro > .intro-num')]
            .map(el => el.getBoundingClientRect()).filter(r => r.height > 0).map(r => r.top - R.top);
        const floor = Math.min(H, ...foots) - gap, ceil = 0.06 * H;
        text.style.removeProperty('--copy-k');
        const k = () => +(text.style.getPropertyValue('--copy-k') || 1);
        // A word wider than its line shrinks the copy.
        for (let i = 0; i < 3; i++) {
            const wide = Math.min(1, ...[...text.children].map(el => el.clientWidth && !el.querySelector('.intro-cut') && el.scrollWidth > el.clientWidth ? el.clientWidth / el.scrollWidth : 1));
            if (wide >= 1)
                break;
            text.style.setProperty('--copy-k', Math.max(0.4, k() * wide).toFixed(3));
        }
        for (let i = 0; i < 5; i++) {
            const box = blockBox(text, R), h = box.b - box.t;
            // A block taller than the room shrinks its copy; the logo keeps its size.
            // A free layout places its own parts; its height never shrinks the copy.
            if (h > floor - ceil + 1 && k() > 0.4 && !FREE.includes(root.dataset.layout || '')) {
                text.style.setProperty('--copy-k', Math.max(0.4, k() * (floor - ceil) / h).toFixed(3));
                continue;
            }
            const want = Math.min(floor - h / 2, Math.max(ceil + h / 2, 0.47 * H));
            root.style.setProperty('--origin', `${(origin + want - (box.t + box.b) / 2).toFixed(1)}px`);
            root.style.setProperty('--dx', `${(W / 2 - (box.l + box.r) / 2).toFixed(1)}px`);
            break;
        }
        // The column scales about the logo's centre, in the column's own box.
        const t = text.getBoundingClientRect(), g = big.getBoundingClientRect();
        root.style.setProperty('--origin-x', `${(g.left + g.width / 2 - t.left).toFixed(1)}px`);
    }
    finally {
        posed.forEach((el, i) => { el.style.transform = held[i]; });
    }
}
// ready is a promise; a fixed-hold variety holds at least T.hold ms before it clears.
// id, done and gate let the intro lab play any toy; pages leave them out.
// gate(phase) is awaited as each phase shows, so the lab can pause there.

// The pre-play gate holds before the intro plays and waits for Calm or Play.
function askGate(root: HTMLElement, accessRecord: unknown, resolvedId: string) {
    return new Promise<void>(resolve => {
        const wasHidden = root.getAttribute('aria-hidden');
        // Reveal the gate dialog to assistive technology while it is active.
        root.removeAttribute('aria-hidden');
        root.classList.add('is-gated');
        const gateEl = document.createElement('div');
        gateEl.className = 'intro-gate';
        gateEl.setAttribute('role', 'dialog');
        gateEl.setAttribute('aria-modal', 'true');
        gateEl.setAttribute('aria-labelledby', 'intro-gate-title');
        gateEl.innerHTML = `<div class="intro-gate-body">${gateHTML(accessRecord)}</div>`
            + `<div class="intro-gate-act"><button class="intro-gate-btn" type="button" data-go="calm">Play calm</button><span class="intro-gate-sl" aria-hidden="true">/</span><button class="intro-gate-btn" type="button" data-go="made">Play as made</button></div>`
            + `<label class="intro-gate-always"><input type="checkbox" data-always><span>Always calm</span></label>`;
        root.append(gateEl);
        const always = gateEl.querySelector<HTMLInputElement>('[data-always]');
        gateEl.querySelector<HTMLButtonElement>('[data-go="calm"]')?.focus({ preventScroll: true });
        gateEl.addEventListener('click', e => {
            const btn = (e.target as Element).closest<HTMLElement>('[data-go]');
            if (!btn)
                return;
            if (btn.dataset.go === 'calm') {
                if (always?.checked)
                    setCalm(true);
                else {
                    setSessionCalm(true);
                    if (resolvedId)
                        rememberGate(resolvedId, 'calm');
                }
            }
            else if (resolvedId)
                rememberGate(resolvedId, 'made');
            gateEl.remove();
            root.classList.remove('is-gated');
            if (wasHidden != null)
                root.setAttribute('aria-hidden', wasHidden);
            resolve();
        });
    });
}
/** @param {IntroOptions} [options] */
export async function intro({ ready = Promise.resolve(), min, timing = {}, id, gate = () => { }, soundNote = SOUND_NOTE, variety, nameFlash = false, textFlash = false, fill = null, access = true }: IntroOptions = {}) {
    const root = /** @type {HTMLElement | null} */ document.querySelector<HTMLElement>('.intro') as HTMLElement | null;
    if (!root)
        return;
    // The tier comes from toys.json, which this module fetches on load.
    if (!variety)
        variety = pickVariety((await entry(id))?.tier);
    const V = { ...(VARIETIES[variety] || VARIETIES[DEFAULT_VARIETY]) };
    const T = { ...tableOf(variety), ...timing };
    root.classList.add('is-live');
    root.dataset.variety = variety;
    if (V.look)
        root.dataset.look = V.look;
    // ?introlayout=<name> forces one layout; 'stack' is the old column.
    // A group name rolls one layout of that group.
    const asked = new URLSearchParams(location.search).get('introlayout'), pool = GROUPS[asked || ''];
    const tryLayout = pool ? pool[Math.floor(Math.random() * pool.length)] : asked;
    // ?introbare drops the translation lines: the Dutch name, its IPA, the Dutch motto.
    const bare = new URLSearchParams(location.search).has('introbare');
    // Signal shows the day's layout until ROLL_UNTIL; then the old column returns.
    const rolls = variety === 'signal' && Date.now() < ROLL_UNTIL;
    if (variety === 'signal' && !rolls && !tryLayout)
        V.reveal = undefined;
    const rolled = rolls ? dayLayout() : '';
    const layout = tryLayout === 'stack' ? '' : (tryLayout || rolled || V.layout || '');
    if (layout)
        root.dataset.layout = layout;
    // An address that names a background wins; else a rolling page rolls one.
    const bg = new URLSearchParams(location.search).has('introbg') ? introBg() : introBg() || (rolls ? rollBg() : '');
    if (bg)
        root.dataset.bg = bg;
    if (introGrain())
        root.dataset.grain = '';
    if (introFilm()) {
        // One blur along each axis; a moving bar takes the one on its path.
        root.insertAdjacentHTML('beforeend', '<svg class="intro-defs" width="0" height="0" aria-hidden="true" style="position:absolute"><filter id="intro-blur-y" x="0" y="-20%" width="100%" height="140%"><feGaussianBlur stdDeviation="0 26"/></filter><filter id="intro-blur-x" x="-20%" y="0" width="140%" height="100%"><feGaussianBlur stdDeviation="26 0"/></filter></svg>');
    }
    const text = /** @type {HTMLElement} */ root.querySelector<HTMLElement>('.intro-text') as HTMLElement;
    // A toy whose ready fails must not hold the intro for good.
    let isReady = false;
    const loaded = Promise.resolve(ready).catch(() => { }).then(() => { isReady = true; });
    const held = Promise.all([loaded, wait(frames(min ?? T.hold))]);
    // A test page holds the intro until Start.
    const tested = asked === null ? null : testStrip(root, id || toyId(), layout, bare);
    // The page itself counts for a part of the load: this script runs, then the page's own files land.
    progress(0.12);
    if (document.readyState === 'complete')
        progress(0.4);
    else
        addEventListener('load', () => progress(0.4), { once: true });
    // After the titles open, a toy that still loads shows the load line until it is ready.
    // grace: frames the toy gets first. A toy that is ready in time never shows the line.
    const loadHold = async (line: ReturnType<typeof loadLine>, grace: number) => {
        await Promise.race([loaded, wait(grace)]);
        if (isReady)
            return;
        line.show();
        await loaded;
        await line.fill();
    };
    const info = await entry(id), nameEl = text.querySelector<HTMLElement>('.intro-name');
    // The toy's accent inks the logo; without one it stays white.
    if (V.ink && info?.accent)
        root.style.setProperty('--ink', info.accent);
    // The lab's Static mode fills lines a toy lacks, so every line shows.
    if (fill && info)
        for (const k of Object.keys(fill))
            info[k] ||= fill[k];
    let nl = null;
    if (info && nameEl) {
        nameEl.textContent = info.name;
        let subEl = text.querySelector<HTMLElement>('.intro-sub');
        if (subEl && info.sub)
            subEl.textContent = info.sub;
        // A numbered toy shows its number in the flash box, not in a subtitle.
        if (subEl && !info.sub) {
            subEl.remove();
            subEl = null;
        }
        let emb = /** @type {HTMLElement | null} */ text.querySelector<HTMLElement>('.intro-emblem') as HTMLElement | null;
        if (info.emblem && !emb) {
            emb = document.createElement('span');
            emb.className = 'intro-emblem';
            nameEl.before(emb);
        }
        if (info.emblem)
            emb!.style.setProperty('--emblem', `url(${new URL(info.emblem, TOYS).href})`);
            // A layout's ghost and pattern read the mask from the root.
            root.style.setProperty('--emblem', `url(${new URL(info.emblem, TOYS).href})`);
        // The motto and its Dutch line follow the subtitle.
        const after = subEl || nameEl, hasTag = !!text.querySelector<HTMLElement>('.intro-tag');
        if (info.tagNl && !hasTag && !bare)
            after.after(Object.assign(document.createElement('span'), { className: 'intro-tag intro-tag--nl', lang: 'nl', textContent: info.tagNl }));
        if (info.tag && !hasTag)
            after.after(Object.assign(document.createElement('span'), { className: 'intro-tag', lang: 'en', textContent: info.tag }));
        // The Dutch name and its IPA sit under the English name.
        if (info.nl && !bare) {
            nl = document.createElement('span');
            nl.className = 'intro-nl';
            nl.textContent = info.nl;
            // A toy with no IPA shows the Dutch name alone.
            if (info.ipa)
                nl.append(' ', Object.assign(document.createElement('span'), { className: 'ipa', textContent: `/${info.ipa}/` }));
            nameEl.after(nl);
        }
    }
    // The access row: the toy's flags (parked in access.js), then Best with sound.
    // Tech tags sit in the bottom-left corner; the loader sits at the foot's centre.
    let row: HTMLElement | null = null, loader: HTMLElement | null = null;
    if (access && info) {
        injectSprite();
        root.style.setProperty('--acc-ink', inkOf(info.accent));
        const f = shownFlagsHTML(info.access);
        if (f || info.sound) {
            row = Object.assign(document.createElement('span'), { className: 'intro-snd acc acc--line' });
            row.innerHTML = (f ? `<span class="acc-flags">${f}</span>` : '') + (info.sound ? `<span class="acc-i acc-snd">${glyph('sound')}<b>Best with sound</b></span>` : '');
            text.append(row);
        }
        const tech = techHTML(info.tech);
        if (tech)
            root.append(Object.assign(document.createElement('div'), { className: 'intro-tech', innerHTML: tech }));
        loader = Object.assign(document.createElement('div'), { className: 'intro-loader' });
        root.append(loader);
    }
    // The stage line: alpha, beta or concept, over the loader at the foot's centre (Tom, 2026-11-30).
    if (info?.stage) {
        root.append(Object.assign(document.createElement('div'), { className: 'intro-stage', textContent: String(info.stage) }));
    }
    if (access && info) {
        // The intro is hidden from screen readers; the flags stay on the page for them.
        const said = flagsText(info.access);
        if (said && !document.getElementById('intro-access'))
            document.body.append(Object.assign(document.createElement('p'), { id: 'intro-access', className: 'intro-sr', textContent: `This toy has: ${said}.` }));
        const resolvedId = id || toyId();
        const prevGate = resolvedId ? gateChoice(resolvedId) : null;
        let explicitCalmOff = false;
        let explicitCalmOn = false;
        try {
            explicitCalmOff = localStorage.getItem('stimming.calm') === '0';
            explicitCalmOn = localStorage.getItem('stimming.calm') === '1';
        } catch { }
        // Session Calm persists per toy unless site Calm is explicitly off.
        if (prevGate === 'calm' && !calm() && !explicitCalmOff)
            setSessionCalm(true);
        // A ?dev page skips the gate.
        const dev = new URLSearchParams(location.search).has('dev');
        // Only a stored Calm skips the gate; Access's reduced motion does not.
        if (gatesOn() && !explicitCalmOn && shouldGate(info.access) && !prevGate && !dev)
            await askGate(root, info.access, resolvedId);
    }
    // Row: the logo stands left; the lines stack beside it, left-aligned.
    // A wrapped layout holds its lines in one column.
    // The test strip draws its layout thumbs from this copy.
    if (tested)
        thumbKit = { snap: text.cloneNode(true) as HTMLElement, T, info, bare };
    shape(text, layout, info, bare);
    if (nameEl && info)
        animate(root, layout, nameEl, id || toyId());
    if (RM.matches || (access && calm())) {
        // Reduced motion: no flash, the name fades in and out.
        if (access)
            placeBlock(root);
        await play(text, p => ({ opacity: p }), 300);
        // A slow load shows a still line and one word at the foot; nothing moves.
        const foot = Object.assign(document.createElement('span'), { className: 'intro-wait', textContent: 'Loading' });
        (loader || root).append(foot);
        await Promise.all([held, tested, loadHold(loadLine(root, foot, true), frames(1200))]);
        await play(root, p => ({ opacity: 1 - p }), 300);
        root.remove();
        loadAt = 0;
        note = { text: '', k: 0, n: 0 };
        return;
    }
    const emblem = text.querySelector<HTMLElement>('.intro-emblem'), name = /** @type {HTMLElement} */ text.querySelector<HTMLElement>('.intro-name') as HTMLElement;
    const sub = /** @type {HTMLElement | null} */ text.querySelector<HTMLElement>('.intro-sub') as HTMLElement | null;
    // The number stays off unless a page asks for it: box, subtitles or foot.
    const numAt = root.dataset.numAt || 'none';
    let num = null;
    if (info?.number && (numAt === 'subs' || numAt === 'bottom')) {
        num = Object.assign(document.createElement('span'), { className: 'intro-num', textContent: `#${info.number}` });
        if (numAt === 'bottom')
            root.append(num);
        else
            (nl || name).after(num);
    }
    // The emblem sits in a badge whose white box is the flash.
    let badge = null;
    if (emblem) {
        badge = document.createElement('span');
        badge.className = 'intro-badge';
        emblem.before(badge);
        badge.append(emblem);
        if (info?.number && numAt === 'box')
            badge.dataset.num = `#${info.number}`;
    }
    // A toy with sound ends its titles with a quiet headphones line.
    let snd = null;
    if (row) {
        snd = row;
        // The sound line waits for its row, then lands with its own Signal flash.
        row.classList.add('snd-wait');
    }
    else if (info?.sound && (soundNote.glyph || soundNote.words)) {
        snd = document.createElement('span');
        snd.className = 'intro-snd';
        const icon = soundNote.glyph ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="2.5" y="13.5" width="5" height="8" rx="1.2" fill="currentColor"/><rect x="16.5" y="13.5" width="5" height="8" rx="1.2" fill="currentColor"/></svg>' : '';
        snd.innerHTML = icon + (soundNote.words ? `<span>${soundNote.words}</span>` : '');
        (text.querySelector<HTMLElement>('.intro-lines') || text).append(snd);
    }
    const big = badge || name;
    // The load line sits on the loader, or at the foot of the flash box; it shows only for a slow load.
    const line = loadLine(root, loader || big);
    // The subtitles and the notes sit at the foot, away from the logo.
    if (!layout) {
        const make = (tag: string, className: string) => Object.assign(document.createElement(tag), { className });
        const foot = make('div', 'intro-foot'), notes = make('div', 'intro-notes'), left = make('span', 'intro-notes-l');
        // A stacked look keeps the subtitles in the column.
        if (!V.stack)
            foot.append(...text.querySelectorAll<HTMLElement>('.intro-tag'));
        if (num)
            left.append(num);
        // The access row stays in the column; the old sound line goes to the foot.
        notes.append(left, ...(snd && !row ? [snd] : []));
        foot.append(notes);
        text.append(foot);
    }
    // Each line starts closed in the variety's own way, then opens on its beat.
    const lines = [badge ? name : null, nl, numAt === 'subs' ? num : null, sub,
        text.querySelector<HTMLElement>('.intro-tag:not(.intro-tag--nl)'), text.querySelector<HTMLElement>('.intro-tag--nl'), snd, numAt === 'bottom' ? num : null];
    const lags = [0, T.nlLag, T.nlLag, T.subLag, T.tagLag, T.tagNlLag, T.sndLag, T.sndLag];
    const R = REVEAL[textFlashName() ?? V.reveal ?? 'unfurl'] || REVEAL.unfurl;
    lines.forEach(el => { if (el)
        Object.assign(/** @type {HTMLElement} */ (el as HTMLElement).style, R.shut); });
    // Each line can sit higher or lower than its place in the column.
    ([[name, T.nameY], [nl, T.nlY], [text.querySelector<HTMLElement>('.intro-tag:not(.intro-tag--nl)'), T.tagY], [text.querySelector<HTMLElement>('.intro-tag--nl'), T.tagNlY], [snd, T.sndY]] as [HTMLElement | null, number][])
        .forEach(([el, y]) => { if (el && y)
        el.style.translate = `0 ${y}cqh`; });
    // The logo never moves: CSS pins it to one point on the screen.
    const fit = () => {
        // Row: a line added late, such as a lab's access row, joins the column.
        const col = text.querySelector<HTMLElement>('.intro-lines');
        if (col)
            col.append(...text.querySelectorAll<HTMLElement>(':scope > .acc, :scope > .intro-snd'));
        fitIntro(root, T); if (access)
        placeBlock(root); };
    fit();
    document.fonts?.ready.then(fit);
    // A try-out: the name can share the flash, boxed and blown up with the mark.
    const both = nameFlash && badge;
    const box = (on: boolean) => {
        if (badge) {
            badge.classList.toggle('is-flash', on);
            badge.style.setProperty('--box', on ? '1' : '0');
        }
        else
            name.classList.toggle('is-flash', on);
        if (both) {
            name.classList.toggle('is-flash', on);
            name.style.clipPath = on ? 'none' : R.shut.clipPath;
        }
    };
    const blow = both ? text : big;
    // The box flashes on and holds.
    // Strobe's blinks take their frames out of the lead, so the box lands on the beat.
    const blinks = V.flash === 'strobe' ? Math.min(2, Math.floor(T.lead / 2)) : 0;
    await wait(T.lead - 2 * blinks);
    await gate('glass');
    const fx = badge ? entryFlash() : null;
    if (fx && badge) {
        text.style.opacity = '1';
        await ENTRY[fx]({ root, badge, box, T });
        await gate('pop');
        await wait(Math.max(6, T.flash - 6));
    }
    else {
        if (blinks) {
            for (let k = 0; k < blinks; k++) {
                box(true);
                text.style.opacity = '1';
                await wait(1);
                box(false);
                await wait(1);
            }
        }
        box(true);
        text.style.opacity = '1';
        if (V.flash === 'rings' && badge) {
            // Rings: three outlines close in on the box; the box shows at size.
            for (const s of [1.5, 2.2, 3]) {
                const ring = document.createElement('i');
                ring.className = 'intro-ring';
                badge.append(ring);
                play(ring, p => ({ transform: `scale(${(s - (s - 1) * p).toFixed(3)})`, opacity: p < 1 ? 1 : 0 }), ((T.pop + 3) * 1000) / FPS, accel).then(() => ring.remove());
            }
        }
        else {
            // For a few frames the flash fills the eye, then it snaps to its place.
            // The cap keeps a clear margin on every side; the logo's point stays put.
            blow.style.transform = `scale(${popFit(root, big, T.popScale)})`;
        }
        await wait(T.pop);
        await gate('pop');
        if (V.land === 'stamp') {
            // Stamp: the box overshoots, bounces once and casts a hard shadow.
            badge?.classList.add('is-stamp');
            for (const s of [0.86, 1.07, 0.98]) {
                blow.style.transform = `scale(${s})`;
                await wait(1);
            }
        }
        blow.style.transform = '';
        if (V.flash === 'jitter') {
            // Jitter: the box slips sideways for a few frames, then holds still.
            const steps = [7, -5, 3, -2, 0];
            for (const x of steps) {
                blow.style.transform = x ? `translateX(${x}px)` : '';
                await wait(1);
            }
            await wait(Math.max(0, T.flash - steps.length));
        }
        else {
            // The text flash wipes only the title in as a box while the logo's box holds.
            const flashLines = textFlash && badge ? [name] : [];
            const wipe = { ...T, unfurl: Math.min(T.unfurl, (T.flash * 1000) / FPS) };
            flashLines.forEach(el => { el.classList.add('is-wipe'); R.open(el, wipe); });
            await wait(T.flash);
        }
    }
    await gate('flash');
    // The box leaves; the emblem stays, white, and the lines open beneath it.
    if (V.cut === 'split' && badge) {
        // Split: the box parts down the middle and its halves slide out.
        badge.classList.remove('is-flash');
        play(badge, p => ({ '--split': pct(0.5 * p) }), 200, accel).then(() => { badge.style.setProperty('--box', '0'); badge.style.setProperty('--split', '0%'); });
    }
    else if (V.cut === 'bar' && badge) {
        // Bar: the box drops to a thin bar along its foot, then goes.
        badge.classList.remove('is-flash');
        play(badge, p => ({ '--box-y': (1 - 0.95 * p).toFixed(3) }), 160, accel).then(() => wait(2)).then(() => { badge.style.setProperty('--box', '0'); badge.style.setProperty('--box-y', '1'); });
    }
    else
        box(false);
    if (both)
        box(false);
    // After a text flash the title drops its box as the logo drops its box.
    lines.forEach(el => el?.classList.remove('is-wipe'));
    // Each line opens a beat after the one above; the last one is awaited.
    let last = null, first = true;
    if (V.reveal === 'arrive')
        row?.classList.remove('snd-wait');
    for (let k = 0; k < lines.length; k++) {
        if (!lines[k] || (textFlash && V.flash !== 'jitter' && lines[k] === name))
            continue;
        if (!first)
            await wait(lags[k]);
        first = false;
        text.classList.add('is-lines');
        last = R.open(lines[k] as HTMLElement, T);
        if (lines[k] === name)
            Promise.resolve(last).then(() => name && mono(name));
        // The sound line flashes once, two frames after its row has opened.
        if (lines[k] === row && V.reveal !== 'arrive')
            Promise.resolve(last).then(() => wait(2)).then(() => { row?.classList.remove('snd-wait'); row?.querySelector<HTMLElement>('.acc-i.acc-snd')?.classList.add('flashin'); });
    }
    await last;
    await gate('lines');
    // Most varieties hold for reading time; a fixed-hold variety holds to T.hold.
    if (V.read) {
        const chars = [info?.tag, info?.tagNl].join('').length;
        await Promise.all([loadHold(line, LOAD_GRACE), wait(frames(Math.min(T.readCap, T.readBase + T.readPer * chars)))]);
    }
    else
        await Promise.all([held, loadHold(line, LOAD_GRACE)]);
    await tested;
    await gate('hold');
    // Each variety leaves its own way, then the glass fades away whole.
    const shown = lines.filter((el): el is HTMLElement => !!el).reverse();
    const each = async (step: (el: HTMLElement) => Promise<unknown>) => {
        let end = null;
        for (const el of [...shown, badge].filter((el): el is HTMLElement => !!el)) {
            end = step(el);
            await wait(1);
        }
        await end;
    };
    const exit = V.exit || 'wipe';
    if (exit === 'wipe')
        await play(text, p => ({ clipPath: `inset(0 0 0 ${pct(p)})` }), T.wipe, accel);
    // Lines erase right to left, bottom first, a frame apart.
    if (exit === 'erase')
        await each(el => play(el, p => ({ clipPath: `inset(0 ${pct(p)} 0 0)` }), T.wipe, accel));
    if (exit === 'drop')
        await each(el => play(el, p => ({ clipPath: `inset(${pct(p)} 0 0 0)`, transform: `translateY(${(0.6 * p).toFixed(3)}em)` }), T.wipe, accel));
    if (exit === 'fold')
        await each(el => play(el, p => ({ transformOrigin: '50% 0', transform: `perspective(30em) rotateX(${(90 * p).toFixed(2)}deg)` }), T.wipe, accel));
    // The cut takes one frame; the rest of the exit beat stays dark.
    if (exit === 'cut') {
        box(true);
        await wait(1);
        text.style.opacity = '0';
        await wait(frames(T.wipe) - 1);
    }
    if (exit === 'crt') {
        // The column collapses to a line, then the line shrinks to a dot.
        text.style.transformOrigin = '50% 50%';
        await play(text, p => ({ transform: `scaleY(${Math.max(0.01, 1 - p).toFixed(3)})` }), T.wipe * 0.6, accel);
        await play(text, p => ({ transform: `scale(${(1 - p).toFixed(3)}, 0.01)` }), T.wipe * 0.4, accel);
    }
    if (exit === 'blow')
        await keys(text, [{ transform: 'none' }, { transform: 'scale(1.06)' }, { transform: 'scale(1.14)', opacity: 0.5 }, { transform: 'scale(1.2)', opacity: 0 }]);
    if (exit === 'scan') {
        // The bar sweeps back up and takes the column with it.
        const bar = scanBar(text);
        await Promise.all([
            play(text, p => ({ clipPath: `inset(0 0 ${pct(p)} 0)` }), T.wipe, accel),
            play(bar, p => ({ top: `calc(${pct(1 - p)} - 0.14em)` }), T.wipe, accel),
        ]);
    }
    if (exit === 'glitch') {
        await keys(text, [
            { transform: 'none' },
            { clipPath: 'inset(0 0 55% 0)', transform: 'translateX(8px)' },
            { clipPath: 'inset(40% 0 18% 0)', transform: 'translateX(-12px)' },
            { clipPath: 'inset(78% 0 0 0)', transform: 'translateX(16px)' },
            { clipPath: 'inset(100% 0 0 0)', transform: 'none' },
        ]);
    }
    if (exit === 'punch')
        await play(text, p => ({ transform: `scale(${(1 + 1.2 * p).toFixed(3)})`, filter: `blur(${(10 * p).toFixed(2)}px)`, opacity: 1 - p }), T.wipe, accel);
    await gate('wipe');
    await play(root, p => ({ opacity: 1 - p }), T.fade, settle);
    // The speaker button pulses once if sound is still off.
    const spk = document.getElementById('snd');
    if (info?.sound && soundNote.nudge && spk && spk.getAttribute('aria-pressed') !== 'true') {
        spk.classList.add('is-nudge');
        setTimeout(() => spk.classList.remove('is-nudge'), 2400);
    }
    liveOff?.();
    liveOff = null;
    root.remove();
    // The intro lab plays many intros on one page; each starts from nothing.
    loadAt = 0;
    note = { text: '', k: 0, n: 0 };
}
