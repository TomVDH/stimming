// The readout on the stage: the run, the best, the wind and one word.
import { state } from '../state.ts';
import { stage } from '../setup.ts';

const hud = document.createElement('div');
hud.className = 'hud';
const run = document.createElement('div');
const wind = document.createElement('div');
hud.append(run, wind);
const word = document.createElement('div');
word.className = 'call';
word.setAttribute('role', 'status');
stage.append(hud, word);

export function showTally() {
  run.textContent = `In a row ${state.streak} · Best ${state.best}`;
  const { side, level } = state.wind;
  wind.textContent = level ? `Wind ${(side > 0 ? '→' : '←').repeat(level)}` : '';
}

export function call(text: string) {
  word.textContent = text;
  // A reflow restarts the fade.
  word.classList.remove('say');
  void word.offsetWidth;
  word.classList.add('say');
}
