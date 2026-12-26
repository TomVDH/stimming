# The look, the colour mode, the name tag and the levels of one run.
LOOK = 'basic_grey.exr'; COLOUR = 'MATERIAL'; TAG = 'paint'; LEVELS = [0, 1, 2]
import bpy, os
from mathutils import Vector, Euler
import math
OUT = BOX + '/views'
sc = bpy.context.scene; r = sc.render; sh = sc.display.shading; vl = bpy.context.view_layer
keep = dict(engine=r.engine, x=r.resolution_x, y=r.resolution_y, pct=r.resolution_percentage, cam=sc.camera, film=r.film_transparent, path=r.filepath, fmt=r.image_settings.file_format, light=sh.light, studio=sh.studio_light, ctype=sh.color_type, cav=sh.show_cavity, aa=sc.display.render_aa, one=tuple(sh.single_color))
cols = {c.name: (c.hide_render, vl.layer_collection.children[c.name].exclude) for c in sc.collection.children}
0 and print('MATCAPS', [s.name for s in bpy.context.preferences.studio_lights if s.type == 'MATCAP'])
mats = {}
for c in ('panels', 'panels LoD 1', 'panels LoD 2'):
    for o in bpy.data.collections[c].objects:
        for m in o.data.materials: mats[m.name if m else None] = tuple(round(x, 2) for x in m.diffuse_color) if m else None
        if not o.data.materials: mats['NONE ' + o.name.split('.')[0]] = tuple(round(x, 2) for x in o.color)

cam = bpy.data.cameras.new('ortho probe'); cam.type = 'ORTHO'; ob = bpy.data.objects.new('ortho probe', cam); sc.collection.objects.link(ob)
try:
    r.engine = 'BLENDER_WORKBENCH'; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.resolution_percentage = 100; sc.camera = ob
    sh.light = 'MATCAP'; sh.studio_light = LOOK; sh.color_type = COLOUR; sh.show_cavity = COLOUR == 'MATERIAL'; sh.cavity_type = 'BOTH'; sh.single_color = (.8, .8, .8); sc.display.render_aa = '8'
    PX = 1333
    # name, place of the camera, its turn, width and height of the view in metres, its middle.
    VIEWS = [('left', (0, 10, .7), (90, 0, 180), 4.7, 1.6), ('right', (0, -10, .7), (90, 0, 0), 4.7, 1.6), ('front', (10, 0, .7), (90, 0, 90), 1.95, 1.6), ('rear', (-10, 0, .7), (90, 0, -90), 1.95, 1.6), ('top', (0, 0, 10), (0, 0, 0), 4.7, 1.95), ('under', (0, 0, -10), (180, 0, 180), 4.7, 1.95)]
    for k in LEVELS:
        want = {('panels', 'panels LoD 1', 'panels LoD 2')[k], ('wheels', 'wheels LoD 1', 'wheels LoD 2')[k]}
        for c in sc.collection.children: c.hide_render = c.name not in want; vl.layer_collection.children[c.name].exclude = c.name not in want
        for name, at, turn, w, h in VIEWS:
            ob.location = at; ob.rotation_euler = Euler([math.radians(a) for a in turn]); cam.ortho_scale = max(w, h); cam.clip_start = .1; cam.clip_end = 30
            r.resolution_x = round(w * PX); r.resolution_y = round(h * PX); r.filepath = f'{OUT}/{TAG}-lod{k}-{name}.png'; bpy.ops.render.render(write_still=True); print('WROTE', r.filepath)
finally:
    for c in sc.collection.children: c.hide_render, vl.layer_collection.children[c.name].exclude = cols[c.name]
    r.engine = keep['engine']; r.resolution_x = keep['x']; r.resolution_y = keep['y']; r.resolution_percentage = keep['pct']; sc.camera = keep['cam']; r.film_transparent = keep['film']; r.filepath = keep['path']; r.image_settings.file_format = keep['fmt']
    sh.light = keep['light']; sh.studio_light = keep['studio']; sh.color_type = keep['ctype']; sh.show_cavity = keep['cav']; sh.single_color = keep['one']; sc.display.render_aa = keep['aa']
    bpy.data.objects.remove(ob); bpy.data.cameras.remove(cam)
