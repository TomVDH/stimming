// The driving view in the Studio's own style. It copies the Studio's rules, so both stay alike.
// The Studio's own driving buttons stay in the page, hidden. The new ones press them.
const ico = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, P = (d) => `<path d="${d}"/>`;
const ICON = {
  seat: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="2.3"/>' + P('M3.6 10.6 9.8 11.4m4.4 0 6.2-.8M12 14.3v6.2'), sound: P('M4 9.5v5h4l5 4v-13l-5 4Z') + '<path class="on" d="M16.5 9a4.5 4.5 0 0 1 0 6m2.6-8.6a8.6 8.6 0 0 1 0 11.2"/><path class="off" d="m16.5 9.5 5 5m0-5-5 5"/>',
  settings: P('M3 7h4m4 0h10M3 17h10m4 0h4') + '<circle cx="9" cy="7" r="2.4"/><circle cx="15" cy="17" r="2.4"/>', close: P('M6 6l12 12M18 6 6 18'),
  left: P('M10 5 3 12l7 7v-4.2h11V9.2H10Z'), right: P('m14 5 7 7-7 7v-4.2H3V9.2h11Z'), both: P('M12 3.8 21.2 20H2.8ZM12 10.2 15.7 17H8.3Z'),
  beam: P('M12.5 5c5.4 0 8.5 3 8.5 7s-3.1 7-8.5 7c-1.9-4.2-1.9-9.8 0-14Z') + '<path d="M8.5 7.5 3 9m5 3H3m5.5 4.5L3 18"/>', dark: P('M20 14.2A8.2 8.2 0 1 1 9.8 4a6.6 6.6 0 0 0 10.2 10.2Z'), wind: P('M3.5 19V12L8.5 5h12v14ZM3.5 12h17M12 14.5v3m-1.6-1.5 1.6 1.6 1.6-1.6'),
};
const btn = (id, title, icon, extra = '') => `<button type="button" id="${id}" title="${title}" aria-label="${title}" ${extra}>${ico(ICON[icon])}</button>`;
const slider = ([k, t, a, z, s, , u]) => `<label class="sl"><span>${t}</span><output>${V[k]} ${u}</output><input type="range" data-k="${k}" data-u="${u}" min="${a}" max="${z}" step="${s}" value="${V[k]}" aria-label="${t}"></label>`;
const ride = document.createElement('main'); ride.id = 'ride';
ride.innerHTML = `<header><div class="identity"></div>
<nav class="tray" aria-label="Mode"><button type="button" data-mode="beauty">Studio</button><button type="button" data-mode="inspect">Inspect</button><button type="button" aria-pressed="true">Drive</button></nav>
<div class="tools">${btn('rseat', 'Driver view (C)', 'seat', 'aria-pressed="false"')}${btn('rsound', 'Engine sound', 'sound', 'aria-pressed="false"')}<button type="button" id="settings" aria-controls="rsheet" aria-expanded="false" title="Driving settings" aria-label="Driving settings">${ico(ICON.settings)}</button></div></header>
<aside id="rsheet" hidden><div class="heading"><h2>Driving settings</h2>${btn('close', 'Close panel', 'close')}</div>
<section><h3>Engine sound</h3>${G[0][2].map(slider).join('')}</section>
<details><summary>Fine tuning</summary>${G.slice(1).map(([n, id, l]) => `<section><h3><label>${n}<input type="checkbox" data-g="${id}" ${ON[id] ? 'checked' : ''}></label></h3>${l.map(slider).join('')}</section>`).join('')}</details>
<div class="choices"><button type="button" data-a="copy">Copy settings</button><button type="button" data-a="reset">Reset</button></div>
<section class="keys"><h3>Keys</h3><dl>${[['W', 'Gas'], ['Z', 'Half gas'], ['S', 'Brake'], ['A D', 'Steer'], ['Space', 'Handbrake'], ['1 to 5, N, R', 'Gears'], ['X', 'Shift up'], ['Q E F', 'Indicators, hazards'], ['H', 'Headlights'], ['V', 'Windows'], ['C', 'Driver view'], ['Esc', 'Back to Studio']].map(([k, t]) => `<dt>${k}</dt><dd>${t}</dd>`).join('')}</dl></section></aside>
<footer><div class="tray read"><div><b id="rkmh">0</b><small>km/h</small></div><div><b id="rrpm">850</b><small>rpm</small><i aria-hidden="true"><s></s></i></div></div>
<div class="tray framing" role="group" aria-label="Gear">${['R', 'N', '1', '2', '3', '4', '5'].map((g) => `<button type="button" data-gear="${g}" aria-label="${{ R: 'Reverse', N: 'Neutral' }[g] ?? 'Gear ' + g}">${g}</button>`).join('')}</div>
<div class="levels"><div class="tray" role="group" aria-label="Lights and windows">${btn('rleft', 'Left indicator (Q)', 'left', 'data-press="[data-turn=left]"')}${btn('rboth', 'Hazards (F)', 'both', 'data-press="[data-turn=both]"')}${btn('rright', 'Right indicator (E)', 'right', 'data-press="[data-turn=right]"')}${btn('rbeam', 'Headlights (H)', 'beam', 'data-press="#beam"')}${btn('rdark', 'Night', 'dark', 'data-press="#dark"')}${btn('rwind', 'Windows (V)', 'wind', 'data-press="#wind"')}</div></div></footer>`;
const rcss = document.createElement('style'); rcss.textContent = `body:not(.drive) #ride{display:none!important}
body.drive:not(.ridenight){--ink:#19201f;--muted:#535b59;--panel:#fdfdfbef;--line:#1d332922;--over:#21342f10;color-scheme:light}
body.drive #go,body.drive #dash :is(.dials,.gate,.stalk,p){display:none!important}
body.drive #dash,body.drive #dash.inside{left:50%;right:auto;transform:translateX(-50%);bottom:calc(max(15px,env(safe-area-inset-bottom)) + 116px);padding:0!important;background:none!important;box-shadow:none;border:0;opacity:1;max-width:none;width:min(560px,calc(100vw - 24px));pointer-events:none;overflow:visible}
body.drive #dash .pedals{pointer-events:auto}body.drive #dash .pedals button{background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:14px;font:500 13px/1.2 inherit;min-height:64px}body.drive #dash .pedals button.down{background:var(--ink);color:var(--panel)}
#ride footer .tray{gap:3px}#ride footer .tray button{min-width:38px;padding:0;height:38px}#ride .framing button{font-size:14px;font-variant-numeric:tabular-nums}
#ride .read{justify-self:start;display:flex;gap:24px;align-items:baseline;padding:6px 18px 9px 12px;pointer-events:none}#ride .read>div{position:relative;white-space:nowrap}#ride .read b{font-size:32px;line-height:1.1;font-weight:600;letter-spacing:-.04em;font-variant-numeric:tabular-nums;display:inline-block;text-align:right;min-width:2.1ch}#rrpm{min-width:3.4ch!important}#ride .read small{font-size:12px;color:var(--muted);margin-left:5px}
#ride .read i{position:absolute;left:0;right:0;bottom:-4px;display:block;height:3px;border-radius:2px;background:var(--line);overflow:hidden;margin-top:2px}#ride .read s{display:block;height:100%;transform-origin:0 50%;transform:scaleX(.1);background:var(--ink)}#ride .read s.red{background:#c43c2c}
#ride button.lit{background:#e79a2b;color:#19201f}#ride #rsound[aria-pressed=true] .off,#ride #rsound[aria-pressed=false] .on{display:none}#ride #rbeam[data-high]{box-shadow:inset 0 -3px 0 #3f8fd8}
#ride label.sl{display:grid;grid-template-columns:1fr auto;gap:0 8px;min-height:0;padding:5px 0}#ride label.sl output{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}#ride label.sl input{grid-column:1/-1;width:100%;margin:3px 0 4px}
#ride h3 label{min-height:0;font-size:13px;cursor:pointer}#ride summary{font-size:13px;font-weight:600;cursor:pointer;margin-top:14px;border-top:1px solid var(--line);padding:14px 0 4px;pointer-events:auto}#ride details section:first-of-type h3{border:0;margin-top:6px;padding-top:8px}#ride aside>.choices{margin-top:14px}#ride aside :is(label,input,summary){pointer-events:auto}
#ride dl{display:grid;grid-template-columns:auto 1fr;gap:5px 14px;margin:0;font-size:13px}#ride dt{font-weight:600}#ride dd{margin:0;color:var(--muted)}
@media(max-width:849px){#ride .read{grid-column:1;grid-row:1;gap:14px}#ride .read b{font-size:26px}#ride footer .tray button{min-width:33px;height:36px}}
@media(max-width:849px){#ride aside{top:126px;bottom:auto;width:300px;max-height:calc(100dvh - 290px)}}@media(max-width:500px){#ride aside{left:14px;right:14px;width:auto;max-height:calc(100dvh - 370px)}}
@media(max-width:500px){#ride footer{row-gap:8px;column-gap:6px}#ride .levels{grid-column:1/-1;grid-row:1;justify-self:center}#ride .levels .tray button{min-width:44px}#ride .read{grid-row:2;grid-column:1;padding:8px 8px 10px 4px;gap:4px}#ride .framing{grid-row:2;grid-column:2;justify-self:end}#ride footer .framing button{min-width:25px;width:25px;padding:0}#ride footer .framing{gap:2px;padding:4px 3px}#ride .read b{font-size:18px}#ride .read small{margin-left:2px;font-size:10px}}
@media(max-height:540px){#ride footer{grid-template-columns:1fr auto auto;gap:10px}#ride .framing{grid-column:auto;grid-row:auto}}`;
function copyRules() { // The Studio's rules for its own controls, once more for the driving view.
  const walk = (rules) => [...rules].map((r) => { if (r.media) { const x = walk(r.cssRules); return x && `@media ${r.media.mediaText}{${x}}`; } if (!r.selectorText?.includes('#studio')) return ''; const sel = r.selectorText.split(/,(?![^(]*\))/).filter((q) => q.includes('#studio') && !q.includes('.drive #studio')).map((q) => q.replaceAll('#studio', '#ride')).join(','); return sel && `${sel}{${r.style.cssText}}`; }).join('\n');
  return [...document.styleSheets].map((s) => { try { return walk(s.cssRules); } catch { return ''; } }).join('\n');
}
const $r = (q) => ride.querySelector(q), dashQ = (q) => document.querySelector('#dash ' + q);
function mountRide() {
  if (ride.isConnected) return; const c = document.createElement('style'); c.textContent = copyRules(); document.head.append(c, rcss); const id = document.querySelector('#studio .identity'); if (id) $r('.identity').innerHTML = id.innerHTML; document.body.append(ride);
}
const setA = (el, k, v) => { if (el.getAttribute(k) !== v) el.setAttribute(k, v); }, setT = (el, v) => { if (el.textContent !== v) el.textContent = v; };
let count = 0, shown = 0;
function tell(now) {
  count = driving() ? requestAnimationFrame(tell) : 0; if (now - shown < 60 || !window.lab?.D) return; shown = now; const D = window.lab.D, g = String(D.next ?? D.gear), f = Math.min(1, D.rpm / 7000);
  setT($r('#rkmh'), String(Math.round(Math.hypot(D.vx, D.vz) * 3.6))); setT($r('#rrpm'), String(Math.round(D.rpm / 10) * 10)); const s = $r('.read s'); s.style.transform = `scaleX(${f.toFixed(3)})`; s.classList.toggle('red', D.rpm > 6300);
  for (const b of ride.querySelectorAll('[data-gear]')) setA(b, 'aria-pressed', String(b.dataset.gear === g));
  for (const b of ride.querySelectorAll('[data-press]')) { const o = dashQ(b.dataset.press); if (!o) continue; b.classList.toggle('lit', o.classList.contains('lit')); setA(b, 'aria-pressed', o.id === 'wind' ? String(/up/i.test(o.textContent)) : o.getAttribute('aria-pressed') ?? 'false'); }
  $r('#rbeam').toggleAttribute('data-high', /high/i.test(dashQ('#beam')?.textContent ?? '')); document.body.classList.toggle('ridenight', dashQ('#dark')?.getAttribute('aria-pressed') === 'true'); setA($r('#rseat'), 'aria-pressed', dashQ('#seat')?.getAttribute('aria-pressed') ?? 'false');
}
const countOn = () => { if (!driving() || !document.getElementById('dash')) return; mountRide(); if (!count) count = requestAnimationFrame(tell); };
const text = () => JSON.stringify({ ...V, off: Object.keys(ON).filter((k) => !ON[k]) }), save = () => { try { localStorage.setItem(KEY, text()); } catch {} g?.set(false); };
const sheet = (open) => { $r('#rsheet').hidden = !open; setA($r('#settings'), 'aria-expanded', String(open)); };
const sound = (v) => { on = v; setA($r('#rsound'), 'aria-pressed', String(on)); on ? wake() : halt(); };
ride.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return; if (e.detail) b.blur();
  if (b.dataset.mode) { document.getElementById('go').click(); if (b.dataset.mode === 'inspect') document.getElementById('inspect')?.click(); }
  else if (b.dataset.gear) window.lab.shiftTo(b.dataset.gear); else if (b.dataset.press) dashQ(b.dataset.press)?.click();
  else if (b.id === 'rseat') dashQ('#seat')?.click(); else if (b.id === 'rsound') sound(!on); else if (b.id === 'settings') sheet($r('#rsheet').hidden); else if (b.id === 'close') sheet(false);
  else if (b.dataset.a === 'reset') { for (const i of ride.querySelectorAll('input[data-k]')) { i.value = DEF[i.dataset.k]; i.dispatchEvent(new Event('input', { bubbles: true })); } }
  else if (b.dataset.a === 'copy') { try { await navigator.clipboard.writeText(text()); b.textContent = 'Copied'; } catch { b.textContent = 'Copy failed'; } setTimeout(() => (b.textContent = 'Copy settings'), 1200); }
});
ride.addEventListener('input', (e) => { const i = e.target; if (!i.dataset.k) return; V[i.dataset.k] = +i.value; i.previousElementSibling.textContent = `${i.value} ${i.dataset.u}`; save(); });
ride.addEventListener('change', (e) => { const i = e.target; if (!i.dataset.g) return; ON[i.dataset.g] = i.checked; save(); });
// The keys belong to the car, so nothing keeps the focus after the mouse lets go.
ride.addEventListener('pointerup', () => setTimeout(() => ride.contains(document.activeElement) && document.activeElement.blur(), 0));
