OLD_LAMP = ('tail', 'prism', '6162964', '9277836', '12064298', '15330020')
exec(open(BOX + '/lib.py').read()); exec(open(BOX + '/panels.py').read()); exec(open(BOX + '/frames.py').read()); exec(open(BOX + '/lamps.py').read()); exec(open(BOX + '/mirror.py').read()); exec(open(BOX + '/grille.py').read()); exec(open(BOX + '/wiper.py').read()); exec(open(BOX + '/cabin.py').read()); exec(open(BOX + '/roof.py').read())
def put(K, name, wire=True, solid=True):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if name not in [q.name for q in bpy.context.scene.collection.children]: bpy.context.scene.collection.children.link(c)
    for o in list(c.objects): bpy.data.objects.remove(o)
    m = bpy.data.materials.get('panel paint') or bpy.data.materials.new('panel paint'); m.diffuse_color = (.03, .25, .19, 1); n = 0
    body = build(K); pane = next(o for o in body if o.name.split('.')[0] == 'windscreen'); q_ = next(o for o in body if o.name.split('.')[0] == 'body side and roof'); globals()['BODY'] = BVHTree.FromPolygons([v.co for v in q_.data.vertices], [p.vertices[:] for p in q_.data.polygons])
    for o in body + frames(K) + taillamps(K) + headlamps(K) + sidemirrors(K) + grille(K) + wipers(K, pane) + cabin(K) + sunroof(K) + heater(K) + rear_plate():
        g = ('glass' in o.name or ('window' in o.name and 'frame' not in o.name) or o.name.startswith('windscreen')) and 'seal' not in o.name; w = bpy.data.materials.get('panel glass') or bpy.data.materials.new('panel glass'); w.diffuse_color = (.35, .5, .55, 1); br = bpy.data.materials.get('panel bright') or bpy.data.materials.new('panel bright'); br.diffuse_color = (.8, .82, .85, 1); bl = bpy.data.materials.get('panel black') or bpy.data.materials.new('panel black'); bl.diffuse_color = (.03, .03, .035, 1); c.objects.link(o); None if o.get('coats') else o.data.materials.append(w if g else bl if o.name.startswith(('sill', 'windscreen seal', 'front window frame', 'rear window frame', 'rear window seal', 'seam backing')) else br if o.name.startswith('trim') else m); n += len(o.data.polygons); q = [len(p.vertices) for p in o.data.polygons]; print(o.name, len(q), 'quads', q.count(4)); o.show_wire = wire; o.show_all_edges = wire
        if o.get('inner'): li = bpy.data.materials.get('panel lining') or bpy.data.materials.new('panel lining'); li.diffuse_color = (.46, .43, .33, 1); o.data.materials.append(li); o.data.materials.append(bl)
        if o.get('left'):
            for v in o.data.vertices: v.co.y = -v.co.y
            o.data.flip_normals(); continue
        if o.get('whole'): continue
        r = o.modifiers.new('other half', 'MIRROR'); r.use_axis = (False, True, False); r.use_clip = True; r.merge_threshold = 1e-4
        if o.get('two coats'): fr = bpy.data.materials.get('panel frit') or bpy.data.materials.new('panel frit'); fr.diffuse_color = (.01, .01, .012, 1); o.data.materials.append(fr)
        if solid and not o.get('solid'): t = o.modifiers.new('thickness', 'SOLIDIFY'); t.thickness = .004; t.offset = -1; t.use_even_offset = False; t.thickness_clamp = 1; t.use_thickness_angle_clamp = True
        if o.get('shell'): t = o.modifiers.new('thickness', 'SOLIDIFY'); t.thickness = o['shell']; t.offset = -1; t.use_even_offset = False; t.thickness_clamp = 1; t.use_thickness_angle_clamp = True
        if o.get('solid'): continue
        h = o.modifiers.new('edges', 'BEVEL'); h.width = .0005 if o.name.startswith('body side') else .0009; h.segments = 2; h.limit_method = 'ANGLE'; h.angle_limit = 1.0; h.harden_normals = True
    print(name, 'half', n)
for q in bpy.data.collections:
    if q.name in ('LOD0', 'LOD1', 'LOD2', 'LOD3', 'source', 'clean'): q.hide_viewport = True
o = bpy.data.objects.get('open edges (faults)')
if o: bpy.data.objects.remove(o)
put(4, 'panels'); put(2, 'panels LoD 1'); put(1, 'panels LoD 2')
for n in ('panels LoD 1', 'panels LoD 2'): bpy.data.collections[n].hide_viewport = True
# The parts that are not redone yet, from the old model.
c = bpy.data.collections.get('old parts, to redo') or bpy.data.collections.new('old parts, to redo')
if c.name not in [k.name for k in bpy.context.scene.collection.children]: bpy.context.scene.collection.children.link(c)
for o in list(c.objects): bpy.data.objects.remove(o)
car = json.load(open(BOX + '/tag.json')); co = []; F = []; mi = []; me = bpy.data.meshes.new('old parts'); tone = {'dark': (.03, .03, .035), 'bright': (.75, .77, .8), 'tail': (.6, .03, .05), 'prism': (.8, .8, .78), 'chrome': (.8, .82, .85), 'beam': (.8, .82, .85), 'amber': (.9, .35, .05), 'ruby': (.6, .05, .06)}
for k, (m, o) in enumerate((m, o) for m, o in car.items() if not m.startswith(('s:', 'seam')) and m not in ('paint', *OLD_LAMP)):
    t = bpy.data.materials.get('old ' + m) or bpy.data.materials.new('old ' + m); t.diffuse_color = (*tone.get(m, (.35, .34, .31)), 1); me.materials.append(t); P = o['p']
    for i in range(0, len(P), 9): F.append((len(co), len(co) + 1, len(co) + 2)); mi.append(k); co += [(P[i + j], -P[i + j + 2], P[i + j + 1]) for j in (0, 3, 6)]
# The old frames and trim go. The new ones stand in their place.
way = [q for o in bpy.data.collections['panels'].objects if o.name.startswith('trim') for q in (v.co for v in o.data.vertices)]
from mathutils.kdtree import KDTree
near = KDTree(len(way)); [near.insert(q, i) for i, q in enumerate(way)]; near.balance(); keys = [m for m in car if not m.startswith(('s:', 'seam')) and m not in ('paint', *OLD_LAMP)]; keep = []; gone = {}
for i, f in enumerate(F):
    p = sum((Vector(co[j]) for j in f), Vector()) / 3; h = Vector((p.x, -abs(p.y), p.z)); name = keys[mi[i]]
    old = (name in ('bright', 'chrome') and near.find(h)[2] < .02) or (name == 'dark' and -1.25 < h.x < .74 and .89 < h.z < 1.37 and SKIN.find_nearest(h)[3] < .012 and h.y < -.45 and not (.5 < h.x < .66 and .915 < h.z < 1))
    # The old headlamp goes as a whole. The grille beside it stays.
    old = old or (name in ('beam', 'frost', 'bright', 'amber', 'dark', '15330797', '16747024', '16761706') and p.x > 1.66 and .565 < p.z < .765 and abs(p.y) > .331 + (p.z - .579) * .21)
    old = old or (name == 'plate' and p.x < 0)
    # The old cabin.
    old = old or name in ('4933697', '9275258', 'steel') and p.y > -.72 and abs(p.y) < .72 and p.z > .38 or name == 'chrome' and p.z > 1.2 or name == '10722704' and .44 < p.z < .88 and .69 < abs(p.y) < .73 or name == 'dark' and max(abs(co[j][1]) for j in f) < .706 and -1.5 < p.x < .66 and .40 < p.z < 1.29
    # The old line of the fuel door.
    old = old or (name == 'dark' and -1.6 < p.x < -1.39 and .72 < p.z < .9 and abs(p.y) > .78)
    # The old wipers and washer jets.
    old = old or (name == 'dark' and ((.76 < p.x < .985 and p.z > .895 and abs(p.y) < .7) or (1.07 < p.x < 1.11 and p.z > .9 and .24 < abs(p.y) < .28)))
    # The old grille with its badge.
    old = old or (name in ('bright', 'dark', 'tyre', '6711659', '3486255') and p.x > 2.0 and .55 < p.z < .675 and abs(p.y) < .345)
    # The old side mirrors.
    old = old or (name in ('dark', 'chrome') and .44 < p.x < .6 and .905 < p.z < 1.06 and abs(p.y) > .715)
    # The old sunroof panel, and the old strips along the roof.
    nth = i - next(k for k in range(len(mi)) if mi[k] == mi[i]) if name == 'dark' and p.z > 1.33 else -1; old = old or name == 'roof' or 3663 <= nth < 3767 or 8262 <= nth < 8366 or 12090 <= nth < 12618
    # The old lining of the roof and the pillars. The body's inner skin stands in its place.
    old = old or name == '10722704' and p.z > .86 and -1.4 < p.x < .9 and abs(p.y) < .80
    # Old bits of trim and frame at the rear lower corner of the side windows. The new corner stands in another place.
    old = old or name in ('bright', 'chrome', 'dark') and -1.31 < p.x < -1.17 and .915 < p.z < 1.10 and abs(p.y) > .6
    if old: gone.setdefault(name, []).append(i - next(k for k in range(len(mi)) if mi[k] == mi[i]))
    else: keep.append(i)
F = [F[i] for i in keep]; mi = [mi[i] for i in keep]; json.dump(gone, open(BOX + '/gone.json', 'w')); print('old faces out', {k: len(v) for k, v in gone.items()})
me.from_pydata(co, [], F); me.polygons.foreach_set('material_index', mi); o = bpy.data.objects.new('old parts', me); c.objects.link(o)
src = bpy.data.objects.get('LOD0_wheel')
for x in (1.31, -1.31):
    for z in (1, -1): w = src.copy(); w.name = 'old wheel'; c.objects.link(w); w.hide_set(False); w.location = (x, -z * .735, .298); w.rotation_euler = (0, 0, 0 if z > 0 else math.pi)
bpy.ops.wm.save_mainfile()
