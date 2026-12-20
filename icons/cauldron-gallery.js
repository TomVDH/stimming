import { mountIcon } from '../shared/menu/icons/mount.js';

export function gallery(round, a, d, art, move) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  for (const [key,name] of [['Current','Ladle and toss'],['A',a],['D',d]]) {
    const card = document.createElement('div');
    card.className = 'dir';
    card.id = `cauldron-${key}`;
    card.innerHTML = `<header><b>${key}</b><span>${name}</span></header><div class="row">
      <div class="t128"><svg viewBox="0 0 128 128"></svg></div><div class="t64"><svg viewBox="0 0 128 128"></svg></div>
      <div class="emb"><i></i></div></div>`;
    document.querySelector('section').append(card);
    const file = key==='Current' ? '../shared/emblems/cauldron.svg' : `spike/emblems/cauldron${round}-${key.toLowerCase()}.svg`;
    fetch(file).then(r=>r.text()).then(text=>{
      card.querySelector('.emb i').style.setProperty('--emblem',`url("data:image/svg+xml,${encodeURIComponent(text)}")`);
    });
    for (const svg of card.querySelectorAll('svg')) {
      if (key==='Current') {
        mountIcon(svg,'cauldron').then(icon=>{
          svg.onpointerenter = e=>{ if (!reduce.matches) icon.enter(icon.local(e)); };
          svg.onpointermove = e=>{ if (!reduce.matches) icon.move(icon.local(e)); };
          svg.onpointerleave = icon.leave;
        });
        continue;
      }
      svg.innerHTML = art(key+svg.parentElement.className,key==='A');
      svg.onpointerenter = svg.onpointermove = e=>{
        if (reduce.matches) return;
        const r=svg.getBoundingClientRect();
        move(svg,(e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height);
      };
      svg.onpointerleave=()=>{for (const g of svg.querySelectorAll('g')) g.style.transform='';};
    }
  }
}
