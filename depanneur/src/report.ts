// ?report: shows the GPU's faults on the page, for a phone without a console.
// main.ts imports this file first: the hooks must stand before three.js starts.

interface Failed { label: string; kb: number; ms: number; scope: string; text: string }
interface ViewLike { backend: string; renderer: { backend: { compatibilityMode?: boolean }; info: { render: { drawCalls: number; triangles: number }; memory: Record<string, number> } } }

const LIMITS = ['maxTextureDimension2D', 'maxSampledTexturesPerShaderStage', 'maxSamplersPerShaderStage', 'maxUniformBuffersPerShaderStage', 'maxInterStageShaderVariables', 'maxColorAttachments', 'maxColorAttachmentBytesPerSample', 'maxBufferSize'] as const;
const SCOPES = ['validation', 'internal', 'out-of-memory'] as const;

function report() {
  const began = performance.now(), secs = () => ((performance.now() - began) / 1000).toFixed(1);
  const lines: string[] = [], failed: Failed[] = [], sizes = new WeakMap<object, number>();
  let made = 0, settled = 0, slowest = 0, device: GPUDevice | null = null, shaders = 0;
  const note = (kind: string, text: string) => { if (lines.length < 60) lines.push(`${secs()}s ${kind}: ${text.slice(0, 700)}`); };

  for (const kind of ['error', 'warn'] as const) {
    const old = console[kind].bind(console);
    console[kind] = (...all: unknown[]) => {
      note(kind, all.map(a => a instanceof Error ? `${a.message} ${a.stack ?? ''}` : String(a)).join(' '));
      old(...all);
    };
  }
  addEventListener('error', e => {
    const from = e.target as HTMLImageElement | HTMLScriptElement | null;
    note('page', e.message || `did not load ${from?.src ?? ''}`);
  }, true);
  addEventListener('unhandledrejection', e => note('promise', String(e.reason?.stack ?? e.reason)));

  if (typeof GPUDevice !== 'undefined') {
    const ask = GPUAdapter.prototype.requestDevice;
    GPUAdapter.prototype.requestDevice = async function (this: GPUAdapter, d?: GPUDeviceDescriptor) {
      const got = device = await ask.call(this, d);
      void got.lost.then(l => note('device lost', `${l.reason} ${l.message}`));
      got.addEventListener('uncapturederror', e => note('gpu', e.error.message));
      return got;
    };
    const shader = GPUDevice.prototype.createShaderModule;
    GPUDevice.prototype.createShaderModule = function (this: GPUDevice, d: GPUShaderModuleDescriptor) {
      const m = shader.call(this, d);
      shaders++;
      sizes.set(m, d.code.length);
      return m;
    };
    const pipeline = GPUDevice.prototype.createRenderPipeline;
    GPUDevice.prototype.createRenderPipeline = function (this: GPUDevice, d: GPURenderPipelineDescriptor) {
      const at = performance.now(), label = d.label ?? '', kb = Math.round((d.fragment ? sizes.get(d.fragment.module) ?? 0 : 0) / 1000);
      made++;
      // three.js reads validation errors only: Safari can give the other two.
      for (const s of SCOPES) this.pushErrorScope(s);
      const p = pipeline.call(this, d);
      const ends = [...SCOPES].reverse().map(async scope => {
        const err = await this.popErrorScope();
        if (err) failed.push({ label, kb, ms: Math.round(performance.now() - at), scope, text: err.message });
      });
      void Promise.allSettled(ends).then(() => { settled++; slowest = Math.max(slowest, performance.now() - at); });
      return p;
    };
  }

  const text = () => {
    const view = (window as unknown as { __dep?: { view: ViewLike } }).__dep?.view, info = view?.renderer.info;
    const glCanvas = view?.backend === 'webgl2' ? (view.renderer.backend as { gl?: WebGL2RenderingContext }).gl : null;
    return [
      `Dépanneur report, ${secs()} s`,
      navigator.userAgent,
      `screen ${innerWidth} x ${innerHeight} at ${devicePixelRatio}, https ${isSecureContext}, WebGPU ${'gpu' in navigator}`,
      `backend ${view?.backend ?? 'not started'}, compatibility ${view?.renderer.backend.compatibilityMode ?? '-'}`,
      info ? `draws ${info.render.drawCalls}, triangles ${info.render.triangles}, memory ${Math.round((info.memory.total ?? 0) / 1e6)} MB` : 'no frame yet',
      `shaders ${shaders}, pipelines ${made}, settled ${settled}, failed ${failed.length}, slowest ${Math.round(slowest)} ms`,
      device ? `limits ${LIMITS.map(k => `${k} ${device!.limits[k]}`).join(', ')}` : '',
      device ? `features ${[...device.features].join(', ')}` : '',
      glCanvas ? `webgl error ${glCanvas.getError()}, lost ${glCanvas.isContextLost()}` : '',
      '', `FAILED PIPELINES ${failed.length}`,
      ...failed.slice(0, 40).map(f => `${f.label} | ${f.kb} KB | ${f.ms} ms | ${f.scope} | ${f.text.slice(0, 400)}`),
      '', `MESSAGES ${lines.length}`, ...lines,
    ].filter((l, i, all) => l || all[i - 1]).join('\n');
  };

  const box = document.createElement('div'), out = document.createElement('pre'), copy = document.createElement('button');
  box.style.cssText = 'position:fixed;inset:auto 0 0 0;height:42vh;z-index:2147483647;background:#000d;color:#fff;display:flex;flex-direction:column;padding:8px;gap:8px';
  out.style.cssText = 'flex:1;margin:0;overflow:auto;font:11px/1.4 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text;-webkit-user-select:text';
  copy.style.cssText = 'min-height:44px;font:600 16px system-ui;background:#fff;color:#000;border:0';
  copy.textContent = 'Copy report';
  copy.onclick = () => {
    out.textContent = text();
    navigator.clipboard.writeText(out.textContent).then(() => { copy.textContent = 'Copied'; }, () => {
      // Without the clipboard, the text stands selected for a manual copy.
      getSelection()?.selectAllChildren(out);
      copy.textContent = 'Selected: copy by hand';
    });
  };
  // The toy behind the box must not take these presses.
  for (const type of ['pointerdown', 'pointermove', 'wheel', 'keydown'] as const) box.addEventListener(type, e => e.stopPropagation());
  box.append(copy, out);
  document.body.append(box);
  // A refresh drops a selection: leave the text alone while one stands.
  setInterval(() => { if (getSelection()?.isCollapsed !== false) out.textContent = text(); }, 1000);
}

if (new URLSearchParams(location.search).has('report')) report();
