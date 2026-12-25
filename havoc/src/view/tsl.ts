// Short names for shader node types.
import type { Color, Node, StorageBufferNode, TextureNode, UniformNode } from 'three/webgpu';

export type F = Node<'float'>;
export type V2 = Node<'vec2'>;
export type V3 = Node<'vec3'>;
export type V4 = Node<'vec4'>;
export type C = Node<'color'>;
// A plain number is a constant in the shader.
export type Num = F | number;
export type UF = UniformNode<'float', number>;
export type Tex = TextureNode;
export type Buf<T extends string> = StorageBufferNode<T>;

// WGSL has one type for both; only the typings tell them apart.
export const rgb = (c: C | V3): V3 => c as V3;

export type UC = UniformNode<'color', Color>;
// A live setting: a number or a colour.
export type Dial = UF | UC;
export const isColour = (u: Dial): u is UC => typeof u.value !== 'number';
