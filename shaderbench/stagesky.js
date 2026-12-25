// The Shader bench stages' sky (stimming-eop7): a dome, an environment, haze, the sky light and the key.
// Every stage takes it, so the hour reads the same on the quay and on a diorama.
// All of it follows shared/daytime.js's dayAt() through set().

/**
 * Builds the sky into group.
 * @param {typeof import('three')} THREE
 * @param {import('three').Object3D} group
 * @param {{ radius?: number, keyDist?: number, haze?: number }} [opts]
 *   radius: the dome's radius; the far plane must reach past it from every view.
 *   keyDist: the key light's distance from the origin. haze: the fog's density.
 */
export function buildSky(THREE, group, { radius = 160, keyDist = 40, haze = 0.006 } = {}) {
  // The dome is unlit and vertex-coloured: a gradient from dayAt()'s palette, warmer toward the sun's azimuth.
  const sunAz = new THREE.Vector3(-8, 0, 6).normalize();
  const domeGeo = new THREE.SphereGeometry(radius, 48, 32);
  domeGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(domeGeo.getAttribute('position').count * 3), 3));
  const dome = new THREE.Mesh(domeGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
  group.add(dome);
  const pos = domeGeo.getAttribute('position');
  const dir = new THREE.Vector3(), c = new THREE.Color(), h = new THREE.Color();
  const zenith = new THREE.Color(), coolH = new THREE.Color(), warmH = new THREE.Color();
  const paintDome = (zen, mid, band) => {
    zenith.setRGB(...zen); coolH.setRGB(...mid); warmH.setRGB(...band);
    const attr = domeGeo.getAttribute('color');
    for (let i = 0; i < pos.count; i++) {
      dir.fromBufferAttribute(pos, i).normalize();
      const warm = Math.pow(Math.max(0, dir.x * sunAz.x + dir.z * sunAz.z), 3);
      h.copy(coolH).lerp(warmH, warm);
      c.copy(h).lerp(zenith, Math.pow(Math.max(0, dir.y), 0.55));
      if (dir.y < 0) c.copy(h).multiplyScalar(0.55); // below the horizon: the ground haze
      attr.setXYZ(i, c.r, c.g, c.b);
    }
    attr.needsUpdate = true;
  };
  // The sky's ambient is dayAt()'s zenith palette; the sun is its key light, colour and direction.
  const sky = new THREE.HemisphereLight(0xffffff, 0x1a1816, 1.2);
  const key = new THREE.DirectionalLight(0xffffff, 1);
  group.add(sky, key);
  // The environment: the same sky as an equirectangular texture. The caller sets scene.environment.
  const env = document.createElement('canvas'); env.width = 256; env.height = 128;
  const ec = env.getContext('2d'), img = ec.createImageData(256, 128);
  const sunA = Math.atan2(sunAz.x, sunAz.z);
  const environment = new THREE.CanvasTexture(env);
  environment.mapping = THREE.EquirectangularReflectionMapping;
  environment.colorSpace = THREE.SRGBColorSpace;
  const paintEnv = (zen, mid, band) => {
    zenith.setRGB(...zen); coolH.setRGB(...mid); warmH.setRGB(...band);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) {
      const el = Math.cos((y / 127) * Math.PI), az = (x / 255) * Math.PI * 2 - Math.PI;
      const warm = Math.pow(Math.max(0, Math.cos(az - sunA)), 3);
      c.copy(coolH).lerp(warmH, warm).lerp(zenith, Math.pow(Math.max(0, el), 0.55));
      if (el < 0) c.multiplyScalar(0.3);
      const i = (y * 256 + x) * 4;
      img.data[i] = Math.min(255, Math.round(255 * Math.pow(c.r, 1 / 2.2)));
      img.data[i + 1] = Math.min(255, Math.round(255 * Math.pow(c.g, 1 / 2.2)));
      img.data[i + 2] = Math.min(255, Math.round(255 * Math.pow(c.b, 1 / 2.2)));
      img.data[i + 3] = 255;
    }
    ec.putImageData(img, 0, 0);
    environment.needsUpdate = true;
  };
  const fog = new THREE.FogExp2(0x33415c, haze);
  return {
    dome, sky, key, environment, fog,
    /**
     * Moves the sky, its light and the key to one hour.
     * @param {ReturnType<typeof import('../shared/daytime.js').dayAt>} d
     */
    set(d) {
      sky.color.setRGB(...d.ambient);
      key.color.setRGB(...d.light);
      key.intensity = 0.7 * d.level;
      key.position.set(...d.key.map(k => k * keyDist));
      paintDome(d.sky.zen, d.sky.mid, d.sky.band);
      paintEnv(d.sky.zen, d.sky.mid, d.sky.band);
      fog.color.setRGB(...d.sky.mid);
    },
  };
}
