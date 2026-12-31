# Центр стенда VK Play для живой главы «куб и бегущая строка»: куб из синего стекла со светящимся ядром,
# на гранях — буквы из светодиодных точек; под ним стойка-остров. Рендерит в Cycles:
#   base-hang.png, base-stand.png — стойка и пол без куба (куб светит и отражается, но в кадр не попадает);
#   cube-NN.png — куб отдельно, с прозрачным фоном, по кругу (его потом крутят на странице);
#   core.json — где в кадре стоит куб и где грани пояса стойки (на них страница кладет светодиодную бегущую строку).
# Запуск: Blender -b --factory-startup --python исходники/vkplay-core.py -- <папка вывода> <папка текстур> <режим>
#   full — два кадра стойки и 72 кадра куба по кругу (около 25 минут);
#   rest — четыре кадра куба в покое вдвое крупнее (REST_AT — с какого кадра круга, через четверть оборота; около 4 минут);
#   base — только стойка; look — быстрая проба вида куба; test — три черновых кадра.
# Текстуры — python3 исходники/vkplay-core-tex.py <папка текстур>, сборка в img/vkplay/core — исходники/vkplay-core-build.py.
import bpy, bmesh, sys, math, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index('--') + 1:]
OUT, TEX, MODE = argv[0], argv[1], (argv[2] if len(argv) > 2 else 'test')
import os
REST = MODE == 'rest'                      # четыре кадра куба в покое (через четверть оборота) в двойном размере — их видно дольше всего
FULL = MODE in ('full', 'base', 'rest')
BASE_ONLY = MODE == 'base'                 # только два кадра стойки, без кадров куба
LOOK = MODE == 'look'                      # быстрая проба вида куба: несколько кадров, без стойки
FRAMES = 4 if (LOOK or REST) else 72 if FULL else 3
S_BASE, S_CUBE = (320, 160 if REST else 72) if FULL else (48, int(os.environ.get('SMP', '32')))
RS = 2 if REST else float(os.environ.get('RS', '1'))
REST_AT = int(os.environ.get('REST_AT', '68'))   # с какого кадра круга (по 5°) идут четыре кадра покоя
RX, RY = int(1400 * RS), int(1400 * RS)
MAT = os.environ.get('MAT', 'glass')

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
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 10; sc.cycles.glossy_bounces = 6; sc.cycles.transmission_bounces = 8
sc.cycles.transparent_max_bounces = 64      # наклейки граней перекрываются на ребрах: при малом числе проходов там черные метки
sc.render.resolution_x = RX; sc.render.resolution_y = RY; sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
# Standard, не AgX: AgX обесцвечивает яркий синий, а куб на рендере насыщенный
VT = os.environ.get('VT', 'Standard')
try:
    sc.view_settings.view_transform = VT
    sc.view_settings.look = {'AgX': 'AgX - Medium High Contrast', 'Filmic': 'High Contrast'}.get(VT, 'None')
except Exception as e: print('view:', e)
sc.view_settings.exposure = float(os.environ.get('EXPO', '0'))

# ---------- материалы ----------
def principled(name, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    for k, v in kw.items():
        if k in b.inputs: b.inputs[k].default_value = v
        else: print('нет входа', k)
    return m, b

def image_node(m, path, colorspace='sRGB'):
    n = m.node_tree.nodes.new('ShaderNodeTexImage')
    n.image = bpy.data.images.load(path); n.image.colorspace_settings.name = colorspace
    return n

# куб — как на рендерах стенда: густо-синий глянцевый объем, который светится изнутри.
# Снаружи — синее стекло с лаком, внутри — светящееся ядро: свет идет сквозь стекло, поэтому у куба есть глубина, темные ребра и блики
if MAT == 'glass':
    m_cube, b = principled('cube', **{'Base Color': (.0, .035, 1, 1), 'Roughness': float(os.environ.get('RGH', '.06')), 'Transmission Weight': 1.0,
                                      'IOR': float(os.environ.get('IOR', '1.38')), 'Coat Weight': 1.0, 'Coat Roughness': .02,
                                      'Emission Color': (.0, .03, 1, 1), 'Emission Strength': float(os.environ.get('GLOW', '.07'))})
    m_core = bpy.data.materials.new('core'); m_core.use_nodes = True; nt = m_core.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (.0, .03, 1, 1)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -.5; mr.inputs['From Max'].default_value = .5
    mr.inputs['To Min'].default_value = float(os.environ.get('E_LOW', '6')); mr.inputs['To Max'].default_value = float(os.environ.get('E_TOP', '.4'))
    nt.links.new(tc.outputs['Object'], sp.inputs['Vector']); nt.links.new(sp.outputs['Z'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], em.inputs['Strength']); nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
else:
    m_cube, b = principled('cube', **{'Base Color': (.0, .008, .3, 1), 'Roughness': .1, 'Coat Weight': 1.0, 'Coat Roughness': .02,
                                      'Emission Color': (.0, .028, 1, 1), 'Emission Strength': .3, 'IOR': 1.5})
    nt = m_cube.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -.62; mr.inputs['From Max'].default_value = .62
    mr.inputs['To Min'].default_value = float(os.environ.get('E_LOW', '1.1')); mr.inputs['To Max'].default_value = float(os.environ.get('E_TOP', '.03'))
    nt.links.new(tc.outputs['Object'], sp.inputs['Vector']); nt.links.new(sp.outputs['Z'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], b.inputs['Emission Strength'])
# пояс стойки — черный светодиодный экран (сам текст страница кладет поверх), корпус — темные панели
m_band, _ = principled('band', **{'Base Color': (.004, .004, .005, 1), 'Roughness': .22, 'Coat Weight': .6, 'Coat Roughness': .1})
m_body, b_body = principled('body', **{'Roughness': .3, 'Metallic': .15, 'Coat Weight': .7, 'Coat Roughness': .12})
tx = image_node(m_body, TEX + '/panels.png')
lift = m_body.node_tree.nodes.new('ShaderNodeMixRGB'); lift.blend_type = 'MULTIPLY'; lift.inputs['Fac'].default_value = 1
lift.inputs['Color2'].default_value = (1.5, 1.75, 2.3, 1)          # панели светлее и чуть синее: их видно в темном зале
m_body.node_tree.links.new(tx.outputs['Color'], lift.inputs['Color1'])
m_body.node_tree.links.new(lift.outputs['Color'], b_body.inputs['Base Color'])
bump = m_body.node_tree.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .35
m_body.node_tree.links.new(tx.outputs['Color'], bump.inputs['Height'])
m_body.node_tree.links.new(bump.outputs['Normal'], b_body.inputs['Normal'])
m_top, _ = principled('top', **{'Base Color': (.012, .013, .017, 1), 'Roughness': .35, 'Metallic': .4})
m_floor, b_floor = principled('floor', **{'Base Color': (.010, .011, .016, 1), 'Roughness': .2, 'Specular IOR Level': .6})
# пол — пятно под стойкой: к краям тает в темноту зала, иначе в кадре видна линия горизонта
nt = m_floor.node_tree; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
tc = nt.nodes.new('ShaderNodeTexCoord'); ln = nt.nodes.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'
mr = nt.nodes.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'
mr.inputs['From Min'].default_value = 2.6; mr.inputs['From Max'].default_value = 6.6; mr.inputs['To Min'].default_value = 1; mr.inputs['To Max'].default_value = 0
tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader')
nt.links.new(tc.outputs['Object'], ln.inputs[0]); nt.links.new(ln.outputs['Value'], mr.inputs['Value'])
nt.links.new(mr.outputs['Result'], mx.inputs[0]); nt.links.new(tr.outputs['BSDF'], mx.inputs[1]); nt.links.new(b_floor.outputs['BSDF'], mx.inputs[2])
nt.links.new(mx.outputs['Shader'], out.inputs['Surface'])
m_metal, _ = principled('metal', **{'Base Color': (.02, .022, .028, 1), 'Roughness': .22, 'Metallic': 1.0})
m_cable, _ = principled('cable', **{'Base Color': (.004, .004, .005, 1), 'Roughness': .5})

def decal_mat(name, path):
    m, b = principled(name, **{'Base Color': (0, 0, 0, 1), 'Roughness': .12, 'Coat Weight': 1.0, 'Coat Roughness': .03, 'Emission Strength': float(os.environ.get('LED', '14'))})
    t = image_node(m, path)
    m.node_tree.links.new(t.outputs['Color'], b.inputs['Emission Color'])
    geo = m.node_tree.nodes.new('ShaderNodeNewGeometry'); front = m.node_tree.nodes.new('ShaderNodeMath'); front.operation = 'SUBTRACT'
    front.inputs[0].default_value = 1; m.node_tree.links.new(geo.outputs['Backfacing'], front.inputs[1])
    al = m.node_tree.nodes.new('ShaderNodeMath'); al.operation = 'MULTIPLY'
    m.node_tree.links.new(t.outputs['Alpha'], al.inputs[0]); m.node_tree.links.new(front.outputs['Value'], al.inputs[1])
    m.node_tree.links.new(al.outputs['Value'], b.inputs['Alpha'])
    try: m.surface_render_method = 'BLENDED'
    except Exception: pass
    return m

# ---------- геометрия ----------
def link(o):
    sc.collection.objects.link(o); return o

def rrect(half, r, n=10):
    """контур скругленного квадрата против часовой стрелки, начиная с правой стороны"""
    pts = []
    for cx, cy, a0 in ((half - r, half - r, 0), (-(half - r), half - r, 90), (-(half - r), -(half - r), 180), (half - r, -(half - r), 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts

def ring(name, half_out, r_out, half_in, r_in, z0, z1, mat_side, mat_cap, utile=1.0):
    """стенка-остров: скругленный квадрат с проемом внутри; у наружной стенки развертка идет по периметру"""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); uvl = bm.loops.layers.uv.new()
    po, pi_ = rrect(half_out, r_out), rrect(half_in, r_in)
    n = len(po)
    vo0 = [bm.verts.new((x, y, z0)) for x, y in po]; vo1 = [bm.verts.new((x, y, z1)) for x, y in po]
    vi0 = [bm.verts.new((x, y, z0)) for x, y in pi_]; vi1 = [bm.verts.new((x, y, z1)) for x, y in pi_]
    per = [0]
    for i in range(n): per.append(per[-1] + (Vector(po[(i + 1) % n]) - Vector(po[i])).length)
    total = per[-1]
    for i in range(n):
        j = (i + 1) % n
        f = bm.faces.new((vo0[i], vo0[j], vo1[j], vo1[i])); f.material_index = 0; f.smooth = True   # наружная стенка
        u0, u1 = per[i] / total * 4 * utile, per[i + 1] / total * 4 * utile
        for lp, uv in zip(f.loops, ((u0, 0), (u1, 0), (u1, 1), (u0, 1))): lp[uvl].uv = uv
        f = bm.faces.new((vi0[j], vi0[i], vi1[i], vi1[j])); f.material_index = 1; f.smooth = True   # внутренняя стенка
        f = bm.faces.new((vo1[i], vo1[j], vi1[j], vi1[i])); f.material_index = 1                    # верх
        f = bm.faces.new((vo0[j], vo0[i], vi0[i], vi0[j])); f.material_index = 1                    # низ
    bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me))
    o.data.materials.append(mat_side); o.data.materials.append(mat_cap)
    return o

BODY_H, BAND_H = .80, .40                 # высота корпуса и светодиодного пояса
CH = BODY_H + BAND_H                      # вся стойка
HALF = {'hang': 1.12, 'stand': 1.4}       # половина ширины стойки: на подставке стойка расширяется
R_OUT, WALL = .2, .34
counters = {}
for mode, half in HALF.items():
    body = ring('body-' + mode, half, R_OUT, half - WALL, .08, 0, BODY_H, m_body, m_top, utile=1.0 if mode == 'hang' else 1.3)
    band = ring('band-' + mode, half + .035, R_OUT + .035, half - WALL - .02, .08, BODY_H, CH, m_band, m_top)
    counters[mode] = [body, band]

# пол
bpy.ops.mesh.primitive_plane_add(size=90, location=(0, 0, 0)); floor = bpy.context.object; floor.data.materials.append(m_floor)

# куб: фаска, сглаживание и легкое «надувание» дают подушку
CS, CZ = 1.25, 3.0                        # размер куба и высота его центра
bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, CZ)); cube = bpy.context.object; cube.name = 'cube'
# форма — суперэллипсоид |x|^p + |y|^p + |z|^p = 1: грань плавно переходит в ребро, кривизна нигде не скачет.
# У куба «плоскость + фаска» блик софтбокса сжимался в тонкую белую линию по границе фаски — выглядело как брак
bm = bmesh.new(); bm.from_mesh(cube.data)
bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=47, use_grid_fill=True)
PW = float(os.environ.get('PW', '5'))
for v in bm.verts:
    x, y, z = v.co
    n = (abs(x) ** PW + abs(y) ** PW + abs(z) ** PW) ** (1 / PW)
    v.co = v.co / n * (CS / 2)
bm.to_mesh(cube.data); bm.free()
bpy.ops.object.shade_smooth(); cube.data.materials.append(m_cube)
core = None
if MAT == 'glass':
    core = cube.copy(); core.data = cube.data.copy(); core.name = 'core'; link(core)
    core.scale = (float(os.environ.get('CORE', '.8')),) * 3
    core.data.materials.clear(); core.data.materials.append(m_core)
    core.visible_shadow = False
    bpy.context.view_layer.update()
    mw = core.matrix_world.copy(); core.parent = cube; core.matrix_parent_inverse = cube.matrix_world.inverted(); core.matrix_world = mw
# светодиодные грани: сетка-наклейка, которая ложится на выпуклую грань куба
faces = [('igry', (0, -1, 0)), ('turniry', (1, 0, 0)), ('strimy', (0, 1, 0)), ('xo', (-1, 0, 0)), ('xo', (0, 0, 1)), ('strimy', (0, 0, -1))]
decals = []
for i, (tex, nrm) in enumerate(faces):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=36, y_subdivisions=36, size=CS * .98)
    d = bpy.context.object; d.name = f'decal-{i}'
    n = Vector(nrm)
    # сетка лежит в плоскости XY, ее нормаль +Z — поворачиваем к нужной грани так, чтобы надпись стояла ровно
    if abs(n.z) < .5:
        d.rotation_euler = (math.radians(90), 0, math.atan2(n.y, n.x) + math.radians(90))
    else:
        d.rotation_euler = (0 if n.z > 0 else math.radians(180), 0, 0)
    d.location = Vector((0, 0, CZ)) + n * (CS * .56)
    sw = d.modifiers.new('wrap', 'SHRINKWRAP'); sw.target = cube; sw.wrap_method = 'PROJECT'; sw.use_negative_direction = True; sw.use_positive_direction = False
    sw.use_project_x = False; sw.use_project_y = False; sw.use_project_z = True; sw.offset = .004
    bpy.ops.object.shade_smooth()
    d.data.materials.append(decal_mat(f'decal-{i}', f'{TEX}/face-{tex}.png'))
    d.visible_shadow = False
    bpy.context.view_layer.update()
    mw = d.matrix_world.copy(); d.parent = cube; d.matrix_parent_inverse = cube.matrix_world.inverted(); d.matrix_world = mw
    decals.append(d)

# пуфы у стойки: приплюснутые мягкие шары с ямкой сверху
m_pouf, _ = principled('pouf', **{'Base Color': (.006, .03, .5, 1), 'Roughness': .62, 'Sheen Weight': .6, 'Sheen Roughness': .4})
ptex = bpy.data.textures.new('pouf', 'CLOUDS'); ptex.noise_scale = .9
def pouf(loc, r, turn):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=48, ring_count=24, location=(loc[0], loc[1], r * .56))
    o = bpy.context.object; o.scale = (1, .94, .6); o.rotation_euler.z = turn
    dm = o.modifiers.new('wob', 'DISPLACE'); dm.texture = ptex; dm.strength = r * .22; dm.texture_coords = 'OBJECT'
    sb = o.modifiers.new('subd', 'SUBSURF'); sb.levels = 1; sb.render_levels = 2
    bpy.ops.object.shade_smooth(); o.data.materials.append(m_pouf)
    return o
poufs = []   # пуфы в кадр не ставим: гладкие шары рядом с настоящим рендером выглядят игрушкой
# трос подвеса и колонна подставки
bpy.ops.mesh.primitive_cylinder_add(radius=.012, depth=8, location=(0, 0, CZ + CS * .46 + 4)); cable = bpy.context.object; cable.data.materials.append(m_cable)
post_h = CZ - CS * .46
bpy.ops.mesh.primitive_cylinder_add(radius=.1, depth=post_h, vertices=48, location=(0, 0, post_h / 2)); post = bpy.context.object
bpy.ops.object.shade_smooth(); post.data.materials.append(m_metal)
bpy.ops.mesh.primitive_cylinder_add(radius=.3, depth=.04, vertices=64, location=(0, 0, CZ - CS * .47)); plate = bpy.context.object
bpy.ops.object.shade_smooth(); plate.data.materials.append(m_metal)

# ---------- свет ----------
world = bpy.data.worlds.new('w'); world.use_nodes = True; sc.world = world
bg = world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.0012, .0016, .003, 1); bg.inputs['Strength'].default_value = 1

def area(name, loc, target, power, size, size_y=None, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = power; l.color = color
    l.shape = 'RECTANGLE' if size_y else 'SQUARE'; l.size = size
    if size_y: l.size_y = size_y
    o = link(bpy.data.objects.new(name, l)); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o
key = area('key', (-4.5, -7, 7.5), (0, 0, 2), 620, 5.5, color=(1, .97, .95))
hard = [area('stripL', (-7, -3, 3.2), (0, 0, 2.6), 520, 1.8, 7, color=(.85, .92, 1)),
        area('stripR', (6.5, -4.5, 3.4), (0, 0, 2.6), 420, 1.8, 7)]
rim = area('rim', (2.5, 8, 5.5), (0, 0, 2.2), 900, 6, 2.5, color=(.2, .4, 1))         # синий контровой
hard.append(area('low', (1.5, -9, .9), (0, 0, .7), 520, 8, 1.4, color=(.75, .85, 1)))   # низкий свет на корпус стойки

# софтбоксы для бликов: светящиеся плоскости с мягким спадом к краям, видны только в отражениях.
# У прямоугольных ламп край резкий — на выпуклом кубе их отражение сжимается в тонкую белую линию (выглядит как брак)
def softbox(name, loc, target, sx, sy, strength, color=(1, 1, 1), power=1.6):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc); o = bpy.context.object; o.name = name; o.scale = (sx, sy, 1)
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('Z', 'Y').to_euler()
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*color, 1)
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Location'].default_value = (-1, -1, 0); mp.inputs['Scale'].default_value = (2, 2, 1)
    gr = nt.nodes.new('ShaderNodeTexGradient'); gr.gradient_type = 'SPHERICAL'
    pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = power
    ml = nt.nodes.new('ShaderNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = strength
    nt.links.new(tc.outputs['UV'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], gr.inputs['Vector'])
    nt.links.new(gr.outputs['Fac'], pw.inputs[0]); nt.links.new(pw.outputs['Value'], ml.inputs[0])
    nt.links.new(ml.outputs['Value'], em.inputs['Strength']); nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    o.data.materials.append(m)
    o.visible_camera = False; o.visible_diffuse = False; o.visible_shadow = False; o.visible_transmission = False
    return o
SB = float(os.environ.get('SB', '1.5'))
soft = [softbox('softL', (-9, -3.5, 3.4), (0, 0, 2.8), 13, 9, 2.2 * SB, (.86, .93, 1)),
        softbox('softR', (8.5, -5.5, 3.6), (0, 0, 2.8), 12, 9, 1.7 * SB),
        softbox('softTop', (0, -1.5, 10), (0, 0, 3), 9, 9, 2.6 * SB, (.9, .95, 1)),
        softbox('softLow', (2, -9, -.6), (0, 0, 3), 14, 5, .9 * SB, (.55, .75, 1))]

# ---------- камера ----------
cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); sc.camera = cam
cam.data.lens = 90; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36 * 1400 / 1540
AZ, DIST, CAM_Z, LOOK_Z = math.radians(34), 14.5, 1.9, 1.8
cam.location = (math.sin(AZ) * DIST, -math.cos(AZ) * DIST, CAM_Z)
cam.rotation_euler = (Vector((0, 0, LOOK_Z)) - Vector(cam.location)).to_track_quat('-Z', 'Y').to_euler()
bpy.context.view_layer.update()

def px(p):
    v = world_to_camera_view(sc, cam, Vector(p))
    return [round(v.x, 5), round(1 - v.y, 5)]   # доли кадра, начало — левый верхний угол

# ---------- куда ляжет бегущая строка: видимые грани пояса ----------
info = {'w': RX, 'h': RY, 'frames': FRAMES, 'band': {}}
for mode, half in HALF.items():
    ho = half + .035; flat = half - R_OUT           # плоская часть грани, без скругленных углов
    quads = []
    for n in (Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((-1, 0, 0)), Vector((0, -1, 0))):
        c = n * ho
        if n.dot(Vector(cam.location) - c) <= 0: continue          # эта грань от камеры отвернута
        r = Vector((-n.y, n.x, 0))                                  # куда «вправо», если смотреть на грань снаружи
        z0, z1 = BODY_H + .05, CH - .05
        tl, tr, br, bl = c - r * flat + Vector((0, 0, z1)), c + r * flat + Vector((0, 0, z1)), c + r * flat + Vector((0, 0, z0)), c - r * flat + Vector((0, 0, z0))
        quads.append({'pts': [px(tl), px(tr), px(br), px(bl)], 'len': round(2 * flat, 4)})
    quads.sort(key=lambda q: q['pts'][0][0])
    info['band'][mode] = {'faces': quads, 'corner': round(math.pi * (R_OUT + .035) / 2, 4), 'height': round(z1 - z0, 4)}

# ---------- рендер ----------
def show(objs, v):
    for o in objs: o.hide_render = not v

everything = [o for o in sc.objects if o.type == 'MESH' and o not in soft]
cube_set = [cube] + decals + ([core] if core else [])
# 1. стойка и пол без куба в кадре: куб светит и отражается, но камере не виден
# CLEAR=1 — стойка без фона: кадр прозрачный, пол ловит только тень (стойка стоит прямо на странице сайта)
CLEAR = bool(os.environ.get('CLEAR'))
sc.render.film_transparent = CLEAR
if CLEAR: floor.is_shadow_catcher = True
sc.cycles.samples = S_BASE
for o in cube_set: o.visible_camera = False
for mode in ([] if (LOOK or REST or os.environ.get('NOBASE')) else HALF):
    for m2, objs in counters.items(): show(objs, m2 == mode)
    show([cable], mode == 'hang'); show([post, plate], mode == 'stand')
    sc.render.filepath = f'{OUT}/base-{mode}.png'
    bpy.ops.render.render(write_still=True)

# 2. куб отдельно, по кругу, с прозрачным фоном; кадр обрезан по кубу
for o in cube_set: o.visible_camera = True
for o in hard + [key, rim]: o.visible_glossy = False    # на кубе — только мягкие блики
for o in everything:
    if o not in cube_set: o.visible_camera = False
for m2, objs in counters.items(): show(objs, m2 == 'hang')
show([cable], True); show([post, plate], False)
sc.render.film_transparent = True
sc.cycles.samples = S_CUBE
rad = CS * .92                                        # куб при любом повороте не выходит за этот радиус
c2 = world_to_camera_view(sc, cam, Vector((0, 0, CZ)))
e2 = world_to_camera_view(sc, cam, Vector((0, 0, CZ)) + cam.matrix_world.to_3x3() @ Vector((rad, 0, 0)))
half_x = abs(e2.x - c2.x); half_y = half_x * RX / RY
sc.render.use_border = True; sc.render.use_crop_to_border = True
sc.render.border_min_x, sc.render.border_max_x = c2.x - half_x, c2.x + half_x
sc.render.border_min_y, sc.render.border_max_y = c2.y - half_y, c2.y + half_y
info['rest'] = {'start': (REST_AT * 5 + 180) % 360 - 180, 'every': 90}   # это cube.start в content.js
info['cube'] = {'x': round(c2.x - half_x, 5), 'y': round(1 - (c2.y + half_y), 5), 'w': round(2 * half_x, 5), 'h': round(2 * half_y, 5)}
for i in range(0 if BASE_ONLY else FRAMES):
    if os.path.exists(f'{OUT}/cube-{i:02d}.png') and os.environ.get('SKIP'): continue
    # кадры покоя: куб замирает развернутым на −20° — видны две грани, оба слова читаются целиком
    cube.rotation_euler.z = 2 * math.pi * (i * 18 + REST_AT if REST else i if FULL else i * 6 if LOOK else i * 9) / 72
    sc.render.filepath = f'{OUT}/cube-{i:02d}.png'
    bpy.ops.render.render(write_still=True)

json.dump(info, open(f'{OUT}/core.json', 'w'), indent=1)
print('готово', json.dumps(info)[:300])
