/* =========================================================================
   Beauty Space — данные сайта
   Всё содержимое редактируется через admin.html, хранится в localStorage.
   Заявки с формы лежат в отдельном ключе beautySpaceOrders.
   ========================================================================= */

/* Если data.js не загрузился (переименовали, удалили, не тот путь) — страница
   не должна быть просто белой: покажем причину прямо на экране.
   Проверка хранится в DATA_OK, а сам экран рисуется в init-функции —
   на верхнем уровне скрипта return недопустим.
   esc здесь не используем: он объявлен ниже и на этой точке ещё недоступен. */
function fatal(message) {
  const safe = s => String(s).replace(/[&<>"]/g, m =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  document.body.innerHTML =
    `<div class="fatal">
       <h1>Сайт не смог загрузиться</h1>
       <p>${safe(message)}</p>
       <p class="fatal-hint">Проверьте, что файл <code>data.js</code> лежит рядом с <code>index.html</code>.</p>
     </div>`;
  document.body.className = 'fatal-body';
}

const EMPTY = { settings: {}, services: [], masters: [], offers: [], works: [], reviews: [], faq: [], aboutPoints: [] };

const DATA_OK = !!(window.BS_DEFAULT_DATA && window.BS_DEFAULT_DATA.settings &&
                   Array.isArray(window.BS_DEFAULT_DATA.services) && window.BS_DEFAULT_DATA.services.length);

const SERVICES = window.BS_SERVICES || {};
const DEFAULT_DATA = DATA_OK ? window.BS_DEFAULT_DATA : EMPTY;

/* =========================================================================
   Хранилище
   ========================================================================= */
const DATA_KEY = 'beautySpaceData';
const ORDERS_KEY = 'beautySpaceOrders';

const clone = obj => JSON.parse(JSON.stringify(obj));

const listOr = (value, fallback) => Array.isArray(value) ? value : fallback;

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(DATA_KEY));
    if (!saved) return clone(DEFAULT_DATA);
    const d = clone(DEFAULT_DATA);
    return {
      ...d,
      ...saved,
      settings: { ...d.settings, ...(saved.settings || {}) },
      /* массивы берём только по факту существования: пустой список —
         осознанное решение админа (например, удалил все отзывы),
         а не повод возвращать демо-наполнение */
      services: listOr(saved.services, d.services),
      masters:  listOr(saved.masters,  d.masters),
      offers:   listOr(saved.offers,   d.offers),
      works:    listOr(saved.works,    d.works),
      /* данные старых версий без флага reviewFlow содержали вшитые
         демо-отзывы — они одноразово сбрасываются: настоящие отзывы
         теперь проходят через форму на сайте и модерацию в админке */
      reviews:  (saved.settings && saved.settings.reviewFlow) ? listOr(saved.reviews, d.reviews) : d.reviews,
      faq:      listOr(saved.faq,      d.faq),
      aboutPoints: listOr(saved.aboutPoints, d.aboutPoints)
    };
  } catch (e) {
    return clone(DEFAULT_DATA);
  }
}

let DATA = loadData();

function defaultOrders() {
  const base = startOfDay(new Date());
  const d1 = dateKey(addDays(base, 1));
  const d2 = dateKey(addDays(base, 2));
  const d3 = dateKey(addDays(base, 4));
  return [
    { id: 'ord_seed_1', service: 'man-coat',   master: 'alina',  date: d1, time: '11:00', name: 'Анна К.',     phone: '+7 (914) 300-11-22', comment: 'Хочу нюдовый оттенок',              status: 'new',       createdAt: dateKey(addDays(base, -1)) + 'T12:10' },
    { id: 'ord_seed_2', service: 'pedi',       master: 'maria',  date: d1, time: '14:00', name: 'Екатерина М.', phone: '+7 (984) 155-44-33', comment: '',                                  status: 'confirmed', createdAt: dateKey(addDays(base, -2)) + 'T15:40' },
    { id: 'ord_seed_3', service: 'hair-cut',   master: 'elena',  date: d2, time: '12:00', name: 'Ольга С.',    phone: '+7 (914) 700-88-19', comment: 'Стрижка и лёгкая укладка',          status: 'new',       createdAt: dateKey(addDays(base, -1)) + 'T09:25' },
    { id: 'ord_seed_4', service: 'brows',      master: 'daria',  date: d2, time: '16:00', name: 'Марина В.',   phone: '+7 (924) 210-03-77', comment: '',                                  status: 'confirmed', createdAt: dateKey(addDays(base, -3)) + 'T18:05' },
    { id: 'ord_seed_5', service: 'face-massage', master: 'irina', date: d3, time: '13:00', name: 'Дарья Л.',   phone: '+7 (914) 555-60-41', comment: 'Первый раз, нужна консультация',    status: 'new',       createdAt: dateKey(base) + 'T10:00' }
  ];
}

let ORDERS_CACHE = [];
const getOrders = () => ORDERS_CACHE;
const saveOrders = list => {
  ORDERS_CACHE = Array.isArray(list) ? list : [];
  try { localStorage.setItem(ORDERS_KEY, JSON.stringify(ORDERS_CACHE)); } catch (e) {}
};
function seedOrdersCache() {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    if (raw === null) {
      ORDERS_CACHE = defaultOrders();
      localStorage.setItem(ORDERS_KEY, JSON.stringify(ORDERS_CACHE));
    } else {
      const parsed = JSON.parse(raw);
      ORDERS_CACHE = Array.isArray(parsed) ? parsed : [];
    }
  } catch (e) { ORDERS_CACHE = []; }
}
seedOrdersCache();

async function syncOrdersFromDB() {
  if (!window.BSDB || !BSDB.enabled) return;
  const res = await BSDB.fetchOrders();
  if (res.ok) {
    ORDERS_CACHE = res.data;
    try { localStorage.setItem(ORDERS_KEY, JSON.stringify(ORDERS_CACHE)); } catch (e) {}
    if (document.getElementById('timeSlots')) renderSlots();
    if (document.getElementById('orderSummary')) renderSummary();
  }
}

/* Очередь отзывов на модерации: посетители отправляют их через форму на сайте,
   админка показывает и публикует (админка читает тот же ключ). Статусы:
   pending — ждёт решения, approved — опубликован (перенесён в DATA.reviews),
   rejected — отклонён (админ может вернуть или удалить). */
const REVIEWS_KEY = 'beautySpaceReviews';

const getReviewQueue = () => {
  try { const q = JSON.parse(localStorage.getItem(REVIEWS_KEY)); return Array.isArray(q) ? q : []; }
  catch (e) { return []; }
};
const saveReviewQueue = list => { try { localStorage.setItem(REVIEWS_KEY, JSON.stringify(list)); } catch (e) {} };

/** опубликованный отзыв сразу попадает в общие данные сайта */
function saveData() {
  try { localStorage.setItem(DATA_KEY, JSON.stringify(DATA)); } catch (e) {}
}

/* Автопроверка отзыва: грубости уходят в бан-очередь админки,
   остальные отзывы (включая средние оценки) публикуются сразу. */
const BAD_WORDS = [
  'хуй', 'хуя', 'хуе', 'хуё', 'пизд', 'ебан', 'ебат', 'ебал', 'ебу', 'ебуч',
  'бляд', 'бля', 'сука', 'суки', 'мудак', 'идиот', 'дебил', 'уеб', 'гнида',
  'падла', 'заеб', 'нахуй', 'похуй', 'пиздец', 'долбоеб', 'пидор', 'педик',
  'мразь', 'тварь', 'скотина', 'выблядок', 'чмо', 'козел'
];

function hasProfanity(...parts) {
  const clean = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/gi, '');
  const text = clean(parts.join(' '));
  return BAD_WORDS.some(w => text.includes(clean(w)));
}

/* =========================================================================
   Утилиты
   ========================================================================= */
const $  = s => document.querySelector(s);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const esc = s => String(s ?? '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const DOW_LONG = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
const DOW_SHORT = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
const DAY_KEYS = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'];      // 0 = понедельник

const toMin   = str => { const p = String(str).split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); };
const toClock = min => String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
const dowIndex = date => (date.getDay() + 6) % 7;                  // 0 = понедельник
const dayKey   = date => DAY_KEYS[dowIndex(date)];
const dateKey  = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const parseKey = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays  = (date, n) => { const d = new Date(date); d.setDate(d.getDate() + n); return d; };
const startOfDay = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

function formatDateLong(key) {
  const d = parseKey(key);
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}, ${DOW_SHORT[dowIndex(d)]}`;
}

/* =========================================================================
   График и занятость — только реальные заявки из beautySpaceOrders
   ========================================================================= */
const isDayOpen = date => !!DATA.settings.days[dayKey(date)];
const serviceDur = svcId => (DATA.settings.durations || {})[svcId] ?? (SERVICES[svcId] || {}).dur ?? 60;

function dayWindow() { return { open: toMin(DATA.settings.openTime), close: toMin(DATA.settings.closeTime) }; }

/** все возможные стартовые слоты дня с учётом длительности услуги.
    Для «сегодня» прошлые часы не отдаются: первый слот — ближайший шаг
    после «сейчас + 30 минут» (запас на подготовку кабинета). */
function candidateSlots(date, dur) {
  const { open, close } = dayWindow();
  const step = Math.max(5, +DATA.settings.slotStep || 30);
  let from = open;
  if (dateKey(new Date()) === dateKey(date)) {
    const now = new Date();
    const cur = now.getHours() * 60 + now.getMinutes();
    from = Math.max(open, Math.ceil((cur + 30) / step) * step);
  }
  const out = [];
  for (let t = from; t + dur <= close; t += step) out.push(t);
  return out;
}

/** занятость слота: только реальные заявки — «нарисованной» загрузки больше нет */
function isTaken(key, masterId, startMin, dur) {
  const endMin = startMin + dur;

  for (const o of getOrders()) {
    if (o.date !== key || o.status === 'cancelled') continue;
    if (masterId !== 'any' && o.master && o.master !== 'any' && o.master !== masterId) continue;
    const os = toMin(o.time);
    if (startMin < os + serviceDur(o.service) && os < endMin) return true;
  }
  return false;
}

/** мастера, которые выполняют выбранную услугу */
function mastersFor(svcId) {
  const list = DATA.masters.filter(m => !m.services || !m.services.length || m.services.includes(svcId));
  return list.length ? list : DATA.masters;
}

/** свободен ли слот у конкретного мастера (или у любого, если masterId === 'any') */
function isFree(key, masterId, startMin, dur) {
  if (masterId === 'any') return mastersFor(current.service).some(m => !isTaken(key, m.id, startMin, dur));
  return !isTaken(key, masterId, startMin, dur);
}

function freeSlotsFor(key, masterId) {
  const dur = serviceDur(current.service);
  const date = parseKey(key);
  if (!isDayOpen(date)) return [];
  return candidateSlots(date, dur).filter(t => isFree(key, masterId, t, dur));
}

/* =========================================================================
   Состояние формы записи
   ========================================================================= */
const current = { service: '', master: 'any', date: null, time: null, step: 1 };
let calMonth = (() => { const d = new Date(); d.setDate(1); return d; })();

/* =========================================================================
   Рендер секций
   ========================================================================= */
const catName = { all: 'Все', manicure: 'Маникюр', pedicure: 'Педикюр', hair: 'Волосы', brows: 'Брови и ресницы' };
const catPhoto = {
  manicure: 'img/hero-manicure.jpg',
  pedicure: 'img/work-red-nails.jpg',
  hair: 'img/work-soft-waves.jpg',
  brows: 'img/work-natural-brows.jpg',
  cosmetology: 'img/about-studio.jpg'
};

function applySettings() {
  const s = DATA.settings;
  $('#aboutText').textContent = s.aboutText;
  $('#contactIntro').textContent = s.contactIntro || 'Приём по предварительной записи.';
  $('#phoneText').textContent = s.phone;
  $('#phoneLink').href = 'tel:' + s.phone.replace(/[^\d+]/g, '');
  $('#vkLink').href = s.vk; $('#vkContact').href = s.vk;
  $('#maxLink').href = s.max; $('#maxContact').href = s.max;
  $('#addressText').textContent = s.address;
  $('#scheduleText').textContent = s.schedule;

  const offer = DATA.offers[0] || {};
  $('#heroOfferTitle').textContent = offer.title || 'Актуальная акция';
  $('#heroOfferText').textContent = offer.text || '';

  $('#aboutPoints').innerHTML = DATA.aboutPoints.map(p =>
    `<div><strong>—</strong><span>${esc(p.t)}</span></div>`).join('');

  const openDays = DAY_KEYS.filter(k => s.days[k]);
  $('#calendarHint').textContent = `Мы работаем ${openDays.length === 7 ? 'ежедневно' : 'с ' + openDays.map(k => DOW_SHORT[DAY_KEYS.indexOf(k)]).join(', ')}, ${s.openTime}–${s.closeTime}`;
}

function renderServices() {
  $('#serviceGrid').innerHTML = DATA.services.map(s => {
    const cat = (SERVICES[s.id] || {}).cat || 'cosmetology';
    const photo = catPhoto[cat] || catPhoto.cosmetology;
    return `<article class="service-card reveal" data-service="${esc(s.id)}" tabindex="0" role="button" aria-label="Записаться на услугу ${esc(s.title)}">
      <div class="service-card-top">
        <img src="${esc(photo)}" alt="${esc(s.title)}" loading="lazy" data-zoom="${esc(photo)}">
        <div><h3>${esc(s.title)}</h3><p>${esc(s.desc)}</p></div>
      </div>
      <div class="service-bottom"><span class="price">${esc(s.price)}</span><span class="service-arrow" aria-hidden="true"></span></div>
    </article>`;
  }).join('');

  const prev = current.service;
  $('#bookingService').innerHTML = DATA.services.map(s =>
    `<option value="${esc(s.id)}">${esc(s.title)} — ${esc(s.price)}</option>`).join('');
  current.service = (prev && DATA.services.some(s => s.id === prev)) ? prev : (DATA.services[0] || {}).id || '';

  $$('.service-card').forEach(card => {
    const pick = () => selectService(card.dataset.service);
    card.addEventListener('click', pick);
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });
}

/** выбрать услугу и прыгнуть к записи — используется карточками услуг и кнопкой мастера */
function selectService(id) {
  if (!DATA.services.some(s => s.id === id)) return;
  current.service = id;
  $('#bookingService').value = id;
  onServiceChange();
  gotoStep(1);
  $('#booking').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderMasters() {
  $('#masterGrid').innerHTML = DATA.masters.map(m =>
    `<a class="master-card reveal" href="master.html?id=${encodeURIComponent(m.id)}">
      <div class="master-photo"><img src="${esc(m.photo)}" alt="${esc(m.name)}" loading="lazy" data-zoom="${esc(m.photo)}"><span class="master-rating">★ ${esc(m.rating)}</span></div>
      <div class="master-info">
        <h3>${esc(m.name)}</h3>
        <p class="master-role">${esc(m.role)}</p>
        <div class="master-meta"><span>${esc(m.exp)} лет опыта, ${esc(m.reviewsCount)} отзывов</span></div>
        <div class="master-tags">${(m.tags || []).slice(0, 3).map(t => `<em>${esc(t)}</em>`).join('')}</div>
        <span class="master-more">Страница мастера <i aria-hidden="true"></i></span>
      </div>
    </a>`).join('');
}

function openMaster(id) {
  const m = DATA.masters.find(x => x.id === id);
  if (!m) return;
  $('#masterModalBody').innerHTML =
    `<div class="mm-photo"><img src="${esc(m.photo)}" alt="${esc(m.name)}"></div>
     <div class="mm-content">
       <p class="eyebrow"><span></span> ${esc(m.role)}</p>
       <h2 id="mmName">${esc(m.name)}</h2>
       <div class="mm-meta"><span>★ ${esc(String(m.rating).replace('.', ','))} за ${esc(m.reviewsCount)} отзывов</span><span>${esc(m.exp)} лет опыта</span></div>
       <p class="mm-bio">${esc(m.bio)}</p>
       <blockquote>«${esc(m.quote)}»</blockquote>
       <h4>Что умеет</h4>
       <div class="mm-tags">${(m.tags || []).map(t => `<em>${esc(t)}</em>`).join('')}</div>
       <h4>Работы мастера</h4>
       <div class="mm-gallery">${(m.gallery || []).map(g =>
         `<figure data-zoom="${esc(g.img)}" data-title="${esc(g.t)}"><img src="${esc(g.img)}" alt="${esc(g.t)}" loading="lazy"><figcaption>${esc(g.t)}</figcaption></figure>`).join('')}</div>
       <button class="btn btn-primary full" id="mmBook">Записаться к мастеру</button>
     </div>`;

  $('#mmBook').addEventListener('click', () => {
    closeMaster();
    const first = (m.services || []).find(sid => DATA.services.some(s => s.id === sid));
    if (first) selectService(first);
    else $('#booking').scrollIntoView({ behavior: 'smooth' });
    current.master = m.id;
    renderMasterPicker();
    renderSlots();
    gotoStep(2);
  });

  $$('#masterModalBody .mm-gallery figure').forEach(fig => fig.addEventListener('click', () => {
    openLightbox(fig.dataset.img, fig.dataset.title);
  }));

  openModal($('#masterModal'), $('#closeMaster'));
}

function closeMaster() {
  closeModal($('#masterModal'));
}

function renderOffers() {
  $('#offerSide').innerHTML = DATA.offers.slice(1, 3).map(o =>
    `<div class="offer-mini"><small>${esc(o.tag || 'СПЕЦПРЕДЛОЖЕНИЕ')}</small><h3>${esc(o.title)}</h3><p>${esc(o.text)}</p></div>`).join('');
}

let activeCat = 'all';
function renderWorks(cat = activeCat) {
  activeCat = cat;
  const list = DATA.works.filter(w => cat === 'all' || w.cat === cat);
  $('#workGrid').innerHTML = list.map(w =>
    `<div class="work-item" data-zoom="${esc(w.img)}" data-title="${esc(w.title)}"><img src="${esc(w.img)}" alt="${esc(w.title)}" loading="lazy"><div class="work-caption"><strong>${esc(w.title)}</strong><span>${esc(catName[w.cat] || '')}</span></div></div>`).join('')
    || `<p class="empty-note">В этой категории пока нет работ — скоро добавим.</p>`;

  $$('.work-item').forEach(el => el.addEventListener('click', () => openLightbox(el.dataset.img, el.dataset.title)));
}

function openLightbox(src, alt) {
  if (window.BSOpenPhoto) window.BSOpenPhoto(src, alt);
}

function renderFilters() {
  $('#workFilters').innerHTML = Object.entries(catName).map(([k, v]) =>
    `<button class="filter ${k === 'all' ? 'active' : ''}" data-cat="${k}">${v}</button>`).join('');
  $$('.filter').forEach(btn => btn.addEventListener('click', () => {
    $$('.filter').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderWorks(btn.dataset.cat);
    observeReveals();
  }));
}

function reviewMasterName(id) {
  if (!id || id === 'any') return '';
  const m = (DATA.masters || []).find(x => x.id === id);
  return m ? m.name : '';
}

/** «12 ноября 2026» из ключа YYYY-MM-DD; некорректная дата — пустая строка */
function formatReviewDate(iso) {
  const key = String(iso || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return '';
  const d = parseKey(key);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}`;
}

/** закрашенные и приглушённые звёзды рейтинга (1..5) */
function starHtml(n) {
  const r = Math.max(1, Math.min(5, Math.round(+n || 5)));
  return `<span class="stars-lit">${'★'.repeat(r)}</span><span class="stars-dim">${'★'.repeat(5 - r)}</span>`;
}

let reviewsRevealDone = false;

function renderReviews() {
  const grid = $('#reviewGrid');
  if (!grid) return;
  const list = DATA.reviews || [];
  const anim = reviewsRevealDone ? 'reveal visible' : 'reveal';
  grid.innerHTML = list.map(r => {
    const meta = [esc(r.name || 'Гость студии')];
    const master = reviewMasterName(r.master);
    if (master) meta.push('мастер ' + esc(master));
    const date = formatReviewDate(r.date);
    if (date) meta.push(date);
    return `<article class="review ${anim}"><div class="stars">${starHtml(r.rating)}</div><p>«${esc(r.text)}»</p><small>${meta.join(', ')}</small></article>`;
  }).join('');
  const emptyNote = $('#reviewsEmpty');
  if (emptyNote) emptyNote.hidden = list.length > 0;
  reviewsRevealDone = true;
  // честный рейтинг в шапке секции: считаем из опубликованных, не подписываем «с потолка»
  const avgEl = $('#ratingAvg'), cntEl = $('#ratingCount');
  if (avgEl && cntEl) {
    const rated = list.filter(r => +r.rating);
    if (rated.length) {
      const avg = rated.reduce((s, r) => s + +r.rating, 0) / rated.length;
      const n = rated.length;
      const plural = n % 10 === 1 && n % 100 !== 11 ? 'отзыв' : ([12, 13, 14].includes(n % 100) || [5, 6, 7, 8, 9, 0].includes(n % 10) ? 'отзывов' : 'отзыва');
      avgEl.textContent = `${avg.toFixed(1).replace('.', ',')}/5`;
      cntEl.textContent = `${n} ${plural}`;
    } else {
      avgEl.textContent = '—/5';
      cntEl.textContent = 'пока нет оценок';
    }
  }

  /* шапка хиро держится на живых данных: та же оценка, что у секции отзывов,
     и число направлений, посчитанное по услугам. Пока нет опубликованных оценок,
     блок оценки скрыт, а не показывает «—/5». */
  const heroR = $('#heroRating');
  const heroRItem = $('#heroRatingItem');
  const liveRating = avgEl ? avgEl.textContent : '';
  if (heroR) heroR.textContent = liveRating;
  if (heroRItem) heroRItem.hidden = liveRating === '—/5';
  const heroD = $('#heroDirs');
  if (heroD) {
    const cats = new Set(DATA.services.map(s => (SERVICES[s.id] || {}).cat).filter(Boolean));
    if (cats.size) heroD.textContent = String(cats.size);
  }
}

function renderFaq() {
  $('#faqList').innerHTML = DATA.faq.map((f, i) =>
    `<details class="faq-item reveal"${i === 0 ? ' open' : ''}><summary><span>${esc(f.q)}</span><i></i></summary><div class="faq-a"><p>${esc(f.a)}</p></div></details>`).join('');
}

/* =========================================================================
   Отзыв через форму: заявка уходит в очередь модерации (key beautySpaceReviews)
   и публикуется в разделе «Отзывы» админки — в коде ничего не «зашито»
   ========================================================================= */
function closeReviewModal() {
  closeModal($('#reviewModal'));
  // к следующему открытию — снова пустая форма: независимо от того,
  // отправили отзыв (форма была скрыта) или закрыли с ошибкой валидации
  const form = $('#reviewForm'), ok = $('#rvSuccess'), err = $('#rvError');
  if (form) { form.reset(); form.hidden = false; }
  if (ok) ok.hidden = true;
  if (err) { err.classList.remove('show'); err.textContent = ''; }
  updateRvStars();
}

/** подсветка звёзд: CSS обрабатывает checked/hover, JS держит .on для совместимости */
function updateRvStars() {
  const checked = document.querySelector('.rv-stars input:checked');
  const val = checked ? +checked.value : 5;
  $$('.rv-stars label').forEach(l => l.classList.toggle('on', +l.dataset.v <= val));
}

function initReviewForm() {
  const modal = $('#reviewModal');
  if (!modal) return;

  // выпадающий список мастеров — из реальных данных меню
  const masters = DATA.masters || [];
  $('#rvMaster').innerHTML =
    '<option value="any">Любой мастер / несколько</option>' +
    masters.map(m => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('');

  $('#openReview').addEventListener('click', () => {
    $('#rvError').classList.remove('show');
    openModal(modal, $('#rvName'));
    updateRvStars();
  });
  $('#closeReview').addEventListener('click', closeReviewModal);
  modal.addEventListener('click', e => { if (e.target.id === 'reviewModal') closeReviewModal(); });

  $$('.rv-stars input').forEach(inp => inp.addEventListener('change', updateRvStars));

  $('#reviewForm').addEventListener('submit', async e => {
    e.preventDefault();
    err.classList.remove('show');
    err.textContent = '';
    success.hidden = true;

    const name = $('#rvName').value.trim();
    const checked = document.querySelector('.rv-stars input:checked');
    const rating = checked ? +checked.value : 5;
    const text = $('#rvText').value.trim();

    if (name.length < 2) { err.textContent = 'Укажите имя (минимум 2 символа).'; err.classList.add('show'); return; }
    if (!text) { err.textContent = 'Напишите текст отзыва.'; err.classList.add('show'); return; }
    if (text.length < 6) { err.textContent = 'Отзыв слишком короткий.'; err.classList.add('show'); return; }

    const now = new Date();
    const stamp = `${dateKey(now)}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    if (hasProfanity(name, text)) {
      const queue = getReviewQueue();
      queue.push({ id: 'rv_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), createdAt: stamp, name, rating, master: $('#rvMaster').value, text, status: 'rejected', auto: true, reason: 'Автопроверка: нецензурная лексика' });
      saveReviewQueue(queue);
      success.textContent = 'Отзыв не прошёл автоматическую проверку. Попробуйте сформулировать без грубостей.';
    } else {
      const rec = { name, rating, master: $('#rvMaster').value, text, date: dateKey(now) };
      DATA.settings.reviewFlow = true;
      if (window.BSDB && BSDB.enabled) {
        success.textContent = 'Отправляем отзыв...';
        const res = await BSDB.addReview(rec);
        if (res.ok) { DATA.reviews.unshift(rec); saveData(); renderReviews(); success.textContent = 'Спасибо! Отзыв сохранён в общей базе и виден всем.'; }
        else { success.textContent = 'Не удалось сохранить отзыв в базу. Проверьте Supabase/RLS.'; }
      } else {
        DATA.reviews.unshift(rec); saveData(); renderReviews(); success.textContent = 'Спасибо! Отзыв сохранён локально (Supabase не подключён).';
      }
    }

    form.hidden = true;
    success.hidden = false;
  });
}

/* =========================================================================
   Шаг 2 — выбор мастера
   ========================================================================= */
function renderMasterPicker() {
  const list = mastersFor(current.service);
  const anyFree = { id: 'any', name: 'Любой свободный мастер', role: 'Подберём мастера под вашу услугу', photo: '', exp: 0, rating: DATA.settings.rating || 4.9 };
  const cards = [anyFree, ...list.map(m => ({ ...m, _svcOk: true }))];

  $('#masterPicker').innerHTML = cards.map(m => {
    const dur = serviceDur(current.service);
    const sub = m.id === 'any'
      ? `${freeTodayAny(dur)} окон сегодня`
      : (m.services || []).filter(id => DATA.services.some(s => s.id === id))
          .map(id => (DATA.services.find(s => s.id === id) || {}).title).filter(Boolean).join(', ') || m.role || '';

    return `<button type="button" class="mpick ${current.master === m.id ? 'selected' : ''}" data-master="${esc(m.id)}">
      <span class="mpick-avatar">${m.photo ? `<img src="${esc(m.photo)}" alt="">` : '<i>' + esc((m.name || '?').trim().charAt(0).toUpperCase()) + '</i>'}</span>
      <span class="mpick-text">
        <b>${esc(m.name)}</b>
        <small>${esc(sub)}</small>
      </span>
      <span class="mpick-check">✓</span>
    </button>`;
  }).join('');

  $$('.mpick').forEach(btn => btn.addEventListener('click', () => {
    current.master = btn.dataset.master;
    current.date = null; current.time = null;
    renderMasterPicker();
    renderCalendar();
    renderSlots();
  }));
}

/* =========================================================================
   Шаг 3 — календарь занятости
   ========================================================================= */
function freeCountOn(key) {
  const dur = serviceDur(current.service);
  const total = candidateSlots(parseKey(key), dur).length;
  if (!total) return 0;
  let free = 0;
  for (const t of candidateSlots(parseKey(key), dur)) if (isFree(key, current.master, t, dur)) free++;
  return free;
}

function renderCalendar() {
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  $('#calTitle').textContent = `${MONTHS[m]} ${y}`;

  const today = startOfDay(new Date());
  const maxDate = addDays(today, DATA.settings.maxAdvanceDays || 60);
  const dur = serviceDur(current.service);

  const first = new Date(y, m, 1);
  const offset = dowIndex(first);
  const daysInMonth = new Date(y, m + 1, 0).getDate();

  let html = '';
  for (let i = 0; i < offset; i++) html += '<span class="cal-cell empty"></span>';

  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(y, m, d);
    const key = dateKey(date);
    const past = date < today;
    const beyond = date > maxDate;
    const closed = !isDayOpen(date);
    const free = (past || beyond || closed) ? 0 : freeCountOn(key);

    let cls = 'cal-cell';
    if (past || beyond) cls += ' disabled';
    else if (closed) cls += ' closed';
    else if (free === 0) cls += ' busy';
    else if (free <= 2) cls += ' few';
    if (key === current.date) cls += ' selected';

    const blocked = past || beyond || closed || free === 0;
    const label = closed ? 'выходной' : free === 0 ? 'нет мест' : `${free} мест`;

    html += `<button type="button" class="${cls}" data-date="${key}"${blocked ? ' disabled' : ''}
      aria-label="${d} ${MONTHS_GEN[m]} — ${label}">${d}</button>`;
  }
  $('#calGrid').innerHTML = html;

  const isCurrentMonth = y === today.getFullYear() && m === today.getMonth();
  const maxMonth = new Date(maxDate.getFullYear(), maxDate.getMonth(), 1);
  $('#calPrev').disabled = isCurrentMonth;
  $('#calNext').disabled = calMonth >= maxMonth;

  $$('#calGrid .cal-cell[data-date]').forEach(btn => btn.addEventListener('click', () => {
    current.date = btn.dataset.date;
    current.time = null;
    renderCalendar();
    renderSlots();
  }));
}

function renderSlots() {
  const wrap = $('#slotsWrap');
  const box = $('#timeSlots');
  const masterName = current.master === 'any' ? 'Любой свободный мастер' : (DATA.masters.find(m => m.id === current.master) || {}).name;

  if (!current.date) {
    wrap.classList.add('is-empty');
    $('#slotsFor').textContent = '';
    box.innerHTML = '<p class="slots-hint">Сначала выбери дату в календаре.</p>';
    $('#toContacts').disabled = true;
    return;
  }

  wrap.classList.remove('is-empty');
  $('#slotsFor').textContent = `, ${formatDateLong(current.date)}`;
  const dur = serviceDur(current.service);
  const slots = candidateSlots(parseKey(current.date), dur);
  const free = slots.filter(t => isFree(current.date, current.master, t, dur));

  if (!slots.length) {
    box.innerHTML = '<p class="slots-hint">На эту дату запись недоступна. Выбери другой день.</p>';
    $('#toContacts').disabled = true;
    return;
  }

  box.innerHTML = slots.map(t => {
    const clock = toClock(t);
    const busy = !isFree(current.date, current.master, t, dur);
    const selected = !busy && current.time === clock;
    if (busy) {
      return `<button type="button" class="slot busy" disabled aria-disabled="true" title="Это время уже занято">${clock}<span class="slot-badge">занято</span></button>`;
    }
    return `<button type="button" class="slot ${selected ? 'selected' : ''}" data-time="${clock}">${clock}</button>`;
  }).join('')
    + `<p class="slots-hint small">${free.length ? `Свободно ${free.length} из ${slots.length}` : 'Свободных окон нет'} · длительность ${dur} мин, ${esc(masterName)}</p>`;

  $$('#timeSlots .slot:not([disabled])').forEach(btn => btn.addEventListener('click', () => {
    current.time = btn.dataset.time;
    $$('#timeSlots .slot').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    $('#toContacts').disabled = false;
    renderSummary();
  }));

  if (current.time && !free.some(t => toClock(t) === current.time)) {
    current.time = '';
  }
  $('#toContacts').disabled = !current.time;
  renderSummary();
}

/** сколько окон свободно сегодня у кого-либо из мастеров */
function freeTodayAny(dur) {
  if (!isDayOpen(new Date())) return 0;
  const today = dateKey(new Date());
  return candidateSlots(new Date(), dur).filter(t => isFree(today, 'any', t, dur)).length;
}

/* =========================================================================
   Шаг 4 — сводка и отправка
   ========================================================================= */
function renderSummary() {
  const svc = DATA.services.find(s => s.id === current.service) || {};
  const masterName = current.master === 'any' ? 'Любой свободный мастер' : (DATA.masters.find(m => m.id === current.master) || {}).name || '—';
  $('#orderSummary').innerHTML =
    `<div><small>Услуга</small><strong>${esc(svc.title || '—')}</strong></div>
     <div><small>Мастер</small><strong>${esc(masterName)}</strong></div>
     <div><small>Дата</small><strong>${current.date ? esc(formatDateLong(current.date)) : '—'}</strong></div>
     <div><small>Время</small><strong>${current.time ? esc(current.time) : '—'}</strong></div>`;
}

function orderText(o) {
  const masterName = o.master === 'any' ? 'Любой свободный мастер' : (DATA.masters.find(m => m.id === o.master) || {}).name || '—';
  const svc = DATA.services.find(s => s.id === o.service) || {};
  return [
    'Здравствуйте! Хочу записаться в Beauty Space.',
    '',
    `Услуга: ${svc.title || o.service}`,
    `Мастер: ${masterName}`,
    `Дата: ${formatDateLong(o.date)} в ${o.time}`,
    `Имя: ${o.name}`,
    `Телефон: ${o.phone}`,
    o.comment ? `Комментарий: ${o.comment}` : '',
    '',
    `Номер заявки: ${o.id}`
  ].filter(Boolean).join('\n');
}

async function submitOrder(e) {
  e.preventDefault();
  const err = $('#formError');
  err.textContent = '';
  err.classList.remove('show');

  const name = $('#clientName').value.trim();
  const phone = $('#clientPhone').value.trim();
  const comment = $('#clientComment').value.trim();

  if (!current.service) return showError('Выберите услугу.');
  if (!current.date || !current.time) return showError('Выберите дату и время в календаре.');

  const dur = serviceDur(current.service);
  if (!isFree(current.date, current.master, toMin(current.time), dur)) {
    current.time = null;
    renderCalendar();
    renderSlots();
    gotoStep(3);
    return showError('Это время только что заняли. Выберите другое — календарь обновлён.');
  }

  if (name.length < 2) { $('#clientName').focus(); return showError('Напишите, как к вам обращаться.'); }
  if (!phoneIsComplete(phone)) { $('#clientPhone').focus(); return showError('Укажите телефон полностью — например, +7 (900) 123-45-67.'); }
  if (!$('#clientAgree').checked) return showError('Отметьте согласие на обработку персональных данных.');

  const masterId = current.master === 'any' ? firstFreeMaster() : current.master;
  const order = {
    id: 'BS-' + Date.now().toString(36).toUpperCase(),
    createdAt: new Date().toISOString(),
    service: current.service,
    master: masterId || current.master,
    date: current.date,
    time: current.time,
    name, phone, comment,
    status: 'new',
    delivered: false
  };

  const saveBtn = $('#orderForm button[type="submit"]');
  if (window.BSDB && BSDB.enabled) {
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Сохраняем...'; }
    const res = await BSDB.addOrder(order);
    if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Отправить заявку'; }
    if (!res.ok) {
      if (res.conflict) {
        current.time = null;
        await syncOrdersFromDB();
        renderCalendar(); renderSlots(); gotoStep(3);
        return showError('Это время только что заняли. Выберите другое — календарь обновлён.');
      }
      return showError('Не удалось сохранить запись в общую базу. Проверьте Supabase/RLS.');
    }
    await syncOrdersFromDB();
  } else {
    const list = getOrders();
    list.unshift(order);
    saveOrders(list);
  }

  rememberClient(order.name, order.phone);

  const s = DATA.settings;
  $('#doneVk').href = s.vk;
  $('#doneMax').href = s.max;
  $('#doneText').textContent = `${order.name}, записали на ${formatDateLong(order.date)} в ${order.time}. Номер заявки — ${order.id}. Заявка сохранена в общей базе.`;

  goToPanel('done');
  deliverToTelegram(order);
  copyOrderText(orderText(order));
}

/* Текст заявки — в буфер обмена: в ВКонтакте и Max текст заявки нельзя
   подставить в ссылку, поэтому клиенту остаётся только вставить его в чат. */
async function copyOrderText(txt) {
  let ok = false;
  try { await navigator.clipboard.writeText(txt); ok = true; }
  catch (e) {
    try {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ok = document.execCommand('copy');
      ta.remove();
    } catch (e2) { ok = false; }
  }

  const note = $('#doneDeliver');
  if (!ok || !note || note.classList.contains('pending')) return; // у бота свои сообщения
  note.textContent = 'Заявка сохранена. Текст заявки скопирован в буфер обмена — вставьте его в чат по кнопке выше.';
}

/* -------------------------------------------------------------------------
   Доставка заявки через Telegram-бота.
   Работает, только если в админке → «Контакты» заполнены токен и Chat ID.
   Если не заполнены — заявка просто остаётся сохранённой локально,
   ничего не ломается.
   ------------------------------------------------------------------------- */
const botEnabled = () => !!(DATA.settings.botToken && DATA.settings.botChatId);

async function botApi(method, payload) {
  const token = DATA.settings.botToken.trim();
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctl.signal
    });
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function deliverToTelegram(order) {
  const note = $('#doneDeliver');
  if (!botEnabled()) {
    note.className = 'deliver-note';
    note.textContent = 'Заявка сохранена. Подтвердите её в мессенджере по кнопке выше.';
    return;
  }

  note.className = 'deliver-note pending';
  note.textContent = 'Отправляем заявку в Telegram…';

  try {
    const svc = DATA.services.find(s => s.id === order.service) || {};
    const masterName = order.master === 'any'
      ? 'Любой свободный мастер'
      : ((DATA.masters.find(m => m.id === order.master) || {}).name || '—');

    const lines = [
      'Новая заявка с сайта Beauty Space',
      '',
      `Клиент: ${order.name}`,
      `Телефон: ${order.phone}`,
      `Услуга: ${svc.title || order.service}`,
      `Мастер: ${masterName}`,
      `Дата: ${formatDateLong(order.date)} в ${order.time}`
    ];
    if (order.comment) lines.push(`Комментарий: ${order.comment}`);
    lines.push('', `Номер заявки: ${order.id}`);

    const res = await botApi('sendMessage', {
      chat_id: DATA.settings.botChatId.trim(),
      text: lines.join('\n')
    });

    if (res && res.ok) {
      order.delivered = true;
      saveOrders(getOrders().map(o => (o.id === order.id ? order : o)));
      note.className = 'deliver-note ok';
      note.textContent = '✓ Заявка отправлена — мы уже получили её в Telegram.';
    } else {
      throw new Error((res && res.description) || 'Telegram не принял сообщение');
    }
  } catch (e) {
    note.className = 'deliver-note fail';
    note.textContent = 'Не удалось отправить заявку в Telegram: ' + (e.message || e.name) +
      '. Она сохранена — отправьте её в мессенджере по кнопке выше.';
  }
}

function showError(msg) {
  const err = $('#formError');
  err.textContent = msg;
  err.classList.add('show');
}

/* =========================================================================
   Навигация по шагам
   ========================================================================= */
function goToPanel(name) {
  $('#formError').classList.remove('show');
  $$('.step-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === name));
  const idx = ['1', '2', '3', '4'].indexOf(name);
  if (idx > -1) {
    $$('.stepper .step').forEach((b, i) => {
      b.classList.toggle('active', i === idx);
      b.classList.toggle('done', i < idx);
    });
    current.step = idx + 1;
  }
  $('#stepper').style.display = name === 'done' ? 'none' : '';
}

function gotoStep(n) {
  if (!current.service) return showError('Сначала выберите услугу.');
  if (n >= 3) {
    renderCalendar();
    renderSlots();
  }
  if (n === 4 && (!current.date || !current.time)) {
    return showError('Сначала выберите дату и время в календаре.');
  }
  goToPanel(String(n));
}

function onServiceChange() {
  const svcId = $('#bookingService').value;
  current.service = svcId;
  current.date = null; current.time = null;

  if (current.master !== 'any' && !mastersFor(svcId).some(m => m.id === current.master)) current.master = 'any';

  const dur = serviceDur(svcId);
  $('#durRow').innerHTML = `<span>Длительность: <b>${dur} мин</b></span><span>Цена: <b>${esc((DATA.services.find(s => s.id === svcId) || {}).price || '—')}</b></span>`;

  renderMasterPicker();
  renderCalendar();
  renderSlots();
}

/* =========================================================================
   Разметка для поисковиков (schema.org)
   Заполняется из настроек, чтобы поисковики видели актуальные часы и услуги.
   ========================================================================= */
const DAY_SCHEMA = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'];

function renderSeoData() {
  const s = DATA.settings;
  const node = $('#ldData');
  if (!node) return;

  const hours = DAY_SCHEMA
    .filter(k => s.days[k])
    .map(k => {
      const idx = DAY_SCHEMA.indexOf(k);
      return { '@type': 'OpeningHoursSpecification',
               dayOfWeek: `https://schema.org/${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][idx]}`,
               opens: s.openTime,
               closes: s.closeTime };
    });

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'BeautySalon',
    name: 'Beauty Space',
    description: s.aboutText.slice(0, 300),
    image: 'img/hero-manicure.jpg',
    url: location.href.split('#')[0],
    telephone: s.phone,
    priceRange: '$$',
    sameAs: [s.vk, s.max].filter(Boolean)
  };

  // адрес добавляем, только если он реальный, а не «сообщается при записи»
  if (s.address && !/сообщается|уточняется/i.test(s.address)) {
    ld.address = { '@type': 'PostalAddress', streetAddress: s.address };
  }
  if (hours.length) ld.openingHoursSpecification = hours;

  ld.hasOfferCatalog = {
    '@type': 'OfferCatalog',
    name: 'Услуги',
    itemListElement: DATA.services.map(sv => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Service', name: sv.title, description: sv.desc }
    }))
  };

  try { node.textContent = JSON.stringify(ld); } catch (e) { /* не критично */ }
}

/* =========================================================================
   Телефон и запоминание клиента
   ========================================================================= */
const CLIENT_KEY = 'beautySpaceClient';

/** Приводит ввод к виду +7 (XXX) XXX-XX-XX по мере набора */
function formatPhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('8')) d = '7' + d.slice(1);
  else if (!d.startsWith('7')) d = '7' + d;
  d = d.slice(0, 11);

  let out = '+7';
  if (d.length > 1) out += ' (' + d.slice(1, 4);
  if (d.length >= 4) out += ')';
  if (d.length > 4) out += ' ' + d.slice(4, 7);
  if (d.length > 7) out += '-' + d.slice(7, 9);
  if (d.length > 9) out += '-' + d.slice(9, 11);
  return out;
}

const phoneIsComplete = value => String(value || '').replace(/\D/g, '').length === 11;

function initPhoneField() {
  const input = $('#clientPhone');
  if (!input) return;

  input.addEventListener('input', e => {
    e.target.value = formatPhone(e.target.value);
    // курсор в конец — просто и предсказуемо при вводе слева направо
    e.target.setSelectionRange(e.target.value.length, e.target.value.length);
  });

  // если поле пустое, подставляем начало маски, чтобы было видно формат
  input.addEventListener('focus', () => { if (!input.value) input.value = '+7 ('; });
  // если клиент передумал и в поле осталась одна маска — убираем её при уходе
  input.addEventListener('blur', () => {
    if (input.value.replace(/\D/g, '').length <= 1) input.value = '';
  });

  // возвращаем то, что клиент вводил в прошлый раз
  restoreClient();
}

function rememberClient(name, phone) {
  try { localStorage.setItem(CLIENT_KEY, JSON.stringify({ name, phone })); } catch (e) {}
}

/** подставляет имя и телефон, введённые клиентом в прошлый раз */
function restoreClient() {
  try {
    const saved = JSON.parse(localStorage.getItem(CLIENT_KEY) || 'null');
    if (saved && saved.name) $('#clientName').value = saved.name;
    if (saved && saved.phone) $('#clientPhone').value = formatPhone(saved.phone);
  } catch (e) { /* сохранённых данных нет */ }
}

/* =========================================================================
   Модалки: удержание фокуса и возврат его на место
   ========================================================================= */
let lastFocused = null;

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

function trapFocus(e, modal) {
  if (e.key !== 'Tab') return;
  const items = $$(FOCUSABLE, modal).filter(el => el.offsetParent !== null);
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

const $$q = (sel, root) => Array.from((root || document).querySelectorAll(sel));

function openModal(modal, focusTarget) {
  lastFocused = document.activeElement;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  (focusTarget || $$q(FOCUSABLE, modal)[0] || modal).focus?.();
}

function closeModal(modal) {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  if (!$$('.modal.open').length) document.body.style.overflow = '';
  lastFocused?.focus?.();
}

/* =========================================================================
   Прочее
   ========================================================================= */
/* Появление блоков при прокрутке.
   Если IntersectionObserver недоступен или почему-то не срабатывает,
   через 1.5 с показываем всё сразу — лучше без анимации, чем пустая страница. */
const REVEAL_GUARD_MS = 1500;

function observeReveals() {
  const showAll = () => $$('.reveal:not(.visible)').forEach(el => el.classList.add('visible'));
  document.documentElement.classList.add('js-reveal');

  if (!('IntersectionObserver' in window)) return showAll();
  try {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    $$('.reveal:not(.visible)').forEach(el => io.observe(el));
  } catch (e) {
    return showAll();
  }

  setTimeout(() => {
    // ни один блок не проявился — значит наблюдатель не работает
    if (!$('.reveal.visible')) showAll();
  }, REVEAL_GUARD_MS);
}

/* событие error не всплывает — ловим в фазе захвата, чтобы подхватить
   и динамически созданные картинки тоже */
const BLANK_PX = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="1" height="1"%3E%3C/svg%3E';
function initImageFallback() {
  document.addEventListener('error', e => {
    const img = e.target;
    if (!img || img.tagName !== 'IMG' || img.dataset.fallback) return;
    img.dataset.fallback = '1';
    img.classList.add('img-fail');
    img.src = BLANK_PX;
  }, true);
}

function renderSlotsLeft() {
  const today = dateKey(new Date());
  const all = DATA.masters;
  if (!all.length) { $('#slotsLeft').textContent = '—'; return; }
  if (!isDayOpen(new Date())) { $('#slotsLeft').textContent = 'Сегодня выходной'; return; }

  const free = all.filter(m => {
    const dur = serviceDur((m.services || [])[0] || current.service);
    return candidateSlots(new Date(), dur).some(t => !isTaken(today, m.id, t, dur));
  }).length;

  $('#slotsLeft').textContent = `${free} из ${all.length} ${all.length === 1 ? 'мастера' : 'мастеров'} сегодня свободны`;
}

/* меню и его закрытие по клику вне — в site.js, чтобы не дублировать обработчики */

function initMobileCta() {
  const cta = $('.mobile-cta'), section = $('#booking');
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(([e]) => {
    cta.classList.toggle('hide', e.isIntersecting || e.boundingClientRect.top < 0);
  }, { rootMargin: '-70% 0px 0px 0px' });
  io.observe(section);
}

/* Скрытый вход в админку: 5 быстрых кликов (не реже чем раз в 2 секунды)
   по строке копирайта в футере. Ссылки «Админка» на странице больше нет,
   поэтому посетители её не видят. */
function initSecretAdmin() {
  const el = $('#footerCopy');
  if (!el) return;
  let clicks = 0;
  let last = 0;
  el.addEventListener('click', () => {
    const now = Date.now();
    if (now - last > 2000) clicks = 0;
    last = now;
    if (++clicks >= 5) { clicks = 0; location.href = 'admin.html'; }
  });
}

/* =========================================================================
   Старт
   ========================================================================= */
function init() {
  if (!DATA_OK) return fatal('Не найдены данные сайта: скрипт data.js не выполнился.');

  initImageFallback();
  renderSeoData();
  applySettings();
  renderServices();
  renderMasters();
  renderOffers();
  renderFilters();
  renderWorks();
  renderReviews();
  renderFaq();
  initReviewForm();
  initPhoneField();
  initMobileCta();
  initSecretAdmin();

  // форма записи
  $('#durRow').innerHTML = `<span>Длительность: <b>${serviceDur(current.service)} мин</b></span>`;
  onServiceChange();

  $('#bookingService').addEventListener('change', onServiceChange);
  $('#calPrev').addEventListener('click', () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); renderCalendar(); });
  $('#calNext').addEventListener('click', () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); renderCalendar(); });

  $$('.stepper .step').forEach(b => b.addEventListener('click', () => gotoStep(+b.dataset.step)));
  $$('[data-next]').forEach(b => b.addEventListener('click', () => gotoStep(+b.dataset.next)));
  $$('[data-prev]').forEach(b => b.addEventListener('click', () => gotoStep(+b.dataset.prev)));

  $('#orderForm').addEventListener('submit', submitOrder);
  $('#orderForm').addEventListener('input', e => { if (e.target.id === 'clientAgree') $('#formError').classList.remove('show'); });

  $('#doneAgain').addEventListener('click', () => {
    current.date = null; current.time = null;
    $('#orderForm').reset();
    $('#formError').classList.remove('show');
    // reset() стирает и имя с телефоном — возвращаем запомненные
    restoreClient();
    onServiceChange();
    goToPanel('1');
  });

  // модалки
  $('#closeLightbox').addEventListener('click', closeLightbox);
  $('#lightbox').addEventListener('click', e => { if (e.target.id === 'lightbox') closeLightbox(); });
  $('#closeMaster').addEventListener('click', closeMaster);
  $('#masterModal').addEventListener('click', e => { if (e.target.id === 'masterModal') closeMaster(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeLightbox(); closeMaster(); closeReviewModal(); return; }
    // не даём увести фокус за пределы открытой модалки
    $$('.modal.open').forEach(m => trapFocus(e, m));
  });

  // админка работает в соседней вкладке: опубликовал отзыв → сразу обновляем.
  // Обязательно заново берём новые .reveal в обсервер, иначе карточки
  // вставятся с opacity:0 и будут невидимыми.
  window.addEventListener('storage', e => {
    if (e.key === DATA_KEY) { DATA = loadData(); renderReviews(); observeReveals(); }
  });

  $('#year').textContent = new Date().getFullYear();
  renderSlotsLeft();
  observeReveals();
}

function closeLightbox() {
  closeModal($('#lightbox'));
}

async function syncSharedFromDB() {
  if (!window.BSDB || !BSDB.enabled) return;
  const [ordersRes, reviewsRes] = await Promise.all([BSDB.fetchOrders(), BSDB.fetchReviews()]);
  if (ordersRes.ok) {
    ORDERS_CACHE = ordersRes.data;
    try { localStorage.setItem(ORDERS_KEY, JSON.stringify(ORDERS_CACHE)); } catch (e) {}
  }
  if (reviewsRes.ok) {
    DATA.settings.reviewFlow = true;
    DATA.reviews = reviewsRes.data;
    saveData();
  }
  renderReviews();
  if (document.getElementById('timeSlots')) renderSlots();
  if (document.getElementById('orderSummary')) renderSummary();
}

document.addEventListener('DOMContentLoaded', async () => { init(); await syncSharedFromDB(); });
