/* ================================================================
   КЕЙС «РУССКИЙ ОФИС» (поле office у проекта)
   Принцип: не картинки программы, а сама программа в действии,
   и без подписей под картинками — смысл показан значком и местом.
   Все снято с настоящего интерфейса скриптами исходники/office-lux-capture.mjs
   и office-lux-capture2.mjs и лежит в img/russkiy-ofis/lux
   (data.json — геометрия и замеры):
   hero  — окно программы в самом начале, вкладки переключаются по
           настоящим вкладкам (на сенсорном экране — нажатием на окно);
   sol   — «решение» картинкой вместо абзаца и без подписей: значки
           типов файлов сходятся во вкладки одного окна; в окне то,
           за чем выходили в интернет: меню шаблонов, страница и QR-код;
   cert  — свидетельство Роспатента и строки с номером и датами;
   comb  — живая схема: главная кнопка — «Причесать»: схема из
           PowerPoint (шрифт Times New Roman, черные рамки, случайные
           цвета) одним нажатием встает по сетке в стиле кита; дальше
           укладки, «В стиль кита» и палитры — справа, второстепенно;
           блоки едут в координаты, которые посчитала сама программа;
   tpl   — сценарий «Шаблоны» по кругу: курсор открывает меню и
           выбирает документ или таблицу, кадры — настоящие; на телефоне
           кадр выше и окно в нем приближено;
   html  — собранная страница файлом во фрейме: на компьютере край
           тянется, ширина меняется от ноутбука до телефона; на планшете
           и телефоне окно показано в масштабе и само проходит три ширины;
   net   — закрытый контур простыми словами: интернет выключен,
           четыре кадра сняты без сети (программа открыта с диска),
           на каждом — значок файла, в который сохранили, и галочка;
   try   — демо: слева заголовок и строка, справа кнопки; «запустить
           здесь» (программа прямо на странице) — только на компьютере.
   Тексты глав — в content.js (office.*); здесь, в TECH, — только
   описания картинок для чтения с экрана и строки самой программы.
   Оформление — office.css. Прежний вид кейса (иконки и анимации,
   нарисованные кодом) — в истории git, коммит 90e1469.
   ================================================================ */
let H, D, L;   // H — помощники из app.js (T, pick, openViewer, base); D — data.json; L — тексты: content.js (office.*) + TECH

const VERS = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? Date.now() : Math.floor(Date.now() / 36e5);
const NS = 'http://www.w3.org/2000/svg';
const W = 1440, HH = 900;   // окно программы при съемке
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// режим комментариев на превью (comments.js): пока ставят метку или пишут текст, у <html> класс kc-hold —
// автосмена ждет, чтобы комментарий попал в то состояние, которое видят
const frozen = () => document.documentElement.classList.contains('kc-hold');
const wait = async ms => { await new Promise(r => setTimeout(r, ms)); while (frozen()) await new Promise(r => setTimeout(r, 250)); };
// отложенный шаг, который тоже ждет: set — куда положить номер таймера (его потом снимает clearTimeout)
const later = (fn, ms, set) => { const go = () => frozen() ? set(setTimeout(go, 300)) : fn(); set(setTimeout(go, ms)); };
const onScreen = (el, cb, threshold = .3) =>
  new IntersectionObserver(([e]) => cb(e.isIntersecting), { threshold }).observe(el);
const IMG = n => H.base + 'img/russkiy-ofis/lux/' + n;
// СТРАХОВКА: по свежему номеру версии jsDelivr иногда отвечает ошибкой. У <img> запасной адрес ставит app.js,
// а у фонов и у файлов, которые модуль берет сам (data.json, page.html), его нет — берем тот же файл прямо с GitHub (ветка live)
const RAW = n => /^https:\/\/cdn\.jsdelivr\.net\/gh\/kupdasha\/my-site@/.test(H.base) ? 'https://raw.githubusercontent.com/kupdasha/my-site/live/img/russkiy-ofis/lux/' + n : '';
const grab = async (n, as) => {
  for (const u of [IMG(n + '?v=' + VERS), RAW(n)]) {
    if (!u) continue;
    try { const r = await fetch(u); if (r.ok) return await r[as](); } catch (e) {}
  }
  throw new Error('не загрузился файл ' + n);
};
// адрес картинки для фона: проверяем, что она открывается, иначе отдаем запасной
const bg = n => new Promise(res => {
  const u = IMG(n), i = new Image();
  i.onload = () => res(u);
  i.onerror = () => { const r = RAW(n); if (!r) return res(u); const j = new Image(); j.onload = j.onerror = () => res(r); j.src = r; };
  i.src = u;
});
const pc = (v, of) => +(v / of * 100).toFixed(4) + '%';
const kb = b => b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + '\u00A0МБ'
  : b >= 10240 ? Math.round(b / 1024) + '\u00A0КБ' : (b / 1024).toFixed(1).replace('.', ',') + '\u00A0КБ';
const low = s => s.charAt(0).toLowerCase() + s.slice(1);

/* ---------- описания картинок для чтения с экрана и строки самой программы; тексты глав — в content.js ---------- */
const TECH = {
  modes: [
    { k: 'slides', alt: 'Вкладка «Презентация»: схема потоков данных' },
    { k: 'doc',    alt: 'Вкладка «Документ»: заявление по шаблону' },
    { k: 'sheet',  alt: 'Вкладка «Таблица»: бюджет месяца с формулами' },
    { k: 'html',   alt: 'Вкладка HTML: страница собирается из блоков' },
  ],
  // «решение» картинкой, без подписей: значки типов файлов сходятся во вкладки одного окна, внутри окна — то, за чем раньше ходили в интернет
  sol: {
    win: 'Окно программы: вкладки «Презентация», «Документ», «Таблица» и HTML',
    menu: 'Меню «Шаблоны»: заявление, служебная записка, протокол встречи, официальное письмо',
    page: 'Страница, собранная в программе',
    qr: 'QR-код, собранный в программе',
  },
  comb: {
    aria: ['Схема «Маршрут согласования документа» в программе', 'Схема «Маршрут согласования документа» в программе'],
    kitAria: ['Стиль кита: оформление и палитра', 'Стиль кита: оформление и палитра'],
    palName: ['палитра', 'палитра'],
    // строка состояния программы до первого нажатия — ее собственный текст после импорта из PowerPoint
    rawStatus: 'Открыто как в PowerPoint — цвета и фон из файла. «Причесать» приведет к стилю кита.',
  },
  tpl: { alt: ['Окно программы: шаблон открыт', 'Окно программы: шаблон открыт'] },
  html: {
    widths: ['max', 768, 390],   // ширины окна для надписей office.html.presets
    frame: 'Страница, собранная в программе, — настоящий файл',
    grip: ['Ширина окна, пиксели', 'Ширина окна, пиксели'],
  },
  net: {
    // что делали без сети: кадр, значок типа файла, в который сохранили, описание для чтения с экрана.
    // Проверка 30.12.2026: программа открыта с диска (file://), сеть отключена, 23 обращения — все к файлам программы
    items: [
      ['doc', 'doc', 'Заявление по шаблону, сохранено файлом Word'],
      ['sheet', 'sheet', 'Таблица «Бюджет месяца» с посчитанными формулами, сохранена файлом Excel'],
      ['slide', 'slides', 'Схема после кнопки «Причесать», сохранена файлом PowerPoint'],
      ['html', 'html', 'Страница, собранная на вкладке HTML, сохранена одним файлом'],
    ],
  },
  try: { runTitle: 'Программа «русский офис», демо' },
};

const CUR = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 3.2v15.4l4-3.7 2.6 5.9 2.5-1.1-2.6-5.8h5.3z"/></svg>`;

const head = (label, title, text) => `<div class="rl-head">
  <span class="rl-label">${H.T(label)}</span>
  <h2 class="rl-title">${H.T(title)}</h2>
  ${text ? `<p class="rl-text">${H.T(text)}</p>` : ''}
</div>`;

/* курсор сценариев: ходит по настоящим координатам кнопок; x и y — проценты от рамки */
function makeCursor(host){
  const c = document.createElement('i');
  c.className = 'rl-cur'; c.innerHTML = CUR; host.appendChild(c);
  let x = 50, y = 50;
  return {
    el: c,
    get on(){ return c.classList.contains('on'); },
    show(px, py){ x = px; y = py; c.style.transition = 'opacity .3s'; c.style.left = px + '%'; c.style.top = py + '%'; void c.offsetWidth; c.classList.add('on'); },
    async to(px, py, ms){
      const r = host.getBoundingClientRect(), d = Math.hypot((px - x) * r.width, (py - y) * r.height) / 100;
      ms = ms || Math.max(360, Math.min(900, d * 1.7));
      c.style.transition = `left ${ms}ms cubic-bezier(.5,0,.2,1),top ${ms}ms cubic-bezier(.5,0,.2,1),opacity .3s`;
      c.style.left = px + '%'; c.style.top = py + '%'; x = px; y = py;
      await wait(ms + 60);
    },
    async click(){ c.classList.add('tap'); await wait(190); c.classList.remove('tap'); },
    hide(){ c.classList.remove('on'); },
  };
}

/* ================================================================
   hero — окно программы: вкладки переключаются сами и по нажатию
   ================================================================ */
const place = ([x, y, ww, hh]) => `left:${pc(x, W)};top:${pc(y, HH)};width:${pc(ww, W)};height:${pc(hh, HH)}`;
function heroHTML(){
  const objs = `<img src="${IMG('hero-objects.webp')}" alt="" decoding="async">`;
  return `<section class="rl-hero wrap">
    <div class="rl-scene">
      ${L.modes.map((m, i) => `<i class="rl-fr${i ? '' : ' on'}" data-k="${m.k}" role="img" aria-label="${esc(m.alt)}">${i ? '' : `<span style="${place(D.win.svg)}">${objs}</span>`}</i>`).join('')}
      <div class="rl-hot" role="tablist">${D.tabs.map((t, i) =>
        `<button type="button" role="tab" class="${i ? '' : 'on'}" aria-selected="${!i}" aria-label="${esc(t.name)}" data-i="${i}" style="${place(t.box)}"><i></i></button>`).join('')}</div>
    </div>
  </section>`;
}
const winName = () => 'hero-empty' + (matchMedia('(max-width: 760px)').matches ? '-s' : '') + '.webp';   // пустое окно программы; на телефоне — легкая копия
const winSrc = () => IMG(winName());
function liveHero(hero){
  const scene = hero.querySelector('.rl-scene');
  const frames = [...hero.querySelectorAll('.rl-fr')], hots = [...hero.querySelectorAll('.rl-hot button')];
  const SUF = matchMedia('(max-width: 760px)').matches ? '-s' : '';
  const MS = 5200;
  let cur = 0, on = false, touched = false, timer = 0, ready = false;
  const lazy = () => frames.forEach(f => {
    if (f.dataset.k === 'slides' || f.dataset.bg) return;
    f.dataset.bg = 1; bg('hero-' + f.dataset.k + SUF + '.webp').then(u => { f.style.backgroundImage = `url("${u}")`; });
  });

  // вкладки: настоящие вкладки окна, под текущей бежит полоска таймера
  const run = () => {
    clearTimeout(timer); hots.forEach(h => h.classList.remove('run'));
    if (!on || !ready || touched || still()) return;
    const h = hots[cur]; void h.offsetWidth; h.style.setProperty('--ms', MS + 'ms'); h.classList.add('run');
    later(() => set((cur + 1) % frames.length), MS, t => { timer = t; });
  };
  const set = (i, user) => {
    if (user) touched = true;
    cur = i; lazy();
    frames.forEach((f, k) => f.classList.toggle('on', k === i));
    hots.forEach((h, k) => { h.classList.toggle('on', k === i); h.setAttribute('aria-selected', k === i); });
    run();
  };
  hots.forEach(h => h.addEventListener('click', e => { e.stopPropagation(); set(+h.dataset.i, true); }));
  // на сенсорном экране вкладки в окне мельче пальца: нажатие на окно открывает следующую
  scene.addEventListener('click', () => { if (matchMedia('(hover: none)').matches) set((cur + 1) % frames.length, true); });

  bg(winName()).then(u => {
    scene.style.setProperty('--rl-win', `url("${u}")`);
    requestAnimationFrame(() => { hero.classList.add('in'); ready = true; lazy(); run(); });
  });
  onScreen(scene, v => { on = v; run(); }, .35);
}

/* ================================================================
   значки типов файлов — пастельные, как в прежнем оформлении кейса
   (утверждены 08.10): плашка с буквой и рисунок содержимого.
   Ими заменены подписи: что за файл, видно без слов
   ================================================================ */
const CODE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 7.2 4 12l4.6 4.8M15.4 7.2 20 12l-4.6 4.8M13.5 5.6l-3 12.8" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const FI = {
  slides: ['p', 'P', '<span class="pie"></span>'],
  doc:    ['w', 'W', '<i></i><i></i><i></i><i class="s"></i>'],
  sheet:  ['x', 'X', '<u></u><u></u><u></u><u></u><u></u><u></u>'],
  html:   ['h', CODE, '<i></i><i class="s"></i><span class="blk"></span>'],
};
const fi = k => `<span class="rl-fi rl-fi-${FI[k][0]}" aria-hidden="true"><span class="rl-fi-art">${FI[k][2]}</span><b>${FI[k][1]}</b></span>`;

/* ================================================================
   sol — «решение» картинкой без подписей: абзац остается для чтения
   с экрана, на его месте четыре типа файлов сходятся во вкладки одного
   окна, а в окне — меню шаблонов, страница и QR-код (настоящие фрагменты)
   ================================================================ */
function solHTML(){
  const t = L.sol;   // ширина вырезки окна (--cw) и ее высота — в office.css   // фрагмент окна: левый верхний угол с вкладками и первой строкой панели
  return `<div class="rl-sol rl-sol-ch">
    <div class="rl-sol-types" aria-hidden="true">${D.tabs.map((tb, i) =>
      `<span style="--x:${tb.box[0] + tb.box[2] / 2};--i:${i}">${fi(tb.k)}</span>`).join('')}</div>
    <div class="rl-sol-box">
      <i class="rl-sol-win" role="img" aria-label="${esc(t.win)}" style="background-image:url('${winSrc()}')"></i>
      <div class="rl-sol-in">
        <img class="rl-sol-menu" src="${IMG('menu-doc.webp')}" alt="${esc(t.menu)}" width="526" height="360" loading="lazy" decoding="async">
        <span class="rl-sol-page">
          <img src="${IMG('in-page.webp')}" alt="${esc(t.page)}" width="640" height="480" loading="lazy" decoding="async">
          <img class="rl-sol-qr" src="${IMG('qr.webp')}" alt="${esc(t.qr)}" width="360" height="360" loading="lazy" decoding="async">
        </span>
      </div>
    </div>
  </div>`;
}

/* ================================================================
   cert — результат: свидетельство Роспатента
   ================================================================ */
function certHTML(c){
  if (!c) return '';
  return `<section class="rl-ch rl-cert wrap">
    <button class="rl-cert-doc" type="button" aria-label="${esc(H.pick(c.alt))} — открыть крупно">
      <img src="${esc(c.small)}" width="${c.w}" height="${c.h}" alt="${esc(H.pick(c.alt))}" loading="lazy" decoding="async"></button>
    <div class="rl-cert-side">
      <span class="rl-label">${H.T(c.label)}</span>
      <h2 class="rl-title">${H.T(L.cert.title)}</h2>
      <dl class="rl-dl">${L.cert.rows.map(([k, v]) => `<div><dt>${H.T(k)}</dt><dd>${H.T(v)}</dd></div>`).join('')}</dl>
    </div>
  </section>`;
}

/* ================================================================
   comb — живая схема: главная кнопка «Причесать», укладки ‹ ›;
   «В стиль кита» и палитры — справа, второстепенно
   ================================================================ */
// шрифт слайда: «как в PowerPoint» — Times New Roman (есть в списке шрифтов программы), после — шрифт кита Golos Text
const FONT = { serif: '"Times New Roman",Times,serif', kit: 'var(--font)' };
function combHTML(){
  // кнопки сняты с программы; главная показана крупнее остальных, область нажатия у всех не меньше 44 px
  const b = D.btn;
  const tb = (act, k, name, K, cls = '') => `<button class="rl-tb${cls}" type="button" data-act="${act}" aria-label="${esc(name)}">` +
    `<img src="${IMG('btn-' + k + '.webp')}" width="${Math.round(b[k][0] * K)}" height="${Math.round(b[k][1] * K)}" alt="" decoding="async" loading="lazy"></button>`;
  return `<section class="rl-ch rl-comb wrap">
    ${head(L.comb.label, L.comb.title, L.comb.text)}
    <div class="rl-app">
      <div class="rl-app-bar">
        ${tb('comb', 'comb', 'Причесать', 1.6, ' rl-tb-main rl-hint')}<span class="rl-tb-pair">${tb('prev', 'prev', 'Предыдущая укладка', 1.4)}${tb('next', 'next', 'Следующая укладка', 1.4)}</span>
        <div class="rl-kit" role="group" aria-label="${esc(H.pick(L.comb.kitAria))}">
          ${tb('style', 'style', 'В стиль кита', 1.25, ' rl-tb-kit')}
          <div class="rl-pals">${D.pal.map(p =>
            `<button type="button" class="rl-pal${p.id === D.base ? ' on' : ''}" data-pal="${p.id}" aria-label="${esc(H.pick(L.comb.palName) + ' ' + low(p.name))}" aria-pressed="${p.id === D.base}"><i style="background:${p.accent}"></i><i style="background:${p.deep}"></i></button>`).join('')}</div>
        </div>
      </div>
      <div class="rl-app-canvas">
        <svg viewBox="0 0 1280 720" role="img" aria-label="${esc(H.pick(L.comb.aria))}">
          <defs>
            <pattern id="rl-dots" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r="1.2" fill="#EBEFF4"/></pattern>
            <pattern id="rl-dots2" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r="1.5" fill="#A3ADBF"/></pattern>
          </defs>
          <rect width="1280" height="720" fill="#fff"/><rect width="1280" height="720" fill="url(#rl-dots)"/>
          <rect class="rl-grid2" width="1280" height="720" fill="url(#rl-dots2)" opacity="0"/>
          <g class="rl-els"></g>
        </svg>
      </div>
      <div class="rl-app-status"><span class="rl-st" aria-live="polite"></span><span class="rl-st-pal"></span></div>
    </div>
    <div class="rl-cap-row"><p class="rl-cap">${H.T(L.comb.hint)}</p><button class="rl-pill rl-again" type="button">${H.T(L.comb.again)}</button></div>
  </section>`;
}
function liveComb(box){
  const S = D.states, LAY = S.length - 2;   // 0 — как в PowerPoint, 1 — только стиль кита (без укладки), дальше укладки «Причесать»
  const app = box.querySelector('.rl-app'), svg = app.querySelector('svg'), defs = svg.querySelector('defs');
  const layer = svg.querySelector('.rl-els'), grid2 = svg.querySelector('.rl-grid2');
  const stEl = app.querySelector('.rl-st'), palEl = app.querySelector('.rl-st-pal'), pals = [...app.querySelectorAll('.rl-pal')];
  const base = D.pal.find(p => p.id === D.base);
  let cur = 0, pal = D.base, shown = {}, token = 0, auto = false, running = Promise.resolve(), seen = false;

  // палитра перекрашивает схему простой заменой четырех цветов — как в программе (сверено по съемке всех палитр)
  const view = i => {
    let m = null;
    if (pal !== D.base) { const p = D.pal.find(x => x.id === pal); m = {}; for (const k of ['accent', 'deep', 'zone', 'pill']) m[base[k].slice(1).toUpperCase()] = p[k].slice(1).toUpperCase(); }
    return S[i].els.map(e => ({ id: e.id, t: e.t, b: e.b, f: FONT[S[i].f], h: m ? e.h.replace(/(#|rlm)([0-9A-F]{6})/g, (s, p, x) => m[x] ? p + m[x] : s) : e.h }));
  };
  const markers = h => { for (const [, x] of h.matchAll(/url\(#rlm([0-9A-F]{6})\)/g)) if (!defs.querySelector('#rlm' + x))
    defs.insertAdjacentHTML('beforeend', `<marker id="rlm${x}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#${x}"/></marker>`); };
  const mk = (h, f) => { const g = document.createElementNS(NS, 'g'); g.style.fontFamily = f; g.innerHTML = h; return g; };
  const sig = h => h.replace(/ (x|y)="[^"]*"/g, '');
  const geo = h => (h.match(/ d="[^"]*"/g) || []).join('');
  const paint = els => {
    layer.textContent = ''; shown = {};
    els.forEach(e => { markers(e.h); const g = document.createElementNS(NS, 'g'); g.dataset.id = e.id; g.appendChild(mk(e.h, e.f)); layer.appendChild(g); shown[e.id] = { ...e, g }; });
  };
  // переход между состояниями: блоки едут в новые координаты, старые связи гаснут, новые прочерчиваются
  const morph = async (els, ms) => {
    if (still() || !Object.keys(shown).length) { paint(els); return; }
    const E = 'cubic-bezier(.6,0,.2,1)', jobs = [];
    els.forEach(e => { const s = shown[e.id]; if (s) layer.appendChild(s.g); });   // порядок слоев — как в новом состоянии
    const order = els.filter(e => e.t !== 'conn').sort((a, b) => a.b[0] - b.b[0] || a.b[1] - b.b[1]);
    els.forEach(e => {
      const s = shown[e.id]; markers(e.h);
      if (!s || (s.h === e.h && s.f === e.f)) return;
      const old = s.g.lastChild;
      if (e.t === 'conn' && geo(s.h) === geo(e.h)) {   // связь на месте, сменился только цвет — перетекает
        const nw = mk(e.h, e.f); s.g.appendChild(nw);
        const a = nw.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms * .6, delay: ms * .15, fill: 'both', easing: 'ease-in-out' });
        jobs.push(a.finished.then(() => { old.remove(); a.cancel(); }, () => {}));
      } else if (e.t === 'conn') {
        old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms * .22, fill: 'forwards' });
        const nw = mk(e.h, e.f); nw.style.opacity = 0; s.g.appendChild(nw);
        const at = ms * .66;
        nw.querySelectorAll('path').forEach(p => {
          const m = p.getAttribute('marker-end'); if (m) p.removeAttribute('marker-end');
          p.setAttribute('pathLength', 1); p.style.strokeDasharray = '1 1';
          const a = p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: ms * .34, delay: at, fill: 'both', easing: 'ease-out' });
          jobs.push(a.finished.then(() => { p.style.strokeDasharray = ''; p.removeAttribute('pathLength'); if (m) p.setAttribute('marker-end', m); a.cancel(); }, () => {}));
        });
        jobs.push(wait(at).then(() => { nw.style.opacity = ''; }), wait(ms).then(() => old.remove()));
      } else {
        const [ax, ay, aw, ah] = s.b, [bx, by, bw, bh] = e.b;
        const delay = Math.min(order.indexOf(e) * 26, ms * .24), dur = ms * .72;
        if (sig(s.h) === sig(e.h) && s.f === e.f && aw === bw && ah === bh) {
          const a = old.animate([{ transform: 'translate(0px,0px)' }, { transform: `translate(${bx - ax}px,${by - ay}px)` }], { duration: dur, delay, easing: E, fill: 'both' });
          jobs.push(a.finished.then(() => { old.innerHTML = e.h; a.cancel(); }, () => {}));
        } else {
          const nw = mk(e.h, e.f); s.g.appendChild(nw);
          old.style.transformOrigin = `${ax}px ${ay}px`; nw.style.transformOrigin = `${bx}px ${by}px`;
          old.animate([{ transform: 'translate(0px,0px) scale(1,1)', opacity: 1 }, { opacity: 1, offset: .45 },
            { transform: `translate(${bx - ax}px,${by - ay}px) scale(${bw / aw},${bh / ah})`, opacity: 0 }], { duration: dur, delay, easing: E, fill: 'both' });
          const a = nw.animate([{ transform: `translate(${ax - bx}px,${ay - by}px) scale(${aw / bw},${ah / bh})`, opacity: 0 }, { opacity: 1, offset: .55 },
            { transform: 'translate(0px,0px) scale(1,1)', opacity: 1 }], { duration: dur, delay, easing: E, fill: 'both' });
          jobs.push(a.finished.then(() => { old.remove(); a.cancel(); nw.style.transformOrigin = ''; }, () => {}));
        }
      }
      shown[e.id] = { ...e, g: s.g };
    });
    grid2.animate([{ opacity: 0 }, { opacity: .9, offset: .25 }, { opacity: .9, offset: .7 }, { opacity: 0 }], { duration: ms });
    await Promise.all(jobs);
  };
  const say = () => {
    stEl.textContent = cur ? S[cur].status : L.comb.rawStatus;
    palEl.textContent = cur ? H.pick(L.comb.palName) + ' ' + low(D.pal.find(p => p.id === pal).name) : '';
    app.dataset.state = cur ? (cur === 1 ? 'style' : 'tidy') : 'raw';
  };
  // очередь переходов: следующее состояние выбирается, когда до него дошла очередь, — быстрые нажатия подряд не теряются
  const go = pick => (running = running.then(async () => {
    const i = pick(), from = cur; if (i === cur) return;
    cur = i; say(); await morph(view(i), i === 1 ? 640 : from === 0 ? 1200 : 880);
  }));
  // «Причесать» — главное действие: из исходной схема сразу становится причесанной (укладка, стиль кита и шрифт одним движением;
  // в сборке 184 самой программы это три шага: шрифт меняется при импорте, цвета и рамки — «В стиль кита», укладка — «Причесать»)
  const nextLay = d => cur < 2 ? 2 : (cur - 2 + d + LAY) % LAY + 2;
  const act = a => {
    app.querySelector('.rl-hint')?.classList.remove('rl-hint');
    return a === 'style' ? go(() => (cur === 0 ? 1 : cur)) : go(() => nextLay(a === 'prev' ? -1 : 1));
  };
  const setPal = id => {
    pal = id; pals.forEach(b => { const o = b.dataset.pal === id; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o); });
    return (running = running.then(async () => { const first = cur === 0; if (first) cur = 1; say(); await morph(view(cur), first ? 640 : 480); }));
  };

  // сценарий: курсор сам нажимает кнопки — один проход, пока посетитель ничего не тронул
  const cursor = makeCursor(app);
  const at = el => { const a = app.getBoundingClientRect(), r = el.getBoundingClientRect(); return [(r.left + r.width * .56 - a.left) / a.width * 100, (r.top + r.height * .6 - a.top) / a.height * 100]; };
  const press = async b => { await cursor.to(...at(b)); b.classList.add('press'); await cursor.click(); b.classList.remove('press'); };
  const stop = () => { token++; auto = false; cursor.hide(); };
  const demo = async () => {
    const my = ++token, ok = () => my === token;
    auto = true;
    cursor.show(52, 60); await wait(900); if (!ok()) return;
    const main = app.querySelector('[data-act="comb"]');
    for (const hold of [2600, 1700]) {   // «Причесать»: сначала главное превращение, потом еще одна укладка
      await press(main); if (!ok()) return;
      await act('comb'); await wait(hold); if (!ok()) return;
    }
    for (const id of ['green', 'violet']) {   // второстепенное: палитра кита
      const chip = pals.find(p => p.dataset.pal === id); if (!chip) continue;
      await press(chip); if (!ok()) return;
      await setPal(id); await wait(1300); if (!ok()) return;
    }
    cursor.hide(); auto = false;
  };
  app.addEventListener('click', e => {
    const b = e.target.closest('[data-act],[data-pal]'); if (!b) return;
    if (auto && e.isTrusted) stop();
    b.dataset.pal ? setPal(b.dataset.pal) : act(b.dataset.act);
  });
  box.querySelector('.rl-again').addEventListener('click', async () => {
    stop(); await running;
    pal = D.base; pals.forEach(b => { const o = b.dataset.pal === pal; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o); });
    cur = 0; say(); paint(view(0));
    app.querySelector('[data-act="comb"]').classList.add('rl-hint');
    if (!still()) demo();
  });
  paint(view(0)); say();
  onScreen(app, v => { if (v && !seen && !still()) { seen = true; demo(); } }, .6);
}

/* ================================================================
   tpl — сценарий «Шаблоны» по кругу: курсор выбирает документ или таблицу
   ================================================================ */
const tplItems = () => [
  ...D.doc.items.map((it, i) => ({ tab: 'doc', n: i + 1, ...it })),
  ...D.sheet.items.filter(it => it.id !== 'invoice').map((it, i) => ({ tab: 'sheet', n: i + 1, ...it })),   // счет не показываем: в его шаблоне ошибка в дате
];
const TPL_H = 620;   // верх окна в кадре
// пустая картинка: у кадров, которые наполняются позже, сразу есть адрес — плашка загрузки кейса их не ждет
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
function tplHTML(){
  const t = L.tpl;
  return `<section class="rl-ch rl-tpl wrap">
    ${head(t.label, t.title, t.text)}
    <div class="rl-shot" role="img" aria-label="${esc(H.pick(t.alt))}"><div class="rl-cam">
      <img class="rl-shot-f on" src="${IMG('tpl-doc-0.webp')}" width="2880" height="1240" alt="" loading="lazy" decoding="async">
      <img class="rl-shot-f" src="${BLANK}" width="2880" height="1240" alt="" decoding="async">
      <img class="rl-menu" src="${BLANK}" alt="" decoding="async"><i class="rl-hl"></i>
    </div></div>
    <span class="rl-sr rl-tpl-now" aria-live="off"></span>
  </section>`;
}
function liveTpl(box){
  const shot = box.querySelector('.rl-shot'), imgs = [...shot.querySelectorAll('.rl-shot-f')];
  const menu = shot.querySelector('.rl-menu'), hl = shot.querySelector('.rl-hl'), now = box.querySelector('.rl-tpl-now');
  const ITEMS = tplItems(), T = { doc: D.doc, sheet: D.sheet }, HOLD = 3000;
  const X = v => v / W * 100, Y = v => v / TPL_H * 100;
  const put = (el, [x, y, w, h]) => { el.style.left = X(x) + '%'; el.style.top = Y(y) + '%'; el.style.width = X(w) + '%'; el.style.height = Y(h) + '%'; };
  const cam = shot.querySelector('.rl-cam'), cursor = makeCursor(cam);
  let curTab = 'doc', token = 0, on = false, idx = -1, front = 0, timer = 0, warm = false;
  // камера: пока курсор выбирает шаблон, кадр наезжает на кнопку и меню — интерфейс читается; документ открылся — отъезд.
  // На телефоне кадр выше окна (4:3, см. стили) и окно в нем всегда приближено: целиком его там не прочитать
  const phone = matchMedia('(max-width: 600px)');
  let seeing = null;
  // x, y — левый верхний угол кадра в координатах окна, k — приближение (не меньше того, при котором окно закрывает кадр)
  const look = (x, y, k) => {
    seeing = [x, y, k];
    const r = shot.clientHeight / (shot.clientWidth || 1);
    k = Math.max(k, 1, r * W / TPL_H); if (k < 1.02) k = 1;   // на компьютере кадр совпадает с окном
    const vw = W / k, vh = vw * r;
    const ax = Math.max(0, Math.min(W - vw, x)), ay = Math.max(0, Math.min(TPL_H - vh, y));
    cam.style.setProperty('--s', +k.toFixed(4));
    cam.style.transform = `translate(${+(-ax / W * 100 * k).toFixed(3)}%,${+(-ay / TPL_H * 100 * k).toFixed(3)}%) scale(${+k.toFixed(4)})`;
  };
  const zoomTo = t => {
    const k = phone.matches ? 3.1 : 1.75;
    look(t.menu[0] + t.menu[2] / 2 - W / k / 2, t.btn[1] - (phone.matches ? 30 : 58), k);
  };
  // общий вид: на телефоне у документа в кадре лист, у таблицы — ее левый край; side — к вкладкам, перед сменой вкладки
  const zoomOut = side => look(curTab === 'doc' && !side ? W * .21 : 0, 0, 1);
  addEventListener('resize', () => { if (seeing) look(...seeing); });
  const frame = async name => {
    const nx = imgs[1 - front]; nx.src = IMG(name + '.webp');
    try { await nx.decode(); } catch (e) {}
    nx.classList.add('on'); imgs[front].classList.remove('on'); front = 1 - front;
  };
  const play = async i => {
    const my = ++token, ok = () => my === token, it = ITEMS[i], t = T[it.tab];
    clearTimeout(timer); menu.classList.remove('on'); hl.classList.remove('on'); zoomOut();
    if (still()) { curTab = it.tab; idx = i; zoomOut(); now.textContent = low(it.name); await frame(`tpl-${it.tab}-${it.n}`); return; }
    if (!cursor.on) { cursor.show(46, 66); await wait(300); if (!ok()) return; }
    if (it.tab !== curTab) {   // другая вкладка программы: курсор сначала переключает ее
      const tb = D.tabs.find(x => x.k === it.tab).box;
      zoomOut(true);
      await cursor.to(X(tb[0] + tb[2] * .5), Y(tb[1] + tb[3] * .55)); if (!ok()) return;
      await cursor.click(); curTab = it.tab; await frame(`tpl-${it.tab}-0`); await wait(480); if (!ok()) return;
    }
    zoomTo(t);
    await cursor.to(X(t.btn[0] + t.btn[2] * .5), Y(t.btn[1] + t.btn[3] * .6), 950); if (!ok()) return;
    await cursor.click();
    menu.src = IMG(`menu-${it.tab}.webp`); put(menu, t.menu); menu.classList.add('on');
    await wait(420); if (!ok()) return;
    await cursor.to(X(it.box[0] + it.box[2] * .4), Y(it.box[1] + it.box[3] * .6)); if (!ok()) return;
    put(hl, it.box); hl.classList.add('on'); await wait(280); if (!ok()) return;
    await cursor.click();
    menu.classList.remove('on'); hl.classList.remove('on');
    await frame(`tpl-${it.tab}-${it.n}`); if (!ok()) return;
    now.textContent = low(it.name);   // что сейчас открыто — для чтения с экрана и для комментариев на превью
    await wait(350); if (!ok()) return;
    zoomOut(); idx = i;
    if (!on) return;
    later(() => play((i + 1) % ITEMS.length), HOLD, t => { timer = t; });   // по кругу, без кнопок: следующий шаблон
  };
  zoomOut();
  onScreen(shot, v => {
    on = v;
    if (v && !warm) { warm = true; ITEMS.forEach(it => { new Image().src = IMG(`tpl-${it.tab}-${it.n}.webp`); }); ['menu-doc', 'menu-sheet', 'tpl-sheet-0'].forEach(n => { new Image().src = IMG(n + '.webp'); }); }
    if (!v) { token++; clearTimeout(timer); menu.classList.remove('on'); hl.classList.remove('on'); zoomOut(); }
    else play((idx + 1) % ITEMS.length);
  }, .5);
}

/* ================================================================
   html — собранная страница: настоящий файл, ширина окна тянется
   ================================================================ */
function htmlHTML(c){
  const t = L.html;
  // на узком экране край окна не потянуть — там другой текст (rl-slim) и окно само проходит три ширины
  const hd = head(c.label, t.title, t.text).replace('<p class="rl-text">', '<p class="rl-text rl-wide">')
    .replace(/<\/div>\s*$/, `<p class="rl-text rl-slim">${H.T(t.textSlim)}</p></div>`);
  return `<section class="rl-ch rl-html wrap">
    ${hd}
    <div class="rl-live">
      <div class="rl-live-bar">
        <span class="rl-w" aria-live="off"><span>${H.T(t.width)}</span> <b>1200</b> px</span>
        <span class="rl-presets">${t.presets.map((n, i) => `<button class="rl-mode" type="button" data-w="${t.widths[i]}">${H.T(n)}<i></i></button>`).join('')}</span>
      </div>
      <div class="rl-live-stage">
        <div class="rl-live-frame">
          <iframe title="${esc(t.frame)}" sandbox="allow-scripts" tabindex="-1"></iframe>
          <i class="rl-grip" role="slider" tabindex="0" aria-orientation="horizontal" aria-valuemin="390" aria-valuemax="1200" aria-valuenow="1200" aria-label="${esc(H.pick(t.grip))}"><b></b></i>
        </div>
      </div>
    </div>
    <ul class="rl-specs">${t.specs.map(([b, s]) => `<li><b>${H.T(b)}</b><span>${H.T(s.map(x => x.replace('{size}', kb(D.page.bytes))))}</span></li>`).join('')}</ul>
  </section>`;
}
// внутри страницы: медленная прокрутка туда и обратно по команде снаружи (страница живет в изолированном фрейме);
// у страницы своя строгая политика безопасности — скрипт получает ее же метку nonce, иначе браузер его не выполнит
const SCROLLER = n => `<script${n ? ` nonce="${n}"` : ''}>(function(){var on=0,dir=1,y=0,rest=0;function f(){if(on){var m=document.documentElement.scrollHeight-innerHeight;if(m>4){if(rest>0)rest--;else{y+=dir*.7;if(y>=m){y=m;dir=-1;rest=110}if(y<=0){y=0;dir=1;rest=110}scrollTo(0,y)}}}requestAnimationFrame(f)}f();addEventListener('message',function(e){var d=e.data||{};if(d.rl==='play')on=1;if(d.rl==='pause')on=0})})()<\/script>`;
function liveHtml(box){
  const stage = box.querySelector('.rl-live-stage'), frame = box.querySelector('.rl-live-frame'), ifr = frame.querySelector('iframe');
  const grip = frame.querySelector('.rl-grip'), num = box.querySelector('.rl-w b'), presets = [...box.querySelectorAll('.rl-presets button')];
  const MIN = 390;
  // узкий экран (телефон, планшет): ручки нет, страница открыта в настоящей ширине, а окно показано в масштабе —
  // ноутбук и планшет помещаются уменьшенными, телефон почти один к одному
  const slimQ = matchMedia('(max-width: 900px)');
  let max = 1200, w = 0, loaded = false, touched = false, on = false, token = 0, seen = false, slim = false;
  const set = v => {
    w = Math.round(Math.max(MIN, Math.min(max, v)));
    num.textContent = w; grip.setAttribute('aria-valuenow', w);
    presets.forEach(b => b.classList.toggle('on', b.dataset.w === 'max' ? w === max : +b.dataset.w === w));
    if (!slim) { frame.style.width = w + 'px'; ifr.style.cssText = ''; return; }
    const k = Math.min(1, stage.clientWidth / w);
    frame.style.width = Math.round(w * k) + 'px';
    ifr.style.width = w + 'px'; ifr.style.height = Math.ceil(stage.clientHeight / k) + 'px'; ifr.style.transform = `scale(${+k.toFixed(5)})`;
  };
  const fit = () => {
    slim = slimQ.matches; frame.classList.toggle('slim', slim);
    max = slim ? 1200 : Math.max(MIN, Math.min(1200, Math.floor(stage.clientWidth - 96)));   // по бокам место под ручку
    grip.setAttribute('aria-valuemax', max); stage.style.setProperty('--rl-max', max + 'px');
    set(slim ? (w || MIN) : (w && touched ? w : max));   // на телефоне окно меняет размер и при прокрутке (панель адреса) — ширину не сбрасываем
  };
  const tell = m => { try { ifr.contentWindow.postMessage({ rl: m }, '*'); } catch (e) {} };
  const load = async () => {
    if (loaded) return; loaded = true;
    try {
      const txt = await grab('page.html', 'text');
      ifr.addEventListener('load', () => { frame.classList.add('ready'); if (on) tell('play'); }, { once: true });
      const sc = SCROLLER((txt.match(/script-src[^;"]*'nonce-([\w+\/=-]+)'/) || [])[1]);
      ifr.srcdoc = /<\/body>/i.test(txt) ? txt.replace(/<\/body>/i, sc + '</body>') : txt + sc;
    } catch (e) { console.warn('страница не загрузилась', e); }
  };
  const glide = (to, ms) => new Promise(res => {
    const my = ++token, from = w, t0 = performance.now();
    const step = now => {
      if (my !== token) return res(false);
      const k = Math.min(1, (now - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
      set(from + (to - from) * e);
      k < 1 ? requestAnimationFrame(step) : res(true);
    };
    requestAnimationFrame(step);
  });
  presets.forEach(b => b.addEventListener('click', () => { touched = true; glide(b.dataset.w === 'max' ? max : +b.dataset.w, 700); }));
  grip.addEventListener('pointerdown', e => {
    touched = true; token++; grip.setPointerCapture(e.pointerId); frame.classList.add('drag');
    const c = stage.getBoundingClientRect(), mid = c.left + c.width / 2, off = e.clientX - (mid + w / 2);   // окно стоит по центру: край уходит на шаг, ширина меняется на два
    const mv = ev => set((ev.clientX - off - mid) * 2);
    const up = () => { frame.classList.remove('drag'); grip.removeEventListener('pointermove', mv); };
    grip.addEventListener('pointermove', mv);
    grip.addEventListener('pointerup', up, { once: true }); grip.addEventListener('pointercancel', up, { once: true });
  });
  grip.addEventListener('keydown', e => {
    const d = { ArrowLeft: -40, ArrowDown: -40, ArrowRight: 40, ArrowUp: 40, Home: -9999, End: 9999 }[e.key];
    if (!d) return; e.preventDefault(); touched = true; token++; set(w + d);
  });
  // страницу можно листать самому: нажать на нее; ушел курсор — снова идет сама
  frame.addEventListener('click', e => { if (slim || e.target === grip || grip.contains(e.target)) return; frame.classList.add('own'); tell('pause'); });
  frame.addEventListener('pointerleave', () => { if (frame.classList.contains('drag')) return; frame.classList.remove('own'); if (on) tell('play'); });
  addEventListener('resize', fit);
  fit();
  new MutationObserver(() => tell(frozen() || !on || frame.classList.contains('own') ? 'pause' : 'play')).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  // первый раз на экране: окно само сужается до телефона и возвращается — один проход
  const tour = async () => {
    await wait(1100); if (touched) return;
    if (slim) {   // на узком экране — по кругу, пока блок на экране и ширину не выбрали сами
      for (const [to, ms, hold] of [[768, 1400, 2600], [1200, 1500, 3600], [MIN, 2000, 3400]]) {
        if (!on || touched || !slim || !(await glide(to, ms))) break;
        await wait(hold);
      }
      seen = false; if (on && !touched && slim) { seen = true; tour(); }
      return;
    }
    if (!(await glide(MIN, 2300)) || touched) return; await wait(2000); if (touched) return;
    if (!(await glide(Math.min(768, max), 1200)) || touched) return; await wait(1300); if (touched) return;
    await glide(max, 1500);
  };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: '600px 0px' }).observe(stage);
  onScreen(stage, v => {
    on = v; tell(v && !frame.classList.contains('own') ? 'play' : 'pause');
    if (v && !seen && !still()) { seen = true; tour(); }
  }, .5);
}

/* ================================================================
   net — закрытый контур простыми словами: интернет выключен,
   четыре кадра сняты без сети; вместо подписей под кадрами —
   значок файла, в который сохранили, и галочка
   ================================================================ */
function netHTML(c){
  const t = L.net;
  return `<section class="rl-ch rl-net wrap">
    ${head(c.label, t.title, c.text)}
    <div class="rl-off">
      <div class="rl-off-bar">
        <button class="rl-sw" type="button" role="switch" aria-checked="true"><i><b></b></i><span>${H.T(t.sw)}</span></button>
        <p class="rl-off-say" aria-live="polite">${H.T(t.off)}</p>
      </div>
      <ul class="rl-off-grid">${t.items.map(([k, f, alt], i) => `<li style="--i:${i}">
        <img src="${IMG('off-' + k + '.webp')}" width="960" height="540" alt="${esc(alt)}" loading="lazy" decoding="async">
        <span class="rl-off-file" aria-hidden="true">${fi(f)}<i class="rl-off-ok"></i></span></li>`).join('')}</ul>
    </div>
  </section>`;
}
function liveNet(box){
  const sw = box.querySelector('.rl-sw'), say = box.querySelector('.rl-off-say'), off = box.querySelector('.rl-off');
  let seen = false;
  const set = on => { sw.setAttribute('aria-checked', on); off.classList.toggle('is-off', !on); say.innerHTML = H.T(on ? L.net.on : L.net.off); };
  sw.addEventListener('click', () => { seen = true; off.classList.add('done'); set(sw.getAttribute('aria-checked') !== 'true'); });
  if (still()) { set(false); off.classList.add('done'); return; }
  // первый раз на экране: интернет сам выключается — и следом появляются четыре кадра, снятые без сети
  onScreen(off, async v => {
    if (!v || seen) return; seen = true;
    await wait(900); if (sw.getAttribute('aria-checked') === 'true') set(false);
    await wait(350); off.classList.add('done');
  }, .45);
}

/* ================================================================
   try — демо: в новой вкладке или прямо здесь
   ================================================================ */
const tryHTML = t => t ? `<section class="rl-ch rl-try wrap">
  <div class="rl-try-say">
    <h2 class="rl-title">${H.T(t.title)}</h2>
    ${H.pick(t.text) ? `<p class="rl-text">${H.T(t.text)}</p>` : ''}
  </div>
  <div class="rl-try-btns">
    <a class="btn btn-accent rl-try-btn" href="${esc(t.link)}" target="_blank" rel="noopener">${H.T(t.btn)}</a>
    <button class="btn rl-run-btn" type="button" aria-expanded="false">${H.T(t.run)}</button>
  </div>
  <div class="rl-run" hidden><div class="rl-run-in"></div></div>
</section>` : '';
function liveTry(box, t){
  if (!box) return;
  const btn = box.querySelector('.rl-run-btn'), run = box.querySelector('.rl-run'), inner = run.querySelector('.rl-run-in');
  // программа открывается в своем обычном размере 1440 × 900 и уменьшается до ширины страницы
  const fit = () => { const k = Math.min(1, run.clientWidth / W); inner.style.transform = `scale(${k})`; run.style.height = HH * k + 'px'; };
  btn.addEventListener('click', () => {
    if (!run.hidden) return;
    run.hidden = false; btn.setAttribute('aria-expanded', 'true'); btn.disabled = true;
    inner.innerHTML = `<iframe src="${esc(t.link)}" title="${esc(t.runTitle)}" width="${W}" height="${HH}" loading="eager"></iframe>`;
    fit(); addEventListener('resize', fit);
    run.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'center' });
  });
}

/* ---------- запуск ---------- */
let cssReady, dataReady;
function loadCSS(base){
  if (!cssReady) cssReady = new Promise(res => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = base + 'office.css?v=' + VERS;
    l.onload = l.onerror = res; document.body.appendChild(l);   // в конец body: стили кейса идут после style.css
  });
  return cssReady;
}
const loadData = () => dataReady || (dataReady = grab('data.json', 'json'));
const reveal = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
}), { rootMargin: '0px 0px -12% 0px' });

export async function mountOffice(mount, p, helpers){
  H = helpers;
  [, D] = await Promise.all([loadCSS(H.base), loadData()]);
  if (!mount.isConnected) return;   // кейс успели закрыть
  const o = p.office;
  // тексты глав — из content.js, к ним — описания картинок и строки программы
  L = { ...TECH };
  ['cert', 'comb', 'tpl', 'html', 'net', 'try'].forEach(k => { L[k] = { ...(TECH[k] || {}), ...(o[k] || {}) }; });
  mount.classList.add('rl');
  mount.innerHTML = certHTML(L.cert) + combHTML() + tplHTML() + htmlHTML(L.html) + netHTML(L.net) + tryHTML(L.try);
  // окно программы — в самом начале, выше задачи и решения
  const body = mount.closest('.case-body');
  const scheme = body && body.querySelector('.scheme-cols');
  (scheme ? scheme.closest('.wrap') : mount).insertAdjacentHTML('beforebegin', heroHTML());
  if (body) body.classList.add('rl-body');
  liveHero((body || mount.parentNode).querySelector('.rl-hero'));
  // «решение» — картинкой: абзац остается в разметке (для чтения с экрана), на его месте — схема
  const solP = scheme && scheme.querySelector('.camp-col:nth-of-type(2) p');
  if (solP) {
    solP.classList.add('rl-sr'); solP.insertAdjacentHTML('afterend', solHTML());
    reveal.observe(solP.nextElementSibling);
    const win = solP.nextElementSibling.querySelector('.rl-sol-win');
    bg(winName()).then(u => { win.style.backgroundImage = `url("${u}")`; });
  }
  const cert = mount.querySelector('.rl-cert-doc');
  if (cert) cert.addEventListener('click', () => H.openViewer([L.cert.src], 0, [cert.querySelector('img')]));
  liveComb(mount.querySelector('.rl-comb'));
  liveTpl(mount.querySelector('.rl-tpl'));
  liveHtml(mount.querySelector('.rl-html'));
  liveNet(mount.querySelector('.rl-net'));
  liveTry(mount.querySelector('.rl-try'), L.try);
  mount.querySelectorAll('.rl-ch').forEach(s => reveal.observe(s));
}
