import test from 'node:test';
import assert from 'node:assert/strict';
import { makeTv } from '../sonder/tv.js';

test('a paused channel keeps its picture without another upload', t => {
  const videos = [], copied = [];
  const old = globalThis.document;
  t.after(() => { if (old) globalThis.document = old; else delete globalThis.document; });
  globalThis.document = {
    createElement(tag) {
      if (tag === 'canvas') return { getContext: () => ({ fillRect() {}, drawImage(v) { copied.push(v.src); } }) };
      const video = { readyState: 2, frames: 1, addEventListener() {}, getVideoPlaybackQuality() { return { totalVideoFrames: this.frames }; } };
      videos.push(video);
      return video;
    },
  };
  const tv = makeTv('/', ['a', 'b']);
  tv.arm();
  tv.draw(0);
  const version = tv.texture.version;
  tv.draw(100);
  assert.equal(tv.texture.version, version);
  videos[1].frames++;
  tv.draw(150, 100);
  assert.equal(tv.texture.version, version);
  tv.draw(200, 100);
  assert.equal(tv.texture.version, version + 1);
  assert.deepEqual(copied, ['/a.mp4', '/b.mp4', '/b.mp4']);
});
