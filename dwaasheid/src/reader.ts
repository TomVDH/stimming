import { gsap } from 'gsap';
import { reduced } from '../../shared/stim.js';
import type { Collection, Saying } from './panel';

export const get = (id: string) => document.getElementById(id)!;
function node<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  return el;
}
function button(text: string, run: () => void) {
  const el = node('button', '', 'sg-btn');
  el.append(node('span', text));
  el.onclick = run;
  return el;
}

function notes(id: string) {
  const box = node('details'),
    list = node('div'),
    input = node('textarea'),
    message = node('small');
  const key = `dw-note-${id}`;
  input.placeholder = 'Add a note on this device';
  input.setAttribute('aria-label', 'Your note');
  let saved: { t: string; at: number }[] = [];
  try {
    saved = JSON.parse(localStorage.getItem(key) ?? '[]');
    input.value = sessionStorage.getItem(`draft-${key}`) ?? '';
  } catch {
    return node('p', 'Notes are unavailable in this browser.');
  }
  function show() {
    list.replaceChildren(
      ...saved.map((n, i) => {
        const row = node('div', n.t, 'saved');
        row.append(button('Remove', () => save(saved.filter((_, j) => i !== j))));
        return row;
      }),
    );
  }
  function save(items: typeof saved) {
    try {
      localStorage.setItem(key, JSON.stringify(items));
      saved = items;
      show();
      message.textContent = 'Saved on this device.';
      return true;
    } catch {
      message.textContent = 'Could not save. Copy your note before closing.';
      return false;
    }
  }
  input.oninput = () => {
    try {
      sessionStorage.setItem(`draft-${key}`, input.value);
    } catch {
      message.textContent = 'Could not keep this draft.';
    }
  };
  const add = button('Save note', () => {
    const t = input.value.trim();
    if (!t) return input.focus();
    if (save([...saved, { t, at: Date.now() }])) {
      input.value = '';
      input.dispatchEvent(new Event('input'));
    }
  });
  box.append(node('summary', 'Your notes'), list, input, add, message);
  show();
  return box;
}

export function reader(data: Collection, focus: (s?: Saying) => void) {
  const sheet = get('reader'),
    article = get('entry'),
    list = get('list');
  const book = get('book') as HTMLDialogElement,
    search = get('search') as HTMLInputElement;
  const all = data.scenes.map((s) => s.id);
  let line = all,
    index = -1;
  function references(ids: string[]) {
    const links = node('div');
    if (ids.length) links.append(node('h3', 'Sources'));
    for (const id of ids) {
      const [name, url] = data.sources[id];
      if (!url) {
        links.append(node('p', name));
        continue;
      }
      const a = node('a', name);
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      links.append(a);
    }
    return links;
  }
  function open(id: string, route = all) {
    const s = data.scenes.find((item) => item.id === id);
    if (!s) return;
    if (book.open) book.close();
    line = route;
    index = line.indexOf(id);
    get('counter').textContent = `${String(index + 1).padStart(2, '0')} / ${line.length}`;
    article.replaceChildren();
    for (const p of s.p) {
      article.append(node('h2', p.en));
      if (p.nl) {
        const dutch = node('p', p.nl);
        dutch.lang = 'nl';
        article.append(dutch);
      }
      article.append(node('p', p.mean, 'meaning'));
    }
    article.append(node('h3', 'Look closer'), node('p', s.look));
    if (s.lore) article.append(node('h3', 'History'), node('p', s.lore));
    article.append(references(s.src), notes(id));
    for (const c of data.chapters.filter((c) => c.scenes.includes(id))) {
      const b = button(c.t, () => {
        browse('Archive');
        essay(c);
      });
      b.classList.add('related');
      b.firstElementChild?.classList.add('copy');
      article.append(b);
    }
    sheet.hidden = false;
    article.scrollTop = 0;
    if (!reduced())
      gsap.fromTo(
        article,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.42, ease: 'power2.out', overwrite: true },
      );
    focus(s);
  }
  function close() {
    index = -1;
    line = all;
    sheet.hidden = true;
    get('stage').focus({ preventScroll: true });
    focus();
  }
  function step(n: number) {
    open(line[(index + n + line.length) % line.length], line);
  }
  get('back').onclick = () => step(-1);
  get('next').onclick = () => step(1);
  get('return').onclick = close;
  get('done').onclick = () => book.close();
  function row(title: string, sub: string, go: () => void, id?: string) {
    const b = button(title, go),
      copy = b.children[0];
    copy.classList.add('copy');
    if (sub) copy.append(node('small', sub));
    if (id) {
      const image = node('img', '', 'thumb');
      image.alt = '';
      image.loading = 'lazy';
      image.src = `paint/cut/${id}.webp`;
      b.prepend(image);
    }
    return b;
  }
  function essay(c: Collection['chapters'][number]) {
    const page = node('article');
    page.append(node('h2', c.t), ...c.p.map((p) => node('p', p)));
    for (const id of c.scenes) {
      const s = data.scenes.find((item) => item.id === id);
      if (s) page.append(row(s.p[0].en, '', () => open(id), id));
    }
    page.append(references(c.s), notes('essay-' + c.id));
    list.replaceChildren(page);
    list.scrollTop = 0;
  }
  function find() {
    const q = search.value.trim().toLowerCase();
    list.replaceChildren();
    for (const s of data.scenes) {
      const matches = s.p.filter((p) => [p.en, p.nl, p.mean].join(' ').toLowerCase().includes(q));
      if (matches.length)
        list.append(row(matches.map((p) => p.en).join(' / '), matches[0].nl ?? '', () => open(s.id), s.id));
    }
    if (!list.childElementCount) list.append(node('p', 'No match. Try another word.', 'copy'));
    list.scrollTop = 0;
  }
  search.oninput = find;
  function browse(view: string) {
    if (!book.open) book.showModal();
    for (const tab of book.querySelectorAll<HTMLElement>('[data-view]'))
      tab.setAttribute('aria-current', String(tab.dataset.view === view));
    search.hidden = view !== 'Proverbs';
    list.replaceChildren();
    list.scrollTop = 0;
    if (view === 'Proverbs') {
      search.value = '';
      find();
      if (matchMedia('(pointer:fine)').matches) search.focus();
    }
    if (view === 'Trails')
      for (const t of data.trails) list.append(row(t.t, t.d, () => open(t.s[0], t.s), t.s[0]));
    if (view === 'Archive')
      for (const c of data.chapters) list.append(row(c.t, '', () => essay(c), c.scenes[0]));
  }
  for (const tab of book.querySelectorAll<HTMLButtonElement>('[data-view]'))
    tab.onclick = () => browse(tab.dataset.view ?? 'Proverbs');
  book.onclick = (e) => {
    const r = book.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) book.close();
  };
  return { open, close, step, browse, active: () => !sheet.hidden, browsing: () => book.open };
}
