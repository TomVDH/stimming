// @ts-check
// Sonder's TV channels: eight toy loops, drawn into one texture.
// Each TV in the field picks one channel by its room's seed.
import { CanvasTexture, SRGBColorSpace, LinearMipmapLinearFilter, LinearFilter } from 'three';

/** The programmes: loops from shared/loops, four across, two down. */
const SHOWS = ['jellyfish', 'fireworks', 'lava', 'galaxy', 'pool', 'traffic', 'kaleido', 'fire'];

/**
 * Makes the channels.
 * @param {string} base The folder of the loops.
 */
export function makeTv(base) {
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
  let last = -1, armed = false, want = false;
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
    draw(now = performance.now()) {
      if (now - last < 33) return;
      last = now;
      vids.forEach((v, i) => { if (v.readyState >= 2) g.drawImage(v, (i % 4) * 128, (i >> 2) * 128, 128, 128); });
      texture.needsUpdate = true;
    },
  };
}
