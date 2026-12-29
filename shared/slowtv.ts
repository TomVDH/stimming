// Slow TV: a toy left alone goes calm, then settles, then sleeps.
// The module sets timers and listeners only: it does no per-frame work.
// The toy's loop asks running(); callbacks report each change of state.
// A hidden tab or an off-screen stage freezes the clock.
// Bean: stimming-ry2h.
import { DEV_ROWS, moduleRows } from './devrows.js';
import { fxPreset, fxStored } from './fx-presets.js';
import { nudge } from './nudge.js';
import { whenVisible, type SettingRow } from './stim.js';

export type SlowState = 'active' | 'calm' | 'settle' | 'sleep';
export interface SlowTVOptions {
    /** The toy id: toys.json, fx-presets and Dev rows use it. */
    toy: string;
    /** Input-free ms before calm. 0 gives no calm phase. */
    calmMs?: number;
    /** Input-free ms before the run-out starts. */
    sleepMs?: number;
    /** Ms of run-out before sleep. */
    settleMs?: number;
    /** true: the clock starts at the first input. */
    armOnInput?: boolean;
    /** The sound factor in calm, and the fade time in seconds. */
    sound?: { calm?: number; fadeS?: number };
    /** The visitor lines before and at calm; false shows none. */
    notice?: boolean;
    /** false: the notice shows past the stored mark (lab only). */
    once?: boolean;
    /** The element whose visibility freezes the clock. */
    el?: Element | null;
    /** An audioKit: sleep calls its rest(). */
    kit?: { rest(isIdle?: () => boolean): void };
    /** Clock speed; the lab card uses 60. */
    speed?: number;
    onCalm?: () => void;
    onSettle?: () => void;
    onSleep?: () => void;
    onWake?: () => void;
}
export interface SlowTV {
    readonly state: SlowState;
    /** true in every state but active: drop strobes and flashes. */
    readonly calm: boolean;
    /** The sound factor: 1, down to the calm factor, then 0. */
    readonly level: number;
    /** Input-free ms on the toy's clock. */
    readonly idleMs: number;
    /** Ms since the run-out started; 0 before it. */
    readonly outMs: number;
    /** true while the loop should draw. */
    running(now?: number): boolean;
    /** A toy's own input. */
    touch(): void;
    /** Testing: moves the clock to the start of calm or of the run-out. */
    jump(to: 'calm' | 'sleep'): void;
    speed(k: number): void;
    /** The Slow TV Dev group: sliders and two jump buttons. */
    devRows(): SettingRow[];
}

const ORDER: SlowState[] = ['active', 'calm', 'settle', 'sleep'];
const KEYS = DEV_ROWS.slowtv.rows.map(r => r[0]);
const INPUT = ['pointerdown', 'keydown', 'wheel', 'pointermove'];
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };

export function slowTV(o: SlowTVOptions): SlowTV {
    const fadeS = o.sound?.fadeS ?? 10;
    // Order: module default, options, toys.json, FX_PRESETS, Dev row.
    const cfg: Record<string, number> = {
        calm: (o.calmMs ?? 20_000) / 1000,
        sleep: (o.sleepMs ?? 600_000) / 60_000,
        settle: (o.settleMs ?? 20_000) / 1000,
        gain: o.sound?.calm ?? 0.2,
        notice: o.notice === false ? 0 : 1,
    };
    const override = () => Object.assign(cfg, fxPreset(o.toy, 'slowtv'), fxStored(o.toy, 'slowtv', KEYS));
    // The start values of the Dev rows: no stored row counts.
    const from = { ...cfg, ...fxPreset(o.toy, 'slowtv') };
    override();
    const calmAt = () => cfg.calm * 1000;
    const sleepAt = () => Math.max(cfg.sleep * 60_000, calmAt());
    const endAt = () => sleepAt() + cfg.settle * 1000;

    let speed = o.speed ?? 1;
    let armed = !o.armOnInput;
    let state: SlowState = 'active';
    let timer = 0;
    // The clock is idle ms, banked while frozen.
    let since = performance.now(), bank = 0;
    let frozen = false;
    const idle = () => (armed ? bank + (frozen ? 0 : (performance.now() - since) * speed) : 0);
    const setIdle = (ms: number) => { bank = ms; since = performance.now(); };

    const target = (t: number): SlowState =>
        t >= endAt() ? 'sleep' : t >= sleepAt() ? 'settle' : calmAt() > 0 && t >= calmAt() ? 'calm' : 'active';

    // The notice comes halfway to calm, ahead of the change.
    const warnAt = () => calmAt() / 2;
    let warned = false;
    function notice() {
        warned = true;
        if (!cfg.notice)
            return;
        const text = 'Slow TV will start if left undisturbed, enjoy!';
        nudge('slowtv', text, { glyph: 'slowtv', when: 'event', box: 'hold', once: o.once ?? true }).show();
    }
    // A soft line with no flash marks every start of calm.
    function started() {
        if (cfg.notice)
            nudge('slowtv-on', 'Slow TV on', { glyph: 'slowtv', when: 'event', box: 'fade', once: false }).show();
    }
    // Sets the state from the clock, then fires each hook once.
    function step() {
        const t = idle(), next = target(t), was = state;
        if (!warned && next === 'active' && calmAt() > 0 && t >= warnAt())
            notice();
        if (next === was)
            return;
        state = next;
        const from = ORDER.indexOf(was), to = ORDER.indexOf(next);
        if (to < from) {
            if (next === 'active')
                o.onWake?.();
            return;
        }
        if (next === 'calm') {
            started();
            o.onCalm?.();
        }
        if (from < 2 && to >= 2)
            o.onSettle?.();
        if (next === 'sleep') {
            o.onSleep?.();
            o.kit?.rest();
        }
    }
    // One timer waits for the next boundary.
    function plan() {
        clearTimeout(timer);
        timer = 0;
        if (!armed || frozen || state === 'sleep')
            return;
        const t = idle();
        const next = [warned ? 0 : warnAt(), calmAt(), sleepAt(), endAt()].find(at => at > t);
        if (next === undefined)
            return;
        timer = window.setTimeout(() => { timer = 0; step(); plan(); }, (next - t) / speed + 4);
    }
    const update = () => { step(); plan(); };

    function touch() {
        const first = !armed;
        armed = true;
        setIdle(0);
        // A waiting timer finds the new boundary when it fires.
        if (state === 'active' && timer && !first)
            return;
        update();
    }
    const onInput = (e: Event) => {
        if (e.type !== 'pointermove' || (e as PointerEvent).buttons)
            touch();
    };
    INPUT.forEach(t => addEventListener(t, onInput, { capture: true, passive: true }));

    function freeze(on: boolean) {
        if (on === frozen)
            return;
        if (on)
            setIdle(idle());
        frozen = on;
        since = performance.now();
        update();
    }
    const el = o.el ?? document.querySelector('.stage') ?? document.documentElement;
    whenVisible(el, visible => freeze(!visible));
    if (document.hidden)
        freeze(true);

    const toys = (globalThis.__stimToys ||= fetch(new URL('../toys.json', import.meta.url), { cache: 'no-cache' })
        .then(r => (r.ok ? r.json() : null)).catch(() => null));
    toys.then(all => {
        const s = (all?.[o.toy] as { slowtv?: { calmMs?: number; sleepMs?: number; notice?: boolean } } | undefined)?.slowtv;
        if (!s)
            return;
        if (s.calmMs !== undefined)
            cfg.calm = s.calmMs / 1000;
        if (s.sleepMs !== undefined)
            cfg.sleep = s.sleepMs / 60_000;
        if (s.notice !== undefined)
            cfg.notice = s.notice ? 1 : 0;
        override();
        plan();
    });
    plan();

    function jump(to: 'calm' | 'sleep') {
        armed = true;
        setIdle(to === 'calm' ? calmAt() : sleepAt());
        update();
    }
    return {
        get state() { step(); return state; },
        get calm() { step(); return state !== 'active'; },
        get level() {
            step();
            if (state === 'active')
                return 1;
            if (state === 'sleep')
                return 0;
            const t = idle(), fade = fadeS * 1000;
            const low = calmAt() > 0 ? cfg.gain : 1;
            if (state === 'calm')
                return 1 + (low - 1) * ease((t - calmAt()) / (fade || 1));
            return low * (1 - ease((t - sleepAt()) / (Math.min(fade, cfg.settle * 1000) || 1)));
        },
        get idleMs() { return idle(); },
        get outMs() { step(); return state === 'settle' || state === 'sleep' ? idle() - sleepAt() : 0; },
        running() { step(); return state !== 'sleep'; },
        touch,
        jump,
        speed(k: number) { setIdle(idle()); speed = k; plan(); },
        devRows() {
            const group = DEV_ROWS.slowtv.group;
            const rows = moduleRows('slowtv', cfg, update, { start: from }) as SettingRow[];
            return [...rows,
                { type: 'button', id: 'slowtv-calm', group, label: 'Jump to calm', text: 'Jump', onClick: () => jump('calm') },
                { type: 'button', id: 'slowtv-sleep', group, label: 'Jump to sleep', text: 'Jump', hint: 'Starts the run-out.', onClick: () => jump('sleep') },
            ];
        },
    };
}
