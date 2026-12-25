// three r187 names each unnamed buffer after its node id in WGSL.
// Every InstancedMesh then emits unique code and compiles its own pipeline.
// A rebuild makes new ids, so every shader compiles again.
// Names here follow first use within one build, so equal materials emit equal code.
import { WGSLNodeBuilder } from 'three/webgpu';

const BUFFERS = new Set(['buffer', 'storageBuffer', 'indirectStorageBuffer']);

// The private parts of the builder that this patch needs.
interface NamedBuffers {
  hvcBufferNames?: Map<object, string>;
  getUniformFromNode(node: object, type: string, shaderStage: string, name?: string | null): unknown;
}
const proto = WGSLNodeBuilder.prototype as unknown as NamedBuffers;
const base = proto.getUniformFromNode;

proto.getUniformFromNode = function (this: NamedBuffers, node, type, shaderStage, name = null) {
  if (!name && BUFFERS.has(type)) {
    const names = this.hvcBufferNames ??= new Map();
    name = names.get(node) ?? `hvcBuffer${names.size}`;
    names.set(node, name);
  }
  return base.call(this, node, type, shaderStage, name);
};
