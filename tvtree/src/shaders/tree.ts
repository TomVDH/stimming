import { HREF } from '../models/tree.ts';
import TREE_FS from './tree.frag.glsl';

/* ---------- the tree: sway and wobble in, screen light and moon rim out ---------- */
export { TREE_FS };
export const TREE_VS = `
uniform vec2 uSway;
uniform vec3 uWob[${8}];
attribute vec4 aInfo;
attribute vec3 aAxis;
varying vec3 vW, vN, vP, vT, vO;
varying vec4 vI;
void main() {
  vec3 p = position;
  float h = max(p.y, 0.0) / ${HREF.toFixed(2)};
  p += vec3(uSway.x, 0.0, uSway.y) * h * h;
  p += uWob[int(aInfo.x + 0.5)] * aInfo.y * aInfo.y;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vW = w.xyz;
  vP = position;
  vT = aAxis;
  vO = normal;
  vN = normalize(mat3(modelMatrix) * normal);
  vI = aInfo;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
