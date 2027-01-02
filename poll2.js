/* ================================================================
   КЕЙС «ИНТЕРАКТИВНЫЕ ПРЕЗЕНТАЦИИ» (поле poll2 у проекта; выпущен 31.12)
   Идея: встреча идет прямо на странице. Во всех блоках работает сама программа
   «Вслух» — настоящий экран зала, пульт ведущего и страница участника (копия
   программы лежит в img/vsluh/app, собирает исходники/poll2-build.mjs; код
   программы не переписан). Сервера встреч нет: «встречу» ведет этот файл (класс
   Meeting) и рассылает рамкам то же состояние, что рассылал бы сервер.
   Блоки: hall — зал в самом начале: лес рук перед экраном (руки — картинки,
   poll2-crowd.js, тянутся к курсору), сцена закреплена и сама идет от «поднимите
   руку» к телефонам и ответам; join — камера ловит QR, на телефоне настоящая
   страница участника, можно ответить самому; kinds — один экран и десять видов
   слайдов из меню «Добавить слайд»; deck — страницы PDF и вопросы одной лентой,
   оформление меняет всю ленту; local — пульт ведущего на ноутбуке и общий экран,
   выключатель «интернет»; демо.
   Загрузка: при открытии кейса заводится одна рамка программы — зал; остальные —
   когда до блока остается экран с небольшим (soon). Страница программы — один
   файл, все рамки берут его один раз.
   Телефон и планшет: раскладка — в poll2.css (до 900 px и до 700 px), размер
   страницы программы в рамке зависит от ширины блока (size у frame).
   Тексты глав — из poll; вопросы для примеров — в poll2 (content.js).
   Оформление — poll2.css.
   ================================================================ */
let H;   // помощники из app.js: T (типограф), pick, openViewer, base

const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const VERS = LOCAL ? Date.now() : Math.floor(Date.now() / 36e5);
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const held = () => document.documentElement.classList.contains('kc-hold');   // Даша ставит комментарий — ничего не переключаем
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const wait = ms => new Promise(r => setTimeout(r, ms));
const rnd = n => Math.floor(Math.random() * n);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pickW = w => { let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0 && i < w.length - 1) i++; return i; };
const onScreen = (el, cb, threshold = .3) => new IntersectionObserver(([e]) => cb(e.isIntersecting), { threshold }).observe(el);

/* ================================================================
   ВСТРЕЧА: то, что в программе делает сервер
   ================================================================ */
class Meeting {
  constructor({ deck, theme, code = '735104', host = 'vsluh-online.layero.app', join = 'https://vsluh-online.layero.app/', settings, pdf } = {}) {
    Object.assign(this, { deck, code, host, join, pdf });
    this.theme = theme || { bg: 'midnight', font: 'golos' };
    this.current = 0; this.online = 0; this.frozen = false; this.forceHidden = false;
    this.responses = {}; this.tally = {}; this.qa = []; this.answerShown = {}; this.grouped = {};
    this.settings = { profanity: true, hideUntil: 0, planLimit: 1000, wifi: { ssid: '', pass: '' }, deviceFree: false, ...settings };
    this.frames = new Set(); this.dirty = false; this.n = 0;
  }
  get slide(){ return this.deck[this.current] || null; }
  count(slide){
    const r = this.responses[slide.id];
    return (r ? Object.keys(r).length : 0) + (this.tally[slide.id] || []).reduce((a, b) => a + b, 0);
  }
  // состояние в том же виде, в каком его отдает сервер программы (statePayload в server.js)
  payload(f){
    const slide = this.slide;
    const open = x => { if (x && x.kind === 'quiz' && !this.answerShown[x.id]) { const { correct, ...rest } = x; return rest; } return x; };
    const qa = this.qa.map(q => ({ id: q.id, text: q.text, votes: q.votes, status: 'approved', reply: null, mine: q.by === f.pid, voted: !!(q.voters && q.voters.has(f.pid)), createdAt: q.at }))
      .sort((a, b) => b.votes - a.votes || a.createdAt - b.createdAt);
    const base = { build: 'kupdasha', code: this.code, current: this.current, total: this.deck.length, frozen: this.frozen,
      answerShown: !!(slide && this.answerShown[slide.id]), grouped: this.grouped, timer: null, theme: this.theme,
      settings: this.settings, qa, participants: this.online, answered: slide ? this.count(slide) : 0 };
    if (f.role !== 'participant') {
      const responses = {};
      for (const [id, b] of Object.entries(this.responses)) responses[id] = Object.values(b);
      return { ...base, role: 'presenter', deck: f.role === 'presenter' ? this.deck : this.deck.map(open), responses, tally: this.tally, forceHidden: this.forceHidden, resultsVisible: !!slide && !this.forceHidden,
        limit: { max: 1000, used: this.online, warning: false, over: 0 } };
    }
    const mine = slide && this.responses[slide.id] ? this.responses[slide.id][f.pid] : undefined;
    return { ...base, role: 'participant', slide: open(slide), myAnswer: mine === undefined ? null : mine, resultsVisible: !!slide && !this.forceHidden,
      aggregate: slide ? Object.values(this.responses[slide.id] || {}) : null, name: null };
  }
  emit(){
    if (this.dirty) return; this.dirty = true;
    requestAnimationFrame(() => { this.dirty = false; this.frames.forEach(f => f.es && f.es.emit(this.payload(f))); });
  }
  sync(f){ if (f.es) f.es.emit(this.payload(f)); }
  // запросы рамок: ответы и вопросы зала — как /api/answer, /api/qa и /api/qa/vote
  request(f, path, body){
    const p = path.split('?')[0];
    if (p === '/api/session') return { exists: true };
    if (p === '/api/net') return {};
    if (p === '/api/answer' && body) { if (this.frozen) return { ok: false, reason: 'frozen' }; this.answer(body.slideId, body.pid || f.pid, body.value); if (this.onAnswer) this.onAnswer(body, f); return { ok: true }; }
    if (p === '/api/control' && body) { this.control(body); return { ok: true }; }
    if (p === '/api/qa' && body && String(body.text || '').trim()) {
      this.qa.push({ id: 'q' + (++this.n), text: String(body.text).trim().slice(0, 400), votes: 0, voters: new Set(), by: f.pid, at: Date.now() });
      this.emit(); return { ok: true, queued: false };
    }
    if (p === '/api/qa/vote' && body) {
      const q = this.qa.find(x => x.id === body.id);
      if (q) { if (q.voters.has(f.pid)) { q.voters.delete(f.pid); q.votes--; } else { q.voters.add(f.pid); q.votes++; } this.emit(); }
      return { ok: true };
    }
    return { ok: true };
  }
  answer(slideId, pid, value){
    const slide = this.deck.find(x => x.id === slideId);
    if (!slide) return false;
    (this.responses[slideId] || (this.responses[slideId] = {}))[pid] = value;
    this.emit(); return true;
  }
  goto(i){ this.current = clamp(i, 0, this.deck.length - 1); this.frozen = false; this.forceHidden = false; this.refit(); this.emit(); }
  // у части рамок размер страницы зависит от слайда (слайду входа нужно больше места): после смены слайда они меряются заново
  refit(){ this.frames.forEach(f => f.fit && f.fit()); }
  // кнопки пульта ведущего: те же действия, что принимает сервер программы
  control(b){
    const s = this.slide, was = this.current;
    switch (b.action) {
      case 'next': this.current = Math.min(this.deck.length - 1, this.current + 1); break;
      case 'prev': this.current = Math.max(0, this.current - 1); break;
      case 'goto': this.current = clamp(b.index | 0, 0, this.deck.length - 1); break;
      case 'hide': this.forceHidden = !this.forceHidden; break;
      case 'freeze': this.frozen = !this.frozen; break;
      case 'showanswer': if (s) this.answerShown[s.id] = !this.answerShown[s.id]; break;
      case 'group': if (s) this.grouped[s.id] = !this.grouped[s.id]; break;
      case 'reset': if (s) { delete this.responses[s.id]; delete this.tally[s.id]; delete this.answerShown[s.id]; this.frozen = false; } break;
      case 'theme': if (b.theme && typeof b.theme === 'object') this.theme = b.theme; break;
    }
    if (this.current !== was) { this.frozen = false; this.forceHidden = false; this.refit(); }
    if (this.onControl) this.onControl(b, was);
    this.emit();
  }
  clear(id){ delete this.responses[id]; delete this.tally[id]; delete this.answerShown[id]; this.emit(); }
  set(patch){ Object.assign(this.settings, patch); this.emit(); }
}

/* ---------- ответы зала: по одному, как в настоящей встрече ---------- */
// у слайда в поле sim — как отвечает зал (веса вариантов, слова, средние); программа это поле не читает
const GEN = {
  mc: s => pickW((s.sim && s.sim.w) || s.options.map((_, i) => 1 / (i + 1))),
  quiz: s => pickW((s.sim && s.sim.w) || s.options.map(() => 1)),
  wordcloud: s => [s.sim.words[pickW(s.sim.words.map((_, i) => 1 / (i + 1.3)))]],
  open: (s, k) => s.sim.answers[k % s.sim.answers.length],
  scale: s => Object.fromEntries(s.statements.map((_, i) => [i, clamp(Math.round(s.sim.avg[i] + (Math.random() - .5) * 2.2), s.min, s.max)])),
  ranking: s => s.options.map((_, i) => [i, s.sim.w[i] * (.55 + Math.random())]).sort((a, b) => b[1] - a[1]).map(x => x[0]),
  points100: s => { const raw = s.sim.w.map(w => w * (.5 + Math.random())), sum = raw.reduce((a, b) => a + b, 0); return raw.map(v => Math.round(v / sum * 20) * 5); },
  number: s => clamp(Math.round(s.sim.mean + (Math.random() + Math.random() + Math.random() - 1.5) * s.sim.spread), s.min, s.max),
  grid2x2: s => Object.fromEntries(s.items.map((_, i) => [i, { x: clamp(s.sim.at[i][0] + (Math.random() - .5) * .3, .04, .96), y: clamp(s.sim.at[i][1] + (Math.random() - .5) * .3, .04, .96) }])),
};
// зал отвечает на слайд: n ответов с паузами; возвращает «стоп»
// seed — сколько ответов уже есть в миг, когда слайд открылся: без них между слайдами мелькал пустой экран «0, ждем первые ответы»
function crowd(m, slide, { n = 30, gap = [140, 420], seed = 0, onVote } = {}){
  let on = true, k = 0;
  const gen = GEN[slide.kind];
  while (gen && k < seed) { m.answer(slide.id, 'c' + (++m.n), gen(slide, k)); k++; }
  (async () => {
    while (on && k < n && gen) {
      await wait(gap[0] + rnd(gap[1] - gap[0]));
      if (!on) break;
      if (held()) continue;
      m.answer(slide.id, 'c' + (++m.n), gen(slide, k)); k++;
      if (onVote) onVote(k);
    }
  })();
  return () => { on = false; };
}
// вопросы зала к спикеру: появляются по одному, зал голосует за чужие
function crowdQA(m, slide){
  let on = true;
  (async () => {
    const list = slide.sim.questions.slice();
    while (on) {
      await wait(500 + rnd(700));
      if (!on) break;
      if (held()) continue;
      if (list.length && (m.qa.length < 2 || Math.random() < .4)) m.qa.push({ id: 'q' + (++m.n), text: list.shift(), votes: 0, voters: new Set(), by: 'c', at: Date.now() });
      else if (m.qa.length) m.qa[pickW(m.qa.map((_, i) => 3 / (i + 1)))].votes++;
      m.emit();
    }
  })();
  return () => { on = false; };
}

/* ================================================================
   РАМКИ: настоящий экран зала и настоящая страница участника
   ================================================================ */
let APP;                      // адрес папки с копией программы
const FR = new Map();         // iframe → рамка
// Файл копии программы. Страница собрана одним файлом (см. poll2-build.mjs), поэтому запасной адрес работает и для нее:
// не отдал jsDelivr (по свежему номеру версии он случайно отвечает 403) — берем прямо с GitHub, как картинки сайта.
const RAW = 'https://raw.githubusercontent.com/kupdasha/my-site/live/img/vsluh/app/';
const grab = (file, as = 'text') => fetch(APP + file + '?v=' + VERS).then(r => (r.ok ? r : Promise.reject(new Error(file + ' ' + r.status))))
  .catch(e => (LOCAL ? Promise.reject(e) : fetch(RAW + file).then(r => (r.ok ? r : Promise.reject(e)))))
  .then(r => r[as]());
const pages = {};
// пульт ведущего — та же страница, что экран зала: в ней только не спрятана консоль
const pageHTML = kind => pages[kind] || (pages[kind] = kind === 'console'
  ? pageHTML('screen').then(t => t.replace(/<style id="p2-no-console">[^<]*<\/style>/, ''))
  : grab(kind + '.html').then(t => t.replace('<!--BASE-->', `<base href="${APP}">`)));
// рамка заводится, когда до нее остается экран с небольшим: при открытии кейса нужна только одна — зал.
// Кейс листается внутри #case: запас наблюдателя считается от него, не от окна
function soon(el, start){
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); start(); } },
    { root: document.getElementById('case'), rootMargin: '130% 0px' });
  io.observe(el);
}
// прослойка в рамках (см. poll2-build.mjs) обращается сюда вместо сервера
window.__vslHost = {
  cfg: fe => (FR.get(fe) || {}).cfg,
  stream(fe, es){ const f = FR.get(fe); if (!f) return; f.es = es; f.meeting.sync(f); f.ready(f); },
  unstream(fe){ const f = FR.get(fe); if (f) f.es = null; },
  fetch(fe, path, body){ const f = FR.get(fe); return f ? f.meeting.request(f, path, body) : {}; },
  // копия экрана зала внутри пульта — еще один экран той же встречи
  child(fe){
    const f = FR.get(fe);
    if (!f || f.kind !== 'console') return undefined;
    const m = f.meeting;
    return {
      cfg: () => ({ kind: 'screen', code: m.code, hostBase: () => m.host, join: m.join, pdf: m.pdf, ls: { otklik_code: m.code } }),
      stream(fe2, es){ f.kid = { role: 'screen', pid: 'mirror', es, meeting: m }; m.frames.add(f.kid); m.sync(f.kid); },
      unstream(){ if (f.kid) { m.frames.delete(f.kid); f.kid = null; } },
      fetch: (fe2, path, body) => m.request(f.kid || f, path, body),
    };
  },
};
const SIZE = { screen: [1280, 720], phone: [390, 0], console: [1120, 700] };
/* Собственный размер страницы программы в рамке. В широком блоке экран рисуется как проектор, 1280 × 720, и ужимается под блок.
   В узком блоке (стоячий планшет, телефон) текст на таком экране не прочитать, поэтому страница рисуется мельче — size у рамки
   получает ширину и высоту блока и возвращает [ширина, высота] страницы (высота 0 — по пропорциям блока, их задает poll2.css).
   Границы сняты со снимков программы 31.12: слайд входа (QR и код рядом) помещается от 960 px; вопросы с карточкой входа в углу —
   от 640 px при 4:3 и от 1040 px при 16:9 (уже карточка закрывает заголовок и подписи); у́же — только узкий вид (slim): карточки
   входа на экране нет (на телефоне сканировать ее нечем), страница 500–620 px, текст на экране 13–17 px. */
const PHONE = matchMedia('(max-width: 700px)'), TABLET = matchMedia('(max-width: 900px)');   // те же границы, что в poll2.css
const slimW = bw => [Math.round(clamp(bw * 1.46, 500, 620)), 0];   // у́же 500 px подпись длинного варианта упирается в его проценты
const SLIM = () => PHONE.matches;
// экран зала рядом с телефоном или пультом: на телефоне слайд входа (QR и код) рисуется в 960 px, остальные слайды — узким видом
const lobby = m => !!(m.slide && m.slide.kind === 'join');
const stageScr = (m, wide) => ({ slim: () => PHONE.matches && !lobby(m),
  size: bw => (PHONE.matches ? (lobby(m) ? [960, 0] : slimW(bw)) : wide()) });
function frame(kind, meeting, { pid = 'you', label = '', size = null, slim = null, view = null } = {}){
  const box = document.createElement('div');
  box.className = kind === 'screen' ? 'p2-scr' : kind === 'console' ? 'p2-con' : 'p2-ph';
  const el = document.createElement('iframe');
  el.title = label; el.setAttribute('scrolling', 'no'); el.tabIndex = -1;
  box.append(el);
  const f = { kind, role: kind === 'screen' ? 'screen' : kind === 'console' ? 'presenter' : 'participant', pid, meeting, el, box, es: null, touched: 0 };
  f.cfg = { kind, code: meeting.code, hostBase: () => meeting.host, join: meeting.join, pdf: meeting.pdf, selfHost: 'localhost:8796',
    ls: kind === 'phone' ? { otklik_pid: pid, otklik_hint: '1' }
      : kind === 'console' ? { otklik_code: meeting.code, otklik_deck: JSON.stringify(meeting.deck), otklik_theme: JSON.stringify(meeting.theme) }
      : { otklik_code: meeting.code } };
  f.loaded = new Promise(res => { f.ready = res; });
  FR.set(el, f); meeting.frames.add(f);
  // рамка рисуется в своем настоящем размере (экран — как проектор 1280 × 720) и ужимается под блок
  let sig = '';
  const fit = () => {
    const bw = box.clientWidth, bh = box.clientHeight;
    if (!bw) return;
    const [w, h0] = typeof size === 'function' ? size(bw, bh, f) : size || SIZE[kind];
    // view — какую часть страницы показать крупно: [x, y, ширина] в ее собственных пикселях; без него страница видна целиком
    const v = view && view(bw, bh), k = bw / (v ? v[2] : w);
    const h = h0 || Math.round(bh / k), narrow = !!(slim && slim(bw));
    if (sig === (sig = [bw, w, h, narrow, v || ''].join())) return;
    el.style.width = w + 'px'; el.style.height = h + 'px';
    el.style.transform = `scale(${k})` + (v ? ` translate(${-v[0]}px,${-v[1]}px)` : '');
    f.k = k; f.vx = v ? v[0] : 0; f.vy = v ? v[1] : 0;
    try { el.contentDocument.documentElement.classList.toggle('p2n', narrow); } catch (e) {}
  };
  f.fit = fit;
  new ResizeObserver(fit).observe(box);
  // пульту нужна еще страница экрана: внутри него живет копия экрана зала
  soon(box, () => Promise.all([pageHTML(kind), kind === 'console' ? pageHTML('screen') : null]).then(([html, mirror]) => { if (mirror) f.cfg.mirror = mirror; el.srcdoc = html; })
    .catch(err => console.warn('программа в рамке не загрузилась', err)));
  f.loaded.then(() => {
    sig = ''; fit();
    box.classList.add('live');
    // посетитель сам нажал в рамке — подсказки и автоответы уступают
    try { el.contentDocument.addEventListener('pointerdown', e => { if (e.isTrusted) { f.touched = performance.now(); box.dispatchEvent(new CustomEvent('p2touch')); } }, true); } catch (e) {}
  });
  f.doc = () => el.contentDocument;
  f.$ = sel => { try { return el.contentDocument.querySelector(sel); } catch (e) { return null; } };
  return f;
}
// палец-подсказка на телефоне: подъезжает к настоящей кнопке и нажимает ее
async function tap(f, sel, { pause = 520 } = {}){
  const t = f.$(sel);
  if (!t) return false;
  let fin = f.box.querySelector('.p2-finger');
  if (!fin) { fin = document.createElement('i'); fin.className = 'p2-finger' + (f.kind === 'console' ? ' p2-arrow' : ''); f.box.append(fin); }
  const r = t.getBoundingClientRect();
  const x = (r.left - (f.vx || 0) + Math.min(r.width * (f.kind === 'console' ? .62 : .5), 150)) * f.k, y = (r.top - (f.vy || 0) + r.height * (f.kind === 'console' ? .6 : .5)) * f.k;
  const at = (dx, dy) => { fin.style.transform = `translate(${(x + dx).toFixed(1)}px,${(y + dy).toFixed(1)}px)`; };
  // подсказка проявляется рядом с целью и подъезжает к ней: иначе она летела через весь экран из верхнего левого угла
  if (!fin.classList.contains('on')) { fin.style.transition = 'none'; at(34, 64); void fin.offsetWidth; fin.style.transition = ''; }
  at(0, 0);
  fin.classList.add('on');
  await wait(pause);
  fin.classList.add('tap'); await wait(170); fin.classList.remove('tap');
  const now = f.$(sel);
  if (now) now.click();
  return !!now;
}
/* Сценарий с подсказкой играет один раз и остается на итоге: по кругу он выглядел заевшим — «бесконечно повторяет одно и то же
   нажатие» (комментарий Даши 02.01). Ушли от блока и вернулись — играет заново. play получает live() — идет ли еще этот показ. */
function oncePerVisit(el, play, leave, threshold = .3){
  let vis = false, run = 0, busy = false, done = false, off = 0;
  const go = () => {
    if (busy || done || !vis) return;
    const id = run, live = () => id === run && el.isConnected;
    busy = true;
    play(live).catch(err => console.warn('сценарий остановился', err)).then(() => { busy = false; if (live()) done = true; else go(); });
  };
  onScreen(el, v => {
    vis = v; clearTimeout(off);
    if (v) go(); else off = setTimeout(() => { run++; done = false; leave(); }, 1200);   // мелькнул край экрана — показ не сбрасывается
  }, threshold);
}
const lift = f => { const fin = f.box.querySelector('.p2-finger'); if (fin) fin.classList.remove('on'); };

/* ---------- заголовок главы: слова поднимаются из-под строки ---------- */
function splitWords(el){
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  let n = 0;
  nodes.forEach(node => {
    const frag = document.createDocumentFragment();
    node.textContent.split(/([ \t\n]+)/).forEach(part => {
      if (!part) return;
      if (/^[ \t\n]+$/.test(part)) { frag.append(part); return; }
      const w = document.createElement('span'); w.className = 'p2-w';
      const i = document.createElement('span'); i.textContent = part; i.style.setProperty('--i', n++);
      w.append(i); frag.append(w);
    });
    node.replaceWith(frag);
  });
}
const head = ch => `<div class="p2-head">
  <span class="case-label p2-label">${H.T(ch.label)}</span>
  <h2 class="p2-title">${H.T(ch.title)}</h2>
  ${ch.text ? `<p class="p2-text">${H.T(ch.text)}</p>` : ''}
</div>`;
const plain = pair => H.T(pair).replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, '');

/* ================================================================
   join — навел камеру и отвечаешь
   ================================================================ */
function joinHTML(t){
  return `<section class="p2-ch wrap p2-join">${head(t)}
    <div class="p2-stage p2-duo"><div class="p2-duo-scr"></div><div class="p2-duo-ph"><div class="p2-tel"><div class="p2-tel-in"><i class="p2-island"></i></div></div></div></div>
  </section>`;
}
function liveJoin(sec, c){
  const m = new Meeting({ deck: c.deck.map(s => ({ ...s })) });
  // на планшете и телефоне экран 4:3 и страница на нем мельче: слайду входа (QR и код рядом) нужно 960 px, вопросу хватает 640
  const scr = frame('screen', m, { label: 'Экран зала', ...stageScr(m, () => (!TABLET.matches ? SIZE.screen : lobby(m) ? [960, 0] : [640, 0])) });
  // на телефоне посетителя страница участника рисуется в 340 px (как на небольшом телефоне): текст и кнопки в рамке крупнее
  const ph = frame('phone', m, { label: 'Телефон участника', size: () => (PHONE.matches ? [340, 0] : SIZE.phone) });
  sec.querySelector('.p2-duo-scr').append(scr.box);
  const tin = sec.querySelector('.p2-tel-in');
  tin.append(ph.box);
  // камера телефона — слой поверх страницы участника: в видоискателе тот же QR, что на экране зала
  const cam = document.createElement('div');
  cam.className = 'p2-cam';
  cam.innerHTML = '<div class="p2-cam-qr"></div><i class="p2-cam-c"></i><i class="p2-cam-l"></i>';
  tin.append(cam);
  const stage = sec.querySelector('.p2-stage');
  let stopCrowd = null;
  const S = v => { stage.dataset.s = v; };
  const q = m.deck[1];
  const play = async live => {
    await Promise.all([scr.loaded, ph.loaded]);
    if (!live()) return;
    // вход: на экране слайд с QR, телефон смотрит на него камерой
    if (stopCrowd) stopCrowd();
    m.clear(q.id); m.online = 0; m.goto(0); S(0); lift(ph);
    await wait(700); if (!live()) return;
    const qr = scr.$('.lobby-qr img');
    if (qr && !cam.querySelector('img')) { const i = new Image(); i.src = qr.src; i.alt = ''; cam.querySelector('.p2-cam-qr').append(i); }
    S(1); await wait(1900); if (!live()) return;
    // камера поймала код: на телефоне — настоящая страница участника, зал заходит следом
    S(2); m.online = 1; m.emit();
    for (let k = 0; k < 9 && live(); k++) { await wait(150); m.online += 1 + rnd(4); m.emit(); }
    m.online = Math.max(m.online, 35);          // голосов ниже — 34 и один посетителя: людей на связи не меньше
    await wait(1100); if (!live()) return;
    // ведущий открыл вопрос: на телефоне те же варианты, что на экране
    m.goto(1);
    const t0 = performance.now();
    await wait(1700); if (!live()) return;
    // посетитель может ответить сам; если не трогает — отвечает палец-подсказка
    const mine = () => m.responses[q.id] && m.responses[q.id][ph.pid] !== undefined;
    if (!mine() && ph.touched < t0) {
      await tap(ph, '.opt[data-choice="0"]');
      await wait(700);
      if (live() && !mine()) await tap(ph, '#send');
      await wait(260);
      lift(ph);
    } else {
      // дал ответить самому: ждем, но не вечно
      for (let k = 0; k < 40 && live() && !mine(); k++) await wait(250);
    }
    if (!live()) return;
    // следом отвечает зал; сцена остается на итоге
    await wait(500);
    // на небольшом телефоне итоги зала не помещаются под ответом: страница участника сама плавно листается к ним
    { const e = ph.doc().scrollingElement; if (e.scrollHeight > e.clientHeight + 120) e.scrollTo({ top: e.scrollHeight, behavior: 'smooth' }); }
    stopCrowd = crowd(m, q, { n: 34, gap: [120, 320] });
  };
  if (still()) { Promise.all([scr.loaded, ph.loaded]).then(() => { S(2); m.goto(1); crowd(m, q, { n: 24, gap: [10, 30] }); }); return; }
  oncePerVisit(stage, play, () => { if (stopCrowd) stopCrowd(); });
}

/* ================================================================
   kinds — один экран, десять видов слайдов
   ================================================================ */
function kindsHTML(t, c, art){
  return `<section class="p2-ch wrap p2-kinds">${head(t)}
    <div class="p2-stage p2-solo"><div class="p2-solo-scr"></div>
      <div class="p2-tiles" role="group">${c.deck.map((s, i) => {
        const a = art[s.kind] || {};
        return `<button class="p2-tile" type="button" data-i="${i}" aria-pressed="false"><svg viewBox="0 0 48 32" aria-hidden="true">${a.art || ''}</svg><span>${esc(a.name || s.kind)}</span><i class="p2-tile-t"></i></button>`;
      }).join('')}</div>
    </div>
  </section>`;
}
function liveKinds(sec, c){
  const m = new Meeting({ deck: c.deck.map(s => ({ ...s })) });
  m.online = 48;
  const scr = frame('screen', m, { label: 'Экран зала', slim: SLIM, size: bw => (PHONE.matches ? slimW(bw) : TABLET.matches ? [1040, 0] : SIZE.screen) });
  sec.querySelector('.p2-solo-scr').append(scr.box);
  const tiles = [...sec.querySelectorAll('.p2-tile')], strip = sec.querySelector('.p2-tiles');
  const MS = 6200, VIZ = ['bars', 'dots', 'pie', 'grid'];
  let cur = -1, on = false, touched = false, timer = 0, stop = null, viz = 0, vizTimer = 0;
  const show = (i, user) => {
    if (user) touched = true;
    if (held() && !user) { timer = setTimeout(() => show(i), 600); return; }
    cur = i;
    const s = m.deck[i];
    tiles.forEach((t, k) => { t.classList.toggle('on', k === i); t.setAttribute('aria-pressed', k === i); t.classList.remove('run'); });
    // на телефоне плитки — лента, которая листается вбок: текущая сама встает в середину (двигается только лента, не страница)
    if (strip.scrollWidth > strip.clientWidth + 4) strip.scrollTo({ left: tiles[i].offsetLeft - (strip.clientWidth - tiles[i].offsetWidth) / 2, behavior: still() ? 'auto' : 'smooth' });
    if (stop) stop();
    clearTimeout(timer); clearInterval(vizTimer);
    m.qa = []; m.clear(s.id);
    if (s.kind === 'mc') { s.viz = VIZ[viz = 0]; }
    m.goto(i);
    if (!on) return;
    stop = s.kind === 'qa' ? crowdQA(m, s) : crowd(m, s, s.kind === 'open' ? { n: 12, seed: 2, gap: [340, 620] } : { n: 40, seed: 5, gap: s.kind === 'mc' ? [60, 130] : [90, 200] });
    // у опроса четыре вида одного и того же: столбики, шарики, круговая, сетка — меняются сами
    if (s.kind === 'mc') vizTimer = setInterval(() => { if (held() || (viz === VIZ.length - 1 && !touched)) return; s.viz = VIZ[viz = (viz + 1) % VIZ.length]; m.emit(); }, 2700);
    if (s.kind === 'quiz') setTimeout(() => { if (cur === i && on) { m.answerShown[s.id] = true; m.emit(); } }, MS * .62);
    if (!touched && !still()) {
      const t = tiles[i]; void t.offsetWidth; t.style.setProperty('--ms', (s.kind === 'mc' ? MS * 1.72 : MS) + 'ms'); t.classList.add('run');
      timer = setTimeout(() => show((cur + 1) % m.deck.length), s.kind === 'mc' ? MS * 1.72 : MS);
    }
  };
  tiles.forEach((t, i) => t.addEventListener('click', () => show(i, true)));
  scr.loaded.then(() => {
    onScreen(sec.querySelector('.p2-solo'), v => {
      on = v;
      if (on) show(cur < 0 ? 0 : cur); else { if (stop) stop(); clearTimeout(timer); clearInterval(vizTimer); tiles.forEach(t => t.classList.remove('run')); }
    }, .3);
  });
}

/* ================================================================
   deck — свой PDF и свое оформление
   ================================================================ */
// оформления самой программы (THEMES в ее app.js); «Тепло» и «Закат» не берем — на сайте нет оранжевого.
// «Полночь» здесь нет: рядом с «Монохромом» она выглядела тем же черным слайдом (комментарий Даши 31.12), а в остальных блоках
// кейса она и так на каждом экране. Порядок: соседние оформления резко разные, желтый «Сигнал» стоит с краю,
// рядом с ним только черно-белый «Монохром» — желтое с синим рядом не ставим (ее же комментарий).
const LOOKS = [
  { bg: 'graphite', font: 'afisha', a: '#20242B', b: '#4C8DFF' },
  { bg: 'paper', font: 'journal', a: '#F4F5F7', b: '#5B4BFF' },
  { bg: 'mono', font: 'golos', a: '#0E0E12', b: '#FFFFFF' },
  { bg: 'signal', font: 'golos', a: '#FFD933', b: '#17181C' },
];
// страница презентации в нужном оформлении: у каждого оформления свой набор страниц
const PAGES = 4;
const pageURL = (c, look, n) => H.url(`${c.pages}${LOOKS[look].bg}-${n}.webp`);
function deckHTML(t, c, art){
  const names = H.pick(c.looks) || [];
  return `<section class="p2-ch wrap p2-deck">${head(t)}
    <div class="p2-stage p2-film">
      <div class="p2-film-scr"></div>
      <div class="p2-looks" role="group">${LOOKS.map((l, i) => `<button class="p2-look" type="button" data-i="${i}" style="--a:${l.a};--b:${l.b}" aria-pressed="false" aria-label="${esc(names[i] || l.bg)}"></button>`).join('')}</div>
      <div class="p2-strip">${c.deck.map((s, i) => `<button class="p2-cell${s.kind === 'pdf' ? ' pdf' : ''}" type="button" data-i="${i}" aria-pressed="false" aria-label="${esc(s.kind === 'pdf' ? 'страница PDF' : s.title)}">${
        s.kind === 'pdf' ? `<img src="${pageURL(c, 0, s.page)}" alt="" loading="lazy">` : `<svg viewBox="0 0 48 32" aria-hidden="true">${(art[s.kind] || {}).art || ''}</svg>`}</button>`).join('')}</div>
    </div>
  </section>`;
}
function liveDeck(sec, c){
  // «файл PDF» для программы — все страницы всех оформлений подряд: страница n в оформлении i — номер i * PAGES + n
  const m = new Meeting({ deck: c.deck.map(s => ({ ...s, n: s.page })), theme: { bg: LOOKS[0].bg, font: LOOKS[0].font },
    pdf: LOOKS.flatMap((l, i) => Array.from({ length: PAGES }, (_, k) => pageURL(c, i, k + 1))) });
  m.online = 36;
  // экран здесь всегда 16:9 — как страницы презентации; на телефоне страница программы рисуется в 760–880 px, узкий вид
  const scr = frame('screen', m, { label: 'Экран зала', slim: SLIM, size: bw => (PHONE.matches ? [Math.round(clamp(bw * 2.3, 760, 880)), 0] : TABLET.matches ? [1040, 0] : SIZE.screen) });
  scr.cfg.kv = { pdf: new ArrayBuffer(8) };   // «файл PDF» для программы: страницы рисует заглушка pdf.js из готовых картинок
  sec.querySelector('.p2-film-scr').append(scr.box);
  const cells = [...sec.querySelectorAll('.p2-cell')], looks = [...sec.querySelectorAll('.p2-look')], film = sec.querySelector('.p2-film');
  let cur = 0, look = 0, on = false, stop = null, timer = 0, beat = 0, tCell = false, tLook = false;
  const thumbs = cells.map(b => b.querySelector('img'));
  // светлый слайд на белой странице — с тонкой серой рамкой
  const light = () => { const v = ['paper', 'signal'].includes(LOOKS[look].bg); scr.box.classList.toggle('light', v); film.classList.toggle('light', v); };
  // оформление меняет всю ленту: и страницы презентации, и вопросы — на экране и в миниатюрах
  let lookN = 0;
  const setLook = (i, user) => {
    if (user) tLook = true;
    look = i;
    const n = ++lookN;
    const urls = m.deck.map(s => s.kind === 'pdf' ? pageURL(c, i, s.n) : '');
    // сначала страницы этого оформления загружаются, потом все слайды меняются разом
    Promise.all(urls.filter(Boolean).map(u => new Promise(res => { const im = new Image(); im.onload = im.onerror = res; im.src = u; }))).then(() => {
      if (n !== lookN) return;
      m.deck.forEach(s => { if (s.kind === 'pdf') s.page = i * PAGES + s.n; });
      m.theme = { bg: LOOKS[i].bg, font: LOOKS[i].font }; m.emit();
      thumbs.forEach((im, k) => { if (im) im.src = urls[k]; });
      film.style.setProperty('--sa', LOOKS[i].a); film.style.setProperty('--sb', LOOKS[i].b);
      light();
    });
    looks.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); });
  };
  const go = (i, user) => {
    if (user) tCell = true;
    cur = i;
    const s = m.deck[i];
    cells.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); });
    if (stop) stop(); stop = null;
    clearTimeout(timer);
    if (s.kind !== 'pdf') m.clear(s.id);
    m.goto(i);
    light();
    if (!on) return;
    if (GEN[s.kind]) stop = crowd(m, s, { n: 36, seed: 5, gap: [90, 220] });
    timer = setTimeout(tick, s.kind === 'pdf' ? 3200 : 6400);
  };
  // одна перемена за раз: два слайда, потом новое оформление на том же слайде, и дальше. Раньше слайды и оформление менялись
  // двумя независимыми часами и накладывались — экран прыгал. Что посетитель выбрал сам, больше не меняется.
  const tick = () => {
    if (!on || still()) return;
    if (held()) { timer = setTimeout(tick, 500); return; }
    if (!tLook && (tCell || ++beat % 3 === 0)) { setLook((look + 1) % LOOKS.length); timer = setTimeout(tick, 3200); return; }
    if (!tCell) go((cur + 1) % m.deck.length);
  };
  cells.forEach((b, i) => b.addEventListener('click', () => go(i, true)));
  looks.forEach((b, i) => b.addEventListener('click', () => setLook(i, true)));
  looks.forEach((b, k) => { b.classList.toggle('on', k === 0); b.setAttribute('aria-pressed', k === 0); });
  soon(film, () => setLook(look));   // страницы первого оформления грузятся, когда блок рядом
  scr.loaded.then(() => {
    onScreen(film, v => {
      on = v;
      if (on) {
        go(cur);
      } else { if (stop) stop(); clearTimeout(timer); }
    }, .3);
  });
}

/* ================================================================
   local — зал без интернета: пульт ведущего на ноутбуке и общий экран
   ================================================================ */
function localHTML(t, c, tr){
  const sw = H.pick(c.net);
  return `<section class="p2-ch wrap p2-local">
    <div class="p2-head">
      <span class="case-label p2-label">${H.T(t.label)}</span>
      <h2 class="p2-title">${H.T(t.title)}</h2>
      <p class="p2-text">${H.T(t.text)}</p>
      <button class="p2-net" type="button" role="switch" aria-checked="true"><i class="p2-net-k"></i><span>${esc(sw)}</span></button>
    </div>
    <div class="p2-stage p2-desk"><div class="p2-lap"><div class="p2-lap-in"></div><i class="p2-lap-base"></i></div><div class="p2-desk-scr"></div></div>
    ${tr ? `<div class="p2-try"><h3 class="p2-try-title">${H.T(tr.title)}</h3>${H.pick(tr.text) ? `<p class="p2-try-text">${H.T(tr.text)}</p>` : ''}
      <a class="btn btn-accent p2-try-btn" href="${esc(tr.link)}" target="_blank" rel="noopener">${H.T(tr.btn)}</a></div>` : ''}
  </section>`;
}
function liveLocal(sec, c){
  const CLOUD = 'vsluh-online.layero.app';
  const m = new Meeting({ deck: c.deck.map(s => ({ ...s })) });
  // на ноутбуке — настоящий пульт ведущего (вкладка «Показ»), рядом — общий экран зала; кнопки пульта работают
  // на телефоне пульт целиком не прочитать: в ноутбуке крупно его левая колонка — что сейчас на экране зала и кнопки показа
  // (страница пульта рисуется в 900 px, видна часть шириной 514 px от точки 4, 84; правая колонка с адресом входа и счетчиками за кадром)
  const con = frame('console', m, { label: 'Пульт ведущего', size: () => (PHONE.matches ? [900, 620] : SIZE.console), view: () => (PHONE.matches ? [4, 84, 514] : null) });
  const scr = frame('screen', m, { label: 'Экран зала', ...stageScr(m, () => SIZE.screen) });
  sec.querySelector('.p2-lap-in').append(con.box);
  sec.querySelector('.p2-desk-scr').append(scr.box);
  const sw = sec.querySelector('.p2-net'), desk = sec.querySelector('.p2-desk');
  let net = true, on = false, touched = false, stop = null;
  // интернет выключили: адрес входа — сам ноутбук, на слайде входа два QR (сеть ноутбука и опрос); встреча идет дальше
  const setNet = (v, user) => {
    if (user) touched = true;
    net = v;
    sw.setAttribute('aria-checked', v);
    desk.classList.toggle('off', !v);
    m.host = v ? CLOUD : c.lan;
    m.settings.wifi = v ? { ssid: '', pass: '' } : { ssid: c.wifi, pass: '' };
    // шильдик входа программа перерисовывает по подписи — сбрасываем ее, чтобы адрес обновился
    [scr.$('#joinbox'), con.$('#mirrorframe') && con.$('#mirrorframe').contentDocument && con.$('#mirrorframe').contentDocument.querySelector('#joinbox')].forEach(jb => { if (jb) jb.dataset.sig = ''; });
    m.emit();
  };
  sw.addEventListener('click', () => setNet(!net, true));
  // зал отвечает на тот слайд, который сейчас открыт на пульте — кто бы его ни открыл, курсор-подсказка или посетитель
  const follow = () => {
    if (stop) stop(); stop = null;
    const s = m.slide;
    if (s && GEN[s.kind] && on) { if (!m.count(s)) m.online = Math.max(m.online, 40); stop = crowd(m, s, { n: 40, gap: [110, 320] }); }
  };
  m.onControl = (b, was) => { if (m.current !== was || b.action === 'reset') follow(); };
  const ready = Promise.all([con.loaded, scr.loaded]).then(async () => {
    await wait(300);
    const tabBtn = con.$('#tabs button[data-tab="console"]');
    if (tabBtn) tabBtn.click();
  });
  const idle = () => performance.now() - con.touched > 12000;   // посетитель сам жмет кнопки пульта — подсказка не мешает
  const play = async live => {
    await ready;
    if (!live()) return;
    m.responses = {}; m.online = 0; m.goto(0); follow();
    if (!touched) setNet(true);
    await wait(1600); if (!live()) return;
    if (!touched) setNet(false);
    for (let k = 0; k < 9 && live(); k++) { await wait(240); m.online += 1 + rnd(4); m.emit(); }
    await wait(1200);
    // курсор на пульте один раз нажимает «Следующий →»: на общем экране открывается вопрос, зал отвечает. Сцена остается на итоге —
    // дальше кнопки пульта жмет посетитель
    while (live() && (held() || !idle())) await wait(500);
    if (!live() || m.current > 0) return;
    await tap(con, '[data-a="next"]', { pause: 900 });
    await wait(400); lift(con);
  };
  if (still()) { ready.then(() => { setNet(false); m.online = 24; m.goto(1); on = true; follow(); }); return; }
  onScreen(desk, v => { if (v) on = true; });
  oncePerVisit(desk, play, () => { on = false; if (stop) { stop(); stop = null; } });
}

/* ================================================================
   hall — зал: лес рук и телефоны. Сцена ЗАКРЕПЛЕНА под полоской «все работы» и, пока
   посетитель листает, стоит на месте и доигрывает: лес рук → волной слева направо каждая рука
   опускается и на ее месте поднимается та же рука с телефоном → голоса летят на экран.
   Идет сама по времени, а прокрутка толкает ее вперед; назад прокрутка не отматывает. Пока волна
   «руки → телефоны» не прошла по залу, сцена придерживает страницу (пролететь ее быстрым жестом нельзя);
   когда ответы посчитаны, остаток закрепленного пути укорачивается. Досмотрели, а страница все еще
   в начале сцены — круг заново.
   История (комментарии Даши 31.12): первая версия — закреплена, прокрутка вела по трем состояниям,
   в середине режим «без телефонов»: «мелкий текст, непонятно ничего, непонятная механика, как потом
   эти руки превратятся в руки с телефонами» — среднее состояние не возвращать; вторая — без закрепления,
   только по времени: «теперь лес рук просто пролистывается, и он еще не реагирует на движение курсора…
   я даже не досмотрела анимацию с появлением телефонов» — без закрепления не оставлять.
   ================================================================ */
function hallHTML(t){
  return `<section class="p2-hall" data-s="0">
    <div class="p2-hall-pin"><div class="wrap"><div class="p2-room">
      <div class="p2-room-scr"></div>
      <div class="p2-hands" aria-hidden="true"></div>
      <div class="p2-fly" aria-hidden="true"></div>
    </div></div></div>
    <div class="p2-sr"><h2>${H.T(t.title)}</h2><p>${H.T(t.text)}</p></div>
  </section>`;
}
function liveHall(sec, t, c){
  const deck = [
    { id: 'h0', kind: 'text', layout: 'text', title: plain(t.title), subtitle: plain(t.text) },
    { ...c.question, id: 'h1', kind: 'mc', viz: 'bars' },
  ];
  const m = new Meeting({ deck });
  // экран здесь крупный, и страница программы рисуется в его настоящем размере, один к одному (в остальных блоках — 1280 × 720
  // и ужимается): ее собственные размеры текста на странице сайта — заголовок 38 px, текст 20 px, подписи полос 24 px.
  // Уже 1040 px при 16:9 не рисуем: карточка входа с QR в углу наезжает на первую полосу ответов (на невысоком окне экран чуть ужимается).
  // В стоячем окне (планшет) экран выше, почти 4:3, и страница рисуется в 640–1040 px; на телефоне — узкий вид без карточки входа.
  const scr = frame('screen', m, { label: 'Экран зала', slim: SLIM, size: (bw, bh) => {
    if (PHONE.matches) return slimW(bw);
    if (bh / bw > .62) return [Math.round(clamp(bw * 1.14, 640, 1040)), 0];
    const w = Math.round(clamp(bw, 1040, 1280)); return [w, Math.round(w * 9 / 16)];
  } });
  sec.querySelector('.p2-room-scr').append(scr.box);
  const q = deck[1], w = (q.sim && q.sim.w) || q.options.map(() => 1);
  const room = sec.querySelector('.p2-room'), flyBox = sec.querySelector('.p2-fly'), pin = sec.querySelector('.p2-hall-pin');
  const scroller = sec.closest('#case');
  let on = false, hands = null, moved = 0;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && sec.isConnected) moved = performance.now(); }, { passive: true });
  // голос летит от телефона к своей полосе на экране и только там засчитывается
  const fly = (from, choice, done) => {
    const fill = scr.$(`.res-bar[data-bar="${choice}"] .track`), rr = room.getBoundingClientRect(), br = scr.box.getBoundingClientRect();
    if (!from || !fill) { done(); return; }
    const fr = fill.getBoundingClientRect(), bar = scr.$(`.res-bar[data-bar="${choice}"] .fill`);
    const x2 = br.left - rr.left + (fr.left + Math.max(10, bar ? bar.getBoundingClientRect().width : 0)) * scr.k, y2 = br.top - rr.top + (fr.top + fr.height / 2) * scr.k;
    const d = document.createElement('i'); d.className = 'p2-vote'; flyBox.append(d);
    const cx = (from.x + x2) / 2 + (x2 - from.x) * .12, cy = Math.min(from.y, y2) - 40;
    const frames = Array.from({ length: 13 }, (_, k) => { const u = k / 12, v = 1 - u;
      return { transform: `translate(${(v * v * from.x + 2 * v * u * cx + u * u * x2).toFixed(1)}px,${(v * v * from.y + 2 * v * u * cy + u * u * y2).toFixed(1)}px) scale(${(1 - u * .45).toFixed(2)})`, opacity: k === 0 ? 0 : 1 }; });
    d.animate(frames, { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)' }).finished.then(() => { d.remove(); done(); }, () => { d.remove(); done(); });
  };
  /* Путь сцены от 0 до 1: до A — лес рук (на экране заголовок и текст главы), A…B — волна «руки → телефоны» (на экране вопрос),
     B…C — зал отвечает, C…1 — итог. T — сколько секунд каждая часть идет сама. */
  const A = .16, B = .42, C = .8, T = [5.6, 1.5, 4.8, 4.2];
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let P = 0, front = 0, issued = 0, slide = -1, ep = 0, extra = 7, lastVote = 0, raf = 0, last = 0, onAt = 0, prev = 0, short = false, rest = 0;
  // закрепленный путь сцены: span — сколько пикселей прокрутки она стоит на месте, px — сколько из них пройдено, sp — доля
  const geo = () => {
    const r = sec.getBoundingClientRect(), span = r.height - pin.offsetHeight;
    const px = (scroller ? scroller.getBoundingClientRect().top : 0) + (parseFloat(getComputedStyle(pin).top) || 0) - r.top;
    return { span, px, sp: span < 8 ? 0 : clamp(px / span, 0, 1) };
  };
  const full = () => { if (short) { sec.style.height = ''; short = false; } };
  addEventListener('resize', full);
  const restart = () => { ep++; P = rest = 0; extra = 7; full(); };
  const advance = (dt, sp, now) => {
    if (sp > P) P = sp;                                  // прокрутка толкает сцену вперед
    if (now - onAt < 900 && P >= A) { P = A - 1e-4; return; }   // руки только что поднялись — сначала видно их
    if (P < A) {
      // пока посетитель водит курсором по рукам, лес рук не уходит (но не дольше 7 с сверху)
      if (P > A * .8 && extra > 0 && now - moved < 1300) { extra -= dt; return; }
      P = Math.min(A, P + dt * A / T[0]);
    } else if (P < B) P = Math.min(B, P + dt * (B - A) / T[1]);
    else if (P < C) P = Math.min(C, P + dt * (C - B) / T[2]);
    else if (P < 1) P = Math.min(1, P + dt * (1 - C) / T[3]);
    else if (sp < A && (rest += dt) > 9) restart();      // досмотрели, а страница все еще в начале сцены — итог постоял, и круг заново
  };
  const show = (now, dt) => {
    const want = P < A ? 0 : 1;                          // слайд на экране: заголовок главы или вопрос
    if (want !== slide) {
      slide = want; sec.dataset.s = want ? 2 : 0;
      if (!want) { m.clear(q.id); issued = 0; m.online = 0; }
      m.goto(want);
    }
    // волна идет по залу за прокруткой, но не быстрее, чем за секунду с небольшим, — и так же возвращается
    const ft = clamp((P - A) / (B - A), 0, 1), v = dt / 1.2;
    front += clamp(ft - front, -v, v);
    if (hands) hands.front(front);
    if (slide === 1) { const n = Math.round(front * c.hall); if (n !== m.online) { m.online = n; m.emit(); } }   // «на связи» растет вместе с телефонами
    // телефоны отвечают по одному: голос летит точкой к своей полосе и только там засчитывается
    const need = Math.round(clamp((P - B) / (C - B), 0, 1) * c.hall);
    if (issued < need && front >= 1 && now - lastVote > 50) {
      const choice = pickW(w), from = hands && hands.vote ? hands.vote(choice) : null;
      if (from || !hands || !hands.vote) {
        issued++; lastVote = now + rnd(70);
        const e0 = ep;
        fly(from, choice, () => { if (e0 === ep && slide === 1) m.answer(q.id, 'c' + (++m.n), choice); });
      }
    }
  };
  const step = now => {
    raf = 0;
    if (!sec.isConnected) { removeEventListener('resize', full); return; }
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    const g = geo();
    let sp = g.sp;
    if (!held()) {
      // Сцена придерживает страницу, пока волна «руки → телефоны» не прошла по залу: быстрым жестом ее не пролететь
      // (Даша пролистала, не досмотрев телефоны). Все, что в это время на экране, закреплено — рывка не видно; держит
      // не дольше двух секунд с небольшим и только тех, кто листает вниз мышью или тачпадом (кто пришел снизу — нет).
      if (fine && scroller && front < 1 && g.span > 8) {
        const lim = now - onAt < 900 ? A : A + (B - A) * front + .07;
        if (sp > lim && prev <= lim + .02) { scroller.scrollTop -= (sp - lim) * g.span; sp = lim; }
      }
      advance(dt, sp, now);
      // ответы посчитаны, а закрепленного пути впереди еще много — он укорачивается: дальше страница листается почти сразу.
      // Все, что сдвигается, лежит ниже экрана (сцена занимает его целиком) — на странице ничего не дергается.
      if (P >= C && !short && g.px >= 0) {
        const h = Math.round(g.px + pin.offsetHeight * 1.3);
        if (h < sec.offsetHeight - 40) { sec.style.height = h + 'px'; short = true; }
      }
    }
    prev = sp;
    show(now, dt);
    if (on) raf = requestAnimationFrame(step);
  };
  scr.loaded.then(() => {
    // без движения (так настроена система): сразу итог — телефоны подняты, ответы посчитаны; сцена не закреплена (poll2.css)
    if (still()) {
      slide = 1; sec.dataset.s = 2; m.online = c.hall; m.goto(1);
      for (let n = 0; n < c.hall; n++) m.answer(q.id, 'c' + (++m.n), pickW(w));
      P = front = 1; if (hands) hands.state(2);
      return;
    }
    show(performance.now(), 0);   // под шапкой кейса видна верхняя половина экрана — на нем сразу заголовок главы
    // сцена живет, пока закрепленный кадр виден почти целиком (под шапкой кейса он виден наполовину); ушел вверх — начнется с леса рук
    // (в низком окне — лежащий телефон — кадр выше окна и целиком не виден никогда: доля считается от того, что в окно помещается)
    new IntersectionObserver(([e]) => {
      const cap = Math.min(e.boundingClientRect.height, (scroller ? scroller.clientHeight : innerHeight) - 76);
      const vis = cap > 0 ? e.intersectionRect.height / cap : 0;
      const v = vis >= .7 ? true : vis < .3 ? false : on;
      if (v === on) return;
      on = v;
      if (hands) hands.run(on);
      if (on) { last = onAt = performance.now(); prev = geo().sp; if (!raf) raf = requestAnimationFrame(step); }
      else if (geo().sp <= 0) { restart(); front = 0; show(performance.now(), 0); }
    }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) }).observe(pin);
  });
  // руки зала — картинками (poll2-crowd.js, спрайты из img/vsluh/crowd). Не загрузятся — сцена работает и без рук
  crowdReady.then(mod => mod.mountCrowd(sec.querySelector('.p2-hands'), { base: H.base, screen: sec.querySelector('.p2-room-scr') }))
    .then(h => { hands = h; if (hands) { hands.front(front); hands.run(on || still()); room.classList.add('has-hands'); } })
    .catch(err => console.warn('руки в зале не загрузились', err));
}

/* ---------- запуск ---------- */
let cssReady, crowdReady;
function loadCSS(base){
  if (!cssReady) cssReady = new Promise(res => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = base + 'poll2.css?v=' + VERS;
    l.onload = l.onerror = res; document.body.appendChild(l);
  });
  return cssReady;
}
const reveal = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
}), { rootMargin: '0px 0px -12% 0px' });

export async function mountPoll2(mount, p, helpers){
  H = { ...helpers };
  const root = new URL(H.base || './', location.href).href;
  APP = new URL('img/vsluh/app/', root).href;
  H.url = src => (/^(https?:)?\/\//.test(src) ? src : new URL(src, root).href);
  pageHTML('screen').catch(() => {});   // страница программы и руки зала начинают грузиться сразу, вместе со стилями
  crowdReady = import(H.base + 'poll2-crowd.js?v=' + VERS);
  crowdReady.catch(() => {});
  const [, art] = await Promise.all([loadCSS(H.base), grab('art.json', 'json').catch(() => ({}))]);
  if (!mount.isConnected) return;   // кейс успели закрыть
  const t = p.poll, c = p.poll2;
  mount.innerHTML = joinHTML(t.join) + kindsHTML(t.results, c.kinds, art) + deckHTML(t.deck, c.deck, art) + localHTML(t.local, c.local, t.try);
  // зал — в самом начале, выше задачи и решения
  const body = mount.closest('.case-body');
  const hall = document.createElement('div');
  hall.className = 'p2 p2-top';
  hall.innerHTML = hallHTML(t.hands);
  if (body) body.prepend(hall); else mount.prepend(hall);
  const kill = new MutationObserver(() => { if (!mount.isConnected) { hall.remove(); kill.disconnect(); } });
  kill.observe(mount.parentNode || document.body, { childList: true });
  mount.querySelectorAll('.p2-title').forEach(splitWords);
  mount.querySelectorAll('.p2-ch').forEach(s => reveal.observe(s));
  liveHall(hall.querySelector('.p2-hall'), t.hands, c.hall);
  liveJoin(mount.querySelector('.p2-join'), c.join);
  liveKinds(mount.querySelector('.p2-kinds'), c.kinds);
  liveDeck(mount.querySelector('.p2-deck'), c.deck);
  liveLocal(mount.querySelector('.p2-local'), c.local);
}
