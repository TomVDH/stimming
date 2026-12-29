import * as kit from './kit.js';
const { toys, esc, series, w } = kit;
const state = { side: 'toys', roll: 'all', hand: 'kaleido' };

// Narrow bands carry the picture into the type.
function print(src) {
  const cuts = [4, 12, 2, 8, 20, 5, 1, 14, 6, 3, 10, 18, 1, 4, 7, 16];
  return `<div class="e-print" aria-hidden="true"><img src="${src}" alt="">
    ${cuts.map((x, i) => `<img src="${src}" alt="" style="--cut:${i};--shift:${x}%">`).join('')}</div>`;
}

function menu(root, signal) {
  const find = s => root.querySelector(s);
  root.innerHTML = `<header class="e-head">${kit.mark()}
    <div class="bar e-sides">${['toys', 'vistas'].map(s => w(`data-side="${s}"`, s === state.side, s)).join('<span class="sl">/</span>')}</div>
    <div class="bar e-series"></div></header>
    <main class="e-index"><div class="e-stage"><a class="e-proof"></a></div><nav class="e-wall"></nav></main>`;

  function hold(id) {
    state.hand = id;
    const proof = find('.e-proof');
    proof.href = kit.page(id);
    proof.innerHTML = `${print(kit.stillOf(id))}<h1 class="ly-title">${esc(toys[id].name)}</h1>
      <div class="e-tag">${esc(toys[id].tag)}</div>`;
    kit.fitLine(find('h1'), proof.clientWidth, kit.phone() ? 44 : 106);
    find('[aria-current]')?.removeAttribute('aria-current');
    find(`[data-id="${id}"]`).setAttribute('aria-current', 'true');
  }
  function populate() {
    const ids = kit.rollIds(state.side, state.roll);
    find('.e-wall').innerHTML = ids.map(id => `<a href="${kit.page(id)}" data-id="${id}">
      <img src="${kit.stillOf(id)}" alt="">${esc(toys[id].name)}</a>`).join('');
    root.querySelectorAll('[data-roll]').forEach(b => b.setAttribute('aria-pressed', b.dataset.roll === state.roll));
    hold(ids.includes(state.hand) ? state.hand : ids[0]);
  }
  function side() {
    root.querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', b.dataset.side === state.side));
    find('.e-series').innerHTML = w('data-roll="all"', true, 'All') + kit.seriesOf(state.side).map(k => {
      const label = esc(series[k].name);
      return w(`data-roll="${k}" title="${label}" aria-label="${label}"`, false, kit.hex(k));
    }).join('');
    populate();
  }
  side();
  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b?.dataset.side) {
      state.side = b.dataset.side;
      state.roll = 'all';
      side();
    } else if (b?.dataset.roll) {
      state.roll = b.dataset.roll;
      populate();
    } else return;
    window.scrollTo(0, 0);
  }, { signal });
  const preview = e => {
    const id = e.target.closest('[data-id]')?.dataset.id;
    if (id && id !== state.hand) hold(id);
  };
  root.addEventListener('pointerover', preview, { signal });
  root.addEventListener('focusin', preview, { signal });
}

function annex(root, id) {
  const t = toys[id], words = kit.words[id];
  const chapter = (name, lines) => `<section><h2>${name}</h2><div class="rd e-copy">${lines.map(p => `<p>${esc(p)}</p>`).join('')}</div></section>`;
  const article = words ? `${chapter('Idea', words.idea)}${chapter('How', words.how)}
    <div class="e-notes"><section><h2>Made me think of this</h2>${kit.song(id)}</section>
    <section><h2>Attributions</h2><ul class="ly-attr">${kit.sourcesOf(id).map(r => `<li>${esc(r.what)} <em>${esc(r.lic)}</em></li>`).join('')}</ul></section></div>
    <section><h2>Also try</h2><div class="e-wall">${kit.near(id).map(x => `<a href="${kit.page(x)}"><img src="${kit.stillOf(x)}" alt="">${esc(toys[x].name)}</a>`).join('')}</div></section>`
    : `<p class="ly-one">${kit.NO_WORDS}</p>`;
  root.innerHTML = `<div class="bar ly-back"><a class="w" href="${kit.page(id)}">↑ Back to toy</a></div>
    <main class="e-paper"><div class="e-mast"><div><h1 class="ly-title">${esc(t.name)}</h1>
    <div class="ly-nl">${esc(t.nl)}<i>/${esc(t.ipa)}/</i></div><p class="e-tag">${esc(t.tag)}</p></div>
    ${print(kit.wideOf(id))}</div>${article}</main>${kit.foot()}`;
}

function credits(root, signal) {
  root.innerHTML = `${kit.mark()}<main class="e-index e-credits">
    <aside class="e-stage"><div class="e-strips"></div><h1>Attributions</h1><div class="e-tag"></div></aside>
    <div><div class="rd e-copy">${kit.statement}</div><div class="e-list">${kit.kinds.map(kit.sourceList).join('')}</div></div>
    </main>${kit.foot()}`;
  const strips = root.querySelector('.e-strips');
  let last;
  function expose(row) {
    if (last === row) return;
    last = row;
    const ids = row?.ids.size ? [...row.ids] : kit.shelf;
    strips.innerHTML = ids.map(id => `<img src="${kit.stillOf(id)}" alt="${esc(toys[id].name)}">`).join('');
    root.querySelector('.e-tag').textContent = row?.used.join(', ') || '';
  }
  expose(null);
  kit.pointAtSources(root, signal, expose);
}

export default {
  key: 'e', name: 'Type Specimen', by: 'Codex',
  draw({ root, page, toy, signal }) {
    if (page === 'menu') menu(root, signal);
    else if (page === 'annex') annex(root, toy);
    else credits(root, signal);
  },
};
