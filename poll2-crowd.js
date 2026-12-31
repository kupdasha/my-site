/* ================================================================
   Зал в начале кейса «интерактивные презентации» (poll2.js, блок hall):
   руки перед экраном — картинками. Объемные руки Даша дважды назвала
   страшными (31.12) и попросила сгенерировать руки картинками.
   Картинки — вырезанные руки зала (вид со спины) и руки с телефоном,
   их собирает исходники/poll2-crowd-build.py в img/vsluh/crowd:
   hands.webp, phones.webp, screens.webp и crowd.json (где чья рука).
   На экранах телефонов — настоящая страница участника с вопросом зала.
   Каждая рука — отдельная картинка: наклоняется к курсору вокруг своего
   нижнего края, ближние тянутся выше, без курсора по залу идет волна.
   У каждого человека свое состояние: рука или телефон. Переход идет волной
   слева направо (front): рука опускается, и на ее месте поднимается та же
   рука (тот же рукав) с телефоном — так видно, что это те же люди
   (комментарий Даши 31.12: «непонятная механика, как эти руки превратятся
   в руки с телефонами»). Курсор ловится по всему окну, и над экраном зала тоже
   (ее же: «не реагирует на движение курсора»): руки наклоняются к нему, ближние
   тянутся выше; телефоны тоже слегка поворачиваются к курсору.
   Нижний срез картинок всегда ниже края блока, низ сцены тает широкой
   маской (ее же: «видно края рук внизу»). Фона нет: под руками страница.
   ================================================================ */
const VERS = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? Date.now() : Math.floor(Date.now() / 36e5);
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// дальний ряд мельче и выше, ближний крупнее; стоят через одного. up и ph — высота кончиков пальцев и верха телефона (доля высоты сцены):
// руки стоят перед нижней частью экрана и не закрывают текст и полосы на нем
// На телефоне (сцена уже 520 px) людей в ряду пять, а не семь, и руки крупнее — иначе четырнадцать рук в узкой сцене сливаются в бахрому у нижнего края
const ROWS = [{ n: 7, k: .84, up: .575, ph: .59 }, { n: 7, k: 1, up: .665, ph: .68 }];
const ROWS_S = [{ n: 5, k: .86, up: .575, ph: .59 }, { n: 5, k: 1, up: .665, ph: .68 }];
const STEP = 84;    // волна: на столько миллисекунд сосед справа отстает от соседа слева
const UNDER = 46;   // на столько нижний срез картинки уходит под край блока — его не видно ни при наклоне, ни когда рука тянется вверх

export async function mountCrowd(host, { base, screen }){
  if (!host) return null;
  const dir = base + 'img/vsluh/crowd/';
  let D;
  try { const r = await fetch(dir + 'crowd.json?v=' + VERS); if (!r.ok) return null; D = await r.json(); } catch (e) { return null; }
  if (!D.hands || !D.hands.items.length || !D.phones || !D.phones.items.length) return null;
  // телефон и планшет берут легкие копии картинок (раздел s в crowd.json): руки там на странице мельче
  if (D.s && matchMedia('(max-width: 960px)').matches) D = D.s;
  const K = 150 / D.arm;                                   // легкие копии мельче полных — во столько раз
  const narrow = host.clientWidth < 520, rows = narrow ? ROWS_S : ROWS;
  // стоячее окно (планшет, телефон): сцена — экран и полоса под ним (так ее ставит poll2.css), руки стоят у нижнего края экрана,
  // а не на доле высоты сцены, и они крупнее — иначе до экрана не дотягиваются
  const TALL = matchMedia('(max-width: 900px) and (orientation: portrait)');
  const src = k => `${dir}${D[k].src}?v=${VERS}`;
  const load = k => new Promise(res => { const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = src(k); });
  // сцена появляется, когда загружены и руки, и руки с телефонами: зал не должен собираться по частям.
  // Картинка с выбранными ответами на экранах телефонов нужна секунд через восемь, к первым голосам, — она грузится следом
  const ok = await Promise.all(['hands', 'phones'].map(load));
  if (!ok.every(Boolean) || !host.isConnected) return null;
  load('screens');

  const box = document.createElement('div');
  box.className = 'p2-crowd';
  host.append(box);
  const sprite = (set, it, cls) => {
    const e = document.createElement('i');
    e.className = 'p2-arm ' + cls;
    e.style.cssText = `width:${it.w}px;height:${it.h}px;background:url("${src(set)}") -${it.x}px 0 / ${D[set].w}px ${D[set].h}px no-repeat;transform-origin:${it.px}px ${it.h}px;visibility:hidden`;
    return e;
  };
  // у одного человека рука и рука с телефоном — в рукаве одного цвета: телефон подбирается по цвету рукава
  const used = D.phones.items.map(() => 0);
  const phoneFor = c => {
    let best = 0, bd = 1e9;
    D.phones.items.forEach((it, i) => { const d = Math.hypot(it.c[0] - c[0], it.c[1] - c[1], it.c[2] - c[2]) + used[i] * 26; if (d < bd) { bd = d; best = i; } });
    used[best]++;
    return best;
  };
  let seed = 11;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const people = [];
  const HN = D.hands.items.length;
  rows.forEach((row, ri) => {
    for (let i = 0; i < row.n; i++) {
      const j = 2 * i + ri;                               // место в зале слева направо, ряды через одного
      const hi = (j * 3 + (j >= HN ? 1 : 0)) % HN, hit = D.hands.items[hi];
      const pi = phoneFor(hit.c), pit = D.phones.items[pi];
      const o = sprite('hands', hit, 'p2-arm-h'), g = sprite('phones', pit, 'p2-arm-p');
      const ov = document.createElement('b');             // выбранный ответ на экране телефона
      ov.style.cssText = `left:${pit.scr.x}px;top:${pit.scr.y}px;width:${pit.scr.w}px;height:${pit.scr.h}px;background-image:url("${src('screens')}");background-size:${D.screens.w}px ${D.screens.h}px`;
      g.append(ov);
      o.style.zIndex = g.style.zIndex = ri + 1;
      box.append(o, g);
      people.push({ ri, i, j, row, o, g, ov, hit, pit, pi, flip: j >= HN ? -1 : 1, u: 0, h: 0, a: 0, ph: rand() * 6.28, jx: rand() - .5, jy: rand(), tilt: (rand() - .5) * .16,
        wave: rand() < .3 ? 1 : .35, mode: 0, ap: 0, half: rand() < .16, voted: false, dU: 0, dH: 0, tU: 0, tH: 0, pY: 0 });
    }
  });

  // место человека в волне слева направо: 0 — первый, 1 — последний
  { const ds = people.map(p => p.j * STEP + p.jy * 44), lo = Math.min(...ds), hi = Math.max(...ds); people.forEach((p, i) => { p.rk = (ds[i] - lo) / (hi - lo || 1); }); }

  let W = 1, Hh = 1, slot = 1;
  const layout = () => {
    W = host.clientWidth; Hh = host.clientHeight;
    if (!W || !Hh) return;
    const total = rows[0].n + rows[1].n;
    slot = W / rows[1].n;
    people.forEach(p => {
      const tall = TALL.matches && screen, line = tall ? screen.offsetTop + screen.offsetHeight : 0;
      p.sc = clamp(slot * .45 / D.arm, (narrow ? .42 : tall ? .38 : .28) * K, .7 * K) * p.row.k;
      // крайние люди стоят с отступом от края сцены: иначе их телефон и ладонь режутся краем блока
      const edge = slot * .16;
      p.x = edge + (W - 2 * edge) * (2 * p.j + 1) / (2 * total) + p.jx * slot * .1;
      const sh = p.hit.h * p.sc, sp = p.pit.h * p.sc;
      // поднятая рука: кончики пальцев на своей высоте; короткая картинка поднимается меньше — срез рукава остается под краем блока
      p.topUp = Math.max(tall ? line + (p.ri ? 12 : -28) + p.jy * 26 + (p.half ? 16 : 0) : Hh * (p.row.up + p.jy * .045 + (p.half ? .04 : 0)), Hh + UNDER - sh);
      p.topPh = Math.max(tall ? line + (p.ri ? 34 : 2) + p.jy * 18 : Hh * (p.row.ph + p.jy * .035), Hh + UNDER - sp);   // телефоны стоят под экраном: строка «на связи» внизу экрана видна
      p.hide = Hh + 16;
    });
    if (!running && shown) draw(performance.now(), true);
  };

  /* ---------- курсор: точка, к которой тянутся руки ---------- */
  // Ловится по всему окну: над экраном зала (это рамка программы, сама она нажатий здесь не ждет — pointer-events у нее выключены),
  // над руками и рядом со сценой. Курсор стоит без движения дольше пяти секунд — по залу снова идет волна.
  let mouse = null, seen = 0;
  const onMove = e => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const r = host.getBoundingClientRect();
    if (e.clientY < r.top - 90 || e.clientY > r.bottom + 40) { mouse = null; return; }
    mouse = [e.clientX - r.left, e.clientY - r.top]; seen = performance.now();
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  const onOut = () => { mouse = null; };
  document.documentElement.addEventListener('pointerleave', onOut);

  let running = false, shown = false, raf = 0, last = 0;   // shown — сцена уже показана без движения (так настроена система)
  const t0 = performance.now();
  const draw = (now, snap) => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000, k = snap ? 1 : 1 - Math.exp(-dt * 6.4), kl = snap ? 1 : 1 - Math.exp(-dt * 7);
    if (mouse && now - seen > 5000) mouse = null;
    // без курсора цель сама ходит над залом — по рукам идет волна
    const gx = mouse ? mouse[0] : W * (.5 + Math.sin(t * .5) * .36), gy = mouse ? mouse[1] : Hh * (.29 + Math.sin(t * .83) * .11);
    for (const p of people) {
      const wantU = p.mode === 0 ? 1 : 0, wantH = p.mode === 2 ? 1 : 0;
      if (snap || now >= p.tU) p.dU = wantU;
      if (snap || now >= p.tH) p.dH = wantH;
      p.u += (p.dU - p.u) * k; p.h += (p.dH - p.h) * k;
      // поднятая рука: наклон к цели вокруг нижнего края, ближние к цели — выше
      if (p.u > .01) {
        const sh = p.hit.h * p.sc, dx = gx - p.x;
        const near = Math.exp(-(dx * dx) / (2 * slot * slot * .8));
        const top = p.hide + (p.topUp - p.hide) * p.u - near * 32 * p.u + (snap ? 0 : Math.sin(t * 1.3 + p.ph) * 1.6);
        const pivot = top + sh, dy = Math.max(70, pivot - gy);
        const wantA = clamp(Math.atan2(dx, dy) * .66, -.36, .36) + (snap ? 0 : Math.sin(t * (2.4 + p.wave * 2.2) + p.ph) * .05 * p.wave);   // руки слегка машут
        p.a += (wantA - p.a) * kl;
        p.o.style.transform = `translate3d(${(p.x - p.hit.px).toFixed(1)}px,${(pivot - p.hit.h).toFixed(1)}px,0) rotate(${p.a.toFixed(4)}rad) scale(${(p.sc * p.flip).toFixed(4)},${p.sc.toFixed(4)})`;
        p.o.style.visibility = 'visible';
      } else if (p.o.style.visibility !== 'hidden') p.o.style.visibility = 'hidden';
      // рука с телефоном: поднимается перед собой, чуть покачивается; при ответе вздрагивает
      if (p.h > .01) {
        const sp = p.pit.h * p.sc, kick = p.kick ? Math.max(0, 1 - (now - p.kick) / 420) : 0;
        // к курсору телефоны тоже поворачиваются, ближние чуть приподнимаются (слабее, чем руки: экран должен читаться)
        const dx = mouse ? gx - p.x : 0, near = mouse ? Math.exp(-(dx * dx) / (2 * slot * slot * .8)) : 0;
        const top = p.hide + (p.topPh - p.hide) * p.h - near * 14 * p.h + (snap ? 0 : Math.sin(t * 1.1 + p.ph) * 1.4) - Math.sin(kick * Math.PI) * 7;
        p.pY = top + sp;
        p.ap += (clamp(dx / (W * .8), -.11, .11) - p.ap) * kl;
        const a = p.tilt * .5 + p.ap + (snap ? 0 : Math.sin(t * .7 + p.ph) * .02);
        p.g.style.transform = `translate3d(${(p.x - p.pit.px).toFixed(1)}px,${(p.pY - p.pit.h).toFixed(1)}px,0) rotate(${a.toFixed(4)}rad) scale(${p.sc.toFixed(4)})`;
        p.g.style.visibility = 'visible';
      } else if (p.g.style.visibility !== 'hidden') {
        p.g.style.visibility = 'hidden';
        if (p.mode !== 2) { p.voted = false; p.ov.style.opacity = 0; }   // телефон убран — его ответ стирается
      }
    }
  };
  const frame = now => {
    if (!host.isConnected) { running = false; window.removeEventListener('pointermove', onMove); document.documentElement.removeEventListener('pointerleave', onOut); return; }   // кейс закрыли
    draw(now); if (running) raf = requestAnimationFrame(frame);
  };
  const api = {
    // волна «рука → телефон»: f от 0 до 1 — какая часть зала (слева направо) уже держит телефон.
    // У человека, до которого волна дошла, рука опускается, и через треть секунды на ее месте поднимается телефон; назад — так же.
    front(f){
      api.ready = true;
      const now = performance.now();
      people.forEach(p => {
        const want = f > 0 && p.rk <= f ? 2 : 0;
        if (want === p.mode) return;
        p.mode = want;
        if (want === 2) { p.tU = now; p.tH = now + 340; } else { p.tH = now; p.tU = now + 320; }
      });
      if (!running && shown) draw(now, true);
    },
    // весь зал разом: 0 — руки, 2 — телефоны (показ без движения)
    state(s){ api.front(s === 2 ? 1 : 0); },
    // кто-то в зале ответил с телефона: возвращает место его экрана в блоке (в пикселях) — оттуда улетит голос
    vote(choice){
      const up = people.filter(p => p.h > .6), free = up.filter(p => !p.voted);
      if (!up.length) return null;
      // телефонов в кадре меньше, чем людей в зале: остальные голоса приходят из-за нижнего края — от тех, кто сидит дальше
      if (!free.length) return { x: W * (.06 + Math.random() * .88), y: Hh - 4 };
      const p = free[Math.floor(Math.random() * free.length)];
      const c = clamp(choice, 0, 2), cell = D.screens.items[p.pi][c], s = p.pit.scr;
      p.voted = true; p.kick = performance.now();
      p.ov.style.backgroundPosition = `-${cell.x}px 0`;
      p.ov.style.opacity = 1;
      return { x: p.x + (s.x + s.w / 2 - p.pit.px) * p.sc, y: p.pY - (p.pit.h - (s.y + s.h / 2)) * p.sc };
    },
    // сцена встала в экран — руки поднимаются волной слева направо; ушла с экрана — опущены и ждут.
    // Без движения (так настроена система) руки просто стоят в своем состоянии.
    run(on){
      const was = running;
      running = on && !still(); cancelAnimationFrame(raf);
      if (running) {
        if (!was) { const now = performance.now(); people.forEach(p => { p.u = p.h = p.dU = p.dH = 0; p.tU = p.tH = now + 120 + p.j * STEP + p.jy * 44; }); }
        last = performance.now(); raf = requestAnimationFrame(frame);
      } else if (on) { shown = true; draw(performance.now(), true); }
      else if (was) people.forEach(p => { p.u = p.h = p.dU = p.dH = 0; p.voted = false; p.ov.style.opacity = 0; p.o.style.visibility = p.g.style.visibility = 'hidden'; });
    },
  };
  new ResizeObserver(layout).observe(host);
  layout();
  return api;
}
