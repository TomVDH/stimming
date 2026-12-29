// Panel loop: many area lights at the shader cost of one. For WebGPURenderer and its WebGL2 backend.
// three.js writes the whole sum of a RectAreaLight again for each light. Eight panels are two thirds of Windows' compile time for a lit shader.
// Here one loop does all panels, so the shader holds the sum once. The numbers are the same.
//
//   import { panelLoop } from '../shared/panelloop-tsl.js';
//   panelLoop(GPU, TSL, renderer);   // once, before the first compile
//
// A scene with one panel keeps three.js's own code. Other lights are not touched. Colour, power, size and place stay live.

type Any = any;

/** Makes the renderer light all RectAreaLights of a scene in one loop. */
export function panelLoop(G: Any, TSL: Any, renderer: Any): void {
  const { Loop, renderGroup, uniform, uniformArray, vec3 } = TSL;
  const turn = new G.Matrix4(), way = new G.Matrix4();

  /** All panels in one node. Its lists follow the lights at each render. */
  class Panels extends G.Node {
    static get type() { return 'PanelLoop'; }
    lights: Any[]; lists: Any[][]; nodes: Any[]; count: Any;
    constructor(lights: Any[]) {
      super();
      this.lights = lights;
      // Colour, place, half the width, half the height.
      this.lists = [0, 1, 2, 3].map(i => lights.map(() => (i ? new G.Vector3() : new G.Color())));
      this.nodes = this.lists.map((list, i) => uniformArray(list, i ? 'vec3' : 'color').setGroup(renderGroup));
      // K: a count in the code lets Windows' compiler write the loop out again, eight times.
      this.count = uniform(lights.length, 'int').setGroup(renderGroup);
      this.updateType = TSL.NodeUpdateType.RENDER;
    }
    update({ camera }: Any) {
      this.lights.forEach((l, i) => {
        const [colour, place, wide, high] = this.lists.map(list => list[i]);
        colour.copy(l.color).multiplyScalar(l.intensity);
        place.setFromMatrixPosition(l.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        way.copy(l.matrixWorld).premultiply(camera.matrixWorldInverse);
        turn.identity().extractRotation(way);
        wide.set(l.width / 2, 0, 0).applyMatrix4(turn);
        high.set(0, l.height / 2, 0).applyMatrix4(turn);
      });
    }
    setup(builder: Any) {
      const { lightingModel, reflectedLight } = builder.context;
      const own = new (builder.renderer.library.getLightNodeClass(G.RectAreaLight))(this.lights[0]).setupDirectRectArea(builder);
      // K: the tables have one level. Without a level, Windows writes out a loop that reads a texture.
      const flat = (table: Any) => ({ sample: (at: Any) => table.sample(at).level(0) });
      const diffuse = vec3(0).toVar(), specular = vec3(0).toVar();
      // K: the count comes from the graphics memory. The fixed end holds the loop if that number is wrong.
      Loop({ start: 0, end: TSL.min(this.count, TSL.int(this.lights.length)), type: 'int' }, ({ i }: Any) => {
        const [lightColor, lightPosition, halfWidth, halfHeight] = this.nodes.map(n => n.element(i));
        lightingModel.directRectArea({ lightColor, lightPosition, halfWidth, halfHeight, ltc_1: flat(own.ltc_1), ltc_2: flat(own.ltc_2), lightNode: this, reflectedLight: { directDiffuse: diffuse, directSpecular: specular } }, builder);
      });
      reflectedLight.directDiffuse.addAssign(diffuse);
      reflectedLight.directSpecular.addAssign(specular);
    }
  }

  class Lights extends G.LightsNode {
    static get type() { return 'PanelLoopLights'; }
    loops = new Map<string, Panels>();
    setupLightsNode(builder: Any) {
      const self = this as Any, all = self._lights as Any[], panels = all.filter(l => l.isRectAreaLight).sort((a, b) => a.id - b.id);
      if (panels.length < 2) return super.setupLightsNode(builder);
      const key = panels.map(l => l.id).join();
      let loop = this.loops.get(key);
      if (!loop) this.loops.set(key, loop = new Panels(panels));
      self._lights = all.filter(l => !l.isRectAreaLight);
      try { return [...super.setupLightsNode(builder), loop]; } finally { self._lights = all; }
    }
  }
  renderer.lighting.createNode = (lights: Any[] = []) => new Lights().setLights(lights);
}
