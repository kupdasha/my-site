# Текстуры для рендера центра стенда VK Play: светодиодные грани куба и панели корпуса стойки.
# Буквы собраны из отдельных светодиодных точек, как на рендерах стенда: матрица N × N на грань, у каждой точки темный зазор.
# Запуск: python3 исходники/vkplay-core-tex.py <папка текстур>
import sys, random
from PIL import Image, ImageChops, ImageDraw, ImageFilter
OUT = sys.argv[1]
N = 88            # светодиодов по стороне грани
CELL = 14         # пикселей текстуры на один светодиод
SS = 4            # сглаживание точек

# буквы 6 × 11 точек со штрихом в две точки (М и Ы — шире)
G = {
 'Т': ['######', '######', '..##..', '..##..', '..##..', '..##..', '..##..', '..##..', '..##..', '..##..', '..##..'],
 'У': ['##..##', '##..##', '##..##', '##..##', '######', '.#####', '....##', '....##', '....##', '#####.', '####..'],
 'Р': ['#####.', '######', '##..##', '##..##', '##..##', '######', '#####.', '##....', '##....', '##....', '##....'],
 'Н': ['##..##', '##..##', '##..##', '##..##', '######', '######', '##..##', '##..##', '##..##', '##..##', '##..##'],
 'И': ['##..##', '##..##', '##..##', '##.###', '##.###', '######', '###.##', '###.##', '##..##', '##..##', '##..##'],
 'Г': ['######', '######', '##....', '##....', '##....', '##....', '##....', '##....', '##....', '##....', '##....'],
 'С': ['.####.', '######', '##..##', '##....', '##....', '##....', '##....', '##....', '##..##', '######', '.####.'],
 'Ы': ['##....##', '##....##', '##....##', '##....##', '####..##', '#####.##', '##.##.##', '##.##.##', '##.##.##', '#####.##', '####..##'],
 'М': ['##....##', '###..###', '########', '########', '##.##.##', '##.##.##', '##....##', '##....##', '##....##', '##....##', '##....##'],
}

def text_mask(t, gap=2):
    w = sum(len(G[c][0]) for c in t) + gap * (len(t) - 1); h = 11
    m = Image.new('L', (N, N), 0); px = m.load()
    x = (N - w) // 2; y0 = round(N * .43) - h // 2
    for c in t:
        g = G[c]
        for j, row in enumerate(g):
            for i, v in enumerate(row):
                if v == '#': px[x + i, y0 + j] = 255
        x += len(g[0]) + gap
    return m

def xo_mask():
    # крестик и кружок логотипа: рисуем крупно и снимаем по одной пробе на светодиод
    K = 16; big = Image.new('L', (N * K, N * K), 0); d = ImageDraw.Draw(big)
    cy = N * .40; r = 10.5; cx1 = N / 2 - 3 - r; cx2 = N / 2 + 3 + r
    a = r * .98; wdt = 7.2
    for (x0, y0, x1, y1) in ((cx1 - a, cy - a, cx1 + a, cy + a), (cx1 + a, cy - a, cx1 - a, cy + a)):
        d.line([x0 * K, y0 * K, x1 * K, y1 * K], fill=255, width=int(wdt * K))
    # концы крестика срезаны по квадрату, в который он вписан
    clip = Image.new('L', big.size, 0); ImageDraw.Draw(clip).rectangle([(cx1 - r) * K, (cy - r) * K, (cx1 + r) * K, (cy + r) * K], fill=255)
    big = ImageChops.multiply(big, clip); d = ImageDraw.Draw(big)
    d.ellipse([(cx2 - r) * K, (cy - r) * K, (cx2 + r) * K, (cy + r) * K], fill=255)
    d.ellipse([(cx2 - 3.6) * K, (cy - 3.6) * K, (cx2 + 3.6) * K, (cy + 3.6) * K], fill=0)
    return big.resize((N, N), Image.BOX).point(lambda v: 255 if v > 118 else 0)

def led(mask, panel):
    """mask — N × N: какие светодиоды горят; panel — насколько плотна темная подложка экрана (0..1)"""
    S = N * CELL
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if panel:
        d.rectangle([0, int(S * .21), S, int(S * .59)], fill=(1, 4, 30, int(255 * panel)))
        fade = Image.new('L', (S, S), 255); fd = ImageDraw.Draw(fade); k = int(S * .09)
        for x in range(k):
            v = int(255 * (x / k) ** 1.5); fd.line([x, 0, x, S], fill=v); fd.line([S - 1 - x, 0, S - 1 - x, S], fill=v)
        im.putalpha(ImageChops.multiply(im.getchannel('A'), fade))
    dots = Image.new('L', (S * SS, S * SS), 0); dd = ImageDraw.Draw(dots); px = mask.load()
    r = CELL * SS * .37
    for y in range(N):
        for x in range(N):
            if px[x, y]:
                cx, cy = (x + .5) * CELL * SS, (y + .5) * CELL * SS
                dd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    dots = dots.resize((S, S), Image.LANCZOS)
    white = Image.new('RGBA', (S, S), (255, 255, 255, 0)); white.putalpha(dots)
    im.alpha_composite(white)
    return im

for name, t in (('igry', 'ИГРЫ'), ('turniry', 'ТУРНИРЫ'), ('strimy', 'СТРИМЫ')):
    led(text_mask(t), 0).save(f'{OUT}/face-{name}.png')
led(xo_mask(), .8).save(f'{OUT}/face-xo.png')

# корпус стойки: темные панели разного тона с тонкими швами и редкими светлыми деталями
random.seed(7)
W, H = 2048, 820
im = Image.new('RGB', (W, H), (22, 26, 36)); d = ImageDraw.Draw(im)
def panel(x0, y0, x1, y1, depth=0):
    tone = random.choice([(26, 31, 43), (20, 24, 34), (32, 38, 52), (17, 20, 29), (38, 45, 62)])
    d.rectangle([x0, y0, x1, y1], fill=tone, outline=(9, 11, 17), width=3)
    d.line([x0 + 3, y0 + 3, x1 - 3, y0 + 3], fill=tuple(min(255, c + 22) for c in tone), width=2)   # фаска сверху
    w, h = x1 - x0, y1 - y0
    if depth < 2 and w > 150 and h > 150 and random.random() < .75:
        if w > h:
            k = random.uniform(.35, .65); panel(x0 + 10, y0 + 10, x0 + int(w * k) - 5, y1 - 10, depth + 1); panel(x0 + int(w * k) + 5, y0 + 10, x1 - 10, y1 - 10, depth + 1)
        else:
            k = random.uniform(.3, .6); panel(x0 + 10, y0 + 10, x1 - 10, y0 + int(h * k) - 5, depth + 1); panel(x0 + 10, y0 + int(h * k) + 5, x1 - 10, y1 - 10, depth + 1)
    elif random.random() < .35 and w > 60 and h > 90:
        cx = x0 + w // 2; cy = y0 + int(h * random.uniform(.35, .7))
        d.rectangle([cx - 9, cy - 26, cx + 9, cy + 26], fill=(104, 114, 140), outline=(48, 54, 70), width=2)   # светлая вставка
cols = [0, 300, 520, 900, 1240, 1500, 1760, W]
for i in range(len(cols) - 1):
    rows = [0, random.choice([150, 190, 240]), H] if random.random() < .7 else [0, H]
    for j in range(len(rows) - 1):
        panel(cols[i] + 4, rows[j] + 4, cols[i + 1] - 4, rows[j + 1] - 4)
im.save(f'{OUT}/panels.png')
print('ok')
