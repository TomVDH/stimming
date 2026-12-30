// 60: type it. The name in hand is a line you type into. Each letter narrows the toys below.
import * as lt from './late.js'; import * as kit from './kit.js'; import { picture } from './mine.js';
const { toys, esc } = kit;
const starts = (id, q) => (` ${toys[id].name.toLowerCase()}`).includes(` ${q}`);
export default lt.make('c38', 'Type it', {
  menu(root, signal, st) {
    const low = kit.phone(); let q = '', ids = [];
    const m = lt.menu(root, signal, st, { html: '<div class="lt-fix c38-body"><label class="c38-line"><h1 class="ly-title"></h1><input type="text" aria-label="Type a name" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="c38-abc"></div><div class="c38-set"></div><a class="mn-pic" data-movie></a></div>',
      step(by, l, id) { const f = l.filter((x) => starts(x, q)), s = f.length ? f : l; return s[(s.indexOf(id) + by + s.length) % s.length]; },
      set(l) {
        ids = l; q = ''; const s = root.querySelector('.c38-set'); root.querySelector('input').value = '';
        root.querySelector('.c38-abc').innerHTML = [...'abcdefghijklmnopqrstuvwxyz'].map((c) => `<button type="button" class="w" data-key="${c}" aria-pressed="false" ${l.some((id) => starts(id, c)) ? '' : 'disabled'}>${c}</button>`).join('');
        s.style.gridTemplateColumns = low ? '' : `repeat(${Math.max(6, lt.cols(l.length, s.clientWidth, s.clientHeight))}, minmax(0, 1fr))`; s.innerHTML = l.map((id) => lt.toy(id)).join('');
      },
      hold(id) { picture(root.querySelector('.mn-pic'), id); lt.mark1(root.querySelector('.c38-set'), id); line(id); } });
    const input = root.querySelector('input');
    function line(id) {
      const h = root.querySelector('h1'), n = toys[id].name, i = q ? ` ${n.toLowerCase()}`.indexOf(` ${q}`) : 0;
      h.innerHTML = `${esc(n.slice(0, i))}<b>${esc(n.slice(i, i + q.length))}</b><u></u>${esc(n.slice(i + q.length))}`; h.classList.toggle('is-typed', !!q); kit.fitLine(h, h.parentElement.clientWidth, low ? 70 : innerHeight * 0.25);
      for (const t of root.querySelectorAll('.c38-set .mn-toy')) t.classList.toggle('is-off', !!q && !starts(t.dataset.id, q));
      for (const b of root.querySelectorAll('.c38-abc .w')) b.setAttribute('aria-pressed', b.dataset.key === q[0]);
    }
    // A letter that fits no toy is not taken.
    const ask = (v) => { const next = v.toLowerCase().trimStart(), f = ids.filter((id) => starts(id, next)); if (f.length) { q = next; m.go(f.includes(m.id) ? m.id : f[0]); } input.value = q; };
    input.addEventListener('input', () => ask(input.value), { signal });
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') ask(''); else if (e.key === 'Enter' && document.activeElement === input) root.querySelector('.mn-pic').click();
      else if (document.activeElement !== input && /^[a-z0-9]$/i.test(e.key)) { e.preventDefault(); input.focus({ preventScroll: true }); ask(q + e.key); } else if (document.activeElement !== input && e.key === 'Backspace') { e.preventDefault(); ask(q.slice(0, -1)); }
    }, { signal });
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-key]'); if (b) ask(q === b.dataset.key ? '' : b.dataset.key); }, { signal });
  },
  annex(root, toy) { lt.annex(root, toy, { cap: 240, low: 78 }); root.querySelector('.ly-title').insertAdjacentHTML('beforeend', '<u></u>'); },
  credits(root, signal) {
    lt.credits(root, signal, { cap: 210, show: lt.fillWith() });
    // The title takes letters here too, and keeps the sources that hold them.
    const h = root.querySelector('.ly-title'); h.innerHTML = 'Attributions<u></u>'; h.insertAdjacentHTML('afterend', '<input type="text" class="c38-find" aria-label="Find a source" autocomplete="off" spellcheck="false">');
    const input = root.querySelector('input'), cap = kit.phone() ? 64 : 210;
    const find = () => { const q = input.value.toLowerCase(); h.innerHTML = q ? `<b>${esc(input.value)}</b><u></u>` : 'Attributions<u></u>'; kit.fitLine(h, h.parentElement.clientWidth, cap); root.classList.toggle('is-find', !!q); for (const s of root.querySelectorAll('.ly-src')) s.hidden = !s.textContent.toLowerCase().includes(q); for (const k of root.querySelectorAll('.ly-kind')) k.hidden = !k.querySelector('.ly-src:not([hidden])'); };
    input.addEventListener('input', find, { signal });
    addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') { input.value = ''; find(); } else if (document.activeElement !== input && /^[a-z0-9]$/i.test(e.key)) input.focus({ preventScroll: true }); }, { signal });
  },
});
