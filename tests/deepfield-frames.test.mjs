import test from 'node:test';
import assert from 'node:assert/strict';
import { glFrames, gpuFrames } from '../deepfield/src/view/frames.ts';

test('WebGPU admits two frames and recovers on completion or rejection', async () => {
  const jobs = [];
  const frames = gpuFrames({ onSubmittedWorkDone() {
    const job = Promise.withResolvers();
    jobs.push(job);
    return job.promise;
  } });
  frames.submitted();
  assert.equal(frames.ready(), true);
  frames.submitted();
  assert.equal(frames.ready(), false);
  jobs[0].resolve();
  await Promise.resolve();
  assert.equal(frames.ready(), true);
  frames.submitted();
  assert.equal(frames.ready(), false);
  jobs[1].reject(new Error('device lost'));
  await Promise.resolve();
  assert.equal(frames.ready(), true);
  jobs[2].resolve();
});

test('WebGL2 skips busy frames without blocking or leaking old fences', () => {
  let id = 0, status = 'pending';
  const deleted = [];
  const frames = glFrames({
    TIMEOUT_EXPIRED: 'pending',
    fenceSync: () => ++id,
    clientWaitSync(fence, flags, timeout) {
      assert.deepEqual([fence, flags, timeout], [deleted.length + 1, 0, 0]);
      return status;
    },
    deleteSync: fence => deleted.push(fence),
  });
  frames.submitted();
  frames.submitted();
  assert.equal(frames.ready(), false);
  assert.deepEqual(deleted, []);
  status = 'signalled';
  assert.equal(frames.ready(), true);
  frames.submitted();
  status = 'failed';
  assert.equal(frames.ready(), true);
  assert.deepEqual(deleted, [1, 2]);
});
