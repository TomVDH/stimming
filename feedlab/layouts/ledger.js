// 51: ledger. One line per toy across the whole screen. The line in hand opens to its picture.
import * as lt from './late.js'; import * as kit from './kit.js'; import { picture } from './mine.js';
const { toys, esc } = kit;
const row = (id) => `<a class="c29-row" href="${kit.page(id)}" data-id="${id}"><img src="${kit.iconOf(id)}" alt="" draggable="false"><b>${esc(toys[id].name)}</b><i>${esc(toys[id].nl)}</i><span>${esc(toys[id].tag)}</span></a>`;
export default lt.make('c29', 'Ledger', {
  menu(root, signal, st) {
    const pic = document.createElement('a'); pic.className = 'mn-pic c29-pic'; pic.dataset.movie = '';
    lt.menu(root, signal, st, { html: '<div class="lt-fix c29-list"></div>', sel: '.c29-row', touch: 'y',
      set(ids) { root.querySelector('.c29-list').innerHTML = ids.map(row).join(''); },
      hold(id, by) {
        const list = root.querySelector('.c29-list'); lt.mark1(list, id); const at = list.querySelector('.is-held'), y = at.getBoundingClientRect().top;
        list.querySelector('.c29-name')?.remove(); picture(pic, id);
        const box = document.createElement('div'); box.className = 'c29-open'; box.append(pic); list.querySelector('.c29-open')?.remove(); at.after(box);
        box.insertAdjacentHTML('beforeend', '<div class="mn-name c29-name"></div>'); lt.named(box.lastChild, id, box.clientWidth * (kit.phone() ? 0.9 : 0.62), kit.phone() ? 60 : 190);
        // The line under the pointer stays there. A step or a new list puts it in the middle.
        if (by || !list.dataset.on) list.scrollTop = at.offsetTop - (list.clientHeight - box.offsetHeight) / 2; else list.scrollTop += at.getBoundingClientRect().top - y; list.dataset.on = 1;
      } });
  },
  annex(root, toy) { lt.annex(root, toy, { cap: 230, low: 80 }); },
  credits(root, signal) {
    const line = (r, key) => `<button type="button" class="ly-src c29-src" data-src="${key}"><b>${esc(r.what)}</b><span>${esc(r.by)}</span><i>${esc(r.lic)}</i></button>`;
    lt.credits(root, signal, { cap: 200, list: (k, i) => `<section class="ly-kind"><h2>${esc(k.head)}</h2><div>${k.rows.map((r, j) => line(r, `${i}.${j}`)).join('')}</div></section>`, show: lt.fillWith() });
  },
});
