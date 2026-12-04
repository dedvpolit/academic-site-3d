/* =====================================================================
   data.js — ДАННЫЕ И ФУНКЦИИ АНАЛИЗА (общие для всех страниц)
   ВАЖНО: данные ниже СИНТЕТИЧЕСКИЕ (сгенерированы программно, фамилии
   вымышленные). В реальном проекте их заменил бы импорт CSV/Excel из
   деканата — для этого на странице Analytics есть загрузка CSV.
   Формат CSV: ФИО;Группа;Предмет;Семестр;Балл   (по строке на оценку)
   ===================================================================== */
(function () {
  // --- 1. Генератор псевдослучайных чисел с фиксированным seed:
  // при каждом открытии сайта данные одинаковые (удобно для защиты).
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rnd = mulberry32(2026);
  // Нормальное распределение (Box–Muller): оценки похожи на реальные
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());

  // --- 2. Справочники
  const subjects = ['Математика', 'Информатика', 'Экономика', 'Статистика',
                    'Английский язык', 'Менеджмент', 'Право'];
  const groups = ['ИС-21', 'ИС-22', 'ЭК-21', 'МН-21'];
  const subjOffset = [-4, 4, 1, -3, 3, 2, -2];   // «сложность» предметов
  const groupOffset = [-1.5, 2, 0, -3];          // уровень групп

  const mSur = ['Абдрахманов', 'Сериков', 'Ким', 'Петров', 'Нурланов', 'Громов',
                'Иманов', 'Волков', 'Касымов', 'Орлов', 'Тулегенов', 'Белов'];
  const mNam = ['Данияр', 'Арман', 'Алексей', 'Максим', 'Ерлан', 'Дмитрий',
                'Нурсултан', 'Иван', 'Тимур', 'Артём', 'Али', 'Кирилл'];
  const fSur = ['Ахметова', 'Смирнова', 'Пак', 'Жумабаева', 'Козлова', 'Оспанова',
                'Захарова', 'Байжанова', 'Новикова', 'Мукашева', 'Лебедева', 'Сатпаева'];
  const fNam = ['Айгерим', 'Анна', 'Динара', 'Мария', 'Алина', 'Ксения',
                'Томирис', 'Елена', 'Аружан', 'Софья', 'Мадина', 'Виктория'];

  // --- 3. Генерация 48 студентов × 7 предметов × 4 семестра
  const students = [];
  for (let i = 0; i < 48; i++) {
    const male = i % 2 === 0, k = Math.floor(i / 2);       // k = 0..23
    const sur = (male ? mSur : fSur)[k % 12];
    const nam = (male ? mNam : fNam)[(k + Math.floor(k / 12) * 5) % 12];
    const g = i % 4;
    let ability = 73 + gauss() * 9 + groupOffset[g];
    if (i % 9 === 4) ability -= 18;                         // «слабые» студенты → зона риска
    const scores = {};
    subjects.forEach((s, si) => {
      scores[s] = [0, 1, 2, 3].map(sem => {
        const v = ability + subjOffset[si] + sem * 1.2 + gauss() * 5;
        return Math.max(20, Math.min(100, Math.round(v)));
      });
    });
    students.push({ id: i + 1, name: sur + ' ' + nam, group: groups[g], scores });
  }

  // --- 4. Единый объект Data
  const Data = {
    subjects, groups, semesters: [1, 2, 3, 4], students,
    RISK: 60,    // порог «зоны риска»: средний балл ниже этого значения (ползунок на Analytics меняет его на лету)
    RISK0: 60,   // значение по умолчанию (для кнопки «по умолчанию» и страницы Methodology)
    CUT: { good: 75, top: 90 },   // границы статусов «хорошо» и «отлично»
    MAX: 100,    // максимум шкалы
    // Шкала буквенных оценок: [минимальный балл, оценка]. Единственное место, где она задана.
    SCALE: [[95, 'A'], [90, 'A-'], [85, 'B+'], [80, 'B'], [75, 'B-'],
            [70, 'C+'], [65, 'C'], [60, 'C-'], [55, 'D+'], [50, 'D']],

    letter(s) {
      for (const [min, l] of Data.SCALE) if (s >= min) return l;
      return 'F';
    },
    // Текст шкалы для чат-бота, собирается из SCALE: «A — 90–100, B — 75–89, …»
    scaleText() {
      const mins = {};
      Data.SCALE.forEach(([m, l]) => { mins[l[0]] = Math.min(mins[l[0]] === undefined ? Infinity : mins[l[0]], m); });
      const order = Object.keys(mins); let hi = Data.MAX;
      const parts = order.map(g => { const t = g + ' — ' + mins[g] + '–' + hi; hi = mins[g] - 1; return t; });
      parts.push('F — ' + (window.I18n ? I18n.t('scale.below') : 'ниже') + ' ' + mins[order[order.length - 1]]);
      return parts.join(', ');
    },
    letterGroup(s) { return Data.letter(s)[0]; },            // A, B, C, D, F
    // Ключ статуса ('risk' | 'ok' | 'good' | 'top') — не зависит от языка
    statusKey(avg) {
      if (avg < Data.RISK) return 'risk';
      if (avg < Data.CUT.good) return 'ok';
      if (avg < Data.CUT.top) return 'good';
      return 'top';
    },
    STATUS_KEYS: ['risk', 'ok', 'good', 'top'],
    // Подпись статуса на текущем языке
    status(avg) { return window.I18n ? I18n.t('st.' + Data.statusKey(avg)) : Data.statusKey(avg); },
    avg(a) { return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0; },

    // Оценки студента с учётом фильтра предмета/семестра (f.subject, f.sem)
    scores(st, f) {
      f = f || {};
      const subs = !f.subject || f.subject === 'all' ? Data.subjects : [f.subject];
      const out = [];
      subs.forEach(s => (st.scores[s] || []).forEach((v, i) => {
        if ((!f.sem || f.sem === 'all' || +f.sem === i + 1) && Number.isFinite(v)) out.push(v);
      }));
      return out;
    },
    studentAvg(st, f) { return Data.avg(Data.scores(st, f)); },

    // Фильтр студентов: поиск по ФИО, группа, статус и буква оценки.
    // Статус и буква считаются по среднему студента с учётом предмета/семестра (f.subject, f.sem),
    // поэтому таблица, графики, текст, агент и бот всегда получают один и тот же список.
    filter(f) {
      f = f || {};
      const q = (f.q || '').trim().toLowerCase();
      let list = Data.students.filter(st =>
        (!q || st.name.toLowerCase().includes(q) ||
          (window.I18n && I18n.person(st.name).toLowerCase().includes(q))) &&   // поиск работает и по латинице
        (!f.group || f.group === 'all' || st.group === f.group));
      const on = v => v && v !== 'all';
      if (on(f.status) || on(f.grade)) list = list.filter(st => {
        if (!Data.scores(st, f).length) return false;
        const a = Data.studentAvg(st, f);
        return (!on(f.status) || Data.statusKey(a) === f.status) && (!on(f.grade) || Data.letterGroup(a) === f.grade);
      });
      return list;
    },
    // Средний балл студента по каждому предмету (карточка студента); sem — семестр или 'all'
    studentSubjects(st, sem) {
      return Data.subjects.map(s => ({ subject: s, avg: Data.avg(Data.scores(st, { subject: s, sem })) }));
    },
    // Средний балл студента по семестрам (мини-график в карточке)
    studentSemesters(st, subject) {
      return Data.semesters.map(k => ({ sem: k, avg: Data.avg(Data.scores(st, { subject, sem: k })) })).filter(x => x.avg);
    },
    // Изменение среднего балла по каждому предмету: последний семестр минус первый
    subjectChanges(list) {
      const a = Data.semesters[0], b = Data.semesters[Data.semesters.length - 1];
      return Data.subjects.map(s => ({
        subject: s,
        delta: Data.avg(list.flatMap(st => Data.scores(st, { subject: s, sem: b }))) -
               Data.avg(list.flatMap(st => Data.scores(st, { subject: s, sem: a })))
      })).filter(x => Number.isFinite(x.delta)).sort((x, y) => x.delta - y.delta);
    },

    // Средний балл по каждому предмету (для графика 2)
    subjectAverages(list, f) {
      return Data.subjects.map(s => ({
        subject: s,
        avg: Data.avg(list.flatMap(st => Data.scores(st, { subject: s, sem: f && f.sem })))
      }));
    },
    // Средний балл по семестрам (для графика 3)
    semesterAverages(list, f) {
      return Data.semesters.map(k => ({
        sem: k,
        avg: Data.avg(list.flatMap(st => Data.scores(st, { subject: f && f.subject, sem: k })))
      }));
    },
    // Распределение студентов по буквенным оценкам (для графика 1)
    distribution(list, f) {
      const d = { A: 0, B: 0, C: 0, D: 0, F: 0 };
      list.forEach(st => { if (Data.scores(st, f).length) d[Data.letterGroup(Data.studentAvg(st, f))]++; });
      return d;
    },
    // Распределение студентов по статусам (для круговой диаграммы и экспорта)
    statusDistribution(list, f) {
      const d = { risk: 0, ok: 0, good: 0, top: 0 };
      list.forEach(st => { if (Data.scores(st, f).length) d[Data.statusKey(Data.studentAvg(st, f))]++; });
      return d;
    },
    riskList(list, f) {
      return list.map(st => ({ st, avg: Data.studentAvg(st, f) }))
                 .filter(x => x.avg && x.avg < Data.RISK).sort((a, b) => a.avg - b.avg);
    },
    groupAverages(list, f) {
      return Data.groups.map(g => ({
        group: g, avg: Data.avg(list.filter(s => s.group === g).flatMap(s => Data.scores(s, f)))
      })).filter(x => x.avg);
    },
    // Сводка — ею пользуются аналитический текст, агент и чат-бот
    summary(list, f) {
      const ranked = list.map(st => ({ st, avg: Data.studentAvg(st, f) })).filter(x => x.avg)
                         .sort((a, b) => b.avg - a.avg);
      const subj = Data.subjectAverages(list, f).filter(x => x.avg).sort((a, b) => b.avg - a.avg);
      const sems = Data.semesterAverages(list, f).filter(x => x.avg);
      const risk = Data.riskList(list, f);
      return {
        n: ranked.length,
        avg: Data.avg(ranked.map(x => x.avg)),
        risk, riskShare: ranked.length ? risk.length / ranked.length * 100 : 0,
        passShare: ranked.length ? 100 - risk.length / ranked.length * 100 : 0,
        top: ranked[0], bottom: ranked[ranked.length - 1],
        bestSubject: subj[0], worstSubject: subj[subj.length - 1], subjects: subj,
        sems, trend: sems.length > 1 ? sems[sems.length - 1].avg - sems[0].avg : 0,
        groupAvgs: Data.groupAverages(list, f)
      };
    },

    // Подмена набора данных (например, после загрузки CSV)
    setStudents(arr, subs, grps, sems) {
      Data.students = arr; Data.subjects = subs; Data.groups = grps; Data.semesters = sems;
    },
    // Разбор CSV: ФИО;Группа;Предмет;Семестр;Балл
    parseCSV(text) {
      const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
      if (!lines.length) throw new Error(window.I18n ? I18n.t('csv.empty') : 'Файл пустой');
      const sep = lines[0].includes(';') ? ';' : ',';
      const map = new Map(), subs = [], grps = [];
      let maxSem = 1, ok = 0;
      lines.forEach(line => {
        const c = line.split(sep).map(x => x.trim().replace(/^"|"$/g, ''));
        const sem = parseInt(c[3], 10), sc = parseFloat((c[4] || '').replace(',', '.'));
        if (c.length < 5 || !Number.isFinite(sem) || !Number.isFinite(sc)) return;   // заголовок/мусор
        const key = c[0] + '|' + c[1];
        if (!map.has(key)) map.set(key, { id: map.size + 1, name: c[0], group: c[1], scores: {} });
        const st = map.get(key);
        (st.scores[c[2]] = st.scores[c[2]] || [])[sem - 1] = Math.max(0, Math.min(100, sc));
        if (!subs.includes(c[2])) subs.push(c[2]);
        if (!grps.includes(c[1])) grps.push(c[1]);
        maxSem = Math.max(maxSem, sem); ok++;
      });
      if (!ok) throw new Error(window.I18n ? I18n.t('csv.none') : 'Не найдено ни одной строки формата ФИО;Группа;Предмет;Семестр;Балл');
      return { students: [...map.values()], subjects: subs, groups: grps.sort(),
               semesters: Array.from({ length: maxSem }, (_, i) => i + 1) };
    }
  };
  window.Data = Data;
})();
