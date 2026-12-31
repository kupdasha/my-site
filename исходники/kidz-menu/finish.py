# Рендер меню → картинки для сайта. Запуск: python3 finish.py [out/menu.png]
#   img/kidzania/menu-book.webp (+ -s)    — с прозрачным фоном: стоит прямо на странице кейса
#   img/kidzania/menu-book-w.webp (+ -s)  — на белом: для галереи и просмотра крупно (там фон темный)
import os, sys
from PIL import Image, ImageChops, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, sys.argv[1] if len(sys.argv) > 1 else 'out/menu.png')
DST = os.path.normpath(os.path.join(HERE, '..', '..', 'img', 'kidzania'))
FEATHER = .045      # тень, обрезанная краем кадра, тает к краю

im = Image.open(SRC).convert('RGBA')
W, H = im.size
a = im.getchannel('A')
solid = a.point(lambda v: 255 if v > 250 else 0).getbbox()            # сами предметы (тени полупрозрачные)
m = round(W * FEATHER)
print('кадр', im.size, 'предметы', solid, 'поле растушевки', m)
assert solid[0] > m and solid[1] > m * .5 and solid[2] < W - m, 'предмет попадает в растушевку — отодвинуть камеру'

# растушевка: рамка шириной m размывается; внутри нее альфа не меняется
mask = Image.new('L', (W, H), 0)
mask.paste(255, (m, m, W - m, H - m))
mask = mask.filter(ImageFilter.GaussianBlur(m * .42))
box = Image.new('L', (W, H), 0); box.paste(255, (1, 1, W - 1, H - 1))
mask = ImageChops.multiply(mask, box)
# сами предметы растушевка не трогает
keep = a.point(lambda v: 255 if v > 250 else 0)
mask = ImageChops.lighter(mask, keep)
im.putalpha(ImageChops.multiply(a, mask))

def save(img, name, width=None, **kw):
    if width and img.width > width:
        img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
    p = os.path.join(DST, name)
    img.save(p, 'WEBP', method=6, **kw)
    print(f'{name}: {img.size[0]} × {img.size[1]}, {os.path.getsize(p) / 1024:.0f} КБ')

white = Image.new('RGB', im.size, (255, 255, 255)); white.paste(im, mask=im.getchannel('A'))
save(im, 'menu-book.webp', quality=88, alpha_quality=92)
save(im, 'menu-book-s.webp', 900, quality=86, alpha_quality=90)
save(white, 'menu-book-w.webp', quality=88)
save(white, 'menu-book-w-s.webp', 900, quality=86)
