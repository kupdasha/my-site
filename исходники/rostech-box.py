# Кейс «Ростех», блок упаковки: плоская развертка складывается в коробку и встает ровно туда,
# где коробка стоит в кадре финального ролика (img/rostech/final.mp4, 23 с + 20 кадров — «кадр 21»).
# Дальше на странице подхватывает сам ролик, поэтому камера здесь — камера ролика: она восстановлена
# по углам коробки в кадре (расхождение около 1,5 px на 1920). Исходная сцена Даши на диске не сохранилась,
# складывание собрано заново по развертке img/rostech/pack-atlas.jpg (2004 × 1890, 1 единица сцены = 100 px).
# Запуск: Blender -b --factory-startup --python исходники/rostech-box.py -- <папка вывода> <mask.png> <кадры>
#   кадры: all, или номера через запятую, или a:b:шаг (для рендера частями). Число проб — переменная SMP.
# mask.png — печать (логотипы) белым по черному; делает исходники/rostech-build.py, он же собирает webp.
import bpy, bmesh, sys, math, os
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
OUT, MASK, WHICH = argv[0], argv[1], argv[2]
N = 72                                   # кадров складывания
SMP = int(os.environ.get('SMP', '64'))
os.makedirs(OUT, exist_ok=True)

# ---------- камера ролика ----------
CAM = dict(D=19.76671, cx=-0.10158, cz=6.61555, pitch=0.15671, yaw=-0.10144)
F1920 = 1357.6                           # фокусное в пикселях на ширину 1920
CROP = 1904                              # у ролика по краям бирюзовая кайма в пару пикселей — кадры обрезаны до 1904
RS = float(os.environ.get('RS', '1'))      # 0.5 — черновик вдвое мельче
RX, RY = int(1600 * RS), int(900 * RS)
F = F1920 * RX / CROP
Z0 = 28.9                                # расстояние до плоской развертки: занимает ~78% высоты кадра

# ---------- развертка (в пикселях листа) ----------
W, H = 2004, 1890
SHEET = (1044, 927)                      # центр обеих деталей — середина кадра
BODY = dict(c=(848, 846, 1084, 1083), t=(848, 114, 1084, 846), b=(848, 1083, 1084, 1815), l=(115, 846, 848, 1083), r=(1084, 846, 1816, 1083))
LID = dict(c=(1454, 275, 1737, 558), t=(1454, 39, 1737, 275), b=(1454, 558, 1737, 795), l=(1218, 275, 1454, 558), r=(1737, 275, 1973, 558))
TOP = 7.2922                             # высота крышки в ролике
LID_K = 2.5594 / 2.83                    # в 3D крышка сидит плотнее, чем на листе
TK = .045                                # толщина картона

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
try:
    pr = bpy.context.preferences.addons['cycles'].preferences
    pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = True
    sc.cycles.device = 'GPU'
except Exception as e:
    print('GPU off:', e)
sc.cycles.samples = SMP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
sc.render.resolution_x, sc.render.resolution_y = RX, RY
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'Standard'
sc.render.use_persistent_data = True


# ---------- материалы ----------
def mat(name, color, rough, metal=0.0, spec=.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec
    return m


card = mat('картон', (.016, .0165, .018), .4)
nt = card.node_tree; L = nt.links; pb = nt.nodes['Principled BSDF']
tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = bpy.data.images.load(MASK); tex.image.colorspace_settings.name = 'Non-Color'; tex.interpolation = 'Cubic'
foil = nt.nodes.new('ShaderNodeBsdfPrincipled'); foil.inputs['Base Color'].default_value = (.86, .86, .88, 1)
foil.inputs['Metallic'].default_value = 1; foil.inputs['Roughness'].default_value = .34
mixs = nt.nodes.new('ShaderNodeMixShader')
noise = nt.nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 900
bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .05; bump.inputs['Distance'].default_value = .01
uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'uv'
L.new(uvn.outputs[0], tex.inputs['Vector']); L.new(uvn.outputs[0], noise.inputs['Vector'])
L.new(noise.outputs['Fac'], bump.inputs['Height']); L.new(bump.outputs[0], pb.inputs['Normal'])
L.new(tex.outputs['Color'], mixs.inputs['Fac']); L.new(pb.outputs[0], mixs.inputs[1]); L.new(foil.outputs[0], mixs.inputs[2])
L.new(mixs.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
edge = mat('срез', (.045, .045, .048), .6)
white = mat('белая клетка', (.78, .79, .81), .42)
dark = mat('темная клетка', (.05, .05, .053), .42)
lin = mat('изнанка крышки', (.32, .33, .34), .5)


# ---------- детали ----------
def slab(name, rect, origin, inner, along=None):
    """прямоугольник листа → картонка: наружная сторона (печать) в плоскости z = 0, толщина уходит вниз; origin — точка листа в нуле"""
    x0, y0, x1, y1 = rect
    X = [(x0 - origin[0]) / 100, (x1 - origin[0]) / 100]; Y = [-(y1 - origin[1]) / 100, -(y0 - origin[1]) / 100]
    me = bpy.data.meshes.new(name); ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
    for m in (card, edge, white, dark, lin): me.materials.append(m)
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('uv')
    v = lambda x, y, z: bm.verts.new((x, y, z))
    a = [v(X[0], Y[0], 0), v(X[1], Y[0], 0), v(X[1], Y[1], 0), v(X[0], Y[1], 0)]
    f = bm.faces.new(a); f.material_index = 0
    for lp in f.loops:
        px, py = lp.vert.co.x * 100 + origin[0], origin[1] - lp.vert.co.y * 100
        lp[uv].uv = (px / W, 1 - py / H)
    # изнанка: клетками вдоль стенки
    cells = inner if isinstance(inner, list) else [inner]
    n = len(cells); low = []
    for i in range(n + 1):
        k = i / n
        if along in ('t', 'b'):
            yy = (Y[0] + (Y[1] - Y[0]) * k) if along == 't' else (Y[1] + (Y[0] - Y[1]) * k)
            low.append((v(X[0], yy, -TK), v(X[1], yy, -TK)))
        elif along in ('l', 'r'):
            xx = (X[0] + (X[1] - X[0]) * k) if along == 'r' else (X[1] + (X[0] - X[1]) * k)
            low.append((v(xx, Y[0], -TK), v(xx, Y[1], -TK)))
        else:
            low.append((v(X[0], Y[0] + (Y[1] - Y[0]) * k, -TK), v(X[1], Y[0] + (Y[1] - Y[0]) * k, -TK)))
    for i in range(n):
        q = bm.faces.new((low[i][0], low[i][1], low[i + 1][1], low[i + 1][0])); q.material_index = {'w': 2, 'd': 3, 'g': 4}[cells[i]]
    bm.verts.ensure_lookup_table()
    # торцы
    xs, ys = X, Y
    for (p, q) in (((xs[0], ys[0]), (xs[1], ys[0])), ((xs[1], ys[0]), (xs[1], ys[1])), ((xs[1], ys[1]), (xs[0], ys[1])), ((xs[0], ys[1]), (xs[0], ys[0]))):
        s = bm.faces.new((v(*p, 0), v(*p, -TK), v(*q, -TK), v(*q, 0))); s.material_index = 1
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    bv = ob.modifiers.new('фаска', 'BEVEL'); bv.width = .012; bv.segments = 2; bv.limit_method = 'ANGLE'
    return ob


def group(name, D, inner_c, inner_a):
    root = bpy.data.objects.new(name, None); sc.collection.objects.link(root)
    x0, y0, x1, y1 = D['c']; o = ((x0 + x1) / 2, (y0 + y1) / 2)
    slab(name + '-c', D['c'], o, inner_c).parent = root
    arms = {}
    for k in 'tblr':
        h = {'t': (o[0], y0), 'b': (o[0], y1), 'l': (x0, o[1]), 'r': (x1, o[1])}[k]
        pv = bpy.data.objects.new(f'{name}-{k}-петля', None); sc.collection.objects.link(pv); pv.parent = root
        pv.location = ((h[0] - o[0]) / 100, -(h[1] - o[1]) / 100, 0)
        slab(f'{name}-{k}', D[k], h, inner_a, k).parent = pv
        arms[k] = pv
    return root, arms, o


body, barm, bo = group('корпус', BODY, 'd', ['w', 'd', 'w'])
lid, larm, lo = group('крышка', LID, 'g', 'g')

# ---------- камера и свет ----------
p = CAM['pitch']
cam = bpy.data.objects.new('камера', bpy.data.cameras.new('камера')); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (CAM['cx'], -CAM['D'], CAM['cz']); cam.rotation_euler = (math.pi / 2 - p, 0, 0)
cam.data.sensor_width = 36; cam.data.lens = 36 * F / RX; cam.data.clip_end = 200
Rcam = Matrix.Rotation(math.pi / 2 - p, 4, 'X')


def area(name, loc, look, size, power, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = color
    o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o


area('слева', (-15, -9, 12), (0, 0, 4), (7, 13), 5200, (1, .965, .9))
area('за камерой', (3, -34, 20), (0, 0, 4), (26, 12), 2700, (1, .98, .95))
area('снизу спереди', (-4, -33, -9), (0, 0, 4), (30, 11), 2100, (.95, .97, 1))
area('контур справа', (12, 7, 8), (0, 0, 4), (3, 16), 3000, (.86, .92, 1))
area('контур слева', (-11, 10, 6), (0, 0, 4), (2.5, 16), 700, (1, .95, .86))
area('контур сверху', (-2, 12, 18), (0, 0, 5), (16, 3), 3000, (1, .97, .92))
world = bpy.data.worlds.new('мир'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (.012, .012, .013, 1)

# ---------- движение ----------
ss = lambda v: (lambda x: x * x * x * (x * (6 * x - 15) + 10))(max(0, min(1, v)))
seg = lambda t, a, b: ss((t - a) / (b - a))
mix = lambda a, b, k: a + (b - a) * k
Rx = lambda a: Matrix.Rotation(a, 4, 'X')
Rz = lambda a: Matrix.Rotation(a, 4, 'Z')
fwd = Vector((0, math.cos(p), -math.sin(p)))
P0 = cam.location + fwd * Z0
flat = lambda o: P0 + Rcam.to_3x3() @ Vector(((o[0] - SHEET[0]) / 100, -(o[1] - SHEET[1]) / 100, 0))


def pose(t):
    # стенки корпуса поднимаются чуть вразнобой, крышка догоняет
    for k, d in zip('lrtb', (0, .03, .07, .1)):
        a = math.pi / 2 * seg(t, .06 + d, .52 + d)
        barm[k].rotation_euler = {'t': (-a, 0, 0), 'b': (a, 0, 0), 'l': (0, -a, 0), 'r': (0, a, 0)}[k]
        s = mix(1, .985, seg(t, .1, .6)); barm[k].scale = (1, s, 1) if k in 'tb' else (s, 1, 1)
    for k, d in zip('lrtb', (.05, .02, .06, 0)):
        a = math.pi / 2 * seg(t, .3 + d, .66 + d)
        larm[k].rotation_euler = {'t': (-a, 0, 0), 'b': (a, 0, 0), 'l': (0, -a, 0), 'r': (0, a, 0)}[k]
    m = seg(t, .08, .74)
    yaw = CAM['yaw']
    # корпус: из плоскости листа — на дно; разворот с запасом, чтобы коробка успела показать надпись
    spin = mix(0, -math.pi / 2 + yaw, seg(t, .1, .98)) + math.radians(26) * math.sin(math.pi * seg(t, .35, 1))
    body.matrix_world = Matrix.Translation(flat(bo).lerp(Vector((0, 0, 0)), m)) @ Rz(spin) @ Rx(mix(math.pi / 2 - p, math.pi, m))
    # крышка: ложится горизонтально, зависает над коробкой и опускается
    g = seg(t, .16, .72); dn = seg(t, .66, .96)
    hover = Vector((0, 0, TOP + 3.1)); pos = flat(lo).lerp(hover, g); pos.z = mix(pos.z, TOP, dn)
    lspin = mix(0, yaw, g) + math.radians(26) * math.sin(math.pi * seg(t, .35, 1))
    k = mix(1, LID_K, seg(t, .5, .92))
    lid.matrix_world = Matrix.Translation(pos) @ Rz(lspin) @ Rx(mix(math.pi / 2 - p, 0, g)) @ Matrix.Scale(k, 4)


if WHICH == 'all': todo = list(range(N))
elif ':' in WHICH: a, b, c = map(int, WHICH.split(':')); todo = list(range(a, b, c))
else: todo = [int(v) for v in WHICH.split(',')]
for i in todo:
    pose(i / (N - 1)); bpy.context.view_layer.update()
    sc.render.filepath = os.path.join(OUT, f'fold-{i:02d}.png'); bpy.ops.render.render(write_still=True)
    print('кадр', i, flush=True)
