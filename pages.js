/* =========================================================================
   Beauty Space — страницы-разделы.
   Один файл рисует SERVICE, SERVICE DETAIL, OFFERS, PRICES, ABOUT, MASTERS,
   MASTER, FAQ, REVIEWS, BOOKING, CONTACTS, GIFT, SEARCH и DOCS
   по body.dataset.page.
   Каркас (topbar, шапка, футер, cookie) рисует site.js — он подключён раньше.
   ========================================================================= */
(function () {
  'use strict';

  var page = document.body.dataset.page || '';
  var root = document.getElementById('pageRoot');
  if (!root) return;

  var DATA_KEY = 'beautySpaceData';
  var ORDERS_KEY = 'beautySpaceOrders';
  var SERVICES = window.BS_SERVICES || {};
  var CATEGORIES = window.BS_CATEGORIES || [];
  var DETAILS = window.BS_DETAILS || {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function attr(s) { return esc(s); }

  function getData() {
    var d = window.BS_DEFAULT_DATA || { settings: {}, services: [], offers: [], masters: [], reviews: [], faq: [], aboutPoints: [] };
    try {
      var saved = JSON.parse(localStorage.getItem(DATA_KEY) || 'null');
      if (!saved) return d;
      return {
        settings: Object.assign({}, d.settings, saved.settings || {}),
        services: Array.isArray(saved.services) ? saved.services : d.services,
        offers: Array.isArray(saved.offers) ? saved.offers : (d.offers || []),
        masters: Array.isArray(saved.masters) ? saved.masters : (d.masters || []),
        reviews: Array.isArray(saved.reviews) ? saved.reviews : [],
        faq: Array.isArray(saved.faq) ? saved.faq : (d.faq || []),
        aboutPoints: Array.isArray(saved.aboutPoints) ? saved.aboutPoints : (d.aboutPoints || [])
      };
    } catch (e) { return d; }
  }

  var DATA = getData();
  var S = DATA.settings || {};
  var Masters = DATA.masters || [];
  var Services = DATA.services || [];

  var CAT_PHOTO = {
    manicure: 'img/hero-manicure.jpg',
    pedicure: 'img/work-red-nails.jpg',
    hair: 'img/work-soft-waves.jpg',
    brows: 'img/work-natural-brows.jpg',
    cosmetology: 'img/about-studio.jpg'
  };

  function svc(id) {
    return Services.find(function (s) { return s.id === id; }) || null;
  }
  function svcPhoto(id) {
    return CAT_PHOTO[(SERVICES[id] || {}).cat] || CAT_PHOTO.cosmetology;
  }
  function svcPrice(s) { return s && s.price ? s.price : 'уточняется'; }
  function svcDur(id) {
    return (S.durations && S.durations[id]) || (SERVICES[id] && SERVICES[id].dur) || 60;
  }
  function masterName(id) {
    var m = Masters.find(function (x) { return x.id === id; });
    return m ? m.name : 'Любой свободный мастер';
  }
  function param(name) {
    return new URLSearchParams(location.search).get(name) || '';
  }
  function bookingUrl(id) {
    return 'booking.html' + (id ? '?s=' + encodeURIComponent(id) : '');
  }

  function hero(title, lead, crumb, extra) {
    return '<section class="page-hero"><div class="container">' +
      '<div class="breadcrumbs"><a href="index.html">Главная</a> / ' + esc(crumb || title) + '</div>' +
      '<h1>' + esc(title) + '</h1>' +
      '<p>' + esc(lead || '') + '</p>' +
      (extra || '') +
      '</div></section>';
  }

  function ctaRow(id, label) {
    return '<div class="detail-actions">' +
      '<a class="btn btn-primary" href="' + bookingUrl(id) + '">' + esc(label || 'Записаться') + '</a>' +
      '<a class="btn btn-ghost" href="prices.html">Посмотреть цены</a>' +
      '</div>';
  }

  function serviceCard(s) {
    var photo = svcPhoto(s.id);
    return '<a class="info-card svc-card" href="service.html?s=' + encodeURIComponent(s.id) + '">' +
      '<img class="svc-card-img" src="' + attr(photo) + '" alt="' + attr(s.title) + '" loading="lazy" data-zoom="' + attr(photo) + '">' +
      '<span class="svc-card-body">' +
        '<span class="tag">' + svcDur(s.id) + ' мин</span>' +
        '<h3>' + esc(s.title) + '</h3>' +
        '<p>' + esc(s.desc || '') + '</p>' +
        '<span class="card-foot"><b>' + esc(svcPrice(s)) + '</b><span>Подробнее</span></span>' +
      '</span></a>';
  }

  /* ======================================================================
     УСЛУГИ — каталог направлений
     ====================================================================== */
  function renderServices() {
    var grid = CATEGORIES.map(function (c) {
      return '<article class="cat-card">' +
        '<img src="' + attr(c.img) + '" alt="' + attr(c.title) + '" loading="lazy" data-zoom="' + attr(c.img) + '">' +
        '<span>' + esc(c.title) + '<small>' + esc(c.desc) + '</small></span>' +
        '<a href="#' + attr(c.id) + '">Смотреть услуги</a>' +
        '</article>';
    }).join('');

    var groups = CATEGORIES.map(function (c) {
      var list = (c.items || []).map(svc).filter(Boolean).map(serviceCard).join('');
      if (!list) return '';
      return '<section class="page-section" id="' + attr(c.id) + '"><div class="container">' +
        '<h2>' + esc(c.title) + '</h2>' +
        '<p class="page-lead">' + esc(c.desc) + '</p>' +
        '<div class="card-grid">' + list + '</div>' +
        '</div></section>';
    }).join('');

    root.innerHTML = hero('Услуги', 'Косметология, ногти, массаж и чистка лица — выберите направление и удобную процедуру. Стоимость указана заранее, а время подтверждает администратор.',
      'Услуги', '<div class="detail-actions"><a class="btn btn-primary" href="' + bookingUrl() + '">Онлайн-запись</a><a class="btn btn-ghost" href="prices.html">Все цены</a></div>') +
      '<section class="page-section"><div class="container">' +
        '<h2>С чего начнём?</h2>' +
        '<p class="page-lead">Четыре направления, в которых мы работаем постоянно. Каждая процедура — с понятным описанием, противопоказаниями и заранее известной ценой.</p>' +
        '<div class="cat-grid">' + grid + '</div>' +
        '</div></section>' + groups;
  }

  /* ======================================================================
     УСЛУГА — детальная страница (?s=id)
     ====================================================================== */
  function renderService() {
    var id = param('s');
    var s = svc(id);
    var det = DETAILS[id];

    if (!s && !det) {
      root.innerHTML = hero('Услуга не найдена', 'Возможно, ссылка устарела. Вернитесь к списку услуг и выберите процедуру заново.', 'Услуги') +
        '<section class="page-section"><div class="container"><a class="btn btn-primary" href="services.html">Все услуги</a></div></section>';
      return;
    }

    var title = (s && s.title) || (det && det.title) || id;
    var price = s ? svcPrice(s) : 'уточняется';
    var d = det || {
      intro: (s && s.desc) || '',
      about: 'Процедура подбирается индивидуально: сначала специалист уточнит ваши пожелания и состояние кожи, затем выполнит работу в спокойном темпе. Никаких навязанных дополнений — только то, что действительно нужно.',
      steps: ['Короткая консультация и диагностика', 'Сама процедура', 'Рекомендации по уходу после визита'],
      contra: ['Индивидуальная непереносимость материалов', 'Обострение кожных заболеваний', 'Повреждения кожи в зоне процедуры'],
      masks: 'Завершающий уход подбирается по типу кожи.',
      photos: ['img/about-studio.jpg', 'img/hero-manicure.jpg', 'img/work-brushes.jpg'],
      specNote: 'Специалист и время подтверждаются администратором студии.'
    };

    var photos = (d.photos && d.photos.length ? d.photos : ['img/about-studio.jpg']);
    var mainPhoto = photos[0];
    var thumbs = photos.map(function (p, i) {
      return '<button type="button" data-photo="' + attr(p) + '"' + (i === 0 ? ' class="active"' : '') +
        ' aria-label="Фото ' + (i + 1) + '"><img src="' + attr(p) + '" alt="" loading="lazy"></button>';
    }).join('');

    var steps = (d.steps || []).map(function (t, i) {
      return '<li><b>' + (i + 1) + '.</b> ' + esc(t) + '</li>';
    }).join('');
    var contra = (d.contra || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');

    var specialists = Masters.filter(function (m) {
      return (m.services || []).indexOf(id) > -1;
    });
    var spec = specialists.length
      ? specialists.map(function (m) {
          return '<a href="master.html?id=' + attr(m.id) + '">' + esc(m.name) + ' <small>— ' + esc(m.role) + '</small></a>';
        }).join('')
      : '<span>Специалист подбирается при подтверждении записи</span>';

    var all = Services.slice();
    var idx = all.findIndex(function (x) { return x.id === id; });
    var prev = idx > 0 ? all[idx - 1] : all[all.length - 1];
    var next = idx > -1 && idx < all.length - 1 ? all[idx + 1] : all[0];

    root.innerHTML =
      '<div class="container"><div class="breadcrumbs" style="padding-top:22px"><a href="index.html">Главная</a> / <a href="services.html">Услуги</a> / ' + esc(title) + '</div></div>' +
      '<div class="container service-detail">' +
        '<div>' +
          '<div class="detail-photo"><img id="detailMain" src="' + attr(mainPhoto) + '" alt="' + attr(title) + '" data-zoom="' + attr(mainPhoto) + '" data-title="' + attr(title) + '"></div>' +
          '<div class="detail-photo-nav">' +
            '<button type="button" id="photoPrev" aria-label="Предыдущее фото">←</button>' +
            '<span id="photoCount">1 / ' + photos.length + '</span>' +
            '<button type="button" id="photoNext" aria-label="Следующее фото">→</button>' +
          '</div>' +
          '<div class="detail-thumbs">' + thumbs + '</div>' +
        '</div>' +
        '<div class="detail-body">' +
          '<p class="eyebrow"><span></span> УСЛУГА</p>' +
          '<h1>' + esc(title) + '</h1>' +
          '<p class="page-lead">' + esc(d.intro || '') + '</p>' +
          '<p class="detail-price">' + esc(price) + ', ' + svcDur(id) + ' мин</p>' +
          ctaRow(id) +
          '<div class="detail-section"><h2>О процедуре</h2><p>' + esc(d.about || '') + '</p></div>' +
          '<div class="detail-section"><h2>Как проходит</h2><ul>' + steps + '</ul></div>' +
          '<div class="detail-section"><h2>Маски и завершающий уход</h2><p>' + esc(d.masks || '') + '</p></div>' +
          '<div class="detail-section"><h2>Противопоказания</h2><ul>' + contra + '</ul></div>' +
          '<div class="detail-section"><h2>Специалисты</h2><div class="spec-list">' + spec + '</div>' +
            '<p style="margin-top:12px">' + esc(d.specNote || '') + '</p></div>' +
        '</div>' +
      '</div>' +
      '<div class="container"><nav class="detail-nav" aria-label="Другие услуги">' +
        (prev ? '<a href="service.html?s=' + encodeURIComponent(prev.id) + '">← ' + esc(prev.title) + '</a>' : '<span></span>') +
        (next ? '<a href="service.html?s=' + encodeURIComponent(next.id) + '">' + esc(next.title) + ' →</a>' : '') +
      '</nav></div>';

    initGallery(photos);
  }

  function initGallery(photos) {
    var main = document.getElementById('detailMain');
    var counter = document.getElementById('photoCount');
    if (!main || !photos.length) return;
    var current = 0;

    function show(i) {
      current = (i + photos.length) % photos.length;
      main.src = photos[current];
      main.setAttribute('data-zoom', photos[current]);
      if (counter) counter.textContent = (current + 1) + ' / ' + photos.length;
      Array.prototype.forEach.call(document.querySelectorAll('.detail-thumbs button'), function (b, k) {
        b.classList.toggle('active', k === current);
      });
    }
    Array.prototype.forEach.call(document.querySelectorAll('.detail-thumbs button'), function (b, i) {
      b.addEventListener('click', function () {
        show(i);
        if (window.BSOpenPhoto) window.BSOpenPhoto(photos[i], document.getElementById('detailMain') ? document.getElementById('detailMain').alt : '');
      });
    });
    var prev = document.getElementById('photoPrev');
    var next = document.getElementById('photoNext');
    if (prev) prev.addEventListener('click', function () { show(current - 1); });
    if (next) next.addEventListener('click', function () { show(current + 1); });
  }

  /* ======================================================================
     АКЦИИ — пять предложений
     ====================================================================== */
  function renderOffers() {
    var offers = DATA.offers || [];
    var renderWith = function (used) {
      var active = offers.filter(function (o) { return used.indexOf(o.title) === -1; });
      var cards = active.map(function (o) {
        return '<article class="offer-card">' +
          '<span class="tag">' + esc(o.tag || 'АКЦИЯ') + '</span>' +
          '<h2>' + esc(o.title) + '</h2>' +
          '<p>' + esc(o.text || '') + '</p>' +
          '<div class="offer-actions"><a class="btn btn-ghost" href="' + bookingUrl() + '">Записаться</a>' +
          '<button type="button" class="btn btn-primary js-use-offer" data-offer="' + esc(o.title) + '">Использовать акцию</button></div>' +
          '</article>';
      }).join('');
      root.innerHTML = hero('Акции', 'Предложения студии. Использованная вами акция скрывается только для вас.', 'Акции') +
        '<section class="page-section"><div class="container">' +
          '<h2>Сейчас действует</h2>' +
          '<p class="page-lead">Акции хранятся в общей базе. Нажатие «Использовать акцию» скрывает её только для этого браузера/клиента.</p>' +
          (cards ? '<div class="card-grid">' + cards + '</div>' : '<p class="page-lead">На этом устройстве вы уже отметили все акции как использованные.</p>') +
          '</div></section>';
      $all('.js-use-offer').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          var title = btn.getAttribute('data-offer') || '';
          btn.disabled = true;
          if (window.BSDB && BSDB.enabled) await BSDB.addOfferUse(title);
          else { try { var k='beautySpaceUsedOffers', v=JSON.parse(localStorage.getItem(k)||'[]'); if(v.indexOf(title)===-1){v.push(title); localStorage.setItem(k,JSON.stringify(v));} } catch(e){} }
          renderOffers();
        });
      });
    };

    if (window.BSDB && BSDB.enabled) {
      root.innerHTML = hero('Акции', 'Загружаем...', 'Акции') + '<section class="page-section"><div class="container"><p class="page-lead">Загрузка...</p></div></section>';
      BSDB.fetchOfferUses().then(function (res) { renderWith(res.ok ? res.data : []); });
      return;
    }
    var localUsed = [];
    try { localUsed = JSON.parse(localStorage.getItem('beautySpaceUsedOffers') || '[]'); if (!Array.isArray(localUsed)) localUsed = []; } catch (e) {}
    renderWith(localUsed);
  }

  /* ======================================================================
     ЦЕНЫ
     ====================================================================== */
  function renderPrices() {
    var CAT_NAME = {
      manicure: 'Маникюр', pedicure: 'Педикюр', hair: 'Волосы', brows: 'Брови и ресницы',
      cosmetology: 'Косметология и уход за лицом'
    };
    var groups = {};
    var order = [];
    Services.forEach(function (s) {
      var key = (SERVICES[s.id] || {}).cat || 'other';
      if (!groups[key]) { groups[key] = []; order.push(key); }
      groups[key].push(s);
    });

    var tables = order.map(function (key) {
      var rows = groups[key].map(function (s) {
        return '<div class="price-row"><strong>' + esc(s.title) + '</strong>' +
          '<small>' + svcDur(s.id) + ' мин</small>' +
          '<b>' + esc(svcPrice(s)) + '</b></div>';
      }).join('');
      return '<section class="price-table"><h3>' + esc(CAT_NAME[key] || 'Другие услуги') + '</h3>' + rows + '</section>';
    }).join('');

    root.innerHTML = hero('Цены', 'Полный прайс студии. Стоимость фиксированная: без доплат за материалы и без сюрпризов в кресле.', 'Цены') +
      '<section class="page-section"><div class="container">' +
        '<h2>Стоимость процедур</h2>' +
        '<p class="page-lead">Цены указаны за одну процедуру. Точную стоимость с учётом состояния кожи или длины волос специалист подтвердит на консультации — до начала работы, а не после.</p>' +
        tables +
        '<div class="detail-actions"><a class="btn btn-primary" href="' + bookingUrl() + '">Записаться</a>' +
        '<a class="btn btn-ghost" href="offers.html">Смотреть акции</a></div>' +
        '</div></section>';
  }

  /* ======================================================================
     О НАС
     ====================================================================== */
  function renderAbout() {
    var points = (DATA.aboutPoints || []).map(function (p) {
      return '<div class="adv"><strong>' + esc(p.t) + '</strong><span>' + esc(p.n || '') + '</span></div>';
    }).join('');

    var team = Masters.map(function (m) {
      return '<a class="master-card" href="master.html?id=' + attr(m.id) + '">' +
        '<div class="master-photo"><img src="' + attr(m.photo) + '" alt="' + attr(m.name) + '" loading="lazy" data-zoom="' + attr(m.photo) + '"></div>' +
        '<div class="master-info"><h3>' + esc(m.name) + '</h3>' +
        '<p class="master-role">' + esc(m.role) + '</p>' +
        '<p>' + esc(m.quote || '') + '</p>' +
        '<span class="card-foot"><b>' + esc(m.exp || 0) + ' лет опыта</b><span>О мастере</span></span>' +
        '</div></a>';
    }).join('');

    var values = [
      { t: 'Честная рекомендация', n: 'Если процедуре лучше подождать или выбрать более мягкий вариант, мастер скажет об этом до начала работы.' },
      { t: 'Понятный результат', n: 'До записи обсуждаем задачу, примерный результат, время в кресле и уход после процедуры.' },
      { t: 'Спокойная атмосфера', n: 'В студии нет спешки и потока «на время». Для нас важно, чтобы вы чувствовали себя комфортно.' },
      { t: 'Аккуратность в деталях', n: 'От обработки инструментов до финальной проверки покрытия — мелочи складываются в качество.' }
    ].map(function (v) {
      return '<div class="info-card"><span class="tag">ПОДХОД</span><h3>' + esc(v.t) + '</h3><p>' + esc(v.n) + '</p></div>';
    }).join('');

    var steps = [
      { t: 'Знакомство', n: 'Вы выбираете услугу или приходите на консультацию. Мы уточняем пожелания, привычный уход и ограничения по времени.' },
      { t: 'Подбор решения', n: 'Мастер предлагает вариант, который подходит именно вам: по состоянию волос/кожи/ногтей, образу жизни и бюджету.' },
      { t: 'Процедура', n: 'Работаем аккуратно, соблюдаем стерильность и объясняем этапы, если вам важно понимать процесс.' },
      { t: 'Рекомендации после', n: 'После визита вы получаете простые советы по уходу, чтобы результат радовал дольше.' }
    ].map(function (s, i) {
      return '<article class="offer-card"><span class="tag">ШАГ ' + (i + 1) + '</span><h2>' + esc(s.t) + '</h2><p>' + esc(s.n) + '</p></article>';
    }).join('');

    root.innerHTML = hero('О нас', 'Beauty Space — персональная beauty-студия в Находке, где важны не только красивая картинка, но и комфорт, безопасность и честный подход.', 'О нас',
      '<div class="detail-actions"><a class="btn btn-primary" href="' + bookingUrl() + '">Записаться</a><a class="btn btn-ghost" href="contacts.html">Как нас найти</a></div>') +

      '<section class="page-section"><div class="container">' +
        '<h2>Кто мы</h2>' +
        '<p class="page-lead">' + esc(S.aboutText || '') + '</p>' +
        '<p class="page-lead">Beauty Space — это небольшая студия, где клиент не «следующий по записи», а человек с конкретной задачей и ожиданиями. Мы создали пространство, в котором можно спокойно обсудить желаемый результат, получить профессиональную рекомендацию и не переживать за качество материалов или стерильность.</p>' +
        '<p class="page-lead">Мы работаем в Находке и принимаем по предварительной записи. В студии можно сделать маникюр, педикюр, стрижку, окрашивание, уход за бровями и ресницами, а также косметологические процедуры. Для каждого направления у нас есть отдельный мастер, поэтому вы получаете не универсальный «средний» сервис, а внимательную работу специалиста в своей области.</p>' +
        '<div class="adv-grid">' + points + '</div>' +
      '</div></section>' +

      '<section class="page-section"><div class="container">' +
        '<h2>Наша философия</h2>' +
        '<p class="page-lead">Мы верим, что хорошая beauty-услуга начинается не с процедуры, а с диалога. Мастер должен слышать клиента, объяснять свои решения и предлагать вариант, который будет удобен в реальной жизни — а не только хорошо выглядеть на фото в первый день.</p>' +
        '<div class="card-grid">' + values + '</div>' +
      '</div></section>' +

      '<section class="page-section"><div class="container">' +
        '<h2>Как проходит визит</h2>' +
        '<p class="page-lead">Мы стараемся сделать процесс понятным и спокойным — от первого сообщения до рекомендации по домашнему уходу.</p>' +
        '<div class="card-grid">' + steps + '</div>' +
      '</div></section>' +

      '<section class="page-section"><div class="container">' +
        '<h2>Что для нас важно в работе</h2>' +
        '<div class="faq-list">' +
          '<details class="faq-item"><summary>Стерильность и безопасность</summary><p>Инструменты проходят обработку по установленным правилам, одноразовые материалы используются там, где это необходимо. Мы не экономим на безопасности, потому что это основа доверия.</p></details>' +
          '<details class="faq-item"><summary>Материалы и косметика</summary><p>Подбираем проверенные составы и продукты под задачу клиента. Если у вас есть чувствительность, аллергия или предпочтения по уходу — сообщите об этом до процедуры, мы учтём это.</p></details>' +
          '<details class="faq-item"><summary>Время и запись</summary><p>Мы работаем по записи, чтобы мастер мог уделить вам достаточно внимания. Онлайн-запись показывает свободные окна, а администратор поможет, если нужен особый график или консультация.</p></details>' +
          '<details class="faq-item"><summary>Честная стоимость</summary><p>Цена зависит от выбранной услуги, сложности и расхода материалов. Перед началом мы проговариваем стоимость, чтобы у вас не было неприятных сюрпризов после процедуры.</p></details>' +
        '</div>' +
      '</div></section>' +

      '<section class="page-section"><div class="container">' +
        '<h2>Команда</h2>' +
        '<p class="page-lead">Каждый мастер ведёт свои направления и отвечает за качество в своей зоне. Вы можете выбрать специалиста при записи или доверить подбор администратору — мы подскажем, кто лучше подойдёт под вашу задачу.</p>' +
        '<div class="master-grid">' + team + '</div>' +
      '</div></section>' +

      '<section class="page-section"><div class="container">' +
        '<div class="contact-card">' +
          '<div><small>BEAUTY SPACE</small><h3>Приходите знакомиться</h3><p>Если сомневаетесь, с какой услуги начать, запишитесь на консультацию. Мы поможем подобрать процедуру, мастера и удобное время.</p></div>' +
          '<div class="contact-list">' +
            '<div class="contact-line"><div class="icon">' + I.pin + '</div><div><small>АДРЕС</small><strong>' + esc(S.address || 'Находка, ул. Пограничная 15') + '</strong></div></div>' +
            '<div class="contact-line"><div class="icon">' + I.clock + '</div><div><small>РЕЖИМ РАБОТЫ</small><strong>' + esc(S.hours || 'Пн—Вс, 10:00–20:00') + '</strong></div></div>' +
            '<div class="contact-line"><div class="icon">' + I.phone + '</div><div><small>ТЕЛЕФОН</small><strong><a href="tel:' + esc(tel(S.phone || '')) + '">' + esc(S.phone || '') + '</a></strong></div></div>' +
          '</div>' +
        '</div>' +
        '<div class="detail-actions" style="margin-top:22px"><a class="btn btn-primary" href="' + bookingUrl() + '">Записаться онлайн</a>' +
        '<a class="btn btn-ghost" href="services.html">Посмотреть услуги</a></div>' +
      '</div></section>';
  }

  /* ======================================================================
     МАСТЕРА — каталог и отдельная страница мастера
     ====================================================================== */
  function masterCard(m) {
    return '<a class="master-card" href="master.html?id=' + attr(m.id) + '">' +
      '<div class="master-photo"><img src="' + attr(m.photo) + '" alt="' + attr(m.name) + '" loading="lazy" data-zoom="' + attr(m.photo) + '">' +
        '<span class="master-rating">★ ' + esc(String(m.rating || '4,9').replace('.', ',')) + '</span></div>' +
      '<div class="master-info"><h3>' + esc(m.name) + '</h3>' +
        '<p class="master-role">' + esc(m.role) + '</p>' +
        '<div class="master-meta"><span>' + esc(m.exp || 0) + ' лет опыта, ' + esc(m.reviewsCount || 0) + ' отзывов</span></div>' +
        '<div class="master-tags">' + (m.tags || []).slice(0, 3).map(function (t) {
          return '<em>' + esc(t) + '</em>';
        }).join('') + '</div>' +
        '<span class="card-foot"><b>Подробнее о мастере</b><span>Открыть страницу</span></span>' +
      '</div></a>';
  }

  function renderMasters() {
    var cards = Masters.map(masterCard).join('');
    root.innerHTML = hero('Мастера', 'Познакомьтесь с командой Beauty Space: у каждого мастера своё направление, почерк и страница с работами. Фото можно открыть в полном размере.', 'Мастера',
      '<div class="detail-actions"><a class="btn btn-primary" href="' + bookingUrl() + '">Записаться</a><a class="btn btn-ghost" href="services.html">Все услуги</a></div>') +
      '<section class="page-section"><div class="container">' +
        '<h2>Команда студии</h2>' +
        '<p class="page-lead">' + Masters.length + ' специалистов. Выберите мастера на странице записи — или доверьте выбор администратору.</p>' +
        '<div class="master-grid">' + cards + '</div>' +
        '</div></section>';
  }

  function renderMaster() {
    var id = param('id');
    var m = Masters.find(function (x) { return x.id === id; });

    if (!m) {
      root.innerHTML = hero('Мастер не найден', 'Возможно, ссылка устарела. Вернитесь к списку мастеров и выберите специалиста заново.', 'Мастера') +
        '<section class="page-section"><div class="container"><a class="btn btn-primary" href="masters.html">Все мастера</a></div></section>';
      return;
    }

    var masterServices = (m.services || []).map(svc).filter(Boolean);
    var firstService = masterServices.length ? masterServices[0].id : '';
    var book = bookingUrl(firstService) + (firstService ? '&' : '?') + 'm=' + encodeURIComponent(m.id);

    var tags = (m.tags || []).map(function (t) { return '<em>' + esc(t) + '</em>'; }).join('');
    var serviceRows = masterServices.length
      ? masterServices.map(function (s) {
          return '<a class="price-row" href="service.html?s=' + attr(s.id) + '"><strong>' + esc(s.title) + '</strong>' +
            '<small>' + svcDur(s.id) + ' мин</small><b>' + esc(svcPrice(s)) + '</b></a>';
        }).join('')
      : '<p>Уточните перечень услуг у администратора при записи.</p>';

    var gallery = (m.gallery || []).map(function (g) {
      return '<figure data-zoom="' + attr(g.img) + '" data-title="' + attr(g.t) + '">' +
        '<img src="' + attr(g.img) + '" alt="' + attr(g.t) + '" loading="lazy">' +
        '<figcaption>' + esc(g.t) + '</figcaption></figure>';
    }).join('');

    var others = Masters.filter(function (x) { return x.id !== m.id; }).map(masterCard).join('');

    root.innerHTML =
      '<div class="container"><div class="breadcrumbs" style="padding-top:22px"><a href="index.html">Главная</a> / <a href="masters.html">Мастера</a> / ' + esc(m.name) + '</div></div>' +
      '<section class="page-section"><div class="container master-detail">' +
        '<div class="md-hero">' +
          '<div class="md-photo"><img src="' + attr(m.photo) + '" alt="' + attr(m.name) + '" data-zoom="' + attr(m.photo) + '" data-title="' + attr(m.name) + '"></div>' +
          '<div class="md-info">' +
            '<p class="eyebrow"><span></span> МАСТЕР BEAUTY SPACE</p>' +
            '<h1>' + esc(m.name) + '</h1>' +
            '<p class="md-role">' + esc(m.role) + '</p>' +
            '<div class="md-stats"><span>★ ' + esc(String(m.rating || '4,9').replace('.', ',')) + ' за ' + esc(m.reviewsCount || 0) + ' отзывов</span><span>' + esc(m.exp || 0) + ' лет опыта</span></div>' +
            '<blockquote>«' + esc(m.quote || '') + '»</blockquote>' +
            '<p class="page-lead">' + esc(m.bio || '') + '</p>' +
            '<div class="mm-tags">' + tags + '</div>' +
            '<div class="detail-actions"><a class="btn btn-primary" href="' + book + '">Записаться к мастеру</a>' +
              '<a class="btn btn-ghost" href="masters.html">Все мастера</a></div>' +
          '</div>' +
        '</div>' +
        '<div class="md-section"><h2>Услуги мастера</h2><div class="price-table">' + serviceRows + '</div></div>' +
        (gallery ? '<div class="md-section"><h2>Работы</h2><p class="page-lead">Нажмите на фотографию, чтобы открыть её полностью.</p><div class="mm-gallery">' + gallery + '</div></div>' : '') +
        '<div class="md-section"><h2>Другие мастера</h2><div class="master-grid">' + others + '</div></div>' +
      '</div></section>';
  }

  /* ======================================================================
     ВОПРОС-ОТВЕТ
     ====================================================================== */
  function renderFaq() {
    var items = (DATA.faq || []).map(function (f) {
      return '<details class="faq-item"><summary>' + esc(f.q) + '<i aria-hidden="true"></i></summary>' +
        '<div class="faq-a"><p>' + esc(f.a) + '</p></div></details>';
    }).join('');

    root.innerHTML = hero('Вопрос-ответ', 'Собрали то, о чём чаще всего спрашивают перед визитом. Если ответа нет — напишите нам, подскажем лично.', 'Вопрос-ответ') +
      '<section class="page-section"><div class="container faq-grid">' +
        '<div class="faq-intro"><h2>Частые<br>вопросы</h2><p>Запись, опоздания, подготовка к процедуре и уход после неё — коротко и по делу.</p>' +
          '<div class="detail-actions" style="margin-top:24px"><a class="btn btn-ghost" href="contacts.html">Задать вопрос</a></div></div>' +
        '<div class="faq-list">' + items + '</div>' +
        '</div></section>';
  }

  /* ======================================================================
     ОТЗЫВЫ
     ====================================================================== */
  function renderReviews() {
    var list = DATA.reviews || [];
    var cards = list.map(function (r) {
      return '<article class="review-list-item">' +
        '<div class="rv-head"><b>' + esc(r.name || 'Гость') + '</b>' +
          '<span>' + '★'.repeat(Math.max(1, Math.min(5, Math.round(+r.rating || 5)))) + '</span></div>' +
        '<p>' + esc(r.text) + '</p>' +
        '<small>' + esc(r.date || '') + (r.master && r.master !== 'any' ? ' — ' + esc(masterName(r.master)) : '') + '</small>' +
        '</article>';
    }).join('');

    var avg = list.length
      ? (list.reduce(function (a, r) { return a + (+r.rating || 5); }, 0) / list.length).toFixed(1).replace('.', ',')
      : '—';

    root.innerHTML = hero('Отзывы', 'Отзывы публикуются сразу: хорошие и средние оценки видны всем, а грубые комментарии отсекает автопроверка.', 'Отзывы') +
      '<section class="page-section"><div class="container">' +
        '<div class="review-summary"><strong>' + avg + '/5</strong><span>' + list.length + ' ' + (list.length === 1 ? 'отзыв' : 'отзывов') + '</span></div>' +
        '<h2>Что говорят гости</h2>' +
        (list.length ? '<div class="review-list">' + cards + '</div>'
          : '<div class="form-done">Отзывов пока нет — будьте первым. Расскажите о визите, и он появится здесь сразу после отправки.</div>') +
        '<div class="detail-actions" style="margin-top:26px"><a class="btn btn-primary" href="index.html#reviews">Оставить отзыв</a></div>' +
        '</div></section>';
  }

  /* ======================================================================
     ОНЛАЙН-ЗАПИСЬ (?s=id — услуга предзаполняется)
     ====================================================================== */
  function renderBooking() {
    var pre = param('s');
    var preMaster = param('m');
    var options = Services.map(function (s) {
      return '<option value="' + attr(s.id) + '"' + (s.id === pre ? ' selected' : '') + '>' + esc(s.title) + '</option>';
    }).join('');

    var masters = '<option value="any"' + (preMaster === 'any' ? ' selected' : '') + '>Любой свободный мастер</option>' + Masters.map(function (m) {
      return '<option value="' + attr(m.id) + '"' + (m.id === preMaster ? ' selected' : '') + '>' + esc(m.name) + ' — ' + esc(m.role) + '</option>';
    }).join('');

    root.innerHTML = hero('Онлайн-запись', 'Оставьте заявку — администратор студии свяжется с вами, подберёт свободное время и подтвердит визит.', 'Онлайн-запись') +
      '<section class="page-section"><div class="container booking-layout">' +
        '<div>' +
          '<h2>Запись на процедуру</h2>' +
          '<p class="page-lead">Форма короткая: имя, телефон и согласие на обработку персональных данных. Удобные дату и время можно указать ориентировочно — финальный выбор остаётся за администратором.</p>' +
          '<div class="adv" style="max-width:460px"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 7v6c0 5 3.4 7.6 8 8 4.6-.4 8-3 8-8V7z"/><path d="m9 12 2 2 4-4"/></svg>' +
            '<strong>Подтверждение администратором</strong><span>Администратор студии свяжется с вами после отправки заявки, чтобы уточнить время, специалиста и детали процедуры. Запись считается подтверждённой только после его ответа.</span></div>' +
        '</div>' +
        '<form class="simple-form" id="bookingPageForm" novalidate>' +
          '<div class="field"><label for="bkService">Услуга</label><select id="bkService" required>' + options + '</select></div>' +
          '<div class="field"><label for="bkMaster">Мастер</label><select id="bkMaster">' + masters + '</select></div>' +
          '<div class="field"><label for="bkName">Ваше имя</label><input id="bkName" maxlength="60" placeholder="Как к вам обращаться?" required></div>' +
          '<div class="field"><label for="bkPhone">Телефон</label><input id="bkPhone" type="tel" inputmode="tel" placeholder="+7 (914) 329-42-14" required></div>' +
          '<div class="field"><label for="bkDate">Удобная дата <small style="text-transform:none;letter-spacing:0">(необязательно)</small></label><input id="bkDate" type="date"></div>' +
          '<div class="field"><label for="bkTime">Удобное время <small style="text-transform:none;letter-spacing:0">(необязательно)</small></label><input id="bkTime" type="time"></div>' +
          '<div class="field"><label for="bkComment">Комментарий</label><textarea id="bkComment" rows="3" maxlength="500" placeholder="Пожелания, аллергии, референсы"></textarea></div>' +
          '<label class="check"><input type="checkbox" id="bkAgree" required>' +
            '<span>Согласен(на) на <a href="docs.html#personal">обработку персональных данных</a> и ознакомлен(а) с <a href="docs.html#privacy">политикой конфиденциальности</a>.</span></label>' +
          '<p class="form-error" id="bkError" role="alert"></p>' +
          '<button type="submit" class="btn btn-primary full">Отправить заявку</button>' +
          '<p class="form-note" style="margin:14px 0 0">Администратор студии свяжется с вами после получения заявки. Ответ приходит в мессенджер или по телефону — в зависимости от того, как удобнее.</p>' +
          '<div class="form-done" id="bkDone" hidden></div>' +
        '</form>' +
        '</div></section>';

    initBookingForm();
  }

  function initBookingForm() {
    var form = document.getElementById('bookingPageForm');
    if (!form) return;
    var err = document.getElementById('bkError');
    var done = document.getElementById('bkDone');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('bkName').value.trim();
      var phone = document.getElementById('bkPhone').value.trim();
      var agree = document.getElementById('bkAgree').checked;
      var digits = phone.replace(/\D/g, '');

      function fail(msg, focusId) {
        err.textContent = msg;
        err.classList.add('show');
        if (focusId) document.getElementById(focusId).focus();
      }
      err.classList.remove('show');
      if (name.length < 2) return fail('Напишите, как к вам обращаться.', 'bkName');
      if (digits.length < 10) return fail('Укажите телефон полностью — например, +7 (914) 329-42-14.', 'bkPhone');
      if (!agree) return fail('Отметьте согласие на обработку персональных данных.', 'bkAgree');

      var order = {
        id: 'BS-' + Date.now().toString(36).toUpperCase(),
        createdAt: new Date().toISOString(),
        service: document.getElementById('bkService').value,
        master: document.getElementById('bkMaster').value || 'any',
        date: document.getElementById('bkDate').value || '',
        time: document.getElementById('bkTime').value || '',
        name: name,
        phone: phone,
        comment: document.getElementById('bkComment').value.trim(),
        status: 'new',
        delivered: false,
        source: 'booking-page'
      };

      var list = [];
      try { list = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]'); } catch (x) {}
      if (!Array.isArray(list)) list = [];
      list.unshift(order);
      try { localStorage.setItem(ORDERS_KEY, JSON.stringify(list)); } catch (x) {}

      form.hidden = true;
      done.hidden = false;
      done.textContent = 'Заявка № ' + order.id + ' принята. Администратор студии свяжется с вами, чтобы подтвердить время и специалиста. Если ответа нет — позвоните нам: ' + (S.phone || '') + '.';
      done.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  /* ======================================================================
     КОНТАКТЫ
     ====================================================================== */
  function renderContacts() {
    var rows = [
      { k: 'Адрес', v: S.address || 'г. Находка, ул. Постышева, 54', sub: 'Частная beauty-студия, приём по записи' },
      { k: 'Режим работы', v: S.schedule || 'Ежедневно, 10:00–20:00', sub: 'Время уточняется при подтверждении записи' },
      { k: 'Телефон', v: S.phone || '+7 (914) 329-42-14', href: 'tel:' + String(S.phone || '').replace(/[^\d+]/g, ''), sub: 'Звонки и уточнение деталей' },
      { k: 'ВКонтакте', v: 'Сообщество Beauty Space', href: S.vk || 'https://vk.com/', sub: 'Ссылки и контакты', ico: (window.BS_ICONS || {}).vk || '' },
      { k: 'Max', v: 'Beauty Space в Max', href: S.max || 'https://max.ru/', sub: 'Связаться с администратором', ico: (window.BS_ICONS || {}).max || '' }
    ];
    var cards = rows.map(function (r) {
      var value = r.href ? '<a href="' + attr(r.href) + '" target="_blank" rel="noopener">' + esc(r.v) + '</a>' : esc(r.v);
      return '<article class="info-card"><span class="tag">' + (r.ico || '') + esc(r.k) + '</span><h3>' + value + '</h3><p>' + esc(r.sub) + '</p></article>';
    }).join('');

    var mapUrl = 'https://yandex.ru/maps/?text=' + encodeURIComponent(S.address || 'Находка, Постышева 54');
    root.innerHTML = hero('Контакты', S.contactIntro || 'Приём по предварительной записи в частной beauty-студии в Находке.', 'Контакты') +
      '<section class="page-section"><div class="container">' +
        '<h2>Как нас найти</h2>' +
        '<p class="page-lead">' + esc(S.address || '') + '. Заезжайте ко времени записи — кабинет будет свободен и подготовлен именно для вас.</p>' +
        '<div class="card-grid">' + cards + '</div>' +
        '<div class="detail-actions" style="margin-top:26px">' +
          '<a class="btn btn-primary" href="' + bookingUrl() + '">Записаться онлайн</a>' +
          '<a class="btn btn-ghost" href="' + attr(mapUrl) + '" target="_blank" rel="noopener">Построить маршрут</a>' +
        '</div>' +
        '</div></section>';
  }

  /* ======================================================================
     ПОДАРОЧНЫЙ СЕРТИФИКАТ
     ====================================================================== */
  function renderGift() {
    root.innerHTML = hero('Подарочный сертификат', 'Хороший подарок — это время, проведённое для себя. Сертификат подойдёт тем, кто давно хотел выбраться в студию.', 'Подарочный сертификат') +
      '<section class="page-section"><div class="container">' +
        '<h2>Подарите визит</h2>' +
        '<p class="page-lead">Номинал и процедуру можно обсудить с администратором: сертификат оформляется на конкретную услугу или на сумму. Срок действия и условия уточняются при покупке.</p>' +
        '<div class="card-grid">' +
          '<article class="info-card"><span class="tag">ВАРИАНТ 1</span><h3>На процедуру</h3><p>Выберите услугу из прайса — сертификат покроет её полностью.</p><a class="btn btn-ghost" href="prices.html">Выбрать услугу</a></article>' +
          '<article class="info-card"><span class="tag">ВАРИАНТ 2</span><h3>На сумму</h3><p>Одаряемый сам решит, на что потратить: маникюр, уход за лицом или массаж.</p><a class="btn btn-ghost" href="services.html">Посмотреть направление</a></article>' +
          '<article class="info-card"><span class="tag">ОФОРМЛЕНИЕ</span><h3>Через администратора</h3><p>Напишите нам в мессенджер — подскажем доступные номиналы и передадим сертификат.</p><a class="btn btn-ghost" href="contacts.html">Контакты</a></article>' +
        '</div></div></section>';
  }

  /* ======================================================================
     ПОИСК (?q=...)
     ====================================================================== */
  function renderSearch() {
    var q = param('q').trim();
    var index = (window.BS_SEARCH_INDEX || function () { return []; })();
    var found = q ? index.filter(function (i) {
      return (i.title + ' ' + i.desc).toLowerCase().indexOf(q.toLowerCase()) > -1;
    }) : [];

    function hi(text) {
      var safe = esc(text);
      if (!q) return safe;
      return safe.replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), function (m) {
        return '<mark>' + m + '</mark>';
      });
    }

    var list = found.length
      ? found.map(function (i) {
          return '<a href="' + attr(i.url) + '"><strong>' + hi(i.title) + '</strong><p>' + hi(i.desc) + '</p></a>';
        }).join('')
      : '<div class="form-done">' + (q ? 'По запросу «' + esc(q) + '» ничего не найдено. Попробуйте «массаж», «чистка лица», «цены» или «запись».'
          : 'Введите запрос в поле поиска в шапке — например, «массаж лица» или «подарочный сертификат».') + '</div>';

    root.innerHTML = hero('Поиск', q ? 'Результаты по запросу «' + q + '»' : 'Найдите услугу, цену или нужную страницу.', 'Поиск') +
      '<section class="page-section"><div class="container">' +
        '<h2>' + (q ? 'Найдено: ' + found.length : 'Что ищете?') + '</h2>' +
        '<form class="page-search" action="search.html" method="get">' +
          '<label class="visually-hidden" for="pageQuery">Поиск по сайту</label>' +
          '<input id="pageQuery" type="search" name="q" value="' + attr(q) + '" placeholder="Введите свой запрос">' +
          '<button type="submit" aria-label="Найти"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg></button>' +
        '</form>' +
        '<div class="search-list">' + list + '</div>' +
        '</div></section>';
  }

  /* ======================================================================
     ДОКУМЕНТЫ
     ====================================================================== */
  function renderDocs() {
    var phone = esc(S.phone || '+7 (914) 329-42-14');
    var address = esc(S.address || 'г. Находка, ул. Постышева, 54');
    var vk = esc(S.vk || 'https://vk.com/');
    var max = esc(S.max || 'https://max.ru/');

    root.innerHTML = hero('Документы', 'Политика конфиденциальности, обработка персональных данных, квалификация специалистов и использование cookie.', 'Документы') +
      '<section class="page-section"><div class="container">' +

        '<article class="doc" id="privacy"><h2>Политика конфиденциальности</h2>' +
          '<p>Beauty Space обрабатывает только те данные, которые вы сами оставили в форме записи или отзыва: имя, телефон, текст сообщения и выбранную услугу. Мы не передаём эти данные третьим лицам, кроме доставки заявки администратору студии через настроенный внутренний канал.</p>' +
          '<p>Данные используются исключительно для связи по вашей заявке, подтверждения записи и улучшения работы студии. Вы можете попросить удалить свои данные — напишите нам: ' + phone + ', ВКонтакте <a href="' + vk + '" target="_blank" rel="noopener">Beauty Space</a> или ' + '<a href="' + max + '" target="_blank" rel="noopener">Max</a>.</p></article>' +

        '<article class="doc" id="personal"><h2>Обработка персональных данных</h2>' +
          '<p>Отправляя форму онлайн-записи, вы соглашаетесь на обработку персональных данных: имени, номера телефона и дополнительной информации из комментария. Согласие действует до отзыва и прекращается после удаления данных.</p>' +
          '<ul><li>Цель обработки — связь с клиентом и подтверждение записи.</li>' +
          '<li>Оператор — Beauty Space, ' + address + '.</li>' +
          '<li>Доступ к данным есть только у администратора студии.</li>' +
          '<li>Отзыв согласия: позвоните по номеру ' + phone + ' или напишите администратору ВКонтакте / в Max.</li></ul></article>' +

        '<article class="doc" id="license"><h2>Квалификация и документы</h2>' +
          '<p>Процедуры, относящиеся к косметологии, выполняются специалистами с профильным образованием. Сведения о профильном образовании специалистов и подтверждающих документах предоставляются по запросу — уточните детали при записи по телефону ' + phone + '.</p>' +
          '<p>Если у вас есть вопросы о квалификации специалиста или документах, мы ответим до визита, а не в кабинете.</p></article>' +

        '<article class="doc" id="cookies"><h2>Использование cookie</h2>' +
          '<p>Сайт использует локальное хранилище браузера (cookie и localStorage), чтобы запомнить ваше согласие на использование cookie, ранее введённые имя и телефон, а также данные студии, которые меняются в админке. Мы не используем сторонние рекламные cookie и не передаём их третьим лицам.</p>' +
          '<p>Вы можете очистить данные в настройках браузера — сайт продолжит работать, но часть настроек (например, согласие на cookie) придётся подтвердить заново.</p></article>' +

        '</div></section>';
  }

  /* ======================================================================
     СТАРТ
     ====================================================================== */
  var pages = {
    services: renderServices,
    service: renderService,
    offers: renderOffers,
    prices: renderPrices,
    about: renderAbout,
    masters: renderMasters,
    master: renderMaster,
    faq: renderFaq,
    reviews: renderReviews,
    booking: renderBooking,
    contacts: renderContacts,
    gift: renderGift,
    search: renderSearch,
    docs: renderDocs
  };

  if (pages[page]) pages[page]();
  else root.innerHTML = hero('Страница не найдена', 'Возможно, страница переехала или адрес набран с ошибкой. Вот куда можно пойти дальше.', 'Ошибка 404') +
    '<section class="page-section"><div class="container"><div class="hero-actions">' +
      '<a class="btn btn-primary" href="index.html">На главную</a>' +
      '<a class="btn btn-ghost" href="services.html">Услуги</a>' +
      '<a class="btn btn-ghost" href="masters.html">Мастера</a>' +
      '<a class="btn btn-ghost" href="contacts.html">Контакты</a>' +
    '</div></div></section>';
})();
