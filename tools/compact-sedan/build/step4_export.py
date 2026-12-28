import json, array
dg = bpy.context.evaluated_depsgraph_get(); hid = {}
for k, c in enumerate(('panels', 'panels LoD 1', 'panels LoD 2')):
    out = {}; col = bpy.data.collections[c]; was = col.hide_viewport; col.hide_viewport = False; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    lamp = {}
    for o in [o for o in col.objects if o.get('coats')]:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); cn = me.corner_normals; uv = me.uv_layers['uv'].data; tn = me.attributes['tone'].data; names = [m.name.replace('lamp ', '') for m in me.materials]
        for t in me.loop_triangles:
            P, Q, U, T = lamp.setdefault(names[t.material_index], ([], [], [], []))
            for v, l in zip(t.vertices, t.loops): a = me.vertices[v].co; b = cn[l].vector; P += (a.x, a.z, -a.y); Q += (b.x, b.z, -b.y); U += tuple(uv[l].uv); T.append(tn[l].value)
        e.to_mesh_clear()
    with open(BOX + f'/lamp{k}.json', 'w') as f: json.dump({m: {'p': [round(x, 6) for x in P], 'n': [round(x, 4) for x in Q], 'u': [round(x, 3) for x in U], 't': [round(x, 3) for x in T]} for m, (P, Q, U, T) in lamp.items()}, f)
    print(c, 'lamps', {m: len(v[0]) // 9 for m, v in lamp.items()})
    for o in col.objects:
        if o.get('coats'): continue
        n = o.name.split('.')[0]; coat = 'glassF' if n == 'front door glass' else 'glassR' if n == 'rear door glass' else 'glass' if 'glass' in n or n in ('windscreen', 'rear window') else 'dark' if n in ('sill', 'windscreen seal', 'front window frame', 'rear window frame', 'rear window seal') or n.startswith('seam backing') else 'bright' if n.startswith('trim') else 'paint'; me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); cn = me.corner_normals; two = n in ('windscreen', 'rear window')
        for t in me.loop_triangles:
            P, Q = out.setdefault('frit' if two and t.material_index == 1 else ('11775640', 'dark')[t.material_index - 1] if o.get('inner') and t.material_index else coat, ([], []))
            for v, l in zip(t.vertices, t.loops): a = me.vertices[v].co; b = cn[l].vector; P += (a.x, a.z, -a.y); Q += (b.x, b.z, -b.y)
        o.evaluated_get(dg).to_mesh_clear()
    col.hide_viewport = was; print(c, {q: len(v[0]) // 9 for q, v in out.items()}); 
    for q, (P, Q) in out.items(): array.array('f', P).tofile(open(BOX + f'/new{k}.{q}.p', 'wb')); array.array('f', Q).tofile(open(BOX + f'/new{k}.{q}.n', 'wb'))

# One wheel in its own frame, by coat, with the tyre's uv.
for k, c in enumerate(('wheels', 'wheels LoD 1', 'wheels LoD 2')):
    out = {}
    for o in bpy.data.collections[c].objects:
        if o.location.x < 0 or o.location.y > 0: continue
        me = o.data; me.calc_loop_triangles(); cn = me.corner_normals; uv = me.uv_layers.active; P, Q, U = out.setdefault(me.materials[0].name.replace('wheel ', ''), ([], [], []))
        for t in me.loop_triangles:
            for v, l in zip(t.vertices, t.loops): a = me.vertices[v].co; b = cn[l].vector; P += (a.x, a.z, -a.y); Q += (b.x, b.z, -b.y); U += tuple(uv.data[l].uv) if uv else (0, 0)
    print(c, {q: len(v[0]) // 9 for q, v in out.items()})
    r = lambda l, d: [round(v, d) for v in l]
    with open(BOX + f'/wheel{k}.json', 'w') as f: json.dump({q: {'p': r(P, 6), 'n': r(Q, 4), 'u': r(U, 4)} for q, (P, Q, U) in out.items()}, f)
