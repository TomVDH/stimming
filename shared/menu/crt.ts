// The TV: a toy's still in a round CRT, then its loop, with standby static.
// The Signal Dial and the series pages use it.
// Moved out of dial.ts unchanged (Tom, 2026-12-13, bean stimming-tvmd).
import { TRI_VS, program, linked, tri, target, free, bind, onContextLoss } from '../gl.js';

// A frame clock: a task returns false when it has nothing left to draw.
export interface CRTClock {
    add(fn: (now: number, dt: number) => boolean): void;
    remove(fn: (now: number, dt: number) => boolean): void;
}
export interface CRTOptions {
    // The canvas class; the host page positions the canvas.
    className?: string;
    // The dial's notch: a dark wedge toward the hand. Off on a page with no hand.
    notch?: boolean;
    // round: the dial's tube, a soft circle. soft: no round mask; the page masks the canvas.
    shape?: 'round' | 'soft';
}
export type CRT = NonNullable<Awaited<ReturnType<typeof makeCRT>>>;

// A clock at the menu's frame rate, for a page with no clock of its own.
export function frameClock(fps: number = 30): CRTClock {
    const tasks: Set<(now: number, dt: number) => boolean> = new Set();
    let raf = 0, last = 0;
    const tick = (now: number) => {
        raf = 0;
        if (document.hidden || !tasks.size) { last = 0; return; }
        if (last && now - last < 1000 / fps - 2) { raf = requestAnimationFrame(tick); return; }
        const dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / fps;
        last = now;
        for (const fn of [...tasks]) if (!fn(now, dt)) tasks.delete(fn);
        if (tasks.size && !document.hidden) raf = requestAnimationFrame(tick); else last = 0;
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden && tasks.size && !raf) raf = requestAnimationFrame(tick); });
    return {
        add(fn) { tasks.add(fn); if (!raf && !document.hidden) raf = requestAnimationFrame(tick); },
        remove(fn) { tasks.delete(fn); if (!tasks.size) { cancelAnimationFrame(raf); raf = 0; last = 0; } },
    };
}

/* ---------- Unblurred, circularly masked premultiplied-alpha WebGL2 CRT ---------- */
const LEVEL = 0.36;
const POWER = 0.46;
const CHANGE = 0.38;
const GLOW = [0.09, 0.07, 0.05];
const CRT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uA, uB;
uniform vec2 uRes, uImgA, uImgB, uSpot;
uniform float uPx, uMix, uKick, uPower, uTime, uHasA, uHasB, uLevel, uDim, uSpotRad, uRound;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
uint pcg(uint v) { uint t = v * 747796405u + 2891336453u; uint w = ((t >> ((t >> 28u) + 4u)) ^ t) * 277803737u; return (w >> 22u) ^ w; }
float rnd(vec2 p, float f) { uvec2 u = uvec2(ivec2(p)); return float(pcg(u.x + pcg(u.y + pcg(uint(f))))) / 4294967295.0; }
float vn(vec2 x, float f) {
  vec2 i = floor(x), u = fract(x);
  u = u * u * (3.0 - 2.0 * u);
  return mix(mix(rnd(i, f), rnd(i + vec2(1.0, 0.0), f), u.x), mix(rnd(i + vec2(0.0, 1.0), f), rnd(i + vec2(1.0, 1.0), f), u.x), u.y);
}
vec2 spotUv(vec2 localP, vec2 img, float zoom) {
  float ia = img.x / max(1.0, img.y);
  vec2 p = localP * 0.58;
  if (ia > 1.0) p.x /= ia;
  else p.y *= ia;
  return clamp(p * zoom + 0.5, 0.002, 0.998);
}
vec3 pic(sampler2D t, vec2 localP, vec2 img, vec2 ca, float zoom) {
  vec2 s = spotUv(localP, img, zoom);
  vec3 c = vec3(textureLod(t, s + ca, 0.0).r, textureLod(t, s, 0.0).g, textureLod(t, s - ca, 0.0).b);
  c = pow(max(c, 0.0), vec3(2.35));
  return max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.62), 0.0);
}

void main() {
  vec2 uvTop = vec2(vUv.x, 1.0 - vUv.y);
  vec2 dPx = (uvTop - uSpot) * uRes;
  vec2 p = dPx / max(1.0, uSpotRad);
  float r = length(p);
  if (uRound > 0.5 && r > 1.38) { o = vec4(0.0); return; }

  vec2 pc = p * (1.0 + 0.085 * r * r);
  float g = uMix, k = uKick;

  float rowPx = max(3.0, floor(3.0 * uPx + 0.5));
  float row = floor(gl_FragCoord.y / rowPx);
  float slip = (hash(vec2(row, floor(uTime * 24.0))) - 0.5) * 0.0014;
  float away = (pc.y * 0.5 + 0.5) - fract(uTime * 0.085) * 1.3 + 0.15;
  float band = exp(-away * away / 0.0018);
  slip += band * (0.006 + 0.0025 * sin(uTime * 37.0 + row * 1.9));
  slip += k * 0.026 * (hash(vec2(floor(row / 3.0), floor(uTime * 30.0) + 5.0)) - 0.5);
  pc.x += slip;

  vec2 open = vec2(max(0.004, smoothstep(0.0, 0.35, uPower)), max(0.004, smoothstep(0.24, 0.85, uPower)));
  vec2 pr = pc / open;
  float lit = 1.0 - smoothstep(1.08, 1.52, length(pr));
  // A soft tube fills its canvas once it is on.
  lit = mix(max(lit, step(0.999, uPower)), lit, uRound);

  vec2 ca = pr * (0.0014 + 0.0045 * k);
  float zoomB = 1.0 - 0.05 * (1.0 - g);

  vec3 light = mix(pic(uA, pr, uImgA, ca, 1.0) * uHasA, pic(uB, pr, uImgB, ca, zoomB) * uHasB, g);
  light *= uLevel * uDim;

  float m = floor(mod(gl_FragCoord.x / max(1.0, floor(uPx + 0.5)), 3.0));
  vec3 stripe = vec3(m == 0.0, m == 1.0, m == 2.0) * 0.82 + 0.28;
  vec3 grille = mix(vec3(1.0), stripe / 0.553, 0.36);
  float lum = clamp(dot(light, vec3(0.3, 0.6, 0.1)), 0.0, 1.0);
  float sy = fract(gl_FragCoord.y / rowPx) - 0.5;
  float sw = mix(0.26, 0.54, sqrt(lum));
  light *= grille * mix(1.0, exp(-sy * sy / (sw * sw)) * 1.48, 0.68);

  for (int i = 0; i < 5; i++) {
    vec2 at = vec2(hash(vec2(float(i), 3.0)), hash(vec2(float(i), 7.0))) * 1.2 - 0.6;
    float brad = 0.009 + 0.012 * hash(vec2(float(i), 9.0));
    light *= 1.0 - 0.45 * smoothstep(brad, brad * 0.35, length(p - at));
  }

  vec3 c = vec3(0.009, 0.0095, 0.013) * grille;
  float roll = exp(-pow((fract(pc.y * 0.5 + 0.5 + uTime * 0.07) - 0.5) * 9.0, 2.0)) * 0.045;
  c += light * (1.0 + roll + band * 0.22) * lit;

  float field = floor(uTime * 24.0);
  vec2 gp = mat2(0.89, 0.45, -0.45, 0.89) * gl_FragCoord.xy / uPx;
  float n = mix(rnd(gl_FragCoord.xy, field), vn(gp / 1.6, field + 7.0), 0.4) - 0.5;
  float lump = vn(p * 2.4 + vec2(uTime * 0.05, -uTime * 0.03), 3.0);
  float heavy = (0.58 + 0.62 * lump) * (1.0 + 0.35 * r * r);
  float idleSnow = mix(0.026, 0.008, clamp(uDim, 0.0, 1.0));
  c *= 1.0 + n * 0.40 * heavy * lit;
  c += n * (idleSnow * heavy + 0.14 * k) * lit;
  c += step(0.99993, rnd(floor(gl_FragCoord.xy / (2.0 * uPx)), field + 3.0)) * 0.42 * lit;

  c *= (1.0 - 0.30 * smoothstep(0.18, 0.92, r * r)) * (1.0 + 0.01 * sin(uTime * 113.0)) * (1.0 + 0.22 * k);
  c = pow(max(c, 0.0), vec3(1.0 / 2.2));
  o = vec4(c, 1.0);
}`;
const AFTER_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uNow, uWas;
uniform vec3 uKeep;
void main() {
  vec4 now = texture(uNow, vUv), was = texture(uWas, vUv);
  o = vec4(max(now.rgb, was.rgb * uKeep), 1.0);
}`;
const COMP_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uTex;
uniform vec2 uRes, uSpot;
uniform float uSpotRad, uAim, uUseAim, uEllipX, uRound;

void main() {
  vec3 tube = texture(uTex, vUv).rgb;
  vec2 uvTop = vec2(vUv.x, 1.0 - vUv.y);
  vec2 px = (uvTop - uSpot) * uRes;
  vec2 scaled = vec2(px.x / max(0.5, uEllipX), px.y);
  float r = length(scaled) / max(1.0, uSpotRad);
  // A soft tube has no circle; its canvas edges fade instead.
  vec2 edge = smoothstep(vec2(0.0), vec2(0.18), min(vUv, 1.0 - vUv));
  float a = mix(edge.x * edge.y, pow(1.0 - smoothstep(0.24, 1.0, r), 1.38), uRound);

  if (uUseAim > 0.001) {
    float off = atan(px.x, -px.y) - uAim;
    off = abs(atan(sin(off), cos(off)));
    a *= 1.0 - 0.68 * uUseAim * (1.0 - smoothstep(0.08, 0.52, off)) * smoothstep(0.28, 0.86, r);
  }
  o = vec4(tube * a, a * 0.92);
}`;

export async function makeCRT(host: HTMLElement, clock: CRTClock, { className = 'sm-crt', notch = true, shape = 'round' }: CRTOptions = {}) {
    const canvas = Object.assign(document.createElement('canvas'), { className });
    canvas.setAttribute('aria-hidden', 'true');
    const context = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!context)
        return null;
    const gl: WebGL2RenderingContext = context;
    host.append(canvas);
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const tick = () => new Promise(r => setTimeout(r, 16));
    const MAX_BUF = 960, STILL_CACHE_MAX = 18, VID_DWELL_MS = 180;
     let P: ReturnType<typeof program>, A: ReturnType<typeof program>, C: ReturnType<typeof program>, vao: WebGLVertexArrayObject | null, pics: (WebGLTexture | null)[];
     let glow: ReturnType<typeof target>[] = [];
    let has = [0, 0], imgSz = [[512, 512], [512, 512]];
     const stillCache: Map<string, HTMLImageElement> = new Map();
    const vid = document.createElement('video');
    vid.muted = true;
    vid.loop = true;
    vid.playsInline = true;
    vid.preload = 'auto';
    let vidActive = false, vidTimer = 0, lastVidTime = -1;
    let src = '', drawn = 0, moved = 0, time = 0, mix = 0, power = 1, powerTo = 1, dim = 0, dimTo = 0;
    let spotCx = 0, spotCy = 0, spotRad = 420, boxSide = 860;
    let aimNow = 0, aimTo = 0, aimBlend = 0, aimBlendTo = 0, paused = false, sleeping = false, fresh = true, gone = false;
    const ease = (t: number) => 1 - Math.pow(1 - t, 4);
    async function build() {
        const progs = await linked(gl, { crt: program(gl, TRI_VS, CRT_FS), after: program(gl, TRI_VS, AFTER_FS), comp: program(gl, TRI_VS, COMP_FS) }, { limit: 600, wait: tick });
        P = progs.crt;
        A = progs.after;
        C = progs.comp;
        glow = [];
        vao = gl.createVertexArray();
        const blank = () => {
            const t = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, t);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
            return t;
        };
        pics = [blank(), blank()];
        has = [0, 0];
    }
    await build();
    const dropVideo = () => {
        clearTimeout(vidTimer);
        vidTimer = 0;
        if (vidActive || vid.getAttribute('src')) {
            vidActive = false;
            lastVidTime = -1;
            vid.pause();
            vid.removeAttribute('src');
            vid.load();
        }
    };
    const settle = () => { pics.reverse(); imgSz.reverse(); has = [1, 0]; mix = 0; };
    
    function cacheStill(url: string, im: HTMLImageElement) {
        stillCache.delete(url);
        stillCache.set(url, im);
        if (stillCache.size > STILL_CACHE_MAX) {
            const oldest = stillCache.keys().next().value;
            if (oldest)
                stillCache.delete(oldest);
        }
    }
    
    // A still that fails to load is asked for once only.
    const missingStills: Set<string> = new Set();
    function preloadStill(url: string) {
        if (stillCache.has(url) || missingStills.has(url))
            return;
        const im = new Image();
        im.decoding = 'async';
        im.onload = () => cacheStill(url, im);
        im.onerror = () => missingStills.add(url);
        im.src = url;
    }
    // Loop videos held in memory as blob URLs, keyed by file URL.
     const loopCache: Map<string, string> = new Map();
     const loopWant: Set<string> = new Set();
    
    function preloadLoop(url: string) {
        if (loopCache.has(url) || loopWant.has(url))
            return;
        loopWant.add(url);
        fetch(url, { priority: 'low' })
            .then(r => (r.ok ? r.blob() : null))
            .then(b => {
            if (!b)
                return;
            loopCache.set(url, URL.createObjectURL(b));
            if (loopCache.size <= STILL_CACHE_MAX)
                return;
            const [oldUrl, oldBlob] = loopCache.entries().next().value || [];
            // Never free the blob that the video plays now.
            if (!oldUrl || !oldBlob || vid.getAttribute('src') === oldBlob)
                return;
            loopCache.delete(oldUrl);
            URL.revokeObjectURL(oldBlob);
        })
            .catch(() => { })
            .finally(() => loopWant.delete(url));
    }
    function applyBox() {
        boxSide = Math.max(64, Math.ceil(spotRad * 2.04));
        canvas.style.left = `${Math.round(spotCx - boxSide * 0.5)}px`;
        canvas.style.top = `${Math.round(spotCy - boxSide * 0.5)}px`;
        canvas.style.width = `${boxSide}px`;
        canvas.style.height = `${boxSide}px`;
    }
    function draw() {
        if (gone || !P)
            return;
        const dpr = Math.min(devicePixelRatio || 1, 1.25);
        const w = Math.max(2, Math.min(MAX_BUF, Math.round(boxSide * dpr)));
        const h = w;
        const px = w / Math.max(1, boxSide);
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
        }
        const standbyQuiet = dim < 0.002 && has[1] === 0 && power === powerTo && (performance.now() - moved > 450);
        const needGlow = standbyQuiet ? 1 : 3;
        if (!glow.length || glow[0].w !== w || glow[0].h !== h || (!standbyQuiet && glow.length < 3)) {
            glow.forEach(t => free(gl, t));
            glow = Array.from({ length: Math.max(needGlow, 3) }, () => target(gl, w, h, { format: gl.RGBA8 }));
            fresh = true;
        }
        const kick = has[1] ? Math.pow(Math.max(0, 1 - mix / 0.36), 2) : 0;
        const radPx = spotRad * px;
        gl.useProgram(P.p);
        [[pics[0], P.u.uA], [pics[1], P.u.uB]].forEach(([t, u], i) => {
            gl.activeTexture(gl.TEXTURE0 + i);
            gl.bindTexture(gl.TEXTURE_2D, t);
            gl.uniform1i(u, i);
        });
        gl.uniform1f(P.u.uPx, px);
        gl.uniform2f(P.u.uRes, w, h);
        gl.uniform2f(P.u.uImgA, imgSz[0][0], imgSz[0][1]);
        gl.uniform2f(P.u.uImgB, imgSz[1][0], imgSz[1][1]);
        gl.uniform2f(P.u.uSpot, 0.5, 0.5);
        gl.uniform1f(P.u.uSpotRad, radPx);
        gl.uniform1f(P.u.uPower, 1 - Math.pow(1 - power, 3));
        gl.uniform1f(P.u.uMix, ease(mix));
        gl.uniform1f(P.u.uKick, kick);
        gl.uniform1f(P.u.uTime, time);
        gl.uniform1f(P.u.uHasA, has[0]);
        gl.uniform1f(P.u.uHasB, has[1]);
        gl.uniform1f(P.u.uLevel, LEVEL);
        gl.uniform1f(P.u.uDim, dim);
        gl.uniform1f(P.u.uRound, shape === 'round' ? 1 : 0);
        const now = performance.now(), gap = Math.min((now - drawn) / 1000, 0.1);
        gl.bindFramebuffer(gl.FRAMEBUFFER, glow[0].fb);
        tri(gl, glow[0], vao);
        let srcTarget = glow[0];
        if (!standbyQuiet) {
            const off = fresh || still.matches;
            gl.useProgram(A.p);
            bind(gl, A, 'uNow', 0, glow[0]);
            bind(gl, A, 'uWas', 1, glow[1]);
            gl.uniform3f(A.u.uKeep, ...( GLOW.map(t => (off ? 0 : Math.exp(-gap / t))) as [
                number,
                number,
                number
            ]));
            tri(gl, glow[2], vao);
            srcTarget = glow[2];
        }
        gl.useProgram(C.p);
        bind(gl, C, 'uTex', 0, srcTarget);
        gl.uniform2f(C.u.uRes, w, h);
        gl.uniform2f(C.u.uSpot, 0.5, 0.5);
        gl.uniform1f(C.u.uSpotRad, radPx);
        gl.uniform1f(C.u.uAim, aimNow);
        gl.uniform1f(C.u.uUseAim, aimBlend);
        gl.uniform1f(C.u.uEllipX, 1);
        gl.uniform1f(C.u.uRound, shape === 'round' ? 1 : 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.bindVertexArray(vao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!standbyQuiet)
            [glow[1], glow[2]] = [glow[2], glow[1]];
        fresh = false;
        drawn = now;
    }
    
    function step(now: number, dt: number) {
        if (document.hidden || paused || gone || sleeping)
            return false;
        const rolling = has[1] === 1;
        if (rolling)
            mix = Math.min(1, mix + dt / CHANGE);
        const opening = power !== powerTo;
        if (opening)
            power = Math.min(powerTo, power + dt / POWER);
        const dimming = Math.abs(dimTo - dim) > 0.004;
        if (dimming)
            dim += (dimTo - dim) * Math.min(1, dt * 4.2);
        else
            dim = dimTo;
        const blendingAim = Math.abs(aimBlendTo - aimBlend) > 0.004;
        if (blendingAim)
            aimBlend += (aimBlendTo - aimBlend) * Math.min(1, dt * 5.0);
        else
            aimBlend = aimBlendTo;
        const dAim = Math.atan2(Math.sin(aimTo - aimNow), Math.cos(aimTo - aimNow));
        const aiming = Math.abs(dAim) > 0.004;
        if (aiming)
            aimNow += dAim * Math.min(1, dt * 12);
        else
            aimNow = aimTo;
        if (!still.matches)
            time += dt;
        const playing = vidActive && vid.readyState >= 2 && !vid.paused;
        if (playing && vid.currentTime !== lastVidTime) {
            lastVidTime = vid.currentTime;
            const slot = has[1] ? 1 : 0;
            imgSz[slot] = [vid.videoWidth || 512, vid.videoHeight || 512];
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, pics[slot]);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vid);
        }
        if (rolling || opening || dimming || blendingAim || aiming || playing)
            moved = now;
        const fading = !still.matches && now - moved < 350;
        if (rolling || opening || dimming || blendingAim || aiming || playing || fading || now - drawn > 48)
            draw();
        if (rolling && mix >= 1)
            settle();
        return !still.matches || rolling || opening || dimming || blendingAim || aiming;
    }
    const wake = () => { if (!gone && !paused && !sleeping && !document.hidden)
        clock.add(step); };
    
    function commitImage(im: HTMLImageElement, url: string, loopUrl: string | null) {
        if (url !== src || gone)
            return;
        if (has[1] && ease(mix) > 0.5)
            settle();
        imgSz[1] = [im.naturalWidth || 512, im.naturalHeight || 512];
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, pics[1]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        if (!has[0] && !has[1]) {
            power = still.matches ? 1 : 0;
            powerTo = 1;
        }
        has[1] = 1;
        mix = 0;
        if (still.matches) {
            mix = 1;
            dim = dimTo;
            aimBlend = aimBlendTo;
            draw();
            settle();
            return;
        }
        wake();
        if (loopUrl && dimTo > 0.5 && !paused && !sleeping) {
            vidTimer = window.setTimeout(() => {
                if (url !== src || gone || dimTo < 0.5 || paused || sleeping)
                    return;
                vidActive = false;
                lastVidTime = -1;
                vid.onloadeddata = () => {
                    if (url !== src || gone || dimTo < 0.5 || paused || sleeping)
                        return;
                    vidActive = true;
                    vid.play().catch(() => { });
                    wake();
                };
                vid.src = loopCache.get(loopUrl) || loopUrl;
                vid.load();
            }, VID_DWELL_MS);
        }
    }
    
    function show(url: string, loopUrl: string | null) {
        if (url === src && dimTo > 0.5)
            return;
        src = url;
        dimTo = 1;
        aimBlendTo = notch ? 1 : 0;
        sleeping = false;
        dropVideo();
        if (missingStills.has(url)) {
            setStandby(true);
            return;
        }
        const cached = stillCache.get(url);
        if (cached && cached.complete && cached.naturalWidth > 0) {
            cacheStill(url, cached);
            commitImage(cached, url, loopUrl);
            return;
        }
        const im = new Image();
        im.decoding = 'async';
        im.onload = () => { cacheStill(url, im); commitImage(im, url, loopUrl); };
        // A toy with no still shows standby grain, not the last picture.
        im.onerror = () => { missingStills.add(url); if (url === src) setStandby(true); };
        im.src = url;
    }
    
    function setStandby(on: boolean, snap: boolean = false) {
        dimTo = on ? 0 : 1;
        aimBlendTo = on || !notch ? 0 : 1;
        if (on) {
            dropVideo();
            src = '';
        }
        if (snap || still.matches) {
            dim = dimTo;
            aimBlend = aimBlendTo;
            draw();
        }
        wake();
    }
    
    function setPaused(on: boolean) {
        paused = on;
        if (paused) {
            if (vidActive)
                vid.pause();
            clearTimeout(vidTimer);
            clock.remove(step);
        }
        else {
            if (vidActive && dimTo > 0.5)
                vid.play().catch(() => { });
            wake();
        }
    }
    
    function setSleeping(on: boolean) {
        if (sleeping === on)
            return;
        sleeping = on;
        if (sleeping) {
            dropVideo();
            clock.remove(step);
        }
        else
            wake();
    }
    
    function setSpot(cx: number, cy: number, rad: number) {
        if (Math.abs(cx - spotCx) < 0.5 && Math.abs(cy - spotCy) < 0.5 && Math.abs(rad - spotRad) < 0.5)
            return;
        spotCx = cx;
        spotCy = cy;
        spotRad = rad;
        applyBox();
        fresh = true;
        draw();
        wake();
    }
    
    function aim(deg: number, snap: boolean = false) {
        aimTo = deg * Math.PI / 180;
        if (snap || still.matches)
            aimNow = aimTo;
        wake();
    }
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (vidActive)
                vid.pause();
        }
        else if (!paused && !sleeping && vidActive && dimTo > 0.5)
            vid.play().catch(() => { });
    });
    onContextLoss(canvas, {
        lost() { gone = true; clock.remove(step); dropVideo(); },
        async restored() { await build(); gone = false; const a = src; src = ''; if (a)
            show(a, null);
        else
            draw(); },
    });
    applyBox();
    draw();
    if (!still.matches)
        wake();
    return { show, preloadStill, preloadLoop, setStandby, setPaused, setSleeping, setSpot, aim };
}
