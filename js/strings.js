/* =====================================================================
   strings.js — НОВЫЕ строки интерфейса «стола куратора» (ru / en / kk).
   Подключается сразу после i18n.js и добавляет ключи через I18n.extend().
   Правило: каждый ключ есть во всех трёх языках (проверяет tools/check-i18n.js).
   В казахском тексте к числам не приклеиваем окончания: число и слово разделены.
   ===================================================================== */
I18n.extend({
ru: {
  'theme.toDark': 'Включить тёмную тему', 'theme.toLight': 'Включить светлую тему',
  'nav.home': 'Главная', 'nav.analytics': 'Аналитика', 'nav.gallery': 'Сценарии', 'nav.about': 'Методика', 'nav.contact': 'Контакты',
  'title.index': 'Главная — Успеваемость.ai', 'title.about': 'Методика — Успеваемость.ai', 'title.analytics': 'Аналитика — Успеваемость.ai',
  'title.gallery': 'Сценарии — Успеваемость.ai', 'title.contact': 'Контакты — Успеваемость.ai',
  'desc.index': 'Стол куратора: кто в зоне риска, почему и что делать',
  'desc.about': 'Как считается риск, шкала оценок, откуда данные и какие AI-компоненты используются',
  'desc.analytics': 'Таблица студентов, графики, аналитический текст и ассистент: найти проблему и получить рекомендацию',
  'desc.gallery': 'Типовые сценарии куратора и преподавателя с готовыми фильтрами',
  'desc.contact': 'Форма обратной связи и связь с автором',

  'demo.badge': 'Демо-данные', 'demo.csv': 'Ваш CSV',
  'demo.tip': 'Данные синтетические (js/data.js). Свой CSV можно загрузить в меню «Данные и настройки» на странице «Аналитика».',
  'mus.btn': 'Фоновая AI-музыка', 'mus.title': 'Фоновая AI-музыка',

  // Главная
  'home.h1.drop': 'В зоне риска {r} из {n} студентов. Сильнее всего снизился балл по предмету: {s}',
  'home.h1.weak': 'В зоне риска {r} из {n} студентов. Самый низкий средний балл — по предмету: {s}',
  'home.lead': 'Стол куратора: общая картина, проблемные места, карточка студента и рекомендация, что делать дальше.',
  'home.cta': 'Разобраться',
  'home.f.avg': 'средний балл', 'home.f.risk': 'студентов в зоне риска', 'home.f.trend': 'изменение среднего балла, семестры 1–{n}',
  'home.video.h': 'Как читать панель',
  'home.video.p': 'Короткое видео с AI-аватаром: что где находится на странице «Аналитика».',
  'gal.video.label': 'Видео с AI-аватаром: как читать панель',
  'gal.video.missing': 'Видео появится здесь (файл assets/video/avatar-ru.mp4 не найден).',

  // Аналитика
  'an.h1': 'Аналитика успеваемости',
  'an.h.risk': 'В зоне риска {r} из {n} студентов (средний балл ниже {risk}).',
  'an.h.risk0': 'В выборке нет студентов в зоне риска (порог — {risk}).',
  'an.h.subj': 'Слабее всего — {s} ({avg}).',
  'an.h.subjOne': 'Выбран предмет {s}: средний балл {avg}.',
  'an.h.grp': 'Ниже всех средний балл в группе {g} ({avg}).',
  'an.hint': 'Названия предметов и групп в тексте — кнопки: нажмите, чтобы отфильтровать таблицу.',
  'an.more': 'Полный текст анализа',
  'an.status': 'Статус', 'an.grade': 'Оценка', 'an.allStatuses': 'Все статусы', 'an.allGrades': 'Все оценки',
  'chip.q': 'Поиск: {v}', 'chip.group': 'Группа: {v}', 'chip.subject': 'Предмет: {v}', 'chip.sem': 'Семестр: {v}',
  'chip.status': 'Статус: {v}', 'chip.grade': 'Оценка: {v}',
  'chip.remove': 'Убрать фильтр: {v}', 'chip.none': 'Фильтры не заданы', 'chip.label': 'Активные фильтры',
  'set.h': 'Данные и настройки', 'set.sum': 'Порог {v}',
  'set.thr': 'Порог зоны риска: {v}',
  'set.thr.help': 'Студенты со средним баллом ниже порога попадают в зону риска. Ползунок пересчитывает таблицу, графики, текст, агента и бота.',
  'set.thr.reset': 'Вернуть {v}',
  'set.csv': 'Свой CSV', 'set.key': 'API-ключ LLM',
  'tb.hint': 'Нажмите на строку, чтобы открыть карточку студента.',
  'tb.open': 'Открыть карточку: {name}',
  'ch.hint': 'Нажмите на столбец или сектор, чтобы применить фильтр.',
  'ch.pie.aria': 'Круговая диаграмма статусов. Нажмите на сектор, чтобы отфильтровать таблицу.',
  'ex.m.thr': 'Порог зоны риска',
  'live.update': 'Выборка обновлена: {n} студентов, в зоне риска {r}.',

  // Карточка студента
  'stu.aria': 'Карточка студента: {name}', 'stu.close': 'Закрыть карточку',
  'stu.avg': 'Средний балл', 'stu.bySubj': 'Оценки по предметам', 'stu.trend': 'Динамика по семестрам',
  'stu.trendAria': 'Средний балл по семестрам: {list}', 'stu.thr': 'порог {v}',
  'stu.group': 'Средний балл группы {g}: {avg}',
  'stu.do': 'Что делать?', 'stu.doing': 'Анализирую…',

  // Агент (по студенту)
  'ag.st.h': 'Что делать: {name}',
  'ag.st.low': 'Слабые предметы: {list}.',
  'ag.st.r1': 'Назначить встречу: средний балл {avg} ниже порога {risk}.',
  'ag.st.r1ok': 'Средний балл {avg} не ниже порога {risk}: срочных мер не нужно.',
  'ag.st.r2': 'Разобрать предмет {s} ({avg}): это самый низкий балл студента.',
  'ag.st.r3neg': 'Балл снижается ({d} с 1-го по последний семестр): выяснить причину.',
  'ag.st.r3pos': 'Динамика положительная ({d}): поддержать и закрепить результат.',
  'ag.st.r4': 'Результат ниже среднего по группе {g} ({gavg}): предложить консультацию.',
  'ag.st.task': 'Ты помощник куратора. По данным одного студента дай 3–4 конкретных шага: что сделать куратору. Используй только переданные числа.',

  // Ассистент
  'as.h': 'Ассистент', 'as.tablist': 'Режим ассистента',
  'as.tab.analyse': 'Анализ', 'as.tab.ask': 'Вопросы',
  'as.analyse.p': 'Агент разбирает текущую выборку: те же фильтры и порог, что в таблице.',
  'as.sugg': 'Попробуйте спросить:', 'as.log': 'Диалог с ботом',
  'sg.risk': 'Кто в зоне риска?', 'sg.riskG': 'Кто в зоне риска в группе {g}?',
  'sg.worst': 'Какой предмет самый сложный?',
  'sg.top': 'Кто лучший студент?', 'sg.topS': 'Кто лучший студент: {s}?',
  'sg.avgG': 'Какой средний балл у группы {g}?', 'sg.avgS': 'Какой средний балл по предмету {s}?',
  'sg.cmp': 'Сравни группы', 'sg.gpa': 'Что такое GPA?',
  'cb.welcome': 'Здравствуйте! Спросите про зону риска, предметы, группы или лучших студентов. Отвечаю по данным текущей выборки.',

  // Сценарии
  'sc.h1': 'Сценарии', 'sc.lead': 'Типовые ситуации куратора и преподавателя. Выберите сценарий: откроется таблица с подходящим фильтром, а кнопка «Спросить ИИ» сразу задаст ИИ вопрос сценария.',
  'as.fab': 'Спросить ИИ', 'home.spark.cap': 'Средний балл по семестрам', 'home.spark.thr': 'порог риска {v}', 'home.spark.s': 'С{n}',
  'sc.open': 'Открыть в аналитике', 'sc.how': 'Как создано изображение', 'sc.aria': 'Сценарий: {t}',
  'about.r.img.t': 'Leonardo AI',
  'sc.tool': 'Инструмент: Leonardo AI',
  'sc.1.t': 'Еженедельный обзор риска', 'sc.1.d': 'Список студентов, у которых средний балл ниже порога.',
  'sc.2.t': 'Студент смотрит свои результаты', 'sc.2.d': 'Итоги последнего семестра: у кого что изменилось.',
  'sc.3.t': 'Куратор беседует со студентом', 'sc.3.d': 'Откройте карточку студента из зоны риска и получите рекомендацию.',
  'sc.4.t': 'Лекция по математике', 'sc.4.d': 'Самый сложный предмет: где просадка и у кого.',
  'sc.5.t': 'Подготовка к экзамену', 'sc.5.d': 'Студенты со статусом «удовлетворительно»: кого подтянуть до сессии.',
  'sc.6.t': 'Динамика группы', 'sc.6.d': 'Группа с самым низким средним баллом: как менялись оценки.',
  'sc.7.t': 'Отличники и ведомости', 'sc.7.d': 'Студенты со статусом «отлично» для итогов сессии.',
  'sc.8.t': 'Преподаватель проверяет работы', 'sc.8.d': 'Статистика: кто из студентов в зоне риска по предмету.',
  'sc.ask': 'Спросить ИИ', 'sc.q.h': 'Вопрос для ИИ:',
  'sc.1.q': 'Сколько студентов в зоне риска?', 'sc.2.q': 'Какая динамика по семестрам?', 'sc.3.q': 'Кого из зоны риска пригласить на беседу в первую очередь?', 'sc.4.q': 'Какой средний балл по математике?', 'sc.5.q': 'Какой предмет самый сложный?', 'sc.6.q': 'Какой средний балл у группы МН-21?', 'sc.7.q': 'Кто лучший студент?', 'sc.8.q': 'Сколько студентов в зоне риска по статистике?',

  // Методика
  'me.h1': 'Методика', 'me.lead': 'Как устроены расчёты и откуда берутся числа на экране.',
  'me.risk.h': 'Как считается риск',
  'me.risk.p': 'Средний балл студента — среднее арифметическое его оценок в выбранной выборке (предмет и семестр). Если он ниже порога, студент в зоне риска. По умолчанию порог {risk}; его меняет ползунок в меню «Данные и настройки».',
  'me.status.p': 'Статусы: зона риска — ниже порога; удовлетворительно — от порога до {good}; хорошо — от {good} до {top}; отлично — от {top}.',
  'me.scale.h': 'Шкала буквенных оценок', 'me.scale.cap': 'Буквенные оценки и минимальный балл',
  'me.scale.l': 'Оценка', 'me.scale.m': 'От (баллов)',
  'me.data.h': 'Откуда данные',
  'me.data.p': 'Данные синтетические: их генерирует js/data.js (фиксированное зерно, вымышленные фамилии), реальных студентов нет. Свой файл CSV (ФИО;Группа;Предмет;Семестр;Балл) загружается в меню «Данные и настройки».',
  'me.flow.h': 'Как данные попадают на экран',
  'me.flow.n1': 'Фильтры и порог', 'me.flow.n2': 'Data.filter → Data.summary',
  'me.flow.o1': 'Таблица', 'me.flow.o2': 'Графики', 'me.flow.o3': 'Текст', 'me.flow.o4': 'Агент', 'me.flow.o5': 'Чат-бот', 'me.flow.o6': 'Карточка студента',
  'me.flow.p': 'Любое изменение фильтра или порога вызывает одну функцию render(): все компоненты получают числа из одного источника, поэтому не расходятся.',
  'me.ai.h': 'AI-компоненты и инструменты',
  'me.exam.h': 'Для защиты: цель, задачи, роль автора',
  'about.r.img': 'Изображения', 'about.r.img.d': 'Восемь изображений в разделе «Сценарии»',
  'about.r.vid.d': 'Файлы assets/video/avatar-ru|en|kk.mp4 на главной странице',
  'about.r.mus.d': 'Файл assets/audio/background.mp3, кнопка в шапке',
  'about.r.agent.d': 'Ассистент, вкладка «Анализ». По умолчанию правила JavaScript. Запрос к LLM только после ввода API-ключа',
  'about.r.bot.d': 'Ассистент, вкладка «Вопросы». По умолчанию поиск ключевых слов и расчёт по data.js. LLM только после ввода ключа',

  // Контакты
  'con.author.h': 'Связь с автором',
  'con.note': 'Форма проверяет поля, но сообщение никуда не отправляется. Данные об авторе указаны внизу страницы.'
},

en: {
  'theme.toDark': 'Switch to dark theme', 'theme.toLight': 'Switch to light theme',
  'nav.home': 'Home', 'nav.analytics': 'Analytics', 'nav.gallery': 'Scenarios', 'nav.about': 'Methodology', 'nav.contact': 'Contact',
  'title.index': 'Home — Успеваемость.ai', 'title.about': 'Methodology — Успеваемость.ai', 'title.analytics': 'Analytics — Успеваемость.ai',
  'title.gallery': 'Scenarios — Успеваемость.ai', 'title.contact': 'Contact — Успеваемость.ai',
  'desc.index': 'The curator’s desk: who is at risk, why, and what to do about it',
  'desc.about': 'How risk is calculated, the grade scale, where the data comes from and which AI components are used',
  'desc.analytics': 'Student table, charts, analytical text and an assistant: find the problem and get a recommendation',
  'desc.gallery': 'Typical curator and teacher scenarios with ready-made filters',
  'desc.contact': 'Contact form and ways to reach the author',

  'demo.badge': 'Demo data', 'demo.csv': 'Your CSV',
  'demo.tip': 'The data is synthetic (js/data.js). You can upload your own CSV in the “Data & settings” menu on the Analytics page.',
  'mus.btn': 'Background AI music', 'mus.title': 'Background AI music',

  'home.h1.drop': '{r} of {n} students are at risk; {s} dropped the most',
  'home.h1.weak': '{r} of {n} students are at risk; {s} has the lowest average',
  'home.lead': 'The curator’s desk: the overall picture, the trouble spots, a student card and a recommendation on what to do next.',
  'home.cta': 'Investigate',
  'home.f.avg': 'average score', 'home.f.risk': 'students at risk', 'home.f.trend': 'change in average score, semesters 1–{n}',
  'home.video.h': 'How to read the dashboard',
  'home.video.p': 'A short video with an AI avatar: what is where on the Analytics page.',
  'gal.video.label': 'AI avatar video: how to read the dashboard',
  'gal.video.missing': 'The video will appear here (assets/video/avatar-ru.mp4 not found).',

  'an.h1': 'Academic performance analytics',
  'an.h.risk': '{r} of {n} students are at risk (average below {risk}).',
  'an.h.risk0': 'No students in this selection are at risk (threshold {risk}).',
  'an.h.subj': 'The weakest subject is {s} ({avg}).',
  'an.h.subjOne': 'Subject selected: {s}, average {avg}.',
  'an.h.grp': 'The lowest average is in group {g} ({avg}).',
  'an.hint': 'Subject and group names in the text are buttons: click one to filter the table.',
  'an.more': 'Full analysis text',
  'an.status': 'Status', 'an.grade': 'Grade', 'an.allStatuses': 'All statuses', 'an.allGrades': 'All grades',
  'chip.q': 'Search: {v}', 'chip.group': 'Group: {v}', 'chip.subject': 'Subject: {v}', 'chip.sem': 'Semester: {v}',
  'chip.status': 'Status: {v}', 'chip.grade': 'Grade: {v}',
  'chip.remove': 'Remove filter: {v}', 'chip.none': 'No filters applied', 'chip.label': 'Active filters',
  'set.h': 'Data & settings', 'set.sum': 'Threshold {v}',
  'set.thr': 'Risk threshold: {v}',
  'set.thr.help': 'Students whose average is below the threshold fall into the risk zone. The slider recalculates the table, charts, text, agent and bot.',
  'set.thr.reset': 'Reset to {v}',
  'set.csv': 'Your CSV', 'set.key': 'LLM API key',
  'tb.hint': 'Click a row to open the student card.',
  'tb.open': 'Open card: {name}',
  'ch.hint': 'Click a bar or slice to apply it as a filter.',
  'ch.pie.aria': 'Pie chart of statuses. Click a slice to filter the table.',
  'ex.m.thr': 'Risk threshold',
  'live.update': 'Selection updated: {n} students, {r} at risk.',

  'stu.aria': 'Student card: {name}', 'stu.close': 'Close card',
  'stu.avg': 'Average score', 'stu.bySubj': 'Grades by subject', 'stu.trend': 'Trend by semester',
  'stu.trendAria': 'Average score by semester: {list}', 'stu.thr': 'threshold {v}',
  'stu.group': 'Group {g} average: {avg}',
  'stu.do': 'What should I do?', 'stu.doing': 'Analysing…',

  'ag.st.h': 'What to do: {name}',
  'ag.st.low': 'Weak subjects: {list}.',
  'ag.st.r1': 'Arrange a meeting: the average {avg} is below the threshold {risk}.',
  'ag.st.r1ok': 'The average {avg} is not below the threshold {risk}: no urgent action needed.',
  'ag.st.r2': 'Go through {s} ({avg}) with the student: it is their lowest score.',
  'ag.st.r3neg': 'Scores are falling ({d} from the first to the last semester): find out why.',
  'ag.st.r3pos': 'The trend is positive ({d}): encourage the student and consolidate the result.',
  'ag.st.r4': 'The result is below the average of group {g} ({gavg}): offer a consultation.',
  'ag.st.task': 'You are a curator’s assistant. Using one student’s data, give 3–4 concrete steps for the curator. Use only the numbers provided.',

  'as.h': 'Assistant', 'as.tablist': 'Assistant mode',
  'as.tab.analyse': 'Analyse', 'as.tab.ask': 'Ask',
  'as.analyse.p': 'The agent reviews the current selection: the same filters and threshold as the table.',
  'as.sugg': 'Try asking:', 'as.log': 'Conversation with the bot',
  'sg.risk': 'Who is at risk?', 'sg.riskG': 'Who is at risk in group {g}?',
  'sg.worst': 'Which subject is the hardest?',
  'sg.top': 'Who is the top student?', 'sg.topS': 'Who is the top student in {s}?',
  'sg.avgG': 'What is the average of group {g}?', 'sg.avgS': 'What is the average in {s}?',
  'sg.cmp': 'Compare the groups', 'sg.gpa': 'What is GPA?',
  'cb.welcome': 'Hello! Ask about the risk zone, subjects, groups or top students. I answer from the current selection.',

  'sc.h1': 'Scenarios', 'sc.lead': 'Typical situations for a curator or teacher. Pick a scenario: the table opens with a suitable filter, and the “Ask the AI” button immediately puts the scenario question to the AI.',
  'as.fab': 'Ask the AI', 'home.spark.cap': 'Average score by semester', 'home.spark.thr': 'risk threshold {v}', 'home.spark.s': 'S{n}',
  'sc.open': 'Open in Analytics', 'sc.how': 'How this image was made', 'sc.aria': 'Scenario: {t}',
  'about.r.img.t': 'Leonardo AI',
  'sc.tool': 'Tool: Leonardo AI',
  'sc.1.t': 'Weekly risk review', 'sc.1.d': 'The list of students whose average is below the threshold.',
  'sc.2.t': 'A student checks their results', 'sc.2.d': 'Last semester’s results: who changed and how.',
  'sc.3.t': 'Curator talks to a student', 'sc.3.d': 'Open the card of a student at risk and get a recommendation.',
  'sc.4.t': 'Mathematics lecture', 'sc.4.d': 'The hardest subject: where scores dip and for whom.',
  'sc.5.t': 'Exam preparation', 'sc.5.d': 'Students with the “satisfactory” status: who to help before the exam session.',
  'sc.6.t': 'Group dynamics', 'sc.6.d': 'The group with the lowest average: how its scores changed.',
  'sc.7.t': 'Top students and record books', 'sc.7.d': 'Students with the “excellent” status for the session summary.',
  'sc.8.t': 'Teacher checks papers', 'sc.8.d': 'Statistics: which students are at risk in this subject.',
  'sc.ask': 'Ask the AI', 'sc.q.h': 'Question for the AI:',
  'sc.1.q': 'How many students are at risk?', 'sc.2.q': 'What is the trend by semester?', 'sc.3.q': 'Which at-risk students should the curator talk to first?', 'sc.4.q': 'What is the average score in Mathematics?', 'sc.5.q': 'Which subject is the hardest?', 'sc.6.q': 'What is the average score of group MN-21?', 'sc.7.q': 'Who is the top student?', 'sc.8.q': 'How many students are at risk in Statistics?',

  'me.h1': 'Methodology', 'me.lead': 'How the calculations work and where the numbers on screen come from.',
  'me.risk.h': 'How risk is calculated',
  'me.risk.p': 'A student’s average is the arithmetic mean of their grades in the selected scope (subject and semester). If it is below the threshold, the student is at risk. The default threshold is {risk}; the slider in the “Data & settings” menu changes it.',
  'me.status.p': 'Statuses: at risk — below the threshold; satisfactory — from the threshold up to {good}; good — from {good} up to {top}; excellent — {top} and above.',
  'me.scale.h': 'Letter-grade scale', 'me.scale.cap': 'Letter grades and the minimum score',
  'me.scale.l': 'Grade', 'me.scale.m': 'From (points)',
  'me.data.h': 'Where the data comes from',
  'me.data.p': 'The data is synthetic: js/data.js generates it (fixed seed, fictional surnames), there are no real students. Your own CSV file (Name;Group;Subject;Semester;Score) can be loaded in the “Data & settings” menu.',
  'me.flow.h': 'How data reaches the screen',
  'me.flow.n1': 'Filters and threshold', 'me.flow.n2': 'Data.filter → Data.summary',
  'me.flow.o1': 'Table', 'me.flow.o2': 'Charts', 'me.flow.o3': 'Text', 'me.flow.o4': 'Agent', 'me.flow.o5': 'Chatbot', 'me.flow.o6': 'Student card',
  'me.flow.p': 'Any change to a filter or the threshold calls a single render() function: every component takes its numbers from one source, so they never disagree.',
  'me.ai.h': 'AI components and tools',
  'me.exam.h': 'For the defence: goal, tasks, author’s role',
  'about.r.img': 'Images', 'about.r.img.d': 'Eight images in the “Scenarios” section',
  'about.r.vid.d': 'Files assets/video/avatar-ru|en|kk.mp4 on the Home page',
  'about.r.mus.d': 'File assets/audio/background.mp3, button in the header',
  'about.r.agent.d': 'Assistant, “Analyse” tab. JavaScript rules by default. The LLM is called only after an API key is entered',
  'about.r.bot.d': 'Assistant, “Ask” tab. Keyword matching and calculation from data.js by default. The LLM only after a key is entered',

  'con.author.h': 'Reaching the author',
  'con.note': 'The form validates the fields, but the message is not sent anywhere. The author’s details are in the page footer.'
},

kk: {
  'theme.toDark': 'Қараңғы тақырыпты қосу', 'theme.toLight': 'Жарық тақырыпты қосу',
  'nav.home': 'Басты бет', 'nav.analytics': 'Аналитика', 'nav.gallery': 'Сценарийлер', 'nav.about': 'Әдістеме', 'nav.contact': 'Байланыс',
  'title.index': 'Басты бет — Успеваемость.ai', 'title.about': 'Әдістеме — Успеваемость.ai', 'title.analytics': 'Аналитика — Успеваемость.ai',
  'title.gallery': 'Сценарийлер — Успеваемость.ai', 'title.contact': 'Байланыс — Успеваемость.ai',
  'desc.index': 'Куратор үстелі: кім қауіп аймағында, неліктен және не істеу керек',
  'desc.about': 'Тәуекел қалай есептеледі, бағалар шкаласы, деректер қайдан алынады және қандай AI-компоненттер қолданылады',
  'desc.analytics': 'Студенттер кестесі, графиктер, талдау мәтіні және ассистент: мәселені табу және ұсыныс алу',
  'desc.gallery': 'Куратор мен оқытушының дайын сүзгілері бар типтік сценарийлері',
  'desc.contact': 'Кері байланыс формасы және автормен байланыс',

  'demo.badge': 'Демо-деректер', 'demo.csv': 'Сіздің CSV',
  'demo.tip': 'Деректер синтетикалық (js/data.js). Өз CSV файлыңызды «Аналитика» бетіндегі «Деректер және баптаулар» мәзірінен жүктей аласыз.',
  'mus.btn': 'Фондық AI-музыка', 'mus.title': 'Фондық AI-музыка',

  'home.h1.drop': 'Қауіп аймағындағы студенттер: {r} / {n}. Балл ең көп төмендеген пән: {s}',
  'home.h1.weak': 'Қауіп аймағындағы студенттер: {r} / {n}. Орташа балл ең төмен пән: {s}',
  'home.lead': 'Куратор үстелі: жалпы көрініс, мәселелі жерлер, студент картасы және әрі қарай не істеу керектігі туралы ұсыныс.',
  'home.cta': 'Талдау',
  'home.f.avg': 'орташа балл', 'home.f.risk': 'қауіп аймағындағы студенттер', 'home.f.trend': 'орташа баллдың өзгеруі, 1–{n} семестр',
  'home.video.h': 'Панельді қалай оқуға болады',
  'home.video.p': 'AI-аватары бар қысқа бейне: «Аналитика» бетінде не қайда орналасқан.',
  'gal.video.label': 'AI-аватар бейнесі: панельді қалай оқуға болады',
  'gal.video.missing': 'Бейне осы жерде пайда болады (assets/video/avatar-ru|en|kk.mp4 файлдары әлі қосылмаған).',

  'an.h1': 'Үлгерім аналитикасы',
  'an.h.risk': 'Қауіп аймағындағы студенттер: {r} / {n} (орташа балл {risk} мәнінен төмен).',
  'an.h.risk0': 'Таңдауда қауіп аймағындағы студенттер жоқ (шек — {risk}).',
  'an.h.subj': 'Ең әлсіз пән — {s} ({avg}).',
  'an.h.subjOne': 'Таңдалған пән: {s}, орташа балл {avg}.',
  'an.h.grp': 'Орташа балл ең төмен топ — {g} ({avg}).',
  'an.hint': 'Мәтіндегі пәндер мен топтардың атаулары — батырмалар: кестені сүзу үшін басыңыз.',
  'an.more': 'Талдаудың толық мәтіні',
  'an.status': 'Мәртебе', 'an.grade': 'Баға', 'an.allStatuses': 'Барлық мәртебелер', 'an.allGrades': 'Барлық бағалар',
  'chip.q': 'Іздеу: {v}', 'chip.group': 'Топ: {v}', 'chip.subject': 'Пән: {v}', 'chip.sem': 'Семестр: {v}',
  'chip.status': 'Мәртебе: {v}', 'chip.grade': 'Баға: {v}',
  'chip.remove': 'Сүзгіні алып тастау: {v}', 'chip.none': 'Сүзгілер қойылмаған', 'chip.label': 'Белсенді сүзгілер',
  'set.h': 'Деректер және баптаулар', 'set.sum': 'Шек {v}',
  'set.thr': 'Қауіп аймағының шегі: {v}',
  'set.thr.help': 'Орташа балы шектен төмен студенттер қауіп аймағына түседі. Жүгірткі кестені, графиктерді, мәтінді, агентті және ботты қайта есептейді.',
  'set.thr.reset': 'Қайтару: {v}',
  'set.csv': 'Өз CSV файлыңыз', 'set.key': 'LLM API кілті',
  'tb.hint': 'Студент картасын ашу үшін жолды басыңыз.',
  'tb.open': 'Картаны ашу: {name}',
  'ch.hint': 'Сүзгі қолдану үшін бағанды немесе секторды басыңыз.',
  'ch.pie.aria': 'Мәртебелер шеңбер диаграммасы. Кестені сүзу үшін секторды басыңыз.',
  'ex.m.thr': 'Қауіп аймағының шегі',
  'live.update': 'Таңдау жаңартылды: {n} студент, қауіп аймағында {r}.',

  'stu.aria': 'Студент картасы: {name}', 'stu.close': 'Картаны жабу',
  'stu.avg': 'Орташа балл', 'stu.bySubj': 'Пәндер бойынша бағалар', 'stu.trend': 'Семестрлер бойынша динамика',
  'stu.trendAria': 'Семестрлер бойынша орташа балл: {list}', 'stu.thr': 'шек {v}',
  'stu.group': '{g} тобының орташа балы: {avg}',
  'stu.do': 'Не істеу керек?', 'stu.doing': 'Талдап жатырмын…',

  'ag.st.h': 'Не істеу керек: {name}',
  'ag.st.low': 'Әлсіз пәндер: {list}.',
  'ag.st.r1': 'Кездесу тағайындаңыз: орташа балл {avg} шек {risk} мәнінен төмен.',
  'ag.st.r1ok': 'Орташа балл {avg} шек {risk} мәнінен төмен емес: шұғыл шара қажет емес.',
  'ag.st.r2': '{s} пәнін ({avg}) студентпен талдаңыз: бұл оның ең төмен баллы.',
  'ag.st.r3neg': 'Баллдар төмендеп барады (бірінші семестрден соңғысына дейін {d}): себебін анықтаңыз.',
  'ag.st.r3pos': 'Динамика оң ({d}): студентті қолдап, нәтижені бекітіңіз.',
  'ag.st.r4': 'Нәтиже {g} тобының орташа деңгейінен төмен ({gavg}): консультация ұсыныңыз.',
  'ag.st.task': 'Сен куратордың көмекшісісің. Бір студенттің деректері бойынша куратор үшін 3–4 нақты қадам бер. Тек берілген сандарды пайдалан.',

  'as.h': 'Ассистент', 'as.tablist': 'Ассистент режимі',
  'as.tab.analyse': 'Талдау', 'as.tab.ask': 'Сұрақтар',
  'as.analyse.p': 'Агент ағымдағы таңдауды талдайды: кестедегідей сүзгілер мен шек.',
  'as.sugg': 'Сұрап көріңіз:', 'as.log': 'Чат-бот диалогы',
  'sg.risk': 'Қауіп аймағында кім бар?', 'sg.riskG': '{g} тобында қауіп аймағында кім бар?',
  'sg.worst': 'Қай пән ең қиын?',
  'sg.top': 'Үздік студент кім?', 'sg.topS': 'Үздік студент кім: {s}?',
  'sg.avgG': '{g} тобының орташа балы қандай?', 'sg.avgS': '{s} пәні бойынша орташа балл қандай?',
  'sg.cmp': 'Топтарды салыстыр', 'sg.gpa': 'GPA деген не?',
  'cb.welcome': 'Сәлем! Қауіп аймағы, пәндер, топтар немесе үздік студенттер туралы сұраңыз. Ағымдағы таңдау бойынша жауап беремін.',

  'sc.h1': 'Сценарийлер', 'sc.lead': 'Куратор мен оқытушының типтік жағдайлары. Сценарийді таңдаңыз: кесте қолайлы сүзгімен ашылады, ал «ЖИ-ден сұрау» түймесі сценарий сұрағын ЖИ-ге бірден қояды.',
  'as.fab': 'ЖИ-ден сұрау', 'home.spark.cap': 'Семестрлер бойынша орташа балл', 'home.spark.thr': 'тәуекел шегі {v}', 'home.spark.s': 'С{n}',
  'sc.open': 'Аналитикада ашу', 'sc.how': 'Сурет қалай жасалды', 'sc.aria': 'Сценарий: {t}',
  'about.r.img.t': 'Leonardo AI',
  'sc.tool': 'Құрал: Leonardo AI',
  'sc.1.t': 'Тәуекелдің апталық шолуы', 'sc.1.d': 'Орташа балы шектен төмен студенттер тізімі.',
  'sc.2.t': 'Студент өз нәтижелерін қарайды', 'sc.2.d': 'Соңғы семестр қорытындысы: кімде не өзгерді.',
  'sc.3.t': 'Куратор студентпен сөйлеседі', 'sc.3.d': 'Қауіп аймағындағы студент картасын ашып, ұсыныс алыңыз.',
  'sc.4.t': 'Математика дәрісі', 'sc.4.d': 'Ең қиын пән: балл қайда және кімде төмендеген.',
  'sc.5.t': 'Емтиханға дайындық', 'sc.5.d': '«Қанағаттанарлық» мәртебелі студенттер: сессияға дейін кімге көмектесу керек.',
  'sc.6.t': 'Топ динамикасы', 'sc.6.d': 'Орташа балы ең төмен топ: бағалар қалай өзгерді.',
  'sc.7.t': 'Үздіктер және ведомостар', 'sc.7.d': 'Сессия қорытындысы үшін «үздік» мәртебелі студенттер.',
  'sc.8.t': 'Оқытушы жұмыстарды тексереді', 'sc.8.d': 'Статистика: қай студенттер осы пән бойынша қауіп аймағында.',
  'sc.ask': 'ЖИ-ден сұрау', 'sc.q.h': 'ЖИ-ге сұрақ:',
  'sc.1.q': 'Қауіп аймағында қанша студент бар?', 'sc.2.q': 'Семестрлер бойынша динамика қандай?', 'sc.3.q': 'Куратор алдымен қауіп аймағындағы қай студентпен сөйлесуі керек?', 'sc.4.q': 'Математика бойынша орташа балл қандай?', 'sc.5.q': 'Қай пән ең қиын?', 'sc.6.q': 'МН-21 тобының орташа балы қандай?', 'sc.7.q': 'Ең үздік студент кім?', 'sc.8.q': 'Статистика пәнінен қанша студент қауіп аймағында?',

  'me.h1': 'Әдістеме', 'me.lead': 'Есептеулер қалай жұмыс істейді және экрандағы сандар қайдан алынады.',
  'me.risk.h': 'Тәуекел қалай есептеледі',
  'me.risk.p': 'Студенттің орташа балы — таңдалған аймақтағы (пән және семестр) бағаларының арифметикалық орташасы. Ол шектен төмен болса, студент қауіп аймағында. Әдепкі шек — {risk}; оны «Деректер және баптаулар» мәзіріндегі жүгірткі өзгертеді.',
  'me.status.p': 'Мәртебелер: қауіп аймағы — шектен төмен; қанағаттанарлық — шектен {good} мәніне дейін; жақсы — {good} мәнінен {top} мәніне дейін; үздік — {top} және одан жоғары.',
  'me.scale.h': 'Әріптік бағалар шкаласы', 'me.scale.cap': 'Әріптік бағалар және ең төмен балл',
  'me.scale.l': 'Баға', 'me.scale.m': 'Бастап (балл)',
  'me.data.h': 'Деректер қайдан алынады',
  'me.data.p': 'Деректер синтетикалық: оларды js/data.js жасайды (тұрақты бастапқы мән, ойдан шығарылған тегі), нақты студенттер жоқ. Өз CSV файлыңызды (Аты-жөні;Топ;Пән;Семестр;Балл) «Деректер және баптаулар» мәзірінен жүктеуге болады.',
  'me.flow.h': 'Деректер экранға қалай жетеді',
  'me.flow.n1': 'Сүзгілер және шек', 'me.flow.n2': 'Data.filter → Data.summary',
  'me.flow.o1': 'Кесте', 'me.flow.o2': 'Графиктер', 'me.flow.o3': 'Мәтін', 'me.flow.o4': 'Агент', 'me.flow.o5': 'Чат-бот', 'me.flow.o6': 'Студент картасы',
  'me.flow.p': 'Сүзгі немесе шек өзгерсе, бір render() функциясы шақырылады: барлық компоненттер сандарды бір көзден алады, сондықтан олар сәйкес келеді.',
  'me.ai.h': 'AI-компоненттер және құралдар',
  'me.exam.h': 'Қорғау үшін: мақсат, міндеттер, автордың рөлі',
  'about.r.img': 'Суреттер', 'about.r.img.d': '«Сценарийлер» бөліміндегі сегіз сурет',
  'about.r.vid.d': 'Басты беттегі assets/video/avatar-ru|en|kk.mp4 файлдары',
  'about.r.mus.d': 'assets/audio/background.mp3 файлы, тақырыптағы батырма',
  'about.r.agent.d': 'Ассистент, «Талдау» қойындысы. Әдепкіде JavaScript ережелері. LLM-ге сұраныс API кілті енгізілгеннен кейін ғана',
  'about.r.bot.d': 'Ассистент, «Сұрақтар» қойындысы. Әдепкіде кілт сөздерді іздеу және data.js бойынша есептеу. LLM кілттен кейін ғана',

  'con.author.h': 'Автормен байланыс',
  'con.note': 'Форма өрістерді тексереді, бірақ хабарлама ешқайда жіберілмейді. Автор туралы мәліметтер беттің төменгі жағында.'
}
});

/* ---- Stage 2: 3D-мир (js/world.js) ---- */
I18n.extend({
ru: {
  'world.canvas': 'Интерактивная вселенная: звезда — все студенты, планеты — предметы',
  'world.scroll': 'Листайте вниз',
  'world.subjects': 'Предметы',
  'world.subjects.note': 'Размер планеты — средний балл, тёплое свечение — доля студентов в зоне риска. Выберите предмет, чтобы открыть аналитику.',
  'world.subjects.item': '{s}: средний балл {avg}, в зоне риска {risk} %'
},
en: {
  'world.canvas': 'Interactive universe: the star is all students, the planets are subjects',
  'world.scroll': 'Scroll down',
  'world.subjects': 'Subjects',
  'world.subjects.note': 'Planet size is the average score; a warm glow is the share of students at risk. Pick a subject to open its analytics.',
  'world.subjects.item': '{s}: average score {avg}, {risk} % at risk'
},
kk: {
  'world.canvas': 'Интерактивті ғалам: жұлдыз — барлық студенттер, планеталар — пәндер',
  'world.scroll': 'Төмен жылжытыңыз',
  'world.subjects': 'Пәндер',
  'world.subjects.note': 'Планета көлемі — орташа балл, жылы жарқыл — қауіп аймағындағы студенттер үлесі. Талдауды ашу үшін пәнді таңдаңыз.',
  'world.subjects.item': '{s}: орташа балл {avg}, қауіп аймағында {risk} %'
}
});

/* ---- Stage 3: мини-планета у фильтров (js/miniplanet.js) ---- */
I18n.extend({
ru: { 'mini.label': 'Выбранный предмет', 'mini.avg': 'Средний балл', 'mini.risk': 'В зоне риска' },
en: { 'mini.label': 'Selected subject', 'mini.avg': 'Average score', 'mini.risk': 'At risk' },
kk: { 'mini.label': 'Таңдалған пән', 'mini.avg': 'Орташа балл', 'mini.risk': 'Қауіп аймағында' }
});

/* ---- Stage 4: созвездие сценариев (js/constellation.js) ---- */
I18n.extend({
ru: { 'gal.const.hint': 'Каждая звезда — сценарий. Нажмите на звезду, чтобы открыть карточку сценария. Тёплые звёзды — про зону риска.', 'gal.const.label': 'Созвездие сценариев', 'gal.back': 'Назад' },
en: { 'gal.const.hint': 'Each star is a scenario. Click a star to open its scenario card. Warm stars are about the risk zone.', 'gal.const.label': 'Scenario constellation', 'gal.back': 'Back' },
kk: { 'gal.const.hint': 'Әр жұлдыз — бір сценарий. Сценарий карточкасын ашу үшін жұлдызды басыңыз. Жылы жұлдыздар қауіп аймағы туралы.', 'gal.const.label': 'Сценарийлер шоқжұлдызы', 'gal.back': 'Артқа' }
});

/* ---- Карточка случайного предмета по клику на планету (js/planetcard.js) ---- */
I18n.extend({
ru: { 'pc.avg': 'Средний балл', 'pc.students': 'Студентов', 'pc.risk': 'В зоне риска', 'pc.best': 'Лучшая группа',
      'pc.open': 'Открыть в аналитике', 'pc.again': 'Ещё случайный' },
en: { 'pc.avg': 'Average score', 'pc.students': 'Students', 'pc.risk': 'At risk', 'pc.best': 'Best group',
      'pc.open': 'Open in Analytics', 'pc.again': 'Another one' },
kk: { 'pc.avg': 'Орташа балл', 'pc.students': 'Студенттер', 'pc.risk': 'Қауіп аймағында', 'pc.best': 'Үздік топ',
      'pc.open': 'Талдауда ашу', 'pc.again': 'Тағы біреуі' }
});

/* ---- «Ассистент»: график рядом с анализом (js/analytics.js, c5) ---- */
I18n.extend({
ru: { 'as.chart.h': 'Зона риска по предметам', 'as.chart.aria': 'Горизонтальная столбчатая диаграмма: доля студентов в зоне риска по каждому предмету',
      'as.chart.note': 'Доля студентов текущей выборки с баллом ниже порога. Нажмите на столбец, чтобы выбрать предмет.',
      'as.chart.series': 'В зоне риска, %', 'as.chart.tip': '{p} % — {n} из {t} студентов' },
en: { 'as.chart.h': 'Risk zone by subject', 'as.chart.aria': 'Horizontal bar chart: share of students at risk in each subject',
      'as.chart.note': 'Share of students in the current selection scoring below the threshold. Click a bar to select the subject.',
      'as.chart.series': 'At risk, %', 'as.chart.tip': '{p} % — {n} of {t} students' },
kk: { 'as.chart.h': 'Пәндер бойынша қауіп аймағы', 'as.chart.aria': 'Көлденең бағанды диаграмма: әр пән бойынша қауіп аймағындағы студенттер үлесі',
      'as.chart.note': 'Ағымдағы іріктемеде балы шектен төмен студенттер үлесі. Пәнді таңдау үшін бағанды басыңыз.',
      'as.chart.series': 'Қауіп аймағында, %', 'as.chart.tip': '{p} % — {t} студенттің {n}' }
});

/* ---- Пасхалка главной: нажатие на солнце (js/newyear.js) ---- */
I18n.extend({
ru: { 'ny.title': 'С Новым {y} годом!', 'ny.wish': 'Пусть все планеты выстраиваются в вашу пользу, а звёзды сходятся именно там, где нужно.',
      'ny.again': 'Ещё раз', 'ny.close': 'Закрыть' },
en: { 'ny.title': 'Happy New Year {y}!', 'ny.wish': 'May all your planets align and every star land exactly where it should.',
      'ny.again': 'Once more', 'ny.close': 'Close' },
kk: { 'ny.title': 'Жаңа {y} жылыңызбен!', 'ny.wish': 'Барлық планеталар сіздің пайдаңызға тізілсін, ал жұлдыздар дәл керек жерде тоғыссын.',
      'ny.again': 'Тағы бір рет', 'ny.close': 'Жабу' }
});
