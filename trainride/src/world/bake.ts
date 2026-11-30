// Load order: world/glints runs first.
import './glints.ts';
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { NG, NOISE, TILE } from './base.ts';
import { LAND, LANDMAT, OUTU } from './land.ts';
import { tiles } from './tiles.ts';
import { glints } from './glints.ts';

/* The tile bake: one pass per texel that comes into reach. */
const bakeU = Object.assign({}, OUTU, {
  // Column offset, texel size in metres, and which target: 0 colour, 1 normal.
  uCell: { value: new THREE.Vector3() },
  // The town points nearest the columns in the bake.
  uBG: { value: Array.from({ length: NG }, () => new THREE.Vector2(1e9, 1e9)) },
});
const bakeQ = new FullScreenQuad(new THREE.ShaderMaterial({
  uniforms: bakeU,
  vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: /* glsl */`
  ${NOISE}
  ${LAND}
  ${LANDMAT}
  void main() {
    // Each texel's centre, in metres along the line and out from it.
    vec2 xz = vec2((floor(gl_FragCoord.x) + uCell.x + 0.5) * uCell.y, -(floor(gl_FragCoord.y) + 0.5) * uCell.y);
    vec3 alb, N;
    float ao, glow, wd;
    landMat(xz, alb, N, ao, glow, wd);
    gl_FragColor = uCell.z < 0.5 ? vec4(sqrt(alb), glow / 0.32) : vec4(N.x, N.z, ao, wd);
  }`,
}));
// Bakes the columns each tile lacks round the eye; a jump bakes the whole tile.
export function bakeTiles(r: THREE.WebGLRenderer, x: number) {
  for (const t of tiles) {
    const c0 = Math.floor(x / t.s) - t.W / 2, c1 = c0 + t.W;
    const spans = t.hi === t.lo || c0 >= t.hi || c1 <= t.lo ? [[c0, c1]] : [[t.hi, c1], [c0, t.lo]].filter(([a, b]) => b > a);
    t.lo = c0; t.hi = c1;
    for (const [a, b] of spans) {
      const mid = (a + b) / 2 * t.s;
      glints.map(g => { const gx = mid + ((((g.x - mid + TILE / 2) % TILE) + TILE) % TILE) - TILE / 2; return [Math.abs(gx - mid), gx, g.z]; })
        .sort((p, q) => p[0] - q[0]).slice(0, NG).forEach(([, gx, gz], i) => bakeU.uBG.value[i].set(gx, gz));
      // A span that passes the texture's edge splits there.
      for (let c = a; c < b;) {
        const tx = ((c % t.W) + t.W) % t.W, n = Math.min(b - c, t.W - tx);
        for (const [rt, kind] of [[t.a, 0], [t.b, 1]] as [THREE.WebGLRenderTarget, number][]) {
          bakeU.uCell.value.set(c - tx, t.s, kind);
          rt.viewport.set(tx, 0, n, t.H); rt.scissor.set(tx, 0, n, t.H); rt.scissorTest = true;
          r.setRenderTarget(rt);
          bakeQ.render(r);
        }
        c += n;
      }
    }
  }
}
