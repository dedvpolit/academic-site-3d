/* =====================================================================
   persist.js — настройки, которые должны «переезжать» между страницами в любом браузере.
   Подключается в <head> ПЕРВЫМ, до строки, которая ставит тему.

   Зачем: при открытии сайта двойным щелчком (file://) Firefox и Safari считают каждый HTML-файл
   отдельным «сайтом» — у index.html и analytics.html разные localStorage и sessionStorage.
   Тема, выбранная на главной, на «Аналитике» не видна. В Chrome и по http такой проблемы нет.

   Как: копия нескольких безопасных ключей лежит ещё и в window.name — это свойство вкладки,
   оно сохраняется при переходе на другую страницу в той же вкладке. При загрузке страницы копия
   возвращается в хранилище этой страницы. Сам сайт по-прежнему пользуется localStorage / sessionStorage.

   Что переносится (белый список): тема, язык, положение камеры, музыка. API-ключ НЕ переносится
   никогда: window.name может прочитать любой сайт, открытый позже в этой вкладке.
   ===================================================================== */
(function () {
  'use strict';
  var PREFIX = 'academic-site:1:';
  var LOCAL = { theme: 1, lang: 1 };                                   // localStorage
  var SESSION = /^(world\.state|world\.arrive|bgm\.(vol|muted|time|playing))$/;   // sessionStorage
  var snap = { ts: 0, sts: 0, l: {}, s: {} };
  var ls = null, ss = null;
  try { ls = window.localStorage; } catch (e) { ls = null; }
  try { ss = window.sessionStorage; } catch (e) { ss = null; }

  function readName() {
    try { var n = window.name; if (n && n.indexOf(PREFIX) === 0) return JSON.parse(n.slice(PREFIX.length)); } catch (e) { /* чужое содержимое */ }
    return null;
  }
  function writeName() { try { window.name = PREFIX + JSON.stringify(snap); } catch (e) { /* ок */ } }

  // 0) настройки, пришедшие в адресе (?ui=тема-язык) — самый надёжный путь: работает в любом браузере,
  //    в т.ч. Firefox/Safari по file://, где window.name при переходе между файлами стирается.
  var UI_THEMES = { light: 1, dark: 1 }, UI_LANGS = { ru: 1, en: 1, kk: 1 };
  var fromUrl = null;
  try {
    var m = /[?&]ui=([a-z]+)-([a-z]+)/.exec(location.search);
    if (m && UI_THEMES[m[1]] && UI_LANGS[m[2]]) fromUrl = { theme: m[1], lang: m[2] };
    if (m) {                                                           // убираем параметр из адресной строки
      var q = location.search.replace(/([?&])ui=[^&]*&?/, '$1').replace(/[?&]$/, '');
      try { history.replaceState(history.state, '', location.pathname + q + location.hash); } catch (e) { /* file:// в некоторых браузерах */ }
    }
  } catch (e) { fromUrl = null; }

  // 1) восстановление: копия из вкладки → хранилище этой страницы
  var d = readName();
  if (d && typeof d === 'object') {
    var k;
    try {
      // localStorage общий для вкладок: берём копию, только если она новее того, что уже лежит здесь
      var here = ls ? +(ls.getItem('persist.ts') || 0) : 0;
      if ((d.ts || 0) > here) {
        for (k in d.l) if (LOCAL[k] && typeof d.l[k] === 'string') { if (ls) ls.setItem(k, d.l[k]); }
        if (ls) ls.setItem('persist.ts', String(d.ts));
      }
    } catch (e) { /* хранилище недоступно */ }
    try {
      // sessionStorage: берём копию, только если она новее. В Chrome по http хранилище общее и запись в pagehide
      // (камера при переходе) свежее копии — window.name, изменённое в pagehide, браузер не сохраняет.
      var sHere = ss ? +(ss.getItem('persist.sts') || 0) : 0;
      if (ss && (d.sts || 0) > sHere) {
        ss.setItem('persist.sts', String(d.sts));
        for (k = ss.length - 1; k >= 0; k--) { var key = ss.key(k); if (SESSION.test(key) && !(key in (d.s || {}))) ss.removeItem(key); }
        for (k in d.s) if (SESSION.test(k) && typeof d.s[k] === 'string') ss.setItem(k, d.s[k]);
      }
    } catch (e) { /* ок */ }
    snap.ts = d.ts || 0;
    for (k in d.l) if (LOCAL[k]) snap.l[k] = d.l[k];
  }

  if (fromUrl) {
    snap.ts = Date.now(); snap.l.theme = fromUrl.theme; snap.l.lang = fromUrl.lang;
    try { if (ls) { ls.setItem('theme', fromUrl.theme); ls.setItem('lang', fromUrl.lang); ls.setItem('persist.ts', String(snap.ts)); } } catch (e) { /* ок */ }
  }

  // 2) текущее состояние этой страницы → копия
  try {
    if (ls) for (var a in LOCAL) { var v = ls.getItem(a); if (v !== null) snap.l[a] = v; }
    if (ss) for (var i = 0; i < ss.length; i++) { var sk = ss.key(i); if (SESSION.test(sk)) snap.s[sk] = ss.getItem(sk); }
    if (ls) snap.ts = Math.max(snap.ts, +(ls.getItem('persist.ts') || 0));
    if (ss) snap.sts = +(ss.getItem('persist.sts') || 0);
  } catch (e) { /* ок */ }
  writeName();

  // 3) каждая запись в белый список сразу попадает в копию (порядок обработчиков pagehide не важен)
  try {
    var proto = Storage.prototype, set0 = proto.setItem, rm0 = proto.removeItem;
    var stamp = function () { snap.sts = Math.max(Date.now(), snap.sts + 1); set0.call(ss, 'persist.sts', String(snap.sts)); };
    proto.setItem = function (k, v) {
      set0.call(this, k, v);
      try {
        if (this === ls && LOCAL[k]) { snap.l[k] = String(v); snap.ts = Date.now(); set0.call(ls, 'persist.ts', String(snap.ts)); writeName(); }
        else if (this === ss && SESSION.test(k)) { snap.s[k] = String(v); stamp(); writeName(); }
      } catch (e) { /* ок */ }
    };
    proto.removeItem = function (k) {
      rm0.call(this, k);
      try {
        if (this === ls && LOCAL[k]) { delete snap.l[k]; snap.ts = Date.now(); writeName(); }
        else if (this === ss && SESSION.test(k)) { delete snap.s[k]; stamp(); writeName(); }
      } catch (e) { /* ок */ }
    };
  } catch (e) { /* очень старый браузер */ }

  // 4) каждая ссылка на страницу сайта уносит с собой тему и язык (?ui=light-en). Ставим параметр в момент нажатия
  //    (фаза перехвата на window — раньше переходов из transitions.js), так что подходят и ссылки, созданные скриптами.
  function uiValue() {
    var t = null, l = null;
    try { t = ls && ls.getItem('theme'); l = ls && ls.getItem('lang'); } catch (e) { /* ок */ }
    t = t || snap.l.theme || document.documentElement.getAttribute('data-theme');
    l = l || snap.l.lang || document.documentElement.getAttribute('lang') || 'ru';
    return UI_THEMES[t] && UI_LANGS[l] ? t + '-' + l : null;
  }
  function decorate(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if (!a) return;
    var href = a.getAttribute('href'); if (!href || href.charAt(0) === '#' || /^[a-z][a-z0-9+.-]*:/i.test(href)) return;   // якоря и внешние ссылки не трогаем
    if (!/\.html?(?=$|[?#])/i.test(href)) return;
    var ui = uiValue(); if (!ui) return;
    var hash = '', i = href.indexOf('#'); if (i >= 0) { hash = href.slice(i); href = href.slice(0, i); }
    href = href.replace(/([?&])ui=[^&]*&?/, '$1').replace(/[?&]$/, '');
    a.setAttribute('href', href + (href.indexOf('?') >= 0 ? '&' : '?') + 'ui=' + ui + hash);
  }
  ['pointerdown', 'mousedown', 'click', 'auxclick', 'contextmenu', 'keydown', 'focusin'].forEach(function (t) { window.addEventListener(t, decorate, true); });

  // 5) страница вернулась из кэша «Назад/Вперёд» — тема могла смениться на другой странице: применяем заново
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    var t = null; try { t = ls && ls.getItem('theme'); } catch (er) { /* ок */ }
    var r = document.documentElement;
    if ((t === 'light' || t === 'dark') && r.getAttribute('data-theme') !== t) {
      r.setAttribute('data-theme', t);
      try { window.dispatchEvent(new Event('theme:changed')); } catch (er) { /* ок */ }
    }
  });

  // Если хранилище недоступно совсем — тему и язык можно взять прямо из копии
  window.Persist = { get: function (k) { try { var v = ls && ls.getItem(k); if (v !== null && v !== undefined) return v; } catch (e) { /* ок */ } return snap.l[k] || snap.s[k] || null; } };
})();
