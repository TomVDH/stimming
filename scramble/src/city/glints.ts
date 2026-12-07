// Glints: lights mirrored in the wet road.
// Each light's mirror image meets the ground where the eye ray crosses it.
// The streak stretches towards the eye; puddles show it best.
import { AdditiveBlending, DoubleSide, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3 } from 'three';
import type { Camera } from 'three';
import { WET, WET_GLSL } from './wet.ts';

const VERT = `
attribute vec3 aSrc;
attribute vec3 aCol;
attribute float aSize;
attribute vec2 aFace;
uniform vec3 uCam;
uniform vec3 uDir;
uniform float uOrtho;
varying vec2 vUv;
varying vec2 vXZ;
varying vec3 vCol;
void main() {
  vec3 m = vec3(aSrc.x, -aSrc.y, aSrc.z);
  vec3 d = uOrtho > 0.5 ? uDir : normalize(m - uCam);
  vec3 p = m - d * (m.y / min(d.y, -1e-3));
  float g = length(d.xz);
  vec2 along = g > 1e-3 ? d.xz / g : vec2(0.0, 1.0), across = vec2(-along.y, along.x);
  vec2 xz = p.xz + along * position.x * aSize * (1.0 + 4.0 * g) + across * position.y * aSize * 0.6;
  vUv = position.xy;
  vXZ = xz;
  // A light that faces away shows no streak; lamps shine all round.
  float face = dot(aFace, -along);
  float k = dot(aFace, aFace) > 0.0 ? mix(1.0, smoothstep(-0.1, 0.5, face), smoothstep(0.2, 0.6, g)) : 1.0;
  vCol = aCol * k;
  gl_Position = projectionMatrix * viewMatrix * vec4(xz.x, 0.06, xz.y, 1.0);
}`;

const FRAG = `
uniform float uGain;
uniform float uWet;
varying vec2 vUv;
varying vec2 vXZ;
varying vec3 vCol;
${WET_GLSL}
void main() {
  float r2 = dot(vUv, vUv);
  if (r2 > 1.0) discard;
  float a = exp(-r2 * 4.0) - exp(-4.0);
  float w = uWet * (0.2 + 0.8 * puddleAt(vXZ));
  gl_FragColor = vec4(vCol * a * w * uGain, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Glints {
  readonly mesh: Mesh;
  private src: InstancedBufferAttribute;
  private col: InstancedBufferAttribute;
  private size: InstancedBufferAttribute;
  private face: InstancedBufferAttribute;
  private geo = new InstancedBufferGeometry();
  private mat: ShaderMaterial;
  private dir = new Vector3();

  constructor(max: number) {
    const g = this.geo;
    g.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.src = new InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.col = new InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.size = new InstancedBufferAttribute(new Float32Array(max), 1);
    this.face = new InstancedBufferAttribute(new Float32Array(max * 2), 2);
    g.setAttribute('aFace', this.face);
    g.setAttribute('aSrc', this.src);
    g.setAttribute('aCol', this.col);
    g.setAttribute('aSize', this.size);
    g.instanceCount = 0;
    this.mat = new ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      uniforms: { uCam: { value: new Vector3() }, uDir: { value: new Vector3(0, -1, 0) }, uOrtho: { value: 0 }, uGain: { value: 1 }, uWet: WET.uWet },
      transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide,
    });
    this.mesh = new Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    // The glints draw after the lamp pools.
    this.mesh.renderOrder = 3;
    this.mesh.onBeforeRender = (_r, _s, cam: Camera) => {
      const u = this.mat.uniforms;
      u.uCam.value.setFromMatrixPosition(cam.matrixWorld);
      u.uDir.value.copy(cam.getWorldDirection(this.dir));
      u.uOrtho.value = (cam as { isOrthographicCamera?: boolean }).isOrthographicCamera ? 1 : 0;
    };
  }

  // Light i: its place, linear colour, size in metres, and the way it faces.
  // A face of 0, 0 shines all round.
  put(i: number, x: number, y: number, z: number, r: number, g: number, b: number, size: number, fx = 0, fz = 0) {
    this.src.setXYZ(i, x, y, z);
    this.face.setXY(i, fx, fz);
    this.col.setXYZ(i, r, g, b);
    this.size.setX(i, size);
  }

  // Shows the first n lights and uploads the changes.
  show(n: number) {
    this.geo.instanceCount = n;
    this.src.needsUpdate = this.col.needsUpdate = this.size.needsUpdate = this.face.needsUpdate = true;
    this.mesh.visible = n > 0 && this.mat.uniforms.uGain.value > 0;
  }

  set gain(v: number) { this.mat.uniforms.uGain.value = v; this.mesh.visible = v > 0 && this.geo.instanceCount > 0; }

  dispose() { this.geo.dispose(); this.mat.dispose(); }
}
