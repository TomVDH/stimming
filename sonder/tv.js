// @ts-check
// Sonder's TV channels: eight toy loops, drawn into one texture.
// Each TV in the field picks one channel by its room's seed.
import { CanvasTexture, SRGBColorSpace, LinearMipmapLinearFilter, LinearFilter } from 'three';

/** Every loop in shared/loops: each visit draws eight of them. */
export const POOL = ['balloons', 'beer', 'benelux', 'bowl', 'broodsnijder', 'bubbles', 'carwash', 'cauldron', 'chamber', 'chladni', 'contour', 'dichroic', 'dijkstra', 'domino', 'eyes', 'fakecash', 'ferro', 'fidget', 'fire', 'fireworks', 'flarestack', 'foghorn', 'foil', 'frietkot', 'fruit', 'galaxy', 'gasgiant', 'glass', 'glowworm', 'harmono', 'icebreach', 'ink', 'jellyfish', 'kaleido', 'kintsugi', 'ladder', 'launch', 'lava', 'leafshadows', 'lichtenberg', 'magnet', 'marble', 'meshball', 'morpher', 'motorway', 'neon', 'nvg', 'observatory', 'oilslick', 'opal', 'peapod', 'pendulum', 'pins', 'planetarium', 'plasma', 'pool', 'pop', 'prism', 'putty', 'railgun', 'rain', 'rosewindow', 'rupert', 'schlieren', 'scope', 'shadyos', 'snow', 'soap', 'sonar', 'sorting', 'spark', 'starchart', 'steelwool', 'subway', 'tablecloth', 'tarpwrap', 'tesseract', 'tornado', 'traffic', 'trails', 'trainride', 'turing', 'tvtree', 'vortex', 'walker', 'washer', 'washline', 'wavemachine', 'whiteout', 'windmap', 'window', 'windtunnel', 'wires'];
/**
 * Eight loops from the pool, four across and two down on the texture.
 * @param {() => number} [rand]
 */
export function pickShows(rand = Math.random) {
  const a = POOL.slice();
  for (let i = 0; i < 8; i++) { const j = i + Math.floor(rand() * (a.length - i)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, 8);
}

/**
 * Makes the channels.
 * @param {string} base The folder of the loops.
 * @param {string[]} [SHOWS] The eight loops.
 */
export function makeTv(base, SHOWS = pickShows()) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  g.fillStyle = '#28385a';
  g.fillRect(0, 0, 512, 256);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  // The loops are muted and never show on the page.
  // They have no source until `arm`, so the first frame never waits for them.
  const vids = SHOWS.map(() => {
    const v = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none' });
    // Each channel starts at its own point in its loop.
    v.addEventListener('loadedmetadata', () => { v.currentTime = Math.random() * (v.duration || 0); }, { once: true });
    return v;
  });
  const frames = vids.map(() => -1);
  let last = -Infinity, armed = false, want = false;
  return {
    texture,
    /** Starts the loads. The page calls it once its first frame is drawn. */
    arm() {
      if (armed) return;
      armed = true;
      vids.forEach((v, i) => { v.preload = 'auto'; v.src = `${base}${SHOWS[i]}.mp4`; });
      if (want) this.play(true);
    },
    /** @param {boolean} on False pauses every channel. */
    play(on) { want = on; if (armed) for (const v of vids) on ? v.play().catch(() => {}) : v.pause(); },
    /** Copies the newest frames into the texture, at most 30 times a second. */
    draw(now = performance.now(), interval = 33) {
      if (!armed || now - last < interval) return;
      last = now;
      let changed = false;
      vids.forEach((v, i) => {
        if (v.readyState < 2) return;
        const frame = v.getVideoPlaybackQuality?.().totalVideoFrames || v.currentTime;
        if (frames[i] === frame) return;
        frames[i] = frame;
        g.drawImage(v, (i % 4) * 128, (i >> 2) * 128, 128, 128);
        changed = true;
      });
      if (changed) texture.needsUpdate = true;
    },
  };
}
