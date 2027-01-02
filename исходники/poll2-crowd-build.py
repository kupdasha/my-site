#!/usr/bin/env python3
"""Руки зала для кейса «интерактивные презентации» (poll2, блок hall) — из картинок.

Даша попросила руки не моделью, а картинками (31.12: объемные руки «все еще страшные»).
На входе — листы, сгенерированные нейросетью (промты — ниже), с любыми именами файлов:
  ряд поднятых рук (вид со спины зала), каждая рука отдельно, срезана нижним краем листа;
  ряд рук с поднятым телефоном, экран телефона залит чистым зеленым (#00FF00) — такой лист скрипт узнает сам по зеленому.
Скрипт режет лист на отдельные руки, приводит к одному масштабу, на зеленые экраны кладет настоящую
страницу участника (img/vsluh/hall-phone.webp: вопрос и три выбранных ответа) и собирает
  img/vsluh/crowd/hands.webp, phones.webp, screens.webp и crowd.json — их читает poll2-crowd.js;
  рядом легкие копии для телефона и планшета (hands-s.webp, phones-s.webp, screens-s.webp, в crowd.json — раздел s).
Картинка без прозрачности сначала вырезается средствами macOS (исходники/poll2-crowd-cut.swift).

  python3 исходники/poll2-crowd-build.py [папка с листами]      (по умолчанию исходники/poll2-crowd)

Промты для листов (Nano Banana Pro или другая модель с фотореализмом, 4K). Фон — ровный светло-серый:
его вырезает сам скрипт; если модель умеет прозрачный фон, можно и с ним.

Лист с руками, 21:9:
  Photorealistic studio photograph, 21:9. A neat horizontal row of eight separate raised arms of eight different
  people on a plain seamless light grey background. Each arm is perfectly vertical and is cropped by the bottom edge
  of the frame at the forearm: no elbows, no shoulders, no bodies, no faces. The arms are evenly spaced with clear
  empty gaps between them, they never touch or overlap, all at the same scale, hands at about the same height.
  Seen from behind, as from the back row of an audience looking at a stage: we see the backs of the hands.
  Friendly, relaxed, lively gestures of people raising a hand to answer a question, left to right: open hand with
  fingers loosely spread; index finger pointing up; relaxed open hand, slightly tilted; open hand, fingers together;
  waving hand, fingers spread; index finger pointing up; relaxed open hand; open hand, fingers spread wide.
  Natural correct anatomy, exactly five fingers on each hand, short neat natural nails, healthy warm skin, diverse
  skin tones from fair to deep brown. Long sleeves of plain garments, left to right: black fine-knit sweater, white
  cotton shirt, violet-blue (#5B4BFF) sweatshirt, lilac (#B9B0FF) knit sweater, black hoodie, lime-yellow (#E2FB5A)
  sweatshirt, white knit sweater, violet-blue (#5B4BFF) shirt. Soft bright daylight studio lighting from above and
  front, clean premium editorial look, crisp focus, high detail. No jewelry, no watches, no tattoos, no text,
  no logos, no cast shadows on the background.

Лист с телефонами, 16:9:
  Photorealistic studio photograph, 16:9. A neat horizontal row of five separate raised arms of five different
  people on a plain seamless light grey background, each holding a modern smartphone high above the head.
  Seen from behind, as from the back row of an audience: the phone screen faces the camera straight-on, the phone
  is upright (portrait) and not tilted. The fingers hold the phone from behind and wrap around its edges, the thumb
  rests on the side edge; nothing covers the screen. The whole screen of every phone is filled with flat pure
  chroma green (#00FF00), evenly lit, no reflections, no icons, no notch (it will be replaced later); thin black
  bezel, rounded corners. Each arm is perfectly vertical and is cropped by the bottom edge of the frame at the
  forearm: no elbows, no shoulders, no bodies, no faces. The arms are evenly spaced with clear gaps, never touch
  or overlap, all at the same scale. Natural correct anatomy, short neat natural nails, healthy warm skin, diverse
  skin tones from fair to deep brown. Long sleeves of plain garments, left to right: black fine-knit sweater,
  violet-blue (#5B4BFF) sweatshirt, white cotton shirt, lilac (#B9B0FF) knit sweater, lime-yellow (#E2FB5A)
  sweatshirt. Soft bright daylight studio lighting from above and front, clean premium editorial look, crisp focus,
  high detail. No jewelry, no watches, no tattoos, no text, no logos, no cast shadows on the background.
"""
import json, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
import cv2
from PIL import Image
from scipy import ndimage as ndi

SITE = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else SITE / 'исходники' / 'poll2-crowd'
OUT = SITE / 'img' / 'vsluh' / 'crowd'
PAGE = SITE / 'img' / 'vsluh' / 'hall-phone.webp'
ARM = 150          # ширина рукава у нижнего края в спрайте: вдвое крупнее, чем на странице; у листов от 31.12 это почти их родной размер — картинки не растягиваются
SCREEN = .78       # ширина экрана телефона в долях ширины рукава
MAXH = 880         # спрайт не выше: ниже рука все равно за краем блока
GAP = 4

def cutter():
    exe = Path(tempfile.gettempdir()) / 'poll2-crowd-cut'
    src = SITE / 'исходники' / 'poll2-crowd-cut.swift'
    if not exe.exists() or exe.stat().st_mtime < src.stat().st_mtime:
        subprocess.run(['swiftc', '-O', str(src), '-o', str(exe)], check=True)
    return exe

def load(path):
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im)[..., 3]
    if (a < 250).mean() < .05:      # прозрачности нет — вырезаем предметы с фона
        tmp = Path(tempfile.gettempdir()) / (path.stem + '-cut.png')
        subprocess.run([str(cutter()), str(path), str(tmp)], check=True)
        im = Image.open(tmp).convert('RGBA')
    return np.array(im)

def pieces(rgba):
    """Отдельные руки листа, слева направо."""
    solid = rgba[..., 3] > 40
    lab, n = ndi.label(ndi.binary_closing(solid, iterations=2))
    if not n: return []
    area = ndi.sum(solid, lab, range(1, n + 1))
    keep = [i + 1 for i, s in enumerate(area) if s > .2 * np.median(area[area > area.max() * .05])]
    out = []
    for k in keep:
        ys, xs = np.where(lab == k)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        p = rgba[y0:y1, x0:x1].copy()
        p[..., 3] = np.where(lab[y0:y1, x0:x1] == k, p[..., 3], 0)
        out.append((x0, p))
    return [p for _, p in sorted(out, key=lambda t: t[0])]

def arm_width(p):
    """Ширина руки у нижнего края (рукав)."""
    a = p[..., 3] > 40
    rows = a[int(a.shape[0] * .9):]
    w = rows.sum(1)
    return float(np.median(w[w > 0])) if (w > 0).any() else float(a.shape[1])

# ---------- вырезка ----------
# Все считается вдвое крупнее итогового спрайта (UP) и ужимается в самом конце: края выходят гладкими.
# История: в первой сборке экран вставлялся по жесткой маске зеленого — по краю экрана шла рваная черно-зеленая кайма,
# у рук оставался светлый ободок прежнего фона, у белых рубашек край был выкушен («плохая обтравка», комментарий Даши 02.01).
UP = 2

def scaled(p, k):
    """Картинка в k раз: цвет умножен на прозрачность, иначе по краю проступает цвет фона."""
    h, w = p.shape[:2]
    f = p.astype(np.float32) / 255
    f[..., :3] *= f[..., 3:]
    f = np.clip(cv2.resize(f, (max(1, round(w * k)), max(1, round(h * k))), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC), 0, 1)
    f[..., :3] = np.clip(f[..., :3] / np.clip(f[..., 3:], 1e-3, 1), 0, 1)
    return f

def hsv(rgb):
    hi, lo = rgb.max(-1), rgb.min(-1)
    return (hi - lo) / np.maximum(hi, 1e-3), hi        # насыщенность и яркость

def sleeve_top(rgb, solid):
    """Строка, с которой начинается белый рукав: почти все точки светлые и бесцветные."""
    sat, val = hsv(rgb)
    pale = (sat < .1) & (val > .72) & solid
    share = pale.sum(1) / np.maximum(solid.sum(1), 1)
    rows = np.where(ndi.uniform_filter1d(share, 9) > .8)[0]
    return int(rows[0]) if len(rows) else None

def smooth_sleeve(rgb, solid, u):
    """Белая рубашка на белом листе: вырезка выкусила край. Берем внешний контур рукава и выравниваем его по высоте."""
    top = sleeve_top(rgb, solid)
    if top is None: return solid
    h, w = solid.shape
    ys = np.arange(top, h)
    L = np.array([np.argmax(solid[y]) if solid[y].any() else w for y in ys], float)
    R = np.array([w - 1 - np.argmax(solid[y][::-1]) if solid[y].any() else 0 for y in ys], float)
    n = int(round(26 * u)) | 1
    L = ndi.maximum_filter1d(ndi.minimum_filter1d(L, n, mode='nearest'), n, mode='nearest')     # закрыть выемки
    R = ndi.minimum_filter1d(ndi.maximum_filter1d(R, n, mode='nearest'), n, mode='nearest')
    L, R = (ndi.gaussian_filter1d(v, 3.2 * u, mode='nearest') for v in (L, R))
    out = solid.copy()
    xs = np.arange(w)
    for y, l, r in zip(ys, L, R): out[y] = (xs >= l) & (xs <= r)
    return out

def edge(f, u, keep=None):
    """Гладкий край без каймы: контур по сглаженному расстоянию, внутрь на долю пикселя; цвет каемки берется изнутри фигуры.
    keep — где цвет не трогать (телефон: его тонкая рамка и есть край)."""
    solid = f[..., 3] > .5
    # крошечные дырки внутри фигуры закрываем, просветы между пальцами остаются просветами
    lab, n = ndi.label(~solid)
    if n: small = np.isin(lab, 1 + np.where(ndi.sum(~solid, lab, range(1, n + 1)) < 9 * u * u)[0]); solid |= small
    solid = ndi.binary_opening(solid, iterations=max(1, round(u * .6)))
    white = sleeve_top(f[..., :3], solid) is not None
    shape = smooth_sleeve(f[..., :3], solid, u) if white else solid
    src = ndi.distance_transform_edt(solid) >= 2.6 * u                      # здесь цвет точно свой
    if keep is not None: src |= keep & (f[..., 3] > .95)
    idx = ndi.distance_transform_edt(~src, return_distances=False, return_indices=True)
    inner = f[..., :3][idx[0], idx[1]]
    inner = np.dstack([cv2.GaussianBlur(inner[..., c], (0, 0), .8 * u) for c in range(3)])
    w = np.clip((ndi.distance_transform_edt(solid) / u - 1.2) / 1.6, 0, 1)[..., None]
    if keep is not None: w = np.where(keep[..., None] & (f[..., 3:] > .6), 1, w)
    rgb = f[..., :3] * w + inner * (1 - w)
    sd = ndi.distance_transform_edt(shape) - ndi.distance_transform_edt(~shape)
    sd = cv2.GaussianBlur(sd.astype(np.float32), (0, 0), 1.3 * u)
    alpha = np.clip(sd / UP - .7 * u / UP + .5, 0, 1)
    return np.dstack([rgb, alpha]).astype(np.float32)

def finish(f):
    h, w = f.shape[:2]
    return (scaled(np.clip(f * 255 + .5, 0, 255).astype(np.uint8), 1 / UP) * 255 + .5).astype(np.uint8)

def key(p):
    """Сколько зеленого экрана в каждой точке: 1 — экран, 0 — рамка или палец, между ними — сглаженный край."""
    r, g, b = (p[..., i].astype(np.float32) / 255 for i in range(3))
    k = np.clip((g - np.maximum(r, b)) / .96, 0, 1) * (p[..., 3] > 30)
    lab, n = ndi.label(k > .5)
    if not n: return None
    big = lab == 1 + int(np.argmax(ndi.sum(k > .5, lab, range(1, n + 1))))
    if big.sum() < 400: return None
    return np.where(ndi.binary_dilation(big, iterations=4), k, 0)

def line(t, v):
    """Прямая v = a t + b; пальцы поверх экрана и скругления отбрасываются."""
    ok = np.ones(len(t), bool)
    for _ in range(8):
        a, b = np.polyfit(t[ok], v[ok], 1)
        d = np.abs(v - (a * t + b)); ok = d <= max(.6, np.median(d[ok]) * 2.5)
    return a, b

def quad(k):
    """Четыре угла экрана: пересечения его ребер (верхний левый, верхний правый, нижний правый, нижний левый)."""
    m = k > .5
    ys, xs = np.where(m); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    Y = np.arange(int(y0 + (y1 - y0) * .1), int(y1 - (y1 - y0) * .1)); X = np.arange(int(x0 + (x1 - x0) * .22), int(x1 - (x1 - x0) * .22))
    w, h = m.shape[1], m.shape[0]
    le = line(Y, np.array([np.argmax(m[y]) for y in Y], float)); ri = line(Y, np.array([w - np.argmax(m[y][::-1]) for y in Y], float))
    to = line(X, np.array([np.argmax(m[:, x]) for x in X], float)); bo = line(X, np.array([h - np.argmax(m[::-1, x]) for x in X], float))
    def cross(v, g):                       # x = a y + b и y = c x + d
        (a, b), (c, d) = v, g
        y = (c * b + d) / (1 - a * c); return [a * y + b, y]
    return np.float32([cross(le, to), cross(ri, to), cross(ri, bo), cross(le, bo)])

def put(f, k, box, page):
    """Страница участника вместо зеленого: зеленая доля точки вычитается, на ее место встает ровно такая же доля страницы.
    Палец поверх экрана и сглаженный край рамки остаются как на фотографии."""
    h, w = f.shape[:2]
    sw, sh = np.linalg.norm(box[1] - box[0]), np.linalg.norm(box[3] - box[0])
    crop = page[:min(page.shape[0], int(round(sh / sw * page.shape[1])))]
    small = cv2.resize(crop, (max(1, int(round(sw * 2))), max(1, int(round(sh * 2)))), interpolation=cv2.INTER_AREA)
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [small.shape[1], 0], [small.shape[1], small.shape[0]], [0, small.shape[0]]]), box)
    page_w = cv2.warpPerspective(small, M, (w, h), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE).astype(np.float32) / 255
    rgb = f[..., :3].copy()
    near = ndi.binary_dilation(k > .03, iterations=8 * UP)
    g = np.clip(rgb[..., 1] - k, 0, 1)
    r, b = rgb[..., 0], rgb[..., 2]
    rgb[..., 1] = np.where(near, np.minimum(g, np.minimum(r, b) + np.abs(r - b) * .45), rgb[..., 1])     # зеленый отсвет на рамке и пальцах
    rgb *= (1 - np.clip((k - .7) / .25, 0, 1))[..., None]          # посреди экрана от зеленого не остается ничего: страница своего цвета, без сиреневого налета
    rgb = np.clip(rgb + page_w * k[..., None], 0, 1)
    return np.dstack([rgb, f[..., 3]])

def norm(sheet, phones=False):
    ps = [np.pad(p, ((8, 0), (8, 8), (0, 0))) for p in pieces(sheet)]
    if not ps: return []
    k = ARM / float(np.median([arm_width(p) for p in ps]))
    keys = [key(p) if phones else None for p in ps]
    if phones:
        # телефоны меряем по экрану, а не по рукаву: рукава бывают толстые и тонкие, а экран у всех примерно один
        qs = [quad(x) for x in keys if x is not None]
        k = ARM * SCREEN / float(np.median([np.linalg.norm(q[1] - q[0]) for q in qs]))
    out, u = [], k * UP
    for p, kk in zip(ps, keys):
        f = scaled(p, u); item = {}
        if kk is not None:
            kk = np.clip(cv2.resize(kk.astype(np.float32), (f.shape[1], f.shape[0]), interpolation=cv2.INTER_CUBIC), 0, 1)
            item.update(key=kk, box=quad(kk))
        f = f[:MAXH * UP]
        if kk is not None:
            kk = item['key'] = kk[:MAXH * UP]
            # телефон целиком (экран с рамкой) — его край и цвет не трогаем
            keep = ndi.binary_dilation(cv2.fillConvexPoly(np.zeros(kk.shape, np.uint8), item['box'].astype(np.int32), 1) > 0, iterations=int(round(7 * u)))
            f = edge(f, u, keep)
        else: f = edge(f, u)
        a = f[..., 3] > .2
        xs = np.where(a[int(a.shape[0] * .94):].any(0))[0]
        low = f[int(f.shape[0] * .86):]
        col = np.median(low[low[..., 3] > .8][:, :3], axis=0) * 255 if (low[..., 3] > .8).any() else np.zeros(3)
        item.update(img=f, px=round(float((xs.min() + xs.max()) / 2) / UP if len(xs) else f.shape[1] / 2 / UP, 1), c=[int(v) for v in col])   # c — цвет рукава
        out.append(item)
    return out

def green(p):
    r, g, b, a = [p[..., i].astype(np.int32) for i in range(4)]
    return (a > 60) & (g > 120) & (g > r * 1.45) & (g > b * 1.45)

SMALL = .7        # легкие копии для телефона и планшета (hands-s.webp и так далее): там руки на странице мельче

def shrink(img, size=None):
    """Уменьшенная копия вырезанной картинки: цвет усредняется с учетом прозрачности, иначе по краю появляется темная кайма."""
    h, w = img.shape[:2]
    tw, th = size or (max(1, round(w * SMALL)), max(1, round(h * SMALL)))
    f = img.astype(np.float32)
    a = f[..., 3:4] / 255
    pre = cv2.resize(np.dstack([f[..., :3] * a, f[..., 3:4]]), (tw, th), interpolation=cv2.INTER_AREA)
    alpha = pre[..., 3:4]
    rgb = np.where(alpha > .5, pre[..., :3] / np.maximum(alpha, 1e-3) * 255, 0)
    return np.clip(np.dstack([rgb, alpha]) + .5, 0, 255).astype(np.uint8)

def air(page):
    """Воздух на странице участника: сверху — место под строку состояния телефона (марка не упирается в скругленный угол),
    между вопросом и вариантами — отступ, как в самой рамке (см. AIR в poll2-build.mjs). Лишнее убирается из пустой середины."""
    h, w = page.shape[:2]
    bg = page[h * 2 // 3, 4]
    row = lambda n: np.broadcast_to(bg, (n, w, 3)).astype(page.dtype)
    side = page[:, int(w * .5)]                                   # посередине страницы: фон, потом белая карточка
    card = next(y for y in range(int(h * .1), h) if (side[y:y + 6] > 252).all())
    top, gap, cut = int(h * .034), int(h * .017), int(h * .62)
    return np.concatenate([row(top), page[:card - 2], row(gap), page[card - 2:cut], page[cut + top + gap:]])

def atlas(items, name, q=86):
    W = sum(i.shape[1] for i in items) + GAP * (len(items) - 1)
    Hh = max(i.shape[0] for i in items)
    sheet = Image.new('RGBA', (W, Hh), (0, 0, 0, 0))
    rects, x = [], 0
    for i in items:
        sheet.paste(Image.fromarray(i), (x, 0))
        rects.append({'x': x, 'w': i.shape[1], 'h': i.shape[0]})
        x += i.shape[1] + GAP
    sheet.save(OUT / name, 'WEBP', quality=q, method=6, alpha_quality=92, exact=False)
    return {'src': name, 'w': W, 'h': Hh}, rects

def main():
    hands, phones = [], []
    for f in sorted(f for f in SRC.iterdir() if f.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp', '.tif', '.tiff')):
        sheet = load(f)
        # лист с телефонами узнаем по зеленым экранам
        is_phones = green(sheet).sum() > .004 * (sheet[..., 3] > 40).sum()
        got = norm(sheet, phones=is_phones)
        print(f'{f.name}: {"телефоны" if is_phones else "руки"}, {len(got)}')
        (phones if is_phones else hands).extend(got)
    if not hands or not phones:
        sys.exit(f'в {SRC} нужны лист с руками и лист с телефонами: рук {len(hands)}, телефонов {len(phones)}')
    OUT.mkdir(parents=True, exist_ok=True)
    pg = np.array(Image.open(PAGE).convert('RGB'))
    hh, hw = pg.shape[0] // 2, pg.shape[1] // 2
    pages = [air(pg[(i // 2) * hh:(i // 2 + 1) * hh, (i % 2) * hw:(i % 2 + 1) * hw]) for i in range(4)]   # вопрос и три выбранных ответа
    for s in hands: s['img'] = finish(s['img'])
    bases, crops, meta_p = [], [], []
    for n, s in enumerate(phones):
        if 'key' not in s:
            print(f'телефон {n + 1}: зеленый экран не найден — пропущен'); continue
        f, k, box = s['img'], s['key'], s['box']
        bases.append(finish(put(f, k, box, pages[0])))
        q = box / UP
        x0, y0 = np.maximum(0, np.floor(q.min(0)).astype(int) - 2); x1, y1 = np.ceil(q.max(0)).astype(int) + 2
        # накладка с выбранным ответом — только сам экран: края телефона в ней нет, он не становится толще
        scr = np.clip(k * 1.6, 0, 1)
        crops.append([finish(np.dstack([(g := put(f, k, box, pages[i]))[..., :3], g[..., 3] * scr]))[y0:y1, x0:x1] for i in (1, 2, 3)])
        meta_p.append({'px': s['px'], 'c': s['c'], 'scr': {'x': int(x0), 'y': int(y0), 'w': int(x1 - x0), 'h': int(y1 - y0)}})
    a_h, r_h = atlas([s['img'] for s in hands], 'hands.webp')
    a_p, r_p = atlas(bases, 'phones.webp')
    a_s, r_s = atlas([c for three in crops for c in three], 'screens.webp', q=88)
    data = {
        'arm': ARM,
        'hands': {**a_h, 'items': [{**r, 'px': s['px'], 'c': s['c']} for r, s in zip(r_h, hands)]},
        'phones': {**a_p, 'items': [{**r, **m} for r, m in zip(r_p, meta_p)]},
        'screens': {**a_s, 'items': [r_s[i * 3:i * 3 + 3] for i in range(len(crops))]},
    }
    # легкий набор: те же руки в 0,7 размера, все числа пересчитаны; poll2-crowd.js берет его на телефоне и планшете
    k = SMALL
    scr_s = [{kk: int(round(v * k)) for kk, v in m['scr'].items()} for m in meta_p]
    a_h, r_h = atlas([shrink(s['img']) for s in hands], 'hands-s.webp', q=80)
    a_p, r_p = atlas([shrink(b) for b in bases], 'phones-s.webp', q=80)
    a_s, r_s = atlas([shrink(c, (sc['w'], sc['h'])) for three, sc in zip(crops, scr_s) for c in three], 'screens-s.webp', q=82)
    data['s'] = {
        'arm': ARM * k,
        'hands': {**a_h, 'items': [{**r, 'px': round(s['px'] * k, 1), 'c': s['c']} for r, s in zip(r_h, hands)]},
        'phones': {**a_p, 'items': [{**r, 'px': round(m['px'] * k, 1), 'c': m['c'], 'scr': sc} for r, m, sc in zip(r_p, meta_p, scr_s)]},
        'screens': {**a_s, 'items': [r_s[i * 3:i * 3 + 3] for i in range(len(crops))]},
    }
    (OUT / 'crowd.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
    size = sum(f.stat().st_size for f in OUT.iterdir())
    print(f'рук {len(hands)}, телефонов {len(bases)}; {OUT.relative_to(SITE)}: {round(size / 1024)} КБ')
    short = [n + 1 for n, s in enumerate(hands) if s['img'].shape[0] < ARM * 3.6]
    if short: print('короткие руки (рукав может не дойти до края блока):', short)

main()
