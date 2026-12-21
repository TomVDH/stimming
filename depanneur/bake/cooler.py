"""Run with Blender -b -t 4 -P depanneur/bake/cooler.py from the repo root."""
import math
from pathlib import Path
import random

import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 8
scene.cycles.max_bounces = 3
scene.cycles.use_denoising = True
scene.render.resolution_x = 1536
scene.render.resolution_y = 768
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.quality = 92
scene.render.filepath = str(Path(__file__).resolve().parents[1] / 'cooler.webp')
scene.world = bpy.data.worlds.new('Cold case')
scene.world.color = (.035, .05, .07)
rng = random.Random(251)


def finish(rgb, metal=0, gloss=.38):
    m = bpy.data.materials.new('Enamel')
    m.use_nodes = True
    shader = m.node_tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = (*rgb, 1)
    shader.inputs['Roughness'].default_value = gloss
    shader.inputs['Metallic'].default_value = metal
    return m


steel = finish((.55, .58, .58), .63)
dark = finish((.017, .022, .026))
glass = [finish(c, .28, .13) for c in [(.08, .022, .006), (.008, .089, .024)]]
inks = [finish(c, .23) for c in [
    (.87, .72, .51), (.59, .023, .008), (.85, .42, .018),
    (.008, .047, .19), (.016, .18, .09), (.82, .88, .91)]]


def cube(x, y, z, w, depth, height, m):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z))
    o = bpy.context.object
    o.scale = (w, depth, height)
    o.data.materials.append(m)


def drink(bottle, label, accent, tint):
    body = glass[tint] if bottle else label
    profile = [(0, .026, body), (.006, .032, body), (.04, .032, body),
               (.047, .032, accent), (.104, .032, label), (.111, .032, accent)]
    if bottle:
        profile += [(.13, .032, body), (.143, .029, body), (.168, .015, body),
                    (.184, .014, body), (.205, .013, label), (.217, .012, body),
                    (.218, .015, steel), (.225, .015, accent)]
    else:
        profile += [(.15, .032, label), (.157, .028, steel), (.161, .029, steel)]
    verts, faces, materials = [], [], []
    for j, (z, r, m) in enumerate(profile):
        for i in range(16):
            a = i * math.pi / 8
            verts.append((r * math.sin(a), -r * math.cos(a), z))
            if j:
                n, k = j * 16 + i, j * 16 + (i + 1) % 16
                faces.append((n - 16, k - 16, k, n))
                materials.append(accent if j == 4 and i in (0, 15) else m)
    mesh = bpy.data.meshes.new('Returnable')
    mesh.from_pydata(verts, [], faces)
    for m in dict.fromkeys(materials):
        mesh.materials.append(m)
    for face, m in zip(mesh.polygons, materials):
        face.material_index = mesh.materials.find(m.name)
        face.use_smooth = True
    return mesh


cube(0, .36, .9, 3.6, .04, 1.8, dark)
for j in range(6):
    h = .30 * j
    cube(0, .12, h + .027, 3.6, .42, .028, steel)
    cube(0, -.103, h + .024, 3.6, .025, .045, dark)
    for k in range(12):
        x = -.15 * 11 + k * .3
        label = rng.randrange(6)
        mesh = drink(j in (0, 2, 4, 5), inks[label], inks[0 if label in (1, 3, 4) else 1], k % 2)
        for row in range(3):
            for i in range(4):
                if not row and rng.random() < .085:
                    continue
                o = bpy.data.objects.new('Stock', mesh)
                scene.collection.objects.link(o)
                o.location = (x + (i - 1.5) * .071, row * .075 + rng.uniform(0, .02), h + .041)
                o.rotation_euler.z = rng.uniform(-.65, .65)
        cube(x, -.119, h + .025, .083, .004, .032, inks[rng.choice([2, 5, 5])])
        cube(x + .01, -.122, h + .025, .045, .002, .01, dark)
for i in range(5):
    x = (i - 2) * .90
    bpy.ops.object.light_add(type='AREA', location=(x, -.32, .95))
    light = bpy.context.object
    light.rotation_euler = Vector((0, 1, 0)).to_track_quat('-Z', 'Y').to_euler()
    light.data.shape = 'RECTANGLE'
    light.data.size, light.data.size_y = .04, 1.72
    light.data.energy = 27
    light.data.color = (.76, .9, 1)
bpy.ops.object.camera_add(location=(0, -5, .9), rotation=(math.pi / 2, 0, 0))
scene.camera = bpy.context.object
scene.camera.data.type = 'ORTHO'
scene.camera.data.ortho_scale = 3.6
bpy.ops.render.render(write_still=True)
