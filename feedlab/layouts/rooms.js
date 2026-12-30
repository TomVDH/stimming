// 9: two rooms. Toys are objects, drawn large. Vistas are films, cut wide.
import * as kit from './kit.js';
import { fresh, onStep, onPoint, title, inOrder } from './mine.js';
const { toys, series, esc, w, hex, mark, foot } = kit;
const st = fresh();
const thing = (id) => `<a class="c9-toy" href="${kit.page(id)}" data-id="${id}" data-home="${kit.homeOf(id)}" aria-label="${esc(toys[id].name)}"><img src="${kit.iconOf(id)}" alt="" draggable="false"></a>`;

function menu(root, signal) {
  const T = inOrder(kit.rollIds('toys')), V = inOrder(kit.rollIds('vistas'));
  root.innerHTML = `<section class="c9-room is-toys" data-room="toys"><header>${mark()}<h2>Toys</h2></header><div class="c9-hero"><a><img alt=""></a><div class="c9-name"></div></div><div class="c9-shelf"><div class="bar c9-rolls">${kit.seriesOf('toys').map((k) => w(`data-roll="${k}" title="${esc(series[k].name)}" aria-label="${esc(series[k].name)}"`, false, hex(k))).join('')}</div><div class="c9-things">${T.map(thing).join('')}</div></div></section>
    <section class="c9-room is-films" data-room="vistas"><header><h2>Vistas</h2></header><div class="c9-films">${V.map((id) => `<a class="c9-film" href="${kit.page(id)}" data-id="${id}" aria-label="${esc(toys[id].name)}"><img src="${kit.stillOf(id)}" alt="" draggable="false"><span>${esc(toys[id].name)}</span></a>`).join('')}</div></section>`;
  const hero = root.querySelector('.c9-hero'), low = kit.phone();
  const hold = (id) => {
    const film = kit.isVista(id); st.side = film ? 'vistas' : 'toys'; st.at[st.side] = id; root.dataset.room = st.side;
    root.querySelectorAll(film ? '.c9-film' : '.c9-toy').forEach((e) => e.classList.toggle('is-held', e.dataset.id === id));
    if (film) { root.querySelectorAll('.c9-film .c9-name').forEach((n) => n.remove()); const f = root.querySelector('.c9-film.is-held'); f.insertAdjacentHTML('beforeend', `<div class="c9-name">${title(toys[id].name, `<span>${esc(toys[id].tag)}</span>`)}</div>`); kit.fitLine(f.querySelector('.ly-title'), low ? innerWidth - 60 : innerWidth * 0.5, low ? 44 : 112); return; }
    // An icon is a drawing, so it is sharp at any size.
    const img = new Image(); img.src = kit.iconOf(id); img.alt = ''; img.className = 'is-held'; hero.firstChild.replaceChildren(img); hero.firstChild.href = kit.page(id);
    hero.lastChild.innerHTML = title(toys[id].name, `<span>${esc(toys[id].tag)}</span>`);
    kit.fitLine(hero.querySelector('.ly-title'), low ? innerWidth - 40 : innerWidth * 0.32, low ? 44 : 104);
  };
  hold(st.at.vistas); hold(st.at.toys);
  onPoint(root, signal, '.c9-toy, .c9-film', (el) => { if (!el.classList.contains('is-held') || kit.isVista(el.dataset.id) !== (st.side === 'vistas')) hold(el.dataset.id); });
  root.addEventListener('click', (e) => {
    const f = low && e.target.closest('.c9-film, .c9-toy'); if (f && !f.classList.contains('is-held')) { e.preventDefault(); hold(f.dataset.id); }
    const b = e.target.closest('.w[data-roll]'); if (b) { const on = b.getAttribute('aria-pressed') !== 'true'; root.querySelectorAll('.w[data-roll]').forEach((x) => x.setAttribute('aria-pressed', on && x === b)); root.classList.toggle('is-on', on); root.querySelectorAll('.c9-toy').forEach((x) => x.classList.toggle('is-lit', x.dataset.home === b.dataset.roll)); if (on) hold(T.find((id) => kit.homeOf(id) === b.dataset.roll)); }
  }, { signal });
  if (!low) onStep(root, signal, (by) => { const a = st.side === 'toys' ? T : V; hold(a[(a.indexOf(st.at[st.side]) + by + a.length) % a.length]); });
}
function annex(root, toy, signal) {
  const parts = kit.annexParts(toy), t = toys[toy];
  root.classList.toggle('is-bare', !parts.length);
  // The left room is the object, on its own colour. The right room is the reading.
  root.innerHTML = `<aside class="c9-stand">${kit.back(toy)}<img class="is-held" src="${kit.iconOf(toy)}" alt=""><div class="c9-name">${title(t.name, kit.nameParts(toy))}</div></aside><main class="c9-talk"><img class="c9-cut" src="${kit.wideOf(toy)}" alt=""><div class="c9-in">${parts.length ? parts.map(kit.partHtml).join('') : `<p class="ly-one">${kit.NO_WORDS}</p>`}</div>${foot()}</main>`;
  kit.fitLine(root.querySelector('.ly-title'), kit.phone() ? innerWidth - 40 : innerWidth * 0.36, kit.phone() ? 54 : 116);
}
function credits(root, signal) {
  const REST = 'Point at a source to see its toys.';
  root.innerHTML = `<aside class="c9-stand is-all">${mark()}<div class="c9-things">${inOrder(kit.shelf).map(thing).join('')}</div><div class="c9-name">${title('Attributions', `<span>${REST}</span>`)}</div></aside><main class="c9-talk"><div class="c9-in"><div class="rd">${kit.statement}</div><div class="c9-list">${kit.kinds.map(kit.sourceList).join('')}</div></div>${foot()}</main>`;
  kit.fitLine(root.querySelector('.ly-title'), kit.phone() ? innerWidth - 40 : innerWidth * 0.38, kit.phone() ? 54 : 116);
  const sub = root.querySelector('.ly-sub span');
  kit.pointAtSources(root, signal, (r) => { root.classList.toggle('is-on', !!r?.ids.size); root.querySelectorAll('.c9-toy').forEach((c) => c.classList.toggle('is-lit', !!r?.ids.has(c.dataset.id))); sub.textContent = r ? r.used.join(', ') : REST; });
}
export default { key: 'c9', name: 'Two rooms', by: 'Claude', draw({ root, page, toy, signal }) { if (page === 'menu') menu(root, signal); else if (page === 'annex') annex(root, toy, signal); else credits(root, signal); } };
