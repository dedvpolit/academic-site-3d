/* =====================================================================
   store.js — ОБЩЕЕ СОСТОЯНИЕ страницы Analytics (одна точка правды для фильтров).
   Все компоненты (таблица, графики, текст, агент, бот, карточка студента) читают
   фильтры отсюда и перерисовываются одной функцией render(), которую подписывает analytics.js.
   Порог риска хранится не здесь, а в Data.RISK: его читают все расчёты в data.js.
   Использование:  Store.set({ subject: 'Математика' })  →  все подписчики вызываются ОДИН раз.
   ===================================================================== */
window.Store = (function () {
  const DEFAULTS = { q: '', group: 'all', subject: 'all', sem: 'all', status: 'all', grade: 'all' };
  const state = Object.assign({}, DEFAULTS, { sortKey: 'avg', sortDir: 1, page: 1, student: null });
  const subs = [];

  // Только поля-фильтры (без сортировки/страницы) — то, что понимают Data.filter и Data.scores
  const filt = () => ({ q: state.q, group: state.group, subject: state.subject, sem: state.sem, status: state.status, grade: state.grade });
  // Список студентов; exclude — какой фильтр не применять (нужно графикам: при клике по сектору
  // круговая диаграмма должна показывать все статусы, а не только выбранный)
  const list = exclude => { const f = filt(); if (exclude) f[exclude] = 'all'; return Data.filter(f); };

  function set(patch, keepPage) {
    const filterChanged = Object.keys(patch).some(k => k in DEFAULTS);
    Object.assign(state, patch);
    if (filterChanged && !keepPage) state.page = 1;
    subs.forEach(fn => fn(state));
  }
  function reset() { set(Object.assign({}, DEFAULTS, { sortKey: 'avg', sortDir: 1 })); }
  // Какие фильтры сейчас включены (для «чипов»)
  const active = () => Object.keys(DEFAULTS).filter(k => state[k] && state[k] !== 'all');

  return { state, DEFAULTS, filt, list, set, reset, active, subscribe: fn => subs.push(fn) };
})();
