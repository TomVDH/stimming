# Exports a Blender diorama to a glb for the FX lab stage (stimming-eop7).
import bpy, sys
# Run: blender -b <scene>_wide_fable.blend --python tools/diorama-export.py -- <out.glb>
# Then: npx @gltf-transform/cli@4 optimize <out.glb> shaderbench/diorama/<scene>.glb --compress meshopt --simplify false
out = sys.argv[sys.argv.index("--") + 1]
# Volumes do not export to glTF: the fog boxes go.
for o in list(bpy.data.objects):
    if o.type == "MESH" and any(s.material and s.material.node_tree and any(n.type == "PRINCIPLED_VOLUME" for n in s.material.node_tree.nodes) for s in o.material_slots):
        print("DROP", o.name); bpy.data.objects.remove(o)
# glTF has no area lights; the sky fill becomes a hemisphere light in three.
if "Sky_Fill" in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects["Sky_Fill"])
for L in bpy.data.lights:
    if L.type == "AREA": L.type = "POINT"
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_apply=True, export_lights=True,
    export_cameras=True, export_yup=True)
