// текстуры экрана телефона для сцены зала: настоящая страница участника с вопросом зала
import { createRequire } from 'module';
const require = createRequire(new URL('../../вилка-мультик/node_modules/', import.meta.url));   // playwright-core стоит в соседнем проекте
const { chromium } = require('playwright-core');
const B = 'http://localhost:8796';
const post = (p, body) => fetch(B + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
const deck = [
  { id: 'q', kind: 'mc', title: 'Что мешает задавать вопросы вслух?', viz: 'bars', options: ['Стесняюсь', 'Вопрос кажется глупым', 'Времени не дают'] },
  { id: 'end', kind: 'text', title: 'Спасибо!' },
];
const { code } = await post('/api/session', { deck, theme: { bg: 'midnight', font: 'golos' } });
const browser = await chromium.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/chromium-1148/chrome-mac/Chromium.app/Contents/MacOS/Chromium' });
const ctx = await browser.newContext({ viewport: { width: 360, height: 771 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.addInitScript(() => localStorage.setItem('otklik_hint', '1'));
await page.goto(`${B}/j/${code}`);
await page.waitForSelector('.opt');
await page.waitForTimeout(600);
await page.screenshot({ path: 'tex-ask.png' });
for (const [i, name] of [[0, 'a'], [1, 'b'], [2, 'c']]) {
  await page.click(`.opt[data-choice="${i}"]`);
  await page.waitForTimeout(250);
  await page.screenshot({ path: `tex-pick-${name}.png` });
}
await browser.close();
