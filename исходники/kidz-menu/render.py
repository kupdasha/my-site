# Рендер меню Café de Persik для кейса Кидзании: две папки в твердой обложке — закрытая (обложка) и раскрытая (разворот).
# Запуск:  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python render.py -- [--px 1600] [--spp 256] [--out out/menu.png]
# Текстуры — tex/*.png (их снимает tex.mjs с живой книжки кейса). Единицы — метры: папка 100 × 213 мм.
import bpy, bmesh, math, os, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default
PX, SPP, OUT = arg('--px', 1600), arg('--spp', 256), arg('--out', 'out/menu.png')
R = math.radians
W, H, T = .100, .213, .0026          # ширина створки, высота, толщина картона
BLUE = (0.0, 0.1845, 1.0)            # #0077FF в линейном пространстве
SILVER = (0.80, 0.82, 0.86)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------- материалы ----------
def tex(name, colorspace='sRGB'):
    im = bpy.data.images.load(os.path.join(HERE, 'tex', name + '.png'))
    im.colorspace_settings.name = colorspace
    return im

def img_node(nt, im, flip, uv):
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = im; n.extension = 'EXTEND'; n.interpolation = 'Cubic'
    mp = nt.nodes.new('ShaderNodeMapping')
    if flip:                                   # оборот листа виден с другой стороны: зеркалим по горизонтали
        mp.inputs['Scale'].default_value = (-1, 1, 1); mp.inputs['Location'].default_value = (1, 0, 0)
    nt.links.new(uv.outputs['UV'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    return n

def grain(nt, scale=2600, detail=4):
    tc = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    return n

def mat_paper(name, im):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    uv = nt.nodes.new('ShaderNodeTexCoord')
    c = img_node(nt, im, False, uv)
    nt.links.new(c.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .78
    g = grain(nt); bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .12; bp.inputs['Distance'].default_value = .00004
    nt.links.new(g.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def mat_cover(name, color, gloss, foil):
    """Матовая бумага обложки: выборочный глянцевый лак (gloss) и серебряная фольга (foil)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    uv = nt.nodes.new('ShaderNodeTexCoord')
    c, g, f = img_node(nt, color, True, uv), img_node(nt, gloss, True, uv), img_node(nt, foil, True, uv)
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs['B'].default_value = (*SILVER, 1)
    nt.links.new(f.outputs['Color'], mix.inputs['Factor']); nt.links.new(c.outputs['Color'], mix.inputs['A'])
    nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
    nt.links.new(f.outputs['Color'], b.inputs['Metallic'])
    ro = nt.nodes.new('ShaderNodeMapRange')           # бумага шероховатая, фольга гладкая
    ro.inputs['To Min'].default_value = .62; ro.inputs['To Max'].default_value = .17
    nt.links.new(f.outputs['Color'], ro.inputs['Value']); nt.links.new(ro.outputs['Result'], b.inputs['Roughness'])
    nt.links.new(g.outputs['Color'], b.inputs['Coat Weight'])          # лак — прозрачный глянцевый слой
    b.inputs['Coat Roughness'].default_value = .035
    b.inputs['Coat IOR'].default_value = 1.5
    # рельеф: лак чуть выступает, фольга вдавлена, бумага — мелкое зерно
    gr = grain(nt)
    h1 = nt.nodes.new('ShaderNodeMath'); h1.operation = 'MULTIPLY'; h1.inputs[1].default_value = -1.4
    nt.links.new(f.outputs['Color'], h1.inputs[0])
    h2 = nt.nodes.new('ShaderNodeMath'); h2.operation = 'ADD'
    nt.links.new(g.outputs['Color'], h2.inputs[0]); nt.links.new(h1.outputs['Value'], h2.inputs[1])
    h3 = nt.nodes.new('ShaderNodeMath'); h3.operation = 'MULTIPLY_ADD'; h3.inputs[1].default_value = .12
    nt.links.new(gr.outputs['Fac'], h3.inputs[0]); nt.links.new(h2.outputs['Value'], h3.inputs[2])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .55; bp.inputs['Distance'].default_value = .00007
    nt.links.new(h3.outputs['Value'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def mat_flat(name, col, rough=.62):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough
    return m

M_COL1, M_COL2 = mat_paper('col1', tex('col1-color')), mat_paper('col2', tex('col2-color'))
M_FRONT = mat_cover('front', tex('front-color'), tex('front-gloss', 'Non-Color'), tex('front-foil', 'Non-Color'))
M_BACK = mat_cover('back', tex('back-color'), tex('back-gloss', 'Non-Color'), tex('back-foil', 'Non-Color'))
M_BLUE = mat_flat('blue', BLUE)
# порядок ячеек: 0–2 — внутренняя сторона (левая створка, правая, корешок), 3–5 — наружная, 6–8 — торцы
SLOTS = [M_COL1, M_COL2, M_BLUE, M_FRONT, M_BACK, M_BLUE, M_BLUE, M_BLUE, M_BLUE]

# ---------- папка: лист с мягким корешком, раскрытый на угол theta ----------
def folder(name, theta, rad):
    """Вид сверху: вершина угла в начале координат, папка раскрыта в сторону −Y. Левая створка (−X) — передняя обложка."""
    half = R(theta) / 2
    dL, dR = Vector((-math.sin(half), -math.cos(half))), Vector((math.sin(half), -math.cos(half)))
    cen = Vector((0, -rad / math.sin(half)))
    tl = rad / math.tan(half)
    # (точка, область, u): левая створка от внешнего края к корешку, дуга корешка, правая створка от корешка к краю
    pts = [(dL * (tl + W * (1 - k)), 0, k) for k in [i / 8 for i in range(9)]]
    a0 = math.atan2((dL * tl - cen).y, (dL * tl - cen).x); a1 = math.atan2((dR * tl - cen).y, (dR * tl - cen).x)
    if a1 > a0: a1 -= 2 * math.pi                                                     # дуга идет через вершину угла
    n = 14
    arc = [(cen + Vector((math.cos(a0 + (a1 - a0) * i / n), math.sin(a0 + (a1 - a0) * i / n))) * rad, 2, i / n) for i in range(1, n)]
    right = [(dR * (tl + W * k), 1, k) for k in [i / 8 for i in range(9)]]
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
    def strip(seq, region):
        cols = [(bm.verts.new((p.x, p.y, 0)), bm.verts.new((p.x, p.y, H)), u) for p, _, u in seq]
        for (b0, t0, u0), (b1, t1, u1) in zip(cols, cols[1:]):
            f = bm.faces.new((b0, b1, t1, t0)); f.material_index = region; f.smooth = True
            for lp, (u, v) in zip(f.loops, ((u0, 0), (u1, 0), (u1, 1), (u0, 1))): lp[uvl].uv = (u, v)
    strip(pts, 0)
    strip([pts[-1]] + arc + [right[0]], 2)
    strip(right, 1)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    # нормали — внутрь угла (к биссектрисе): эта сторона — внутренняя
    bm.normal_update(); bm.faces.ensure_lookup_table()
    if bm.faces[0].normal.dot(Vector((math.cos(half), -math.sin(half), 0))) < 0:
        for f in bm.faces: f.normal_flip()
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
    for m in SLOTS: me.materials.append(m)
    so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = T; so.offset = 0; so.use_rim = True
    so.material_offset = 3; so.material_offset_rim = 6; so.use_even_offset = True
    bv = ob.modifiers.new('bevel', 'BEVEL'); bv.width = .00045; bv.segments = 3; bv.limit_method = 'ANGLE'; bv.angle_limit = R(50)
    me.set_sharp_from_angle(angle=R(40))
    return ob

# раскрытая — слева и дальше, закрытая — справа и ближе: она прикрывает только пустое правое поле разворота
opened = folder('opened', 104, .0045)
opened.rotation_euler = (0, 0, R(3)); opened.location = (-.047, .062, 0)
closed = folder('closed', 15, .0022)
closed.rotation_euler = (0, 0, R(66)); closed.location = (.034, -.024, 0)
COVER = Vector((.082, -.045, .107))                    # середина передней обложки
COVER_N = Vector((-.407, -.914, 0))                    # куда она смотрит

# ---------- пол: ловит только тени ----------
bpy.ops.mesh.primitive_plane_add(size=4, location=(0, 0, 0))
floor = bpy.context.object; floor.is_shadow_catcher = True

# ---------- свет: белая студия ----------
def area(name, loc, target, size, power, sy=None, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = power; l.color = color
    l.shape = 'RECTANGLE' if sy else 'SQUARE'; l.size = size
    if sy: l.size_y = sy
    o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o

area('key', (-.20, -.85, .62), (0, 0, .1), .55, 4.9, color=(1, .975, .945))
area('fill', (.72, -.45, .35), (0, 0, .1), .8, 1.15)
area('top', (0, .1, .9), (0, 0, .05), 1.2, .8)
area('rim', (.50, .52, .60), (0, 0, .05), .32, 6.5)       # контровой: тень ложится вперед, к зрителю
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (1, 1, 1, 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = .1

# ---------- камера ----------
cam = bpy.data.cameras.new('cam'); cam.lens = 103; cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
# камера выше предметов, но смотрит горизонтально: кадр опущен сдвигом объектива — вертикали остаются вертикальными
co.location = (.012, -.88, .27)
co.rotation_euler = (R(90), 0, 0)
cam.shift_y = -(co.location.z - .082) / .88 * cam.lens / cam.sensor_height

# ---------- карты-отражения: видны только в бликах (фольга, лак), сцену не освещают и теней не дают ----------
def card(name, loc, size, strength, blob=(.5, .5), rot=None, target=None, power=2.0):
    """Светящаяся плоскость с мягким пятном: яркая в точке blob (в долях плоскости), к краям гаснет."""
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
    o = bpy.context.object; o.name = name; o.scale = (size[0], size[1], 1)
    if target is not None: o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    if rot is not None: o.rotation_euler = rot
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Location'].default_value = (-blob[0] * 2, -blob[1] * 2, 0); mp.inputs['Scale'].default_value = (2, 2, 0)
    gr = nt.nodes.new('ShaderNodeTexGradient'); gr.gradient_type = 'SPHERICAL'
    pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = power
    ml = nt.nodes.new('ShaderNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = strength
    em = nt.nodes.new('ShaderNodeEmission'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], gr.inputs['Vector'])
    nt.links.new(gr.outputs['Fac'], pw.inputs[0]); nt.links.new(pw.outputs['Value'], ml.inputs[0])
    nt.links.new(ml.outputs['Value'], em.inputs['Strength']); nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    o.data.materials.append(m)
    o.visible_camera = False; o.visible_diffuse = False; o.visible_shadow = False; o.visible_transmission = False; o.visible_volume_scatter = False
    return o

# куда уходит взгляд камеры, отразившись от обложки
v = (Vector(co.location) - COVER).normalized()
refl = (2 * COVER_N.dot(v) * COVER_N - v).normalized()
flat = Vector((refl.x, refl.y, 0)).normalized()
# стоячая карта: в ней светится серебро названия и рамки (ярче внизу, к верху гаснет)
card('card_foil', COVER + flat * .62 + Vector((0, 0, .17)), (.7, .62), 1.9, blob=(.5, .3), target=COVER + Vector((0, 0, .1)), power=1.6)
# карта у пола: ее отражает нижняя половина обложки — в ней проявляется глянцевый лак узора
base = Vector((COVER.x, COVER.y, 0))
card('card_gloss', base + flat * .50 + Vector((0, 0, .002)), (.55, 1.0), 6.0, blob=(.5, .34),
     rot=(0, 0, math.atan2(flat.y, flat.x) - math.pi / 2), power=1.4)

# ---------- рендер ----------
sc.render.engine = 'CYCLES'
try:
    pr = bpy.context.preferences.addons['cycles'].preferences
    pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = True
    sc.cycles.device = 'GPU'
except Exception as e:
    print('GPU недоступен:', e)
sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 8
sc.render.film_transparent = True
sc.render.resolution_x = PX; sc.render.resolution_y = round(PX * .94); sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.view_settings.exposure = .4
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '8'
sc.render.filepath = os.path.join(HERE, OUT)
bpy.ops.render.render(write_still=True)
print('RENDERED', sc.render.filepath)
