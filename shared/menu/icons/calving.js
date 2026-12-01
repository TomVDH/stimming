// Menu icon: calving. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-1.16 -1.16 130.33 130.33"};

export const markup = `<defs><linearGradient id="calving-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="calving-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="calving-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter><filter id="calving-s" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="0.8"></feGaussianBlur></filter>
          <linearGradient id="calving-ice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.97 0.02 215); stop-opacity: 1"></stop><stop offset="0.45" style="stop-color: oklch(0.84 0.07 220); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.58 0.11 238); stop-opacity: 1"></stop></linearGradient><linearGradient id="calving-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.36 0.06 245); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.2 0.04 255); stop-opacity: 1"></stop></linearGradient><linearGradient id="calving-fresh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.86 0.1 212); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.46 0.13 242); stop-opacity: 1"></stop></linearGradient>
          <clipPath id="calving-above"><rect x="0" y="0" width="128" height="95"></rect></clipPath>
          <clipPath id="calving-sc"><ellipse cx="64" cy="99" rx="56" ry="13"></ellipse></clipPath></defs>
        <ellipse cx="64" cy="113" rx="52" ry="3.6" fill="oklch(0.05 0.01 250)" opacity="0.6" filter="url(#calving-b)"></ellipse>
        <ellipse cx="64" cy="99" rx="56" ry="13" fill="url(#calving-sea)"></ellipse>
        <path d="M21 44L52 30L71 34L107 40L107 94L21 94Z" fill="url(#calving-fresh)"></path>
        <g clip-path="url(#calving-above)"><g class="slab"><path d="M18 44L27.6 30L34 38L34 96L18 96Z" fill="url(#calving-ice)"></path><path d="M18 44L27.6 30L34 38L34 96L18 96Z" fill="url(#calving-lit)"></path><path d="M18 44L27.6 30L34 38L34 96L18 96Z" fill="none" stroke="url(#calving-rim)" stroke-width="2" stroke-linejoin="round"></path><path d="M21.2 54.2L24.4 56.2L25.2 86L22 88ZM27.92 59.68L31.12 61.68L31.92 76L28.72 78Z" fill="oklch(0.45 0.1 245)" opacity="0.32"></path><path d="M18 44L27.6 30L34 38L34 44L27.6 36L18 50Z" fill="oklch(0.99 0.008 215)"></path></g><g class="slab"><path d="M34 36L41.2 20L52 30L52 96L34 96Z" fill="url(#calving-ice)"></path><path d="M34 36L41.2 20L52 30L52 96L34 96Z" fill="url(#calving-lit)"></path><path d="M34 36L41.2 20L52 30L52 96L34 96Z" fill="none" stroke="url(#calving-rim)" stroke-width="2" stroke-linejoin="round"></path><path d="M37.8 46.2L41 48.2L41.8 86L38.6 88ZM45.36 51.68L48.56 53.68L49.36 76L46.16 78Z" fill="oklch(0.45 0.1 245)" opacity="0.32"></path><path d="M34 36L41.2 20L52 30L52 36L41.2 26L34 42Z" fill="oklch(0.99 0.008 215)"></path></g><g class="slab"><path d="M52 28L63.4 16L71 26L71 96L52 96Z" fill="url(#calving-ice)"></path><path d="M52 28L63.4 16L71 26L71 96L52 96Z" fill="url(#calving-lit)"></path><path d="M52 28L63.4 16L71 26L71 96L52 96Z" fill="none" stroke="url(#calving-rim)" stroke-width="2" stroke-linejoin="round"></path><path d="M56.1 39.4L59.3 41.4L60.1 86L56.9 88ZM64.08 46.56L67.28 48.56L68.08 76L64.88 78Z" fill="oklch(0.45 0.1 245)" opacity="0.32"></path><path d="M52 28L63.4 16L71 26L71 32L63.4 22L52 34Z" fill="oklch(0.99 0.008 215)"></path></g><g class="slab"><path d="M71 24L78.6 28L90 22L90 96L71 96Z" fill="url(#calving-ice)"></path><path d="M71 24L78.6 28L90 22L90 96L71 96Z" fill="url(#calving-lit)"></path><path d="M71 24L78.6 28L90 22L90 96L71 96Z" fill="none" stroke="url(#calving-rim)" stroke-width="2" stroke-linejoin="round"></path><path d="M75.1 35.4L78.3 37.4L79.1 86L75.9 88ZM83.08 42.56L86.28 44.56L87.08 76L83.88 78Z" fill="oklch(0.45 0.1 245)" opacity="0.32"></path><path d="M71 24L78.6 28L90 22L90 28L78.6 34L71 30Z" fill="oklch(0.99 0.008 215)"></path></g><g class="slab"><path d="M90 30L102 24L110 42L110 96L90 96Z" fill="url(#calving-ice)"></path><path d="M90 30L102 24L110 42L110 96L90 96Z" fill="url(#calving-lit)"></path><path d="M90 30L102 24L110 42L110 96L90 96Z" fill="none" stroke="url(#calving-rim)" stroke-width="2" stroke-linejoin="round"></path><path d="M94.4 45.6L97.6 47.6L98.4 86L95.2 88ZM102.8 58.64L106 60.64L106.8 76L103.6 78Z" fill="oklch(0.45 0.1 245)" opacity="0.32"></path><path d="M90 30L102 24L110 42L110 48L102 30L90 36Z" fill="oklch(0.99 0.008 215)"></path></g></g>
        <path class="crack" d="M24 38L29 51.7L24 67.68L28 94" fill="none" stroke="oklch(0.3 0.08 250)" stroke-width="2.6" stroke-linejoin="round" stroke-dasharray="40" opacity="0"></path><path class="crack" d="M41 28L46 51.7L41 67.68L45 94" fill="none" stroke="oklch(0.3 0.08 250)" stroke-width="2.6" stroke-linejoin="round" stroke-dasharray="40" opacity="0"></path><path class="crack" d="M59.5 24L64.5 51.7L59.5 67.68L63.5 94" fill="none" stroke="oklch(0.3 0.08 250)" stroke-width="2.6" stroke-linejoin="round" stroke-dasharray="40" opacity="0"></path><path class="crack" d="M78.5 36L83.5 51.7L78.5 67.68L82.5 94" fill="none" stroke="oklch(0.3 0.08 250)" stroke-width="2.6" stroke-linejoin="round" stroke-dasharray="40" opacity="0"></path><path class="crack" d="M98 32L103 51.7L98 67.68L102 94" fill="none" stroke="oklch(0.3 0.08 250)" stroke-width="2.6" stroke-linejoin="round" stroke-dasharray="40" opacity="0"></path>
        <g clip-path="url(#calving-sc)"><ellipse class="wave" cx="64" cy="99" rx="4" ry="1.4" fill="none" stroke="oklch(0.97 0.015 220)" stroke-width="2.6" opacity="0"></ellipse></g>
        <path d="M18 95H110" stroke="oklch(0.97 0.015 220)" stroke-opacity="0.4" stroke-width="2.4" stroke-linecap="round"></path>
        <g filter="url(#calving-s)"><circle class="puff" cx="64" cy="94" r="5" fill="oklch(0.97 0.015 220)" opacity="0"></circle><circle class="puff" cx="64" cy="94" r="6.5" fill="oklch(0.97 0.015 220)" opacity="0"></circle><circle class="puff" cx="64" cy="94" r="8" fill="oklch(0.97 0.015 220)" opacity="0"></circle><circle class="puff" cx="64" cy="94" r="9.5" fill="oklch(0.97 0.015 220)" opacity="0"></circle></g>`;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'calving');
  // Calving: five slabs of a glacier face over dark fjord water (icon spike calving-1, A).
  // Play calves the slab under the pointer: a crack, a lean, a drop, spray and a wave; rest lets it finish.
  {
    const tile = $('calving'), svg = tile.querySelector('svg');
    const slabs = [...svg.querySelectorAll('.slab')], cracks = [...svg.querySelectorAll('.crack')];
    const puffs = [...svg.querySelectorAll('.puff')], wave = svg.querySelector('.wave');
    const XS = [18, 34, 52, 71, 90, 110], WL = 94;
    let live = false, busy = null, last = -1;
    const local = e => {
      const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
      return v.x + ((e.clientX - r.left) / r.width) * v.width;
    };
    const slabAt = x => Math.min(4, Math.max(0, XS.findIndex(v => v > x) - 1));
    // One calving: the crack runs, the slab leans out, drops and sinks, then grows back.
    const calve = i => {
      if (busy) return;
      const x = (XS[i] + XS[i + 1]) / 2, side = i < 2 ? -1 : i > 2 ? 1 : (i % 2 ? 1 : -1);
      const origin = `${side < 0 ? XS[i] : XS[i + 1]} ${WL}`;
      puffs.forEach((p, k) => p.setAttribute('cx', +(x + (k - 1.5) * 6).toFixed(2)));
      wave.setAttribute('cx', +x.toFixed(2));
      busy = gsap.timeline({ onComplete: () => { busy = null; if (live && last >= 0 && last !== i) calve(last); } })
        .set(cracks[i], { opacity: 1 })
        .fromTo(cracks[i], { attr: { 'stroke-dashoffset': 40 } }, { attr: { 'stroke-dashoffset': 0 }, duration: 0.3, ease: 'power1.in' })
        .to(slabs[i], { rotation: side * 9, svgOrigin: origin, duration: 0.45, ease: 'power2.in' })
        .to(slabs[i], { x: side * 4, y: 50, opacity: 0, duration: 0.6, ease: 'power2.in' }, '>-0.1')
        .set(cracks[i], { opacity: 0 }, '<')
        .add(() => {
          puffs.forEach((p, k) => gsap.fromTo(p, { attr: { cy: WL + 2 }, scale: 0.3, opacity: 1, svgOrigin: `${x} ${WL + 2}` }, { attr: { cy: WL + 2 - 16 - k * 5 }, scale: 1, opacity: 0, duration: 1 + k * 0.15, ease: 'power2.out' }));
          gsap.fromTo(wave, { attr: { rx: 4, ry: 1.4 }, opacity: 0.9 }, { attr: { rx: 50, ry: 11 }, opacity: 0, duration: 2.2, ease: 'power1.out' });
        }, '<0.25')
        .set(slabs[i], { rotation: 0, x: 0, y: 0, svgOrigin: origin }, '+=1')
        .to(slabs[i], { opacity: 1, duration: 0.6 });
    };
    toys.calving = {
      play() { live = true; calve(last >= 0 ? last : 2); return { kill() {} }; },
      rest() { live = false; last = -1; },
    };
    // A mouse picks the slab; a touch calves the middle one.
    tile.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') last = slabAt(local(e)); });
    tile.addEventListener('pointermove', e => {
      if (!live || e.pointerType === 'touch') return;
      const i = slabAt(local(e));
      if (i !== last) { last = i; calve(i); }
    });
  }
  return toys["calving"];
}
