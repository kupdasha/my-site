// Кейс «интерактивные презентации», новый вид (poll2): настоящий «Вслух» внутри страницы кейса.
// Берет страницы программы из ../vsluh-online/public (версия — REV ниже) и собирает копию в img/vsluh/app:
//   screen.html — экран зала (он же пульт ведущего: консоль в нем спрятана одним стилем), phone.html — страница участника; код программы не переписывается,
//   меняются только адреса файлов и несколько строк запуска (список — PATCH ниже, каждая замена
//   обязана сработать ровно один раз, иначе сборка падает: значит, программа изменилась).
// Вместо сервера встреч страницам подставляется прослойка (SHIM): поток состояния и запросы
// идут к странице кейса (poll2.js ведет «встречу» сама), память браузера — своя, в самой рамке.
// Каждая страница собирается ОДНИМ файлом: стили, QR и код программы вшиты внутрь. Так рамке нужен один запрос, и poll2.js
// может взять страницу с запасного адреса, если jsDelivr ее не отдал (у скриптов и стилей по отдельности запасного пути нет).
// Отдельными файлами остаются только шрифты; Golos Text не копируется — рамки берут те же файлы, что и сам сайт (папка fonts).
// У экрана зала есть узкий вид (класс p2n у html, ставит poll2.js на телефоне): без карточки входа в углу, с полями поменьше, облако слов мельче.
// Запуск: node исходники/poll2-build.mjs
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// Программу параллельно правят в другом чате, поэтому берутся не ее рабочие файлы, а зафиксированная версия (коммит).
// Обновить кейс до новой версии программы: поменять REV, поправить список замен, если сборка на них споткнется, и проверить все блоки.
const REV = 'f9b0377';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vsluh-'));
execSync(`git archive ${REV} public | tar -x -C '${TMP}'`, { cwd: path.resolve(HERE, '../../vsluh-online') });
const SRC = path.join(TMP, 'public');
const DEST = path.resolve(HERE, '../img/vsluh/app');
const OUT = DEST + '.new';   // собирается рядом и встает на место только целиком: сорвется сборка — прежняя копия цела
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const write = (f, s) => { const p = path.join(OUT, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
// замена, которая обязана найтись ровно n раз
function swap(text, from, to, n = 1, name = '') {
  const parts = text.split(from);
  if (parts.length - 1 !== n) throw new Error(`замена «${name || from.slice(0, 50)}»: найдено ${parts.length - 1}, ждали ${n}`);
  return parts.join(to);
}

/* Обновление на месте. Программа на каждый голос заново собирает весь слайд (innerHTML): у зала из 30 человек это несколько раз
   в секунду, и все анимации появления проигрывались сначала — страница участника мигала и «нажимала» ответ снова и снова, шарики и карточки
   на экране зала подпрыгивали (комментарий Даши 02.01). Здесь новая разметка сверяется со старой: что не изменилось, остается на месте,
   новое добавляется (и появляется один раз), сдвинутое плавно доезжает. Слова облака и строки рейтинга узнаются по тексту. */
const MORPH = `<script>
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const cls = e => (e.getAttribute('class') || '').split(/\\s+/).filter(c => c && c !== 'fresh' && c !== 'landed')[0] || '';
  const same = (a, b) => a.nodeType === b.nodeType && (a.nodeType !== 1 || (a.nodeName === b.nodeName && a.id === b.id && cls(a) === cls(b)));
  // у переставляемых строк есть имя: слово облака, вариант рейтинга, вопрос зала
  const key = e => {
    const p = e.parentElement; if (!p) return null;
    if (p.classList.contains('cloud')) return e.textContent;
    if (p.classList.contains('bars') && !e.hasAttribute('data-bar')) { const t = e.querySelector('.row span'); return t ? t.textContent.replace(/^\\d+\\. /, '') : null; }
    if (p.classList.contains('qa-screen')) { const t = e.querySelector('div'); return t ? t.textContent.trim() : null; }
    return null;
  };
  const attrs = (a, b) => {
    for (const n of [...a.attributes]) if (!b.hasAttribute(n.name)) a.removeAttribute(n.name);
    for (const n of [...b.attributes]) if (a.getAttribute(n.name) !== n.value) a.setAttribute(n.name, n.value);
  };
  const sync = (a, b) => {
    const first = b.firstElementChild;
    if (first && key(first) !== null && a.firstElementChild && key(a.firstElementChild) !== null) {
      const have = new Map([...a.children].map(e => [key(e), e])), cloud = a.classList.contains('cloud');
      [...b.children].forEach((n, i) => {
        const k = key(n); let e = have.get(k);
        if (e) { have.delete(k); attrs(e, n); sync(e, n); } else { e = n.cloneNode(true); a.append(e); }
        if (!cloud) e.style.order = i;          // строки меняются местами без перестановки в разметке; слова облака остаются там, где появились
      });
      have.forEach(e => e.remove());
      return;
    }
    const A = [...a.childNodes], B = [...b.childNodes];
    B.forEach((n, i) => {
      const o = A[i];
      if (!o) a.append(n.cloneNode(true));
      else if (!same(o, n)) o.replaceWith(n.cloneNode(true));
      else if (o.nodeType === 1) { attrs(o, n); sync(o, n); }
      else if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue;
    });
    A.slice(B.length).forEach(n => n.remove());
  };
  const MOVE = '.dot,.cloud > span,.qa-screen > .q,.bars > .res-bar:not([data-bar])', moving = new WeakMap();
  window.__morph = (box, html) => {
    const next = document.createElement('div'); next.innerHTML = html;
    const was = calm.matches ? [] : [...box.querySelectorAll(MOVE)].map(e => [e, e.getBoundingClientRect()]);
    sync(box, next);
    was.forEach(([e]) => { const m = moving.get(e); if (m) m.cancel(); });
    was.map(([e, r]) => { if (!e.isConnected) return null; const n = e.getBoundingClientRect(); return [e, r.left - n.left, r.top - n.top]; }).forEach(m => {
      if (!m || Math.abs(m[1]) + Math.abs(m[2]) < 1) return;
      moving.set(m[0], m[0].animate([{ translate: m[1] + 'px ' + m[2] + 'px' }, { translate: '0 0' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }));
    });
  };
})();
</script>`;

const SHIM = `${MORPH}<script>
/* прослойка кейса: вместо сервера встреч — страница kupdasha.ru (poll2.js) */
(() => {
  const fe = window.frameElement;
  const host = fe && parent.__vslHost;
  const cfg = (host && host.cfg(fe)) || { code: '000000', ls: {} };
  window.__VS = cfg;
  if (host && host.child) window.__vslHost = host.child(fe);          // копия экрана зала внутри пульта
  if (cfg.kind === 'console') { window.open = () => null; window.confirm = () => false; window.alert = () => {}; }
  const mem = new Map(Object.entries(cfg.ls || {}));
  const ls = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: k => { mem.delete(k); },
    clear: () => mem.clear(), key: i => [...mem.keys()][i] ?? null, get length() { return mem.size; } };
  try { Object.defineProperty(window, 'localStorage', { value: ls, configurable: true }); } catch (e) {}
  const kv = new Map(Object.entries(cfg.kv || {}));
  const req = fn => { const r = {}; Promise.resolve().then(() => { try { r.result = fn(); } catch (e) {} r.onsuccess && r.onsuccess({ target: r }); }); return r; };
  const store = { get: k => req(() => kv.get(k)), put: (v, k) => req(() => { kv.set(k, v); }), delete: k => req(() => { kv.delete(k); }) };
  const db = { transaction: () => { const t = { objectStore: () => store }; setTimeout(() => t.oncomplete && t.oncomplete(), 0); return t; }, createObjectStore: () => store };
  try { Object.defineProperty(window, 'indexedDB', { value: { open: () => req(() => db) }, configurable: true }); } catch (e) {}
  window.EventSource = class {
    constructor(url) { this.url = String(url); this.l = {}; this.readyState = 1; host && host.stream(fe, this); }
    addEventListener(t, fn) { (this.l[t] = this.l[t] || []).push(fn); }
    emit(state) { const e = { data: JSON.stringify(state) }; (this.l.state || []).forEach(fn => { try { fn(e); } catch (err) { console.error(err); } });
      // новый слайд на экране зала проявляется, а не перескакивает
      if (cfg.kind === 'screen' && this.cur !== undefined && this.cur !== state.current && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        document.querySelectorAll('.screen h2,.screen .content').forEach(x => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' }));
      this.cur = state.current; }
    close() { this.readyState = 2; host && host.unstream(fe, this); }
  };
  window.fetch = async (url, opt) => {
    const p = String(url).replace(/^[a-z]+:\\/\\/[^/]*/i, '');
    let body = null; try { body = opt && opt.body ? JSON.parse(opt.body) : null; } catch (e) {}
    const data = host ? await host.fetch(fe, p, body) : {};
    return { ok: true, status: 200, json: async () => data, text: async () => JSON.stringify(data) };
  };
})();
</script>`;

fs.rmSync(OUT, { recursive: true, force: true });

/* ---------- код программы ---------- */
let app = read('app.js');
// pdf.js весит 1,7 МБ и здесь не нужен: «страницы PDF» — готовые картинки из window.__VS.pdf, рисуются на холст тем же кодом программы
const PDF_STUB = `const pdfjsLib = (() => {
  const load = src => new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
  return { GlobalWorkerOptions: { workerSrc: '' }, getDocument() {
    const pages = (window.__VS && window.__VS.pdf) || [];
    const doc = { numPages: pages.length, getPage: async n => {
      const img = await load(pages[n - 1]);
      return {
        getViewport: ({ scale }) => ({ width: img.naturalWidth / 2 * scale, height: img.naturalHeight / 2 * scale }),
        render: ({ canvasContext, viewport }) => ({ promise: Promise.resolve().then(() => { canvasContext.drawImage(img, 0, 0, viewport.width, viewport.height); }) }),
      };
    } };
    return { promise: Promise.resolve(doc) };
  } };
})();`;
app = swap(app, `import * as pdfjsLib from '/vendor/pdf.mjs';`, PDF_STUB, 1, 'pdf.js');
app = swap(app, `if ('serviceWorker' in navigator) {`, `if (false) {`, 1, 'офлайн-помощник');
app = swap(app, `const isScreen = location.hash === '#screen' || !!screenPath;`,
  `const isScreen = !!(window.__VS && window.__VS.kind === 'screen') || location.hash === '#screen' || !!screenPath;`, 1, 'режим экрана');
app = swap(app, `function hostBase() {`, `function hostBase() {\n  if (window.__VS && window.__VS.hostBase) return window.__VS.hostBase();`, 1, 'адрес входа');
app = swap(app, 'const joinURL = () => `${pageProto()}//${hostBase()}/j/${code}`;',
  'const joinURL = () => (window.__VS && window.__VS.join) || `${pageProto()}//${hostBase()}/j/${code}`;', 1, 'ссылка в QR');
app = swap(app, `if (mf) mf.src = '/#screen';`, `if (mf) { if (window.__VS && window.__VS.mirror) mf.srcdoc = window.__VS.mirror; else mf.src = '/#screen'; }`, 1, 'копия экрана в пульте');
app = swap(app, '${location.host}/screen/${code}', '${(window.__VS && window.__VS.selfHost) || location.host}/screen/${code}', 3, 'адрес экрана зала');
// слайд обновляется на месте, а не собирается заново на каждый голос и на каждого вошедшего (см. MORPH)
app = swap(app, '    c.innerHTML = `<div class="lobby">', '    window.__morph(c, `<div class="lobby">', 1, 'слайд входа на месте');
app = swap(app, `        </div>
      </div>
\`;
    return;`, `        </div>
      </div>
\`);
    return;`, 1, 'слайд входа на месте: конец');
// строка наверху пульта: пересобиралась на каждый голос, и «встреча идет» мигала
app = swap(app, '  info.innerHTML = `\n    <span class="pill live"', '  window.__morph(info, `\n    <span class="pill live"', 1, 'строка пульта на месте');
app = swap(app, 'Открыть экран зала</button>`;', 'Открыть экран зала</button>`);', 1, 'строка пульта на месте, конец');
app = swap(app, '    c.innerHTML = `<div class="waiting">\n      <div class="count">', '    window.__morph(c, `<div class="waiting">\n      <div class="count">', 1, 'ожидание на месте');
app = swap(app, '<div style="font-size:15px">${reason}</div></div>`;', '<div style="font-size:15px">${reason}</div></div>`);', 1, 'ожидание на месте: конец');
app = swap(app, `    c.innerHTML = html;
    c.dataset.sig = sig;`, `    if (c.dataset.sig === sig) window.__morph(c, html); else c.innerHTML = html;
    c.dataset.sig = sig;`, 1, 'результаты на месте');
if (/^\s*import\s/m.test(app.replace(PDF_STUB, ''))) throw new Error('в app.js появился новый import: вшитый в страницу код его не найдет');

/* ---------- шрифты: Golos Text — те же файлы, что у сайта ---------- */
const SITE_FONTS = path.resolve(HERE, '../fonts');
const same = (a, b) => fs.existsSync(b) && fs.readFileSync(a).equals(fs.readFileSync(b));
const fontsCSS = f => read('vendor/' + f).replace(/url\(\/vendor\/([^)]+)\)/g, (all, name) => {
  const g = name.match(/^golostext-(\d+)-(cyrillic|latin)\.woff2$/);
  if (!g) return `url(vendor/${name})`;
  // вес 800 у программы — тот же файл, что 600 у сайта (шрифт вариативный, файл один на все веса)
  const site = `GolosText-${g[1] === '800' ? '600' : g[1]}-${g[2]}.woff2`;
  if (!same(path.join(SRC, 'vendor', name), path.join(SITE_FONTS, site))) throw new Error(`шрифт ${name} больше не совпадает с fonts/${site}`);
  return `url(../../../fonts/${site})`;
});
// вшитый код не должен закрыть свой тег раньше времени
const inl = (code, tag) => { if (new RegExp('</' + tag, 'i').test(code)) throw new Error(`внутри вшитого кода есть </${tag}`); return code; };
// узкий вид экрана зала (телефон): карточки входа с QR в углу нет — на узком экране она закрывает заголовок и подписи,
// а сканировать ее с того же телефона нечем; поля экрана меньше. Слайд входа и страницы PDF не меняются.
const NARROW = `html.p2n #joinbox{display:none!important}
html.p2n .screen:not(.pdf-full){padding:28px 28px 18px}
html.p2n .screen.has-corner h2,html.p2n .screen.has-corner .content{padding-right:0}
html.p2n .cloud{zoom:.6}`;

// Движение на экране зала: шарик, квадратик и точка появляются один раз; проценты не подпрыгивают на каждый голос — растет сама полоса.
// Шарики стоят на нижней линии и растут вверх: цифры и подписи под ними не сдвигаются. Адрес входа не рвется на дефисе.
const CALM = `@keyframes p2Pop{from{opacity:0;scale:.3}60%{opacity:1;scale:1.14}to{scale:1}}
.dot,.dot.fresh,.grid-cells i,.grid-cells i.fresh,.scatter .pt{animation:p2Pop .42s var(--ease-out)}
.res-bar.landed .track,.res-bar.landed .pct,.pie-legend .landed,.metric b.tick{animation:none}
.screen .viz-dots{align-items:stretch;padding-bottom:11vh}
.screen .dot{width:clamp(18px,2.7vw,42px)}
.lobby-url b{white-space:nowrap}
.bars{display:flex;flex-direction:column}.bars > *{flex:none}
body.screen-mode{transition:background-color .45s,color .45s}`;

/* ---------- экран зала ---------- */
let idx = read('index.html');
idx = swap(idx, `if ('serviceWorker' in navigator) {`, `if (false) {`, 1, 'офлайн-помощник в index');
idx = swap(idx, `<link rel="stylesheet" href="/vendor/fonts.css">`, `<style>${inl(fontsCSS('fonts.css'), 'style')}</style>`);
idx = swap(idx, `<link rel="stylesheet" href="/style.css">`, `<style>${inl(read('style.css'), 'style')}</style>\n<style>${NARROW}\n${CALM}</style>\n<style id="p2-no-console">#app{display:none!important}</style>\n<style>html,body{overflow:hidden}</style>`);
idx = swap(idx, `<script src="/vendor/qrcode.js"></script>`, `<script>${inl(read('vendor/qrcode.js'), 'script')}</script>`);
idx = swap(idx, `<script type="module" src="/app.js"></script>`, `<script type="module">${inl(app, 'script')}</script>`);
idx = swap(idx, `<meta charset="utf-8">`, `<meta charset="utf-8">\n<!--BASE-->\n${SHIM}`);
write('screen.html', idx);
// пульт ведущего — та же страница программы, только консоль не спрятана: poll2.js убирает из нее <style id="p2-no-console">

/* ---------- страница участника ---------- */
let ph = read('p.html');
ph = swap(ph, `const code = location.pathname.split('/')[2];`, `const code = (window.__VS && window.__VS.code) || location.pathname.split('/')[2];`, 1, 'код встречи');
ph = swap(ph, `if ('serviceWorker' in navigator) {`, `if (false) {`, 1, 'офлайн-помощник участника');
// ответ обновляется на месте: нажатый вариант и галочка «ответ принят» проигрываются один раз, а не на каждый голос зала (см. MORPH)
ph = swap(ph, `    main.innerHTML = html;
    wire(s, slide);`, `    if (main.dataset.id === slide.id && slide.kind !== 'grid2x2') window.__morph(main, html); else main.innerHTML = html;
    main.dataset.id = slide.id;
    wire(s, slide);`, 1, 'ответ на месте');
// вопрос не слипается с вариантами ответа (в программе между ними 4 px) и с маркой над ним
const AIR = `h1{margin-bottom:16px}h1:has(+ .sub){margin-bottom:8px}.wrap{padding-top:76px}`;
ph = swap(ph, `<link rel="stylesheet" href="/vendor/fonts-ui.css">`, `<style>${inl(fontsCSS('fonts-ui.css'), 'style')}</style>\n<style>html{scrollbar-width:none}::-webkit-scrollbar{display:none}</style>`);
ph = swap(ph, `</style>\n</head>`, `</style>\n<style>${AIR}</style>\n</head>`, 1, 'отступы вопроса');
ph = swap(ph, `<meta charset="utf-8">`, `<meta charset="utf-8">\n<!--BASE-->\n${SHIM}`);
write('phone.html', ph);

/* ---------- шрифты программы, которых нет у сайта ---------- */
fs.mkdirSync(path.join(OUT, 'vendor'), { recursive: true });
for (const f of fs.readdirSync(path.join(SRC, 'vendor'))) {
  if (/\.woff2$/.test(f) && !/^golostext-/.test(f)) fs.copyFileSync(path.join(SRC, 'vendor', f), path.join(OUT, 'vendor', f));
}
/* ---------- значки и названия видов слайдов: как в меню «Добавить слайд» ---------- */
const block = (name) => {
  const a = app.indexOf(`const ${name} = {`);
  if (a < 0) throw new Error('не найден ' + name);
  const b = app.indexOf('\n};', a);
  return app.slice(app.indexOf('{', a), b + 2);
};
const KINDS = new Function('return (' + block('KINDS') + ')')();
const ART = new Function('return (' + block('SLIDE_ART') + ')')();
const art = {};
for (const k of Object.keys(KINDS)) art[k] = { name: KINDS[k].short, art: (ART[k] || '').replace(/\s+/g, ' ').trim() };
write('art.json', JSON.stringify(art));

const size = d => fs.readdirSync(d, { withFileTypes: true }).reduce((a, e) => a + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
const kb = size(OUT);
fs.rmSync(DEST, { recursive: true, force: true }); fs.renameSync(OUT, DEST); fs.rmSync(TMP, { recursive: true, force: true });
console.log('собрано в', DEST, Math.round(kb / 1024) + ' КБ');
