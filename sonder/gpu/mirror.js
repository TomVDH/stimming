// @ts-check
// Sonder on WebGPU: a cube map of the city, for the glass to mirror.
// The WebGL twin is captureCity in sonder/main.js.
// The glass reads the cube in rmCity, in rooms-tsl.js.
// It imports no three.js code: the page passes THREE.

/**
 * @param {any} THREE three/webgpu
 * @param {any} renderer Ready: `init` is done.
 * @param {{ book: any, size?: number, near?: number, far?: number }} o book: from `makeRoomBook`. size: one face in pixels.
 * Call it before `makeRooms`: the glass compiles for a cube that a renderer drew.
 */
export function makeMirror(THREE, renderer, { book, size = 1024, near = 5, far = 12000 }) {
  const target = n => new THREE.CubeRenderTarget(n, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cube = target(size), none = target(1);
  // CubeCamera switches mipmaps off, so the levels must exist first.
  for (const t of [cube, none]) renderer.initRenderTarget(t);
  const eye = new THREE.CubeCamera(near, far, cube), was = new THREE.Vector3();
  eye.coordinateSystem = renderer.coordinateSystem;
  eye.updateCoordinateSystem();
  book.envU.value = none.texture;
  book.envK.value = 0;

  /**
   * Sets the scene for the cube, runs `work`, then puts the scene back.
   * @param {World} w
   * @param {() => any} work
   */
  function staged(w, work) {
    const seen = (w.hide ?? []).map(o => [o, o.visible]), panes = [];
    for (const [o] of seen) o.visible = false;
    // The light rooms serve the mirror: the full ones compile slowly.
    for (const m of w.panes ?? []) { panes.push([m, m.material]); m.material = w.rooms.lite; }
    // The glass in the cube must not read the cube.
    book.envU.value = none.texture;
    book.envK.value = 0;
    w.rooms?.update();
    eye.position.copy(w.at);
    eye.updateMatrixWorld(true);
    if (w.uCam) { was.copy(w.uCam.value); w.uCam.value.copy(w.at); }
    // Alpha 0 marks open sky.
    if (w.uSolid) w.uSolid.value = 0;
    try { return work(); } finally {
      if (w.uSolid) w.uSolid.value = 1;
      if (w.uCam) w.uCam.value.copy(was);
      for (const [m, material] of panes) m.material = material;
      for (const [o, on] of seen) o.visible = on;
    }
  }
  return {
    texture: cube.texture,
    target: cube,
    /**
     * Compiles the scene for the cube, a mesh at a time, so no frame waits long.
     * @param {() => World} world
     * @returns {Promise<any>}
     */
    async compile(world) {
      /** @type {any[]} */
      const meshes = [], waits = [];
      const first = world();
      staged(first, () => first.scene.traverseVisible(o => { if (o.isMesh) meshes.push(o); }));
      for (const m of meshes) {
        const w = world();
        waits.push(staged(w, () => {
          const from = renderer.getRenderTarget(), culled = m.frustumCulled;
          // A mesh this face cannot see compiles too.
          m.frustumCulled = false;
          renderer.setRenderTarget(cube, 0);
          // three lists the mesh and its material before its first wait.
          const done = renderer.compileAsync(m, eye.children[0], w.scene);
          renderer.setRenderTarget(from);
          m.frustumCulled = culled;
          return done;
        }));
        if (waits.length % 4 === 0) await new Promise(go => setTimeout(go));
      }
      return Promise.all(waits);
    },
    /**
     * Draws the six faces, and turns the mirror on. Run it after a change, never per frame.
     * @param {World} w
     */
    draw(w) {
      staged(w, () => eye.update(renderer, w.scene));
      book.envU.value = cube.texture;
      book.envK.value = 1;
      w.rooms?.update();
    },
    dispose() { cube.dispose(); none.dispose(); },
  };
}
/**
 * @typedef {{ scene: any, at: any, hide?: any[], panes?: any[], rooms?: any, uCam?: { value: any }, uSolid?: { value: number } }} World
 * at: where the cube stands. hide: what it must not see. panes: the near glass meshes. uSolid: the sky's alpha.
 */
