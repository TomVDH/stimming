// three r187 names each unnamed buffer after its node id in WGSL.
// Every InstancedMesh then emits unique code and compiles its own pipeline.
// A rebuild makes new ids, so every shader compiles again.
// Names here follow first use within one build, so equal materials emit equal code.
import { WGSLNodeBuilder } from 'three/webgpu';

const BUFFERS = new Set(['buffer', 'storageBuffer', 'indirectStorageBuffer']);
const base = WGSLNodeBuilder.prototype.getUniformFromNode;

WGSLNodeBuilder.prototype.getUniformFromNode = function (node, type, shaderStage, name = null) {
  if (!name && BUFFERS.has(type)) {
    this.hvcBufferNames ??= new Map();
    name = this.hvcBufferNames.get(node);
    if (name === undefined) {
      name = `hvcBuffer${this.hvcBufferNames.size}`;
      this.hvcBufferNames.set(node, name);
    }
  }
  return base.call(this, node, type, shaderStage, name);
};
