// четвертая съемка «русского офиса» (после комментариев 30.12): дополняет office-lux-capture.mjs
//  А. схема для «Причесать»: «как в PowerPoint» — шрифт Times New Roman (он есть в списке шрифтов программы),
//     дальше шрифт кита Golos Text, «В стиль кита» и укладки «Причесать»; геометрия каждого объекта;
//  Б. QR-код и верх собранной страницы (из page.html, который уже лежит в кейсе);
//  В. проверка без сети: программа открыта с диска (file://), сеть выключена — шаблон, таблица, схема, страница
//     и сохранение DOCX, XLSX, PPTX; кадры результата, размеры файлов, список запросов.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync, statSync } from 'fs';
const EXE = process.env.HOME + '/Library/Caches/ms-playwright/chromium-1148/chrome-mac/Chromium.app/Contents/MacOS/Chromium';
const HTTP = 'http://localhost:8641/rus-office/index.html';
const DISK = 'file:///Users/kupyasha/Desktop/Вайбпрограммы/rus-office/index.html';
const PAGE = 'http://localhost:8641/kupdasha/img/russkiy-ofis/lux/page.html';
const OUT = 'out4'; mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: EXE });

// схема «как нарисовали»: стандартные цвета PowerPoint, черные рамки, блоки вразброс, прямые толстые стрелки
const BUILD = font => {
  const E = []; const add = o => { o.id = uid(); E.push(o); return o; };
  const line = '#000000', W0 = 280, H0 = 84;
  add({ type: 'text', x: 52, y: 26, w: 900, h: 52, text: 'Маршрут согласования документа', fontSize: 28, bold: true, color: '#000000', underline: false, align: 'left' });
  // рамки-группы: пустые прямоугольники с черной обводкой, все разного размера и на разной высоте
  add({ type: 'card', style: 'flat', x: 36, y: 128, w: 378, h: 536, fill: 'none', border: line, text: '', fontSize: 12, color: '#000000', align: 'center' });
  add({ type: 'card', style: 'flat', x: 446, y: 150, w: 408, h: 480, fill: 'none', border: line, text: '', fontSize: 12, color: '#000000', align: 'center' });
  add({ type: 'card', style: 'flat', x: 884, y: 108, w: 362, h: 572, fill: 'none', border: line, text: '', fontSize: 12, color: '#000000', align: 'center' });
  // блоки одного размера, но стоят вразброс; заливки — случайные оттенки стандартной темы PowerPoint
  const c = (x, y, text, fill, color = '#000000') => add({ type: 'card', style: 'flat', x, y, w: W0, h: H0, fill, border: line, text, fontSize: 18, bold: false, color, underline: false, align: 'center' });
  const a1 = c(54, 160, 'Заявление сотрудника', '#4472C4', '#FFFFFF');
  const a2 = c(118, 338, 'Регистрация в канцелярии', '#BDD7EE');
  const a3 = c(48, 536, 'Проверка реквизитов', '#D9D2E9');
  const b1 = c(462, 178, 'Руководитель отдела', '#5B9BD5', '#FFFFFF');
  const b2 = c(560, 340, 'Юридическая служба', '#DDEBF7');
  const b3 = c(472, 508, 'Бухгалтерия', '#B4C7E7');
  const d1 = c(948, 142, 'Приказ', '#4472C4', '#FFFFFF');
  const d2 = c(900, 352, 'Ознакомление', '#BDD7EE');
  const d3 = c(946, 560, 'Архив', '#1F3864', '#FFFFFF');
  const k = (a, b) => add({ type: 'conn', a: { el: a.id }, b: { el: b.id }, route: 'straight', color: line, width: 3, dash: false, arrow: 'end', label: '', ldx: 0, ldy: 0 });
  k(a1, a2); k(a2, a3); k(a3, b1); k(b1, b2); k(b2, b3); k(b3, d1); k(d1, d2); k(d2, d3);
  state = { title: 'Маршрут согласования', palette: PAL.id, font, els: E }; sel = null;
  applyFontCss(); render(); commit();
};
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

/* ---------- А. схема ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: 'ru-RU' });
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  page.on('pageerror', e => console.log('PAGEERR', e.message.slice(0, 120)));
  const park = async () => { await page.mouse.move(720, 884); await page.waitForTimeout(300); };
  const statusText = () => page.evaluate(() => (document.querySelector('#status')?.textContent || '').trim());
  await page.goto(HTTP); await page.waitForTimeout(1600);
  await page.evaluate(() => { applyPalette('yc'); render(); commit(); });
  await page.click('#appTabs .apptab[data-app="slides"]'); await page.waitForTimeout(500);
  await page.evaluate(BUILD, 'Times New Roman'); await page.waitForTimeout(600); await park();
  const states = [];
  const push = async (k, name) => { const s = await page.evaluate(SNAP); states.push({ k, name, status: await statusText(), font: await page.evaluate(() => state.font), ...s }); await page.locator('#svgRoot').screenshot({ path: `${OUT}/state-${states.length - 1}-${k}.png` }); };
  await push('raw', '');
  // шрифт кита — то же действие, что пункт меню шрифтов в программе
  await page.evaluate(() => { pushHistory(); state.font = 'Golos Text'; applyFontCss(); commit(); }); await page.waitForTimeout(500);
  await page.click('#restyleBtn'); await page.waitForTimeout(600); await park(); await push('style', 'В стиль кита');
  for (let i = 0; i < 7; i++) {
    await page.click('#variantBtn'); await page.waitForTimeout(900); await park();
    const nm = await page.evaluate(() => VARIANTS[curVar].name);
    if (states.some(s => s.name === nm)) break;
    await push('v' + i, nm);
  }
  writeFileSync(`${OUT}/states.json`, JSON.stringify(states));
  console.log('А. схема:', states.map(s => s.k + ' «' + s.name + '» ' + s.font + ' | ' + s.fontSample.slice(0, 28)).join('\n          '));
  await ctx.close();
}

/* ---------- Б. QR-код и верх собранной страницы ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 760 }, deviceScaleFactor: 2, locale: 'ru-RU' });
  const page = await ctx.newPage();
  await page.goto(PAGE); await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/page-top.png` });
  const qr = page.locator('.qrcard svg').first(); await qr.scrollIntoViewIfNeeded(); await page.waitForTimeout(800);
  await qr.screenshot({ path: `${OUT}/qr.png` });
  console.log('Б. QR:', JSON.stringify(await qr.boundingBox()), '| подпись у QR:', await page.evaluate(() => (document.querySelector('.qrcard')?.innerText || '').replace(/\s+/g, ' ').slice(0, 80)));
  await ctx.close();
}

/* ---------- В. без сети, с диска ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: 'ru-RU', acceptDownloads: true });
  await ctx.setOffline(true);
  const page = await ctx.newPage(); page.setDefaultTimeout(10000);
  const reqs = [], failed = [], errs = [];
  page.on('request', r => reqs.push(r.url()));
  page.on('requestfailed', r => failed.push(decodeURIComponent(r.url()).split('/rus-office/')[1] + ' [' + r.resourceType() + ']'));
  page.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await page.goto(DISK); await page.waitForTimeout(2000);
  await page.evaluate(() => { applyPalette('yc'); render(); commit(); });
  const online = await page.evaluate(() => navigator.onLine);
  const park = async () => { await page.mouse.move(720, 884); await page.waitForTimeout(300); };
  const tab = async k => { await page.click(`#appTabs .apptab[data-app="${k}"]`); await page.waitForTimeout(700); };
  const statusText = () => page.evaluate(() => (document.querySelector('#status')?.textContent || '').trim().split('Автор —')[0]);
  const files = [];
  const save = async (k, sel) => { const [d] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click(sel)]); const p = `${OUT}/off-${k}.bin`; await d.saveAs(p); files.push({ k, name: d.suggestedFilename(), bytes: statSync(p).size }); };
  const clip = async (k, x, y, w, h) => { await park(); await page.screenshot({ path: `${OUT}/off-${k}.png`, clip: { x, y, width: w, height: h } }); };
  const log = [];
  // документ: заявление по шаблону
  await tab('doc'); await page.click('#docTplBtn'); await page.waitForTimeout(300); await page.click('#docMenu [data-mi="statement"]'); await page.waitForTimeout(700);
  log.push(await statusText()); { const r = await page.locator('#docPage').boundingBox(); await clip('doc', r.x, r.y, r.width, r.width * .75); } await save('doc', '#exportDocxBtn');
  // таблица: бюджет месяца, формулы считают
  await tab('sheet'); await page.click('#sqTpl'); await page.waitForTimeout(300); await page.click('#docMenu [data-mi="budget"]'); await page.waitForTimeout(800);
  log.push(await statusText()); { const r = await page.locator('table.sheet').boundingBox(); await clip('sheet', r.x, r.y, 840, 630); } await save('sheet', '#exportXlsxBtn');
  // презентация: схема причесана
  await tab('slides'); await page.evaluate(BUILD, 'Golos Text'); await page.waitForTimeout(500);
  await page.click('#restyleBtn'); await page.waitForTimeout(500); await page.click('#variantBtn'); await page.waitForTimeout(900);
  log.push(await statusText()); { const r = await page.locator('#svgRoot').boundingBox(); await clip('slide', r.x, r.y, r.width, r.width * .75 > r.height ? r.height : r.width * .75); } await save('slide', '#exportBtn');
  // страница с QR-кодом
  await tab('html'); for (const b of ['hero', 'slides', 'checklist', 'qr']) { await page.click(`[data-hb="${b}"]`); await page.waitForTimeout(350); }
  await page.fill('[data-hf="title"]', 'Согласование документов'); await page.fill('[data-hf="sub"]', 'Как заявление проходит путь от сотрудника до архива');
  await page.waitForTimeout(1500); log.push(await statusText());
  { const r = await page.locator('#htmlPreview').boundingBox(); await clip('html', r.x, r.y, r.width, r.width * .75 > r.height ? r.height : r.width * .75); }
  const [pop] = await Promise.all([ctx.waitForEvent('page'), page.click('#htmlOpenBtn')]);
  await pop.waitForLoadState(); await pop.waitForTimeout(1000);
  const html = await pop.content(); files.push({ k: 'html', name: 'страница.html', bytes: Buffer.byteLength(html) }); await pop.close();
  const by = {}; reqs.forEach(u => { const k = u.split(':')[0]; by[k] = (by[k] || 0) + 1; });
  const off = { online, files, requests: by, failed: [...new Set(failed)], errors: errs, log };
  writeFileSync(`${OUT}/offline.json`, JSON.stringify(off, null, 1));
  console.log('В. без сети: navigator.onLine =', online, '| запросы', JSON.stringify(by), '| ошибок', errs.length);
  console.log('   файлы:', files.map(f => f.name + ' ' + f.bytes).join('; '));
  console.log('   не загрузилось:', off.failed.join(', ') || 'ничего');
  console.log('   строки состояния:', log.join(' || '));
  await ctx.close();
}
await browser.close();
