# Shows the full-detail garages alone, to judge their shapes close up.
#   Blender -b --factory-startup -P stage.py -- scene.json pole.json out.blend out-folder [names]
# A name is side, lot and number, as right-3-0; add -roof or -door for a closer view. No name builds all and draws none.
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
part = text[text.index('PLACED = {'):text.index('# The lots draw from their own chance')]
exec(compile(part, __file__, 'exec'))
stuff = Build('Garages', ALLEY, FRAME)
VIEWS, ground_at = {}, []
FRAME.rotation_euler.z = 0
for (s, lot), row in PLACED.items():
    for n, (at, look) in enumerate(row):
        name, wide, y = f"{'right' if s > 0 else 'left'}-{lot}-{n}", look['wide'], -13 + 10.06 * lot + at + look['wide'] / 2
        # Each view: the eye, what it looks at, and the lens.
        z = lane_z(y)
        VIEWS[name] = ((-s * 2.4, y - wide / 2 - 5.0, z + 2.5), (s * 5.2, y - 0.2, z + 1.35), 30)
        VIEWS[name + '-roof'] = ((s * 1.2, y - wide / 2 - 3.6, z + 4.6), (s * 5.6, y, z + 2.5), 32)
        VIEWS[name + '-door'] = ((-s * 0.6, y - 1.6, z + 1.7), (s * 3.6, y - 0.1, z + 1.35), 24)
        if ONLY and not any(o.startswith(name) for o in ONLY):
            continue
        before = len(stuff.f)
        fine_garage(s, y, wide, look['fine'], **{k: v for k, v in look.items() if k not in ('wide', 'fine')})
        print('GARAGE', name, sum(len(p) - 2 for p in stuff.f[before:]), 'triangles')
# The bins: one of each kind, then the blue boxes.
if not ONLY or any(o.startswith(('bins', 'bags')) for o in ONLY):
    r, y = random.Random(4), 9.0
    before = len(stuff.f)
    for i, (body, lid, big, lift, bag) in enumerate((('cart grey', 'lid green', 1, 0, None), ('cart grey', 'lid grey', 0.5, 0, None), ('cart black', 'lid green', 1.5, 0.2, 'bag white'), ('cart old green', 'cart old green', 0.75, 0, None), ('cart blue', 'cart blue', 1, 0, None))):
        kit.cart(kit.Spot(stuff, -1.7 + i * 0.85, y, lane_z(y), -math.pi / 2 + r.uniform(-0.5, 0.5)), r, body, lid, big, lift, bag)
    print('GARAGE one bin', sum(len(p) - 2 for p in stuff.f[before:]) // 5, 'triangles')
    for i in range(2):
        kit.blue_box(kit.Spot(stuff, -0.9 + i * 0.75, y - 0.95, lane_z(y - 0.95), -1.3 - i * 0.5), r)
    for i in range(3):
        kit.paper_bag(kit.Spot(stuff, -0.15 + i * 0.55, y - 1.75 + 0.15 * i, lane_z(y - 1.7), -1.5 + 0.5 * i), r, 0.7 + 0.15 * i)
    z = lane_z(y)
    VIEWS['bags'] = ((0.5, y - 3.3, z + 1.35), (0.35, y - 1.7, z + 0.42), 40)
    VIEWS['bins'] = ((0.5, y - 4.0, z + 1.7), (0.0, y - 0.2, z + 0.42), 34)
    VIEWS['bins-back'] = ((-1.2, y + 2.4, z + 1.5), (0.2, y, z + 0.5), 30)
# Each piece of junk alone, and the wall that some of it leans on. A name is junk, or junk and a piece.
if any(o.startswith('junk') for o in ONLY):
    y = 9.0
    spot = lambda x: kit.Spot(stuff, x, y, lane_z(y), -math.pi / 2, (lane_z(y + 0.3) - lane_z(y - 0.3)) / 0.6)
    PIECES = {'mattress': lambda a, r: junk.mattress(a, r), 'tyres': lambda a, r: (junk.tyre(a, r, (0, 0, 0.10), (0.03, 0.05, 1)), junk.tyre(a, r, (0.42, -0.02, 0.31), (0.1, 1, 0.22))), 'pipe': junk.drain_pipe, 'pot': junk.stone_pot, 'mirror': lambda a, r: junk.round_mirror(a, r, 1.2), 'tarp': junk.tarp_load}
    for i, (name, make) in enumerate(PIECES.items()):
        x, n = -9 + 3.2 * i, len(stuff.f)
        make(spot(x), random.Random(60 + i))
        print('GARAGE junk', name, sum(len(p) - 2 for p in stuff.f[n:]), 'triangles')
        z, near = lane_z(y), 0.55 if name in ('pot', 'tyres', 'pipe') else 1.0
        VIEWS[f'junk-{name}'] = ((x + 0.9 * near, y - 3.4 * near, z + 1.5 * near), (x, y, z + (1.1 if name == 'mirror' else 0.45 * near)), 34)
    # The tent stands on the slope of its own pad.
    if any(o.startswith('junk-carport') for o in ONLY):
        a, n, z = kit.Spot(stuff, 4, 20, lane_z(20), math.pi), len(stuff.f), lane_z(20)
        junk.carport(a, random.Random(66), lambda u, v: lane_z(20 + u) - z)
        print('GARAGE junk carport', sum(len(p) - 2 for p in stuff.f[n:]), 'triangles')
        VIEWS['junk-carport'] = ((-0.6, 13.6, z + 3.4), (4.0, 20.1, z + 1.1), 30)
        VIEWS['junk-carport-board'] = ((1.6, 17.6, z + 1.6), (2.6, 21.3, z + 0.3), 34)
# One run of each kind of fence, on the slope of the alley. A name is fence, or fence and a kind.
if any(o.startswith('fence') for o in ONLY):
    for i, kinds in enumerate((('old',), ('lattice',), ('slat',), ('block',), ('reed',), ('link',), ('old', 'old', 'lattice', 'old'))):
        x, n = 20 + 9 * i, len(stuff.f)
        kit.fence(stuff, random.Random(40 + i), 1, x, 9, 13 if i < 6 else 18.4, lane_z, 1.7 if i < 6 else 1.0, kinds, i in (0, 1, 2))
        print('GARAGE fence', kinds, sum(len(p) - 2 for p in stuff.f[n:]), 'triangles')
        name = f'fence-{kinds[0]}' if i < 6 else 'fence-mixed'
        VIEWS[name] = ((x - 3.4, 9.2, lane_z(9.2) + 1.5), (x, 11.2, lane_z(11.2) + 0.85), 26) if i < 6 else ((x - 4.6, 7.4, lane_z(7.4) + 1.6), (x, 13.2, lane_z(13.2) + 0.5), 26)
        ground_at.append(x)
# The houses, each on flat ground with room round it. A name is house-box, or house-box-roof.
if any(o.startswith('house') for o in ONLY):
    for i, kind in enumerate(HOMES):
        x, y, n = 60 + 22 * (i % 3), -60 + 30 * (i // 3), len(stuff.f)
        look = dict(HOMES[kind][0])
        look['tones'] = TABS[look['tones']]
        houses.KINDS[kind](Lot(stuff, 1, x, y, 0), random.Random(300 + i), look, 1.5)
        print('GARAGE', kind, sum(len(p) - 2 for p in stuff.f[n:]), 'triangles')
        # The view from the alley, on the side of the eye.
        VIEWS[f'house-{kind}'] = ((x - 17, y - 14, 6.5), (x - 1.5, y, 4.0), 27 if kind == 'porch' else 34)
        VIEWS[f'house-{kind}-roof'] = ((x - 14, y - 12, 13), (x, y, 6.0), 40)
stuff.done()
ground = Build('Ground', LAND)
for k in range(24):
    y0, y1 = 2.5 * k, 2.5 * k + 2.5
    ground.face([(-13, y0, lane_z(y0) - 0.02), (13, y0, lane_z(y0) - 0.02), (13, y1, lane_z(y1) - 0.02), (-13, y1, lane_z(y1) - 0.02)], 'old concrete')
for k in range(10):
    if ground_at:
        y0, y1 = 4 + 2.5 * k, 6.5 + 2.5 * k
        ground.face([(13, y0, lane_z(y0) - 0.01), (90, y0, lane_z(y0) - 0.01), (90, y1, lane_z(y1) - 0.01), (13, y1, lane_z(y1) - 0.01)], 'old concrete')
ground.face([(30, -90, 0), (140, -90, 0), (140, 18, 0), (30, 18, 0)], 'old concrete')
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
scene.cycles.device, scene.cycles.samples, scene.cycles.use_denoising = 'GPU', 28, True
scene.render.resolution_x, scene.render.resolution_y = 960, 600
scene.render.image_settings.file_format = 'JPEG'
scene.view_settings.view_transform = 'AgX'
for name, (p, q, lens) in VIEWS.items():
    if name not in ONLY:
        continue
    p, q = Vector(p), Vector(q)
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
