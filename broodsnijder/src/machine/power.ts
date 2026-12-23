/* ---------- power, go and stop ---------- */
// The machine starts switched off. The switch is on its lever side (Tom, 2026-11-30).
import { arrive } from '../ways/arrivals.ts';
import { DEV, S, tween } from '../util.ts';
import { vars } from '../state.ts';
import { reset } from '../qa.ts';
import { bagCut, FINISH_LIST, frozen, PUT_WAYS, qs, SPECIAL_NAME, stage, started } from '../main.ts';
import { wake } from '../loop.ts';
import { REST } from '../layout.ts';
import { endGrab, hover } from '../input.ts';
import { bagIt, layIn } from '../fx/screen.ts';
import { type LoafKind } from '../loaf.ts';
import { BAG_NAMES, BREADS, IN_BAG, LEVER_NAMES, LEVER_SHOTS, ORDER, OWN_IN_BAG, OWN_LEVER, OWN_TO_BAG, PUT_NAMES, SPECIALS, TO_BAG } from '../breads.ts';
import { ARRIVALS, io, out } from '../arrivals.ts';
export const power = { on: false, pressG: 0, pressR: 0, run: 0 };

// The switch: on, the motor spins the blades up once and settles; off, a cut in progress halts.
export function setPower(on: boolean) {
  if (power.on === on) return;
  power.on = on;
  S.jolt = Math.max(S.jolt, 0.12);
  if (on) { S.stop = false; tween(0.9, k => { S.spin = Math.sin(k * Math.PI) * 0.6; }, v => v).then(() => { S.spin = 0; }); }
  else haltCut();
  wake();
}
// Ends an automatic pull where it is; the lever springs back, the loaf stays.
export function haltCut() { power.run++; S.pull++; S.auto = false; S.spin = 0; endGrab(); }
// The green button: the machine cuts the loaf by itself. It also clears a stop.
export function pressGreen() {
  tween(0.2, k => { power.pressG = Math.sin(k * Math.PI); }, v => v);
  if (!power.on) return;
  S.stop = false;
  if (S.mode === 'loaded') autoPull();
  wake();
}
// The red button: an emergency stop. The blades halt and the loaf stays where it is.
export function pressRed() {
  tween(0.2, k => { power.pressR = Math.sin(k * Math.PI); }, v => v);
  if (!power.on) return;
  if (S.mode === 'loaded' && S.p < 0.9) { haltCut(); S.stop = true; S.jolt = Math.max(S.jolt, 0.5); }
  wake();
}
export async function autoPull() {
  if (S.auto || S.stop) return;
  // With the power off, the next step is to switch on.
  if (!power.on) { setPower(true); return; }
  const ep = vars.epoch, run = ++power.run;
  S.auto = true;
  const a0 = S.a, id = S.pull;
  // A hard loaf lets the pull go only to its next gate.
  const cap = vars.BREAD.gates?.[S.gate], to = cap ? Math.min(1, cap + 0.04) : 1;
  // A slow, even pull gives each shot its beat. A jam ends the pull.
  await tween(2.9 * Math.max(0, to - a0) + 0.1, k => { if (id === S.pull && run === power.run) S.a = a0 + (to - a0) * k; }, v => v);
  if (ep === vars.epoch && run === power.run) await tween(0.2, () => {});
  // A stop or a new run has already taken the lever.
  if (run === power.run) S.auto = false;
  wake();
}
export async function toggleTray() {
  if (!started || S.take) return;
  const id = ++vars.trayEpoch, from = S.tray, to = S.trayOpen ? 0 : 1;
  S.trayOpen = !S.trayOpen;
  // The drawer jerks open, and the crumbs fly as it stops.
  await tween(to ? 0.32 : 0.4, k => { if (id === vars.trayEpoch) S.tray = from + (to - from) * k; }, to ? out : io);
  if (id !== vars.trayEpoch || !to) return;
  S.jolt = Math.max(S.jolt, 0.35);
  vars.tray.burst(frozen ? 120 : 520);
  wake();
}
// The Bread control: a fresh loaf of the picked kind, at rest.
export function pickBread(id: LoafKind) {
  const at = ORDER.indexOf(id);
  if (at < 0 || !vars.loaves) return;
  reset();
  vars.loaf.group.visible = false;
  vars.breadAt = at;
  vars.BREAD = BREADS[id];
  vars.loaf = vars.loaves[id];
  vars.loaf.group.position.copy(REST);
  vars.loaf.group.rotation.set(0, 0, 0);
  // A picked loaf arrives too.
  const ep = vars.epoch;
  S.mode = 'placing';
  arrive(ep).then(ok => { if (ok) { S.mode = 'rest'; hover(); } });
  wake();
}
// Dev mode: plays one loop without a hand, as far as the stage named by stop, with the Dev picks.
// stop: 'rest' (the loaf has arrived), 'loaded' (it is in the cradle), 'cut' (the lever is done),
// 'fanned' (the finish is done) or 'bagged' (the bag has gone). False when a reset ended the run.
export async function devLoop(stop: string, run: number) {
  const until = async (test: () => boolean) => { while (run === DEV.run && !test()) await tween(0.15, () => {}); return run === DEV.run; };
  const hold = async (sec: number) => { await tween(sec, () => {}); return run === DEV.run; };
  DEV.mine = true; pickBread(ORDER[vars.breadAt]); DEV.mine = false;
  DEV.at = 'spawn';
  setPower(true);
  if (!await until(() => S.mode === 'rest')) return false;
  if (stop === 'rest') return hold(0.8);
  DEV.at = 'put';
  layIn();
  if (!await until(() => S.mode !== 'placing')) return false;
  if (stop === 'loaded') return hold(0.6);
  DEV.at = 'lever';
  for (;;) {
    if (!await until(() => !S.auto && !S.kick)) return false;
    if (S.mode !== 'loaded') break;
    S.stop = false;
    autoPull();
    if (!await until(() => S.auto || S.mode !== 'loaded')) return false;
  }
  if (stop === 'cut') return hold(0.3);
  if (!await until(() => S.mode === 'fanned' && S.hold === 0)) return false;
  if (stop === 'fanned') return hold(0.5);
  DEV.at = 'tobag';
  bagIt();
  if (!await until(() => S.mode === 'bagging')) return false;
  return until(() => S.mode === 'rest');
}
export async function devPlay() { devTag(''); await devLoop('bagged', ++DEV.run); }
// The reel: every cut of one type, one after the other. The other rows keep their picks.
// stop: how far each loop runs, so a reel shows its own stage and no more.
export const REELS: Record<string, { name: string; stop: string; list: () => [string, string][]; set: (v: string) => void }> = {
  spawn: { name: 'Spawn cut', stop: 'rest', list: () => ARRIVALS.map(([n], i) => [String(i), n]), set: v => { DEV.spawn = v; } },
  put: { name: 'Put on bread cut', stop: 'loaded', list: () => [...PUT_WAYS.map((v): [string, string] => [v, PUT_NAMES[v]]), ...Object.keys(SPECIALS).map((id): [string, string] => [id, SPECIAL_NAME[id] || id])], set: v => { DEV.putOn = v; } },
  lever: { name: 'Cutting cut', stop: 'cut', list: () => [...LEVER_SHOTS, ...OWN_LEVER].map(v => [v, LEVER_NAMES[v]]), set: v => { DEV.lever = v; } },
  after: { name: 'After cut cut', stop: 'fanned', list: () => FINISH_LIST, set: v => { DEV.after = v; } },
  tobag: { name: 'Before bag cut', stop: 'bagged', list: () => [...TO_BAG, ...OWN_TO_BAG].map(v => [v, BAG_NAMES[v] || v]), set: v => { bagCut.forceTo = v; } },
  inbag: { name: 'Put in bag cut', stop: 'bagged', list: () => [...IN_BAG, ...OWN_IN_BAG].map(v => [v, BAG_NAMES[v] || v]), set: v => { bagCut.forceIn = v; } },
};
export async function devReel() {
  const R = REELS[DEV.reel], run = ++DEV.run, list = R.list();
  // The row's own pick comes back when the reel ends.
  const keep = { ...DEV, forceTo: bagCut.forceTo, forceIn: bagCut.forceIn };
  for (let n = 0; n < list.length; n++) {
    R.set(list[n][0]);
    devTag(`${R.name} ${n + 1}/${list.length} · ${list[n][1]}`);
    if (!await devLoop(R.stop, run)) break;
  }
  Object.assign(DEV, { spawn: keep.spawn, putOn: keep.putOn, lever: keep.lever, after: keep.after });
  bagCut.forceTo = keep.forceTo; bagCut.forceIn = keep.forceIn;
  if (run === DEV.run) devTag('');
}
export function devTag(text: string) {
  if (!qs.has('dev') && !qs.has('review')) return;
  if (!vars.devTagEl) {
    vars.devTagEl = document.createElement('div');
    vars.devTagEl.style.cssText = 'position:absolute;left:12px;top:12px;z-index:5;padding:4px 8px;font:700 12px/1.2 ui-monospace,monospace;color:#fff;background:#000a;border-radius:4px;pointer-events:none';
    stage.append(vars.devTagEl);
  }
  vars.devTagEl.textContent = text;
  vars.devTagEl.hidden = !text;
}
