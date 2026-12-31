# Лента плеера в кейсе музыкального клипа: кадр каждой секунды одной картинкой-сеткой (img/clip/lanes.webp)
# и отрезки «цветное / черно-белое» для двух дорожек (печатает SEGS для clip.js).
# Цветность считается по самому клипу: черно-белые кадры — около нуля, цветные — от 9; титр в конце не входит ни в одну дорожку.
# Запуск из корня репозитория: python3 исходники/clip/lanes.py
import cv2, numpy as np
from PIL import Image

SRC, OUT = 'img/clip/clip.mp4', 'img/clip/lanes.webp'
W, H, COLS = 144, 81, 14
v = cv2.VideoCapture(SRC)
dur = v.get(cv2.CAP_PROP_FRAME_COUNT) / v.get(cv2.CAP_PROP_FPS)

def grab(t):
    v.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
    ok, f = v.read()
    return f if ok else None

def chroma(f):
    y = cv2.cvtColor(cv2.resize(f, (160, 90), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2YCrCb).astype(np.float32)
    return float((np.abs(y[..., 1] - 128) + np.abs(y[..., 2] - 128)).mean()), float(y[..., 0].mean())

# отрезки: четыре отсчета в секунду
STEP, cls, t = .25, [], .125
while t < dur:
    f = grab(t)
    if f is None: break
    c, l = chroma(f)
    cls.append(-1 if (c < .5 and l < 4) else (1 if c > 1.25 else 0))   # -1 — черный кадр (титр)
    t += STEP
end = len(cls)
while end and cls[end - 1] == -1: end -= 1                              # титр в конце отрезаем
cls = [max(0, c) for c in cls[:end]]
runs, i = [], 0
while i < len(cls):
    j = i
    while j < len(cls) and cls[j] == cls[i]: j += 1
    runs.append([i, j, cls[i]]); i = j
for k, r in enumerate(runs):                                            # выбросы короче полсекунды — к соседям
    if r[1] - r[0] < 2 and 0 < k < len(runs) - 1: r[2] = 1 - r[2]
segs = []
for a, b, c in runs:
    if segs and segs[-1][2] == c: segs[-1][1] = b
    else: segs.append([a, b, c])
print('SEGS =', '[' + ','.join(f'[{a * STEP:g},{b * STEP:g},{c}]' for a, b, c in segs) + ']')
print('цветное', sum((b - a) * STEP for a, b, c in segs if c), 'с; черно-белое', sum((b - a) * STEP for a, b, c in segs if not c), 'с; длина', round(dur, 2))

# кадр каждой секунды (середина секунды)
n = int(dur)
rows = -(-n // COLS)
sheet = Image.new('RGB', (COLS * W, rows * H))
for s in range(n):
    f = grab(s + .5)
    im = Image.fromarray(cv2.cvtColor(cv2.resize(f, (W, H), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB))
    sheet.paste(im, ((s % COLS) * W, (s // COLS) * H))
sheet.save(OUT, 'WEBP', quality=76, method=6)
print(OUT, sheet.size, n, 'кадров,', COLS, 'в ряд,', rows, 'рядов')
