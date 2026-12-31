/* ================================================================
   КЕЙС «ФОТОСТИЛЬ ДЛЯ ЯНДЕКС ДОСТАВКИ» (поле delivery у проекта)

   Кейс собран обычными блоками галереи (проблема, задача, аудитория,
   правила, машины, ESG, процесс, ретушь, лицо коробки). Этот модуль
   добавляет к ним три живые вещи:
   1. Шапка — обложка отъезжает зумом в стену кадров. На компьютере и
      планшете стена 11 × 7 (36 мелких кадров из сетки превью и 9 крупных),
      на телефоне 5 × 7 (10 мелких и 5 крупных). Крупные открываются по нажатию.
   2. { yd: 'way' } в gallery — этапы процесса линией маршрута, как в
      приложении доставки: черная коробка-маскот едет от этапа к этапу,
      за ней линия чернеет, в конце — «доставлен». Идет сама, без кнопок.
      Тексты этапов — delivery.way.
   3. { yd: 'boxes' } — четыре коробки с эмоциями: нарисованы кодом
      (куб на CSS-преобразованиях, лицо — SVG), фона нет.

   Легкость: мелкие кадры стены — одна картинка-сетка (tiles.webp); у картинок
   блоков, которые в ячейке заметно меньше своего размера, есть копии -s (SLIM):
   телефон берет их, компьютер и планшет — по ширине ячейки, крупно по нажатию
   открывается полная. Картинки — img/yandex
   (стена — img/yandex/wall), собирает исходники/delivery-assets.py.
   Тексты — content.js, оформление — delivery.css.
   ================================================================ */
let H;   // помощники из app.js: T (типограф), pick, openViewer, base

const VERS = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? Date.now() : Math.floor(Date.now() / 36e5);

let cssReady;
function loadCSS(base){
  if (!cssReady) cssReady = new Promise(res => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = base + 'delivery.css?v=' + VERS;
    l.onload = l.onerror = res; document.body.appendChild(l);   // в конец body: стили кейса идут после style.css
  });
  return cssReady;
}

const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const PHONE = matchMedia('(max-width:700px)');
const NARROW = matchMedia('(max-width:900px)');   // линия этапов идет сверху вниз
// пока на превью ставят комментарий, автосмена ждет
const held = () => document.documentElement.classList.contains('kc-hold');

/* ---------- шапка: обложка отъезжает в стену кадров ---------- */
// обложка 3 × 3 ровно по центру, крупные кадры 2 × 2: [файл, колонка, ряд]
const WALL = {
  wide:  { cols: 11, rows: 7, main: [5, 3], small: 36, sheet: ['tiles', 6, 6], cover: 'cover-xl',
           big: [['box_man', 1, 1], ['esg3', 5, 1], ['truck_low', 10, 1], ['fam_ret', 2, 3], ['box_cat', 9, 3], ['truck_side', 1, 5], ['esg1', 10, 5], ['truck_run', 7, 6]] },
  phone: { cols: 5, rows: 7, main: [2, 3], small: 10, sheet: ['tiles-s', 5, 2], cover: 'cover',
           big: [['box_man', 1, 1], ['truck_low', 4, 1], ['fam_ret', 1, 6], ['box_cat', 4, 6]] },
};

function mountWall(hero){
  const dir = H.base + 'img/yandex/';
  hero.classList.add('yd-hero');
  let played = false;
  function build(){
    const L = PHONE.matches ? WALL.phone : WALL.wide, [sheet, sw, sh] = L.sheet;
    hero.style.aspectRatio = `${L.cols * 3} / ${L.rows * 2}`;
    hero.querySelectorAll('img, video, .yd-wall').forEach(el => el.remove());
    hero.insertAdjacentHTML('beforeend', `<div class="yd-wall" style="--cols:${L.cols};--rows:${L.rows};--S:${(L.cols / 3).toFixed(4)};--k:${(3 / L.cols).toFixed(4)};--sw:${sw};--sh:${sh}">
      <div class="yd-grid">
        <button class="yd-tile yd-big yd-main" style="--c:${L.main[0]};--r:${L.main[1]}" data-full="${dir}cover.webp" aria-label="Увеличить"><img src="${dir}wall/cover.webp" alt=""></button>
        ${L.big.map(([n, c, r]) => `<button class="yd-tile yd-big" style="--c:${c};--r:${r}" data-full="${dir}${n}.webp" aria-label="Увеличить"><img src="${dir}wall/b-${n}.webp" alt=""></button>`).join('')}
        ${Array.from({ length: L.small }, (_, i) => `<span class="yd-tile" style="--sx:${i % sw};--sy:${Math.floor(i / sw)}"><img class="yd-sp" src="${dir}wall/${sheet}.webp" alt=""></span>`).join('')}
      </div>
      ${played || still() ? '' : `<div class="yd-cover" aria-hidden="true"><img src="${dir}wall/${L.cover}.webp" alt=""></div>`}
    </div>`);
    const wall = hero.querySelector('.yd-wall'), cover = hero.querySelector('.yd-cover');
    // крупные кадры открываются крупно, листаются стрелками
    const bigs = [...wall.querySelectorAll('.yd-big')];
    wall.addEventListener('click', e => {
      const b = e.target.closest('.yd-big');
      if (!b || !wall.classList.contains('done')) return;
      H.openViewer(bigs.map(x => x.dataset.full), bigs.indexOf(b), bigs.map(x => x.querySelector('img')));
    });
    if (!cover) { wall.classList.add('in', 'done'); return; }
    // отъезд запускается, когда шапка на экране и кадры стены загрузились (или через 4 с);
    // обложка-слой едет вместе со своей ячейкой и в конце тает
    const imgs = [...wall.querySelectorAll('img')];
    const loaded = Promise.race([
      Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); }))),
      new Promise(r => setTimeout(r, 4000)),
    ]);
    let timer = 0;
    const io = new IntersectionObserver(es => es.forEach(e => {
      clearTimeout(timer);
      if (!e.isIntersecting) return;
      loaded.then(() => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          io.disconnect();
          if (!wall.isConnected) return;
          played = true;
          wall.classList.add('in');
          setTimeout(() => { wall.classList.add('done'); setTimeout(() => cover.remove(), 500); }, 2500);
        }, 900);
      });
    }), { threshold: 0.35 });
    io.observe(wall);
  }
  build();
  // повернули телефон или сузили окно — стена пересобирается под новую сетку, уже без отъезда
  PHONE.addEventListener('change', () => { if (hero.isConnected) { played = true; build(); } });
}

/* ---------- процесс: этапы линией маршрута, по линии едет коробка ---------- */
// коробка-маскот Доставки: две стрелки и улыбка
const BOX = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="currentColor"/><g fill="none" stroke="var(--bg)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 17v-6.4M8.3 13.3 11 10.6l2.7 2.7M21 17v-6.4M18.3 13.3 21 10.6l2.7 2.7"/><path d="M9 21.4c4 3.2 10 3.2 14 0"/></g></svg>';
const STAY = 1500, RIDE = 900, ARRIVED = 2400, FADE = 320;   // стоянка на этапе, переезд, стоянка в конце, растворение перед новым кругом, мс
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

function mountWay(root, w){
  root.innerHTML = `${w.tool ? `<span class="yst-tag yst-tool">${H.T(w.tool)}</span>` : ''}
    <div class="yd-way" style="--n:${w.items.length}">
      <div class="yd-line"><i></i></div>
      <span class="yd-box">${BOX}</span>
      <ol class="yd-stops">${w.items.map(s => `<li class="yd-stop"><b>${H.T(s.title)}</b><p>${H.T(s.text)}</p></li>`).join('')}<li class="yd-stop yd-done"><b>${H.T(w.done)}</b></li></ol>
    </div>`;
  const way = root.querySelector('.yd-way'), box = root.querySelector('.yd-box');
  const stops = [...root.querySelectorAll('.yd-stop')], N = stops.length;   // последняя точка — «доставлен»
  // где стоят точки: на компьютере — вдоль линии сверху, на планшете и телефоне линия идет сверху вниз слева
  let pos = [], len = 0, vert = false;
  function measure(){
    vert = NARROW.matches;
    len = vert ? way.offsetHeight : way.offsetWidth;
    pos = stops.map((st, i) => vert ? st.offsetTop + 13 : i === N - 1 ? len - 5 : st.offsetLeft + 5);
  }
  // i — точка, где коробка стоит или откуда выехала; ph: 0 стоит, 1 едет к следующей, 2 тает перед новым кругом
  let i = 0, ph = 0, e = 0, raf = 0, last = 0, visible = false;
  function place(at, alpha){
    const edge = vert ? 14 : 16;
    way.style.setProperty('--at', at.toFixed(1) + 'px');
    way.style.setProperty('--bx', Math.max(edge, Math.min(len - edge, at)).toFixed(1) + 'px');
    box.style.opacity = alpha;
  }
  const mark = () => stops.forEach((st, k) => { st.classList.toggle('past', k < i); st.classList.toggle('on', k === i && ph !== 1); });
  function frame(t){
    if (!root.isConnected) return;   // кейс закрыли — линия останавливается
    raf = requestAnimationFrame(frame);
    const dt = Math.min(64, t - last); last = t;
    if (!held()) e += dt;
    if (ph === 0) {
      place(pos[i], 1);
      if (e >= (i === N - 1 ? ARRIVED : STAY)) { e = 0; ph = i === N - 1 ? 2 : 1; mark(); }
    } else if (ph === 1) {
      const k = Math.min(1, e / RIDE);
      place(pos[i] + (pos[i + 1] - pos[i]) * ease(k), 1);
      if (k >= 1) { i++; e = 0; ph = 0; mark(); box.classList.toggle('yd-hop', i === N - 1); }
    } else {
      // круг пройден: коробка тает, линия пустеет, коробка появляется в начале
      const k = Math.min(1, e / FADE);
      if (k < 1) place(pos[i], 1 - k);
      else { i = 0; e = 0; ph = 0; box.classList.remove('yd-hop'); mark(); place(pos[0], 1); }
    }
  }
  measure();
  if (still()) { i = N - 1; mark(); place(pos[i], 1); }   // без движения: путь пройден, коробка в конце
  else { mark(); place(pos[0], 1); }
  new ResizeObserver(() => { measure(); place(ph === 1 ? pos[i] + (pos[i + 1] - pos[i]) * ease(Math.min(1, e / RIDE)) : pos[i], box.style.opacity || 1); }).observe(way);
  // едет только на экране
  new IntersectionObserver(es => es.forEach(en => {
    visible = en.isIntersecting;
    cancelAnimationFrame(raf);
    if (visible && !still()) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }), { threshold: 0.3 }).observe(way);
}

/* ---------- лицо коробки: четыре коробки с эмоциями ---------- */
// Нарисованы кодом по роликам-скетчам Даши (исходники/delivery/src/box-N.mp4): та же коробка, те же стрелки-глаза
// и улыбка, цвета сняты с роликов. Объем — настоящий куб на CSS-преобразованиях, фона нет.
// Пропорции лица — с кадра ролика, в долях передней грани (100 × 100).
const FACE = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <path class="yd-eye yd-el" d="M34.9 21.7 46.5 44.2H41.2V63.2H28.6V44.2H23.3Z"/>
  <path class="yd-eye yd-er" d="M66.3 21.7 77.9 44.2H72.6V63.2H60V44.2H54.7Z"/>
  <path class="yd-smile" d="M22 68Q50.5 80.2 79 68V75.3Q50.5 85.5 22 75.3Z"/>
  <ellipse class="yd-o" cx="50.5" cy="74" rx="4.6" ry="6.6"/>
  <g class="yd-laugh"><path class="yd-lw" d="M21 66H80Q80 91 50.5 91Q21 91 21 66Z"/><path class="yd-ld" d="M25.5 70H75.5Q74.5 87 50.5 87Q26.5 87 25.5 70Z"/><path class="yd-lt" d="M38.5 85.6Q50.5 78.5 62.5 85.6Q50.5 88.4 38.5 85.6Z"/></g>
</svg>`;
const MOODS = ['wow', 'wink', 'laugh', 'glad'];   // удивилась, подмигнула, смеется, радуется (распахивает клапаны) — как в роликах-скетчах

function mountBoxes(root, b){
  root.innerHTML = `${b.caption ? `<p class="camp-cap">${H.T(b.caption)}</p>` : ''}<div class="yd-boxes" aria-hidden="true">${MOODS.map(m =>
    `<div class="yd-bx" data-mood="${m}"><div class="yd-sc"><div class="yd-hopper"><div class="yd-cube"><i class="yd-t"></i><i class="yd-k"></i><i class="yd-fl"></i><i class="yd-fr"></i><i class="yd-l"></i><i class="yd-r"></i><i class="yd-f">${FACE}</i></div></div></div></div>`).join('')}</div>`;
  const boxes = root.querySelector('.yd-boxes');
  // живут только на экране
  new IntersectionObserver(es => es.forEach(en => boxes.classList.toggle('go', en.isIntersecting)), { rootMargin: '100px 0px' }).observe(boxes);
}

/* ---------- легкие копии картинок ---------- */
// Картинки блоков галереи app.js ставит в полном размере. Там, где ячейка заметно уже картинки, есть копия -s:
// на телефоне берется она, на остальных экранах браузер выбирает сам по ширине ячейки (sizes).
// Крупно по нажатию открывается всегда полная. [ширина копии -s, ширина полной] — как в исходники/delivery-assets.py
const SLIM = {
  box_man: [900, 1600], box_cat: [900, 1600], cover: [900, 1600], truck_run: [900, 1600], truck_low: [900, 1600], truck_side: [900, 1600],
  esg1: [900, 1248], esg2: [900, 1248], esg3: [900, 1248], esg4: [900, 1248], grid: [1400, 2400],
  ret_base: [680, 832], ret_up: [680, 1067], ret_krea: [680, 1046], ret_final: [680, 1046],
  'ret-eyes-a': [900, 1244], 'ret-eyes-b': [900, 1244], 'fam-box-b': [520, 860], 'phone-b': [560, 896],
};
function slim(body){
  // ленивые картинки рядом с экраном браузер уже начал качать в полном размере — их не трогаем, чтобы не качать дважды.
  // «Рядом» — как у Chrome: 1250 px ниже экрана на быстрой связи, 2500 px на медленной; плюс запас
  const net = navigator.connection && navigator.connection.effectiveType;
  const near = innerHeight + (net && net !== '4g' ? 2500 : 1250) + 250;
  body.querySelectorAll('img').forEach(img => {
    const m = /\/img\/yandex\/([\w-]+)\.webp$/.exec(img.src), w = m && SLIM[m[1]];
    if (!w || img.complete || img.srcset) return;
    const box = img.getBoundingClientRect();
    if (box.top < near) return;
    const small = img.src.replace(/\.webp$/, '-s.webp');
    if (PHONE.matches) img.srcset = small;
    // ширина с запасом 10%: копия, которой не хватает считаных пикселей до ячейки, на глаз не отличается
    else { img.sizes = Math.round((box.width || 600) * .9) + 'px'; img.srcset = `${small} ${w[0]}w, ${img.src} ${w[1]}w`; }
  });
  // крупно — полная картинка, а не копия, выбранная для ячейки (app.js открыл бы текущую)
  body.addEventListener('click', e => {
    const b = e.target.closest('button.camp-shot');
    if (!b) return;
    e.stopPropagation();
    const all = [...body.querySelectorAll('button.camp-shot img')];
    H.openViewer(all.map(i => i.src), all.indexOf(b.querySelector('img')), all);
  }, true);
}

export async function mountDelivery(mount, p, helpers){
  H = helpers;
  const body = mount.closest('.case-body');
  if (body) slim(body);   // сразу, до загрузки стилей: пока ленивые картинки ниже по странице не начали грузиться
  await loadCSS(H.base);
  if (!mount.isConnected) return;   // кейс успели закрыть
  const scope = (body || mount).parentElement || document;
  mount.appendChild(document.createElement('i'));   // первый ребенок — для плашки загрузки это «глава готова»
  mount.remove();   // сам кейс живет в шапке и в блоках галереи
  const d = p.delivery;
  const hero = scope.querySelector('.case-hero');
  if (hero) mountWall(hero);
  scope.querySelectorAll('.yd-ch').forEach(ch => {
    if (ch.dataset.yd === 'way' && d.way) mountWay(ch, d.way);
    if (ch.dataset.yd === 'boxes' && d.boxes) mountBoxes(ch, d.boxes);
  });
}
