/* =========================================================================
   Beauty Space — админка
   Данные сайта: localStorage['beautySpaceData']
   Заявки с формы: localStorage['beautySpaceOrders']
   ========================================================================= */

const EMPTY = { settings: {}, services: [], masters: [], offers: [], works: [], reviews: [], faq: [], aboutPoints: [] };

const DATA_OK = !!(window.BS_DEFAULT_DATA && window.BS_DEFAULT_DATA.settings &&
                   Array.isArray(window.BS_DEFAULT_DATA.services) && window.BS_DEFAULT_DATA.services.length);

const DEFAULT_DATA = DATA_OK ? window.BS_DEFAULT_DATA : EMPTY;
const SERVICES = window.BS_SERVICES || {};

/* data.js не выполнился — вместо пустой страницы объясняем, что делать */
function fatal() {
  document.body.innerHTML =
    `<div class="fatal">
       <h1>Админка не смогла загрузиться</h1>
       <p>Не найдены данные сайта: скрипт <code>data.js</code> не выполнился.</p>
       <p class="fatal-hint">Проверьте, что файл <code>data.js</code> лежит рядом с <code>admin.html</code>.</p>
     </div>`;
}
const DATA_KEY = 'beautySpaceData';
const ORDERS_KEY = 'beautySpaceOrders';

const DAY_KEYS = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'];
const DAY_NAMES = { mo: 'Пн', tu: 'Вт', we: 'Ср', th: 'Чт', fr: 'Пт', sa: 'Сб', su: 'Вс' };
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const DOW_SHORT = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const clone = o => JSON.parse(JSON.stringify(o));
const attr = s => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');

const toMin = s => { const p = String(s).split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); };
const fmtDate = key => {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${d} ${MONTHS_GEN[m - 1]}, ${DOW_SHORT[(dt.getDay() + 6) % 7]}`;
};
const fmtDateTime = iso => {
  const dt = new Date(iso);
  return dt.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
};

/* =========================================================================
   Хранилище
   ========================================================================= */
const listOr = (value, fallback) => Array.isArray(value) ? value : fallback;

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(DATA_KEY));
    if (!saved) return clone(DEFAULT_DATA);
    const d = clone(DEFAULT_DATA);
    return {
      ...d, ...saved,
      settings: { ...d.settings, ...(saved.settings || {}) },
      // пустой список в хранилище значим: админ мог удалить всё сознательно
      services: listOr(saved.services, d.services),
      masters:  listOr(saved.masters,  d.masters),
      offers:   listOr(saved.offers,   d.offers),
      works:    listOr(saved.works,    d.works),
      // данные без флага reviewFlow — старые демо-отзывы, одноразово сбрасываем
      reviews:  (saved.settings && saved.settings.reviewFlow) ? listOr(saved.reviews, d.reviews) : d.reviews,
      faq:      listOr(saved.faq,      d.faq),
      aboutPoints: listOr(saved.aboutPoints, d.aboutPoints)
    };
  } catch (e) { return clone(DEFAULT_DATA); }
}

let data = loadData();
let orders = (() => { try { return JSON.parse(localStorage.getItem(ORDERS_KEY)) || []; } catch (e) { return []; } })();
let orderFilter = 'all';
let orderPeriod = 'all';

/** оставляет только заявки, попадающие в выбранный период.
    «Последние N дней» — по дате создания заявки (когда её прислали),
    «Только предстоящие» — по дате визита */
function filterByPeriod(list) {
  if (orderPeriod === 'all') return list;
  if (orderPeriod === 'upcoming') {
    const today = startOfDay(new Date());
    return list.filter(o => parseKey(o.date) >= today);
  }

  const days = +orderPeriod;
  if (!days) return list;
  const from = new Date();
  from.setDate(from.getDate() - (days - 1));
  from.setHours(0, 0, 0, 0);
  return list.filter(o => {
    // заявки без даты создания (старые экспорты) не выпадаем
    if (!o.createdAt) return true;
    return new Date(o.createdAt) >= from;
  });
}

function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }

const toast = msg => { const t = $('#toast'); t.className = 'toast show'; t.textContent = msg; setTimeout(() => t.className = 'toast', 2000); };
const persist = () => { localStorage.setItem(DATA_KEY, JSON.stringify(data)); toast('Изменения сохранены'); };
const persistOrders = () => { localStorage.setItem(ORDERS_KEY, JSON.stringify(orders)); renderOrders(); renderAgenda(); };

const serviceName  = id => (data.services.find(s => s.id === id) || {}).title || id || '—';
const masterName   = id => id === 'any' ? 'Любой свободный мастер' : (data.masters.find(m => m.id === id) || {}).name || '—';

/** длительность услуги: сначала настройка из localStorage, потом значение по умолчанию */
const serviceDur = id => {
  const d = (data.settings.durations || {})[id];
  return d != null ? d : ((SERVICES[id] || {}).dur || 60);
};

/* =========================================================================
   РАСПИСАНИЕ — кто приходит в ближайшие дни
   ========================================================================= */
const AGENDA_DAYS = 21;
const pad2 = n => String(n).padStart(2, '0');

function dateLabel(key) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = parseKey(key);
  const diff = Math.round((d - today) / 86400000);
  if (diff === 0) return 'Сегодня';
  if (diff === 1) return 'Завтра';
  if (diff === 2) return 'Послезавтра';
  return fmtDate(key);
}

function renderAgenda() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const limit = new Date(today); limit.setDate(limit.getDate() + AGENDA_DAYS);

  const upcoming = orders
    .filter(o => o.status !== 'cancelled' && o.status !== 'done')
    .filter(o => { const d = parseKey(o.date); return d >= today && d <= limit; });

  const byDate = {};
  upcoming.forEach(o => (byDate[o.date] = byDate[o.date] || []).push(o));
  const dates = Object.keys(byDate).sort();

  // сводка
  const week = dates.filter(k => parseKey(k) <= new Date(today.getTime() + 7 * 86400000));
  const weekCount = week.reduce((n, k) => n + byDate[k].length, 0);
  const todayCount = (byDate[dateKeyOf(today)] || []).length;
  $('#agendaSummary').innerHTML =
    `<b>${todayCount}</b> сегодня, <b>${weekCount}</b> за 7 дней`;

  if (!dates.length) {
    $('#agendaList').innerHTML = `<p class="empty">В ближайшие ${AGENDA_DAYS} дней записей нет. Они появятся здесь, как только клиенты отправят форму.</p>`;
    return;
  }

  $('#agendaList').innerHTML = dates.map(key => {
    const list = byDate[key].slice().sort((a, b) => a.time.localeCompare(b.time));
    return `<div class="agenda-day">
      <div class="agenda-date">
        <b>${esc(dateLabel(key))}</b>
        <small>${esc(key)}</small>
      </div>
      <div class="agenda-items">
        ${list.map(o => `
          <div class="agenda-item${o.status === 'confirmed' ? ' confirmed' : ''}">
            <span class="agenda-time">${esc(o.time)}</span>
            <span class="agenda-what">
              <b>${esc(o.name)}</b>
              <small>${esc(serviceName(o.service))}, ${esc(masterName(o.master))}</small>
            </span>
            <a class="agenda-phone" href="tel:${attr(String(o.phone).replace(/[^\d+]/g, ''))}">${esc(o.phone)}</a>
          </div>`).join('')}
      </div>
    </div>`;
  }).join('');
}

const parseKey = key => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const dateKeyOf = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/* =========================================================================
   ЗАЯВКИ
   ========================================================================= */
const STATUS_LABEL = { new: 'Новая', confirmed: 'Подтверждена', done: 'Выполнена', cancelled: 'Отменена' };

/** подсветка активного чипа — вызывается в начале renderOrders,
    чтобы она работала и при пустом списке (там ранний return) */
function updateOrderChips() {
  $$('#orders .filters .chip').forEach(c => c.classList.toggle('active', c.dataset.status === orderFilter));
}

function renderOrders() {
  // сначала подсветка: при пустом списке функция выйдет раньше и подсветка потерялась бы
  updateOrderChips();
  const list = filterByPeriod(orders.filter(o => orderFilter === 'all' || o.status === orderFilter));
  const badge = $('#ordersBadge');
  const newCount = orders.filter(o => o.status === 'new').length;
  badge.hidden = newCount === 0;
  badge.textContent = newCount;

  if (!list.length) {
    $('#ordersList').innerHTML = `<p class="empty">${orders.length ? 'В этом статусе заявок нет.' : 'Заявок пока нет. Они появятся здесь, когда кто-то отправит форму на сайте.'}</p>`;
    return;
  }

  $('#ordersList').innerHTML = list.map(o => `
    <article class="order st-${esc(o.status)}">
      <div class="order-main">
        <div class="order-top">
          <span class="order-id">${esc(o.id)}</span>
          <span class="order-badge">${esc(STATUS_LABEL[o.status] || o.status)}</span>
          ${o.delivered ? '<span class="order-sent" title="Отправлена внутренним ботом">Доставлена</span>' : ''}
          <span class="order-when">${esc(fmtDateTime(o.createdAt))}</span>
        </div>
        <div class="order-grid">
          <div><small>Клиент</small><strong>${esc(o.name)}</strong><a href="tel:${attr(String(o.phone).replace(/[^\d+]/g, ''))}">${esc(o.phone)}</a></div>
          <div><small>Услуга</small><strong>${esc(serviceName(o.service))}</strong><span>${serviceDur(o.service)} мин</span></div>
          <div><small>Мастер</small><select data-edit="master" data-id="${attr(o.id)}">
            ${['any', ...data.masters.map(m => m.id)].map(id =>
              `<option value="${attr(id)}"${o.master === id ? ' selected' : ''}>${esc(masterName(id))}</option>`).join('')}
          </select></div>
          <div><small>Дата и время</small><input type="date" data-edit="date" data-id="${attr(o.id)}" value="${attr(o.date)}">
            <input type="time" data-edit="time" data-id="${attr(o.id)}" value="${attr(o.time)}"></div>
        </div>
        ${o.comment ? `<p class="order-comment">${esc(o.comment)}</p>` : ''}
      </div>
      <div class="order-actions">
        <select data-order-status="${attr(o.id)}">
          ${Object.entries(STATUS_LABEL).map(([k, v]) => `<option value="${k}"${o.status === k ? ' selected' : ''}>${v}</option>`).join('')}
        </select>
        <button class="btn-small" data-vk="${attr(o.id)}">ВКонтакте <i aria-hidden="true"></i></button>
        <button class="btn-small" data-max="${attr(o.id)}">Max <i aria-hidden="true"></i></button>
        <button class="btn-small delete" data-del="${attr(o.id)}">Удалить</button>
      </div>
    </article>`).join('');

  $$('#ordersList [data-order-status]').forEach(sel => sel.addEventListener('change', e => {
    const o = orders.find(x => x.id === e.target.dataset.orderStatus);
    if (o) { o.status = e.target.value; persistOrders(); toast('Статус заявки обновлён'); }
  }));

  $$('#ordersList [data-edit]').forEach(el => el.addEventListener('change', () => {
    const o = orders.find(x => x.id === el.dataset.id);
    if (!o) return;
    const field = el.dataset.edit;
    const value = el.value;

    if (field === 'time' && !/^\d{2}:\d{2}$/.test(value)) return toast('Не удалось разобрать время');
    if (field === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(value)) return toast('Не удалось разобрать дату');

    o[field] = value;
    persistOrders();
    toast('Заявка перенесена — календарь на сайте обновлён');
  }));

  $$('#ordersList [data-del]').forEach(b => b.addEventListener('click', () => {
    if (!confirm('Удалить заявку безвозвратно?')) return;
    orders = orders.filter(x => x.id !== b.dataset.del);
    persistOrders();
    toast('Заявка удалена');
  }));

  $$('#ordersList [data-vk], #ordersList [data-max]').forEach(b => b.addEventListener('click', async () => {
    const o = orders.find(x => x.id === (b.dataset.vk || b.dataset.max));
    if (!o) return;
    const msg = orderMessage(o);
    const s = data.settings;
    // ВКонтакте и Max не принимают готовый текст в ссылке — открываем чат
    // и копируем заявку, чтобы администратору осталось только вставить её.
    window.open(b.dataset.vk ? s.vk : s.max, '_blank', 'noopener');
    let copied = false;
    try { await navigator.clipboard.writeText(msg); copied = true; }
    catch (e) {
      try {
        const ta = document.createElement('textarea');
        ta.value = msg;
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        ta.remove();
      } catch (e2) { copied = false; }
    }
    toast(copied ? 'Текст заявки скопирован — вставьте его в чат' : 'Не удалось скопировать текст заявки');
  }));
}

function orderMessage(o) {
  return [
    'Заявка с сайта Beauty Space', '',
    `Клиент: ${o.name}`,
    `Телефон: ${o.phone}`,
    `Услуга: ${serviceName(o.service)}`,
    `Мастер: ${masterName(o.master)}`,
    `Дата: ${fmtDate(o.date)} в ${o.time}`,
    o.comment ? `Комментарий: ${o.comment}` : '',
    `Номер заявки: ${o.id}`
  ].filter(Boolean).join('\n');
}

/* =========================================================================
   Резервная копия
   Всё лежит в localStorage одного браузера. Очистка кэша стирает это
   без предупреждения, поэтому нужен способ выгрузить и вернуть данные.
   ========================================================================= */
function downloadBlob(content, filename, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function backup() {
  const payload = {
    app: 'beauty-space',
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
    orders
  };
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  downloadBlob(JSON.stringify(payload, null, 2), `beauty-space-backup-${stamp}.json`, 'application/json');
  toast('Копия скачена');
}

function restore(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let parsed;
    try {
      parsed = JSON.parse(String(reader.result));
    } catch (e) {
      return toast('Файл повреждён: это не JSON');
    }
    if (!parsed || parsed.app !== 'beauty-space' || !parsed.data) {
      return toast('Это не копия Beauty Space');
    }
    const orderBackup = Array.isArray(parsed.orders) ? parsed.orders : [];
    const nOrders = orderBackup.length;
    if (!confirm(`Заменить текущие данные копией?\nВ копии заявок: ${nOrders}.`)) return;

    data = loadFrom(parsed.data);
    orders = orderBackup;
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    renderAll();
    toast('Копия загружена');
  };
  reader.onerror = () => toast('Не удалось прочитать файл');
  reader.readAsText(file);
}

/** та же нормализация, что в loadData, но для произвольного объекта */
function loadFrom(saved) {
  const d = clone(DEFAULT_DATA);
  return {
    ...d, ...saved,
    settings: { ...d.settings, ...(saved.settings || {}) },
    services: listOr(saved.services, d.services),
    masters:  listOr(saved.masters,  d.masters),
    offers:   listOr(saved.offers,   d.offers),
    works:    listOr(saved.works,    d.works),
    // копия без флага reviewFlow — старые вшитые отзывы, не переносим
    reviews:  (saved.settings && saved.settings.reviewFlow) ? listOr(saved.reviews, d.reviews) : d.reviews,
    faq:      listOr(saved.faq,      d.faq),
    aboutPoints: listOr(saved.aboutPoints, d.aboutPoints)
  };
}

function exportOrders() {
  if (!orders.length) return toast('Нет заявок для выгрузки');
  const head = ['Номер', 'Создана', 'Статус', 'Клиент', 'Телефон', 'Услуга', 'Мастер', 'Дата', 'Время', 'Комментарий'];
  const rows = orders.map(o => [
    o.id, fmtDateTime(o.createdAt), STATUS_LABEL[o.status] || o.status,
    o.name, o.phone, serviceName(o.service), masterName(o.master), o.date, o.time, o.comment || ''
  ]);
  const csv = '﻿' + [head, ...rows]
    .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\r\n');

  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `beauty-space-zayavki-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast('Файл скачан');
}

function initOrders() {
  $('#orderPeriod').addEventListener('change', e => {
    orderPeriod = e.target.value;
    renderOrders();
  });
  $$('#orders .filters .chip').forEach(c => c.addEventListener('click', () => {
    orderFilter = c.dataset.status;
    renderOrders();
  }));
  $('#exportOrders').addEventListener('click', exportOrders);
  $('#backupBtn').addEventListener('click', backup);
  $('#restoreBtn').addEventListener('click', () => $('#restoreFile').click());
  $('#restoreFile').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (f) restore(f);
    e.target.value = '';
  });
}

/* =========================================================================
   ПОЛЯ И КАРТОЧКИ
   ========================================================================= */
function field(label, value, key, full) {
  return `<div class="field ${full ? 'full' : ''}"><label for="fld-${attr(key)}">${esc(label)}</label><input id="fld-${attr(key)}" data-key="${attr(key)}" value="${attr(value)}"></div>`;
}

function textareaField(label, value, key, full) {
  return `<div class="field ${full ? 'full' : ''}"><label for="fld-${attr(key)}">${esc(label)}</label><textarea id="fld-${attr(key)}" data-key="${attr(key)}">${esc(value)}</textarea></div>`;
}

/* ---- telegram-бот ---- */
function renderBot() {
  const s = data.settings;
  $('#botForm').innerHTML = [
    `<div class="field"><label>Токен бота</label><input data-botsetting="botToken" value="${attr(s.botToken || '')}" placeholder="7123456789:AAH..." autocomplete="off" spellcheck="false"></div>`,
    `<div class="field"><label>Chat ID</label><input data-botsetting="botChatId" value="${attr(s.botChatId || '')}" placeholder="123456789" autocomplete="off" spellcheck="false"></div>`
  ].join('');

  bindOnce($('#botForm'), 'input', e => {
    if (e.target.dataset.botsetting) data.settings[e.target.dataset.botsetting] = e.target.value.trim();
  });

  $('#testBot').onclick = testBot;
}

/* печать расписания на лист — удобно повесить у кабинета */
function initPrint() {
  $('#printAgenda').onclick = () => window.print();
}

/* Контейнер переживает перерисовку, поэтому слушатель цепляем ровно один раз.
   Иначе после каждого renderAll() их становится всё больше. */
function bindOnce(el, type, handler) {
  if (!el || el.dataset.bound) return;
  el.dataset.bound = '1';
  el.addEventListener(type, handler);
}

async function testBot() {
  const token = (data.settings.botToken || '').trim();
  const chatId = (data.settings.botChatId || '').trim();

  if (!token) return toast('Сначала вставьте токен бота');
  if (!chatId) return toast('Сначала вставьте Chat ID');

  const btn = $('#testBot');
  btn.disabled = true;
  btn.textContent = 'Проверяем…';

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: 'Beauty Space: бот настроен, тестовое сообщение. Заявки с сайта будут приходить сюда.'
      })
    });
    const json = await res.json();
    if (json && json.ok) {
      persist();
      toast('Бот работает — сообщение пришло');
    } else {
      toast('Ошибка: ' + ((json && json.description) || 'Telegram не принял запрос'));
    }
  } catch (e) {
    toast('Не удалось связаться с Telegram: ' + (e.message || e.name));
  } finally {
    btn.disabled = false;
    btn.textContent = 'Проверить бота';
  }
}

/* ---- контакты ---- */
function renderSettings() {
  const s = data.settings;
  $('#settingsForm').innerHTML = [
    field('ВКонтакте (ссылка)', s.vk, 'vk'),
    field('Max (ссылка)', s.max, 'max'),
    field('Телефон', s.phone, 'phone'),
    field('Адрес', s.address, 'address'),
    field('График (текстом)', s.schedule, 'schedule'),
    field('Строка сверху сайта', s.announcement, 'announcement', true),
    textareaField('О Beauty Space', s.aboutText, 'aboutText', true),
    textareaField('Подпись в блоке контактов', s.contactIntro || '', 'contactIntro', true)
  ].join('');
  bindOnce($('#settingsForm'), 'input', e => {
    if (e.target.dataset.key) data.settings[e.target.dataset.key] = e.target.value;
  });
}

/* ---- расписание ---- */
function renderSchedule() {
  const s = data.settings;
  const days = s.days || {};
  $('#scheduleForm').innerHTML = `
    <div class="field full">
      <label>Рабочие дни</label>
      <div class="day-picker">
        ${DAY_KEYS.map(k => `<label class="day"><input type="checkbox" data-day="${k}" ${days[k] ? 'checked' : ''}><span>${DAY_NAMES[k]}</span></label>`).join('')}
      </div>
    </div>
    ${field('Открытие', s.openTime, 'openTime')}
    ${field('Закрытие', s.closeTime, 'closeTime')}
    <div class="field">
      <label for="fld-slotStep">Шаг времени (минут)</label>
      <select id="fld-slotStep" data-key="slotStep">
        ${[15, 30, 60].map(v => `<option value="${v}"${+s.slotStep === v ? ' selected' : ''}>${v} мин</option>`).join('')}
      </select>
    </div>
    ${field('Запись открыта на сколько дней вперёд', s.maxAdvanceDays, 'maxAdvanceDays')}
    <div class="field full">
      <label>Длительность услуг (минуты) — влияет на шаг календаря</label>
      <div class="dur-list">
        ${data.services.map(sv => `
          <label class="dur-row">
            <span>${esc(sv.title)}</span>
            <input type="number" min="15" step="15" data-dur="${attr(sv.id)}" value="${serviceDur(sv.id)}">
          </label>`).join('')}
      </div>
    </div>`;

  bindOnce($('#scheduleForm'), 'input', e => {
    const t = e.target;
    if (t.dataset.key) {
      // числовые настройки нельзя хранить строками: слот-шаг из селекта
      // ("30") ломал арифметику позиций в календаре на сайте
      if (t.dataset.key === 'maxAdvanceDays') data.settings.maxAdvanceDays = +t.value || 60;
      else if (t.dataset.key === 'slotStep') data.settings.slotStep = +t.value || 30;
      else data.settings[t.dataset.key] = t.value;
    }
    if (t.dataset.day) {
      data.settings.days[t.dataset.day] = t.checked ? 1 : 0;
    }
    if (t.dataset.dur) {
      if (!data.settings.durations) data.settings.durations = {};
      data.settings.durations[t.dataset.dur] = +t.value || 60;
    }
    validateSchedule();
  });
}

function validateSchedule() {
  const s = data.settings;
  const ok = toMin(s.closeTime) - toMin(s.openTime) >= 60;
  const hint = $('#scheduleHint');
  if (hint) hint.textContent = ok ? '' : 'Закрытие должно быть минимум на час позже открытия.';
}

function renderAboutPoints() {
  const box = $('#pointsForm');
  if (!box) return;
  box.innerHTML = data.aboutPoints.map((p, i) => `
    <div class="point-row">
      <input data-point-t="${i}" value="${attr(p.t)}" placeholder="Текст пункта">
      <button class="btn-small delete" data-del-point="${i}" aria-label="Удалить пункт">✕</button>
    </div>`).join('') || '<p class="empty">Пунктов пока нет.</p>';

  // слушатель вешаем один раз: контейнер переживает перерисовку
  bindOnce(box, 'input', e => {
    if (e.target.dataset.pointT != null) data.aboutPoints[+e.target.dataset.pointT].t = e.target.value;
  });

  $$('#pointsForm [data-del-point]').forEach(b => b.addEventListener('click', () => {
    data.aboutPoints.splice(+b.dataset.delPoint, 1);
    persist(); renderAboutPoints();
  }));
}

/* ---- мастера ---- */
function renderMasters() {
  $('#masterAdmin').innerHTML = data.masters.map((m, i) => `
    <div class="card">
      <div class="card-head">
        <span class="card-title">${esc(m.name || 'Новый мастер')}</span>
        <div class="actions">
          <button class="btn-small" data-save-master="${i}">Сохранить</button>
          <button class="btn-small delete" data-del-item="masters:${i}">Удалить</button>
        </div>
      </div>
      <div class="row two">
        <input data-m="${i}" data-f="name" value="${attr(m.name)}" placeholder="Имя">
        <input data-m="${i}" data-f="role" value="${attr(m.role)}" placeholder="Должность">
      </div>
      <div class="row three">
        <input data-m="${i}" data-f="photo" value="${attr(m.photo)}" placeholder="Ссылка на фото">
        <input data-m="${i}" data-f="exp" type="number" min="0" value="${attr(m.exp)}" placeholder="Лет опыта">
        <input data-m="${i}" data-f="rating" type="number" min="0" max="5" step="0.1" value="${attr(m.rating)}" placeholder="Рейтинг">
      </div>
      <textarea data-m="${i}" data-f="bio" placeholder="Био мастера">${esc(m.bio || '')}</textarea>
      <div class="row two">
        <input data-m="${i}" data-f="quote" value="${attr(m.quote)}" placeholder="Цитата">
        <input data-m="${i}" data-f="tags" value="${attr((m.tags || []).join(', '))}" placeholder="Навыки через запятую">
      </div>
      <div class="field">
        <label>Какие услуги выполняет мастер</label>
        <div class="svc-picker">
          ${data.services.map(sv => `
            <label class="chip-check">
              <input type="checkbox" data-ms="${i}" data-sv="${attr(sv.id)}" ${(m.services || []).includes(sv.id) ? 'checked' : ''}>
              <span>${esc(sv.title)}</span>
            </label>`).join('')}
        </div>
      </div>
      <div class="field">
        <label for="m-gallery-${i}">Работы мастера — по одной ссылке на строку (ссылка | подпись)</label>
        <textarea id="m-gallery-${i}" data-m="${i}" data-f="gallery">${esc((m.gallery || []).map(g => `${g.img} | ${g.t}`).join('\n'))}</textarea>
      </div>
    </div>`).join('');

  $$('#masterAdmin [data-save-master]').forEach(b => b.addEventListener('click', () => saveMaster(+b.dataset.saveMaster)));

  // контейнер переживает перерисовки — слушатель должен навешиваться один раз,
  // иначе после каждого renderMasters() клик по «Удалить» срабатывает всё больше раз
  bindOnce($('#masterAdmin'), 'click', e => {
    const btn = e.target.closest('[data-del-item]');
    if (!btn) return;
    const [key, idx] = btn.dataset.delItem.split(':');
    if (!confirm('Удалить запись?')) return;
    data[key].splice(+idx, 1);
    persist();
    renderMasters();
  });
}

function saveMaster(i) {
  const m = data.masters[i];
  $$(`#masterAdmin [data-m="${i}"]`).forEach(el => {
    const f = el.dataset.f;
    if (f === 'exp' || f === 'rating') m[f] = +el.value || 0;
    else if (f === 'tags') m.tags = el.value.split(',').map(s => s.trim()).filter(Boolean);
    else if (f === 'gallery') m.gallery = el.value.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const [img, t] = l.split('|');
      return { img: (img || '').trim(), t: (t || 'Работа').trim() };
    });
    else m[f] = el.value;
  });
  m.services = $$(`#masterAdmin [data-ms="${i}"]:checked`).map(el => el.dataset.sv);
  if (!m.id) m.id = 'm' + Date.now().toString(36);
  persist();
  renderMasters();
}

/* ---- услуги ---- */
function renderServices() {
  $('#serviceCards').innerHTML = data.services.map((s, i) => `
    <div class="card">
      <div class="card-head">
        <span class="card-title">${esc(s.title || 'Новая услуга')}</span>
        <div class="actions">
          <button class="btn-small" data-save-service="${i}">Сохранить</button>
          <button class="btn-small delete" data-del-item="services:${i}">Удалить</button>
        </div>
      </div>
      <div class="row three">
        <input data-s="${i}" data-f="id" value="${attr(s.id)}" placeholder="ID (латиницей)">
        <input data-s="${i}" data-f="title" value="${attr(s.title)}" placeholder="Название">
        <input data-s="${i}" data-f="price" value="${attr(s.price)}" placeholder="Цена">
      </div>
      <div class="row two">
        <input data-s="${i}" data-f="icon" value="${attr(s.icon)}" placeholder="Иконка">
        <input data-s="${i}" data-f="dur" type="number" min="15" step="15" value="${serviceDur(s.id)}" placeholder="Длительность, мин">
      </div>
      <textarea data-s="${i}" data-f="desc" placeholder="Краткое описание">${esc(s.desc || '')}</textarea>
    </div>`).join('');

  $$('#serviceCards [data-save-service]').forEach(b => b.addEventListener('click', () => saveService(+b.dataset.saveService)));

  bindOnce($('#serviceCards'), 'click', e => {
    const btn = e.target.closest('[data-del-item]');
    if (!btn) return;
    const [key, idx] = btn.dataset.delItem.split(':');
    if (!confirm('Удалить запись?')) return;
    data[key].splice(+idx, 1);
    persist();
    renderAll();
  });
}

function saveService(i) {
  const s = data.services[i];
  const oldId = s.id;
  $$(`#serviceCards [data-s="${i}"]`).forEach(el => {
    const f = el.dataset.f;
    if (f === 'dur') {
      if (!data.settings.durations) data.settings.durations = {};
      data.settings.durations[oldId] = +el.value || 60;
    } else s[f] = el.value;
  });
  // если ID услуги изменился — переносим длительность на новый ID
  if (s.id !== oldId) {
    data.settings.durations[s.id] = data.settings.durations[oldId] ?? serviceDur(s.id);
    delete data.settings.durations[oldId];
    data.masters.forEach(m => {
      if (m.services) m.services = m.services.map(x => (x === oldId ? s.id : x));
    });
    orders.forEach(o => { if (o.service === oldId) o.service = s.id; });
    persistOrders();
  }
  persist();
  renderAll();
}

/* ---- акции ---- */
function renderOffers() {
  $('#offerCards').innerHTML = data.offers.map((o, i) => `
    <div class="card">
      <div class="card-head">
        <span class="card-title">${esc(o.title || 'Новая акция')}</span>
        <div class="actions">
          <button class="btn-small" data-save-offer="${i}">Сохранить</button>
          <button class="btn-small delete" data-del-item="offers:${i}">Удалить</button>
        </div>
      </div>
      <div class="row two">
        <input data-o="${i}" data-f="title" value="${attr(o.title)}" placeholder="Заголовок">
        <input data-o="${i}" data-f="tag" value="${attr(o.tag)}" placeholder="Метка">
      </div>
      <textarea data-o="${i}" data-f="text" placeholder="Описание">${esc(o.text || '')}</textarea>
    </div>`).join('');

  $$('#offerCards [data-save-offer]').forEach(b => b.addEventListener('click', () => {
    const o = data.offers[+b.dataset.saveOffer];
    $$(`#offerCards [data-o="${b.dataset.saveOffer}"]`).forEach(el => o[el.dataset.f] = el.value);
    persist(); renderOffers();
  }));

  bindOnce($('#offerCards'), 'click', e => {
    const btn = e.target.closest('[data-del-item]');
    if (!btn) return;
    const [key, idx] = btn.dataset.delItem.split(':');
    if (!confirm('Удалить запись?')) return;
    data[key].splice(+idx, 1);
    persist(); renderAll();
  });
}

/* ---- галерея ---- */
const CATS = { manicure: 'Маникюр', pedicure: 'Педикюр', hair: 'Волосы', brows: 'Брови и ресницы' };

function renderWorks() {
  $('#workCards').innerHTML = data.works.map((w, i) => `
    <div class="card work-row">
      <img src="${attr(w.img)}" alt="">
      <div>
        <div class="card-head">
          <span class="card-title">${esc(w.title || 'Работа')}</span>
          <div class="actions">
            <button class="btn-small" data-save-work="${i}">Сохранить</button>
            <button class="btn-small delete" data-del-item="works:${i}">Удалить</button>
          </div>
        </div>
        <div class="row two">
          <input data-w="${i}" data-f="title" value="${attr(w.title)}" placeholder="Название">
          <select data-w="${i}" data-f="cat" aria-label="Категория работы">
            ${Object.entries(CATS).map(([k, v]) => `<option value="${k}"${w.cat === k ? ' selected' : ''}>${v}</option>`).join('')}
          </select>
        </div>
        <input class="full-input" data-w="${i}" data-f="img" value="${attr(w.img)}" placeholder="Ссылка на изображение">
      </div>
    </div>`).join('');

  $$('#workCards [data-save-work]').forEach(b => b.addEventListener('click', () => {
    const w = data.works[+b.dataset.saveWork];
    $$(`#workCards [data-w="${b.dataset.saveWork}"]`).forEach(el => w[el.dataset.f] = el.value);
    persist(); renderWorks();
  }));

  bindOnce($('#workCards'), 'click', e => {
    const btn = e.target.closest('[data-del-item]');
    if (!btn) return;
    const [key, idx] = btn.dataset.delItem.split(':');
    if (!confirm('Удалить работу?')) return;
    data[key].splice(+idx, 1);
    persist(); renderAll();
  });
}

/* ---- отзывы ---- */
function renderReviews() {
  $('#reviewCards').innerHTML = data.reviews.map((r, i) => `
    <div class="card">
      <div class="card-head">
        <span class="card-title">${esc(r.name || 'Новый отзыв')}</span>
        <div class="actions">
          <button class="btn-small" data-save-review="${i}">Сохранить</button>
          <button class="btn-small delete" data-del-item="reviews:${i}">Удалить</button>
        </div>
      </div>
      <input data-r="${i}" data-f="name" value="${attr(r.name)}" placeholder="Имя клиента">
      <textarea data-r="${i}" data-f="text" placeholder="Текст отзыва">${esc(r.text || '')}</textarea>
      <select data-r="${i}" data-f="rating" title="Оценка">
        ${[5, 4, 3, 2, 1].map(v => `<option value="${v}"${Math.round(+r.rating || 5) === v ? ' selected' : ''}>★ ${v} из 5</option>`).join('')}
      </select>
    </div>`).join('') || '<p class="empty">Опубликованных отзывов нет — добавьте вручную или одобрите отзыв из очереди выше.</p>';

  $$('#reviewCards [data-save-review]').forEach(b => b.addEventListener('click', () => {
    const r = data.reviews[+b.dataset.saveReview];
    $$(`#reviewCards [data-r="${b.dataset.saveReview}"]`).forEach(el =>
      r[el.dataset.f] = el.dataset.f === 'rating' ? (+el.value || 5) : el.value);
    persist(); renderReviews();
  }));

  bindOnce($('#reviewCards'), 'click', e => {
    const btn = e.target.closest('[data-del-item]');
    if (!btn) return;
    const [key, idx] = btn.dataset.delItem.split(':');
    if (!confirm('Удалить отзыв?')) return;
    data[key].splice(+idx, 1);
    persist(); renderAll();
  });
}

/* ---- модерация отзывов из формы на сайте ---- */
/* Очередь в отдельном ключе: site/app.js пишет туда формы посетителей,
   здесь очередь показывается, публикуется или отклоняется. */
const REVIEWS_KEY = 'beautySpaceReviews';

const getReviewQueue = () => {
  try { const q = JSON.parse(localStorage.getItem(REVIEWS_KEY)); return Array.isArray(q) ? q : []; }
  catch (e) { return []; }
};
const saveReviewQueue = list => { try { localStorage.setItem(REVIEWS_KEY, JSON.stringify(list)); } catch (e) {} };

/** карточка отзыва из очереди: isRejected — вариант для списка отклонённых */
function reviewQueueCard(r, isRejected) {
  const when = fmtDateTime(r.createdAt);
  const stars = '★'.repeat(Math.max(1, Math.min(5, Math.round(+r.rating || 5))));
  const master = r.master && r.master !== 'any' ? `, мастер: ${esc(masterName(r.master))}` : '';
  const actions = isRejected
    ? '<button class="btn-small" data-rv-return="' + attr(r.id) + '">Вернуть в очередь</button>'
    : '<button class="btn-small publish" data-rv-publish="' + attr(r.id) + '">Опубликовать</button>' +
      '<button class="btn-small" data-rv-reject="' + attr(r.id) + '">Отклонить</button>';
  return `
    <article class="rv-queue-card${isRejected ? ' rejected' : ''}">
      <div class="card-head">
        <span class="card-title">${esc(r.name || 'Гость')}</span>
        <span class="rv-queue-meta">${when}${master}, ${stars}</span>
      </div>
      <p class="rv-queue-text">${esc(r.text)}</p>
      ${r.reason ? '<p class="rv-reason">' + esc(r.reason) + '</p>' : ''}
      <div class="actions">${actions}
        <button class="btn-small delete" data-rv-del="${attr(r.id)}">Удалить</button>
      </div>
    </article>`;
}

function renderReviewQueue() {
  const boxPending = $('#reviewQueue'), boxRejected = $('#reviewRejected'), wrap = $('#rvQueueWrap');
  if (!boxPending) return;
  const queue = getReviewQueue();
  const pending = queue.filter(r => r.status !== 'rejected');
  const rejected = queue.filter(r => r.status === 'rejected');

  const badge = $('#reviewsBadge');
  if (badge) { badge.hidden = pending.length === 0; badge.textContent = pending.length; }

  boxPending.innerHTML = pending.length
    ? pending.map(r => reviewQueueCard(r, false)).join('')
    : '<p class="empty">Новых отзывов на модерации нет.</p>';
  boxRejected.innerHTML = rejected.length
    ? '<h3 class="rv-queue-h rv-rejected-h">Отклонены автопроверкой <small>(грубые слова)</small></h3>' +
      rejected.map(r => reviewQueueCard(r, true)).join('')
    : '';
  if (wrap) wrap.hidden = pending.length === 0 && rejected.length === 0;

  bindOnce(boxPending, 'click', e => reviewQueueAction(e.target.closest('[data-rv-publish],[data-rv-reject],[data-rv-del]')));
  bindOnce(boxRejected, 'click', e => reviewQueueAction(e.target.closest('[data-rv-return],[data-rv-del]')));
}

/** единый обработчик кнопок очереди (запускается только по кнопке) */
function reviewQueueAction(btn) {
  if (!btn) return;
  const queue = getReviewQueue();
  const key = Object.keys(btn.dataset).find(k => k.startsWith('rv'));
  const id = btn.dataset[key];
  const apply = list => { saveReviewQueue(list); renderReviewQueue(); };
  if (key === 'rvPublish') {
    const idx = queue.findIndex(r => r.id === id);
    if (idx < 0) return;
    const rec = queue[idx];
    queue.splice(idx, 1);
    apply(queue);
    // публикация: попадает в общий список отзывов и сразу уезжает на сайт
    data.reviews.unshift({
      name: rec.name, rating: rec.rating, master: rec.master, text: rec.text,
      date: String(rec.createdAt).slice(0, 10) || dateKeyOf(new Date())
    });
    persist(); renderReviews();
    toast('Отзыв опубликован на сайте');
  } else if (key === 'rvReject') {
    const rec = queue.find(r => r.id === id);
    if (rec) { rec.status = 'rejected'; apply(queue); toast('Отзыв отклонён — можно вернуть в очередь'); }
  } else if (key === 'rvReturn') {
    const rec = queue.find(r => r.id === id);
    if (rec) { rec.status = 'pending'; apply(queue); toast('Отзыв вернулся в очередь модерации'); }
  } else if (key === 'rvDel') {
    if (!confirm('Удалить отзыв без публикации?')) return;
    apply(queue.filter(r => r.id !== id));
    toast('Отзыв удалён');
  }
}

/* ---- вопросы ---- */
function renderFaq() {
  $('#faqCards').innerHTML = data.faq.map((f, i) => `
    <div class="card">
      <div class="card-head">
        <span class="card-title">Вопрос ${i + 1}</span>
        <div class="actions">
          <button class="btn-small" data-save-faq="${i}">Сохранить</button>
          <button class="btn-small delete" data-del-item="faq:${i}">Удалить</button>
        </div>
      </div>
      <input data-fq="${i}" data-f="q" value="${attr(f.q)}" placeholder="Вопрос">
      <textarea data-fq="${i}" data-f="a" placeholder="Ответ">${esc(f.a || '')}</textarea>
    </div>`).join('');

  $$('#faqCards [data-save-faq]').forEach(b => b.addEventListener('click', () => {
    const f = data.faq[+b.dataset.saveFaq];
    $$(`#faqCards [data-fq="${b.dataset.saveFaq}"]`).forEach(el => f[el.dataset.f] = el.value);
    persist(); renderFaq();
  }));

  bindOnce($('#faqCards'), 'click', e => {
    const btn = e.target.closest('[data-del-item]');
    if (!btn) return;
    const [key, idx] = btn.dataset.delItem.split(':');
    if (!confirm('Удалить вопрос?')) return;
    data[key].splice(+idx, 1);
    persist(); renderAll();
  });
}

/* =========================================================================
   Общее
   ========================================================================= */
function renderAll() {
  renderSettings();
  renderBot();
  renderSchedule();
  renderAboutPoints();
  renderMasters();
  renderServices();
  renderOffers();
  renderWorks();
  renderReviews();
  renderReviewQueue();
  renderFaq();
  renderAgenda();
  renderOrders();
}

function initTabs() {
  const links = $$('.tabs a');
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  $$('section.panel').forEach(s => obs.observe(s));
}

function initAddButtons() {
  $('#addPoint').addEventListener('click', () => {
    data.aboutPoints.push({ t: 'Новый пункт' });
    persist(); renderAboutPoints();
  });

  $('#addMaster').addEventListener('click', () => {
    data.masters.push({
      id: 'm' + Date.now().toString(36), name: 'Новый мастер', role: 'Мастер',
      photo: 'img/master-maria.jpg',
      exp: 1, rating: 5, reviewsCount: 0, quote: '', tags: [], services: [], bio: '', gallery: []
    });
    persist(); renderMasters();
  });

  $('#addService').addEventListener('click', () => {
    const id = 'svc-' + Date.now().toString(36);
    SERVICES[id] = { dur: 60, cat: 'manicure' };
    data.services.push({ id, icon: '♡', title: 'Новая услуга', desc: 'Описание услуги', price: 'от 1 000 ₽' });
    persist(); renderServices();
  });

  $('#addOffer').addEventListener('click', () => {
    data.offers.push({ title: 'Новое предложение', text: 'Описание акции', tag: 'АКЦИЯ' });
    persist(); renderOffers();
  });

  $('#addWork').addEventListener('click', () => {
    data.works.push({ cat: 'manicure', title: 'Новая работа', img: 'img/hero-manicure.jpg' });
    persist(); renderWorks();
  });

  $('#addReview').addEventListener('click', () => {
    // rating обязателен: из него считаются звёзды на сайте
    data.reviews.push({ name: 'Имя клиента', text: 'Текст отзыва', rating: 5 });
    persist(); renderReviews();
  });

  $('#addFaq').addEventListener('click', () => {
    data.faq.push({ q: 'Новый вопрос', a: 'Ответ на вопрос' });
    persist(); renderFaq();
  });

  $$('[data-save]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.save === 'schedule') validateSchedule();
    persist();
  }));

  $('#reset').addEventListener('click', () => {
    if (!confirm('Вернуть исходные демонстрационные данные? Все правки сайта будут потеряны.')) return;
    data = clone(DEFAULT_DATA);
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
    renderAll();
    toast('Демо-данные восстановлены');
  });
}

/* Сайт публикует чистые отзывы сразу в beautySpaceData — подхватываем их
   в уже открытой админке, не перетирая остальные несохранённые правки. */
window.addEventListener('storage', e => {
  if (!e) return;
  if (e.key === REVIEWS_KEY) { renderReviewQueue(); return; }
  if (e.key !== DATA_KEY) return;
  try {
    const saved = JSON.parse(e.newValue || 'null');
    if (!saved || !Array.isArray(saved.reviews)) return;
    let added = false;
    saved.reviews.forEach(r => {
      const dup = data.reviews.some(x => x.name === r.name && x.text === r.text && x.date === r.date);
      if (!dup) { data.reviews.unshift(r); added = true; }
    });
    if (added) renderReviews();
  } catch (err) {}
  renderReviewQueue();
});

document.addEventListener('DOMContentLoaded', () => {
  if (!DATA_OK) return fatal();

  // превью в админке: если картинка не загрузилась — не показываем «сломанную» иконку
  document.addEventListener('error', e => {
    const img = e.target;
    if (!img || img.tagName !== 'IMG' || !img.closest('.work-row')) return;
    img.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="120" height="110"%3E%3Crect width="120" height="110" fill="%23f1d5db"/%3E%3C/svg%3E';
  }, true);

  renderAll();
  initTabs();
  initOrders();
  initPrint();
  initAddButtons();
});