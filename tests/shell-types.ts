import { initPage, buildSteps } from '../shared/stim.js';

const ui = initPage({ id: 'type-fixture', bar: {
  settings: [
    { type: 'slider', id: 'speed', label: 'Speed', value: 1 },
    { type: 'choice', id: 'mode', label: 'Mode', value: 'slow', options: [{ value: 'slow', label: 'Slow' }, { value: 'fast', label: 'Fast' }] },
    { type: 'toggle', id: 'light', label: 'Light', value: true },
  ],
} });
ui.setting('speed').set(2);
ui.setting('mode').set('fast');
ui.setting('light').set(false);
const mode: 'slow' | 'fast' = ui.setting('mode').value;
// @ts-expect-error A slider receives numbers.
ui.setting('speed').set('fast');
// @ts-expect-error A choice receives one of its declared values.
ui.setting('mode').set('other');
// @ts-expect-error A toggle receives booleans.
ui.setting('light').set(1);
const step = buildSteps(2);
step();
const value: number = step(42);
void mode; void value;
