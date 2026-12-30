// 53: front page. The wordmark is the masthead, one toy leads, and the next ones stand under it with their lines.
import * as lt from './late.js'; import * as kit from './kit.js'; import { mod } from './mine.js';
const { toys, esc } = kit;
const story = (id) => `<a class="c31-story" href="${kit.page(id)}" data-id="${id}"><span class="c31-shot" data-id="${id}"><img src="${kit.stillOf(id)}" alt="" draggable="false"></span><b>${esc(toys[id].name)}</b><span class="c31-line">${esc(toys[id].tag)}</span></a>`;
const SIZE = () => kit.phone() ? 5 : 8;
export default lt.make('c31', 'Front page', {
  menu(root, signal, st) {
    const m = lt.menu(root, signal, st, { html: '<div class="lt-fix c31-page"></div><nav class="c31-pages" aria-label="Pages"></nav>', sel: null, touch: 'y',
      step(by, ids, id) { const n = SIZE(), p = Math.ceil(ids.length / n); return ids[mod(Math.floor(ids.indexOf(id) / n) + by, p) * n]; },
      hold(id, by, ids) {
        const n = SIZE(), p = Math.floor(ids.indexOf(id) / n), [lead, ...rest] = ids.slice(p * n, p * n + n), box = root.querySelector('.c31-page');
        box.innerHTML = `<a class="mn-pic c31-lead is-held" href="${kit.page(lead)}" data-movie><img src="${kit.stillOf(lead)}" alt="" draggable="false"></a><div class="c31-big"></div>${rest.map(story).join('')}`;
        const b = box.querySelector('.c31-big'); lt.named(b, lead, b.clientWidth, kit.phone() ? 60 : 130);
        root.querySelector('.c31-pages').innerHTML = Array.from({ length: Math.ceil(ids.length / n) }, (_, i) => `<button type="button" data-to="${i}" aria-label="Page ${i + 1}" aria-pressed="${i === p}"><i></i></button>`).join('');
      } });
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-to]'); if (b) m.go(m.ids[+b.dataset.to * SIZE()]); }, { signal });
  },
  annex(root, toy) { lt.annex(root, toy, { cap: 260, low: 84 }); },
  credits(root, signal) { lt.credits(root, signal, { cap: 150, show: lt.fillWith((id) => lt.shot(id, 'c31-mini'), 1.3, 12) }); },
});
