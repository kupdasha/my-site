# Кейс «Ростех»: материалы для живых блоков rostech.js → img/rostech/box и img/rostech/press.
# python3 исходники/rostech-build.py <рабочая папка> <шаг>
#   mask  — печать развертки (белым по черному, вчетверо крупнее) для рендера исходники/rostech-box.py
#   plan  — plan.svg: чертеж (контур, сгибы, обводка печати) по той же развертке
#   fold  — fold.bin: кадры складывания из <рабочая папка>/full/fold-NN.png
#   film  — film.bin: кадры финального ролика (23 с + 21…210), от закрытой коробки до пэкшота
#   press — кадры ролика для листов коллажа публикаций (логотипы изданий лежат рядом, press/logo)
#   films — легкие копии двух финальных роликов без звука и аниматик flat-2.mp4 без застывшего начала
#   pics  — картинки кейса в webp: шапка, раскадровка (640 px), покрас (полные 1600 px и -s 800 px для сетки)
# Формат .bin: число кадров, длины (uint32 LE), дальше webp подряд — сначала каждый четвертый кадр, потом недостающие
# четные, потом нечетные: страница начинает листать, когда скачана четверть. Тот же порядок — в rostech.js (Pack).
# -s у .bin — набор для телефона: середина кадра квадратом 720 px (сцена на телефоне квадратная), кадр через один.
import sys, os, struct, subprocess, re
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

WORK, STEP = sys.argv[1], sys.argv[2]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOX, PRESS = f'{ROOT}/img/rostech/box', f'{ROOT}/img/rostech/press'
os.makedirs(BOX, exist_ok=True); os.makedirs(PRESS, exist_ok=True); os.makedirs(WORK, exist_ok=True)
FILM = f'{ROOT}/img/rostech/final.mp4'
CROP = 'crop=1904:1071'                      # у ролика по краям бирюзовая кайма


def run(*a): subprocess.run(a, check=True)


def pack(files, out):
    order = sorted(range(len(files)), key=lambda i: (0 if i % 4 == 0 else 1 if i % 2 == 0 else 2, i))
    data = [open(files[i], 'rb').read() for i in order]
    with open(out, 'wb') as f:
        f.write(struct.pack('<I', len(files))); f.write(struct.pack(f'<{len(files)}I', *map(len, data)))
        for d in data: f.write(d)
    print(out, len(files), 'кадров', round(os.path.getsize(out) / 1e6, 2), 'МБ')


if STEP == 'mask':
    im = Image.open(f'{ROOT}/img/rostech/pack-atlas.jpg').convert('L')
    a = np.asarray(im).astype(float); m = np.clip((a - 34) / 166, 0, 1)
    M = Image.fromarray((m * 255).astype(np.uint8)).resize((im.width * 4, im.height * 4), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.6))
    b = np.clip((np.asarray(M).astype(float) / 255 - .42) / .16, 0, 1); b = b * b * (3 - 2 * b)
    Image.fromarray((b * 255).astype(np.uint8)).save(f'{WORK}/mask.png')

if STEP == 'plan':
    b = np.asarray(Image.open(f'{WORK}/mask.png').convert('L').resize((4008, 3780), Image.LANCZOS))
    Image.fromarray(b < 128).save(f'{WORK}/mask.pbm')
    run('potrace', f'{WORK}/mask.pbm', '-s', '-o', f'{WORK}/print.svg', '--flat', '-t', '12', '-a', '1.1', '-O', '1', '-u', '1')
    d = re.search(r'<path d="([^"]+)"', open(f'{WORK}/print.svg').read(), re.S).group(1).replace('\n', ' ')
    body = dict(c=(848, 846, 1084, 1083), t=(848, 114, 1084, 846), b=(848, 1083, 1084, 1815), l=(115, 846, 848, 1083), r=(1084, 846, 1816, 1083))
    lid = dict(c=(1454, 275, 1737, 558), t=(1454, 39, 1737, 275), b=(1454, 558, 1737, 795), l=(1218, 275, 1454, 558), r=(1737, 275, 1973, 558))

    def cross(D):
        c, t, b, l, r = (D[k] for k in 'ctblr')
        return (f'M{t[0]} {t[1]}H{t[2]}V{c[1]}H{r[2]}V{c[3]}H{b[2]}V{b[3]}H{b[0]}V{c[3]}H{l[0]}V{c[1]}H{t[0]}Z',
                f'M{c[0]} {c[1]}H{c[2]}M{c[2]} {c[1]}V{c[3]}M{c[2]} {c[3]}H{c[0]}M{c[0]} {c[3]}V{c[1]}',
                f'M{(c[0] + c[2]) / 2} {t[1] - 46}V{b[3] + 46}M{l[0] - 46} {(c[1] + c[3]) / 2}H{r[2] + 46}')
    (o1, f1, a1), (o2, f2, a2) = cross(body), cross(lid)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2004 1890" fill="none" stroke="currentColor">'
           f'<path class="ax" d="{a1}{a2}"/><path class="ln" pathLength="1" d="{o1}"/><path class="ln" pathLength="1" d="{o2}"/><path class="fd" d="{f1}{f2}"/>'
           f'<g class="pr" transform="translate(0 1890) scale(.5 -.5)"><path d="{d}"/></g></svg>')
    open(f'{BOX}/plan.svg', 'w').write(svg); print('plan.svg', len(svg))

if STEP == 'fold':
    fs = sorted(f for f in os.listdir(f'{WORK}/full') if f.endswith('.png'))
    os.makedirs(f'{WORK}/fw', exist_ok=True)
    conv = lambda f: run('cwebp', '-quiet', '-q', '74', '-alpha_q', '80', '-m', '6', f'{WORK}/full/{f}', '-o', f'{WORK}/fw/{f[:-4]}.webp')
    list(ThreadPoolExecutor(8).map(conv, fs))
    pack([f'{WORK}/fw/{f[:-4]}.webp' for f in fs], f'{BOX}/fold.bin')
    conv = lambda f: run('cwebp', '-quiet', '-q', '72', '-alpha_q', '80', '-m', '6', '-crop', '350', '0', '900', '900', '-resize', '720', '720', f'{WORK}/full/{f}', '-o', f'{WORK}/fw/{f[:-4]}-s.webp')
    fs = fs[::2]; list(ThreadPoolExecutor(8).map(conv, fs))
    pack([f'{WORK}/fw/{f[:-4]}-s.webp' for f in fs], f'{BOX}/fold-s.bin')

if STEP == 'film':
    d = f'{WORK}/film'; os.makedirs(d, exist_ok=True)
    run('ffmpeg', '-v', 'error', '-y', '-ss', '23', '-i', FILM, '-t', '8.75', '-vf', CROP + ',scale=1600:900:flags=lanczos', f'{d}/%03d.png')
    ns = list(range(21, 211))
    conv = lambda n: run('cwebp', '-quiet', '-q', '60', '-m', '6', f'{d}/{n:03d}.png', '-o', f'{d}/{n:03d}.webp')
    list(ThreadPoolExecutor(8).map(conv, ns))
    pack([f'{d}/{n:03d}.webp' for n in ns], f'{BOX}/film.bin')
    ns = [n for n in ns if n <= 141][::2]   # квадрат кончается на флаконе: дальше логотипы, они обрезались бы краем
    conv = lambda n: run('cwebp', '-quiet', '-q', '62', '-m', '6', '-crop', '350', '0', '900', '900', '-resize', '720', '720', f'{d}/{n:03d}.png', '-o', f'{d}/{n:03d}-s.webp')
    list(ThreadPoolExecutor(8).map(conv, ns))
    pack([f'{d}/{n:03d}-s.webp' for n in ns], f'{BOX}/film-s.bin')

if STEP == 'press':
    # кадры ролика на карточках: имя → секунда ролика
    shots = dict(plane=3, horse=5.5, wings=10.5, ears=12, glass=19.5, turbine=21.4, box=24.0, open=24.75, board=26.4, knight=26.9, flacon=26.5, pack=31.6)
    for n, t in shots.items():
        run('ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', FILM, '-frames:v', '1', '-vf', CROP + ',scale=720:405:flags=lanczos', f'{WORK}/{n}.png')
        run('cwebp', '-quiet', '-q', '76', '-m', '6', f'{WORK}/{n}.png', '-o', f'{PRESS}/{n}.webp')

if STEP == 'films':
    R = f'{ROOT}/img/rostech'
    for n, rate in (('particles', ['-b:v', '1150k', '-maxrate', '2000k', '-bufsize', '3000k']), ('final', ['-crf', '25'])):
        run('ffmpeg', '-v', 'error', '-y', '-i', f'{R}/{n}.mp4', '-an', '-vf', CROP + ',scale=960:540:flags=lanczos', '-c:v', 'libx264', *rate, '-preset', 'slow', '-pix_fmt', 'yuv420p', '-g', '48', '-movflags', '+faststart', f'{R}/{n}-s.mp4')
        run('ffmpeg', '-v', 'error', '-y', '-ss', '10.5', '-i', f'{R}/{n}.mp4', '-frames:v', '1', '-vf', CROP + ',scale=960:540:flags=lanczos', f'{WORK}/po-{n}.png')
        run('cwebp', '-quiet', '-q', '78', f'{WORK}/po-{n}.png', '-o', f'{R}/{n}-s.webp')
    # первые 11,7 с аниматика почти не движутся: петля начинается с пролета между ушами, самолет и конь — ускоренно в конце круга
    run('ffmpeg', '-v', 'error', '-y', '-i', f'{R}/flat.mp4', '-filter_complex', '[0:v]split=3[a][b][c];[a]trim=11.72:35.9,setpts=(PTS-STARTPTS)/1.15[a1];[b]trim=1.0:5.40,setpts=(PTS-STARTPTS)/3.6[b1];[c]trim=6.6:11.62,setpts=(PTS-STARTPTS)/3.8[c1];[a1][b1][c1]concat=n=3:v=1,fps=24,crop=1270:714[v]', '-map', '[v]', '-c:v', 'libx264', '-crf', '22', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{R}/flat-2.mp4')
    run('ffmpeg', '-v', 'error', '-y', '-i', f'{R}/flat-2.mp4', '-frames:v', '1', f'{WORK}/flat-2.png')
    run('cwebp', '-quiet', '-q', '74', f'{WORK}/flat-2.png', '-o', f'{R}/flat-2.webp')
    # -xs — для телефона
    for src, n, rate in ((f'{R}/particles.mp4', 'particles-xs', ['-b:v', '620k', '-maxrate', '1100k', '-bufsize', '1600k']), (f'{R}/final.mp4', 'final-xs', ['-crf', '27']), (f'{R}/flat-2.mp4', 'flat-2-xs', ['-crf', '25'])):
        run('ffmpeg', '-v', 'error', '-y', '-i', src, '-an', '-vf', ('' if 'flat' in n else CROP + ',') + 'scale=720:404:flags=lanczos', '-c:v', 'libx264', *rate, '-preset', 'slow', '-pix_fmt', 'yuv420p', '-g', '48', '-movflags', '+faststart', f'{R}/{n}.mp4')

if STEP == 'pics':
    R = f'{ROOT}/img/rostech'
    J = [(f'{R}/hero.jpg', f'{R}/hero.webp', ['-q', '80'])]
    J += [(f'{R}/sb-{i:02d}.jpg', f'{R}/sb-{i:02d}.webp', ['-q', '66', '-resize', '640', '0']) for i in range(1, 18)]
    for n in [f'gold-{i}' for i in range(1, 8)] + [f'neon-{i}' for i in range(1, 8)]:
        J += [(f'{R}/{n}.jpg', f'{R}/{n}.webp', ['-q', '80']), (f'{R}/{n}.jpg', f'{R}/{n}-s.webp', ['-q', '74', '-resize', '800', '0'])]
    list(ThreadPoolExecutor(8).map(lambda j: run('cwebp', '-quiet', '-m', '6', *j[2], j[0], '-o', j[1]), J))
