/* ================================================================
   КЕЙС «ЗНАКИ ОТЛИЧИЯ АК БАРС БАНКА» (поля akbars и akbarsLux у проекта)
   Идея: у медали логотип прорезан насквозь — и страница устроена так же.
   На входе в белой странице прорезь в форме логотипа (контур снят с Дашиного
   чертежа медали), сквозь нее видна темная витрина с финальными медалями;
   прокрутка проводит сквозь прорезь внутрь. Дальше страница белая, а металл
   живет в темных витринах (.lx-room): одна крупная медаль меняет металл на
   месте, подставка поворачивается, в общем кадре свет ходит за курсором.
   Идеи на старте — тринадцать предметов, каждый поворачивается: кадры оборота
   сняты в Blender (исходники/akbars-ideas), живой модели из кода здесь нет.
   Фон и шрифты страницы — штатные. Главы и картинки берутся из поля akbars,
   подписи витрин — из akbarsLux; тексты — в content.js, стили — akbars.css.
   Прежнее оформление (каталог идей, три медали рядом, классы ab-) — в истории
   git, последний коммит с ним — 74cc863.
   ================================================================ */
let H;   // помощники из app.js: T (типограф), pick, openViewer, base

const VERS = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? Date.now() : Math.floor(Date.now() / 36e5);
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// пока на превью ставят метку комментария, автосмена ждет (comments.js вешает kc-hold на <html>)
const held = () => document.documentElement.classList.contains('kc-hold');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const abs = src => new URL(src, location.href).href;
const onScreen = (el, cb, margin = '0px') =>
  new IntersectionObserver(([e]) => cb(e.isIntersecting), { rootMargin: margin }).observe(el);

/* Картинки глав не грузятся при открытии кейса (иначе на телефоне он тянул 3 МБ сразу: маски бликов из style грузятся
   и у дальних глав). Разметка глав сначала собирается в template — там ничего не грузится: адрес картинки уходит
   в data-lz, адреса масок из style (--src, --mask) — в data-lzs. Глава забирает свои картинки, когда до нее остается
   экран-полтора (unhold в mountAkbars); помеченное data-later — когда понадобится само (скрытые вкладки, другие металлы).
   data-sk — чтобы плашка загрузки сайта не ждала картинку, которой еще не дали адрес */
const URLVAR = /(--[\w-]+)\s*:\s*(url\([^)]*\))\s*;?/g;
function hold(html){
  const t = document.createElement('template');
  t.innerHTML = html;
  t.content.querySelectorAll('img[src]').forEach(im => { im.dataset.lz = im.getAttribute('src'); im.removeAttribute('src'); im.removeAttribute('loading'); im.dataset.sk = '1'; });
  t.content.querySelectorAll('[style*="url("]').forEach(el => {
    const st = el.getAttribute('style'), vars = [...st.matchAll(URLVAR)].map(m => [m[1], m[2]]);
    if (!vars.length) return;
    el.dataset.lzs = JSON.stringify(vars);
    el.setAttribute('style', st.replace(URLVAR, ''));
  });
  return t.content;
}
const give = im => { if (im && im.dataset.lz) { im.src = im.dataset.lz; im.removeAttribute('data-lz'); } };
function unhold(root, later){
  const not = later ? '' : ':not([data-later])';
  root.querySelectorAll('img[data-lz]' + not).forEach(give);
  root.querySelectorAll('[data-lzs]' + not).forEach(el => { JSON.parse(el.dataset.lzs).forEach(([k, v]) => el.style.setProperty(k, v)); el.removeAttribute('data-lzs'); });
}
const later = root => root.querySelectorAll('[data-lz], [data-lzs]').forEach(e => e.setAttribute('data-later', ''));
// на телефоне кадры вращения берутся из легкой сетки (<имя>-s.webp, кадр вдвое мельче: в движении мягкость не видна, в покое стоит четкий кадр)
const LITE = matchMedia('(max-width: 760px)').matches;

// прорезь логотипа: обведена с чертежа медали (img/akbars/plan-medal.webp), w × h — ее габариты,
// g — поправка координат контура, fx, fy — точка в середине штриха: сквозь нее «пролетаем» внутрь, r — полуширина штриха
const SLOT = { w: 2997, h: 1137, fx: 1280, fy: 234, r: 78, g: 'translate(0 1137) scale(0.1 -0.1)', d: 'M10775 11303 c-403 -25 -850 -171 -1209 -396 -70 -43 -914 -584 -1148 -736 -48 -31 -127 -81 -175 -112 -489 -313 -2295 -1476 -2663 -1714 -52 -33 -131 -84 -175 -113 -321 -206 -1089 -702 -1755 -1133 -195 -126 -488 -315 -650 -420 -666 -431 -2933 -1899 -2937 -1902 -9 -10 88 -659 148 -991 55 -307 215 -1033 225 -1023 2 1 10 38 19 82 40 194 143 373 307 531 108 106 136 125 624 440 246 159 599 386 784 506 184 119 531 343 770 497 239 154 594 383 788 508 193 126 502 325 685 442 182 118 395 256 472 306 77 50 251 163 388 250 136 88 329 213 430 278 100 65 308 199 462 298 154 99 460 297 680 439 220 142 578 373 795 513 217 140 595 384 840 542 245 158 609 394 810 523 201 130 480 310 620 400 426 276 472 304 565 348 382 179 756 148 1117 -92 249 -166 387 -372 461 -689 21 -90 21 -90 27 -3245 7 -3399 3 -3157 55 -3435 171 -918 828 -1683 1710 -1991 470 -165 1046 -190 1529 -68 221 56 470 154 670 265 137 76 1224 771 2551 1631 77 50 338 219 580 376 924 598 990 646 1220 876 583 585 815 1376 660 2250 -171 964 -968 1791 -1933 2005 -269 60 -630 76 -857 39 -228 -38 -638 -110 -1160 -203 -203 -36 -392 -70 -420 -75 -153 -26 -350 -62 -420 -75 -44 -8 -219 -40 -390 -70 -487 -85 -636 -146 -797 -324 -342 -378 -181 -1016 299 -1182 251 -86 277 -84 1348 116 177 33 474 87 685 125 96 17 234 43 305 56 72 14 153 29 180 34 28 5 111 20 185 33 453 83 710 73 928 -37 501 -253 724 -960 449 -1428 -111 -189 -201 -264 -752 -620 -38 -25 -168 -109 -288 -187 -925 -601 -2456 -1586 -2976 -1914 -255 -161 -391 -214 -613 -238 -516 -57 -978 244 -1146 746 -72 214 -66 -77 -73 3425 -7 3411 -3 3197 -58 3450 -277 1284 -1451 2165 -2776 2083z M22985 11280 c-310 -81 -513 -311 -560 -635 -18 -126 -23 -7819 -4 -8105 88 -1392 1237 -2479 2620 -2480 554 0 1000 143 1579 505 485 304 1641 1043 2245 1435 472 306 438 282 453 330 129 439 280 1097 367 1601 41 240 96 611 91 616 -1 2 -20 -23 -41 -54 -100 -152 -185 -217 -827 -634 -321 -209 -1806 -1168 -1948 -1259 -39 -25 -279 -180 -535 -345 -855 -552 -877 -565 -1025 -615 -602 -203 -1293 185 -1424 801 -34 161 -35 260 -35 4144 0 4001 0 3988 -41 4150 -102 402 -517 650 -915 545z M28770 7604 c-112 -9 -564 -71 -730 -99 -47 -8 -139 -23 -205 -34 -155 -25 -398 -67 -500 -86 -550 -102 -750 -139 -860 -160 -71 -13 -231 -43 -355 -65 -380 -69 -445 -89 -571 -175 -439 -300 -441 -1008 -4 -1237 209 -109 470 -142 772 -98 176 26 579 92 793 131 91 16 206 36 255 45 50 9 124 22 165 30 178 33 705 127 810 145 63 11 180 32 260 46 180 32 401 37 518 10 324 -74 585 -319 712 -667 28 -74 28 -74 34 -5 39 437 50 1366 21 1892 -9 162 10 142 -189 209 -259 88 -667 140 -926 118z M9905 3114 c-135 -21 -317 -52 -520 -89 -398 -73 -519 -95 -775 -141 -135 -24 -281 -51 -325 -59 -44 -8 -195 -35 -335 -60 -140 -25 -291 -52 -335 -60 -44 -8 -195 -36 -335 -60 -140 -25 -291 -52 -335 -60 -44 -9 -231 -42 -415 -75 -184 -33 -371 -66 -415 -75 -44 -8 -156 -28 -250 -45 -159 -28 -210 -37 -417 -75 -46 -8 -195 -35 -333 -60 -137 -25 -286 -52 -330 -60 -44 -8 -195 -35 -335 -60 -140 -25 -291 -52 -335 -60 -44 -8 -195 -36 -335 -60 -241 -43 -322 -58 -500 -91 -41 -7 -190 -34 -330 -59 -140 -24 -291 -52 -335 -60 -44 -8 -195 -35 -335 -60 -337 -60 -411 -74 -500 -91 -478 -93 -873 33 -1102 352 -17 24 -33 42 -36 40 -6 -6 133 -423 230 -691 131 -359 327 -835 481 -1165 44 -95 44 -95 220 -88 97 3 209 12 249 18 40 6 98 15 128 20 30 5 222 39 425 75 204 36 431 77 505 90 74 13 225 40 335 60 243 44 365 65 558 99 82 15 232 42 335 60 103 19 304 55 447 81 143 25 294 52 335 60 130 24 238 43 500 90 140 25 291 52 335 60 123 23 569 103 670 121 50 8 124 22 165 30 41 8 228 42 415 75 349 62 1097 197 1240 224 44 8 233 42 420 75 187 34 401 73 475 86 74 14 187 34 250 45 63 11 187 33 275 49 88 17 201 37 250 46 320 56 389 74 505 135 376 195 510 606 325 994 -92 193 -260 337 -464 397 -65 19 -277 32 -346 22z' };
const RATIO = 713 / 899;   // пропорции рендера медали

const img = (src, c = '', eager) => `<img class="${c}" src="${src}" alt=""${eager ? '' : ' loading="lazy"'} draggable="false">`;
// металл: картинка предмета; блик и свет курсора ложатся только на него (маска — сама картинка),
// refl — отражение под предметом
const metal = (src, o = {}) => `<span class="lx-metal${o.cls ? ' ' + o.cls : ''}" style="--src:url('${abs(src)}')"${o.zoom === false ? '' : ` data-zoom="${src}"`}${o.glint ? ' data-glint' : ''}>
  ${img(src, 'lx-face', o.eager)}${o.back ? img(o.back, 'lx-back') : ''}<i class="lx-glint"></i><i class="lx-lamp"></i>${o.refl ? img(src, 'lx-refl', o.eager) + (o.back ? img(o.back, 'lx-refl lx-refl-b') : '') : ''}</span>`;
// заголовок главы — как во всех кейсах: подпись слева, заголовок и абзац справа
const head = ch => `<header class="lx-head">
  <span class="case-label lx-label" data-r>${H.T(ch.label)}</span>
  <h2 class="lx-title" data-r>${H.T(ch.title)}</h2>
  ${ch.text ? `<p class="lx-text" data-r>${H.T(ch.text)}</p>` : ''}
</header>`;
// переключатель — строка надписей; под текущей бежит тонкая линия, пока листается само
const tabs = (names, cls = '') => `<div class="lx-tabs${cls ? ' ' + cls : ''}" role="tablist">${names.map((n, i) =>
  `<button class="lx-tab" role="tab" aria-selected="${i === 0}"><span>${H.T(n)}</span><i></i></button>`).join('')}</div>`;

// крупно по нажатию: листаются все предметы блока
function zoomable(box){
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-zoom]');
    if (!b || !box.contains(b)) return;
    const scope = b.closest('.lx-sec, .lx-gate') || box;
    const list = [...scope.querySelectorAll('[data-zoom]')].filter(x => x.offsetParent);
    H.openViewer(list.map(x => x.dataset.zoom), list.indexOf(b), list.map(x => x.querySelector('img')));
  });
}
// листается само, пока блок на экране и его не трогали; первое нажатие — дальше листает только человек
function cycle(box, n, show, ms){
  const btns = [...box.querySelectorAll('.lx-tab')];
  let cur = 0, timer = 0, seen = false, touched = false;
  const run = () => {
    clearTimeout(timer);
    box.style.setProperty('--ms', ms + 'ms');
    btns.forEach(b => b.classList.remove('run'));
    if (touched || !seen || still()) return;
    void box.offsetWidth; btns[cur]?.classList.add('run');
    timer = setTimeout(() => held() ? run() : set(cur + 1), ms);
  };
  const set = i => {
    cur = (i + n) % n;
    btns.forEach((b, j) => b.setAttribute('aria-selected', j === cur));
    show(cur); run();
  };
  btns.forEach((b, i) => b.addEventListener('click', () => { touched = true; set(i); }));
  onScreen(box, v => { seen = v; run(); }, '-15% 0px');
  set(0);
}
// предметы с оборотом: по одному медленно показывают вторую сторону, пока блок на экране; наведение — тоже
function twoSided(box){
  const two = [...box.querySelectorAll('.lx-two')];
  two.forEach(f => {
    f.addEventListener('pointerenter', () => f.classList.add('flip'));
    f.addEventListener('pointerleave', () => f.classList.remove('flip'));
  });
  let k = 0, t = 0;
  const step = () => {
    if (held()) return;
    const vis = two.filter(f => f.offsetParent && !f.matches(':hover') && !f.closest('.lx-scene:not(.on)'));
    const f = vis[k++ % (vis.length || 1)];
    if (!f) return;
    f.classList.add('flip'); setTimeout(() => f.classList.remove('flip'), 2600);
  };
  if (two.length && !still()) onScreen(box, v => { clearInterval(t); if (v) t = setInterval(step, 4200); }, '-10% 0px');
}
// свет в витрине: курсор — лампа; пятно света на фоне и на самом металле, предмет едва поворачивается к свету
function light(root){
  root.querySelectorAll('.lx-room').forEach(room => {
    const ms = [...room.querySelectorAll('.lx-metal, .lx-one-medal')];
    let raf = 0, ev = null;
    const paint = () => {
      raf = 0;
      const rr = room.getBoundingClientRect();
      room.style.setProperty('--lx', (ev.clientX - rr.left).toFixed(0) + 'px');
      room.style.setProperty('--ly', (ev.clientY - rr.top).toFixed(0) + 'px');
      ms.forEach(m => {
        const r = m.getBoundingClientRect();
        if (!r.width) return;
        const x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
        m.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        m.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        m.style.setProperty('--ry', clamp((x - .5) * 3, -4, 4).toFixed(2) + 'deg');
        m.style.setProperty('--rx', clamp((.5 - y) * 2.4, -3, 3).toFixed(2) + 'deg');
      });
    };
    room.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      ev = e; room.classList.add('lit');
      if (!raf) raf = requestAnimationFrame(paint);
    });
    room.addEventListener('pointerleave', () => {
      room.classList.remove('lit');
      ms.forEach(m => { m.style.setProperty('--ry', '0deg'); m.style.setProperty('--rx', '0deg'); });
    });
  });
}

/* ---------- вход: сквозь логотип ----------
   Сцена закреплена под шапкой кейса. Страница закрывает темную витрину, в странице — прорезь в форме
   логотипа; прокрутка увеличивает прорезь, пока она не откроет витрину целиком (как в самой медали:
   логотип вынут из металла, и сквозь него видно то, что за ним). В витрине — четыре финальные медали */
let gateN = 0;
function gateHTML(show, L){
  const items = show.show.items.slice(0, 4), id = 'lxGate' + (++gateN);
  return `<div class="lx-gate">
    <div class="lx-gate-pin">
      <div class="lx-gate-wrap">
        <div class="lx-room lx-gate-room">
          <div class="lx-gate-set">${items.map((src, i) => `<figure class="lx-gm" style="--i:${i}">
              ${metal(src, { refl: true, eager: true })}
              ${(L.names || [])[i] ? `<figcaption>${H.T(L.names[i])}</figcaption>` : ''}
            </figure>`).join('')}</div>
        </div>
        <svg class="lx-gate-cover" aria-hidden="true" focusable="false">
          <defs><mask id="${id}"><rect x="-10%" y="-10%" width="120%" height="120%" fill="#fff"/>
            <g class="lx-gate-hole"><g transform="${SLOT.g}"><path d="${SLOT.d}" fill="#000"/></g></g></mask></defs>
          <rect class="lx-gate-veil" width="100%" height="100%" mask="url(#${id})"/>
        </svg>
      </div>
    </div>
  </div>`;
}
function liveGate(gate, content){
  const sc = gate.closest('#case') || document.scrollingElement || document.documentElement;
  const pin = gate.querySelector('.lx-gate-pin'), room = gate.querySelector('.lx-gate-room'),
        set = gate.querySelector('.lx-gate-set'), hole = gate.querySelector('.lx-gate-hole');
  const barEl = (gate.closest('#case') || document).querySelector('.case-bar');
  let g = null, raf = 0, last = -1, seen = true, drift = 0, t0 = performance.now();
  const measure = () => {
    const vh = sc.clientHeight, bh = barEl ? barEl.offsetHeight : 0;
    gate.style.setProperty('--lx-bar', bh + 'px');
    gate.style.setProperty('--lx-vh', vh + 'px');
    const rw = room.clientWidth, rh = room.clientHeight;
    if (!rw || !rh) { g = null; return; }
    // медали: четыре в ряд (на узком экране — две), по ширине витрины и не выше ее половины
    const n = rw < 720 || rw < rh * 1.08 ? 2 : 4, gap = clamp(rw * .02, 10, 36), padX = clamp(rw * .03, 14, 56);
    const mw = Math.min((rw - 2 * padX - (n - 1) * gap) / n, rh * (n === 2 ? .27 : .52) * RATIO);
    set.style.setProperty('--mw', mw.toFixed(1) + 'px');
    set.style.setProperty('--gap', gap.toFixed(1) + 'px');
    set.style.setProperty('--n', n);
    set.style.transform = '';
    // сколько прокрутки до того, как сцена закрепится под шапкой, и сколько — пока она закреплена
    const scTop = sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top;
    const lead = Math.max(0, gate.getBoundingClientRect().top - scTop + sc.scrollTop - bh);
    const track = gate.offsetHeight - pin.offsetHeight;
    // логотип на старте: во всю ширину витрины, но целиком в первом экране
    const avail = vh - bh - lead - 24;
    const lw = clamp(Math.max(avail, rh * .34) * SLOT.w / SLOT.h, Math.min(rw, 260), rw), k0 = lw / SLOT.w, lh = SLOT.h * k0;
    // на узком экране логотип ниже экрана по высоте — ставим его не под самый заголовок, а с воздухом
    const lx = (rw - lw) / 2, ly = Math.max(0, (avail - lh) * .34);
    // середина ряда медалей в покое — относительно витрины
    const ms = [...set.querySelectorAll('.lx-metal')], rr = room.getBoundingClientRect();
    const a = ms[0].getBoundingClientRect(), b = ms[ms.length - 1].getBoundingClientRect();
    // первый ряд (на узком экране рядов два): за прорезью на старте стоит именно он
    const cy = (a.top + b.bottom) / 2 - rr.top, rowW = ms[n - 1].getBoundingClientRect().right - a.left, rowY = (a.top + a.bottom) / 2 - rr.top;
    const s0 = clamp(lw * 1.04 / rowW, .7, 1.5);
    set.style.transformOrigin = `50% ${cy.toFixed(1)}px`;
    const far = Math.hypot(rw / 2, rh / 2) * 1.2;
    g = { lead, track, k0,
      F0: { x: lx + SLOT.fx * k0, y: ly + SLOT.fy * k0 }, C: { x: rw / 2, y: rh / 2 },
      Smax: Math.max(4, far / (SLOT.r * k0)),
      // на старте ряд медалей стоит за прорезью — во всю ее ширину
      dy0: ly + lh * .54 - cy - (rowY - cy) * s0, s0 };
  };
  const frame = () => {
    raf = 0;
    if (!g) return;
    const p = clamp(sc.scrollTop / Math.max(1, g.lead + g.track * .86));
    // пока прорезь узкая, ряд медалей медленно плывет за ней: металл в логотипе живой
    const calm = 1 - smooth(0, .45, p), moving = calm > 0 && seen && !still() && !held();
    const dx = moving ? Math.sin((performance.now() - t0) / 3800) * 26 * calm : drift * calm;
    if (moving) { drift = dx / (calm || 1); raf = requestAnimationFrame(frame); }
    if (p === last && !moving) return;
    last = p;
    // прорезь растет вокруг точки в середине штриха, а сама точка плывет к центру витрины
    const k = g.k0 * Math.exp(Math.log(g.Smax) * Math.pow(p, 1.25)), t = smooth(0, .8, p);
    const fx = lerp(g.F0.x, g.C.x, t), fy = lerp(g.F0.y, g.C.y, t);
    hole.setAttribute('transform', `translate(${(fx - SLOT.fx * k + 2).toFixed(2)} ${(fy - SLOT.fy * k + 2).toFixed(2)}) scale(${k.toFixed(5)})`);
    const q = smooth(0, 1, p);
    set.style.transform = `translate3d(${dx.toFixed(1)}px,${lerp(g.dy0, 0, q).toFixed(1)}px,0) scale(${lerp(g.s0, 1, q).toFixed(4)})`;
    gate.style.setProperty('--open', smooth(.78, 1, p).toFixed(3));
    gate.style.setProperty('--dim', (1 - smooth(0, .6, p)).toFixed(3));
    gate.classList.toggle('open', p >= 1);
  };
  const on = () => {
    if (!gate.isConnected) { sc.removeEventListener('scroll', on); removeEventListener('resize', re); ro.disconnect(); return; }
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const re = () => { measure(); last = -1; on(); };
  const ro = new ResizeObserver(re);
  sc.addEventListener('scroll', on, { passive: true });
  addEventListener('resize', re);
  // заголовок кейса над сценой меняет высоту (шрифты, смена версии) — прорезь пересчитывается
  const headEl = content.querySelector('.case-head');
  if (headEl) ro.observe(headEl);
  ro.observe(room);
  onScreen(gate, v => { seen = v; if (v) on(); });
  re();
}

/* ---------- предмет каталога: картинка, у которой может быть оборот ---------- */
const piece = it => {
  const o = typeof it === 'string' ? { img: it } : it;
  return `<figure class="lx-piece${o.back ? ' lx-two' : ''}${o.pick ? ' lx-pick' : ''}">
    ${metal(o.img, { back: o.back })}
    ${o.cap || o.pick ? `<figcaption>${o.cap ? `<span>${H.T(o.cap)}</span>` : ''}${o.pick ? `<b class="lx-chip">${H.T(o.pick)}</b>` : ''}</figcaption>` : ''}
  </figure>`;
};

/* ---------- концепции: все идеи сразу, каждую можно повернуть ----------
   Все тринадцать идей видны сразу, без переключателя (просьба 31.12): четыре ряда-направления, слева название и мысль,
   справа предметы; ряды плотные — на экране компьютера видны почти все разом (крупными рядами блок занимал три экрана,
   и направления приходилось листать). Каждая идея собрана в Blender по эскизу (исходники/akbars-ideas: один свет, одно золото)
   и снята по кругу — 48 кадров одной картинкой-сеткой 8 × 6 (img/akbars/ideas/turn/<имя>.webp, размер кадра — TURN).
   В покое стоит четкий кадр (-a — лицо, -b — оборот), сетка кадров подгружается, только когда предмет вот-вот повернется:
   под курсором (идет за ним), под пальцем или в свою очередь — предметы на экране по одному поворачиваются сами.
   Гироскоп заводится чаще остальных и делает два оборота: в три четверти он разложен, в фас кольца ложатся в диск —
   «сложенная — обычная медаль». Медленно и без остановки его не крутим: тонкие кольца между кадрами двоятся.
   Нажатие — крупный вид: предмет поворачивается сам, его можно крутить рукой. Своего фона у блока нет (просьба 30.12). */
// картинка эскиза → имя модели (у пары «лицо / оборот» теперь один предмет — его можно повернуть)
const IDEA3D = { 'idea-gyro': 'gyro', 'idea-bars': 'bars', 'idea-split': 'split', 'idea-land': 'land', 'idea-duo-gold': 'duo',
  'idea-pyramid': 'pyramid', 'idea-leopard': 'leopard', 'idea-ring': 'ring', 'idea-cut': 'cut',
  'wear-stand': 'stand', 'wear-ribbon': 'ribbon', 'wear-chain': 'chain', 'wear-box': 'box' };
// размер кадра в сетке — печатает исходники/akbars-ideas/finish-turn.py
const TURN = {gyro:[360,378],bars:[360,360],split:[360,360],land:[360,360],duo:[360,360],pyramid:[412,316],leopard:[360,360],ring:[360,360],cut:[362,362],
  stand:[336,354],ribbon:[282,556],chain:[196,540],box:[520,432]};
const TN = 48, TCOLS = 8, HALF = TN / 2;
const TWO = ['duo', 'ring', 'cut'];   // у этих на обороте есть рисунок: сами показывают его и возвращаются
// у этих оборот гладкий (по эскизам оборота нет) или смотреть там не на что: в покое всегда стоят лицом
const BLANK = ['bars', 'split', 'land', 'leopard', 'box'];
const ICON = d => `<svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="${d}"/></svg>`;
const turnName = it => { const m = /([\w-]+)\.webp$/.exec(typeof it === 'string' ? it : it.img); return m && TURN[IDEA3D[m[1]]] ? IDEA3D[m[1]] : null; };
const turnSrc = (it, suf = '') => (typeof it === 'string' ? it : it.img).replace(/[\w-]+\.webp$/, 'ideas/turn/' + turnName(it) + suf + '.webp');

// сетки кадров: в памяти держим не больше SHEETS_MAX (распакованная сетка — до 25 МБ), давно не нужные выгружаем
const sheets = new Map(), SHEETS_MAX = 5;
function sheet(url){
  let s = sheets.get(url);
  if (!s) {
    s = { bmp: null, at: 0 };
    // сетка грузится не через разметку — страховка сайта (app.js) ее ошибку не увидит; поэтому здесь своя:
    // jsDelivr не отдал файл (на свежей версии бывает 403) — берем его прямо с GitHub, из утвержденной ветки live
    const load = u => new Promise((ok, no) => { const im = new Image(); im.decoding = 'async'; im.onload = () => ok(im); im.onerror = no; im.src = u; });
    const m = /^https:\/\/cdn\.jsdelivr\.net\/gh\/kupdasha\/my-site@[^/]+\/(.+?)(\?.*)?$/.exec(url);
    s.ready = load(url).catch(e => m ? load('https://raw.githubusercontent.com/kupdasha/my-site/live/' + m[1]) : Promise.reject(e))
      .then(im => window.createImageBitmap ? createImageBitmap(im).catch(() => im) : im)
      .then(b => { s.bmp = b; return b; }, () => { sheets.delete(url); return null; });
    sheets.set(url, s);
  }
  s.at = performance.now();
  if (sheets.size > SHEETS_MAX) {
    [...sheets].filter(([u, x]) => x.bmp && u !== url && s.at - x.at > 1500).sort((a, b) => a[1].at - b[1].at)
      .slice(0, sheets.size - SHEETS_MAX).forEach(([u, x]) => { if (x.bmp.close) x.bmp.close(); sheets.delete(u); });
  }
  return s;
}
// поворотный предмет: box — .lx-spin с двумя кадрами покоя и холстом; угол a — в кадрах (48 — полный оборот)
function turner(box, name, url, wake){
  const cv = box.querySelector('canvas'), ctx = cv.getContext('2d'), [cw, ch] = TURN[name];
  // кадр оборота появляется в разметке, только когда понадобился: сайт считает все картинки кейса в плашке загрузки
  const front = box.querySelector('img.a');
  let back = null;
  const pic = r => {
    if (!r) return front;
    if (!back) { back = new Image(); back.className = 'b'; back.alt = ''; back.draggable = false; back.src = box.dataset.b; box.insertBefore(back, cv); }
    return back;
  };
  const io = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, out = p => 1 - Math.pow(1 - p, 3);
  let from = 0, to = 0, t0 = 0, dur = 0, ease = io, done = null, drawn = NaN;
  const T = { a: 0, v: 0, mode: 'rest', name, hot: false, quick: false };
  const put = (b, n, al) => { const sw = b.width / TCOLS, sh = b.height / (TN / TCOLS); ctx.globalAlpha = al; ctx.drawImage(b, (n % TCOLS) * sw, (n / TCOLS | 0) * sh, sw, sh, 0, 0, cw, ch); };
  // между соседними кадрами — перетекание; на целом кадре рисуется он один, поэтому в покое предмет четкий
  const paint = () => {
    const b = sheet(url).bmp;
    if (!b) return false;
    const f = ((T.a % TN) + TN) % TN;
    if (f === drawn) return true;
    const i = Math.floor(f), k = f - i;
    ctx.clearRect(0, 0, cw, ch);
    if (k < .04) put(b, i, 1);
    else if (k > .96) put(b, (i + 1) % TN, 1);
    else { put(b, i, 1 - k); ctx.globalCompositeOperation = 'lighter'; put(b, (i + 1) % TN, k); ctx.globalCompositeOperation = 'source-over'; }
    ctx.globalAlpha = 1; drawn = f;
    return true;
  };
  // покой — только лицом или оборотом в три четверти: там стоит четкий кадр
  const rest = () => {
    T.mode = 'rest'; T.v = 0; T.a = Math.round(T.a / HALF) * HALF;
    paint();
    const r = ((T.a / HALF) % 2 + 2) % 2, im = pic(r);
    const show = () => { if (T.mode !== 'rest') return; box.classList.toggle('back', r === 1); box.classList.remove('live'); };
    if (im.complete && im.naturalWidth) show(); else im.decode().then(show, () => {});
  };
  const tween = (target, ms, fn, cb) => { from = T.a; to = target; dur = ms; ease = fn; t0 = -1; done = cb || null; T.mode = 'tween'; wake(); };
  T.side = () => ((Math.round(T.a / HALF) % 2) + 2) % 2;                       // 0 — лицо, 1 — оборот
  T.want = () => sheet(url).ready;
  T.spin = (turns, ms) => new Promise(ok => tween(Math.round(T.a / HALF) * HALF + turns * TN, ms, io, ok));
  // отпустили — предмет доворачивается до покоя: до лица или оборота, а если оборот гладкий (BLANK) — всегда до лица
  const unit = BLANK.includes(name) ? TN : HALF;
  T.settle = () => { const g = Math.round((T.a + clamp(T.v * .1, -HALF / 2, HALF / 2)) / unit) * unit; tween(g, clamp(Math.abs(g - T.a) * 28 + 300, 300, 1200), out); };
  T.follow = (target, quick) => { to = target; T.quick = !!quick; T.mode = 'follow'; wake(); };
  T.fling = v => { T.v = v; T.mode = 'free'; wake(); };
  T.step = (dt, now) => {
    if (T.mode === 'rest') return false;
    if (!sheet(url).bmp) return true;                                            // кадры еще грузятся — предмет ждет на месте
    if (T.mode === 'tween') {
      if (t0 < 0) t0 = now;
      const p = clamp((now - t0) / dur);
      T.a = lerp(from, to, ease(p));
      if (p >= 1) { const cb = done; done = null; T.a = to; rest(); if (cb) cb(); return T.mode !== 'rest'; }
    } else if (T.mode === 'follow') {
      const d = to - T.a;
      T.a = Math.abs(d) < .02 ? to : T.a + d * (1 - Math.exp(-dt * (T.quick ? 32 : 14)));
    } else if (T.mode === 'free') {
      T.a += T.v * dt; T.v *= Math.exp(-dt * 2.4);
      if (Math.abs(T.v) < 6) T.settle();
    }
    if (paint()) box.classList.add('live');
    return true;
  };
  return T;
}
// предмет идет за рукой: палец (а в крупном виде и мышь) тянет вбок — предмет поворачивается, отпустили — докручивается сам
function grip(el, get, o = {}){
  let d = null, last = 0;
  const k = () => TN / (el.getBoundingClientRect().width || 300) * (o.gain || 1);
  el.addEventListener('pointerdown', e => {
    const T = get();
    if (!T || (e.pointerType === 'mouse' && (!o.mouse || e.button))) return;
    d = { id: e.pointerId, x: e.clientX, a: T.a, lx: e.clientX, lt: e.timeStamp, v: 0, moved: false };
    T.want();
    if (o.mouse) e.preventDefault();
  });
  el.addEventListener('pointermove', e => {
    const T = get();
    if (!d || !T || d.id !== e.pointerId) return;
    if (!d.moved) {
      if (Math.abs(e.clientX - d.x) < 6) return;
      d.moved = true; d.x = e.clientX; d.a = T.a; T.hot = true;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      if (o.start) o.start();
    }
    T.follow(Math.round(d.a + (e.clientX - d.x) * k()), true);   // по целым кадрам: рука остановилась — предмет четкий, без двоения
    const dt = (e.timeStamp - d.lt) / 1000;
    if (dt > 0) d.v = lerp(d.v, (e.clientX - d.lx) * k() / dt, .5);
    d.lx = e.clientX; d.lt = e.timeStamp;
  });
  const up = e => {
    const T = get();
    if (!d || d.id !== e.pointerId) return;
    if (d.moved && T) {
      T.hot = false; last = performance.now();
      const v = e.timeStamp - d.lt < 90 ? clamp(d.v, -170, 170) : 0;
      T.v = v;
      if (Math.abs(v) > 8) T.fling(v); else T.settle();
    }
    d = null;
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  return { dragged: () => performance.now() - last < 350 };
}
const spinner = (name, a, b, lazy) => { const [w, h] = TURN[name];
  return `<span class="lx-spin" style="--k:${(w / h).toFixed(4)}" data-b="${b}"><img class="a" src="${a}" alt=""${lazy ? ' loading="lazy"' : ''} draggable="false" width="${w}" height="${h}"><canvas width="${w}" height="${h}"></canvas></span>`; };
const plain = s => String(H.pick(s) || '').replace(/[«»"<>&]/g, '');
function ideasHTML(ch){
  const fig = (it, g) => {
    const o = typeof it === 'string' ? { img: it } : it, n = turnName(o);
    if (!n) return piece(it);
    return `<figure class="lx-idea${o.pick ? ' lx-pick' : ''}" data-turn="${n}" data-sheet="${turnSrc(o, LITE ? '-s' : '')}" data-xl="${turnSrc(o, '-a-xl')}" data-xlb="${turnSrc(o, '-b-xl')}" tabindex="0" role="button" aria-label="${plain(o.cap || g.name)}: рассмотреть и повернуть">
      <span class="lx-idea-stage">${spinner(n, turnSrc(o, '-a'), turnSrc(o, '-b'), true)}</span>
      ${o.cap || o.pick ? `<figcaption>${o.cap ? `<span>${H.T(o.cap)}</span>` : ''}${o.pick ? `<b class="lx-chip">${H.T(o.pick)}</b>` : ''}</figcaption>` : ''}
    </figure>`;
  };
  const say = g => `<div class="lx-dir-say"><h3>${H.T(g.name)}</h3>${g.text ? `<p>${H.T(g.text)}</p>` : ''}</div>`;
  // композиция «змейкой»: знаки то слева, то справа от текста направления (стороны чередует CSS по номеру ряда);
  // data-n — сколько знаков в направлении: у единственного (гироскоп) знак стоит рядом со своим текстом
  return `<section class="lx-sec wrap lx-ideas">
    ${head(ch)}
    <div class="lx-field">${ch.ideas.groups.map(g => `<div class="lx-dir" data-r data-n="${g.items.length}">${say(g)}${g.items.map(it => fig(it, g)).join('')}</div>`).join('')}</div>
  </section>`;
}
function liveIdeas(sec, ch){
  const field = sec.querySelector('.lx-field');
  let raf = 0, prev = 0, on = false, kick = 0, wind = 0, turn = 0, backs = [];
  const wake = () => { if (!raf) { prev = performance.now(); raf = requestAnimationFrame(loop); } };
  const groups = ch.ideas.groups;
  const pcs = [...field.querySelectorAll('.lx-idea[data-turn]')].map((fig, i) => {
    const name = fig.dataset.turn, box = fig.querySelector('.lx-spin'), T = turner(box, name, fig.dataset.sheet, wake);
    const p = { fig, name, T, vis: false, two: TWO.includes(name), gyro: name === 'gyro',
      cap: fig.querySelector('figcaption span'), dir: fig.closest('.lx-dir').querySelector('h3') };
    new IntersectionObserver(([e]) => { p.vis = e.isIntersecting; if (p.vis) wake(); }, { rootMargin: '-8% 0px' }).observe(fig);
    // под курсором предмет идет за ним: провели над медалью — она повернулась
    let hx = 0, ha = 0;
    fig.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { T.hot = true; hx = e.clientX; ha = T.a; T.want(); } });
    fig.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || !T.hot) return;
      const w = box.getBoundingClientRect().width || 300;
      if (T.mode !== 'follow') { if (Math.abs(e.clientX - hx) < 4) return; hx = e.clientX; ha = T.a; }
      T.follow(Math.round(ha + (e.clientX - hx) / w * TN));
    });
    fig.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; T.hot = false; if (T.mode === 'follow') T.settle(); });
    const g = grip(fig, () => T);
    const open = () => zoom.open(i);
    fig.addEventListener('click', () => { if (!g.dragged() && !held()) open(); });   // пока ставят комментарий, крупный вид не открывается
    fig.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); T.want(); T.follow(Math.round(T.a) + (e.key === 'ArrowRight' ? 3 : -3)); clearTimeout(p.kt); p.kt = setTimeout(() => { if (T.mode === 'follow' && !T.hot) T.settle(); }, 1600); }
    });
    return p;
  });
  const gyro = pcs.find(p => p.gyro), others = pcs.filter(p => !p.gyro);
  // крупный вид закрыли — предметы в рядах снова поворачиваются сами (пока он открыт, цикл стоит)
  const zoom = zoomView(pcs, () => sec.isConnected, () => { kick = performance.now(); wind = performance.now() - 600; wake(); });
  onScreen(field, v => { on = v; if (v) { kick = performance.now() - 900; wind = performance.now() - 800; wake(); } }, '0px');
  function loop(now){
    raf = 0;
    if (!sec.isConnected) { zoom.destroy(); return; }
    const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    if (held()) { raf = requestAnimationFrame(loop); return; }                  // ставят комментарий — все замирает
    const auto = on && !still() && !zoom.isOpen();
    if (auto) {
      // гироскоп заводится сам: два оборота, короткая пауза — и снова
      if (gyro && gyro.vis && !gyro.T.hot) {
        if (gyro.T.mode !== 'rest') wind = now;
        else if (now - wind > 1400) { wind = now; gyro.T.want().then(b => { if (b && gyro.T.mode === 'rest' && !gyro.T.hot && on) gyro.T.spin(gyro.T.side() ? 1.5 : 2, 4400); }); }
      }
      // предметы на экране по одному поворачиваются сами; следующий заранее подгружает свои кадры
      if (now - kick > 1500) {
        kick = now;
        const seen = others.filter(p => p.vis);
        if (seen.length) {
          const p = seen[turn % seen.length], next = seen[(turn + 1) % seen.length]; turn++;
          next.T.want();
          if (p.T.mode === 'rest' && !p.T.hot) {
            const half = p.two || p.T.side() === 1;
            p.T.want().then(b => { if (b && p.T.mode === 'rest' && !p.T.hot && on) p.T.spin(half ? .5 : 1, half ? 1500 : 2600); });
            if (p.two && p.T.side() === 0) backs.push({ p, at: now + 4600 });
          }
        }
      }
      backs = backs.filter(b => {
        if (now < b.at) return true;
        if (b.p.T.mode === 'rest' && !b.p.T.hot && b.p.T.side() === 1) b.p.T.spin(.5, 1500);
        return false;
      });
    }
    let more = false;
    pcs.forEach(p => { more = p.T.step(dt, now) || more; });
    if (more || auto) raf = requestAnimationFrame(loop);
  }
}
// крупный вид: предмет на темной подложке просмотра (как у всех картинок сайта), поворачивается сам, рукой — крутится
function zoomView(pcs, alive, after){
  let box = null, cur = -1, T = null, raf = 0, prev = 0, tm = 0, touched = false, from = null;
  const isOpen = () => !!box && box.classList.contains('open');
  const wake = () => { if (!raf) { prev = performance.now(); raf = requestAnimationFrame(loop); } };
  function loop(now){
    raf = 0;
    if (!isOpen() || !T) return;
    if (!alive()) { close(); return; }
    const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    if (held()) { raf = requestAnimationFrame(loop); return; }
    if (T.step(dt, now)) raf = requestAnimationFrame(loop);
  }
  const auto = first => {
    clearTimeout(tm);
    if (!isOpen() || touched || still()) return;
    const p = pcs[cur];
    tm = setTimeout(() => {
      if (!isOpen() || touched || T.mode !== 'rest' || held()) { if (isOpen() && !touched) auto(); return; }
      const half = p.two || T.side() === 1;
      T.spin(p.gyro ? (half ? 1.5 : 2) : half ? .5 : 1, p.gyro ? 4600 : half ? 1700 : 3200).then(() => auto());
    }, first ? 900 : p.gyro ? 1500 : 2300);
  };
  const show = (i, dir = 0) => {
    cur = (i + pcs.length) % pcs.length;
    const p = pcs[cur], fig = box.querySelector('.lx-zoom-fig'), small = p.fig.querySelector('img.a');
    clearTimeout(tm); touched = false;
    fig.innerHTML = spinner(p.name, small.currentSrc || small.src, p.fig.dataset.xlb);
    const sp = fig.firstElementChild, a = sp.querySelector('img.a');
    // сначала стоит кадр из ряда, четкий крупный подменяет его, как загрузится
    const xl = new Image(); xl.src = p.fig.dataset.xl;
    xl.decode().then(() => { if (a.isConnected) a.src = xl.src; }, () => {});
    // в крупном виде — всегда полная сетка кадров: легкая (телефон) при таком размере слишком мягкая
    T = turner(sp, p.name, p.fig.dataset.sheet.replace(/-s\.webp$/, '.webp'), wake);
    T.want();
    box.querySelector('.lx-zoom-say').innerHTML = `<b>${(p.cap || p.dir).innerHTML}</b>${p.cap ? `<span>${p.dir.innerHTML}</span>` : ''}`;
    if (dir) sp.animate([{ opacity: 0, transform: `translateX(${dir * 40}px)` }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' });
    auto(true);
  };
  const key = e => {
    if (!isOpen()) return;
    // клавиша достается только крупному виду: иначе Esc заодно закрывал сам кейс (его слушает app.js)
    if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); }
    else if (e.key === 'ArrowLeft') { e.stopImmediatePropagation(); show(cur - 1, -1); }
    else if (e.key === 'ArrowRight') { e.stopImmediatePropagation(); show(cur + 1, 1); }
  };
  const build = () => {
    box = document.createElement('div');
    box.className = 'lx lx-zoom';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'идея крупно');
    box.innerHTML = `<figure class="lx-zoom-fig"></figure><p class="lx-zoom-say"></p>
      <button class="viewer-close" aria-label="Закрыть">${ICON('M4 4l12 12M16 4L4 16')}</button>
      <button class="viewer-nav prev" aria-label="Предыдущая идея">${ICON('M12 4l-6 6 6 6')}</button>
      <button class="viewer-nav next" aria-label="Следующая идея">${ICON('M8 4l6 6-6 6')}</button>`;
    document.body.appendChild(box);
    grip(box.querySelector('.lx-zoom-fig'), () => T, { mouse: true, gain: .8, start: () => { touched = true; clearTimeout(tm); } });
    box.addEventListener('click', e => {
      if (e.target.closest('.prev')) show(cur - 1, -1);
      else if (e.target.closest('.next')) show(cur + 1, 1);
      else if (!e.target.closest('.lx-zoom-fig')) close();
    });
    box.addEventListener('wheel', e => e.preventDefault(), { passive: false });
    addEventListener('keydown', key, true);   // на входе события — раньше обработчиков сайта
  };
  function open(i){
    if (!box) build();
    from = document.activeElement;
    box.getBoundingClientRect(); box.classList.add('open');
    show(i);
    box.querySelector('.viewer-close').focus({ preventScroll: true });
  }
  function close(){
    if (!box) return;
    clearTimeout(tm); box.classList.remove('open'); T = null;
    if (from && from.isConnected) from.focus({ preventScroll: true });
    if (after) after();
  }
  const destroy = () => { clearTimeout(tm); removeEventListener('keydown', key, true); if (box) box.remove(); box = null; T = null; };
  return { open, close, isOpen, destroy };
}

/* ---------- поиски: этапы строкой надписей, под ними — крупные планы на костюме ---------- */
function roundsHTML(ch){
  const c = ch.rounds;
  return `<section class="lx-sec wrap lx-rounds">
    ${head(ch)}
    <div class="lx-pager" data-r>
      ${tabs(c.steps.map(s => s.name))}
      <div class="lx-scenes">${c.steps.map((s, i) => `<div class="lx-scene${i ? '' : ' on'}">
          <div class="lx-shelf" style="--n:${s.items.length}">${s.items.map(piece).join('')}</div>
          <p class="lx-about">${H.T(s.text)}</p>
        </div>`).join('')}</div>
    </div>
    ${c.wear ? `<div class="lx-wears" data-r>
      <span class="lx-cap">${H.T(c.wear.label)}</span>
      <div class="lx-wears-row">${c.wear.items.map(w => `<figure>
          <button class="lx-wear" data-zoom="${w.img}" aria-label="Увеличить">${img(w.img)}</button>
          <figcaption>${H.T(w.cap)}</figcaption>
        </figure>`).join('')}</div>
    </div>` : ''}
  </section>`;
}
function liveRounds(sec, ch){
  const list = [...sec.querySelectorAll('.lx-scene')];
  // картинки первых двух вкладок приходят вместе с главой, остальных — когда вкладка открыта или следующая на очереди
  list.slice(2).forEach(later);
  cycle(sec.querySelector('.lx-pager'), list.length, i => {
    list.forEach((s, j) => s.classList.toggle('on', i === j));
    if (sec.dataset.awake) [list[i], list[(i + 1) % list.length]].forEach(s => unhold(s, true));
  }, ch.rounds.ms || 6400);
}

/* ---------- система: одна медаль в темной витрине меняет металл на месте ----------
   Все рендеры уровней сняты с одной точки, поэтому медаль стоит неподвижно, а новый металл
   «напыляется» по ней слева направо — по границе идет блик. Слева уровни (они же переключатель),
   справа металл уровня и два варианта отделки. Картинки — img/akbars/lux/lv-<уровень><a|b>.webp:
   те же рендеры, приведенные к одному холсту */
const bigLevel = s => s.replace(/level-(\d)-([ab])\.webp/, 'lux/lv-$1$2.webp');
function levelsHTML(ch, L){
  const c = ch.levels, lv = c.levels, ui = L.ui || {};
  const srcs = lv.flatMap(l => [bigLevel(l.a), bigLevel(l.b)]);   // номер картинки = уровень × 2 + отделка
  return `<section class="lx-sec lx-levels">
    <div class="wrap">${head(ch)}</div>
    <div class="lx-band" data-r>
      <div class="lx-room lx-one">
        ${tabs(lv.map(l => l.name), 'lx-tabs-v')}
        <button class="lx-one-medal" aria-label="Увеличить" style="--src:url('${abs(srcs[0])}')">
          ${srcs.map((s, i) => `<img class="lx-one-img${i ? '' : ' on'}" src="${s}" alt="" draggable="false">`).join('')}
          <i class="lx-one-glint"></i><i class="lx-lamp"></i>
          <span class="lx-one-refl">${srcs.map((s, i) => `<img${i ? '' : ' class="on"'} src="${s}" alt="" draggable="false">`).join('')}</span>
        </button>
        <div class="lx-one-side">
          <div class="lx-kv">
            ${ui.metal ? `<span class="lx-kv-k">${H.T(ui.metal)}</span>` : ''}
            <p class="lx-one-metal">${lv.map((l, i) => `<span${i ? '' : ' class="on"'}>${H.T(l.metal)}</span>`).join('')}</p>
          </div>
          <div class="lx-kv">
            ${ui.finish ? `<span class="lx-kv-k">${H.T(ui.finish)}</span>` : ''}
            <div class="lx-opts">${c.finishes.map((f, i) => `<button class="lx-opt" aria-pressed="${i === 0}">${H.T(f)}</button>`).join('')}</div>
          </div>
        </div>
      </div>
    </div>
  </section>`;
}
function liveLevels(sec, ch){
  const c = ch.levels, n = c.levels.length, MS = c.ms || 4400;
  const one = sec.querySelector('.lx-one'), medal = sec.querySelector('.lx-one-medal');
  const imgs = [...medal.querySelectorAll('.lx-one-img')], refl = [...medal.querySelectorAll('.lx-one-refl img')];
  const btns = [...one.querySelectorAll('.lx-tab')], opts = [...one.querySelectorAll('.lx-opt')];
  const metals = [...one.querySelectorAll('.lx-one-metal span')];
  let lv = 0, fin = 0, cur = 0, timer = 0, seen = false, touched = false;
  // шесть рендеров — почти мегабайт: с главой приходит первый, остальные — по одному, в порядке показа, когда витрина на экране
  imgs.forEach((im, k) => { if (k) [im, refl[k]].forEach(x => x && x.setAttribute('data-later', '')); });
  const need = k => [imgs[k], refl[k]].forEach(give);
  const order = []; for (let f = 0; f < 2; f++) for (let l = 0; l < n; l++) order.push(l * 2 + f);
  let fed = 0;
  const feed = () => {
    if (fed) return; fed = 1;
    const next = () => {
      if (fed >= order.length || !sec.isConnected) return;
      const k = order[fed++]; need(k);
      if (imgs[k].complete && imgs[k].naturalWidth) next(); else ['load', 'error'].forEach(ev => imgs[k].addEventListener(ev, next, { once: true }));
    };
    next();
  };
  const settle = () => imgs.forEach((im, j) => { im.classList.toggle('on', j === cur); im.classList.remove('in'); });
  const paint = () => {
    const k = lv * 2 + fin;
    btns.forEach((b, j) => b.setAttribute('aria-selected', j === lv));
    opts.forEach((b, j) => b.setAttribute('aria-pressed', j === fin));
    metals.forEach((m, j) => m.classList.toggle('on', j === lv));
    if (k === cur) return;
    const prev = cur;
    cur = k; need(k);
    refl.forEach((r, j) => r.classList.toggle('on', j === k));
    if (still()) return settle();
    // прежний металл остается под новым, новый проявляется поверх
    imgs.forEach((im, j) => { im.classList.toggle('on', j === prev); im.classList.remove('in'); });
    medal.classList.remove('plate');
    void medal.offsetWidth;
    imgs[k].classList.add('in'); medal.classList.add('plate');
  };
  medal.addEventListener('animationend', e => { if (e.target === imgs[cur]) settle(); });
  const run = () => {
    clearTimeout(timer);
    one.style.setProperty('--ms', MS + 'ms');
    btns.forEach(b => b.classList.remove('run'));
    if (touched || !seen || still()) return;
    void one.offsetWidth; btns[lv].classList.add('run');
    // сама по кругу: три уровня в одной отделке, потом три в другой
    timer = setTimeout(() => { if (held()) return run(); lv = (lv + 1) % n; if (!lv) fin = 1 - fin; paint(); run(); }, MS);
  };
  btns.forEach((b, i) => b.addEventListener('click', () => { touched = true; lv = i; paint(); run(); }));
  opts.forEach((b, i) => b.addEventListener('click', () => { touched = true; fin = i; paint(); run(); }));
  medal.addEventListener('click', () => H.openViewer(imgs.map(im => im.dataset.lz || im.getAttribute('src')), cur, imgs));
  onScreen(one, v => { seen = v; if (v) feed(); run(); }, '-15% 0px');
}

/* ---------- чертеж: три вещи в одном масштабе; слева от границы — линии, справа — рендер ---------- */
function planHTML(ch){
  const c = ch.plan;
  return `<section class="lx-sec wrap lx-plan">
    ${head(ch)}
    <div class="lx-board" data-r>
      ${c.items.map(it => `<figure class="lx-part">
        <div class="lx-obj" style="aspect-ratio:${it.ratio};--cm:${it.cm}">
          ${img(it.img, 'lx-render')}
          <i class="lx-lines" style="--mask:url('${abs(it.line)}')"></i>
          ${it.x ? `<span class="lx-dim lx-dx"><b>${H.T(it.x)}</b></span>` : ''}
          ${it.y ? `<span class="lx-dim lx-dy"><b>${H.T(it.y)}</b></span>` : ''}
        </div>
        <figcaption>${H.T(it.name)}</figcaption>
      </figure>`).join('')}
      <i class="lx-cut" aria-hidden="true"></i>
    </div>
    ${c.note ? `<p class="lx-about lx-plan-note" data-r>${H.T(c.note)}</p>` : ''}
  </section>`;
}
function livePlan(sec){
  const board = sec.querySelector('.lx-board'), objs = [...sec.querySelectorAll('.lx-obj')];
  let x = 50, auto = true, seen = false, raf = 0, t0 = 0;
  // граница общая для всей доски, а каждой вещи — свое место разреза
  const put = v => {
    x = clamp(v, 0, 100); board.style.setProperty('--x', x + '%');
    const r = board.getBoundingClientRect(), at = r.left + r.width * x / 100;
    objs.forEach(o => { const b = o.getBoundingClientRect(); if (b.width) o.style.setProperty('--lx', clamp((at - b.left) / b.width * 100, 0, 100) + '%'); });
  };
  // граница сама медленно ходит от края до края, пока не тронули
  const tick = t => {
    if (!t0) t0 = t;
    if (held()) t0 += 16; else put(50 + Math.sin((t - t0) / 2600) * 46);
    if (auto && seen) raf = requestAnimationFrame(tick);
  };
  const go = () => { cancelAnimationFrame(raf); if (auto && seen && !still()) raf = requestAnimationFrame(tick); };
  const move = e => { const r = board.getBoundingClientRect(); put((e.clientX - r.left) / r.width * 100); };
  const mine = () => !document.documentElement.classList.contains('kc-adding');
  board.addEventListener('pointermove', e => { if (mine() && (e.pointerType === 'mouse' || board.hasPointerCapture(e.pointerId))) { auto = false; cancelAnimationFrame(raf); move(e); } });
  board.addEventListener('pointerdown', e => { if (!mine()) return; auto = false; cancelAnimationFrame(raf); board.setPointerCapture(e.pointerId); move(e); });
  onScreen(board, v => { seen = v; if (v) board.classList.add('drawn'); go(); });
  addEventListener('resize', () => put(x));
  put(x);
}

/* ---------- подставка: в темной витрине поворачивается к зрителю то лицом, то оборотом; рядом три металла ---------- */
function standHTML(ch, L){
  const c = ch.stand, ui = L.ui || {};
  return `<section class="lx-sec lx-stand">
    <div class="wrap">${head(ch)}</div>
    <div class="lx-band" data-r>
      <div class="lx-room lx-st">
        <div class="lx-st-view">
          <div class="lx-st-turn">${metal(c.front, { refl: true, cls: 'on' })}${metal(c.back, { refl: true })}</div>
          ${ui.front && ui.back ? tabs([ui.front, ui.back]) : ''}
        </div>
        <div class="lx-st-metals">${c.items.map(it => `<figure>
            ${metal(it.img, { refl: true })}
            <figcaption>${H.T(it.cap)}</figcaption>
          </figure>`).join('')}</div>
      </div>
    </div>
  </section>`;
}
function liveStand(sec, ch){
  const view = sec.querySelector('.lx-st-view'), sides = [...view.querySelectorAll('.lx-st-turn .lx-metal')];
  if (!view.querySelector('.lx-tab')) return;
  const turn = view.querySelector('.lx-st-turn');
  let first = true;
  cycle(view, sides.length, i => {
    if (!first) turn.classList.add('turned');   // до первой смены стороны ничего не поворачивается
    first = false;
    sides.forEach((s, j) => s.classList.toggle('on', i === j));
  }, ch.stand.ms || 5200);
}

/* ---------- коробка: открытая и три крышки, которые меняются местами ---------- */
function boxHTML(ch){
  const c = ch.box;
  return `<section class="lx-sec wrap lx-box">
    ${head(ch)}
    <div class="lx-boxes">
      <figure class="lx-open" data-r>${metal(c.open, { glint: true })}</figure>
      <div class="lx-foil" data-r>
        <div class="lx-lids">${c.foils.map((f, i) => `<button class="lx-lid" data-p="${i}" data-i="${i}" data-zoom="${f.img}" aria-label="${H.T(f.name)}">${img(f.img)}</button>`).join('')}</div>
        ${c.note ? `<p class="lx-cap">${H.T(c.note)}</p>` : ''}
        ${c.inside ? `<p class="lx-about">${H.T(c.inside)}</p>` : ''}
      </div>
    </div>
  </section>`;
}
// блик по предмету — время от времени, пока он на экране
function sheen(m, every){
  if (!m || still()) return;
  let g = 0;
  const go = () => { if (held()) return; m.classList.remove('go'); void m.offsetWidth; m.classList.add('go'); };
  onScreen(m, v => { clearInterval(g); if (v) { setTimeout(go, 600); g = setInterval(go, every); } }, '-8% 0px');
}
// три крышки рядом: текущая впереди, две по бокам; сами по кругу меняются местами
function liveBox(sec, ch){
  const lids = [...sec.querySelectorAll('.lx-lid')], n = lids.length;
  let cur = 0, t = 0, seen = false;
  const set = i => { cur = (i + n) % n; lids.forEach((l, j) => { l.dataset.p = (j - cur + n) % n; }); };
  const run = () => { clearInterval(t); if (seen && !still()) t = setInterval(() => { if (!held()) set(cur + 1); }, ch.box.ms || 3000); };
  sec.querySelector('.lx-lids').addEventListener('click', e => {
    const l = e.target.closest('.lx-lid');
    if (l && l.dataset.p !== '0') { e.stopPropagation(); set(+l.dataset.i); run(); }
  }, true);
  onScreen(sec.querySelector('.lx-lids'), v => { seen = v; run(); }, '-10% 0px');
  set(0);
  sheen(sec.querySelector('.lx-open .lx-metal'), 8200);
}

/* ---------- финал: планка-брошь крупно в темной витрине (курсор — лампа) и общий кадр, по которому ходит свет ---------- */
function endHTML(ch, L){
  const brooch = ch.show.items[4], name = (L.names || [])[4];
  return `<section class="lx-sec lx-end">
    <div class="wrap">${head(ch)}</div>
    ${brooch ? `<div class="lx-band" data-r><div class="lx-room lx-br"><figure class="lx-brooch">
        ${metal(brooch, { refl: true, glint: true })}
        ${name ? `<figcaption>${H.T(name)}</figcaption>` : ''}
      </figure></div></div>` : ''}
    ${L.final ? `<div class="lx-band lx-band-next" data-r><button class="lx-final" data-zoom="${L.final}" aria-label="Увеличить">${img(L.final)}<i class="lx-final-light"></i></button></div>` : ''}
  </section>`;
}
function liveEnd(sec){
  sheen(sec.querySelector('.lx-brooch .lx-metal'), 7000);
  // общий кадр: свет сам медленно ходит по кадру, курсор берет его в руку
  const fin = sec.querySelector('.lx-final');
  if (!fin) return;
  let seen = false, hand = false, raf = 0, t0 = 0;
  const put = (x, y) => { fin.style.setProperty('--lx', (x * 100).toFixed(1) + '%'); fin.style.setProperty('--ly', (y * 100).toFixed(1) + '%'); };
  const tick = t => {
    if (!t0) t0 = t;
    if (held()) t0 += 16; else { const s = (t - t0) / 1000; put(.5 + Math.sin(s * .42) * .36, .46 + Math.sin(s * .67 + 1) * .2); }
    if (seen && !hand) raf = requestAnimationFrame(tick);
  };
  const go = () => { cancelAnimationFrame(raf); if (seen && !hand && !still()) raf = requestAnimationFrame(tick); };
  fin.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    hand = true; cancelAnimationFrame(raf);
    const r = fin.getBoundingClientRect(); put((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  });
  fin.addEventListener('pointerleave', () => { hand = false; t0 = 0; go(); });
  onScreen(fin, v => { seen = v; go(); });
  put(.3, .4);
}

/* ---------- запуск ---------- */
let cssReady;
function loadCSS(base){
  if (!cssReady) cssReady = new Promise(res => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = base + 'akbars.css?v=' + VERS;
    l.onload = l.onerror = res; document.body.appendChild(l);   // в конец body: стили кейса идут после style.css
  });
  return cssReady;
}
const reveal = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
}), { rootMargin: '0px 0px -14% 0px' });

export async function mountAkbars(mount, p, helpers){
  H = helpers;
  await loadCSS(H.base);
  if (!mount.isConnected) return;   // кейс успели закрыть
  // тексты глав — из akbars; где в них подсказка «ведите курсором» (здесь все идет само), берется текст из akbarsLux.text
  const L = p.akbarsLux || {}, by = k => { const ch = p.akbars.find(ch => ch[k]); return ch && L.text && L.text[k] ? { ...ch, text: L.text[k] } : ch; };
  mount.classList.add('lx');
  // на месте картинки в шапке — вход сквозь логотип; заголовок кейса и текст о задаче остаются штатными
  const content = mount.closest('#caseContent') || document, body = mount.closest('.case-body');
  content.querySelectorAll('.case-hero, .hero-note').forEach(e => e.classList.add('lx-off'));
  let top = null;
  if (body && by('show')) {
    top = document.createElement('div');
    top.className = 'lx lx-top-mount';
    top.innerHTML = gateHTML(by('show'), L);
    body.before(top);
    liveGate(top.querySelector('.lx-gate'), content);
  }
  const parts = [
    by('ideas') && [ideasHTML(by('ideas')), liveIdeas, by('ideas')],
    by('rounds') && [roundsHTML(by('rounds')), liveRounds, by('rounds')],
    by('levels') && [levelsHTML(by('levels'), L), liveLevels, by('levels')],
    by('plan') && [planHTML(by('plan')), livePlan, by('plan')],
    by('stand') && [standHTML(by('stand'), L), liveStand, by('stand')],
    by('box') && [boxHTML(by('box')), liveBox, by('box')],
    by('show') && [endHTML(by('show'), L), liveEnd, by('show')],
  ].filter(Boolean);
  mount.replaceChildren(hold(parts.map(x => x[0]).join('')));
  [...mount.querySelectorAll('.lx-sec')].forEach((s, i) => { if (parts[i][1]) parts[i][1](s, parts[i][2]); });
  // картинки главы начинают грузиться, когда до нее остается экран-полтора (корень — окно кейса: оно прокручивается само)
  const near = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    near.unobserve(e.target); e.target.dataset.awake = '1'; unhold(e.target);
  }), { root: mount.closest('#case') || null, rootMargin: '140% 0px' });
  mount.querySelectorAll('.lx-sec').forEach(s => near.observe(s));
  [top, mount].filter(Boolean).forEach(root => {
    root.querySelectorAll('.lx-sec').forEach(s => {
      // появление: элементы главы проявляются по очереди
      s.querySelectorAll('[data-r]').forEach((el, k) => el.style.setProperty('--i', Math.min(k, 8)));
      reveal.observe(s);
    });
    twoSided(root); light(root); zoomable(root);
  });
}
