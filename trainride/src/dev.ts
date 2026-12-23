// Load order: lineui runs first.
import './lineui.ts';
import { qs, renderer } from './setup.ts';
import { S } from './ride/ride.ts';
import { ARR0, DOOR, MIX, MIXKEY, MUTE, SOLO, applyMix, clips, cut, door, horn, kit, passBy, shot, voice } from './sound/sound.ts';
import { draw, wake } from './loop.ts';
import { lineUI } from './lineui.ts';
import { STN } from './cabin/pid.ts';

// The QA handle on window, set under ?dev.
interface TrainHandle {
  S: typeof S;
  wake: typeof wake;
  // One step of the ride and its sound, with no frame drawn.
  tick?: (dt: number) => void;
  // Mean milliseconds per drawn frame over n frames.
  bench?: (n?: number) => number;
}
declare global {
  interface Window {
    __train?: TrainHandle;
    // The sound's layer state, for QA.
    __rec?: string;
  }
}

/* ---------- dev (?dev) ---------- */
// The line strip gains the top view; a mixer sets the sound by ear.
if (qs.has('dev')) {
  // QA scripts drive the scene through this handle.
  window.__train = { S, wake };
  // Dev: one step of the ride and its sound, with no frame drawn.
  window.__train.tick = dt => { S.update(dt, 1); voice(dt); };
  // Dev: mean milliseconds per drawn frame, with the GPU forced to finish each one.
  window.__train.bench = (n = 40) => {
    const gl = renderer.getContext() as WebGL2RenderingContext, px = new Uint8Array(4);
    const t0 = performance.now();
    for (let i = 0; i < n; i++) {
      draw();
      // The read waits for the GPU; the prop readback's buffer must step aside for it.
      const pb = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb);
    }
    return (performance.now() - t0) / n;
  };
  const box = document.createElement('div');
  box.className = 'tr-line-dev';
  box.innerHTML = '<label style="display:flex;align-items:center;gap:6px"><input type="checkbox" data-top> Top view</label><input type="range" data-alt min="120" max="4000" value="500" step="20"><span data-h>500 m</span>';
  lineUI.el.append(box);
  // The plan view: straight down on the built scene, from a set height.
  const topOn = box.querySelector<HTMLInputElement>('[data-top]')!, alt = box.querySelector<HTMLInputElement>('[data-alt]')!, altH = box.querySelector<HTMLElement>('[data-h]')!;
  const setTop = () => { S.top(topOn.checked, +alt.value); altH.textContent = `${alt.value} m`; wake(); };
  topOn.addEventListener('change', setTop);
  alt.addEventListener('input', setTop);
  if (qs.has('top')) { topOn.checked = true; if (+qs.get('top')!) alt.value = qs.get('top')!; setTop(); }
  // Start at: a station or a kilometre; the page reloads there with ?from=, at speed.
  const start = document.createElement('label');
  start.style.cssText = 'display:flex;align-items:center;gap:6px;margin-top:4px';
  const km = (m: number) => (m / 1000).toFixed(1);
  // Station names come from map data: options take them as text.
  const pick = document.createElement('select'), kmIn = Object.assign(document.createElement('input'), { type: 'number', step: '0.1', min: '0', placeholder: 'km' });
  kmIn.style.width = '64px';
  pick.add(new Option('Start', ''));
  for (const [n, d] of STN) pick.add(new Option(`${n} (${km(d)} km)`, km(Math.max(0, d - 600))));
  start.append('Start at', pick, kmIn);
  box.append(start);
  const go = (v: string) => {
    if (!v) return;
    const u = new URL(location.href);
    u.searchParams.delete('x'); u.searchParams.set('from', v);
    location.href = u.toString();
  };
  if (qs.has('from')) kmIn.value = qs.get('from')!;
  pick.addEventListener('change', () => go(pick.value));
  kmIn.addEventListener('change', () => go(kmIn.value));
  // The sound mixer: one row per layer, to set each by ear. Levels save in this browser.
  const NAMES: Record<string, string> = { master: 'All sound', bed: 'Running noise', idle: 'Stand hum', whine: 'Whine', depart: 'Air and doors', arrive: 'Squeal, jolt, air', points: 'Points clatter', joints: 'Rail joint', pass: 'Passing train', horn: 'Horn', knock: 'Pass knock', thud: 'Bass thud', latch: 'Door knock', door: 'Door muffle' };
  NAMES.cabin = 'Cabin stereo';
  const mx = document.createElement('div');
  mx.style.cssText = 'position:fixed;left:16px;bottom:64px;z-index:50;width:min(330px,calc(100vw - 32px));max-height:calc(100vh - 220px);overflow:auto;padding:8px 10px;border-radius:10px;background:oklch(0.16 0.01 260 / 0.9);backdrop-filter:blur(8px);color:oklch(0.92 0.01 260);font:500 12px/1.5 B612,system-ui,sans-serif';
  const btn = 'font:inherit;color:inherit;background:oklch(0.26 0.01 260);border:0;border-radius:5px;padding:1px 7px;cursor:pointer';
  mx.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>Sound mix</b><span><button data-fold style="${btn}">Hide</button></span></div><div data-body>`
    + Object.keys(MIX).map(k => `<div data-row="${k}" style="display:grid;grid-template-columns:104px 1fr 34px auto auto;gap:6px;align-items:center"><span>${NAMES[k]}</span><input type="range" min="0" max="${k === 'door' ? 1 : 2.5}" step="0.05" value="${MIX[k]}"><span data-v>${(+MIX[k]).toFixed(2)}</span>${k === 'master' || k === 'door' ? '<span></span><span></span>' : `<button data-m style="${btn}">M</button><button data-s style="${btn}">S</button>`}</div>`).join('')
    + `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px">${[['depart', 'Departure'], ['arrive', 'Arrival'], ['latch', 'Door knock'], ['doorT', 'Door open/shut'], ['points', 'Points'], ['joints', 'Joint'], ['pass', 'Passing train'], ['horn', 'Horn']].map(([k, n]) => `<button data-play="${k}" style="${btn}">▶ ${n}</button>`).join('')}</div>`
    + `<div style="display:flex;gap:5px;margin-top:6px"><button data-reset style="${btn}">Reset</button><button data-copy style="${btn}">Copy levels</button></div><div data-now style="margin-top:6px;opacity:0.75"></div><textarea data-out readonly rows="2" style="width:100%;margin-top:4px;font:11px ui-monospace,monospace;background:oklch(0.12 0.01 260);color:inherit;border:0;border-radius:5px;display:none"></textarea></div>`;
  document.body.append(mx);
  const body = mx.querySelector<HTMLElement>('[data-body]')!, outT = mx.querySelector<HTMLTextAreaElement>('[data-out]')!;
  const putMix = () => { try { localStorage.setItem(MIXKEY, JSON.stringify(MIX)); } catch { /* storage is optional */ } applyMix(); };
  const paint = () => mx.querySelectorAll<HTMLElement>('[data-row]').forEach(r => {
    const k = r.dataset.row!;
    r.querySelector('input')!.value = MIX[k] as unknown as string;
    r.querySelector('[data-v]')!.textContent = (+MIX[k]).toFixed(2);
    const m = r.querySelector<HTMLElement>('[data-m]'), so = r.querySelector<HTMLElement>('[data-s]');
    if (m) m.style.background = MUTE.has(k) ? 'oklch(0.55 0.16 25)' : 'oklch(0.26 0.01 260)';
    if (so) so.style.background = SOLO.has(k) ? 'oklch(0.7 0.14 90)' : 'oklch(0.26 0.01 260)';
  });
  mx.addEventListener('input', e => { const r = (e.target as HTMLInputElement).closest<HTMLElement>('[data-row]'); if (!r) return; MIX[r.dataset.row!] = +(e.target as HTMLInputElement).value; paint(); putMix(); });
  mx.addEventListener('click', e => {
    const b = (e.target as Element).closest('button');
    if (!b) return;
    const r = b.closest<HTMLElement>('[data-row]'), k = r?.dataset.row;
    if (b.dataset.fold !== undefined) { const h = body.style.display === 'none'; body.style.display = h ? '' : 'none'; b.textContent = h ? 'Hide' : 'Show'; return; }
    if (b.dataset.m !== undefined) { MUTE.has(k!) ? MUTE.delete(k!) : MUTE.add(k!); }
    if (b.dataset.s !== undefined) { SOLO.has(k!) ? SOLO.delete(k!) : SOLO.add(k!); }
    if (b.dataset.reset !== undefined) { for (const n of Object.keys(MIX)) MIX[n] = 1; MUTE.clear(); SOLO.clear(); DOOR.hold = false; }
    if (b.dataset.copy !== undefined) { outT.style.display = ''; outT.value = JSON.stringify(MIX); outT.select(); navigator.clipboard?.writeText(outT.value).catch(() => {}); }
    // The one-shots play at once; they need the sound on and the clips loaded.
    const ac = kit.live();
    if (b.dataset.play && ac && clips) {
      const p = b.dataset.play;
      if (p === 'depart') cut(ac, clips.away, 0, 3.4, 1.0, 'depart', 0.2, 0.5);
      if (p === 'arrive') cut(ac, clips.stop, ARR0, 48.0, 0.8, 'arrive', 0.6, 0.6);
      if (p === 'latch') shot(ac, clips.thump, 0.14, 0, 0.005, 1.8, 'latch');
      if (p === 'doorT') { DOOR.hold = true; door(ac, !DOOR.open); }
      if (p === 'points') shot(ac, clips.points, 0.8, 0, 0.03, 1, 'points');
      if (p === 'joints') shot(ac, clips.joints, 0.55, 0, 0.03, 1, 'joints');
      if (p === 'pass') passBy(ac, 1.2, 3.5);
      if (p === 'horn') horn(ac, 1.18);
    }
    paint(); putMix(); wake();
  });
  const nowT = mx.querySelector('[data-now]')!;
  setInterval(() => { nowT.textContent = kit.live() ? (clips ? window.__rec || 'waiting for the first frame' : 'loading the clips') : 'Sound is off: turn it on, top right.'; }, 300);
}
