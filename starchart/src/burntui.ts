// Star Chart, a spike: the burnt look on the page's own UI (Tom, 2026-12-28).
// The bar, the rail, the nudge lines, the sheets and the article stay page parts; a filter gives them the look.
// It imitates Burnt-in titles: blur, pale ink, a halo in the star's colour, haze, grain.
// It has no colour slip: the UI's dark outlines turn a slip into double letters.
// The card itself goes through the true pass: burntcard.ts.

const NS = 'http://www.w3.org/2000/svg';
// The filter's values, in page pixels.
const SOFT = 0.45, HALO = 3.2, HAZE = 9;

const FILTER = `
<filter id="sc-burn" x="-15%" y="-40%" width="130%" height="180%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceGraphic" stdDeviation="${SOFT}" result="soft"/>
  <feColorMatrix in="soft" type="saturate" values="0.35" result="pale"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed="7" result="noise"/>
  <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.9 0 0 0 0.45" result="grain"/>
  <feComposite in="pale" in2="grain" operator="in" result="grained"/>
  <feGaussianBlur in="SourceAlpha" stdDeviation="${HALO}" result="spread"/>
  <feFlood class="sc-burn-halo" flood-opacity="0.5" result="tone"/>
  <feComposite in="tone" in2="spread" operator="in" result="halo"/>
  <feGaussianBlur in="SourceAlpha" stdDeviation="${HAZE}" result="pool"/>
  <feFlood flood-color="#000" flood-opacity="0.45" result="dark"/>
  <feComposite in="dark" in2="pool" operator="in" result="haze"/>
  <feMerge><feMergeNode in="haze"/><feMergeNode in="halo"/><feMergeNode in="grained"/></feMerge>
</filter>`;

/** Turns the look on or off for the UI that stands in the frame. */
export function burntUi(frame: HTMLElement, on: boolean) {
  const ui = frame.querySelector<HTMLElement>('.sg-ui');
  if (!ui || ui.classList.contains('is-burnt-ui') === on) return;
  ui.classList.toggle('is-burnt-ui', on);
  // The article stands on the stage, outside the UI layer.
  frame.classList.toggle('is-burnt-ui', on);
  // The filter stands inside the UI, so its halo takes the UI's star colour.
  if (on && !ui.querySelector('#sc-burn')) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'sc-burn-defs');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.innerHTML = FILTER;
    ui.append(svg);
  }
}
