/* ================================================================
   КЕЙС «VK PLAY, УНИВЕРСАЛЬНЫЙ СТЕНД» — (поле stand)
   Черновик: пока Даша не утвердила, виден только на локальном
   превью и по адресу с ?draft (в content.js лежит в поле next).
   Страница остается белой (в дружеской версии — темной), а стенд
   стоит в темных блоках-витринах: там экраны и LED светятся.
   brands — три ракурса друг за другом во всю ширину, у каждого шторка
            «один бренд / три», ее ведет прокрутка страницы (можно и рукой);
   plan   — простая схема сверху: зона, о которой речь, закрашивается
            (две арки с экранами, стойка, пуфы лаунжа);
   tour   — кадр в зале во всю ширину, без затемнения: точки на деталях,
            подпись появляется при наведении, без касания идут по кругу;
   core   — куб и бегущая строка: настоящий рендер центра стенда
            (Blender, исходники/vkplay-core.py). Куб — кадры по кругу,
            буквы на гранях из светодиодных точек, его можно крутить;
            стойка — два кадра: куб на подвесе и на подставке; бегущая
            строка — светодиодный экран на поясе стойки (холст в перспективе
            рендера): слоганы сменяются сами, можно вписать свой
            (мат не проходит).
   Тексты — в content.js, оформление — vkplay.css.
   ================================================================ */
let H;   // помощники из app.js: T (типограф), pick, openViewer, base

const VERS = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? Date.now() : Math.floor(Date.now() / 36e5);
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const held = () => document.documentElement.classList.contains('kc-hold');   // на превью ставят комментарий — автосмена ждет
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const onScreen = (el, cb, margin = '0px') =>
  new IntersectionObserver(([e]) => cb(e.isIntersecting), { rootMargin: margin }).observe(el);

const head = ch => `<div class="vx-head">
  <span class="vx-label">${H.T(ch.label)}</span>
  <h2 class="vx-title">${H.T(ch.title)}</h2>
  ${ch.text ? `<p class="vx-text">${H.T(ch.text)}</p>` : ''}
</div>`;

/* ================================================================
   plan — чертеж сверху на просвет, три модуля
   ================================================================ */
// чертеж в масштабе: 1 единица — 1 см, площадка 600 на 500. Линии прорисовываются при появлении
// телефон берет легкие копии картинок (-s, 960 px): рендер во всю ширину экрана там не шире 760 px
const PHONE = matchMedia('(max-width:760px)').matches;
const slim = src => PHONE ? src.replace(/\.webp$/, '-s.webp') : src;
const ln = (d, c = '') => `<path class="vx-ln${c}" d="${d}" pathLength="1"/>`;
const rr = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
const circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;
const POUFS = [[376, 65, 53], [413, 413, 53], [73, 426, 55], [520, 306, 54], [521, 68, 43]];   // центр и радиус, см — сняты с рендера сверху
function planSVG(){
  // простая схема: площадка, пуфы, две арки с экранами и стойка с кубом. Пуфы рисуются целиком, арки лежат поверх —
  // пуф, стоящий наполовину под навесом, уходит под арку, и у него нет оборванных линий
  const sh = (d, i, c = '') => `<path class="vx-sh${c}" data-i="${i}" d="${d}"/>`;
  return `<svg class="vx-draw" viewBox="-4 -4 608 508" aria-hidden="true">
    <path class="vx-sh-floor" d="M0 0H600V500H0Z"/>
    ${POUFS.map(p => sh(circ(...p), 2)).join('')}
    ${sh(rr(0, 0, 111, 500, 8), 0)}
    ${sh(rr(486, 0, 114, 500, 8), 0)}
    ${sh(rr(198, 150, 200, 200, 18), 1)}
    ${sh(rr(239, 189, 120, 120, 26), 1, ' vx-sh-cube')}
  </svg>`;
}
// место на чертеже в процентах: площадка 600 × 500 см, вокруг поле по 4 см (как у viewBox чертежа)
const PW = 608, PH = 508, PO = 4;
const px = v => +((v + PO) / PW * 100).toFixed(3), py = v => +((v + PO) / PH * 100).toFixed(3);
const insetOf = ([x, y, w, h]) => `inset(${py(y)}% ${(100 - px(x + w)).toFixed(3)}% ${(100 - py(y + h)).toFixed(3)}% ${px(x)}% round 4px)`;
// часть модуля: rect [x, y, w, h] или round [cx, cy, r] в сантиметрах; within — видимый участок (пуф наполовину под навесом)
function partBox(p, within){
  let [x, y, w, h] = p.rect || [p.round[0] - p.round[2], p.round[1] - p.round[2], p.round[2] * 2, p.round[2] * 2];
  let cut = false;
  if (within) {
    const x1 = Math.min(x + w, within[0] + within[2]), y1 = Math.min(y + h, within[1] + within[3]);
    const x0 = Math.max(x, within[0]), y0 = Math.max(y, within[1]);
    cut = x0 > x + .5 || y0 > y + .5 || x1 < x + w - .5 || y1 < y + h - .5;
    [x, y, w, h] = [x0, y0, x1 - x0, y1 - y0];
  }
  return { x, y, w, h, cut };
}
function planHTML(c){
  const zones = c.zones.map((z, i) => z.parts.map(p => {
    const b = partBox(p, z.within);
    return `<button class="vx-zone${p.round ? ' round' : ''}${b.cut ? ' cut' : ''}" data-i="${i}" style="left:${px(b.x)}%;top:${py(b.y)}%;width:${(b.w / PW * 100).toFixed(3)}%;height:${(b.h / PH * 100).toFixed(3)}%" aria-label="${esc(H.pick(z.name))}"></button>`;
  }).join('')).join('');
  return `<div class="vx-panel vx-plan">
    <div class="vx-map">
      <div class="vx-dim vx-dim-w"><i></i><span>${H.T(c.width)}</span></div>
      <div class="vx-map-pic">
        ${planSVG()}
        ${zones}
      </div>
      <div class="vx-dim vx-dim-h"><i></i><span>${H.T(c.height)}</span></div>
    </div>
    <ul class="vx-mods">${c.zones.map((z, i) => `<li data-i="${i}"><h3>${H.T(z.name)}</h3><p>${H.T(z.text)}</p></li>`).join('')}</ul>
  </div>`;
}
function livePlan(box, c){
  const zones = [...box.querySelectorAll('.vx-zone')], items = [...box.querySelectorAll('.vx-mods li')], lit = [...box.querySelectorAll('.vx-sh')];
  let at = 0, timer = 0, touched = false;
  const show = i => {
    at = i;
    [...zones, ...items, ...lit].forEach(el => el.classList.toggle('on', +el.dataset.i === i));
  };
  show(0);
  onScreen(box, v => {
    clearInterval(timer);
    if (v && !touched && !still()) timer = setInterval(() => { if (!held()) show((at + 1) % c.zones.length); }, 3200);
  });
  [...zones, ...items].forEach(el => {
    const go = () => { touched = true; clearInterval(timer); show(+el.dataset.i); };
    el.addEventListener('pointerenter', go);
    el.addEventListener('click', go);
  });
}

/* ================================================================
   brands — один бренд или три. Все три ракурса видны сразу, по ним
   идет одна общая шторка: слева от линии — три бренда, справа —
   VK Play. Шторку ведет прокрутка страницы: блок въехал — стенд
   в одном бренде, страница едет дальше — линия проходит по рендерам.
   Линию можно вести и рукой: прокрутка продолжит с этого места.
   Пары кадров совпадают до пикселя.
   ================================================================ */
function brandsHTML(c){
  // рендеры идут друг за другом во всю ширину, у каждого своя шторка
  return `<div class="vx-stack">${c.views.map(v => `<div class="vx-panel vx-brands">
    <div class="vx-wall" style="--x:0%">
      <figure class="vx-shot" style="--lx:0%">
        <img class="vx-shot-a" src="${slim(v.one)}" loading="lazy" decoding="async" alt="${esc(H.pick(c.one))}, ${esc(H.pick(v.name))}" draggable="false">
        <img class="vx-shot-b" src="${slim(v.three)}" loading="lazy" decoding="async" alt="${esc(H.pick(c.three))}, ${esc(H.pick(v.name))}" draggable="false">
      </figure>
      <div class="vx-wipe-line"><span class="vx-wipe-knob" role="slider" tabindex="0" aria-label="${esc(H.pick(v.name))}: ${esc(H.pick(c.one))} / ${esc(H.pick(c.three))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/></svg></span></div>
    </div>
  </div>`).join('')}</div>`;
}
function liveBrands(box){ box.querySelectorAll('.vx-wall').forEach(liveWall); }
function liveWall(wall){
  const knob = wall.querySelector('.vx-wipe-knob'), shots = [...wall.querySelectorAll('.vx-shot')];
  // x — где линия, в процентах ширины блока; у каждого кадра своя доля: линия общая, а кадры стоят в разных местах
  let x = 0, goal = 0, shift = 0, raf = 0, last = 0, drag = false, seen = false, geom = [], width = 0;
  const measure = () => {
    const w = wall.getBoundingClientRect(); width = w.width;
    geom = shots.map(el => { const r = el.getBoundingClientRect(); return [(r.left - w.left) / w.width * 100, r.width / w.width * 100]; });
    set(x);
  };
  const set = v => {
    x = clamp(v, 0, 100);
    wall.style.setProperty('--x', x.toFixed(3) + '%');
    shots.forEach((el, i) => { const g = geom[i]; if (g) el.style.setProperty('--lx', clamp((x - g[0]) / g[1] * 100, 0, 100).toFixed(3) + '%'); });
    // у краев блока ручка остается внутри него целиком, линия при этом доходит до самого края
    const at = x / 100 * width, pad = 38;
    knob.style.translate = `${(clamp(pad - at, 0, pad) - clamp(at - (width - pad), 0, pad)).toFixed(1)}px 0`;
    knob.setAttribute('aria-valuenow', Math.round(x));
  };
  // сколько прокрутили: 0 — кадр виден на две трети, 1 — встал в экран целиком (под полоской кейса или посередине)
  const scrolled = () => {
    const r = wall.getBoundingClientRect(), vh = innerHeight;
    const t1 = Math.max(96, (vh - r.height) / 2), t0 = Math.max(vh - r.height * .66, t1 + 180);
    return clamp((t0 - r.top) / (t0 - t1), 0, 1);
  };
  const step = now => {
    raf = 0;
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    const d = goal - x;
    if (Math.abs(d) < .05 || still()) { set(goal); last = 0; return; }
    set(x + d * (1 - Math.exp(-dt * 9)));
    raf = requestAnimationFrame(step);
  };
  const follow = () => {
    if (!seen || drag) return;
    goal = clamp(shift + scrolled() * 100, 0, 100);
    if (!raf) raf = requestAnimationFrame(step);
  };
  // прокрутка идет внутри кейса и не всплывает — ловим ее на подходе
  document.addEventListener('scroll', follow, { capture: true, passive: true });
  addEventListener('resize', () => { measure(); follow(); });
  new ResizeObserver(measure).observe(wall);
  shots.forEach(el => el.querySelectorAll('img').forEach(img => img.addEventListener('load', measure)));
  onScreen(wall, v => {
    seen = v;
    if (v) follow(); else if (!drag) shift = 0;      // блок ушел с экрана — шторку снова ведет только прокрутка
  }, '200px');
  measure(); set(0);

  // рукой: линия идет за курсором или пальцем, прокрутка потом продолжает с этого места
  const at = e => { const r = wall.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; };
  const hold = v => { cancelAnimationFrame(raf); raf = 0; last = 0; set(v); goal = x; shift = x - scrolled() * 100; };
  wall.addEventListener('pointerdown', e => {
    if (e.button) return;
    drag = true; wall.setPointerCapture(e.pointerId); wall.classList.add('held'); hold(at(e));
  });
  wall.addEventListener('pointermove', e => { if (drag) hold(at(e)); });
  const up = () => { drag = false; wall.classList.remove('held'); };
  wall.addEventListener('pointerup', up);
  wall.addEventListener('pointercancel', up);
  knob.addEventListener('keydown', e => {
    const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key];
    if (d) { e.preventDefault(); hold(x + d); }
  });
}

/* ================================================================
   tour — из чего собран стенд: кадр в зале и точки на деталях.
   Сам кадр не затемняется: рендер — самое красивое, что здесь есть
   ================================================================ */
function tourHTML(c){
  const [w, h] = String(c.ratio || '16/9').split('/').map(Number);
  return `<div class="vx-tour" style="aspect-ratio:${w}/${h};--ar:${(w / h).toFixed(4)}">
    <img src="${slim(c.img)}" alt="" loading="lazy" decoding="async" draggable="false">
    ${c.spots.map((s, i) => `<button class="vx-dot" data-i="${i}" style="left:${s.x}%;top:${s.y}%" aria-label="${esc(H.pick(s.name))}"><i></i></button>`).join('')}
    <div class="vx-note" aria-live="polite"><b></b><span></span></div>
  </div>`;
}
function liveTour(box, c){
  const tour = box.querySelector('.vx-tour'), note = box.querySelector('.vx-note');
  const dots = [...box.querySelectorAll('.vx-dot')];
  let at = -1, timer = 0, seen = false, held = false;
  const show = i => {
    at = i;
    const s = c.spots[i];
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    note.querySelector(':scope > b').innerHTML = H.T(s.name);
    note.querySelector(':scope > span').innerHTML = H.T(s.text);
    // подпись — с той стороны точки, где больше места
    note.style.left = s.x + '%'; note.style.top = s.y + '%';
    const side = s.at || (s.x > 56 ? 'l' : 'r') + (s.y > 58 ? 'u' : 'd');
    note.classList.toggle('left', side.includes('l'));
    note.classList.toggle('up', side.includes('u'));
    note.classList.remove('show'); void note.offsetWidth; note.classList.add('show');
  };
  const plan = () => {
    clearInterval(timer);
    if (seen && !held && !still()) timer = setInterval(() => show((at + 1) % c.spots.length), 3600);
  };
  show(0);
  onScreen(tour, v => { seen = v; plan(); }, '0px 0px -20% 0px');
  dots.forEach(d => {
    d.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { held = true; clearInterval(timer); show(+d.dataset.i); } });
    d.addEventListener('pointerleave', () => { held = false; plan(); });
    d.addEventListener('click', () => { clearInterval(timer); show(+d.dataset.i); if (!held) plan(); });
  });
}

/* ================================================================
   core — куб и бегущая строка: настоящий рендер центра стенда
   ================================================================ */
/* ---------- без мата: что нельзя запустить в строку ---------- */
// латиница и цифры, которыми маскируют буквы, приводятся к кириллице двумя способами: по звучанию и по виду
const TR = [['shch', 'щ'], ['sch', 'щ'], ['sh', 'ш'], ['ch', 'ч'], ['zh', 'ж'], ['kh', 'х'], ['ts', 'ц'], ['ya', 'я'], ['yu', 'ю'], ['yo', 'е'], ['ju', 'ю'], ['ja', 'я'],
  ['a', 'а'], ['b', 'б'], ['c', 'ц'], ['d', 'д'], ['e', 'е'], ['f', 'ф'], ['g', 'г'], ['h', 'х'], ['i', 'и'], ['j', 'й'], ['k', 'к'], ['l', 'л'], ['m', 'м'], ['n', 'н'],
  ['o', 'о'], ['p', 'п'], ['q', 'к'], ['r', 'р'], ['s', 'с'], ['t', 'т'], ['u', 'у'], ['v', 'в'], ['w', 'в'], ['x', 'кс'], ['y', 'й'], ['z', 'з']];
const LOOK = { a: 'а', b: 'в', c: 'с', e: 'е', h: 'н', k: 'к', m: 'м', n: 'п', o: 'о', p: 'р', r: 'г', t: 'т', u: 'и', x: 'х', y: 'у', '0': 'о', '3': 'з', '4': 'ч', '6': 'б', '1': 'и', '@': 'а', '$': 'с' };
const bySound = (s, x = 'кс') => TR.reduce((t, [a, b]) => t.split(a).join(a === 'x' ? x : b), s);
const byLook = s => s.replace(/[a-z0-9@$]/g, ch => LOOK[ch] || ch);
// корни проверяются по словам и с начала слова: «рубля», «требую», «учебник», «страхуй», «команда» — обычные слова
const BAD_WORD = [
  /^(а|о|ни|на|по|до|от|за|не)?ху(й|е|ё|я|ю|и(?!ган))/, /^хули$/, /пизд/, /пезд[аеиуыо]/,
  /^(за|на|у|вы|до|отъ|ото|про|разъ|раз|съ|по|при|пере|объ|изъ|вз|взъ|недо|долбо|зло|мозго|дур|косо)?[её]б(а|о|у|ю|и|е|ё|л|н|ы|т|к|ш|щ|с|$)/,
  /^(вы|за|у|по|на)?бля/, /^муд(а|и|о|е|я)/, /^манд(а|ы|у|е|ой|ам)$/, /^сук(а|и|у|е|ой|ам)$/, /^суч(к|ар|ен|ий|ья)/,
  /залуп/, /г[ао]ндон/, /пид[оа]р/, /пидр/, /пед(ик|ер)/, /шлюх/, /^говн/, /^дерьм/, /^жоп/, /^срак/, /^(по|на|об|за|вы|про|у)?ср(ат|ал|ан|ач)/, /^(по|на|об|за|вы)?ссат/,
  /^дроч/, /^мраз/, /^(по|на|ни|за|о)?хер(?!сон|ес|ув)/, /^(нах|пох|нахер|похер|нахрен|похрен|хрен)$/, /^чмо(шн|$)/, /^(по|на|за|вы|от)?трах(а|н|ну)/,
  /^жид(ы|а|у|ом|ов|овк|$)/, /^хох(ол|л)/, /^чурк/, /^ниг+ер/,
  /^(дебил|идиот|придур|ублюд|урод|даун$|кретин|тварь|твари|скотин|гнид|падл|потаскух|проститут|минет|сиськ|письк|член$|вагин|пенис|анус|секс|порн)/,
];
const BAD_EN = /(^|[^a-z])(fuck|shit|bitch|cunt|asshole|nigg|faggot|whore|pussy|cock(s|$)|dick(s|$)|porn|sex(y|$))/;
// буквы через пробел или знаки («х у й», «б.л.я») — склеиваем и ищем только однозначные корни
const BAD_GLUED = /хуй|хуя|хуе|хуи|пизд|бляд|блят|ебан|ебат|ебал|пидор|пидар|залуп|гандон|мудак|шлюх/;
export function isBad(text){
  const low = String(text).toLowerCase().replace(/ё/g, 'е');
  if (BAD_EN.test(low)) return true;
  const digits = low.replace(/[0-9@$]/g, ch => LOOK[ch] || ch);
  const variants = [low, bySound(digits), bySound(digits, 'х'), byLook(low)];   // «x» читают и как «кс», и как «х»
  for (const v of variants) {
    const words = v.split(/[^а-я]+/).filter(Boolean);
    for (const w of words) {
      const forms = [w, w.replace(/(.)\1+/g, '$1')];          // «хууууй» → «хуй»
      if (forms.some(f => BAD_WORD.some(re => re.test(f)))) return true;
    }
    if (words.filter(w => w.length === 1).length >= 2 && BAD_GLUED.test(words.join('').replace(/(.)\1+/g, '$1'))) return true;
  }
  return false;
}

/* ---------- перспектива: прямоугольник w × h ложится на четыре точки грани ---------- */
const adj = m => [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6],
  m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]];
const mm = (a, b) => { const c = Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j]; c[3 * i + j] = s; } return c; };
const mv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
function basis(p){
  const m = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1], v = mv(adj(m), [p[3][0], p[3][1], 1]);
  return mm(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
}
function matrix3d(w, h, pts){
  const t = mm(basis(pts), adj(basis([[0, 0], [w, 0], [w, h], [0, h]])));
  for (let i = 0; i < 9; i++) t[i] /= t[8];
  return `matrix3d(${[t[0], t[3], 0, t[6], t[1], t[4], 0, t[7], 0, 0, 1, 0, t[2], t[5], 0, t[8]].map(n => +n.toFixed(8)).join(',')})`;
}

function coreHTML(c){
  return `<div class="vx-panel vx-core">
    <div class="vx-core-stage" style="aspect-ratio:${c.size[0]}/${c.size[1]}">
      <img class="vx-core-base on" data-m="0" src="${c.base[0]}" alt="" loading="lazy" decoding="async" draggable="false">
      <img class="vx-core-base" data-m="1" src="${c.base[1]}" alt="" loading="lazy" decoding="async" draggable="false">
      <canvas class="vx-halo" aria-hidden="true"></canvas><canvas class="vx-halo" aria-hidden="true"></canvas>
      <canvas class="vx-face" aria-hidden="true"></canvas><canvas class="vx-face" aria-hidden="true"></canvas>
      <canvas class="vx-core-cube" aria-hidden="true"></canvas>
      <span class="vx-grab" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M22 14a8 8 0 0 1-8 8"/><path d="M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1"/><path d="M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10"/><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg></span>
    </div>
    <div class="vx-core-ctl">
      <div class="vx-core-part">
        <span class="vx-part-name">${H.T(c.cubeLabel)}</span>
        <div class="vx-opts" role="group" aria-label="${esc(H.pick(c.cubeLabel))}">${c.modes.map((m, i) =>
          `<button class="vx-opt${i ? '' : ' on'}" data-mode="${i}" aria-pressed="${i ? 'false' : 'true'}">${H.T(m.name)}</button>`).join('')}</div>
        ${c.modes.map((m, i) => `<p class="vx-core-text${i ? '' : ' on'}" data-mode="${i}">${H.T(m.text)}</p>`).join('')}
      </div>
      <div class="vx-core-part">
        <span class="vx-part-name">${H.T(c.lineLabel)}</span>
        <form class="vx-form" autocomplete="off">
          <input class="vx-input" name="t" maxlength="40" placeholder="${esc(H.pick(c.placeholder))}" aria-label="${esc(H.pick(c.placeholder))}">
          <button class="vx-opt on" type="submit">${H.T(c.button)}</button>
        </form>
        <p class="vx-form-note" aria-live="polite"><span class="vx-note-ok">${H.T(c.lineHint)}</span><span class="vx-note-bad">${H.T(c.lineBad)}</span></p>
      </div>
      <p class="vx-hint">${H.T(c.hint)}</p>
    </div>
  </div>`;
}
function liveCore(box, c){
  const panel = box.querySelector('.vx-core'), stage = box.querySelector('.vx-core-stage'), cv = stage.querySelector('.vx-core-cube');
  const bases = [...stage.querySelectorAll('.vx-core-base')], faces = [...stage.querySelectorAll('.vx-face')], halos = [...stage.querySelectorAll('.vx-halo')];
  const modeBtns = [...box.querySelectorAll('[data-mode].vx-opt')], modeTexts = [...box.querySelectorAll('.vx-core-text')];
  const form = box.querySelector('.vx-form'), noteEl = box.querySelector('.vx-form-note');
  let mode = 0, m = 0;          // m плавно идет от 0 (на подвесе) к 1 (на подставке)

  /* куб: кадры по кругу лежат одной картинкой-сеткой. Сам он поворачивается на четверть оборота и замирает:
     в покое виден ровно один кадр рендера, надписи четкие; пока куб в движении, соседние кадры перетекают друг в друга.
     Четыре кадра, на которых куб замирает сам (cube.rest), лежат отдельно и вдвое крупнее: в покое видны точки светодиодов */
  const cube = c.cube, N = cube.frames, cols = cube.cols, STEP = 360 / N, START = cube.start || 0, PAUSE = 2600;
  cv.style.left = cube.x * 100 + '%'; cv.style.top = cube.y * 100 + '%'; cv.style.width = cube.w * 100 + '%'; cv.style.height = cube.h * 100 + '%';
  const g = cv.getContext('2d'), sheet = new Image(), rest = cube.rest, big = rest ? new Image() : null;
  let ready = false, fw = 0, cw = 0, angle = START, vel = 0, drag = null, turn = null, restAt = 0, sharp = 0, bigReady = false;
  // стоит ли куб ровно на одном из четырех крупных кадров (и на каком)
  const resting = () => {
    if (!bigReady || drag || turn || vel) return -1;
    const q = (((angle - START) % 360) + 360) % 360 / 90, k = Math.round(q);
    return Math.abs(q - k) < 1e-3 ? k % 4 : -1;
  };
  const paint = dt => {
    if (!ready) return;
    const f = ((angle % 360) + 360) % 360 / 360 * N, i0 = Math.floor(f) % N, i1 = (i0 + 1) % N, t = f - Math.floor(f);
    const k = resting();
    sharp = k < 0 ? 0 : Math.min(1, sharp + (dt || 0) / .3);       // крупный кадр проявляется поверх обычного, когда куб замер
    g.clearRect(0, 0, cw, cw);
    if (sharp < 1) {
      g.globalAlpha = 1; g.drawImage(sheet, (i0 % cols) * fw, Math.floor(i0 / cols) * fw, fw, fw, 0, 0, cw, cw);
      if (t > .02) { g.globalAlpha = t; g.drawImage(sheet, (i1 % cols) * fw, Math.floor(i1 / cols) * fw, fw, fw, 0, 0, cw, cw); }
    }
    if (sharp > 0) {
      const rw = big.naturalWidth / rest.cols;
      g.globalAlpha = sharp; g.drawImage(big, (k % rest.cols) * rw, Math.floor(k / rest.cols) * rw, rw, rw, 0, 0, cw, cw);
    }
  };
  sheet.onload = () => { fw = sheet.naturalWidth / cols; cw = rest ? rest.size : fw; cv.width = cv.height = cw; ready = true; panel.classList.add('live'); paint(); };
  // кадры куба (самые тяжелые картинки кейса) грузятся, когда блок подходит к экрану, а не при открытии кейса
  const near = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    near.disconnect();
    sheet.src = cube.sheet;
    if (big) { big.onload = () => { bigReady = true; }; big.src = rest.sheet; }
  }, { root: stage.closest('.case') || null, rootMargin: '1200px 0px' });   // кейс листается внутри .case — запас считается от него
  near.observe(stage);

  /* бегущая строка — светодиодный экран. У пояса своя сетка диодов (ROWS рядов по высоте); текст едет под сеткой,
     и каждый диод горит настолько, насколько его закрывает буква, — как на настоящем экране. Негорящие диоды едва видны,
     вокруг горящих — свечение, оно ложится и на стойку рядом с поясом. Один и тот же текст идет по двум видимым граням,
     вторая грань продолжает первую. Холсты лежат на гранях в перспективе рендера (matrix3d) */
  const ROWS = 20, CELL = 6, SS = 4, HALO = .9;              // рядов диодов; пикселей холста на диод; запас при отрисовке букв; на сколько высот пояса расходится ореол
  const mk = (w, h) => { const cvs = document.createElement('canvas'); cvs.width = w; cvs.height = h; return cvs; };
  const dots = (fill, r) => {                                // один диод — узор, которым заливается вся грань
    const cvs = mk(CELL, CELL), x = cvs.getContext('2d');
    x.fillStyle = fill; x.beginPath(); x.arc(CELL / 2, CELL / 2, CELL * r, 0, 7); x.fill();
    return cvs;
  };
  const DOT = dots('#fff', .43), OFF = dots('rgba(170,190,255,.075)', .36);
  const fontFamily = getComputedStyle(stage).fontFamily;
  const lines = c.lines.map(l => H.pick(l));
  let li = 0, pos = 0, own = null, lineT = 0, lum = 1, lumTo = 1, tape = null, nextText = null;
  // лента одного повтора: 1 пиксель — 1 диод; текст и разделитель (крестик и кружок, как на кубе) рисуются крупнее и сводятся к сетке
  const makeTape = text => {
    const fs = ROWS * .7 * SS, meas = mk(1, 1).getContext('2d');
    meas.font = `600 ${fs}px ${fontFamily}`;
    const tw = Math.ceil(meas.measureText(text).width / SS), pad = Math.round(ROWS * .95), r = ROWS * .27, sep = Math.ceil(r * 4 + ROWS * .3);
    const unit = tw + pad + sep + pad, big = mk(unit * SS, ROWS * SS), x = big.getContext('2d');
    x.fillStyle = x.strokeStyle = '#fff'; x.font = meas.font; x.textBaseline = 'alphabetic';
    x.fillText(text, 0, ROWS * .74 * SS);
    const cx = (tw + pad + r) * SS, cy = ROWS * .5 * SS, R = r * SS;
    x.lineWidth = ROWS * .13 * SS; x.lineCap = 'butt';
    x.beginPath(); x.moveTo(cx - R, cy - R); x.lineTo(cx + R, cy + R); x.moveTo(cx + R, cy - R); x.lineTo(cx - R, cy + R); x.stroke();
    x.beginPath(); x.arc(cx + R * 2 + ROWS * .3 * SS, cy, R - x.lineWidth / 2, 0, 7); x.stroke();
    // к сетке: средняя заливка диода, потом порог — буквы собираются из целых точек, а не из серой каши
    const src = x.getImageData(0, 0, unit * SS, ROWS * SS).data, out = mk(unit, ROWS), ox = out.getContext('2d'), img = ox.createImageData(unit, ROWS);
    for (let yy = 0; yy < ROWS; yy++) for (let xx = 0; xx < unit; xx++) {
      let sum = 0;
      for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) sum += src[((yy * SS + j) * unit * SS + xx * SS + i) * 4 + 3];
      let a = clamp((sum / (SS * SS * 255) - .22) / .42, 0, 1); a = a * a * (3 - 2 * a);
      const k = (yy * unit + xx) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = a * 255;
    }
    ox.putImageData(img, 0, 0);
    return { cv: out, unit };
  };
  const band = k => c.band[k];
  const lay = () => {
    const W = stage.clientWidth, Hh = stage.clientHeight;
    if (!W) return;
    const e = m * m * (3 - 2 * m), A = band('hang'), B = band('stand');
    faces.forEach((f, i) => {
      const a = A.faces[i], b = B.faces[i];
      const cols = Math.round((a.len + (b.len - a.len) * e) / A.height * ROWS), w = cols * CELL, h = ROWS * CELL;
      const pts = a.pts.map((p, k) => [(p[0] + (b.pts[k][0] - p[0]) * e) * W, (p[1] + (b.pts[k][1] - p[1]) * e) * Hh]);
      if (f.width !== w) {                                    // грань стала длиннее — сетка диодов на ней та же, диодов больше
        f.width = w; f.height = h; f.style.width = w + 'px'; f.style.height = h + 'px';
        f._low = mk(cols, ROWS); f._glow = mk(Math.ceil(cols / 2), ROWS / 2); f._cols = cols;
      }
      f.style.transform = matrix3d(w, h, pts);
      // ореол: та же грань, вытянутая вверх и вниз
      const hl = halos[i], hw = Math.ceil(cols / 3), hh = Math.round(ROWS / 3 * (1 + HALO * 2));
      if (hl.width !== hw) { hl.width = hw; hl.height = hh; hl.style.width = w + 'px'; hl.style.height = h * (1 + HALO * 2) + 'px'; }
      const far = (p, q) => [p[0] + (p[0] - q[0]) * HALO, p[1] + (p[1] - q[1]) * HALO];
      hl.style.transform = matrix3d(w, h * (1 + HALO * 2), [far(pts[0], pts[3]), far(pts[1], pts[2]), far(pts[2], pts[1]), far(pts[3], pts[0])]);
    });
  };
  const setText = text => { tape = makeTape(text); };
  // смена строки: экран гаснет, загорается с новой
  const swap = text => { nextText = text; lumTo = 0; };
  // слоганы сменяются сами; своя строка встает в очередь первой
  const next = () => { if (held()) return; const all = own ? [own, ...lines] : lines; li = (li + 1) % all.length; swap(all[li]); };
  const cycle = () => { clearInterval(lineT); if (!still()) lineT = setInterval(next, 6500); };
  const drawFaces = () => {
    if (!tape) return;
    const e = m * m * (3 - 2 * m), A = band('hang'), B = band('stand');
    const gap = (A.corner + (B.corner - A.corner) * e) / A.height * ROWS;
    let start = 0;
    faces.forEach((f, i) => {
      const cols = f._cols; if (!cols) return;
      const low = f._low.getContext('2d'), glow = f._glow.getContext('2d'), x = f.getContext('2d'), w = f.width, h = f.height;
      // яркость каждого диода: лента едет плавно, диоды стоят на месте
      low.clearRect(0, 0, cols, ROWS); low.globalAlpha = lum;
      for (let at = -((pos + start) % tape.unit); at < cols; at += tape.unit) low.drawImage(tape.cv, at, 0);
      glow.globalCompositeOperation = 'source-over'; glow.clearRect(0, 0, f._glow.width, f._glow.height);
      glow.drawImage(f._low, 0, 0, f._glow.width, f._glow.height);
      glow.globalCompositeOperation = 'source-in'; glow.fillStyle = '#A9C8FF'; glow.fillRect(0, 0, f._glow.width, f._glow.height);
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, w, h);
      x.imageSmoothingEnabled = false; x.drawImage(f._low, 0, 0, cols, ROWS, 0, 0, w, h);          // диод — квадрат своей яркости…
      x.globalCompositeOperation = 'destination-in'; x.fillStyle = x.createPattern(DOT, 'repeat'); x.fillRect(0, 0, w, h);   // …от которого остается круглая точка
      x.globalCompositeOperation = 'destination-over'; x.fillStyle = x.createPattern(OFF, 'repeat'); x.fillRect(0, 0, w, h); // негорящие диоды
      x.globalCompositeOperation = 'lighter'; x.imageSmoothingEnabled = true; x.globalAlpha = .55; x.drawImage(f._glow, 0, 0, w, h);   // свечение
      // ореол вокруг пояса: совсем мелкая копия строки, растянутая на холст, — получается мягкое пятно света
      const hl = halos[i], hx = hl.getContext('2d'), hh = hl.height, bandH = hh / (1 + HALO * 2);
      hx.clearRect(0, 0, hl.width, hh); hx.imageSmoothingEnabled = true;
      hx.drawImage(f._glow, 0, 0, f._glow.width, f._glow.height, 0, bandH * HALO, hl.width, bandH);
      start += cols + gap;
    });
  };

  let seen = false, raf = 0, last = 0;
  const loop = now => {
    raf = 0;
    if (!cv.isConnected) { clearInterval(lineT); return; }
    if (!seen) return;
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
    const was = m; m += (mode - m) * Math.min(1, dt * 4.2); if (Math.abs(mode - m) < .002) m = mode;
    if (m !== was) lay();
    if (drag) restAt = now;
    else if (turn) {                                        // поворот к нужному кадру
      const k = Math.min(1, (now - turn.t0) / turn.ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      angle = turn.from + (turn.to - turn.from) * e;
      if (k >= 1) { angle = turn.to; turn = null; restAt = now; }
    } else if (vel) {                                       // отпустили — докручивается по инерции и встает на ближайший кадр
      angle += vel * dt; vel *= Math.exp(-dt * 2.6);
      if (Math.abs(vel) < 10) { vel = 0; snap(now); }
    } else if (!still() && now - restAt > PAUSE)            // постоял — следующая грань
      turn = { from: angle, to: (Math.floor((angle - START) / 90 + 1e-4) + 1) * 90 + START, t0: now, ms: 1300 };
    if (!still()) pos += dt * 8.4;                            // диодов в секунду
    if (lum !== lumTo) { lum = clamp(lum + Math.sign(lumTo - lum) * dt / .28, 0, 1); if (Math.abs(lumTo - lum) < .02) lum = lumTo; }
    if (!lum && nextText !== null) { setText(nextText); nextText = null; lumTo = 1; }
    paint(dt); drawFaces();
    raf = requestAnimationFrame(loop);
  };
  const wake = () => { if (seen && !raf) { last = 0; restAt = performance.now(); raf = requestAnimationFrame(loop); } };
  const snap = now => { turn = { from: angle, to: Math.round(angle / STEP) * STEP, t0: now, ms: 320 }; };

  modeBtns.forEach(b => b.addEventListener('click', () => {
    mode = +b.dataset.mode;
    modeBtns.forEach(o => { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', o === b); });
    modeTexts.forEach(t => t.classList.toggle('on', +t.dataset.mode === mode));
    bases.forEach(im => im.classList.toggle('on', +im.dataset.m === mode));
    wake();
  }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const t = form.t.value.trim().replace(/\s+/g, ' ');
    if (!t) { form.t.focus(); return; }
    if (isBad(t)) { noteEl.classList.add('bad'); form.t.select(); return; }
    noteEl.classList.remove('bad');
    own = t; li = 0; swap(t); cycle();
  });
  form.t.addEventListener('input', () => noteEl.classList.remove('bad'));

  setText(lines[0]); lay(); drawFaces();
  document.fonts.ready.then(() => { const all = own ? [own, ...lines] : lines; setText(all[li % all.length]); lay(); drawFaces(); });
  new ResizeObserver(() => { lay(); drawFaces(); }).observe(stage);
  onScreen(stage, v => { seen = v; if (v) { wake(); cycle(); } else clearInterval(lineT); }, '120px');
  // куб можно покрутить: тянуть вбок, отпустить — докрутится по инерции
  stage.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, t: performance.now() }; vel = 0; turn = null;
    stage.setPointerCapture(e.pointerId); stage.classList.add('held'); panel.classList.add('spun');   // куб покрутили — рука-подсказка больше не нужна
  });
  stage.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, now = performance.now(), k = 360 / (stage.clientWidth * cube.w * 1.6 || 300);
    angle += dx * k; vel = clamp(dx * k / Math.max(.008, (now - drag.t) / 1000), -420, 420);
    drag = { x: e.clientX, t: now };
  });
  const up = () => {
    if (!drag) return;
    if (performance.now() - drag.t > 120 || Math.abs(vel) < 10) vel = 0;   // остановили руку перед тем, как отпустить, — без инерции
    drag = null; stage.classList.remove('held');
    if (!vel) snap(performance.now());
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
}

const KINDS = {
  plan:   [planHTML, livePlan],
  brands: [brandsHTML, liveBrands],
  tour:   [tourHTML, liveTour],
  core:   [coreHTML, liveCore],
};

/* ---------- в колонке «роль» — значок Blender (цветом текста: фирменный оранжевый на сайте не используем) ---------- */
const BLENDER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.51 13.214c.046-.8.438-1.506 1.03-2.006a3.424 3.424 0 0 1 2.212-.79c.85 0 1.631.3 2.211.79.592.5.983 1.206 1.028 2.005.045.823-.285 1.586-.865 2.153a3.389 3.389 0 0 1-2.374.938 3.393 3.393 0 0 1-2.376-.938c-.58-.567-.91-1.33-.865-2.152M7.35 14.831c.006.314.106.922.256 1.398a7.372 7.372 0 0 0 1.593 2.757 8.227 8.227 0 0 0 2.787 2.001 8.947 8.947 0 0 0 3.66.76 8.964 8.964 0 0 0 3.657-.772 8.285 8.285 0 0 0 2.785-2.01 7.428 7.428 0 0 0 1.592-2.762 6.964 6.964 0 0 0 .25-3.074 7.123 7.123 0 0 0-1.016-2.779 7.764 7.764 0 0 0-1.852-2.043h.002L13.566 2.55l-.02-.015c-.492-.378-1.319-.376-1.86.002-.547.382-.609 1.015-.123 1.415l-.001.001 3.126 2.543-9.53.01h-.013c-.788.001-1.545.518-1.695 1.172-.154.665.38 1.217 1.2 1.22V8.9l4.83-.01-8.62 6.617-.034.025c-.813.622-1.075 1.658-.563 2.313.52.667 1.625.668 2.447.004L7.414 14s-.069.52-.063.831zm12.09 1.741c-.97.988-2.326 1.548-3.795 1.55-1.47.004-2.827-.552-3.797-1.538a4.51 4.51 0 0 1-1.036-1.622 4.282 4.282 0 0 1 .282-3.519 4.702 4.702 0 0 1 1.153-1.371c.942-.768 2.141-1.183 3.396-1.185 1.256-.002 2.455.41 3.398 1.175.48.391.87.854 1.152 1.367a4.28 4.28 0 0 1 .522 1.706 4.236 4.236 0 0 1-.239 1.811 4.54 4.54 0 0 1-1.035 1.626"/></svg>`;
function addTool(mount){
  const role = mount.parentNode.querySelectorAll('.scheme-cols > .camp-col')[2];
  if (!role || role.querySelector('.vx-tool')) return;
  role.insertAdjacentHTML('beforeend', `<p class="vx-tool">${BLENDER}<span>Blender</span></p>`);
}

/* ---------- запуск ---------- */
let cssReady;
function loadCSS(base){
  if (!cssReady) cssReady = new Promise(res => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = base + 'vkplay.css?v=' + VERS;
    l.onload = l.onerror = res; document.body.appendChild(l);   // в конец body: стили кейса идут после style.css
  });
  return cssReady;
}
const reveal = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
}), { rootMargin: '0px 0px -14% 0px' });

export async function mountStand(mount, p, helpers){
  H = helpers;
  mount.classList.add('vx', 'vx-mount');   // app.js ставит .vp-mount, стили модуля — на .vx
  await loadCSS(H.base);
  if (!mount.isConnected) return;   // кейс успели закрыть
  const kinds = p.stand.map(ch => Object.keys(KINDS).find(k => ch[k]));
  // кадр в зале (tour) — во всю ширину сайта, темные блоки — в полях страницы
  mount.innerHTML = p.stand.map((ch, i) =>
    `<section class="vx-ch vx-${kinds[i]}-ch"><div class="wrap">${head(ch)}</div><div class="vx-viz${kinds[i] === 'tour' ? '' : ' wrap'}">${
      kinds[i] ? KINDS[kinds[i]][0](ch[kinds[i]]) : ''}</div></section>`).join('');
  addTool(mount);
  mount.querySelectorAll('.vx-ch').forEach(s => reveal.observe(s));
  mount.querySelectorAll('.vx-ch').forEach((s, i) => { const k = kinds[i]; if (k) KINDS[k][1](s.querySelector('.vx-viz'), p.stand[i][k]); });
}
