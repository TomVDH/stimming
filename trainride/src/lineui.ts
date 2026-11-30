// Load order: bar runs first.
import './bar.ts';
import { qs, stage } from './setup.ts';
import { S } from './ride/ride.ts';
import { wake } from './loop.ts';

/* ---------- the line ---------- */
// The Route button opens a strip: the route with a tick per station, and the train on it.
// A drag along the strip moves the train; ?dev adds the top view to it.
export const lineUI = (() => {
  const L = S.length, el = document.createElement('div');
  el.className = 'tr-line';
  el.hidden = true;
  el.innerHTML = '<div class="tr-line-top"><b data-s></b><span data-k></span></div><div class="tr-line-track" role="slider" aria-label="Place on the route" tabindex="0"></div>';
  const track = el.querySelector<HTMLElement>('.tr-line-track')!, name = el.querySelector<HTMLElement>('[data-s]')!, km = el.querySelector<HTMLElement>('[data-k]')!;
  // Ticks: tall for the ends and the towns, short for the halts.
  const ticks = S.stations.map(([n, sv]) => {
    const t = document.createElement('i');
    t.style.left = `${sv / L * 100}%`;
    t.dataset.k = S.stationKind(n) as unknown as string;
    track.append(t);
    return t;
  });
  // The train on the line, facing along it.
  // The line's character: blue by a lake, dark through a tunnel, bright on a bridge.
  // Each lies under the ticks and the train; a short one keeps 3 px.
  const info = S.lineInfo();
  const seg = (cls: string, [a, b]: [number, number]) => { const e = document.createElement('span'); e.className = cls; e.style.left = `${a / L * 100}%`; e.style.width = `max(3px, ${(b - a) / L * 100}%)`; track.prepend(e); };
  for (const r of info.bridge) seg('tr-bri', r);
  for (const r of info.tun) seg('tr-tun', r);
  for (const r of info.lake) seg('tr-lake', r);
  const dot = document.createElement('u');
  dot.innerHTML = '<svg viewBox="0 0 26 14" width="26" height="14" aria-hidden="true"><path d="M2 3h15c4 0 7 3 7 7v1H2z" fill="currentColor" stroke="oklch(0.05 0.01 275)" stroke-width="2" paint-order="stroke" stroke-linejoin="round"/><path d="M5 5.5h3v2.5H5zM10 5.5h3v2.5h-3zM15 5.5h3v2.5h-3z" fill="oklch(0.05 0.01 275)"/></svg>';
  track.append(dot);
  let held = false;
  const lap = () => Math.floor(S.camX / L) * L;
  const seek = (e: PointerEvent) => { const r = track.getBoundingClientRect(); S.seek(lap() + Math.min(0.999, Math.max(0, (e.clientX - r.left) / r.width)) * L); show(); wake(); };
  // The stage must not take these presses for a lean or a click.
  for (const t of ['pointerdown', 'pointerup', 'pointermove', 'wheel', 'click']) el.addEventListener(t, e => e.stopPropagation());
  track.addEventListener('pointerdown', e => { held = true; try { track.setPointerCapture(e.pointerId); } catch { /* capture is optional */ } seek(e); });
  track.addEventListener('pointermove', e => { if (held) seek(e); });
  for (const t of ['pointerup', 'pointercancel']) track.addEventListener(t, () => { held = false; });
  // Arrow keys step half a kilometre.
  track.addEventListener('keydown', e => {
    const d = e.key === 'ArrowRight' ? 500 : e.key === 'ArrowLeft' ? -500 : 0;
    if (!d) return;
    e.preventDefault(); e.stopPropagation();
    S.seek(lap() + ((((S.camX + d) % L) + L) % L)); show(); wake();
  });
  function show() {
    if (el.hidden) return;
    const x = ((S.camX % L) + L) % L, [n, d] = S.stationNear(x), nx = S.nextStopInfo();
    dot.style.left = `${x / L * 100}%`;
    // At a platform, its name; on the way, the next stop and the minutes to it; in express, where we are.
    const here = d < 60 ? n : `${n}, ${(d / 1000).toFixed(1)} km`;
    name.textContent = S.express ? `Express · ${here}` : nx && d >= 60 ? (nx.t < 20 ? `Arriving · ${nx.name}` : `Next · ${nx.name} · ${Math.max(1, Math.round(nx.t / 60))} min`) : here;
    // A station this run passes without a stop shows dim.
    ticks.forEach((t, i) => { t.dataset.skip = S.stopsAt(i) ? '' : '1'; });
    km.textContent = `${(x / 1000).toFixed(1)} km · ${Math.round(S.speed * 3.6)} km/h`;
    track.setAttribute('aria-valuetext', name.textContent);
  }
  setInterval(show, 250);
  stage.append(el);
  return { el, toggle() { el.hidden = !el.hidden; show(); document.querySelector('.stim-ui .s2-chip[aria-keyshortcuts="L"]')?.setAttribute('aria-pressed', String(!el.hidden)); wake(); } };
})();
if (qs.has('line') || qs.has('dev')) lineUI.toggle();
