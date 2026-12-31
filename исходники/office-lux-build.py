# сборка материалов премиальной версии кейса из двух съемок → img/russkiy-ofis/lux
import json, re, os, shutil, sys
from PIL import Image
# запуск: python3 office-lux-build.py <папка out3 от office-lux-capture.mjs> <папка out4 от office-lux-capture2.mjs>
SRC = sys.argv[1] if len(sys.argv) > 1 else 'out3'
SRC2 = sys.argv[2] if len(sys.argv) > 2 else 'out4'   # схема для «Причесать», QR-код, запуск без сети
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'russkiy-ofis', 'lux')
os.makedirs(DST, exist_ok=True)
def save(im, name): im.save(f'{DST}/{name}.webp', lossless=True, method=6); return os.path.getsize(f'{DST}/{name}.webp')
tot = 0
# окно по вкладкам (без потерь, 2880 × 1800) и объекты слайда с прозрачностью
for src, dst in [('win-slides-empty', 'hero-empty'), ('slide-objects', 'hero-objects'), ('win-doc', 'hero-doc'), ('win-sheet', 'hero-sheet'), ('win-html', 'hero-html')]:
    tot += save(Image.open(f'{SRC}/{src}.png'), dst)
# легкие копии окна для узких экранов
for n in ['hero-empty', 'hero-doc', 'hero-sheet', 'hero-html']:
    im = Image.open(f'{SRC}/' + {'hero-empty': 'win-slides-empty', 'hero-doc': 'win-doc', 'hero-sheet': 'win-sheet', 'hero-html': 'win-html'}[n] + '.png').convert('RGB')
    im.resize((1440, 900), Image.LANCZOS).save(f'{DST}/{n}-s.webp', quality=90, method=6)
# сценарий «Шаблоны»: верх окна 1440 × 620
for n in ['tpl-doc-0', 'tpl-doc-1', 'tpl-doc-2', 'tpl-doc-3', 'tpl-doc-4', 'tpl-sheet-0', 'tpl-sheet-1', 'tpl-sheet-2', 'tpl-sheet-3']:
    tot += save(Image.open(f'{SRC}/{n}.png').convert('RGB').crop((0, 0, 2880, 1240)), n)
for n in ['menu-doc', 'menu-sheet', 'btn-style', 'btn-comb', 'btn-prev', 'btn-next']:
    tot += save(Image.open(f'{SRC}/{n}.png').convert('RGB'), n)
shutil.copy(f'{SRC}/page.html', f'{DST}/page.html')
# «решение» картинкой: QR-код из собранной страницы (без потерь) и миниатюра страницы 4:3 (шаблоны — меню menu-doc)
q = Image.open(f'{SRC2}/qr.png').convert('RGB'); tot += save(q.crop((0, 0, min(q.size), min(q.size))), 'qr')
def lossy(im, name, size): im.resize(size, Image.LANCZOS).save(f'{DST}/{name}.webp', quality=88, method=6); return os.path.getsize(f'{DST}/{name}.webp')
d = Image.open(f'{SRC2}/off-doc.png').convert('RGB')
g = Image.open(f'{SRC2}/page-top.png').convert('RGB'); w43 = g.height * 4 // 3; tot += lossy(g.crop(((g.width - w43) // 2, 0, (g.width + w43) // 2, g.height)), 'in-page', (640, 480))
# закрытый контур: четыре кадра, снятые без сети (программа открыта с диска), 16:9
h = Image.open(f'{SRC2}/off-html.png').convert('RGB'); s2 = Image.open(f'{SRC2}/off-sheet.png').convert('RGB'); sl = Image.open(f'{SRC2}/off-slide.png').convert('RGB')
tot += lossy(d.crop((0, 0, d.width, d.width * 9 // 16)), 'off-doc', (960, 540))
tot += lossy(s2.crop((0, 0, 1120, 630)), 'off-sheet', (960, 540))
tot += lossy(sl.crop((0, 0, sl.width, sl.width * 9 // 16)), 'off-slide', (960, 540))
tot += lossy(h.crop((0, 0, h.width, h.width * 9 // 16)), 'off-html', (960, 540))

meta = json.load(open(f'{SRC}/meta.json')); states = json.load(open(f'{SRC2}/states.json')); off = json.load(open(f'{SRC2}/offline.json'))
def hexify(s): return re.sub(r'rgb\((\d+), (\d+), (\d+)\)', lambda g: '#%02X%02X%02X' % tuple(map(int, g.groups())), s)
def clean(h):
    h = hexify(h)
    h = re.sub(r'#[0-9a-fA-F]{6}', lambda g: g.group(0).upper(), h)
    h = re.sub(r'<path [^>]*stroke="transparent"[^>]*></path>', '', h)             # невидимая зона нажатия у связи
    h = re.sub(r'<rect [^>]*fill="transparent" stroke="none"[^>]*></rect>', '', h)  # невидимая рамка текста
    h = re.sub(r'url\(#m([0-9A-Fa-f]{6})\)', lambda g: 'url(#rlm' + g.group(1).upper() + ')', h)
    h = re.sub(r'(\d+\.\d{2})\d+', r'\1', h)
    h = h.replace('></rect>', '/>').replace('></path>', '/>')
    return h
def status(s): return re.split(r'Автор —', s)[0].strip()
out_states = []
for s in states:
    out_states.append({'k': s['k'], 'name': s['name'], 'status': status(s['status']), 'f': 'serif' if 'Times' in s['font'] else 'kit',   # шрифт слайда
                       'els': [{'id': e['id'], 't': e['type'], 'b': [round(v, 1) for v in e['box']], 'h': clean(e['html'])} for e in s['els']]})
out_states[0]['status'] = ''
pal = [{k: p[k] for k in ('id', 'name', 'accent', 'deep', 'zone', 'pill')} for p in meta['palettes'] if p['id'] not in ('atom', 'yellow')]   # без оранжевых
r1 = lambda b: [round(v, 1) for v in b]
data = {
  'states': out_states, 'pal': pal, 'base': 'yc',
  # запуск без сети: что сохранилось и сколько было обращений (все — к файлам программы на диске)
  'off': {'files': {f['k']: f['bytes'] for f in off['files']}, 'local': sum(off['requests'].values()), 'net': sum(v for k, v in off['requests'].items() if k != 'file'), 'online': off['online'], 'errors': len(off['errors'])},
  'tabs': meta['tabs'], 'win': {k: r1(v) for k, v in meta['slides'].items()},
  'doc': {'btn': r1(meta['doc']['btn']), 'menu': meta['doc']['menu']['box'], 'items': [{'id': i['id'], 'name': i['name'], 'box': i['box']} for i in meta['doc']['menu']['items']]},
  'sheet': {'btn': r1(meta['sheet']['btn']), 'menu': meta['sheet']['menu']['box'], 'items': [{'id': i['id'], 'name': i['name'], 'box': i['box']} for i in meta['sheet']['menu']['items']]},
  'btn': {k: [Image.open(f'{SRC}/btn-{k}.png').width / 3, Image.open(f'{SRC}/btn-{k}.png').height / 3] for k in ('style', 'comb', 'prev', 'next')},
  'page': {'bytes': meta['page']['bytes'], 'h1280': meta['page']['h1280'], 'h390': meta['page']['h390'], 'external': len(meta['page']['external'])},
}
js = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
open(f'{DST}/data.json', 'w', encoding='utf-8').write(js)
print('images', tot // 1024, 'KB; data.json', len(js.encode()) // 1024, 'KB; page.html', os.path.getsize(f'{DST}/page.html') // 1024, 'KB')
print('states', [(s['k'], s['name'], s['status'][:60]) for s in out_states])
print('off', data['off'])
print(sorted(os.listdir(DST)))
