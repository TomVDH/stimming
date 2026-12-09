// FX lab's Ocean card: the shared FFT ocean (shared/ocean.ts) on its own three.js canvas.
// A swell over a 1200 m sea, lit by a simple sky and sun; foam rides the breaking crests.
// The card draws on change; Play runs the sea, and only while the card is open.
import * as THREE from 'three';
import { createOcean, oceanSystem } from '../../shared/ocean.js';

// Three bands: long swell, wind sea and ripples. The first size sets the foam tile.
const CASCADES = [
  { size: 1320, kMin: 0, kMax: (2 * Math.PI) / 45 },
  { size: 220, kMin: (2 * Math.PI) / 45, kMax: (2 * Math.PI) / 7 },
  { size: 44, kMin: (2 * Math.PI) / 7, kMax: Infinity },
];

// The sea at a weather value; a calmer, simpler copy of Flare stack's recipe.
function seaAt(k) {
  const mix = (a, b, t) => a + (b - a) * t;
  return {
    systems: [
      oceanSystem(mix(0.25, 5.0, k ** 1.3), mix(4, 9, k), 0.35, 3.3, mix(8, 4, k)),
      oceanSystem(mix(0.5, 2.4, k), mix(11, 13, k), 1.55, 5, 20),
      oceanSystem(mix(0.06, 0.8, k), 4, -0.6, 2, 3),
    ],
    chop: mix(0.9, 1.6, k),
    foamLife: mix(2, 6, k),
  };
}

const VS = /* glsl */`
precision highp float;
uniform sampler2D uC0, uC1, uC2;
uniform vec3 uSizes;
uniform float uChop;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vP;

// The surface's height and sideways shift at a point, in metres.
vec3 disp(vec2 p) {
  vec3 d = texture2D(uC0, p / uSizes.x).rgb + texture2D(uC1, p / uSizes.y).rgb + texture2D(uC2, p / uSizes.z).rgb;
  return vec3(d.r * uChop, d.b, d.g * uChop);
}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vec2 p = w.xz;
  vec3 d = disp(p);
  // A central difference over one texel of the long band gives the normal.
  float e = uSizes.x / 512.0;
  vec3 dx = disp(p + vec2(e, 0.0)) - d, dz = disp(p + vec2(0.0, e)) - d;
  vNormal = normalize(vec3(-dx.y / e, 1.0, -dz.y / e));
  vWorld = vec3(w.x + d.x, d.y, w.z + d.z);
  vP = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`;

const FS = /* glsl */`
precision highp float;
uniform sampler2D uFoamMap;
uniform vec3 uSun, uZenith, uBand;
uniform float uFoam;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vP;
void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(cameraPosition - vWorld);
  if (n.y < 0.0) n = vec3(n.x, -n.y, n.z);
  // Sky by direction: a band at the horizon into a deeper zenith.
  vec3 rd = reflect(-v, n);
  vec3 sky = mix(uBand, uZenith, smoothstep(0.0, 0.55, rd.y));
  float fres = 0.02 + 0.98 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
  vec3 deep = uZenith * 0.16 + uBand * 0.04;
  vec3 col = mix(deep, sky, fres);
  // The sun's glitter path.
  vec3 h = normalize(uSun + v);
  col += (uZenith + uBand) * 3.0 * pow(max(dot(n, h), 0.0), 420.0) * fres;
  // Foam rides the crests the fold memory marks.
  float f = texture2D(uFoamMap, vP / 1320.0).r;
  col = mix(col, vec3(0.86, 0.9, 0.94), clamp(f * uFoam, 0.0, 1.0) * smoothstep(0.02, 0.35, fres));
  // A soft fade to the horizon hides the mesh's end.
  col = mix(col, uBand, smoothstep(420.0, 900.0, length(vWorld.xz)));
  gl_FragColor = vec4(col, 1.0);
}`;

/**
 * Builds the Ocean card on a new three.js canvas, placed after the bench canvas.
 * @param {HTMLElement} after
 */
export function oceanBench(after) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false });
  const canvas = renderer.domElement;
  canvas.style.display = 'none';
  after.after(canvas);
  const ocean = createOcean(THREE, renderer, { cascades: CASCADES });
  const sea = seaAt(0.35);
  for (let i = 0; i < 3; i++) ocean.fill(i, sea.systems);
  // One transform at rest gives the still card a shaped surface.
  ocean.run(0, 1 / 60, sea.chop, sea.foamLife);

  const uniforms = {
    uC0: { value: ocean.out(0) }, uC1: { value: ocean.out(1) }, uC2: { value: ocean.out(2) },
    uSizes: { value: new THREE.Vector3(CASCADES[0].size, CASCADES[1].size, CASCADES[2].size) },
    uChop: { value: sea.chop },
    uFoamMap: { value: ocean.foam() },
    uFoam: { value: 0.8 },
    uSun: { value: new THREE.Vector3(0.45, 0.55, -0.7).normalize() },
    uZenith: { value: new THREE.Color(0.10, 0.20, 0.32) },
    uBand: { value: new THREE.Color(0.55, 0.62, 0.70) },
  };
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.5, 4000);
  camera.position.set(0, 9, 0);
  camera.lookAt(0, 4, -220);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600, 240, 240), new THREE.ShaderMaterial({
    uniforms, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide,
  }));
  plane.rotation.x = -Math.PI / 2;
  plane.frustumCulled = false;
  scene.add(plane);

  let shown = false, playing = false, raf = 0, t = 0, last = 0, seaTime = 0;
  let vals = { weather: 0.35, foam: 0.8, speed: 1 };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function apply(k) {
    const s = seaAt(k);
    for (let i = 0; i < 3; i++) ocean.fill(i, s.systems);
    uniforms.uChop.value = s.chop;
    uniforms.uFoamMap.value = ocean.foam();
    return s;
  }
  let life = seaAt(vals.weather).foamLife;

  function frame(now) {
    raf = 0;
    if (!shown || !playing || document.hidden) return;
    if (last) t += Math.min((now - last) / 1000, 0.08);
    last = now;
    const dt = Math.min(0.05, 1 / 60) * vals.speed;
    seaTime += dt;
    ocean.run(seaTime, dt, uniforms.uChop.value, life);
    uniforms.uC0.value = ocean.out(0); uniforms.uC1.value = ocean.out(1); uniforms.uC2.value = ocean.out(2);
    uniforms.uFoamMap.value = ocean.foam();
    draw();
    raf = requestAnimationFrame(frame);
  }
  function tick() {
    if (!raf && shown && playing && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
  }
  function draw() { renderer.render(scene, camera); }

  return {
    canvas,
    /** Sizes the canvas to w x h CSS pixels and draws one frame. */
    size(w, h) {
      const pr = Math.min(devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (shown) draw();
    },
    /** Sets the knobs: weather, foam and time speed. */
    set(v) {
      if (v.weather !== undefined && v.weather !== vals.weather) {
        vals.weather = v.weather;
        const s = apply(v.weather);
        life = s.foamLife;
      }
      if (v.foam !== undefined) { vals.foam = v.foam; uniforms.uFoam.value = v.foam; }
      if (v.speed !== undefined) vals.speed = v.speed;
      if (shown) draw();
    },
    /** Shows or hides the card; the loop only runs while it is open. */
    show(on) {
      shown = on;
      canvas.style.display = on ? '' : 'none';
      if (on) draw();
      if (on) tick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    /** Starts or stops the sea. Reduced motion starts paused. */
    play(on) {
      playing = on;
      if (on) tick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; }
    },
    get playing() { return playing; },
    reduced,
  };
}
