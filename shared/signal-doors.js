// Bar v5: the doors (stimming-gvm4).
// signal.ts loads it for every bar.
// Its rules are the Bar v5 section of signal.css.

const DWELL = 100;

// One state per layer: a bar draw replaces the bar and keeps the layer.
const state = new WeakMap();

// Chip glyph trials (stimming-gvm4): ?glyph=1..5. All on the 16 unit grid.
const GLYPHS = [
  // 1 Dial: a ring and its pointer.
  'M8 2.6A5.4 5.4 0 1 0 8 13.4A5.4 5.4 0 1 0 8 2.6M8 8L11.2 4.4',
  // 2 Pulse: one beat on a line.
  'M1.8 8.6H4.8L6.4 3.6L9.4 12.6L11 8.6H14.2',
  // 3 Gem: a diamond with its core.
  'M8 2.2L13.8 8L8 13.8L2.2 8ZM8 6.4L9.6 8L8 9.6L6.4 8Z',
  // 4 Shelf: three tiles and one turned.
  'M2.8 2.8H6.8V6.8H2.8ZM9.2 2.8H13.2V6.8H9.2ZM2.8 9.2H6.8V13.2H2.8ZM11.2 8.6L13.8 11.2L11.2 13.8L8.6 11.2Z',
  // 5 Box: the flash box parted, a point between.
  'M6 3H2.8V13H6M10 3H13.2V13H10M8 7.9V8.1',
];
function glyph(layer, n) {
  const d = GLYPHS[n - 1];
  if (!d) return;
  for (const p of layer.querySelectorAll('.sg-home .sg-dia path')) p.setAttribute('d', d);
}

// How to play: one group per subject or device (Tom, 2026-12-14).
// signal.css flows the groups into two columns, or one on a narrow sheet.
function helpGroups(layer) {
  const how = layer.querySelector('.sg-sheet--how .sg-how');
  if (!how || how.dataset.v5g != null) return;
  const rows = [...how.querySelectorAll('.sg-how-row')];
  const point = matchMedia('(pointer: coarse)').matches ? 'Touch' : 'Mouse';
  const sets = new Map();
  for (const r of rows) {
    // A toy's own subject wins; without one the device names the group.
    const name = r.dataset.group || (r.querySelector('kbd') ? 'Keyboard' : point);
    if (!sets.has(name)) sets.set(name, []);
    sets.get(name).push(r);
  }
  how.replaceChildren();
  for (const [name, list] of sets) {
    const g = document.createElement('div');
    g.className = 'v5-hg';
    const hd = document.createElement('div');
    hd.className = 'v5-hg-hd';
    hd.textContent = name;
    const box = document.createElement('div');
    box.className = 'v5-hg-rows';
    box.append(...list);
    g.append(hd, box);
    how.append(g);
  }
  how.dataset.v5g = '';
  // The shell opens on page one and turns on a second press.
  // Here both pages show at once, so the sheet starts on its last page.
  const sheet = how.closest('.sg-sheet--how');
  new MutationObserver(() => { if (sheet.dataset.step === '1') sheet.dataset.step = '2'; })
    .observe(sheet, { attributes: true, attributeFilter: ['data-step'] });
}

/**
 * Where the second Settings column starts, so the taller column is as short as it can be.
 * 0 means one column: fewer than two groups show a row.
 * @param {number[]} sizes Shown rows per group, in order.
 */
export function splitAt(sizes) {
  if (sizes.filter(Boolean).length < 2) return 0;
  const sum = (/** @type {number[]} */ a) => a.reduce((t, n) => t + n, 0);
  let at = 0, low = Infinity;
  for (let k = 1; k < sizes.length; k++) {
    const left = sum(sizes.slice(0, k)), right = sum(sizes.slice(k));
    if (left && right && Math.max(left, right) < low) { low = Math.max(left, right); at = k; }
  }
  return at;
}

// Settings: the groups stand in two columns at most, in order (Tom, 2026-12-23).
// The split is set once, so a group never changes column when a head opens.
function settingsGroups(layer) {
  for (const rows of layer.querySelectorAll('.sg-sheet--rows:not(.sg-dev):not(.sg-sheet--how) .sg-rows')) {
    if (rows.dataset.v5g != null) continue;
    const groups = [];
    for (const el of [...rows.children]) {
      // Reset stands in the title line; it stays out of the columns.
      if (el.matches('.sg-row') && el.querySelector(':scope > .sg-word:only-child')) continue;
      if (!groups.length || el.matches('.sg-group, .sg-dev-gh')) {
        const g = document.createElement('div');
        g.className = 'v5-sg';
        groups.push(g);
      }
      groups.at(-1).append(el);
    }
    // The bar's slider row shows on a narrow stage only, so it does not count.
    const at = splitAt(groups.map(g => [...g.children].filter(el => !el.matches('[hidden], .sg-row--main')).length));
    for (const part of at ? [groups.slice(0, at), groups.slice(at)] : [groups]) {
      const col = document.createElement('div');
      col.className = 'v5-col';
      col.append(...part);
      rows.append(col);
    }
    rows.dataset.v5g = '';
  }
}

// Narrow stages (a phone, a watch): the system group moves to the top right corner.
// It stays a child of the bar; two lengths place it against the stage.
function corner(layer, bar, refit) {
  const fit = () => {
    const w = layer.clientWidth;
    const kind = w < 300 ? 'watch' : w < 560 ? 'phone' : '';
    if (!kind) { delete layer.dataset.v5Narrow; refit(); return; }
    layer.dataset.v5Narrow = kind;
    refit();
    const L = layer.getBoundingClientRect(), B = bar.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(bar).bottom) || 12;
    bar.style.setProperty('--v5-up', `${Math.round(B.top - L.top - pad)}px`);
    bar.style.setProperty('--v5-rt', `${Math.round(L.right - B.right - pad)}px`);
  };
  const ro = new ResizeObserver(fit);
  ro.observe(layer);
  ro.observe(bar);
  fit();
  return ro;
}

// A narrow stage keeps the bar on one row (Tom, 2026-12-19; stimming-7lzf).
// The controls that do not fit move into a list; one menu door opens it.
// The list stays inside the bar, so every control keeps its place in the bar's queries.
function fold(layer, bar, s) {
  const more = /** @type {any} */ (document.createElement('button'));
  more.type = 'button';
  more.className = 'sg-btn sg-act v5-door v5-more';
  more.setAttribute('aria-haspopup', 'true');
  more.setAttribute('aria-expanded', 'false');
  more.hidden = true;
  more.innerHTML = '<span>More</span><i class="sg-caret" aria-hidden="true"></i>';
  const list = document.createElement('div');
  list.className = 'v5-list';
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', 'More controls');
  list.hidden = true;
  const grp = document.createElement('div');
  grp.className = 'sg-grp v5-fold';
  grp.append(more);
  const sys = bar.querySelector(':scope > .sg-sys');
  if (sys) sys.before(grp); else bar.append(grp);
  bar.append(list);
  // To the doors the list is one more tray.
  more.sgTray = {
    get isOpen() { return !list.hidden; },
    open(on = list.hidden) {
      list.hidden = !on;
      more.setAttribute('aria-expanded', String(on));
    },
  };
  more.addEventListener('click', () => { more.sgTray.open(); refresh(layer); });
  // An action in the list runs, then the list shuts. A door there swaps to its tray.
  list.addEventListener('click', e => {
    const b = /** @type {any} */ (e.target).closest?.('.sg-btn');
    if (b && !b.sgTray && !b.closest('.sg-seg')) { more.sgTray.open(false); refresh(layer); }
  });
  // Each folded control leaves a mark, so it goes back to its own place.
  const marks = new Map();
  const back = () => {
    for (const [el, mark] of marks) { mark.replaceWith(el); }
    marks.clear();
  };
  const parts = () => [...bar.querySelectorAll(':scope > .sg-grp:not(.sg-sys, .sg-read, .v5-fold) > *')].filter(el => el.offsetWidth);
  const wraps = () => {
    const row = [...bar.querySelectorAll(':scope > .sg-grp > .sg-btn')].find(b => b.offsetHeight)?.offsetHeight || 0;
    return row > 0 && bar.offsetHeight > 1.5 * row;
  };
  let sig = '';
  const fit = () => {
    const narrow = layer.dataset.v5Narrow || '';
    const now = `${narrow}|${layer.clientWidth}|${bar.textContent}`;
    if (now === sig && !wraps()) return;
    back();
    more.hidden = true;
    if (narrow && wraps()) {
      more.hidden = false;
      const all = parts();
      // The last control leaves first; the list keeps the bar's order.
      while (all.length && wraps()) {
        const el = all.pop();
        const mark = document.createComment('v5');
        el.replaceWith(mark);
        marks.set(el, mark);
        list.prepend(el);
      }
    }
    if (more.hidden && !list.hidden) more.sgTray.open(false);
    layer.toggleAttribute('data-v5-fold', !more.hidden);
    sig = `${narrow}|${layer.clientWidth}|${bar.textContent}`;
  };
  s.more = more;
  s.list = list;
  return fit;
}

// A tray with two or more groups gets a row of group doors (Tom, 2026-12-14: try on Prism).
function trayTabs(tray) {
  const all = [...tray.querySelectorAll('.sgt-seg')];
  // A group with no name (an Off tile) is no door: it always shows, first.
  const named = g => !!g.querySelector('.sgt-seg-name')?.textContent.trim();
  const segs = all.filter(named);
  if (segs.length < 2) return;
  let row = tray.querySelector(':scope > .v5-tabs');
  // A ribbon that fits its band needs no doors.
  const band = tray.querySelector('.sgt-ladder');
  if (!row && !(band && band.scrollWidth > band.clientWidth + 2)) return;
  const pick = (i, flash) => {
    const was = segs.findIndex(g => g.classList.contains('v5-seg-on'));
    segs.forEach((g, k) => g.classList.toggle('v5-seg-on', k === i));
    [...row.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    // On a narrow stage the row scrolls; the shown door stands at its centre.
    const on = row.children[i];
    if (on && row.scrollWidth > row.clientWidth) row.scrollLeft = on.offsetLeft - row.offsetLeft + on.offsetWidth / 2 - row.clientWidth / 2;
    const ladder = tray.querySelector('.sgt-ladder');
    if (ladder) { ladder.scrollLeft = 0; ladder.dispatchEvent(new Event('scroll')); }
    if (!flash || was === i || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    tray.dataset.v5Swap = i > was ? 'r' : 'l';
    clearTimeout(tray.v5SwapT);
    tray.v5SwapT = setTimeout(() => delete tray.dataset.v5Swap, 260);
  };
  if (!row) {
    row = document.createElement('div');
    row.className = 'v5-tabs';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'Groups');
    segs.forEach((g, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'v5-tab';
      b.textContent = g.querySelector('.sgt-seg-name')?.textContent || String(i + 1);
      b.addEventListener('click', e => { e.stopPropagation(); pick(i, true); });
      row.append(b);
    });
    tray.querySelector('.sgt-ribbon')?.before(row);
    for (const g of all) if (!named(g)) g.classList.add('v5-seg-pin');
    tray.dataset.v5Tabs = '';
    tray.v5Shown = false;
  }
  // Each open starts on the group that holds the current pick.
  if (!tray.v5Shown) {
    tray.v5Shown = true;
    const cur = segs.findIndex(g => g.querySelector('.sgt-tile[aria-pressed="true"]'));
    pick(cur < 0 ? 0 : cur, false);
  }
}

export function doorsBar(layer, bar) {
  helpGroups(layer);
  settingsGroups(layer);
  const gn = +new URLSearchParams(location.search).get('glyph');
  if (gn) glyph(layer, gn);
  // For stills in the pane: swap the trial glyph without a reload.
  /** @type {any} */ (window).__v5Glyph = n => glyph(layer, n);
  let s = state.get(layer);
  if (!s) {
    s = { bar, busy: false, dwell: 0, tick: 0, h: 0 };
    state.set(layer, s);
    // A press on the stage, or Escape, shuts the list.
    const shut = () => { if (s.more?.sgTray.isOpen) { s.more.sgTray.open(false); refresh(layer); } };
    document.addEventListener('pointerdown', e => { if (!s.bar.contains(e.target)) shut(); }, true);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
    // A close can come from the stage, a tile or a key, so the bar reads the trays after any input.
    for (const type of ['pointerup', 'keyup'])
      document.addEventListener(type, () => { setTimeout(() => refresh(layer), 120); setTimeout(() => refresh(layer), 400); }, true);
  }
  s.bar = bar;
  // A new bar draw replaces the observers of the last one.
  s.mo?.disconnect();
  s.ro?.disconnect();
  // A tray that opens is read at once, so its groups never show all together.
  s.mo = new MutationObserver(() => refresh(layer));
  s.mo.observe(layer, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  // The fold changes the bar's size, so it runs after the observer's pass.
  // A timer runs on a hidden page; a frame call does not.
  const fit = fold(layer, bar, s);
  s.ro = corner(layer, bar, () => setTimeout(fit, 0));
  for (const d of doors(bar)) d.classList.add('v5-door');

  bar.addEventListener('pointerover', e => {
    const d = e.target.closest?.('.v5-door');
    clearTimeout(s.dwell);
    if (!d || e.pointerType !== 'mouse' || d.sgTray.isOpen || !anyOpen(bar)) return;
    // A short hold, so a pointer that only crosses a door swaps nothing.
    s.dwell = setTimeout(() => go(layer, d.sgTray), DWELL);
  });
  bar.addEventListener('pointerleave', () => clearTimeout(s.dwell));
  // One menu at a time (Tom, 2026-12-14): a door shuts Settings or How to play.
  // The button of either sheet shuts the trays. Dev stays apart.
  // Sound owns no sheet, so it shuts nothing.
  bar.addEventListener('click', e => {
    const d = e.target.closest?.('.v5-door'), y = e.target.closest?.('.sg-sys .sg-btn[aria-expanded]:not([aria-label="Dev"])');
    if (d) for (const b of bar.querySelectorAll('.sg-sys .sg-btn[aria-expanded="true"]:not([aria-label="Dev"])')) b.click();
    if (y && y.getAttribute('aria-expanded') !== 'true') for (const t of doors(bar)) if (t.sgTray.isOpen) t.sgTray.open(false);
  }, true);
  // A press that would leave two trays open swaps them one after the other.
  bar.addEventListener('click', e => {
    const d = e.target.closest?.('.v5-door');
    if (!d) return;
    // A press during a swap waits for the swap, then opens its tray.
    if (s.busy) { e.stopPropagation(); s.next = d.sgTray; return; }
    if (d.sgTray.isOpen || !anyOpen(bar)) return;
    e.stopPropagation();
    go(layer, d.sgTray);
  }, true);
  refresh(layer);
}

const doors = bar => [...bar.querySelectorAll('.sg-btn')].filter(b => b.sgTray);
const anyOpen = bar => doors(bar).some(d => d.sgTray.isOpen);

async function go(layer, tray) {
  const s = state.get(layer);
  if (s.busy) return;
  s.busy = true;
  try {
    const ds = doors(s.bar);
    const from = ds.findIndex(d => d.sgTray !== tray && d.sgTray.isOpen);
    const to = ds.findIndex(d => d.sgTray === tray);
    for (const d of ds) if (d.sgTray !== tray && d.sgTray.isOpen) await d.sgTray.open(false);
    // A move to a neighbour door wipes the next tray in, the way the hand moves.
    if (from >= 0 && Math.abs(to - from) === 1) {
      layer.dataset.v5Wipe = to > from ? 'r' : 'l';
      clearTimeout(s.wipe);
      s.wipe = setTimeout(() => delete layer.dataset.v5Wipe, 500);
    }
    if (!tray.isOpen) await tray.open(true);
  } finally { s.busy = false; }
  refresh(layer);
  const next = s.next;
  s.next = null;
  if (next && !next.isOpen) go(layer, next);
}

function refresh(layer) {
  const s = state.get(layer);
  if (!s) return;
  // A bar that has left the page stops its timer.
  if (!s.bar.isConnected) { clearInterval(s.tick); return; }
  let open = false;
  for (const d of doors(s.bar)) {
    const on = d.sgTray.isOpen;
    d.classList.toggle('v5-on', on);
    open ||= on;
  }
  // The menu door holds the plate while a tray of the list is open.
  if (s.more && [...s.list.querySelectorAll('.sg-btn')].some(b => b.sgTray?.isOpen)) s.more.classList.add('v5-on');
  layer.toggleAttribute('data-v5-open', open);
  // The tallest tray seen sets the height for the rest.
  for (const el of layer.querySelectorAll('.sgt-tray[hidden]')) el.v5Shown = false;
  for (const el of layer.querySelectorAll('.sgt-tray:not([hidden])')) {
    trayTabs(el);
    // The box's own height: a part that hangs out of the tray, such as a page button, adds none.
    // scrollHeight counts that part, and each reading then raises the height.
    const h = Math.ceil(el.offsetHeight);
    if (h > s.h) { s.h = h; layer.style.setProperty('--v5-h', `${h}px`); }
  }
  // While a tray is open the bar keeps reading it; shut, it does no work.
  clearInterval(s.tick);
  if (open) s.tick = setInterval(() => refresh(layer), 250);
}
