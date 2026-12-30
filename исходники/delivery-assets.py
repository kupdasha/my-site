#!/usr/bin/env python3
"""Картинки и ролики кейса «фотостиль для Яндекс Доставки» (delivery.js).
Исходного файла Фигмы на диске нет. Исходники — исходники/delivery/src (в git не идут):
это jpg и mp4, которые лежали в img/yandex до оптимизации 30.12.
Собирает в img/yandex легкие webp (у картинок этапов есть копия -s, 900 px, для телефона):
  wall/tiles.webp    — 36 мелких кадров стены одной картинкой 6 × 6 (из сетки grid.jpg,
                       без повторов и без тех, что стоят крупно); tiles-s.webp — первые 10 для телефона;
  wall/b-*.webp      — крупные кадры стены, обрезаны до 3:2; wall/cover*.webp — обложка: ячейка и слой;
  up-eyes-a          — фрагмент базы 832 px, увеличенный до размера фрагмента после апскейла;
  ret-box-*, ret-screen-* — пары для шторки ретуши, совпадают по кадру;
  box-N.mp4, box-N.webp   — анимированные скетчи коробки, 480 px, и их первые кадры.
Запуск из корня сайта: python3 исходники/delivery-assets.py"""
import cv2, numpy as np, os, subprocess
from PIL import Image

S = 'исходники/delivery/src/'
D = 'img/yandex/'
W = D + 'wall/'
os.makedirs(W, exist_ok=True)
Q = dict(quality=80, method=6)

def save(im, name, wmax, small=True):
    """webp не шире wmax и, если нужно, копия -s на 900 px"""
    im = im.convert('RGB')
    def fit(w):
        return im if im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    fit(wmax).save(f'{D}{name}.webp', **Q)
    if small: fit(900).save(f'{D}{name}-s.webp', **Q)

# ---------- обычные картинки кейса ----------
for n in ['cur1', 'cur2', 'cur3']: save(Image.open(S + n + '.jpg'), n, 1200, small=False)
for n in ['ref1', 'ref2', 'ref3', 'ref4']: save(Image.open(S + n + '.jpg'), n, 1000, small=False)   # в ряду они мелкие, крупно открываются редко
for n in ['box_man', 'box_cat', 'fam_base', 'fam_ret', 'esg1', 'esg2', 'esg3', 'esg4', 'cover', 'truck_run', 'truck_low', 'truck_side',
          'ret-eyes-a', 'ret-eyes-b', 'ret-smile-a', 'ret-smile-b']:
    save(Image.open(S + n + '.jpg'), n, 1600)

# ---------- стена ----------
grid = Image.open(S + 'grid.jpg').convert('RGB')          # 11 × 4 кадра по 300 × 200
DROP = {12, 26,            # точные повторы в сетке
        0, 14, 36, 37,     # эти кадры стоят в стене крупно
        24, 43}            # третий курьер в черном и обрезанный портрет — чтобы сетка закрылась ровно
keep = [i for i in range(44) if i not in DROP]
assert len(keep) == 36
order = [keep[(i * 13) % 36] for i in range(36)]           # серии разводим по стене
tile = lambda i: grid.crop(((i % 11) * 300, (i // 11) * 200, (i % 11) * 300 + 300, (i // 11) * 200 + 200))
sheet = Image.new('RGB', (1800, 1200))
for n, i in enumerate(order): sheet.paste(tile(i), ((n % 6) * 300, (n // 6) * 200))
sheet.save(W + 'tiles.webp', quality=78, method=6)
small = Image.new('RGB', (5 * 240, 2 * 160))
for n, i in enumerate(order[:10]): small.paste(tile(i).resize((240, 160), Image.LANCZOS), ((n % 5) * 240, (n // 5) * 160))
small.save(W + 'tiles-s.webp', quality=78, method=6)

def crop32(src, out, w):
    im = Image.open(S + src).convert('RGB')
    iw, ih = im.size
    tw = min(iw, int(ih * 1.5)); th = int(tw / 1.5)
    x = (iw - tw) // 2; y = (ih - th) // 2
    im.crop((x, y, x + tw, y + th)).resize((w, round(w / 1.5)), Image.LANCZOS).save(W + out, **Q)
for name in ['truck_run', 'truck_low', 'truck_side', 'box_man', 'box_cat', 'esg1', 'esg3', 'fam_ret']:
    crop32(name + '.jpg', f'b-{name}.webp', 640)
crop32('cover.jpg', 'cover.webp', 960)                     # ячейка обложки, она же слой на телефоне
Image.open(S + 'cover.jpg').convert('RGB').save(W + 'cover-xl.webp', quality=82, method=6)   # слой обложки на компьютере

# ---------- апскейл: фрагмент базы под размер фрагмента после апскейла ----------
base = cv2.imread(S + 'ret_base.jpg')
eyes = cv2.imread(S + 'ret-eyes-a.jpg')                    # 1244 × 600, вырезан из кадра 2144 px
best = None
for s in np.arange(0.225, 0.246, 0.001):
    t = cv2.resize(eyes, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    _, v, _, loc = cv2.minMaxLoc(cv2.matchTemplate(base, t, cv2.TM_CCOEFF_NORMED))
    if best is None or v > best[0]: best = (v, s, loc, t.shape)
v, s, (bx, by), (th, tw, _) = best
print(f'апскейл: совпадение {v:.3f}, фрагмент базы {tw}×{th} px, увеличение ×{1/s:.2f}')
frag = cv2.resize(base[by:by + th, bx:bx + tw], (1244, 600), interpolation=cv2.INTER_CUBIC)
save(Image.fromarray(cv2.cvtColor(frag, cv2.COLOR_BGR2RGB)), 'up-eyes-a', 1600)

# ---------- ретушь: коробки (окно 3:2 из вертикальных вырезок) ----------
fb = Image.open(S + 'fam-box-b.jpg').convert('RGB')        # 860 × 1440
fa = Image.open(S + 'fam-box-a.jpg').convert('RGB').resize(fb.size, Image.BICUBIC)
box = (0, 690, 860, 690 + 573)
save(fa.crop(box), 'ret-box-a', 1600); save(fb.crop(box), 'ret-box-b', 1600)

# ---------- ретушь: экран телефона (генерация 3:2 подогнана к готовому кадру 16:9) ----------
A = cv2.imread(S + 'before_cat.jpg'); B = cv2.imread(S + 'box_cat.jpg')
sift = cv2.SIFT_create(6000)
ka, da = sift.detectAndCompute(cv2.cvtColor(A, cv2.COLOR_BGR2GRAY), None)
kb, db = sift.detectAndCompute(cv2.cvtColor(B, cv2.COLOR_BGR2GRAY), None)
good = [m for m, n in cv2.BFMatcher().knnMatch(da, db, k=2) if m.distance < 0.72 * n.distance]
M, inl = cv2.estimateAffinePartial2D(np.float32([ka[g.queryIdx].pt for g in good]), np.float32([kb[g.trainIdx].pt for g in good]), method=cv2.RANSAC, ransacReprojThreshold=2.5)
A2 = cv2.warpAffine(A, M, (B.shape[1], B.shape[0]), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
x0, y0, w, h = 520, 130, 960, 640
rgb = lambda a: Image.fromarray(cv2.cvtColor(a, cv2.COLOR_BGR2RGB))
save(rgb(A2[y0:y0 + h, x0:x0 + w]), 'ret-screen-a', 1600); save(rgb(B[y0:y0 + h, x0:x0 + w]), 'ret-screen-b', 1600)

# ---------- ролики коробки: 480 px, без звука, поток начинается сразу ----------
for n in range(1, 5):
    src, out = f'{S}box-{n}.mp4', f'{D}box-{n}.mp4'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src, '-an', '-vf', 'scale=480:480:flags=lanczos', '-c:v', 'libx264', '-profile:v', 'high',
                    '-pix_fmt', 'yuv420p', '-crf', '29', '-preset', 'slow', '-movflags', '+faststart', out], check=True)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', out, '-frames:v', '1', f'{D}box-{n}.png'], check=True)
    Image.open(f'{D}box-{n}.png').convert('RGB').save(f'{D}box-{n}.webp', **Q); os.remove(f'{D}box-{n}.png')
print('готово')
