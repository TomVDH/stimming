// Catalog kit: the veil, a dim and a blur over the whole stage.
// It stands under the card and the article while either holds it.
// The toy turns it on in Settings (Tom, 2026-12-07); it is off by default.

const RM = matchMedia('(prefers-reduced-motion: reduce)');
// One veil a stage; the card and the article share it, so a hand-over never flickers.
const VEILS = new WeakMap<HTMLElement, { el: HTMLDivElement; owners: Set<string> }>();

function veilOf(stage: HTMLElement) {
  let v = VEILS.get(stage);
  if (!v) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('veil.css', import.meta.url).href;
    document.head.append(link);
    const el = document.createElement('div');
    el.className = 'cat-veil';
    el.setAttribute('aria-hidden', 'true');
    stage.append(el);
    v = { el, owners: new Set() };
    VEILS.set(stage, v);
  }
  return v;
}

// One owner, the card or the article, holds the veil or lets it go.
export function veil(stage: HTMLElement, owner: string, on: boolean) {
  const v = on ? veilOf(stage) : VEILS.get(stage);
  if (!v) return;
  if (on) v.owners.add(owner); else v.owners.delete(owner);
  v.el.classList.toggle('is-on', v.owners.size > 0);
  v.el.classList.toggle('is-still', RM.matches);
}
