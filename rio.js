/* ================================================================
   КЕЙС «МЕДИАФАСАД ТРЦ РИО» (поле rio у проекта)
   Порядок (просьба 19.12): сначала дневные ролики — метро (селедка
   под шубой), потом здание (тетрис); в самом конце один общий блок
   с ночными роликами обеих работ и текстом про технические ограничения.
   У каждого ролика две версии: макет на фасаде и ниже сам файл для
   экрана — с плеером, его можно развернуть и перемотать.
   Ролики без звука, играют, только пока видны; подставляются, когда
   блок подъезжает к экрану.
   Файлы — img/rio: <key>-day / <key>-night (на фасаде, 1600 px),
   <key>-screen-day / <key>-screen-night (файл экрана 3904 × 1728 → 1920 px),
   .webp с тем же именем — обложка. Тексты — content.js, оформление — rio.css.
   ================================================================ */
let H;   // помощники из app.js: T (типограф), pick, base

const VERS = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? Date.now() : Math.floor(Date.now() / 36e5);

let cssReady;
function loadCSS(base){
  if (!cssReady) cssReady = new Promise(res => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = base + 'rio.css?v=' + VERS;
    l.onload = l.onerror = res; document.body.appendChild(l);   // в конец body: стили кейса идут после style.css
  });
  return cssReady;
}

// file — сам файл для экрана: с плеером; макет на фасаде — без кнопок, по кругу
const videoHTML = (name, file) =>
  `<div class="rio-stage ${file ? 'rio-screen' : 'rio-facade'}"><video data-src="${H.base}img/rio/${name}.mp4" poster="${H.base}img/rio/${name}.webp" muted loop playsinline preload="none"${file ? ' controls' : ' disablepictureinpicture'}></video></div>`;
// пара: макет на фасаде, под ним подпись и файл
const pairHTML = (key, mode, r) =>
  `<div class="rio-pair">${videoHTML(`${key}-${mode}`)}<p class="rio-cap">${H.T(r.file)}</p>${videoHTML(`${key}-screen-${mode}`, true)}</div>`;

const dayHTML = (w, r) => `<section class="wrap rio-ch">
    <div class="rio-head"><h2 class="rio-title">${H.T(w.title)}</h2><p class="rio-text">${H.T(r.day)}</p></div>
    ${pairHTML(w.key, 'day', r)}
  </section>`;

const nightHTML = r => `<section class="wrap rio-ch rio-night">
    <div class="rio-head"><h2 class="rio-title">${H.T(r.night.title)}</h2><p class="rio-text">${H.T(r.night.text)}</p></div>
    <div class="rio-two">${r.works.map(w => pairHTML(w.key, 'night', r)).join('')}</div>
  </section>`;

function initVideos(root){
  const load = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    load.unobserve(e.target);
    e.target.src = e.target.dataset.src; e.target.preload = 'auto'; start(e.target);
  }), { rootMargin: '100% 0px' });
  const start = v => { if (v._vis && v.paused && !v.dataset.stop && v.src) v.play().catch(() => {}); };
  const play = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    v._vis = e.isIntersecting;
    if (v._vis) start(v); else if (!v.paused) { v._auto = true; v.pause(); }
  }), { threshold: 0.25 });
  root.querySelectorAll('video').forEach(v => {
    v.addEventListener('canplay', () => start(v));   // ролик догрузился уже на экране — запускаем (на телефоне первый запуск мог не пройти)
    v.muted = true; v.defaultMuted = true;   // атрибута muted из разметки мало: без свойства телефон не запускает ролик сам
    load.observe(v); play.observe(v);
    // посетитель сам поставил файл на паузу — больше не запускаем за него
    v.addEventListener('pause', () => { if (v.controls && !v._auto && !v.ended) v.dataset.stop = 1; v._auto = false; });
    v.addEventListener('play', () => { delete v.dataset.stop; });
  });
}

export async function mountRio(mount, p, helpers){
  H = helpers;
  await loadCSS(H.base);
  if (!mount.isConnected) return;   // кейс успели закрыть
  const r = p.rio;
  mount.innerHTML = r.works.map(w => dayHTML(w, r)).join('') + nightHTML(r);
  initVideos(mount);
}
