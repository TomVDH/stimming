// The two cards share Lens's sheet controls and tile styles.
import { BURSTS, SHOTS, STUDIES } from './burstshots.js';
import { PLUMES } from './plumes.js';
import { baked, clipSeconds, hasClip } from './explosionclips.js';
import { paceOf } from '../shared/explosion-fx.js';

// Each entry is a 320 by 210 frame. Keep the sheet order independent of the groups.
export const GALLERIES = {
  explosion: {
    name: 'Explosion', file: 'bursts.webp', columns: 5, items: SHOTS,
    frames: {
      desert: 19, ocean: 14, underwater: 10, eruption: 10, giant: 28,
      fertilizer: 6.3, bomb: 0.85, oil: 6, gas: 3, fuelair: 4,
      quarry: 4, fireworks: 5, grain: 4.3, rocket: 5, meteor: 4.3,
      asteroid: 10, moon: 13, implosion: 6, paint: 3.5, frozen: 2.1,
      ...Object.fromEntries(Object.entries(BURSTS).map(([id, shot]) => [id, shot.peak])),
      ...Object.fromEntries(Object.entries(STUDIES).map(([id, study]) => [id, study.scene.still])),
    },
    collections: {
      Original: {
        'Nuclear and volcanic': ['desert', 'ocean', 'underwater', 'eruption', 'giant'],
        Industry: ['oil', 'gas', 'fertilizer', 'grain', 'quarry', 'rocket'],
        'Blasts and impacts': ['bomb', 'fuelair', 'meteor', 'asteroid', 'moon'],
        'Special effects': ['implosion', 'frozen', 'paint', 'fireworks'],
      },
      Astra: {
        Studies: Object.keys(STUDIES),
        'Fire and smoke': ['forks', 'fissure', 'blowout', 'fuse', 'spiral', 'bloom'],
        Airbursts: ['ladder', 'cluster', 'cross', 'canopy', 'downburst'],
        'Water and dust': ['geyser', 'curtain', 'skips', 'halo'],
      },
    },
  },
  billows: {
    name: 'Billows', file: 'plumes.webp', columns: 4, items: PLUMES,
    frames: { column: 15.3, twin: 12.8, puffs: 14.4, stack: 12.7, thread: 16, fan: 12, bank: 13.5, train: 9.3, roll: 14.6, churn: 11.8, sweep: 14.8 },
    collections: { Billows: {
      Columns: ['column', 'twin', 'puffs', 'thread', 'churn', 'fan'],
      Drift: ['stack', 'bank', 'train', 'roll', 'sweep'],
    } },
  },
};

// The movie uses wall time. Jump uses the simulation's clock.
function time(kind, clip, playing) {
  if (playing) return 0;
  const t = GALLERIES.explosion.frames[kind];
  return clip ? Math.min(t, clipSeconds(kind) - 1 / 30) : t * (BURSTS[kind] || STUDIES[kind] ? 1 : paceOf(kind));
}

export function pickShot(kind, v, playing) {
  return { goes: v.goes + 1, go: time(kind, baked({ ...v, kind }), playing) };
}

/** Keep browsing separate from the live pick, even across a panel rebuild. */
export function gasGallery(id, load) {
  const { name, items, collections, columns, frames, file } = GALLERIES[id];
  const keys = Object.keys(frames).filter(k => !STUDIES[k]), sheetRows = Math.ceil(keys.length / columns);
  const books = Object.keys(collections), pages = {};
  let expanded = true, book, last;
  return ({ el, word, line, seg, choice, v, set, playing }) => {
    const host = el('section', { className: 'flare-gallery gas-gallery' });
    host.setAttribute('aria-label', `${name} gallery`);
    const rows = [host];
    const study = STUDIES[v.kind];
    if (id === 'explosion' && (hasClip(v.kind) || study)) {
      const modes = (hasClip(v.kind) ? ['Baked', 'Live'] : []).map((label, live) => {
        const b = word(label, baked(v) === !live, () => {
          if (baked(v) === !live) return;
          set({ live: !!live, goes: v.goes + 1, go: time(v.kind, !live, playing()) });
        }, live ? 'Run the simulation and tune its settings.' : 'Loop the recorded preview with the original settings.');
        b.dataset.f = `playback ${label}`;
        return b;
      });
      if (study) modes.push(word('Study ↗', null, () => {
        window.open(`./spikes/spike-explosion.html?kind=${study.kind}`, '_blank', 'noopener');
      }, 'Open the original WebGPU study with its own controls.'));
      rows.unshift(line('Playback', 'Baked plays a clip. Live runs the full shot.', seg(modes)));
    }
    if (last !== v.kind) {
      book = books.find(b => Object.values(collections[b]).some(group => group.includes(v.kind)));
      pages[book] = Object.keys(collections[book]).find(k => collections[book][k].includes(v.kind));
      last = v.kind;
    }
    const count = el('output');
    const update = () => {
      const changed = !(id === 'explosion' && baked(v)) && Object.entries(load(v.kind)).some(([key, value]) => v[key] !== value);
      count.textContent = items[v.kind].label + (changed ? ' *' : '');
      count.title = changed ? 'Custom settings. Pick the tile to restore its settings.' : '';
    };
    const render = () => {
      const focus = document.activeElement?.dataset.f;
      const fold = word(`${name} gallery`, null, () => { expanded = !expanded; render(); }, `Browse ${Object.keys(items).length} presets.`);
      fold.dataset.f = `${id} gallery`;
      fold.setAttribute('aria-expanded', String(expanded));
      fold.append(el('i', { className: 'sg-caret' }));
      host.replaceChildren(el('div', { className: 'flare-head' }, fold, count));
      if (expanded) {
        if (books.length > 1) {
          const tabs = seg(books.map(b => {
            const tab = word(b, b === book, () => { book = b; render(); }, `Browse ${b} shots.`);
            tab.dataset.f = `collection ${b}`;
            return tab;
          }));
          tabs.setAttribute('aria-label', `${name} collection`);
          host.append(tabs);
        }
        const groups = collections[book], page = pages[book] ?? Object.keys(groups)[0];
        const list = Object.keys(groups).map(k => [k, k]);
        host.append(choice(`${name} series`, [{ list }], page, k => { pages[book] = k; render(); }, () => 'Browse without changing the picture.'));
        const grid = el('div', { className: 'flare-grid gas-grid' });
        for (const kind of groups[page]) {
          const { label, tip } = items[kind], index = keys.indexOf(kind);
          const tile = word(label, kind === v.kind, () => {
            const patch = { kind, ...load(kind) };
            if (id === 'explosion') Object.assign(patch, pickShot(kind, v, playing()));
            else patch.take = (v.take ?? 0) + 1;
            set(patch);
          }, tip ?? `Load ${label}.`);
          tile.dataset.f = `gallery ${kind}`;
          const image = el('i', { className: 'flare-image', ariaHidden: 'true' });
          if (STUDIES[kind]) {
            const ids = Object.keys(STUDIES);
            image.style.backgroundImage = "url('astra.webp')";
            image.style.backgroundSize = `${ids.length * 100}% 100%`;
            image.style.backgroundPosition = `${100 * ids.indexOf(kind) / (ids.length - 1)}% 0`;
          } else {
            image.style.backgroundImage = `url('${file}')`;
            image.style.backgroundSize = `${columns * 100}% ${sheetRows * 100}%`;
            image.style.backgroundPosition = `${100 * (index % columns) / (columns - 1)}% ${100 * Math.floor(index / columns) / (sheetRows - 1)}%`;
          }
          image.append(el('span', { className: 'flare-tick', textContent: '✓' }));
          tile.prepend(image);
          grid.append(tile);
        }
        host.append(grid);
      }
      if (focus) host.querySelector(`[data-f="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
    };
    render();
    update();
    return { rows, update };
  };
}
