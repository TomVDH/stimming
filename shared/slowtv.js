import { DEV_ROWS, moduleRows } from "./devrows.js";
import { fxPreset, fxStored } from "./fx-presets.js";
import { nudge } from "./nudge.js";
import { whenVisible } from "./stim.js";
const ORDER = ["active", "calm", "settle", "sleep"];
const KEYS = DEV_ROWS.slowtv.rows.map((r) => r[0]);
const INPUT = ["pointerdown", "keydown", "wheel", "pointermove"];
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
function slowTV(o) {
  const fadeS = o.sound?.fadeS ?? 10;
  const cfg = {
    calm: (o.calmMs ?? 2e4) / 1e3,
    sleep: (o.sleepMs ?? 6e5) / 6e4,
    settle: (o.settleMs ?? 2e4) / 1e3,
    gain: o.sound?.calm ?? 0.2,
    notice: o.notice === false ? 0 : 1
  };
  const override = () => Object.assign(cfg, fxPreset(o.toy, "slowtv"), fxStored(o.toy, "slowtv", KEYS));
  const from = { ...cfg, ...fxPreset(o.toy, "slowtv") };
  override();
  const calmAt = () => cfg.calm * 1e3;
  const sleepAt = () => Math.max(cfg.sleep * 6e4, calmAt());
  const endAt = () => sleepAt() + cfg.settle * 1e3;
  let speed = o.speed ?? 1;
  let armed = !o.armOnInput;
  let state = "active";
  let timer = 0;
  let since = performance.now(), bank = 0;
  let frozen = false;
  const idle = () => armed ? bank + (frozen ? 0 : (performance.now() - since) * speed) : 0;
  const setIdle = (ms) => {
    bank = ms;
    since = performance.now();
  };
  const target = (t) => t >= endAt() ? "sleep" : t >= sleepAt() ? "settle" : calmAt() > 0 && t >= calmAt() ? "calm" : "active";
  const warnAt = () => calmAt() / 2;
  let warned = false;
  function notice() {
    warned = true;
    if (!cfg.notice)
      return;
    const text = "Slow TV will start if left undisturbed, enjoy!";
    nudge("slowtv", text, { glyph: "slowtv", when: "event", box: "hold", once: o.once ?? true }).show();
  }
  function started() {
    if (cfg.notice)
      nudge("slowtv-on", "Slow TV on", { glyph: "slowtv", when: "event", box: "fade", once: false }).show();
  }
  function step() {
    const t = idle(), next = target(t), was = state;
    if (!warned && next === "active" && calmAt() > 0 && t >= warnAt())
      notice();
    if (next === was)
      return;
    state = next;
    const from2 = ORDER.indexOf(was), to = ORDER.indexOf(next);
    if (to < from2) {
      if (next === "active")
        o.onWake?.();
      return;
    }
    if (next === "calm") {
      started();
      o.onCalm?.();
    }
    if (from2 < 2 && to >= 2)
      o.onSettle?.();
    if (next === "sleep") {
      o.onSleep?.();
      o.kit?.rest();
    }
  }
  function plan() {
    clearTimeout(timer);
    timer = 0;
    if (!armed || frozen || state === "sleep")
      return;
    const t = idle();
    const next = [warned ? 0 : warnAt(), calmAt(), sleepAt(), endAt()].find((at) => at > t);
    if (next === void 0)
      return;
    timer = window.setTimeout(() => {
      timer = 0;
      step();
      plan();
    }, (next - t) / speed + 4);
  }
  const update = () => {
    step();
    plan();
  };
  function touch() {
    const first = !armed;
    armed = true;
    setIdle(0);
    if (state === "active" && timer && !first)
      return;
    update();
  }
  const onInput = (e) => {
    if (e.type !== "pointermove" || e.buttons)
      touch();
  };
  INPUT.forEach((t) => addEventListener(t, onInput, { capture: true, passive: true }));
  function freeze(on) {
    if (on === frozen)
      return;
    if (on)
      setIdle(idle());
    frozen = on;
    since = performance.now();
    update();
  }
  const el = o.el ?? document.querySelector(".stage") ?? document.documentElement;
  whenVisible(el, (visible) => freeze(!visible));
  if (document.hidden)
    freeze(true);
  const toys = globalThis.__stimToys ||= fetch(new URL("../toys.json", import.meta.url), { cache: "no-cache" }).then((r) => r.ok ? r.json() : null).catch(() => null);
  toys.then((all) => {
    const s = all?.[o.toy]?.slowtv;
    if (!s)
      return;
    if (s.calmMs !== void 0)
      cfg.calm = s.calmMs / 1e3;
    if (s.sleepMs !== void 0)
      cfg.sleep = s.sleepMs / 6e4;
    if (s.notice !== void 0)
      cfg.notice = s.notice ? 1 : 0;
    override();
    plan();
  });
  plan();
  function jump(to) {
    armed = true;
    setIdle(to === "calm" ? calmAt() : sleepAt());
    update();
  }
  return {
    get state() {
      step();
      return state;
    },
    get calm() {
      step();
      return state !== "active";
    },
    get level() {
      step();
      if (state === "active")
        return 1;
      if (state === "sleep")
        return 0;
      const t = idle(), fade = fadeS * 1e3;
      const low = calmAt() > 0 ? cfg.gain : 1;
      if (state === "calm")
        return 1 + (low - 1) * ease((t - calmAt()) / (fade || 1));
      return low * (1 - ease((t - sleepAt()) / (Math.min(fade, cfg.settle * 1e3) || 1)));
    },
    get idleMs() {
      return idle();
    },
    get outMs() {
      step();
      return state === "settle" || state === "sleep" ? idle() - sleepAt() : 0;
    },
    running() {
      step();
      return state !== "sleep";
    },
    touch,
    jump,
    speed(k) {
      setIdle(idle());
      speed = k;
      plan();
    },
    devRows() {
      const group = DEV_ROWS.slowtv.group;
      const rows = moduleRows("slowtv", cfg, update, { start: from });
      return [
        ...rows,
        { type: "button", id: "slowtv-calm", group, label: "Jump to calm", text: "Jump", onClick: () => jump("calm") },
        { type: "button", id: "slowtv-sleep", group, label: "Jump to sleep", text: "Jump", hint: "Starts the run-out.", onClick: () => jump("sleep") }
      ];
    }
  };
}
export {
  slowTV
};
