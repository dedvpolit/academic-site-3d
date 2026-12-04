# Медиафайлы: что создать и под какими именами

Инструменты ниже я **рекомендую**, не утверждаю, что вы их использовали. Лимиты бесплатных тарифов меняются, проверьте на сайте сервиса. В Gallery и About впишите тот инструмент и **точный** промт, которыми реально пользовались.

## Изображения (8 штук)
Формат: JPG, 1200×800 (3:2), до 400 КБ. Если сервис не даёт 3:2, обрежьте. Рекомендуемые инструменты: генерация изображений в ChatGPT, Google Gemini или Adobe Firefly.
В каждый промт добавлено «без текста и надписей», чтобы не получить искажённые буквы. После генерации проверьте: нет ли лишних пальцев и предметов, нет ли нечитаемого текста, соответствует ли тема.

| Файл | Промт (английский) |
|---|---|
| assets/images/ai-01.jpg | Printed student grade sheet on a university office desk, several rows highlighted with a yellow marker, pen and coffee cup next to it, natural window light, photo style, no readable text, no people |
| assets/images/ai-02.jpg | Student seen from behind working at a laptop, the screen shows a bar chart of exam results, university dormitory desk, soft daylight, no text on screen, no watermark |
| assets/images/ai-03.jpg | Academic advisor and a student sitting at a table discussing printed grade reports, university office, calm atmosphere, hands out of frame, no text visible |
| assets/images/ai-04.jpg | Mathematics lecture in a university auditorium, students taking notes at desks, blackboard with abstract geometric diagrams and no letters or numbers, daylight |
| assets/images/ai-05.jpg | Students preparing for an exam in a university library, stacks of notebooks and textbooks on tables, warm light, no readable text |
| assets/images/ai-06.jpg | Computer monitor in a classroom showing a line chart that rises across four points, no axis labels, no text, plain desk with keyboard |
| assets/images/ai-07.jpg | Stack of student record books and exam sheets on a wooden desk, a pen on top, shallow depth of field, no readable text |
| assets/images/ai-08.jpg | Teacher grading handwritten student papers at a desk with a lamp, stack of papers, viewed from the side, hands partly out of frame, no readable text |

Постер: `assets/images/video-poster.jpg`, JPG 1280×720, до 400 КБ. Любой кадр из видео или отдельная картинка: young teacher avatar in front of a plain background, neutral expression, no text.

## Видео с аватаром
Файл: `assets/video/avatar.mp4`. MP4 (H.264), 1280×720, 30–60 секунд, до 25 МБ.
Рекомендуемые инструменты: HeyGen или D-ID (на бесплатных тарифах обычно есть ограничения по длине и водяной знак, проверьте).
Текст для аватара (без чисел, чтобы не расходился с данными):
«Здравствуйте. Это сайт для анализа успеваемости студентов на синтетических данных. На странице Analytics можно отфильтровать таблицу, посмотреть графики и получить список студентов в зоне риска. Чат-бот отвечает на вопросы по данным.»

## Фоновая музыка
Файл: `assets/audio/background.mp3`. MP3, 2–3 минуты, до 5 МБ, без вокала, тихая.
Рекомендуемые инструменты: Suno или Udio. Проверьте условия лицензии вашего тарифа и укажите их в отчёте.
Промт: `calm instrumental background music for studying, soft piano and light percussion, slow tempo, no vocals, loops smoothly`

## После добавления файлов
1. В папке сайта: `node tools/check-media.js` (все строки должны быть «ОК»).
2. Откройте Gallery: плейсхолдеров быть не должно, видео должно играть.
3. Проверьте на всех страницах, что музыка включается и продолжается после перехода.
4. Замените `[TODO]` в карточках Gallery и в About на реальные инструменты и точные промты. Уточните `alt` у изображений, если результат отличается от запланированного.
