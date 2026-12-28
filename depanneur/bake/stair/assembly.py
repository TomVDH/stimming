"""The whole corner as one Blender file to open and work on: named collections, the views, the door on its hinge.
Run by build.py in the mode assembly. inside.bin and inside.json come from context.mjs.
"""
import json
import math

import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Vector

from kit import mesh, only, paint, world

HINGE, CUT = -.5, 1.9
TINT = {'street': (1, .6, .26), 'tubes': (.85, .95, .82), 'sign': (1, .93, .75), 'neon': (1, .06, .03)}
FPS = 24


def shelf(name, objects, parent=None):
    """Moves objects to a collection of their own."""
    c = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    for o in objects:
        for old in list(o.users_collection):
            old.objects.unlink(o)
        c.objects.link(o)
    return c


def split_door(front):
    """Takes the door out of the shop front. Its origin is the hinge. The box is the one in src/scene/baked.ts."""
    frame = (Matrix.Translation((-CUT / 2, 0, -CUT / 2)) @ Matrix.Rotation(math.pi / 4, 4, 'Y')).inverted()
    door = front.copy()
    door.data = front.data.copy()
    door.name = door.data.name = 'Door'
    bpy.context.scene.collection.objects.link(door)
    for o, keep in ((front, False), (door, True)):
        bm = bmesh.new()
        bm.from_mesh(o.data)
        gone = []
        for f in bm.faces:
            p = [frame @ Vector((v.co.x, v.co.z, -v.co.y)) for v in f.verts]
            on = all(abs(q.x) < .5015 and .323 < q.y < 2.547 and -.05 < q.z < .14 for q in p)
            on = on and not (min(q.y for q in p) > 2.53 and max(q.z for q in p) > .0405)
            if on != keep:
                gone.append(f)
        bmesh.ops.delete(bm, geom=gone, context='FACES')
        bm.to_mesh(o.data)
        bm.free()
    hinge = Vector(world(frame.inverted() @ Vector((HINGE, 0, 0))))
    door.data.transform(Matrix.Translation(-hinge))
    door.location = hinge
    return door


def swing(door, gust):
    """The gust of the opening, as keys: blown() in src/opening.ts."""
    for f in range(0, 136, 3):
        s = max(0, f / FPS - gust['at'])
        door.rotation_euler.z = gust['wide'] * (1 - math.exp(-2.4 * s) * (math.cos(2.6 * s) + 2.4 / 2.6 * math.sin(2.6 * s)))
        door.keyframe_insert('rotation_euler', index=2, frame=f + 1)


def camera(name, pos, aim, fov, roll=0):
    cam = bpy.data.cameras.new(name)
    cam.sensor_fit, cam.angle, cam.clip_start, cam.clip_end = 'VERTICAL', math.radians(fov), .05, 200
    o = bpy.data.objects.new(name, cam)
    o.location = world(pos)
    turn = (Vector(world(aim)) - o.location).to_track_quat('-Z', 'Y').to_matrix()
    o.rotation_euler = (turn @ Matrix.Rotation(roll, 3, 'Z')).to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o


def save(ctx, out, samples, groups, parts):
    """parts: the objects of each collection, by name. 'Shop front' starts with the front itself."""
    scene, info = bpy.context.scene, json.loads((ctx / 'inside.json').read_text())
    data, room = np.fromfile(ctx / 'inside.bin', np.float32), []
    for part in info['parts']:
        p = data[part['at']:part['at'] + part['n']].reshape(-1, 3)
        p = np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
        m = paint(part['name'], part['color'], .7)
        if part['glow']:
            m.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (*part['color'], 1)
            m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1
        room.append(mesh(part['name'], p.tolist(), np.arange(len(p)).reshape(-1, 3).tolist(), m))
    door = split_door(parts['Shop front'][0])
    swing(door, info['gust'])
    parts = {**parts, 'Door': [door], 'Shop inside, from the toy': room}
    for name, objects in parts.items():
        shelf(name, objects)
    lights = shelf('Lights', [])
    only(groups, None)
    for k, lamps in groups.items():
        for n, o in enumerate(lamps):
            o.name = f'{k} {n + 1}'
            if o.type == 'LIGHT':
                o.data.color = TINT[k]
            else:
                o.data.materials[0].node_tree.nodes['Emission'].inputs['Color'].default_value = (*TINT[k], 1)
        if lamps:
            shelf(f'Light: {k}', lamps, lights)
    # The light boxes show. Their letters are drawn in the toy.
    for o in groups['sign'][:3]:
        o.visible_camera = True
    sky = scene.world.node_tree.nodes['Background']
    sky.inputs[0].default_value, sky.inputs[1].default_value = (.62, .40, .40, 1), .014
    views = {c['name']: camera(c['name'], c['pos'], c['aim'], c['fov'], c.get('roll', 0)) for c in info['cameras']}
    shelf('Cameras', views.values())
    scene.render.fps, scene.frame_start, scene.frame_end = FPS, 1, 135
    scene.cycles.samples, scene.cycles.use_denoising = samples, True
    scene.view_settings.view_transform, scene.view_settings.exposure = 'AgX', 1.2
    scene.render.resolution_x, scene.render.resolution_y = 1280, 960
    scene.camera = views['Opening: door']
    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(out / 'Depanneur.blend'), compress=True)
    # The room is far brighter than the street.
    for name, frame, stops in (('View: Crossing', 1, 1.2), ('View: Inside', 1, -.9), ('Opening: door', 90, -1.1)):
        scene.frame_set(frame)
        scene.view_settings.exposure = stops
        scene.camera = views[name]
        scene.render.filepath = str(out / f"{name.split(': ')[1]}.png")
        bpy.ops.render.render(write_still=True)
