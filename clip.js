/* ================================================================
   КЕЙС «МУЗЫКАЛЬНЫЙ КЛИП» (поле clip у проекта)
   Песня и клип, сделанные нейросетями. В шапке — петля из клипа
   (поле clipHero). Главы: история — «лестница», в кадре которой идет
   сам клип; голос — путь звука одной картинкой (диктофон, модель,
   песня); лицо — портрет проявляется из шума по 120 клеткам
   (120 фотографий для обучения); коллаж кадров, которые не вошли
   в монтаж; клип — плеер без рамки с лентой из двух дорожек:
   цветное — реальная жизнь, черно-белое — воображаемый мир; альбом.
   Тексты и адреса файлов — в content.js, оформление — clip.css.
   Фон и шрифты — сайта. Ничего не завязано на прокрутку: живое идет
   по времени. Классы новых блоков — с приставкой c2-.
   ================================================================ */
let H;   // помощники из app.js: T (типограф), pick, openViewer, base

const VERS = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? Date.now() : Math.floor(Date.now() / 36e5);
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// блок рядом с экраном: с запасом — грузим заранее, без запаса — играем
const near = (el, pad = 0) => { const r = el.getBoundingClientRect(); return r.bottom > -pad && r.top < innerHeight + pad; };

const head = ch => `<div class="cl-head">
  <span class="case-label cl-label">${H.T(ch.label)}</span>
  <h2 class="cl-title">${H.T(ch.title)}</h2>
  ${ch.text ? `<p class="cl-text">${H.T(ch.text)}</p>` : ''}
</div>`;
const cap = t => t ? `<p class="cl-cap">${H.T(t)}</p>` : '';
// узкий экран (телефон): роликам — легкие копии (-s)
const narrow = () => matchMedia('(max-width:760px)').matches;
// один раз, когда блок впервые показался на экране
const onceSeen = (el, cb) => {
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); cb(); } }, { rootMargin: '0px 0px -20% 0px' });
  io.observe(el);
};

/* ---------- данные песни и клипа (посчитаны по настоящим файлам) ---------- */
// громкость аранжировки (260 отрезков на 2:46) и голоса, спетого моделью (140 отрезков), от 0 до 100 — по wav-файлам песни
const ENV = { arr: [31,23,23,19,17,25,25,22,25,26,31,30,27,23,26,23,29,29,24,22,18,29,12,56,12,40,36,43,46,22,38,0,43,38,52,49,16,38,45,36,14,36,47,58,51,52,66,45,71,48,66,9,30,62,34,58,19,25,21,21,20,16,14,8,62,47,70,70,43,73,64,69,60,66,67,68,60,67,66,27,62,54,67,65,38,57,75,74,72,85,67,85,90,78,72,57,78,69,83,65,68,66,79,79,68,68,39,51,42,41,42,37,35,41,35,26,36,17,45,41,42,47,21,39,37,35,17,23,71,42,21,0,66,55,61,56,53,63,42,59,31,30,25,21,17,17,4,0,9,3,78,35,75,74,24,67,70,72,75,51,74,57,79,54,61,14,56,44,28,25,20,83,90,79,84,70,65,88,82,81,81,94,88,80,76,76,56,66,79,84,74,54,61,11,14,16,12,10,16,15,16,7,5,26,26,24,19,20,33,34,29,28,23,21,29,33,31,10,17,31,34,35,30,32,34,31,31,15,11,12,14,16,14,9,1,90,62,93,100,47,72,90,94,92,86,90,80,87,79,86,73,91,86,90,60,33,71,10,8,4],
  vox: [43,51,44,48,57,48,39,39,31,45,58,64,80,60,80,72,95,78,78,70,71,100,88,78,90,72,59,70,74,55,82,80,84,53,75,60,73,65,73,66,62,73,66,67,66,80,54,51,52,42,49,50,52,48,42,50,79,77,66,56,85,80,72,72,64,68,50,62,93,72,75,77,86,81,57,81,74,54,78,35,67,61,70,62,72,72,57,69,74,71,68,69,32,42,44,32,47,54,43,44,50,41,66,78,75,70,77,83,72,70,79,94,84,96,67,31,36,62,5,12,63,41,48,53,52,63,38,38,49,50,42,37,13,41,60,27,51,57,2,0] };


const ICON = {
  play:  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/></svg>',
  sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9.5v5h3.6L11 18.5v-13L6.6 9.5z"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M14.5 8.8a4.6 4.6 0 0 1 0 6.4M17 6.3a8.2 8.2 0 0 1 0 11.4"/></svg>',
  mute:  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9.5v5h3.6L11 18.5v-13L6.6 9.5z"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M15 9.5l5 5M20 9.5l-5 5"/></svg>',
  full:  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
};

/* ---------- шапка: петля из клипа (кнопки «смотреть» нет: плеер ниже, просьба 30.12); на телефоне — легкая копия ---------- */
function mountHero(mount, c){
  const body = mount.closest('.case-body') || mount;
  const hero = body.parentElement?.querySelector('.case-hero');
  if (!hero) return;
  hero.innerHTML = `<video class="c2-hero-v" muted loop playsinline preload="auto" poster="${c.poster}" src="${narrow() && c.srcS || c.src}" aria-hidden="true" disablepictureinpicture></video>`;
  const v = hero.querySelector('video');
  v.muted = true;   // одного атрибута телефону мало — ролик сам не стартует
  const tick = () => {
    if (!v.isConnected) return clearInterval(t);
    if (near(v) && !still()) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause();
  };
  const t = setInterval(tick, 500); tick();
}

/* ---------- коллаж дублей: пока кейс листают — кадры черно-белые, остановились — цвет (только коллаж: на всей странице Даше было странно, 30.12) ---------- */
function liveLaw(mount){
  const sc = mount.closest('.case');
  if (!sc || still()) return;
  let idle = 0;
  const stop = () => sc.classList.remove('c2-moving');
  const onScroll = () => {
    if (!mount.isConnected) { sc.removeEventListener('scroll', onScroll); return stop(); }
    sc.classList.add('c2-moving');
    clearTimeout(idle); idle = setTimeout(stop, 320);
  };
  sc.addEventListener('scroll', onScroll, { passive: true });
}

// на превью с ?comments: пока ставят метку или пишут комментарий, у <html> класс kc-hold — живые блоки не переключаются
const kcHold = () => document.documentElement.classList.contains('kc-hold');

/* ---------- история: спуск по лестнице, вместо стоп-кадров — сам клип ---------- */
// один ролик из восьми этапов подряд (worlds.t — секунда, с которой начинается этап); ступень — по времени ролика
function storyHTML(ch, s){
  const items = ch.worlds.items, n = items.length;
  return `<div class="cl-worlds c2-story" style="--n:${n}">
    <div class="cl-w-frame"><video muted loop playsinline preload="none" poster="${s.poster}" data-src="${s.src}" data-src-s="${s.srcS || s.src}" aria-hidden="true" disablepictureinpicture></video>
      <p class="cl-w-deep">${H.T(ch.worlds.deep || '')}</p></div>
    <ol class="cl-stairs">${items.map((x, i) =>
      `<li style="--i:${i}"${x.deep ? ' data-deep' : ''}${i ? '' : ' class="on"'}><button aria-pressed="${!i}"><i class="cl-st-step"></i><span class="cl-st-name">${H.T(x.name)}</span></button></li>`).join('')}</ol>
    <div class="cl-w-texts">${items.map((x, i) =>
      `<p class="cl-w-text${i ? '' : ' on'}"><b>${H.T(x.name)}</b> ${H.T(x.text)}${x.door ? ` <button class="link cl-door" data-to="${x.door[0]}">${H.T(x.door[1])}</button>` : ''}</p>`).join('')}</div>
  </div>`;
}
function liveStory(box, s){
  const w = box.querySelector('.cl-worlds'), v = w.querySelector('video');
  const steps = [...w.querySelectorAll('.cl-stairs li')], texts = [...w.querySelectorAll('.cl-w-text')];
  const T0 = s.t, n = T0.length, endOf = k => k + 1 < n ? T0[k + 1] : s.end;
  v.muted = true;
  let cur = -1, hold = -1;
  const show = k => {
    if (k === cur) return; cur = k;
    steps.forEach((li, i) => { li.classList.toggle('on', i === k); li.firstElementChild.setAttribute('aria-pressed', i === k); });
    texts.forEach((p, i) => p.classList.toggle('on', i === k));
    w.style.setProperty('--k', k);
    w.classList.toggle('deep', steps[k].hasAttribute('data-deep'));   // в самой глубине — подпись про темноту
  };
  const stageAt = t => { let k = 0; for (let i = 0; i < n; i++) if (t >= T0[i] - .02) k = i; return k; };
  const load = () => { if (!v.src) v.src = narrow() ? v.dataset.srcS : v.dataset.src; };
  const seek = k => { load(); const go = () => { v.currentTime = T0[k] + .03; }; v.readyState >= 1 ? go() : v.addEventListener('loadedmetadata', go, { once: true }); show(k); };
  // наведение на ступень — ролик крутит только ее этап; ушли с лестницы — спуск идет дальше
  steps.forEach((li, i) => {
    li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hold = i; seek(i); } });
    li.addEventListener('click', () => { hold = i; seek(i); });
  });
  w.querySelector('.cl-stairs').addEventListener('pointerleave', () => { hold = -1; });
  // дверь в тексте этапа — прокрутка к главе, куда она ведет (ссылки с # перехватываются, поэтому кодом)
  box.addEventListener('click', e => {
    const d = e.target.closest('.cl-door'); if (!d) return;
    const to = box.closest('.cl').querySelector(`.cl-${d.dataset.to}-ch`); if (!to) return;
    const sc = box.closest('.case');
    if (sc) sc.scrollBy({ top: to.getBoundingClientRect().top - 40, behavior: still() ? 'auto' : 'smooth' });
    else to.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' });
  });
  show(0);
  const tick = () => {
    if (!v.isConnected) return clearInterval(t);
    if (near(v, 400)) load();
    if (near(v) && !still() && !kcHold()) { if (v.paused && v.src) v.play().catch(() => {}); } else if (!v.paused) v.pause();
    if (!v.src || v.readyState < 1 || kcHold()) return;
    const now = v.currentTime;
    if (hold >= 0 && (now >= endOf(hold) - .08 || now < T0[hold] - .1)) v.currentTime = T0[hold] + .03;
    show(hold >= 0 ? hold : stageAt(now));
  };
  const t = setInterval(tick, 80); tick();
}

/* ---------- голос: путь звука одной картинкой — диктофон → модель голоса → песня ---------- */
// Две ленты из тонких линий текут слева направо. Верхняя — голос: слева запись на диктофон (неровная, с шумом комнаты),
// в рамке посередине модель раскладывает ее на точки, справа выходит чистый голос. Нижняя — аранжировка (синяя).
// Справа ленты сходятся в одну — песню. Звука и кнопок нет (просьба 30.12); слов — четыре коротких подписи:
// прежние пояснения между дорожками и строка под ними сняты («слишком много текста, и еще и непонятного», комментарий 31.12).
// Волны аранжировки и голоса модели настоящие (ENV); у записи на диктофон та же партия, шум и неровность добавлены кодом.
const V_REC = .34, V_MOD = .50, V_EDGE = .04, V_JOIN = [.63, .79];   // границы по ширине: запись | модель | чистый голос; где ленты сходятся
function voiceHTML(v){
  const lab = k => `<span class="c2-v-lab" data-k="${k}">${H.T(v[k])}</span>`;
  return `<div class="c2-voice" style="--v-mod:${((V_REC + V_EDGE / 2 + V_MOD + V_EDGE / 2) / 2 * 100).toFixed(1)}%">
    <div class="c2-v-top">${lab('rec')}${lab('model')}${lab('song')}</div>
    <canvas aria-hidden="true"></canvas>
    <div class="c2-v-bot">${lab('arr')}</div>
  </div>`;
}
function liveVoice(box){
  const root = box.querySelector('.c2-voice'), cv = root.querySelector('canvas');
  const sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const hash = i => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); };
  // значение волны в точке u (0…1 — вся песня, по кругу), от 0 до 1
  const smp = (a, u) => { u -= Math.floor(u); const f = u * a.length, i = f | 0, k = f - i; return (a[i] * (1 - k) + a[(i + 1) % a.length] * k) / 100; };
  // шум, который едет вместе со звуком: плавно между соседними значениями
  const noise = (q, salt) => { const i = Math.floor(q), k = q - i; return hash(i + salt) * (1 - k) + hash(i + 1 + salt) * k; };
  const PITCH = 4, FLOW = 1 / 52, SWEEP = 2600, IN = 1900;   // шаг линий, px; песня проходит по ленте за 52 с; волна по точкам модели, мс; появление, мс
  let clock = 0, prev = 0, seen = 0, raf = 0;
  const paint = () => {
    const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, Hh = cv.clientHeight;
    if (!W || !Hh) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hh * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); }
    const g = cv.getContext('2d'), cs = getComputedStyle(cv), ink = cs.color, blue = cs.getPropertyValue('--c2-arr').trim() || '#2F6BFF';
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, Hh);
    const yV = Hh * .225, yA = Hh * .8, yM = Hh * .5, aV = Hh * .19, aA = Hh * .19;   // оси лент и их полувысота
    const t = clock / 1000, cols = Math.floor(W / PITCH), front = seen ? (still() ? 2 : clock / IN * 1.15) : 0;
    const join = x => sm((x - V_JOIN[0]) / (V_JOIN[1] - V_JOIN[0]));
    // оси лент: тонкие линии, справа сходятся в одну
    g.lineWidth = 1; g.strokeStyle = ink; g.globalAlpha = .14;
    [yV, yA].forEach(y0 => {
      g.beginPath();
      for (let i = 0; i <= 80; i++) { const fx = i / 80; if (fx > front) break; const y = y0 + (yM - y0) * join(fx); i ? g.lineTo(fx * W, y) : g.moveTo(0, y); }
      g.stroke();
    });
    const sweep = (V_REC + ((clock % SWEEP) / SWEEP) * (V_MOD + V_EDGE - V_REC)) * W;   // волна, которая проходит по точкам модели
    g.lineCap = 'round';
    for (let c = 0; c < cols; c++) {
      const x = c * PITCH + PITCH / 2, fx = x / W;
      if (fx > front) break;
      const edge = Math.min(1, x / 28, (W - x) / 28) * clamp((front - fx) / .06, 0, 1);   // у краев ленты и у фронта появления линии тают
      const u = fx - t * FLOW, q = u * cols;
      const v = smp(ENV.vox, u), a = smp(ENV.arr, u), m = join(fx);
      const yv = yV + (yM - yV) * m, ya = yA + (yM - yA) * m;
      const hb = Math.max(.02, a) * aA, hc = v * aV;
      const wRec = 1 - sm((fx - V_REC) / V_EDGE), wOut = sm((fx - V_MOD) / V_EDGE), wDot = (1 - wRec) * (1 - wOut);
      // запись на диктофон: шипит и в паузах, громкость скачет, линии стоят неровно
      if (wRec > 0) {
        const h = (v * .74 + .13 + .13 * noise(q, 7)) * aV * (.72 + .5 * noise(q * 1.7, 31)), dy = (noise(q * 1.3, 53) - .5) * aV * .22;
        g.globalAlpha = .5 * wRec * edge; g.strokeStyle = ink; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(x, yv + dy - h); g.lineTo(x, yv + dy + h); g.stroke();
        // шум комнаты — редкие точки вокруг
        if (hash(Math.floor(q) * 3 + 11) > .62) {
          const ny = yv + (noise(q, 97) - .5) * aV * 2.5;
          g.globalAlpha = .34 * wRec * edge; g.fillStyle = ink; g.beginPath(); g.arc(x, ny, 1, 0, 6.2832); g.fill();
        }
      }
      // модель: та же партия точками
      if (wDot > 0) {
        const DP = 6, n = hc / DP, hl = Math.exp(-(((x - sweep) / 18) ** 2));
        g.fillStyle = ink;
        for (let k = 0; k <= n; k++) {
          const tip = Math.min(1, n - k + .35), r = 1.15 + .75 * hl;
          g.globalAlpha = wDot * edge * (.62 + .38 * hl) * clamp(tip, 0, 1);
          g.beginPath(); g.arc(x, yv - k * DP, r, 0, 6.2832); g.fill();
          if (k) { g.beginPath(); g.arc(x, yv + k * DP, r, 0, 6.2832); g.fill(); }
        }
      }
      // чистый голос; там, где ленты сошлись, он продолжает линию аранжировки вверх и вниз (поверх синего не рисуется: цвет остается чистым)
      if (wOut > 0 && hc > .4) {
        const h = hc + hb * m, top = yv - h, bot = yv + h, bt = ya - hb - 2.4, bb = ya + hb + 2.4;
        g.globalAlpha = wOut * edge; g.strokeStyle = ink; g.lineWidth = 1.6;
        g.beginPath();
        if (bot <= bt || top >= bb) { g.moveTo(x, top); g.lineTo(x, bot); }
        else {
          if (top < bt - 1) { g.moveTo(x, top); g.lineTo(x, bt); }
          if (bot > bb + 1) { g.moveTo(x, bb); g.lineTo(x, bot); }
        }
        g.stroke();
      }
      // аранжировка
      g.globalAlpha = edge; g.strokeStyle = blue; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(x, ya - hb); g.lineTo(x, ya + hb); g.stroke();
    }
    // рамка модели — четыре уголка
    const x0 = (V_REC + V_EDGE / 2) * W, x1 = (V_MOD + V_EDGE / 2) * W, y0 = yV - aV - 10, y1 = yV + aV + 10, L = 12;
    if (front > V_MOD) {
      g.globalAlpha = clamp((front - V_MOD) / .15, 0, 1); g.strokeStyle = ink; g.lineWidth = 1; g.lineCap = 'butt';
      g.beginPath();
      [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(([x, y, sx, sy]) => { g.moveTo(x + sx * L, y); g.lineTo(x, y); g.lineTo(x, y + sy * L); });
      g.stroke();
    }
    g.globalAlpha = 1;
  };
  // часы идут, пока блок на экране и не ставят комментарий (на паузе стоит и течение ленты, и появление);
  // без движения (настройка системы) — картинка стоит целиком
  const step = now => {
    raf = 0;
    if (!root.isConnected) return;
    if (seen && prev && !kcHold() && !still()) clock += Math.min(100, now - prev);
    prev = now;
    paint();
    if (near(root)) raf = requestAnimationFrame(step); else prev = 0;
  };
  const tick = () => {
    if (!root.isConnected) return clearInterval(tm);
    if (!seen && near(root, -80)) { seen = 1; root.classList.add('in'); }
    if (near(root)) { if (!raf) raf = requestAnimationFrame(step); } else paint();
  };
  const tm = setInterval(tick, 500); tick();
}

/* ---------- лицо: 120 фотографий — 120 клеток; лицо проявляется из шума, клетка за клеткой ---------- */
// Кадры клипа здесь больше не повторяются (просьба 31.12): один портрет и счетчик фотографий.
// Нейросеть начинает с шума; каждая фотография проявляет свою клетку, глаза — последними.
// Шум — в цветах самого портрета («как будто она генерируется в процессе», комментарий 31.12): точки картинки,
// разбросанные вокруг своего места. Счетчик стоит слева, в колонке подписей, портрет — от оси заголовка до правого края.
function faceHTML(f){
  return `<div class="c2-face">
    <div class="c2-f-frame"><img src="${f.img}" alt="" loading="lazy" draggable="false" crossorigin="anonymous"><canvas aria-hidden="true"></canvas></div>
    <div class="c2-f-side"><p class="c2-count"><b>${f.count}</b><span>${H.T(f.from)}</span></p></div>
  </div>`;
}
function liveFace(box, f){
  const root = box.querySelector('.c2-face'), frame = root.querySelector('.c2-f-frame');
  const cv = frame.querySelector('canvas'), img = frame.querySelector('img'), num = root.querySelector('.c2-count b');
  const COLS = 12, ROWS = 10, N = COLS * ROWS;
  // время, мс: шаг между клетками, проявка одной клетки, пауза на готовом лице, уход в шум, пауза в шуме
  const EACH = 58, CELL = 1150, HOLD = 5200, OUT = 1000, GAP = 700, BUILD = (N - 1) * EACH + CELL, LOOP = BUILD + HOLD + OUT + GAP;
  const sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  // порядок клеток: от краев кадра к глазам (f.eyes — точка между глаз в долях кадра), с небольшим разбросом
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const [ex, ey] = f.eyes || [.5, .3];
  const order = [...Array(N).keys()]
    .map(i => ({ i, d: Math.hypot(((i % COLS) + .5) / COLS - ex, (Math.floor(i / COLS) + .5) / ROWS - ey) + rnd() * .22 }))
    .sort((a, b) => b.d - a.d);
  const rank = []; order.forEach((o, j) => { rank[o.i] = j; });
  let noise = null, w = 0, h = 0, last = new Float32Array(N).fill(-1), shown = -1, whole = false;
  // слой шума в полразмера холста: каждая точка берет цвет портрета не со своего места, а со сдвигом до R (в точках портрета SW × SH);
  // R < 0 — с любого места кадра; amp — разброс яркости, зерно
  const SW = COLS * 8, SH = ROWS * 8;
  const scatter = (sd, nw, nh, R, amp) => {
    const cvs = document.createElement('canvas'); cvs.width = nw; cvs.height = nh;
    const g = cvs.getContext('2d'), d = g.createImageData(nw, nh), a = d.data, rnd = Math.random;
    for (let y = 0, i = 0; y < nh; y++) for (let x = 0; x < nw; x++, i += 4) {
      let sx, sy;
      if (R < 0) { sx = rnd() * SW | 0; sy = rnd() * SH | 0; }
      else {
        sx = x * SW / nw + (rnd() + rnd() - 1) * R; sy = y * SH / nh + (rnd() + rnd() - 1) * R;
        sx = sx < 0 ? 0 : sx >= SW ? SW - 1 : sx | 0; sy = sy < 0 ? 0 : sy >= SH ? SH - 1 : sy | 0;
      }
      const j = (sy * SW + sx) * 4, k = (rnd() - .5) * amp;
      a[i] = sd[j] + k; a[i + 1] = sd[j + 1] + k; a[i + 2] = sd[j + 2] + k; a[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    return cvs;
  };
  const setup = () => {
    const dpr = Math.min(2, devicePixelRatio || 1), nw = Math.round(frame.clientWidth * dpr), nh = Math.round(frame.clientHeight * dpr);
    if (!nw || !nh || (nw === w && nh === h)) return;
    w = cv.width = nw; h = cv.height = nh; last.fill(-1); whole = false;
    // цвета портрета; если браузер не дает прочитать картинку с чужого адреса — зерно будет серым
    let sd;
    try {
      const sc = document.createElement('canvas'); sc.width = SW; sc.height = SH;
      const sg = sc.getContext('2d', { willReadFrequently: true });
      sg.drawImage(img, 0, 0, SW, SH); sd = sg.getImageData(0, 0, SW, SH).data;
    } catch (e) { sd = new Uint8ClampedArray(SW * SH * 4).fill(112); }
    // три слоя: точки со всего кадра → с соседних клеток → почти на месте; клетка проходит их по очереди и становится резкой
    const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2);
    noise = [scatter(sd, hw, hh, 60, 56), scatter(sd, hw, hh, 22, 40), scatter(sd, hw, hh, 5, 22)];
  };
  const cell = (g, i, p) => {
    const c = i % COLS, r = Math.floor(i / COLS);
    const x0 = Math.round(c * w / COLS), x1 = Math.round((c + 1) * w / COLS), y0 = Math.round(r * h / ROWS), y1 = Math.round((r + 1) * h / ROWS);
    const dw = x1 - x0, dh = y1 - y0, iw = img.naturalWidth, ih = img.naturalHeight;
    const sharp = a => { g.globalAlpha = a; g.imageSmoothingEnabled = true; g.drawImage(img, c * iw / COLS, r * ih / ROWS, iw / COLS, ih / ROWS, x0, y0, dw, dh); };
    const grain = (k, a) => { g.globalAlpha = a; g.imageSmoothingEnabled = false; g.drawImage(noise[k], x0 / 2, y0 / 2, dw / 2, dh / 2, x0, y0, dw, dh); };
    if (p >= 1) return sharp(1);
    if (p <= 0) return grain(0, 1);
    const a1 = sm(p / .4), a2 = sm((p - .3) / .4), a3 = sm((p - .6) / .4);   // слои перетекают внахлест; первый нарисованный — всегда непрозрачный
    if (a1 < 1) grain(0, 1);
    if (a1 > 0 && a2 < 1) grain(1, a1);
    if (a2 > 0 && a3 < 1) grain(2, a2);
    if (a3 > 0) sharp(a3);
  };
  // t — время внутри круга; без движения (настройка системы) — готовое лицо
  const paint = t => {
    setup();
    if (!noise || !img.naturalWidth) return;
    const g = cv.getContext('2d');
    const back = t > BUILD + HOLD ? 1 - sm((t - BUILD - HOLD) / OUT) : 1;   // уход обратно в шум — всем кадром
    let done = 0, full = true;
    for (let i = 0; i < N; i++) {
      const own = clamp((t - rank[i] * EACH) / CELL, 0, 1);
      if (t >= rank[i] * EACH) done++;
      const p = own * back;
      if (p < 1) full = false;
      if (Math.abs(p - last[i]) > .002 || (p >= 1) !== (last[i] >= 1)) { cell(g, i, p); last[i] = p; }
    }
    g.globalAlpha = 1;
    // все клетки проявились — портрет одним рисунком: у клеток, нарисованных по отдельности, на стыках остается еле заметная сетка
    if (full && !whole) { g.imageSmoothingEnabled = true; g.drawImage(img, 0, 0, w, h); }
    whole = full;
    const n = Math.round((t > BUILD + HOLD ? back : done / N) * f.count);
    if (n !== shown) { shown = n; num.textContent = n; }
  };
  // часы круга идут, только пока блок на экране и не ставят комментарий
  let clock = -900, prev = 0, raf = 0, go = false;
  const step = now => {
    raf = 0;
    if (!root.isConnected) return;
    if (still()) { paint(BUILD + 1); return; }
    if (!go && near(frame, -innerHeight * .22)) go = true;   // счет начинается, когда рамка уже хорошо видна
    if (go && prev && !kcHold()) clock += Math.min(100, now - prev);
    prev = now;
    paint(clock < 0 ? clock : clock % LOOP);
    if (near(root)) raf = requestAnimationFrame(step); else prev = 0;
  };
  const tick = () => {
    if (!root.isConnected) return clearInterval(t);
    if (!img.complete || !img.naturalWidth) return;
    root.classList.add('ready');   // холст закрывает фото только когда есть что рисовать
    if (near(root) && !raf) raf = requestAnimationFrame(step);
  };
  const t = setInterval(tick, 400); tick();
}

/* ---------- дубли: кадры, которые не вошли в клип, одним коллажем; по нажатию — крупно; пока кейс листают — черно-белые (liveLaw) ---------- */
function takesHTML(c){
  // если jsDelivr еще отдает старый content.js (со спрайтом), берем папку кадров рядом с clip.js
  if (!c.dir) c = { ...c, dir: H.base + 'img/clip/takes/', count: 132 };
  const rnd = i => Math.abs(Math.sin(i * 91.17) * 43758.5453) % 1;
  // порядок перемешан, чтобы рядом стояли разные сцены; 12 клеток крупнее — так это коллаж, а не таблица.
  // 132 кадра и 12 крупных — ровно 168 клеток: сетка закрывается без дыр при 12, 8 и 6 колонках
  const order = Array.from({ length: c.count }, (_, i) => i + 1).sort((a, b) => rnd(a) - rnd(b));
  const tiles = order.map((k, n) => {
    const big = n % 5 === 2 && n < 60;   // крупные — только в первой половине, мелкие после них закрывают дыры
    const id = String(k).padStart(3, '0');
    return `<button class="cl-take${big ? ' big' : ''}" style="--n:${n}" data-full="${c.dir}${id}.jpg" aria-label="Увеличить кадр"><img src="${c.dir}${id}-s.webp" alt="" loading="lazy" draggable="false"></button>`;
  }).join('');
  return `<div class="cl-takes c2-bw">${tiles}</div>
    ${c.rules ? `<div class="cl-rules">${c.rules.map(r =>
      `<div><h3>${H.T(r.name)}</h3><p>${H.T(r.text)}</p></div>`).join('')}</div>` : ''}${cap(c.hint)}`;
}
function liveTakes(box){
  const t = box.querySelector('.cl-takes'), btns = [...t.querySelectorAll('.cl-take')];
  // клетки проявляются волной, когда коллаж показался на экране
  onceSeen(t, () => t.classList.add('on'));
  t.addEventListener('click', e => {
    const b = e.target.closest('.cl-take'); if (!b) return;
    H.openViewer(btns.map(x => x.dataset.full), btns.indexOf(b), btns.map(x => x.querySelector('img')));
  });
}

/* ---------- клип: плеер без рамки; под ним лента из двух дорожек — цветное (реальная жизнь) и черно-белое (воображаемый мир) ---------- */
// Раньше полоса перемотки была лентой среднего цвета секунд — на ней терялось, что клип делится на два мира (комментарий 31.12).
// SEGS — отрезки клипа [начало, конец, 1 — цветное / 0 — черно-белое], с: посчитаны по цветности кадров (исходники/clip/lanes.py);
// титр в конце не входит ни в одну дорожку. lanes.webp — кадр каждой секунды (LCOLS в ряд), из него набраны дорожки.
const DUR = 166.4;
const SEGS = [[0,9.25,0],[9.25,19.25,1],[19.25,23.5,0],[23.5,25.25,1],[25.25,27.75,0],[27.75,43.25,1],[43.25,49.5,0],[49.5,51.75,1],[51.75,69.75,0],[69.75,84.5,1],[84.5,87.25,0],[87.25,95.5,1],[95.5,102,0],[102,124.25,1],[124.25,125.75,0],[125.75,146,1],[146,150,0],[150,161.75,1],[161.75,163.75,0]];
const LCOLS = 14, LROWS = 12;
function filmHTML(c){
  return `<div class="c2-player" data-sprite="${c.sprite}" data-lanes="${c.lanes}">
    <div class="c2-screen">
      <video playsinline preload="none" data-poster="${c.poster}" disablepictureinpicture>
        ${c.hevc ? `<source data-src="${c.hevc}" type='video/mp4; codecs="hvc1.1.6.L120.90"'>` : ''}<source data-src="${c.src}" type="video/mp4">
      </video>
      <button class="c2-big" aria-label="${H.T(c.watch)}">${ICON.play}</button>
      <div class="c2-corner">
        <button class="c2-ib c2-mute" aria-label="${H.T(c.sound)}">${ICON.sound}</button>
        <button class="c2-ib c2-fs" aria-label="${H.T(c.full)}">${ICON.full}</button>
      </div>
    </div>
    <div class="c2-tl">
      <span class="c2-tl-name" data-w="1">${H.T(c.real)}</span>
      <span class="c2-tl-name" data-w="0">${H.T(c.dream)}</span>
      <div class="c2-tl-body" role="slider" tabindex="0" aria-label="${H.T(c.seek)}" aria-valuemin="0" aria-valuemax="${Math.floor(DUR)}" aria-valuenow="0">
        <div class="c2-lane" data-w="1"></div>
        <div class="c2-lane" data-w="0"></div>
        <i class="c2-cur"></i>
        <div class="c2-peek"><div class="c2-thumb"></div><span>0:00</span></div>
      </div>
      <div class="c2-tl-ctl">
        <button class="c2-pp" aria-label="${H.T(c.watch)}">${ICON.play}</button>
        <span class="c2-tc">0:00</span><span class="c2-dur">/ ${time(DUR)}</span>
      </div>
      <div class="c2-marks">${(c.marks || []).map(m =>
        `<button style="left:${(m.t / DUR * 100).toFixed(2)}%" data-t="${m.t}">${H.T(m.name)}</button>`).join('')}</div>
    </div>
  </div>${c.color ? `
  <div class="c2-color"><span class="case-label cl-label">${H.T(c.color.label)}</span><p class="cl-text">${H.T(c.color.text)}</p></div>` : ''}`;
}
function liveFilm(box){
  const pl = box.querySelector('.c2-player'), v = pl.querySelector('video'), body = pl.querySelector('.c2-tl-body');
  const lanes = [...pl.querySelectorAll('.c2-lane')];
  const peek = pl.querySelector('.c2-peek'), thumb = pl.querySelector('.c2-thumb'), ptc = peek.querySelector('span');
  const tc = pl.querySelector('.c2-tc'), pp = pl.querySelector('.c2-pp'), mute = pl.querySelector('.c2-mute');
  const frames = Math.floor(Math.floor(DUR) / 2);   // миниатюры для окошка под курсором — раз в две секунды, по 10 в ряд
  let loaded = false, drag = false, bw = 0, bh = 0;
  // у экрана: адреса ролика (сам ролик качается только по «пуску») и две картинки с кадрами — для дорожек и для окошка под курсором.
  // Картинки грузятся через <img>: если CDN не отдал файл, общая страховка в app.js берет его с запасного адреса
  const load = () => {
    if (loaded) return; loaded = true;
    v.querySelectorAll('source').forEach(s => { s.src = s.dataset.src; });
    v.load();
    [['lanes', '--lanes'], ['sprite', '--sprite']].forEach(([k, prop]) => {
      const im = new Image(); im.alt = ''; im.className = 'c2-pre';   // в разметке, но не видна: так ошибка загрузки доходит до страховки
      im.addEventListener('load', () => pl.style.setProperty(prop, `url("${im.currentSrc || im.src}")`));
      im.src = pl.dataset[k]; pl.appendChild(im);
    });
  };
  // дорожки: отрезок своего мира набран кадрами, как клип на монтажном столе; узкий отрезок — середина одного кадра
  const build = () => {
    const W = body.clientWidth, LH = lanes[0].clientHeight;
    if (!W || !LH || (W === bw && LH === bh)) return;
    bw = W; bh = LH;
    const tw = LH * 16 / 9;
    lanes.forEach(l => {
      const world = +l.dataset.w;
      l.innerHTML = SEGS.filter(s => s[2] === world).map(([a, b]) => {
        const sw = (b - a) / DUR * W, n = Math.max(1, Math.ceil(sw / tw - .02));
        let tiles = '';
        for (let i = 0; i < n; i++) {
          const x = n === 1 && sw < tw ? (sw - tw) / 2 : i * tw;
          const mid = (Math.max(0, x) + Math.min(sw, x + tw)) / 2;                       // середина видимой части кадра
          const fr = clamp(Math.round(a + mid / W * DUR - .5), Math.ceil(a - .35), Math.floor(b - .65));   // кадр секунды, целиком лежащей в отрезке
          tiles += `<i style="left:${x.toFixed(1)}px;width:${tw.toFixed(1)}px;background-position:${((fr % LCOLS) / (LCOLS - 1) * 100).toFixed(2)}% ${(Math.floor(fr / LCOLS) / (LROWS - 1) * 100).toFixed(2)}%"></i>`;
        }
        return `<span class="c2-seg" style="left:${(a / DUR * 100).toFixed(3)}%;width:${((b - a) / DUR * 100).toFixed(3)}%">${tiles}</span>`;
      }).join('');
    });
    // метка сцены, которой не хватает места до правого края ленты, встает слева от своей отметки
    const mk = pl.querySelector('.c2-marks');
    [...mk.children].forEach(b => { b.classList.remove('r'); b.classList.toggle('r', b.offsetLeft + b.offsetWidth > mk.clientWidth + 1); });
  };
  const dur = () => v.duration || DUR;
  const place = () => {
    const x = clamp((v.currentTime || 0) / dur(), 0, 1);
    pl.style.setProperty('--x', x.toFixed(4));
    tc.textContent = time(v.currentTime || 0);
    body.setAttribute('aria-valuenow', Math.round(v.currentTime || 0));
  };
  const ui = () => {
    const on = !v.paused && !v.ended;
    pl.classList.toggle('playing', on);
    pp.innerHTML = on ? ICON.pause : ICON.play;
    mute.innerHTML = v.muted ? ICON.mute : ICON.sound;
  };
  const play = () => { load(); v.play().catch(() => {}); };
  const toggle = () => v.paused || v.ended ? play() : v.pause();
  const seekTo = s => { load(); const go = () => { v.currentTime = clamp(s, 0, dur() - .05); place(); }; v.readyState >= 1 ? go() : v.addEventListener('loadedmetadata', go, { once: true }); };
  const at = e => { const r = body.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * DUR; };
  // окошко с кадром идет за курсором и не вылезает за края ленты
  const showPeek = s => {
    const f = Math.min(frames, Math.floor(s / 2)), col = f % 10, row = Math.floor(f / 10);
    thumb.style.backgroundPosition = `${col / 9 * 100}% ${row / 8 * 100}%`;
    ptc.textContent = time(s);
    const w = body.clientWidth, pw = peek.offsetWidth;
    peek.style.transform = `translateX(${clamp(s / DUR * w - pw / 2, 0, w - pw).toFixed(1)}px)`;
  };
  body.addEventListener('pointermove', e => { const s = at(e); showPeek(s); if (drag) seekTo(s); });
  body.addEventListener('pointerdown', e => { drag = true; body.setPointerCapture(e.pointerId); pl.classList.add('scrub'); const s = at(e); showPeek(s); seekTo(s); });
  const drop = () => { if (!drag) return; drag = false; pl.classList.remove('scrub'); if (v.paused && !v.ended) play(); };
  body.addEventListener('pointerup', drop); body.addEventListener('pointercancel', drop);
  body.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); seekTo((v.currentTime || 0) + (e.key === 'ArrowRight' ? 5 : -5)); }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); }
  });
  pl.querySelectorAll('.c2-marks button').forEach(b => b.addEventListener('click', () => { seekTo(+b.dataset.t); play(); }));
  pl.querySelector('.c2-big').addEventListener('click', play);
  pp.addEventListener('click', toggle);
  v.addEventListener('click', toggle);
  mute.addEventListener('click', () => { v.muted = !v.muted; ui(); });
  // на весь экран: на широком экране — весь плеер с лентой; на телефоне — сам ролик со штатными кнопками браузера
  // (у iPhone полный экран есть только у самого ролика)
  pl.querySelector('.c2-fs').addEventListener('click', () => {
    const el = narrow() ? v : pl;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
  });
  const onFull = () => { v.controls = document.fullscreenElement === v; };   // штатные кнопки — только пока сам ролик во весь экран
  ['play', 'pause', 'ended', 'volumechange'].forEach(ev => v.addEventListener(ev, ui));
  v.addEventListener('timeupdate', place);
  const frame = () => { if (!pl.isConnected) return; if (!v.paused) place(); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  const onSize = () => { if (pl.isConnected) { build(); onFull(); } else { removeEventListener('resize', onSize); document.removeEventListener('fullscreenchange', onSize); } };
  addEventListener('resize', onSize); document.addEventListener('fullscreenchange', onSize);
  const tick = () => {
    if (!pl.isConnected) { clearInterval(t); return; }
    build();
    if (!v.poster && near(pl, 1600)) v.poster = v.dataset.poster;   // обложка — заранее, остальное — ближе к экрану
    if (near(pl, 600)) load();
  };
  const t = setInterval(tick, 700);
  build(); place(); ui(); showPeek(0);
  return { play, el: pl };
}

/* ---------- альбом «Белая радуга»: обложка-петля без кнопок, текст колонками, ссылки на площадки ---------- */
// ролик тихий, крутится по кругу; полноэкранного режима и меню нет — это обложка, а не плеер.
// Грузится, только когда подходит к экрану; на узком экране — легкая копия (src-s), играет, лишь пока виден
function albumHTML(c){
  return `<div class="cl-album">
    <div class="cl-album-v"><video muted loop playsinline preload="none" disablepictureinpicture disableremoteplayback
      controlslist="nofullscreen nodownload noremoteplayback" data-poster="${c.poster}" data-src="${c.src}" data-src-s="${c.srcS || c.src}" aria-hidden="true"></video></div>
    ${c.more ? `<div class="cl-album-more">${c.more.map(t => `<p>${H.T(t)}</p>`).join('')}</div>` : ''}
    ${c.links ? `<div class="cl-album-links">${c.links.map(l =>
      `<a class="btn btn-accent" href="${l.link}" target="_blank" rel="noopener"><span>${H.T(l.text)}</span></a>`).join('')}</div>` : ''}
  </div>`;
}
function liveAlbum(box){
  const v = box.querySelector('.cl-album video');
  v.addEventListener('dblclick', e => e.preventDefault());
  v.addEventListener('contextmenu', e => e.preventDefault());
  const load = () => {
    if (v.src) return;
    v.src = matchMedia('(max-width:760px)').matches ? v.dataset.srcS : v.dataset.src;
  };
  // раз в полсекунды: близко к экрану — грузим и играем, ушел — пауза (как у лестницы: сигнал «на экране» приходит не всегда)
  const tick = () => {
    if (!v.isConnected) return clearInterval(t);
    const r = v.getBoundingClientRect(), near = r.bottom > -300 && r.top < innerHeight + 300;
    if (!v.poster && r.bottom > -1600 && r.top < innerHeight + 1600) v.poster = v.dataset.poster;   // обложка — заранее
    if (near) { load(); if (v.paused && !still()) v.play().catch(() => {}); }
    else if (!v.paused) v.pause();
  };
  const t = setInterval(tick, 500); tick();
}

/* ---------- запуск ---------- */
// глава по ее полю: [разметка, запуск]
const KINDS = {
  worlds: [ch => storyHTML(ch, ch.worlds), (box, ch) => liveStory(box, ch.worlds)],
  voice:  [ch => voiceHTML(ch.voice), box => liveVoice(box)],
  face:   [ch => faceHTML(ch.face), (box, ch) => liveFace(box, ch.face)],
  takes:  [ch => takesHTML(ch.takes), box => liveTakes(box)],
  movie:  [ch => filmHTML(ch.movie), box => liveFilm(box)],
  album:  [ch => albumHTML(ch.album), box => liveAlbum(box)],
};
let cssReady;
function loadCSS(base){
  if (!cssReady) cssReady = new Promise(res => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = base + 'clip.css?v=' + VERS;
    l.onload = l.onerror = res; document.body.appendChild(l);   // в конец body: стили кейса должны идти после style.css
  });
  return cssReady;
}

export async function mountClip(mount, p, helpers){
  H = helpers;
  await loadCSS(H.base);
  if (!mount.isConnected) return;   // кейс успели закрыть
  // главы, которых нет в этой версии clip.js (например, из устаревшего content.js), пропускаются
  const chs = (p.clip || []).map(ch => [ch, Object.keys(KINDS).find(k => ch[k])]).filter(([, kind]) => kind);
  mount.innerHTML = chs.map(([ch, kind]) =>
    `<section class="cl-ch wrap cl-${kind}-ch">${head(ch)}<div class="cl-viz">${KINDS[kind][0](ch)}</div></section>`).join('');
  const secs = [...mount.querySelectorAll('.cl-ch')];
  secs.forEach((s, i) => KINDS[chs[i][1]][1](s, chs[i][0]));
  if (p.clipHero) mountHero(mount, p.clipHero);
  liveLaw(mount);
  // глава появляется, когда доезжает до экрана (проверка раз в четверть секунды: сигнал «на экране» приходит не всегда)
  const reveal = () => {
    if (!mount.isConnected) return clearInterval(rt);
    secs.forEach(s => { if (!s.classList.contains('in') && near(s, -innerHeight * .12)) s.classList.add('in'); });
  };
  const rt = setInterval(reveal, 250); reveal();
}
