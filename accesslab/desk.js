// @ts-check
// The desk core: walks a list of items, one at a time, and hosts panels as tabs.
// It knows no project. desk.config.js names the items and the panels; TEMPLATE.md explains.
import config from './desk.config.js';
import { toYAML } from './yaml.js';

/**
 * A panel: one module in ./panels/, default export.
 * @typedef {object} Panel
 * @property {string} id
 * @property {string} label  The tab's word.
 * @property {(desk: Desk) => Promise<void> | void} [setup]  Runs once: load data, add CSS.
 * @property {(host: HTMLElement, item: any, desk: Desk) => void} mount  Draws the panel for one item.
 * @property {() => void} [unmount]  Stops work before the next item or tab.
 * @property {(item: any, desk: Desk) => boolean} [step]  Switches item in place, so live frames stay; false asks for a mount.
 * @property {(item: any, desk: Desk) => string} [status]  A short word for the tab.
 * @property {(item: any, desk: Desk) => any} [yaml]  This panel's part of the item's YAML; null when untouched.
 * @property {() => Promise<any[]>} [allRecords]  Every record this panel holds, for the desk's one Export all.
 */

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const esc = (/** @type {any} */ s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c);

/** Saved desk state; reads and writes never throw. */
const keep = {
  get(/** @type {string} */ k, /** @type {any} */ d) { try { const v = localStorage.getItem(config.storage + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(/** @type {string} */ k, /** @type {any} */ v) { try { localStorage.setItem(config.storage + k, JSON.stringify(v)); } catch {} },
};

// Bar v3 words, the one control of every panel.
/** @param {[string, string][]} opts @param {string} attr @param {(v: string) => boolean} on */
const words = (opts, attr, on) => opts.map(([v, l], i) => `${i ? '<span class="sl">/</span>' : ''}<button class="w" type="button" ${attr}="${esc(v)}" aria-pressed="${on(v)}">${l}</button>`).join('');

let toastT = 0;
/** A done thing at the foot, with Undo when it can be undone. @param {string} text @param {() => void} [undo] */
function toast(text, undo) {
  const el = $('toast');
  el.innerHTML = `<span>${esc(text)}</span>${undo ? '<button type="button">Undo</button>' : ''}`;
  el.hidden = false;
  if (undo) /** @type {HTMLElement} */ (el.querySelector('button')).onclick = () => { undo(); el.hidden = true; };
  clearTimeout(toastT);
  toastT = setTimeout(() => { el.hidden = true; }, 6000);
}

/**
 * A sideways-scrolling row fades at each edge with more past it.
 * The row needs the edgeFade class from desk.css.
 * @param {HTMLElement} el
 */
function edges(el) {
  const update = () => {
    const max = el.scrollWidth - el.clientWidth;
    el.classList.toggle('more-l', el.scrollLeft > 1);
    el.classList.toggle('more-r', el.scrollLeft < max - 1);
  };
  const ro = new ResizeObserver(update);
  el.addEventListener('scroll', update, { passive: true });
  // The children too: new text in a child changes the row's scroll width.
  for (const n of [el, ...el.children]) ro.observe(n);
  update();
  return { update, stop() { ro.disconnect(); el.removeEventListener('scroll', update); } };
}
/** @type {{ update(): void, stop(): void } | undefined} */
let tabFade;
/** @type {{ update(): void, stop(): void } | undefined} */
let headFade;

/** The file save: a download of text. @param {string} name @param {string} text */
function download(name, text) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/yaml' })), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const items = await config.items();
const byId = Object.fromEntries(items.map(i => [i.id, i]));
const q = new URLSearchParams(location.search);
/** @type {Panel[]} */
const panels = (await Promise.all(config.panels.map(p => import(`./panels/${p}.js`)))).map(m => m.default);
const state = {
  id: byId[q.get('toy') ?? ''] ? /** @type {string} */ (q.get('toy')) : keep.get('item', config.first),
  tab: q.get('tab') || keep.get('tab', panels[0].id),
  filter: keep.get('filter', 'all'),
};
let searching = false;
if (state.tab !== 'yaml' && !panels.some(p => p.id === state.tab)) state.tab = panels[0].id;
if (!byId[state.id]) state.id = items[0].id;
if (state.tab !== 'yaml' && !panels.some(p => p.id === state.tab)) state.tab = panels[0].id;

/** The handle each panel gets. */
const desk = {
  config, items, byId, keep, words, toast, esc, download, edges, $,
  /** @returns {any} */ get item() { return byId[state.id]; },
  /** Opens an item, and a tab when given. @param {string} id @param {string} [tab] */
  go(id, tab) { if (!byId[id]) return; seen.delete(state.id); state.id = id; if (tab) state.tab = tab; draw(); },
  /** Redraws the tab words and the strip dots, after a panel saves. @param {'all'} [scope] */
  refresh(scope) {
    // A save marks only the open item; 'all' marks every item.
    if (scope === 'all') seen.clear(); else seen.delete(state.id);
    // A setup can refresh before the first draw.
    if (!$('strip').firstElementChild) return;
    drawTabs(); drawFilter();
    if (state.filter === 'todo' || searching) drawStrip(); else markStrip();
  },
  /** The YAML of one item: every panel's part. @param {string} id */
  yamlOf(id) {
    const item = byId[id], out = /** @type {any} */ ({ id, name: item.name, group: item.group });
    for (const p of panels) { const part = p.yaml?.(item, desk); if (part) out[p.id] = part; }
    return out;
  },
  /** True when any panel holds work for the item. @param {string} id */
  touched(id) {
    let t = seen.get(id);
    if (t === undefined) { const y = desk.yamlOf(id); t = panels.some(p => y[p.id]); seen.set(id, t); }
    return t;
  },
};
/** The touched flag per item; refresh() clears it. @type {Map<string, boolean>} */
const seen = new Map();
// Another tab can change any item.
addEventListener('storage', () => seen.clear());
/** @typedef {typeof desk} Desk */

// Setups share no state, so they load side by side.
await Promise.all(panels.map(p => p.setup?.(desk)));

/* ---------- chrome ---------- */
const find = /** @type {HTMLInputElement} */ ($('find'));
const picker = $('picker');
const keys = $('keys');
document.title = config.title;
$('links').innerHTML = config.links.map(([l, h]) => `<a class="w" href="${h}">${l}${h.startsWith('../') ? ' ↗' : ''}</a>`).join('');

function drawFilter() {
  const count = (/** @type {string} */ g) => items.filter(i => i.group === g).length;
  const opts = /** @type {[string, string][]} */ ([['all', `All ${items.length}`], ...config.groups.filter(([g]) => count(g)).map(([g, l]) => [g, `${l} ${count(g)}`]), ['todo', `Untouched ${items.filter(i => !desk.touched(i.id)).length}`]]);
  const filter = $('filter');
  filter.classList.add('pickerFilters');
  filter.setAttribute('role', 'group');
  filter.setAttribute('aria-label', 'Filter toys by shelf or review state');
  filter.innerHTML = opts.map(([value, label]) => {
    const match = label.match(/^(.*) (\d+)$/);
    return `<button class="w" type="button" data-f="${esc(value)}" aria-pressed="${value === state.filter}"><span>${esc(match?.[1] || label)}</span>${match ? `<small>${match[2]}</small>` : ''}</button>`;
  }).join('');
}
function drawStrip() {
  const q = find.value.trim().toLowerCase();
  const stateMatches = (/** @type {any} */ item) => {
    const feedback = desk.yamlOf(item.id).feedback;
    const reviewState = feedback?.state || (desk.touched(item.id) ? 'started' : 'untouched');
    return reviewState.includes(q);
  };
  const list = items.filter(i => (state.filter === 'all' || (state.filter === 'todo' ? !desk.touched(i.id) : i.group === state.filter))
    && (!q || i.name.toLowerCase().includes(q) || i.id.includes(q) || stateMatches(i)));
  if (!list.length) { $('strip').innerHTML = '<span class="none">No toy matches</span>'; return; }
  const label = Object.fromEntries(config.groups);
  $('strip').innerHTML = list.map((it, n) => `${!n || list[n - 1].group !== it.group ? `<p class="hd">${label[it.group] || it.group}</p>` : ''}<button type="button" class="${it.group === 'unlisted' ? 'un' : ''}${desk.touched(it.id) ? ' touched' : ''}" data-id="${it.id}" aria-current="${it.id === state.id}">${it.emblem ? `<i style="--em: url(${config.root}${it.emblem})"></i>` : '<span class="nil"></span>'}<span>${esc(it.name)}</span></button>`).join('');
  centreStrip();
}
/** Sets the touched and current marks without a rebuild. */
function markStrip() {
  for (const b of /** @type {NodeListOf<HTMLElement>} */ ($('strip').querySelectorAll('button[data-id]'))) {
    const id = /** @type {string} */ (b.dataset.id);
    b.classList.toggle('touched', desk.touched(id));
    b.setAttribute('aria-current', String(id === state.id));
  }
}
/** Scrolls the current item to the middle of the strip. */
function centreStrip() {
  const strip = $('strip'), cur = /** @type {HTMLElement | null} */ (strip.querySelector('[aria-current="true"]'));
  if (cur) strip.scrollTop += cur.getBoundingClientRect().top - strip.getBoundingClientRect().top - strip.clientHeight / 2;
}
function drawTabs() {
  const all = [...panels.map(p => [p.id, p.label, p.status?.(desk.item, desk) || '']), ['yaml', 'YAML', '']];
  // A menu tab joins the row only while it is open.
  const menu = new Set(config.menu || []);
  const tabs = all.filter(([id]) => !menu.has(id) || id === state.tab);
  const mt = $('menuTabs');
  if (mt) mt.innerHTML = all.filter(([id]) => menu.has(id)).map(([id, l]) => `<button class="w" type="button" data-tab="${id}" aria-pressed="${id === state.tab}">${l}</button>`).join('');
  const row = $('tabs');
  row.innerHTML = tabs.map(([id, l, s], i) => `${i ? '<span class="sl">/</span>' : ''}<button class="w" type="button" role="tab" data-tab="${id}" aria-selected="${id === state.tab}">${l}${s ? ` <small>${esc(s)}</small>` : ''}</button>`).join('');
  // On a narrow screen the held tab can sit under the edge fade.
  // The row centres it and scrolls only itself, so the page stays put.
  const held = /** @type {HTMLElement | null} */ (row.querySelector('[aria-selected="true"]'));
  if (held) row.scrollLeft = held.offsetLeft - row.offsetLeft - (row.clientWidth - held.offsetWidth) / 2;
  tabFade?.update();
}
function drawHead() {
  const it = desk.item, i = items.indexOf(it);
  document.documentElement.style.setProperty('--acc-ink', config.ink?.(it) || '#fff');
  $('who').innerHTML = `${it.emblem ? `<i style="--em: url(${config.root}${it.emblem})"></i>` : ''}<span class="toyName">${esc(it.name)}</span><small>${i + 1} / ${items.length}</small>`;
  $('head').innerHTML = `${it.sub ? `<span class="nl">${it.sub}</span>` : ''}${config.facts?.(it) || ''}`;
  // A new toy's line starts at its name.
  $('head').scrollLeft = 0;
  headFade?.update();
}

/** @type {Panel | null} */
let live = null;
/** The item the live panel shows. */
let liveId = '';
function drawPanel() {
  // A new item on the same tab steps in place when the panel can.
  if (live && live.id === state.tab && liveId !== state.id && live.step?.(desk.item, desk)) { liveId = state.id; return; }
  liveId = state.id;
  live?.unmount?.();
  live = null;
  const host = $('panel');
  host.innerHTML = '';
  if (state.tab === 'yaml') {
    const text = toYAML(desk.yamlOf(state.id));
    host.innerHTML = `<div class="bar" style="margin-bottom:10px"><button class="w" type="button" data-x="copy">Copy</button><span class="sl">/</span><button class="w" type="button" data-x="save">Save ${esc(state.id)}.yaml</button></div><pre class="yaml">${esc(text)}</pre>`;
    return;
  }
  live = panels.find(p => p.id === state.tab) || panels[0];
  live.mount(host, desk.item, desk);
}
function draw() {
  keep.set('item', state.id);
  keep.set('tab', state.tab);
  keep.set('filter', state.filter);
  const u = new URL(location.href);
  u.searchParams.set('toy', state.id);
  u.searchParams.set('tab', state.tab);
  history.replaceState(null, '', u);
  drawFilter();
  // The strip rebuilds only when its list changes.
  if (state.filter === 'todo' || !$('strip').firstElementChild) drawStrip(); else { markStrip(); centreStrip(); }
  drawHead(); drawTabs(); drawPanel();
}

/* ---------- input ---------- */
$('filter').addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-f]'); if (b) { state.filter = /** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.f); keep.set('filter', state.filter); drawFilter(); drawStrip(); } });
$('strip').addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('button'); if (b) { picker.hidePopover(); desk.go(/** @type {string} */ (b.dataset.id)); } });
// The picker opens on the find field, the current toy in view.
picker.addEventListener('toggle', e => {
  if (/** @type {ToggleEvent} */ (e).newState === 'open') { centreStrip(); find.focus(); return; }
  if (find.value) { find.value = ''; searching = false; drawStrip(); }
});
find.addEventListener('input', () => { searching = Boolean(find.value.trim()); drawStrip(); });
// Enter takes the first match; Down moves into the strip.
find.addEventListener('keydown', e => {
  const first = /** @type {HTMLElement | null} */ ($('strip').querySelector('button[data-id]'));
  if (e.key === 'Enter' && first) { e.preventDefault(); first.click(); }
  if (e.key === 'ArrowDown' && first) { e.preventDefault(); first.focus(); }
});
tabFade = edges($('tabs'));
headFade = edges($('head'));
// The header is sticky; its height feeds --top-h so fixed panels (Intro's knobs) sit under it.
const topBar = /** @type {HTMLElement} */ (document.querySelector('.top'));
const setTopH = () => document.documentElement.style.setProperty('--top-h', `${topBar.offsetHeight}px`);
new ResizeObserver(setTopH).observe(topBar);
setTopH();
$('tabs').addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-tab]'); if (b) { state.tab = /** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.tab); draw(); } });
$('menuTabs')?.addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-tab]'); if (b) { $('more').hidePopover(); state.tab = /** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.tab); draw(); } });
document.addEventListener('click', async e => {
  const b = /** @type {HTMLElement} */ (e.target).closest('[data-step], [data-x]');
  if (!b) return;
  const step = /** @type {HTMLElement} */ (b).dataset.step, x = /** @type {HTMLElement} */ (b).dataset.x;
  if (step) { const i = items.indexOf(desk.item); desk.go(items[(i + +step + items.length) % items.length].id); }
  if (x === 'copy') navigator.clipboard?.writeText(toYAML(desk.yamlOf(state.id))).then(() => toast('YAML copied'));
  if (x === 'save') download(`${state.id}.yaml`, toYAML(desk.yamlOf(state.id)));
  // Export all: one YAML bundle of every record the Save button writes. Feedback owns those records.
  if (x === 'all') {
    const feedback = panels.find(p => p.id === 'feedback');
    const toys = feedback?.allRecords ? await feedback.allRecords() : items.filter(i => desk.touched(i.id)).map(i => desk.yamlOf(i.id));
    if (!toys.length) { toast('Nothing saved to export yet'); $('more').hidePopover(); return; }
    // keepNull: a full record, so a cleared field exports as null and applies as a clear.
    download(`${config.project.toLowerCase()}-inventory.yaml`, toYAML({ project: config.project, date: new Date().toISOString().slice(0, 10), toys }, { keepNull: true }));
    toast(`${toys.length} toy${toys.length === 1 ? '' : 's'} exported`);
    $('more').hidePopover();
  }
});
// Arrow keys step items when no field has focus; / opens the picker; ? shows the keys sheet.
addEventListener('keydown', e => {
  const t = /** @type {HTMLElement} */ (e.target);
  if (t.closest('input, textarea, select, .picker') || document.body.classList.contains('is-full')) return;
  if (e.key === '/') { e.preventDefault(); picker.showPopover(); return; }
  if (e.key === '/') { e.preventDefault(); picker.showPopover(); return; }
  if (e.key === '?' || (e.code === 'Slash' && e.shiftKey)) { e.preventDefault(); keys.togglePopover(); return; }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const i = items.indexOf(desk.item); desk.go(items[(i + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length].id); }
});
draw();
// The load check reads this mark.
performance.mark('desk:first-draw');
