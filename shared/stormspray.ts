/**
 * Storm Passage's spray, copied verbatim: Droplets, crest() and breakers(), and the spindrift shaders.
 * Source: github.com/heldeneye/storm-passage (d19e7d5): src/atmosphere/spray.ts,
 * src/atmosphere/spindrift.vert.glsl, src/atmosphere/spindrift.frag.glsl, src/render/common.glsl.
 *
 * MIT License. Copyright (c) 2026 Heldeneye. Credited in CREDITS.md.
 *
 * Each change from the source is marked "stimming:". There are six:
 * the imports and math helpers; the World uniforms, with the ship's lamps out of reach;
 * modelMatrix in the vertex shader, so the group's turn applies;
 * uLightK on the spray's colour: Storm Passage lights it for a night sea, we light it for ours;
 * the tone map and colour space at the end of the fragment shader;
 * update() runs breakers() and crest() only: the bow wash and rain hits need a vessel.
 */
// stimming: imports, and Storm Passage's math helpers from src/simulation/math.ts.
import {
  BufferGeometry,
  DynamicDrawUsage,
  Group,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Points,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
} from 'three'
import type { Texture } from 'three'

export const TAU = Math.PI * 2
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
export function randomStream(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const N = 128

/** stimming: what the spray reads from the sea, as Storm Passage's Sea gives it. */
export interface Sea {
  swell: { band: { span: number }; data: Float32Array }
  height(x: number, z: number): number
  rogue: { amplitude: number; x: number; z: number; nx: number; nz: number; distance: number; bend(s: number): number }
}

/** stimming: the World uniforms the spray shaders read. The ship's lamps and searchlight stand out of reach. */
export function worldUniforms(spray: Texture | null) {
  const far = () => ({ value: new Vector3(0, -1e4, 0) })
  return {
    uTime: { value: 0 },
    uFlash: { value: 0 },
    uStorm: { value: 0 },
    uLight: { value: new Vector3(-0.18, 0.21, -1).normalize() },
    uBolt: { value: new Vector3() },
    uHull: { value: new Vector3() },
    uStern: far(),
    uAxis: { value: new Vector4() },
    uDeckL: far(),
    uDeckR: far(),
    uCabin: far(),
    uSearch: far(),
    uForward: { value: new Vector3() },
    uSky: { value: null as Texture | null },
    uSpray: { value: spray },
    uSize: { value: new Vector2() },
    // stimming: our light over Storm Passage's, per channel; 1 is its night.
    uLightK: { value: new Vector3(1, 1, 1) },
  }
}
export type World = ReturnType<typeof worldUniforms>

const common = `uniform float uTime, uFlash, uStorm;
uniform vec3 uLight, uBolt, uHull, uDeckL, uDeckR, uStern, uCabin;
uniform vec3 uSearch, uForward;
uniform vec4 uAxis;
uniform vec2 uSize;
uniform sampler2D uSky;
const vec3 whiteFlash = vec3(.69, .82, 1.);
const vec3 incandescent = vec3(1., .316, .041);
const vec3 searchColor = vec3(1.,.576,.235);
float sat(float x) { return clamp(x, 0., 1.); }
float sq(float x) { return x*x; }
float fifth(float x) { return x*x*x*x*x; }
// A soft-edged flood mounted above the forward windows. The beam follows
// both pitch and bank. All receivers use the same world-space light.
float searchlight(vec3 pos) {
  vec3 delta = pos-uSearch;
  float t = dot(delta,uForward);
  if (t<.02 || t>44.) return 0.;
  vec3 radial = delta-uForward*t;
  float q = dot(radial,radial) / sq(.235 + t*.187);
  return (exp(-q*1.36)+.084*exp(-q*.177)) * (1.-smoothstep(23.,44.,t))/(1.+.0095*t*t);
}
// Approximate in-scattering at the nearest point between the camera ray
// and the beam. Stop the integration at the first opaque surface.
vec3 beamMist(vec3 ray, float distanceToSurface) {
  vec3 origin = cameraPosition-uSearch;
  float b = dot(ray,uForward);
  float f = dot(origin,uForward);
  float r = dot(origin,ray);
  float denom = max(.001,1.-b*b);
  float axial = clamp((f-b*r)/denom,0.,34.);
  float t = axial*b-r;
  float radius=.19+axial*.17;
  float span=min(7.,radius*inversesqrt(denom));
  if(t < -span || t > distanceToSurface+span) return vec3(0.);
  vec3 delta = origin+ray*t-uForward*axial;
  float column = exp(-1.18*dot(delta,delta)/(radius*radius));
  float fraction = smoothstep(-span,span,distanceToSurface-t)-smoothstep(-span,span,-t);
  float energy = .0075 * span * fraction * (1.+2.8*pow(sat(-b),8.));
  return searchColor * (column*energy*(1.-smoothstep(16.,34.,axial))/(1.+.006*axial*axial));
}
vec2 hullSpace(vec2 world) {
  vec2 off = world - uHull.xz;
  return vec2(dot(off,uAxis.xy),dot(off,vec2(-uAxis.y,uAxis.x)));
}
float glint(vec3 ray, vec3 source, float width) {
  vec3 d = ray-source;
  return exp(-dot(d,d)*width);
}
float lightPath(vec3 ray, vec3 source) {
  return max(0.,dot(normalize(ray.xz + vec2(.0001)),normalize(source.xz)));
}
vec3 mist(vec3 ray) {
  float cloud = pow(lightPath(ray,uLight), 12.);
  return vec3(.036,.06,.096) + cloud * vec3(.089,.117,.158) +
         uFlash * whiteFlash * (.054 + pow(lightPath(ray,uBolt),50.)*.189);
}
vec3 air(vec3 color, vec3 ray, float d) {
  return mix(color, mist(ray), 1.-exp(-max(0., d - 13.) * (.0026 + .001*uStorm))) + beamMist(ray,d);
}
`
const vertex = `uniform vec3 uLightK;
attribute float birth;
attribute vec4 flight;
attribute vec4 appearance;
varying vec4 vColor;
varying vec3 vRotate;
void main() {
  float age = uTime-birth;
  float progress = age/flight.w;
  if (age<0. || progress>=1.) {
    gl_Position = vec4(2.,2.,2.,1.);
    gl_PointSize = 1.;
    return;
  }
  float windage = appearance.w;
  float drag = 1.32*windage + .16;
  float elapsed = (1.-exp(-age*drag))/drag;
  vec3 breeze = vec3(-6.4,-.41,6.8);
  vec3 p = position + elapsed * flight.xyz + (age-elapsed)*breeze;
  p.y -= (4.905-windage*1.68)*age*age;
  vec4 cam = viewMatrix*modelMatrix*vec4(p,1.);
  float dist = -cam.z;
  float pixels = uSize.y*projectionMatrix[1][1]*.5 / max(.75,dist);
  float alpha = appearance.y * (1.-smoothstep(.29,1.,progress));
  float size = appearance.x;
  #ifdef PLUME
    size *= .46+1.06*sqrt(progress);
    alpha *= smoothstep(.0,.074,progress)*(1.-.62*progress);
  #else
    alpha *= min(1.,size*pixels);
  #endif
  float extent = appearance.x > 12. ? 5. : 1.;
  alpha *= smoothstep(1.25,3.4,dist)*(1.-smoothstep(88.,145.,dist/extent));
  float seed=fract(sin(appearance.z*165.31)*17.234);
  float bright = (.156+.145*smoothstep(.28,5.2,p.y-uHull.y)+.13*windage)*(.62+seed*.81);
  float lamp = exp(-.63*length(p-uStern)) + .47*exp(-.67*length(p-uDeckR)) + .47*exp(-.67*length(p-uDeckL));
  vec3 color = bright * vec3(.64,.777,1.) * uLightK + uFlash*whiteFlash*.326 + incandescent*lamp*.39;
  color += searchColor*searchlight(p)*.56;
  #ifndef PLUME
    color *= 1.46+windage*.54;
  #endif
  vColor = vec4(color,alpha);
  vec3 proj = mat3(viewMatrix) * mat3(modelMatrix) * vec3(flight.x,0.,flight.z);
  float a = appearance.z + sign(proj.x)*.24 - .32*progress;
  vRotate=vec3(cos(a),sin(a),sign(proj.x));
  gl_Position = projectionMatrix*cam;
  gl_PointSize = clamp(size*pixels,1.2,512.);
}
`
const fragment = `uniform sampler2D uSpray;
varying vec4 vColor;
varying vec3 vRotate;
void main() {
  vec2 p = vec2(gl_PointCoord.x,1.-gl_PointCoord.y)-.5;
  #ifdef PLUME
    vec2 uv = mat2(vRotate.x,vRotate.y,-vRotate.y,vRotate.x)*vec2(p.x*vRotate.z,p.y)+.5;
    float mask = texture2D(uSpray,uv,-.65).r;
    mask *= .29 + 4.21*mask;
    float a = min(.88,vColor.a * mask * .39 * (1.-smoothstep(.39,.5,length(p))));
  #else
    float a = vColor.a * (1.-smoothstep(.04,.245,dot(p,p)));
  #endif
  gl_FragColor = vec4(vColor.rgb,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

// Only upload newly emitted records. Ballistics, wind drag, size and fade
// are evaluated by the GPU, including after a course change.
class Droplets {
  readonly points: Points<BufferGeometry, ShaderMaterial>
  private readonly stream: InterleavedBuffer
  private readonly data: Float32Array
  private readonly capacity: number
  private cursor = 0
  private uploaded = 0
  private count = 0
  constructor(world: World, capacity: number, cloud: boolean) {
    this.capacity = capacity
    this.data = new Float32Array(capacity * 12)
    this.stream = new InterleavedBuffer(this.data, 12).setUsage(DynamicDrawUsage)
    const mesh = new BufferGeometry()
    mesh.setAttribute('position', new InterleavedBufferAttribute(this.stream, 3, 0))
    mesh.setAttribute('birth', new InterleavedBufferAttribute(this.stream, 1, 3))
    mesh.setAttribute('flight', new InterleavedBufferAttribute(this.stream, 4, 4))
    mesh.setAttribute('appearance', new InterleavedBufferAttribute(this.stream, 4, 8))
    mesh.setDrawRange(0, 0)
    const material = new ShaderMaterial({
      defines: cloud ? { PLUME: 1 } : {},
      uniforms: world,
      transparent: true,
      depthWrite: false,
      vertexShader: common + vertex,
      fragmentShader: fragment,
    })
    this.points = new Points(mesh, material)
    this.points.frustumCulled = false
    this.points.renderOrder = cloud ? 3 : 4
  }

  emit(
    x: number,
    y: number,
    z: number,
    t: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    size: number,
    alpha: number,
    angle: number,
    windage: number,
  ) {
    let i = this.cursor * 12
    const d = this.data
    d[i++] = x
    d[i++] = y
    d[i++] = z
    d[i++] = t
    d[i++] = vx
    d[i++] = vy
    d[i++] = vz
    d[i++] = life
    d[i++] = size
    d[i++] = alpha
    d[i++] = angle
    d[i++] = windage
    this.cursor = (this.cursor + 1) % this.capacity
    this.count = Math.min(this.capacity, this.count + 1)
  }

  clear() {
    this.cursor = this.uploaded = this.count = 0
    this.stream.clearUpdateRanges()
    this.points.geometry.setDrawRange(0, 0)
  }

  flush() {
    if (this.cursor === this.uploaded) return
    if (this.cursor < this.uploaded) {
      this.stream.addUpdateRange(this.uploaded * 12, (this.capacity - this.uploaded) * 12)
      this.uploaded = 0
    }
    this.stream.addUpdateRange(this.uploaded * 12, (this.cursor - this.uploaded) * 12)
    this.stream.needsUpdate = true
    this.points.geometry.setDrawRange(0, this.count)
    this.uploaded = this.cursor
  }
}

export class Spray {
  readonly group = new Group()
  private readonly cloud: Droplets
  private readonly drops: Droplets
  private readonly random = randomStream(69927)
  private readonly spindrift = randomStream(5389)
  private readonly detail: number
  constructor(world: World, compact: boolean) {
    this.detail = compact ? 0.61 : 1
    this.cloud = new Droplets(world, 2304, true)
    this.drops = new Droplets(world, compact ? 28672 : 65536, false)
    this.group.add(this.cloud.points, this.drops.points)
  }

  resetSurface() {
    this.cloud.clear()
    this.drops.clear()
  }

  private crest(sea: Sea, t: number, dt: number, eye: Vector3) {
    const r = sea.rogue
    if (r.amplitude < 4) return
    const rand = this.spindrift
    const center = (eye.z - r.z) * r.nx - (eye.x - r.x) * r.nz
    const opacity = smooth(4, 78, r.amplitude)
    for (let i = 0; i < Math.floor(384 * dt * this.detail + rand()); i++) {
      const s = center + (rand() - 0.5) * 810
      const dist = r.distance - r.bend(s) - rand() * 14
      const x = r.x + dist * r.nx - s * r.nz
      const z = r.z + dist * r.nz + s * r.nx
      const y = sea.height(x, z)
      const gust = 28 + rand() * 22
      this.cloud.emit(
        x,
        y - 0.6,
        z,
        t - rand() * dt,
        -r.nx * gust,
        8 + rand() * 15,
        -r.nz * gust,
        1.4 + rand() * 1.55,
        13 + rand() * 27,
        opacity * (0.35 + 0.89 * rand()),
        rand() * 2 - 1,
        0.24 + 0.48 * rand(),
      )
    }
  }

  private breakers(sea: Sea, t: number, dt: number, eye: Vector3) {
    const rand = this.random,
      swell = sea.swell,
      cells = swell.data
    const step = swell.band.span / N
    const cx = Math.round(eye.x / step),
      cz = Math.round(eye.z / step)
    for (let i = 0; i < Math.floor(8200 * dt * this.detail); i++) {
      const a = rand() * TAU,
        r = (7 + rand() * 107) / step
      const ix = cx + Math.round(r * Math.cos(a)),
        iz = cz + Math.round(r * Math.sin(a))
      const id = ((iz & (N - 1)) * N + (ix & (N - 1))) * 4
      const white = cells[id + 3]
      if (white < 0.35 || cells[id] < 0.47) continue
      const x = ix * step + cells[id + 1] + (rand() - 0.5) * step
      const z = iz * step + cells[id + 2] + (rand() - 0.5) * step
      const h = sea.height(x, z)
      const peak = h - Math.max(sea.height(x + 0.77, z - 2.76), sea.height(x - 0.77, z + 2.76))
      if (peak < -0.38) continue
      const power = (0.31 + 0.69 * smooth(-0.35, 1.17, peak)) * white
      this.cloud.emit(
        x,
        h - 0.13,
        z,
        t - rand() * dt,
        -1.86 - rand() * 3.7,
        1.58 + rand() * 2.3 * power,
        2.58 + rand() * 4,
        0.55 + rand() * 0.96,
        1.95 + rand() * 4.76,
        0.31 + 1.46 * power,
        rand() * 0.92 - 0.05,
        0.68 + rand() * 0.32,
      )
      if (r * step < 58)
        for (let k = 0; k < 12; k++) {
          this.drops.emit(
            x + rand() - 0.5,
            h,
            z + rand() - 0.5,
            t,
            -1.94 - rand() * 4,
            rand() * 5.25 * power,
            rand() * 6,
            0.69 + rand() * 0.51,
            0.009 + rand() * 0.038,
            0.54,
            0,
            0.88,
          )
        }
    }
  }

  // stimming: no vessel, so no bow wash and no rain hits.
  update(sea: Sea, eye: Vector3, t: number, dt: number) {
    this.breakers(sea, t, dt, eye)
    this.crest(sea, t, dt, eye)
    this.drops.flush()
    this.cloud.flush()
  }

  dispose() {
    for (const d of [this.cloud, this.drops]) {
      d.points.geometry.dispose()
      d.points.material.dispose()
    }
  }
}
