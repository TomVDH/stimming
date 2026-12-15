// The wordmark's Flemish turn, and a foot trial by address (Tom, 2026-12-14; bean stimming-ipgb).
// ?foot=steps swaps the foot's rainbow cloud for hard bands in the wordmark's nine hues.
// The bands are still: no canvas runs.
// One load in eight shows the Flemish name, Prutswerk, in the wordmark's letters.
// ?mark=prutswerk always shows it; any other ?mark never does.
const q = new URLSearchParams(location.search);
const HUES = 'linear-gradient(90deg, oklch(0.72 0.22 328), oklch(0.68 0.2 300), oklch(0.74 0.16 250), oklch(0.82 0.13 205), oklch(0.84 0.16 150), oklch(0.88 0.16 110), oklch(0.86 0.16 84), oklch(0.74 0.2 28), oklch(0.7 0.21 358))';
const STEPS = 'linear-gradient(to top, #000 0 20%, rgb(0 0 0 / 0.62) 0 40%, rgb(0 0 0 / 0.36) 0 60%, rgb(0 0 0 / 0.18) 0 80%, rgb(0 0 0 / 0.07) 0)';
// The light: the bands show full under the pointer and fainter away from it.
const LIGHT = 'radial-gradient(45vw 220% at calc(var(--foot-x, 0.5) * 100%) 100%, #000, rgb(0 0 0 / 0.4))';
// The cradle: rings round the dial's centre, so the bands dip under the dial.
const R = (k) => `calc(50vh - var(--fh) * ${k})`;
const CRADLE = `radial-gradient(circle at 50% calc(100% - 50vh), transparent ${R(0.92)}, rgb(0 0 0 / 0.1) 0 ${R(0.7)}, rgb(0 0 0 / 0.28) 0 ${R(0.48)}, rgb(0 0 0 / 0.55) 0 ${R(0.26)}, #000 0)`;
const mask = (...m) => `-webkit-mask: ${m.join(', ')}; mask: ${m.join(', ')}; -webkit-mask-composite: source-in; mask-composite: intersect;`;
const BAND = `--fh: min(20vh, 170px); height: var(--fh); background: ${HUES};`;
if (q.get('foot') === 'steps' && !document.getElementById('foot-steps')) {
  document.documentElement.dataset.foot = 'steps';
  const css = document.createElement('style');
  css.id = 'foot-steps';
  css.textContent = `
html[data-foot="steps"] :is(.sm-foot-mesh, .pc-cloud, .ax-cloud) { display: none !important; }
html[data-foot="steps"] .sm-foot-glow { left: 0; right: 0; ${BAND} ${mask(LIGHT, STEPS)} opacity: 0.4 !important; }
html[data-foot="steps"] .sm-app:not([data-sheet-open]) .sm-foot-glow { ${mask(LIGHT, CRADLE, STEPS)} }
html[data-foot="steps"] .pc-foot::before { display: block !important; left: 50%; right: auto; width: 100vw; translate: -50% 0; ${BAND} ${mask(LIGHT, STEPS)} opacity: 0.4; }
`;
  document.head.append(css);
  // The pointer moves the light; one write a frame, and none while the pointer rests.
  let due = false, x = 0.5;
  addEventListener('pointermove', e => {
    x = e.clientX / innerWidth;
    if (due) return;
    due = true;
    requestAnimationFrame(() => { due = false; document.documentElement.style.setProperty('--foot-x', x.toFixed(3)); });
  }, { passive: true });
}
// Both names have nine letters, so each letter keeps its hue, weight and tilt.
const NAME = 'Prutswerk';
// Tom, 2026-12-14: "we will display the prutswerk titlemark 1/8 times".
const asked = q.get('mark');
if ((asked ? asked === 'prutswerk' : Math.random() < 1 / 8) && !document.documentElement.dataset.mark) {
  document.documentElement.dataset.mark = 'prutswerk';
  // The pages build the wordmark late; look for it for ten seconds.
  let n = 0;
  const swap = () => {
    for (const host of document.querySelectorAll('#title > [aria-hidden], .mark, .ax-mark')) {
      const ls = host.querySelectorAll(':scope > span');
      if (ls.length === NAME.length) ls.forEach((l, i) => { if (l.textContent !== NAME[i]) l.textContent = NAME[i]; });
    }
    if (++n > 50) clearInterval(t);
  };
  const t = setInterval(swap, 200);
  swap();
}
