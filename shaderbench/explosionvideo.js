// Let the browser present decoded frames directly. No render loop or GPU scene.
import { GALLERIES, pickShot } from './gasgallery.js';

export function make(canvas, ctx) {
  const video = document.createElement('video');
  video.muted = video.loop = video.playsInline = true;
  video.className = 'explosion-clip';
  video.style.display = 'none';
  canvas.replaceWith(video);
  let kind, goes, source, request, playing = false, shown = false, at = 0;
  let start = 0, count = 0, fps = 0;
  const read = error => ctx.read({ clip: kind, age: video.currentTime, duration: video.duration, fps, error });
  function seek(time) {
    at = time;
    start = 0;
    if (video.readyState >= 1) video.currentTime = Math.max(0, Math.min(time, video.duration - 1 / 30));
  }
  function run() {
    if (!playing || !shown || document.hidden || !source) { video.pause(); return; }
    if (!video.paused) return;
    start = 0;
    video.play().catch(e => { if (e.name !== 'AbortError') read('Press Play'); });
  }
  function release() {
    request?.abort();
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (source) URL.revokeObjectURL(source);
    source = null;
  }
  function unavailable() {
    request?.abort();
    read('Unavailable');
    ctx.fallback({ live: true, ...pickShot(kind, { live: true, goes }, playing) });
  }
  async function open(id) {
    release();
    const { signal } = request = new AbortController();
    kind = id;
    fps = 0;
    read('Loading');
    try {
      // Blob URLs also seek on servers without HTTP range support.
      const res = await fetch(new URL(`./baked/${kind}.mp4`, import.meta.url), { signal });
      if (!res.ok) throw Error(String(res.status));
      const blob = await res.blob();
      if (signal.aborted) return;
      source = URL.createObjectURL(blob);
      video.src = source;
    } catch { if (!signal.aborted) unavailable(); }
  }
  video.onloadedmetadata = () => { seek(at); run(); };
  video.onerror = unavailable;
  video.onseeked = () => read();
  video.ontimeupdate = () => {
    if (!shown || video.paused || video.seeking) return;
    const now = performance.now(), q = video.getVideoPlaybackQuality();
    const n = q.totalVideoFrames - q.droppedVideoFrames;
    if (start && now - start < 950) return;
    if (start) fps = Math.round(1000 * (n - count) / (now - start));
    count = n; start = now;
    read();
  };
  document.addEventListener('visibilitychange', run);
  return {
    canvas: video,
    set(v) {
      if (kind !== v.kind || video.error || request?.signal.aborted) { at = 0; open(v.kind); }
      if (v.goes !== goes) seek(v.go);
      goes = v.goes;
      video.defaultPlaybackRate = video.playbackRate = v.rate;
    },
    show(on) { shown = on; run(); },
    play(on) {
      playing = on;
      run();
      if (!on && video.readyState >= 1) { fps = 0; read(); }
    },
    warm() { seek(GALLERIES.explosion.frames[kind]); },
    step() { seek(video.currentTime + 1 / 30); },
    again() { seek(0); },
    dispose() {
      document.removeEventListener('visibilitychange', run);
      video.onloadedmetadata = video.onerror = video.onseeked = video.ontimeupdate = null;
      release();
    },
  };
}
