/* =====================================================================
   chatbot.js — ЧАТ-БОТ (вкладка «Вопросы» в панели ассистента на странице Analytics)
   Как отвечает: 1) приводит вопрос к нижнему регистру;
   2) ищет в нём ключевые слова (намерения / intents) на русском, английском
      и казахском — вопрос можно задать на любом из трёх языков;
   3) считает ответ по данным из data.js (Data.summary и др.);
   4) отвечает на ЯЗЫКЕ САЙТА (выбранном в шапке);
   5) если ничего не подошло — выдаёт запасной ответ с подсказками.
   Контекст (ctx): группа/предмет/семестр из фильтров страницы подставляются, если в вопросе их нет.
   Порог риска — Data.RISK, поэтому ползунок порога сразу меняет ответы бота.
   Опционально: если в «Данные и настройки» введён API-ключ (agent.js),
   вопрос уходит в LLM вместе с краткой сводкой данных.
   ===================================================================== */
(function () {
  const f1 = x => I18n.num(x);
  const T = (k, v) => I18n.t(k, v);
  const all = { subject: 'all', sem: 'all' };
  const LETTERS = 'a-zа-яёәғқңөұүһі';

  // Ищем предмет в вопросе по первым 5 буквам названия на любом из трёх языков
  // («математ», «mathe», «математи» → Математика). Короткие названия (Law) — только целым словом.
  function findSubject(q) {
    return Data.subjects.find(s => I18n.allSubjectLabels(s).some(label => {
      const stem = label.toLowerCase().slice(0, 5);
      if (stem.length <= 4) return new RegExp('(^|[^' + LETTERS + '])' + stem + '($|[^' + LETTERS + '])').test(q);
      return q.includes(stem);
    }));
  }
  // Группа: ИС-21 можно написать и как IS-21
  function findGroup(q) {
    return Data.groups.find(g => q.includes(g.toLowerCase()) || q.includes(I18n.person(g).toLowerCase()));
  }

  // ----- ГЛАВНАЯ ФУНКЦИЯ: вопрос → ответ (по правилам) -----
  function answer(text, ctx) {
    ctx = ctx || {};
    const ctxG = ctx.group && ctx.group !== 'all' ? ctx.group : '';
    const ctxS = ctx.subject && ctx.subject !== 'all' ? ctx.subject : '';
    const sem = ctx.sem || 'all';
    const q = text.toLowerCase().replace(/ё/g, 'е');
    const subjQ = findSubject(q), grpQ = findGroup(q);       // явно названные в вопросе
    const subj = subjQ || ctxS, grp = grpQ || ctxG;          // + то, что выбрано в фильтрах
    const list = Data.filter({ group: grp || 'all' });
    const f = { subject: subj || 'all', sem };
    const s = Data.summary(list, f);
    const sAll = Data.summary(list, { subject: 'all', sem });   // для «самый сложный/лёгкий предмет»
    const gName = grp ? I18n.person(grp) : '';

    if (/^(привет|здравствуй|добрый|hello|hi\b|hey|сәлем|сәлеметсіз)/.test(q)) return T('cb.hello');

    if (/(что такое|что значит|расшифр|объясни|what is|what's|what does|explain|деген не|түсіндір).*(gpa|гпа)|(gpa|гпа).*(деген не|дегеніміз|түсіндір|what is|meaning)|^(gpa|гпа)\??$/.test(q))
      return T('cb.gpa', { max: Data.MAX, scale: Data.scaleText() });

    if (/как (пользоват|работа|польз)|помощ|help|что (ты )?умеешь|инструкц|how (do i|to|can i) use|what can you|қалай пайдалан|көмек|нұсқау|не істей аласың/.test(q))
      return T('cb.help');

    if (/риск|отчисл|неуспева|двоечник|at risk|at-risk|risk|failing|struggl|тәуекел|қауіп|үлгермей/.test(q)) {
      if (!s.n) return T('cb.noData');
      const names = s.risk.slice(0, 3).map(x => I18n.person(x.st.name) + ' (' + f1(x.avg) + ')').join(', ');
      return T('cb.risk', { risk: Data.RISK, r: s.risk.length, n: s.n, share: f1(s.riskShare),
        grp: grp ? T('cb.riskGrp', { g: gName }) : '', names: names ? T('cb.riskNames', { names }) : '' });
    }

    if (/(сложн|труд|худш|низк|слаб).*(предмет)|(предмет).*(сложн|труд|худш|низк)|(hardest|worst|lowest|toughest|difficult|weakest).*(subject|course)|(subject|course).*(hardest|worst|lowest|toughest|difficult)|(ең қиын|ең төмен|нашар|қиын).*(пән)|(пән).*(қиын|төмен|нашар)/.test(q))
      return sAll.n ? T('cb.worst', { s: I18n.subject(sAll.worstSubject.subject), avg: f1(sAll.worstSubject.avg) }) : T('cb.noData');
    if (/(лучш|легк|высок).*(предмет)|(предмет).*(лучш|легк|высок)|(best|easiest|highest|strongest).*(subject|course)|(subject|course).*(best|easiest|highest)|(ең жақсы|ең жеңіл|ең жоғары).*(пән)|(пән).*(жақсы|жеңіл|жоғары)/.test(q))
      return sAll.n ? T('cb.best', { s: I18n.subject(sAll.bestSubject.subject), avg: f1(sAll.bestSubject.avg) }) : T('cb.noData');

    if (/(самый|наибол|лучш|высок|максим|топ|отличн).*(балл|студент|оценк|успева)|(балл|студент).*(самый|наибол|выше всех)|(highest|top|best|maximum|max).*(score|student|grade|mark|gpa|performer)|(score|student|grade).*(highest|top|best)|(ең жоғары|ең жақсы|үздік|ең үлкен).*(балл|студент|баға)|(студент).*(үздік|ең жақсы)/.test(q)) {
      if (!s.n) return T('cb.noData');
      if (subj) {
        const top = Data.filter({ group: grp || 'all' }).map(st => ({ st, a: Data.studentAvg(st, f) })).sort((a, b) => b.a - a.a)[0];
        return T('cb.topSubj', { s: I18n.subject(subj), name: I18n.person(top.st.name), g: I18n.person(top.st.group), avg: f1(top.a) });
      }
      return T('cb.top', { name: I18n.person(s.top.st.name), g: I18n.person(s.top.st.group), avg: f1(s.top.avg),
        letter: Data.letter(s.top.avg), grp: grp ? T('cb.topGrp', { g: gName }) : '' });
    }

    const avgWord = /средн|балл|оценк|успева|average|score|mean|grade|орташа|баға|үлгерім/;
    if (subjQ && avgWord.test(q)) {
      const sq = Data.summary(Data.filter({ group: grpQ || 'all' }), { subject: subjQ, sem });
      return T('cb.subjAvg', { s: I18n.subject(subjQ), grp: grpQ ? T('cb.subjGrp', { g: I18n.person(grpQ) }) : '',
        avg: f1(sq.avg), letter: Data.letter(sq.avg) });
    }

    if (grpQ && /средн|балл|успева|групп|average|score|group|орташа|топ/.test(q))
    {
      const sg = Data.summary(Data.filter({ group: grpQ }), { subject: subjQ || 'all', sem });
      return T('cb.grpAvg', { g: I18n.person(grpQ), avg: f1(sg.avg), n: sg.n, r: sg.risk.length });
    }

    if (/групп|group|топтар|топ\b/.test(q)) {
      const g = Data.summary(Data.students, all).groupAvgs;
      return T('cb.groups', { list: g.map(x => I18n.person(x.group) + ' — ' + f1(x.avg)).join('; ') });
    }
    if (/сколько.*(студент|человек|учащ)|how many.*(student|people)|number of students|қанша.*(студент)|студент.*қанша/.test(q))
      return T('cb.count', { n: Data.students.length, g: Data.groups.length, gl: Data.groups.map(I18n.person).join(', '), s: Data.subjects.length });
    if (/средн.*(балл|оценк)|gpa|гпа|успеваемост|average|overall|орташа|үлгерім/.test(q)) {
      const a = Data.summary(Data.students, all);
      return T('cb.avg', { avg: f1(a.avg), risk: Data.RISK, pass: f1(a.passShare) });
    }
    if (/динамик|тренд|семестр|trend|semester|dynamic|over time/.test(q)) {
      const a = Data.summary(Data.students, all);
      return T('cb.trend', { list: a.sems.map(x => T('cb.semItem', { n: x.sem, avg: f1(x.avg) })).join(', '),
        d: (a.trend >= 0 ? '+' : '') + f1(a.trend) });
    }
    if (/спасибо|благодар|thank|рахмет/.test(q)) return T('cb.thanks');

    // Запасной ответ
    return T('cb.fallback');
  }

  // Если есть API-ключ — отвечает LLM, иначе — правила выше
  // Возвращает {text, llm}: llm=true только если ответ реально дала модель
  async function reply(text, ctx) {
    if (window.AIAgent && AIAgent.hasKey()) {
      try {
        const t = await AIAgent.callLLM(AIAgent.RULES + ' ' + T('cb.llmSys') +
          T('ag.data') + AIAgent.describe(Data.filter(ctx || {}), ctx || all), text);
        return { text: t, llm: true };
      } catch (e) { /* при ошибке API — ответ по правилам */ }
    }
    return { text: answer(text, ctx), llm: false };
  }

  // Подсказки-вопросы подстраиваются под текущие фильтры. Каждая — обычный вопрос на языке сайта,
  // который понимает answer() (проверено для RU/EN/KK).
  function suggestions(ctx) {
    ctx = ctx || {};
    const g = ctx.group && ctx.group !== 'all' ? I18n.person(ctx.group) : '';
    const sb = ctx.subject && ctx.subject !== 'all' ? I18n.subject(ctx.subject) : '';
    return [
      g ? T('sg.riskG', { g }) : T('sg.risk'),
      sb ? T('sg.topS', { s: sb }) : T('sg.top'),
      sb ? T('sg.avgS', { s: sb }) : T('sg.worst'),
      g ? T('sg.avgG', { g }) : T('sg.cmp'),
      T('sg.gpa')
    ];
  }

  /* ----- Встраиваемый интерфейс: mount(root, getCtx) строит журнал, подсказки и форму ввода.
     getCtx() возвращает текущие фильтры (из Store). refresh() перерисовывает подсказки и подписи. */
  function mount(root, getCtx) {
    root.innerHTML =
      '<p class="note chat-mode" role="status"></p>' +
      '<div class="chat-log" role="log" aria-live="polite" tabindex="0"></div>' +
      '<p class="sugg-h"></p><div class="chat-chips"></div>' +
      '<form class="chat-form"><input type="text" autocomplete="off"><button class="btn" type="submit"></button></form>';
    const log = root.querySelector('.chat-log'), form = root.querySelector('form'),
          input = form.querySelector('input'), chips = root.querySelector('.chat-chips'),
          modeEl = root.querySelector('.chat-mode'), hEl = root.querySelector('.sugg-h');
    let lastLlm = false;
    const showMode = llm => { lastLlm = !!llm; modeEl.textContent = T(lastLlm ? 'cb.mode.llm' : 'cb.mode.local'); };
    const add = (who, txt, welcome) => {
      const m = document.createElement('p');
      m.className = 'msg ' + who; m.textContent = txt;       // textContent — защита от HTML-вставок
      if (welcome) m.setAttribute('data-welcome', '');
      log.appendChild(m); log.scrollTop = log.scrollHeight;
    };
    async function ask(t) {
      add('me', t);
      const r = await reply(t, getCtx());
      showMode(r.llm); add('bot', r.text);
    }
    function refresh() {
      log.setAttribute('aria-label', T('as.log'));
      hEl.textContent = T('as.sugg');
      input.setAttribute('aria-label', T('cb.input')); input.placeholder = T('cb.ph');
      form.querySelector('button').textContent = T('cb.send');
      chips.innerHTML = '';
      suggestions(getCtx()).forEach(text => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'chip'; b.textContent = text;
        b.addEventListener('click', () => ask(text));
        chips.appendChild(b);
      });
      const first = log.querySelector('.msg.bot[data-welcome]');
      if (first) first.textContent = T('cb.welcome');
      showMode(window.AIAgent && AIAgent.hasKey());
    }
    form.addEventListener('submit', e => {
      e.preventDefault();
      const t = input.value.trim(); if (!t) return;
      input.value = ''; ask(t);
    });
    add('bot', T('cb.welcome'), true);
    refresh();
    return { refresh, ask };
  }

  window.Chatbot = { answer, reply, suggestions, mount };   // для проверки в консоли: Chatbot.answer('what is gpa')
})();
