// Логотип VK для фартука: путь знака берется из kidz.js (тот же, что на обложке меню), снимается картинкой с прозрачным фоном.
// node logo.mjs  →  tex/vk.png (512 px)
import { createRequire } from 'module';
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(process.env.PW_HOME || '/Users/kupyasha/Desktop/Вайбпрограммы/вилка-мультик/');
const { chromium } = require('playwright-core');
const EXE = process.env.HOME + '/Library/Caches/ms-playwright/chromium-1148/chrome-mac/Chromium.app/Contents/MacOS/Chromium';
const d = readFileSync(join(here, '../../kidz.js'), 'utf8').match(/const VK = '([^']+)'/)[1];
const browser = await chromium.launch({ executablePath: EXE });
const page = await (await browser.newContext({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 })).newPage();
// знак — синий скругленный квадрат с вырезанными буквами: под буквы подложен белый
await page.setContent(`<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="512" height="512">
  <rect x="2" y="4" width="20" height="16" fill="#fff"/><path fill="#0077FF" fill-rule="evenodd" d="${d}"/></svg></body>`);
await page.screenshot({ path: join(here, 'tex/vk.png'), omitBackground: true });
await browser.close();
console.log('tex/vk.png');
