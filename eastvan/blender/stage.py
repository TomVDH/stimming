# Shows one full-detail garage alone, to judge its shape close up.
#   Blender -b --factory-startup -P stage.py -- scene.json pole.json out.blend out-folder [names of views]
# The light here is only for the check. The page lights the alley.
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT, ONLY = ARGS[3], ARGS[4:]
sys.argv = sys.argv[:sys.argv.index('--') + 1] + [*ARGS[:3], os.path.join(OUT, 'x.png'), '900', '32']
# The materials and the builders come from build.py, up to the first house.
__file__ = os.path.join(HERE, 'build.py')
text = open(__file__).read()
exec(compile(text[:text.index('# The scene is arranged by eye.')], __file__, 'exec'))
part = text[text.index('def door(s, y, wide, z, kind):'):text.index('def ivy(x, y0, y1')]
exec(compile(part, __file__, 'exec'))
stuff = Build('Garage', ALLEY, FRAME)
Y = 19.4
fine_garage(1, Y, 3.7, 3, new=(0.7, 1.55, 0.3, 1.5))
ob = stuff.done()
print('GARAGE', sum(len(p.vertices) - 2 for p in ob.data.polygons), 'triangles')
FRAME.rotation_euler.z = 0
floor = lane_z(Y)
ground = Build('Ground', LAND)
# The slope of the alley, so the footing shows as it will.
ground.face([(x, y, lane_z(min(28, max(11, y))) - 0.03) for x, y in ((-12, 5), (22, 5), (22, 34), (-12, 34))], 'old concrete')
ground.done()
sun = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN'))
sun.data.energy, sun.data.angle, sun.rotation_euler = 3.2, 0.02, (math.radians(48), 0, math.radians(-52))
RIG.objects.link(sun)
world = bpy.data.worlds.new('Sky')
scene.world, world.use_nodes = world, True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.68, 0.9, 1)
world.node_tree.nodes['Background'].inputs[1].default_value = 0.8
cam = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
RIG.objects.link(cam)
scene.camera = cam
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'METAL'
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == 'METAL'
scene.cycles.device, scene.cycles.samples, scene.cycles.use_denoising = 'GPU', 40, True
scene.render.resolution_x, scene.render.resolution_y = 1280, 800
scene.render.image_settings.file_format = 'JPEG'
scene.view_settings.view_transform = 'AgX'
# Each view: the eye, what it looks at, and the lens. z is over the floor.
VIEWS = {
    'whole': ((-2.6, 12.2, 1.7), (5.2, 19.6, 1.5), 30), 'door': ((0.2, 18.0, 1.6), (3.6, 19.5, 1.35), 30), 'side': ((4.4, 12.6, 1.9), (6.2, 17.5, 1.5), 32),
    'roof': ((2.2, 15.2, 4.4), (5.6, 18.6, 2.6), 40), 'eave': ((2.7, 15.6, 1.5), (4.1, 17.7, 2.4), 45), 'hinge': ((2.3, 18.9, 1.3), (3.55, 19.4, 1.2), 50),
}
for name, (p, q, lens) in VIEWS.items():
    if ONLY and name not in ONLY:
        continue
    p, q = (Vector((v[0], v[1], v[2] + floor)) for v in (p, q))
    cam.location, cam.rotation_euler, cam.data.lens = p, (q - p).to_track_quat('-Z', 'Y').to_euler(), lens
    scene.render.filepath = os.path.join(OUT, f'{name}.jpg')
    bpy.ops.render.render(write_still=True)
# Plain colours for the solid view, for a look by hand.
for m in bpy.data.materials:
    c = json.loads(m.get('spec', '{}'))
    c = c.get('color') or c.get('b')
    if c:
        m.diffuse_color = (*c[:3], 1)
bpy.ops.wm.save_as_mainfile(filepath=ARGS[2], compress=True)
