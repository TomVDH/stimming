import { UI_FPS } from '../ui-motion.js';
import type {} from './types.js';

// Menu set-up and the title letters; icons draw from shared/menu/icons-menu.js.
(() => {
  const { gsap, MorphSVGPlugin } = window;
  if (!gsap || !MorphSVGPlugin) return;
  gsap.registerPlugin(MorphSVGPlugin);
  // Menu motion runs at 30 fps, like the intros; toys keep their own rate.
  gsap.ticker.fps(UI_FPS);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id: string) => document.getElementById(id);

  // Each title letter rests askew and has its own fidget.
  const letters = [...document.querySelectorAll<HTMLElement>('#title .l')];
  const REST: [number, number][] = [[-8, 2], [6, -4], [-3, 3], [4, -2], [-5, 4], [7, -5], [-4, 1], [3, -3], [-6, 2]];
  const weights = letters.map(l => +l.style.getPropertyValue('--w'));
  letters.forEach((l, i) => gsap.set(l, { rotation: REST[i][0], y: REST[i][1], transformOrigin: '50% 70%', '--p': 0 }));
  const hop = (l: HTMLElement, [r, y]: [number, number], h: number) => gsap.timeline()
    .to(l, { y: y - h, duration: 0.22, ease: 'power2.out' })
    .to(l, { y, duration: 0.75, ease: 'bounce.out' });
  const moves: ((l: HTMLElement, rest: [number, number]) => gsap.core.Timeline)[] = [
    // S spins once.
    l => gsap.timeline().to(l, { rotation: '+=360', duration: 0.9, ease: 'power3.out' }),
    // t wobbles on its foot.
    (l, [r]) => gsap.timeline()
      .to(l, { rotation: r + 18, duration: 0.12, ease: 'power2.out' })
      .to(l, { rotation: r, duration: 1.1, ease: 'elastic.out(1.2, 0.25)' }),
    (l, rest) => hop(l, rest, 22),
    // The first m squashes flat.
    l => gsap.timeline()
      .to(l, { scaleY: 0.55, scaleX: 1.3, transformOrigin: '50% 100%', duration: 0.14, ease: 'power2.out' })
      .to(l, { scaleY: 1, scaleX: 1, duration: 0.9, ease: 'elastic.out(1, 0.3)' }),
    // The second m swings from its top.
    (l, [r]) => gsap.timeline()
      .to(l, { rotation: r + 28, transformOrigin: '50% 0%', duration: 0.18, ease: 'power2.out' })
      .to(l, { rotation: r, duration: 1.4, ease: 'elastic.out(1, 0.2)' }),
    (l, rest) => hop(l, rest, 30),
    // n turns over in depth.
    l => gsap.timeline().to(l, { rotationY: '+=360', transformPerspective: 400, duration: 0.8, ease: 'power2.inOut' }),
    // g bounces and leans back.
    (l, [r, y]) => gsap.timeline()
      .to(l, { y: y - 14, rotation: r - 12, duration: 0.2, ease: 'power2.out' })
      .to(l, { y, rotation: r, duration: 0.8, ease: 'elastic.out(1, 0.35)' }),
    // The last s takes a low hop.
    (l, rest) => hop(l, rest, 16),
  ];
  const busy: gsap.core.Timeline[] = [];
  function fidget(i: number) {
    if (reduce || busy[i]?.isActive()) return;
    const l = letters[i], w = weights[i];
    // Heavy letters deflate; light letters puff up.
    busy[i] = moves[i](l, REST[i])
      .to(l, { '--w': w >= 800 ? 400 : 900, duration: 0.15, ease: 'power2.out' }, 0)
      .to(l, { '--w': w, duration: 0.6, ease: 'power2.inOut' }, 0.15)
      .to(l, { '--p': 1, duration: 0.12, ease: 'power2.out' }, 0)
      .to(l, { '--p': 0, duration: 1, ease: 'power2.in' }, 0.3);
  }
  letters.forEach((l, i) => {
    l.addEventListener('pointerenter', () => fidget(i));
    l.addEventListener('pointerdown', () => fidget(i));
  });
  // A click on the gaps sends a wave through the word.
  $('title')?.addEventListener('click', e => {
    if (e.target instanceof Element && e.target.classList.contains('l')) return;
    letters.forEach((l, i) => gsap.delayedCall(i * 0.06, () => fidget(i)));
  });
  if (!reduce) {
    // The letters drop in once their fonts are in, so the drop is the wordmark's first show.
    const drop = () => gsap.from(letters, { y: -48, opacity: 0, duration: 1, ease: 'elastic.out(1, 0.5)', stagger: 0.05 });
    const root = document.documentElement;
    if (root.dataset.fonts !== 'wait') drop();
    else new MutationObserver((_, o) => { if (root.dataset.fonts !== 'wait') { o.disconnect(); drop(); } }).observe(root, { attributes: true, attributeFilter: ['data-fonts'] });
    // Now and then one letter fidgets by itself.
    const idle = () => {
      if (!document.hidden) fidget(Math.floor(Math.random() * letters.length));
      setTimeout(idle, 6000 + Math.random() * 6000);
    };
    setTimeout(idle, 4000);
  }
})();
