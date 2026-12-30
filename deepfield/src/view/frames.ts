// Let input change the next frame before old views accumulate.
const LIMIT = 2;

export function gpuFrames(queue: Pick<GPUQueue, 'onSubmittedWorkDone'>) {
  let pending = 0;
  const done = () => { pending--; };
  return {
    ready: () => pending < LIMIT,
    submitted() {
      pending++;
      queue.onSubmittedWorkDone().then(done, done);
    },
  };
}

// Poll the oldest fence without waiting on the main thread.
export function glFrames(gl: WebGL2RenderingContext) {
  const fences: WebGLSync[] = [];
  return {
    ready() {
      if (fences.length < LIMIT) return true;
      const first = fences[0];
      if (gl.clientWaitSync(first, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
      gl.deleteSync(first);
      fences.shift();
      return true;
    },
    submitted() {
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (fence) fences.push(fence);
    },
  };
}
