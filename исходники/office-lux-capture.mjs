/* Съемка материалов для премиальной версии кейса «русский офис» (office-lux.js, адрес с ?lux).
   Снимает саму программу (../rus-office, должна открываться по http://localhost:8641/rus-office/index.html):
   окно по вкладкам и слоям, кадры и меню шаблонов с координатами, семь состояний одной схемы
   («как нарисовали», «В стиль кита», пять укладок «Причесать») с геометрией каждого элемента,
   палитры, собранную HTML-страницу и журнал загрузок за сеанс.
   Запуск (нужен playwright-core и Chromium от него):
     cd <папка с node_modules/playwright-core> && node <путь>/office-lux-capture.mjs
   Результат — папка out3 рядом с местом запуска; дальше ее собирает office-lux-build.py
   в img/russkiy-ofis/lux (webp без потерь, data.json, page.html). */
// третья съемка «русского офиса» для кейса: все снимается с настоящей программы
//  — окно по вкладкам и слои вкладки «Презентация» (для разобранного вида);
//  — сценарий «Шаблоны»: кадры, само меню, координаты кнопки и пунктов;
//  — «В стиль кита» и «Причесать»: геометрия каждого объекта слайда в каждом состоянии (вектор, текст — строками);
//  — палитры; собранная HTML-страница файлом; журнал загрузок со временем; кнопки крупно (DPR 3).
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync, readFileSync } from 'fs';
const EXE = process.env.HOME + '/Library/Caches/ms-playwright/chromium-1148/chrome-mac/Chromium.app/Contents/MacOS/Chromium';
const URL0 = 'http://localhost:8641/rus-office/index.html';
const OUT = 'out3'; mkdirSync(OUT, { recursive: true });
const META = {};
const browser = await chromium.launch({ executablePath: EXE });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: 'ru-RU' });
const page = await ctx.newPage(); page.setDefaultTimeout(8000);
page.on('pageerror', e => console.log('PAGEERR', e.message.slice(0, 120)));
const reqs = [], t0 = Date.now(), started = new Map();
page.on('request', r => started.set(r, Date.now() - t0));
page.on('requestfinished', async r => { try { const u = new URL(r.url()); if (!u.protocol.startsWith('http')) return; const res = await r.response(); const b = await res.body().catch(() => null);
  reqs.push({ host: u.host, path: decodeURIComponent(u.pathname.replace('/rus-office/', '')), bytes: b ? b.length : 0, type: r.resourceType(), start: started.get(r), end: Date.now() - t0 }); } catch (e) {} });
const park = async () => { await page.mouse.move(720, 884); await page.waitForTimeout(300); };
const shot = name => page.screenshot({ path: `${OUT}/${name}.png` });
const rect = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(v => Math.round(v * 100) / 100); }, sel);
const tab = async k => { await page.click(`#appTabs .apptab[data-app="${k}"]`); await page.waitForTimeout(600); };
const statusText = () => page.evaluate(() => (document.querySelector('#status')?.textContent || '').trim());

await page.goto(URL0); await page.waitForTimeout(1600);
await page.evaluate(() => { applyPalette('yc'); render(); commit(); }); await park();

/* ---------- 1. окно: вкладка «Презентация» и ее слои ---------- */
META.tabs = await page.evaluate(() => [...document.querySelectorAll('#appTabs .apptab')].map(b => { const r = b.getBoundingClientRect(); return { k: b.dataset.app, name: b.textContent.trim(), box: [r.x, r.y, r.width, r.height].map(Math.round) }; }));
META.slides = { tabs: await rect('#appTabs'), top: await rect('#topbar'), bar: await rect('#slidebar'), main: await rect('#main'), canvas: await rect('#canvasWrap'), svg: await rect('#svgRoot'), status: await rect('#status'),
  side: await page.evaluate(() => { const c = document.querySelector('#canvasWrap'); let s = c.nextElementSibling; while (s && !s.getBoundingClientRect().width) s = s.nextElementSibling; if (!s) return null; const b = s.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round); }) };
await shot('win-slides');
await page.evaluate(() => document.querySelectorAll('#svgRoot > g[data-id]').forEach(g => g.style.visibility = 'hidden'));
await shot('win-slides-empty');
// только объекты слайда, с прозрачным фоном
await page.evaluate(() => { const st = document.createElement('style'); st.id = 'capOnly';
  st.textContent = 'html,body{background:transparent!important}body *{visibility:hidden!important}#svgRoot>g[data-id],#svgRoot>g[data-id] *{visibility:visible!important}';
  document.head.appendChild(st); document.querySelectorAll('#svgRoot > g[data-id]').forEach(g => g.style.visibility = ''); });
{ const [x, y, w, h] = META.slides.svg; await page.screenshot({ path: `${OUT}/slide-objects.png`, omitBackground: true, clip: { x, y, width: w, height: h } }); }
await page.evaluate(() => document.querySelector('#capOnly').remove());

/* ---------- 2. шаблоны: документ ---------- */
const menuMeta = () => page.evaluate(() => { const m = document.querySelector('#docMenu'); const r = m.getBoundingClientRect();
  return { box: [r.x, r.y, r.width, r.height].map(Math.round), head: m.querySelector('.mh')?.textContent || '', items: [...m.querySelectorAll('[data-mi]')].map(b => { const q = b.getBoundingClientRect(); return { id: b.dataset.mi, name: b.textContent.trim(), box: [q.x, q.y, q.width, q.height].map(Math.round) }; }) }; });
await tab('doc'); await park(); await shot('tpl-doc-0');
META.doc = { btn: await rect('#docTplBtn'), frames: [] };
await page.click('#docTplBtn'); await page.waitForTimeout(350);
META.doc.menu = await menuMeta();
await page.mouse.move(30, 884); await page.waitForTimeout(200);
await page.locator('#docMenu').screenshot({ path: `${OUT}/menu-doc.png` });
for (const [i, it] of META.doc.menu.items.entries()) {
  if (!(await page.evaluate(() => document.querySelector('#docMenu').classList.contains('open')))) { await page.click('#docTplBtn'); await page.waitForTimeout(250); }
  await page.click(`#docMenu [data-mi="${it.id}"]`); await page.waitForTimeout(500); await park();
  await shot('tpl-doc-' + (i + 1)); META.doc.frames.push({ id: it.id, name: it.name, status: await statusText() });
}
// для окна в шапке — заявление
await page.click('#docTplBtn'); await page.waitForTimeout(250); await page.click('#docMenu [data-mi="statement"]'); await page.waitForTimeout(500); await park(); await shot('win-doc');

/* ---------- 3. шаблоны: таблица (счет не берем — в нем ошибка в дате) ---------- */
await tab('sheet'); await park(); await shot('tpl-sheet-0');
META.sheet = { btn: await rect('#sqTpl'), frames: [] };
await page.click('#sqTpl'); await page.waitForTimeout(350);
META.sheet.menu = await menuMeta();
await page.mouse.move(30, 884); await page.waitForTimeout(200);
await page.locator('#docMenu').screenshot({ path: `${OUT}/menu-sheet.png` });
let si = 0;
for (const it of META.sheet.menu.items) {
  if (it.id === 'invoice') continue;
  if (!(await page.evaluate(() => document.querySelector('#docMenu').classList.contains('open')))) { await page.click('#sqTpl'); await page.waitForTimeout(250); }
  await page.click(`#docMenu [data-mi="${it.id}"]`); await page.waitForTimeout(600); await park();
  await shot('tpl-sheet-' + (++si)); META.sheet.frames.push({ id: it.id, name: it.name, status: await statusText() });
}
// для окна в шапке — бюджет месяца (первая вкладка листов)
await page.evaluate(() => { WORKBOOK.cur = WORKBOOK.sheets.findIndex(s => /Бюджет/.test(s.name || s.n || '')); if (WORKBOOK.cur < 0) WORKBOOK.cur = 1; renderSheetTabs(); renderSheet(); });
await page.waitForTimeout(400); await park(); await shot('win-sheet');

/* ---------- 4. «В стиль кита» и «Причесать»: геометрия объектов ---------- */
const SNAP = () => {
  sel = null; render();
  const svg = document.querySelector('#svgRoot');
  const inv = svg.getScreenCTM().inverse();
  const U = (x, y) => { const p = new DOMPoint(x, y).matrixTransform(inv); return [p.x, p.y]; };
  const r2 = v => Math.round(v * 100) / 100;
  const NS = 'http://www.w3.org/2000/svg';
  const els = [];
  for (const g of svg.querySelectorAll(':scope > g[data-id]')) {
    const e = state.els.find(x => x.id === g.dataset.id); if (!e) continue;
    const c = g.cloneNode(true);
    const fos = [...g.querySelectorAll('foreignObject')], cfos = [...c.querySelectorAll('foreignObject')];
    fos.forEach((fo, i) => {
      const div = fo.firstElementChild, cs = getComputedStyle(div);
      const lines = [], rng = document.createRange(), walker = document.createTreeWalker(div, NodeFilter.SHOW_TEXT); let n;
      while ((n = walker.nextNode())) {
        const t = n.textContent; let start = 0, top = null;
        const flush = (a, b) => { const txt = t.slice(a, b).trim(); if (!txt) return; const lead = t.slice(a, b).length - t.slice(a, b).trimStart().length;
          rng.setStart(n, a + lead); rng.setEnd(n, a + lead + txt.length);
          let L = 1e9, R = -1e9, T = 1e9, B = -1e9; for (const q of rng.getClientRects()) { if (!q.width) continue; L = Math.min(L, q.left); R = Math.max(R, q.right); T = Math.min(T, q.top); B = Math.max(B, q.bottom); }
          if (L < 1e8) lines.push({ txt, L, R, T, B }); };
        for (let k = 0; k < t.length; k++) { rng.setStart(n, k); rng.setEnd(n, k + 1); const q = rng.getBoundingClientRect(); if (!q.width) continue;
          if (top === null) top = q.top; else if (Math.abs(q.top - top) > 2) { flush(start, k); start = k; top = q.top; } }
        flush(start, t.length);
      }
      const grp = document.createElementNS(NS, 'g');
      const al = cs.textAlign, anchor = /center/.test(al) ? 'middle' : /right|end/.test(al) ? 'end' : 'start';
      for (const ln of lines) {
        const [ux, uy] = U(anchor === 'middle' ? (ln.L + ln.R) / 2 : anchor === 'end' ? ln.R : ln.L, (ln.T + ln.B) / 2);
        const tx = document.createElementNS(NS, 'text');
        tx.setAttribute('x', r2(ux)); tx.setAttribute('y', r2(uy)); tx.setAttribute('text-anchor', anchor); tx.setAttribute('dominant-baseline', 'central');
        tx.setAttribute('font-size', r2(parseFloat(cs.fontSize))); tx.setAttribute('font-weight', cs.fontWeight); tx.setAttribute('fill', cs.color);
        tx.textContent = ln.txt; grp.appendChild(tx);
      }
      cfos[i].replaceWith(grp);
    });
    c.querySelectorAll('[pointer-events]').forEach(x => x.removeAttribute('pointer-events'));
    c.querySelectorAll('text').forEach(x => { if (!x.textContent.trim()) x.remove(); });
    c.querySelectorAll('g').forEach(x => { if (!x.children.length) x.remove(); });
    const bb = g.getBBox();
    els.push({ id: e.id, type: e.type, box: e.type === 'conn' ? [bb.x, bb.y, bb.width, bb.height].map(r2) : [e.x, e.y, e.w, e.h].map(r2), text: e.text || e.label || '', html: c.innerHTML.replace(/\s*\n\s*/g, '') });
  }
  return { els, defs: [...svg.querySelectorAll(':scope > defs > marker')].map(m => m.outerHTML).join(''), fontSample: getComputedStyle(svg.querySelector('foreignObject > *') || svg).fontFamily };
};
await tab('slides');
const src = readFileSync('cap.mjs', 'utf8');
const body = src.slice(src.indexOf('await page.evaluate(() => {\n  const E = []'), src.indexOf("await page.waitForTimeout(500);\nawait shot('comb-0-raw')"));
await eval('(async()=>{' + body + '})()'); await page.waitForTimeout(500); await park();
const states = [];
const push = async (k, name) => { const s = await page.evaluate(SNAP); states.push({ k, name, status: await statusText(), ...s }); await page.locator('#svgRoot').screenshot({ path: `${OUT}/state-${states.length - 1}-${k}.png` }); };
await push('raw', '');
await shot('win-raw');
META.comb = { restyleBtn: await rect('#restyleBtn'), variantBtn: await rect('#variantBtn'), prevBtn: await rect('#prevVarBtn'), nextBtn: await rect('#nextVarBtn') };
await page.click('#restyleBtn'); await page.waitForTimeout(600); await park(); await push('style', 'В стиль кита');
await page.click('#variantBtn'); await page.waitForTimeout(900); await park();
await push('v0', await page.evaluate(() => VARIANTS[curVar].name));
await shot('win-tidy');

/* ---------- 5. HTML: страница из блоков и файл целиком ---------- */
await tab('html');
for (const b of ['hero', 'slides', 'checklist', 'qr']) { await page.click(`[data-hb="${b}"]`); await page.waitForTimeout(350); }
await page.fill('[data-hf="title"]', 'Согласование документов'); await page.fill('[data-hf="sub"]', 'Как заявление проходит путь от сотрудника до архива');
await page.waitForTimeout(1500); await park(); await shot('win-html');
const [pop] = await Promise.all([ctx.waitForEvent('page'), page.click('#htmlOpenBtn')]);
await pop.waitForLoadState(); await pop.waitForTimeout(1200);
const html = await pop.content();
writeFileSync(`${OUT}/page.html`, html);
META.page = { bytes: Buffer.byteLength(html), external: [...html.matchAll(/(?:src|href)=["'](https?:[^"']+)["']/g)].map(m => m[1]), url: pop.url().slice(0, 40),
  h1280: await (async () => { await pop.setViewportSize({ width: 1280, height: 800 }); await pop.waitForTimeout(400); return pop.evaluate(() => document.documentElement.scrollHeight); })(),
  h390: await (async () => { await pop.setViewportSize({ width: 390, height: 800 }); await pop.waitForTimeout(400); return pop.evaluate(() => document.documentElement.scrollHeight); })() };
await pop.close();

/* ---------- 6. остальные укладки кнопки «Причесать» ---------- */
await tab('slides'); await park();
for (let i = 0; i < 6; i++) {
  await page.click('#variantBtn'); await page.waitForTimeout(900); await park();
  const nm = await page.evaluate(() => VARIANTS[curVar].name);
  if (states.some(s => s.name === nm)) break;
  await push('v' + (i + 1), nm);
}
/* ---------- 7. палитры: та же схема, другая палитра ---------- */
META.palettes = await page.evaluate(() => PALETTES.map(p => ({ ...p })));
const pals = {};
for (const p of META.palettes) { await page.evaluate(id => { applyPalette(id); render(); commit(); }, p.id); await page.waitForTimeout(200); pals[p.id] = await page.evaluate(SNAP); }
await page.evaluate(() => { applyPalette('yc'); render(); commit(); });
writeFileSync(`${OUT}/states.json`, JSON.stringify(states)); writeFileSync(`${OUT}/pals.json`, JSON.stringify(pals));
writeFileSync(`${OUT}/requests.json`, JSON.stringify(reqs, null, 1));
META.requests = { n: reqs.length, hosts: [...new Set(reqs.map(r => r.host))], bytes: reqs.reduce((a, r) => a + r.bytes, 0) };
writeFileSync(`${OUT}/meta.json`, JSON.stringify(META, null, 1));
console.log('states', states.map(s => s.k + ':' + s.name + ' [' + s.status.slice(0, 50) + ']').join('\n       '));
console.log('page', JSON.stringify(META.page)); console.log('requests', JSON.stringify(META.requests));
console.log('font', states[0].fontSample);

/* ---------- 8. кнопки и строки палитры крупно ---------- */
const ctx3 = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 3, locale: 'ru-RU' });
const p3 = await ctx3.newPage(); p3.setDefaultTimeout(8000);
await p3.goto(URL0); await p3.waitForTimeout(1500);
await p3.evaluate(() => { applyPalette('yc'); render(); commit(); }); await p3.mouse.move(720, 884); await p3.waitForTimeout(300);
for (const [n, s] of [['btn-comb', '#variantBtn'], ['btn-prev', '#prevVarBtn'], ['btn-next', '#nextVarBtn'], ['btn-style', '#restyleBtn']]) await p3.locator(s).screenshot({ path: `${OUT}/${n}.png` });
for (const p of META.palettes) await p3.locator(`.palrow[data-pal="${p.id}"]`).screenshot({ path: `${OUT}/pal-${p.id}.png` }).catch(e => console.log('pal skip', p.id));
console.log('done');
await browser.close();
