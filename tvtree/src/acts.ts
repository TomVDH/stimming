// Load order: input listens first, so arrow keys run before these keys.
import './input.ts';
import { KY } from './models/tree.ts';
import { ui } from './setup.ts';
import { state } from './state.ts';
import { sets, type TvSet } from './world/sets.ts';
import { changeChannel, dealLineup, fresh, powerSet } from './screens/channels.ts';
import { party, startParty } from './screens/party.ts';
import { startWatch, watch } from './screens/watch.ts';
import { carried, carry, dropCarried } from './screens/pass.ts';
import { toggleLantern } from './play/lantern.ts';
import { setRemoteActs, setRemoteEyes } from './play/remote.ts';
import { picked, shake } from './input.ts';
import { zoom, zoomTo } from './view/camera.ts';
import { wake } from './loop.ts';

// Waves start at the trunk and spread out along the branches.
const waveDelay = (s: TvSet, ms: number) => Math.hypot(s.c[0], s.c[1] - 1.6 * KY) * ms;
export const ACTS = {
  // Shuffle deals a new lineup; every lit set tunes into it.
  shuffle() {
    dealLineup();
    for (const s of sets) if (s.power) setTimeout(() => changeChannel(s, fresh(), false), waveDelay(s, 160));
  },
  shake,
  // The lit sets tune to one big picture now.
  tune() {
    if (party.phase === 'idle' && !watch.on && sets.some(s => s.power)) startParty((party.kind + 1 + Math.floor(Math.random() * 3)) % 4);
  },
  eyes: () => startWatch(),
  lantern: toggleLantern,
  // With any set lit, all go dark; with all dark, all come on.
  power: () => powerAll(!sets.some(s => s.power)),
};
// The power wave starts at the trunk.
function powerAll(on: boolean) {
  for (const s of sets) setTimeout(() => powerSet(s, on), waveDelay(s, 140));
}
// Eyes is disabled while it would do nothing.
let actState = '';
export function syncActs() {
  const calm = party.phase === 'idle' && !watch.on;
  const eyes = calm && sets.filter(s => s.power && s.lost === 0).length >= 3, any = sets.some(s => s.power);
  const st = `${+eyes}${+any}`;
  if (st === actState) return;
  actState = st;
  setRemoteEyes(eyes);
}
// The remote has the buttons; these keys do the same.
const ACT_KEYS: Record<string, ActName | undefined> = { s: 'shuffle', e: 'eyes', o: 'power', t: 'tune', l: 'lantern' };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || !state.ready || e.defaultPrevented) return;
  if ((e.target as Element | null)?.closest?.('input, textarea, select, [contenteditable]')) return;
  const a = ACT_KEYS[e.key.toLowerCase()];
  if (a) { e.preventDefault(); ACTS[a](); wake(); }
  else if (e.key.toLowerCase() === 'c' && picked >= 0) { e.preventDefault(); carry(); }
  else if (e.key === 'Escape' && carried) dropCarried();
  // Plus and minus zoom about the current view.
  else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomTo(zoom.goal * 1.25, zoom.gx, zoom.gy); }
  else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomTo(zoom.goal / 1.25, zoom.gx, zoom.gy); }
});
export type ActName = keyof typeof ACTS;
// The remote's buttons run these; Mute flips the shell's sound.
const REMOTE: Record<string, () => void> = { power: ACTS.power, shuffle: ACTS.shuffle, eyes: ACTS.eyes, tune: ACTS.tune, mute: () => ui.sound.toggle() };
setRemoteActs(a => { REMOTE[a]?.(); wake(); });
