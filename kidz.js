/* ================================================================
   КЕЙС «VK, ДЕТСКИЕ ЗОНЫ В КИДЗАНИИ. ДВЕ ЛОКАЦИИ» (поле kidz у проекта)
   Собран как выставочный каталог (30.12): рама спокойная, черно-белая,
   с тонкими линиями; цвет — только в фотографиях и рендерах.
   Своего фона у блоков нет — везде фон страницы; заголовки — шрифтом сайта.
   Идея: «сначала показать, потом строить». Главный прием — ОДИН КАДР
   (frame): картинка стоит на месте, а состояние в ней меняется
   («рендер → построено», «фото с площадки → вариант»), новое состояние
   проходит по кадру шторкой слева направо. Варианты собраны поверх
   одного фото, кадры совпадают до пикселя — видно, что именно меняется.
   В начале — две локации рядом, в каждой такой кадр; нажатие ведет к локации.
   Переключатель локаций — две кнопки в верхней полоске кейса («все работы»),
   на одной линии с заголовками глав: закреплен наверху с первого экрана,
   текущая локация — черная кнопка.
   Локация начинается с названия, трех фактов и ленты фото с площадки:
   едет сама, тянется рукой, кадр крупно по нажатию.
   Показываем только настоящий материал: фото, рендеры из Blender,
   картинки из презентаций. Что предложено — показано метками прямо
   на картинке (точка и короткая плашка), а не списками с пояснениями:
   тексты никто не читал (просьба 30.12).
   Главы: pair (фото построенного крупно, рядом тот же кадр на рендере),
   callouts (картинка с метками зон и список рядом: план сверху с площадью,
   общий вид), frame (один кадр, состояния сменяются на месте, у состояния
   свои метки; side — отдельное фото той же зоны с другой точки, стоит рядом
   мелко), menu (книжка Café de Persik листается сама, рядом 3D-рендер),
   sheet (референсы одним рядом), gallery (в конце каждой локации: все рендеры
   и все фото целиком мозаикой — сначала рендеры или варианты, потом фото
   с площадки; просьба 31.12).
   Каждый блок помещается в экран под верхней полоской (--kz-fit); галерея —
   исключение: в ней нет кнопок, ее просто листают.
   Телефон и планшет: в верхней полоске на телефоне от «все работы» остается
   стрелка, кнопки локаций справа; у меток на узкой картинке свое место (md, sm).
   Тексты — в content.js (поле kidz у кейса), оформление — kidz.css, картинки — img/kidzania.
   Прежняя версия кейса (18.11) — в истории git.
   ================================================================ */
let H;   // помощники из app.js: T (типограф), pick, openViewer, base

const VERS = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? Date.now() : Math.floor(Date.now() / 36e5);
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// локальное превью: пока ставят метку комментария или пишут его, comments.js держит у <html> класс kc-hold —
// автосмена ждет, чтобы комментарий попал в то состояние кадра, на которое смотрят. На сайте этого класса нет
const held = () => document.documentElement.classList.contains('kc-hold');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const small = src => src.replace(/\.webp$/, '-s.webp');   // легкая копия 900 px
const onScreen = (el, cb, margin = '0px') =>
  new IntersectionObserver(([e]) => cb(e.isIntersecting), { rootMargin: margin }).observe(el);
// картинка с легкой копией для телефона; full — что открывать крупно
// sizes здесь — не ширина места, а подсказка, какую копию взять: на телефоне всегда легкую (900 px хватает и при тройной
// плотности экрана), на компьютере — полную только там, где картинка крупная. Крупно по нажатию всегда открывается полная
const PHONE = '(max-width:760px) 300px, ';
const pic = (src, sizes, attrs = '') =>
  `<img src="${small(src)}" srcset="${small(src)} 900w, ${src} 2000w" sizes="${PHONE}${sizes}" data-full="${src}" alt="" loading="lazy" draggable="false"${attrs}>`;
const zoom = (root, sel) => {
  const imgs = [...root.querySelectorAll(sel)];
  imgs.forEach((im, i) => (im.closest('button') || im).addEventListener('click', () => H.openViewer(imgs.map(x => x.dataset.full), i, imgs)));
};
// логотип VK: белая плашка, буквы — прорезь (сквозь них виден фон)
const VK = 'M15.684 0H8.316C1.592 0 0 1.592 0 8.316v7.368C0 22.408 1.592 24 8.316 24h7.368C22.408 24 24 22.408 24 15.684V8.316C24 1.592 22.391 0 15.684 0zm3.692 17.123h-1.744c-.66 0-.864-.525-2.05-1.727-1.033-1-1.49-1.135-1.744-1.135-.356 0-.458.102-.458.593v1.575c0 .424-.135.678-1.253.678-1.846 0-3.896-1.118-5.335-3.202C4.624 10.857 4.03 8.57 4.03 8.096c0-.254.102-.491.593-.491h1.744c.44 0 .61.203.78.677.863 2.49 2.303 4.675 2.896 4.675.22 0 .322-.102.322-.66V9.721c-.068-1.186-.695-1.287-.695-1.71 0-.204.17-.407.44-.407h2.744c.373 0 .508.203.508.643v3.473c0 .372.17.508.271.508.22 0 .407-.136.813-.542 1.254-1.406 2.151-3.574 2.151-3.574.119-.254.322-.491.763-.491h1.744c.525 0 .644.27.525.643-.22 1.017-2.354 4.031-2.354 4.031-.186.305-.254.44 0 .78.186.254.796.779 1.203 1.253.745.847 1.32 1.558 1.473 2.05.17.49-.085.744-.576.744z';

// заголовок главы: тонкая линия, слева подпись, справа заголовок и текст; aside — картинки коллажем справа (крупно по нажатию)
const head = ch => `<div class="kz-head${ch.aside ? ' has-aside' : ''}">
  <span class="case-label kz-label">${H.T(ch.label)}</span>
  <h2 class="kz-title">${H.T(ch.title)}</h2>
  ${ch.text ? `<p class="kz-text">${H.T(ch.text)}</p>` : ''}
  ${ch.aside ? `<div class="kz-aside">${ch.aside.map(src =>
    `<button class="kz-aside-pic" aria-label="Увеличить">${pic(src, '20vw')}</button>`).join('')}</div>` : ''}
</div>`;

/* ================================================================
   ОДИН КАДР: состояния сменяются на месте
   ================================================================ */
const ratioNum = r => { const [a, b] = String(r).split('/').map(Number); return b ? a / b : a; };
// метки на картинке: точка и короткая плашка с названием — что именно предложено, видно прямо в кадре.
// x, y — проценты картинки. Плашка стоит справа от точки; side — куда ее увести, чтобы она не закрыла сам предмет:
// 'l' слева, 'b' под точкой, 'bl' под точкой влево, 't' над точкой, 'tl' над точкой влево.
// md и sm: { x, y, side } — свое положение на картинке уже 700 и уже 400 px (планшет и телефон, см. @container в kidz.css):
// плашки там занимают треть кадра и на местах для компьютера закрывают предмет или наезжают друг на друга.
// Перенос строки в названии (\n) — перенос в плашке: ширина плашки равна самой длинной строке
const SIDES = { l: 1, b: 1, bl: 1, t: 1, tl: 1 };
const sideOf = v => SIDES[v] ? v : 'r';
const marksHTML = list => (list || []).map((m, i) => {
  const at = (n, k) => n ? ` data-${k}="${sideOf(n.side !== undefined ? n.side : m.side)}"` : '';
  const xy = (n, k) => n ? `--${k}x:${n.x !== undefined ? n.x : m.x}%;--${k}y:${n.y !== undefined ? n.y : m.y}%;` : '';
  return `<span class="kz-mk" data-side="${sideOf(m.side)}"${at(m.md, 'md')}${at(m.sm, 'sm')} style="--x:${m.x}%;--y:${m.y}%;${xy(m.md, 'm')}${xy(m.sm, 's')}--i:${i}"><i></i><b>${
    String(H.pick(m.name)).split('\n').map(l => `<span>${H.T(l)}</span>`).join('')}</b></span>`;
}).join('');
// состояния кадра стопкой: первое видно сразу, остальные приходят шторкой; метки состояния приходят вместе с ним
const states = (items, sizes, eager, marks) => items.map((it, i) =>
  `<span class="kz-fr-st${i ? '' : ' on'}"><img src="${small(it.img)}" srcset="${small(it.img)} 900w, ${it.img} 2000w" sizes="${PHONE}${sizes}" data-full="${it.img}" alt="${esc(H.pick(it.name))}" loading="${eager ? 'eager' : 'lazy'}" draggable="false">${marksHTML((marks || []).concat(it.marks || []))}</span>`).join('') +
  '<i class="kz-fr-seam" aria-hidden="true"></i>';
// строки-состояния: у текущей бежит полоска таймера
const tabsHTML = (items, cls = '') => `<ol class="kz-tabs${cls}">${items.map((it, i) =>
  `<li><button class="kz-tabx${i ? '' : ' on'}" data-i="${i}" aria-pressed="${!i}"><span>${H.T(it.name)}</span><i></i></button></li>`).join('')}</ol>`;
// marks у кадра — метки, общие для всех состояний; у состояния — свои. small — кадр поменьше: глава целиком в один экран.
// side — отдельное фото той же зоны с другой точки (по кадру с вариантами не совпадает): стоит рядом мелко, под строками
function frameHTML(c){
  const rn = ratioNum(c.ratio), land = rn > 1.15;
  return `<div class="kz-fr${land ? ' land' : ''}${c.small ? ' sm' : ''}" data-fit="fr" data-rv style="--r:${c.ratio};--rn:${rn.toFixed(4)};--n:${c.items.length}">
    <button class="kz-fr-pic" aria-label="Увеличить">${states(c.items, c.small ? '26vw' : land ? '66vw' : '50vw', false, c.marks)}</button>
    <div class="kz-fr-side">
      ${tabsHTML(c.items)}
      ${c.side ? `<figure class="kz-fr-base" style="--sr:${c.side.ratio || '4/5'}"><button class="kz-pic" aria-label="Увеличить">${pic(c.side.img, '20vw')}</button>
        <figcaption class="kz-cap">${H.T(c.side.name)}</figcaption></figure>` : ''}
    </div>
  </div>`;
}
// смена идет сама, пока кадр на экране; нажатие на строку — к состоянию, и дальше ничего само не переключается.
// delay — на сколько позже начать (два кадра рядом на входе меняются по очереди, а не разом)
function liveFrame(root, { viewer = true, delay = 0 } = {}){
  const box = root.querySelector('.kz-fr-pic'), sts = [...box.querySelectorAll('.kz-fr-st')], tabs = [...root.querySelectorAll('.kz-tabx')];
  const MS = 4200, SWEEP = 1250;
  let cur = 0, timer = 0, tidy = 0, wait = 0, on = false, auto = !still(), begun = false, paused = false;
  root.style.setProperty('--ms', MS + 'ms');
  const run = () => { clearTimeout(timer); if (on && auto) timer = setTimeout(step, MS); };
  // после паузы (комментарий на превью) текущее состояние получает полный круг заново
  const step = () => {
    if (held()) { paused = true; timer = setTimeout(step, 300); return; }
    if (paused) { paused = false; show(cur); return; }
    show(cur + 1);
  };
  const show = i => {
    const next = (i + sts.length) % sts.length;
    if (next !== cur) {
      clearTimeout(tidy);
      sts.forEach(st => st.classList.remove('was', 'sweep'));
      sts[cur].classList.replace('on', 'was');
      sts[next].classList.add('on');
      box.classList.remove('run');
      if (!still()) { void box.offsetWidth; sts[next].classList.add('sweep'); box.classList.add('run'); }
      tidy = setTimeout(() => { sts.forEach(st => st.classList.remove('was', 'sweep')); box.classList.remove('run'); }, SWEEP);
      cur = next;
    }
    tabs.forEach((b, k) => {
      b.classList.remove('on'); b.setAttribute('aria-pressed', k === cur);
      if (k === cur) { void b.offsetWidth; b.classList.add('on'); }
    });
    run();
  };
  tabs.forEach((b, i) => b.addEventListener('click', () => { auto = false; clearTimeout(wait); root.classList.remove('auto'); show(i); }));
  onScreen(root, v => {
    on = v;
    clearTimeout(wait);
    if (!v) { clearTimeout(timer); return; }
    box.querySelectorAll('img[loading="lazy"]').forEach(im => { im.loading = 'eager'; });
    if (!auto) return;
    wait = setTimeout(() => { root.classList.add('auto'); show(cur); begun = true; }, begun ? 0 : delay);
  });
  if (viewer) {
    const imgs = sts.map(st => st.querySelector('img'));
    box.addEventListener('click', () => H.openViewer(imgs.map(x => x.dataset.full), cur, imgs));
  }
  if (root.querySelector('.kz-fr-base')) zoom(root, '.kz-fr-base img');
}

/* ================================================================
   ВХОД И НАЧАЛО ЛОКАЦИИ
   ================================================================ */
/* ---------- вход: две локации рядом, в каждой кадр сменяется на месте; нажатие ведет к локации ---------- */
// слева рендер → построено, справа фото с площадки → предложение: идея кейса видна до первого абзаца
function indexHTML(places){
  return `<div class="wrap"><div class="kz-two" data-fit="two">${places.map(pl => `
    <article class="kz-pick" data-rv>
      <button class="kz-fr-pic" data-go="${pl.key}" aria-label="${esc(H.pick(pl.name))}">${states(pl.hero, '50vw', true)}</button>
      ${tabsHTML(pl.hero, ' kz-tabs-row')}
      <button class="kz-pick-go" data-go="${pl.key}"><span class="kz-pick-name">${H.T(pl.name)}</span><span class="kz-pick-text">${H.T(pl.text)}</span><span class="kz-pick-arr" aria-hidden="true">↓</span></button>
    </article>`).join('')}</div></div>`;
}

/* ---------- начало локации: название, три факта, лента фото с площадки (фон — страницы) ---------- */
function hallHTML(pl){
  const it = src => `<figure class="kz-strip-it">${pic(src, '440px')}</figure>`;   // лента невысокая: и на экране двойной плотности хватает легкой копии
  return `<header class="kz-hall" data-fit="hall">
    <div class="wrap">
      <h2 class="kz-hall-name" data-rv>${H.T(pl.name)}</h2>
      <dl class="kz-facts" data-rv>${pl.facts.map(([k, v]) => `<div><dt>${H.T(k)}</dt><dd>${H.T(v)}</dd></div>`).join('')}</dl>
    </div>
    <div class="kz-strip" tabindex="0" role="region" aria-roledescription="лента фото" aria-label="${esc(H.pick(pl.name))}">
      <div class="kz-strip-track">${pl.photos.map(it).join('')}${pl.photos.map(it).join('')}</div>
    </div>
  </header>`;
}
// лента едет сама и по кругу (кадры повторены дважды); наведение останавливает, тянуть — листать, короткое нажатие — кадр крупно
function liveStrip(hall, list){
  const strip = hall.querySelector('.kz-strip'), track = strip.firstElementChild, figs = [...track.children], n = list.length;
  const SPEED = .026;   // px в миллисекунду
  let x = 0, half = 0, on = false, hover = false, drag = null, raf = 0, last = 0, vel = 0, hold = 0;
  const measure = () => { half = figs[n].offsetLeft - figs[0].offsetLeft; };
  const frame = t => {
    raf = 0;
    const dt = Math.min(50, t - last || 16); last = t;
    if (!drag) {
      if (Math.abs(vel) > .02) { x += vel * dt; vel *= .93; }
      else if (!hover && !still() && t > hold) x -= dt * SPEED;
    }
    if (half) { x %= half; if (x > 0) x -= half; }
    track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    if (on) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); } };
  new ResizeObserver(measure).observe(track);
  figs.forEach(f => f.querySelector('img').addEventListener('load', measure));
  onScreen(strip, v => {
    on = v;
    if (v) { figs.forEach(f => { f.querySelector('img').loading = 'eager'; }); measure(); kick(); }
  }, '200px 0px');
  strip.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
  strip.addEventListener('pointerleave', () => { hover = false; });
  strip.addEventListener('pointerdown', e => {
    if (e.button) return;
    drag = { x0: e.clientX, start: x, px: e.clientX, pt: performance.now(), v: 0, moved: 0, target: e.target };
    strip.setPointerCapture(e.pointerId); strip.classList.add('grab'); vel = 0;
  });
  strip.addEventListener('pointermove', e => {
    if (!drag) return;
    const now = performance.now(), dx = e.clientX - drag.px;
    drag.v = dx / Math.max(1, now - drag.pt); drag.px = e.clientX; drag.pt = now;
    drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x0));
    x = drag.start + e.clientX - drag.x0;
  });
  const drop = e => {
    if (!drag) return;
    const d = drag; drag = null; strip.classList.remove('grab');
    hold = performance.now() + 1600;
    if (d.moved < 6 && e.type === 'pointerup') {
      const fig = d.target.closest && d.target.closest('.kz-strip-it'); if (!fig) return;
      const i = figs.indexOf(fig) % n, im = fig.querySelector('img');
      H.openViewer(list, i, list.map((_, k) => k === i ? im : figs[k].querySelector('img')));
    } else vel = clamp(d.v, -3, 3);
  };
  strip.addEventListener('pointerup', drop);
  strip.addEventListener('pointercancel', drop);
  strip.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); x -= e.deltaX; hold = performance.now() + 1600;
  }, { passive: false });
  strip.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); vel = -1.6; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); vel = 1.6; }
  });
}

/* ================================================================
   ГЛАВЫ
   ================================================================ */
/* ---------- фото построенного крупно, рядом — тот же кадр на рендере ---------- */
// у нечетных пар рендер справа, у четных слева; в узкой колонке сверху — название пары, внизу — рендер
function pairHTML(c){
  return `<div class="kz-pairs">${c.items.map((it, i) => `<figure class="kz-pair${i % 2 ? ' flip' : ''}${it.ratio === '4/5' ? ' tall' : ''}" style="--r:${it.ratio || '16/10'}" data-fit="pair" data-rv>
    <div class="kz-pair-big"><button class="kz-pic" aria-label="Увеличить">${pic(it.photo, '58vw')}</button>
      <span class="kz-cap">${H.T(c.built)}</span></div>
    <div class="kz-pair-small"><h3 class="kz-pair-name">${H.T(it.name)}</h3>
      <div><button class="kz-pic"${it.rratio ? ` style="--r:${it.rratio}"` : ''} aria-label="Увеличить">${pic(it.render, '26vw')}</button>
      <span class="kz-cap kz-cap-i">${H.T(c.render)}</span></div></div>
  </figure>`).join('')}</div>`;
}
const livePair = box => zoom(box, '.kz-pic img');

/* ---------- картинка с метками зон и список рядом ---------- */
// plan: рендер сверху без фона, рядом крупная площадь и список зон; иначе — фото, список справа от него.
// Названия зон стоят плашками прямо на картинке; линий-выносок нет — они пересекались (просьба 30.12)
const byX = c => [...c.items].sort((a, b) => a.x - b.x);
function calloutsHTML(c){
  const list = items => `<ul class="kz-call-list">${items.map(z => `<li><h3>${H.T(z.name)}</h3><p>${H.T(z.text)}</p></li>`).join('')}</ul>`;
  if (c.plan) return `<div class="kz-call kz-plan" data-fit="call" data-rv>
    <div class="kz-call-pic" style="aspect-ratio:${c.ratio}">${pic(c.img, '40vw')}${marksHTML(c.items)}${
      c.cap ? `<span class="kz-cap kz-cap-i kz-call-cap">${H.T(c.cap)}</span>` : ''}</div>
    <div class="kz-call-side">
      ${c.area ? `<p class="kz-area"><span class="kz-area-n" data-n="${esc(c.area)}">0</span><span class="kz-area-u">м²</span></p>` : ''}
      ${list(c.items)}
    </div>
  </div>`;
  // фото: зоны в списке идут слева направо, как на снимке
  return `<div class="kz-call kz-photo" data-fit="call" data-rv style="--r:${c.ratio || '3/2'};--rn:${ratioNum(c.ratio || '3/2').toFixed(4)}">
    <div class="kz-call-pic"><button class="kz-pic" aria-label="Увеличить">${pic(c.img, '66vw')}</button>${marksHTML(c.items)}</div>
    <div class="kz-call-side">${list(byX(c))}</div>
  </div>`;
}
function liveCallouts(box, c){
  if (!c.plan) return zoom(box, '.kz-pic img');
  // площадь досчитывается, когда план показался
  const root = box.querySelector('.kz-call'), n = root.querySelector('.kz-area-n');
  if (!n) return;
  const to = parseFloat(n.dataset.n.replace(',', '.'));
  let done = false;
  onScreen(root, v => {
    if (!v || done) return; done = true;
    if (still()) { n.textContent = n.dataset.n; return; }
    const t0 = performance.now();
    const tick = t => {
      const k = clamp((t - t0) / 1600, 0, 1), e = 1 - Math.pow(1 - k, 4);
      n.textContent = (to * e).toFixed(1).replace('.', ',');
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/* ---------- референсы одним рядом: первый шире, по нажатию крупно ---------- */
const sheetHTML = c => `<div class="kz-sheet" data-fit="sheet" data-rv>${c.items.map(src =>
  `<button class="kz-sheet-it" aria-label="Увеличить"><img src="${src}" data-full="${src}" alt="" loading="lazy" draggable="false"></button>`).join('')}</div>`;
const liveSheet = box => zoom(box, '.kz-sheet-it img');

/* ---------- меню Café de Persik: папка в твердой обложке листается сама; рядом 3D-рендер ---------- */
// Меню перерисовано 31.12 как винная карта: синяя матовая обложка, название и рамка — серебряной фольгой, узор — выборочным
// глянцевым лаком (рисунок тон в тон, по нему проезжает блик — градиент kzGloss); внутри светлая бумага, названия блюд прямым,
// «чем подано» — курсивом под ними. Вместо нарисованного кота — виньетка-усы (WHISK). Все размеры — от ширины страницы --pw
// градиент блика — один на кейс: страницы книжки собираются из копий шаблонов
const GLOSS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="kzGloss" x1="-1" y1="0" x2="0" y2=".6">
    <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/>
    <stop offset=".5" stop-color="#fff" stop-opacity=".36"/><stop offset=".58" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    <animate attributeName="x1" values="-1;1.2;1.2" keyTimes="0;.6;1" dur="5.5s" repeatCount="indefinite"/>
    <animate attributeName="x2" values="0;2.2;2.2" keyTimes="0;.6;1" dur="5.5s" repeatCount="indefinite"/>
  </linearGradient></defs></svg>`;
// узор локации (волна из ромбов) на нижней половине обложки, как в макете из презентации
function bookPat(){
  let d = '';
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) {
    const x = k * 34, y = 109 + r * 35;
    d += `M${x} ${y}h14C${x + 18} ${y + 14} ${x + 26} ${y + 28} ${x + 34} ${y + 35}h-14C${x + 13} ${y + 28} ${x + 4} ${y + 14} ${x} ${y}Z`;
  }
  return `<svg class="kz-bk-pat" viewBox="0 0 100 213" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/><path class="kz-gl" d="${d}"/></svg>`;
}
// виньетка: нос и усы — по три волоска в стороны
const WHISK = `<svg class="kz-bk-wh" viewBox="0 0 120 36" aria-hidden="true"><path class="kz-bk-wn" d="M60 23.2l-5.4-7.6c-.6-.8 0-1.9 1-1.9h8.8c1 0 1.6 1.1 1 1.9z"/><path class="kz-bk-wl" d="M47.5 15.4L9 5.5M46.5 18.9H4M47.5 22.4L9 32.3M72.5 15.4L111 5.5M73.5 18.9H116M72.5 22.4L111 32.3"/></svg>`;
// страницы меню: обложка, две внутренние, оборот. Отдается наружу — по этим же страницам собраны текстуры для рендера
export function menuPages(c){
  // последние два слова строки держатся вместе: на узкой странице одно слово не остается на строке одно
  const t = s => H.T(String(s).replace(/ (?=[^ ]*$)/, '\u00A0'));
  const dish = d => Array.isArray(d) ? `<p><b>${t(d[0])}</b><i>${t(d[1])}</i></p>` : `<p><b>${t(d)}</b></p>`;
  const col = list => list.map(([h, items]) => `<section><h4>${esc(h)}</h4>${items.map(dish).join('')}</section>`).join('');
  return {
    front: `<div class="kz-bk-page kz-bk-front">${bookPat()}<i class="kz-bk-fr"></i><span class="kz-bk-vk"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" fill-rule="evenodd" d="${VK}"/></svg></span>
      <div class="kz-bk-ttl"><h3>${esc(c.title).replace(' de ', '<br><em>de</em> ')}</h3><div class="kz-bk-sub"><span>${c.word ? H.T(c.word) : ''}</span>${WHISK}</div></div></div>`,
    col1: `<div class="kz-bk-page kz-bk-col l">${col(c.cols[0])}${WHISK}</div>`,
    col2: `<div class="kz-bk-page kz-bk-col r">${col(c.cols[1])}</div>`,
    back: `<div class="kz-bk-page kz-bk-back">${bookPat()}<i class="kz-bk-fr"></i>${WHISK}</div>`,
  };
}
function menuHTML(c){
  const pages = menuPages(c);
  return `<div class="kz-menu" data-fit="menu" data-rv>
    <div class="kz-book">${GLOSS}
      <div class="kz-book-stage" tabindex="0" role="region" aria-roledescription="меню" aria-label="${esc(c.title)}">
        <div hidden>${Object.entries(pages).map(([k, h]) => `<template data-k="${k}">${h}</template>`).join('')}</div>
      </div>
    </div>
    ${c.render ? `<button class="kz-bk-render" aria-label="Увеличить">${
      pic(c.render, '42vw').replace(/data-full="[^"]*"/, `data-full="${c.renderFull || c.render}"`)}</button>` : ''}
  </div>`;
}
// Прототип листания: меню перелистывается само по кругу, пока оно на экране, без кнопок.
// Широкий экран — настоящая книжка: два листа на корешке посередине, лист переворачивается вокруг корешка
// (обложка → разворот → задняя сторона → разворот → обложка; закрытая книжка сдвигается в центр).
// Узкий экран — по одной странице: страница уходит ребром, следующая выходит с другой стороны
function liveMenu(box, c){
  const stage = box.querySelector('.kz-book-stage');
  const tpl = k => box.querySelector(`template[data-k="${k}"]`).innerHTML;
  const singles = ['front', 'col1', 'col2', 'back'];
  let wide = null, cur = 0, leaves = [], timer = 0, on = false, k = 0;
  // сколько держать каждую страницу: разворот читают дольше
  const PLAN = { wide: [[0, 3000], [1, 5200], [2, 3000], [1, 5200]], narrow: [[0, 2600], [1, 3800], [2, 3800], [3, 2600]] };
  // Две страницы рядом — когда обе встают в полную ширину (2 × 330): тогда мелкий текст меню не мельче 16 px.
  // Уже — страницы по одной. У текста там нижний предел 16 px, поэтому на самых узких телефонах страница растет в высоту;
  // чтобы книжка при листании не прыгала, всем страницам ставится высота самой высокой (--ph).
  // Исключение — невысокое окно на компьютере (уже 868 px по высоте): одна страница в полный размер в экран не встанет,
  // там остается разворот-картинка, уменьшенный под высоту экрана (как и на широком невысоком экране)
  const level = () => {
    stage.style.removeProperty('--ph');
    if (wide !== false) return;
    const probe = document.createElement('div');
    probe.className = 'kz-bk-spread';
    probe.style.cssText = 'position:absolute;left:0;top:0;display:block;visibility:hidden;pointer-events:none';
    probe.innerHTML = singles.map(tpl).join('');
    stage.appendChild(probe);
    const h = Math.max(...[...probe.children].map(x => x.getBoundingClientRect().height));
    probe.remove();
    stage.style.setProperty('--ph', Math.ceil(h) + 'px');
  };
  let lastW = 0;
  const layout = () => {
    const w = stage.clientWidth >= 674 || (stage.clientWidth >= 500 && innerHeight < 868);
    if (stage.clientWidth !== lastW) { lastW = stage.clientWidth; if (w === wide) level(); }
    if (w === wide) return;
    wide = w; cur = 0; k = 0; fresh = true;
    stage.querySelectorAll('.kz-bk3d, .kz-bk-spread').forEach(x => x.remove());
    level();
    if (w) {
      stage.insertAdjacentHTML('beforeend', `<div class="kz-bk3d">
        <div class="kz-bk-leaf"><div class="kz-bk-face">${tpl('front')}</div><div class="kz-bk-face kz-bk-rev">${tpl('col1')}</div></div>
        <div class="kz-bk-leaf"><div class="kz-bk-face">${tpl('col2')}</div><div class="kz-bk-face kz-bk-rev">${tpl('back')}</div></div>
      </div>`);
      leaves = [...stage.querySelectorAll('.kz-bk-leaf')];
      book(0, true);
    } else stage.insertAdjacentHTML('beforeend', `<div class="kz-bk-spread">${tpl(singles[0])}</div>`);
    run();
  };
  // листы слева от корешка — перевернутые; переворачиваемый лист лежит поверх остальных
  const book = (to, instant) => {
    const bk = stage.querySelector('.kz-bk3d');
    bk.classList.toggle('instant', !!instant);
    bk.dataset.step = to;
    leaves.forEach((l, i) => {
      const turned = i < to;
      if (l.classList.contains('turned') !== turned) l.style.zIndex = 5;
      l.classList.toggle('turned', turned);
    });
    setTimeout(() => leaves.forEach((l, i) => { l.style.zIndex = i < to ? i + 1 : leaves.length - i; }), instant ? 0 : 1200);
    if (instant) requestAnimationFrame(() => bk.classList.remove('instant'));
    cur = to;
  };
  const page = to => {
    const dir = to > cur || (cur === 3 && to === 0) ? 1 : -1, old = stage.querySelector('.kz-bk-spread');
    old.classList.add(dir > 0 ? 'out-l' : 'out-r');
    setTimeout(() => {
      old.remove();
      stage.insertAdjacentHTML('beforeend', `<div class="kz-bk-spread">${tpl(singles[to])}</div>`);
      const nw = stage.querySelector('.kz-bk-spread');
      nw.classList.add(dir > 0 ? 'in-r' : 'in-l'); nw.getBoundingClientRect(); nw.classList.remove('in-r', 'in-l');
    }, 300);
    cur = to;
  };
  // первый раз обложка открывается почти сразу — иначе меню успевают пролистать, не заметив, что оно живое
  let fresh = true;
  const run = () => {
    clearTimeout(timer);
    if (!on) return;
    const plan = PLAN[wide ? 'wide' : 'narrow'];
    timer = setTimeout(() => {
      if (held()) return run();   // комментарий на превью: страница меню ждет
      k = (k + 1) % plan.length;
      const to = plan[k][0];
      if (wide) book(to); else page(to);
      run();
    }, fresh && k === 0 ? 900 : plan[k][1]);
    fresh = false;
  };
  zoom(box, '.kz-bk-render img');
  layout();
  addEventListener('resize', layout);
  document.fonts?.ready.then(level);   // со своим шрифтом строки другой длины — высоту страниц меряем заново
  // без анимаций — сразу разворот, и ничего не листается
  if (still()) { if (wide) book(1, true); else { stage.querySelector('.kz-bk-spread').remove(); stage.insertAdjacentHTML('beforeend', `<div class="kz-bk-spread">${tpl('col1')}</div>`); } return; }
  // листает, когда меню видно хотя бы на треть
  new IntersectionObserver(([e]) => { on = e.isIntersecting; run(); }, { threshold: .3 }).observe(stage);
}

/* ---------- галерея в конце локации: все рендеры и все фото целиком ---------- */
// Мозаика из рядов: картинки не обрезаны, в ряду у всех одна высота, ряд занимает всю ширину блока. Сначала рендеры
// (у Дома блогеров — варианты), потом фото с площадки, у каждой группы свое название. Нажатие — крупно: листается подряд
// через всю галерею, внизу подпись, что это — рендер, вариант или фото. Картинка в данных — [файл, пропорции, своя подпись]
function galleryHTML(c){
  return `<div class="kz-gal">${c.groups.map(g => `<section class="kz-gal-group" data-rv>
    <h3 class="kz-gal-name">${H.T(g.name)}</h3>
    <div class="kz-gal-rows">${g.items.map(([src, r], i) =>
      `<button class="kz-gal-it" style="--r:${r};--rn:${ratioNum(r).toFixed(4)};--i:${Math.min(i, 11)}" data-rn="${ratioNum(r).toFixed(4)}" aria-label="Увеличить">${pic(src, '300px')}</button>`).join('')}</div>
  </section>`).join('')}</div>`;
}
// Какие картинки в каком ряду: высота каждого ряда должна быть как можно ближе к желаемой (T); ряд ниже желаемого хуже, чем выше —
// мелкие картинки смотреть труднее. При равных раскладках крупный ряд идет первым
function galleryRows(rs, W, gap, T){
  const n = rs.length, pre = [0];
  rs.forEach(r => pre.push(pre[pre.length - 1] + r));
  const cost = (i, j, a) => {
    const sum = pre[j] - pre[i], d = Math.log((W - gap * (j - i - 1)) / sum / T);
    return d * d * (d < 0 ? 1.6 : 1) + 1e-4 * sum / a;
  };
  const best = [], cut = [];
  for (let a = 0; a <= n; a++) { best.push(Array(n + 1).fill(Infinity)); cut.push(Array(n + 1).fill(0)); }
  best[0][0] = 0;
  for (let a = 1; a <= n; a++) for (let j = a; j <= n; j++) for (let i = a - 1; i < j; i++) {
    if (best[a - 1][i] === Infinity) continue;
    const v = best[a - 1][i] + cost(i, j, a);
    if (v < best[a][j]) { best[a][j] = v; cut[a][j] = i; }
  }
  let k = 1;
  for (let a = 2; a <= n; a++) if (best[a][n] < best[k][n]) k = a;
  const rows = [];
  for (let a = k, j = n; a > 0; a--) { const i = cut[a][j]; rows.unshift([i, j]); j = i; }
  return rows;
}
function liveGallery(box, c){
  const root = box.querySelector('.kz-gal');
  const groups = [...root.querySelectorAll('.kz-gal-rows')].map(el => ({ el, its: [...el.querySelectorAll('.kz-gal-it')], key: '' }));
  const imgs = [...root.querySelectorAll('.kz-gal-it img')];
  const caps = c.groups.flatMap(g => g.items.map(it => it[2] || g.cap || ''));
  imgs.forEach((im, i) => im.parentNode.addEventListener('click', () => H.openViewer(imgs.map(x => x.dataset.full), i, imgs, caps)));
  // желаемая высота ряда: на компьютере в ряду три-четыре картинки, на планшете две-три,
  // на телефоне горизонтальные стоят парой, вертикальные — по три (галерея — обзор, крупно — по нажатию)
  const want = W => W < 520 ? W * .36 : W < 900 ? W * .28 : clamp(W * .205, 200, 270);
  const lay = () => {
    const W = root.clientWidth; if (!W) return;
    const gap = parseFloat(getComputedStyle(groups[0].el).rowGap) || 8;
    groups.forEach(g => {
      const rows = galleryRows(g.its.map(b => +b.dataset.rn), W, gap, want(W)), key = rows.join('|');
      if (key !== g.key) {
        g.key = key;
        const frag = document.createDocumentFragment();
        rows.forEach(([i, j]) => { const row = document.createElement('div'); row.className = 'kz-gal-row'; g.its.slice(i, j).forEach(b => row.appendChild(b)); frag.appendChild(row); });
        g.el.replaceChildren(frag);
      }
      // какую копию брать: легкой (900 px) хватает почти всем; полная — только самым крупным картинкам на компьютере
      g.its.forEach(b => { b.firstElementChild.sizes = PHONE + Math.max(120, Math.round(b.offsetWidth / 1.2)) + 'px'; });
    });
  };
  lay();
  new ResizeObserver(lay).observe(root);
}

/* ================================================================
   ДВОЕ РЯДОМ: два варианта одного и того же стоят по краям, заголовок и текст главы — между ними
   ================================================================ */
// Форма поваров. Комментарии Даши 31.12: «не нравятся переключатели… поставить просто двух детей слева и справа… а посередине
// текст, объясняющий, в чем дело»; потом — «отодвинь девочку влево, а то она слишком близко к тексту… здесь вообще не нужен
// серый фон… девочек приподнять вверх и поставить между ними общий текст… мягкую маску внизу». Поэтому у главы нет отдельной
// шапки: блок сам ставит шапку (подпись, заголовок) и текст главы между фигурами. Оба варианта видны сразу, ничего не
// переключается и не движется. Картинки — вырезки с прозрачным фоном (img), стоят прямо на странице, низ тает маской (CSS);
// full — та же фигура на фоне студии, для просмотра крупно. Метки — в процентах картинки. cut — сколько процентов высоты
// картинки видно на телефоне (там столбиком: шапка, первая картинка, текст, вторая — и первую можно показать короче).
const duoHTML = (c, ch) => {
  const fig = (it, i) => `<div class="kz-duo-fig kz-duo-${i ? 'b' : 'a'}"${it.cut ? ` style="--cut:${it.cut}"` : ''} data-rv><div class="kz-duo-in">
    <button class="kz-duo-pic" aria-label="Увеличить">${pic(it.img, '40vw').replace(/data-full="[^"]*"/, `data-full="${it.full || it.img}"`).replace('alt=""', `alt="${esc(H.pick(it.alt || ''))}"`)}</button>${marksHTML(it.marks)}</div></div>`;
  // порядок в разметке — как читается: шапка, первый вариант, текст, второй вариант (на телефоне они так и стоят столбиком)
  return `<div class="kz-duo" data-fit="duo" style="--r:${c.ratio};--rn:${ratioNum(c.ratio).toFixed(4)}">
  ${head({ label: ch.label, title: ch.title })}${fig(c.items[0], 0)}<p class="kz-text kz-duo-text" data-rv>${H.T(ch.text)}</p>${fig(c.items[1], 1)}</div>`;
};
const liveDuo = box => zoom(box, '.kz-duo-pic img');

// порядок здесь — порядок блоков внутри главы
const KINDS = {
  duo:      [duoHTML, liveDuo],
  pair:     [pairHTML, livePair],
  callouts: [calloutsHTML, liveCallouts],
  frame:    [frameHTML, box => liveFrame(box.querySelector('.kz-fr'))],
  menu:     [menuHTML, liveMenu],
  sheet:    [sheetHTML, liveSheet],
  gallery:  [galleryHTML, liveGallery],
};

/* ================================================================
   НАВИГАЦИЯ: переключатель локаций в верхней полоске кейса
   ================================================================ */
// Две кнопки стоят в самой полоске «все работы», на одной линии с заголовками глав: закреплены наверху с первого экрана кейса — видно, что страница
// из двух частей и что кнопки переключают между ними (строка-меню под полоской читалась плохо — просьба 30.12).
// Текущая локация — черная кнопка. Полоска общая для всех кейсов, поэтому кнопки убираются, как только кейс закрыли или сменили
const navHTML = places => places.map(pl => `<button class="kz-tab" data-go="${pl.key}">${H.T(pl.name)}</button>`).join('');
function placeHTML(pl){
  const chs = pl.chapters.map(ch => {
    const ks = Object.keys(KINDS).filter(x => ch[x]);
    // у главы duo шапка стоит внутри самого блока, между фигурами
    return `<section class="kz-ch" data-kind="${ks[0] || ''}">${ch.duo ? '' : `<div class="wrap">${head(ch)}</div>`}${ks.map(k => {
      return `<div class="wrap"><div class="kz-viz kz-viz-${k}">${KINDS[k][0](ch[k], ch)}</div></div>`;
    }).join('')}</section>`;
  }).join('');
  return `<div class="kz-place kz-place-${pl.key}" data-place="${pl.key}">
    ${hallHTML(pl)}
    ${chs}
  </div>`;
}
function liveNav(mount, sc, list){
  const bar = sc.querySelector ? sc.querySelector('.case-bar') : null;   // полоски нет — меню липнет к верху самого кейса
  const nav = document.createElement('nav');
  nav.className = 'kz-nav' + (bar ? '' : ' in-page'); nav.setAttribute('aria-label', 'Локации'); nav.innerHTML = navHTML(list);
  if (bar) {
    bar.querySelectorAll('.kz-nav').forEach(n => n.remove());
    (bar.querySelector('.wrap') || bar).appendChild(nav);
    bar.classList.add('kz-has-nav');   // на телефоне у «все работы» остается одна стрелка — иначе кнопки локаций не помещаются
    const gone = new MutationObserver(() => { if (!mount.isConnected) { nav.remove(); bar.classList.remove('kz-has-nav'); gone.disconnect(); } });
    gone.observe(sc, { childList: true, subtree: true });
  } else mount.prepend(nav);
  const tabs = [...nav.querySelectorAll('.kz-tab')], places = [...mount.querySelectorAll('.kz-place')];
  const edge = () => (bar || nav).getBoundingClientRect().bottom;   // нижний край закрепленной полоски
  // начало локации встает под полоской с небольшим отступом
  const go = key => {
    const pl = mount.querySelector(`.kz-place[data-place="${key}"]`); if (!pl) return;
    sc.scrollTo({ top: sc.scrollTop + pl.getBoundingClientRect().top - edge() - 28, behavior: still() ? 'auto' : 'smooth' });
  };
  [mount, nav].forEach(el => el.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); }));
  return () => {
    const line = edge() + 60;
    places.forEach((pl, i) => {
      const r = pl.getBoundingClientRect(), on = r.top <= line && r.bottom > line;
      tabs[i].classList.toggle('on', on);
      if (on) tabs[i].setAttribute('aria-current', 'true'); else tabs[i].removeAttribute('aria-current');
    });
  };
}

/* ---------- запуск ---------- */
let cssReady;
function loadCSS(base){
  if (!cssReady) cssReady = new Promise(res => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = base + 'kidz.css?v=' + VERS;
    l.onload = l.onerror = res; document.body.appendChild(l);   // в конец body: стили кейса идут после style.css
  });
  return cssReady;
}

export async function mountKidz(mount, p, helpers){
  H = helpers;
  await loadCSS(H.base);
  if (!mount.isConnected) return;   // кейс успели закрыть
  const K = p.kidz, places = K.places;
  mount.innerHTML = `
    <section class="kz-ch kz-intro"><div class="wrap">${head(K.intro)}</div>${indexHTML(places)}</section>
    <div class="kz-places">${places.map(placeHTML).join('')}</div>`;
  // появление: блок проявляется, когда доходит до экрана
  const reveal = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px' });
  mount.querySelectorAll('[data-rv], .kz-head').forEach(el => reveal.observe(el));
  // кадры на входе меняются по очереди: сначала левый, за ним правый
  mount.querySelectorAll('.kz-pick').forEach((el, i) => liveFrame(el, { viewer: false, delay: i * 1500 }));
  places.forEach(pl => {
    const root = mount.querySelector(`.kz-place[data-place="${pl.key}"]`), sec = [...root.querySelectorAll('.kz-ch')];
    liveStrip(root.querySelector('.kz-hall'), pl.photos);
    pl.chapters.forEach((ch, i) => {
      Object.keys(KINDS).forEach(k => { if (ch[k]) KINDS[k][1](sec[i].querySelector('.kz-viz-' + k), ch[k]); });
      if (ch.aside) zoom(sec[i], '.kz-aside img');
    });
  });
  // одна подписка на прокрутку: какая локация сейчас на экране
  const sc = mount.closest('.case') || document.scrollingElement;
  const nav = liveNav(mount, sc, places);
  let raf = 0;
  const upd = () => { raf = 0; nav(); };
  const req = () => { if (!raf) raf = requestAnimationFrame(upd); };
  sc.addEventListener('scroll', req, { passive: true });
  addEventListener('resize', req);
  upd();
}
