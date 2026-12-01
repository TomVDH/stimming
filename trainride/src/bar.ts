// Load order: input runs first.
import './input.ts';
import { initPage, onQuality } from '../../shared/stim.js';
import { state } from './state.ts';
import { HOUR_KEYS, TOY, cruise, opts, save } from './setup.ts';
import { S } from './ride/ride.ts';
import { resize } from './view/size.ts';
import { wake } from './loop.ts';
import { lineUI } from './lineui.ts';

/* ---------- bar ---------- */
// Bar v2.5: the corners bar; annex.json holds the sheet under the stage.
// The first weather is Dry on the bar: Clear reads as the Clear action.
const WEATHER = [['clear', 'Dry'], ['drizzle', 'Drizzle'], ['rain', 'Rain'], ['downpour', 'Downpour'], ['mist', 'Mist'], ['fog', 'Fog']];
const setWeather = (v: string) => { opts.mode = v; S.setMode(v); driftAt = time0() + driftGap(); wake(); };
const setTime = (v: string) => { opts.time = v; save('time', v); S.setTime(v); wake(); };
const ui = initPage({
  // Every page on this engine shows its own name, sheet and icon.
  id: TOY,
  bar: {
    choice: {
      label: 'Weather', display: 'stepper', value: opts.mode,
      options: WEATHER.map(([value, label]) => ({ value, label })),
      onPick: setWeather,
    },
    slider: { label: 'Speed', min: 0, max: 1, step: 0.01, value: opts.speed, onInput: v => { opts.speed = v; save('speed', v); S.setSpeed(cruise(v)); wake(); } },
    settings: [
      { type: 'choice', id: 'time', label: 'Time of day', value: opts.time, options: HOUR_KEYS.map(k => ({ value: k, label: k[0].toUpperCase() + k.slice(1) })), onPick: setTime },
      // Drift lets the weather wander to a neighbour every few minutes.
      { type: 'toggle', id: 'drift', label: 'Weather change', value: opts.drift, onToggle: on => { opts.drift = on; save('drift', on ? '1' : '0'); } },
      // Express runs through every station without stopping.
      { type: 'toggle', id: 'express', label: 'Express', value: opts.express, onToggle: on => { opts.express = on; save('express', on ? '1' : '0'); S.setExpress(on); wake(); } },
      { type: 'choice', id: 'wet', label: 'Rain on glass', value: opts.wet, options: [{ value: '0.5', label: 'Less' }, { value: '1', label: 'Some' }, { value: '1.4', label: 'More' }], onPick: v => { opts.wet = v; save('wet', v); S.setWet(+v); wake(); } },
    ],
    // The line: a strip that shows where the train is and jumps along the route.
    actions: [{ verb: 'line', label: 'Route', key: 'L', onPress: () => { lineUI.toggle(); lineShown(); } }],
    quality: true,
    keys: [['click', 'lean to the glass'], ['drag', 'look along the valley'], ['O', 'open the top pane'], ['W', 'change the weather'], ['E', 'switch express on and off']],
    // Bar v3 lists every input in How to play: one instruction per row.
    help: [['click', 'Lean to the glass'], ['click again', 'Sit back'], ['click the top pane', 'Open or close it'], ['O', 'Open or close the top pane'], ['pinch', 'Lean to the glass'], ['drag', 'Look along the valley'],
      ['W', 'Change the weather'], ['T', 'Change the time of day'], ['E', 'Switch express on and off'], ['L', 'Show and hide the route']],
  },
});
// The Route action shows whether the strip is open.
function lineShown() { const a = ui.action('line'); if (a) a.pressed = !lineUI.el.hidden; }
onQuality(() => { state.rung = 0; resize(true); wake(); });
S.setWet(+opts.wet);
S.setExpress(opts.express);
S.setMode(opts.mode, true);
S.setSpeed(cruise(opts.speed));
S.setTime(opts.time, true);
// Drift: the weather steps to a neighbour every one to three minutes.
const time0 = () => performance.now() / 1000;
const driftGap = () => 70 + Math.random() * 110;
let driftAt = time0() + driftGap();
setInterval(() => {
  if (!opts.drift || document.hidden || time0() < driftAt) return;
  const i = WEATHER.findIndex(w => w[0] === opts.mode);
  const j = Math.max(0, Math.min(WEATHER.length - 1, i + (Math.random() < 0.5 ? -1 : 1)));
  ui.choice?.set(WEATHER[j][0]);
  setWeather(WEATHER[j][0]);
}, 5000);
addEventListener('keydown', e => {
  if ((e.target as Element).closest?.('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'KeyW') {
    const i = WEATHER.findIndex(w => w[0] === opts.mode);
    const v = WEATHER[(i + 1) % WEATHER.length][0];
    ui.choice?.set(v);
    setWeather(v);
  }
  if (e.code === 'KeyO') { S.toggleHop(); wake(); }
  if (e.code === 'KeyE') { const on = !opts.express; opts.express = on; save('express', on ? '1' : '0'); ui.setting('express')?.set(on); S.setExpress(on); wake(); }
  if (e.code === 'KeyT') { const v = HOUR_KEYS[(HOUR_KEYS.indexOf(opts.time) + 1) % HOUR_KEYS.length]; ui.setting('time')?.set(v); setTime(v); }
});
