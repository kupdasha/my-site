/* ================================================================
   КЕЙС «ФОТОСТИЛЬ ДЛЯ ЯНДЕКС ДОСТАВКИ» (поле delivery у проекта)

   Две живые вещи в спокойном макете:
   1. Шапка — обложка отъезжает зумом в стену кадров. На компьютере и
      планшете стена 11 × 7 (36 мелких кадров из сетки превью и 9 крупных),
      на телефоне 5 × 7 (10 мелких и 5 крупных). Крупные открываются по нажатию.
   2. «Путь кадра» ({ yd: 'route' } в gallery) — этапы работы линией
      маршрута, как в приложении доставки: коробка едет от этапа к этапу,
      рядом — настоящий материал этапа. Идет сам, пока не тронули:
      нажатие на этап останавливает маршрут, на строку списка — и смену кадров.
        gen    — один промт, разные сюжеты: кадры сменяются, начало промта печатается;
        angle  — тот же герой в новых ракурсах;
        format — один кадр в окнах трех форматов; чего не хватает — штриховка «дорисовка»;
        up     — шторка «база / апскейл» на одном фрагменте;
        ret    — шторка «исходник / ретушь» по деталям.
      Шторка ходит сама, под курсором или пальцем идет за ним.
   { yd: 'boxes' } — анимированные скетчи коробки: ролики грузятся и играют,
   только когда подъезжают к экрану.

   Легкость: мелкие кадры стены — одна картинка-сетка (tiles.webp), у картинок
   этапов есть копии -s (900 px) для телефона, этапы подгружаются по одному вперед.
   Картинки — img/yandex (стена — img/yandex/wall), собирает
   исходники/delivery-assets.py. Тексты — content.js, оформление — delivery.css.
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
// у картинок этапов есть легкая копия для телефона: имя-s.webp
const lite = src => PHONE.matches ? src.replace(/\.webp$/, '-s.webp') : src;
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

/* ---------- путь кадра ---------- */
// коробка-маскот Доставки: две стрелки и улыбка
const BOX = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="currentColor"/><g fill="none" stroke="var(--bg)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 17v-6.4M8.3 13.3 11 10.6l2.7 2.7M21 17v-6.4M18.3 13.3 21 10.6l2.7 2.7"/><path d="M9 21.4c4 3.2 10 3.2 14 0"/></g></svg>';
const ARROWS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/></svg>';
// сколько длится один кадр этапа, мс
const DUR = { gen: 3800, angle: 2600, format: 2800, up: 6400, ret: 5600 };

// у этапа без списка место под него остается пустым: на телефоне высота блока не должна прыгать
const listHTML = s => `<div class="yd-list">${(s.items || []).map((it, k) => `<button class="yd-item" data-k="${k}" aria-pressed="false"><span>${H.T(it.name)}</span><i></i></button>`).join('')}</div>`;
const sideHTML = s => `<div class="yd-pane">
    <h3 class="yd-name">${H.T(s.title || s.name)}</h3>
    <p class="yd-text">${H.T(s.text)}</p>
    ${listHTML(s)}
    <p class="yd-note"></p>
  </div>`;
// картинки этапов стоят в разметке сразу, но ленивые: плашка загрузки кейса их не ждет
const curtainHTML = s => { const it = s.items ? s.items[0] : s; return `<div class="yd-cur" data-a="${it.a}" style="--ar:${it.ratio || 1.5}"><img class="yd-a" src="${lite(it.a)}" alt="" loading="lazy" draggable="false"><img class="yd-b" src="${lite(it.b)}" alt="" loading="lazy" draggable="false">
    <i class="yd-div"><b>${ARROWS}</b></i>
    <span class="yd-tag yd-l">${H.T(s.labels[0])}</span><span class="yd-tag yd-r">${H.T(s.labels[1])}</span></div>`; };
function viewHTML(s, r){
  if (s.kind === 'format') return `<div class="yd-view yd-fmt"><img class="yd-src" src="${lite(s.img)}" alt="" loading="lazy">
      <div class="yd-win"><span class="yd-fill">${H.T(r.fill)}</span><img src="${lite(s.img)}" alt="" loading="lazy"></div></div>`;
  if (s.kind === 'up' || s.kind === 'ret') return `<div class="yd-view">${curtainHTML(s)}</div>`;
  const it = s.items[0];
  return `<div class="yd-view"><div class="yd-pic" data-src="${it.img}" style="--ar:${it.ratio || 1.5}"><img class="on" src="${lite(it.img)}" alt="" loading="lazy"><img alt="" loading="lazy"></div></div>`;
}
const routeHTML = r => `<div class="yd-route" style="--n:${r.steps.length}">
    <div class="yd-track">
      <div class="yd-line"><i></i></div>
      <span class="yd-box">${BOX}</span>
      <div class="yd-stops">${r.steps.map((s, i) => `<button class="yd-stop" data-i="${i}" aria-pressed="false"><span>${H.T(s.name)}</span></button>`).join('')}<span class="yd-done"><span>${H.T(r.done)}</span></span></div>
    </div>
    <div class="yd-stage">
      <div class="yd-side">${r.steps.map(sideHTML).join('')}</div>
      <div class="yd-vis">${r.steps.map(s => viewHTML(s, r)).join('')}</div>
    </div>
  </div>`;

function mountRoute(root, r){
  root.innerHTML = routeHTML(r);
  const steps = r.steps, N = steps.length;
  const all = (q, el = root) => [...el.querySelectorAll(q)];
  const track = root.querySelector('.yd-track');
  const stops = all('.yd-stop'), panes = all('.yd-pane'), views = all('.yd-view');
  const items = i => steps[i].items || [steps[i]];
  // s — этап, k — кадр этапа, e — сколько идет кадр, since — сколько прошло с его показа (для печати промта)
  let s = 0, k = 0, e = 0, since = 0;
  let auto = !still(), cycle = !still(), visible = false, hold = false, curX = null, raf = 0, last = 0;

  // картинки этапа подгружаются заранее: текущий этап и следующий
  const warmed = new Set();
  function warm(i){
    if (warmed.has(i)) return;
    warmed.add(i);
    items(i).concat(steps[i]).forEach(it => [it.img, it.a, it.b].forEach(src => { if (src) new Image().src = lite(src); }));
  }

  // кадры сменяются мягко: новый проявляется поверх прежнего, когда загрузился
  function setFrame(view, src, ratio){
    const pic = view.querySelector('.yd-pic');
    pic.style.setProperty('--ar', ratio || 1.5);
    if (pic.dataset.src === src) return;
    pic.dataset.src = src;
    const [a, b] = pic.querySelectorAll('img'), next = a.classList.contains('on') ? b : a, prev = next === a ? b : a;
    const go = () => { if (pic.dataset.src !== src) return; next.classList.add('on'); prev.classList.remove('on'); };
    next.onload = go; next.src = lite(src);
    if (next.complete && next.naturalWidth) go();
  }
  function setCurtain(view, it){
    const cur = view.querySelector('.yd-cur');
    cur.style.setProperty('--ar', it.ratio || 1.5);
    if (cur.dataset.a === it.a) return;
    cur.dataset.a = it.a;
    cur.querySelector('.yd-a').src = lite(it.a); cur.querySelector('.yd-b').src = lite(it.b);
  }

  // состояние → страница
  function show(){
    const st = steps[s], it = items(s)[k], pane = panes[s], view = views[s];
    stops.forEach((b, i) => { b.classList.toggle('on', i === s); b.classList.toggle('past', i < s); b.setAttribute('aria-pressed', i === s); });
    panes.forEach((p, i) => p.classList.toggle('on', i === s));
    views.forEach((v, i) => v.classList.toggle('on', i === s));
    all('.yd-item', pane).forEach((b, j) => { b.classList.toggle('on', j === k); b.setAttribute('aria-pressed', j === k); });
    const note = pane.querySelector('.yd-note');
    if (st.kind === 'gen') { setFrame(view, it.img); note.lang = 'en'; note.dataset.full = it.prompt; note.innerHTML = `<span class="yd-k" lang="ru">${H.T(r.prompt)}</span> <span class="yd-typed"></span>`; }
    else if (st.kind === 'angle') setFrame(view, it.img, it.ratio);
    else if (st.kind === 'format') view.dataset.fmt = it.fmt;
    else { setCurtain(view, it); if (it.note) note.innerHTML = H.T(it.note); }
    since = 0;
    if (visible) { warm(s); warm((s + 1) % N); }
  }
  function go(ns, nk){ s = ns; k = nk; e = 0; show(); }

  function frame(t){
    if (!root.isConnected) return;   // кейс закрыли — маршрут останавливается
    raf = requestAnimationFrame(frame);
    const dt = Math.min(64, t - last); last = t;
    const st = steps[s], n = items(s).length, d = DUR[st.kind] || 4000;
    if (!hold && !held() && !still()) { e += dt; since += dt; }
    if (e >= d) {
      if (cycle && k + 1 < n) go(s, k + 1);
      else if (auto) go((s + 1) % N, 0);
      else if (cycle) go(s, 0);
      else e = 0;   // кадр выбран вручную: шторка продолжает ходить, кадр не меняется
      return;       // этап мог смениться — новое состояние дорисует следующий кадр
    }
    track.style.setProperty('--p', ((s + (k + Math.min(1, e / d)) / n) / N).toFixed(4));
    all('.yd-item.on i', panes[s]).forEach(i => i.style.transform = `scaleX(${cycle ? Math.min(1, e / d).toFixed(3) : 1})`);
    if (st.kind === 'gen') {
      const note = panes[s].querySelector('.yd-note'), full = note.dataset.full || '', out = note.querySelector('.yd-typed');
      const text = full.slice(0, still() ? full.length : Math.ceil(full.length * Math.min(1, since / 1300)));
      if (out && out.textContent !== text) out.textContent = text;
    }
    if (st.kind === 'up' || st.kind === 'ret') {
      // шторка сама ходит от исходника к результату и обратно; под курсором идет за ним
      const x = curX != null ? curX : still() ? .5 : .5 + .36 * Math.cos(e / d * Math.PI * 2);
      const cur = views[s].querySelector('.yd-cur');
      if (cur) cur.style.setProperty('--x', x.toFixed(4));
    }
  }

  root.addEventListener('click', ev => {
    const stop = ev.target.closest('.yd-stop'), item = ev.target.closest('.yd-item');
    if (stop) { auto = false; cycle = !still(); go(+stop.dataset.i, 0); }
    else if (item) { auto = false; cycle = false; go(s, +item.dataset.k); }
  });
  // курсор или палец ведет шторку
  const lead = ev => {
    const cur = ev.target.closest('.yd-cur');
    if (!cur) return;
    const b = cur.getBoundingClientRect();
    hold = true; curX = Math.max(.02, Math.min(.98, (ev.clientX - b.left) / b.width));
  };
  root.addEventListener('pointermove', lead);
  root.addEventListener('pointerdown', lead);
  const free = () => { hold = false; curX = null; };
  all('.yd-cur').forEach(c => ['pointerleave', 'pointercancel', 'pointerup'].forEach(n => c.addEventListener(n, ev => { if (n !== 'pointerup' || ev.pointerType !== 'mouse') free(); })));

  show();
  // идет только на экране; первые этапы подгружаются, когда блок подходит к экрану
  new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { warm(0); warm(1); } }), { rootMargin: '600px 0px' }).observe(root);
  new IntersectionObserver(es => es.forEach(en => {
    visible = en.isIntersecting;
    cancelAnimationFrame(raf);
    if (visible) { warm(s); warm((s + 1) % N); last = performance.now(); raf = requestAnimationFrame(frame); }
  }), { threshold: 0.2 }).observe(root);
}

/* ---------- анимированные скетчи коробки ---------- */
// ролики легкие (480 px), но грузятся и играют, только когда блок подъезжает к экрану; до этого — первый кадр
function mountBoxes(root, b){
  root.innerHTML = `${b.caption ? `<p class="camp-cap">${H.T(b.caption)}</p>` : ''}<div class="yd-boxes">${b.items.map(v =>
    `<div class="yd-vid"><video muted loop playsinline disablepictureinpicture preload="none" poster="${v.replace(/\.mp4$/, '.webp')}" data-src="${v}"></video></div>`).join('')}</div>`;
  const vids = [...root.querySelectorAll('video')];
  vids.forEach(v => { v.muted = true; });   // одного атрибута телефону мало — ролик сам не стартует
  new IntersectionObserver(es => es.forEach(en => {
    vids.forEach(v => {
      if (en.isIntersecting && !still()) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); }
      else v.pause();
    });
  }), { rootMargin: '200px 0px' }).observe(root);
}

export async function mountDelivery(mount, p, helpers){
  H = helpers;
  await loadCSS(H.base);
  if (!mount.isConnected) return;   // кейс успели закрыть
  const scope = (mount.closest('.case-body') || mount).parentElement || document;
  mount.appendChild(document.createElement('i'));   // первый ребенок — для плашки загрузки это «глава готова»
  mount.remove();   // сам кейс живет в шапке и в блоках галереи
  const d = p.delivery;
  const hero = scope.querySelector('.case-hero');
  if (hero) mountWall(hero);
  scope.querySelectorAll('.yd-ch').forEach(ch => {
    if (ch.dataset.yd === 'route' && d.route) mountRoute(ch, d.route);
    if (ch.dataset.yd === 'boxes' && d.boxes) mountBoxes(ch, d.boxes);
  });
}
