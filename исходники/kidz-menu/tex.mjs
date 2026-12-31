// Текстуры меню Café de Persik для рендера в Blender: страницы берутся из самого кейса на локальном превью
// (menuPages в kidz.js), поэтому рендер и живая книжка совпадают. Запуск: node tex.mjs  → tex/*.png
// Нужны локальное превью (порт 8641) и playwright-core (берется из соседнего проекта, см. require ниже).
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';
const require = createRequire('/Users/kupyasha/Desktop/Вайбпрограммы/вилка-мультик/');
const { chromium } = require('playwright-core');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const PW = 1500;   // ширина страницы в пикселях: 15 px на миллиметр
const EXE = process.env.HOME + '/Library/Caches/ms-playwright/chromium-1148/chrome-mac/Chromium.app/Contents/MacOS/Chromium';
const browser = await chromium.launch({ executablePath: EXE });
const page = await (await browser.newContext({ viewport: { width: PW + 200, height: 1200 }, deviceScaleFactor: 1 })).newPage();
await page.goto('http://localhost:8641/kupdasha/#case-31', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('.kz-menu template', { state: 'attached', timeout: 60000 });
await page.addStyleTag({ content: `
  #flat .kz-bk-page::before{display:none!important}
  #flat .kz-bk-pat .kz-gl{display:none}
  #flat[data-mode="color"] .kz-bk-pat{display:none}
  #flat[data-mode="color"] .kz-bk-ttl h3{background:none;-webkit-text-fill-color:#D5DAE2}
  #flat[data-mode="gloss"] .kz-bk-page,#flat[data-mode="foil"] .kz-bk-page{background:#000!important;border-color:#000!important}
  #flat[data-mode="gloss"] .kz-bk-page>*{visibility:hidden}
  #flat[data-mode="gloss"] .kz-bk-pat{visibility:visible}
  #flat[data-mode="gloss"] .kz-bk-pat path{fill:#fff!important}
  #flat[data-mode="foil"] .kz-bk-pat,#flat[data-mode="foil"] .kz-bk-vk,#flat[data-mode="foil"] .kz-bk-sub>span,#flat[data-mode="foil"] .kz-bk-col>*{visibility:hidden}
  #flat[data-mode="foil"] .kz-bk-fr{border-color:#fff;opacity:1}
  #flat[data-mode="foil"] .kz-bk-ttl h3{background:none;-webkit-text-fill-color:#fff}
  #flat[data-mode="foil"] .kz-bk-sub{border-color:#fff}
  #flat[data-mode="foil"] .kz-bk-wn{fill:#fff}
  #flat[data-mode="foil"] .kz-bk-wl{stroke:#fff}` });
await page.evaluate(pw => {
  const src = document.querySelector('.kz-menu'), root = src.closest('.kz') || src.parentNode;
  const box = document.createElement('div');
  box.id = 'flat';
  box.style.cssText = `position:absolute;left:0;top:0;z-index:99999;background:#fff;--pw:${pw}px`;
  box.innerHTML = ['front', 'col1', 'col2', 'back'].map(k => `<div class="pg" data-k="${k}" style="width:${pw}px;height:${Math.round(pw * 2.128)}px;margin-bottom:40px">${src.querySelector(`template[data-k="${k}"]`).innerHTML}</div>`).join('');
  box.querySelectorAll('.kz-bk-page').forEach(p => { p.style.width = '100%'; p.style.height = '100%'; });
  document.body.appendChild(box);
  // оверлей вынесен в body: вернуть ему шрифты и переменные кейса
  box.className = root.className;
  document.documentElement.style.overflow = 'visible'; document.body.style.overflow = 'visible';
}, PW);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1500);
const shot = async (k, mode) => {
  await page.evaluate(m => { document.getElementById('flat').dataset.mode = m; }, mode);
  await page.waitForTimeout(200);
  await page.locator(`#flat .pg[data-k="${k}"]`).screenshot({ path: path.join(HERE, 'tex', `${k}-${mode}.png`) });
};
for (const k of ['front', 'back']) for (const m of ['color', 'gloss', 'foil']) await shot(k, m);
for (const k of ['col1', 'col2']) await shot(k, 'color');
console.log('текстуры готовы:', path.join(HERE, 'tex'));
await browser.close();
