import json
exec(open(BOX + '/lib.py').read()); exec(open(BOX + '/wheel.py').read())
for nm, K in (('wheels', 3), ('wheels LoD 1', 2), ('wheels LoD 2', 1)):
    c = bpy.data.collections.get(nm) or bpy.data.collections.new(nm)
    if nm not in [q.name for q in bpy.context.scene.collection.children]: bpy.context.scene.collection.children.link(c)
    for o in list(c.objects): bpy.data.objects.remove(o)
    r, k = rim(K), cap(min(2, K))
    r.data.materials.append(coat('rim', (.60, .58, .54))); k.data.materials.append(coat('cap', (.66, .65, .62))); parts = [r, k] + rest(K); faces = 0
    for o in parts:
        bm = bmesh.new(); bm.from_mesh(o.data); bad = [sum(len(e.link_faces) == 1 for e in bm.edges), sum(len(e.link_faces) > 2 for e in bm.edges)]; t = sum(len(f.verts) - 2 for f in bm.faces); faces += t
        print(nm, o.name, 'triangles', t, 'quads', sum(len(f.verts) == 4 for f in bm.faces), '/', len(bm.faces), 'open', bad[0], 'over-full', bad[1])
    print(nm, 'one wheel', faces)
    for x in (1.31, -1.31):
        for z in (1, -1):
            for o in parts: w = o if x > 0 and z > 0 else o.copy(); c.objects.link(w); w.location = (x, -z * .735, .298); w.rotation_euler = (0, 0, 0 if z > 0 else math.pi)
    c.hide_viewport = nm != 'wheels'
for o in bpy.data.collections['old parts, to redo'].objects:
    if o.name.startswith('old wheel'): o.hide_set(True)
