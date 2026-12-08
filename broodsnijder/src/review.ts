// The review drawer (?review): every cut in one list, with a mark and a note per cut.
// Tom marks each cut; the Fix and Drop notes are the fix list.

import { motionChosen, motionSystem, setMotion } from '../../shared/motion.js';

const MARKS = [['good', 'Good', 'g'], ['fix', 'Fix', 'f'], ['drop', 'Drop', 'd']];

const CSS = `
html.reviewing body { padding-right: 316px; }
.review {
  position: fixed; top: 0; right: 0; bottom: 0; z-index: 40; width: 300px;
  display: grid; grid-template-rows: auto 1fr auto; background: var(--surface); border-left: 1px solid var(--line);
  color: var(--fg); font: 400 13px/1.35 var(--sans);
}
.review button { font: inherit; color: inherit; cursor: pointer; }
.review > header { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-bottom: 1px solid var(--line); }
.review > header b { font-weight: 700; letter-spacing: var(--track-label); text-transform: uppercase; font-size: 12px; }
.review .count { color: var(--muted); font-variant-numeric: tabular-nums; margin-right: auto; }
.review .chip { padding: 4px 10px; border: 1px solid var(--line); border-radius: 8px; background: transparent; }
.review .chip:hover { background: var(--line); }
.review .chip[aria-pressed="true"] { background: var(--fg); color: var(--bg); border-color: var(--fg); }
.review .groups { overflow-y: auto; padding: 6px 0; }
.review .head { display: flex; width: 100%; padding: 7px 14px; border: 0; background: none; text-align: left; font-weight: 700; }
.review .head span { margin-left: auto; color: var(--muted); font-weight: 400; font-variant-numeric: tabular-nums; }
.review .head::before { content: '▸'; width: 14px; color: var(--muted); }
.review .head[aria-expanded="true"]::before { content: '▾'; }
.review ol { margin: 0 0 6px; padding: 0; list-style: none; }
.review .head[aria-expanded="false"] + ol { display: none; }
.review .row { display: flex; align-items: center; gap: 8px; width: 100%; padding: 4px 14px 4px 28px; border: 0; background: none; text-align: left; }
.review .row:hover { background: oklch(1 0 0 / 0.05); }
.review .row[aria-current="true"] { background: oklch(1 0 0 / 0.1); }
.review .row i { color: var(--muted); font-style: normal; margin-left: auto; }
.review .star { color: oklch(0.84 0.1 80); font-weight: 400; margin-right: 4px; }
.review .dot { flex: none; width: 9px; height: 9px; border-radius: 50%; border: 1px solid var(--line); }
.review .dot.good { background: oklch(0.78 0.15 150); border-color: transparent; }
.review .dot.fix { background: oklch(0.82 0.14 80); border-color: transparent; }
.review .dot.drop { background: oklch(0.66 0.19 25); border-color: transparent; }
.review .dot.fixed { background: oklch(0.74 0.13 240); border-color: transparent; }
.review > footer { display: grid; gap: 8px; padding: 12px 14px; border-top: 1px solid var(--line); }
.review .now { font-weight: 700; min-height: 1.35em; }
.review .now span { color: var(--muted); font-weight: 400; }
.review .bar { display: flex; gap: 6px; }
.review .bar .chip { flex: 1; }
.review .note { padding: 6px 8px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--fg); font: inherit; }
.review .off { margin: 0; color: var(--muted); }
.review .off .chip { margin-top: 6px; color: var(--fg); }
.review textarea { height: 120px; background: var(--bg); color: var(--fg); border: 1px solid var(--line); border-radius: 8px; font: 12px/1.3 ui-monospace, monospace; }
`;

// id: the toy id. groups: from reviewGroups() in main.js.
// play(kind, id): plays one cut; resolves 'done', 'stopped' or 'stuck'.
// canPlay(): false when camera cuts are off or motion is reduced.
// fixed: { 'kind:id': ISO time } for each cut fixed since its mark.
export interface ReviewItem { id: string; label: string; pick: string; special?: string; note?: string }
export interface ReviewGroup { kind: string; name: string; items: ReviewItem[] }
export interface ReviewOpts {
  id: string;
  groups: ReviewGroup[];
  play: (kind: string, id: string) => unknown;
  canPlay: () => boolean;
  fixed: Record<string, string>;
}
interface ReviewMark { v: string; note: string; date: string }

export function makeReview({ id, groups, play, canPlay, fixed }: ReviewOpts) {
  const store = `stimming.${id}.review`;
  let marks: Record<string, ReviewMark> = {};
  try { marks = JSON.parse(localStorage.getItem(store) || '{}') || {}; } catch {}
  const save = () => { try { localStorage.setItem(store, JSON.stringify(marks)); } catch {} };
  const rows = groups.flatMap(g => g.items.map(it => ({ g, it, key: `${g.kind}:${it.id}` })));
  // The state of a row: its mark, or 'fixed' when a fix came after a Fix mark.
  const state = (key: string) => { const m = marks[key]; return m?.v === 'fix' && fixed[key] && fixed[key] > m.date ? 'fixed' : m?.v || ''; };

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  document.documentElement.classList.add('reviewing');

  const el = document.createElement('aside');
  el.className = 'review';
  el.setAttribute('aria-label', 'Review the cuts');
  el.innerHTML = `
    <header><b>Review</b><span class="count"></span><button class="chip copy" type="button">Copy</button></header>
    <div class="groups"></div>
    <footer>
      <div class="now">Pick a cut</div>
      <div class="bar marks">${MARKS.map(([v, label]) => `<button class="chip" type="button" data-v="${v}" aria-pressed="false">${label}</button>`).join('')}</div>
      <input class="note" type="text" maxlength="240" placeholder="Note" aria-label="Note on this cut">
      <div class="bar"><button class="chip prev" type="button" aria-label="Previous cut">◀</button><button class="chip again" type="button">Replay</button><button class="chip next" type="button" aria-label="Next cut">▶</button></div>
      <p class="off" hidden><span></span><br><button class="chip full" type="button" hidden>Full motion</button></p>
    </footer>`;
  document.body.append(el);
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector<T>(s);
  const list = $('.groups')!, now = $('.now')!, note = $<HTMLInputElement>('.note')!, count = $('.count')!, copy = $<HTMLButtonElement>('.copy')!;

  // One section per stage. Only one is open at a time.
  const heads = new Map<string, HTMLButtonElement>(), btns: HTMLButtonElement[] = [];
  for (const g of groups) {
    const sec = document.createElement('section');
    const head = document.createElement('button');
    head.className = 'head'; head.type = 'button'; head.setAttribute('aria-expanded', 'false');
    head.innerHTML = `${g.name}<span></span>`;
    head.onclick = () => openGroup(head.getAttribute('aria-expanded') === 'true' ? '' : g.kind);
    const ol = document.createElement('ol');
    sec.append(head, ol);
    list.append(sec);
    heads.set(g.kind, head);
  }
  rows.forEach((r, i) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.className = 'row'; b.type = 'button';
    b.innerHTML = `<span class="dot"></span><span></span>${r.it.note ? '<i></i>' : ''}`;
    b.children[1].textContent = r.it.label;
    if (r.it.note) b.children[2].textContent = r.it.note;
    // A star marks a cut that belongs to a special.
    if (r.it.special) { const st = document.createElement('b'); st.className = 'star'; st.textContent = '★'; st.title = 'Special'; b.children[1].prepend(st); }
    b.onclick = () => pick(i);
    li.append(b);
    heads.get(r.g.kind)!.nextElementSibling!.append(li);
    btns.push(b);
  });

  function openGroup(kind: string) {
    for (const [k, h] of heads) h.setAttribute('aria-expanded', String(k === kind));
  }
  function paint() {
    const done = rows.filter(r => marks[r.key]).length;
    count.textContent = `${done}/${rows.length}`;
    for (const g of groups) {
      const in_ = rows.filter(r => r.g === g);
      heads.get(g.kind)!.lastElementChild!.textContent = `${in_.filter(r => marks[r.key]).length}/${in_.length}`;
    }
    rows.forEach((r, i) => { btns[i].firstElementChild!.className = `dot ${state(r.key)}`; btns[i].setAttribute('aria-current', String(i === at)); });
    const v = at >= 0 ? marks[rows[at].key]?.v : '';
    el.querySelectorAll<HTMLElement>('.marks .chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  }

  // at: the row on stage.
  let at = -1;
  function pick(i: number) {
    if (i < 0 || i >= rows.length) return;
    at = i;
    const r = rows[at];
    openGroup(r.g.kind);
    now.innerHTML = '';
    now.append(`${r.g.name} · ${r.it.label}`);
    if (r.it.note) { const s = document.createElement('span'); s.textContent = ` · ${r.it.note}`; now.append(s); }
    note.value = marks[r.key]?.note || '';
    paint();
    btns[at].scrollIntoView({ block: 'nearest' });
    replay();
  }
  function replay() {
    if (at < 0) return;
    if (!showOff()) return;
    // A new play stops the old one; the stage tag says when a cut is stuck.
    play(rows[at].g.kind, rows[at].it.id);
  }
  // The line that says why no cut plays. True when cuts can play.
  // A reduced motion choice on this site gets a button that undoes it.
  function showOff() {
    const ok = canPlay(), off = $('.off')!, full = $('.full')!;
    off.hidden = ok;
    if (ok) return true;
    const site = !motionSystem() && motionChosen();
    off.firstElementChild!.textContent = motionSystem() ? 'Your system asks for reduced motion, so the cuts do not play.'
      : site ? 'Motion is reduced on this site, so the cuts do not play.'
      : 'Camera cuts are off in Settings, so the cuts do not play.';
    full.hidden = !site;
    return false;
  }
  // Full motion stores the choice and loads the page again.
  $('.full')!.onclick = () => setMotion(false);
  // The next row with no mark, after the current one; else the next row.
  function nextOpen() {
    for (let n = 1; n <= rows.length; n++) { const i = (at + n) % rows.length; if (!marks[rows[i].key]) return i; }
    return Math.min(at + 1, rows.length - 1);
  }
  function mark(v: string) {
    if (at < 0) return;
    marks[rows[at].key] = { v, note: note.value.trim(), date: new Date().toISOString() };
    save();
    paint();
    if (v === 'fix') { note.focus(); return; }
    pick(nextOpen());
  }

  el.querySelectorAll<HTMLElement>('.marks .chip').forEach(b => { b.onclick = () => mark(b.dataset.v!); });
  $('.prev')!.onclick = () => pick(at - 1);
  $('.next')!.onclick = () => pick(at < 0 ? nextOpen() : at + 1);
  $('.again')!.onclick = () => replay();
  // A note saves with the mark it has; a note with no mark is a Fix.
  const keepNote = () => {
    if (at < 0) return;
    const k = rows[at].key, text = note.value.trim();
    if (!marks[k] && !text) return;
    marks[k] = { v: marks[k]?.v || 'fix', note: text, date: marks[k]?.date || new Date().toISOString() };
    save();
    paint();
  };
  note.addEventListener('change', keepNote);

  // The keys. Keys typed in the note go to the note only.
  addEventListener('keydown', e => {
    if (e.target === note) {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); keepNote(); note.blur(); pick(nextOpen()); }
      if (e.key === 'Escape') note.blur();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey || (e.target as Element).closest?.('input, textarea, select, [contenteditable], .sg-sheet')) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const act = ({ ArrowLeft: () => pick(at - 1), ArrowRight: () => pick(at < 0 ? nextOpen() : at + 1), r: replay, ...Object.fromEntries(MARKS.map(([v, , key]) => [key, () => mark(v)])) } as Record<string, () => void>)[k];
    if (!act) return;
    e.preventDefault();
    e.stopPropagation();
    act();
  }, true);

  // Copy: the counts, then every Fix and Drop with its note, by stage.
  copy.onclick = async () => {
    const by = (v: string) => rows.filter(r => marks[r.key]?.v === v).length;
    const lines = [`Bread Machine review, ${new Date().toISOString().slice(0, 10)}: ${rows.filter(r => marks[r.key]).length}/${rows.length} marked, ${by('good')} good, ${by('fix')} fix, ${by('drop')} drop`];
    for (const g of groups) {
      const out = rows.filter(r => r.g === g && /fix|drop/.test(marks[r.key]?.v || ''));
      if (!out.length) continue;
      lines.push('', g.name);
      for (const r of out) lines.push(`- ${r.it.label}${r.it.note ? ` (${r.it.note})` : ''}: ${state(r.key)}${marks[r.key].note ? `: ${marks[r.key].note}` : ''}`);
    }
    const text = lines.join('\n');
    try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; }
    catch {
      // No clipboard: the text shows in a box, selected.
      let box = $<HTMLTextAreaElement>('textarea');
      if (!box) { box = document.createElement('textarea'); box.readOnly = true; $('footer')!.append(box); }
      box.value = text; box.select();
      copy.textContent = 'Select';
    }
    setTimeout(() => { copy.textContent = 'Copy'; }, 1400);
  };

  paint();
  showOff();
}
