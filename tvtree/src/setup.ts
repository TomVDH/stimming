// Load order: the library loads first, so the bar can count the channels.
import { NCH } from './lib.ts';
import { initPage } from '../../shared/stim.js';
import { wake } from './loop.ts';

/* ---------- the shell and the bar ---------- */
export const ui = initPage({ id: 'tvtree', bar: {
  settings: [
    // The contact sheet shows every channel at once.
    { type: 'link', id: 'channels', label: 'Channels', text: `All ${NCH - 1}`, href: 'channels.html', title: 'Every channel on one sheet' },
  ],
  quality: true,
  keys: [['click', 'change the channel of a TV'], ['drag', 'move a TV'], ['hold', 'switch a TV on and off'], ['scroll', 'zoom the view']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['click', 'Change the channel of a TV'], ['hold', 'Switch a TV on and off'], ['drag', 'Move a TV'], ['release', 'Pass the picture to another TV'],
    ['click', 'Switch the lantern on and off'], ['click', 'Press a button on the remote'], ['drag', 'Shake the tree'], ['click', 'Knock on the tree'], ['scroll', 'Zoom the view'], ['move', 'Move the point the eyes watch'],
    ['← → ↑ ↓', 'Select a TV'], ['enter', 'Change the channel'], ['enter', 'Hold to switch the TV on and off'], ['shift ← → ↑ ↓', 'Swing the TV'],
    ['C', 'Pass the picture to the TV you select next'], ['esc', 'Release the picture'], ['space', 'Shake the tree'], ['+ -', 'Zoom the view'],
    ['S', 'Shuffle the channels'], ['E', 'Show the eyes'], ['T', 'Tune every TV to one big picture'], ['O', 'Switch every TV on and off'], ['L', 'Switch the lantern on and off']],
} });
// The page's own HTML holds the stage.
export const panel = document.getElementById('stage') as HTMLDivElement;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
export let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; wake(); });
