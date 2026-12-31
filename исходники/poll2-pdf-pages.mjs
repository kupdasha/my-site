// страницы «своего PDF» для кейса «интерактивные презентации» — в каждом из четырех оформлений блока (без «Полночи»: рядом с «Монохромом» она выглядела тем же слайдом):
// в блоке «Готовый PDF в новом оформлении» переключатель меняет всю ленту — и страницы презентации, и вопросы.
// Цвета и шрифты — оформления самой программы (THEMES и FONTS в ../vsluh-online/public/app.js);
// тема доклада и формулировки — с сайта Даши (content.js, speaker.topics).
// Запуск из папки сайта: node исходники/poll2-pdf-pages.mjs  → img/vsluh/pdf/<оформление>-<страница>.webp
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
const require = createRequire(new URL('../../вилка-мультик/node_modules/', import.meta.url));   // playwright-core стоит в соседнем проекте
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const SITE = path.resolve(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname)), '..');
const V = path.resolve(SITE, '../vsluh-online/public/vendor') + '/';
const G = SITE + '/fonts/';
const OUT = SITE + '/img/vsluh/pdf/';
const TMP = SITE + '/notes/_pdfpage.html';

const face = (fam, w, file) => ['cyrillic', 'latin'].map(sub => `@font-face{font-family:${fam};font-weight:${w};src:url(file://${file.replace('*', sub)})${sub === 'latin' ? ';unicode-range:U+0000-00FF' : ''}}`).join('');
const fonts = face('G', 400, G + 'GolosText-400-*.woff2') + face('G', 500, G + 'GolosText-500-*.woff2')
  + face('PF', 500, V + 'playfairdisplay-500-*.woff2') + face('UB', 500, V + 'unbounded-500-*.woff2')
  + face('MR', 400, V + 'manrope-400-*.woff2') + face('MR', 600, V + 'manrope-600-*.woff2');

// оформления: фон, текст и акцент — из THEMES программы; шрифты — те же пары, что в блоке (LOOKS в poll2.js)
const LOOKS = {
  mono:     { bg: '#0E0E12', ink: '#FFFFFF', mark: 'rgba(255,255,255,.22)', head: 'G', body: 'G', k: 1 },
  paper:    { bg: '#F4F5F7', ink: '#17181C', mark: 'rgba(91,75,255,.26)', head: 'PF', body: 'MR', k: 1.02, ls: '-.012em' },
  graphite: { bg: '#20242B', ink: '#F2F4F7', mark: '#4C8DFF', head: 'UB', body: 'MR', k: .7, ls: '-.03em', lh: 1.12 },
  signal:   { bg: '#FFD933', ink: '#17181C', mark: '#FFFFFF', head: 'G', body: 'G', k: 1 },
};
const css = l => `${fonts}
*{box-sizing:border-box;margin:0}
body{width:1920px;height:1080px;background:${l.bg};color:${l.ink};font-family:${l.body},sans-serif;display:flex;flex-direction:column;justify-content:space-between;padding:96px 110px 84px}
.top{display:flex;justify-content:space-between;font-size:30px;line-height:1.2}
.top span:last-child{opacity:.5}
h1,h2{font-family:${l.head},sans-serif;font-weight:500;letter-spacing:${l.ls || '-.022em'}}
h1{font-size:${Math.round(176 * l.k)}px;line-height:${l.lh || .98};max-width:1560px}
h2{font-size:${Math.round(118 * l.k)}px;line-height:${l.lh || 1.04};max-width:1640px}
mark{background:linear-gradient(${l.mark},${l.mark}) 0 88% / 100% 34% no-repeat;color:inherit}
.who{font-size:44px;line-height:1.2}
`;
const pages = [
  `<div class="top"><span>доклад</span><span>1</span></div><h1>Вкус против насмотрен&shy;ности</h1><div class="who">Дарья Купцова</div>`,
  `<div class="top"><span>Вкус против насмотренности</span><span>2</span></div><h2>Насмотренность — это база. <mark>Вкус</mark>&nbsp;— умение принять решение и&nbsp;объяснить его</h2><div></div>`,
  `<div class="top"><span>Вкус против насмотренности</span><span>3</span></div><h2>Как отличить <mark>сильное</mark> решение от&nbsp;просто аккуратного</h2><div></div>`,
  `<div class="top"><span>Вкус против насмотренности</span><span>4</span></div><h2>В&nbsp;эпоху ИИ главным дефицитом становится <mark>вкус</mark>, а&nbsp;не&nbsp;навык в&nbsp;софте</h2><div></div>`,
];
const browser = await chromium.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/chromium-1148/chrome-mac/Chromium.app/Contents/MacOS/Chromium' });
const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })).newPage();
fs.mkdirSync(OUT, { recursive: true });
for (const [name, l] of Object.entries(LOOKS)) {
  for (const [i, html] of pages.entries()) {
    // шрифты с диска браузер берет только у страницы, открытой с диска
    fs.writeFileSync(TMP, `<!doctype html><html lang="ru"><meta charset="utf-8"><style>${css(l)}</style><body>${html}</body></html>`);
    await page.goto('file://' + TMP);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    const over = await page.evaluate(() => { const h = document.querySelector('h1,h2'); return h.scrollWidth > h.clientWidth + 1 || document.body.scrollHeight > 1081; });
    if (over) throw new Error(`текст не помещается: ${name}, страница ${i + 1}`);
    const png = `${OUT}${name}-${i + 1}.png`;
    await page.screenshot({ path: png });
    execFileSync('python3', ['-c', `from PIL import Image; import sys; Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2], 'WEBP', quality=84, method=6)`, png, png.replace('.png', '.webp')]);
    fs.unlinkSync(png);
  }
}
fs.unlinkSync(TMP);
await browser.close();
console.log('готово:', fs.readdirSync(OUT).length, 'файлов,', Math.round(fs.readdirSync(OUT).reduce((s, f) => s + fs.statSync(OUT + f).size, 0) / 1024), 'КБ');
