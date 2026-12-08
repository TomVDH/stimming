// The bar: the board pick, Reset, help, Settings and the Dev rows.
import { initPage } from '../../../shared/stim.js';
import { renderer, TOY } from '../setup.ts';
import { ROLL } from '../roll.ts';
import { flatten, TILT } from '../tilt.ts';
import { restart, setLayout } from '../play.ts';
import { BOARDS } from '../boards.ts';
import { loadBoard } from '../scene/board.ts';
import { aim, CAM, type CamKey } from '../view.ts';
import { fill, lamp } from '../scene/world.ts';
import { wake } from '../loop.ts';

const RESET_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/></svg>';
const reset = () => { flatten(); restart(); wake(); };

const row = (id: string, label: string, min: number, max: number, step: number, value: number, set: (v: number) => void, group?: string) => ({
  id, label, type: 'slider' as const, min, max, step, value, group,
  onInput: (v: number) => { set(v); wake(); },
});
const camRow = (id: CamKey, label: string, min: number, max: number, step: number, group?: string) =>
  row(id, label, min, max, step, CAM[id], v => { CAM[id] = v; aim(); }, group);

// The board persists per browser; storage is optional.
const BOARD_KEY = `stimming.${TOY}.board`;
const saved = (() => { try { return localStorage.getItem(BOARD_KEY); } catch { return null; } })();
const first = BOARDS.findIndex((_, i) => String(i + 1) === saved);
// A pick builds that board and puts the ball on its start.
let on = -1;
const pick = (id: string) => {
  const n = Number(id) - 1;
  if (n === on || !BOARDS[n]) return;
  on = n;
  loadBoard(BOARDS[n]);
  setLayout(n);
  try { localStorage.setItem(BOARD_KEY, id); } catch { /* storage is optional */ }
  flatten();
  wake();
};
pick(String(Math.max(0, first) + 1));

export const ui = initPage({ id: TOY, silent: true, bar: {
  choice: {
    label: 'Board', value: String(on + 1), display: 'segments',
    options: BOARDS.map((_, i) => ({ value: String(i + 1), label: String(i + 1), key: String(i + 1) })),
    onPick: pick,
  },
  actions: [
    { verb: 'reset', key: 'R', label: `Reset${RESET_SVG}`, onPress: reset },
  ],
  help: [['move', 'Tilt the board'], ['arrows', 'Tilt with keys'], ['brass ring', 'The goal'], ['1 2 3', 'Pick a board'], ['R', 'Back to the start']],
  quality: true,
  reset,
  dev: [
    row('lag', 'Board lag, seconds', 0.01, 0.4, 0.01, TILT.lag, v => { TILT.lag = v; }, 'Board'),
    row('curve', 'Fine middle', 1, 2.5, 0.05, TILT.curve, v => { TILT.curve = v; }),
    row('bounce', 'Wall bounce', 0, 0.9, 0.01, ROLL.bounce, v => { ROLL.bounce = v; }, 'Ball'),
    row('capture', 'Hole catches under', 0.5, 8, 0.1, ROLL.capture, v => { ROLL.capture = v; }),
    row('resist', 'Rolling resistance', 0, 1, 0.01, ROLL.resist, v => { ROLL.resist = v; }),
    row('drag', 'Drag', 0, 2, 0.05, ROLL.drag, v => { ROLL.drag = v; }),
    row('power', 'Lamp power', 0, 140, 1, lamp.intensity, v => { lamp.intensity = v; }, 'Light'),
    row('fill', 'Room fill', 0, 2, 0.05, fill.intensity, v => { fill.intensity = v; }),
    row('expo', 'Exposure', 0.3, 3, 0.01, 1, v => { renderer.toneMappingExposure = v; }),
    camRow('el', 'Camera height, degrees', 35, 90, 1, 'Camera'),
    camRow('fov', 'Lens', 12, 60, 1),
    camRow('lz', 'Look at depth', -1, 1, 0.01),
    camRow('fitX', 'Fit width', 1.5, 3, 0.02),
    camRow('fitZ', 'Fit depth', 1.2, 3, 0.02),
  ],
} });
