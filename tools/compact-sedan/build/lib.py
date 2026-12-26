import bpy, bmesh, collections, time
def view():
    win = bpy.context.window_manager.windows[0]; area = next(a for a in win.screen.areas if a.type == 'VIEW_3D'); return win, area, next(r for r in area.regions if r.type == 'WINDOW')
def only(ob, wire=True):
    for o in bpy.context.view_layer.objects:
        if o.name != ob.name: o.hide_set(True)
    ob.hide_set(False); ob.show_wire = wire; ob.show_all_edges = wire
    for q in bpy.context.selected_objects: q.select_set(False)
def make_manifold(bm):
    """Two faces at each edge, one fan at each corner, and all faces looking the same way."""
    for _ in range(6):
        bad = [e for e in bm.edges if len(e.link_faces) > 2]
        if not bad: break
        bmesh.ops.delete(bm, geom=list({min(e.link_faces, key=lambda f: f.calc_area()) for e in bad}), context='FACES')
    bmesh.ops.delete(bm, geom=[e for e in bm.edges if not e.link_faces], context='EDGES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    n = 0
    for v in list(bm.verts):
        left = set(v.link_faces); fans = []
        while left:
            st = [left.pop()]; fan = set(st)
            while st:
                f = st.pop()
                for e in f.edges:
                    if v in e.verts:
                        for h in e.link_faces:
                            if h in left: left.discard(h); fan.add(h); st.append(h)
            fans.append(fan)
        for fan in fans[1:]:
            w = bm.verts.new(v.co); n += 1
            for f in list(fan):
                vs = [w if q is v else q for q in f.verts]; m = f.material_index; g = bm.faces.new(vs); g.material_index = m; g.smooth = True; bm.faces.remove(f)
    bmesh.ops.delete(bm, geom=[e for e in bm.edges if not e.link_faces], context='EDGES')
    return n
def islands(bm):
    bm.faces.index_update(); seen = set(); out = []
    for f in bm.faces:
        if f in seen: continue
        st = [f]; seen.add(f); p = []
        while st:
            g = st.pop(); p.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h not in seen: seen.add(h); st.append(h)
        out.append(p)
    return sorted(out, key=lambda p: -sum(f.calc_area() for f in p))
