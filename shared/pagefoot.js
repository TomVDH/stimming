// The menu dial's footer for any page: the chip over the licence line, Access at the right, the dial's cloud below.
// The Attributions page (shared/pagechrome.js) and the toy pages' annex (shared/annex.js) use it, so all stay one.
// It brings its styles: shared/menu/dial.css and shared/pagechrome.css.
import { accessToggle } from './motion.js';
import './footsteps.js';

const sheet = (/** @type {string} */ file) => {
  const href = new URL(file, import.meta.url).href;
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some(l => /** @type {HTMLLinkElement} */ (l).href === href)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.append(link);
};

/** Builds the footer. With `cloud` false, the page keeps a cloud of its own. @param {{ home: string, cloud?: boolean }} o */
export function pageFoot({ home, cloud = true }) {
  sheet('menu/dial.css');
  sheet('pagechrome.css');
  // The menu dial's own footer, its markup and its styles (shared/menu/dial.css), so the two stay one.
  // The chip stands over the copyleft and Attributions line; Access sits at the right.
  const onnoName = [...'onnøzelaer'].map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join('');
  const foot = document.createElement('footer');
  foot.className = 'sm-foot pc-foot';
  foot.innerHTML = `
    <div class="sm-foot-left">
      <span class="sm-sig" tabindex="0" aria-label="yet another onnøzelaer concoction">
        <span class="sm-sig-mark"></span>
        <span class="sm-sig-label" aria-hidden="true">
          <span class="sm-sig-pre">yet another...</span>
          <span class="sm-sig-main">${onnoName}</span>
          <span class="sm-sig-post">concoction.</span>
        </span>
      </span>
      <div class="bar sm-foot-meta">
        <span class="sm-ai-note" aria-label="Copyleft 2026, GPL-3.0"><svg class="sm-cl" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.3"/><path d="M6.4 5.7a3.1 3.1 0 1 1 0 4.6"/></svg>2026 · GPL-3.0</span>
        <span class="sl">/</span>
        <a class="w sm-attr" href="${new URL('credits/', home).href}">Attributions</a>
      </div>
    </div>
    <div class="bar sm-foot-meta sm-foot-motion"><button class="w sm-attr" type="button" data-access>Reduced UI Motion</button></div>`;
  accessToggle(/** @type {HTMLButtonElement} */ (foot.querySelector('[data-access]')));
  // The maker's mark comes from the menu page itself, as on the dial.
  fetch(home).then(r => r.text()).then(html => {
    const mark = new DOMParser().parseFromString(html, 'text/html').querySelector('.credit .onno');
    if (mark) foot.querySelector('.sm-sig-mark')?.append(document.importNode(mark, true));
  }).catch(() => {});

  // The dial's cloud rises from the foot, as on the menu (Tom, 2026-11-30).
  // The shader is read from shared/menu/dial.js, so the two stay one; the glow stays where WebGL2 is missing.
  if (cloud) (async () => {
    try {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const [src, glk] = await Promise.all([
        fetch(new URL('./menu/dial.js', import.meta.url)).then(r => r.text()),
        import(new URL('./gl.js', import.meta.url).href),
      ]);
      const fs = /const FOOT_MESH_FS = `([\s\S]*?)`;/.exec(src)?.[1];
      if (!fs) return;
      const canvas = Object.assign(document.createElement('canvas'), { className: 'pc-cloud' });
      canvas.setAttribute('aria-hidden', 'true');
      const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
      if (!gl) return;
      foot.prepend(canvas);
      const P = (await glk.linked(gl, { mesh: glk.program(gl, glk.TRI_VS, fs) }, { limit: 500, wait: () => new Promise(r => setTimeout(r, 16)) })).mesh;
      const vao = gl.createVertexArray();
      // The field runs on for this long after the last pointer move; at rest it draws nothing.
      const TAIL = 2600, SCALE = 0.4;
      const ptr = { x: 0.5, y: 0.2 }, want = { x: 0.5, y: 0.2 };
      let time = Math.random() * 40, stir = 0, until = 0, last = 0, running = false;
      const paint = () => {
        const r = canvas.getBoundingClientRect();
        const w = Math.max(2, Math.round(r.width * SCALE)), h = Math.max(2, Math.round(r.height * SCALE));
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        gl.viewport(0, 0, w, h);
        gl.useProgram(P.p);
        gl.uniform2f(P.u.uRes, w, h);
        gl.uniform2f(P.u.uPtr, ptr.x, ptr.y);
        gl.uniform3f(P.u.uDial, 0, 0, 0);
        gl.uniform4f(P.u.uBox, r.left, r.top, r.width || 1, r.height || 1);
        gl.uniform1f(P.u.uTime, time);
        gl.uniform1f(P.u.uStir, stir);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        glk.tri(gl, null, vao);
      };
      const step = (/** @type {number} */ now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const awake = now < until;
        stir += ((awake ? 1 : 0) - stir) * (1 - Math.exp(-dt * 2.2));
        time += dt * (0.25 + 0.75 * stir);
        ptr.x += (want.x - ptr.x) * (1 - Math.exp(-dt * 4));
        ptr.y += (want.y - ptr.y) * (1 - Math.exp(-dt * 4));
        paint();
        if ((awake || stir > 0.01) && !document.hidden) requestAnimationFrame(step);
        else running = false;
      };
      const wake = () => {
        until = performance.now() + TAIL;
        if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); }
      };
      foot.addEventListener('pointermove', e => {
        const r = canvas.getBoundingClientRect();
        if (!r.width || !r.height) return;
        want.x = (e.clientX - r.left) / r.width;
        want.y = 1 - (e.clientY - r.top) / r.height;
        wake();
      }, { passive: true });
      canvas.classList.add('on');
      foot.classList.add('pc-has-cloud');
      paint();
      wake();
    } catch { /* The footer keeps its glow. */ }
  })();
  return foot;
}
