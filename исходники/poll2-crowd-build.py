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

def resize(p, k):
    h, w = p.shape[:2]
    # цвет умножаем на прозрачность: иначе по краю при уменьшении проступает цвет фона
    f = p.astype(np.float32) / 255
    f[..., :3] *= f[..., 3:]
    f = cv2.resize(f, (max(1, round(w * k)), max(1, round(h * k))), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
    al = np.clip(f[..., 3:], 1e-4, 1)
    f[..., :3] = np.clip(f[..., :3] / al, 0, 1)
    return np.clip(f * 255 + .5, 0, 255).astype(np.uint8)

def norm(sheet, phones=False):
    ps = pieces(sheet)
    if not ps: return []
    k = ARM / float(np.median([arm_width(p) for p in ps]))
    if phones:
        # телефоны меряем по экрану, а не по рукаву: рукава бывают толстые и тонкие, а экран у всех примерно один
        ws = [float(np.linalg.norm(b[1] - b[0])) for b in (screen(p) for p in ps) if b is not None for b in [b[0]]]
        if ws: k = ARM * SCREEN / float(np.median(ws))
    out = []
    for p in ps:
        p = resize(p, k)[:MAXH]
        a = p[..., 3] > 40
        xs = np.where(a[int(a.shape[0] * .94):].any(0))[0]
        px = float((xs.min() + xs.max()) / 2) if len(xs) else p.shape[1] / 2
        low = p[int(p.shape[0] * .86):]
        col = np.median(low[low[..., 3] > 200][:, :3], axis=0) if (low[..., 3] > 200).any() else np.zeros(3)
        out.append({'img': p, 'px': round(px, 1), 'c': [int(v) for v in col]})   # c — цвет рукава
    return out

def green(p):
    r, g, b, a = [p[..., i].astype(np.int32) for i in range(4)]
    return (a > 60) & (g > 120) & (g > r * 1.45) & (g > b * 1.45)

def order(pts):
    """Четыре угла: верхний левый, верхний правый, нижний правый, нижний левый."""
    pts = pts[np.argsort(pts[:, 1])]
    top, bot = pts[:2][np.argsort(pts[:2, 0])], pts[2:][np.argsort(pts[2:, 0])]
    return np.float32([top[0], top[1], bot[1], bot[0]])

def screen(p):
    """Экран телефона: углы зеленой области и ее мягкая маска."""
    m = green(p)
    lab, n = ndi.label(m)
    if not n: return None
    k = 1 + int(np.argmax(ndi.sum(m, lab, range(1, n + 1))))
    core = ndi.binary_fill_holes(lab == k)
    cnt, _ = cv2.findContours(core.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    box = order(cv2.boxPoints(cv2.minAreaRect(max(cnt, key=cv2.contourArea))))
    # зеленое по краю экрана (кайма) закрываем тоже: область чуть шире, но только там, где пиксель зеленоватый
    r, g, b = [p[..., i].astype(np.int32) for i in range(3)]
    loose = (g > 90) & (g > r * 1.15) & (g > b * 1.15) & ndi.binary_dilation(lab == k, iterations=4)
    mask = cv2.GaussianBlur(((lab == k) | loose).astype(np.float32), (0, 0), .8)
    return box, mask

def put(p, box, mask, page):
    """Страница участника на экране телефона: палец, который лежит поверх экрана, остается на месте."""
    h, w = p.shape[:2]
    sw, sh = np.linalg.norm(box[1] - box[0]), np.linalg.norm(box[3] - box[0])
    ph, pw = page.shape[:2]
    # страница заполняет экран целиком, лишнее срезается снизу
    k = sw / pw
    crop = page[:min(ph, int(round(sh / k)))]
    small = cv2.resize(crop, (max(1, int(round(sw * 2))), max(1, int(round(crop.shape[0] * k * 2)))), interpolation=cv2.INTER_AREA)
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [small.shape[1], 0], [small.shape[1], small.shape[0]], [0, small.shape[0]]]), box)
    warped = cv2.warpPerspective(small, M, (w, h), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)
    out = p.copy().astype(np.float32)
    a = mask[..., None]
    out[..., :3] = out[..., :3] * (1 - a) + warped[..., :3].astype(np.float32) * a
    # зеленый отсвет экрана на рамке телефона и на пальцах рядом: зеленый канал прижимаем к остальным
    ring = ndi.binary_dilation(mask > .05, iterations=7) & (mask < .6)
    r, g, b = out[..., 0], out[..., 1], out[..., 2]
    top = np.maximum(r, b)
    out[..., 1] = np.where(ring & (g > top * 1.04), top + (g - top) * .08, g)
    return np.clip(out + .5, 0, 255).astype(np.uint8)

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
    pages = [pg[(i // 2) * hh:(i // 2 + 1) * hh, (i % 2) * hw:(i % 2 + 1) * hw] for i in range(4)]   # вопрос и три выбранных ответа
    bases, crops, meta_p = [], [], []
    for n, s in enumerate(phones):
        sc = screen(s['img'])
        if sc is None:
            print(f'телефон {n + 1}: зеленый экран не найден — пропущен'); continue
        box, mask = sc
        bases.append(put(s['img'], box, mask, pages[0]))
        x0, y0 = np.floor(box.min(0)).astype(int) - 3; x1, y1 = np.ceil(box.max(0)).astype(int) + 3
        x0, y0 = max(0, x0), max(0, y0)
        crops.append([put(s['img'], box, mask, pages[k])[y0:y1, x0:x1] for k in (1, 2, 3)])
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
