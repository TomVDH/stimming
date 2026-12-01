import type {} from './types.js';

      // At the click, the toy's tile shows a hairline until the next page comes.
      (() => {
        let going: HTMLElement | null = null;
        const clear = () => { going?.remove(); going = null; };
        document.querySelector('main')?.addEventListener('click', e => {
          const obj = (e.target as Element).closest('a.toy')?.querySelector('.obj');
          // A click that opens a new tab leaves this page as it is.
          if (!obj || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          clear();
          going = Object.assign(document.createElement('i'), { className: 'go' });
          obj.append(going);
        });
        // A page that comes back from the history shows no line.
        addEventListener('pageshow', clear);
      })();


      // The menu warms the browser cache for the next page: fetch only, never run.
      (() => {
        const c = navigator.connection;
        if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return;
        const seen = new Set<string>();
        const warm = (url: string) => {
          const u = new URL(url, location.href);
          if (seen.has(u.href)) return null;
          seen.add(u.href);
          return fetch(u, { priority: 'low', credentials: 'same-origin' }).catch(() => null);
        };
        // Every toy page loads the shell; most load three.js.
        const SHELL = ['shared/stim.css', 'shared/intro.css', 'shared/stim.js', 'shared/intro.js', 'toys.json',
          'https://cdn.jsdelivr.net/npm/culori@4.0.1/+esm', 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'];
        const idle = window.requestIdleCallback || (f => setTimeout(f, 1200));
        addEventListener('load', () => idle(() => SHELL.forEach(warm), { timeout: 4000 }));
        // A specifier resolves through the page's importmap, then against the page.
        const resolve = (spec: string, map: Record<string, string>, base: string) => {
          if (map[spec]) return map[spec];
          const pre = Object.keys(map).filter(k => k.endsWith('/') && spec.startsWith(k)).sort((a, b) => b.length - a.length)[0];
          if (pre) return map[pre] + spec.slice(pre.length);
          return /^(\.{0,2}\/|https:)/.test(spec) ? new URL(spec, base).href : null;
        };
        // A hover, focus or touch on a tile warms that toy's page, emblem and modules.
        const aim = async (a: HTMLAnchorElement) => {
          const res = await warm(a.href);
          if (!res || !res.ok) return;
          warm(`shared/emblems/${a.id}.svg`);
          const html = await res.text();
          let map = {};
          try { map = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)?.[1] || '{}').imports || {}; } catch {}
          for (const m of html.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)(['"])([^'"\n]+)\1/g)) {
            const url = resolve(m[2], map, a.href);
            if (url) warm(url);
          }
        };
        const onTile = (e: Event) => { const a = (e.target as Element).closest<HTMLAnchorElement>('a.toy'); if (a) aim(a); };
        const main = document.querySelector('main');
        if (!main) return;
        // A pointer that only crosses a tile warms nothing.
        let dwell: ReturnType<typeof setTimeout> | number = 0;
        main.addEventListener('pointerover', e => { clearTimeout(dwell); dwell = setTimeout(onTile, 90, e); }, { passive: true });
        main.addEventListener('pointerout', () => clearTimeout(dwell), { passive: true });
        main.addEventListener('touchstart', onTile, { passive: true });
        main.addEventListener('focusin', onTile);
      })();

