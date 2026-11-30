// The Soup of the Night card: a small chalk slate in the stage's top-left corner.
// It names tonight's soup and gives a hint; a tap folds it; a made soup stamps it Served.
import type { Recipe } from '../sim/night.ts';

const CSS = `
.night-card { position: absolute; top: 14px; left: 14px; z-index: 3; max-width: min(46vw, 260px);
  padding: 10px 12px 11px; border-radius: 6px; cursor: pointer; user-select: none;
  background: oklch(0.17 0.012 250 / 0.82); border: 1px solid oklch(0.92 0.01 90 / 0.16);
  box-shadow: 0 6px 22px oklch(0 0 0 / 0.45); color: oklch(0.93 0.015 90);
  font-family: "B612", system-ui, sans-serif; transition: opacity 0.4s ease, transform 0.4s ease; }
.night-card .nc-kicker { font: 700 10px/1 "Gabarito", system-ui, sans-serif; letter-spacing: 0.14em; text-transform: uppercase; opacity: 0.6; }
.night-card .nc-name { margin-top: 5px; font: 800 17px/1.1 "Gabarito", system-ui, sans-serif; }
.night-card .nc-hint { margin-top: 6px; font-size: 12px; line-height: 1.35; opacity: 0.78; }
.night-card.folded .nc-hint { display: none; }
.night-card .nc-stamp { position: absolute; right: 8px; bottom: 6px; padding: 2px 6px; border: 2px solid oklch(0.72 0.17 30);
  border-radius: 3px; color: oklch(0.72 0.17 30); font: 800 12px/1 "Gabarito", system-ui, sans-serif; letter-spacing: 0.12em;
  text-transform: uppercase; transform: rotate(-9deg) scale(1.6); opacity: 0; transition: opacity 0.35s ease, transform 0.35s ease; }
.night-card.served .nc-stamp { opacity: 0.92; transform: rotate(-9deg) scale(1); }
@media (prefers-reduced-motion: reduce) { .night-card, .night-card .nc-stamp { transition: none; } }
`;

export function createNightCard(stage: HTMLElement, recipe: Recipe, served: boolean) {
  if (!document.getElementById('night-card-css')) {
    const st = document.createElement('style');
    st.id = 'night-card-css';
    st.textContent = CSS;
    document.head.append(st);
  }
  const el = document.createElement('div');
  el.className = 'night-card' + (served ? ' served' : '');
  el.setAttribute('role', 'note');
  el.setAttribute('aria-label', `Soup of the Night: ${recipe.name}. ${recipe.hint}`);
  el.innerHTML = '<div class="nc-kicker">Soup of the Night</div><div class="nc-name"></div><div class="nc-hint"></div><div class="nc-stamp">Served</div>';
  (el.querySelector('.nc-name') as HTMLElement).textContent = recipe.name;
  (el.querySelector('.nc-hint') as HTMLElement).textContent = recipe.hint;
  // A tap folds it to its name; another opens it again.
  el.addEventListener('pointerdown', e => e.stopPropagation());
  el.addEventListener('click', e => { e.stopPropagation(); el.classList.toggle('folded'); });
  stage.append(el);
  return {
    stamp() { el.classList.add('served'); },
  };
}
