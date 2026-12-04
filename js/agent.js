/* =====================================================================
   agent.js — AI-АГЕНТ («AI-аналитик»)
   Работает в двух режимах через ОДНУ функцию-обёртку AIAgent.analyze():
     1) по умолчанию — ЛОКАЛЬНЫЙ анализ данных (правила на JavaScript);
     2) если в настройках вставлен API-ключ — запрос к LLM (callLLM).
   Ключ хранится в sessionStorage этой вкладки: он переживает переходы между страницами сайта
   («Аналитика» ↔ «Сценарии»), но стирается при закрытии вкладки; в localStorage и файлы не пишется.
   ===================================================================== */
window.AIAgent = (function () {
  const KEY_STORE = 'acad.llmKey';
  let apiKey = '';   // <<< текущий ключ; копия лежит в sessionStorage, чтобы не пропадать при смене страницы
  try { apiKey = sessionStorage.getItem(KEY_STORE) || ''; } catch (e) { /* хранилище недоступно — ключ только в памяти */ }

  // ----- НАСТРОЙКИ API (меняйте под своего провайдера) -----
  const API = {
     url: 'https://api.openai.com/v1/chat/completions',
     model: 'gpt-4o-mini'
   };

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f1 = x => I18n.num(x);
  const T = (k, v) => I18n.t(k, v);

  // Общие правила для любого запроса к LLM (агент и чат-бот). Язык ответа = язык сайта.
  const rules = () => T('ag.rules');

  function setKey(k) {
    apiKey = (k || '').trim();
    try { apiKey ? sessionStorage.setItem(KEY_STORE, apiKey) : sessionStorage.removeItem(KEY_STORE); } catch (e) { /* ignore */ }
  }
  function getKey() { return apiKey; }
  function hasKey() { return !!apiKey; }

  /* ===================== ★ ТУТ ПОДКЛЮЧАЕТСЯ API ★ =====================
     Единственное место, где сайт обращается к внешней LLM.
     Для OpenAI/другого провайдера поменяйте url, заголовки и разбор ответа. */
  async function callLLM(system, userText) {
     const res = await fetch(API.url, {
       method: 'POST',
       headers: {
         'content-type': 'application/json',
         'Authorization': 'Bearer ' + apiKey
       },
       body: JSON.stringify({
         model: API.model, max_tokens: 900,
         messages: [
           { role: 'system', content: system },
           { role: 'user', content: userText }
         ]
       })
     });
     if (!res.ok) throw new Error(T('ag.apiErr', { c: res.status }));
     const data = await res.json();
     return (data.choices[0].message.content || '').trim();   // ответ модели
   }
  // ===================================================================

  // Короткое текстовое описание данных — его получает LLM (вместо всей таблицы)
  function describe(list, f) {
    const s = Data.summary(list, f);
    return JSON.stringify({
      студентов: s.n, порог_риска: Data.RISK, границы_статусов: { хорошо: Data.CUT.good, отлично: Data.CUT.top }, средний_балл: +s.avg.toFixed(1), в_зоне_риска: s.risk.length,
      доля_риска_процентов: +s.riskShare.toFixed(1),
      лучший_студент: s.top && [I18n.person(s.top.st.name), +s.top.avg.toFixed(1)],
      предметы: s.subjects.map(x => [I18n.subject(x.subject), +x.avg.toFixed(1)]),
      динамика_по_семестрам: s.sems.map(x => [x.sem, +x.avg.toFixed(1)]),
      группы: s.groupAvgs.map(x => [I18n.person(x.group), +x.avg.toFixed(1)]),
      студенты_риска: s.risk.slice(0, 10).map(x => [I18n.person(x.st.name), I18n.person(x.st.group), +x.avg.toFixed(1)])
    });
  }

  // ----- ЛОКАЛЬНЫЙ анализ (без интернета) -----
  function localAnalysis(list, f) {
    const s = Data.summary(list, f);
    if (!s.n) return '<p>' + esc(T('ag.noStudents')) + '</p>';
    const weak = s.subjects.filter(x => x.avg < 70).reverse();
    const lows = weak.length ? weak : s.subjects.slice(-2).reverse();
    const recs = [];
    if (s.risk.length) recs.push(T('ag.r1', { n: s.risk.length }));
    if (lows[0]) recs.push(T('ag.r2', { s: I18n.subject(lows[0].subject), avg: f1(lows[0].avg) }));
    if (s.trend < 0) recs.push(T('ag.r3neg', { d: f1(s.trend) }));
    else recs.push(T('ag.r3pos', { d: f1(s.trend) }));
    const wg = s.groupAvgs.slice().sort((a, b) => a.avg - b.avg)[0];
    if (wg && s.groupAvgs.length > 1) recs.push(T('ag.r4', { g: I18n.person(wg.group), avg: f1(wg.avg) }));

    let h = '<h4>' + esc(T('ag.riskH', { risk: Data.RISK })) + '</h4>';
    h += s.risk.length
      ? '<ul>' + s.risk.slice(0, 6).map(x => '<li>' + esc(I18n.person(x.st.name)) + ', ' + esc(I18n.person(x.st.group)) + ' — ' + f1(x.avg) + '</li>').join('') +
        (s.risk.length > 6 ? '<li>' + esc(T('ag.more', { n: s.risk.length - 6 })) + '</li>' : '') + '</ul>'
      : '<p>' + esc(T('ag.noRisk')) + '</p>';
    h += '<h4>' + esc(T('ag.lowH')) + '</h4><ul>' +
      lows.map(x => '<li>' + esc(I18n.subject(x.subject)) + ' — ' + f1(x.avg) + '</li>').join('') + '</ul>';
    h += '<h4>' + esc(T('ag.recH')) + '</h4><ol>' + recs.map(r => '<li>' + esc(r) + '</li>').join('') + '</ol>';
    return h;
  }

  /* ----- Рекомендации по ОДНОМУ студенту (кнопка «Что делать?» в карточке) -----
     Исходные числа — те же Data.*, что и в таблице: средний по предметам, динамика, средний балл группы. */
  function studentFacts(st) {
    const subs = Data.studentSubjects(st, 'all').filter(x => x.avg).sort((a, b) => a.avg - b.avg);
    const sems = Data.studentSemesters(st);
    const avg = Data.studentAvg(st, {});
    const grp = Data.avg(Data.filter({ group: st.group }).map(x => Data.studentAvg(x, {})));
    return { subs, sems, avg, grp, trend: sems.length > 1 ? sems[sems.length - 1].avg - sems[0].avg : 0 };
  }
  function localStudent(st) {
    const d = studentFacts(st), recs = [];
    recs.push(T(d.avg < Data.RISK ? 'ag.st.r1' : 'ag.st.r1ok', { avg: f1(d.avg), risk: Data.RISK }));
    if (d.subs[0]) recs.push(T('ag.st.r2', { s: I18n.subject(d.subs[0].subject), avg: f1(d.subs[0].avg) }));
    if (d.sems.length > 1) recs.push(T(d.trend < 0 ? 'ag.st.r3neg' : 'ag.st.r3pos', { d: (d.trend >= 0 ? '+' : '') + f1(d.trend) }));
    if (d.avg < d.grp) recs.push(T('ag.st.r4', { g: I18n.person(st.group), gavg: f1(d.grp) }));
    const low = d.subs.filter(x => x.avg < Data.RISK + 10).slice(0, 3);
    let h = '<h4>' + esc(T('ag.st.h', { name: I18n.person(st.name) })) + '</h4>';
    if (low.length) h += '<p>' + esc(T('ag.st.low', { list: low.map(x => I18n.subject(x.subject) + ' — ' + f1(x.avg)).join(', ') })) + '</p>';
    return h + '<ol>' + recs.map(r => '<li>' + esc(r) + '</li>').join('') + '</ol>';
  }
  async function analyzeStudent(st) {
    if (!hasKey()) return { source: 'local', html: localStudent(st) };
    try {
      const d = studentFacts(st);
      const data = JSON.stringify({
        студент: I18n.person(st.name), группа: I18n.person(st.group), средний_балл: +d.avg.toFixed(1),
        порог_риска: Data.RISK, средний_балл_группы: +d.grp.toFixed(1),
        предметы: d.subs.map(x => [I18n.subject(x.subject), +x.avg.toFixed(1)]),
        динамика_по_семестрам: d.sems.map(x => [x.sem, +x.avg.toFixed(1)])
      });
      const text = await callLLM(rules() + ' ' + T('ag.st.task'), T('ag.data') + data);
      return { source: 'llm', html: '<div class="llm-text">' + esc(text).replace(/\n/g, '<br>') + '</div>' };
    } catch (e) {
      return { source: 'local', html: '<p class="note">' + esc(T('ag.llmFail', { e: e.message })) + '</p>' + localStudent(st) };
    }
  }

  /* ----- ФУНКЦИЯ-ОБЁРТКА: единая точка входа для кнопки «Проанализировать» -----
     Возвращает {source:'local'|'llm', html}. */
  async function analyze(list, f) {
    if (!hasKey()) return { source: 'local', html: localAnalysis(list, f) };
    try {
      const system = rules() + ' ' + T('ag.task');
      const text = await callLLM(system, T('ag.data') + describe(list, f));
      return { source: 'llm', html: '<div class="llm-text">' + esc(text).replace(/\n/g, '<br>') + '</div>' };
    } catch (e) {   // нет сети / неверный ключ → безопасный откат на локальный анализ
      return { source: 'local', html: '<p class="note">' + esc(T('ag.llmFail', { e: e.message })) + '</p>' + localAnalysis(list, f) };
    }
  }

  return { setKey, getKey, hasKey, analyze, analyzeStudent, callLLM, describe, get RULES() { return rules(); } };
})();
