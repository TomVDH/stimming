import bmesh
for c in ('panels', 'panels LoD 1', 'panels LoD 2', 'wheels', 'wheels LoD 1', 'wheels LoD 2'):
    col = bpy.data.collections[c]; was = col.hide_viewport; col.hide_viewport = False; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); a = b = 0; bad = []
    for o in col.objects:
        bm = bmesh.new(); bm.from_object(o, dg); x = sum(len(e.link_faces) == 1 for e in bm.edges); y = sum(len(e.link_faces) > 2 for e in bm.edges); a += x; b += y; bm.free()
        if x or y: bad.append((o.name, x, y))
    col.hide_viewport = was; print(c, len(col.objects), 'parts: open', a, 'over-full', b, bad)
bpy.ops.wm.save_mainfile()
