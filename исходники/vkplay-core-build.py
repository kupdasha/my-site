# Собирает картинки блока «куб и бегущая строка» из рендера Blender (vkplay-core.py):
# два кадра стойки, картинку-сетку с кадрами куба по кругу и четыре крупных кадра покоя (куб замирает на них — точки диодов резкие).
# Светодиодам добавляется свечение: яркие белые точки дают мягкий ореол, как в камере.
# Запуск из папки сайта: python3 исходники/vkplay-core-build.py <папка рендера full> <папка рендера rest> → img/vkplay/core
import sys, glob, os
import numpy as np
from PIL import Image, ImageFilter
SRC, REST = sys.argv[1], sys.argv[2]
OUT = sys.argv[3] if len(sys.argv) > 3 else 'img/vkplay/core'
N, COLS, FW, RW = 72, 9, 384, 768
os.makedirs(OUT, exist_ok=True)

def bloom(im, k=.55, wide=.3):
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
    al = a[..., 3:4]; rgb = a[..., :3] * al
    white = np.clip((np.minimum(rgb[..., 0], rgb[..., 1]) - .5) / .5, 0, 1)        # куб синий: «белое» — там, где есть красный и зеленый
    w = Image.fromarray((white * 255).astype(np.uint8)); R = im.width
    g1 = np.asarray(w.filter(ImageFilter.GaussianBlur(R * .006))).astype(np.float32) / 255
    g2 = np.asarray(w.filter(ImageFilter.GaussianBlur(R * .02))).astype(np.float32) / 255
    glow = np.clip(g1 * k + g2 * wide, 0, 1)[..., None] * np.array([.72, .85, 1.0], np.float32)
    out = 1 - (1 - rgb) * (1 - glow)
    oa = np.maximum(al, glow.max(axis=2, keepdims=True))
    out = np.where(oa > 1e-4, out / np.maximum(oa, 1e-4), 0)
    return Image.fromarray((np.clip(np.concatenate([out, oa], axis=2), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')

for mode in ('hang', 'stand'):
    im = Image.open(f'{SRC}/base-{mode}.png').convert('RGB')
    im.save(f'{OUT}/base-{mode}.webp', quality=90, method=6)
    print(mode, im.size, 'углы', im.getpixel((2, 2)), im.getpixel((im.width - 3, 2)), im.getpixel((2, im.height - 3)), im.getpixel((im.width - 3, im.height - 3)))
frames = sorted(glob.glob(f'{SRC}/cube-*.png'))
print('кадров куба', len(frames)); assert len(frames) == N
sheet = Image.new('RGBA', (COLS * FW, (N // COLS) * FW), (0, 0, 0, 0))
for i, f in enumerate(frames):
    sheet.paste(bloom(Image.open(f)).resize((FW, FW), Image.LANCZOS), ((i % COLS) * FW, (i // COLS) * FW))
sheet.save(f'{OUT}/cube.webp', quality=86, method=6)
print('cube.webp', sheet.size, round(os.path.getsize(f'{OUT}/cube.webp') / 1024), 'КБ')
rest = sorted(glob.glob(f'{REST}/cube-*.png')); assert len(rest) == 4
sh = Image.new('RGBA', (2 * RW, 2 * RW), (0, 0, 0, 0))
for i, f in enumerate(rest):
    sh.paste(bloom(Image.open(f)).resize((RW, RW), Image.LANCZOS), ((i % 2) * RW, (i // 2) * RW))
sh.save(f'{OUT}/rest.webp', quality=90, method=6)
print('rest.webp', sh.size, round(os.path.getsize(f'{OUT}/rest.webp') / 1024), 'КБ')
