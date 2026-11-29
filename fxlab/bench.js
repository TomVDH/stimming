// FX lab's bench: one module at a time, on its own test scene.
// The page draws it on a change only. Ported from modlab/.
import { TRI_VS, program, linked, target, bind, tri, free } from '../shared/gl.js';
import { GLOW, bloomChain } from '../shared/glow.js';
import { GRADE } from '../shared/grade.js';
import { OUTPUT } from '../shared/output.js';
import { HOURS, dayAt, photocell } from '../shared/daytime.js';

// Six lamps, each with its own photocell mark, for a staggered switch.
const MARKS = [0.55, 0.6, 0.65, 0.7, 0.75, 0.8];

// Each bench module: its file, and knobs as key, label, low, high, step, default, note.
export const BENCH = {
  daytime: { name: 'Daytime', file: 'daytime.js', knobs: [
    ['hour', 'Hour', 0, 24, 0.01, HOURS.night],
    ['tau', 'Ease (tau)', 0.1, 3, 0.01, 0.6, 'dayClock() eases the hour; press a preset to see it.'],
    ['cell', 'Lamp switch', 0.005, 0.2, 0.001, 0.025, 'photocell() width: how fast each lamp comes on.'],
  ] },
};

const SCENE_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform vec2 uRes;
uniform vec3 uZen, uMid, uBand, uSunD, uMoonD, uKey, uAmb;
uniform float uStars, uSunUp, uMoonUp;
uniform float uLamp[6];
float disc(vec2 p, vec2 c, float r) { return smoothstep(r, r * 0.6, length(p - c)); }
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// The daytime scene: sky, sun, moon, stars, a lit field and six street lamps.
vec3 dayScene(vec2 p, float asp) {
  const float HZ = 0.38;
  vec2 sp = vec2(asp * (0.5 + 0.42 * uSunD.x), HZ + 0.55 * uSunD.y);
  vec2 mp = vec2(asp * (0.5 + 0.42 * uMoonD.x), HZ + 0.55 * uMoonD.y);
  vec3 c;
  if (vUv.y > HZ) {
    float t = (vUv.y - HZ) / (1.0 - HZ);
    c = mix(uBand, uMid, smoothstep(0.0, 0.3, t));
    c = mix(c, uZen, smoothstep(0.25, 1.0, t));
    c += uKey * uSunUp * 0.35 * exp(-length(p - sp) * 6.0);
    // One star in a few cells, a point at the cell's centre.
    vec2 q = vUv * vec2(asp, 1.0) * 90.0, g = floor(q), f = fract(q) - 0.5;
    c += vec3(0.9, 0.95, 1.0) * uStars * step(0.97, h21(g)) * h21(g + 3.1) * exp(-dot(f, f) * 60.0) * 0.6 * t;
    c += uKey * 40.0 * uSunUp * disc(p, sp, 0.022);
    c += vec3(0.75, 0.8, 0.9) * 0.9 * uMoonUp * disc(p, mp, 0.016);
  } else {
    vec3 alb = vec3(0.09, 0.11, 0.07);
    c = alb * (uKey * max(uSunD.y, 0.0) * 3.0 + uAmb * 3.0 + uKey * uMoonUp * max(uMoonD.y, 0.0) * 0.5);
  }
  for (int i = 0; i < 6; i++) {
    float x = 0.15 + 0.14 * float(i);
    vec3 warm = vec3(1.0, 0.6, 0.28);
    c = mix(c, vec3(0.01), smoothstep(0.003, 0.0015, abs(vUv.x - x)) * step(0.1, vUv.y) * step(vUv.y, 0.26));
    c += warm * 6.0 * uLamp[i] * disc(p, vec2(x * asp, 0.265), 0.009);
    if (vUv.y < HZ) c += warm * 0.12 * uLamp[i] * exp(-length((vUv - vec2(x, 0.1)) * vec2(asp * 4.0, 9.0)) * 2.0);
  }
  return c;
}
void main() {
  float asp = uRes.x / uRes.y;
  o = vec4(dayScene(vec2(vUv.x * asp, vUv.y), asp), 1.0);
}`;

// The post chain at module defaults: bloom, grade, film curve.
const FINAL_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uScene, uBloom;
uniform vec2 uRes;
${GLOW}
${GRADE}
${OUTPUT}
void main() {
  vec3 c = texture(uScene, vUv).rgb + texture(uBloom, vUv).rgb * 0.6;
  c = gdGrade(c, vUv, uRes.x / uRes.y, gl_FragCoord.xy, vec3(0.0), 0.5, 0.4, 0.03);
  o = vec4(ouFilm(c, 1.0, gl_FragCoord.xy), 1.0);
}`;

/**
 * Builds the bench on the page's context.
 * @param {WebGL2RenderingContext} gl
 */
export async function bench(gl) {
  const P = await linked(gl, { scene: program(gl, TRI_VS, SCENE_FS), final: program(gl, TRI_VS, FINAL_FS) });
  const bloom = bloomChain(gl), vao = gl.createVertexArray();
  /** @type {ReturnType<typeof target> | null} */
  let sceneT = null;
  return {
    /**
     * Draws one module's scene to the canvas.
     * @param {string} id @param {Record<string, number>} v @param {number} W @param {number} H
     */
    draw(id, v, W, H) {
      if (!sceneT || sceneT.w !== W || sceneT.h !== H) { if (sceneT) free(gl, sceneT); sceneT = target(gl, W, H); }
      gl.bindVertexArray(vao);
      gl.useProgram(P.scene.p);
      const u = P.scene.u, d = dayAt(v.hour);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform3fv(u.uZen, d.sky.zen); gl.uniform3fv(u.uMid, d.sky.mid); gl.uniform3fv(u.uBand, d.sky.band);
      gl.uniform3fv(u.uSunD, d.sun); gl.uniform3fv(u.uMoonD, d.moon);
      gl.uniform3fv(u.uKey, d.light.map(x => x * d.level)); gl.uniform3fv(u.uAmb, d.ambient);
      gl.uniform1f(u.uStars, d.stars); gl.uniform1f(u.uSunUp, d.sunUp); gl.uniform1f(u.uMoonUp, d.moonUp);
      gl.uniform1fv(u.uLamp, MARKS.map(m => photocell(d.lamps, m, v.cell)));
      tri(gl, sceneT, vao);
      const bt = bloom.render(sceneT.tex, W, H, { threshold: 0.8, cap: 6, levels: 5 });
      gl.bindVertexArray(vao);
      gl.useProgram(P.final.p);
      bind(gl, P.final, 'uScene', 0, sceneT);
      bind(gl, P.final, 'uBloom', 1, bt);
      gl.uniform2f(P.final.u.uRes, W, H);
      tri(gl, null);
    },
  };
}
