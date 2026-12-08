/* =====================================================================
   analytics.js — логика страницы Analytics («стол куратора»).
   Одна схема для всех компонентов:
       фильтры и порог → Store.list() / Data.summary() → render()
   render() перерисовывает ВСЁ из одного состояния:
     • заголовочный вывод (названия предметов и групп — кнопки-фильтры),
     • чипы активных фильтров,
     • таблица (клик по строке → карточка студента),
     • 4 графика Chart.js (клик по столбцу/сектору → фильтр),
     • аналитический текст, ассистент (вкладки «Анализ» и «Вопросы»),
     • «Экспорт в Excel» сохраняет ТУ ЖЕ выборку (SheetJS).
   Порог риска (ползунок) = Data.RISK: его читают Data.statusKey, Data.riskList, агент и бот.
   Язык: подписи берутся из I18n.t(); при смене языка вызывается render().
   ===================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id);
  const T = (k, v) => I18n.t(k, v);
  const f1 = x => I18n.num(x);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PAGE_SIZE = 10;
  const state = Store.state, filt = Store.filt;
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let charts = {}, rsCache = [];
  let cascadeSig = null;                     // подпись «страница+сортировка»: каскад строк играет только при её смене
  const chartDelayed = {};                   // график уже сделал первую (ступенчатую) отрисовку
  const CLS = { risk: 'b-risk', ok: 'b-ok', good: 'b-good', top: 'b-top' };
  // Цвета статусов: одни и те же в бейджах таблицы, круговой диаграмме, карточке студента (см. css :root)
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const statusColor = k => css('--' + k);
  // Шкала «красный → оранжевый → жёлтый → зелёный» (полосы карточки студента, графики): --sc-* в tokens.css
  const scaleColor = k => css('--sc-' + k);
  const GRADE_SC = { A: 'top', B: 'good', C: 'ok', D: 'risk', F: 'f' };
  // Разные цвета для столбцов/точек: цвет закреплён за предметом/семестром (не за местом в списке), --cat-1…8
  const catColor = i => css('--cat-' + ((Math.max(0, i) % 8) + 1));
  const dimColor = c => /^#[0-9a-f]{6}$/i.test(c) ? c + '47' : c;        // не выбранный при фильтре — тот же цвет, бледнее

  /* ---------- Выпадающие списки фильтров ---------- */
  function fillSelects() {
    const opt = (v, t) => '<option value="' + esc(v) + '">' + esc(t) + '</option>';
    $('fGroup').innerHTML = opt('all', T('an.allGroups')) + Data.groups.map(g => opt(g, I18n.person(g))).join('');
    $('fSubject').innerHTML = opt('all', T('an.allSubjects')) + Data.subjects.map(s => opt(s, I18n.subject(s))).join('');
    $('fSem').innerHTML = opt('all', T('an.allSems')) + Data.semesters.map(s => opt(s, T('an.semN', { n: s }))).join('');
    $('fStatus').innerHTML = opt('all', T('an.allStatuses')) + Data.STATUS_KEYS.map(k => opt(k, T('st.' + k))).join('');
    $('fGrade').innerHTML = opt('all', T('an.allGrades')) + ['A', 'B', 'C', 'D', 'F'].map(g => opt(g, g)).join('');
    $('fGroup').value = state.group; $('fSubject').value = state.subject; $('fSem').value = state.sem;
    $('fStatus').value = state.status; $('fGrade').value = state.grade;
    $('fSearch').value = state.q;
  }
  // Значение фильтра в человеческом виде (для чипов и текста выгрузки)
  const filterLabel = k => {
    const v = state[k];
    const shown = { q: v, group: I18n.person(v), subject: I18n.subject(v), sem: T('an.semN', { n: v }), status: T('st.' + v), grade: v }[k];
    return T('chip.' + k, { v: k === 'sem' ? shown : shown });
  };

  /* ---------- Чипы активных фильтров ---------- */
  function renderChips() {
    const act = Store.active();
    $('chips').innerHTML = act.length
      ? act.map(k => '<button type="button" class="chip-f" data-k="' + k + '" aria-label="' + esc(T('chip.remove', { v: filterLabel(k) })) + '">' +
          esc(filterLabel(k)) + ' <span aria-hidden="true">×</span></button>').join('') +
        '<button type="button" class="chip-f clear" id="chipClear">' + esc(T('an.reset')) + '</button>'
      : '<span class="note">' + esc(T('chip.none')) + '</span>';
  }

  /* ---------- Таблица ---------- */
  function columns() {
    const subs = state.subject === 'all' ? Data.subjects : [state.subject];
    return [
      { key: 'name', label: T('an.col.name'), val: r => r.st.name },
      { key: 'group', label: T('an.col.group'), val: r => r.st.group },
      ...subs.map(s => ({ key: 's:' + s, label: I18n.subject(s), num: true, subject: s,
        val: r => { const a = Data.scores(r.st, { subject: s, sem: state.sem }); return a.length ? Data.avg(a) : -1; } })),
      { key: 'avg', label: T('an.col.avg'), num: true, val: r => r.avg },
      { key: 'letter', label: T('an.col.letter'), val: r => r.avg },
      { key: 'status', label: T('an.col.status'), val: r => r.avg }
    ];
  }
  // Строки таблицы с учётом текущей сортировки (общие для таблицы и экспорта)
  function sortedRows(list) {
    const f = filt();
    const rows = list.map(st => ({ st, avg: Data.studentAvg(st, f) }));
    const cols = columns();
    const col = cols.find(c => c.key === state.sortKey) || cols.find(c => c.key === 'avg');
    rows.sort((a, b) => {
      const x = col.val(a), y = col.val(b);
      return (typeof x === 'string' ? x.localeCompare(y, I18n.locale) : x - y) * state.sortDir;
    });
    return { rows, cols };
  }
  function renderTable(list) {
    const { rows, cols } = sortedRows(list);
    const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    state.page = Math.min(state.page, pages);
    const start = (state.page - 1) * PAGE_SIZE, slice = rows.slice(start, start + PAGE_SIZE);

    $('thead').innerHTML = '<tr>' + cols.map(c => {
      const act = c.key === state.sortKey;
      return '<th scope="col" aria-sort="' + (act ? (state.sortDir > 0 ? 'ascending' : 'descending') : 'none') + '"' + (c.num ? ' class="num"' : '') + '>' +
        '<button type="button" data-key="' + esc(c.key) + '">' + esc(c.label) + '<span aria-hidden="true">' +
        (act ? (state.sortDir > 0 ? '▲' : '▼') : '') + '</span></button></th>';
    }).join('') + '</tr>';

    // Каскад строк: при первом показе, смене страницы или сортировки — но не при вводе в поиск (render() каждый раз пересоздаёт строки)
    const sig = state.page + '|' + state.sortKey + '|' + state.sortDir;
    $('tbody').classList.toggle('cascade', !reduced && sig !== cascadeSig); cascadeSig = sig;
    $('tbody').innerHTML = slice.length ? slice.map(r => {
      const key = Data.statusKey(r.avg), risky = key === 'risk' && r.avg;
      return '<tr data-id="' + r.st.id + '" class="' + (risky ? 'is-risk' : '') + (state.student === r.st.id ? ' is-open' : '') + '">' +
        '<td><button type="button" class="rowbtn" aria-label="' + esc(T('tb.open', { name: I18n.person(r.st.name) })) + '"><span class="nm">' + esc(I18n.person(r.st.name)) + '</span></button></td>' +
        '<td>' + esc(I18n.person(r.st.group)) + '</td>' +
        cols.filter(c => c.key.startsWith('s:')).map(c => {
          const v = c.val(r); return '<td class="num">' + (v < 0 ? '—' : Math.round(v)) + '</td>'; }).join('') +
        '<td class="num"><strong>' + (r.avg ? f1(r.avg) : '—') + '</strong></td><td>' + (r.avg ? Data.letter(r.avg) : '—') +
        '</td><td>' + (r.avg ? '<span class="badge ' + CLS[key] + '">' + esc(Data.status(r.avg)) + '</span>' : '—') + '</td></tr>';
    }).join('') : '<tr><td colspan="' + cols.length + '">' + esc(T('an.empty')) + ' <button type="button" class="linkbtn" data-reset="1">' + esc(T('an.reset')) + '</button></td></tr>';

    // Пагинация
    let btns = '';
    for (let p = 1; p <= pages; p++) btns += '<button type="button" data-p="' + p + '"' + (p === state.page ? ' aria-current="true"' : '') + ' aria-label="' + esc(T('an.page', { p })) + '">' + p + '</button>';
    $('pager').innerHTML = '<span>' + esc(rows.length ? T('an.shown', { a: start + 1, b: start + slice.length, n: rows.length }) : T('an.noRecords')) + '</span>' +
      '<span class="row"><button type="button" data-p="' + (state.page - 1) + '"' + (state.page === 1 ? ' disabled' : '') + '>' + esc(T('an.prev')) + '</button>' + btns +
      '<button type="button" data-p="' + (state.page + 1) + '"' + (state.page === pages ? ' disabled' : '') + '>' + esc(T('an.next')) + '</button></span>';
  }

  /* ---------- Графики (клик = фильтр) ---------- */
  const EMPTY_COLOR = css('--empty-slice');
  function pieData(list, f) {
    const d = Data.statusDistribution(list, f);
    return { d, total: Data.STATUS_KEYS.reduce((a, k) => a + d[k], 0) };
  }
  // Повторный клик по выбранному значению снимает фильтр
  const toggle = (k, v) => Store.set({ [k]: state[k] === v ? 'all' : v });

  // Доля студентов в зоне риска по каждому предмету (для графика в «Ассистенте»); фильтр предмета не сужает список — выбранный подсвечен
  function riskBySubject(list, f) {
    return Data.subjects.map(sub => {
      const sf = Object.assign({}, f, { subject: sub }), s = Data.summary(list, sf);
      return { subject: sub, share: s.riskShare, risk: s.risk.length, n: s.n };
    }).filter(x => x.n).sort((a, b) => b.share - a.share);
  }

  function renderCharts() {
    if (typeof Chart === 'undefined') { $('chartsMsg').hidden = false; const g = $('chartGrid'); if (g) g.hidden = true; const ac = $('asChart'); if (ac) ac.hidden = true; return; }
    const f = filt();
    const list = Store.list();
    // Каждый «кликабельный» график показывает ВСЕ значения своего измерения (иначе после клика нечего выбрать):
    const distList = Store.list('grade'), pieList = Store.list('status');
    const dist = Data.distribution(distList, f);
    const subj = Data.subjectAverages(list, f);
    const sems = Data.semesterAverages(list, f);
    const pie = pieData(pieList, f);
    const acc = css('--accent'), mute = css('--muted-bar');
    const pieLabels = pie.total ? Data.STATUS_KEYS.map(k => T('st.' + k)) : [T('ch.pieEmpty')];
    const pieValues = pie.total ? Data.STATUS_KEYS.map(k => pie.d[k]) : [1];
    const pieColors = pie.total ? Data.STATUS_KEYS.map(k => scaleColor(k)) : [css('--empty-slice')];
    const semColors = sems.map(x => catColor(Data.semesters.indexOf(x.sem)));
    const rs = riskBySubject(list, f);
    const letters = Object.keys(dist);

    const cfg = {
      c1: { type: 'bar', labels: letters, data: Object.values(dist), label: T('ch.studentsSeries'),
            colors: letters.map(l => { const c = scaleColor(GRADE_SC[l] || 'ok'); return state.grade === 'all' || state.grade === l ? c : dimColor(c); }) },
      c2: { type: 'bar', labels: subj.map(x => I18n.subject(x.subject)), data: subj.map(x => +x.avg.toFixed(1)), label: T('ch.avgSeries'),
            colors: subj.map(x => { const c = catColor(Data.subjects.indexOf(x.subject)); return state.subject === 'all' || x.subject === state.subject ? c : dimColor(c); }) },
      c3: { type: 'line', labels: sems.map(x => T('an.semShort', { n: x.sem })), data: sems.map(x => +x.avg.toFixed(1)), label: T('ch.avgSeries'), colors: semColors, points: semColors },
      c4: { type: 'pie', labels: pieLabels, data: pieValues, label: T('ch.studentsSeries'), colors: pieColors, empty: !pie.total,
            offset: pie.total ? Data.STATUS_KEYS.map(k => state.status === k ? 14 : 0) : [0] },
      // «Ассистент»: доля студентов в зоне риска по каждому предмету (горизонтальные столбцы)
      c5: { type: 'bar', horizontal: true, labels: rs.map(x => I18n.subject(x.subject)), data: rs.map(x => +x.share.toFixed(1)), label: T('as.chart.series'),
            colors: rs.map(x => { const c = catColor(Data.subjects.indexOf(x.subject)); return state.subject === 'all' || x.subject === state.subject ? c : dimColor(c); }) }
    };
    rsCache = rs;
    // Клик → фильтр
    const onClick = {
      c1: i => toggle('grade', letters[i]),
      c2: i => toggle('subject', subj[i].subject),
      c4: i => { if (pie.total) toggle('status', Data.STATUS_KEYS[i]); },
      c5: i => toggle('subject', rs[i].subject)
    };
    Object.entries(cfg).forEach(([id, c]) => {
      if (!$(id)) return;
      if (!charts[id]) {
        const isPie = c.type === 'pie';
        const base = {
          responsive: true, maintainAspectRatio: false,
          // Первая отрисовка — ступенчато (столбцы/точки по очереди), дальше — короткие плавные обновления
          animation: reduced ? false : { duration: 800, easing: 'easeOutQuart',
            delay: ctx => (ctx.type === 'data' && ctx.mode === 'default' && !chartDelayed[id]) ? ctx.dataIndex * 55 : 0,
            onComplete: () => { chartDelayed[id] = true; } },
          onHover: (e, els) => { if (onClick[id]) e.native.target.style.cursor = els.length ? 'pointer' : 'default'; },
          onClick: (e, els) => { if (onClick[id] && els.length) onClick[id](els[0].index); }
        };
        charts[id] = new Chart($(id), {
          type: c.type,
          data: { labels: c.labels, datasets: [{ label: c.label, data: c.data, backgroundColor: c.colors, offset: c.offset,
            borderColor: isPie ? css('--paper') : (c.points ? css('--muted') : acc), borderWidth: isPie ? 2 : (c.points ? 2 : undefined), tension: .3, fill: false,
            borderRadius: c.type === 'bar' ? 4 : undefined,
            pointRadius: c.points ? 7 : 4, pointHoverRadius: c.points ? 9 : 5,
            pointBackgroundColor: c.points, pointBorderColor: c.points ? css('--card') : undefined, pointBorderWidth: c.points ? 2 : undefined,
            // линия между семестрами: каждый отрезок — цветом своей начальной точки
            segment: c.points ? { borderColor: ctx => { const ds = ctx.chart.data.datasets[0], pc = ds.pointBackgroundColor; return Array.isArray(pc) ? pc[ctx.p0DataIndex] : undefined; } } : undefined }] },
          options: isPie ? Object.assign(base, {
            plugins: {
              legend: { display: true, position: 'bottom', onClick: (e, item) => onClick.c4(item.index) },   // легенда тоже фильтрует
              tooltip: { callbacks: { label: ctx => {
                if (charts.c4 && charts.c4.$empty) return ctx.label;
                const tot = ctx.dataset.data.reduce((a, b) => a + b, 0);
                return ' ' + ctx.label + ': ' + T('ch.pieTip', { n: ctx.parsed, p: f1(tot ? ctx.parsed / tot * 100 : 0) });
              } } }
            }
          }) : c.horizontal ? Object.assign(base, {
            indexAxis: 'y',
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => {
              const r = rsCache[ctx.dataIndex]; return r ? ' ' + T('as.chart.tip', { p: f1(r.share), n: r.risk, t: r.n }) : '';
            } } } },
            scales: { x: { beginAtZero: true, suggestedMax: 50, ticks: { callback: v => v + ' %' } }, y: { grid: { display: false } } } })
          : Object.assign(base, {
            plugins: { legend: { display: false } },
            scales: id === 'c1' ? { y: { beginAtZero: true, ticks: { precision: 0 } } } : { y: { min: 40, max: 100 } } })
        });
      } else {                                    // обновляем существующий график, а не создаём новый
        const ch = charts[id], ds = ch.data.datasets[0];
        ch.data.labels = c.labels; ds.data = c.data; ds.backgroundColor = c.colors; ds.label = c.label; ds.offset = c.offset;
        if (c.points) ds.pointBackgroundColor = c.points;
        if (!reduced) ch.options.animation.duration = 450;
        ch.update(reduced ? 'none' : undefined);
      }
      if (id === 'c4') charts.c4.$empty = c.empty;   // для подсказки: при пустой выборке процентов нет
    });
  }

  /* ---------- Заголовочный вывод + полный текст ---------- */
  // Название предмета/группы как кнопка-фильтр
  const link = (k, v, shown) => '<button type="button" class="lnk" data-k="' + k + '" data-v="' + esc(v) + '">' + esc(shown) + '</button>';
  function renderHeadline(list) {
    const f = filt(), s = Data.summary(list, f), el = $('headline');
    if (!s.n) { el.textContent = T('an.noData'); return; }
    const parts = [s.risk.length ? T('an.h.risk', { r: s.risk.length, n: s.n, risk: Data.RISK }) : T('an.h.risk0', { risk: Data.RISK })];
    if (state.subject === 'all' && s.subjects.length > 1)
      parts.push(T('an.h.subj', { s: link('subject', s.worstSubject.subject, I18n.subject(s.worstSubject.subject)), avg: f1(s.worstSubject.avg) }));
    else if (state.subject !== 'all')
      parts.push(T('an.h.subjOne', { s: esc(I18n.subject(state.subject)), avg: f1(s.avg) }));
    if (state.group === 'all' && s.groupAvgs.length > 1) {
      const g = s.groupAvgs.slice().sort((a, b) => a.avg - b.avg)[0];
      parts.push(T('an.h.grp', { g: link('group', g.group, I18n.person(g.group)), avg: f1(g.avg) }));
    }
    el.innerHTML = parts.join(' ');
  }
  function scopeText() {
    return [state.group !== 'all' ? T('tx.group', { g: I18n.person(state.group) }) : T('tx.allGroups'),
            state.subject !== 'all' ? T('tx.subject', { s: I18n.subject(state.subject) }) : T('tx.allSubjects'),
            state.sem !== 'all' ? T('an.semN', { n: state.sem }) : T('tx.allSems'),
            ...['status', 'grade', 'q'].filter(k => state[k] && state[k] !== 'all').map(filterLabel)].join(', ');
  }
  function renderText(list) {
    const f = filt(), s = Data.summary(list, f);
    if (!s.n) { $('analysis').innerHTML = '<p>' + esc(T('an.noData')) + '</p>'; return; }
    let h = '<p>' + T('tx.sample', { scope: esc(scopeText()), n: s.n, avg: f1(s.avg), letter: Data.letter(s.avg), risk: Data.RISK, pass: f1(s.passShare) }) + '</p>';
    if (state.subject === 'all' && s.subjects.length > 1)
      h += '<p>' + T('tx.subjects', { best: esc(I18n.subject(s.bestSubject.subject)), bestAvg: f1(s.bestSubject.avg),
        worst: esc(I18n.subject(s.worstSubject.subject)), worstAvg: f1(s.worstSubject.avg), gap: f1(s.bestSubject.avg - s.worstSubject.avg) }) + '</p>';
    h += '<p>' + T('tx.risk', { r: s.risk.length, n: s.n, share: f1(s.riskShare) }) +
      (s.risk.length ? T('tx.riskLow', { name: esc(I18n.person(s.risk[0].st.name)), avg: f1(s.risk[0].avg) }) : '') + '.</p>';
    const pie = pieData(list, f);
    h += '<p>' + T('tx.pie', { parts: Data.STATUS_KEYS.map(k => T('st.' + k) + ' — ' + pie.d[k] + ' (' + f1(pie.total ? pie.d[k] / pie.total * 100 : 0) + '%)').join('; ') }) + '</p>';
    if (s.sems.length > 1) {
      const t = s.trend, word = T(Math.abs(t) < 0.5 ? 'tx.stable' : t > 0 ? 'tx.up' : 'tx.down');
      h += '<p>' + T('tx.trendHead', { word, from: f1(s.sems[0].avg), s1: s.sems[0].sem, to: f1(s.sems[s.sems.length - 1].avg),
        s2: s.sems[s.sems.length - 1].sem, delta: (t >= 0 ? '+' : '') + f1(t) }) + '</p>';
    }
    h += '<p>' + T('tx.concl', { text: T(s.riskShare > 20 ? 'tx.c.high' : s.riskShare > 10 ? 'tx.c.mid' : 'tx.c.low'),
      focus: state.subject === 'all' ? T('tx.focus', { s: esc(I18n.subject(s.worstSubject.subject)) }) : '.' }) + '</p>';
    $('analysis').innerHTML = h;
  }

  /* ---------- Карточка студента (боковая панель) ---------- */
  let opener = null;                              // что вернуть в фокус при закрытии
  function renderStudent() {
    const st = Data.students.find(x => x.id === state.student), box = $('student');
    $('scrim').hidden = $('student').hidden = !st;
    document.body.classList.toggle('has-student', !!st);   // на широком экране сдвигаем содержимое, чтобы панель не закрывала таблицу
    $('stuClose').setAttribute('aria-label', T('stu.close'));
    if (!st) return;
    const f = { subject: 'all', sem: state.sem };
    const avg = Data.studentAvg(st, f), key = Data.statusKey(avg);
    box.setAttribute('aria-label', T('stu.aria', { name: I18n.person(st.name) }));
    $('stuName').textContent = I18n.person(st.name);
    $('stuMeta').innerHTML = esc(I18n.person(st.group)) + ' · <strong>' + f1(avg) + '</strong> (' + Data.letter(avg) + ') ' +
      '<span class="badge ' + CLS[key] + '">' + esc(Data.status(avg)) + '</span>';
    // Оценки по предметам: полоса со штрихом порога; цвет полосы — статус этого значения
    const subs = Data.studentSubjects(st, state.sem).filter(x => x.avg);
    let h = '<h3>' + esc(T('stu.bySubj')) + '</h3><ul class="subj-bars">' + subs.map(x =>
      '<li' + (x.subject === state.subject ? ' class="sel"' : '') + '><span>' + esc(I18n.subject(x.subject)) + '</span>' +
      '<span class="track"><i style="width:' + x.avg.toFixed(1) + '%;background:' + scaleColor(Data.statusKey(x.avg)) + '"></i><b style="left:' + Data.RISK + '%"></b></span>' +
      '<span class="num">' + Math.round(x.avg) + '</span></li>').join('') + '</ul>';
    // Мини-график по семестрам (SVG, без Chart.js): линия среднего балла студента и пунктир порога
    const sems = Data.studentSemesters(st, 'all');
    if (sems.length) {
      const W = 260, H = 96, px = 18, py = 12, lo = 30, hi = 100;
      const X = i => px + (sems.length > 1 ? i * (W - 2 * px) / (sems.length - 1) : (W - 2 * px) / 2);
      const Y = v => py + (hi - v) / (hi - lo) * (H - 2 * py - 10);
      const pts = sems.map((x, i) => X(i).toFixed(1) + ',' + Y(x.avg).toFixed(1)).join(' ');
      const list = sems.map(x => T('an.semShort', { n: x.sem }) + ' ' + f1(x.avg)).join(', ');
      h += '<h3>' + esc(T('stu.trend')) + '</h3><svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(T('stu.trendAria', { list })) + '">' +
        '<line x1="' + px + '" x2="' + (W - px) + '" y1="' + Y(Data.RISK) + '" y2="' + Y(Data.RISK) + '" class="thr"/>' +
        '<text x="' + (W - px) + '" y="' + (Y(Data.RISK) - 3) + '" text-anchor="end" class="lab">' + esc(T('stu.thr', { v: Data.RISK })) + '</text>' +
        '<polyline points="' + pts + '" class="ln"/>' +
        sems.map((x, i) => '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(x.avg).toFixed(1) + '" r="3.5" class="pt"/>' +
          '<text x="' + X(i).toFixed(1) + '" y="' + (H - 2) + '" text-anchor="middle" class="lab">' + x.sem + '</text>').join('') + '</svg>';
    }
    const gAvg = Data.avg(Data.filter({ group: st.group }).map(x => Data.studentAvg(x, f)));
    h += '<p class="note">' + esc(T('stu.group', { g: I18n.person(st.group), avg: f1(gAvg) })) + '</p>';
    $('stuBody').innerHTML = h;
    $('stuOut').innerHTML = '';                   // старая рекомендация относилась к прежним числам/порогу
  }
  function openStudent(id, from) {
    opener = from || document.activeElement;
    Store.set({ student: id }, true);
    $('stuClose').focus();
  }
  function closeStudent() {
    const id = state.student;
    Store.set({ student: null }, true);
    // таблица перерисовывается, поэтому ищем кнопку строки заново по id студента
    const back = $('tbody').querySelector('tr[data-id="' + id + '"] .rowbtn') || (document.contains(opener) ? opener : null);
    if (back) back.focus();
  }

  /* ---------- Ассистент ---------- */
  const paintMode = () => { $('agentMode').textContent = T(AIAgent.hasKey() ? 'ag.mode.llm' : 'ag.mode.local'); };
  const bot = Chatbot.mount($('paneAsk'), () => filt());   // вкладка «Вопросы»: чат-бот видит те же фильтры
  function selectTab(which) {
    const a = which === 'analyse';
    $('tabAnalyse').setAttribute('aria-selected', a); $('tabAsk').setAttribute('aria-selected', !a);
    $('tabAnalyse').tabIndex = a ? 0 : -1; $('tabAsk').tabIndex = a ? -1 : 0;
    $('paneAnalyse').hidden = !a; $('paneAsk').hidden = a;
  }

  /* ---------- Общая перерисовка: ЕДИНСТВЕННОЕ место, где обновляется экран ---------- */
  let liveTimer;
  function render() {
    const list = Store.list();
    fillSelectValues();
    renderChips(); renderHeadline(list); renderTable(list); renderCharts(); renderText(list); renderStudent();
    $('agentOut').innerHTML = '';                 // ответ агента относился к прежним фильтрам/порогу
    bot.refresh();                                // подсказки бота подстраиваются под фильтры
    $('thrLabel').textContent = T('set.thr', { v: Data.RISK });
    $('thrSum').textContent = T('set.sum', { v: Data.RISK });
    $('thrReset').textContent = T('set.thr.reset', { v: Data.RISK0 });
    clearTimeout(liveTimer);                      // озвучиваем итог выборки для скринридера (с задержкой при перетаскивании ползунка)
    liveTimer = setTimeout(() => { $('live').textContent = T('live.update', { n: list.length, r: Data.riskList(list, filt()).length }); }, 500);
  }
  function fillSelectValues() {
    $('fGroup').value = state.group; $('fSubject').value = state.subject; $('fSem').value = state.sem;
    $('fStatus').value = state.status; $('fGrade').value = state.grade;
    if (document.activeElement !== $('fSearch')) $('fSearch').value = state.q;
  }
  Store.subscribe(render);

  /* ---------- Экспорт в Excel (SheetJS) ----------
     Книга состоит из 4 листов и строится из ТЕКУЩЕЙ выборки (поиск + все фильтры):
       1) «Студенты»      — то же, что в таблице, но все страницы, а не только текущая;
       2) «Оценки»        — по строке на оценку (ФИО, Группа, Предмет, Семестр, Балл) — формат, который понимает загрузка CSV;
       3) «Сводка»        — ключевые показатели и текст выборки;
       4) «Данные графиков» — числа всех четырёх диаграмм, включая круговую.
     Названия листов и заголовки — на текущем языке сайта. */
  function fitCols(ws, aoa) {
    const w = [];
    aoa.forEach(row => row.forEach((v, i) => { const l = v == null ? 0 : String(v).length; w[i] = Math.max(w[i] || 8, Math.min(l + 2, 48)); }));
    ws['!cols'] = w.map(wch => ({ wch }));
  }
  const r1 = x => Math.round(x * 10) / 10;
  function sheetFrom(aoa, filter) {
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    fitCols(ws, aoa);
    if (filter && aoa.length > 1) ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: aoa.length - 1, c: aoa[0].length - 1 } }) };
    return ws;
  }
  function exportXlsx() {
    const msg = $('exportMsg'), show = (cls, text) => { msg.hidden = false; msg.className = cls; msg.textContent = text; };
    if (typeof XLSX === 'undefined') { show('msg-err', T('ex.err', { m: T('ex.noLib') })); return; }
    try {
      const f = filt(), list = Store.list();
      if (!list.length) { show('msg-err', T('ex.empty')); return; }
      const { rows, cols } = sortedRows(list);
      const subCols = cols.filter(c => c.key.startsWith('s:'));
      const subs = state.subject === 'all' ? Data.subjects : [state.subject];
      const sems = state.sem === 'all' ? Data.semesters : [+state.sem];

      // 1) Студенты
      const sStud = [[T('an.col.name'), T('an.col.group'), ...subCols.map(c => c.label), T('an.col.avg'), T('an.col.letter'), T('an.col.status')]];
      rows.forEach(r => sStud.push([
        I18n.person(r.st.name), I18n.person(r.st.group),
        ...subCols.map(c => { const v = c.val(r); return v < 0 ? null : r1(v); }),
        r.avg ? r1(r.avg) : null, r.avg ? Data.letter(r.avg) : null, r.avg ? Data.status(r.avg) : null
      ]));

      // 2) Оценки (длинный формат)
      const sGr = [[T('an.col.name'), T('an.col.group'), T('ex.col.subject'), T('ex.col.sem'), T('ex.col.score')]];
      rows.forEach(r => subs.forEach(s => sems.forEach(k => {
        const v = (r.st.scores[s] || [])[k - 1];
        if (Number.isFinite(v)) sGr.push([I18n.person(r.st.name), I18n.person(r.st.group), I18n.subject(s), k, v]);
      })));

      // 3) Сводка
      const sum = Data.summary(list, f), pie = pieData(list, f);
      const sSum = [[T('ex.metric'), T('ex.value')],
        [T('ex.m.scope'), scopeText()],
        [T('ex.m.date'), new Date().toLocaleString(I18n.locale)],
        [T('ex.m.n'), sum.n],
        [T('ex.m.avg'), r1(sum.avg)],
        [T('ex.m.pass'), r1(sum.passShare)],
        [T('ex.m.thr'), Data.RISK],   // порог на момент экспорта
        [T('ex.m.risk'), sum.risk.length],
        [T('ex.m.riskShare'), r1(sum.riskShare)]];
      if (sum.n) {
        sSum.push([T('ex.m.top'), I18n.person(sum.top.st.name) + ' (' + r1(sum.top.avg) + ')']);
        if (sum.bestSubject) sSum.push([T('ex.m.best'), I18n.subject(sum.bestSubject.subject) + ' (' + r1(sum.bestSubject.avg) + ')'],
          [T('ex.m.worst'), I18n.subject(sum.worstSubject.subject) + ' (' + r1(sum.worstSubject.avg) + ')']);
        if (sum.sems.length > 1) sSum.push([T('ex.m.trend'), r1(sum.trend)]);
      }

      // 4) Данные графиков
      const dist = Data.distribution(list, f), subjAvg = Data.subjectAverages(list, f), semAvg = Data.semesterAverages(list, f);
      const sCh = [];
      const block = (title, head, body) => { if (sCh.length) sCh.push([]); sCh.push([title], head, ...body); };
      block(T('ex.t.dist'), [T('an.col.letter'), T('ex.col.count')], Object.entries(dist));
      block(T('ex.t.subj'), [T('ex.col.subject'), T('ch.avgSeries')], subjAvg.filter(x => x.avg).map(x => [I18n.subject(x.subject), r1(x.avg)]));
      block(T('ex.t.trend'), [T('ex.col.sem'), T('ch.avgSeries')], semAvg.filter(x => x.avg).map(x => [x.sem, r1(x.avg)]));
      block(T('ex.t.pie'), [T('an.col.status'), T('ex.col.count'), T('ex.col.share')],
        Data.STATUS_KEYS.map(k => [T('st.' + k), pie.d[k], r1(pie.total ? pie.d[k] / pie.total * 100 : 0)]));

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, sheetFrom(sStud, true), T('ex.s.students'));
      XLSX.utils.book_append_sheet(wb, sheetFrom(sGr, true), T('ex.s.grades'));
      XLSX.utils.book_append_sheet(wb, sheetFrom(sSum, false), T('ex.s.summary'));
      XLSX.utils.book_append_sheet(wb, sheetFrom(sCh, false), T('ex.s.charts'));
      const d = new Date(), pad = n => String(n).padStart(2, '0');
      const name = 'performance_' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '_' + I18n.lang + '.xlsx';
      XLSX.writeFile(wb, name);
      show('msg-ok', T('ex.ok', { f: name, n: rows.length }));
    } catch (err) { show('msg-err', T('ex.err', { m: err.message })); }
  }
  window.__exportXlsx = exportXlsx;   // для проверки в консоли

  /* ---------- События ---------- */
  $('fSearch').addEventListener('input', e => Store.set({ q: e.target.value }));
  [['fGroup', 'group'], ['fSubject', 'subject'], ['fSem', 'sem'], ['fStatus', 'status'], ['fGrade', 'grade']].forEach(([id, k]) =>
    $(id).addEventListener('change', e => Store.set({ [k]: e.target.value })));
  $('chips').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'chipClear') Store.reset(); else Store.set({ [b.dataset.k]: 'all' });
    const nb = $('chips').querySelector('button'); if (nb) nb.focus(); else $('fSearch').focus();
  });
  $('headline').addEventListener('click', e => { const b = e.target.closest('button.lnk'); if (b) Store.set({ [b.dataset.k]: b.dataset.v }); });
  $('thead').addEventListener('click', e => {
    const b = e.target.closest('button[data-key]'); if (!b) return;
    if (state.sortKey === b.dataset.key) Store.set({ sortDir: -state.sortDir }, true);
    else Store.set({ sortKey: b.dataset.key, sortDir: 1 }, true);
  });
  $('pager').addEventListener('click', e => {
    const b = e.target.closest('button[data-p]'); if (!b || b.disabled) return;
    Store.set({ page: +b.dataset.p }, true);
  });
  $('tbody').addEventListener('click', e => {                 // клик по строке (или по имени с клавиатуры) открывает карточку
    const tr = e.target.closest('tr[data-id]'); if (!tr) return;
    openStudent(+tr.dataset.id, tr.querySelector('.rowbtn'));
  });
  $('exportXlsx').addEventListener('click', exportXlsx);
  $('stuClose').addEventListener('click', closeStudent);
  $('scrim').addEventListener('click', closeStudent);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && state.student) closeStudent(); });
  $('stuDo').addEventListener('click', async () => {         // «Что делать?» — агент по одному студенту
    const st = Data.students.find(x => x.id === state.student); if (!st) return;
    const btn = $('stuDo'); btn.disabled = true; btn.textContent = T('stu.doing');
    const res = await AIAgent.analyzeStudent(st);
    $('stuOut').innerHTML = res.html;
    btn.disabled = false; btn.textContent = T('stu.do');
  });

  // Порог риска: ползунок меняет Data.RISK, и render() пересчитывает всё сразу
  $('thr').value = Data.RISK;
  $('thr').addEventListener('input', e => { Data.RISK = +e.target.value; Store.set({}, true); });
  $('thrReset').addEventListener('click', () => { Data.RISK = Data.RISK0; $('thr').value = Data.RISK; Store.set({}, true); });

  // Вкладки ассистента (стрелки переключают, как в стандартном шаблоне ARIA tabs)
  $('tabAnalyse').addEventListener('click', () => selectTab('analyse'));
  $('tabAsk').addEventListener('click', () => selectTab('ask'));
  $('paneAnalyse').parentElement.querySelector('[role=tablist]').addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const a = $('tabAnalyse').getAttribute('aria-selected') === 'true';
    selectTab(a ? 'ask' : 'analyse'); $(a ? 'tabAsk' : 'tabAnalyse').focus();
  });
  $('apiKey').addEventListener('input', e => { AIAgent.setKey(e.target.value); paintMode(); bot.refresh(); });   // ключ хранится в sessionStorage вкладки
  $('agentRun').addEventListener('click', async () => {
    const btn = $('agentRun'); btn.disabled = true; btn.textContent = T('ag.running');
    const res = await AIAgent.analyze(Store.list(), filt());
    $('agentOut').innerHTML = res.html;
    btn.disabled = false; btn.textContent = T('ag.run');
  });

  /* ---------- Загрузка своего CSV ---------- */
  $('csvFile').addEventListener('change', e => {
    const file = e.target.files[0], msg = $('csvMsg'); if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const r = Data.parseCSV(reader.result);
        Data.setStudents(r.students, r.subjects, r.groups, r.semesters);
        Object.values(charts).forEach(c => c.destroy()); charts = {};
        fillSelects();
        window.dispatchEvent(new Event('data:replaced'));      // main.js меняет значок «Демо-данные» на «Ваш CSV»
        Store.set(Object.assign({}, Store.DEFAULTS, { student: null, sortKey: 'avg', sortDir: 1 }));
        msg.className = 'msg-ok'; msg.textContent = T('an.csvOk', { n: r.students.length, s: r.subjects.length });
      } catch (err) { msg.className = 'msg-err'; msg.textContent = T('an.csvErr', { m: err.message }); }
    };
    reader.readAsText(file, 'UTF-8');
  });

  /* Смена темы: цвета графиков читаются из CSS-переменных при создании, поэтому пересоздаём их */
  window.addEventListener('theme:changed', () => {
    if (typeof Chart === 'undefined') return;
    Chart.defaults.color = css('--ink-2'); Chart.defaults.borderColor = css('--rule');
    Object.values(charts).forEach(c => c.destroy()); charts = {};
    renderCharts();
  });

  /* ---------- Смена языка ---------- */
  I18n.onChange(() => {
    fillSelects(); render(); paintMode();
    $('exportMsg').hidden = true; $('csvMsg').textContent = '';
  });

  /* ---------- Старт: фильтры из адреса (?status=risk&subject=...) — так работают карточки «Сценариев» ---------- */
  const q = new URLSearchParams(location.search), preset = {};
  const valid = { group: Data.groups, subject: Data.subjects, sem: Data.semesters.map(String), status: Data.STATUS_KEYS, grade: ['A', 'B', 'C', 'D', 'F'] };
  Object.keys(valid).forEach(k => { if (valid[k].includes(q.get(k))) preset[k] = q.get(k); });
  if (q.get('q')) preset.q = q.get('q');
  Object.assign(state, preset);
  if (Chart_ok()) { Chart.defaults.font.family = "Onest, system-ui, sans-serif"; Chart.defaults.color = css('--ink-2'); Chart.defaults.borderColor = css('--rule'); if (reduced) Chart.defaults.animation = false; }
  function Chart_ok() { return typeof Chart !== 'undefined'; }
  if (AIAgent.hasKey()) $('apiKey').value = AIAgent.getKey();   // ключ, введённый на другой странице этой вкладки
  fillSelects(); paintMode(); render();

  /* «Сбросить» в пустой таблице */
  $('tbody').addEventListener('click', e => { if (e.target.closest('[data-reset]')) Store.reset(); });

  /* Плавающая кнопка «Спросить ИИ»: ассистент стоит в самом низу страницы, кнопка ведёт к нему
     и прячется, пока ассистент уже на экране. */
  function scrollToAssistant() {
    document.querySelector('.assistant').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  }
  const fab = $('askFab');
  fab.addEventListener('click', () => {
    selectTab('ask'); scrollToAssistant();
    setTimeout(() => { const i = $('paneAsk').querySelector('input'); if (i) i.focus({ preventScroll: true }); }, reduced ? 0 : 450);
  });
  if ('IntersectionObserver' in window)
    new IntersectionObserver(es => { fab.hidden = es[0].isIntersecting; }, { threshold: 0.25 }).observe(document.querySelector('.assistant'));

  /* Вопрос ИИ из «Сценариев»: ?ask=N открывает вкладку «Вопросы» и сразу задаёт вопрос сценария N.
     Ключ сохраняется в sessionStorage, поэтому после перехода из «Сценариев» отвечает LLM сразу.
     Если ключа ещё нет, отвечают правила JS, а когда пользователь вставит ключ (поле теряет фокус),
     тот же вопрос задаётся ещё раз — уже LLM. */
  const askN = q.get('ask');
  if (/^[1-8]$/.test(askN)) {
    const sq = T('sc.' + askN + '.q');
    let scenarioQ = AIAgent.hasKey() ? '' : sq;   // повторный вопрос нужен, только если ключа при входе не было
    selectTab('ask');
    bot.ask(sq);
    scrollToAssistant();
    $('apiKey').addEventListener('change', () => {
      if (scenarioQ && AIAgent.hasKey()) { bot.ask(scenarioQ); scenarioQ = ''; }
    });
  }
});
