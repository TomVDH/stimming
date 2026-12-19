// @ts-nocheck: initPage's bar options are plain JS in shared/stim.js.
// The bar: the shared settings, what the hand does, and the Dev rows.
import { initPage } from '../../../shared/stim.js';
import { moduleRows, readRows } from '../../../shared/devrows.js';
import { FALL } from '../snow/flakes.ts';
import { LOOK } from '../snow/look.ts';
import { SKY } from '../snow/weather.ts';

const KEYS = [['drag', 'Shovel the snow'], ['arrows', 'Shovel with the keyboard']];

const row = (id, group, label, min, max, step, value, hint, set) => ({ type: 'slider', id, group, label, hint, min, max, step, value, persist: true, onInput: set });
const look = (key, label, max, step, hint) => row(`snow.${key}`, 'Snow', label, 0, max, step, LOOK[key].value, hint, v => { LOOK[key].value = v; });

const DEV = [
  row('sky.storm', 'Weather', 'Storm', 0, 1, 0.01, SKY.storm, 'How hard it snows and blows.', v => { SKY.storm = v; }),
  row('sky.settle', 'Weather', 'Settles (m/h)', 0, 12, 0.1, SKY.settle, 'New snow on cleared ground, in a full storm.', v => { SKY.settle = v; }),
  row('sky.gain', 'Weather', 'Flake light', 0, 4, 0.01, FALL.gain, 'How bright the flakes are.', v => { FALL.gain = v; }),
  look('feather', 'Feather (m)', 0.12, 0.001, 'The depth over which thin snow breaks up.'),
  look('crumbs', 'Crumbs', 1, 0.01, 'Loose snow on the ground beside a cut.'),
  look('clump', 'Clumps (m)', 0.06, 0.001, 'Worley height on snow as it fell.'),
  look('rubble', 'Rubble (m)', 0.15, 0.001, 'Worley height on dumped snow.'),
  look('sheen', 'Sheen', 1, 0.01, 'How much light glances off the snow.'),
  look('sheenRough', 'Sheen spread', 1, 0.01, 'Low is a tight shine, high is a wide one.'),
  ...moduleRows('precip', FALL, () => {}),
];

export function createBar() {
  const ui = initPage({ id: 'depanneur', bar: { quality: true, keys: KEYS, help: KEYS, dev: DEV } });
  readRows(ui, 'precip', FALL);
  for (const key in LOOK) LOOK[key].value = Number(ui.setting(`snow.${key}`)?.value ?? LOOK[key].value);
  for (const [key, at] of [['storm', SKY], ['settle', SKY], ['gain', FALL]]) at[key] = Number(ui.setting(`sky.${key}`)?.value ?? at[key]);
  return ui;
}
