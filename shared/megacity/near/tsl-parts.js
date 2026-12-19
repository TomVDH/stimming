// @ts-check
// Megacity near kit: what the generated TSL functions need that three does not give.

/**
 * Makes the node classes the functions need: a global variable, an early return, a call with no value and a choice.
 * @param {any} THREE
 * @param {any} T
 */
export function parts(THREE, T) {
  // A property() inside a function with a layout is a local there.
  // This node declares one variable for the whole shader, on both backends.
  class GlobalNode extends THREE.Node {
    static get type() { return 'StimGlobalNode'; }
    constructor(type, name, count = null) { super(type); this.name = name; this.count = count; this.global = true; this.isPropertyNode = true; }
    getArrayCount() { return this.count; }
    getElementType() { return this.nodeType; }
    generate(b) {
      const data = b.getDataFromNode(this, b.shaderStage, b.globalCache);
      if (!data.declared) { data.declared = true; b.getCodeFromNode(this, 'global').code = `${b.getVar(this.nodeType, this.name, this.count, '<private>')};`; }
      return this.name;
    }
  }
  // Return() carries no value; this one does, inside a loop too.
  class ReturnNode extends THREE.Node {
    static get type() { return 'StimReturnNode'; }
    constructor(value, as) { super('void'); this.value = value; this.as = as; }
    generate(b) { const v = this.value ? ` ${this.value.build(b, this.as)}` : ''; b.addLineFlowCode(`return${v}`, this); return ''; }
  }
  // three builds a call of a void function, but does not write its line.
  class CallNode extends THREE.Node {
    static get type() { return 'StimCallNode'; }
    constructor(call) { super('void'); this.call = call; }
    generate(b) {
      // The stack of a void call gives no text; its inner node does.
      const inner = this.call.isVarNode ? this.call.node : this.call;
      inner.build(b, 'void');
      b.addLineFlowCode(inner.getOutputNode(b).outputNode.build(b), this);
      return '';
    }
  }
  // three writes select() as an if block; hundreds of them stall a WebGL compile.
  class PickNode extends THREE.Node {
    static get type() { return 'StimPickNode'; }
    constructor(test, yes, no, type) { super(type); this.test = test; this.yes = yes; this.no = no; }
    generate(b) { const t = this.nodeType; return `( ${b.getTernary(this.test.build(b, 'bool'), this.yes.build(b, t), this.no.build(b, t))} )`; }
  }
  // WGSL's select() runs both sides, so a heavy side keeps its branch there.
  const choose = (test, yes, no, type, heavy) => {
    const pick = T.nodeObject(new PickNode(test, yes, no, type));
    return heavy ? T.Fn(({ renderer }) => renderer.backend.isWebGPUBackend ? T.select(test, yes, no) : pick)() : pick;
  };
  return {
    pick: choose,
    call: value => { T.nodeObject(new CallNode(value)).toStack(); },
    global: (type, name, count) => T.nodeObject(new GlobalNode(type, name, count)),
    ret: (value = null, as = 'void') => { T.nodeObject(new ReturnNode(value, as)).toStack(); },
  };
}

/**
 * Binds the functions' maker to one set of globals.
 * @param {any} T three/tsl
 * @param {any} call From `parts`.
 * @param {Record<string, any>} [swap] Other bodies, by function name.
 */
export const maker = (T, call, swap = {}) => (name, type, inputs, f) => {
  const fn = T.Fn(swap[name] ?? f, type).setLayout({ name, type, inputs: inputs.map(([t, n]) => ({ type: t, name: n })) });
  return type === 'void' ? (...a) => call(fn(...a)) : fn;
};
