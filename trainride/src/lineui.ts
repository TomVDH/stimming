// Load order: bar runs first.
import { cinema } from './bar.ts';
import { qs, stage } from './setup.ts';
import { ROUTE } from './route/load.ts';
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
  const views = ROUTE.ride.views;
  const marker = views && buildMap();
  function buildMap() {
    // Integrate the baked rail curvature, then rotate the chord to fit the strip.
    const { k, ds } = ROUTE.line.curve;
    let angle = 0, x = 0, y = 0;
    const points = [[0, 0]];
    for (const turn of k) {
      angle += turn * ds / 1e4;
      x += Math.cos(angle); y += Math.sin(angle);
      points.push([x,y]);
    }
    const len = Math.hypot(x,y) || 1;
    const path = points.map(([a,b]) => [(a*x+b*y)/len, (a*y-b*x)/len]);
    const extent = (i: number) => path.map(p => p[i]);
    const left = Math.min(...extent(0)), top = Math.min(...extent(1));
    const dx = Math.max(...extent(0))-left || 1, dy = Math.max(...extent(1))-top || 1;
    const xy = (metres: number) => {
      const f = Math.min(metres/ds, path.length-1), i = Math.floor(f);
      const a = path[i], b = path[i+1] || a;
      return [14 + 572*(a[0]+(b[0]-a[0])*(f-i)-left)/dx, 10 + 80*(a[1]+(b[1]-a[1])*(f-i)-top)/dy];
    };
    const board = document.createElement('div');
    board.className = 'tr-map';
    const line = path.filter((_,i) => i%8===0).map((_,i)=>xy(i*8*ds).join(',')).join(' ');
    board.innerHTML = `<svg viewBox="0 0 600 100" aria-label="Route schematic" role="img">
      <polyline points="${line} ${xy(L)}" fill="none" stroke="#e4e1db" stroke-width="2.5"/>
      ${S.stations.map(([n,m]) => { const [a,b]=xy(m); return `<circle cx="${a}" cy="${b}" r="${S.stationKind(n)===1?4:2.6}" stroke="#fff" fill="#272931"/>`; }).join('')}
      <circle r="6" stroke="white" stroke-width="2" fill="#ec4037"/></svg>`;
    const pin = board.querySelector('circle:last-child')!;
    const ends = document.createElement('div');
    ends.className = 'tr-line-top';
    for (const label of [ROUTE.ride.terminus, ROUTE.ride.end]) {
      const span = document.createElement('span'); span.textContent = label; ends.append(span);
    }
    board.prepend(ends);
    const nav = document.createElement('div');
    nav.className = 'tr-views';
    for (const [label,m] of views!) {
      const b = document.createElement('button');
      b.textContent = label;
      b.onclick = () => { S.seek(lap()+m); show(); wake(); };
      nav.append(b);
    }
    const film = document.createElement('button');
    film.textContent = 'Cinema';
    film.title = 'Tap or press Esc to return';
    film.onclick = () => cinema(true);
    nav.append(film);
    el.prepend(board);
    el.append(nav);
    return (m: number) => pin.setAttribute('transform', `translate(${xy(m)})`);
  }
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
    marker?.(x);
    track.setAttribute('aria-valuenow', (100*x/L).toFixed(2));
    // At a platform, its name; on the way, the next stop and the minutes to it; in express, where we are.
    const here = d < 60 ? n : `${n}, ${(d / 1000).toFixed(1)} km`;
    name.textContent = S.express ? `Express · ${here}` : nx && d >= 60 ? (nx.t < 20 ? `Arriving · ${nx.name}` : `Next · ${nx.name} · ${Math.max(1, Math.round(nx.t / 60))} min`) : here;
    // A station this run passes without a stop shows dim.
    ticks.forEach((t, i) => { t.dataset.skip = S.stopsAt(i) ? '' : '1'; });
    km.textContent = `${(x / 1000).toFixed(1)} km · ${Math.round(S.speed * 3.6)} km/h`;
    if (marker && nx && d >= 60) name.textContent += ` · ${(nx.d / 1000).toFixed(1)} km`;
    track.setAttribute('aria-valuetext', name.textContent);
  }
  setInterval(show, 250);
  stage.append(el);
  return { el, toggle() { el.hidden = !el.hidden; show(); wake(); } };
})();
if (qs.has('line') || qs.has('dev')) lineUI.toggle();
