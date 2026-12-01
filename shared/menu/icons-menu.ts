import type { IconInstance, IconLoop, Point } from './types.js';
// The menu boot: draws each icon module into its tile, then wires the shelf.
// It runs before dial.js, so the dial finds every icon drawn.
import { NS, reduce } from './icons/kit.js';
import { icons } from './icons/all.js';
const toys: Record<string, IconInstance> = {};
// Each icon draws on its own: one throw stops one icon only.
for (const [id, m] of Object.entries(icons)) {
    const svg = document.getElementById(id)?.querySelector<SVGSVGElement>('.obj svg');
    if (!svg)
        continue;
    try {
        if (m.markup)
            svg.innerHTML = m.markup;
        const t = m.draw?.(svg);
        if (t)
            toys[id] = t;
    }
    catch (e) {
        console.error(`menu icon ${id}`, e);
    }
}
// Lab icons: hover or focus plays a loop; touch plays them in view.
const running = new Map<Element, IconLoop | null | undefined>();
function start(t: Element) {
    if (running.has(t))
        return;
    t.classList.add('on');
    running.set(t, reduce ? null : toys[t.id]?.play?.());
}
function stop(t: Element) {
    if (!running.has(t))
        return;
    t.classList.remove('on');
    running.get(t)?.kill();
    running.delete(t);
    toys[t.id]?.rest?.();
}
// Brut style (?style=brut): grey shading, grain, one signal accent per icon.
if (new URLSearchParams(location.search).get('style') === 'brut') {
    const ACCENT = 'oklch(0.7 0.21 35)';
    const accent: Record<string, string> = {
        morpher: '.m-goo[fill="url(#m-goo)"]', pop: '#pop .big .cap path:first-child',
        fidget: 'rect[fill="url(#g-cell)"]', domino: '#domino .run path:last-child',
        pins: '#pins .fit > path:nth-child(3)',
        galaxy: '#galaxy .gx-disk', prism: '#prism path:first-child',
    };
    // Highlights, rims, cut-outs and dark details keep their own paint.
    const keepPaint = (n: Element, v: string) => {
        if (!v || v === 'none' || /#(lit|rim)\b/.test(v) || /var\(--bg\)/.test(n.getAttribute('style') || ''))
            return true;
        const m = v.match(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)/);
        return m && (0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3])) / 255 < 0.3;
    };
    document.querySelectorAll<HTMLAnchorElement>('main > .shelf .toy').forEach(t => {
        const svg = t.querySelector<SVGSVGElement>('.obj svg');
        if (!svg) return;
        const hot = new Set(svg.querySelectorAll(accent[t.id]));
        svg.querySelectorAll<SVGElement>('path, circle, rect, line, ellipse').forEach(n => {
            if (n.closest('clipPath'))
                return;
            const cs = getComputedStyle(n);
            if (hot.has(n)) {
                n.style.fill = ACCENT;
                return;
            }
            if (!keepPaint(n, cs.fill))
                n.style.fill = 'url(#g-gray)';
            if (!keepPaint(n, cs.stroke))
                n.style.stroke = 'oklch(0.72 0.006 275)';
        });
        // One grain filter wraps the whole icon.
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('filter', 'url(#grain)');
        g.append(...[...svg.childNodes].filter(c => c.nodeName !== 'clipPath' && c.nodeName !== 'linearGradient'));
        svg.append(g);
    });
}
// Every icon is framed to its drawing, so its long side fills 110 of 128 like Pin art.
// Icons whose drawing runs past the tile (clipped art) keep their frame.
// Rotated groups inflate getBBox, so an icon can give its frame in data-box.
// Batch getBBox reads before writing viewBox attributes to avoid interleaved layout thrash.
const fitAll = (root: Element | null) => {
    const writes: [SVGSVGElement, string][] = [];
    root?.querySelectorAll<SVGSVGElement>('.toy .obj svg').forEach(svg => {
        const box = svg.dataset.box?.split(' ').map(Number);
        const b = box ? { x: box[0], y: box[1], width: box[2], height: box[3] } : svg.getBBox(), side = Math.max(b.width, b.height);
        if (!side || b.x < -2 || b.y < -2 || b.x + b.width > 130 || b.y + b.height > 130)
            return;
        const size = (side * 128) / 110, cx = b.x + b.width / 2, cy = b.y + b.height / 2;
        writes.push([svg, `${(cx - size / 2).toFixed(2)} ${(cy - size / 2).toFixed(2)} ${size.toFixed(2)} ${size.toFixed(2)}`]);
    });
    for (const [svg, vb] of writes) {
        svg.setAttribute('viewBox', vb);
        svg.style.overflow = 'visible';
    }
};
fitAll(document.querySelector('main'));
// Main icons map the pointer into viewBox units and react to it.
const local = (t: Element, e: MouseEvent): Point => {
    const svg = t.querySelector<SVGSVGElement>('.obj svg')!, r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
    return [v.x + ((e.clientX - r.left) / r.width) * v.width, v.y + ((e.clientY - r.top) / r.height) * v.height];
};
const main = [...document.querySelectorAll<HTMLAnchorElement>('main > .shelf .toy')];
if (!reduce)
    main.forEach(t => {
        let toy = toys[t.id];
        if (!toy)
            return;
        // Icons with a play loop run it while hovered and rest when the pointer leaves.
        if (!toy.enter) {
            const { play, rest } = toy;
            let tl: IconLoop | null | undefined = null;
            toy = { enter() { if (!tl)
                    tl = play?.(); }, move() { }, leave() { tl?.kill(); tl = null; rest?.(); } };
        }
        t.addEventListener('pointerenter', e => toy.enter?.(local(t, e)));
        t.addEventListener('pointermove', e => toy.move?.(local(t, e)));
        t.addEventListener('pointerleave', () => toy.leave?.());
        t.addEventListener('focusin', () => toy.enter?.(null));
        t.addEventListener('focusout', () => toy.leave?.());
    });
const all = [...document.querySelectorAll<HTMLAnchorElement>('.lab .toy')];
if (matchMedia('(hover: hover)').matches) {
    all.forEach(t => {
        t.addEventListener('pointerenter', () => start(t));
        t.addEventListener('pointerleave', () => stop(t));
        t.addEventListener('focusin', () => start(t));
        t.addEventListener('focusout', () => stop(t));
    });
}
else {
    const io = new IntersectionObserver(es => es.forEach(e => (e.isIntersecting ? start(e.target) : stop(e.target))), { threshold: 0.6 });
    all.forEach(t => io.observe(t));
}
