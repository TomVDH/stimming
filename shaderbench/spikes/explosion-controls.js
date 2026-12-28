import { EXPLOSION_FX } from '../../shared/explosion-fx.js';
import { fxRows } from '../../shared/fxrows.js';
import { SMOKE_FX } from '../../shared/smoke-fx.js';
import { SHOTS } from './explosion-shot.js';
import { directedShot, needsReplay } from './explosion-directed.js';

const { marks, gas, crown } = SHOTS.desert;
const wind = {
  id: 'wind', label: 'Wind', hint: 'Wind speed aloft, toward the right in the starting view.',
  min: 0, max: 60, step: 1, unit: [1, ' m/s', 0],
};
const key = row => row.id.split('.').pop();

function controls(kind) {
  const shot = directedShot(kind);
  const defaults = shot ? { ...shot.gas, ...shot.smoke, wind: shot.wind } : { albedo: gas.albedo, ...crown };
  const rows = [
    shot ? { ...wind, max: 30 } : wind,
    ...fxRows(EXPLOSION_FX, defaults, () => {}, { only: Object.keys(defaults) }),
    ...(shot ? fxRows(SMOKE_FX, defaults, () => {}) : []),
  ];
  return { defaults, rows };
}

// Store only the settings that differ from the shot.
export function smokeValues(saved, kind = 'desert') {
  const { defaults, rows } = controls(kind);
  const values = { ...defaults };
  for (const row of rows) {
    const k = key(row), n = saved?.[k];
    if (Number.isFinite(n) && n >= row.min && n <= row.max) {
      values[k] = Number((row.min + Math.round((n - row.min) / row.step) * row.step).toFixed(4));
    }
  }
  return values;
}

export function smokeControls(kind, change) {
  const store = `stimming.spike.${kind}.smoke.v1`, directed = !!directedShot(kind);
  const { defaults, rows } = controls(kind);
  const rebuild = directed ? needsReplay : k => k !== 'albedo';
  const $ = id => document.getElementById(id);
  const toggle = $('tune'), panel = $('smoke'), status = $('saved');
  let saved;
  try { saved = JSON.parse(localStorage.getItem(store)); } catch { /* Use the shot defaults. */ }
  const values = smokeValues(saved, kind);
  const refresh = [];
  function commit(next) {
    const changed = Object.keys(next).filter(k => values[k] !== next[k]);
    Object.assign(values, next);
    for (const update of refresh) update();
    if (!changed.length) return;
    const overrides = Object.entries(values).filter(([k, v]) => v !== defaults[k]);
    try {
      if (overrides.length) localStorage.setItem(store, JSON.stringify(Object.fromEntries(overrides)));
      else localStorage.removeItem(store);
      status.textContent = 'Saved locally';
    } catch { status.textContent = 'Could not save locally'; }
    change(changed.some(rebuild));
  }
  $('phase').hidden = directed;
  $('phase').textContent = `Cap ${marks.Cap} s → Crown ${marks.Crown} s`;
  let group;
  for (const row of rows) {
    const k = key(row), { min, max, step, label, hint } = row;
    const el = document.createElement('div');
    el.className = 'sg-dev-row';
    const reset = document.createElement('button');
    reset.className = 'sg-btn sg-dev-lb';
    reset.appendChild(document.createElement('span')).textContent = label;
    reset.title = `${hint} Click to reset.`;
    reset.setAttribute('aria-label', `Reset ${label}`);
    reset.onclick = () => commit({ [k]: defaults[k] });
    const range = document.createElement('input');
    Object.assign(range, { type: 'range', min, max, step, title: hint });
    range.setAttribute('aria-label', label);
    const readout = document.createElement('span');
    readout.className = 'sg-dev-v';
    const [scale, suffix, decimals] = row.unit ?? [1, '', String(step).split('.')[1]?.length ?? 0];
    function show() {
      const v = range.valueAsNumber;
      readout.textContent = (v * scale).toFixed(decimals) + suffix;
      range.setAttribute('aria-valuetext', readout.textContent);
      range.style.setProperty('--v', `${100 * (v - min) / (max - min)}%`);
      reset.classList.toggle('changed', v !== defaults[k]);
    }
    refresh.push(() => { range.value = values[k]; show(); });
    range.oninput = () => {
      show();
      if (!rebuild(k)) commit({ [k]: range.valueAsNumber });
    };
    // A motion edit rebuilds the gas once, on release.
    range.onchange = () => commit({ [k]: range.valueAsNumber });
    el.append(reset, range, readout);
    if (directed && row.group !== group) {
      group = row.group;
      const title = document.createElement('div');
      title.className = 'sg-group';
      title.textContent = group.split(': ').pop();
      $('crown').append(title);
    }
    const first = directed ? 'wind' : 'albedo';
    $(k === first ? 'colour' : 'crown').append(el);
  }
  commit({});
  $('reset').onclick = () => commit(defaults);
  $('copy').onclick = async () => {
    const { albedo, ...crown } = values;
    try {
      await navigator.clipboard.writeText(JSON.stringify(directed ? { [kind]: values } : { albedo, crown }, null, 2));
      status.textContent = 'Copied';
    } catch { status.textContent = 'Could not copy settings'; }
  };
  function open(on) {
    panel.hidden = !on;
    toggle.setAttribute('aria-expanded', String(on));
  }
  toggle.onclick = () => open(panel.hidden);
  panel.onkeydown = e => {
    if (e.key === 'Escape') { open(false); toggle.focus(); }
  };
  return {
    values,
    show(visible) {
      toggle.hidden = !visible;
      if (!visible) open(false);
    },
  };
}
