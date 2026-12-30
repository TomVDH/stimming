// The diorama kit expands every triangle when it joins the block.
import { BufferAttribute } from 'three';
import type { BufferGeometry, Mesh } from 'three';

/** Call from begin(), after the rays read tones by triangle offset. */
export function indexBlock(meshes: readonly Mesh[]) {
  for (const { geometry } of meshes) indexCorners(geometry);
}

function indexCorners(g: BufferGeometry) {
  const { position, normal, color, aTone } = g.attributes;
  if (g.index || position?.itemSize !== 3 || normal?.itemSize !== 3 || color?.itemSize !== 3 || aTone?.itemSize !== 1) return;
  const attrs = Object.entries(g.attributes);
  if (attrs.length !== 4 || attrs.some(([, a]) => !(a instanceof BufferAttribute) || !(a.array instanceof Float32Array))) return;
  const count = position.count;
  if (count < 256) return;
  const p = position.array, n = normal.array, c = color.array, tone = aTone.array;
  const index = new Uint32Array(count), source = new Uint32Array(count);
  let unique = 0;
  for (let i = 0; i < count; i++) {
    // Four recent corners cover a quad or a spray of leaves.
    const a = i * 3, first = Math.max(0, unique - 4);
    let j = unique - 1;
    for (; j >= first; j--) {
      const v = source[j], b = v * 3;
      if (p[a] === p[b] && p[a + 1] === p[b + 1] && p[a + 2] === p[b + 2]
        && n[a] === n[b] && n[a + 1] === n[b + 1] && n[a + 2] === n[b + 2]
        && tone[i] === tone[v] && c[a] === c[b] && c[a + 1] === c[b + 1] && c[a + 2] === c[b + 2]) break;
    }
    if (j < first) { j = unique++; source[j] = i; }
    index[i] = j;
  }
  // Keep the expanded mesh if indices would cost more than they save.
  const small = unique < 65536;
  const bytes = attrs.reduce((sum, [, a]) => sum + a.itemSize * a.array.BYTES_PER_ELEMENT, 0);
  if ((count - unique) * bytes <= count * (small ? 2 : 4)) return;
  // Release the buffers used for the overhead view before replacing them.
  g.dispose();
  for (const [name, attr] of attrs) {
    const w = attr.itemSize, values = new Float32Array(unique * w);
    for (let j = 0; j < unique; j++) {
      const from = source[j] * w;
      for (let k = 0; k < w; k++) values[j * w + k] = attr.array[from + k];
    }
    g.setAttribute(name, new BufferAttribute(values, w));
  }
  g.setIndex(new BufferAttribute(small ? new Uint16Array(index) : index, 1));
}
