#!/usr/bin/env python3
"""Картинки кейса «фотостиль для Яндекс Доставки» (delivery.js).
Исходного файла Фигмы на диске нет. Исходники — исходники/delivery/src (в git не идут):
это jpg и mp4, которые лежали в img/yandex до оптимизации 30.12.
Собирает в img/yandex легкие webp:
  картинки блоков     — полная (крупно по нажатию) и, где ячейка заметно уже картинки, копия -s:
                        ее берет delivery.js (SLIM: ширины копий там должны совпадать со здешними);
  wall/tiles.webp     — 36 мелких кадров стены одной картинкой 6 × 6 (из сетки grid.jpg,
                        без повторов и без тех, что стоят крупно); tiles-s.webp — первые 10 для телефона;
  wall/b-*.webp       — крупные кадры стены, обрезаны до 3:2; wall/cover*.webp — обложка: ячейка и слой.
Ролики-скетчи коробки (box-N.mp4) в кейсе больше не стоят: коробки рисует delivery.js.
Запуск из корня сайта: python3 исходники/delivery-assets.py"""
import os
from PIL import Image

S = 'исходники/delivery/src/'
D = 'img/yandex/'
W = D + 'wall/'
os.makedirs(W, exist_ok=True)
Q = dict(quality=80, method=6)

def save(name, wmax, small=0):
    """webp не шире wmax и, если задано, копия -s шириной small"""
    im = Image.open(S + name + '.jpg').convert('RGB')
    def fit(w):
        return im if im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    fit(wmax).save(f'{D}{name}.webp', **Q)
    if small: fit(small).save(f'{D}{name}-s.webp', **Q)

# ---------- картинки блоков: [имена, ширина полной, ширина копии -s] ----------
for names, wmax, small in [
    (['cur1', 'cur2', 'cur3'], 1200, 0),
    (['ref1', 'ref2', 'ref3', 'ref4'], 1000, 0),                      # в ряду они мелкие, крупно открываются редко
    (['box_man', 'box_cat', 'cover', 'truck_run', 'truck_low', 'truck_side', 'esg1', 'esg2', 'esg3', 'esg4'], 1600, 900),
    (['fam_ret'], 1600, 0),                                           # только крупно, из стены
    (['grid'], 2400, 1400),                                           # сетка «44 превью без ретуши»
    (['ret_base', 'ret_up', 'ret_krea', 'ret_final'], 1200, 680),     # четыре портрета в ряд
    (['ret-eyes-a', 'ret-eyes-b'], 1600, 900),
    (['ret-smile-a', 'ret-smile-b', 'fam-box-a', 'phone-a'], 1600, 0),
    (['fam-box-b'], 1200, 520),
    (['phone-b'], 1200, 560),
]:
    for n in names: save(n, wmax, small)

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

print('готово')
