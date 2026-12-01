/* =========================================================================
   Beauty Space — общий каркас страниц.
   Верхняя полоса (логотип, адрес, режим, телефон, VK/Max), акция, липкое
   меню с поиском, футер, cookie и общий просмотр фотографий.
   Подключается на ВСЕХ страницах, включая index.html.
   ========================================================================= */
(function () {
  'use strict';

  var DATA_KEY = 'beautySpaceData';
  var COOKIE_KEY = 'beautySpaceCookies';
  var IS_INDEX = document.body.dataset.page === 'index';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m];
    });
  }

  function getData() {
    var d = window.BS_DEFAULT_DATA || { settings: {}, services: [] };
    try {
      var saved = JSON.parse(localStorage.getItem(DATA_KEY) || 'null');
      if (!saved) return d;
      return {
        settings: Object.assign({}, d.settings, saved.settings || {}),
        services: Array.isArray(saved.services) ? saved.services : d.services,
        offers: Array.isArray(saved.offers) ? saved.offers : (d.offers || []),
        masters: Array.isArray(saved.masters) ? saved.masters : (d.masters || []),
        reviews: Array.isArray(saved.reviews) ? saved.reviews : []
      };
    } catch (e) { return d; }
  }

  var DATA = getData();
  var S = DATA.settings || {};
  var home = IS_INDEX ? '#home' : 'index.html';

  var ICON = {
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-5.6 7-12a7 7 0 1 0-14 0c0 6.4 7 12 7 12z"/><circle cx="12" cy="9" r="2.4"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h4l2 5-2.5 1.5a12 12 0 0 0 5 5L16 12l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 3-2z"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    vk: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="m9.489.004.729-.003h3.564l.73.003.914.01.433.007.418.011.403.014.388.016.374.021.36.025.345.03.333.033c1.74.196 2.933.616 3.833 1.516.9.9 1.32 2.092 1.516 3.833l.034.333.029.346.025.36.02.373.025.588.012.41.013.644.009.915.004.98-.001 3.313-.003.73-.01.914-.007.433-.011.418-.014.403-.016.388-.021.374-.025.36-.03.345-.033.333c-.196 1.74-.616 2.933-1.516 3.833-.9.9-2.092 1.32-3.833 1.516l-.333.034-.346.029-.36.025-.373.02-.588.025-.41.012-.644.013-.915.009-.98.004-3.313-.001-.73-.003-.914-.01-.433-.007-.418-.011-.403-.014-.388-.016-.374-.021-.36-.025-.345-.03-.333-.033c-1.74-.196-2.933-.616-3.833-1.516-.9-.9-1.32-2.092-1.516-3.833l-.034-.333-.029-.346-.025-.36-.02-.373-.025-.588-.012-.41-.013-.644-.009-.915-.004-.98.001-3.313.003-.73.01-.914.007-.433.011-.418.014-.403.016-.388.021-.374.025-.36.03-.345.033-.333c.196-1.74.616-2.933 1.516-3.833.9-.9 2.092-1.32 3.833-1.516l.333-.034.346-.029.36-.025.373-.02.588-.025.41-.012.644-.013.915-.009ZM6.79 7.3H4.05c.13 6.24 3.25 9.99 8.72 9.99h.31v-3.57c2.01.2 3.53 1.67 4.14 3.57h2.84c-.78-2.84-2.83-4.41-4.11-5.01 1.28-.74 3.08-2.54 3.51-4.98h-2.58c-.56 1.98-2.22 3.78-3.8 3.95V7.3H10.5v6.92c-1.6-.4-3.62-2.34-3.71-6.92Z"/></svg>',
    max: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M1.769 0A1.77 1.77 0 0 0 0 1.769V22.23A1.77 1.77 0 0 0 1.769 24H22.23A1.77 1.77 0 0 0 24 22.231V1.77A1.77 1.77 0 0 0 22.231 0zm12.485 3.28a4.301 4.301 0 0 1 4.3 4.302 4.301 4.301 0 0 1-1.993 3.63 6.085 6.085 0 0 1 1.054 3.422 6.085 6.085 0 0 1-6.085 6.085 6.085 6.085 0 0 1-6.085-6.085 6.085 6.085 0 0 1 4.66-5.916 4.301 4.301 0 0 1-.152-1.136 4.301 4.301 0 0 1 4.301-4.301zm0 1.849a2.453 2.453 0 0 0-2.453 2.453 2.453 2.453 0 0 0 2.453 2.453 2.453 2.453 0 0 0 2.453-2.453 2.453 2.453 0 0 0-2.453-2.453zm-2.724 5.268a4.237 4.237 0 0 0-4.237 4.237 4.237 4.237 0 0 0 4.237 4.237 4.237 4.237 0 0 0 4.237-4.237 4.237 4.237 0 0 0-4.237-4.237zm.032 2.54a1.781 1.781 0 1 1 0 3.562 1.781 1.781 0 0 1 0-3.562Z"/></svg>'
  };
  window.BS_ICONS = ICON;

  var NAV = [
    ['Услуги', 'services.html'],
    ['Акции', 'offers.html'],
    ['Цены', 'prices.html'],
    ['Мастера', 'masters.html'],
    ['О нас', 'about.html'],
    ['Вопрос-ответ', 'faq.html'],
    ['Отзывы', 'reviews.html'],
    ['Контакты', 'contacts.html']
  ];

  /* Логотип в верхней полосе: светлый круг на бургунди. */
  var BRAND =
    '<svg class="brand-mark" viewBox="0 0 120 120" aria-hidden="true">' +
      '<circle cx="60" cy="60" r="58" fill="#fff7f4"></circle>' +
      '<circle cx="60" cy="60" r="52" fill="none" stroke="#b86d80" stroke-width="1.6"></circle>' +
      '<path d="M60 14 C61 19 63.4 21.4 68 22.4 C63.4 23.4 61 25.8 60 30.8 C59 25.8 56.6 23.4 52 22.4 C56.6 21.4 59 19 60 14 Z" fill="#b86d80"></path>' +
      '<path d="M60 90.2 C61 95.2 63.4 97.6 68 98.6 C63.4 99.6 61 102 60 107 C59 102 56.6 99.6 52 98.6 C56.6 97.6 59 95.2 60 90.2 Z" fill="#b86d80"></path>' +
      '<text x="60" y="71" text-anchor="middle" font-family="\'Playfair Display\', Georgia, serif" font-size="38" font-weight="500" letter-spacing="1" fill="#6d2f40">BS</text>' +
    '</svg> <span><strong>BEAUTY</strong> <em>SPACE</em></span>';

  var FOOTER_BRAND = BRAND;

  function topbar() {
    var el = document.getElementById('siteTop');
    if (!el) return;
    var vk = S.vk || 'https://vk.com/';
    var max = S.max || 'https://max.ru/';
    var phoneDigits = String(S.phone || '').replace(/[^\d+]/g, '');
    var offer = (DATA.offers && DATA.offers[0]) || {};
    var promo = S.announcement || (offer.tag ? offer.title : '');

    el.innerHTML =
      '<div class="topbar"><div class="container topbar-in">' +
        '<a href="' + home + '" class="brand" aria-label="BS BEAUTY SPACE — на главную">' + BRAND + '</a>' +
        '<div class="topbar-info">' +
          '<a href="' + home + '#contacts">' + ICON.pin + '<span>' + esc(S.address || '') + '</span></a>' +
          '<a href="' + home + '#contacts">' + ICON.clock + '<span>' + esc(S.schedule || '') + '</span></a>' +
          '<a href="tel:' + phoneDigits + '">' + ICON.phone + '<span>' + esc(S.phone || '') + '</span></a>' +
        '</div>' +
        '<div class="topbar-social">' +
          '<a href="' + esc(vk) + '" target="_blank" rel="noopener" aria-label="ВКонтакте">' + ICON.vk + '</a>' +
          '<a href="' + esc(max) + '" target="_blank" rel="noopener" aria-label="Max">' + ICON.max + '</a>' +
        '</div>' +
      '</div></div>' +
      '<div class="announcement"><div class="container announcement-in">' +
        '<span class="announcement-badge">АКЦИЯ</span>' +
        '<span id="announcementText" role="status" aria-live="polite">' + esc(promo) + '</span>' +
        '<a href="offers.html">Все акции <span aria-hidden="true">→</span></a>' +
      '</div></div>';
  }

  function header() {
    var el = document.getElementById('siteHeader');
    if (!el) return;
    var links = NAV.map(function (n) {
      var active = location.pathname.split('/').pop() === n[1];
      return '<a href="' + n[1] + '"' + (active ? ' aria-current="page"' : '') + '>' + n[0] + '</a>';
    }).join('');
    var cta = IS_INDEX ? '#booking' : 'booking.html';

    el.innerHTML =
      '<button class="menu-btn" id="menuBtn" aria-label="Открыть меню" aria-expanded="false" aria-controls="nav"><span></span><span></span></button>' +
      '<nav class="nav" id="nav" aria-label="Основная навигация">' +
        '<span class="nav-links">' + links + '</span>' +
        '<form class="header-search" id="siteSearch" role="search" autocomplete="off">' +
          '<label class="visually-hidden" for="siteQuery">Поиск по сайту</label>' +
          '<input id="siteQuery" type="search" placeholder="Введите свой запрос" aria-label="Введите свой запрос" />' +
          '<button type="submit" aria-label="Найти">' + ICON.search + '</button>' +
          '<div class="search-results" id="searchResults" role="status" aria-live="polite" hidden></div>' +
        '</form>' +
        '<a class="nav-cta" href="' + cta + '">Записаться</a>' +
      '</nav>';

    initMobileMenu();
  }

  function initMobileMenu() {
    var btn = document.getElementById('menuBtn');
    var nav = document.getElementById('nav');
    if (!btn || !nav) return;
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && !nav.contains(e.target) && !btn.contains(e.target)) {
        nav.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  var LEGAL = [
    ['Политика конфиденциальности', 'docs.html#privacy'],
    ['Обработка персональных данных', 'docs.html#personal'],
    ['Квалификация и документы', 'docs.html#license']
  ];

  function footer() {
    var el = document.getElementById('siteFooter');
    if (!el) return;
    var legal = LEGAL.map(function (d) { return '<a href="' + d[1] + '">' + d[0] + '</a>'; }).join('');
    var vk = S.vk || 'https://vk.com/';
    var max = S.max || 'https://max.ru/';
    var phoneDigits = String(S.phone || '').replace(/[^\d+]/g, '');
    var svc = (window.BS_CATEGORIES || []).map(function (c) {
      return '<a href="services.html#' + c.id + '">' + esc(c.title) + '</a>';
    }).join('');

    el.innerHTML =
      '<footer><div class="container">' +
        '<div class="footer-grid">' +
          '<div class="footer-col footer-credit">' +
            '<a href="' + home + '" class="brand small">' + FOOTER_BRAND + '</a>' +
            '<p>Персональная beauty-студия в Находке. Запись по времени, спокойная атмосфера и внимание к деталям.</p>' +
            '<div class="footer-social">' +
              '<a href="' + esc(vk) + '" target="_blank" rel="noopener" aria-label="ВКонтакте">' + ICON.vk + '</a>' +
              '<a href="' + esc(max) + '" target="_blank" rel="noopener" aria-label="Max">' + ICON.max + '</a>' +
            '</div>' +
          '</div>' +
          '<div class="footer-col footer-contacts">' +
            '<p class="footer-head">Контакты</p>' +
            '<span>' + esc(S.address || '') + '</span>' +
            '<span>' + esc(S.schedule || '') + '</span>' +
            '<a href="tel:' + phoneDigits + '">' + esc(S.phone || '') + '</a>' +
            '<a href="' + esc(vk) + '" target="_blank" rel="noopener">ВКонтакте</a>' +
            '<a href="' + esc(max) + '" target="_blank" rel="noopener">Max</a>' +
          '</div>' +
          '<div class="footer-col">' +
            '<p class="footer-head">Документы</p>' + legal +
            '<a href="docs.html#cookies">Использование cookie</a>' +
          '</div>' +
          '<div class="footer-col">' +
            '<p class="footer-head">Меню</p>' +
            '<a href="offers.html">Акции</a><a href="prices.html">Цены</a>' +
            '<a href="masters.html">Мастера</a><a href="contacts.html">Контакты</a>' +
            '<a href="about.html">О нас</a><a href="faq.html">Вопрос-ответ</a>' +
            '<a href="reviews.html">Отзывы</a><a href="gift.html">Подарочный сертификат</a>' +
          '</div>' +
          '<div class="footer-col">' +
            '<p class="footer-head">Услуги</p>' +
            '<div class="footer-services">' + svc + '</div>' +
            '<a href="service.html?s=face-massage">Массаж лица</a>' +
            '<a href="service.html?s=japanese-massage">Японский массаж</a>' +
            '<a href="service.html?s=buccal-massage">Буккальный массаж</a>' +
            '<a href="service.html?s=cleanse">Чистка лица</a>' +
          '</div>' +
        '</div>' +
        '<div class="footer-bottom">' +
          '<span id="footerCopy" style="cursor:default">© <span id="year">' + new Date().getFullYear() + '</span> Beauty Space</span>' +
          '<span class="footer-docs">' + legal + '</span>' +
        '</div>' +
      '</div></footer>';
  }

  function mobileCta() {
    if (document.querySelector('.mobile-cta')) return;
    var a = document.createElement('a');
    a.className = 'mobile-cta';
    a.href = IS_INDEX ? '#booking' : 'booking.html';
    a.textContent = 'Записаться';
    document.body.appendChild(a);
  }

  function cookie() {
    var el = document.getElementById('cookieBar');
    if (!el) return;
    var accepted = false;
    try { accepted = localStorage.getItem(COOKIE_KEY) === '1'; } catch (e) {}
    if (accepted) { el.hidden = true; return; }

    el.hidden = false;
    el.className = 'cookie';
    el.innerHTML =
      '<p>Мы используем cookie для работы сайта и учёта посещений. Подробнее — в <a href="docs.html#cookies">политике конфиденциальности</a>.</p>' +
      '<span class="cookie-actions">' +
        '<button type="button" class="btn btn-primary" id="cookieAccept">Принять</button>' +
        '<a class="btn btn-ghost" href="docs.html#cookies">Подробнее</a>' +
      '</span>';
    document.body.classList.add('cookie-on');

    var btn = document.getElementById('cookieAccept');
    if (btn) btn.addEventListener('click', function () {
      try { localStorage.setItem(COOKIE_KEY, '1'); } catch (e) {}
      el.hidden = true;
      document.body.classList.remove('cookie-on');
    });
  }

  /* ---------- общий просмотр фотографий ----------
     Любая картинка с data-zoom (или обёртка с data-zoom) открывается
     на всех страницах. Захват фазы нужен, чтобы фото внутри карточки
     мастера/услуги не запускало переход по самой карточке. */
  function initPhotoLightbox() {
    var box = document.createElement('div');
    box.className = 'photo-lightbox';
    box.id = 'photoLightbox';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Просмотр фотографии');
    box.innerHTML =
      '<button type="button" id="photoLightboxClose" aria-label="Закрыть фотографию">×</button>' +
      '<figure><img alt=""><figcaption></figcaption></figure>';
    document.body.appendChild(box);

    var img = box.querySelector('img');
    var cap = box.querySelector('figcaption');
    var closeBtn = box.querySelector('button');

    window.BSOpenPhoto = function (src, title) {
      if (!src) return;
      img.src = src;
      img.alt = title || '';
      cap.textContent = title || '';
      box.hidden = false;
      document.body.classList.add('photo-open');
      closeBtn.focus();
    };

    function close() {
      box.hidden = true;
      img.removeAttribute('src');
      document.body.classList.remove('photo-open');
    }
    window.BSClosePhoto = close;

    box.addEventListener('click', function (e) {
      if (e.target === box || e.target === closeBtn) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !box.hidden) close();
    });
    document.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-zoom]') : null;
      if (!el) return;
      var picture = el.tagName === 'IMG' ? el : el.querySelector('img');
      var src = el.getAttribute('data-zoom') || (picture && (picture.currentSrc || picture.src)) || el.getAttribute('data-img') || '';
      if (!src) return;
      e.preventDefault();
      e.stopPropagation();
      window.BSOpenPhoto(src, el.getAttribute('data-title') || (picture && picture.alt) || '');
    }, true);
  }

  /* ---------- поиск ---------- */
  function searchIndex() {
    var items = [
      { title: 'Главная', desc: 'Beauty Space — beauty-студия в Находке', url: home },
      { title: 'Услуги', desc: 'Все направления и процедуры', url: 'services.html' },
      { title: 'Акции', desc: 'Пять текущих предложений', url: 'offers.html' },
      { title: 'Цены', desc: 'Стоимость процедур', url: 'prices.html' },
      { title: 'Мастера', desc: 'Команда Beauty Space', url: 'masters.html' },
      { title: 'О нас', desc: 'Студия, специалисты, подход', url: 'about.html' },
      { title: 'Вопрос-ответ', desc: 'Частые вопросы клиентов', url: 'faq.html' },
      { title: 'Отзывы', desc: 'Отзывы гостей студии', url: 'reviews.html' },
      { title: 'Контакты', desc: 'Адрес, режим работы, телефон', url: 'contacts.html' },
      { title: 'Подарочный сертификат', desc: 'Подарок для близких', url: 'gift.html' },
      { title: 'Онлайн-запись', desc: 'Имя, телефон, подтверждение администратора', url: 'booking.html' }
    ];

    (window.BS_CATEGORIES || []).forEach(function (c) {
      items.push({ title: c.title, desc: c.desc, url: 'services.html#' + c.id });
    });

    (DATA.masters || []).forEach(function (m) {
      items.push({ title: m.name, desc: (m.role || '') + ' — мастер Beauty Space', url: 'master.html?id=' + encodeURIComponent(m.id) });
    });

    (DATA.services || []).forEach(function (s) {
      items.push({ title: s.title, desc: (s.desc || '') + ' ' + (s.price || ''), url: 'service.html?s=' + encodeURIComponent(s.id) });
    });

    var details = window.BS_DETAILS || {};
    Object.keys(details).forEach(function (id) {
      /* у услуги уже есть карточка из DATA.services — второй раз не добавляем */
      if ((DATA.services || []).some(function (s) { return s.id === id; })) return;
      var d = details[id];
      items.push({ title: d.title || (details[id] && details[id].intro) || id, desc: d.intro || '', url: 'service.html?s=' + encodeURIComponent(id) });
    });

    (window.BS_DEFAULT_DATA && window.BS_DEFAULT_DATA.faq || []).forEach(function (f) {
      items.push({ title: f.q, desc: String(f.a || '').slice(0, 140), url: 'faq.html' });
    });

    /* категория и услуга с одинаковым названием давали два результата:
       оставляем более конкретную страницу услуги/мастера */
    var byTitle = {}, order = [];
    items.forEach(function (i) {
      var key = String(i.title || '').toLowerCase();
      var prev = byTitle[key];
      if (!prev) { byTitle[key] = i; order.push(key); return; }
      var specific = /^(service|master)\.html/.test(i.url);
      var prevSpecific = /^(service|master)\.html/.test(prev.url);
      if (specific && !prevSpecific) byTitle[key] = i;
    });
    return order.map(function (k) { return byTitle[k]; });
  }

  window.BS_SEARCH_INDEX = searchIndex;

  function initSearch() {
    var form = document.getElementById('siteSearch');
    var input = document.getElementById('siteQuery');
    var box = document.getElementById('searchResults');
    if (!form || !input || !box) return;
    var index = searchIndex();

    function render(q) {
      q = q.trim().toLowerCase();
      if (!q) { box.hidden = true; box.innerHTML = ''; return; }
      var found = index.filter(function (i) {
        return (i.title + ' ' + i.desc).toLowerCase().indexOf(q) > -1;
      }).slice(0, 8);

      box.innerHTML = found.length
        ? found.map(function (i) {
            return '<a href="' + esc(i.url) + '">' + esc(i.title) + '<small>' + esc(i.desc.slice(0, 80)) + '</small></a>';
          }).join('')
        : '<p class="search-empty">Ничего не найдено. Попробуйте «массаж», «чистка» или «цены».</p>';
      box.hidden = false;
    }

    input.addEventListener('input', function () { render(input.value); });
    input.addEventListener('focus', function () { if (input.value) render(input.value); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      location.href = 'search.html?q=' + encodeURIComponent(input.value.trim());
    });
    document.addEventListener('click', function (e) {
      if (!form.contains(e.target)) box.hidden = true;
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') box.hidden = true;
    });
  }

  /* ---------- доступность ----------
     Пропуск к содержимому, панель настроек зрения, высокий контраст,
     тёмная схема и увеличение текста. Настройки сохраняются в localStorage. */
  function initAccessibility() {
    var KEY = 'beautySpaceA11y';
    var state = { font: 0, theme: 'default', lines: false };
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved) {
        state.font = Math.max(0, Math.min(2, Number(saved.font) || 0));
        state.theme = ['default', 'contrast', 'dark'].indexOf(saved.theme) > -1 ? saved.theme : 'default';
        state.lines = !!saved.lines;
      }
    } catch (e) {}

    var main = document.querySelector('main');
    var mainId = 'mainContent';
    if (main) {
      if (!main.id) main.id = mainId;
      else mainId = main.id;
      main.setAttribute('tabindex', '-1');
      main.setAttribute('aria-label', 'Основное содержимое');
    }

    var skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = main ? '#' + mainId : '#siteHeader';
    skip.textContent = 'Перейти к содержимому';
    document.body.insertBefore(skip, document.body.firstChild);

    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'a11y-toggle';
    toggle.id = 'a11yToggle';
    toggle.setAttribute('aria-label', 'Настройки доступности (A+)');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', 'a11yPanel');
    toggle.textContent = 'A+';
    document.body.appendChild(toggle);

    var panel = document.createElement('div');
    panel.className = 'a11y-panel';
    panel.id = 'a11yPanel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Версия для людей с ограничениями возможностей');
    panel.innerHTML =
      '<button type="button" class="a11y-close" id="a11yClose" aria-label="Закрыть настройки">×</button>' +
      '<h2>Доступность</h2>' +
      '<p>Для незрячих: навигация клавишей Tab, все кнопки и поля подписаны. Для слабослышащих: вся информация дублируется текстом, связь — по телефону и в мессенджерах.</p>' +
      '<div class="a11y-row"><strong>Размер текста</strong>' +
        '<button type="button" id="a11yFontDown" aria-label="Уменьшить текст">A−</button>' +
        '<button type="button" id="a11yFontUp" aria-label="Увеличить текст">A+</button></div>' +
      '<div class="a11y-row"><strong>Контраст</strong>' +
        '<button type="button" id="a11yDefault" aria-pressed="true">Обычный</button>' +
        '<button type="button" id="a11yContrast" aria-pressed="false">Высокий</button>' +
        '<button type="button" id="a11yDark" aria-pressed="false">Тёмный</button></div>' +
      '<div class="a11y-row"><strong>Интервалы</strong>' +
        '<button type="button" id="a11yLines" aria-pressed="false">Увеличенные</button></div>' +
      '<div class="a11y-row"><strong>Готовый режим</strong>' +
        '<button type="button" id="a11yPreset" aria-pressed="false">Для слабовидящих</button>' +
        '<button type="button" id="a11yReset">Сбросить</button></div>' +
      '<p class="a11y-status" id="a11yStatus" role="status" aria-live="polite"></p>';
    document.body.appendChild(panel);

    var status = document.getElementById('a11yStatus');
    var themeNames = { default: 'обычный', contrast: 'высокий', dark: 'тёмный' };

    function press(id, on) {
      var b = document.getElementById(id);
      if (b) b.setAttribute('aria-pressed', String(on));
    }

    function apply(message) {
      var h = document.documentElement;
      h.classList.remove('a11y-font-1', 'a11y-font-2', 'a11y-contrast', 'a11y-dark', 'a11y-lines', 'a11y-on');
      if (state.font === 1) h.classList.add('a11y-font-1');
      if (state.font === 2) h.classList.add('a11y-font-2');
      if (state.theme === 'contrast') h.classList.add('a11y-contrast');
      if (state.theme === 'dark') h.classList.add('a11y-dark');
      if (state.lines) h.classList.add('a11y-lines');
      if (state.font > 0 || state.theme !== 'default' || state.lines) h.classList.add('a11y-on');

      press('a11yDefault', state.theme === 'default');
      press('a11yContrast', state.theme === 'contrast');
      press('a11yDark', state.theme === 'dark');
      press('a11yLines', state.lines);
      press('a11yPreset', state.font === 2 && state.theme === 'contrast' && state.lines);

      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
      if (status) status.textContent = message || ('Текст: ' + ['обычный', '+10%', '+22%'][state.font] + ', контраст: ' + themeNames[state.theme] + '.');
    }

    function setPanel(open) {
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      var close = document.getElementById('a11yClose');
      if (open && close) close.focus();
      else if (!open) toggle.focus();
    }

    toggle.addEventListener('click', function () { setPanel(panel.hidden); });
    var closeBtn = document.getElementById('a11yClose');
    if (closeBtn) closeBtn.addEventListener('click', function () { setPanel(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) setPanel(false);
    });
    document.addEventListener('click', function (e) {
      if (!panel.hidden && !panel.contains(e.target) && e.target !== toggle) setPanel(false);
    });

    var fontDown = document.getElementById('a11yFontDown');
    if (fontDown) fontDown.addEventListener('click', function () {
      state.font = Math.max(0, state.font - 1); apply('Размер текста уменьшен.');
    });
    var fontUp = document.getElementById('a11yFontUp');
    if (fontUp) fontUp.addEventListener('click', function () {
      state.font = Math.min(2, state.font + 1); apply('Размер текста увеличен.');
    });
    ['a11yDefault:default', 'a11yContrast:contrast', 'a11yDark:dark'].forEach(function (pair) {
      var parts = pair.split(':');
      var b = document.getElementById(parts[0]);
      if (b) b.addEventListener('click', function () { state.theme = parts[1]; apply('Контраст: ' + themeNames[state.theme] + '.'); });
    });
    var lines = document.getElementById('a11yLines');
    if (lines) lines.addEventListener('click', function () { state.lines = !state.lines; apply(state.lines ? 'Увеличенные интервалы включены.' : 'Обычные интервалы.'); });
    var preset = document.getElementById('a11yPreset');
    if (preset) preset.addEventListener('click', function () {
      var on = !(state.font === 2 && state.theme === 'contrast' && state.lines);
      state.font = on ? 2 : 0;
      state.theme = on ? 'contrast' : 'default';
      state.lines = on;
      apply(on ? 'Включена версия для слабовидящих.' : 'Обычная версия восстановлена.');
    });
    var reset = document.getElementById('a11yReset');
    if (reset) reset.addEventListener('click', function () {
      state = { font: 0, theme: 'default', lines: false };
      apply('Настройки доступности сброшены.');
    });

    apply('');
    var done = document.getElementById('doneText');
    if (done) done.setAttribute('role', 'status');

    /* динамические формы подписываются как статус для скринридеров */
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () {
        var nodes = document.querySelectorAll('.form-done:not([role])');
        Array.prototype.forEach.call(nodes, function (el) { el.setAttribute('role', 'status'); });
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }
  }

  /* ---------- старт ---------- */
  topbar();
  header();
  footer();
  mobileCta();
  cookie();
  initPhotoLightbox();
  initSearch();
  initAccessibility();
})();
