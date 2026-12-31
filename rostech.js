/* ================================================================
   КЕЙС «РОСТЕХ», ролик для парфюма Checkmate (поле rostech у проекта)

   Кейс собран обычными блоками галереи, живые стоят в ней местами { rx: '…' }:
   1. box — упаковка: чертеж развертки → 3D-модель → пролет камеры. Экран закреплен,
      все ведет прокрутка (мышью можно тянуть вбок — это та же прокрутка).
      Чертеж — plan.svg; складывание — кадры из Blender (fold.bin, исходники/rostech-box.py),
      камера там восстановлена по кадру ролика, поэтому коробка встает точно на свое место;
      дальше — сам финальный ролик по кадрам (film.bin), вокруг коробки зажигается его сцена.
      Кадры лежат одним файлом: число кадров, длины, webp подряд — сначала каждый четвертый,
      потом остальные, поэтому листать можно, когда скачана четверть.
      На телефоне и на вертикальном планшете сцена квадратная (середина кадра);
      у телефона свои легкие наборы fold-s.bin и film-s.bin.
   2. flat — аниматик, у которого петля начинается сразу с движения.
   3. films — две финальные версии рядом, идут одновременно без звука; нажатие — крупно и со звуком.
   4. press — публикации коллажом на один экран, как в исходной картинке Даши (press.jpg):
      листы-страницы изданий в три плана, впереди самые известные российские, за ними мировые.
      Листы едут за курсором и прокруткой, без курсора плывут сами; наведение поднимает лист
      и показывает перевод заголовка, нажатие открывает статью. Уже 1000 px коллаж шире экрана
      и листается пальцем вбок, а заголовки на других языках сами сменяются переводом.
      Кадр ролика стоит только у тех, кто показал ролик или кадр из него в самой статье.
   Покрас в галерее — легкие копии -s, по нажатию открывается полный кадр.
   Материалы собирает исходники/rostech-build.py. Тексты — content.js, оформление — rostech.css.
   ================================================================ */
let H;   // помощники из app.js: T (типограф), pick, openViewer, base

const VERS = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? Date.now() : Math.floor(Date.now() / 36e5);
let cssReady;
function loadCSS(base){
  if (!cssReady) cssReady = new Promise(res => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = base + 'rostech.css?v=' + VERS;
    l.onload = l.onerror = res; document.body.appendChild(l);   // в конец body: стили кейса идут после style.css
  });
  return cssReady;
}
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// пока на превью ставят комментарий, автосмена ждет
const held = () => document.documentElement.classList.contains('kc-hold');
const PHONE = matchMedia('(max-width:700px)');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
// заголовок в узкой карточке: типограф сайта склеил бы полстроки, здесь держатся только короткие предлоги и числа
const line = t => t.replace(/(^|[\s«(])([а-яё]{1,3}) (?=\S)/gi, '$1$2\u00a0').replace(/ —/g, '\u00a0—').replace(/-(?=\d)/g, '\u2011');
const head = c => `<div class="wrap"><div class="case-text"><span class="case-label">${H.T(c.label)}</span><p>${H.T(c.text)}</p></div></div>`;

/* ---------- кадры одним файлом ---------- */
class Pack {
  constructor(url, keep){ this.url = url; this.keep = keep; this.blobs = []; this.bm = new Map(); this.busy = new Set(); this.n = 0; }
  // jsDelivr по новому номеру версии иногда отвечает ошибкой или обрывает файл — тогда он берется прямо с GitHub (утвержденная ветка live)
  async load(on){
    try { await this.read(this.url, on); }
    catch (err) {
      const raw = this.url.replace(/^https:\/\/cdn\.jsdelivr\.net\/gh\/([^@]+)@[^/]+\//, 'https://raw.githubusercontent.com/$1/live/');
      if (raw === this.url) throw err;
      await this.read(raw, on);
    }
  }
  async read(url, on){
    const res = await fetch(url); if (!res.ok) throw new Error(url + ' ' + res.status);
    const rd = res.body.getReader(); let buf = new Uint8Array(1 << 20), len = 0, pos = 0, sizes = null, order = null, k = 0;
    for (;;) {
      const { done, value } = await rd.read(); if (done) break;
      if (len + value.length > buf.length) { const b = new Uint8Array(Math.max(buf.length * 2, len + value.length)); b.set(buf.subarray(0, len)); buf = b; }
      buf.set(value, len); len += value.length;
      const dv = new DataView(buf.buffer);
      if (!sizes && len >= 4) {
        const n = dv.getUint32(0, true);
        if (len >= 4 + n * 4) {
          sizes = Array.from({ length: n }, (_, i) => dv.getUint32(4 + i * 4, true)); pos = 4 + n * 4; this.n = n;
          const turn = i => i % 4 ? 1 + i % 2 : 0; order = [...Array(n).keys()].sort((a, b) => turn(a) - turn(b) || a - b);
        }
      }
      while (sizes && k < sizes.length && len >= pos + sizes[k]) {
        this.blobs[order[k]] = new Blob([buf.slice(pos, pos + sizes[k])], { type: 'image/webp' }); pos += sizes[k++];
      }
      on();
    }
    if (!sizes || k < sizes.length) throw new Error(url + ' оборвался');
  }
  // ближайший кадр, который уже скачан
  near(i){ for (let d = 0; d < this.n; d++) { if (this.blobs[i - d]) return i - d; if (this.blobs[i + d]) return i + d; } return -1; }
  want(i, dir, on){
    for (const o of [0, 1, 2, 3, -1, 4, 5, -2, 6]) {
      const j = this.near(clamp(i + o * dir, 0, this.n - 1));
      if (j < 0 || this.bm.has(j) || this.busy.has(j) || this.busy.size > 6) continue;
      this.busy.add(j);
      createImageBitmap(this.blobs[j]).then(b => { this.bm.set(j, b); this.trim(i); on(); }).catch(() => {}).finally(() => this.busy.delete(j));
    }
  }
  trim(i){   // распакованный кадр весит 5–6 МБ (телефонный — 2): держим только соседние
    if (this.bm.size <= this.keep) return;
    [...this.bm.keys()].sort((a, b) => Math.abs(b - i) - Math.abs(a - i)).slice(0, this.bm.size - this.keep).forEach(k => { this.bm.get(k).close(); this.bm.delete(k); });
  }
  get(i){ let best = null, bd = 1e9; this.bm.forEach((b, k) => { const d = Math.abs(k - i); if (d < bd) { bd = d; best = b; } }); return best; }
}

/* ---------- упаковка: чертеж → модель → пролет ---------- */
// доли прокрутки: лист появляется под линиями, складывается, зажигается сцена, дальше ролик
const T_CARD = [.05, .1], T_FOLD = [.07, .4], T_LIGHT = [.39, .47];
// прокрутка → кадр ролика (0 — коробка закрыта, 189 — пэкшот): раскрытие медленнее, облет ровно
const FILM = [[.42, 0], [.48, 5], [.64, 47], [.9, 141], [1, 189]];
// в квадрате логотипы и надпись пэкшота обрезались бы краем: пролет кончается на флаконе
const FILM_SQ = [[.42, 0], [.48, 5], [.68, 47], [1, 120]];
const STEP_AT = [0, .1, .47, 1];

function mountBox(sec, c){
  const dir = H.base + 'img/rostech/box/';
  const sm = PHONE.matches, CW = sm ? 720 : 1600, CH = sm ? 720 : 900, keep = matchMedia('(pointer:coarse)').matches ? 16 : 26;
  sec.className = 'rx-box' + (sm ? ' rx-sq' : '');
  sec.innerHTML = `${head(c)}
    <div class="rx-pin"><div class="rx-stick"><div class="wrap">
      <div class="rx-stage" role="img" aria-label="${H.pick(c.alt)}"><canvas class="rx-film" width="${CW}" height="${CH}"></canvas><canvas class="rx-fold" width="${CW}" height="${CH}"></canvas><div class="rx-plan"></div></div>
      <div class="rx-steps">${c.steps.map((s, i) => `<button type="button" aria-pressed="${!i}"><i></i><span>${H.T(s)}</span></button>`).join('')}</div>
    </div></div></div>`;
  const pin = sec.querySelector('.rx-pin'), stick = sec.querySelector('.rx-stick'), stage = sec.querySelector('.rx-stage'), plan = sec.querySelector('.rx-plan');
  const cv = { film: stage.querySelector('.rx-film'), fold: stage.querySelector('.rx-fold') };
  const cx = { film: cv.film.getContext('2d', { alpha: false }), fold: cv.fold.getContext('2d') };
  const steps = [...sec.querySelectorAll('.rx-steps button')];
  const scroller = sec.closest('.case') || document.scrollingElement;
  const fold = new Pack(`${dir}fold${sm ? '-s' : ''}.bin`, keep), film = new Pack(`${dir}film${sm ? '-s' : ''}.bin`, keep);
  const last = {};
  let cur = -1, raf = 0, seen = false, dir1 = 1, way = FILM;
  const shape = () => { way = sm || stage.clientWidth < stage.clientHeight * 1.2 ? FILM_SQ : FILM; };
  shape();

  const span = () => pin.offsetHeight - stick.offsetHeight;
  const aim = () => clamp(((parseFloat(getComputedStyle(stick).top) || 0) - pin.getBoundingClientRect().top) / Math.max(1, span()));
  const put = (name, pack, i) => {
    pack.want(i, dir1, () => { last[name] = null; go(); });
    const b = pack.get(i); if (!b || last[name] === b) return;
    last[name] = b;
    if (name === 'fold') cx.fold.clearRect(0, 0, CW, CH);
    cx[name].drawImage(b, 0, 0, CW, CH);
  };
  function draw(t){
    const lit = seg(t, ...T_LIGHT);
    plan.style.opacity = 1 - seg(t, T_CARD[0] + .02, T_CARD[1] + .02);
    cv.fold.style.opacity = seg(t, ...T_CARD) * (1 - seg(t, T_LIGHT[1] - .012, T_LIGHT[1] + .004));
    cv.film.style.setProperty('--lit', lit.toFixed(4)); cv.film.classList.toggle('lit', lit === 1);   // сцена горит целиком — маска не нужна
    if (t < T_LIGHT[1] + .01 && fold.n) put('fold', fold, Math.round(clamp((t - T_FOLD[0]) / (T_FOLD[1] - T_FOLD[0])) * (fold.n - 1)));
    if (t > T_LIGHT[0] - .05 && film.n) {
      let k = 0; while (k < way.length - 2 && t > way[k + 1][0]) k++;
      const [a, b] = [way[k], way[k + 1]];   // набор для телефона сам кончается на кадре 120
      put('film', film, Math.round((a[1] + (b[1] - a[1]) * clamp((t - a[0]) / (b[0] - a[0]))) / (sm ? 120 : 189) * (film.n - 1)));
    }
    steps.forEach((s, i) => {
      const f = clamp((t - STEP_AT[i]) / (STEP_AT[i + 1] - STEP_AT[i])); s.style.setProperty('--f', f.toFixed(4));
      s.setAttribute('aria-pressed', t >= STEP_AT[i] && (t < STEP_AT[i + 1] || i === 2));
    });
  }
  function tick(){
    raf = 0; const to = aim();
    if (cur < 0) cur = to;
    if (to !== cur) dir1 = to > cur ? 1 : -1;
    cur = Math.abs(to - cur) < .0004 ? to : cur + (to - cur) * (still() ? 1 : .16);
    draw(cur);
    if (cur !== to && seen) go();
  }
  function go(){ if (!raf) raf = requestAnimationFrame(tick); }

  fetch(dir + 'plan.svg').then(r => r.ok ? r.text() : '').then(s => { plan.innerHTML = s; });
  // кадры качаются, когда блок в экране-полутора; на компьютере — еще и сами через пару секунд после открытия,
  // пока читают начало. Складывание первым, следом ролик
  let began = false;
  const begin = () => {
    if (began || !sec.isConnected) return; began = true;
    fold.load(go).then(() => film.load(go)).catch(err => {
      console.warn('кадры упаковки не загрузились', err);
      if (!sec.isConnected) return;
      sec.classList.add('rx-flat'); stage.innerHTML = `<img src="${H.base}img/rostech/press/board.webp" alt="">`;
    });
  };
  new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); begin(); } }),
    { root: scroller === document.scrollingElement ? null : scroller, rootMargin: '1100px 0px' }).observe(pin);
  if (!sm && !(navigator.connection && navigator.connection.saveData)) setTimeout(begin, 2600);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { go(); } }, { rootMargin: '100px 0px' }).observe(pin);
  new IntersectionObserver(([e]) => { if (e.isIntersecting) stage.classList.add('on'); }, { threshold: .35 }).observe(stage);
  document.addEventListener('scroll', () => { if (seen) go(); }, { passive: true, capture: true });
  addEventListener('resize', () => { shape(); go(); });

  steps.forEach((s, i) => s.addEventListener('click', () => {
    const at = [0, .3, .56][i], top0 = parseFloat(getComputedStyle(stick).top) || 0;
    scroller.scrollTo({ top: scroller.scrollTop + pin.getBoundingClientRect().top - top0 + at * span(), behavior: still() ? 'auto' : 'smooth' });
  }));
  // мышью: тянуть вправо — вперед, влево — назад
  let x0 = null;
  stage.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button || held()) return; x0 = e.clientX; stage.setPointerCapture(e.pointerId); stage.classList.add('drag'); });
  stage.addEventListener('pointermove', e => { if (x0 === null) return; scroller.scrollTop += (e.clientX - x0) * 2.4; x0 = e.clientX; });
  const drop = () => { x0 = null; stage.classList.remove('drag'); };
  stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop);
}

/* ---------- публикации: коллаж на один экран ---------- */
// лист — страница издания: логотип, дата, заголовок, кадр ролика. План l: 0 — передний, 1 — средний, 2 — дальний;
// чем ближе лист, тем сильнее он едет за курсором и прокруткой (DEPTH, в пикселях)
const DEPTH = [[58, 42, 96], [31, 23, 50], [13, 10, 20]];

// «Су-75» не рвется по дефису
const su = t => t.replace(/[SСs][uу]-75/gi, m => `<span style="white-space:nowrap">${m}</span>`);
function sheet(a, i){
  const u = `${H.base}img/rostech/press/`;
  const mast = a.logo ? `<img class="${a.mark ? 'mk' : 'lg'}" src="${u}logo/${a.logo}" loading="lazy" alt="${a.mark ? '' : a.name}"${a.lh ? ` style="height:${a.lh}px"` : ''}>${a.mark ? `<b>${a.name}</b>` : ''}` : `<b>${a.name}</b>`;
  return `<a class="rx-sheet l${a.l}" href="${a.url}" target="_blank" rel="noopener" style="--x:${a.box[0]};--y:${a.box[1]};--w:${a.box[2]};--i:${i};z-index:${(3 - a.l) * 100 + (a.z || 0)}" data-l="${a.l}">
    <span class="rx-in"><span class="rx-mast">${mast}</span>
      <span class="rx-body"><span class="rx-date">${[a.from, a.date].filter(Boolean).join(', ')}</span>
      <span class="rx-ttl"><span class="o"${a.lang ? ` lang="${a.lang}"` : ''}${a.lang === 'ar' ? ' dir="rtl"' : ''}>${su(a.lang ? a.title : line(a.title))}</span>${a.ru ? `<span class="t">${su(line(a.ru))}</span>` : ''}</span></span>
      ${a.shot ? `<span class="rx-pic"><img src="${u}${a.shot}.webp" alt="" loading="lazy" width="720" height="405"></span>` : ''}
    </span></a>`;
}

function mountPress(sec, c){
  sec.className = 'rx-press';
  sec.innerHTML = `${head(c)}<div class="rx-wall"><div class="rx-board">${c.sheets.map(sheet).join('')}</div></div>`;
  const wall = sec.querySelector('.rx-wall'), all = [...wall.querySelectorAll('.rx-sheet')];
  let raf = 0, seen = false, x = 0, y = 0, tx = 0, ty = 0, sy = 0, mouse = false;
  const wide = () => wall.scrollWidth - wall.clientWidth;   // больше нуля — коллаж шире экрана и листается пальцем
  const t0 = performance.now();
  function tick(t){
    raf = 0; if (!seen) return;
    const r = wall.getBoundingClientRect();
    // без курсора листы медленно плывут сами
    if (!mouse && !still() && !held()) { const k = (t - t0) / 1000; tx = Math.sin(k * .33) * .55; ty = Math.cos(k * .27) * .45; }
    // листают пальцем — ближние листы едут быстрее дальних
    const far = wide(); if (far > 4) tx = tx * .25 + (wall.scrollLeft / far - .5) * 1.5;
    x += (tx - x) * .07; y += (ty - y) * .07;
    sy = clamp((r.top + r.height / 2 - innerHeight / 2) / innerHeight, -1, 1);
    all.forEach(el => { const [a, b, s] = DEPTH[el.dataset.l]; el.style.transform = `translate3d(${(-x * a).toFixed(1)}px,${(-y * b + (still() ? 0 : sy * s)).toFixed(1)}px,0)`; });
    raf = requestAnimationFrame(tick);
  }
  wall.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; const r = wall.getBoundingClientRect(); mouse = true;
    tx = ((e.clientX - r.left) / r.width - .5) * 2; ty = ((e.clientY - r.top) / r.height - .5) * 2;
  });
  wall.addEventListener('pointerleave', () => { mouse = false; });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) raf = requestAnimationFrame(tick); }, { rootMargin: '80px 0px' }).observe(wall);
  // на узком экране коллаж один раз сам проезжает от «Российской газеты» к РИА — видно, что его можно листать
  let touched = false; wall.addEventListener('pointerdown', () => { touched = true; }, { passive: true });
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return; io.disconnect(); wall.classList.add('in');
    const far = wide(); if (far < 5) return;
    const at = k => Math.min(far, wall.scrollWidth * k);
    if (still()) { wall.scrollLeft = at(.1); return; }
    wall.scrollLeft = at(.34); setTimeout(() => { if (!touched) wall.scrollTo({ left: at(.1), behavior: 'smooth' }); }, 900);
  }, { threshold: .2 }).observe(wall);
}

/* ---------- аниматик в плоском 3D ---------- */
function mountFlat(sec, c){
  const u = `${H.base}img/rostech/${c}`;
  sec.className = 'wrap camp-rowbox rx-anim';
  sec.innerHTML = `<video src="${u}${PHONE.matches ? '-xs' : ''}.mp4" poster="${u}.webp" muted loop playsinline preload="none"></video>`;
  const v = sec.firstElementChild; v.muted = true;
  near(v);
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !still()) v.play().catch(() => {}); else v.pause(); }, { threshold: .2 }).observe(v);
  if (still()) v.controls = true;
}
// ролик начинает качаться, когда до него меньше экрана: к моменту показа он уже идет
function near(...vs){
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); vs.forEach(v => { v.preload = 'auto'; }); } }, { root: vs[0].closest('.case'), rootMargin: '700px 0px' });
  io.observe(vs[0]);
}

/* ---------- два финальных ролика рядом ---------- */
// легкие копии без звука идут одновременно, с одной секунды; нажатие — ролик целиком, крупно и со звуком
function mountFilms(sec, c){
  sec.className = 'rx-films-ch';
  const u = H.base + 'img/rostech/';
  sec.innerHTML = `<div class="wrap"><div class="rx-films">${c.items.map((a, i) => `<figure>
      <h3><span>${H.T(a.title)}</span>${a.tag ? `<em>${H.T(a.tag)}</em>` : ''}</h3>
      <button type="button" class="rx-fv" data-i="${i}" aria-label="${H.pick(a.title)}: ${H.pick(c.open)}">
        <video src="${u}${a.src}-${PHONE.matches ? 'xs' : 's'}.mp4" poster="${u}${a.src}-s.webp" muted playsinline preload="none"></video>
        <span class="rx-snd"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z" fill="currentColor"/><path d="M15.2 8.6a4.8 4.8 0 0 1 0 6.8M17.9 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>${H.T(c.open)}</span>
      </button></figure>`).join('')}</div></div>`;
  const vs = [...sec.querySelectorAll('video')];
  let seen = false, box = null;
  vs.forEach(v => { v.muted = true; });
  near(...vs);
  const play = () => { if (!seen || box || still()) return; vs.forEach(v => v.play().catch(() => {})); };
  const stop = () => vs.forEach(v => v.pause());
  // второй держится за первым; кончился любой — оба с начала
  setInterval(() => { if (!seen || box || !vs[0].isConnected) return; const d = vs[1].currentTime - vs[0].currentTime; if (Math.abs(d) > .15 && vs.every(v => v.readyState > 2)) vs[1].currentTime = vs[0].currentTime; }, 700);
  vs.forEach(v => v.addEventListener('ended', () => { vs.forEach(w => { w.currentTime = 0; }); play(); }));
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) play(); else stop(); }, { threshold: .25 }).observe(sec.querySelector('.rx-films'));
  function close(){ if (!box) return; box.remove(); box = null; document.removeEventListener('keydown', esc, true); play(); }
  const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  sec.addEventListener('click', e => {
    const b = e.target.closest('.rx-fv'); if (!b) return;
    const a = c.items[+b.dataset.i]; stop();
    box = document.createElement('div'); box.className = 'rx-cinema';
    box.innerHTML = `<video src="${u}${a.src}.mp4" poster="${u}${a.src}-s.webp" controls autoplay playsinline></video><button type="button" aria-label="Закрыть"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
    document.body.appendChild(box);
    box.firstElementChild.play().catch(() => {});   // прямо в нажатии: иначе телефон не пустит звук
    box.addEventListener('click', ev => { if (ev.target.tagName !== 'VIDEO') close(); });
    document.addEventListener('keydown', esc, true);
  });
}

/* ---------- сборка ---------- */
export async function mountRostech(mount, p, helpers){
  H = helpers;
  await loadCSS(H.base);
  if (!mount.isConnected) return;   // кейс успели закрыть
  const body = mount.closest('.case-body') || mount.parentElement, c = p.rostech;
  const kinds = { box: mountBox, flat: mountFlat, films: mountFilms, press: mountPress };
  body.querySelectorAll('.rx-ch').forEach(sec => { const k = sec.dataset.rx; if (kinds[k] && c[k]) kinds[k](sec, c[k]); });
  // покрас: в сетке легкие копии -s, крупно — полный кадр
  body.addEventListener('click', e => {
    const b = e.target.closest('button.camp-shot'); if (!b || !H.openViewer) return;
    const all = [...body.querySelectorAll('button.camp-shot img')];
    e.stopPropagation(); H.openViewer(all.map(i => i.src.replace(/-s\.webp/, '.webp')), all.indexOf(b.querySelector('img')), all);
  }, true);
  mount.append(document.createElement('i'));   // пустой mount держал бы плашку загрузки кейса
  mount.hidden = true;
}
