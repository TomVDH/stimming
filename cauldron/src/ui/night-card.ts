// Soup of the Night: tonight's soup named in the stage's top-left corner.
// No box: bare words with the Signal bar's dark edge (DESIGN.md: a box means a control).
// The hint shows for 8 s, then fades; a tap on the name brings it back.
// A made soup turns the name the toy's ink, after a white flash.
import type { Recipe } from '../sim/night.ts';

const CSS = `
.night { position: absolute; top: 16px; left: 18px; z-index: 3; max-width: min(52vw, 300px);
  color: oklch(0.96 0.008 275); user-select: none; pointer-events: none;
  --nt-ink: oklch(0.05 0.01 275); --nt-acc: oklch(0.62 0.2 35); }
.night :is(.nt-kick, .nt-name) { -webkit-text-stroke: 3.5px var(--nt-ink); paint-order: stroke fill; }
.night .nt-kick { font: 800 11px/1 "Iosevka Charon", "Iosevka Arrows", ui-monospace, monospace; letter-spacing: 0.06em; text-transform: uppercase; opacity: 0.72; }
.night .nt-kick b { font-weight: 800; color: var(--nt-acc); }
.night .nt-name { margin-top: 6px; font: 800 22px/1.05 "B612", system-ui, sans-serif; pointer-events: auto; cursor: pointer; transition: color 0.5s ease; }
.night .nt-hint { margin-top: 6px; font: 400 12px/1.35 "B612", system-ui, sans-serif; opacity: 0.8;
  text-shadow: 0 0 3px var(--nt-ink), 0 1px 2px oklch(0.05 0.01 275 / 0.9); transition: opacity 0.6s ease; }
.night.quiet .nt-hint { opacity: 0; }
.night.served .nt-name { color: var(--nt-acc); }
.night.flash .nt-name { color: oklch(1 0 0); transition: none; }
@media (prefers-reduced-motion: reduce) { .night .nt-name, .night .nt-hint { transition: none; } }
`;

export function createNightCard(stage: HTMLElement, recipe: Recipe, served: boolean) {
  if (!document.getElementById('night-css')) {
    const st = document.createElement('style');
    st.id = 'night-css';
    st.textContent = CSS;
    document.head.append(st);
  }
  const el = document.createElement('div');
  el.className = 'night' + (served ? ' served' : '');
  el.setAttribute('role', 'note');
  el.setAttribute('aria-label', `Soup of the Night: ${recipe.name}. ${recipe.hint}`);
  el.innerHTML = '<div class="nt-kick">Tonight</div><div class="nt-name"></div><div class="nt-hint"></div>';
  const kick = el.querySelector('.nt-kick') as HTMLElement;
  (el.querySelector('.nt-name') as HTMLElement).textContent = recipe.name;
  (el.querySelector('.nt-hint') as HTMLElement).textContent = recipe.hint;
  const mark = () => { kick.innerHTML = 'Tonight · <b>served</b>'; };
  if (served) mark();
  // The toy's ink comes from the Signal bar, once it stands.
  const ink = () => {
    const v = getComputedStyle(document.querySelector('.sg-ui') ?? document.documentElement).getPropertyValue('--acc-ink').trim();
    if (v) el.style.setProperty('--nt-acc', v);
  };
  requestAnimationFrame(ink);
  // The hint rests after 8 s; a tap on the name shows it again.
  let quietAt = 0;
  const show = () => { el.classList.remove('quiet'); clearTimeout(quietAt); quietAt = setTimeout(() => el.classList.add('quiet'), 8000) as unknown as number; };
  const name = el.querySelector('.nt-name') as HTMLElement;
  name.addEventListener('pointerdown', e => e.stopPropagation());
  name.addEventListener('click', e => { e.stopPropagation(); show(); });
  stage.append(el);
  show();
  return {
    // The soup is made: a white flash, then the name holds the toy's ink.
    stamp() {
      ink();
      mark();
      el.classList.add('flash', 'served');
      setTimeout(() => el.classList.remove('flash'), 180);
      show();
    },
  };
}
