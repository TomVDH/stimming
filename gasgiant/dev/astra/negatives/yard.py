"""Blender -b --factory-startup -P yard.py. One unit is a kilometre."""
import bpy
from math import sin, cos, tau, pi
from mathutils import Vector
from random import Random
from pathlib import Path

root = Path(__file__).parent
rng = Random(4417)
rand = rng.random
scene = bpy.data.scenes.new('Interstellar')
bpy.context.window.scene = scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 6
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 2
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 94
scene.render.resolution_percentage = 100
scene.world = bpy.data.worlds.new('Bounce')
scene.world.color = (.045, .077, .107)
scene.view_settings.look = 'AgX - Medium High Contrast'
camera = bpy.data.cameras.new('Plate')
camera.clip_start = .01
camera.clip_end = 500
cam = bpy.data.objects.new('Camera', camera)
scene.collection.objects.link(cam)
scene.camera = cam

def sun(pos, color, power):
    lamp = bpy.data.lights.new('Sun', 'SUN')
    lamp.energy = power
    lamp.color = color
    lamp.angle = .037
    obj = bpy.data.objects.new('Key', lamp)
    scene.collection.objects.link(obj)
    obj.rotation_euler = Vector(pos).to_track_quat('Z', 'Y').to_euler()

sun((-3, -4, 6), (1, .87, .63), 7)
sun((2, 4, 1), (.4, .65, 1), 1.7)

def coat(name, rgb, metal=.35, emit=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF').inputs
    p['Base Color'].default_value = (*rgb, 1)
    p['Metallic'].default_value = metal
    p['Roughness'].default_value = .39
    if emit:
        p['Emission Color'].default_value = (*rgb, 1)
        p['Emission Strength'].default_value = emit
    return m

steel = coat('Ti', (.19, .21, .22), .67)
char = coat('Carbon', (.019, .022, .028))
tile = coat('Ceramic', (.63, .61, .55))
primer = coat('Primer', (.26, .26, .24))
foil = coat('Shield', (.59, .21, .042), .7)
lamp = coat('Windows', (1, .61, .21), 0, 6)
red = coat('Beacons', (1, .028, .006), 0, 12)
blue = coat('Plume', (.47, .78, 1), 0, 18)
paint = (steel, char, tile, primer, foil, lamp, red, blue)

def batch(name):
    global pts, faces, colors, group
    pts, faces, colors = [], [], []
    group = name

def solid(rings, material):
    a = len(pts)
    n = len(rings[0])
    for ring in rings:
        pts.extend(ring)
    faces.append(tuple(range(a+n-1,a-1,-1)))
    for j in range(len(rings)-1):
        for i in range(n):
            p, q = a+i, a+(i+1)%n
            faces.append((p, q, q+n, p+n))
        a += n
    faces.append(tuple(range(a,a+n)))
    colors.extend([paint.index(material)] * (2+n*(len(rings)-1)))

def tube(a,b,r,m=steel,n=10,end=None):
    axis = (Vector(b)-Vector(a)).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    circle = [u*cos(tau*i/n)+v*sin(tau*i/n) for i in range(n)]
    solid([[Vector(p)+scale*d for d in circle] for p,scale in [(a,r),(b,end or r)]],m)

def at(x,r,t):
    return Vector((x,r*cos(t),r*sin(t)))

def panel(x,r,t,l,h,w,m):
    u,v = at(0,1,t),at(0,1,t+pi/2)
    solid([[at(x+k*l/2,r,t)+i*u*h/2+j*v*w/2 for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
           for k in (-1,1)],m)

def finish():
    mesh = bpy.data.meshes.new(group)
    mesh.from_pydata(pts, [], faces)
    for m in paint:
        mesh.materials.append(m)
    mesh.polygons.foreach_set('material_index', colors)
    obj = bpy.data.objects.new(group, mesh)
    scene.collection.objects.link(obj)
    return obj

def expose(name, pos, look, scale, w, h, lens=0):
    camera.type = 'PERSP' if lens else 'ORTHO'
    camera.lens = lens or 50
    camera.ortho_scale = scale
    cam.location = pos
    cam.rotation_euler = (Vector(look)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x,scene.render.resolution_y = w,h
    scene.render.filepath = str(root/(name+'.webp'))
    bpy.ops.render.render(write_still=True)

# The two wheels each have 48 sealed pressure sections, with service ducts
# outboard and a staggered row of windows inside the rim.
batch('Forward wheel')
for x in (8, 5.8):
    for i in range(48):
        a = tau*i/48
        panel(x,4.8,a,1.18,.56,.635, primer if i%4 else char)
        for k in (-1,1):
            panel(x+.56*k,4.78,a,.17,.77,.6,steel)
            for j in range(5):
                panel(x+.67*k,4.56+j*.12,a,.065,.106,.56,
                      rng.choice((tile,steel,primer,tile)) if i%8 else foil)
            for j in range(15):
                panel(x+.71*k,4.66,a+(j-7)*.007,.03,.042,.019,lamp if rand()<.28 else char)
            for j in range(3):
                tube(at(x+k*.42,5.16+j*.046,a-tau/96),at(x+k*.42,5.16+j*.046,a+tau/96),.028,steel)
        for j in range(18):
            panel(x+rand()-.5,5.09,a+(rand()-.5)*.11,.025+rand()*.32,.025+rand()*.19,.06,rng.choice(paint[:5]))
        if i%4==0:
            panel(x,5.28,a,.45,.26,.21,tile)
            panel(x,5.47,a,.032,.06,.032,red)
            tube(at(5.8,4.92,a),at(8,4.92,a),.12,primer)
        if i%8==0:
            for k in (-1,1):
                tube(at(x+.38*k,4.6,a),at(x,.48,a),.074,steel)
                tube(at(x,4.55,a+.036*k),at(x,.5,a+1.02*k),.029,primer)
            for j in range(16):
                panel(x,.75+j*.237,a,.19,.23,.18,steel if j%2 else tile)
                if j%4==0:
                    panel(x+.13, .75+j*.237,a,.04,.025,.1,lamp)
wheel = finish()

batch('Spine')
tube((-12,0,0),(12,0,0),.49,char,36)
for i in range(92):
    x = -11.8 + .26*i
    tube((x,0,0),(x+.18,0,0),.66 if i%4 else .86,rng.choice(paint[:4]),28)
    for j in range(8):
        a = tau*j/8
        tube(at(x,.91,a),at(x+.26,.91,a),.044,primer)
        tube(at(x,.91,a),at(x+.26,.91,a+pi/4),.027,steel)
        if rand()<.32:
            panel(x,.99,a,.25,.2,.4,foil if j%3 else tile)
for a in [i*pi/2+.4 for i in range(4)]:
    for i in range(9):
        x = -8+i*1.13
        panel(x,2.17,a,1.08,2.56,.06,char)
        for j in range(19):
            panel(x,1+j*.134,a,1.04,.12,.074,steel if j%6 else primer)
        tube(at(x-.54,1,a),at(x-.54,3.48,a),.04,tile)
    for i in range(4):
        tube(at(1.8,1.2,a+i*.24),at(5,1.2,a+i*.24),.22,foil if i==0 else tile)
for i in range(13):
    a = i*tau/13
    tube(at(-9,.88,a),at(-11,1.82,a),.38,steel,16)
    tube(at(-11,1.82,a),at(-13.2,1.82,a),.27,char,24,.424)
    for j in range(10):
        x = -11-j*.21
        tube(at(x,1.82,a),at(x-.085,1.82,a),.31+j*.016,steel,24)
    tube(at(-13.21,1.82,a),at(-13.23,1.82,a),.29,blue)
tube((10,0,0),(12.9,0,0),1.04,primer,48,2.42)
for i in range(8):
    tube((12.9+i*.086,0,0),(12.98+i*.086,0,0),2.46-.046*i,tile if i%3 else steel,80)
spine = finish()
expose('carrier',(-24,-32,9),(0,0,0),26,1920,1024)
expose('launch',(8,-42,-11),(0,0,0),29,2048,944)
spine.hide_render = True
expose('wheel',(18,-4,1),(7,0,0),14.4,2048,1792)
wheel.hide_render = True
spine.hide_render = False
expose('keel',(18,-4,1),(7,0,0),23,2048,1272)
spine.hide_render = True

batch('Lander')
for x,r,d,m in [(-.92,.58,.3,char),(-.64,.62,.07,foil),(-.57,.69,.95,tile),(.4,.66,.31,primer),(.71,.8,.16,char),(.84,.82,.04,foil)]:
    tube((x,0,0),(x+d,0,0),r,m,40)
for i in range(24):
    a = i*tau/24
    panel(-.38,.69,a,.25,.03,.12,steel)
    panel(.48,.683,a,.17,.13,.118,steel if i%3 else foil)
    if i%6==0:
        panel(.06,.69,a,.38,.08,.47,char)
        panel(.05,.74,a,.28,.01,.33,steel)
        panel(.05,.75,a,.011,.01,.32,lamp)
lander = finish()
expose('pod',(-2,-7,2),(0,0,0),2.7,640,544)
lander.hide_render = True

# The watch house. Here a unit is a metre. The slot faces south-west.
batch('Night watch')
def wall(x,y,z,w,d,h,m):
    solid([[(x+i*w/2,y+j*d/2,z+k*h/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
           for k in (-1,1)],m)

def drum(z,r,h,m):
    tube((0,0,z),(0,0,z+h),r,m,96)

drum(-2,6.5,9,primer)
for i in range(128):
    a = tau*i/128
    x,y = 6.51*cos(a),6.51*sin(a)
    tube((x,y,0),(x,y,6.9),.038,steel)
    if i%8==0:
        tube((x*1.12,y*1.12,5.8),(x*1.12,y*1.12,7.1),.04)
    for z in [6.4,7]:
        tube((x*1.12,y*1.12,z),(7.29*cos(a+tau/128),7.29*sin(a+tau/128),z),.027)
drum(5.7,7.36,.17,char)
drum(7,6.8,.4,steel)
drum(7.4,6.55,.25,tile)
for i in range(108):
    a = i*tau/108
    if cos(a)<.18 and cos(a)>-.18 and sin(a)<0:
        continue
    for j in range(20):
        def dome(u,v,r):
            phi = v*pi/40
            return (r*cos(u)*cos(phi),r*sin(u)*cos(phi),7.65+r*sin(phi))
        b = a+tau/108
        solid([[dome(u,v,r) for u,v in [(a,j),(b,j),(b,j+1),(a,j+1)]] for r in (6.36,6.44)],tile if i%4 else primer)
        tube(dome(a,j,6.45),dome(a,j+1,6.45),.026,steel,5)
wall(7,1,1,12,8,6,primer)
wall(7,1,4.1,12.6,8.6,.2,char)
for i in range(18):
    wall(6.4+.35*i,-3.03,2,.29,.08,1.4,lamp if i in [3,4,5,13] else char)
wall(9,-3.12,1.23,6.62,.24,.12,tile)
wall(.3,-6.6,1.6,1.7,.4,3.2,char)
wall(.25,-6.86,2,1.3,.04,.52,lamp)
for j in range(9):
    wall(.25,-6.91,1.75+j*.065,1.4,.08,.022,char)
for i in range(4):
    wall(.25,-7-i*.24,.26-i*.13,2.1,.6,.14,steel)
tube((8,2,4),(8,2,16),.056)
tube((8,2,16),(8,2,16.16),.07,red)
for i in range(4):
    tube((8+3*cos(i*pi/2),2+3*sin(i*pi/2),4),(8,2,13),.01)
house = finish()
expose('watch',(-14,-30,2),(2,0,7),32,1728,1016)
house.hide_render = True

batch('Meridian circle')
drum(1,2.4,4,steel)
drum(5,2.63,.51,primer)
for k in (-1,1):
    wall(k*1.58,0,6.95,.65,1.5,3.1,primer)
    tube((k*1.1,0,8.4),(k*2.1,0,8.4),.81,steel,32)
    tube((k*2.1,0,8.4),(k*2.14,0,8.4),.67,tile,48)
def scope(t,i=0):
    return Vector((cos(i)*1.02,-.71*t+sin(i)*.71,8.4+.71*t+sin(i)*.71))
for j in range(17):
    t = -3+j*.46
    tube(scope(t)-Vector((1.02,0,0)),scope(t+.14)-Vector((1.02,0,0)),1.08,steel,48)
    for i in range(8):
        a = i*pi/4
        tube(scope(t,a),scope(t+.46,a+.78),.042,primer)
        tube(scope(t,a),scope(t+.46,a),.046,tile)
tube((0,2,6.4),(0,1,7.4),1,tile,48)
tube((0,3,5.4),(0,2,6.4),.48,steel,32)
for i in range(17):
    wall(-3.6,1.15,3+i*.29,1.23,.12,.08,foil)
for k in (-1,1):
    wall(-3.6+k*.64,1.15,5.4,.06,.12,5.2,steel)
finish()
expose('meridian',(-4.3,4.9,5.6),(0,0,8.6),11,1552,944,22)
