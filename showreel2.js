/* ================================================================
   КЕЙС «SHOWREEL BRIGHT SIDE» — НОВЫЙ ВИД, ЧЕРНОВИК (поле sides, в content.js лежит в next)
   Идея: у ролика две стороны. Черновой монтаж идет на объемном
   матовом блоке, который стоит прямо на странице: с лица первая половина
   ролика, с оборота вторая. Торцы блока — крайние пиксели кадра,
   вытянутые в глубину: цвета первой стороны перетекают в цвета второй.
   Когда музыка переворачивается (44-я секунда), блок приподнимается
   и переворачивается вместе с ней. Перевернуть можно и самой: кнопкой
   или потянув блок мышью.
   Под блоком — дорожка-лента из тонких линий: высота — громкость музыки,
   цвет — главный цвет кадра; около склейки лента перекручивается на
   пол-оборота, и дальше линии идут вниз. По дорожке бежит отметка времени,
   нажатие перематывает, наведение показывает кадр.
   Фон и шрифты — штатные: страница белая в серьезной версии и темная
   в дружеской, свой фон сцена не ставит (холст прозрачный).
   Данные посчитаны по img/showreel/draft.mp4: LOUD — громкость (0–100),
   COLORS — главный цвет кадра, по четыре отсчета на секунду; кадры для
   наведения — спрайт img/showreel/frames.webp (12 × 15, кадр на полсекунды).
   Тексты — в content.js, оформление — showreel2.css.
   ================================================================ */
let H;   // помощники из app.js: T (типограф), pick, base

const VERS = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? Date.now() : Math.floor(Date.now() / 36e5);
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.186.1/+esm';   // тот же адрес, что в kav.js и tele-night.js
let threeP;
const three = () => threeP || (threeP = import(THREE_URL));
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
// пути к картинкам и ролику из content.js сайт уже делает полными; короткий путь дополняем сами
const url = src => /^(https?:)?\/\//.test(src) ? src : H.base + src;

const LOUD = [27,27,27,26,26,28,28,26,32,31,30,39,32,29,39,33,34,36,34,33,34,33,31,33,36,38,34,32,35,32,33,36,33,32,40,49,57,76,82,86,75,61,87,72,91,89,66,55,66,98,87,92,41,89,80,86,91,81,91,51,83,88,84,66,69,85,61,82,84,81,88,84,70,70,89,83,88,78,84,91,76,44,48,88,81,87,66,77,82,79,91,86,56,60,76,97,88,82,46,96,73,95,89,78,95,41,93,87,83,56,76,82,52,93,80,83,88,83,69,79,88,91,87,82,85,90,67,48,43,55,55,62,58,41,53,51,43,61,48,84,88,89,91,70,69,95,80,93,88,79,97,89,91,86,83,41,93,92,94,93,88,94,56,88,87,85,86,88,85,91,82,95,89,87,83,50,41,42,32,54,40,97,67,65,58,80,95,90,84,55,84,87,83,91,86,82,93,81,74,67,69,57,92,87,90,90,90,93,82,92,84,91,84,89,80,84,85,90,97,88,75,50,51,57,65,64,63,48,54,58,48,60,54,84,83,97,94,83,54,98,78,98,91,78,100,97,94,92,87,57,83,90,97,95,92,93,67,81,91,91,89,89,92,88,91,89,95,91,92,59,47,43,34,59,48,88,76,73,52,92,92,96,91,65,75,91,87,94,93,81,92,91,68,66,72,40,92,92,98,89,91,96,88,95,89,92,92,90,87,91,90,96,93,94,89,55,48,49,43,58,51,55,58,60,50,56,59,49,61,45,61,57,59,64,60,54,67,52,64,50,58,45,57,52,59,56,59,55,53,64,55,62];
const COLORS = '5b879f7a8f90707a56596d47566a434e70774e7077326c7b346e7d21bcd0bc975dcb9c519e8c5178663fb484313b737a2d5e698e77458d7643000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000d1b9a4d0b9a4d0b5a1a58c767e5f42c29779c59878bf926fa8866c4a402ba0846daa8874b48873a18770a18872a38871a58871333f43272b2d141317475356465255455054414d50252c32323e454d5c62333d43282e31282e312a303218191f1a1c21252b317b87917a86917a879279869158aff25db2ef62b5ee73c1f485c7f386c0e7519acc6ca8cf6baad535525837545a37555b3b58613a575f72716979766c7d796d817d708782746ca8bb66a1bb609dba639eba619eba63a5bc61a5bbb7a47cae9f7b827a5a685033b2a58aac9d81a56651a5634e5f201e5e231f4c8ed74c8dd74b8dd7498bd64f8dd48d969e5a6168828d977d8994757f895a636d565e6640444960656c7b838d666e795059644d56627f8790788089737b86979ea2989fa33233324848443031305761580d0b100d0b100d0b10303d3e2f3c3e2d3a3f596e726475756578786377761415181414184b5d605e717356686f47575d53656c6360492a3134282f31292f3229303329303394a5ae73868d6a81896992a77d9dae86a1b15b727c586f775b727b5f7680637a85316b8f30688b5188a932638136647fb1a68bcbc19f9e06659b065f8b0a69980c687f0f9e4f0358750545770540532f454b3352471b753618692a10613f0e7a2a46d12240ce9507608c07633d435f030303030303040406450b05510c060e050745140d7114086511070702030402030702046152500303040303040c03051209040f0703483b2d4033254e392752483739291b4c4132554d3b54402c4a40314e3424593f2b5d432e5a49345b4a345d4c364f47365b493465604b655e4a66604c352e20564a34604e355c4830675f47635a42625d4d6f624e7165515f5c4bab412da1221bc93220762618702718682517652a19b39b75bca37bb49f7cb8a27db09f7eb69d75b398719f53419b513e99503d7d101c83111d3e1e146f402936190f552e1e91714ecfaa7f9c7e55a4855c613e2b6c5b466b5c4874564174604d6689a7a0b8cd7a8fa41a1b0a1d1e0d21221143321e3127181b170914120499734ea66414a86e368a7c5f8a7c5e8a7b5c8b7c5c8b7c5c7a95ac455f7817101507070e577084536d808ba6ba6989a195b1c991aec67693ab3c3a263c3a2538362233321e848547cbbc4fd1be4be5cb35e8cc36f2d652f1d551b2d13bb1d23bcca3879b624bb0cddfb0cdde3135465228175128171303050f192a29344c111012a07d539e7b524f463a4d433688a18f87a08e7fc03e7ec03e9f86579d86574d422467664064613d7a7f587a80597f8861818a63625e3b7178520c120e0505050b0b0b0c0c0c';

const HZ = 4;                  // отсчетов в секунду в LOUD и COLORS
const COLS = 12, ROWS = 15;    // сетка спрайта с кадрами (кадр на каждые полсекунды)
/* время в ролике, секунды */
const T_A = 8.75;      // начало первой стороны (до этого в драфте заглушка «анимация лого»)
const T_FLIP = 44.3;   // склейка: в этот миг блок стоит ребром
const T_B = 44.42;     // начало второй стороны, сразу после склейки
const T_END = 87;      // конец второй стороны (дальше заставка с логотипом)
const TURN = 1.35;     // сколько секунд длится переворот блока
const TWIST = 2.3;     // за сколько секунд до склейки и после нее перекручивается лента дорожки

const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const frameAt = (el, i) => { el.style.backgroundPosition = `${(i % COLS) / (COLS - 1) * 100}% ${Math.floor(i / COLS) / (ROWS - 1) * 100}%`; };

// цвета страницы: своего фона у сцены нет — белая в серьезной версии, темная в дружеской
const theme = { dark: false };
const readTheme = () => { theme.dark = document.documentElement.dataset.theme === 'dark'; };

/* «креативные и яркие»: по слову идет плавный градиент, буквы по очереди разворачиваются (как в прежней главе) */
const jumpy = text => [...text].map((ch, k) => ch === ' ' ? ' ' : `<span style="--k:${k}" aria-hidden="true">${ch}</span>`).join('');
function gradientLetters(tag){
  const spans = [...tag.querySelectorAll('span')];
  const set = () => {
    tag.style.setProperty('--w', tag.scrollWidth + 'px');
    spans.forEach(s => s.style.setProperty('--x', s.offsetLeft + 'px'));
  };
  set();
  document.fonts && document.fonts.ready.then(set);
  addEventListener('resize', set, { passive: true });
}

const ICON = {
  play:  '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11.3-6.8a1 1 0 0 0 0-1.72L9.5 4.34A1 1 0 0 0 8 5.2z"/></svg>',
  pause: '<svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1.4"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4"/></svg>',
  mute:  '<svg class="i-mute" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.6v4.8a1 1 0 0 0 1 1h2.8l4.5 3.7a.75.75 0 0 0 1.2-.58V5.48a.75.75 0 0 0-1.2-.58L7.8 8.6H5a1 1 0 0 0-1 1z"/><path d="M16.2 9.3l4.6 5.4M20.8 9.3l-4.6 5.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  sound: '<svg class="i-sound" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.6v4.8a1 1 0 0 0 1 1h2.8l4.5 3.7a.75.75 0 0 0 1.2-.58V5.48a.75.75 0 0 0-1.2-.58L7.8 8.6H5a1 1 0 0 0-1 1z"/><path d="M16.4 9.2a4 4 0 0 1 0 5.6M18.9 6.9a7.3 7.3 0 0 1 0 10.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
};

function html(s){
  const at = (T_FLIP - T_A) / (T_END - T_A) * 100;
  return `<section class="wrap s2-ch">
    <div class="s2-intro">
      <span class="case-label">${H.T(s.label)}</span>
      <h2 class="s2-title">${H.T(s.title)}</h2>
      <p class="s2-text">${H.T(s.text)}</p>
    </div>
    <div class="s2-live paused" data-side="0">
      <div class="s2-stage">
        <canvas class="s2-cv" aria-hidden="true"></canvas>
        <video class="s2-video" muted playsinline preload="none" crossorigin="anonymous" poster="${url(s.posterA)}"></video>
      </div>
      <p class="s2-name">
        <span class="s2-tag s2-tag-1">${H.T(s.before)}</span>
        <span class="s2-tag s2-tag-2" aria-label="${H.T(s.after)}">${jumpy(H.pick(s.after))}</span>
      </p>
      <div class="s2-ctl">
        <button class="s2-ic s2-play" type="button" aria-label="${H.T(s.play)}">${ICON.pause}${ICON.play}</button>
        <button class="btn btn-line s2-turn" type="button">${H.T(s.turn)}</button>
        <button class="s2-ic s2-snd" type="button" aria-label="${H.T(s.soundOn)}" aria-pressed="false">${ICON.mute}${ICON.sound}</button>
      </div>
      <div class="s2-line" style="--at:${at}%">
        <span class="s2-mark"><span>${H.T(s.flipLabel)}</span></span>
        <div class="s2-bars" role="slider" tabindex="0" aria-label="${H.T(s.seek)}" aria-valuemin="0" aria-valuemax="${Math.round(T_END - T_A)}" aria-valuenow="0">
          <canvas class="s2-wave" aria-hidden="true"></canvas>
          <div class="s2-pop" aria-hidden="true"><span class="s2-frame"></span><span class="s2-time"></span></div>
          <i class="s2-head" aria-hidden="true"><b>${clock(T_A)}</b></i>
        </div>
      </div>
    </div>
  </section>`;
}

/* ================================================================
   ПЛЕЕР: один ролик, две стороны. st.side — какая сторона сейчас
   (0 — до переворота, 1 — после), st.k — сколько полуоборотов сделал
   блок (всегда крутится вперед), st.ang — его угол сейчас.
   ================================================================ */
function player(box, s){
  const $ = q => box.querySelector(q);
  const stage = $('.s2-stage'), cv = $('.s2-cv'), video = $('.s2-video');
  const barsEl = $('.s2-bars'), wave = track($('.s2-wave'));
  const pop = $('.s2-pop'), frame = $('.s2-frame'), stamp = $('.s2-time'), headEl = $('.s2-head'), headClock = headEl.firstElementChild;
  const bPlay = $('.s2-play'), bTurn = $('.s2-turn'), bSnd = $('.s2-snd');
  const quiet = still();

  const st = {
    side: 0, k: 0, ang: quiet ? 0 : -Math.PI / 2, from: 0, to: 0, t0: -1, dur: TURN, wobT: -1, wobA: 0,
    drag: null, paused: quiet, seen: false, seeking: true, seekAt: 0, goal: T_A, aim: T_A, tries: 0, t: T_A, loaded: false, dead: false,
    px: 0, py: 0, sx: 0, sy: 0,   // куда смотрит курсор (−1…1) и сглаженное значение: блок слегка поворачивается за ним
    scene: null, shownT: -1, shownX: -1,
    hx: -1, hon: false, hv: 0, intro: quiet ? 1 : 0, introT: 0,   // дорожка: где курсор, виден ли он (и сглаженное значение), появление линий
  };

  /* ---------- ролик ---------- */
  const now = () => performance.now() / 1000;
  const time = () => (st.loaded && !st.seeking) ? video.currentTime : st.t;
  const half = t => t >= T_FLIP ? 1 : 0;
  /* перемотка: цель запоминаем и ставим, когда браузер готов показать это место ролика (сервер локального превью
     не отдает ролик кусками — приходится ждать, пока он догрузится); пока цель не взята, в блоке стоит первый кадр стороны */
  const canSeek = t => { const r = video.seekable; for (let i = 0; i < r.length; i++) if (t >= r.start(i) - .05 && t <= r.end(i) + .05) return true; return false; };
  const tryGoal = () => {
    if (st.goal == null || !st.loaded || !canSeek(st.goal)) return;
    st.aim = st.goal; st.goal = null; st.seekAt = now();
    try { video.currentTime = st.aim; } catch (e) { st.seeking = false; }
  };
  const seek = t => { st.t = t; st.goal = t; st.tries = 0; st.seeking = true; st.seekAt = now(); tryGoal(); };
  /* если сервер не умеет отдавать ролик кусками (так устроено локальное превью), перемотать его нельзя:
     тогда ролик скачивается целиком и играет из памяти — так перемотка работает где угодно */
  let whole = '';
  const takeWhole = () => {
    if (whole || st.dead) return;
    whole = 'wait';
    fetch(video.currentSrc || video.src).then(r => r.blob()).then(b => {
      if (st.dead) return;
      whole = URL.createObjectURL(b); st.loaded = false;
      video.src = whole; video.load(); sync();
    }).catch(() => {});
  };
  video.addEventListener('loadedmetadata', () => {
    const r = video.seekable, end = r.length ? r.end(r.length - 1) : 0;
    if (!whole && end < T_END) { takeWhole(); return; }
    st.loaded = true; if (st.goal == null) seek(st.t); else tryGoal();
  });
  ['progress', 'canplaythrough', 'durationchange'].forEach(ev => video.addEventListener(ev, tryGoal));
  video.addEventListener('seeked', () => {
    if (st.goal != null) return;
    if (Math.abs(video.currentTime - st.aim) > 1 && st.tries++ < 20) { st.goal = st.aim; setTimeout(tryGoal, 400); return; }   // не попали — пробуем еще раз
    st.seeking = false; wake();
  });
  const sync = () => {
    const on = st.seen && !st.paused && !st.dead;
    box.classList.toggle('paused', st.paused);
    bPlay.setAttribute('aria-label', H.T(st.paused ? s.play : s.pause));
    if (on) { if (video.src) video.play().catch(() => {}); }
    else video.pause();
    wake();
  };
  // ролик начинает грузиться, когда глава подъезжает к экрану
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return;
    o.disconnect();
    video.preload = 'auto'; video.src = url(s.film); video.load();
    frame.style.backgroundImage = `url('${H.base}img/showreel/frames.webp')`;
    sync();
  }, { rootMargin: '500px 0px' }).observe(box);

  /* ---------- переворот ---------- */
  const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const turnTo = k => {
    st.k = k; st.from = st.ang; st.to = k * Math.PI; st.wobT = -1;
    if (quiet) { st.ang = st.to; st.t0 = -1; }
    else { st.t0 = now(); st.dur = TURN * clamp(Math.abs(st.to - st.from) / Math.PI, .5, 1.3); }
    wake();
  };
  const setSide = side => {
    if (side === st.side) return;
    st.side = side; box.dataset.side = side;
    turnTo(st.k + 1);
  };
  // перевернуть самой: ролик прыгает в начало другой стороны
  const flipByHand = () => { const side = 1 - st.side; seek(side ? T_B : T_A); setSide(side); };

  /* ---------- сцена ---------- */
  let raf = 0, last = 0;
  const wake = () => { if (!raf && st.seen && !st.dead) raf = requestAnimationFrame(loop); };
  function loop(ms){
    raf = 0;
    if (st.dead) return;
    if (!cv.isConnected) { kill(); return; }
    const t = ms / 1000, dt = last ? Math.min(.05, t - last) : 0; last = t;
    let busy = false;

    // ролик ведет блок: за полпереворота до склейки он начинает поворачиваться и в миг склейки стоит ребром
    const vt = time(), playing = st.loaded && !video.paused;
    if (st.goal != null) tryGoal();
    else if (st.seeking && t - st.seekAt > 2.5) st.seeking = false;
    if (playing && !st.drag && !st.seeking) {
      if (vt >= T_END) { seek(T_A); }
      else {
        const lead = quiet ? 0 : TURN / 2;
        const want = (vt >= T_FLIP - lead && vt < T_END - lead) ? 1 : 0;
        if (want !== st.side) setSide(want);
      }
      busy = true;
    }

    // угол блока: переворот по времени, в конце он чуть покачивается, вставая на место, как тяжелая вещь
    if (!st.drag) {
      if (st.t0 >= 0) {
        const u = (t - st.t0) / st.dur;
        if (u >= 1) { st.ang = st.to; st.t0 = -1; st.wobT = t; st.wobA = .022 * Math.sign(st.to - st.from || 1); }
        else st.ang = mix(st.from, st.to, ease(u));
        busy = true;
      }
    }
    let wob = 0;
    if (st.wobT >= 0) {
      const w = t - st.wobT;
      if (w > 1.4) st.wobT = -1; else { wob = st.wobA * Math.exp(-5.2 * w) * Math.sin(9.5 * w); busy = true; }
    }
    st.sx += (st.px - st.sx) * Math.min(1, dt * 5); st.sy += (st.py - st.sy) * Math.min(1, dt * 5);
    if (Math.abs(st.px - st.sx) + Math.abs(st.py - st.sy) > .002) busy = true;

    // дорожка: линии вырастают при первом появлении, курсор проявляется плавно
    if (st.intro < 1) { if (!st.introT) st.introT = t; st.intro = Math.min(1, (t - st.introT) / 1.3); busy = true; }
    const hTo = st.hon ? 1 : 0;
    if (st.hv !== hTo) { st.hv = quiet || Math.abs(hTo - st.hv) < .01 ? hTo : st.hv + (hTo - st.hv) * Math.min(1, dt * 9); busy = true; }
    ui(vt);
    wave.draw(vt, st.hv, st.hx, st.intro);
    if (st.scene) st.scene.draw(t, st.ang + wob, vt);
    if (!quiet || busy) { if (st.seen) raf = requestAnimationFrame(loop); }
  }

  // отметка времени на дорожке
  function ui(vt){
    const sec = Math.floor(vt);
    if (sec !== st.shownT) {
      st.shownT = sec; headClock.textContent = clock(vt);
      barsEl.setAttribute('aria-valuenow', Math.round(clamp(vt - T_A, 0, T_END - T_A)));
      barsEl.setAttribute('aria-valuetext', clock(vt));
    }
    const x = clamp((vt - T_A) / (T_END - T_A), 0, 1) * 100;
    if (Math.abs(x - st.shownX) > .02) { st.shownX = x; headEl.style.left = x + '%'; headEl.classList.toggle('a', vt >= T_FLIP); }
  }

  function kill(){
    if (st.dead) return;
    st.dead = true;
    try { video.pause(); video.removeAttribute('src'); video.load(); } catch (e) {}
    if (whole && whole !== 'wait') URL.revokeObjectURL(whole);
    if (st.scene) st.scene.dispose();
  }

  // сцена живет, только пока глава на экране; ушла с экрана — ролик на паузе (и звук вместе с ним)
  let gone = 0;
  new IntersectionObserver(([e]) => {
    st.seen = e.isIntersecting; last = 0;
    if (st.seen) {
      clearTimeout(gone);
      if (st.ang < -1 && st.t0 < 0 && st.scene) turnTo(0);   // первое появление: блок лежит плашмя и встает лицом
    } else gone = setTimeout(() => { if (!cv.isConnected) kill(); }, 1500);
    sync();
  }, { rootMargin: '0px' }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (document.hidden && !st.dead) video.pause(); else sync(); });

  build(st, stage, cv, video, s).then(sc => {
    if (!sc) { stage.classList.add('s2-flat'); st.ang = 0; return; }   // объем не завелся — обычный ролик на месте блока
    st.scene = sc; stage.classList.add('live');
    if (st.seen && st.ang < -1) turnTo(0);
    wake(); if (!st.seen || quiet) sc.draw(now(), st.ang, time());
  });

  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) box.s2 = st;   // только на локальном превью: состояние плеера для проверки

  /* ---------- управление ---------- */
  bPlay.addEventListener('click', () => { st.paused = !st.paused; sync(); });
  bTurn.addEventListener('click', flipByHand);
  bSnd.addEventListener('click', () => {
    video.muted = !video.muted;
    const on = !video.muted;
    box.classList.toggle('sound', on);
    bSnd.setAttribute('aria-pressed', on); bSnd.setAttribute('aria-label', H.T(on ? s.soundOff : s.soundOn));
    if (on && st.paused) { st.paused = false; sync(); }
  });

  // блок можно перевернуть рукой: тянем мышью вверх или вниз; простое нажатие — пауза
  stage.addEventListener('pointerdown', e => {
    if (e.button || stage.classList.contains('s2-flat')) return;
    st.drag = { y: e.clientY, a: st.ang, moved: false, touch: e.pointerType !== 'mouse', id: e.pointerId };
    if (!st.drag.touch) stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e => {
    const d = st.drag;
    if (!d || d.touch) return;   // на сенсорном экране вертикальный жест — это прокрутка страницы, переворот — кнопкой
    const dy = e.clientY - d.y;
    if (!d.moved && Math.abs(dy) < 6) return;
    d.moved = true; stage.classList.add('grab');
    st.t0 = -1; st.wobT = -1;
    st.ang = d.a + dy / Math.max(160, stage.clientHeight * .55) * Math.PI;
    wake();
  });
  const drop = e => {
    const d = st.drag; if (!d) return;
    st.drag = null; stage.classList.remove('grab');
    if (!d.moved) { if (e.type === 'pointerup') { st.paused = !st.paused; sync(); } return; }
    const k = Math.round(st.ang / Math.PI), side = ((k % 2) + 2) % 2;
    if (side !== st.side) { st.side = side; box.dataset.side = side; seek(side ? T_B : T_A); }
    turnTo(k);
  };
  stage.addEventListener('pointerup', drop);
  stage.addEventListener('pointercancel', drop);
  box.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = stage.getBoundingClientRect();
    st.px = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); st.py = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1);
    wake();
  });
  box.addEventListener('pointerleave', () => { st.px = st.py = 0; wake(); });

  /* ---------- дорожка: наведение показывает кадр, нажатие перематывает ---------- */
  const span = T_END - T_A;
  const at = e => { const r = barsEl.getBoundingClientRect(); return { x: clamp(e.clientX - r.left, 0, r.width), w: r.width }; };
  const show = e => {
    const { x, w } = at(e), t = T_A + x / w * span;
    st.hx = x; st.hon = true;
    frameAt(frame, clamp(Math.floor(t * 2), 0, COLS * ROWS - 1)); stamp.textContent = clock(t);
    // окно с кадром — в пустой половине дорожки: у первой стороны под осью, у второй над ней
    const pw = pop.offsetWidth;
    pop.style.left = clamp(x - pw / 2, 0, w - pw) + 'px';
    pop.classList.toggle('low', t >= T_FLIP);
    box.classList.add('hov');
    wake();
    return t;
  };
  const hide = () => { st.hon = false; box.classList.remove('hov'); wake(); };
  const jump = t => { t = clamp(t, T_A, T_END - .5); seek(t); setSide(half(t)); wake(); };
  barsEl.addEventListener('pointermove', show);
  barsEl.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(); });
  barsEl.addEventListener('click', e => { jump(show(e)); if (matchMedia('(hover: none)').matches) setTimeout(hide, 1200); });
  barsEl.addEventListener('keydown', e => {
    const d = e.key === 'ArrowRight' ? 2 : e.key === 'ArrowLeft' ? -2 : 0;
    if (!d) return;
    e.preventDefault(); jump(time() + d);
  });
  new ResizeObserver(() => { if (wave.size()) wave.draw(time(), st.hv, st.hx, st.intro); }).observe(barsEl);
  wave.draw(time(), 0, 0, st.intro);
}

/* ================================================================
   ДОРОЖКА — лента из тонких линий: четыре на секунду (на планшете и
   телефоне реже, чтобы не слиплись). Высота линии — громкость музыки,
   цвет — главный цвет кадра. Около склейки лента перекручивается
   на пол-оборота, как и блок: линии сходятся к оси и дальше идут вниз.
   У отметки времени и под курсором линии подрастают, как под линзой.
   ================================================================ */
function track(cvs){
  const g = cvs.getContext('2d');
  const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  let w = 0, h = 0, n = 0, step = 1, L = [], col = [], axis = '#ccc';
  const size = () => {
    const cw = cvs.clientWidth, ch = cvs.clientHeight;
    if (!cw || !ch) return false;
    const dpr = Math.min(2, devicePixelRatio || 1);
    w = cw; h = ch; cvs.width = Math.round(w * dpr); cvs.height = Math.round(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    step = w < 520 ? 3 : w < 880 ? 2 : 1;
    const i0 = Math.round(T_A * HZ), i1 = Math.round(T_END * HZ);
    n = Math.floor((i1 - i0) / step); L = []; col = [];
    const dark = theme.dark;
    for (let k = 0; k < n; k++) {
      let sum = 0; for (let j = 0; j < step; j++) sum += LOUD[i0 + k * step + j];
      L.push(sum / step / 100);
      const i = i0 + k * step + (step >> 1), c = [0, 2, 4].map(o => parseInt(COLORS.substr(i * 6 + o, 2), 16));
      // чтобы линия не пропала на фоне страницы: почти черный кадр на темной странице светлеет, почти белый на белой — темнеет
      const lum = (.299 * c[0] + .587 * c[1] + .114 * c[2]) / 255, add = dark ? Math.max(0, .26 - lum) : Math.min(0, .8 - lum);
      col.push(`rgb(${c.map(v => Math.round(clamp(v + add * 255, 0, 255))).join(',')})`);
    }
    axis = getComputedStyle(cvs).getPropertyValue('--line').trim() || (dark ? '#333' : '#ddd');
    return true;
  };
  /* vt — время ролика; hov — насколько виден курсор (0…1), hx — где он; intro — появление (0…1): линии вырастают слева направо */
  const draw = (vt, hov, hx, intro) => {
    if (!w && !size()) return;
    g.clearRect(0, 0, w, h);
    const y0 = Math.round(h / 2) + .5, A = h / 2 - 3, pitch = w / n, lw0 = clamp(pitch * .44, 1.1, 2.1);
    const px = clamp((vt - T_A) / (T_END - T_A), 0, 1) * w, span = T_END - T_A;
    g.globalAlpha = 1; g.strokeStyle = axis; g.lineWidth = 1; g.lineCap = 'butt';
    g.beginPath(); g.moveTo(0, y0); g.lineTo(w, y0); g.stroke();
    g.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const x = (k + .5) * pitch, t = T_A + (k + .5) / n * span;
      const ph = Math.PI * smooth((t - T_FLIP + TWIST) / (2 * TWIST)), tw = Math.cos(ph), lean = Math.sin(ph) * .5;   // лента: 1 — лицом, −1 — оборотом; в перекруте линии видны сбоку
      const gp = Math.exp(-(((x - px) / 20) ** 2));
      const gh = hov > 0 ? Math.exp(-(((x - hx) / 28) ** 2)) * hov : 0;
      const far = hov > 0 ? 1 - hov * .62 * (1 - Math.exp(-(((x - hx) / 54) ** 2))) : 1;
      const e = 1 - (1 - clamp(intro * 1.6 - x / w * .6, 0, 1)) ** 3;
      const len = Math.max(2, L[k] * A * .78 * (1 + gp * .14 + gh * .28)) * e;
      g.globalAlpha = far * e;
      g.strokeStyle = col[k]; g.lineWidth = lw0 * (1 + gp * .9 + gh * .8);
      g.beginPath(); g.moveTo(x, y0); g.lineTo(x + len * lean, y0 - len * tw); g.stroke();
    }
    g.globalAlpha = 1;
  };
  return { draw, size };
}

/* ================================================================
   СЦЕНА: объемный матовый блок (с лица — первая половина ролика,
   с оборота — вторая). Холст прозрачный — под сценой сама страница,
   на ней лежит только тень блока (в темной версии — еще слабый отсвет
   экрана). Бликов и отражений нет: кадр светится сам, торцы — цвета
   кромки кадра, вытянутые в глубину и освещенные как у бруска
   (верх светлее, бока темнее). Блок развернут и снят чуть сверху,
   чтобы торцы были видны всегда.
   ================================================================ */
async function build(st, stage, cv, video, s){
  let T;
  try { T = await three(); } catch (e) { console.warn('шоурил: объемная сцена не загрузилась', e); return null; }
  if (st.dead || !cv.isConnected) return null;
  readTheme();
  const dark = theme.dark;
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { console.warn('шоурил: WebGL недоступен', e); return null; }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(10, 2, 1, 80);

  /* блок: пропорции кадра 1280 × 544, высота 2; D — толщина, E — фаска ребра, R — скругление углов.
     Толщина большая и блок развернут: торцы видны всегда — это предмет, а не плашка */
  const W = 2 * 1280 / 544, HH = 2, D = .92, E = .028, R = .085, HD = D / 2, YAW = -.36;
  const sh = new T.Shape(), a = W / 2 - E, b = HH / 2 - E, r = R - E;
  sh.moveTo(-a + r, -b); sh.lineTo(a - r, -b); sh.absarc(a - r, -b + r, r, -Math.PI / 2, 0);
  sh.lineTo(a, b - r); sh.absarc(a - r, b - r, r, 0, Math.PI / 2);
  sh.lineTo(-a + r, b); sh.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI);
  sh.lineTo(-a, -b + r); sh.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
  const geo = new T.ExtrudeGeometry(sh, { depth: D - 2 * E, bevelEnabled: true, bevelThickness: E, bevelSize: E, bevelSegments: 4, curveSegments: 10 });
  geo.translate(0, 0, -(D - 2 * E) / 2);

  const loader = new T.TextureLoader(); loader.setCrossOrigin('anonymous');
  let dirty = () => {};
  const flat = t => { t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; return t; };   // цвет раскодирует сам шейдер
  const texA = flat(loader.load(url(s.posterA), () => dirty())), texB = flat(loader.load(url(s.posterB), () => dirty()));
  const vtex = flat(new T.VideoTexture(video));

  /* материал блока, матовый, без бликов. Лицо и оборот — кадр как есть (экран светится сам).
     Торцы — крайние пиксели кадра, вытянутые в глубину: спереди цвета этой стороны ролика, к обороту они
     перетекают в цвета второй стороны. Торцы освещены как у настоящего бруска: верх светлее, бока темнее */
  const skin = new T.ShaderMaterial({
    uniforms: {
      mapA: { value: texA }, mapB: { value: texB },
      half2: { value: new T.Vector2(W / 2, HH / 2) }, hd: { value: HD },
      light: { value: new T.Vector3(-.3, .86, .42).normalize() }, lo: { value: dark ? .5 : .6 },
    },
    vertexShader: `varying vec3 vP, vN, vNW;
      void main(){ vP = position; vN = normal; vNW = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform sampler2D mapA, mapB; uniform vec2 half2; uniform float hd, lo; uniform vec3 light;
      varying vec3 vP, vN, vNW;
      vec3 toLin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
      // цвет кромки кадра: чуть отступив от края и усреднив вдоль него — полосы получаются чистыми, без шума
      vec3 rim(sampler2D m, vec2 uv, vec2 dir){
        vec3 c = vec3(0.);
        for (int i = -3; i <= 3; i++) c += toLin(texture2D(m, clamp(uv + dir * float(i) * .0045, .003, .997)).rgb);
        return c / 7.;
      }
      void main(){
        vec3 n = normalize(vN), an = abs(n);
        vec2 uv = vP.xy / (half2 * 2.) + .5;
        vec3 col;
        if (an.z > .72) {
          col = n.z > 0. ? toLin(texture2D(mapA, uv).rgb) : toLin(texture2D(mapB, vec2(uv.x, 1. - uv.y)).rgb);   // оборот перевернут вокруг горизонтальной оси
        } else {
          vec2 e = uv, dir;
          if (an.x > an.y) { e.x = n.x > 0. ? .975 : .025; dir = vec2(0., 1.); }
          else { e.y = n.y > 0. ? .96 : .04; dir = vec2(1., 0.); }
          vec3 a = rim(mapA, e, dir), b = rim(mapB, vec2(e.x, 1. - e.y), dir);
          col = mix(a, b, smoothstep(.1, .9, .5 - vP.z / (2. * hd)));
          col *= mix(lo, 1.03, dot(normalize(vNW), light) * .5 + .5);
        }
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const rig = new T.Group(), block = new T.Mesh(geo, skin);
  rig.add(block); scene.add(rig);

  /* страница под блоком: тень (плотная у самого основания, дальше — еле заметная) и цветной отсвет ролика.
     Отсвет — настоящее отражение, сильно размытое: блок снимает вторая камера, отраженная от пола */
  const rt = new T.WebGLRenderTarget(512, 256, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, type: T.HalfFloatType });
  const vcam = new T.PerspectiveCamera(), tm = new T.Matrix4();
  const floorG = new T.PlaneGeometry(W * 3.2, 16); floorG.rotateX(-Math.PI / 2);
  const floorM = new T.ShaderMaterial({
    uniforms: { map: { value: rt.texture }, tm: { value: tm }, eye: { value: new T.Vector3() }, texel: { value: new T.Vector2(1 / 512, 1 / 256) },
      foot: { value: new T.Vector2(W / 2, HD) }, lift: { value: 0 }, yaw: { value: YAW }, touch: { value: E },
      k: { value: dark ? .3 : 0 }, hmax: { value: .9 }, shade: { value: dark ? .7 : 1 } },
    vertexShader: `uniform mat4 tm; varying vec4 vUv; varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vUv = tm * w; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 eye; uniform vec2 foot, texel; uniform float lift, yaw, k, hmax, shade, touch; varying vec4 vUv; varying vec3 vW;
      float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
      void main(){
        // отсвет: чем выше точка блока, которая отражается в этом месте, тем он слабее и мягче
        float ho = vW.z * eye.y / max(eye.z - vW.z, .001);
        float u = clamp(ho / hmax, 0., 1.);
        float fade = (1. - u) * (1. - u) * smoothstep(-.02, .14, vW.z);
        vec2 uv = vUv.xy / vUv.w;
        float lod = mix(2.4, 4.8, u); vec2 rr = texel * exp2(lod) * 1.3;
        vec4 acc = textureLod(map, uv, lod) * 2.;
        for (int i = 0; i < 8; i++) { float an = float(i) * .7854; acc += textureLod(map, uv + vec2(cos(an), sin(an)) * rr, lod); }
        acc /= 10.;
        float al = clamp(acc.a, 0., 1.), a = al * k * fade;
        // тень: след блока на странице, повернутый вместе с ним
        float cy = cos(yaw), sy = sin(yaw);
        vec2 q = vec2(cy * vW.x - sy * vW.z, sy * vW.x + cy * vW.z);
        float dc = box(q, vec2(foot.x - touch, max(foot.y - touch, .02)), .02), d = max(box(q, foot, .03), 0.);
        float contact = (1. - smoothstep(-.02, .09 + lift * 1.8, dc)) * .42 / (1. + lift * 9.);
        float wide = exp(-d * d * (3.4 - 1.6 * min(lift * 6., 1.))) * .2 / (1. + lift * 1.2);
        float sh = clamp(contact + wide, 0., 1.) * shade;
        gl_FragColor = vec4(acc.rgb / max(acc.a, .001), 1.);
        #include <colorspace_fragment>
        gl_FragColor = vec4(clamp(gl_FragColor.rgb, 0., 1.) * a * (1. - sh), sh + a * (1. - sh));
      }`,
    transparent: true, depthWrite: false, premultipliedAlpha: true,
  });
  const floor = new T.Mesh(floorG, floorM); floor.position.set(0, .002, 3.4); floor.renderOrder = 2; scene.add(floor);
  const pos = new T.Vector3(), dir = new T.Vector3(), up = new T.Vector3(), look = new T.Vector3();
  const shoot = () => {
    camera.updateMatrixWorld();
    pos.setFromMatrixPosition(camera.matrixWorld);
    dir.set(0, 0, -1).transformDirection(camera.matrixWorld); up.set(0, 1, 0).transformDirection(camera.matrixWorld);
    vcam.position.set(pos.x, -pos.y, pos.z); vcam.up.set(up.x, -up.y, up.z);
    look.set(pos.x + dir.x, -(pos.y + dir.y), pos.z + dir.z); vcam.lookAt(look);
    vcam.projectionMatrix.copy(camera.projectionMatrix); vcam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    vcam.updateMatrixWorld();
    tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
    floorM.uniforms.eye.value.copy(pos);
    floor.visible = false;
    renderer.setRenderTarget(rt); renderer.render(scene, vcam); renderer.setRenderTarget(null);
    floor.visible = true;
  };

  /* кадр: блок целиком, над ним воздух на подъем при перевороте, под ним — тень и отсвет */
  const DIST = 11, TOP = HH + .86, LOW = -.62;
  let ok = false, mid = 1, camY = 2;
  const size = () => {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return false;
    renderer.setSize(w, h, false);
    const d = renderer.getPixelRatio() * .5, rw = Math.max(64, Math.round(w * d)), rh = Math.max(64, Math.round(h * d));
    rt.setSize(rw, rh); floorM.uniforms.texel.value.set(1 / rw, 1 / rh);
    const need = Math.max(TOP - LOW, W * 1.2 / (w / h));
    mid = TOP - need / 2; camY = mid + 2.7;
    camera.aspect = w / h; camera.fov = 2 * Math.atan(need / 2 / DIST) * 180 / Math.PI;
    camera.updateProjectionMatrix();
    return ok = true;
  };

  let dead = false, lastArgs = [0, 0, T_A];
  const draw = (t, ang, vt) => {
    if (dead) return;
    lastArgs = [t, ang, vt];
    if (!ok && !size()) return;
    // на стороне идет ролик, только если он сейчас про эту сторону; иначе на ней стоит первый кадр стороны
    const liveSide = (st.loaded && !st.seeking && video.readyState >= 2) ? (video.currentTime >= T_FLIP ? 1 : 0) : -1;
    skin.uniforms.mapA.value = liveSide === 0 ? vtex : texA; skin.uniforms.mapB.value = liveSide === 1 ? vtex : texB;
    // блок стоит на странице; переворачиваясь, приподнимается ровно настолько, чтобы не задеть ее
    const c = Math.abs(Math.cos(ang)), sn = Math.abs(Math.sin(ang)), low = c * HH / 2 + sn * HD;
    const y = Math.max(HH / 2, low) + .13 * sn * sn;
    block.rotation.x = ang;
    rig.rotation.y = YAW + st.sx * .13;     // блок слегка поворачивается за курсором
    rig.position.y = y;
    camera.position.set(0, camY - st.sy * .3, DIST); camera.lookAt(0, mid, 0);
    floorM.uniforms.foot.value.set(W / 2, c * HD + sn * HH / 2);
    floorM.uniforms.lift.value = y - low; floorM.uniforms.yaw.value = rig.rotation.y;
    if (floorM.uniforms.k.value > 0) shoot();
    renderer.render(scene, camera);
  };
  dirty = () => { if (!dead) draw(...lastArgs); };
  new ResizeObserver(() => { if (!dead && size()) draw(...lastArgs); }).observe(cv);
  size();
  return {
    draw,
    dispose(){ if (dead) return; dead = true; [texA, texB, vtex, rt, geo, floorG, skin, floorM].forEach(x => x && x.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
}

/* ---------- запуск ---------- */
let cssReady;
function loadCSS(base){
  if (!cssReady) cssReady = new Promise(res => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = base + 'showreel2.css?v=' + VERS;
    l.onload = l.onerror = res; document.body.appendChild(l);   // в конец body: стили кейса идут после style.css
  });
  return cssReady;
}

export async function mountShowreel2(mount, p, helpers){
  H = helpers;
  await loadCSS(H.base);
  if (!mount.isConnected) return;   // кейс успели закрыть
  const s = p.sides;
  mount.innerHTML = html(s);
  gradientLetters(mount.querySelector('.s2-tag-2'));
  player(mount.querySelector('.s2-live'), s);
}
