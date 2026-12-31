# Форма поваров, кейс «Кидзания»: из двух картинок Даши (ребенок в бежевом фартуке и тот же ребенок в синем, вырезаны без фона,
# Nano Banana Pro) собирает пару кадров для блока «один кадр» — портрет по пояс; при смене кадра меняются только форма и отсвет от нее.
#
#   node logo.mjs                 → tex/vk.png (знак VK из kidz.js)
#   python3 -I build.py           → img/kidzania/uniform-blue.webp, uniform-beige.webp и копии -s (900 px)
#   python3 -I build.py --nologo  → то же без логотипа на бежевом фартуке
#   python3 -I build.py --reflex=1  → сила синих рефлексов на лице (1 — как на присланной картинке, по умолчанию 1.5)
#
# Что делает:
# 1) синяя форма: за основу берется бежевая картинка, из синей переносятся форма (фартук, лямки, колпак) — по разнице
#    картинок — и синие рефлексы от нее на лице, шее и руках (суть блока); глаза, губы и контуры — из основы;
# 2) бежевая форма: на грудь фартука ставится знак VK (как напечатанный: поверх него остается фактура ткани);
# 3) обе фигуры выходят двумя видами в одной геометрии (по пояс, PAD и ROWS):
#    uniform-<цвет>-cut.webp — вырезка с прозрачным фоном и мягкой тенью: двое детей стоят в ОДНОМ светло-сером блоке,
#    фон блока — в kidz.css (.kz-duo); uniform-<цвет>.webp — та же фигура на фоне студии, для просмотра крупно.
import sys, os
from PIL import Image, ImageFilter, ImageChops
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'img', 'kidzania')
LOGO = '--nologo' not in sys.argv
PROOF = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--proof=')), '')

FRAME = (1856, 2320)          # студия под фигуру целиком (701 × 2170, по центру, низом в край)
PAD = (90, 60)                # поля вокруг фигуры в кадре: по бокам (в них лежит тень) и над колпаком
ROWS = 1140                   # сколько строк фигуры в кадре: по пояс и ниже — низ на странице тает маской (kidz.css), знак на груди
                              # целиком выше нее. У синей картинки ниже груди на белых рукавах были синие пятна — убраны (LOW)
UP = 2                        # кадр увеличен вдвое: присланные картинки небольшие (701 px), иначе на ярком экране видна ступенька
BG = (236, 238, 241)          # фон студии, как в промте; фон блока в kidz.css — тот же тон
LOGO_W = 104                  # ширина знака на фартуке, px картинки
LOGO_DY = 200                 # центр знака ниже верхнего края нагрудника, px: середина груди (108 — сразу под кромкой — Даша
                              # назвала «слишком высоко», 31.12)

beige = Image.open(os.path.join(HERE, 'src', 'beige.png')).convert('RGBA')
blue = Image.open(os.path.join(HERE, 'src', 'blue.png')).convert('RGBA')
assert beige.size == blue.size

# у присланных вырезок верх колпака вырезан с зубцами и дымкой (след удаления фона): на белом колпаке этого не видно,
# на синем — рваный край. Верхняя кромка подрезается до ровной: узкие зубцы убираются, наружу кромка не выходит
def clean_top(al, rows=70, k=11):
    al = al.astype(np.float32).copy()
    solid = al > 128
    yt = np.where(solid.any(axis=0), solid.argmax(axis=0), al.shape[0]).astype(np.float32)
    cols = np.where(yt < rows)[0]
    if not len(cols): return al
    x0, x1 = cols.min(), cols.max() + 1
    y = yt[x0:x1]
    pad = np.pad(y, k, mode='edge')
    mx = np.array([pad[i:i + 2 * k + 1].max() for i in range(len(y))])            # кромка — по самой низкой соседней точке…
    pad = np.pad(mx, k, mode='edge')
    op = np.array([pad[i:i + 2 * k + 1].min() for i in range(len(y))])            # …и обратно: широкие формы остаются на месте
    ker = np.exp(-np.arange(-6, 7) ** 2 / 8.); ker /= ker.sum()
    op = np.maximum(np.convolve(np.pad(op, 6, mode='edge'), ker, mode='valid'), y)
    yy = np.arange(al.shape[0], dtype=np.float32)[:, None]
    keep = np.clip(yy - op[None, :] + 1, 0, 1)
    keep[int(rows * 2):] = 1
    al[:, x0:x1] *= keep
    return al
alpha_fix = Image.fromarray(clean_top(np.asarray(beige)[..., 3]).astype('uint8'))
beige.putalpha(alpha_fix); blue.putalpha(alpha_fix)
A, B = np.asarray(beige).astype(np.float32), np.asarray(blue).astype(np.float32)
alpha = A[..., 3]
h, w = alpha.shape

# ---------- 1. синяя форма: основа — бежевая картинка, из синей — форма и синие рефлексы ----------
diff = np.abs(A[..., :3] - B[..., :3]).max(axis=2)
diff[alpha < 8] = 0
ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
blur = lambda arr, r: np.asarray(Image.fromarray(np.clip(arr, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)
def fblur(arr, r):                                                     # размытие дробных значений (у PIL для них его нет)
    n = int(r * 3); ker = np.exp(-np.arange(-n, n + 1) ** 2 / (2. * r * r)); ker /= ker.sum()
    res = arr.astype(np.float32)
    for ax in (0, 1):
        pad = np.pad(res, [(n, n) if a == ax else (0, 0) for a in (0, 1)], mode='edge')
        res = sum(ker[j] * np.take(pad, np.arange(j, j + arr.shape[ax]), axis=ax) for j in range(2 * n + 1))
    return res
HAT = 470                                                              # выше этой строки — колпак, ниже — фартук и лямки
# сама форма — там, где картинки отличаются сильно; мелкие островки (блики в глазах, ногти) — не форма
core = Image.fromarray(((diff > 80) * 255).astype('uint8')).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(13))
coref = blur(np.asarray(core), 1.4) / 255
# кромка формы: точки вплотную к ней, которые тоже заметно изменились (сглаженный край ткани), — тоже из синей картинки
tight = blur(np.asarray(core.filter(ImageFilter.MaxFilter(9))), 1.5) / 255
m = np.maximum(coref, ss(blur(diff, 1.2), 10, 60) * tight)
# у колпака кромка на фоне студии тоньше: без запаса по ней оставалась белая кайма от белого колпака основы
wide = blur(np.asarray(core.filter(ImageFilter.MaxFilter(15))), 2) / 255
m[:HAT] = np.maximum(coref, ss(blur(diff, 1.2), 8, 40) * wide)[:HAT]
m0 = m.copy()
# ниже груди у синей картинки на белых рукавах лежат синие пятна-подтеки (так сгенерировано), по разнице картинок они
# попадали в форму. Там форма берется строго по фартуку: в каждой строке — от крайней левой до крайней правой точки
# насыщенной синей ткани, с запасом в три точки на кромку; рукав остается из основы, и теплый отсвет бежевого на нем обесцвечен
LOW = 900
low = np.clip((np.arange(h) - LOW) / 60., 0, 1)[:, None]
ap = ((B[..., 2] - B[..., 0] >= 80) & (B[..., 0] <= 36) & (alpha > 200))   # синяя ткань фартука, и в тени тоже; подтеки на рукавах светлее
ap = np.asarray(Image.fromarray((ap * 255).astype('uint8')).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))) > 0   # без одиночных точек
xl, xr = np.full(h, w // 2), np.full(h, w // 2)
for y in range(LOW - 20, h):
    xs_ = np.where(ap[y])[0]
    if len(xs_) < 40: xl[y], xr[y] = xl[y - 1], xr[y - 1]; continue
    xl[y], xr[y] = xs_.min(), xs_.max()
med = lambda v: np.array([np.median(v[max(0, i - 15):i + 16]) for i in range(len(v))])   # кромка фартука почти прямая: отдельные синие точки подтека ее не сдвигают
xl, xr = med(xl), med(xr)
for y in range(LOW + 60, h):                                           # и резко в сторону кромка не уходит
    xr[y] = min(xr[y], np.median(xr[y - 60:y]) + 4); xl[y] = max(xl[y], np.median(xl[y - 60:y]) - 4)
xs = np.arange(w)[None, :]
apron = ((xs >= xl[:, None] - 3) & (xs <= xr[:, None] + 3)).astype(np.float32)
apron = blur(apron * 255, 1.2) / 255
m = m * (1 - low) + apron * low
base = A[..., :3].copy()
lum = base.mean(axis=2, keepdims=True)
base = base + (lum - base) * (.8 * low * (1 - apron))[..., None]        # рукава ниже груди — без бежевого отсвета
out = base * (1 - m[..., None]) + B[..., :3] * m[..., None]
# СУТЬ БЛОКА — синие рефлексы: синяя ткань бросает на лицо, шею и руки синий отсвет, на фотографиях это смотрится плохо
# (слова Даши 31.12). У ее синей картинки рефлексы есть: по краю лица у колпака, на подбородке, на кистях. Они переносятся
# на основу как плавный сдвиг цвета (разница картинок, сглаженная на несколько точек, без самой формы), поэтому глаза, губы
# и контуры остаются те же и при смене кадра меняется только форма и отсвет от нее. REFLEX — сила: 1 — как на ее картинке; в кейсе 1,5 — в размере блока отсвет иначе едва заметен (Даше сказано)
REFLEX = float(next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--reflex=")), 1.5))
free = ((m0 < .02) & (alpha > 250)).astype(np.float32)
den = fblur(free, 4)
cast = np.zeros((h, w, 3), np.float32)
for i in range(3):
    cast[..., i] = fblur((B[..., i] - A[..., i]) * free, 4) / np.maximum(den, 1e-3)
cast[den < .05] = 0
# на белых рукавах рядом с фартуком отсвет у синей картинки лежит пятном, как подтек краски: на белой ткани он ослаблен
SPILL = .45
cloth = 1 - ss(A[..., 0] - A[..., 2], 10, 28)
cloth[:HAT] = 0
k = REFLEX * (1 - (1 - SPILL) * cloth) * (1 - low) * (1 - m) * (alpha > 8)
out = out + cast * k[..., None]
blue_fix = A.copy()
blue_fix[..., :3] = out
blue_img = Image.fromarray(np.clip(blue_fix, 0, 255).astype('uint8'), 'RGBA')

# ---------- 2. логотип на бежевом фартуке ----------
beige_img = beige.copy()
cm = np.asarray(core) > 0
if LOGO:
    # нагрудник: первая строка ниже ворота, где форма идет сплошной широкой полосой
    top = next(y for y in range(600, 900) if cm[y, w // 2 - 60:w // 2 + 60].all())
    row = np.where(cm[top + LOGO_DY])[0]
    run = [x for x in row if abs(x - w // 2) < 200]
    cx, cy = (min(run) + max(run)) // 2, top + LOGO_DY
    print('нагрудник: верх', top, 'края', min(run), max(run), 'центр знака', cx, cy)
    logo = Image.open(os.path.join(HERE, 'tex', 'vk.png')).convert('RGBA').resize((LOGO_W, LOGO_W), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.45))
    L = np.asarray(logo).astype(np.float32)
    x0, y0 = cx - LOGO_W // 2, cy - LOGO_W // 2
    reg = A[y0:y0 + LOGO_W, x0:x0 + LOGO_W, :3]
    lum = reg.mean(axis=2)
    wide = np.asarray(Image.fromarray(np.clip(A[..., :3].mean(axis=2), 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(14))).astype(np.float32)[y0:y0 + LOGO_W, x0:x0 + LOGO_W]
    shade = np.clip(lum / np.maximum(wide, 1), .86, 1.12)            # фактура льна под знаком
    fold = np.clip(wide / wide.mean(), .9, 1.08)                      # крупные складки
    ink = L[..., :3] * (shade * fold)[..., None] * .97
    a = (L[..., 3] / 255 * .97)[..., None]
    out = np.asarray(beige_img).astype(np.float32)
    out[y0:y0 + LOGO_W, x0:x0 + LOGO_W, :3] = reg * (1 - a) + ink * a
    beige_img = Image.fromarray(np.clip(out, 0, 255).astype('uint8'), 'RGBA')
    print('знак в кадре: центр x %.1f%%  y %.1f%%, верх %.1f%%, ширина %.1f%%' % ((cx + PAD[0]) / (w + PAD[0] * 2) * 100, (cy + PAD[1]) / (PAD[1] + ROWS) * 100, (y0 + PAD[1]) / (PAD[1] + ROWS) * 100, LOGO_W / (w + PAD[0] * 2) * 100))

# ---------- 3. фон студии и тень ----------
W, H = FRAME
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
r = np.hypot((xx - W * .46) / (W * .75), (yy - H * .42) / (H * .8))
g = np.clip(1 - r, 0, 1) ** 1.3
rng = np.random.default_rng(7)
bg = np.zeros((H, W, 3), np.float32)
for i, c in enumerate(BG):
    bg[..., i] = c - 9 + 14 * g
bg += rng.normal(0, .55, (H, W, 1))                                    # зерно: без него у ровного фона видны ступени
ox, oy = (W - w) // 2, H - h
sil = Image.new('L', (W, H), 0); sil.paste(Image.fromarray(alpha.astype('uint8')), (ox + 30, oy + 14))
shadow = np.asarray(sil.filter(ImageFilter.GaussianBlur(46))).astype(np.float32) / 255 * .17
tight = Image.new('L', (W, H), 0); tight.paste(Image.fromarray(alpha.astype('uint8')), (ox + 9, oy + 4))
shadow = np.maximum(shadow, np.asarray(tight.filter(ImageFilter.GaussianBlur(12))).astype(np.float32) / 255 * .1)
SH = np.array([58, 66, 82], np.float32)
bgs = bg * (1 - shadow[..., None]) + SH * shadow[..., None]
back = Image.fromarray(np.clip(bgs, 0, 255).astype('uint8'), 'RGB')

cx0, cy0 = ox - PAD[0], oy - PAD[1]
cw_, ch_ = w + PAD[0] * 2, PAD[1] + ROWS
box = (cx0, cy0, cx0 + cw_, cy0 + ch_)
print('кадр %d × %d, пропорция %.4f' % (cw_, ch_, cw_ / ch_))
up = lambda im: im.resize((cw_ * UP, ch_ * UP), Image.LANCZOS)
upf = lambda arr: np.asarray(Image.fromarray(arr.astype(np.float32), 'F').resize((cw_ * UP, ch_ * UP), Image.LANCZOS))

# тень у вырезки тает к краям кадра: иначе у левого, правого и верхнего края была бы видна ее обрезанная кромка
win = np.ones((ch_, cw_), np.float32)
fade = np.clip(np.arange(cw_) / 44., 0, 1); win *= np.minimum(fade, fade[::-1])[None, :]
win *= np.clip(np.arange(ch_) / 44., 0, 1)[:, None]
# Вырезки стоят прямо на странице (белой, в дружеской версии — черной), серого фона у блока нет (просьба Даши 31.12).
# На белом у белого колпака и рукавов нет края, поэтому вокруг фигуры ровный мягкий ореол-тень (на черном он не виден)
SHADE = float(next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--shade=')), 1))
halo = Image.new('L', (W, H), 0); halo.paste(Image.fromarray(alpha.astype('uint8')), (ox + 3, oy + 4))
halo = np.asarray(halo.filter(ImageFilter.GaussianBlur(15))).astype(np.float32) / 255
sh_c = np.maximum(shadow * .8, halo * .2)[cy0:cy0 + ch_, cx0:cx0 + cw_] * win * SHADE

def views(fig):
    # на фоне студии — для просмотра крупно
    f = back.copy(); f.paste(fig, (ox, oy), fig)
    solid = up(f.crop(box)).filter(ImageFilter.UnsharpMask(1.4, 45, 2))
    # вырезка: фигура и тень, фон прозрачный. Цвет считается с умноженной прозрачностью, чтобы у кромки не было каймы
    F = np.zeros((ch_, cw_, 4), np.float32)
    fa = np.asarray(fig).astype(np.float32)
    # кромка: у присланных вырезок в крайних двух-трех точках остался цвет прежнего фона (на черной странице — светлая
    # кайма у синего колпака, темные зубцы у белого). Цвет кромки берется изнутри фигуры
    al = fa[..., 3]
    core = np.asarray(Image.fromarray(((al >= 250) * 255).astype('uint8')).filter(ImageFilter.MinFilter(5))).astype(np.float32) / 255
    den = blur(core * 255, 3) / 255
    band = (core < .5) & (den > .04) & (al > 0)
    for i in range(3):
        fa[..., i] = np.where(band, blur(fa[..., i] * core, 3) / np.maximum(den, 1e-3), fa[..., i])
    C = np.zeros((ch_, cw_), np.float32); C[PAD[1]:, PAD[0]:PAD[0] + w] = core[:ROWS]
    F[PAD[1]:, PAD[0]:PAD[0] + w] = fa[:ROWS]
    af = F[..., 3] / 255
    a_out = af + sh_c * (1 - af)
    prem = F[..., :3] * af[..., None] + SH * (sh_c * (1 - af))[..., None]
    A2 = np.clip(upf(a_out), 0, 1); af2 = np.clip(upf(af), 0, 1)
    rgb = np.stack([upf(prem[..., i]) for i in range(3)], axis=2) / np.maximum(A2, 1e-4)[..., None]
    sharp = np.asarray(solid).astype(np.float32)
    inner = (upf(C) > .98)[..., None]                                 # внутри фигуры (без кромки) — тот же резкий кадр, что на студии
    rgb = np.where(inner, sharp, rgb)
    cut = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), A2 * 255]).astype('uint8'), 'RGBA')
    return solid, cut

res = {}
for name, fig in (('uniform-blue', blue_img), ('uniform-beige', beige_img)):
    res[name], res[name + '-cut'] = views(fig)
d = np.abs(np.asarray(res['uniform-blue']).astype(int) - np.asarray(res['uniform-beige']).astype(int)).max(axis=2)
print('разница кадров: фон слева max %d, вся картинка >12: %.1f%%' % (d[:, :20].max(), (d > 12).mean() * 100))
if PROOF:
    os.makedirs(PROOF, exist_ok=True)
    for k, im in res.items(): im.save(os.path.join(PROOF, k + '.png'))
else:
    for k, im in res.items():
        im.save(os.path.join(OUT, k + '.webp'), quality=88, method=6)
        s = im.resize((900, round(900 * im.height / im.width)), Image.LANCZOS)
        s.save(os.path.join(OUT, k + '-s.webp'), quality=84, method=6)
        print(k, im.size, os.path.getsize(os.path.join(OUT, k + '.webp')) // 1024, 'КБ,  -s', os.path.getsize(os.path.join(OUT, k + '-s.webp')) // 1024, 'КБ')
